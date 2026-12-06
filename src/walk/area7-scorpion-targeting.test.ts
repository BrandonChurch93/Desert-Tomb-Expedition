// Area 7 Giant Scorpion ordinary desktop targeting verification & negative controls (simulation only).
//
// Evidence classification:
// - Deterministic source-level simulation ONLY (no browser, render, or media run).
// - Distinguishes the logical fight target (SCORPION_FIGHT_POS = [0, -2.9, -98.8]) from the
//   animated rig body (`scene.scorpionRig.readTelemetry().bodyWorld`, synced into `m.scorpionPosition`).
// - Verifies all four physical targeting invariants on ordinary desktop interactions:
//   1. Immediately after trigger vs later: standing at [0, -96.0] facing SCORPION_FIGHT_POS (logical
//      distance 2.81 m <= 3.2 m) does NOT hit at tick 1 or tick 180 while the animated body is still
//      emerging (> 3.2 m away), and DOES hit once the moving rig centre physically enters <= 3.2 m
//      (tick 200) and after arrival at tick 240+ ('hiss').
//   2. Opposite side of a plinth (obstruction negative control): at tick 120 mid-emerge, standing at
//      legally walkable [-3.1, -99.0] on the opposite north side of Plinth left 8 (dist = 2.823 m <= 3.2 m,
//      facing directly toward the animated body) is obstructed by 'Plinth, left 8' and returns 'none'
//      with 0 hits; stepping around into the clear aisle [-1.5, -98.5] (unobstructed, dist = 2.52 m)
//      lands 'strike_scorpion'.
//   3. True/false range & facing at moving rig centre: verifies boundary range (> 3.2 m returns 'none',
//      <= 3.2 m returns 'strike_scorpion') and facing-away returns 'none'.
//   4. Repeated interactions: 0-tick / mid-cooldown repeats return 'strike_scorpion_cooldown' with no
//      extra hit increment; waiting >= 0.45 s allows each deliberate strike through defeat; repeated
//      presses after defeat return 'none' with no repeated awards.

import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { BlockoutScene } from '../scenes/blockout';
import {
  SCORPION_EMERGE_HISS_TICK,
  SCORPION_FIGHT_POS,
  SCORPION_REST_POS,
} from '../scenes/mechanisms';
import {
  findSegmentObstructionXZ,
  floorHeightAt,
  resolveHorizontalCollision,
} from '../scenes/colliders';
import { WalkSimulation } from './simulation';
import {
  interactLive,
  liveNumbers,
  SCORPION_STRIKE_DESKTOP_REACH_M,
  stepLiveTicks,
  type LiveMoveInput,
} from './live-step';
import { pickUpTool } from '../hands/tools';

const LIVE = liveNumbers(showcaseConfig);
const STILL: LiveMoveInput = { forward: 0, right: 0, turn: 0, run: false };
const SCORPION_EXCLUDE = new Set(['Giant scorpion']);

function faceTarget(sim: WalkSimulation, tx: number, tz: number): void {
  const w = sim.state.walker;
  w.yaw = Math.atan2(-(tx - w.x), -(tz - w.z));
}

function placeWalker(sim: WalkSimulation, x: number, z: number): void {
  const w = sim.state.walker;
  w.x = x;
  w.z = z;
  w.y = floorHeightAt(x, z);
  w.eyeY = w.y + LIVE.eyeHeightM;
  sim.state.areaId = '7';
}

