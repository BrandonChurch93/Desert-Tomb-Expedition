import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BLUR_TEXELS_PER_FRAME, canSpreadBlur, createBlurSpread } from './blurSpread';

/**
 * Ruling 538hy, Candidate B: the blur spread across frames against three's own one call.
 *
 * three's PMREMGenerator runs as it is (the real class, its own targets, shapes, programs and numbers). Only the
 * graphics card stands in: a renderer that writes down every draw - the target, the target's viewport, scissor and
 * scissor test, the shape, the program and the program's numbers - instead of drawing it.
 */

interface Draw {
  readonly target: string;
  readonly viewport: number[];
  readonly scissor: number[];
  readonly scissorTest: boolean;
  readonly autoClear: boolean;
  readonly xr: boolean;
  readonly shape: number;
  readonly program: string;
  readonly numbers: Record<string, unknown>;
}

function recordingRenderer() {
  const draws: Draw[] = [];
  let target: THREE.WebGLRenderTarget | null = null;
  let face = 0;
  let mip = 0;
  let pmrem: { _lodMeshes: THREE.Mesh[]; _pingPongRenderTarget: THREE.WebGLRenderTarget | null } | null = null;
  let facesTexture: THREE.Texture | null = null;
  const renderer = {
    autoClear: true,
    xr: { enabled: true },
    getRenderTarget: () => target,
    getActiveCubeFace: () => face,
    getActiveMipmapLevel: () => mip,
    setRenderTarget: (next: THREE.WebGLRenderTarget | null, f = 0, m = 0) => {
      target = next;
      face = f;
      mip = m;
    },
    render: (mesh: THREE.Mesh) => {
      const t = target as THREE.WebGLRenderTarget;
      const material = mesh.material as THREE.ShaderMaterial;
      const numbers: Record<string, unknown> = {};
      for (const [key, u] of Object.entries(material.uniforms)) {
        const v = (u as { value: unknown }).value;
        if (v && (v as THREE.Texture).isTexture) {
          const tex = v as THREE.Texture;
          numbers[key] =
            tex === pmrem?._pingPongRenderTarget?.texture ? 'ping-pong' : tex === facesTexture ? 'faces' : 'room light';
        } else if (typeof v === 'number') numbers[key] = v;
      }
      draws.push({
        target: t === pmrem?._pingPongRenderTarget ? 'ping-pong' : 'room light',
        viewport: t.viewport.toArray(),
        scissor: t.scissor.toArray(),
        scissorTest: t.scissorTest,
        autoClear: renderer.autoClear,
        xr: renderer.xr.enabled,
        shape: pmrem ? pmrem._lodMeshes.indexOf(mesh) : -1,
        program: material.name || material.type,
        numbers,
      });
    },
  };
  return {
    renderer,
    draws,
    watch: (p: unknown) => {
      pmrem = p as typeof pmrem;
    },
    setFaces: (t: THREE.Texture) => {
      facesTexture = t;
    },
  };
}

const faces = (size: number): THREE.CubeTexture => new THREE.WebGLCubeRenderTarget(size).texture;

/** three's own one call, written down. */
function oneCall(size: number) {
  const r = recordingRenderer();
  const pmrem = new THREE.PMREMGenerator(r.renderer as unknown as THREE.WebGLRenderer);
  r.watch(pmrem);
  const cube = faces(size);
  r.setFaces(cube);
  const out = pmrem.fromCubemap(cube);
  return { draws: r.draws, out, pmrem, renderer: r.renderer };
}

/** The spread, stepped to its end, written down frame by frame. */
function spread(size: number, texels?: number) {
  const r = recordingRenderer();
  const pmrem = new THREE.PMREMGenerator(r.renderer as unknown as THREE.WebGLRenderer);
  r.watch(pmrem);
  const cube = faces(size);
  r.setFaces(cube);
  const blur = createBlurSpread(pmrem, cube, texels);
  const frames: Draw[][] = [];
  let out: THREE.WebGLRenderTarget | null = null;
  for (let i = 0; i < 400 && out === null; i++) {
    const before = r.draws.length;
    out = blur.step();
    frames.push(r.draws.slice(before));
  }
  return { draws: r.draws, frames, out, pmrem, renderer: r.renderer, blur };
}

/** Rows of one pass drawn one after the other become the pass: their scissors must tile its viewport exactly. */
function joinRows(draws: readonly Draw[]): Draw[] {
  const joined: Draw[] = [];
  let i = 0;
  while (i < draws.length) {
    const d = draws[i];
    if (!d.scissorTest) {
      joined.push(d);
      i += 1;
      continue;
    }
    const [vx, vy, vw, vh] = d.viewport;
    let row = vy;
    let j = i;
    while (j < draws.length && draws[j].scissorTest && row < vy + vh) {
      const part = draws[j];
      expect(part.viewport).toEqual(d.viewport);
      expect({ ...part, scissor: [], viewport: [] }).toEqual({ ...d, scissor: [], viewport: [] });
      expect(part.scissor[0]).toBe(vx);
      expect(part.scissor[2]).toBe(vw);
      expect(part.scissor[1]).toBe(row); // no gap, no row twice
      expect(part.scissor[3]).toBeGreaterThan(0);
      row += part.scissor[3];
      j += 1;
    }
    expect(row).toBe(vy + vh);
    joined.push({ ...d, scissor: [vx, vy, vw, vh] });
    i = j;
  }
  return joined;
}

