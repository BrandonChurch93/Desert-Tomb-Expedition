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
  {
    id: 'plinth_left1',
    partId: 'gallery.plinths-under-the-kings',
    glb: `${BAY1_BASE_URL}/plinth_left1.glb`,
    albedo: `${BAY1_BASE_URL}/maps/plinth_left1_albedo.png`,
    normal: `${BAY1_BASE_URL}/maps/plinth_left1_normal.png`,
    orm: `${BAY1_BASE_URL}/maps/plinth_left1_orm.png`,
  },
  {
    id: 'pillar_left2',
    partId: 'pillars.painted-gilded-columns-and-pillars',
    glb: `${BAY1_BASE_URL}/pillar_left2.glb`,
    albedo: `${BAY1_BASE_URL}/maps/pillar_left2_albedo.png`,
    normal: `${BAY1_BASE_URL}/maps/pillar_left2_normal.png`,
    orm: `${BAY1_BASE_URL}/maps/pillar_left2_orm.png`,
  },
  {
    id: 'torch_left2',
    partId: 'ramp.wall-torches-in-holders',
    glb: `${BAY1_BASE_URL}/torch_left2.glb`,
    albedo: `${BAY1_BASE_URL}/maps/torch_left2_albedo.png`,
    normal: `${BAY1_BASE_URL}/maps/torch_left2_normal.png`,
    orm: `${BAY1_BASE_URL}/maps/torch_left2_orm.png`,
  },
  {
    id: 'wall_left_bay1',
    partId: 'gallery.painted-side-walls-of-the-gallery',
    glb: `${BAY1_BASE_URL}/wall_left_bay1.glb`,
    albedo: `${BAY1_BASE_URL}/maps/wall_left_bay1_albedo.png`,
    normal: `${BAY1_BASE_URL}/maps/wall_left_bay1_normal.png`,
    orm: `${BAY1_BASE_URL}/maps/wall_left_bay1_orm.png`,
  },
  {
    id: 'floor_bay1',
    partId: 'ramp.stone-floor-slabs',
    glb: `${BAY1_BASE_URL}/floor_bay1.glb`,
    albedo: `${BAY1_BASE_URL}/maps/floor_bay1_albedo.png`,
    normal: `${BAY1_BASE_URL}/maps/floor_bay1_normal.png`,
    orm: `${BAY1_BASE_URL}/maps/floor_bay1_orm.png`,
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

  const [metaRes, king1MetaRes] = await Promise.all([
    fetch(`${baseUrl}/fires_left2.json`),
    fetch(`${baseUrl}/fires_left2_king1.json`),
  ]);
  if (!metaRes.ok) {
    throw new Error(`Failed to load Bay Left 1 lightmap metadata: ${metaRes.status}`);
  }
  if (!king1MetaRes.ok) {
    throw new Error(`Failed to load King 1 lightmap metadata: ${king1MetaRes.status}`);
  }
  const lightmapMeta = (await metaRes.json()) as LightmapMeta;
  const king1LightmapMeta = (await king1MetaRes.json()) as LightmapMeta;

  // Load Phase 0 RGBM power 4 lightmaps: linear color space, unassociated alpha, top row first (flipY = false for glTF UV1)
  const [lmTex, king1LmTex] = await Promise.all([
    loadTexture(texLoader, `${baseUrl}/fires_left2.png`, THREE.NoColorSpace, false),
    loadTexture(texLoader, `${baseUrl}/fires_left2_king1.png`, THREE.NoColorSpace, false),
  ]);
  for (const t of [lmTex, king1LmTex]) {
    t.premultiplyAlpha = false;
    t.generateMipmaps = false;
    t.minFilter = THREE.LinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.needsUpdate = true;
  }

  const lmUniforms = createGalleryLightUniforms({
    lightTex: lmTex,
    range: lightmapMeta.range,
    intensity: 1.0,
    bakeLampColor: lightmapMeta.lightColor ?? BAY1_BAKE_LAMP_COLOR,
  });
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
  const disposables: Array<{ dispose(): void }> = [lmTex, king1LmTex];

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
      normalScale: new THREE.Vector2(1.0, 1.0),
      aoMap: ormTex,
      aoMapIntensity: 0.7,
      roughnessMap: ormTex,
      roughness: 1.0,
      metalnessMap: ormTex,
      metalness: 1.0,
    });
    applyGalleryFireLight(mat, {
      uniforms: part.id === 'king_left1' ? king1LmUniforms : lmUniforms,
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
      if (part.id === 'king_left1') {
        options.envCapture.registerGoldTarget({
          id: 'king_left1',
          object: gltf.scene,
          position: KING1_CAPTURE_POSITION,
          materials: [mat],
        });
      } else {
        options.envCapture.registerMaterial(mat);
      }
    }
  }

  const flame = createBay1TorchFlame(lightmapMeta.firePosition ?? BAY1_FIRE_POSITION, seed);
  group.add(flame.group, flame.light);

  const setTorchLit = (lit: boolean, tick = 0): void => {
    const flicker = flame.update(lit, tick);
    const intensity = lit ? flicker : 0.0;
    lmUniforms.uGalleryIntensity.value = intensity;
    king1LmUniforms.uGalleryIntensity.value = intensity;
  };

  return {
    group,
    meshes,
    flame,
    lightmapMeta,
    setTorchLit,
    dispose: () => {
      flame.dispose();
      for (const d of disposables) d.dispose();
    },
  };
}