describe('Area 7 Giant Scorpion desktop targeting: animated body vs logical target, plinth obstruction, range & cooldown', () => {
  it('distinguishes logical fight target from animated body immediately after trigger vs later and verifies true/false range at moving rig centre', () => {
    const sim = new WalkSimulation(1, LIVE.tickHz);
    const scene = new BlockoutScene(1);
    try {
      pickUpTool(sim.state.tools, 'prybar', 'main');
      // Walker stands at authored fight position [0, -96.0], facing SCORPION_FIGHT_POS [0, -98.8]
      placeWalker(sim, 0, -96.0);
      faceTarget(sim, SCORPION_FIGHT_POS[0], SCORPION_FIGHT_POS[2]);

      // Logical fight target is ALREADY within 3.2 m (dist = 2.80 m)
      const logicalDist = Math.hypot(SCORPION_FIGHT_POS[0] - 0, SCORPION_FIGHT_POS[2] - -96.0);
      expect(logicalDist).toBeLessThanOrEqual(SCORPION_STRIKE_DESKTOP_REACH_M);

      // Trigger emergence via right pillar 7 torch and step 1 tick
      sim.state.mechanisms.galleryTorchesLit[13] = true;
      stepLiveTicks(sim, scene.colliders, LIVE, STILL, 1);
      scene.syncFromMechanisms(sim.state.mechanisms);

      // Immediately after trigger (tick 1): animated body is still at dark end bay (~7.75 m away)
      const telTick1 = scene.scorpionRig.readTelemetry();
      const animDistTick1 = Math.hypot(telTick1.bodyWorld[0] - 0, telTick1.bodyWorld[2] - -96.0);
      expect(telTick1.action).toBe('emerge');
      expect(animDistTick1).toBeGreaterThan(7.0);
      expect(sim.state.mechanisms.scorpionPosition[2]).toBeCloseTo(telTick1.bodyWorld[2], 3);
      // Negative control: MUST NOT hit logical SCORPION_FIGHT_POS before animated body reaches range
      expect(interactLive(sim, LIVE, undefined, scene.colliders).action).toBe('none');
      expect(sim.state.mechanisms.scorpionHitsTaken).toBe(0);

      // Advance to tick 180: animated body is at [-0.353, -2.869, -99.506], dist ~3.52 m > 3.2 m (false range)
      stepLiveTicks(sim, scene.colliders, LIVE, STILL, 179);
      scene.syncFromMechanisms(sim.state.mechanisms);
      const telTick180 = scene.scorpionRig.readTelemetry();
      const animDistTick180 = Math.hypot(telTick180.bodyWorld[0] - 0, telTick180.bodyWorld[2] - -96.0);
      expect(animDistTick180).toBeGreaterThan(SCORPION_STRIKE_DESKTOP_REACH_M);
      faceTarget(sim, telTick180.bodyWorld[0], telTick180.bodyWorld[2]);
      expect(interactLive(sim, LIVE, undefined, scene.colliders).action).toBe('none');

      // Advance 20 ticks (tick 200): moving rig centre enters true range (<= 3.2 m)
      stepLiveTicks(sim, scene.colliders, LIVE, STILL, 20);
      scene.syncFromMechanisms(sim.state.mechanisms);
      const telTick200 = scene.scorpionRig.readTelemetry();
      const animDistTick200 = Math.hypot(telTick200.bodyWorld[0] - 0, telTick200.bodyWorld[2] - -96.0);
      expect(animDistTick200).toBeLessThanOrEqual(SCORPION_STRIKE_DESKTOP_REACH_M);
      faceTarget(sim, telTick200.bodyWorld[0], telTick200.bodyWorld[2]);
      expect(interactLive(sim, LIVE, undefined, scene.colliders).action).toBe('strike_scorpion');
      expect(sim.state.mechanisms.scorpionHitsTaken).toBe(1);

      // Advance to tick 250 ('hiss' at SCORPION_FIGHT_POS, cooldown cleared)
      stepLiveTicks(sim, scene.colliders, LIVE, STILL, 50);
      scene.syncFromMechanisms(sim.state.mechanisms);
      const telTick250 = scene.scorpionRig.readTelemetry();
      expect(telTick250.action).toBe('hiss');

      // False range boundary at settled rig centre: [0, -95.5] is 3.31 m > 3.2 m -> 'none'
      placeWalker(sim, 0, -95.5);
      faceTarget(sim, telTick250.bodyWorld[0], telTick250.bodyWorld[2]);
      const distOut = Math.hypot(telTick250.bodyWorld[0] - 0, telTick250.bodyWorld[2] - -95.5);
      expect(distOut).toBeGreaterThan(SCORPION_STRIKE_DESKTOP_REACH_M);
      expect(interactLive(sim, LIVE, undefined, scene.colliders).action).toBe('none');

      // True range boundary at settled rig centre: [0, -96.0] is 2.81 m <= 3.2 m
      placeWalker(sim, 0, -96.0);
      // Facing away (+Z) -> 'none'
      faceTarget(sim, 0, -90.0);
      expect(interactLive(sim, LIVE, undefined, scene.colliders).action).toBe('none');
      // Facing rig centre -> 'strike_scorpion'
      faceTarget(sim, telTick250.bodyWorld[0], telTick250.bodyWorld[2]);
      expect(interactLive(sim, LIVE, undefined, scene.colliders).action).toBe('strike_scorpion');
      expect(sim.state.mechanisms.scorpionHitsTaken).toBe(2);

      console.log(
        `AREA7_TARGETING_EMERGE tick1Dist=${animDistTick1.toFixed(3)} tick180Dist=${animDistTick180.toFixed(3)} ` +
          `tick200Dist=${animDistTick200.toFixed(3)} logicalFightDist=${logicalDist.toFixed(3)}`,
      );
    } finally {
      scene.dispose();
    }
  });

  it('blocks hits from the opposite side of Plinth left 8 (negative control) and allows hits once unobstructed', () => {
    const sim = new WalkSimulation(1, LIVE.tickHz);
    const scene = new BlockoutScene(1);
    try {
      pickUpTool(sim.state.tools, 'prybar', 'main');
      // Place walker at legally walkable [-3.1, -99.0] on the opposite (north) side of Plinth left 8
      const legalCheck = resolveHorizontalCollision(-3.1, -3.5, -99.0, LIVE.bodyWidthM * 0.5, LIVE.eyeHeightM, scene.colliders);
      expect(legalCheck.collidedWith).toHaveLength(0);
      placeWalker(sim, -3.1, -99.0);

      // Trigger emergence and step to tick 120 where animated body is at [-1.09, -2.875, -100.982]
      sim.state.mechanisms.galleryTorchesLit[13] = true;
      stepLiveTicks(sim, scene.colliders, LIVE, STILL, 120);
      scene.syncFromMechanisms(sim.state.mechanisms);

      const tel = scene.scorpionRig.readTelemetry();
      const distThroughPlinth = Math.hypot(tel.bodyWorld[0] - -3.1, tel.bodyWorld[2] - -99.0);
      expect(distThroughPlinth).toBeLessThanOrEqual(SCORPION_STRIKE_DESKTOP_REACH_M);
      faceTarget(sim, tel.bodyWorld[0], tel.bodyWorld[2]);

      // Confirm Plinth left 8 physically intersects the line segment from walker to animated rig centre
      const blocker = findSegmentObstructionXZ(
        -3.1,
        -99.0,
        tel.bodyWorld[0],
        tel.bodyWorld[2],
        sim.state.walker.y + 0.1,
        sim.state.walker.y + LIVE.eyeHeightM,
        scene.colliders,
        SCORPION_EXCLUDE,
      );
      expect(blocker).toBe('Plinth, left 8');

      // Negative control: MUST NOT hit through Plinth left 8 even though dist <= 3.2 m and facingCos ~ 1.0
      expect(interactLive(sim, LIVE, undefined, scene.colliders).action).toBe('none');
      expect(sim.state.mechanisms.scorpionHitsTaken).toBe(0);

      // Positive control: step into clear aisle at [-1.5, -98.5] (unobstructed, dist ~2.52 m <= 3.2 m)
      const clearCheck = resolveHorizontalCollision(-1.5, -3.5, -98.5, LIVE.bodyWidthM * 0.5, LIVE.eyeHeightM, scene.colliders);
      expect(clearCheck.collidedWith).toHaveLength(0);
      placeWalker(sim, -1.5, -98.5);
      faceTarget(sim, tel.bodyWorld[0], tel.bodyWorld[2]);
      const clearBlocker = findSegmentObstructionXZ(
        -1.5,
        -98.5,
        tel.bodyWorld[0],
        tel.bodyWorld[2],
        sim.state.walker.y + 0.1,
        sim.state.walker.y + LIVE.eyeHeightM,
        scene.colliders,
        SCORPION_EXCLUDE,
      );
      expect(clearBlocker).toBeNull();
      expect(interactLive(sim, LIVE, undefined, scene.colliders).action).toBe('strike_scorpion');
      expect(sim.state.mechanisms.scorpionHitsTaken).toBe(1);

      console.log(
        `AREA7_TARGETING_PLINTH blocker="${blocker}" blockedDist=${distThroughPlinth.toFixed(3)} ` +
          `clearDist=${Math.hypot(tel.bodyWorld[0] - -1.5, tel.bodyWorld[2] - -98.5).toFixed(3)}`,
      );
    } finally {
      scene.dispose();
    }
  });

  it('prevents 0-tick spam kills via swing cooldown and grants no repeated awards after defeat', () => {
    const sim = new WalkSimulation(1, LIVE.tickHz);
    const scene = new BlockoutScene(1);
    try {
      pickUpTool(sim.state.tools, 'prybar', 'main');
      placeWalker(sim, 0, -96.0);
      sim.state.mechanisms.galleryTorchesLit[13] = true;
      stepLiveTicks(sim, scene.colliders, LIVE, STILL, SCORPION_EMERGE_HISS_TICK + 10);
      scene.syncFromMechanisms(sim.state.mechanisms);

      const tel = scene.scorpionRig.readTelemetry();
      faceTarget(sim, tel.bodyWorld[0], tel.bodyWorld[2]);
      const hitsReq = sim.state.mechanisms.scorpionHitsRequired;

      // Strike 1 lands
      expect(interactLive(sim, LIVE, undefined, scene.colliders).action).toBe('strike_scorpion');
      expect(sim.state.mechanisms.scorpionHitsTaken).toBe(1);

      // Immediate 0-tick repeats and mid-cooldown (10 ticks = 0.17 s < 0.45 s) MUST NOT increment hits
      expect(interactLive(sim, LIVE, undefined, scene.colliders).action).toBe('strike_scorpion_cooldown');
      expect(interactLive(sim, LIVE, undefined, scene.colliders).action).toBe('strike_scorpion_cooldown');
      expect(sim.state.mechanisms.scorpionHitsTaken).toBe(1);
      stepLiveTicks(sim, scene.colliders, LIVE, STILL, 10);
      scene.syncFromMechanisms(sim.state.mechanisms);
      expect(interactLive(sim, LIVE, undefined, scene.colliders).action).toBe('strike_scorpion_cooldown');
      expect(sim.state.mechanisms.scorpionHitsTaken).toBe(1);

      // Finish remaining strikes with proper swing recovery (>= 30 ticks = 0.5 s)
      for (let h = 2; h <= hitsReq; h++) {
        stepLiveTicks(sim, scene.colliders, LIVE, STILL, 30);
        scene.syncFromMechanisms(sim.state.mechanisms);
        const r = interactLive(sim, LIVE, undefined, scene.colliders);
        expect(r.action).toBe(h === hitsReq ? 'defeat_scorpion' : 'strike_scorpion');
        expect(sim.state.mechanisms.scorpionHitsTaken).toBe(h);
      }
      expect(sim.state.mechanisms.scorpionDefeated).toBe(true);
      expect(SCORPION_REST_POS[2]).toBe(-103.4);

      // Repeated presses immediately and 60 ticks after defeat return 'none' with no repeated awards
      expect(interactLive(sim, LIVE, undefined, scene.colliders).action).toBe('none');
      stepLiveTicks(sim, scene.colliders, LIVE, STILL, 60);
      scene.syncFromMechanisms(sim.state.mechanisms);
      expect(interactLive(sim, LIVE, undefined, scene.colliders).action).toBe('none');
      expect(sim.state.mechanisms.scorpionHitsTaken).toBe(hitsReq);
    } finally {
      scene.dispose();
    }
  });
});
