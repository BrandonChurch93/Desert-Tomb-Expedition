import * as THREE from 'three';
import { isPartStandIn } from '../../parts/register';
import type { BlenderAssetIo } from '../pillarsTreasury/blenderAssets';

export const TREASURY_BRONZE_ARTIFACTS_PART_ID = 'treasury.bronze-artifacts';
export const TREASURY_BRONZE_ARTIFACTS_GLB = '/assets/treasury/bronze_artifacts.glb';
export const TREASURY_BRONZE_ARTIFACTS_ALBEDO = '/assets/treasury/bronze_artifacts_albedo.png';
export const TREASURY_BRONZE_ARTIFACTS_NORMAL = '/assets/treasury/bronze_artifacts_normal.png';
export const TREASURY_BRONZE_ARTIFACTS_ORM = '/assets/treasury/bronze_artifacts_orm.png';

export interface LoadedTreasuryBronzeArtifacts {
  readonly mesh: THREE.Mesh;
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
 * Loads the Blender-authored bronze artifacts mesh (sun disc, fluted goblet, wall torch sconce)
 * from `public/assets/treasury/bronze_artifacts.glb` + 3 PBR maps, removing any code-built
 * `treasury_bronze_artifacts` stand-in duplicate rather than hiding it (Rule 56).
 */
export async function attachTreasuryBronzeArtifacts(
  group: THREE.Group,
  io: BlenderAssetIo | null,
): Promise<LoadedTreasuryBronzeArtifacts | null> {
  if (!io) return null;

  let loaded: THREE.Object3D;
  let albedo: THREE.Texture;
  let normal: THREE.Texture;
  let orm: THREE.Texture;
  try {
    const [glb, a, n, o] = await Promise.all([
      io.loadGlb(TREASURY_BRONZE_ARTIFACTS_GLB),
      io.loadTexture(TREASURY_BRONZE_ARTIFACTS_ALBEDO),
      io.loadTexture(TREASURY_BRONZE_ARTIFACTS_NORMAL),
      io.loadTexture(TREASURY_BRONZE_ARTIFACTS_ORM),
    ]);
    loaded = glb;
    albedo = a;
    normal = n;
    orm = o;
  } catch (err) {
    console.warn(`[treasury] Bronze artifacts asset not loaded. ${String(err)}`);
    return null;
  }

  albedo.colorSpace = THREE.SRGBColorSpace;
  normal.colorSpace = THREE.NoColorSpace;
  orm.colorSpace = THREE.NoColorSpace;
  for (const t of [albedo, normal, orm]) {
    t.flipY = false;
    t.needsUpdate = true;
  }

  let mesh: THREE.Mesh | null = null;
  const origMaterials = new Set<THREE.Material>();

  loaded.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
      if (mat) origMaterials.add(mat);
    }
    if (!mesh || m.name === 'treasury_bronze_artifacts') mesh = m;
  });
  for (const mat of origMaterials) mat.dispose();

  if (!mesh) {
    albedo.dispose();
    normal.dispose();
    orm.dispose();
    return null;
  }

  const foundMesh = mesh as THREE.Mesh;
  const material = new THREE.MeshStandardMaterial({
    name: 'treasury_bronze_artifacts_pbr',
    map: albedo,
    normalMap: normal,
    aoMap: orm,
    roughnessMap: orm,
    metalnessMap: orm,
    roughness: 1.0,
    metalness: 1.0,
  });

  const standin = isPartStandIn(TREASURY_BRONZE_ARTIFACTS_PART_ID);
  foundMesh.name = 'treasury_bronze_artifacts';
  foundMesh.material = material;
  foundMesh.castShadow = true;
  foundMesh.receiveShadow = true;
  if (!foundMesh.geometry.getAttribute('uv2') && foundMesh.geometry.getAttribute('uv')) {
    foundMesh.geometry.setAttribute('uv2', foundMesh.geometry.getAttribute('uv'));
  }
  foundMesh.userData = {
    ...foundMesh.userData,
    partId: TREASURY_BRONZE_ARTIFACTS_PART_ID,
    isStandIn: standin,
    standin,
    unit: 'treasury',
    areaId: '4a',
    kind: 'prop',
  };

  // Remove code-built stand-in duplicate rather than hiding it (Rule 56)
  const dup = group.getObjectByName('treasury_bronze_artifacts');
  if (dup && dup !== foundMesh) {
    dup.removeFromParent();
    if ((dup as THREE.Mesh).isMesh) {
      (dup as THREE.Mesh).geometry.dispose();
    }
  }

  group.add(foundMesh);

  const triangles = countTriangles(foundMesh);
  let disposed = false;

  return {
    mesh: foundMesh,
    material,
    triangles,
    drawCalls: 1,
    dispose: () => {
      if (disposed) return;
      disposed = true;
      foundMesh.removeFromParent();
      foundMesh.geometry.dispose();
      material.dispose();
      albedo.dispose();
      normal.dispose();
      orm.dispose();
    },
  };
}
