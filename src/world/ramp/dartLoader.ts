import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/**
 * Lazy on-demand loader for Entry Ramp wall-trap darts (`ramp.darts`, Ruling 517b).
 * Loads only when explicitly invoked (zero pre-spawn first-download cost) and uses
 * standard Three.js MeshStandardMaterial (zero new shader programs).
 */
export const RAMP_DART_ASSET_PATHS = {
  glb: '/assets/ramp/trap_dart.glb',
  albedo: '/assets/ramp/trap_dart_albedo.webp',
  normal: '/assets/ramp/trap_dart_normal.webp',
  orm: '/assets/ramp/trap_dart_orm.webp',
} as const;

export interface LoadedRampDart {
  group: THREE.Group;
  dispose: () => void;
}

export async function loadRampTrapDart(): Promise<LoadedRampDart | null> {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') {
    return null;
  }

  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();

  const [gltf, albedo, normal, orm] = await Promise.all([
    gltfLoader.loadAsync(RAMP_DART_ASSET_PATHS.glb),
    texLoader.loadAsync(RAMP_DART_ASSET_PATHS.albedo),
    texLoader.loadAsync(RAMP_DART_ASSET_PATHS.normal),
    texLoader.loadAsync(RAMP_DART_ASSET_PATHS.orm),
  ]);

  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.flipY = false;
  normal.flipY = false;
  orm.flipY = false;

  const material = new THREE.MeshStandardMaterial({
    name: 'ramp_trap_dart_pbr',
    map: albedo,
    normalMap: normal,
    aoMap: orm,
    roughnessMap: orm,
    metalnessMap: orm,
    roughness: 1.0,
    metalness: 1.0,
  });

  const group = new THREE.Group();
  group.name = 'ramp_trap_dart_root';
  group.userData = { unit: 'ramp', partId: 'ramp.darts', isStandIn: false };

  const geometries: THREE.BufferGeometry[] = [];
  gltf.scene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.material = material;
      obj.castShadow = false;
      obj.receiveShadow = false;
      obj.userData = { unit: 'ramp', partId: 'ramp.darts', isStandIn: false };
      if (obj.geometry) {
        geometries.push(obj.geometry);
      }
    }
  });
  group.add(gltf.scene);

  return {
    group,
    dispose: () => {
      for (const g of geometries) g.dispose();
      material.dispose();
      albedo.dispose();
      normal.dispose();
      orm.dispose();
    },
  };
}
