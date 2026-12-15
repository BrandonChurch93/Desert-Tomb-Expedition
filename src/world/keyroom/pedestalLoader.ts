// Built asset loader for Area 6 key pedestal (`keyroom.pedestal`).
// Loads `public/assets/keyroom/pedestal.glb` (meshes: `keyroom_pedestal_stone` and
// `keyroom_pedestal_mechanism`) and its 512x512 WebP sandstone PBR maps built by
// `pipeline/keyroom/build_pedestal.py`.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const KEYROOM_PEDESTAL_ASSET_PATH = '/assets/keyroom/pedestal.glb' as const;
export const KEYROOM_PEDESTAL_ALBEDO_PATH = '/assets/keyroom/pedestal_albedo.webp' as const;
export const KEYROOM_PEDESTAL_NORMAL_PATH = '/assets/keyroom/pedestal_normal.webp' as const;

export interface LoadedKeyroomPedestalAsset {
  readonly stoneGeometry: THREE.BufferGeometry;
  readonly mechanismGeometry: THREE.BufferGeometry;
  readonly albedoMap: THREE.Texture;
  readonly normalMap: THREE.Texture;
  readonly dispose: () => void;
}

function loadTexture(url: string, colorSpace: THREE.ColorSpace): Promise<THREE.Texture> {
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

export function loadKeyroomPedestalAsset(): Promise<LoadedKeyroomPedestalAsset | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(null);
  }
  const gltfLoader = new GLTFLoader();
  const glbPromise = new Promise<{
    stoneGeometry: THREE.BufferGeometry;
    mechanismGeometry: THREE.BufferGeometry;
  }>((resolve, reject) => {
    gltfLoader.load(
      KEYROOM_PEDESTAL_ASSET_PATH,
      (gltf) => {
        let stoneGeometry: THREE.BufferGeometry | null = null;
        let mechanismGeometry: THREE.BufferGeometry | null = null;
        gltf.scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh && obj.geometry instanceof THREE.BufferGeometry) {
            if (obj.name === 'keyroom_pedestal_stone') {
              stoneGeometry = obj.geometry.clone();
            } else if (obj.name === 'keyroom_pedestal_mechanism') {
              mechanismGeometry = obj.geometry.clone();
            }
          }
        });
        if (!stoneGeometry || !mechanismGeometry) {
          (stoneGeometry as THREE.BufferGeometry | null)?.dispose();
          (mechanismGeometry as THREE.BufferGeometry | null)?.dispose();
          reject(new Error(`Missing pedestal meshes in ${KEYROOM_PEDESTAL_ASSET_PATH}`));
          return;
        }
        resolve({ stoneGeometry, mechanismGeometry });
      },
      undefined,
      (err) => reject(err),
    );
  });

  return Promise.all([
    glbPromise,
    loadTexture(KEYROOM_PEDESTAL_ALBEDO_PATH, THREE.SRGBColorSpace),
    loadTexture(KEYROOM_PEDESTAL_NORMAL_PATH, THREE.NoColorSpace),
  ]).then(([{ stoneGeometry, mechanismGeometry }, albedoMap, normalMap]) => ({
    stoneGeometry,
    mechanismGeometry,
    albedoMap,
    normalMap,
    dispose: () => {
      stoneGeometry.dispose();
      mechanismGeometry.dispose();
      albedoMap.dispose();
      normalMap.dispose();
    },
  }));
}
