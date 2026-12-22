// The key room's small scorpions, drawn: the treasury's built small scorpion (`treasury.small-scorpions`, its
// model and three maps as `src/world/treasury/smallScorpionsAsset.ts` names them), one instanced mesh, one draw
// call. Where each one is comes from `smallScorpions.ts`. With no page (a node test) nothing is read and nothing
// is drawn: there is no shape in code to stand in for it.
import * as THREE from 'three';
import { defaultBlenderAssetIo, type BlenderAssetIo } from '../pillarsTreasury/blenderAssets';
import {
  TREASURY_SMALL_SCORPION_ALBEDO,
  TREASURY_SMALL_SCORPION_GLB,
  TREASURY_SMALL_SCORPION_NORMAL,
  TREASURY_SMALL_SCORPION_ORM,
} from '../treasury/smallScorpionsAsset';
import { KEYROOM_UNIT } from './spec';
import { KEYROOM_SMALL_CREATURES, keyroomSmallCreaturePose } from './smallScorpions';

export const KEYROOM_SMALL_SCORPIONS_PART_ID = 'treasury.small-scorpions' as const;
export const KEYROOM_SMALL_SCORPIONS_MESH_NAME = 'keyroom_small_scorpions' as const;

export interface KeyroomSmallScorpionsHandle {
  readonly mesh: THREE.InstancedMesh;
  /** Puts each one where it is at `t`; `scatterStartTime` null while the light has not come. */
  update(t: number, scatterStartTime: number | null): void;
  dispose(): void;
}

/** Reads the model and its maps and puts the three into `group`. Null with no page or when a read fails. */
export async function attachKeyroomSmallScorpions(
  group: THREE.Group,
  io: BlenderAssetIo | null | undefined,
  isCurrent: () => boolean,
): Promise<KeyroomSmallScorpionsHandle | null> {
  const activeIo = io ?? defaultBlenderAssetIo();
  if (!activeIo) return null;

  const reads = await Promise.allSettled([
    activeIo.loadGlb(TREASURY_SMALL_SCORPION_GLB),
    activeIo.loadTexture(TREASURY_SMALL_SCORPION_ALBEDO),
    activeIo.loadTexture(TREASURY_SMALL_SCORPION_NORMAL),
    activeIo.loadTexture(TREASURY_SMALL_SCORPION_ORM),
  ]);
  const maps = reads.slice(1).flatMap((r) => (r.status === 'fulfilled' ? [r.value as THREE.Texture] : []));
  const proto = reads[0].status === 'fulfilled' ? reads[0].value : null;

  let geometry: THREE.BufferGeometry | null = null;
  const protoMaterials = new Set<THREE.Material>();
  proto?.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    if (!geometry && node.geometry instanceof THREE.BufferGeometry) geometry = node.geometry;
    for (const m of Array.isArray(node.material) ? node.material : [node.material]) if (m) protoMaterials.add(m);
  });
  for (const m of protoMaterials) m.dispose();

  const failed = reads.find((r) => r.status === 'rejected');
  if (failed || !geometry || maps.length !== 3 || !isCurrent()) {
    if (failed) console.warn('[keyroom] Small scorpions not read; none is drawn.', (failed as PromiseRejectedResult).reason);
    for (const t of maps) t.dispose();
    (geometry as THREE.BufferGeometry | null)?.dispose();
    return null;
  }
  const geom = geometry as THREE.BufferGeometry;
  const [albedo, normal, orm] = maps;
  albedo.colorSpace = THREE.SRGBColorSpace;
  for (const t of maps) t.flipY = false;
  const uv = geom.getAttribute('uv');
  if (uv && !geom.getAttribute('uv2')) geom.setAttribute('uv2', uv);

  // The surface as the treasury puts it on.
  const material = new THREE.MeshStandardMaterial({
    name: 'keyroom_small_scorpion_pbr',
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

  const mesh = new THREE.InstancedMesh(geom, material, KEYROOM_SMALL_CREATURES.length);
  mesh.name = KEYROOM_SMALL_SCORPIONS_MESH_NAME;
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.userData.unit = KEYROOM_UNIT;
  mesh.userData.partId = KEYROOM_SMALL_SCORPIONS_PART_ID;
  mesh.userData.isStandIn = false;
  mesh.userData.standin = false;

  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const mat = new THREE.Matrix4();
  const yAxis = new THREE.Vector3(0, 1, 0);

  const update = (t: number, scatterStartTime: number | null): void => {
    for (let i = 0; i < KEYROOM_SMALL_CREATURES.length; i++) {
      const pose = keyroomSmallCreaturePose(i, t, scatterStartTime);
      pos.set(pose.x, pose.y, pose.z);
      quat.setFromAxisAngle(yAxis, pose.yaw);
      scale.setScalar(KEYROOM_SMALL_CREATURES[i].scale * pose.shown);
      mat.compose(pos, quat, scale);
      mesh.setMatrixAt(i, mat);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  update(0, null);
  group.add(mesh);

  let disposed = false;
  return {
    mesh,
    update,
    dispose(): void {
      if (disposed) return;
      disposed = true;
      group.remove(mesh);
      mesh.dispose();
      geom.dispose();
      material.dispose();
      for (const t of maps) t.dispose();
    },
  };
}
