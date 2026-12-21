// Built asset loader for Area 2 slot canyon (front.slot-canyon).
// Loads the exported GLB mesh and data-backed sandstone strata surface maps from public/assets/front/.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const SLOT_CANYON_ASSET_PATHS = {
  glb: '/assets/front/slot_canyon.glb',
  albedo: '/assets/front/slot_canyon_albedo.png',
  normal: '/assets/front/slot_canyon_normal.png',
  orm: '/assets/front/slot_canyon_orm.png',
} as const;

export interface LoadedSlotCanyonAsset {
  readonly geometry: THREE.BufferGeometry;
  readonly albedoMap: THREE.Texture;
  readonly normalMap: THREE.Texture | null;
  readonly ormMap: THREE.Texture;
  readonly dispose: () => void;
}

function loadTexture(loader: THREE.TextureLoader, url: string, srgb: boolean): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (tex) => {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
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
            found = obj.geometry;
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

export async function loadSlotCanyonAsset(): Promise<LoadedSlotCanyonAsset> {
  const texLoader = new THREE.TextureLoader();
  // Ruling 538kl item 3: canyonRock is an unlit MeshBasicMaterial and does not sample a normalMap
  // at playable or film detail, so skip fetching slot_canyon_normal.png (file kept on disk).
  const [geometry, albedoMap, ormMap] = await Promise.all([
    loadGlbGeometry(SLOT_CANYON_ASSET_PATHS.glb),
    loadTexture(texLoader, SLOT_CANYON_ASSET_PATHS.albedo, true),
    loadTexture(texLoader, SLOT_CANYON_ASSET_PATHS.orm, false),
  ]);

  return {
    geometry,
    albedoMap,
    normalMap: null,
    ormMap,
    dispose: () => {
      geometry.dispose();
      albedoMap.dispose();
      ormMap.dispose();
    },
  };
}
