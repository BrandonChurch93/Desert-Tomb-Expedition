import * as THREE from 'three';
import type { BlenderAssetIo } from '../pillarsTreasury/blenderAssets';

export const TREASURY_DOORWAY_SCONCE_GLB = '/assets/treasury/doorway_sconce.glb';
export const TREASURY_DOORWAY_SCONCE_STONE_ALBEDO = '/assets/treasury/doorway_sconce_stone_albedo.png';
export const TREASURY_DOORWAY_SCONCE_STONE_NORMAL = '/assets/treasury/doorway_sconce_stone_normal.png';
export const TREASURY_DOORWAY_SCONCE_STONE_ORM = '/assets/treasury/doorway_sconce_stone_orm.png';
export const TREASURY_DOORWAY_SCONCE_IRON_ALBEDO = '/assets/treasury/doorway_sconce_iron_albedo.png';
export const TREASURY_DOORWAY_SCONCE_IRON_NORMAL = '/assets/treasury/doorway_sconce_iron_normal.png';
export const TREASURY_DOORWAY_SCONCE_IRON_ORM = '/assets/treasury/doorway_sconce_iron_orm.png';

export const TREASURY_DOORWAY_SCONCE_MESH_NAMES = [
  'treasury_doorway_threshold',
  'treasury_doorway_reveal',
  'treasury_sconce_wall_mount',
] as const;

export type TreasuryDoorwaySconceMeshName = (typeof TREASURY_DOORWAY_SCONCE_MESH_NAMES)[number];

export interface LoadedTreasuryDoorwaySconce {
  readonly meshes: ReadonlyMap<TreasuryDoorwaySconceMeshName, THREE.Mesh>;
  readonly stoneMaterial: THREE.MeshStandardMaterial;
  readonly ironMaterial: THREE.MeshStandardMaterial;
  readonly triangles: number;
  readonly dispose: () => void;
}

function countTriangles(mesh: THREE.Mesh): number {
  const g = mesh.geometry;
  if (g.index) return Math.floor(g.index.count / 3);
  const pos = g.getAttribute('position');
  return pos ? Math.floor(pos.count / 3) : 0;
}

/**
 * Strips the 304-triangle legacy duplicate sconce collar baked into `treasury.glb`
 * (`x in [5.59..6.20], maxX > 5.66, y in [-2.25..-1.80], z in [-38.76..-38.44]`).
 * That legacy collar jutted out to `x = 6.14` at `y = -1.865` directly beneath the
 * unshadowed sconce PointLight, creating a stark white horizontal sliver under the
 * bronze sconce cup rim in eye-height doorway views (Ruling 538ch).
 */
export function stripLegacyShellSconceCollar(group: THREE.Group): number {
  let removedTris = 0;
  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || mesh.userData?.legacySconceCollarStripped) return;
    if (
      mesh.name === 'treasury_bronze_artifacts' ||
      mesh.name === 'treasury_sconce_wall_mount' ||
      mesh.name === 'treasury_doorway_threshold' ||
      mesh.name === 'treasury_doorway_reveal'
    ) {
      return;
    }
    const geom = mesh.geometry;
    const pos = geom?.getAttribute('position') as THREE.BufferAttribute | undefined;
    const idx = geom?.getIndex();
    if (!pos || !idx || idx.count < 3000) return;

    const kept: number[] = [];
    let strippedHere = 0;
    for (let i = 0; i < idx.count; i += 3) {
      const a = idx.getX(i);
      const b = idx.getX(i + 1);
      const c = idx.getX(i + 2);
      const ax = pos.getX(a), bx = pos.getX(b), cx = pos.getX(c);
      const minX = Math.min(ax, bx, cx);
      const maxX = Math.max(ax, bx, cx);
      if (minX >= 5.59 && maxX <= 6.20 && maxX > 5.66) {
        const ay = pos.getY(a), by = pos.getY(b), cy = pos.getY(c);
        const minY = Math.min(ay, by, cy);
        const maxY = Math.max(ay, by, cy);
        if (minY >= -2.25 && maxY <= -1.80) {
          const az = pos.getZ(a), bz = pos.getZ(b), cz = pos.getZ(c);
          const minZ = Math.min(az, bz, cz);
          const maxZ = Math.max(az, bz, cz);
          if (minZ >= -38.76 && maxZ <= -38.44) {
            strippedHere++;
            continue;
          }
        }
      }
      kept.push(a, b, c);
    }

    mesh.userData = { ...mesh.userData, legacySconceCollarStripped: true };
    if (strippedHere > 0) {
      geom.setIndex(kept);
      removedTris += strippedHere;
    }
  });
  return removedTris;
}

/**
 * Replaces the three code-built Treasury stand-in meshes (`treasury_doorway_threshold`,
 * `treasury_doorway_reveal`, `treasury_sconce_wall_mount`) with sculpted, UV-unwrapped
 * GLB geometry and baked stone/iron PBR maps (`public/assets/treasury/doorway_sconce.glb`).
 * Removes the code-built stand-in duplicates rather than hiding them (Rule 56).
 */
