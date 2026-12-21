// The Entry Ramp's own small scorpions (kit/02-SUBJECT.md, Small reactions: every area inside).
// No second model and no second pose function: the mesh and its three maps are the Treasury's
// `treasury.small-scorpions` files (0 new asset bytes), and every pose comes from the Treasury's
// `computeSmallCreaturePose` (src/world/treasury/spec.ts). This file only places the ramp's own rows
// (`RAMP_SMALL_CREATURES`) on the ramp's sloping floor: the pose's x, z and heading are used as given, and the
// height is read from the ramp floor under that point, because the Treasury's function settles to its own flat floor.

import * as THREE from 'three';
import { defaultBlenderAssetIo, type BlenderAssetIo } from '../pillarsTreasury/blenderAssets';
import { computeSmallCreaturePose, type SmallCreatureSpec } from '../treasury/spec';
import {
  TREASURY_SMALL_SCORPION_ALBEDO,
  TREASURY_SMALL_SCORPION_GLB,
  TREASURY_SMALL_SCORPION_NORMAL,
  TREASURY_SMALL_SCORPION_ORM,
} from '../treasury/smallScorpionsAsset';
import { RAMP_BOUNDS, RAMP_SMALL_CREATURES, RAMP_TILT_X_RAD, rampFloorY } from './spec';

export const RAMP_SMALL_SCORPIONS_PART_ID = 'treasury.small-scorpions';

/** Where one of the ramp's small scorpions is at time `t`: the Treasury's pose, set on the ramp's own floor. */
export function rampSmallCreaturePose(
  spec: SmallCreatureSpec,
  index: number,
  t: number,
  scatterStartTime: number | null,
): { x: number; y: number; z: number; yaw: number } {
  const pose = computeSmallCreaturePose(spec, index, t, scatterStartTime);
  const z = Math.max(RAMP_BOUNDS.min[2], Math.min(RAMP_BOUNDS.max[2], pose.z));
  return { x: pose.x, y: rampFloorY(z), z, yaw: pose.yaw };
}

export interface RampSmallScorpionsHandle {
  readonly object: THREE.Group;
  update(t: number, scatterStartTime: number | null): void;
  dispose(): void;
}

/** Loads the Treasury's small scorpion once and draws the ramp's rows as one instanced mesh (1 draw call). */
export async function loadRampSmallScorpions(
  io: BlenderAssetIo | null = defaultBlenderAssetIo(),
): Promise<RampSmallScorpionsHandle | null> {
  if (!io) return null;
  const [protoRead, ...mapReads] = await Promise.allSettled([
    io.loadGlb(TREASURY_SMALL_SCORPION_GLB),
    io.loadTexture(TREASURY_SMALL_SCORPION_ALBEDO),
    io.loadTexture(TREASURY_SMALL_SCORPION_NORMAL),
    io.loadTexture(TREASURY_SMALL_SCORPION_ORM),
  ]);
  const maps = mapReads.flatMap((r) => (r.status === 'fulfilled' ? [r.value as THREE.Texture] : []));
  const releaseMaps = (): void => {
    for (const m of maps) m.dispose();
  };
  if (protoRead.status !== 'fulfilled' || maps.length !== 3) {
    releaseMaps();
    return null;
  }
  const proto = protoRead.value as THREE.Object3D;
  const [albedo, normal, orm] = maps as [THREE.Texture, THREE.Texture, THREE.Texture];

  let geom: THREE.BufferGeometry | null = null;
  const protoMaterials = new Set<THREE.Material>();
  proto.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    if (!geom && node.geometry instanceof THREE.BufferGeometry) geom = node.geometry;
    for (const m of Array.isArray(node.material) ? node.material : [node.material]) {
      if (m) protoMaterials.add(m);
    }
  });
  for (const m of protoMaterials) m.dispose();
  if (!geom) {
    releaseMaps();
    return null;
  }
  const geometry = geom as THREE.BufferGeometry;

  albedo.colorSpace = THREE.SRGBColorSpace;
  for (const m of maps) m.flipY = false;
  const material = new THREE.MeshStandardMaterial({
    name: 'ramp_small_scorpion_pbr',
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

  const specs = RAMP_SMALL_CREATURES;
  const instanced = new THREE.InstancedMesh(geometry, material, specs.length);
  instanced.name = 'ramp_small_scorpions_instanced';
  instanced.castShadow = false;
  instanced.receiveShadow = true;
  instanced.frustumCulled = false;

  const object = new THREE.Group();
  object.name = 'ramp_small_scorpions';
  for (const o of [object, instanced]) {
    o.userData.unit = 'ramp';
    o.userData.partId = RAMP_SMALL_SCORPIONS_PART_ID;
    o.userData.isStandIn = false;
  }
  object.add(instanced);

  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const yawQuat = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const mat = new THREE.Matrix4();
  const yAxis = new THREE.Vector3(0, 1, 0);
  // The floor falls toward -z: lean each scorpion with the slope, then turn it on the floor's own normal.
  const slopeQuat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), RAMP_TILT_X_RAD);

  const update = (t: number, scatterStartTime: number | null): void => {
    for (let i = 0; i < specs.length; i++) {
      const spec = specs[i]!;
      const pose = rampSmallCreaturePose(spec, i, t, scatterStartTime);
      pos.set(pose.x, pose.y, pose.z);
      yawQuat.setFromAxisAngle(yAxis, pose.yaw);
      quat.copy(slopeQuat).multiply(yawQuat);
      scale.setScalar(spec.scale);
      mat.compose(pos, quat, scale);
      instanced.setMatrixAt(i, mat);
    }
    instanced.instanceMatrix.needsUpdate = true;
  };
  update(0, null);

  let disposed = false;
  return {
    object,
    update,
    dispose(): void {
      if (disposed) return;
      disposed = true;
      object.removeFromParent();
      instanced.dispose();
      geometry.dispose();
      material.dispose();
      releaseMaps();
    },
  };
}
