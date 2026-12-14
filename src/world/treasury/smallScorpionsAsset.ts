/**
 * Instanced Blender GLB + PBR map drop-in for `treasury.small-scorpions`.
 *
 * Loads the Blender-authored desert scorpion mesh (`small_scorpion.glb` + 3 PBR maps)
 * and renders all 3 scorpions in a single `THREE.InstancedMesh` (1 draw call) placed at
 * the exact `TREASURY_SMALL_CREATURES` scorpion specs, driving deterministic skitter and
 * heading sway via `update(t)`. Removes any code stand-in rather than hiding it (Rule 56).
 */
import * as THREE from 'three';
import { defaultBlenderAssetIo, type BlenderAssetIo } from '../pillarsTreasury/blenderAssets';
import { TREASURY_SMALL_CREATURES } from './spec';
import type { TreasuryTextureAtlas } from './textures';

export const TREASURY_SMALL_SCORPION_GLB = 'assets/treasury/small_scorpion.glb';
export const TREASURY_SMALL_SCORPION_ALBEDO = 'assets/treasury/small_scorpion_albedo.png';
export const TREASURY_SMALL_SCORPION_NORMAL = 'assets/treasury/small_scorpion_normal.png';
export const TREASURY_SMALL_SCORPION_ORM = 'assets/treasury/small_scorpion_orm.png';

export interface TreasurySmallScorpionsHandle {
  readonly object: THREE.Group;
  update(t: number): void;
  dispose(): void;
}

export async function attachTreasurySmallScorpions(
  group: THREE.Group,
  _atlas: TreasuryTextureAtlas,
  io: BlenderAssetIo | null | undefined,
  isCurrent: () => boolean,
): Promise<TreasurySmallScorpionsHandle | null> {
  const activeIo = io ?? defaultBlenderAssetIo();
  if (!activeIo) return null;

  let proto: THREE.Object3D | null = null;
  let albedo: THREE.Texture | null = null;
  let normal: THREE.Texture | null = null;
  let orm: THREE.Texture | null = null;

  try {
    [proto, albedo, normal, orm] = await Promise.all([
      activeIo.loadGlb(TREASURY_SMALL_SCORPION_GLB),
      activeIo.loadTexture(TREASURY_SMALL_SCORPION_ALBEDO),
      activeIo.loadTexture(TREASURY_SMALL_SCORPION_NORMAL),
      activeIo.loadTexture(TREASURY_SMALL_SCORPION_ORM),
    ]);
  } catch (err) {
    console.warn('[treasury] Small scorpions asset not loaded; stand-in stays visible.', err);
    albedo?.dispose();
    normal?.dispose();
    orm?.dispose();
    return null;
  }

  if (!isCurrent() || !proto || !albedo || !normal || !orm) {
    albedo?.dispose();
    normal?.dispose();
    orm?.dispose();
    return null;
  }

  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.flipY = false;
  normal.flipY = false;
  orm.flipY = false;

  const mat = new THREE.MeshStandardMaterial({
    name: 'treasury_small_scorpion_pbr',
    map: albedo,
    normalMap: normal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    aoMap: orm,
    aoMapIntensity: 0.9,
    roughnessMap: orm,
    roughness: 1.0,
    metalnessMap: orm,
    metalness: 1.0,
  });

  let sourceGeom: THREE.BufferGeometry | null = null;
  const origMaterials = new Set<THREE.Material>();
  proto.traverse((node) => {
    if (node instanceof THREE.Mesh) {
      if (!sourceGeom && node.geometry instanceof THREE.BufferGeometry) {
        sourceGeom = node.geometry;
      }
      for (const m of Array.isArray(node.material) ? node.material : [node.material]) {
        if (m) origMaterials.add(m);
      }
    }
  });
  for (const m of origMaterials) m.dispose();

  if (!sourceGeom) {
    mat.dispose();
    albedo.dispose();
    normal.dispose();
    orm.dispose();
    return null;
  }

  const geom = sourceGeom as THREE.BufferGeometry;
  const uv = geom.getAttribute('uv');
  if (uv && !geom.getAttribute('uv2')) {
    geom.setAttribute('uv2', uv);
  }

  const scorpSpecs = TREASURY_SMALL_CREATURES.filter((c) => c.kind === 'scorpion');
  const instanced = new THREE.InstancedMesh(geom, mat, scorpSpecs.length);
  instanced.name = 'treasury_small_scorpions_instanced';
  instanced.castShadow = false;
  instanced.receiveShadow = true;
  instanced.frustumCulled = false;
  instanced.userData.unit = 'treasury';
  instanced.userData.partId = 'treasury.small-scorpions';
  instanced.userData.isStandIn = false;

  const container = new THREE.Group();
  container.name = 'treasury_small_scorpions_blender';
  container.userData.unit = 'treasury';
  container.userData.partId = 'treasury.small-scorpions';
  container.userData.isStandIn = false;
  container.add(instanced);

  const tmpPos = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();
  const tmpScale = new THREE.Vector3();
  const tmpMat = new THREE.Matrix4();
  const yAxis = new THREE.Vector3(0, 1, 0);

  const update = (t: number): void => {
    for (let i = 0; i < scorpSpecs.length; i++) {
      const s = scorpSpecs[i]!;
      const twitch = Math.sin(t * (1.8 + i * 0.4) + i * 2.1) * 0.04;
      const yaw = s.headingRad + Math.sin(t * 0.9 + i * 1.7) * 0.14;
      const baseY = s.homePos[1] < -3.4 ? -3.5 : s.homePos[1];
      tmpPos.set(s.homePos[0] + twitch * 0.4, baseY, s.homePos[2] + twitch * 0.3);
      tmpQuat.setFromAxisAngle(yAxis, yaw);
      tmpScale.setScalar(s.scale);
      tmpMat.compose(tmpPos, tmpQuat, tmpScale);
      instanced.setMatrixAt(i, tmpMat);
    }
    instanced.instanceMatrix.needsUpdate = true;
  };
  update(0);

  let standInMesh: THREE.Object3D | null = null;
  let standInParent: THREE.Object3D | null = null;
  const found = group.getObjectByName('treasury_small_scorpions');
  if (found && found.parent) {
    standInMesh = found;
    standInParent = found.parent;
    standInParent.remove(found);
  }

  group.add(container);

  let disposed = false;
  return {
    object: container,
    update,
    dispose(): void {
      if (disposed) return;
      disposed = true;
      group.remove(container);
      if (standInMesh && standInParent && !standInMesh.parent) {
        standInParent.add(standInMesh);
      }
      standInMesh = null;
      standInParent = null;
      instanced.dispose();
      geom.dispose();
      mat.dispose();
      albedo?.dispose();
      normal?.dispose();
      orm?.dispose();
    },
  };
}