export async function attachTreasuryDoorwaySconce(
  group: THREE.Group,
  io: BlenderAssetIo | null,
): Promise<LoadedTreasuryDoorwaySconce | null> {
  if (!io) return null;

  let loaded: THREE.Object3D;
  let stoneAlbedo: THREE.Texture;
  let stoneNormal: THREE.Texture;
  let stoneOrm: THREE.Texture;
  let ironAlbedo: THREE.Texture;
  let ironNormal: THREE.Texture;
  let ironOrm: THREE.Texture;

  try {
    [
      loaded,
      stoneAlbedo,
      stoneNormal,
      stoneOrm,
      ironAlbedo,
      ironNormal,
      ironOrm,
    ] = await Promise.all([
      io.loadGlb(TREASURY_DOORWAY_SCONCE_GLB),
      io.loadTexture(TREASURY_DOORWAY_SCONCE_STONE_ALBEDO),
      io.loadTexture(TREASURY_DOORWAY_SCONCE_STONE_NORMAL),
      io.loadTexture(TREASURY_DOORWAY_SCONCE_STONE_ORM),
      io.loadTexture(TREASURY_DOORWAY_SCONCE_IRON_ALBEDO),
      io.loadTexture(TREASURY_DOORWAY_SCONCE_IRON_NORMAL),
      io.loadTexture(TREASURY_DOORWAY_SCONCE_IRON_ORM),
    ]);
  } catch (err) {
    console.warn(`[treasury] Doorway & sconce mount asset not loaded. ${String(err)}`);
    return null;
  }

  stoneAlbedo.colorSpace = THREE.SRGBColorSpace;
  ironAlbedo.colorSpace = THREE.SRGBColorSpace;
  for (const t of [stoneNormal, stoneOrm, ironNormal, ironOrm]) {
    t.colorSpace = THREE.NoColorSpace;
  }
  for (const t of [stoneAlbedo, stoneNormal, stoneOrm, ironAlbedo, ironNormal, ironOrm]) {
    t.flipY = false;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.needsUpdate = true;
  }

  const meshes = new Map<TreasuryDoorwaySconceMeshName, THREE.Mesh>();
  const origMaterials = new Set<THREE.Material>();
  const validNames = new Set<string>(TREASURY_DOORWAY_SCONCE_MESH_NAMES);

  loaded.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
      if (mat) origMaterials.add(mat);
    }
    if (validNames.has(m.name)) {
      meshes.set(m.name as TreasuryDoorwaySconceMeshName, m);
    }
  });
  for (const mat of origMaterials) mat.dispose();

  if (meshes.size === 0) {
    for (const t of [stoneAlbedo, stoneNormal, stoneOrm, ironAlbedo, ironNormal, ironOrm]) {
      t.dispose();
    }
    return null;
  }

  const stoneMaterial = new THREE.MeshStandardMaterial({
    name: 'treasury_doorway_stone_pbr',
    map: stoneAlbedo,
    normalMap: stoneNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    aoMap: stoneOrm,
    roughnessMap: stoneOrm,
    roughness: 1.0,
    metalness: 0.02,
  });

  const ironMaterial = new THREE.MeshStandardMaterial({
    name: 'treasury_sconce_iron_pbr',
    map: ironAlbedo,
    normalMap: ironNormal,
    normalScale: new THREE.Vector2(0.9, 0.9),
    aoMap: ironOrm,
    roughnessMap: ironOrm,
    metalnessMap: ironOrm,
    roughness: 1.0,
    metalness: 1.0,
  });

  let triangles = 0;
  for (const [name, mesh] of meshes) {
    const isIron = name === 'treasury_sconce_wall_mount';
    mesh.material = isIron ? ironMaterial : stoneMaterial;
    mesh.castShadow = isIron;
    mesh.receiveShadow = true;
    if (!mesh.geometry.getAttribute('uv2') && mesh.geometry.getAttribute('uv')) {
      mesh.geometry.setAttribute('uv2', mesh.geometry.getAttribute('uv'));
    }
    mesh.userData = {
      ...mesh.userData,
      partId: 'treasury.carved-wall-of-about-6-panels-stars-a-sun-disc-s',
      isStandIn: false,
      standin: false,
      unit: 'treasury',
      areaId: '4a',
      kind: name === 'treasury_doorway_threshold' ? 'floor' : isIron ? 'prop' : 'wall',
    };

    // Remove code-built stand-in duplicate rather than hiding it (Rule 56)
    const dup = group.getObjectByName(name);
    if (dup && dup !== mesh) {
      dup.removeFromParent();
      if ((dup as THREE.Mesh).isMesh) {
        (dup as THREE.Mesh).geometry.dispose();
        const dm = (dup as THREE.Mesh).material;
        for (const mat of Array.isArray(dm) ? dm : [dm]) {
          mat?.dispose();
        }
      }
    }

    group.add(mesh);
    triangles += countTriangles(mesh);
  }

  // Strip the legacy duplicate sconce collar baked into treasury.glb right away and whenever
  // the deferred shell GLB mounts onto `group` after bronze_artifacts.
  stripLegacyShellSconceCollar(group);
  const origAdd = group.add.bind(group);
  const wrappedAdd: typeof group.add = (...objects) => {
    const res = origAdd(...objects);
    stripLegacyShellSconceCollar(group);
    return res;
  };
  group.add = wrappedAdd;

  return {
    meshes,
    stoneMaterial,
    ironMaterial,
    triangles,
    dispose: () => {
      if (group.add === wrappedAdd) {
        group.add = origAdd;
      }
      for (const mesh of meshes.values()) {
        mesh.removeFromParent();
        mesh.geometry.dispose();
      }
      stoneMaterial.dispose();
      ironMaterial.dispose();
      stoneAlbedo.dispose();
      stoneNormal.dispose();
      stoneOrm.dispose();
      ironAlbedo.dispose();
      ironNormal.dispose();
      ironOrm.dispose();
    },
  };
}