describe('gallery: the blur of the room capture spread across frames (Ruling 538hy)', () => {
  it('knows three 0.185\'s generator and no other', () => {
    const r = recordingRenderer();
    expect(canSpreadBlur(new THREE.PMREMGenerator(r.renderer as unknown as THREE.WebGLRenderer))).toBe(true);
    expect(canSpreadBlur({ fromCubemap: () => null, dispose: () => {} })).toBe(false);
    expect(canSpreadBlur(null)).toBe(false);
  });

  it('draws what three\'s one call draws: the same passes in the same order with the same numbers', () => {
    for (const size of [256, 128, 64]) {
      const one = oneCall(size);
      const many = spread(size);
      expect(one.draws.length).toBeGreaterThan(10);
      expect(many.out).not.toBeNull();
      expect(joinRows(many.draws)).toEqual(one.draws);
      // the finished target is left as three leaves it
      const a = one.out;
      const b = many.out as THREE.WebGLRenderTarget;
      expect([b.width, b.height]).toEqual([a.width, a.height]);
      expect(b.scissorTest).toBe(false);
      expect(b.viewport.toArray()).toEqual(a.viewport.toArray());
      expect(b.scissor.toArray()).toEqual(a.scissor.toArray());
      expect(b.texture.type).toBe(a.texture.type);
      expect(b.texture.mapping).toBe(a.texture.mapping);
      // and so is the generator's own second target
      const ping = (p: unknown) => (p as { _pingPongRenderTarget: THREE.WebGLRenderTarget })._pingPongRenderTarget;
      expect(ping(many.pmrem).scissorTest).toBe(ping(one.pmrem).scissorTest);
      expect(ping(many.pmrem).viewport.toArray()).toEqual(ping(one.pmrem).viewport.toArray());
      expect(ping(many.pmrem).scissor.toArray()).toEqual(ping(one.pmrem).scissor.toArray());
    }
  });

  it('keeps every frame inside its share, fills at least one row in each, and ends in eight frames at the room\'s size', () => {
    const many = spread(256);
    expect(many.frames.length).toBe(8);
    for (const frame of many.frames) {
      const filter = frame.filter((d) => d.target === 'ping-pong');
      expect(filter.length).toBeGreaterThan(0);
      const texels = filter.reduce((sum, d) => sum + d.scissor[2] * d.scissor[3], 0);
      expect(texels).toBeLessThanOrEqual(BLUR_TEXELS_PER_FRAME);
    }
    // a share too small for one row still ends, a row a pass at the least
    const slow = spread(64, 1);
    expect(slow.out).not.toBeNull();
    expect(joinRows(slow.draws)).toEqual(oneCall(64).draws);
    // a share larger than the whole blur is three's one call in one frame
    const whole = spread(256, 1e9);
    expect(whole.frames.length).toBe(1);
    expect(whole.draws.every((d) => !d.scissorTest || d.scissor[3] === d.viewport[3])).toBe(true);
  });

  it('leaves the renderer as it found it after every frame, and hands the room light over only at the end', () => {
    const r = recordingRenderer();
    const pmrem = new THREE.PMREMGenerator(r.renderer as unknown as THREE.WebGLRenderer);
    r.watch(pmrem);
    const standing = new THREE.WebGLRenderTarget(4, 4);
    const cube = faces(256);
    r.setFaces(cube);
    const blur = createBlurSpread(pmrem, cube);
    let out: THREE.WebGLRenderTarget | null = null;
    let frames = 0;
    while (out === null && frames < 50) {
      r.renderer.setRenderTarget(standing, 3, 2);
      r.renderer.autoClear = frames % 2 === 0;
      r.renderer.xr.enabled = true;
      out = blur.step();
      frames += 1;
      expect(r.renderer.getRenderTarget()).toBe(standing);
      expect(r.renderer.getActiveCubeFace()).toBe(3);
      expect(r.renderer.getActiveMipmapLevel()).toBe(2);
      expect(r.renderer.autoClear).toBe((frames - 1) % 2 === 0);
      expect(r.renderer.xr.enabled).toBe(true);
    }
    expect(frames).toBe(8);
    expect(blur.steps()).toBe(8);
    expect(r.draws.every((d) => d.xr === false)).toBe(true);
    // ended: further steps do nothing
    const drawn = r.draws.length;
    expect(blur.step()).toBeNull();
    expect(r.draws.length).toBe(drawn);
    standing.dispose();
  });

  it('a blur dropped half way disposes its unfinished target, and a new one starts from the faces again', () => {
    const r = recordingRenderer();
    const pmrem = new THREE.PMREMGenerator(r.renderer as unknown as THREE.WebGLRenderer);
    r.watch(pmrem);
    const cube = faces(256);
    r.setFaces(cube);
    const first = createBlurSpread(pmrem, cube);
    expect(first.step()).toBeNull();
    expect(first.step()).toBeNull();
    expect(first.step()).toBeNull();
    expect(r.draws.some((d) => d.target === 'room light')).toBe(true);
    let disposed = 0;
    const original = THREE.WebGLRenderTarget.prototype.dispose;
    THREE.WebGLRenderTarget.prototype.dispose = function (this: THREE.WebGLRenderTarget) {
      disposed += 1;
      original.call(this);
    };
    try {
      first.cancel();
      first.cancel();
    } finally {
      THREE.WebGLRenderTarget.prototype.dispose = original;
    }
    expect(disposed).toBe(1);
    expect(first.step()).toBeNull();
    const before = r.draws.length;
    const second = createBlurSpread(pmrem, cube);
    let out: THREE.WebGLRenderTarget | null = null;
    for (let i = 0; i < 50 && out === null; i++) out = second.step();
    expect(out).not.toBeNull();
    expect(joinRows(r.draws.slice(before))).toEqual(oneCall(256).draws);
  });
});
