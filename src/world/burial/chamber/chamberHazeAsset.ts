// Deferred loader for the built Area 8 Burial Chamber ceiling haze (burial.chamber-haze).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const BURIAL_CHAMBER_HAZE_URLS = {
  glb: '/assets/burial/chamber/burial_chamber_haze.glb',
  map: '/assets/burial/chamber/burial_chamber_haze.webp',
} as const;

export interface LoadedBurialChamberHazeAsset {
  readonly geometry: THREE.BufferGeometry;
  readonly map: THREE.Texture;
  dispose(): void;
}

export async function loadBurialChamberHazeAsset(): Promise<LoadedBurialChamberHazeAsset | null> {
  if (typeof window === 'undefined') return null;

  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();

  const [gltf, map] = await Promise.all([
    gltfLoader.loadAsync(BURIAL_CHAMBER_HAZE_URLS.glb),
    texLoader.loadAsync(BURIAL_CHAMBER_HAZE_URLS.map),
  ]);

  let geometry: THREE.BufferGeometry | null = null;
  gltf.scene.traverse((obj) => {
    if (!geometry && (obj as THREE.Mesh).isMesh) {
      geometry = (obj as THREE.Mesh).geometry.clone();
    }
  });
  gltf.scene.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      m.geometry.dispose();
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const mat of mats) mat?.dispose();
    }
  });

  if (!geometry) {
    map.dispose();
    return null;
  }

  // Raw linear RGB matching the original HAZE_FRAG output into the engine's linear render target.
  map.colorSpace = THREE.NoColorSpace;
  map.wrapS = THREE.ClampToEdgeWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.flipY = false;
  map.needsUpdate = true;

  const builtGeometry: THREE.BufferGeometry = geometry;
  return {
    geometry: builtGeometry,
    map,
    dispose(): void {
      builtGeometry.dispose();
      map.dispose();
    },
  };
}
