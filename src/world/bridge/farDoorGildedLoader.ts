import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const BRIDGE_FAR_DOOR_GILDED_PART_ID =
  'bridge.far-door-of-the-bridge-room-gilded-frame-and-two' as const;

export const BRIDGE_FAR_DOOR_GILDED_ASSET_URLS = {
  glb: '/assets/bridge_keyroom/bridge_far_door_gilded.glb',
  albedo: '/assets/bridge_keyroom/bridge_far_door_gilded_albedo.webp',
  roughness: '/assets/bridge_keyroom/bridge_far_door_gilded_roughness.webp',
  bump: '/assets/bridge_keyroom/bridge_far_door_gilded_bump.webp',
} as const;

export const BRIDGE_FAR_DOOR_GILDED_ASSET_FILES = [
  'public/assets/bridge_keyroom/bridge_far_door_gilded.glb',
  'public/assets/bridge_keyroom/bridge_far_door_gilded_albedo.webp',
  'public/assets/bridge_keyroom/bridge_far_door_gilded_roughness.webp',
  'public/assets/bridge_keyroom/bridge_far_door_gilded_bump.webp',
] as const;

function loadImageTexture(url: string, colorSpace: THREE.ColorSpace): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    const loader = new THREE.TextureLoader();
    loader.load(
      url,
      (tex) => {
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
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

export interface LoadedBridgeFarDoorGilded {
  readonly material: THREE.MeshStandardMaterial;
  readonly disposables: Array<{ dispose: () => void }>;
}

/**
 * Loads the crafted Blade Bridge far gilded doorway surround, rayed sun disc, and flanking
 * gilded pillars GLB + WebP PBR maps and swaps them onto `bridge_far_door_gilded`.
 * Uses plain THREE.MeshStandardMaterial (zero new shader programs).
 */
export async function loadBridgeFarDoorGildedAsset(
  targetMesh: THREE.Mesh | undefined,
  templateMat: THREE.MeshStandardMaterial,
  isDisposed: () => boolean,
): Promise<LoadedBridgeFarDoorGilded | null> {
  if (!targetMesh) return null;
  const disposables: Array<{ dispose: () => void }> = [];
  try {
    const [scene, albedo, roughness, bump] = await Promise.all([
      loadGlb(BRIDGE_FAR_DOOR_GILDED_ASSET_URLS.glb),
      loadImageTexture(BRIDGE_FAR_DOOR_GILDED_ASSET_URLS.albedo, THREE.SRGBColorSpace),
      loadImageTexture(BRIDGE_FAR_DOOR_GILDED_ASSET_URLS.roughness, THREE.NoColorSpace),
      loadImageTexture(BRIDGE_FAR_DOOR_GILDED_ASSET_URLS.bump, THREE.NoColorSpace),
    ]);
    disposables.push(albedo, roughness, bump);

    if (isDisposed()) {
      for (const d of disposables) d.dispose();
      return null;
    }

    let srcMesh: THREE.Mesh | null = null;
    const named = scene.getObjectByName('bridge_far_door_gilded');
    (named ?? scene).traverse((o) => {
      if (!srcMesh && (o as THREE.Mesh).isMesh) srcMesh = o as THREE.Mesh;
    });
    if (!srcMesh) {
      throw new Error(
        `[bridge.farDoorGilded] missing mesh in ${BRIDGE_FAR_DOOR_GILDED_ASSET_URLS.glb}`,
      );
    }

    const geo = (srcMesh as THREE.Mesh).geometry.clone();
    const material = new THREE.MeshStandardMaterial({
      name: 'bridge_far_door_gilded_built',
      map: albedo,
      roughnessMap: roughness,
      bumpMap: bump,
      bumpScale: 0.085,
      color: new THREE.Color(0xffffff),
      roughness: 1.0,
      metalness: 0.88,
      emissive: new THREE.Color(0xffb840),
      emissiveMap: albedo,
      emissiveIntensity: 0.03,
      envMap: templateMat.envMap,
      envMapIntensity: Math.max(templateMat.envMapIntensity, 1.05),
    });
    disposables.push(material, geo);

    targetMesh.geometry = geo;
    targetMesh.material = material;
    targetMesh.userData = {
      ...targetMesh.userData,
      isStandIn: false,
      standin: false,
      partId: BRIDGE_FAR_DOOR_GILDED_PART_ID,
      blenderMade: true,
    };

    return { material, disposables };
  } catch (err) {
    for (const d of disposables) d.dispose();
    console.warn('[bridge.farDoorGilded] load failed; keeping procedural fallback:', err);
    return null;
  }
}
