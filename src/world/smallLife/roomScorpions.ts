// Small scorpions drawn in a room that is not the treasury (Hall of Pillars, Blade Bridge): the same Blender-made
// scorpion and maps as `treasury.small-scorpions` (public/assets/treasury/small_scorpion.glb + 3 maps), one instanced
// mesh (1 draw call) per room, each scorpion posed by Treasury's computeSmallCreaturePose with its own scatter time.
// No code-built stand-in: if the files cannot be read nothing is drawn and the room is as it was.

import * as THREE from 'three';
import type { BlenderAssetIo } from '../pillarsTreasury/blenderAssets';
import {
  TREASURY_SMALL_SCORPION_ALBEDO,
  TREASURY_SMALL_SCORPION_GLB,
  TREASURY_SMALL_SCORPION_NORMAL,
  TREASURY_SMALL_SCORPION_ORM,
} from '../treasury/smallScorpionsAsset';
import { computeSmallCreaturePose, type SmallCreatureSpec } from '../treasury/spec';

export const SMALL_SCORPIONS_PART_ID = 'treasury.small-scorpions';

/** A scatter time far enough back that the scorpion already sits in its dark place. */
const LONG_AGO_S = -1e6;

export interface RoomSmallScorpionsHandle {
  readonly object: THREE.Group;
  readonly mesh: THREE.InstancedMesh;
  /** Poses every scorpion at time `t` (seconds) from the scatter times held. */
  update(t: number): void;
  /**
   * One flag per scorpion. A flag that turns true starts that scorpion's run at the last `update` time; flags
   * already true on the first call place the scorpion in its dark place at once; false puts it back at home.
   */
  setScattered(flags: readonly boolean[]): void;
  /** Scatter time of each scorpion, or null while it sits at home (for tests). */
  scatterStartTimes(): ReadonlyArray<number | null>;
  dispose(): void;
}

export interface RoomSmallScorpionsOptions {
  /** Unit name: the mesh is `<unit>_small_scorpions`. */
  readonly unit: string;
  readonly areaId: string;
  readonly specs: readonly SmallCreatureSpec[];
}

/** Pure time keeping of the scatter flags, shared by the handle and by a unit whose scorpions are not loaded yet. */
export class ScatterClock {
  private readonly starts: Array<number | null>;
  private seen = false;
  private lastT = 0;
  constructor(count: number) {
    this.starts = Array.from({ length: count }, () => null);
  }
  tick(t: number): void {
    this.lastT = t;
  }
  now(): number {
    return this.lastT;
  }
  set(flags: readonly boolean[]): void {
    for (let i = 0; i < this.starts.length; i++) {
      const on = flags[i] === true;
      if (on && this.starts[i] === null) this.starts[i] = this.seen ? this.lastT : LONG_AGO_S;
      else if (!on) this.starts[i] = null;
    }
    this.seen = true;
  }
  times(): ReadonlyArray<number | null> {
    return this.starts;
  }
}

export async function attachRoomSmallScorpions(
  group: THREE.Group,
  options: RoomSmallScorpionsOptions,
  io: BlenderAssetIo | null | undefined,
  isCurrent: () => boolean,
  clock: ScatterClock = new ScatterClock(options.specs.length),
): Promise<RoomSmallScorpionsHandle | null> {
  if (!io) return null;

  let proto: THREE.Object3D | null = null;
  const maps: THREE.Texture[] = [];
  try {
    const [glb, albedo, normal, orm] = await Promise.all([
      io.loadGlb(TREASURY_SMALL_SCORPION_GLB),
      io.loadTexture(TREASURY_SMALL_SCORPION_ALBEDO),
      io.loadTexture(TREASURY_SMALL_SCORPION_NORMAL),
      io.loadTexture(TREASURY_SMALL_SCORPION_ORM),
    ]);
    proto = glb;
    maps.push(albedo, normal, orm);
  } catch (err) {
    console.warn(`[${options.unit}] Small scorpions not loaded; none drawn.`, err);
    return null;
  }
  const disposeMaps = (): void => {
    for (const map of maps) map.dispose();
  };

  let sourceGeom: THREE.BufferGeometry | null = null;
  const protoMaterials = new Set<THREE.Material>();
  proto.traverse((node) => {
    if (node instanceof THREE.Mesh) {
      if (!sourceGeom && node.geometry instanceof THREE.BufferGeometry) sourceGeom = node.geometry;
      for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
        if (material) protoMaterials.add(material);
      }
    }
  });
  for (const material of protoMaterials) material.dispose();

  if (!isCurrent() || !sourceGeom) {
    disposeMaps();
    return null;
  }

  const [albedo, normal, orm] = maps as [THREE.Texture, THREE.Texture, THREE.Texture];
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.flipY = false;
  normal.flipY = false;
  orm.flipY = false;

  // The same material values as Treasury's scorpions (src/world/treasury/smallScorpionsAsset.ts).
  const material = new THREE.MeshStandardMaterial({
    name: `${options.unit}_small_scorpion_pbr`,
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

  const geom = sourceGeom as THREE.BufferGeometry;
  const uv = geom.getAttribute('uv');
  if (uv && !geom.getAttribute('uv2')) geom.setAttribute('uv2', uv);

  const { specs } = options;
  const mesh = new THREE.InstancedMesh(geom, material, specs.length);
  mesh.name = `${options.unit}_small_scorpions`;
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  const tag = { unit: options.unit, areaId: options.areaId, partId: SMALL_SCORPIONS_PART_ID, isStandIn: false, standin: false };
  Object.assign(mesh.userData, tag);

  const container = new THREE.Group();
  container.name = `${options.unit}_small_scorpions_blender`;
  Object.assign(container.userData, tag);
  container.add(mesh);

  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const matrix = new THREE.Matrix4();
  const yAxis = new THREE.Vector3(0, 1, 0);

  const update = (t: number): void => {
    clock.tick(t);
    const starts = clock.times();
    for (let i = 0; i < specs.length; i++) {
      const spec = specs[i]!;
      const pose = computeSmallCreaturePose(spec, i, t, starts[i] ?? null);
      pos.set(pose.x, pose.y, pose.z);
      quat.setFromAxisAngle(yAxis, pose.yaw);
      scale.setScalar(spec.scale);
      matrix.compose(pos, quat, scale);
      mesh.setMatrixAt(i, matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  update(clock.now());
  group.add(container);

  let disposed = false;
  return {
    object: container,
    mesh,
    update,
    setScattered: (flags) => clock.set(flags),
    scatterStartTimes: () => clock.times(),
    dispose(): void {
      if (disposed) return;
      disposed = true;
      group.remove(container);
      mesh.dispose();
      geom.dispose();
      material.dispose();
      disposeMaps();
    },
  };
}
