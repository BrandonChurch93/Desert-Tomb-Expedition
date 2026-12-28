// Drop-in loader for the Side Treasury (Area 4a) sculpted rough-limestone rock ceiling GLB.
// Strips ONLY the flat downward-facing ceiling triangles inside `treasury.glb`
// (y > -0.94, faceNormal.y < -0.5) after both the shell and ceiling model load cleanly,
// and restores them on dispose().
// Zero custom shaders: stock THREE.MeshStandardMaterial with albedo, normal, and ORM maps.
// Safe fallback: when the GLB or any map cannot be read, the shell ceiling stays untouched.

import * as THREE from 'three';
import { TREASURY_ASSET, type BlenderAssetIo } from '../pillarsTreasury/blenderAssets';
import { relieveTreasuryGoldHeapSandPokeThrough } from './goldHeapSandRelief';
import type { TreasuryTier } from './spec';

export const TREASURY_ROCK_CEILING_BASE_URL = '/assets/pillars_treasury';
export const TREASURY_ROCK_CEILING_ID = 'treasury_rock_ceiling_asset';
export const TREASURY_ROCK_CEILING_PART_ID = 'treasury.rough-rock-ceiling-of-the-treasury';
export const TREASURY_ROCK_CEILING_URLS = {
  glb: `${TREASURY_ROCK_CEILING_BASE_URL}/treasury_rock_ceiling.glb`,
  albedo: `${TREASURY_ROCK_CEILING_BASE_URL}/treasury_rock_ceiling_albedo.png`,
  normal: `${TREASURY_ROCK_CEILING_BASE_URL}/treasury_rock_ceiling_normal.png`,
  orm: `${TREASURY_ROCK_CEILING_BASE_URL}/treasury_rock_ceiling_orm.png`,
} as const;

export interface LoadedTreasuryRockCeiling {
  readonly id: string;
  readonly object: THREE.Object3D;
  readonly material: THREE.MeshStandardMaterial;
  readonly triangles: number;
  readonly drawCalls: number;
  readonly strippedShellTriangles: number;
  readonly dispose: () => void;
}

function triangleCount(g: THREE.BufferGeometry): number {
  if (g.index) return g.index.count / 3;
  const pos = g.attributes.position;
  return pos ? pos.count / 3 : 0;
}

/**
 * Strip only the flat downward-facing ceiling triangles from the loaded `treasury.glb`
 * shell (y > -0.94 && faceNormal.y < -0.5) so wall, doorway, lintel, and floor geometry
 * stay completely untouched.
 */
export function stripShellCeilingFromTreasury(group: THREE.Group): {
  strippedTriangles: number;
  restore: () => void;
} {
  const shell = group.getObjectByName(TREASURY_ASSET.id);
  if (!shell) return { strippedTriangles: 0, restore: () => undefined };

  const restores: Array<() => void> = [];
  let strippedTriangles = 0;
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const fn = new THREE.Vector3();

  shell.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const geom = obj.geometry;
    const pos = geom.getAttribute('position');
    if (!pos) return;

    const prevIndex = geom.getIndex();
    const indices: number[] = [];
    if (prevIndex) {
      const arr = prevIndex.array;
      for (let i = 0; i < arr.length; i++) indices.push(arr[i]!);
    } else {
      for (let i = 0; i < pos.count; i++) indices.push(i);
    }

    const kept: number[] = [];
    let meshStripped = 0;
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i]!, b = indices[i + 1]!, c = indices[i + 2]!;
      const cy = (pos.getY(a) + pos.getY(b) + pos.getY(c)) / 3;
      if (cy > -0.94) {
        ab.set(pos.getX(b) - pos.getX(a), pos.getY(b) - pos.getY(a), pos.getZ(b) - pos.getZ(a));
        ac.set(pos.getX(c) - pos.getX(a), pos.getY(c) - pos.getY(a), pos.getZ(c) - pos.getZ(a));
        fn.crossVectors(ab, ac);
        const len = fn.length();
        if (len > 1e-8 && fn.y / len < -0.5) {
          meshStripped++;
          continue;
        }
      }
      kept.push(a, b, c);
    }

    if (meshStripped > 0) {
      geom.setIndex(kept);
      strippedTriangles += meshStripped;
      restores.push(() => {
        if (prevIndex) geom.setIndex(prevIndex);
        else geom.setIndex(null);
      });
    }
  });

  return {
    strippedTriangles,
    restore: () => {
      for (const fnRestore of restores) fnRestore();
    },
  };
}

