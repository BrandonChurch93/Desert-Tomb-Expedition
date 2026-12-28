// Deferred loader for the sculpted half-moon bronze pendulum blades (bridge.half-moon-bronze-blades).
// Assets live under public/assets/bridge_keyroom/ so they load in the deferred group (0 B first download).
// Uses plain THREE.MeshStandardMaterial (0 new shader programs) and preserves all 4 bladeMesh runtime
// references, pivots, swing timing, and collision bounds.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { PendulumBladeHandle } from './index';

export const BRIDGE_BLADE_GLB_URL = '/assets/bridge_keyroom/bridge_blade.glb';
export const BRIDGE_BLADE_ALBEDO_URL = '/assets/bridge_keyroom/bridge_blade_albedo.webp';
export const BRIDGE_BLADE_ROUGHNESS_URL = '/assets/bridge_keyroom/bridge_blade_roughness.webp';
export const BRIDGE_BLADE_BUMP_URL = '/assets/bridge_keyroom/bridge_blade_bump.webp';

export interface LoadedBridgeBladeAsset {
  readonly geometry: THREE.BufferGeometry;
  readonly material: THREE.MeshStandardMaterial;
  readonly dispose: () => void;
}

function loadTexture(url: string, colorSpace: THREE.ColorSpace): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    const loader = new THREE.TextureLoader();
    loader.load(
      url,
      (tex) => {
        tex.colorSpace = colorSpace;
        tex.flipY = false;
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.anisotropy = 4;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      (err) => reject(err instanceof Error ? err : new Error(`Failed to load ${url}`)),
    );
  });
}

function loadBladeGeometry(url: string): Promise<THREE.BufferGeometry> {
  return new Promise((resolve, reject) => {
    const loader = new GLTFLoader();
    loader.load(
      url,
      (gltf) => {
        let found: THREE.BufferGeometry | null = null;
        gltf.scene.traverse((obj) => {
          if (!found && obj instanceof THREE.Mesh && obj.geometry instanceof THREE.BufferGeometry) {
            found = obj.geometry;
          }
        });
        if (!found) {
          reject(new Error(`No mesh geometry found in ${url}`));
          return;
        }
        resolve(found);
      },
      undefined,
      (err) => reject(err instanceof Error ? err : new Error(`Failed to load ${url}`)),
    );
  });
}

/**
 * Loads bridge_blade.glb and its three WebP PBR maps in parallel.
 * Returns null if running outside a browser (e.g. Node unit tests).
 */
export async function loadBridgeBladeAsset(
  envMap: THREE.Texture | null,
): Promise<LoadedBridgeBladeAsset | null> {
  if (typeof window === 'undefined') return null;

  const [geometry, albedo, roughnessMap, bumpMap] = await Promise.all([
    loadBladeGeometry(BRIDGE_BLADE_GLB_URL),
    loadTexture(BRIDGE_BLADE_ALBEDO_URL, THREE.SRGBColorSpace),
    loadTexture(BRIDGE_BLADE_ROUGHNESS_URL, THREE.NoColorSpace),
    loadTexture(BRIDGE_BLADE_BUMP_URL, THREE.NoColorSpace),
  ]);

  const material = new THREE.MeshStandardMaterial({
    name: 'bridge_blade_bronze_pbr',
    map: albedo,
    roughnessMap,
    bumpMap,
    bumpScale: 0.028,
    color: new THREE.Color(0xffe0aa),
    metalness: 0.86,
    roughness: 0.68,
    emissive: new THREE.Color(0xd88830),
    emissiveMap: albedo,
    emissiveIntensity: 0,
    envMap,
    envMapIntensity: 2.15,
  });

  return {
    geometry,
    material,
    dispose: () => {
      geometry.dispose();
      albedo.dispose();
      roughnessMap.dispose();
      bumpMap.dispose();
      material.dispose();
    },
  };
}

/**
 * Swaps the sculpted GLB geometry and WebP PBR material onto all four pendulum blade meshes,
 * leaving pivot groups, chain positions, swing timing, and collision logic completely untouched.
 */
export function applyBridgeBladeAsset(
  blades: readonly PendulumBladeHandle[],
  asset: LoadedBridgeBladeAsset,
): void {
  for (const blade of blades) {
    const mesh = blade.bladeMesh;
    mesh.geometry = asset.geometry;
    mesh.material = asset.material;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.userData = {
      ...mesh.userData,
      partId: 'bridge.half-moon-bronze-blades',
      built: true,
      assetSource: 'bridge_blade.glb',
    };
  }
}
