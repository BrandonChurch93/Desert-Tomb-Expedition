// Area 7 live scorpion emergence proof + 5.143 m single-tick jump negative control.
// Preserves all existing Area 4/5/6/7 gallery-torch tests untouched and makes ZERO edits
// to ScorpionRig geometry/rest pose/clearance, gallery layout, route, camera, lights, sound, or settings.
//
// Evidence classification:
// - Deterministic source-level simulation ONLY (NOT browser or visible-pixel proof).
// - Test 1 (Negative Control): reproduces the legacy 5.143 m single-tick bodyGroup jump when
//   bodyGroup.position is overwritten directly without stepping ScorpionRig (tick=0, action='rest', yaw=+pi/2).
// - Test 2 (Positive Test): continues the unseeded camp walk from tick 0 through Area 6 and Area 7's
//   first dark wall torch to right pillar 7, triggers emergence via ordinary controls, proves continuous
//   advancement (rest -> emerge -> faces +Z aisle -> hiss), zero double-step on repeated sync calls,
//   bit-for-bit parity with the inspection state transition, and documents strike/defeat/setbacks as open.

import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { BlockoutScene } from '../scenes/blockout';
import {
  SCORPION_EMERGE_HISS_TICK,
  SCORPION_FIGHT_POS,
  SCORPION_REST_POS,
  SCORPION_TRIGGER_Z,
  createInitialMechanismState,
} from '../scenes/mechanisms';
import { bridgeBladeWorldCentre } from '../scenes/colliders';
import { WalkSimulation } from './simulation';
import { interactLive, liveNumbers, stepLiveTicks, type LiveMoveInput } from './live-step';
import { PILLARS_MIRRORS } from '../world/pillars/spec';
import { BRIDGE_BLADES } from '../world/bridge/spec';
import { GALLERY_TORCHES } from '../world/gallery/spec';

const LIVE = liveNumbers(showcaseConfig);
const STILL: LiveMoveInput = { forward: 0, right: 0, turn: 0, run: false };

