// Built asset loader for Area 6 gear recess sill, jamb, and lintel ashlar frame (`keyroom.recess-sill-stone`).
// Loads `public/assets/keyroom/recess_sill_stone.glb` (`keyroom_recess_sill_stone`)
// and its 512x512 WebP chiseled sandstone maps built by `pipeline/keyroom/build_recess_sill_stone.py`.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const KEYROOM_RECESS_SILL_ASSET_PATH = '/assets/keyroom/recess_sill_stone.glb' as const;
export const KEYROOM_RECESS_SILL_ALBEDO_PATH = '/assets/keyroom/recess_sill_albedo.webp' as const;
export const KEYROOM_RECESS_SILL_NORMAL_PATH = '/assets/keyroom/recess_sill_normal.webp' as const;

export interface LoadedKeyroomRecessSillAsset {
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
        tex.repeat.set(2, 2);
        tex.anisotropy = 4;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      (err) => reject(err),
    );
  });
}

export function loadKeyroomRecessSillAsset(): Promise<LoadedKeyroomRecessSillAsset | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(null);
  }
  const gltfLoader = new GLTFLoader();
  const glbPromise = new Promise<THREE.BufferGeometry>((resolve, reject) => {
    gltfLoader.load(
      KEYROOM_RECESS_SILL_ASSET_PATH,
      (gltf) => {
        let geometry: THREE.BufferGeometry | null = null;
        gltf.scene.traverse((obj) => {
          if (!geometry && obj instanceof THREE.Mesh && obj.geometry instanceof THREE.BufferGeometry) {
            geometry = obj.geometry.clone();
          }
        });
        if (!geometry) {
          reject(new Error(`No mesh geometry found in ${KEYROOM_RECESS_SILL_ASSET_PATH}`));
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
    loadTex(KEYROOM_RECESS_SILL_ALBEDO_PATH, THREE.SRGBColorSpace),
    loadTex(KEYROOM_RECESS_SILL_NORMAL_PATH, THREE.NoColorSpace),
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
