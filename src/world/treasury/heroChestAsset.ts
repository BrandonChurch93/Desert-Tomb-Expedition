import * as THREE from 'three';
import { isPartStandIn } from '../../parts/register';
import type { BlenderAssetIo } from '../pillarsTreasury/blenderAssets';

export const TREASURY_HERO_CHEST_PART_ID = 'treasury.chests';
export const TREASURY_HERO_CHEST_GLB = '/assets/treasury/hero_chest.glb';
export const TREASURY_HERO_CHEST_ALBEDO = '/assets/treasury/hero_chest_albedo.png';
export const TREASURY_HERO_CHEST_NORMAL = '/assets/treasury/hero_chest_normal.png';
export const TREASURY_HERO_CHEST_ORM = '/assets/treasury/hero_chest_orm.png';

export interface LoadedTreasuryHeroChest {
  readonly lidMesh: THREE.Mesh;
  readonly rimClothMesh: THREE.Mesh;
  readonly material: THREE.MeshStandardMaterial;
  readonly triangles: number;
  readonly drawCalls: number;
  readonly dispose: () => void;
}

function countTriangles(mesh: THREE.Mesh): number {
  const g = mesh.geometry;
  if (g.index) return Math.floor(g.index.count / 3);
  const pos = g.getAttribute('position');
  return pos ? Math.floor(pos.count / 3) : 0;
}

/**
 * Loads the Blender-authored hero chest lid, rim collar, and woven lining cushion
 * (`public/assets/treasury/hero_chest.glb` + 3 PBR maps).
 *
 * Mounts `treasury_hero_chest_lid` inside `treasury_hero_chest_lid_pivot` so interactive
 * `setChestOpen(frac)` hinges the lid cleanly, and mounts `treasury_hero_chest_rim_cloth`
 * directly on `group`. Removes any code-built chest stand-in duplicates if present.
 */
export async function attachTreasuryHeroChest(
  group: THREE.Group,
  io: BlenderAssetIo | null,
): Promise<LoadedTreasuryHeroChest | null> {
  if (!io) return null;

  let loaded: THREE.Object3D;
  let albedo: THREE.Texture;
  let normal: THREE.Texture;
  let orm: THREE.Texture;
  try {
    const [glb, a, n, o] = await Promise.all([
      io.loadGlb(TREASURY_HERO_CHEST_GLB),
      io.loadTexture(TREASURY_HERO_CHEST_ALBEDO),
      io.loadTexture(TREASURY_HERO_CHEST_NORMAL),
      io.loadTexture(TREASURY_HERO_CHEST_ORM),
    ]);
    loaded = glb;
    albedo = a;
    normal = n;
    orm = o;
  } catch (err) {
    console.warn(`[treasury] Hero chest asset not loaded. ${String(err)}`);
    return null;
  }

  albedo.colorSpace = THREE.SRGBColorSpace;
  normal.colorSpace = THREE.NoColorSpace;
  orm.colorSpace = THREE.NoColorSpace;
  for (const t of [albedo, normal, orm]) {
    t.flipY = false;
    t.needsUpdate = true;
  }

  let lidMesh: THREE.Mesh | null = null;
  let rimClothMesh: THREE.Mesh | null = null;
  const origMaterials = new Set<THREE.Material>();

  loaded.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
      if (mat) origMaterials.add(mat);
    }
    if (m.name === 'treasury_hero_chest_lid') lidMesh = m;
    else if (m.name === 'treasury_hero_chest_rim_cloth') rimClothMesh = m;
  });
  for (const mat of origMaterials) mat.dispose();

  if (!lidMesh || !rimClothMesh) {
    albedo.dispose();
    normal.dispose();
    orm.dispose();
    return null;
  }

  const material = new THREE.MeshStandardMaterial({
    name: 'treasury_hero_chest_pbr',
    map: albedo,
    normalMap: normal,
    aoMap: orm,
    roughnessMap: orm,
    metalnessMap: orm,
    roughness: 0.85,
    metalness: 0.62,
  });

  const standin = isPartStandIn(TREASURY_HERO_CHEST_PART_ID);
  const setupMesh = (mesh: THREE.Mesh): void => {
    mesh.material = material;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    if (!mesh.geometry.getAttribute('uv2') && mesh.geometry.getAttribute('uv')) {
      mesh.geometry.setAttribute('uv2', mesh.geometry.getAttribute('uv'));
    }
    mesh.userData = {
      ...mesh.userData,
      partId: TREASURY_HERO_CHEST_PART_ID,
      isStandIn: standin,
      standin,
      unit: 'treasury',
      areaId: '4a',
      kind: 'prop',
    };
  };

  setupMesh(lidMesh);
  setupMesh(rimClothMesh);

  // Remove any leftover code-built chest stand-ins rather than hiding them (Rule 56)
  for (const dupName of [
    'treasury_hero_chest_lid_wood',
    'treasury_hero_chest_lid_bronze',
    'treasury_hero_chest_rim_wood',
    'treasury_chest_lining_cloth',
    'treasury_chests_wood',
    'treasury_chests_bronze',
    'treasury_chests_iron',
  ]) {
    const dup = group.getObjectByName(dupName);
    if (dup) dup.removeFromParent();
  }

  const pivot = group.getObjectByName('treasury_hero_chest_lid_pivot') ?? group;
  pivot.add(lidMesh);
  group.add(rimClothMesh);

  const triangles = countTriangles(lidMesh) + countTriangles(rimClothMesh);
  let disposed = false;

  return {
    lidMesh,
    rimClothMesh,
    material,
    triangles,
    drawCalls: 2,
    dispose: () => {
      if (disposed) return;
      disposed = true;
      lidMesh?.removeFromParent();
      rimClothMesh?.removeFromParent();
      lidMesh?.geometry.dispose();
      rimClothMesh?.geometry.dispose();
      material.dispose();
      albedo.dispose();
      normal.dispose();
      orm.dispose();
    },
  };
}
