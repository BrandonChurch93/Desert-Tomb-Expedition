// Loader for Gallery Bay Left 1 (built in headless Blender 4.5.17, PBR + Cycles RGBM-pow4 lightmap).
// Loads strictly from local public/assets/gallery/bay1/ — zero external hosts, zero stand-in flags.
// Uses the unified Gallery lighting law (src/world/gallery/lighting.ts): zero constant floor,
// bake lamp colour divided out against config/look.json, and shared room capture (plus film-tier
// per-gold-hero capture for King 1).

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  applyGalleryFireLight,
  createGalleryLightUniforms,
  GALLERY_LIGHTING_CONFIG,
  type GalleryEnvCapture,
} from '../lighting';
import { createBay1TorchFlame, type Bay1FlameRig } from './flame';
import type { LightmapMeta } from './rgbm';

export const BAY1_BASE_URL = '/assets/gallery/bay1';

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

  const king1LmUniforms = createGalleryLightUniforms({
    lightTex: king1LmTex,
    range: king1LightmapMeta.range,
    intensity: 1.0,
    bakeLampColor: king1LightmapMeta.lightColor ?? BAY1_BAKE_LAMP_COLOR,
  });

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
  const disposables: Array<{ dispose(): void }> = [king1LmTex];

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
      normalScale: new THREE.Vector2(
        GALLERY_LIGHTING_CONFIG.goldNormalScale,
        GALLERY_LIGHTING_CONFIG.goldNormalScale,
      ),
      aoMap: ormTex,
      aoMapIntensity: 0.7,
      roughnessMap: ormTex,
      roughness: 1.0,
      metalnessMap: ormTex,
      metalness: 1.0,
    });
    applyGalleryFireLight(mat, {
      uniforms: king1LmUniforms,
      instanced: false,
      decodeRgbmPow4: true,
    });
    disposables.push(mat);

    gltf.scene.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.material = mat;
        child.castShadow = true;
        child.receiveShadow = true;
        // Built asset carries NO stand-in flag
        child.userData = {
          standin: false,
          builtBy: 'blender',
          bay: 'bay_left_1',
          areaId: '7',
          unit: 'gallery',
          partId: part.partId,
        };
        meshes.push(child);
        disposables.push(child.geometry);
      }
    });

    gltf.scene.name = `bay1_${part.id}`;
    group.add(gltf.scene);

    if (options.envCapture) {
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
    const intensity = lit ? flicker : 0.0;
    king1LmUniforms.uGalleryIntensity.value = intensity;
  };

  return {
    group,
    meshes,
    flame,
    lightmapMeta: king1LightmapMeta,
    setTorchLit,
    dispose: () => {
      flame.dispose();
      for (const d of disposables) d.dispose();
    },
  };
}
