// Built asset loader for Area 6 exit doorway atmospheric haze & diagonal
// torchlight shafts (`keyroom_exit_haze`).
// Loads `public/assets/keyroom/exit_haze.glb` and `public/assets/keyroom/exit_haze_rgba.png`
// generated deterministically by `pipeline/keyroom/build_exit_haze.mjs`.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const KEYROOM_EXIT_HAZE_ASSET_PATH = '/assets/keyroom/exit_haze.glb' as const;
export const KEYROOM_EXIT_HAZE_MAP_PATH = '/assets/keyroom/exit_haze_rgba.png' as const;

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
  const texLoader = new THREE.TextureLoader();

  const glbPromise = new Promise<THREE.BufferGeometry>((resolve, reject) => {
    gltfLoader.load(
      KEYROOM_EXIT_HAZE_ASSET_PATH,
      (gltf) => {
        const meshes: THREE.Mesh[] = [];
        gltf.scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh && obj.geometry instanceof THREE.BufferGeometry) {
            meshes.push(obj);
          }
        });
        if (meshes.length === 0) {
          reject(new Error(`No mesh geometry found in ${KEYROOM_EXIT_HAZE_ASSET_PATH}`));
          return;
        }
        resolve(meshes[0].geometry.clone());
      },
      undefined,
      (err) => reject(err),
    );
  });

  const mapPromise = new Promise<THREE.Texture>((resolve, reject) => {
    texLoader.load(
      KEYROOM_EXIT_HAZE_MAP_PATH,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.generateMipmaps = true;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      (err) => reject(err),
    );
  });

  return Promise.all([glbPromise, mapPromise]).then(([geometry, map]) => ({
    geometry,
    map,
    dispose: () => {
      geometry.dispose();
      map.dispose();
    },
  }));
}
