import { describe, expect, it } from 'vitest';
import { WalkSimulation } from '../../walk/simulation';
import { interactLive, liveNumbers, stepLiveTicks } from '../../walk/live-step';
import { newSessionRigState, stepSessionFrame } from '../../walk/session-input';
import { SoundEventRouter } from '../../audio/soundEvents';
import showcaseConfig from '../../../config/showcase.json';

function yawPitchQuat(yaw: number, pitch: number): readonly [number, number, number, number] {
  const cy = Math.cos(yaw * 0.5), sy = Math.sin(yaw * 0.5);
  const cp = Math.cos(pitch * 0.5), sp = Math.sin(pitch * 0.5);
  // YXZ intrinsic rotation matching Three.js camera yaw-then-pitch
  return [cy * sp, sy * cp, -sy * sp, cy * cp];
}

const SESSION_NUMS = {
  turn: 'snap' as const,
  tickHz: 60,
  snapDegrees: 30,
  smoothDegreesPerSecond: 90,
  deadzone: 0.2,
  stickThreshold: 0.5,
  pressAt: 0.5,
  releaseAt: 0.3,
};

const NO_MOVE = { forward: 0, right: 0, turn: 0, run: false };

function prepareLidOpenSim(): WalkSimulation {
  const sim = new WalkSimulation(showcaseConfig.seed, 60);
  const s = sim.state;
  s.areaId = '8';
  s.stateId = 'burial_lid_open';
  s.walker.x = -1.312;
  s.walker.y = -3.0;
  s.walker.z = -111.0;
  s.walker.eyeY = -3.0 + liveNumbers(showcaseConfig).eyeHeightM;
  s.walker.yaw = -Math.PI / 2; // facing east toward sarcophagus/mask at (0, -2.475, -111.188)
  s.walker.pitch = -0.5;
  s.mechanisms.burialOilLit = true;
  s.mechanisms.sarcophagusUnlocked = true;
  s.mechanisms.sarcophagusLidOpenProgress = 1;
  s.mechanisms.maskLifted = false;
  s.mechanisms.escapeActive = false;
  s.tools.inventory.mask.location = 'sarcophagus';
  s.tools.inventory.mask.everPickedUp = false;
  s.tools.positions.mask = [0, -2.475, -111.188];
  return sim;
}

function makeHandSample(
  sim: WalkSimulation,
  nums: ReturnType<typeof liveNumbers>,
  kind: 'controller' | 'hand',
  opts: {
    localPos?: [number, number, number];
    squeeze?: number;
    pinch?: number;
    trigger?: number;
    quat?: readonly [number, number, number, number];
    headQuat?: readonly [number, number, number, number];
  } = {},
) {
  const w = sim.state.walker;
  const mp = sim.state.tools.positions.mask;
  const dx = mp[0] - w.x;
  const dz = mp[2] - w.z;
  const c = Math.cos(w.yaw), sn = Math.sin(w.yaw);
  // Inverse of sessionToWorld yaw rotation (x' = lx*c + lz*sn, z' = -lx*sn + lz*c)
  const localMask: [number, number, number] = opts.localPos ?? [dx * c - dz * sn, mp[1] - w.y, dx * sn + dz * c];
  return {
    head: { position: [0, nums.eyeHeightM, 0] as [number, number, number], quaternion: opts.headQuat ?? ([0, 0, 0, 1] as const) },
    left: null,
    right: {
      kind,
      position: localMask,
      quaternion: opts.quat ?? ([0, 0, 0, 1] as const),
      stick: [0, 0] as const,
      trigger: opts.trigger ?? 0,
      squeeze: opts.squeeze ?? 0,
      pinch: opts.pinch ?? 0,
      stickPressed: false,
    },
  };
}

