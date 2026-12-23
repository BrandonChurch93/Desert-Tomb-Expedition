// Ruling 538rw: On controllers, the trigger lifts the golden burial mask only when BOTH hold:
//   (a) the walker is inside the existing lift zone (existing nearSarcophagus test and lid >= 0.85, unchanged), AND
//   (b) the head forward ray or the pressing controller forward ray intersects the mask's own existing bounds.
// Pin tests:
//   1. Stray controller trigger press at 2.96 m facing away leaves mask in sarcophagus and escape unstarted.
//   2. Aimed controller trigger press (by head ray OR by pressing controller ray) inside lift zone lifts mask & starts escape.
//   3. Aimed controller trigger press outside lift zone leaves mask in sarcophagus and escape unstarted.
//   4. Existing canStartEscape guard is preserved on aimed controller trigger press.
//   5. Desktop keys, controllers, and tracked hands all finish the unbroken escape from mask lift to Canyon Mouth.
import { describe, it, expect } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { WalkSimulation } from './simulation';
import { buildLayoutColliders, type BoxCollider } from '../scenes/colliders';
import { interactLive, liveNumbers, stepLiveTicks } from './live-step';
import {
  newSessionRigState,
  stepSessionFrame,
  type Quat,
  type SessionNumbers,
  type SessionSample,
} from './session-input';
import { BURIAL_MASK } from '../world/burial/spec';

const NUMS = liveNumbers(showcaseConfig);
const SESSION_NUMS: SessionNumbers = {
  turn: 'snap',
  snapDegrees: 30,
  smoothDegreesPerSecond: 120,
  tickHz: 60,
};

/** Quaternion looking along (yaw, pitch) where yaw=0, pitch=0 looks along -z (matching headYawPitch). */
function quatYawPitch(yaw: number, pitch: number): Quat {
  const cy = Math.cos(yaw * 0.5);
  const sy = Math.sin(yaw * 0.5);
  const cp = Math.cos(pitch * 0.5);
  const sp = Math.sin(pitch * 0.5);
  // q = qYaw(y) * qPitch(x)
  return [
    cy * sp,
    sy * cp,
    -sy * sp,
    cy * cp,
  ];
}

/** Compute (yaw, pitch) from origin to target point. */
function yawPitchTo(origin: readonly [number, number, number], target: readonly [number, number, number]): { yaw: number; pitch: number } {
  const dx = target[0] - origin[0];
  const dy = target[1] - origin[1];
  const dz = target[2] - origin[2];
  const flat = Math.hypot(dx, dz);
  return {
    yaw: Math.atan2(-dx, -dz),
    pitch: Math.atan2(dy, flat),
  };
}

function wrapAngle(a: number): number {
  let r = a;
  while (r > Math.PI) r -= 2 * Math.PI;
  while (r < -Math.PI) r += 2 * Math.PI;
  return r;
}

function prepareOpenBurial(x: number, z: number, yaw: number): { sim: WalkSimulation; colliders: BoxCollider[] } {
  const sim = new WalkSimulation(showcaseConfig.seed, 60);
  const colliders = buildLayoutColliders();
  const s = sim.state;
  Object.assign(s.mechanisms, {
    doorSealBrushed: true,
    doorSunDiscFitted: true,
    doorSunDiscTurned: true,
    tombDoorOpenProgress: 1,
    pillarsFarDoorOpenProgress: 1,
    bridgeSwingProgress: 1,
    keyRoomGearsJammed: true,
    keyRoomDoorsDropped: false,
    keyRoomDoorsLockedOpen: true,
    keyRoomDoorDropProgress: 0,
    burialOilLit: true,
    burialOilFireProgress: 1,
    sarcophagusUnlocked: true,
    sarcophagusLidOpenProgress: 1,
  });
  s.areaId = '8';
  s.walker.x = x;
  s.walker.y = -3.0;
  s.walker.eyeY = -3.0 + NUMS.eyeHeightM;
  s.walker.z = z;
  s.walker.yaw = yaw;
  s.walker.pitch = 0;
  return { sim, colliders };
}

