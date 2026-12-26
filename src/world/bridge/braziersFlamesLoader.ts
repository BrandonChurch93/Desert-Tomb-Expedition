import * as THREE from 'three';

/**
 * Deferred static WebP loader for Blade Bridge hammered-bronze tripod fire bowls and roaring
 * flame plumes (`bridge_fire_bowls_bronze`, `bridge_fire_bowls_standin`, `bridge_flame_cores`,
 * `bridge_flame_outers`, Ruling 537f / 538s).
 * Replaces `fireBowlBronze.onBeforeCompile` and swaps both `createPlumeMaterial` `ShaderMaterial`s
 * on `flameCores` / `flameOuters` to plain `THREE.MeshBasicMaterial` + `bridge_flame_plume.webp`
 * (`-3` WebGL shader programs, `0 B` in first download — loaded only inside `buildBridgeUnit`
 * behind the tomb door).
 */

export const BRIDGE_FIRE_BOWLS_ALBEDO_URL = '/assets/bridge_keyroom/bridge_fire_bowls_albedo.webp';
export const BRIDGE_FIRE_BOWLS_EMISSIVE_URL = '/assets/bridge_keyroom/bridge_fire_bowls_emissive.webp';
export const BRIDGE_FLAME_PLUME_URL = '/assets/bridge_keyroom/bridge_flame_plume.webp';
export const BRIDGE_BRAZIER_FLAME_PLUME_URL = '/assets/bridge_keyroom/bridge_brazier_flame_plume.webp';

export interface LoadedBridgeBraziersFlames {
  readonly bowlAlbedo: THREE.Texture;
  readonly bowlEmissive: THREE.Texture;
  readonly flamePlume: THREE.Texture;
  readonly disposables: ReadonlyArray<{ dispose(): void }>;
}

function loadTexture(
  url: string,
  colorSpace: THREE.ColorSpace,
  wrapS: THREE.Wrapping,
): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    const loader = new THREE.TextureLoader();
    loader.load(
      url,
      (tex) => {
        tex.colorSpace = colorSpace;
        tex.wrapS = wrapS;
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

export async function loadBridgeBraziersFlamesAsset(
  bowlMeshes: ReadonlyArray<THREE.Object3D | undefined>,
  flameCoresMesh: THREE.InstancedMesh,
  flameOutersMesh: THREE.InstancedMesh,
  fireBowlMat: THREE.MeshStandardMaterial,
  isDisposed: () => boolean,
): Promise<LoadedBridgeBraziersFlames | null> {
  if (isDisposed()) return null;
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;

  let bowlAlbedo: THREE.Texture;
  let bowlEmissive: THREE.Texture;
  let flamePlume: THREE.Texture;
  try {
    [bowlAlbedo, bowlEmissive, flamePlume] = await Promise.all([
      loadTexture(BRIDGE_FIRE_BOWLS_ALBEDO_URL, THREE.SRGBColorSpace, THREE.RepeatWrapping),
      loadTexture(BRIDGE_FIRE_BOWLS_EMISSIVE_URL, THREE.SRGBColorSpace, THREE.RepeatWrapping),
      loadTexture(BRIDGE_BRAZIER_FLAME_PLUME_URL, THREE.SRGBColorSpace, THREE.ClampToEdgeWrapping),
    ]);
  } catch {
    return null;
  }

  if (isDisposed()) {
    bowlAlbedo.dispose();
    bowlEmissive.dispose();
    flamePlume.dispose();
    return null;
  }

  fireBowlMat.map = bowlAlbedo;
  fireBowlMat.emissiveMap = bowlEmissive;
  fireBowlMat.color.setHex(0xffffff);
  fireBowlMat.emissive.setHex(0xffffff);
  fireBowlMat.emissiveIntensity = 1.0;
  fireBowlMat.needsUpdate = true;

  const bakedFlameMat = new THREE.MeshBasicMaterial({
    name: 'bridge_flame_plume_baked',
    map: flamePlume,
    color: 0xffffff,
    transparent: true,
    opacity: 1.0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  flameCoresMesh.material = bakedFlameMat;
  flameOutersMesh.material = bakedFlameMat;

  for (const m of [...bowlMeshes, flameCoresMesh, flameOutersMesh]) {
    if (!m) continue;
    m.userData = {
      ...m.userData,
      isStandIn: false,
      standin: false,
    };
  }

  return {
    bowlAlbedo,
    bowlEmissive,
    flamePlume,
    disposables: [bowlAlbedo, bowlEmissive, flamePlume, bakedFlameMat],
  };
}
