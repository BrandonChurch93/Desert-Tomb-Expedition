// Ruling 538sl / Job 494ts: Burial doorway (z = -104.75) is shut while the Area 7 giant scorpion lives,
// passable after it falls and passable in the escape, and never a dead end.
// Proofs: unit collider + three-way live locomotion (desktop keys, VR controllers, VR tracked hands).
import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../../config/showcase.json';
import {
  areaIdAtPosition,
  buildLayoutColliders,
  resolveHorizontalCollision,
  syncScorpionCollider,
  type BoxCollider,
} from '../../scenes/colliders';
import { SCORPION_FIGHT_POS, SCORPION_REST_POS } from '../../scenes/mechanisms';
import { liveNumbers, stepLiveTicks } from '../../walk/live-step';
import {
  newSessionRigState,
  sessionNumbers,
  stepSessionFrame,
  type SessionHandSample,
  type SessionSample,
} from '../../walk/session-input';
import { WalkSimulation } from '../../walk/simulation';

const LIVE_NUMS = liveNumbers(showcaseConfig);
const SESSION_NUMS = sessionNumbers(showcaseConfig);
const DOORWAY_Z = -104.75;
const BODY_RADIUS = LIVE_NUMS.bodyWidthM * 0.5;
const BODY_HEIGHT = LIVE_NUMS.eyeHeightM;
const EYE_Y = LIVE_NUMS.eyeHeightM;

const YAW_NORTH: [number, number, number, number] = [0, 0, 0, 1]; // facing -Z (into Burial)
const YAW_SOUTH: [number, number, number, number] = [0, 1, 0, 0]; // facing +Z (out toward Gallery/Key Room)

function makeControllerHand(stick: [number, number]): SessionHandSample {
  return {
    kind: 'controller',
    position: [0.22, 1.05, -0.30],
    quaternion: [0, 0, 0, 1],
    squeeze: 0,
    pinch: 0,
    stick,
    stickPressed: false,
  };
}

function makeTrackedHand(pos: [number, number, number]): SessionHandSample {
  return {
    kind: 'hand',
    position: pos,
    quaternion: [0, 0, 0, 1],
    squeeze: 0,
    pinch: 0,
    stick: [0, 0],
    stickPressed: false,
  };
}

function stepControllerWalk(
  sim: WalkSimulation,
  colliders: BoxCollider[],
  st: ReturnType<typeof newSessionRigState>,
  headQuat: [number, number, number, number],
  stickY: number,
  frames: number,
): void {
  const sample: SessionSample = {
    head: { position: [0, EYE_Y, 0], quaternion: headQuat },
    left: makeControllerHand([0, stickY]),
    right: makeControllerHand([0, 0]),
  };
  for (let i = 0; i < frames; i++) {
    stepSessionFrame(sim, colliders, LIVE_NUMS, SESSION_NUMS, st, sample, 1);
  }
}

function stepTrackedHandSwing(
  sim: WalkSimulation,
  colliders: BoxCollider[],
  st: ReturnType<typeof newSessionRigState>,
  headQuat: [number, number, number, number],
  frames: number,
): void {
  // Alternating vertical + fore/aft arm swing at ~2 Hz (real tracked-hand locomotion)
  const dirZ = headQuat[1] === 1 ? 1 : -1;
  for (let i = 0; i < frames; i++) {
    const phase = (i / 60) * Math.PI * 4.0;
    const swing = Math.sin(phase) * 0.24;
    const lift = Math.abs(Math.sin(phase)) * 0.08;
    const sample: SessionSample = {
      head: { position: [0, EYE_Y, 0], quaternion: headQuat },
      left: makeTrackedHand([-0.24, 1.02 + lift, dirZ * (0.28 + swing)]),
      right: makeTrackedHand([0.24, 1.02 + lift, dirZ * (0.28 - swing)]),
    };
    stepSessionFrame(sim, colliders, LIVE_NUMS, SESSION_NUMS, st, sample, 1);
  }
}

function seedAtGalleryDoorway(sim: WalkSimulation, z = -103.4): void {
  const s = sim.state;
  s.areaId = areaIdAtPosition(0, z);
  s.walker.x = 0;
  s.walker.y = -3.5;
  s.walker.z = z;
  s.walker.yaw = 0;
  s.tools.inventory.torch.location = 'other_hand';
  s.tools.inventory.torch.lit = true;
  s.tools.inventory.prybar.location = 'main_hand';
}

