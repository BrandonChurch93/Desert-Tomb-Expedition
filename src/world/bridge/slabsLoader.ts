import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const BRIDGE_SLABS_PART_ID = 'bridge.stone-bridge-of-about-5-slabs' as const;

export const BRIDGE_SLABS_ASSET_URLS = {
  glb: '/assets/bridge_keyroom/bridge_slabs.glb',
  albedo: '/assets/bridge_keyroom/bridge_slabs_albedo.webp',
  roughness: '/assets/bridge_keyroom/bridge_slabs_roughness.webp',
  bump: '/assets/bridge_keyroom/bridge_slabs_bump.webp',
} as const;

export const BRIDGE_SLABS_ASSET_FILES = [
  'public/assets/bridge_keyroom/bridge_slabs.glb',
  'public/assets/bridge_keyroom/bridge_slabs_albedo.webp',
  'public/assets/bridge_keyroom/bridge_slabs_roughness.webp',
  'public/assets/bridge_keyroom/bridge_slabs_bump.webp',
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

export interface LoadedBridgeSlabs {
  readonly material: THREE.MeshStandardMaterial;
  readonly disposables: Array<{ dispose: () => void }>;
}

/**
 * Loads the shipped R29/R8 stone bridge slabs GLB and baked PBR WebP maps and swaps them onto
 * the 5 breakable deck plank meshes. Leaves procedural planks untouched on any load error.
 */
export async function loadBridgeSlabsAsset(
  planks: readonly THREE.Mesh[],
  templateMat: THREE.MeshStandardMaterial,
  isDisposed: () => boolean,
): Promise<LoadedBridgeSlabs | null> {
  const disposables: Array<{ dispose: () => void }> = [];
  try {
    const [scene, albedo, roughness, bump] = await Promise.all([
      loadGlb(BRIDGE_SLABS_ASSET_URLS.glb),
      loadImageTexture(BRIDGE_SLABS_ASSET_URLS.albedo, THREE.SRGBColorSpace),
      loadImageTexture(BRIDGE_SLABS_ASSET_URLS.roughness, THREE.NoColorSpace),
      loadImageTexture(BRIDGE_SLABS_ASSET_URLS.bump, THREE.NoColorSpace),
    ]);
    disposables.push(albedo, roughness, bump);

    if (isDisposed()) {
      for (const d of disposables) d.dispose();
      return null;
    }

    const clonedGeos: THREE.BufferGeometry[] = [];
    for (const plank of planks) {
      const node = scene.getObjectByName(plank.name);
      let srcMesh: THREE.Mesh | null = null;
      if (node) {
        node.traverse((o) => {
          if (!srcMesh && (o as THREE.Mesh).isMesh) srcMesh = o as THREE.Mesh;
        });
      }
      if (!srcMesh) {
        throw new Error(`[bridge.slabs] missing mesh "${plank.name}" in ${BRIDGE_SLABS_ASSET_URLS.glb}`);
      }
      const g = (srcMesh as THREE.Mesh).geometry.clone();
      clonedGeos.push(g);
    }

    const material = new THREE.MeshStandardMaterial({
      name: 'bridge_deck_stone',
      map: albedo,
      roughnessMap: roughness,
      bumpMap: bump,
      bumpScale: templateMat.bumpScale,
      color: new THREE.Color(0xf6f0e6),
      roughness: templateMat.roughness,
      metalness: templateMat.metalness,
      emissive: new THREE.Color(0xdccfb9),
      emissiveMap: albedo,
      emissiveIntensity: 0,
      envMap: templateMat.envMap,
      envMapIntensity: templateMat.envMapIntensity,
    });
    disposables.push(material, ...clonedGeos);

    planks.forEach((plank, i) => {
      plank.geometry = clonedGeos[i];
      plank.material = material;
      plank.userData = {
        ...plank.userData,
        isStandIn: false,
        standin: false,
        partId: BRIDGE_SLABS_PART_ID,
        blenderMade: true,
      };
    });

    return { material, disposables };
  } catch (err) {
    for (const d of disposables) d.dispose();
    console.warn('[bridge.slabs] load failed; keeping procedural slabs fallback:', err);
    return null;
  }
}
