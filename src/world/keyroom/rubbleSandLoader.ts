// Deferred built-asset loader for Area 6 Key Room floor rubble & sand-banked stone chips
// (keyroom.rubble-and-sand, Lead Ruling 538ci):
// - public/assets/keyroom/rubble_and_sand.glb (single named mesh: keyroom_rubble_and_sand)
// - public/assets/keyroom/rubble_sandstone_albedo.webp (256x256 sRGB WebP)
// - public/assets/keyroom/rubble_sandstone_bump.webp (256x256 linear WebP)

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const KEYROOM_RUBBLE_AND_SAND_GLB = '/assets/keyroom/rubble_and_sand.glb' as const;
export const KEYROOM_RUBBLE_SANDSTONE_ALBEDO = '/assets/keyroom/rubble_sandstone_albedo.webp' as const;
export const KEYROOM_RUBBLE_SANDSTONE_BUMP = '/assets/keyroom/rubble_sandstone_bump.webp' as const;

export interface LoadedKeyroomRubbleSandAsset {
  readonly geometry: THREE.BufferGeometry;
  readonly albedoMap: THREE.Texture;
  readonly bumpMap: THREE.Texture;
  readonly dispose: () => void;
}

function loadGlbGeo(url: string): Promise<THREE.BufferGeometry> {
  const loader = new GLTFLoader();
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (gltf) => {
        let found: THREE.BufferGeometry | null = null;
        gltf.scene.traverse((obj) => {
          if (!found && obj instanceof THREE.Mesh && obj.geometry instanceof THREE.BufferGeometry) {
            found = obj.geometry.clone();
          }
        });
        if (!found) {
          reject(new Error(`No mesh geometry found in ${url}`));
          return;
        }
        resolve(found);
      },
      undefined,
      (err) => reject(err),
    );
  });
}

function loadTex(url: string, colorSpace: THREE.ColorSpace): Promise<THREE.Texture> {
  const loader = new THREE.TextureLoader();
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (tex) => {
        tex.colorSpace = colorSpace;
        tex.flipY = false;
        tex.wrapS = THREE.RepeatWrapping;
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

export function loadKeyroomRubbleSandAsset(): Promise<LoadedKeyroomRubbleSandAsset | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(null);
  }
  return Promise.all([
    loadGlbGeo(KEYROOM_RUBBLE_AND_SAND_GLB),
    loadTex(KEYROOM_RUBBLE_SANDSTONE_ALBEDO, THREE.SRGBColorSpace),
    loadTex(KEYROOM_RUBBLE_SANDSTONE_BUMP, THREE.NoColorSpace),
  ]).then(([geometry, albedoMap, bumpMap]) => ({
    geometry,
    albedoMap,
    bumpMap,
    dispose: () => {
      geometry.dispose();
      albedoMap.dispose();
      bumpMap.dispose();
    },
  }));
}
