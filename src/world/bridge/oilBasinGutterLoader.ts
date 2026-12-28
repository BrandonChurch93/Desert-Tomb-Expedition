import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const BRIDGE_OIL_BASIN_GUTTER_PART_ID = 'bridge.oil-basin-and-gutter' as const;

export const BRIDGE_OIL_BASIN_GUTTER_ASSET_URLS = {
  glb: '/assets/bridge_keyroom/bridge_oil_basin_gutter.glb',
  albedo: '/assets/bridge_keyroom/bridge_oil_basin_gutter_albedo.webp',
  roughness: '/assets/bridge_keyroom/bridge_oil_basin_gutter_roughness.webp',
  bump: '/assets/bridge_keyroom/bridge_oil_basin_gutter_bump.webp',
  emberAlbedo: '/assets/bridge_keyroom/bridge_oil_basin_ember_albedo.webp',
} as const;

export const BRIDGE_OIL_BASIN_GUTTER_ASSET_FILES = [
  'public/assets/bridge_keyroom/bridge_oil_basin_gutter.glb',
  'public/assets/bridge_keyroom/bridge_oil_basin_gutter_albedo.webp',
  'public/assets/bridge_keyroom/bridge_oil_basin_gutter_roughness.webp',
  'public/assets/bridge_keyroom/bridge_oil_basin_gutter_bump.webp',
  'public/assets/bridge_keyroom/bridge_oil_basin_ember_albedo.webp',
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

export interface LoadedBridgeOilBasinGutter {
  readonly stoneMaterial: THREE.MeshStandardMaterial;
  readonly emberMaterial: THREE.MeshStandardMaterial;
  readonly disposables: Array<{ dispose: () => void }>;
}

/**
 * Loads the sculpted stone oil basin, left-wall oil gutter + corbels, far floor channel,
 * and ember beds GLB + baked WebP PBR maps, swapping them onto the live bridge meshes.
 * Leaves procedural stand-ins untouched on any load error.
 */
export async function loadBridgeOilBasinGutterAsset(
  stoneTarget: THREE.Mesh | undefined,
  emberTarget: THREE.Mesh | undefined,
  templateStoneMat: THREE.MeshStandardMaterial,
  templateEmberMat: THREE.MeshStandardMaterial,
  isDisposed: () => boolean,
): Promise<LoadedBridgeOilBasinGutter | null> {
  if (!stoneTarget && !emberTarget) return null;
  const disposables: Array<{ dispose: () => void }> = [];
  try {
    const [scene, albedo, roughness, bump, emberAlbedo] = await Promise.all([
      loadGlb(BRIDGE_OIL_BASIN_GUTTER_ASSET_URLS.glb),
      loadImageTexture(BRIDGE_OIL_BASIN_GUTTER_ASSET_URLS.albedo, THREE.SRGBColorSpace),
      loadImageTexture(BRIDGE_OIL_BASIN_GUTTER_ASSET_URLS.roughness, THREE.NoColorSpace),
      loadImageTexture(BRIDGE_OIL_BASIN_GUTTER_ASSET_URLS.bump, THREE.NoColorSpace),
      loadImageTexture(BRIDGE_OIL_BASIN_GUTTER_ASSET_URLS.emberAlbedo, THREE.SRGBColorSpace),
    ]);
    disposables.push(albedo, roughness, bump, emberAlbedo);

    if (isDisposed()) {
      for (const d of disposables) d.dispose();
      return null;
    }

    const srcStone = findFirstMesh(scene, 'bridge_oil_basin_gutter_stone');
    const srcEmber = findFirstMesh(scene, 'bridge_oil_basin_ember_beds');
    if (!srcStone || !srcEmber) {
      throw new Error(`[bridge.oilBasinGutter] missing expected meshes in ${BRIDGE_OIL_BASIN_GUTTER_ASSET_URLS.glb}`);
    }

    const stoneGeo = srcStone.geometry.clone();
    const emberGeo = srcEmber.geometry.clone();
    const stoneMaterial = new THREE.MeshStandardMaterial({
      name: 'bridge_oil_basin_gutter_stone_built',
      map: albedo,
      roughnessMap: roughness,
      bumpMap: bump,
      bumpScale: 0.046,
      color: 0xffe4c4,
      roughness: 0.64,
      metalness: 0.10,
      emissive: new THREE.Color(0xd47e2a),
      emissiveMap: albedo,
      emissiveIntensity: 0,
      envMap: templateStoneMat.envMap,
      envMapIntensity: 0.28,
    });
    const emberMaterial = new THREE.MeshStandardMaterial({
      name: 'bridge_oil_basin_ember_beds_built',
      map: emberAlbedo,
      emissiveMap: emberAlbedo,
      color: 0x4a1d08,
      emissive: new THREE.Color(0xff9c2e),
      emissiveIntensity: templateEmberMat.emissiveIntensity,
      roughness: 0.86,
      metalness: 0.05,
    });
    disposables.push(stoneGeo, emberGeo, stoneMaterial, emberMaterial);

    if (stoneTarget) {
      stoneTarget.geometry = stoneGeo;
      stoneTarget.material = stoneMaterial;
      stoneTarget.userData = {
        ...stoneTarget.userData,
        isStandIn: false,
        standin: false,
        partId: BRIDGE_OIL_BASIN_GUTTER_PART_ID,
        blenderMade: true,
      };
    }
    if (emberTarget) {
      emberTarget.geometry = emberGeo;
      emberTarget.material = emberMaterial;
      emberTarget.userData = {
        ...emberTarget.userData,
        isStandIn: false,
        standin: false,
        partId: BRIDGE_OIL_BASIN_GUTTER_PART_ID,
        blenderMade: true,
      };
    }

    return { stoneMaterial, emberMaterial, disposables };
  } catch (err) {
    for (const d of disposables) d.dispose();
    console.warn('[bridge.oilBasinGutter] load failed; keeping procedural stand-in:', err);
    return null;
  }
}
