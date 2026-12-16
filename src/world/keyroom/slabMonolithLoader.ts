// Built asset loader for Area 6 ceiling slab monolith dress (`keyroom.slab-monolith-dress`).
// Loads `public/assets/keyroom/slab_monolith_dress.glb` (`keyroom_slab_monolith_dress`)
// and its 512x512 WebP chiseled sandstone maps built by `pipeline/keyroom/build_slab_monolith_dress.py`.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const KEYROOM_SLAB_MONOLITH_ASSET_PATH = '/assets/keyroom/slab_monolith_dress.glb' as const;
export const KEYROOM_SLAB_MONOLITH_ALBEDO_PATH = '/assets/keyroom/slab_monolith_albedo.webp' as const;
export const KEYROOM_SLAB_MONOLITH_NORMAL_PATH = '/assets/keyroom/slab_monolith_normal.webp' as const;

export interface LoadedKeyroomSlabMonolithAsset {
  readonly geometry: THREE.BufferGeometry;
  readonly albedoMap: THREE.Texture;
  readonly normalMap: THREE.Texture;
  readonly dispose: () => void;
}

function loadTex(url: string, colorSpace: THREE.ColorSpace): Promise<THREE.Texture> {
  const loader = new THREE.TextureLoader();
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (tex) => {
        tex.colorSpace = colorSpace;
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.anisotropy = 4;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      (err) => reject(err),
    );
  });
}

export function loadKeyroomSlabMonolithAsset(): Promise<LoadedKeyroomSlabMonolithAsset | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(null);
  }
  const gltfLoader = new GLTFLoader();
  const glbPromise = new Promise<THREE.BufferGeometry>((resolve, reject) => {
    gltfLoader.load(
      KEYROOM_SLAB_MONOLITH_ASSET_PATH,
      (gltf) => {
        let geometry: THREE.BufferGeometry | null = null;
        gltf.scene.traverse((obj) => {
          if (!geometry && obj instanceof THREE.Mesh && obj.geometry instanceof THREE.BufferGeometry) {
            geometry = obj.geometry.clone();
          }
        });
        if (!geometry) {
          reject(new Error(`No mesh geometry found in ${KEYROOM_SLAB_MONOLITH_ASSET_PATH}`));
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
    loadTex(KEYROOM_SLAB_MONOLITH_ALBEDO_PATH, THREE.SRGBColorSpace),
    loadTex(KEYROOM_SLAB_MONOLITH_NORMAL_PATH, THREE.NoColorSpace),
  ]).then(([geometry, albedoMap, normalMap]) => ({
    geometry,
    albedoMap,
    normalMap,
    dispose: () => {
      geometry.dispose();
      albedoMap.dispose();
      normalMap.dispose();
    },
  }));
}