describe('Ruling 538sl / Job 494ts: Burial doorway scorpion guard', () => {
  it('unit collider: blocks doorway across full width while scorpion lives (resting or emerged), opens on defeat and escape, keeps layout count invariant', () => {
    const colliders = buildLayoutColliders();
    const initialCount = colliders.length;

    // 1. Resting & alive: blocked across full doorway width (-0.75, 0, +0.75) strictly south of z = -104.75
    syncScorpionCollider(colliders, false, false, false, SCORPION_REST_POS);
    expect(colliders.length).toBe(initialCount);
    for (const x of [-0.75, 0, 0.75]) {
      const res = resolveHorizontalCollision(x, -3.5, -104.55, BODY_RADIUS, BODY_HEIGHT, colliders, { x, z: -104.1 });
      expect(res.z).toBeGreaterThan(DOORWAY_Z);
      expect(res.collidedWith).toContain('Gallery end wall, part over opening 1');
      expect(areaIdAtPosition(res.x, res.z)).toBe('7');
    }

    // 2. Emerged & alive: still blocked at the Burial doorway even if skirted around scorpion
    syncScorpionCollider(colliders, true, false, false, SCORPION_FIGHT_POS);
    for (const x of [-0.75, 0, 0.75]) {
      const res = resolveHorizontalCollision(x, -3.5, -104.55, BODY_RADIUS, BODY_HEIGHT, colliders, { x, z: -104.1 });
      expect(res.z).toBeGreaterThan(DOORWAY_Z);
      expect(res.collidedWith).toContain('Gallery end wall, part over opening 1');
      expect(areaIdAtPosition(res.x, res.z)).toBe('7');
    }

    // 3. Defeated: doorway opens cleanly
    syncScorpionCollider(colliders, true, true, false, SCORPION_FIGHT_POS);
    const openRes = resolveHorizontalCollision(0, -3.5, DOORWAY_Z, BODY_RADIUS, BODY_HEIGHT, colliders, { x: 0, z: -103.8 });
    expect(openRes.z).toBeCloseTo(DOORWAY_Z, 5);
    expect(openRes.collidedWith).toHaveLength(0);

    // 4. Escape active (even with scorpionDefeated = false): doorway stays open
    syncScorpionCollider(colliders, true, false, true, SCORPION_FIGHT_POS);
    const escRes = resolveHorizontalCollision(0, -3.5, DOORWAY_Z, BODY_RADIUS, BODY_HEIGHT, colliders, { x: 0, z: -105.5 });
    expect(escRes.z).toBeCloseTo(DOORWAY_Z, 5);
    expect(escRes.collidedWith).toHaveLength(0);
  });

  it('desktop keys: blocked while scorpion lives, way back stays open (no dead end), opens on defeat, open in escape', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const colliders = buildLayoutColliders();
    const s = sim.state;

    // Live scorpion (resting & emerged): pushing -Z into doorway stays strictly south of -104.75
    seedAtGalleryDoorway(sim, -103.6);
    s.mechanisms.scorpionEmerged = true;
    s.mechanisms.scorpionDefeated = false;
    s.mechanisms.escapeActive = false;

    stepLiveTicks(sim, colliders, LIVE_NUMS, { forward: 1, right: 0, turn: 0, run: true }, 180);
    expect(s.walker.z).toBeGreaterThan(DOORWAY_Z);
    expect(s.areaId).toBe('7');

    // No dead end: backing south (+Z) moves freely back into Gallery
    const blockedZ = s.walker.z;
    stepLiveTicks(sim, colliders, LIVE_NUMS, { forward: -1, right: 0, turn: 0, run: true }, 120);
    expect(s.walker.z).toBeGreaterThan(blockedZ + 1.5);

    // Defeated: doorway opens — walks into Area 8 and can walk back out into Area 7
    s.mechanisms.scorpionDefeated = true;
    stepLiveTicks(sim, colliders, LIVE_NUMS, { forward: 1, right: 0, turn: 0, run: true }, 240);
    expect(s.walker.z).toBeLessThan(-105.5);
    expect(s.areaId).toBe('8');

    stepLiveTicks(sim, colliders, LIVE_NUMS, { forward: -1, right: 0, turn: 0, run: true }, 180);
    expect(s.walker.z).toBeGreaterThan(-103.5);
    expect(s.areaId).toBe('7');

    // Escape: even if scorpionDefeated were false, escape never meets a shut doorway
    seedAtGalleryDoorway(sim, -106.0);
    s.mechanisms.scorpionDefeated = false;
    s.mechanisms.escapeActive = true;
    s.mechanisms.maskLifted = true;
    s.tools.inventory.mask.location = 'main_hand';
    stepLiveTicks(sim, colliders, LIVE_NUMS, { forward: -1, right: 0, turn: 0, run: true }, 180);
    expect(s.walker.z).toBeGreaterThan(-102.5);
    expect(s.areaId).toBe('7');
  });

  it('VR controllers: blocked while scorpion lives, way back stays open (no dead end), opens on defeat, open in escape', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const colliders = buildLayoutColliders();
    const st = newSessionRigState();
    const s = sim.state;

    seedAtGalleryDoorway(sim, -103.6);
    s.mechanisms.scorpionEmerged = true;
    s.mechanisms.scorpionDefeated = false;
    s.mechanisms.escapeActive = false;

    // Push forward (-Z) with left stick into Burial doorway: blocked south of -104.75
    stepControllerWalk(sim, colliders, st, YAW_NORTH, -1, 180);
    expect(s.walker.z).toBeGreaterThan(DOORWAY_Z);
    expect(s.areaId).toBe('7');

    // No dead end: pull stick back (+Z) moves freely back into Gallery
    const blockedZ = s.walker.z;
    stepControllerWalk(sim, colliders, st, YAW_NORTH, 1, 120);
    expect(s.walker.z).toBeGreaterThan(blockedZ + 1.5);

    // Defeat scorpion: stick forward passes into Area 8, stick back returns to Area 7
    s.mechanisms.scorpionDefeated = true;
    stepControllerWalk(sim, colliders, st, YAW_NORTH, -1, 240);
    expect(s.walker.z).toBeLessThan(-105.5);
    expect(s.areaId).toBe('8');

    stepControllerWalk(sim, colliders, st, YAW_NORTH, 1, 180);
    expect(s.walker.z).toBeGreaterThan(-103.5);
    expect(s.areaId).toBe('7');

    // Escape: doorway stays open running south out of Burial
    seedAtGalleryDoorway(sim, -106.0);
    s.walker.yaw = Math.PI;
    st.started = false;
    s.mechanisms.scorpionDefeated = false;
    s.mechanisms.escapeActive = true;
    s.mechanisms.maskLifted = true;
    s.tools.inventory.mask.location = 'main_hand';
    stepControllerWalk(sim, colliders, st, YAW_SOUTH, -1, 180);
    expect(s.walker.z).toBeGreaterThan(-102.5);
    expect(s.areaId).toBe('7');
  });

  it('VR tracked hands: blocked while scorpion lives, way back stays open (no dead end), opens on defeat, open in escape', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const colliders = buildLayoutColliders();
    const st = newSessionRigState();
    const s = sim.state;

    seedAtGalleryDoorway(sim, -103.6);
    s.mechanisms.scorpionEmerged = true;
    s.mechanisms.scorpionDefeated = false;
    s.mechanisms.escapeActive = false;

    // Arm-swing north (-Z) toward Burial doorway: blocked south of -104.75
    stepTrackedHandSwing(sim, colliders, st, YAW_NORTH, 180);
    expect(s.walker.z).toBeGreaterThan(DOORWAY_Z);
    expect(s.areaId).toBe('7');

    // No dead end: turn south (+Z) and arm-swing freely back into Gallery
    const blockedZ = s.walker.z;
    stepTrackedHandSwing(sim, colliders, st, YAW_SOUTH, 150);
    expect(s.walker.z).toBeGreaterThan(blockedZ + 1.5);

    // Defeat scorpion: arm-swing north passes into Area 8, then south returns to Area 7
    s.mechanisms.scorpionDefeated = true;
    stepTrackedHandSwing(sim, colliders, st, YAW_NORTH, 260);
    expect(s.walker.z).toBeLessThan(-105.5);
    expect(s.areaId).toBe('8');

    stepTrackedHandSwing(sim, colliders, st, YAW_SOUTH, 200);
    expect(s.walker.z).toBeGreaterThan(-103.5);
    expect(s.areaId).toBe('7');

    // Escape: arm-swing south out of Burial passes cleanly through doorway
    seedAtGalleryDoorway(sim, -106.0);
    s.walker.yaw = Math.PI;
    st.started = false;
    s.mechanisms.scorpionDefeated = false;
    s.mechanisms.escapeActive = true;
    s.mechanisms.maskLifted = true;
    s.tools.inventory.mask.location = 'main_hand';
    stepTrackedHandSwing(sim, colliders, st, YAW_SOUTH, 200);
    expect(s.walker.z).toBeGreaterThan(-102.5);
    expect(s.areaId).toBe('7');
  });
});
