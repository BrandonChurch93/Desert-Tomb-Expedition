// Built asset loader for Area 6 carved exit drop-slab (`keyroom.plain-stone-slab-doors-of-the-key-room`).
// Loads `public/assets/keyroom/exit_slab.glb` and its 512x1024 WebP PBR relief maps
// built deterministically by `pipeline/keyroom/build_exit_slab.mjs` (Ruling 538bg).

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const KEYROOM_EXIT_SLAB_ASSET_PATH = '/assets/keyroom/exit_slab.glb' as const;
export const KEYROOM_EXIT_SLAB_ALBEDO_PATH = '/assets/keyroom/exit_slab_albedo.webp' as const;
export const KEYROOM_EXIT_SLAB_NORMAL_PATH = '/assets/keyroom/exit_slab_normal.webp' as const;
export const KEYROOM_EXIT_SLAB_ROUGHNESS_PATH = '/assets/keyroom/exit_slab_roughness.webp' as const;

export interface LoadedKeyroomExitSlabAsset {
  readonly geometry: THREE.BufferGeometry;
  readonly albedoMap: THREE.Texture;
  readonly normalMap: THREE.Texture;
  readonly roughnessMap: THREE.Texture;
  readonly dispose: () => void;
}

function loadReliefTex(url: string, name: string): Promise<THREE.Texture> {
  const loader = new THREE.TextureLoader();
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (tex) => {
        tex.name = name;
        // Match original DataTexture orientation and linear color space exactly (EQUAL look).
        tex.flipY = false;
        tex.colorSpace = THREE.NoColorSpace;
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.magFilter = THREE.LinearFilter;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.generateMipmaps = true;
        tex.anisotropy = 4;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      (err) => reject(err),
    );
  });
}

export function loadKeyroomExitSlabAsset(): Promise<LoadedKeyroomExitSlabAsset | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(null);
  }
  const gltfLoader = new GLTFLoader();
  const glbPromise = new Promise<THREE.BufferGeometry>((resolve, reject) => {
    gltfLoader.load(
      KEYROOM_EXIT_SLAB_ASSET_PATH,
      (gltf) => {
        let geometry: THREE.BufferGeometry | null = null;
        gltf.scene.traverse((obj) => {
          if (!geometry && obj instanceof THREE.Mesh && obj.geometry instanceof THREE.BufferGeometry) {
            geometry = obj.geometry.clone();
          }
        });
        if (!geometry) {
          reject(new Error(`No mesh geometry found in ${KEYROOM_EXIT_SLAB_ASSET_PATH}`));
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
    loadReliefTex(KEYROOM_EXIT_SLAB_ALBEDO_PATH, 'keyroom_far_door_relief'),
    loadReliefTex(KEYROOM_EXIT_SLAB_NORMAL_PATH, 'keyroom_far_door_relief_normal'),
    loadReliefTex(KEYROOM_EXIT_SLAB_ROUGHNESS_PATH, 'keyroom_far_door_relief_roughness'),
  ]).then(([geometry, albedoMap, normalMap, roughnessMap]) => ({
    geometry,
    albedoMap,
    normalMap,
    roughnessMap,
    dispose: () => {
      geometry.dispose();
      albedoMap.dispose();
      normalMap.dispose();
      roughnessMap.dispose();
    },
  }));
}
