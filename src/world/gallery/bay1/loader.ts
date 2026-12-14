// Loader for Gallery Bay Left 1 (built in headless Blender 4.5.17, PBR + Cycles RGBM-pow4 lightmap).
// Loads strictly from local public/assets/gallery/bay1/ — zero external hosts, zero stand-in flags.
// Uses the unified Gallery lighting law (src/world/gallery/lighting.ts): zero constant floor,
// bake lamp colour divided out against config/look.json, and shared room capture (plus film-tier
// per-gold-hero capture for King 1).

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { isPartStandIn } from '../../../parts/register';
import {
  applyGalleryFireLight,
  computeBakeTint,
  createGalleryLightUniforms,
  GALLERY_LIGHTING_CONFIG,
  type GalleryEnvCapture,
} from '../lighting';
import {
  KING_NORMAL_SCALE,
  KING_TUNE_DEFAULT,
  KING_UNLIT_CLEAR_COLOR,
  KING_UNLIT_EMISSIVE_FLOOR,
  applyKingSatinGold,
  attachEscapeWallBackCull,
  isKingEscapeMode,
  onKingEscapeMode,
  kingUnlitShare,
} from '../kings/surface';
import { torchFlicker } from '../architecture/loader';
import { createBay1TorchFlame, type Bay1FlameRig } from './flame';
import type { LightmapMeta } from './rgbm';

export const BAY1_BASE_URL = '/assets/gallery/bay1';
export const KING1_MULTI_SHEETS_BASE_URL = '/assets/gallery/architecture/king1';

