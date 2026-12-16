// Built asset loader for Area 2 court sand drifts & flagstones (front.sand-drifts-heaps-and-cones).
// Loads the exported GLB mesh and data-backed PBR surface maps built by pipeline/blender/front/build_sand_drifts.py.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const SAND_DRIFTS_ASSET_PATHS = {
  glb: '/assets/front/sand_drifts.glb',
  groundGlb: '/assets/front/canyon_court_ground.glb',
  albedo: '/assets/front/sand_drifts_albedo.png',
  normal: '/assets/front/sand_drifts_normal.png',
  orm: '/assets/front/sand_drifts_orm.png',
} as const;

export interface LoadedSandDriftsAsset {
  readonly geometry: THREE.BufferGeometry;
  readonly groundGeometry: THREE.BufferGeometry;
  readonly albedoMap: THREE.Texture;
  readonly normalMap: THREE.Texture;
  readonly ormMap: THREE.Texture;
  readonly dispose: () => void;
}

function loadTexture(loader: THREE.TextureLoader, url: string, srgb: boolean): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (tex) => {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.flipY = false;
        tex.anisotropy = 4;
        tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      (err) => reject(err),
    );
  });
}

function loadGlbGeometry(url: string): Promise<THREE.BufferGeometry> {
  const gltfLoader = new GLTFLoader();
  return new Promise((resolve, reject) => {
    gltfLoader.load(
      url,
      (gltf) => {
        let found: THREE.BufferGeometry | null = null;
        gltf.scene.traverse((obj) => {
          if (!found && obj instanceof THREE.Mesh && obj.geometry instanceof THREE.BufferGeometry) {
            found = obj.geometry.clone();
          }
        });
        if (!found) {
          reject(new Error(`No mesh geometry found in ${url}`));
          return;
        }
        resolve(found);
      },
      undefined,
      (err) => reject(err),
    );
  });
}

export async function loadSandDriftsAsset(): Promise<LoadedSandDriftsAsset> {
  const texLoader = new THREE.TextureLoader();
  const [geometry, groundGeometry, albedoMap, normalMap, ormMap] = await Promise.all([
    loadGlbGeometry(SAND_DRIFTS_ASSET_PATHS.glb),
    loadGlbGeometry(SAND_DRIFTS_ASSET_PATHS.groundGlb),
    loadTexture(texLoader, SAND_DRIFTS_ASSET_PATHS.albedo, true),
    loadTexture(texLoader, SAND_DRIFTS_ASSET_PATHS.normal, false),
    loadTexture(texLoader, SAND_DRIFTS_ASSET_PATHS.orm, false),
  ]);

  return {
    geometry,
    groundGeometry,
    albedoMap,
    normalMap,
    ormMap,
    dispose: () => {
      geometry.dispose();
      groundGeometry.dispose();
      albedoMap.dispose();
      normalMap.dispose();
      ormMap.dispose();
    },
  };
}
