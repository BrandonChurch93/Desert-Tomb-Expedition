// Built asset loader for Area 6 pouring sand curtains (`keyroom_sand_curtains`).
// Loads `public/assets/keyroom/sand_curtains.glb` built by
// `pipeline/keyroom/build_sand_curtains.mjs` and pairs it with the shared
// Blender-rendered falling-sand curtain map (`curtain_rgba.png`).

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const KEYROOM_SAND_CURTAINS_ASSET_PATH = '/assets/keyroom/sand_curtains.glb' as const;
export const KEYROOM_SAND_CURTAIN_MAP_PATH = '/assets/shared/falling_sand/curtain_rgba.png' as const;

export interface LoadedKeyroomSandCurtainsAsset {
  readonly geometry: THREE.BufferGeometry;
  readonly dispose: () => void;
}

export function loadKeyroomSandCurtainsAsset(): Promise<LoadedKeyroomSandCurtainsAsset | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(null);
  }
  const gltfLoader = new GLTFLoader();
  return new Promise((resolve, reject) => {
    gltfLoader.load(
      KEYROOM_SAND_CURTAINS_ASSET_PATH,
      (gltf) => {
        const meshes: THREE.Mesh[] = [];
        gltf.scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh && obj.geometry instanceof THREE.BufferGeometry) {
            meshes.push(obj);
          }
        });
        if (meshes.length === 0) {
          reject(new Error(`No mesh geometry found in ${KEYROOM_SAND_CURTAINS_ASSET_PATH}`));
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