function normAngle(a: number): number {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

function walkLiveTo(
  sim: WalkSimulation,
  scene: BlockoutScene,
  tx: number,
  tz: number,
  tol = 0.45,
  run = true,
  maxTicks = 3000,
): boolean {
  for (let t = 0; t < maxTicks; t++) {
    const w = sim.state.walker;
    const dx = tx - w.x;
    const dz = tz - w.z;
    if (Math.hypot(dx, dz) <= tol) return true;
    const desiredYaw = Math.atan2(-dx, -dz);
    const diff = normAngle(desiredYaw - w.yaw);
    const turn = Math.abs(diff) > 0.04 ? (diff < 0 ? 1 : -1) : 0;
    const forward = Math.abs(diff) < 0.35 ? 1 : 0;
    stepLiveTicks(sim, scene.colliders, LIVE, { forward, right: 0, turn, run }, 1);
    scene.syncFromMechanisms(sim.state.mechanisms);
  }
  return false;
}

function turnLiveToFace(
  sim: WalkSimulation,
  scene: BlockoutScene,
  tx: number,
  tz: number,
  tolRad = 0.05,
  maxTicks = 400,
): boolean {
  for (let t = 0; t < maxTicks; t++) {
    const w = sim.state.walker;
    const desiredYaw = Math.atan2(-(tx - w.x), -(tz - w.z));
    const diff = normAngle(desiredYaw - w.yaw);
    if (Math.abs(diff) <= tolRad) return true;
    const turn = diff < 0 ? 1 : -1;
    stepLiveTicks(sim, scene.colliders, LIVE, { forward: 0, right: 0, turn, run: false }, 1);
    scene.syncFromMechanisms(sim.state.mechanisms);
  }
  return false;
}

function waitForBladeClear(
  sim: WalkSimulation,
  scene: BlockoutScene,
  bladeIdx: number,
  maxTicks = 600,
): boolean {
  let prevX = bridgeBladeWorldCentre(bladeIdx, sim.state.mechanisms.bladeAnglesRad[bladeIdx])[0];
  for (let t = 0; t < maxTicks; t++) {
    const [bx] = bridgeBladeWorldCentre(bladeIdx, sim.state.mechanisms.bladeAnglesRad[bladeIdx]);
    const movingAway = t > 0 && bx * (bx - prevX) >= 0;
    if (Math.abs(bx) > 1.25 && movingAway) return true;
    prevX = bx;
    stepLiveTicks(sim, scene.colliders, LIVE, STILL, 1);
    scene.syncFromMechanisms(sim.state.mechanisms);
  }
  return false;
}

describe('Area 7 live scorpion emergence (simulation only)', () => {
  it('negative control: overwriting bodyGroup.position without stepping ScorpionRig causes a 5.143 m single-tick jump and frozen rest pose', () => {
    const scene = new BlockoutScene(1);
    try {
      const rig = scene.scorpionRig;
      const before = rig.readTelemetry();
      expect(before.tick).toBe(0);
      expect(before.action).toBe('rest');
      expect(before.bodyYawRad).toBeCloseTo(Math.PI * 0.5, 5);

      // Simulate the legacy two-owner overwrite bug (teleporting bodyGroup directly to SCORPION_FIGHT_POS)
      rig.bodyGroup.position.set(SCORPION_FIGHT_POS[0], SCORPION_FIGHT_POS[1], SCORPION_FIGHT_POS[2]);
      const after = rig.readTelemetry();
      const jumpM = Math.hypot(
        after.bodyWorld[0] - before.bodyWorld[0],
        after.bodyWorld[2] - before.bodyWorld[2],
      );
      expect(jumpM).toBeCloseTo(Math.hypot(2.3, 4.6), 3); // 5.143 m single-tick jump
      expect(after.tick).toBe(0);
      expect(after.action).toBe('rest');
      expect(after.bodyYawRad).toBeCloseTo(Math.PI * 0.5, 5); // still sideways +X
    } finally {
      scene.dispose();
    }
  });

  it('positive: unseeded camp walk triggers continuous rest -> emerge -> aisle-facing -> hiss with one clock, no double-step, and inspection parity', () => {
    const sim = new WalkSimulation(1, LIVE.tickHz);
    const scene = new BlockoutScene(1);
    try {
      scene.syncFromMechanisms(sim.state.mechanisms);

      // 1. Unseeded progression from Area 1 Camp -> Area 6 Key Room -> Area 7 first dark gallery torch
      expect(walkLiveTo(sim, scene, 22.99, 54.95, 0.7)).toBe(true);
      expect(interactLive(sim, LIVE).action).toBe('pickup');
      expect(interactLive(sim, LIVE).action).toBe('pickup');
      expect(interactLive(sim, LIVE).action).toBe('pickup');
      expect(walkLiveTo(sim, scene, 24.36, 53.0, 0.9)).toBe(true);
      expect(interactLive(sim, LIVE).action).toBe('light_torch');

      for (const [wx, wz] of [[18, 46], [10, 36], [4.5, 28.5], [0, 22], [0, 10], [0, 1.8]] as const) {
        expect(walkLiveTo(sim, scene, wx, wz, 1.0)).toBe(true);
      }
      expect(interactLive(sim, LIVE).action).toBe('door_open');
      stepLiveTicks(sim, scene.colliders, LIVE, STILL, 481);
      scene.syncFromMechanisms(sim.state.mechanisms);

      for (const [wx, wz] of [[0, -2], [-1.1, -8], [-0.5, -18], [0, -28.5]] as const) {
        expect(walkLiveTo(sim, scene, wx, wz, 0.8)).toBe(true);
      }
      for (const m of PILLARS_MIRRORS) {
        const standX = m.centre[0] > 0 ? m.centre[0] - 0.8 : m.centre[0] + 0.8;
        expect(walkLiveTo(sim, scene, standX, m.centre[2], 0.5)).toBe(true);
        expect(interactLive(sim, LIVE).action).toBe('align_mirror');
        scene.syncFromMechanisms(sim.state.mechanisms);
      }
      stepLiveTicks(sim, scene.colliders, LIVE, STILL, 181);
      scene.syncFromMechanisms(sim.state.mechanisms);

      expect(walkLiveTo(sim, scene, 0, -55.0, 0.45)).toBe(true);
      expect(walkLiveTo(sim, scene, -1.75, -55.2, 0.45)).toBe(true);
      expect(interactLive(sim, LIVE).action).toBe('light_bridge_oil');
      expect(walkLiveTo(sim, scene, 1.8, -55.4, 0.45)).toBe(true);
      expect(interactLive(sim, LIVE).action).toBe('pull_bridge_chain');
      stepLiveTicks(sim, scene.colliders, LIVE, STILL, 361);
      scene.syncFromMechanisms(sim.state.mechanisms);

      expect(walkLiveTo(sim, scene, 0, -55.4, 0.2, true)).toBe(true);
      for (const [bladeIdx, waitZ] of [[0, -56.85], [1, -58.35], [2, -59.85], [3, -61.35]] as const) {
        expect(walkLiveTo(sim, scene, 0, waitZ, 0.12, true)).toBe(true);
        expect(waitForBladeClear(sim, scene, bladeIdx)).toBe(true);
        expect(walkLiveTo(sim, scene, 0, BRIDGE_BLADES[bladeIdx].z - 0.55, 0.12, true)).toBe(true);
      }
      expect(walkLiveTo(sim, scene, 0, -64.0, 0.25, true)).toBe(true);

      expect(walkLiveTo(sim, scene, 0, -66.8, 0.25, true)).toBe(true);
      expect(walkLiveTo(sim, scene, -0.5, -67.2, 0.25, true)).toBe(true);
      expect(interactLive(sim, LIVE).action).toBe('pickup');
      stepLiveTicks(sim, scene.colliders, LIVE, STILL, 65);
      scene.syncFromMechanisms(sim.state.mechanisms);
      expect(walkLiveTo(sim, scene, -1.9, -68.8, 0.25, true)).toBe(true);
      expect(interactLive(sim, LIVE).action).toBe('jam_gears');
      stepLiveTicks(sim, scene.colliders, LIVE, STILL, 181);
      scene.syncFromMechanisms(sim.state.mechanisms);
      expect(walkLiveTo(sim, scene, 0, -69.5, 0.25, true)).toBe(true);
      expect(walkLiveTo(sim, scene, 0, -71.0, 0.25, true)).toBe(true);

      // Light first dark gallery wall torch (left pillar 2, index 0)
      const torch0 = GALLERY_TORCHES[0];
      expect(walkLiveTo(sim, scene, -2.3, torch0.z, 0.2, true)).toBe(true);
      expect(turnLiveToFace(sim, scene, torch0.x, torch0.z)).toBe(true);
      expect(interactLive(sim, LIVE).action).toBe('light_gallery_torch');
      scene.syncFromMechanisms(sim.state.mechanisms);

      // 2. Walk to right pillar 7 (south of SCORPION_TRIGGER_Z) and verify scorpion is still at rest
      const rightPillar7 = GALLERY_TORCHES[13];
      expect(walkLiveTo(sim, scene, 2.3, SCORPION_TRIGGER_Z + 0.55, 0.15, true)).toBe(true);
      expect(sim.state.mechanisms.scorpionEmerged).toBe(false);
      expect(sim.state.mechanisms.scorpionEmergeTicks).toBe(0);
      const restTel = scene.scorpionRig.readTelemetry();
      expect(restTel.tick).toBe(0);
      expect(restTel.action).toBe('rest');
      expect(restTel.bodyYawRad).toBeCloseTo(Math.PI * 0.5, 5);

      // 3. Light right pillar 7 torch -> triggers emergence on next tick and advances continuously for 300 ticks
      expect(turnLiveToFace(sim, scene, rightPillar7.x, rightPillar7.z)).toBe(true);
      expect(interactLive(sim, LIVE).action).toBe('light_gallery_torch');

      let prevPos = restTel.bodyWorld;
      let maxSingleTickStepM = 0;
      let tick240Tel = restTel;
      for (let i = 1; i <= SCORPION_EMERGE_HISS_TICK + 60; i++) {
        stepLiveTicks(sim, scene.colliders, LIVE, STILL, 1);
        scene.syncFromMechanisms(sim.state.mechanisms);
        const tel = scene.scorpionRig.readTelemetry();
        expect(tel.tick).toBe(i);
        expect(sim.state.mechanisms.scorpionEmergeTicks).toBe(i);
        const stepM = Math.hypot(
          tel.bodyWorld[0] - prevPos[0],
          tel.bodyWorld[1] - prevPos[1],
          tel.bodyWorld[2] - prevPos[2],
        );
        if (stepM > maxSingleTickStepM) maxSingleTickStepM = stepM;
        prevPos = tel.bodyWorld;

        if (i === 1) {
          expect(tel.action).toBe('emerge');
          expect(stepM).toBeLessThan(0.05); // continuous start, NOT 5.143 m jump
        } else if (i === SCORPION_EMERGE_HISS_TICK) {
          tick240Tel = tel;
          expect(tel.action).toBe('emerge');
          expect(Math.hypot(tel.bodyWorld[0] - SCORPION_FIGHT_POS[0], tel.bodyWorld[2] - SCORPION_FIGHT_POS[2])).toBeLessThan(0.05);
          expect(Math.abs(tel.bodyYawRad)).toBeLessThan(0.25); // facing +Z aisle
        } else if (i === SCORPION_EMERGE_HISS_TICK + 1) {
          expect(tel.action).toBe('hiss');
        }
      }

      const finalLiveTel = scene.scorpionRig.readTelemetry();
      expect(maxSingleTickStepM).toBeLessThan(0.035);
      expect(finalLiveTel.tick).toBe(300);
      expect(finalLiveTel.action).toBe('hiss');
      expect(Math.abs(finalLiveTel.bodyYawRad)).toBeLessThan(0.25);

      // 4. No double-step: repeated syncFromMechanisms on the same simulation tick advances 0 extra ticks
      for (let extra = 0; extra < 5; extra++) {
        scene.syncFromMechanisms(sim.state.mechanisms);
      }
      const afterRepeatedSync = scene.scorpionRig.readTelemetry();
      expect(afterRepeatedSync.tick).toBe(300);
      expect(afterRepeatedSync.action).toBe('hiss');
      expect(afterRepeatedSync.bodyWorld).toEqual(finalLiveTel.bodyWorld);

      // 5. Inspection parity: same mechanism state transition produces bit-for-bit identical pose
      const inspectScene = new BlockoutScene(1);
      try {
        const inspectMech = createInitialMechanismState(1);
        inspectMech.scorpionEmerged = true;
        inspectMech.scorpionEmergeTicks = SCORPION_EMERGE_HISS_TICK + 60;
        inspectScene.syncFromMechanisms(inspectMech);
        const inspectTel = inspectScene.scorpionRig.readTelemetry();
        expect(inspectTel.tick).toBe(finalLiveTel.tick);
        expect(inspectTel.action).toBe(finalLiveTel.action);
        expect(inspectTel.bodyWorld).toEqual(finalLiveTel.bodyWorld);
        expect(inspectTel.bodyYawRad).toBe(finalLiveTel.bodyYawRad);
      } finally {
        inspectScene.dispose();
      }

      // 6. Documented open items (separate patch): strike, defeat, and setbacks remain unimplemented in live controls
      expect(walkLiveTo(sim, scene, 0, -96.0, 0.25, true)).toBe(true);
      expect(turnLiveToFace(sim, scene, SCORPION_FIGHT_POS[0], SCORPION_FIGHT_POS[2])).toBe(true);
      expect(interactLive(sim, LIVE).action).toBe('none');
      expect(sim.state.mechanisms.scorpionDefeated).toBe(false);
      expect(sim.state.danger.setBackCount).toBe(0);

      console.log(
        `AREA7_SCORPION_EMERGE_PROOF maxSingleTickStepM=${maxSingleTickStepM.toFixed(4)} ` +
          `tick240Pos=[${tick240Tel.bodyWorld.map((n) => n.toFixed(3)).join(',')}] tick240Yaw=${tick240Tel.bodyYawRad.toFixed(3)} ` +
          `tick300Action=${finalLiveTel.action} tick300Pos=[${finalLiveTel.bodyWorld.map((n) => n.toFixed(3)).join(',')}] ` +
          `repeatedSyncTick=${afterRepeatedSync.tick}`,
      );
    } finally {
      scene.dispose();
    }
  });
});