export async function attachTreasuryRockCeiling(
  group: THREE.Group,
  io: BlenderAssetIo | null,
  tier: TreasuryTier = 'film',
  isCurrent: () => boolean = () => true,
  waitForShell: () => Promise<boolean> = () => Promise.resolve(true),
): Promise<LoadedTreasuryRockCeiling | null> {
  if (!io) return null;

  let root: THREE.Object3D;
  let albedo: THREE.Texture;
  let normal: THREE.Texture;
  let orm: THREE.Texture;
  try {
    const [loadedRoot, mapsResult] = await Promise.all([
      io.loadGlb(TREASURY_ROCK_CEILING_URLS.glb),
      Promise.allSettled([
        io.loadTexture(TREASURY_ROCK_CEILING_URLS.albedo),
        io.loadTexture(TREASURY_ROCK_CEILING_URLS.normal),
        io.loadTexture(TREASURY_ROCK_CEILING_URLS.orm),
      ]),
    ]);
    const textures = mapsResult.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const failed = mapsResult.find((r) => r.status === 'rejected');
    if (failed) {
      for (const t of new Set(textures)) t.dispose();
      loadedRoot.traverse((o) => {
        if (o instanceof THREE.Mesh) o.geometry.dispose();
      });
      throw failed.reason;
    }
    root = loadedRoot;
    [albedo, normal, orm] = textures as [THREE.Texture, THREE.Texture, THREE.Texture];
  } catch (e) {
    console.warn('[treasury] Rock ceiling asset read failed; keeping shell ceiling.', e);
    return null;
  }

  // Wait for the Treasury shell to finish installing before stripping its 8 flat ceiling triangles.
  await waitForShell().catch(() => false);

  if (!isCurrent()) {
    for (const t of new Set([albedo, normal, orm])) t.dispose();
    root.traverse((o) => {
      if (o instanceof THREE.Mesh) o.geometry.dispose();
    });
    return null;
  }

  for (const t of [albedo, normal, orm]) {
    t.flipY = false;
    t.anisotropy = 4;
    t.wrapS = THREE.ClampToEdgeWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
  }
  albedo.colorSpace = THREE.SRGBColorSpace;
  normal.colorSpace = THREE.NoColorSpace;
  orm.colorSpace = THREE.NoColorSpace;

  const material = new THREE.MeshStandardMaterial({
    name: `${TREASURY_ROCK_CEILING_ID}_mat`,
    color: new THREE.Color('#f0e2cc'),
    emissive: new THREE.Color('#191510'),
    emissiveIntensity: 0.42,
    map: albedo,
    normalMap: normal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    aoMap: orm,
    aoMapIntensity: 0.5,
    roughnessMap: orm,
    roughness: 1.0,
    metalnessMap: orm,
    metalness: 0.0,
  });

  let triangles = 0;
  let drawCalls = 0;
  root.name = TREASURY_ROCK_CEILING_ID;
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    if (Array.isArray(obj.material)) {
      for (const m of obj.material) m.dispose();
    } else if (obj.material) {
      obj.material.dispose();
    }
    obj.material = material;
    obj.castShadow = false;
    obj.receiveShadow = tier !== 'rough';
    obj.userData.unit = 'treasury';
    obj.userData.part = 'ceiling';
    obj.userData.partId = TREASURY_ROCK_CEILING_PART_ID;
    triangles += triangleCount(obj.geometry);
    drawCalls += 1;
  });

  const { strippedTriangles, restore: restoreShellCeiling } = stripShellCeilingFromTreasury(group);
  const { restore: restoreGoldHeapSand } = relieveTreasuryGoldHeapSandPokeThrough(group);

  // Also hide any code-built fallback ceiling if the shell did not load.
  const codeCeiling = group.getObjectByName('treasury_ceiling_rock');
  const prevCodeVisible = codeCeiling ? codeCeiling.visible : false;
  if (codeCeiling) codeCeiling.visible = false;

  group.add(root);

  let disposed = false;
  const dispose = (): void => {
    if (disposed) return;
    disposed = true;
    root.removeFromParent();
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) obj.geometry.dispose();
    });
    material.dispose();
    for (const t of new Set([albedo, normal, orm])) t.dispose();
    restoreGoldHeapSand();
    restoreShellCeiling();
    if (codeCeiling && codeCeiling.parent) {
      codeCeiling.visible = prevCodeVisible;
    }
  };

  return {
    id: TREASURY_ROCK_CEILING_ID,
    object: root,
    material,
    triangles,
    drawCalls,
    strippedShellTriangles: strippedTriangles,
    dispose,
  };
}
