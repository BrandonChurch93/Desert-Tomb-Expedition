// Built asset loader for Area 8 Burial Chamber rising smoke veil (`burial.chamber-smoke-veil`).
// Loads `public/assets/burial/chamber/burial_smoke_veil.glb` (6.0 x 2.85 m card) and
// `public/assets/burial/chamber/burial_smoke_veil.webp` (512x256 RGBA rising fire-lit amber/vault smoke veil)
// built by `pipeline/burial/build_smoke_veil.py`.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const BURIAL_SMOKE_VEIL_GLB_URL = '/assets/burial/chamber/burial_smoke_veil.glb' as const;
export const BURIAL_SMOKE_VEIL_MAP_URL = '/assets/burial/chamber/burial_smoke_veil.webp' as const;

export interface LoadedBurialSmokeVeilAsset {
  readonly geometry: THREE.BufferGeometry;
  readonly map: THREE.Texture;
  readonly dispose: () => void;
}

export async function loadBurialSmokeVeilAsset(): Promise<LoadedBurialSmokeVeilAsset | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return null;
  }

  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();

  const [gltf, map] = await Promise.all([
    gltfLoader.loadAsync(BURIAL_SMOKE_VEIL_GLB_URL),
    texLoader.loadAsync(BURIAL_SMOKE_VEIL_MAP_URL),
  ]);

  let geometry: THREE.BufferGeometry | null = null;
  gltf.scene.traverse((obj) => {
    if (!geometry && obj instanceof THREE.Mesh && obj.geometry instanceof THREE.BufferGeometry) {
      geometry = obj.geometry.clone();
    }
  });
  if (!geometry) {
    map.dispose();
    return null;
  }

  // Raw linear RGB matching the original SMOKE_VEIL_FRAG output into the engine's linear render target.
  map.colorSpace = THREE.NoColorSpace;
  map.wrapS = THREE.ClampToEdgeWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.flipY = false;
  map.needsUpdate = true;

  const loadedGeometry: THREE.BufferGeometry = geometry;
  return {
    geometry: loadedGeometry,
    map,
    dispose: () => {
      loadedGeometry.dispose();
      map.dispose();
    },
  };
}
