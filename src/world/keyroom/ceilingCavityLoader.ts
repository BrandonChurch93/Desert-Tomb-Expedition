// Built asset loader for Area 6 recessed trap-shaft ceiling cavity (`keyroom_ceiling_cavity`).
// Loads `public/assets/keyroom/ceiling_cavity.glb` built by
// `pipeline/keyroom/build_ceiling_cavity.mjs` and pairs it at load with the
// existing deferred sandstone ashlar map (`public/assets/bridge_keyroom/blocks_albedo.png`).

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const KEYROOM_CEILING_CAVITY_ASSET_PATH = '/assets/keyroom/ceiling_cavity.glb' as const;
export const KEYROOM_CEILING_CAVITY_SURFACE_MAP_PATH = '/assets/bridge_keyroom/blocks_albedo.png' as const;

export interface LoadedKeyroomCeilingCavityAsset {
  readonly geometry: THREE.BufferGeometry;
  readonly dispose: () => void;
}

export function loadKeyroomCeilingCavityAsset(): Promise<LoadedKeyroomCeilingCavityAsset | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(null);
  }
  const gltfLoader = new GLTFLoader();
  return new Promise((resolve, reject) => {
    gltfLoader.load(
      KEYROOM_CEILING_CAVITY_ASSET_PATH,
      (gltf) => {
        const meshes: THREE.Mesh[] = [];
        gltf.scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh && obj.geometry instanceof THREE.BufferGeometry) {
            meshes.push(obj);
          }
        });
        if (meshes.length === 0) {
          reject(new Error(`No mesh geometry found in ${KEYROOM_CEILING_CAVITY_ASSET_PATH}`));
          return;
        }
        const geometry = meshes[0].geometry.clone();
        resolve({
          geometry,
          dispose: () => {
            geometry.dispose();
          },
        });
      },
      undefined,
      (err) => reject(err),
    );
  });
}
