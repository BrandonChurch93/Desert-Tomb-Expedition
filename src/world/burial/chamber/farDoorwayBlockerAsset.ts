// Deferred loader for the built Area 8 Burial-escape far-doorway light blocker (burial.far-doorway-blocker, Ruling 538mu).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const BURIAL_FAR_DOORWAY_BLOCKER_URLS = {
  glb: '/assets/burial/chamber/burial_far_doorway_blocker.glb',
  map: '/assets/burial/chamber/burial_far_doorway_blocker.webp',
} as const;

export interface LoadedBurialFarDoorwayBlockerAsset {
  readonly geometry: THREE.BufferGeometry;
  readonly map: THREE.Texture;
  readonly material: THREE.MeshBasicMaterial;
  dispose(): void;
}

export function createBuiltBurialFarDoorwayBlockerMaterial(map: THREE.Texture): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    name: 'burial_far_doorway_blocker_built_mat',
    color: 0xffffff,
    map,
    fog: false,
    toneMapped: false,
    side: THREE.FrontSide,
  });
}

export function applyBuiltBurialFarDoorwayBlocker(
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>,
  asset: LoadedBurialFarDoorwayBlockerAsset,
): void {
  mesh.geometry = asset.geometry;
  mesh.material = asset.material;
  mesh.userData.partId = 'burial.far-doorway-blocker';
  mesh.userData.isStandIn = false;
  mesh.userData.standin = false;
}

export async function loadBurialFarDoorwayBlockerAsset(): Promise<LoadedBurialFarDoorwayBlockerAsset | null> {
  if (typeof window === 'undefined') return null;

  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();

  const [gltf, map] = await Promise.all([
    gltfLoader.loadAsync(BURIAL_FAR_DOORWAY_BLOCKER_URLS.glb),
    texLoader.loadAsync(BURIAL_FAR_DOORWAY_BLOCKER_URLS.map),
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
  map.wrapS = THREE.ClampToEdgeWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.flipY = false;
  map.needsUpdate = true;

  const builtGeometry: THREE.BufferGeometry = geometry;
  const material = createBuiltBurialFarDoorwayBlockerMaterial(map);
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
