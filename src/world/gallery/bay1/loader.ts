// Loader for Gallery Bay Left 1 (built in headless Blender 4.5.17, PBR + Cycles RGBM-pow4 lightmap).
// Loads strictly from local public/assets/gallery/bay1/ — zero external hosts, zero stand-in flags.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { createBay1TorchFlame, type Bay1FlameRig } from './flame';
import {
  applyRgbmPow4Lightmap,
  type Bay1LightmapUniforms,
  type LightmapMeta,
} from './rgbm';

export const BAY1_BASE_URL = '/assets/gallery/bay1';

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
 * RGBM-power-4 lightmap in group 'fires') from the site's own local public/ folder.
 */
export async function loadGalleryBay1(options: { seed?: number; baseUrl?: string } = {}): Promise<LoadedGalleryBay1> {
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

  const lmUniforms: Bay1LightmapUniforms = {
    uBay1Lightmap: { value: lmTex },
    uBay1Range: { value: lightmapMeta.range },
    uBay1Intensity: { value: 1.0 },
  };
  const king1LmUniforms: Bay1LightmapUniforms = {
    uBay1Lightmap: { value: king1LmTex },
    uBay1Range: { value: king1LightmapMeta.range },
    uBay1Intensity: { value: 1.0 },
  };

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
    applyRgbmPow4Lightmap(mat, part.id === 'king_left1' ? king1LmUniforms : lmUniforms);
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
  }

  const flame = createBay1TorchFlame(lightmapMeta.firePosition ?? BAY1_FIRE_POSITION, seed);
  group.add(flame.group, flame.light);

  const setTorchLit = (lit: boolean, tick = 0): void => {
    const flicker = flame.update(lit, tick);
    const intensity = lit ? flicker : 0.0;
    lmUniforms.uBay1Intensity.value = intensity;
    king1LmUniforms.uBay1Intensity.value = intensity;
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