describe('Ruling 538ui (Job 494ww): remembered mask lift across the escape gate', () => {
  it('1. held controller squeeze lifts automatically on the first tick the gate opens, with P25 once and no second lift', () => {
    const sim = prepareLidOpenSim();
    const nums = liveNumbers(showcaseConfig);
    const st = newSessionRigState();
    const sound = new SoundEventRouter({ seed: showcaseConfig.seed });
    let prevSnap = sim.snapshot();
    sound.step(null, prevSnap);

    let ready = false;
    const sampleHeld = makeHandSample(sim, nums, 'controller', { squeeze: 1 });

    // Refused by gate
    const r0 = stepSessionFrame(sim, [], nums, SESSION_NUMS, st, sampleHeld, 1, undefined, {
      canStartEscape: () => ready,
    });
    expect(r0.actions.some((a) => a.action === 'lift_mask_waiting')).toBe(true);
    expect(sim.state.mechanisms.maskLifted).toBe(false);
    let currSnap = sim.snapshot();
    expect(sound.step(prevSnap, currSnap).plays.filter((p) => p.cue === 'P25')).toHaveLength(0);
    prevSnap = currSnap;

    // Still holding squeeze while gate remains closed -> no lift yet
    const r1 = stepSessionFrame(sim, [], nums, SESSION_NUMS, st, sampleHeld, 1, undefined, {
      canStartEscape: () => ready,
    });
    expect(r1.actions.some((a) => a.action === 'lift_mask')).toBe(false);
    expect(sim.state.mechanisms.maskLifted).toBe(false);
    currSnap = sim.snapshot();
    expect(sound.step(prevSnap, currSnap).plays.filter((p) => p.cue === 'P25')).toHaveLength(0);
    prevSnap = currSnap;

    // Gate opens while squeeze is still held -> lifts automatically on first tick!
    ready = true;
    const r2 = stepSessionFrame(sim, [], nums, SESSION_NUMS, st, sampleHeld, 1, undefined, {
      canStartEscape: () => ready,
    });
    expect(r2.actions.some((a) => a.action === 'lift_mask')).toBe(true);
    expect(sim.state.mechanisms.maskLifted).toBe(true);
    expect(sim.state.mechanisms.escapeActive).toBe(true);
    expect(sim.state.stateId).toBe('escape_burial_start');
    expect(sim.state.tools.inventory.mask.location).toBe('main_hand');
    currSnap = sim.snapshot();
    expect(sound.step(prevSnap, currSnap).plays.filter((p) => p.cue === 'P25')).toHaveLength(1);
    prevSnap = currSnap;

    // Subsequent held frames do NOT lift a second time or replay P25
    const r3 = stepSessionFrame(sim, [], nums, SESSION_NUMS, st, sampleHeld, 1, undefined, {
      canStartEscape: () => ready,
    });
    expect(r3.actions.some((a) => a.action === 'lift_mask')).toBe(false);
    currSnap = sim.snapshot();
    expect(sound.step(prevSnap, currSnap).plays.filter((p) => p.cue === 'P25')).toHaveLength(0);
  });

  it('2. held tracked-hand pinch lifts automatically on the first tick the gate opens', () => {
    const sim = prepareLidOpenSim();
    const nums = liveNumbers(showcaseConfig);
    const st = newSessionRigState();
    let ready = false;
    const samplePinch = makeHandSample(sim, nums, 'hand', { pinch: 1 });

    const r0 = stepSessionFrame(sim, [], nums, SESSION_NUMS, st, samplePinch, 1, undefined, {
      canStartEscape: () => ready,
    });
    expect(r0.actions.some((a) => a.action === 'lift_mask_waiting')).toBe(true);
    expect(sim.state.mechanisms.maskLifted).toBe(false);

    ready = true;
    const r1 = stepSessionFrame(sim, [], nums, SESSION_NUMS, st, samplePinch, 1, undefined, {
      canStartEscape: () => ready,
    });
    expect(r1.actions.some((a) => a.action === 'lift_mask')).toBe(true);
    expect(sim.state.mechanisms.maskLifted).toBe(true);
    expect(sim.state.tools.inventory.mask.location).toBe('main_hand');
  });

  it('3. released squeeze before the gate opens drops the remembered lift', () => {
    const sim = prepareLidOpenSim();
    const nums = liveNumbers(showcaseConfig);
    const st = newSessionRigState();
    let ready = false;
    const sampleHeld = makeHandSample(sim, nums, 'controller', { squeeze: 1 });
    const sampleOpen = makeHandSample(sim, nums, 'controller', { squeeze: 0 });

    const r0 = stepSessionFrame(sim, [], nums, SESSION_NUMS, st, sampleHeld, 1, undefined, {
      canStartEscape: () => ready,
    });
    expect(r0.actions.some((a) => a.action === 'lift_mask_waiting')).toBe(true);

    // Player releases squeeze before gate opens
    stepSessionFrame(sim, [], nums, SESSION_NUMS, st, sampleOpen, 1, undefined, {
      canStartEscape: () => ready,
    });

    // Gate opens -> must NOT lift
    ready = true;
    const r2 = stepSessionFrame(sim, [], nums, SESSION_NUMS, st, sampleOpen, 1, undefined, {
      canStartEscape: () => ready,
    });
    expect(r2.actions.some((a) => a.action === 'lift_mask')).toBe(false);
    expect(sim.state.mechanisms.maskLifted).toBe(false);
  });

  it('4. moving hand out of reach before the gate opens drops the remembered lift', () => {
    const sim = prepareLidOpenSim();
    const nums = liveNumbers(showcaseConfig);
    const st = newSessionRigState();
    let ready = false;
    const sampleInReach = makeHandSample(sim, nums, 'controller', { squeeze: 1 });
    const sampleOutOfReach = makeHandSample(sim, nums, 'controller', {
      squeeze: 1,
      localPos: [-1.5, 0.9, 1.5], // > 2 m away from mask
    });

    const r0 = stepSessionFrame(sim, [], nums, SESSION_NUMS, st, sampleInReach, 1, undefined, {
      canStartEscape: () => ready,
    });
    expect(r0.actions.some((a) => a.action === 'lift_mask_waiting')).toBe(true);

    // Hand pulls out of reach while still squeezed
    stepSessionFrame(sim, [], nums, SESSION_NUMS, st, sampleOutOfReach, 1, undefined, {
      canStartEscape: () => ready,
    });

    // Even if hand moves back in reach and gate opens, memory was dropped
    ready = true;
    const r2 = stepSessionFrame(sim, [], nums, SESSION_NUMS, st, sampleInReach, 1, undefined, {
      canStartEscape: () => ready,
    });
    expect(r2.actions.some((a) => a.action === 'lift_mask')).toBe(false);
    expect(sim.state.mechanisms.maskLifted).toBe(false);
  });

  it('5. desktop key press lifts automatically inside 20 s of game time and NOT after 20 s', () => {
    // 5a: inside 20 s
    const sim1 = prepareLidOpenSim();
    const nums = liveNumbers(showcaseConfig);
    let ready1 = false;
    const wait1 = interactLive(sim1, nums, undefined, { canStartEscape: () => ready1 });
    expect(wait1.action).toBe('lift_mask_waiting');

    // Step 10 s of game time (600 ticks) with gate still closed
    stepLiveTicks(sim1, [], nums, NO_MOVE, 600);
    expect(sim1.state.mechanisms.maskLifted).toBe(false);

    // Gate opens at ~10 s -> next tick lifts automatically!
    ready1 = true;
    stepLiveTicks(sim1, [], nums, NO_MOVE, 1);
    expect(sim1.state.mechanisms.maskLifted).toBe(true);
    expect(sim1.state.mechanisms.escapeActive).toBe(true);
    expect(sim1.state.tools.inventory.mask.location).toBe('main_hand');

    // 5b: after > 20 s of game time -> dropped, does NOT lift
    const sim2 = prepareLidOpenSim();
    let ready2 = false;
    const wait2 = interactLive(sim2, nums, undefined, { canStartEscape: () => ready2 });
    expect(wait2.action).toBe('lift_mask_waiting');

    // Step 21 s of game time (1260 ticks) with gate closed
    stepLiveTicks(sim2, [], nums, NO_MOVE, 1260);
    expect(sim2.state.mechanisms.maskLifted).toBe(false);

    // Gate opens at 21 s -> must NOT lift
    ready2 = true;
    stepLiveTicks(sim2, [], nums, NO_MOVE, 1);
    expect(sim2.state.mechanisms.maskLifted).toBe(false);
  });

  it('6. desktop key press drops remembered lift if walker leaves sarcophagus reach', () => {
    const sim = prepareLidOpenSim();
    const nums = liveNumbers(showcaseConfig);
    let ready = false;
    expect(interactLive(sim, nums, undefined, { canStartEscape: () => ready }).action).toBe('lift_mask_waiting');

    // Move walker far from sarcophagus
    sim.state.walker.x = 0;
    sim.state.walker.z = -105.0;
    stepLiveTicks(sim, [], nums, NO_MOVE, 1);

    // Move back and open gate -> memory was already dropped
    sim.state.walker.x = -1.312;
    sim.state.walker.z = -111.0;
    ready = true;
    stepLiveTicks(sim, [], nums, NO_MOVE, 1);
    expect(sim.state.mechanisms.maskLifted).toBe(false);
  });

  it('7. controller trigger lifts inside 20 s while aimed at mask, and drops if aim turns away or > 20 s passes', () => {
    // 7a: aimed at mask inside 20 s
    const sim1 = prepareLidOpenSim();
    const nums = liveNumbers(showcaseConfig);
    const st1 = newSessionRigState();
    let ready1 = false;
    // Trigger press (pinch: 1 on controller) while head looks directly at mask (pitch = -0.68 from yaw=-PI/2)
    const aimAtMask = yawPitchQuat(0, -0.68);
    const aimAway = yawPitchQuat(Math.PI, 0);
    const sampleTrig = makeHandSample(sim1, nums, 'controller', {
      localPos: [0.3, 1.1, -0.3],
      pinch: 1,
      headQuat: aimAtMask,
    });
    const sampleIdle = makeHandSample(sim1, nums, 'controller', {
      localPos: [0.3, 1.1, -0.3],
      pinch: 0,
      headQuat: aimAtMask,
    });
    const sampleAway = makeHandSample(sim1, nums, 'controller', {
      localPos: [0.3, 1.1, -0.3],
      pinch: 0,
      headQuat: aimAway,
    });
    const rWait = stepSessionFrame(sim1, [], nums, SESSION_NUMS, st1, sampleTrig, 1, undefined, {
      canStartEscape: () => ready1,
    });
    expect(rWait.actions.some((a) => a.action === 'lift_mask_waiting')).toBe(true);

    // Release trigger, wait 5 s, gate opens while still aiming -> lifts automatically
    stepSessionFrame(sim1, [], nums, SESSION_NUMS, st1, sampleIdle, 300, undefined, {
      canStartEscape: () => ready1,
    });
    expect(sim1.state.mechanisms.maskLifted).toBe(false);

    ready1 = true;
    const rLift = stepSessionFrame(sim1, [], nums, SESSION_NUMS, st1, sampleIdle, 1, undefined, {
      canStartEscape: () => ready1,
    });
    expect(rLift.actions.some((a) => a.action === 'lift_mask')).toBe(true);
    expect(sim1.state.mechanisms.maskLifted).toBe(true);

    // 7b: turning aim away drops the remembered trigger lift
    const sim2 = prepareLidOpenSim();
    const st2 = newSessionRigState();
    let ready2 = false;
    const rWait2 = stepSessionFrame(sim2, [], nums, SESSION_NUMS, st2, sampleTrig, 1, undefined, {
      canStartEscape: () => ready2,
    });
    expect(rWait2.actions.some((a) => a.action === 'lift_mask_waiting')).toBe(true);

    // Turn head away from sarcophagus (yaw = +PI/2, looking west)
    stepSessionFrame(sim2, [], nums, SESSION_NUMS, st2, sampleAway, 1, undefined, {
      canStartEscape: () => ready2,
    });
    // Turn back and open gate -> dropped, must NOT lift
    ready2 = true;
    const rAfter = stepSessionFrame(sim2, [], nums, SESSION_NUMS, st2, sampleIdle, 1, undefined, {
      canStartEscape: () => ready2,
    });
    expect(rAfter.actions.some((a) => a.action === 'lift_mask')).toBe(false);
    expect(sim2.state.mechanisms.maskLifted).toBe(false);
  });

  it('8. no second lift and 494wd re-take path stays untouched after mask is set back on sarcophagus', () => {
    const sim = prepareLidOpenSim();
    const nums = liveNumbers(showcaseConfig);
    let ready = false;
    expect(interactLive(sim, nums, undefined, { canStartEscape: () => ready }).action).toBe('lift_mask_waiting');
    ready = true;
    stepLiveTicks(sim, [], nums, NO_MOVE, 1);
    expect(sim.state.mechanisms.maskLifted).toBe(true);
    expect(sim.state.tools.inventory.mask.location).toBe('main_hand');

    // Simulate setting mask back on sarcophagus -> stepping ticks does NOT auto-re-lift
    sim.state.tools.inventory.mask.location = 'sarcophagus';
    stepLiveTicks(sim, [], nums, NO_MOVE, 10);
    expect(sim.state.tools.inventory.mask.location).toBe('sarcophagus');

    // Pressing E re-takes via plain pickup (494wd)
    const retake = interactLive(sim, nums, undefined, { canStartEscape: () => ready });
    expect(retake.action).toBe('pickup');
    expect(sim.state.tools.inventory.mask.location).toBe('main_hand');
  });
});