function syncDoorColliders(colliders: BoxCollider[], m: WalkSimulation['state']['mechanisms']): void {
  for (const c of colliders) {
    if (c.escapeOnly) {
      if (/^Heap of boulders where the door was/i.test(c.name)) {
        c.active = m.escapeActive && m.escapeTombFrontCollapseProgress >= 0.85;
      } else {
        c.active = m.escapeActive;
      }
    } else if (
      c.areaId === '2' &&
      (/^Door slab with the socket ring/i.test(c.name) || /^Socket ring on the door slab/i.test(c.name))
    ) {
      c.active = m.tombDoorOpenProgress < 0.85;
    } else if (c.areaId === '4' && /^Far door leaf/i.test(c.name)) {
      c.active = m.pillarsFarDoorOpenProgress < 0.85;
    } else if (c.areaId === '6' && (/^Entry door slab/i.test(c.name) || /^Far door slab/i.test(c.name))) {
      c.active = m.keyRoomDoorDropProgress > 0.15;
    } else if (c.areaId === '8' && /^Gold burial mask on the body/i.test(c.name)) {
      c.active = !m.maskLifted;
    }
  }
}

const ESCAPE_WAYPOINTS = [
  { x: -1.0, z: -109.0, tol: 0.7 },
  { x: 0.0, z: -107.0, tol: 0.7 },
  { x: 0.0, z: -103.5, tol: 0.8 },
  { x: -1.8, z: -101.5, tol: 0.8 },
  { x: -1.8, z: -99.5, tol: 0.8 },
  { x: 1.0, z: -96.5, tol: 0.8 },
  { x: -1.2, z: -88.0, tol: 0.9 },
  { x: 0.0, z: -72.0, tol: 0.9 },
  { x: 0.0, z: -64.5, tol: 0.7 },
  { x: 0.0, z: -52.0, tol: 0.9 },
  { x: 0.0, z: -27.5, tol: 1.0 },
  { x: 0.0, z: 2.5, tol: 1.0 },
  { x: 0.0, z: 9.0, tol: 1.0 },
  { x: 0.0, z: 22.0, tol: 1.0 },
  { x: 4.589, z: 29.5, tol: 0.6 },
] as const;

