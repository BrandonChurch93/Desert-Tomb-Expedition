import * as THREE from 'three';

/**
 * Deferred static WebP loader for Blade Bridge painted flanking pillar collars & dados
 * (`bridge_far_pillars_painted`, Ruling 537f / 538s).
 * Replaces `paintedPillar.onBeforeCompile` (`-1` WebGL shader program) with pre-baked
 * sRGB albedo, emissive firelight bounce, ORM (roughness G / metalness B), and bump WebP
 * atlases (`0 B` in first download — loaded only inside `buildBridgeUnit` behind the tomb door).
 */

export const BRIDGE_FAR_PILLARS_PAINTED_ALBEDO_URL =
  '/assets/bridge_keyroom/bridge_far_pillars_painted_albedo.webp';
export const BRIDGE_FAR_PILLARS_PAINTED_EMISSIVE_URL =
  '/assets/bridge_keyroom/bridge_far_pillars_painted_emissive.webp';
export const BRIDGE_FAR_PILLARS_PAINTED_ORM_URL =
  '/assets/bridge_keyroom/bridge_far_pillars_painted_orm.webp';
export const BRIDGE_FAR_PILLARS_PAINTED_BUMP_URL =
  '/assets/bridge_keyroom/bridge_far_pillars_painted_bump.webp';

export interface LoadedBridgeFarPillarsPainted {
  readonly albedo: THREE.Texture;
  readonly emissive: THREE.Texture;
  readonly orm: THREE.Texture;
  readonly bump: THREE.Texture;
  readonly disposables: ReadonlyArray<{ dispose(): void }>;
}

function loadTexture(url: string, colorSpace: THREE.ColorSpace): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    const loader = new THREE.TextureLoader();
    loader.load(
      url,
      (tex) => {
        tex.colorSpace = colorSpace;
        tex.wrapS = THREE.RepeatWrapping;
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

export async function loadBridgeFarPillarsPaintedAsset(
  targetMesh: THREE.Object3D | undefined,
  material: THREE.MeshStandardMaterial,
  isDisposed: () => boolean,
): Promise<LoadedBridgeFarPillarsPainted | null> {
  if (!targetMesh || isDisposed()) return null;
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;

  let albedo: THREE.Texture;
  let emissive: THREE.Texture;
  let orm: THREE.Texture;
  let bump: THREE.Texture;
  try {
    [albedo, emissive, orm, bump] = await Promise.all([
      loadTexture(BRIDGE_FAR_PILLARS_PAINTED_ALBEDO_URL, THREE.SRGBColorSpace),
      loadTexture(BRIDGE_FAR_PILLARS_PAINTED_EMISSIVE_URL, THREE.SRGBColorSpace),
      loadTexture(BRIDGE_FAR_PILLARS_PAINTED_ORM_URL, THREE.NoColorSpace),
      loadTexture(BRIDGE_FAR_PILLARS_PAINTED_BUMP_URL, THREE.NoColorSpace),
    ]);
  } catch {
    return null;
  }

  if (isDisposed()) {
    albedo.dispose();
    emissive.dispose();
    orm.dispose();
    bump.dispose();
    return null;
  }

  material.map = albedo;
  material.emissiveMap = emissive;
  material.roughnessMap = orm;
  material.metalnessMap = orm;
  material.bumpMap = bump;
  material.color.setHex(0xffffff);
  material.emissive.setHex(0xffffff);
  material.emissiveIntensity = 1.0;
  material.roughness = 1.0;
  material.metalness = 1.0;
  material.needsUpdate = true;

  targetMesh.userData = {
    ...targetMesh.userData,
    isStandIn: false,
    standin: false,
  };

  return {
    albedo,
    emissive,
    orm,
    bump,
    disposables: [albedo, emissive, orm, bump],
  };
}
