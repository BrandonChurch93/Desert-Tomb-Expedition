// Built asset loader for Area 6 exit doorway haze (`keyroom.exit-haze`).
// Loads `public/assets/keyroom/exit_haze.glb` (`keyroom_exit_haze` 1.65 x 2.25 m card)
// and `public/assets/keyroom/exit_haze.webp` (256x256 RGBA volumetric dusty haze &
// diagonal golden torchlight shafts) built by `pipeline/keyroom/build_exit_haze.py`.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const KEYROOM_EXIT_HAZE_ASSET_PATH = '/assets/keyroom/exit_haze.glb' as const;
export const KEYROOM_EXIT_HAZE_MAP_PATH = '/assets/keyroom/exit_haze.webp' as const;

export interface LoadedKeyroomExitHazeAsset {
  readonly geometry: THREE.BufferGeometry;
  readonly map: THREE.Texture;
  readonly dispose: () => void;
}

export function loadKeyroomExitHazeAsset(): Promise<LoadedKeyroomExitHazeAsset | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(null);
  }
  const gltfLoader = new GLTFLoader();
  const glbPromise = new Promise<THREE.BufferGeometry>((resolve, reject) => {
    gltfLoader.load(
      KEYROOM_EXIT_HAZE_ASSET_PATH,
      (gltf) => {
        let geometry: THREE.BufferGeometry | null = null;
        gltf.scene.traverse((obj) => {
          if (!geometry && obj instanceof THREE.Mesh && obj.geometry instanceof THREE.BufferGeometry) {
            geometry = obj.geometry.clone();
          }
        });
        if (!geometry) {
          reject(new Error(`No mesh geometry found in ${KEYROOM_EXIT_HAZE_ASSET_PATH}`));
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
      KEYROOM_EXIT_HAZE_MAP_PATH,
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
