/**
 * Deterministic GLB + data-backed dust-veil map drop-in for `treasury.wall-dust-veil`
 * (`treasury_wall_dust_veil`, Area 4a north carved relief wall).
 *
 * Replaces the code-built `THREE.PlaneGeometry(4.7, 1.94)` + untextured material in
 * `src/world/treasury/geometry.ts` / `materials.ts` with `public/assets/treasury/wall_dust_veil.glb`
 * and `public/assets/treasury/wall_dust_veil_albedo.png` (playable WebP in rough mode).
 * Zero new shader programs, zero draw-call increase, preserves SP8 brush-clearing visibility.
 */
import * as THREE from 'three';
import { isPartStandIn } from '../../parts/register';
import { defaultBlenderAssetIo, type BlenderAssetIo } from '../pillarsTreasury/blenderAssets';
import { TREASURY_BOUNDS, type TreasuryTier } from './spec';

export const TREASURY_WALL_DUST_VEIL_PART_ID = 'treasury.wall-dust-veil';
export const TREASURY_WALL_DUST_VEIL_MESH_NAME = 'treasury_wall_dust_veil';
export const TREASURY_WALL_DUST_VEIL_GLB = 'assets/treasury/wall_dust_veil.glb';
export const TREASURY_WALL_DUST_VEIL_ALBEDO = 'assets/treasury/wall_dust_veil_albedo.png';

export interface TreasuryWallDustVeilHandle {
  readonly object: THREE.Object3D;
  setVisible(visible: boolean): void;
  dispose(): void;
}

export async function attachTreasuryWallDustVeil(
  group: THREE.Group,
  fallbackMesh: THREE.Mesh | null,
  tier: TreasuryTier,
  io: BlenderAssetIo | null | undefined,
  isCurrent: () => boolean,
): Promise<TreasuryWallDustVeilHandle | null> {
  const activeIo = io ?? defaultBlenderAssetIo();
  if (!activeIo) return null;

  let root: THREE.Object3D | null = null;
  let albedo: THREE.Texture | null = null;

  try {
    [root, albedo] = await Promise.all([
      activeIo.loadGlb(TREASURY_WALL_DUST_VEIL_GLB),
      activeIo.loadTexture(TREASURY_WALL_DUST_VEIL_ALBEDO),
    ]);
  } catch (err) {
    console.warn('[treasury] wall_dust_veil asset load failed; keeping fallback.', err);
    return null;
  }

  if (!isCurrent() || !root || !albedo) {
    albedo?.dispose();
    return null;
  }

  albedo.wrapS = THREE.ClampToEdgeWrapping;
  albedo.wrapT = THREE.ClampToEdgeWrapping;
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.needsUpdate = true;

  const isRough = tier === 'rough';
  const mat = isRough
    ? new THREE.MeshLambertMaterial({
        name: TREASURY_WALL_DUST_VEIL_MESH_NAME,
        color: 0xffffff,
        map: albedo,
        transparent: true,
        opacity: 1.0,
        depthWrite: false,
      })
    : new THREE.MeshStandardMaterial({
        name: TREASURY_WALL_DUST_VEIL_MESH_NAME,
        color: 0xffffff,
        map: albedo,
        roughness: 0.96,
        metalness: 0.0,
        transparent: true,
        opacity: 1.0,
        depthWrite: false,
      });

  const standIn = isPartStandIn(TREASURY_WALL_DUST_VEIL_PART_ID);
  const ownedGeometries: THREE.BufferGeometry[] = [];
  let veilMesh: THREE.Mesh | null = null;

  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    if (!veilMesh) veilMesh = obj;
    obj.name = TREASURY_WALL_DUST_VEIL_MESH_NAME;
    obj.material = mat;
    obj.castShadow = false;
    obj.receiveShadow = false;
    obj.userData = {
      ...obj.userData,
      part: TREASURY_WALL_DUST_VEIL_PART_ID,
      partId: TREASURY_WALL_DUST_VEIL_PART_ID,
      category: 'effect',
      standin: standIn,
      isStandIn: standIn,
    };
    if (obj.geometry instanceof THREE.BufferGeometry) {
      ownedGeometries.push(obj.geometry);
    }
  });

  if (!veilMesh) {
    mat.dispose();
    albedo.dispose();
    return null;
  }

  const container = new THREE.Group();
  container.name = 'treasury_wall_dust_veil_asset';
  if (fallbackMesh) {
    container.position.copy(fallbackMesh.position);
    container.rotation.copy(fallbackMesh.rotation);
    container.scale.copy(fallbackMesh.scale);
    container.visible = fallbackMesh.visible;
  } else {
    container.position.set(
      (TREASURY_BOUNDS.min[0] + TREASURY_BOUNDS.max[0]) / 2,
      (TREASURY_BOUNDS.min[1] + TREASURY_BOUNDS.max[1]) / 2,
      -42.195,
    );
    container.visible = true;
  }
  container.userData = {
    part: TREASURY_WALL_DUST_VEIL_PART_ID,
    partId: TREASURY_WALL_DUST_VEIL_PART_ID,
    standin: standIn,
    isStandIn: standIn,
  };
  container.add(root);

  const fallbackParent = fallbackMesh?.parent ?? null;
  if (fallbackMesh && fallbackParent) {
    fallbackParent.remove(fallbackMesh);
  }
  group.add(container);

  const activeMesh: THREE.Mesh = veilMesh;
  activeMesh.visible = fallbackMesh ? fallbackMesh.visible : true;

  let disposed = false;
  return {
    object: container,
    setVisible(visible: boolean) {
      container.visible = visible;
      activeMesh.visible = visible;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      container.removeFromParent();
      if (fallbackMesh && fallbackParent && !fallbackMesh.parent) {
        fallbackParent.add(fallbackMesh);
      }
      for (const g of ownedGeometries) g.dispose();
      mat.dispose();
      albedo?.dispose();
    },
  };
}
