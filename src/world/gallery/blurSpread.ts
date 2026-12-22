import * as THREE from 'three';

/**
 * Ruling 538hy, Candidate B: the blur of the room capture, spread across drawn frames.
 *
 * three's own `PMREMGenerator.fromCubemap` makes the blurred room light in one call: one copy of the six faces and
 * then ten filter passes, the first of which alone was measured at 1,100 ms on software drawing. This file does the
 * same passes in the same order with the same numbers (three 0.185, `_fromTexture` -> `_textureToCubeUV` ->
 * `_applyPMREM` -> `_applyGGXFilter`), a bounded share of them in each drawn frame. A pass that is too large for one
 * frame is drawn in rows: the viewport, the shape, the program and its numbers are the pass's own, only the scissor
 * limits which rows are filled, so the rows of all frames together are the pass three draws at once.
 *
 * The generator's own targets, shapes and programs are used (its underscore members): nothing is built twice.
 * Where the generator is not the one this copy was written against, `canSpreadBlur` says so and the caller blurs
 * with three's own one call.
 */

/** three's LOD_MIN (PMREMGenerator.js): the smallest face is 2^4 = 16 texels. */
const LOD_MIN = 4;

/**
 * Filter work of one drawn frame, in texels of a filter pass (256 samples each): 48 rows of the largest pass
 * (384 x 256). Measured on software drawing: 12.2 to 12.7 microseconds a texel, so about 225 to 235 ms a frame.
 */
export const BLUR_TEXELS_PER_FRAME = 48 * 384;

/** A pass that only copies (one sample a texel) is counted as this fraction of its texels. */
const COPY_SHARE = 1 / 128;

interface GgxUniforms {
  envMap: { value: THREE.Texture | null };
  roughness: { value: number };
  mipInt: { value: number };
}

/** The members of three 0.185's PMREMGenerator its one-call blur uses. */
interface PmremInner {
  _renderer: THREE.WebGLRenderer;
  _lodMax: number;
  _cubeSize: number;
  _sizeLods: number[];
  _lodMeshes: THREE.Mesh[];
  _pingPongRenderTarget: THREE.WebGLRenderTarget | null;
  _ggxMaterial: (THREE.ShaderMaterial & { uniforms: GgxUniforms }) | null;
  _setSize: (cubeSize: number) => void;
  _allocateTargets: () => THREE.WebGLRenderTarget;
  _textureToCubeUV: (texture: THREE.Texture, target: THREE.WebGLRenderTarget) => void;
}

/** True when `pmrem` is the generator this copy of three's blur order was written against. */
export function canSpreadBlur(pmrem: unknown): boolean {
  const p = pmrem as Partial<PmremInner> | null | undefined;
  return (
    !!p &&
    typeof p._setSize === 'function' &&
    typeof p._allocateTargets === 'function' &&
    typeof p._textureToCubeUV === 'function' &&
    Array.isArray(p._lodMeshes) &&
    Array.isArray(p._sizeLods) &&
    typeof p._renderer === 'object' &&
    p._renderer !== null
  );
}

export interface BlurSpread {
  /**
   * One drawn frame's share of the blur. Null while the blur is under way; the finished room light (the target
   * `fromCubemap` would have returned) from the step that ends it.
   */
  readonly step: () => THREE.WebGLRenderTarget | null;
  /** Drops a blur that is under way: its unfinished target is disposed. No effect once it has ended. */
  readonly cancel: () => void;
  /** Frames stepped so far. */
  readonly steps: () => number;
}

function cubeFaceSize(cubemap: THREE.Texture): number {
  const faces = cubemap.image as Array<{ width?: number; image?: { width?: number } }> | undefined;
  if (!faces || faces.length === 0) return 16;
  return faces[0].width || faces[0].image?.width || 16;
}

function setViewport(target: THREE.WebGLRenderTarget, x: number, y: number, width: number, height: number): void {
  target.viewport.set(x, y, width, height);
  target.scissor.set(x, y, width, height);
}

/**
 * The blur of `cubemap` by `pmrem`, to be stepped once in each drawn frame. `texelsPerFrame` bounds the filter
 * work of a frame; every step fills at least one row, so the blur always ends.
 */