describe('Ruling 538rw — controller trigger mask lift requires lift zone + head or controller aim', () => {
  it('stray controller trigger press at 2.96 m facing away leaves mask in sarcophagus and escape unstarted', () => {
    // [1.988, -107.404] is 2.962 m from (0, -109.6) — inside nearSarcophagus (< 3.8 m), facing +z (yaw = PI, away from mask)
    const { sim, colliders } = prepareOpenBurial(1.988, -107.404, Math.PI);
    const st = newSessionRigState();
    const baseSample: SessionSample = {
      head: { position: [0, 1.6, 0], quaternion: quatYawPitch(0, 0) },
      left: { kind: 'controller', position: [-0.25, 0.9, -0.25], quaternion: quatYawPitch(0, 0), squeeze: 0, pinch: 0, stick: [0, 0], stickPressed: false },
      right: { kind: 'controller', position: [0.25, 0.9, -0.25], quaternion: quatYawPitch(0, 0), squeeze: 0, pinch: 0, stick: [0, 0], stickPressed: false },
    };
    stepSessionFrame(sim, colliders, NUMS, SESSION_NUMS, st, baseSample, 4);

    // Pull right controller trigger while still facing away (+z) and controller pointing forward (+z in world)
    const pressSample: SessionSample = {
      ...baseSample,
      right: { ...baseSample.right!, pinch: 1 },
    };
    const res = stepSessionFrame(sim, colliders, NUMS, SESSION_NUMS, st, pressSample, 4);
    expect(res.actions.some((a) => a.action === 'lift_mask')).toBe(false);
    expect(sim.state.mechanisms.escapeActive).toBe(false);
    expect(sim.state.mechanisms.maskLifted).toBe(false);
    expect(sim.state.tools.inventory.mask.location).toBe('sarcophagus');
  });

  it('controller trigger inside lift zone lifts mask when head points at the mask', () => {
    const walkerX = 1.988;
    const walkerZ = -107.404;
    const headOrigin: [number, number, number] = [walkerX, -3.0 + NUMS.eyeHeightM, walkerZ];
    const headAim = yawPitchTo(headOrigin, BURIAL_MASK.centre);
    const { sim, colliders } = prepareOpenBurial(walkerX, walkerZ, headAim.yaw);
    const st = newSessionRigState();

    // Head aims straight at mask; controller points away (+z)
    const awayLocalQ = quatYawPitch(Math.PI, 0);
    const baseSample: SessionSample = {
      head: { position: [0, 1.6, 0], quaternion: quatYawPitch(0, headAim.pitch) },
      left: { kind: 'controller', position: [-0.25, 0.9, -0.25], quaternion: awayLocalQ, squeeze: 0, pinch: 0, stick: [0, 0], stickPressed: false },
      right: { kind: 'controller', position: [0.25, 0.9, -0.25], quaternion: awayLocalQ, squeeze: 0, pinch: 0, stick: [0, 0], stickPressed: false },
    };
    stepSessionFrame(sim, colliders, NUMS, SESSION_NUMS, st, baseSample, 4);

    const res = stepSessionFrame(
      sim,
      colliders,
      NUMS,
      SESSION_NUMS,
      st,
      { ...baseSample, right: { ...baseSample.right!, pinch: 1 } },
      4,
    );
    expect(res.actions.some((a) => a.action === 'lift_mask')).toBe(true);
    expect(sim.state.mechanisms.escapeActive).toBe(true);
    expect(sim.state.mechanisms.maskLifted).toBe(true);
    expect(sim.state.tools.inventory.mask.location).toBe('main_hand');
  });

  it('controller trigger inside lift zone lifts mask when pressing controller points at the mask (even if head faces away)', () => {
    const walkerX = 1.988;
    const walkerZ = -107.404;
    // Head faces +z (yaw = PI, 180 deg away from mask)
    const { sim, colliders } = prepareOpenBurial(walkerX, walkerZ, Math.PI);
    const st = newSessionRigState();

    // Session rigYaw will be PI (since walker.yaw=PI and head.yaw=0).
    // Right hand local [0, 1.1, 0] -> world [walkerX, -3.0 + 1.1, walkerZ] = [1.988, -1.9, -107.404].
    const handWorld: [number, number, number] = [walkerX, -1.9, walkerZ];
    const worldAim = yawPitchTo(handWorld, BURIAL_MASK.centre);
    const localControllerYaw = wrapAngle(worldAim.yaw - Math.PI);
    const ctrlAimQ = quatYawPitch(localControllerYaw, worldAim.pitch);

    const baseSample: SessionSample = {
      head: { position: [0, 1.6, 0], quaternion: quatYawPitch(0, 0) },
      left: { kind: 'controller', position: [-0.25, 0.9, -0.25], quaternion: quatYawPitch(0, 0), squeeze: 0, pinch: 0, stick: [0, 0], stickPressed: false },
      right: { kind: 'controller', position: [0, 1.1, 0], quaternion: ctrlAimQ, squeeze: 0, pinch: 0, stick: [0, 0], stickPressed: false },
    };
    stepSessionFrame(sim, colliders, NUMS, SESSION_NUMS, st, baseSample, 4);

    const res = stepSessionFrame(
      sim,
      colliders,
      NUMS,
      SESSION_NUMS,
      st,
      { ...baseSample, right: { ...baseSample.right!, pinch: 1 } },
      4,
    );
    expect(res.actions.some((a) => a.action === 'lift_mask')).toBe(true);
    expect(sim.state.mechanisms.escapeActive).toBe(true);
    expect(sim.state.tools.inventory.mask.location).toBe('main_hand');
  });

  it('controller trigger outside lift zone does NOT lift mask even when head and controller aim straight at it', () => {
    // [0, -105.7] is inside Area 8 (z <= -104.75) and 3.90 m from (0, -109.6) (> 3.80 m) and 4.98 m from (-1.312, -110.5) (> 3.50 m)
    const walkerX = 0;
    const walkerZ = -105.7;
    const headOrigin: [number, number, number] = [walkerX, -3.0 + NUMS.eyeHeightM, walkerZ];
    const headAim = yawPitchTo(headOrigin, BURIAL_MASK.centre);
    const { sim, colliders } = prepareOpenBurial(walkerX, walkerZ, headAim.yaw);
    const st = newSessionRigState();

    const handWorld: [number, number, number] = [walkerX, -1.9, walkerZ];
    const ctrlAim = yawPitchTo(handWorld, BURIAL_MASK.centre);
    const baseSample: SessionSample = {
      head: { position: [0, 1.6, 0], quaternion: quatYawPitch(0, headAim.pitch) },
      left: { kind: 'controller', position: [-0.25, 0.9, -0.25], quaternion: quatYawPitch(0, 0), squeeze: 0, pinch: 0, stick: [0, 0], stickPressed: false },
      right: { kind: 'controller', position: [0, 1.1, 0], quaternion: quatYawPitch(wrapAngle(ctrlAim.yaw - headAim.yaw), ctrlAim.pitch), squeeze: 0, pinch: 0, stick: [0, 0], stickPressed: false },
    };
    stepSessionFrame(sim, colliders, NUMS, SESSION_NUMS, st, baseSample, 4);

    const res = stepSessionFrame(
      sim,
      colliders,
      NUMS,
      SESSION_NUMS,
      st,
      { ...baseSample, right: { ...baseSample.right!, pinch: 1 } },
      4,
    );
    expect(res.actions.some((a) => a.action === 'lift_mask')).toBe(false);
    expect(sim.state.mechanisms.escapeActive).toBe(false);
    expect(sim.state.tools.inventory.mask.location).toBe('sarcophagus');
  });

  it('preserves existing canStartEscape guard on aimed controller trigger press', () => {
    const walkerX = 1.988;
    const walkerZ = -107.404;
    const headOrigin: [number, number, number] = [walkerX, -3.0 + NUMS.eyeHeightM, walkerZ];
    const headAim = yawPitchTo(headOrigin, BURIAL_MASK.centre);
    const { sim, colliders } = prepareOpenBurial(walkerX, walkerZ, headAim.yaw);
    const st = newSessionRigState();

    const baseSample: SessionSample = {
      head: { position: [0, 1.6, 0], quaternion: quatYawPitch(0, headAim.pitch) },
      left: { kind: 'controller', position: [-0.25, 0.9, -0.25], quaternion: quatYawPitch(0, 0), squeeze: 0, pinch: 0, stick: [0, 0], stickPressed: false },
      right: { kind: 'controller', position: [0.25, 0.9, -0.25], quaternion: quatYawPitch(0, 0), squeeze: 0, pinch: 0, stick: [0, 0], stickPressed: false },
    };
    stepSessionFrame(sim, colliders, NUMS, SESSION_NUMS, st, baseSample, 4);

    let blocked = 0;
    let escapeReady = false;
    const opts = { canStartEscape: () => escapeReady, onEscapeBlocked: () => { blocked += 1; } };
    const rWait = stepSessionFrame(
      sim,
      colliders,
      NUMS,
      SESSION_NUMS,
      st,
      { ...baseSample, right: { ...baseSample.right!, pinch: 1 } },
      4,
      undefined,
      opts,
    );
    expect(rWait.actions.some((a) => a.action === 'lift_mask_waiting')).toBe(true);
    expect(blocked).toBe(1);
    expect(sim.state.mechanisms.escapeActive).toBe(false);

    // Release trigger, mark escape ready, press again -> lifts cleanly
    stepSessionFrame(sim, colliders, NUMS, SESSION_NUMS, st, baseSample, 4, undefined, opts);
    escapeReady = true;
    const rLift = stepSessionFrame(
      sim,
      colliders,
      NUMS,
      SESSION_NUMS,
      st,
      { ...baseSample, right: { ...baseSample.right!, pinch: 1 } },
      4,
      undefined,
      opts,
    );
    expect(rLift.actions.some((a) => a.action === 'lift_mask')).toBe(true);
    expect(sim.state.mechanisms.escapeActive).toBe(true);
    expect(sim.state.tools.inventory.mask.location).toBe('main_hand');
  });

  it('desktop keys finish unbroken escape from mask lift to Canyon Mouth', () => {
    const { sim, colliders } = prepareOpenBurial(-1.2, -109.6, Math.PI / 2);
    const lift = interactLive(sim, NUMS);
    expect(lift.action).toBe('lift_mask');
    expect(sim.state.mechanisms.escapeActive).toBe(true);

    const st = sim.state;
    const maxTurnPerStep = ((NUMS.smoothDegreesPerSecond * Math.PI) / 180) * (4 / 60);
    for (const wp of ESCAPE_WAYPOINTS) {
      let reached = false;
      for (let step = 0; step < 400; step++) {
        if (Math.hypot(wp.x - st.walker.x, wp.z - st.walker.z) <= wp.tol) {
          reached = true;
          break;
        }
        const targetYaw = Math.atan2(-(wp.x - st.walker.x), -(wp.z - st.walker.z));
        const err = wrapAngle(targetYaw - st.walker.yaw);
        const turn = Math.max(-1, Math.min(1, -err / maxTurnPerStep));
        const forward = Math.abs(err) < 0.65 ? 1 : 0;
        syncDoorColliders(colliders, st.mechanisms);
        stepLiveTicks(sim, colliders, NUMS, { forward, right: 0, turn, run: true }, 4);
      }
      expect(reached).toBe(true);
    }
    expect(st.stateId).toBe('escape_canyon_mouth');
    expect(st.areaId).toBe('1');
    expect(st.tools.inventory.mask.location).toBe('main_hand');
  });

  it('controllers finish unbroken escape from aimed trigger mask lift to Canyon Mouth', () => {
    const walkerX = -1.2;
    const walkerZ = -109.6;
    const headAim = yawPitchTo([walkerX, -3.0 + NUMS.eyeHeightM, walkerZ], BURIAL_MASK.centre);
    const { sim, colliders } = prepareOpenBurial(walkerX, walkerZ, headAim.yaw);
    const rig = newSessionRigState();
    const baseSample: SessionSample = {
      head: { position: [0, 1.6, 0], quaternion: quatYawPitch(0, headAim.pitch) },
      left: { kind: 'controller', position: [-0.25, 1.25, -0.35], quaternion: quatYawPitch(0, 0), squeeze: 0, pinch: 0, stick: [0, 0], stickPressed: false },
      right: { kind: 'controller', position: [0.25, 1.25, -0.35], quaternion: quatYawPitch(0, 0), squeeze: 0, pinch: 0, stick: [0, 0], stickPressed: false },
    };
    stepSessionFrame(sim, colliders, NUMS, SESSION_NUMS, rig, baseSample, 4);
    const liftRes = stepSessionFrame(
      sim,
      colliders,
      NUMS,
      SESSION_NUMS,
      rig,
      { ...baseSample, right: { ...baseSample.right!, pinch: 1 } },
      4,
    );
    expect(liftRes.actions.some((a) => a.action === 'lift_mask')).toBe(true);
    expect(sim.state.mechanisms.escapeActive).toBe(true);

    const st = sim.state;
    for (const wp of ESCAPE_WAYPOINTS) {
      let reached = false;
      for (let step = 0; step < 450; step++) {
        if (Math.hypot(wp.x - st.walker.x, wp.z - st.walker.z) <= wp.tol) {
          reached = true;
          break;
        }
        const targetYaw = Math.atan2(-(wp.x - st.walker.x), -(wp.z - st.walker.z));
        const headYaw = wrapAngle(targetYaw - rig.rigYaw);
        syncDoorColliders(colliders, st.mechanisms);
        stepSessionFrame(sim, colliders, NUMS, SESSION_NUMS, rig, {
          head: { position: [0, 1.6, 0], quaternion: quatYawPitch(headYaw, 0) },
          left: { kind: 'controller', position: [-0.25, 1.25, -0.35], quaternion: quatYawPitch(headYaw, 0), squeeze: 0, pinch: 0, stick: [0, -1], stickPressed: true },
          right: { kind: 'controller', position: [0.25, 1.25, -0.35], quaternion: quatYawPitch(headYaw, 0), squeeze: 1, pinch: 0, stick: [0, 0], stickPressed: false },
        }, 4);
      }
      expect(reached).toBe(true);
    }
    expect(st.stateId).toBe('escape_canyon_mouth');
    expect(st.areaId).toBe('1');
    expect(st.tools.inventory.mask.location).toBe('main_hand');
  });

  it('tracked hands finish unbroken escape from pinch mask lift to Canyon Mouth', () => {
    const { sim, colliders } = prepareOpenBurial(-0.85, -110.5, -Math.PI / 2);
    const rig = newSessionRigState();
    const baseSample: SessionSample = {
      head: { position: [0, 1.6, 0], quaternion: quatYawPitch(0, 0) },
      left: { kind: 'hand', position: [-0.22, 1.25, -0.25], quaternion: quatYawPitch(0, 0), squeeze: 0, pinch: 0, stick: [0, 0], stickPressed: false },
      right: { kind: 'hand', position: [0.0, 0.85, -0.75], quaternion: quatYawPitch(0, 0), squeeze: 0, pinch: 0, stick: [0, 0], stickPressed: false },
    };
    stepSessionFrame(sim, colliders, NUMS, SESSION_NUMS, rig, baseSample, 4);
    const liftRes = stepSessionFrame(
      sim,
      colliders,
      NUMS,
      SESSION_NUMS,
      rig,
      { ...baseSample, right: { ...baseSample.right!, pinch: 1 } },
      4,
    );
    expect(liftRes.actions.some((a) => a.action === 'lift_mask')).toBe(true);
    expect(sim.state.mechanisms.escapeActive).toBe(true);

    const st = sim.state;
    let phase = 0;
    for (const wp of ESCAPE_WAYPOINTS) {
      let reached = false;
      for (let step = 0; step < 500; step++) {
        if (Math.hypot(wp.x - st.walker.x, wp.z - st.walker.z) <= wp.tol) {
          reached = true;
          break;
        }
        const targetYaw = Math.atan2(-(wp.x - st.walker.x), -(wp.z - st.walker.z));
        const headYaw = wrapAngle(targetYaw - rig.rigYaw);
        phase += 1;
        const s = phase % 2 === 0 ? 1 : -1;
        const amp = 0.09;
        const fx = -Math.sin(headYaw);
        const fz = -Math.cos(headYaw);
        const lx = Math.cos(headYaw);
        const lz = -Math.sin(headYaw);
        const leftFwd = 0.25 + s * amp;
        const rightFwd = 0.25 - s * amp;
        syncDoorColliders(colliders, st.mechanisms);
        stepSessionFrame(sim, colliders, NUMS, SESSION_NUMS, rig, {
          head: { position: [0, 1.6, 0], quaternion: quatYawPitch(headYaw, 0) },
          left: { kind: 'hand', position: [fx * leftFwd - lx * 0.22, 1.25, fz * leftFwd - lz * 0.22], quaternion: quatYawPitch(headYaw, 0), squeeze: 0, pinch: 0, stick: [0, 0], stickPressed: false },
          right: { kind: 'hand', position: [fx * rightFwd + lx * 0.22, 1.25, fz * rightFwd + lz * 0.22], quaternion: quatYawPitch(headYaw, 0), squeeze: 0, pinch: 1, stick: [0, 0], stickPressed: false },
        }, 4);
      }
      expect(reached).toBe(true);
    }
    expect(st.stateId).toBe('escape_canyon_mouth');
    expect(st.areaId).toBe('1');
    expect(st.tools.inventory.mask.location).toBe('main_hand');
  });
});
