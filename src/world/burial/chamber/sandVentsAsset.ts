// Deferred loader for the built Area 8 Burial Chamber cornice sand-vent trickles (burial.sand-vents-trickle).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const BURIAL_SAND_VENTS_URLS = {
  glb: '/assets/burial/chamber/burial_sand_vents_trickle.glb',
  map: '/assets/burial/chamber/burial_sand_vents_trickle.webp',
} as const;

export interface LoadedBurialSandVentsAsset {
  readonly geometry: THREE.BufferGeometry;
  readonly map: THREE.Texture;
  readonly material: THREE.MeshStandardMaterial;
  dispose(): void;
}

export function createBuiltBurialSandVentsMaterial(map: THREE.Texture): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    name: 'burial_sand_vent_trickle_built',
    color: 0xffffff,
    map,
    roughness: 0.96,
    metalness: 0.0,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
}

export function applyBuiltBurialSandVents(
  mesh: THREE.Mesh,
  asset: LoadedBurialSandVentsAsset,
): void {
  mesh.geometry = asset.geometry;
  mesh.material = asset.material;
  mesh.renderOrder = 4;
  mesh.userData.partId = 'burial.sand-vents-trickle';
  mesh.userData.isStandIn = false;
  mesh.userData.standin = false;
}

export async function loadBurialSandVentsAsset(): Promise<LoadedBurialSandVentsAsset | null> {
  if (typeof window === 'undefined') return null;

  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();

  const [gltf, map] = await Promise.all([
    gltfLoader.loadAsync(BURIAL_SAND_VENTS_URLS.glb),
    texLoader.loadAsync(BURIAL_SAND_VENTS_URLS.map),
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

  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.flipY = false;
  map.needsUpdate = true;

  const builtGeometry: THREE.BufferGeometry = geometry;
  const material = createBuiltBurialSandVentsMaterial(map);
  return {
    geometry: builtGeometry,
    map,
    material,
    dispose(): void {
      builtGeometry.dispose();
      material.dispose();
      map.dispose();
    },
  };
}
