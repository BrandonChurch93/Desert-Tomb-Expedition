import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export interface LoadedTombFacadeAsset {
  readonly geometry: THREE.BufferGeometry;
  readonly albedoMap: THREE.Texture;
  readonly normalMap: THREE.Texture;
  readonly ormMap: THREE.Texture;
  readonly dispose: () => void;
}

const ASSET_BASE = '/assets/front';

function loadTexture(loader: THREE.TextureLoader, url: string, srgb: boolean): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (tex) => {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.flipY = false;
        tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      (err) => reject(err),
    );
  });
}

function loadGlbGeometry(url: string): Promise<THREE.BufferGeometry> {
  const gltfLoader = new GLTFLoader();
  return new Promise((resolve, reject) => {
    gltfLoader.load(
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

/**
 * Loads the Rule 56 sculpted Tomb Front carved facade asset (`front.tomb-front-carved-face-in-the-cliff-with-a-star-`)
 * built by `pipeline/blender/front/build_tomb_facade.py`.
 */
export async function loadTombFacadeAsset(): Promise<LoadedTombFacadeAsset> {
  const texLoader = new THREE.TextureLoader();
  const [geometry, albedoMap, normalMap, ormMap] = await Promise.all([
    loadGlbGeometry(`${ASSET_BASE}/tomb_facade.glb`),
    loadTexture(texLoader, `${ASSET_BASE}/tomb_facade_albedo.png`, true),
    loadTexture(texLoader, `${ASSET_BASE}/tomb_facade_normal.png`, false),
    loadTexture(texLoader, `${ASSET_BASE}/tomb_facade_orm.png`, false),
  ]);

  return {
    geometry,
    albedoMap,
    normalMap,
    ormMap,
    dispose: () => {
      geometry.dispose();
      albedoMap.dispose();
      normalMap.dispose();
      ormMap.dispose();
    },
  };
}
