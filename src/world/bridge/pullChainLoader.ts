import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const BRIDGE_PULL_CHAIN_PART_ID = 'bridge.bridge-pull-chain' as const;

export const BRIDGE_PULL_CHAIN_ASSET_URLS = {
  glb: '/assets/bridge_keyroom/bridge_pull_chain.glb',
  albedo: '/assets/bridge_keyroom/bridge_pull_chain_albedo.webp',
  roughness: '/assets/bridge_keyroom/bridge_pull_chain_roughness.webp',
  bump: '/assets/bridge_keyroom/bridge_pull_chain_bump.webp',
} as const;

export const BRIDGE_PULL_CHAIN_ASSET_FILES = [
  'public/assets/bridge_keyroom/bridge_pull_chain.glb',
  'public/assets/bridge_keyroom/bridge_pull_chain_albedo.webp',
  'public/assets/bridge_keyroom/bridge_pull_chain_roughness.webp',
  'public/assets/bridge_keyroom/bridge_pull_chain_bump.webp',
] as const;

function loadImageTexture(url: string, colorSpace: THREE.ColorSpace): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    const loader = new THREE.TextureLoader();
    loader.load(
      url,
      (tex) => {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.colorSpace = colorSpace;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      (err) => reject(err instanceof Error ? err : new Error(`Failed to load ${url}`)),
    );
  });
}

function loadGlb(url: string): Promise<THREE.Group> {
  return new Promise((resolve, reject) => {
    const loader = new GLTFLoader();
    loader.load(
      url,
      (gltf) => resolve(gltf.scene),
      undefined,
      (err) => reject(err instanceof Error ? err : new Error(`Failed to load ${url}`)),
    );
  });
}

function findFirstMesh(root: THREE.Object3D, name: string): THREE.Mesh | null {
  const node = root.getObjectByName(name);
  let found: THREE.Mesh | null = null;
  if (node) {
    node.traverse((o) => {
      if (!found && (o as THREE.Mesh).isMesh) found = o as THREE.Mesh;
    });
  }
  return found;
}

export interface LoadedBridgePullChain {
  readonly material: THREE.MeshStandardMaterial;
  readonly disposables: Array<{ dispose: () => void }>;
}

/**
 * Loads the forged articulated iron pull chain + heavy pull ring GLB and baked WebP PBR maps,
 * swapping them onto the live `bridge_pull_chain` mesh inside `bridge_pull_chain_group`.
 * Leaves the procedural stand-in untouched on any load error.
 */
export async function loadBridgePullChainAsset(
  target: THREE.Mesh | undefined,
  templateIronMat: THREE.MeshStandardMaterial,
  isDisposed: () => boolean,
): Promise<LoadedBridgePullChain | null> {
  if (!target) return null;
  const disposables: Array<{ dispose: () => void }> = [];
  try {
    const [scene, albedo, roughness, bump] = await Promise.all([
      loadGlb(BRIDGE_PULL_CHAIN_ASSET_URLS.glb),
      loadImageTexture(BRIDGE_PULL_CHAIN_ASSET_URLS.albedo, THREE.SRGBColorSpace),
      loadImageTexture(BRIDGE_PULL_CHAIN_ASSET_URLS.roughness, THREE.NoColorSpace),
      loadImageTexture(BRIDGE_PULL_CHAIN_ASSET_URLS.bump, THREE.NoColorSpace),
    ]);
    disposables.push(albedo, roughness, bump);

    if (isDisposed()) {
      for (const d of disposables) d.dispose();
      return null;
    }

    const src = findFirstMesh(scene, 'bridge_pull_chain');
    if (!src) {
      throw new Error(`[bridge.pullChain] missing bridge_pull_chain mesh in ${BRIDGE_PULL_CHAIN_ASSET_URLS.glb}`);
    }

    const geo = src.geometry.clone();
    const material = new THREE.MeshStandardMaterial({
      name: 'bridge_pull_chain_built',
      map: albedo,
      roughnessMap: roughness,
      bumpMap: bump,
      bumpScale: 0.042,
      color: 0xffe4bc,
      roughness: 0.62,
      metalness: 0.90,
      emissive: new THREE.Color(0xc87828),
      emissiveMap: albedo,
      emissiveIntensity: 0,
      envMap: templateIronMat.envMap,
      envMapIntensity: templateIronMat.envMapIntensity,
    });
    disposables.push(geo, material);

    target.geometry = geo;
    target.material = material;
    target.userData = {
      ...target.userData,
      isStandIn: false,
      standin: false,
      partId: BRIDGE_PULL_CHAIN_PART_ID,
      blenderMade: true,
    };

    return { material, disposables };
  } catch (err) {
    for (const d of disposables) d.dispose();
    console.warn('[bridge.pullChain] load failed; keeping procedural stand-in:', err);
    return null;
  }
}
