/**
 * Deterministic GLB + baked PBR map drop-in for `treasury.amphora-dust-drifts`
 * (`treasury_amphora_dust_drifts`, Area 4a foreground terracotta amphorae foot collars).
 *
 * Replaces the code-built `THREE.LatheGeometry` + untextured `jarDustDrift` material in
 * `src/world/treasury/clayJars.ts` / `geometry.ts` / `materials.ts` with
 * `public/assets/treasury/amphora_dust_drifts.glb` and its baked albedo/normal/ORM maps.
 * Zero new shader programs, zero draw-call increase.
 */
import * as THREE from 'three';
import { isPartStandIn } from '../../parts/register';
import { defaultBlenderAssetIo, type BlenderAssetIo } from '../pillarsTreasury/blenderAssets';
import type { TreasuryTier } from './spec';

export const TREASURY_AMPHORA_DUST_DRIFTS_PART_ID = 'treasury.amphora-dust-drifts';
export const TREASURY_AMPHORA_DUST_DRIFTS_MESH_NAME = 'treasury_amphora_dust_drifts';

export const TREASURY_AMPHORA_DUST_DRIFTS_URLS = {
  glb: 'assets/treasury/amphora_dust_drifts.glb',
  albedo: 'assets/treasury/amphora_dust_drifts_albedo.png',
  normal: 'assets/treasury/amphora_dust_drifts_normal.png',
  orm: 'assets/treasury/amphora_dust_drifts_orm.png',
} as const;

export interface TreasuryAmphoraDustDriftsHandle {
  readonly object: THREE.Object3D;
  readonly material: THREE.MeshStandardMaterial | THREE.MeshLambertMaterial;
  readonly triangles: number;
  setVisible(visible: boolean): void;
  dispose(): void;
}

export async function attachTreasuryAmphoraDustDrifts(
  group: THREE.Group,
  fallbackMesh: THREE.Mesh | null,
  _tier: TreasuryTier,
  io: BlenderAssetIo | null | undefined,
  isCurrent: () => boolean,
): Promise<TreasuryAmphoraDustDriftsHandle | null> {
  const activeIo = io ?? defaultBlenderAssetIo();
  if (!activeIo) return null;

  let root: THREE.Object3D | null = null;
  let albedo: THREE.Texture | null = null;
  let normal: THREE.Texture | null = null;
  let orm: THREE.Texture | null = null;

  try {
    [root, albedo, normal, orm] = await Promise.all([
      activeIo.loadGlb(TREASURY_AMPHORA_DUST_DRIFTS_URLS.glb),
      activeIo.loadTexture(TREASURY_AMPHORA_DUST_DRIFTS_URLS.albedo),
      activeIo.loadTexture(TREASURY_AMPHORA_DUST_DRIFTS_URLS.normal),
      activeIo.loadTexture(TREASURY_AMPHORA_DUST_DRIFTS_URLS.orm),
    ]);
  } catch (err) {
    console.warn('[treasury] amphora_dust_drifts asset load failed; keeping fallback.', err);
    return null;
  }

  if (!isCurrent() || !root || !albedo || !normal || !orm) {
    albedo?.dispose();
    normal?.dispose();
    orm?.dispose();
    return null;
  }

  for (const tex of [albedo, normal, orm]) {
    tex.flipY = false;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.needsUpdate = true;
  }
  albedo.colorSpace = THREE.SRGBColorSpace;
  normal.colorSpace = THREE.NoColorSpace;
  orm.colorSpace = THREE.NoColorSpace;

  const mat = new THREE.MeshStandardMaterial({
    name: TREASURY_AMPHORA_DUST_DRIFTS_MESH_NAME,
    color: 0xffffff,
    map: albedo,
    normalMap: normal,
    normalScale: new THREE.Vector2(0.75, 0.75),
    aoMap: orm,
    aoMapIntensity: 1.0,
    roughnessMap: orm,
    metalnessMap: orm,
    roughness: 1.0,
    metalness: 0.0,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const standIn = isPartStandIn(TREASURY_AMPHORA_DUST_DRIFTS_PART_ID);
  const ownedGeometries: THREE.BufferGeometry[] = [];
  let triangles = 0;
  let foundMesh = false;

  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    foundMesh = true;
    obj.name = TREASURY_AMPHORA_DUST_DRIFTS_MESH_NAME;
    obj.material = mat;
    obj.castShadow = false;
    obj.receiveShadow = true;
    obj.userData = {
      ...obj.userData,
      part: TREASURY_AMPHORA_DUST_DRIFTS_PART_ID,
      partId: TREASURY_AMPHORA_DUST_DRIFTS_PART_ID,
      category: 'prop',
      standin: standIn,
      isStandIn: standIn,
    };
    if (obj.geometry instanceof THREE.BufferGeometry) {
      if (!obj.geometry.getAttribute('uv1') && obj.geometry.getAttribute('uv')) {
        obj.geometry.setAttribute('uv1', obj.geometry.getAttribute('uv'));
      }
      ownedGeometries.push(obj.geometry);
      const idx = obj.geometry.getIndex();
      const pos = obj.geometry.getAttribute('position');
      triangles += idx ? Math.floor(idx.count / 3) : pos ? Math.floor(pos.count / 3) : 0;
    }
  });

  if (!foundMesh) {
    mat.dispose();
    albedo.dispose();
    normal.dispose();
    orm.dispose();
    return null;
  }

  const container = new THREE.Group();
  container.name = 'treasury_amphora_dust_drifts_asset';
  container.visible = fallbackMesh ? fallbackMesh.visible : true;
  container.userData = {
    part: TREASURY_AMPHORA_DUST_DRIFTS_PART_ID,
    partId: TREASURY_AMPHORA_DUST_DRIFTS_PART_ID,
    standin: standIn,
    isStandIn: standIn,
  };
  container.add(root);
  group.add(container);

  if (fallbackMesh) {
    fallbackMesh.visible = false;
    fallbackMesh.parent?.remove(fallbackMesh);
  }

  let disposed = false;
  return {
    object: container,
    material: mat,
    triangles,
    setVisible(visible: boolean) {
      if (disposed) return;
      container.visible = visible;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      container.parent?.remove(container);
      for (const g of ownedGeometries) g.dispose();
      mat.dispose();
      albedo?.dispose();
      normal?.dispose();
      orm?.dispose();
    },
  };
}
