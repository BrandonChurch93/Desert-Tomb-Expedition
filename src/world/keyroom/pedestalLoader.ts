// Built asset loader for Area 6 key pedestal (`keyroom_pedestal_stone`).
// Loads `public/assets/keyroom/pedestal.glb` and its PBR image maps built by
// `pipeline/blender/keyroom/build_keyroom_pedestal.py`.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const KEYROOM_PEDESTAL_ASSET_PATH = '/assets/keyroom/pedestal.glb' as const;
export const KEYROOM_PEDESTAL_ALBEDO_PATH = '/assets/keyroom/maps/pedestal_albedo.webp' as const;
export const KEYROOM_PEDESTAL_NORMAL_PATH = '/assets/keyroom/maps/pedestal_normal.webp' as const;
export const KEYROOM_PEDESTAL_ORM_PATH = '/assets/keyroom/maps/pedestal_orm.webp' as const;

export interface LoadedKeyroomPedestalAsset {
  readonly geometry: THREE.BufferGeometry;
  readonly material: THREE.MeshStandardMaterial;
  readonly dispose: () => void;
}

function loadTexture(loader: THREE.TextureLoader, url: string, srgb: boolean): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (tex) => {
        tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.flipY = true;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      (err) => reject(err),
    );
  });
}

export async function loadKeyroomPedestalAsset(): Promise<LoadedKeyroomPedestalAsset | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return null;
  }
  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();

  const gltfPromise = new Promise<THREE.BufferGeometry>((resolve, reject) => {
    gltfLoader.load(
      KEYROOM_PEDESTAL_ASSET_PATH,
      (gltf) => {
        let found: THREE.Mesh | null = null;
        gltf.scene.traverse((obj) => {
          if (!found && obj instanceof THREE.Mesh && obj.geometry instanceof THREE.BufferGeometry) {
            found = obj;
          }
        });
        if (!found) {
          reject(new Error(`No mesh geometry found in ${KEYROOM_PEDESTAL_ASSET_PATH}`));
          return;
        }
        const geometry = (found as THREE.Mesh).geometry.clone();
        const uv = geometry.getAttribute('uv');
        if (uv && !geometry.getAttribute('uv2')) {
          geometry.setAttribute('uv2', uv);
        }
        resolve(geometry);
      },
      undefined,
      (err) => reject(err),
    );
  });

  const [geometry, albedoMap, normalMap, ormMap] = await Promise.all([
    gltfPromise,
    loadTexture(texLoader, KEYROOM_PEDESTAL_ALBEDO_PATH, true),
    loadTexture(texLoader, KEYROOM_PEDESTAL_NORMAL_PATH, false),
    loadTexture(texLoader, KEYROOM_PEDESTAL_ORM_PATH, false),
  ]);

  const material = new THREE.MeshStandardMaterial({
    name: 'keyroom_pedestal_stone_pbr',
    map: albedoMap,
    normalMap,
    normalScale: new THREE.Vector2(1.45, 1.45),
    roughnessMap: ormMap,
    aoMap: ormMap,
    aoMapIntensity: 0.90,
    roughness: 1.0,
    metalness: 0.0,
    vertexColors: Boolean(geometry.getAttribute('color')),
  });

  return {
    geometry,
    material,
    dispose: () => {
      geometry.dispose();
      material.dispose();
      albedoMap.dispose();
      normalMap.dispose();
      ormMap.dispose();
    },
  };
}
