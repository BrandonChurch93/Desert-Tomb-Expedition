// Built asset loader for Area 2 falling sand curtain wisps (front_sand_wisp_1).
// Loads sand_wisps.glb built by pipeline/blender/front/build_sand_wisps.py and reuses shared falling_sand maps.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const SAND_WISPS_ASSET_PATH = '/assets/front/sand_wisps.glb' as const;

export interface LoadedSandWispsAsset {
  readonly geometry: THREE.BufferGeometry;
  readonly dispose: () => void;
}

export function loadSandWispsAsset(): Promise<LoadedSandWispsAsset> {
  const gltfLoader = new GLTFLoader();
  return new Promise((resolve, reject) => {
    gltfLoader.load(
      SAND_WISPS_ASSET_PATH,
      (gltf) => {
        const meshes: THREE.Mesh[] = [];
        gltf.scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh && obj.geometry instanceof THREE.BufferGeometry) {
            meshes.push(obj);
          }
        });
        if (meshes.length === 0) {
          reject(new Error(`No mesh geometry found in ${SAND_WISPS_ASSET_PATH}`));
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