const KING1_SUM_VERTEX = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4( position.xy, 0.0, 1.0 );
}`;

const KING1_SUM_FRAGMENT = `
uniform sampler2D tLayer;
uniform float uScale;
varying vec2 vUv;
void main() {
  vec4 t = texture2D( tLayer, vUv );
  float a2 = t.a * t.a;
  gl_FragColor = vec4( t.rgb * a2 * a2 * uScale, 1.0 );
}`;

/** Lamp colour used by bake_bay1_lightmap.py when lightColor is omitted from the lightmap JSON. */
export const BAY1_BAKE_LAMP_COLOR: readonly [number, number, number] = [1.0, 0.5, 0.15];

/** World-space probe centre for King 1 (chest height, standing on plinth left 1). */
export const KING1_CAPTURE_POSITION: readonly [number, number, number] = [-3.85, -1.05, -75.4];

export interface Bay1PartDef {
  readonly id: string;
  readonly partId: string;
  readonly glb: string;
  readonly albedo: string;
  readonly normal: string;
  readonly orm: string;
}

export const BAY1_PARTS: readonly Bay1PartDef[] = [
  {
    id: 'king_left1',
    partId: 'gallery.gold-kings-eight-designs',
    glb: `${BAY1_BASE_URL}/king_left1.glb`,
    albedo: `${BAY1_BASE_URL}/maps/king_left1_albedo.png`,
    normal: `${BAY1_BASE_URL}/maps/king_left1_normal.png`,
    orm: `${BAY1_BASE_URL}/maps/king_left1_orm.png`,
  },
] as const;

export const BAY1_FIRE_POSITION: readonly [number, number, number] = [-3.4, -1.0, -77.35];

export interface LoadedGalleryBay1 {
  readonly group: THREE.Group;
  readonly meshes: THREE.Mesh[];
  readonly flame: Bay1FlameRig;
  readonly lightmapMeta: LightmapMeta;
  readonly setTorchLit: (lit: boolean, tick?: number) => void;
  readonly setLitTorches: (litFlags: readonly boolean[], timeS?: number) => void;
  readonly dispose: () => void;
}

function loadTexture(
  loader: THREE.TextureLoader,
  url: string,
  colorSpace: THREE.ColorSpace,
  flipY: boolean,
): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (tex) => {
        tex.colorSpace = colorSpace;
        tex.flipY = flipY;
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      reject,
    );
  });
}

/**
 * Loads the built Blender Bay Left 1 assets (.glb models, PBR PNG maps, and Phase 0
 * RGBM-power-4 lightmaps in group 'fires') from the site's own local public/ folder.
 */
export async function loadGalleryBay1(
  options: { seed?: number; baseUrl?: string; envCapture?: GalleryEnvCapture } = {},
): Promise<LoadedGalleryBay1> {
  const seed = options.seed ?? 1;
  const baseUrl = options.baseUrl ?? BAY1_BASE_URL;
  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();

  const king1MetaRes = await fetch(`${baseUrl}/fires_left2_king1.json`);
  if (!king1MetaRes.ok) {
    throw new Error(`Failed to load King 1 lightmap metadata: ${king1MetaRes.status}`);
  }
  const king1LightmapMeta = (await king1MetaRes.json()) as LightmapMeta;

  // Load Phase 0 RGBM power 4 lightmap: linear color space, unassociated alpha, top row first (flipY = false for glTF UV1)
  const king1LmTex = await loadTexture(texLoader, `${baseUrl}/fires_left2_king1.png`, THREE.NoColorSpace, false);
  king1LmTex.premultiplyAlpha = false;
  king1LmTex.generateMipmaps = false;
  king1LmTex.minFilter = THREE.LinearFilter;
  king1LmTex.magFilter = THREE.LinearFilter;
  king1LmTex.needsUpdate = true;

  // Prefer bay1's own 5-torch King 1 sheets (${baseUrl}/sheets.json) baked on his current mesh with the hall's
  // 500 W flame emitter; fall back to architecture's sheets or single fires_left2_king1.png if absent.
  const KING1_MODEL_COMMIT = 'e3f9fe8';
  let multiSheets: Array<{ torchIndex: number; range: number; tex: THREE.Texture }> | null = null;
  let multiLampColor: readonly [number, number, number] = [1.0, 0.6, 0.27];
  for (const [sheetsBase, requireCommit] of [
    [baseUrl, false] as const,
    [KING1_MULTI_SHEETS_BASE_URL, true] as const,
  ]) {
    if (multiSheets) break;
    try {
      const sheetsRes = await fetch(`${sheetsBase}/sheets.json`);
      if (sheetsRes.ok) {
        const sheetsDoc = (await sheetsRes.json()) as {
          model?: string;
          lightColor?: [number, number, number];
          sheets: Array<{ file: string; torchIndex: number; range: number }>;
        };
        const modelMatches =
          !requireCommit || (typeof sheetsDoc.model === 'string' && sheetsDoc.model.includes(KING1_MODEL_COMMIT));
        if (modelMatches && Array.isArray(sheetsDoc.sheets) && sheetsDoc.sheets.length > 0) {
          if (Array.isArray(sheetsDoc.lightColor) && sheetsDoc.lightColor.length === 3) {
            multiLampColor = sheetsDoc.lightColor;
          }
          multiSheets = await Promise.all(
            sheetsDoc.sheets.map(async (s) => {
              const tex = await loadTexture(
                texLoader,
                `${sheetsBase}/${s.file}`,
                THREE.NoColorSpace,
                false,
              );
              tex.premultiplyAlpha = false;
              tex.generateMipmaps = false;
              tex.minFilter = THREE.LinearFilter;
              tex.magFilter = THREE.LinearFilter;
              tex.needsUpdate = true;
              return { torchIndex: s.torchIndex, range: s.range, tex };
            }),
          );
        }
      }
    } catch {
      multiSheets = null;
    }
  }

  let sumTarget: THREE.WebGLRenderTarget | null = null;
  let sumScene: THREE.Scene | null = null;
  let sumCamera: THREE.OrthographicCamera | null = null;
  let sumDirty = true;
  let hasSummed = false;
  const multiLayerMats: Array<{ torchIndex: number; range: number; mat: THREE.ShaderMaterial }> = [];

  const extraDisposables: Array<{ dispose(): void }> = [];
  if (multiSheets && multiSheets.length > 0) {
    sumTarget = new THREE.WebGLRenderTarget(512, 512, {
      type: THREE.HalfFloatType,
      format: THREE.RGBAFormat,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
      stencilBuffer: false,
    });
    sumTarget.texture.colorSpace = THREE.NoColorSpace;
    sumTarget.texture.flipY = false;
    sumScene = new THREE.Scene();
    sumCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const sumGeom = new THREE.PlaneGeometry(2, 2);
    extraDisposables.push(sumTarget, sumGeom);
    for (const s of multiSheets) {
      extraDisposables.push(s.tex);
      const lmat = new THREE.ShaderMaterial({
        uniforms: { tLayer: { value: s.tex }, uScale: { value: 0 } },
        vertexShader: KING1_SUM_VERTEX,
        fragmentShader: KING1_SUM_FRAGMENT,
        blending: THREE.AdditiveBlending,
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
      });
      const quad = new THREE.Mesh(sumGeom, lmat);
      quad.frustumCulled = false;
      lmat.visible = false;
      sumScene.add(quad);
      multiLayerMats.push({ torchIndex: s.torchIndex, range: s.range, mat: lmat });
      extraDisposables.push(lmat);
    }
  }

  // quality3 trial 148b: per-torch fading unlit clear + faint emissive floor on king materials; 0 in escape or full firelight.
  const clearScratch = new THREE.Color();
  const kingMaterials: THREE.MeshStandardMaterial[] = [];
  let unlitShare = 0;
  let lastAppliedShare = -1;

  const syncKingUnlitEmissive = (share: number): void => {
    for (const m of kingMaterials) {
      if (share <= 0) {
        m.emissive.setRGB(0, 0, 0);
      } else {
        m.emissive.copy(KING_UNLIT_EMISSIVE_FLOOR).multiplyScalar(share);
      }
    }
  };

  const sumKing1Layers = (renderer: THREE.WebGLRenderer): void => {
    const effectiveShare = isKingEscapeMode() ? 0 : unlitShare;
    if (effectiveShare !== lastAppliedShare) {
      syncKingUnlitEmissive(effectiveShare);
    }
    if ((!sumDirty && effectiveShare === lastAppliedShare) || !sumTarget || !sumScene || !sumCamera) return;
    sumDirty = false;
    lastAppliedShare = effectiveShare;
    hasSummed = true;
    const prevTarget = renderer.getRenderTarget();
    const prevXr = renderer.xr.enabled;
    const prevShadow = renderer.shadowMap.autoUpdate;
    const prevAutoClear = renderer.autoClear;
    const prevClear = new THREE.Color();
    renderer.getClearColor(prevClear);
    const prevAlpha = renderer.getClearAlpha();
    renderer.xr.enabled = false;
    renderer.shadowMap.autoUpdate = false;
    renderer.autoClear = true;
    renderer.setRenderTarget(sumTarget);
    if (effectiveShare <= 0) {
      renderer.setClearColor(0x000000, 1);
    } else {
      clearScratch.copy(KING_UNLIT_CLEAR_COLOR).multiplyScalar(effectiveShare);
      renderer.setClearColor(clearScratch, 1);
    }
    renderer.clear();
    renderer.render(sumScene, sumCamera);
    renderer.setRenderTarget(prevTarget);
    renderer.setClearColor(prevClear, prevAlpha);
    renderer.autoClear = prevAutoClear;
    renderer.shadowMap.autoUpdate = prevShadow;
    renderer.xr.enabled = prevXr;
  };

  const usingMultiSheets = Boolean(sumTarget);
  const king1LmUniforms = createGalleryLightUniforms({
    lightTex: sumTarget ? sumTarget.texture : king1LmTex,
    range: usingMultiSheets ? 1.0 : king1LightmapMeta.range,
    intensity: 1.0,
    bakeLampColor: usingMultiSheets
      ? multiLampColor
      : (king1LightmapMeta.lightColor ?? BAY1_BAKE_LAMP_COLOR),
  });
  if (usingMultiSheets) {
    king1LmUniforms.uGalleryTint.value.copy(
      computeBakeTint(GALLERY_LIGHTING_CONFIG.flameColorLinear, multiLampColor),
    );
  }

  const group = new THREE.Group();
  group.name = 'gallery_bay_left_1_built';
  group.userData = {
    standin: false,
    builtBy: 'blender',
    bay: 'bay_left_1',
    areaId: '7',
    unit: 'gallery',
  };

  const meshes: THREE.Mesh[] = [];
  const disposables: Array<{ dispose(): void }> = [king1LmTex, ...extraDisposables];

  for (const part of BAY1_PARTS) {
    const glbUrl = part.glb.replace(BAY1_BASE_URL, baseUrl);
    const albUrl = part.albedo.replace(BAY1_BASE_URL, baseUrl);
    const norUrl = part.normal.replace(BAY1_BASE_URL, baseUrl);
    const ormUrl = part.orm.replace(BAY1_BASE_URL, baseUrl);

    const [gltf, albedoTex, normalTex, ormTex] = await Promise.all([
      gltfLoader.loadAsync(glbUrl),
      loadTexture(texLoader, albUrl, THREE.SRGBColorSpace, false),
      loadTexture(texLoader, norUrl, THREE.NoColorSpace, false),
      loadTexture(texLoader, ormUrl, THREE.NoColorSpace, false),
    ]);
    disposables.push(albedoTex, normalTex, ormTex);

    const mat = new THREE.MeshStandardMaterial({
      name: `bay1_${part.id}_mat`,
      map: albedoTex,
      normalMap: normalTex,
      normalScale: new THREE.Vector2(KING_NORMAL_SCALE, KING_NORMAL_SCALE),
      aoMap: ormTex,
      aoMapIntensity: 1.0,
      roughnessMap: ormTex,
      roughness: 1.0,
      metalnessMap: ormTex,
      metalness: 1.0,
    });
    applyGalleryFireLight(mat, {
      uniforms: king1LmUniforms,
      instanced: false,
      decodeRgbmPow4: !usingMultiSheets,
    });
    if (part.id === 'king_left1') {
      applyKingSatinGold(mat, { ...KING_TUNE_DEFAULT, scepterDetail: true });
      kingMaterials.push(mat);
    }
    disposables.push(mat);

    let hookedSum = false;
    gltf.scene.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.material = mat;
        child.castShadow = false;
        child.receiveShadow = false;
        const applyEscIdx = part.id === 'king_left1' ? attachEscapeWallBackCull(child, disposables) : null;
        onKingEscapeMode((esc) => {
          child.renderOrder = esc ? 0 : -2;
          applyEscIdx?.(esc);
        });
        const bayPartStandIn = isPartStandIn(part.partId);
        child.userData = {
          standin: bayPartStandIn,
          isStandIn: bayPartStandIn,
          builtBy: 'blender',
          bay: 'bay_left_1',
          areaId: '7',
          unit: 'gallery',
          partId: part.partId,
        };
        if (usingMultiSheets && !hookedSum) {
          hookedSum = true;
          const prevRender = child.onBeforeRender;
          child.onBeforeRender = function (renderer, scene, camera, geometry, material, grp) {
            sumKing1Layers(renderer);
            prevRender.call(this, renderer, scene, camera, geometry, material, grp);
          };
        }
        meshes.push(child);
        disposables.push(child.geometry);
      }
    });

    gltf.scene.name = `bay1_${part.id}`;
    group.add(gltf.scene);

    if (options.envCapture) {
      if (usingMultiSheets) {
        options.envCapture.registerFlush((renderer) => sumKing1Layers(renderer));
      }
      options.envCapture.registerGoldTarget({
        id: 'king_left1',
        object: gltf.scene,
        position: KING1_CAPTURE_POSITION,
        materials: [mat],
        uniforms: king1LmUniforms,
      });
    }
  }

  const flame = createBay1TorchFlame(king1LightmapMeta.firePosition ?? BAY1_FIRE_POSITION, seed);
  group.add(flame.group, flame.light);

  const setTorchLit = (lit: boolean, tick = 0): void => {
    const flicker = flame.update(lit, tick);
    if (!usingMultiSheets) {
      king1LmUniforms.uGalleryIntensity.value = lit ? flicker : 0.0;
    } else {
      let changed = !hasSummed;
      for (const lm of multiLayerMats) {
        if (lm.torchIndex === 0) {
          const nextScale = lit ? lm.range * flicker : 0;
          if (lm.mat.visible !== lit || lm.mat.uniforms.uScale!.value !== nextScale) {
            lm.mat.visible = lit;
            lm.mat.uniforms.uScale!.value = nextScale;
            changed = true;
          }
        }
      }
      const nextShare = !lit && multiLayerMats.every((lm) => !lm.mat.visible) ? 1 : 0;
      if (unlitShare !== nextShare) {
        unlitShare = nextShare;
        changed = true;
      }
      if (changed) sumDirty = true;
    }
  };

  const setLitTorches = (litFlags: readonly boolean[], timeS = 0): void => {
    const tick = Math.round(timeS * 60);
    flame.update(Boolean(litFlags[0]), tick);
    if (!usingMultiSheets) {
      king1LmUniforms.uGalleryIntensity.value = litFlags[0] ? torchFlicker(0, timeS) : 0.0;
      return;
    }
    let changed = !hasSummed;
    const nextShare = kingUnlitShare(litFlags);
    if (unlitShare !== nextShare) {
      unlitShare = nextShare;
      changed = true;
    }
    for (const lm of multiLayerMats) {
      const on = Boolean(litFlags[lm.torchIndex]);
      const nextScale = on ? lm.range * torchFlicker(lm.torchIndex, timeS) : 0;
      if (lm.mat.visible !== on || lm.mat.uniforms.uScale!.value !== nextScale) {
        lm.mat.visible = on;
        lm.mat.uniforms.uScale!.value = nextScale;
        changed = true;
      }
    }
    if (changed) sumDirty = true;
  };

  return {
    group,
    meshes,
    flame,
    lightmapMeta: king1LightmapMeta,
    setTorchLit,
    setLitTorches,
    dispose: () => {
      flame.dispose();
      for (const d of disposables) d.dispose();
    },
  };
}
