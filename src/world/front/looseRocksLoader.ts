// Built asset loader for Area 2 loose canyon-mouth sandstone boulders (front.loose-rocks-and-boulders).
// Loads loose_rocks.glb built by pipeline/blender/front/build_loose_rocks.py and reuses slot_canyon PBR maps.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const LOOSE_ROCKS_ASSET_PATH = '/assets/front/loose_rocks.glb' as const;

export interface LoadedLooseRocksAsset {
  readonly geometry: THREE.BufferGeometry;
  readonly dispose: () => void;
}

export function loadLooseRocksAsset(): Promise<LoadedLooseRocksAsset> {
  const gltfLoader = new GLTFLoader();
  return new Promise((resolve, reject) => {
    gltfLoader.load(
      LOOSE_ROCKS_ASSET_PATH,
      (gltf) => {
        const meshes: THREE.Mesh[] = [];
        gltf.scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh && obj.geometry instanceof THREE.BufferGeometry) {
            meshes.push(obj);
          }
        });
        if (meshes.length === 0) {
          reject(new Error(`No mesh geometry found in ${LOOSE_ROCKS_ASSET_PATH}`));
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
