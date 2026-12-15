import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const BRIDGE_IRON_CHAINS_ASSETS = {
  glb: '/assets/bridge_keyroom/bridge_iron_chains.glb',
  albedo: '/assets/bridge_keyroom/bridge_iron_albedo.webp',
  roughness: '/assets/bridge_keyroom/bridge_iron_roughness.webp',
  bump: '/assets/bridge_keyroom/bridge_iron_bump.webp',
} as const;

export interface BridgeIronChainsApplied {
  readonly undo: () => void;
  readonly dispose: () => void;
}

interface SavedMeshState {
  readonly mesh: THREE.Mesh;
  readonly geometry: THREE.BufferGeometry;
  readonly material: THREE.Material | THREE.Material[];
  readonly wasStandIn: unknown;
  readonly wasStandin: unknown;
  readonly prevPartId: unknown;
}

function loadTextureAsync(
  loader: THREE.TextureLoader,
  url: string,
  srgb: boolean,
): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (tex) => {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      reject,
    );
  });
}

function findNodeGeometry(root: THREE.Object3D, nodeName: string): THREE.BufferGeometry {
  const node = root.getObjectByName(nodeName);
  if (!node) throw new Error(`[bridge.ironChains] node missing in GLB: ${nodeName}`);
  let geo: THREE.BufferGeometry | null = null;
  node.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!geo && m.isMesh && m.geometry) {
      geo = m.geometry;
    }
  });
  if (!geo) throw new Error(`[bridge.ironChains] node holds no geometry: ${nodeName}`);
  return geo;
}

/**
 * Loads the crafted forged-iron pendulum chains & ceiling/pulley hardware GLB + WebP PBR maps
 * (`bridge.iron-chains`) and swaps them onto the 4 pendulum chain meshes and `bridge_iron_hardware`.
 * Plain `THREE.MeshStandardMaterial` (0 new shader programs).
 */
export async function loadAndApplyBridgeIronChains(
  chainMeshes: readonly THREE.Mesh[],
  hardwareMesh: THREE.Mesh | undefined,
  envMap: THREE.Texture,
  isDisposed: () => boolean,
): Promise<BridgeIronChainsApplied | null> {
  if (typeof window === 'undefined') return null;

  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();

  const [gltf, albedoTex, roughnessTex, bumpTex] = await Promise.all([
    gltfLoader.loadAsync(BRIDGE_IRON_CHAINS_ASSETS.glb),
    loadTextureAsync(texLoader, BRIDGE_IRON_CHAINS_ASSETS.albedo, true),
    loadTextureAsync(texLoader, BRIDGE_IRON_CHAINS_ASSETS.roughness, false),
    loadTextureAsync(texLoader, BRIDGE_IRON_CHAINS_ASSETS.bump, false),
  ]);

  const chainsGeo = findNodeGeometry(gltf.scene, 'bridge_pendulum_chains').clone();
  const hardwareGeo = findNodeGeometry(gltf.scene, 'bridge_iron_hardware').clone();

  // Dispose transient GLTF scene geometries/materials now that we cloned what we need
  gltf.scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.geometry?.dispose();
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    for (const mat of mats) mat?.dispose();
  });

  if (isDisposed()) {
    chainsGeo.dispose();
    hardwareGeo.dispose();
    albedoTex.dispose();
    roughnessTex.dispose();
    bumpTex.dispose();
    return null;
  }

  const ironMat = new THREE.MeshStandardMaterial({
    name: 'bridge_forged_iron_built',
    color: 0xffffff,
    map: albedoTex,
    roughnessMap: roughnessTex,
    bumpMap: bumpTex,
    bumpScale: 0.018,
    metalness: 0.78,
    roughness: 0.72,
    envMap,
    envMapIntensity: 0.75,
  });

  const saved: SavedMeshState[] = [];
  const applyTo = (mesh: THREE.Mesh, geo: THREE.BufferGeometry): void => {
    saved.push({
      mesh,
      geometry: mesh.geometry,
      material: mesh.material,
      wasStandIn: mesh.userData.isStandIn,
      wasStandin: mesh.userData.standin,
      prevPartId: mesh.userData.partId,
    });
    mesh.geometry = geo;
    mesh.material = ironMat;
    mesh.userData.isStandIn = false;
    mesh.userData.standin = false;
    mesh.userData.partId = 'bridge.iron-chains';
  };

  for (const cm of chainMeshes) {
    applyTo(cm, chainsGeo);
  }
  if (hardwareMesh) {
    applyTo(hardwareMesh, hardwareGeo);
  }

  let undone = false;
  const undo = (): void => {
    if (undone) return;
    undone = true;
    for (const s of saved) {
      s.mesh.geometry = s.geometry;
      s.mesh.material = s.material;
      s.mesh.userData.isStandIn = s.wasStandIn;
      s.mesh.userData.standin = s.wasStandin;
      s.mesh.userData.partId = s.prevPartId;
    }
  };

  const dispose = (): void => {
    undo();
    chainsGeo.dispose();
    hardwareGeo.dispose();
    ironMat.dispose();
    albedoTex.dispose();
    roughnessTex.dispose();
    bumpTex.dispose();
  };

  return { undo, dispose };
}
