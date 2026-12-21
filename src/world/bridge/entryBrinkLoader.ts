import * as THREE from 'three';

/**
 * Deferred static WebP loader for Blade Bridge foreground entry flagstones, far landing coping
 * slabs, rubble spalls, and doorway threshold sill (`bridge_entry_brink`, Ruling 537f / 538n).
 * Replaces the procedural `entryBrink.onBeforeCompile` shader with baked 1024x512 albedo,
 * roughness, and emissive WebP atlases (`-1` shader program, `0 B` in first download — loaded
 * only inside `buildBridgeUnit` behind the tomb door).
 */

export const BRIDGE_ENTRY_BRINK_ALBEDO_URL = '/assets/bridge_keyroom/bridge_entry_brink_albedo.webp';
export const BRIDGE_ENTRY_BRINK_ROUGHNESS_URL = '/assets/bridge_keyroom/bridge_entry_brink_roughness.webp';
export const BRIDGE_ENTRY_BRINK_EMISSIVE_URL = '/assets/bridge_keyroom/bridge_entry_brink_emissive.webp';

export interface LoadedBridgeEntryBrink {
  readonly albedoMap: THREE.Texture;
  readonly roughnessMap: THREE.Texture;
  readonly emissiveMap: THREE.Texture;
  readonly disposables: ReadonlyArray<{ dispose(): void }>;
}

function loadTexture(url: string, colorSpace: THREE.ColorSpace): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    const loader = new THREE.TextureLoader();
    loader.load(
      url,
      (tex) => {
        tex.colorSpace = colorSpace;
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.anisotropy = 4;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      (err) => reject(err),
    );
  });
}

export async function loadBridgeEntryBrinkAsset(
  brinkMesh: THREE.Mesh | undefined,
  brinkMat: THREE.MeshStandardMaterial,
  isDisposed: () => boolean,
): Promise<LoadedBridgeEntryBrink | null> {
  if (!brinkMesh || isDisposed()) return null;
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;

  let albedoMap: THREE.Texture;
  let roughnessMap: THREE.Texture;
  let emissiveMap: THREE.Texture;
  try {
    [albedoMap, roughnessMap, emissiveMap] = await Promise.all([
      loadTexture(BRIDGE_ENTRY_BRINK_ALBEDO_URL, THREE.SRGBColorSpace),
      loadTexture(BRIDGE_ENTRY_BRINK_ROUGHNESS_URL, THREE.NoColorSpace),
      loadTexture(BRIDGE_ENTRY_BRINK_EMISSIVE_URL, THREE.SRGBColorSpace),
    ]);
  } catch {
    return null;
  }

  if (isDisposed()) {
    albedoMap.dispose();
    roughnessMap.dispose();
    emissiveMap.dispose();
    return null;
  }

  brinkMat.map = albedoMap;
  brinkMat.roughnessMap = roughnessMap;
  brinkMat.emissiveMap = emissiveMap;
  brinkMat.color.setHex(0xffffff);
  brinkMat.roughness = 1.0;
  brinkMat.emissive.setHex(0xffffff);
  brinkMat.emissiveIntensity = 1.0;
  brinkMat.needsUpdate = true;

  brinkMesh.userData = {
    ...brinkMesh.userData,
    isStandIn: false,
    standin: false,
  };

  return {
    albedoMap,
    roughnessMap,
    emissiveMap,
    disposables: [albedoMap, roughnessMap, emissiveMap],
  };
}
