// Built asset loader for Area 6 gear-recess grease decal (`keyroom.gear-pair-one-large-and-one-small-in-a-wall-rece`).
// Loads `public/assets/keyroom/recess_grease.glb` (4 tris, sill top + front lip planes)
// and `public/assets/keyroom/recess_grease_albedo.webp` (128x128 RGBA feathered oil/grease spill)
// built by `pipeline/keyroom/build_recess_grease.py`.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const KEYROOM_RECESS_GREASE_ASSET_PATH = '/assets/keyroom/recess_grease.glb' as const;
export const KEYROOM_RECESS_GREASE_MAP_PATH = '/assets/keyroom/recess_grease_albedo.webp' as const;

export interface LoadedKeyroomRecessGreaseAsset {
  readonly geometry: THREE.BufferGeometry;
  readonly map: THREE.Texture;
  readonly dispose: () => void;
}

export function loadKeyroomRecessGreaseAsset(): Promise<LoadedKeyroomRecessGreaseAsset | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(null);
  }
  const gltfLoader = new GLTFLoader();
  const glbPromise = new Promise<THREE.BufferGeometry>((resolve, reject) => {
    gltfLoader.load(
      KEYROOM_RECESS_GREASE_ASSET_PATH,
      (gltf) => {
        let geometry: THREE.BufferGeometry | null = null;
        gltf.scene.traverse((obj) => {
          if (!geometry && obj instanceof THREE.Mesh && obj.geometry instanceof THREE.BufferGeometry) {
            geometry = obj.geometry.clone();
          }
        });
        if (!geometry) {
          reject(new Error(`No mesh geometry found in ${KEYROOM_RECESS_GREASE_ASSET_PATH}`));
          return;
        }
        resolve(geometry);
      },
      undefined,
      (err) => reject(err),
    );
  });

  const texLoader = new THREE.TextureLoader();
  const texPromise = new Promise<THREE.Texture>((resolve, reject) => {
    texLoader.load(
      KEYROOM_RECESS_GREASE_MAP_PATH,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.flipY = false;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      (err) => reject(err),
    );
  });

  return Promise.all([glbPromise, texPromise]).then(([geometry, map]) => ({
    geometry,
    map,
    dispose: () => {
      geometry.dispose();
      map.dispose();
    },
  }));
}
