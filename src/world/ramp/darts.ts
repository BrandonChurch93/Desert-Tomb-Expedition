import * as THREE from 'three';
import { loadRampTrapDart } from './dartLoader';
import { RAMP_DARTS, rampDartPose } from './spec';

/** The part row of `parts/PARTS.json` the darts belong to: the built dart of Ruling 517b, drawn here in flight. */
export const RAMP_DARTS_PART_ID = 'ramp.darts';

export interface RampDartsHandle {
  readonly object: THREE.Group;
  /** Places every dart for unit time `t`, given when the trap fired (`null`: none has left its hole). */
  readonly update: (t: number, firedAtS: number | null) => void;
  readonly dispose: () => void;
}

/**
 * The darts of the wall trap (kit/02-SUBJECT.md, Dart trap: "darts cross the corridor from the holes"), one per hole,
 * drawn with the built dart model (`loadRampTrapDart`, public/assets/ramp/trap_dart.glb). Nothing is drawn until the
 * trap fires; then each dart flies from its hole to the wall opposite and stays in it. Where each is at a time is
 * `rampDartPose` in `./spec`, a pure function of that time: same time, same picture.
 */
export async function loadRampDarts(): Promise<RampDartsHandle | null> {
  const loaded = await loadRampTrapDart();
  if (!loaded) return null;

  let source: THREE.Mesh | null = null;
  loaded.group.traverse((node) => {
    if (!source && node instanceof THREE.Mesh) source = node;
  });
  if (!source) {
    loaded.dispose();
    return null;
  }
  const proto = source as THREE.Mesh;

  const instanced = new THREE.InstancedMesh(proto.geometry, proto.material, RAMP_DARTS.length);
  instanced.name = 'ramp_trap_darts_instanced';
  instanced.castShadow = false;
  instanced.receiveShadow = false;
  // The darts cross the whole corridor: the bounds of the one model at the origin would cull them away.
  instanced.frustumCulled = false;
  instanced.visible = false;

  const object = new THREE.Group();
  object.name = 'ramp_trap_darts';
  for (const o of [object, instanced]) {
    o.userData.unit = 'ramp';
    o.userData.partId = RAMP_DARTS_PART_ID;
    o.userData.isStandIn = false;
  }
  object.add(instanced);

  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const one = new THREE.Vector3(1, 1, 1);
  const none = new THREE.Vector3(0, 0, 0);
  const mat = new THREE.Matrix4();
  const yAxis = new THREE.Vector3(0, 1, 0);

  const update = (t: number, firedAtS: number | null): void => {
    let any = false;
    for (let i = 0; i < RAMP_DARTS.length; i++) {
      const spec = RAMP_DARTS[i]!;
      const pose = rampDartPose(spec, t, firedAtS);
      pos.set(pose.x, pose.y, pose.z);
      // The model's head points along +z; turned about y it points along the flight (+x from the left wall).
      quat.setFromAxisAngle(yAxis, pose.yaw);
      mat.compose(pos, quat, pose.visible ? one : none);
      instanced.setMatrixAt(i, mat);
      any = any || pose.visible;
    }
    instanced.instanceMatrix.needsUpdate = true;
    instanced.visible = any;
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
      loaded.dispose();
    },
  };
}
