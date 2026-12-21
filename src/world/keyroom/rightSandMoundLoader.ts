// Built asset loader for Area 6 floor sand mound and wall/pedestal drifts (`keyroom.right-sand-mound`).
// Loads `public/assets/keyroom/right_sand_mound.glb` (`keyroom_right_sand_mound`)
// and its 512x512 RGBA feathered desert sand WebP map built by `pipeline/keyroom/build_right_sand_mound.py`.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const KEYROOM_RIGHT_SAND_MOUND_ASSET_PATH = '/assets/keyroom/right_sand_mound.glb' as const;
export const KEYROOM_RIGHT_SAND_MOUND_ALBEDO_PATH = '/assets/keyroom/right_sand_mound_albedo.webp' as const;

export interface LoadedKeyroomRightSandMoundAsset {
  readonly geometry: THREE.BufferGeometry;
  readonly albedoMap: THREE.Texture;
  readonly dispose: () => void;
}

function loadTex(url: string): Promise<THREE.Texture> {
  const loader = new THREE.TextureLoader();
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.anisotropy = 4;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      (err) => reject(err),
    );
  });
}

export function loadKeyroomRightSandMoundAsset(): Promise<LoadedKeyroomRightSandMoundAsset | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(null);
  }
  const gltfLoader = new GLTFLoader();
  const glbPromise = new Promise<THREE.BufferGeometry>((resolve, reject) => {
    gltfLoader.load(
      KEYROOM_RIGHT_SAND_MOUND_ASSET_PATH,
      (gltf) => {
        let geometry: THREE.BufferGeometry | null = null;
        gltf.scene.traverse((obj) => {
          if (!geometry && obj instanceof THREE.Mesh && obj.geometry instanceof THREE.BufferGeometry) {
            geometry = obj.geometry.clone();
          }
        });
        if (!geometry) {
          reject(new Error(`No mesh geometry found in ${KEYROOM_RIGHT_SAND_MOUND_ASSET_PATH}`));
          return;
        }
        resolve(geometry);
      },
      undefined,
      (err) => reject(err),
    );
  });

  return Promise.all([
    glbPromise,
    loadTex(KEYROOM_RIGHT_SAND_MOUND_ALBEDO_PATH),
  ]).then(([geometry, albedoMap]) => ({
    geometry,
    albedoMap,
    dispose: () => {
      geometry.dispose();
      albedoMap.dispose();
    },
  }));
}
