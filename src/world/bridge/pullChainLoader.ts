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

export interface LoadedBridgePullChain {
  readonly material: THREE.MeshStandardMaterial;
  readonly disposables: Array<{ dispose: () => void }>;
}

/**
 * Loads the crafted forged-iron pull-chain GLB and baked PBR WebP maps and swaps them onto
 * the articulated `bridge_pull_chain` mesh inside `bridge_pull_chain_group`.
 * Leaves the procedural stand-in untouched on any load error.
 */
export async function loadBridgePullChainAsset(
  pullChainMesh: THREE.Mesh,
  pullChainGroup: THREE.Group,
  templateMat: THREE.MeshStandardMaterial,
  isDisposed: () => boolean,
): Promise<LoadedBridgePullChain | null> {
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

    const node = scene.getObjectByName('bridge_pull_chain');
    let srcMesh: THREE.Mesh | null = null;
    if (node) {
      node.traverse((o) => {
        if (!srcMesh && (o as THREE.Mesh).isMesh) srcMesh = o as THREE.Mesh;
      });
    }
    if (!srcMesh) {
      throw new Error(
        `[bridge.pullChain] missing mesh "bridge_pull_chain" in ${BRIDGE_PULL_CHAIN_ASSET_URLS.glb}`,
      );
    }

    const geometry = (srcMesh as THREE.Mesh).geometry.clone();
    const material = new THREE.MeshStandardMaterial({
      name: 'bridge_pull_chain_forged_iron',
      map: albedo,
      roughnessMap: roughness,
      bumpMap: bump,
      bumpScale: templateMat.bumpScale,
      color: new THREE.Color(0x9a8978),
      roughness: 0.72,
      metalness: 0.86,
      envMap: templateMat.envMap,
      envMapIntensity: templateMat.envMapIntensity,
    });
    disposables.push(material, geometry);

    pullChainMesh.geometry = geometry;
    pullChainMesh.material = material;
    pullChainMesh.userData = {
      ...pullChainMesh.userData,
      isStandIn: false,
      standin: false,
      partId: BRIDGE_PULL_CHAIN_PART_ID,
      blenderMade: true,
    };
    pullChainGroup.userData = {
      ...pullChainGroup.userData,
      isStandIn: false,
      standin: false,
      partId: BRIDGE_PULL_CHAIN_PART_ID,
      blenderMade: true,
    };

    return { material, disposables };
  } catch (err) {
    for (const d of disposables) d.dispose();
    console.warn('[bridge.pullChain] load failed; keeping procedural pull-chain fallback:', err);
    return null;
  }
}
