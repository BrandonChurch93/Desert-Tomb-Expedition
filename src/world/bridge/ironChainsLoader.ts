import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const BRIDGE_IRON_CHAINS_PART_ID = 'bridge.iron-chains' as const;

export const BRIDGE_IRON_CHAINS_ASSET_URLS = {
  glb: '/assets/bridge_keyroom/bridge_iron_chains.glb',
  albedo: '/assets/bridge_keyroom/bridge_pendulum_chains_albedo.webp',
  roughness: '/assets/bridge_keyroom/bridge_pendulum_chains_roughness.webp',
  bump: '/assets/bridge_keyroom/bridge_iron_chains_bump.webp',
} as const;

export const BRIDGE_IRON_CHAINS_ASSET_FILES = [
  'public/assets/bridge_keyroom/bridge_iron_chains.glb',
  'public/assets/bridge_keyroom/bridge_pendulum_chains_albedo.webp',
  'public/assets/bridge_keyroom/bridge_pendulum_chains_roughness.webp',
  'public/assets/bridge_keyroom/bridge_iron_chains_bump.webp',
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

export interface LoadedBridgeIronChains {
  readonly material: THREE.MeshStandardMaterial;
  readonly disposables: Array<{ dispose: () => void }>;
}

/**
 * Loads the sculpted twin hand-forged iron pendulum chain pair GLB + baked WebP PBR maps,
 * swapping them onto all four live pendulum blade chain meshes (8 hanging chains total)
 * and applying the baked forged-iron WebP PBR material onto `bridge_iron_hardware`
 * (ceiling pendulum anchors & pull-chain pulley/bracket).
 * Plain MeshStandardMaterial (zero new shader programs); leaves stand-ins untouched on error.
 */
export async function loadBridgeIronChainsAsset(
  chainTargets: readonly THREE.Mesh[],
  templateMat: THREE.MeshStandardMaterial,
  isDisposed: () => boolean,
  ironHardwareTarget?: THREE.Mesh,
): Promise<LoadedBridgeIronChains | null> {
  if (chainTargets.length === 0 && !ironHardwareTarget) return null;
  const disposables: Array<{ dispose: () => void }> = [];
  try {
    const [scene, albedo, roughness, bump] = await Promise.all([
      loadGlb(BRIDGE_IRON_CHAINS_ASSET_URLS.glb),
      loadImageTexture(BRIDGE_IRON_CHAINS_ASSET_URLS.albedo, THREE.SRGBColorSpace),
      loadImageTexture(BRIDGE_IRON_CHAINS_ASSET_URLS.roughness, THREE.NoColorSpace),
      loadImageTexture(BRIDGE_IRON_CHAINS_ASSET_URLS.bump, THREE.NoColorSpace),
    ]);
    disposables.push(albedo, roughness, bump);

    if (isDisposed()) {
      for (const d of disposables) d.dispose();
      return null;
    }

    let srcMesh: THREE.Mesh | null = null;
    const named = scene.getObjectByName('bridge_pendulum_chain_pair');
    (named ?? scene).traverse((o) => {
      if (!srcMesh && (o as THREE.Mesh).isMesh) srcMesh = o as THREE.Mesh;
    });
    if (!srcMesh) {
      throw new Error(
        `[bridge.ironChains] missing mesh in ${BRIDGE_IRON_CHAINS_ASSET_URLS.glb}`,
      );
    }

    const geo = (srcMesh as THREE.Mesh).geometry.clone();
    const material = new THREE.MeshStandardMaterial({
      name: 'bridge_iron_chains_built',
      map: albedo,
      roughnessMap: roughness,
      bumpMap: bump,
      bumpScale: 0.045,
      color: new THREE.Color(0xffffff),
      roughness: 1.0,
      metalness: 0.9,
      emissive: new THREE.Color(0x4a2910),
      emissiveIntensity: 0.06,
      envMap: templateMat.envMap,
      envMapIntensity: Math.max(templateMat.envMapIntensity, 1.25),
    });
    disposables.push(material, geo);

    for (const target of chainTargets) {
      target.geometry = geo;
      target.material = material;
      target.userData = {
        ...target.userData,
        isStandIn: false,
        standin: false,
        partId: BRIDGE_IRON_CHAINS_PART_ID,
        blenderMade: true,
      };
    }

    if (ironHardwareTarget) {
      ironHardwareTarget.material = material;
      ironHardwareTarget.userData = {
        ...ironHardwareTarget.userData,
        isStandIn: false,
        standin: false,
        partId: BRIDGE_IRON_CHAINS_PART_ID,
        blenderMade: true,
      };
    }

    return { material, disposables };
  } catch (err) {
    for (const d of disposables) d.dispose();
    console.warn('[bridge.ironChains] load failed; keeping procedural fallback:', err);
    return null;
  }
}