export function createBlurSpread(
  pmrem: THREE.PMREMGenerator,
  cubemap: THREE.Texture,
  texelsPerFrame: number = BLUR_TEXELS_PER_FRAME,
): BlurSpread {
  const inner = pmrem as unknown as PmremInner;
  const renderer = inner._renderer;
  const flatCamera = new THREE.OrthographicCamera();
  let out: THREE.WebGLRenderTarget | null = null;
  let lod = 1; // the filter pass under way: three's lodOut
  let rowsDone = 0; // rows of it that are filled
  let ended = false;
  let stepCount = 0;

  /** three's _applyGGXFilter, first half, limited to `rows` rows from `rowsDone`. */
  const filterRows = (lodOut: number, fromRow: number, rows: number): void => {
    const target = out as THREE.WebGLRenderTarget;
    const pingPong = inner._pingPongRenderTarget as THREE.WebGLRenderTarget;
    const ggxMaterial = inner._ggxMaterial as THREE.ShaderMaterial & { uniforms: GgxUniforms };
    const ggxMesh = inner._lodMeshes[lodOut];
    ggxMesh.material = ggxMaterial;
    const lodIn = lodOut - 1;
    const last = inner._lodMeshes.length - 1;
    const targetRoughness = lodOut / last;
    const sourceRoughness = lodIn / last;
    const incrementalRoughness = Math.sqrt(targetRoughness * targetRoughness - sourceRoughness * sourceRoughness);
    const blurStrength = 0.0 + targetRoughness * 1.25;
    const adjustedRoughness = incrementalRoughness * blurStrength;
    const lodMax = inner._lodMax;
    const outputSize = inner._sizeLods[lodOut];
    const x = 3 * outputSize * (lodOut > lodMax - LOD_MIN ? lodOut - lodMax + LOD_MIN : 0);
    const y = 4 * (inner._cubeSize - outputSize);
    ggxMaterial.uniforms.envMap.value = target.texture;
    ggxMaterial.uniforms.roughness.value = adjustedRoughness;
    ggxMaterial.uniforms.mipInt.value = lodMax - lodIn;
    pingPong.viewport.set(x, y, 3 * outputSize, 2 * outputSize);
    pingPong.scissor.set(x, y + fromRow, 3 * outputSize, rows);
    // three's own targets have the scissor test on, with the scissor on the whole viewport
    const scissorTestWas = pingPong.scissorTest;
    pingPong.scissorTest = true;
    try {
      renderer.setRenderTarget(pingPong);
      renderer.render(ggxMesh, flatCamera);
    } finally {
      pingPong.scissorTest = scissorTestWas;
      setViewport(pingPong, x, y, 3 * outputSize, 2 * outputSize);
    }
  };

  /** three's _applyGGXFilter, second half: the filtered level is copied back into the room light. */
  const copyBack = (lodOut: number): void => {
    const target = out as THREE.WebGLRenderTarget;
    const pingPong = inner._pingPongRenderTarget as THREE.WebGLRenderTarget;
    const ggxMaterial = inner._ggxMaterial as THREE.ShaderMaterial & { uniforms: GgxUniforms };
    const ggxMesh = inner._lodMeshes[lodOut];
    ggxMesh.material = ggxMaterial;
    const lodMax = inner._lodMax;
    const outputSize = inner._sizeLods[lodOut];
    const x = 3 * outputSize * (lodOut > lodMax - LOD_MIN ? lodOut - lodMax + LOD_MIN : 0);
    const y = 4 * (inner._cubeSize - outputSize);
    ggxMaterial.uniforms.envMap.value = pingPong.texture;
    ggxMaterial.uniforms.roughness.value = 0.0;
    ggxMaterial.uniforms.mipInt.value = lodMax - lodOut;
    setViewport(target, x, y, 3 * outputSize, 2 * outputSize);
    renderer.setRenderTarget(target);
    renderer.render(ggxMesh, flatCamera);
  };

  const step = (): THREE.WebGLRenderTarget | null => {
    if (ended) return null;
    stepCount += 1;
    const oldTarget = renderer.getRenderTarget();
    const oldFace = renderer.getActiveCubeFace();
    const oldMip = renderer.getActiveMipmapLevel();
    const oldXr = renderer.xr.enabled;
    const oldAutoClear = renderer.autoClear;
    renderer.xr.enabled = false;
    let budget = texelsPerFrame;
    let filled = false;
    try {
      if (out === null) {
        // three's _fromTexture up to the filter: the size, the targets, the six faces laid out flat
        inner._setSize(cubeFaceSize(cubemap));
        out = inner._allocateTargets();
        inner._textureToCubeUV(cubemap, out);
        budget -= 6 * inner._cubeSize * inner._cubeSize * COPY_SHARE;
      }
      // three's _applyPMREM: the filter passes never clear
      renderer.autoClear = false;
      const passes = inner._lodMeshes.length;
      while (lod < passes) {
        const size = inner._sizeLods[lod];
        const width = 3 * size;
        const height = 2 * size;
        let rows = Math.min(height - rowsDone, Math.floor(budget / width));
        if (rows <= 0) {
          if (filled) break;
          rows = 1;
        }
        filterRows(lod, rowsDone, rows);
        filled = true;
        rowsDone += rows;
        budget -= rows * width;
        if (rowsDone < height) break;
        copyBack(lod);
        budget -= width * height * COPY_SHARE;
        lod += 1;
        rowsDone = 0;
      }
      if (lod < passes) return null;
      // three's _cleanup
      ended = true;
      out.scissorTest = false;
      setViewport(out, 0, 0, out.width, out.height);
      return out;
    } catch (err) {
      ended = true;
      out?.dispose();
      out = null;
      throw err;
    } finally {
      renderer.autoClear = oldAutoClear;
      renderer.setRenderTarget(oldTarget, oldFace, oldMip);
      renderer.xr.enabled = oldXr;
    }
  };

  return {
    step,
    cancel: () => {
      if (ended) return;
      ended = true;
      out?.dispose();
      out = null;
    },
    steps: () => stepCount,
  };
}
