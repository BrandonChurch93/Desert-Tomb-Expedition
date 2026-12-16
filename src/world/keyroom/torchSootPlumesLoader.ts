// Built asset loader for Area 6 wall torch soot plumes (`keyroom.torch-soot-plumes`).
// Loads `public/assets/keyroom/torch_soot_plumes.glb` (`keyroom_torch_soot_plumes`)
// and its 256x256 RGBA feathered rising charcoal soot plume WebP built by `pipeline/keyroom/build_torch_soot_plumes.py`.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const KEYROOM_TORCH_SOOT_ASSET_PATH = '/assets/keyroom/torch_soot_plumes.glb' as const;
export const KEYROOM_TORCH_SOOT_MAP_PATH = '/assets/keyroom/torch_soot_plume.webp' as const;

export interface LoadedKeyroomTorchSootAsset {
  readonly geometry: THREE.BufferGeometry;
  readonly map: THREE.Texture;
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

export function loadKeyroomTorchSootAsset(): Promise<LoadedKeyroomTorchSootAsset | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(null);
  }
  const gltfLoader = new GLTFLoader();
  const glbPromise = new Promise<THREE.BufferGeometry>((resolve, reject) => {
    gltfLoader.load(
      KEYROOM_TORCH_SOOT_ASSET_PATH,
      (gltf) => {
        let geometry: THREE.BufferGeometry | null = null;
        gltf.scene.traverse((obj) => {
          if (!geometry && obj instanceof THREE.Mesh && obj.geometry instanceof THREE.BufferGeometry) {
            geometry = obj.geometry.clone();
          }
        });
        if (!geometry) {
          reject(new Error(`No mesh geometry found in ${KEYROOM_TORCH_SOOT_ASSET_PATH}`));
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
    loadTex(KEYROOM_TORCH_SOOT_MAP_PATH),
  ]).then(([geometry, map]) => ({
    geometry,
    map,
    dispose: () => {
      geometry.dispose();
      map.dispose();
    },
  }));
}
