/**
 * Instanced Blender GLB + PBR map drop-in for `treasury.scarabs`.
 *
 * Loads the Blender-authored tomb scarab mesh (`scarab.glb` + 3 PBR maps) and renders
 * all 5 scarabs in a single `THREE.InstancedMesh` (1 draw call) placed at the exact
 * `TREASURY_SMALL_CREATURES` scarab specs, driving deterministic skitter and heading
 * sway via `update(t)`. Removes any code stand-in rather than hiding it (Rule 56).
 */
import * as THREE from 'three';
import { defaultBlenderAssetIo, type BlenderAssetIo } from '../pillarsTreasury/blenderAssets';
import { TREASURY_SMALL_CREATURES } from './spec';
import type { TreasuryTextureAtlas } from './textures';

export const TREASURY_SCARAB_GLB = 'assets/treasury/scarab.glb';
export const TREASURY_SCARAB_ALBEDO = 'assets/treasury/scarab_albedo.png';
export const TREASURY_SCARAB_NORMAL = 'assets/treasury/scarab_normal.png';
export const TREASURY_SCARAB_ORM = 'assets/treasury/scarab_orm.png';

export interface TreasuryScarabsHandle {
  readonly object: THREE.Group;
  update(t: number): void;
  dispose(): void;
}

export async function attachTreasuryScarabs(
  group: THREE.Group,
  _atlas: TreasuryTextureAtlas,
  io: BlenderAssetIo | null | undefined,
  isCurrent: () => boolean,
): Promise<TreasuryScarabsHandle | null> {
  const activeIo = io ?? defaultBlenderAssetIo();
  if (!activeIo) return null;

  let proto: THREE.Object3D | null = null;
  let albedo: THREE.Texture | null = null;
  let normal: THREE.Texture | null = null;
  let orm: THREE.Texture | null = null;

  try {
    [proto, albedo, normal, orm] = await Promise.all([
      activeIo.loadGlb(TREASURY_SCARAB_GLB),
      activeIo.loadTexture(TREASURY_SCARAB_ALBEDO),
      activeIo.loadTexture(TREASURY_SCARAB_NORMAL),
      activeIo.loadTexture(TREASURY_SCARAB_ORM),
    ]);
  } catch (err) {
    console.warn('[treasury] Scarabs asset not loaded; stand-in stays visible.', err);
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
    name: 'treasury_scarab_pbr',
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

  const scarabSpecs = TREASURY_SMALL_CREATURES.filter((c) => c.kind === 'scarab');
  const instanced = new THREE.InstancedMesh(geom, mat, scarabSpecs.length);
  instanced.name = 'treasury_scarabs_instanced';
  instanced.castShadow = false;
  instanced.receiveShadow = true;
  instanced.frustumCulled = false;
  instanced.userData.unit = 'treasury';
  instanced.userData.partId = 'treasury.scarabs';
  instanced.userData.isStandIn = false;

  const container = new THREE.Group();
  container.name = 'treasury_scarabs_blender';
  container.userData.unit = 'treasury';
  container.userData.partId = 'treasury.scarabs';
  container.userData.isStandIn = false;
  container.add(instanced);

  const tmpPos = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();
  const tmpScale = new THREE.Vector3();
  const tmpMat = new THREE.Matrix4();
  const yAxis = new THREE.Vector3(0, 1, 0);

  const update = (t: number): void => {
    for (let i = 0; i < scarabSpecs.length; i++) {
      const s = scarabSpecs[i]!;
      const skitter = Math.sin(t * (2.6 + i * 0.35) + i * 1.5) * 0.035;
      const yaw = s.headingRad + Math.cos(t * 1.4 + i) * 0.18;
      tmpPos.set(
        s.homePos[0] + Math.cos(s.headingRad) * skitter,
        -3.5,
        s.homePos[2] + Math.sin(s.headingRad) * skitter,
      );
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
  const found = group.getObjectByName('treasury_scarabs');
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
