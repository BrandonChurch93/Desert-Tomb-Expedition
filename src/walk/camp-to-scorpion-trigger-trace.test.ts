// Unseeded camp-to-Area-7 scorpion encounter trigger & mechanism-to-rig failure trace.
// Preserves all existing Area 4/5/6/7 gallery-torch tests untouched and makes ZERO edits
// to the scorpion rig, route, camera, lights, sound, or settings.
//
// Evidence classification:
// - Source-level deterministic simulation ONLY (NOT browser or visible-pixel proof).
// - Continues from tick 0 at Area 1 Camp through Area 6 and Area 7's first dark wall torch
//   (left pillar 2, index 0) using ordinary controls (stepLiveTicks + interactLive +
//   BlockoutScene.syncFromMechanisms), then advances to the scorpion emergence boundary
//   (right pillar 7 torch index 13 / SCORPION_TRIGGER_Z = -94.85) and preserves the exact
//   live mechanism-to-rig failures vs the pre-stepped scorpion.test inspection.

import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { BlockoutScene } from '../scenes/blockout';
import { SCORPION_FIGHT_POS, SCORPION_REST_POS, SCORPION_TRIGGER_Z } from '../scenes/mechanisms';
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

describe('Area 7 scorpion encounter trigger & mechanism-to-rig failure trace (simulation only)', () => {
  it('traces where the scorpion triggers and fails under ordinary controls vs pre-stepped ScorpionRig inspection', () => {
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
      expect(sim.state.mechanisms.scorpionEmerged).toBe(false);

      // 2. Walk down Area 7 to right pillar 7 (z = -94.85 = SCORPION_TRIGGER_Z), stopping just before z = -94.85
      const rightPillar7 = GALLERY_TORCHES[13]; // right pillar 7: [+3.4, -1.5, -94.85]
      expect(rightPillar7.side).toBe('right');
      expect(rightPillar7.pillarNumber).toBe(7);
      expect(rightPillar7.z).toBe(SCORPION_TRIGGER_Z);

      expect(walkLiveTo(sim, scene, 2.3, SCORPION_TRIGGER_Z + 0.55, 0.15, true)).toBe(true);
      expect(sim.state.walker.z).toBeGreaterThan(SCORPION_TRIGGER_Z);
      expect(sim.state.mechanisms.scorpionEmerged).toBe(false);
      expect(sim.state.mechanisms.scorpionPosition).toEqual(SCORPION_REST_POS);
      const beforePos = scene.scorpionRig.bodyGroup.position.clone();
      expect([beforePos.x, beforePos.y, beforePos.z]).toEqual(SCORPION_REST_POS);

      // 3. Light right pillar 7 torch (index 13) with actual carried lit torch -> triggers scorpion on next tick
      expect(turnLiveToFace(sim, scene, rightPillar7.x, rightPillar7.z)).toBe(true);
      const litR7 = interactLive(sim, LIVE);
      expect(litR7.action).toBe('light_gallery_torch');
      expect(sim.state.mechanisms.galleryTorchesLit[13]).toBe(true);
      // Emergence hasn't fired yet until stepMechanisms runs on the next tick
      expect(sim.state.mechanisms.scorpionEmerged).toBe(false);

      // Single tick after lighting right pillar 7: scorpion emerges via 1-tick 5.143 m TELEPORT JUMP
      stepLiveTicks(sim, scene.colliders, LIVE, STILL, 1);
      scene.syncFromMechanisms(sim.state.mechanisms);
      const emergeTick = sim.state.tick;
      expect(sim.state.mechanisms.scorpionEmerged).toBe(true);
      expect(sim.state.mechanisms.scorpionPosition).toEqual(SCORPION_FIGHT_POS);

      const afterPos = scene.scorpionRig.bodyGroup.position.clone();
      const singleTickJumpM = beforePos.distanceTo(afterPos);
      expect(singleTickJumpM).toBeCloseTo(Math.hypot(2.3, 4.6), 4); // 5.143 m in 1 tick (NOT smooth advance)

      // FAILURE 1: ScorpionRig was NEVER given setAction('emerge') or step(); remains frozen in 'rest' facing +X
      const liveTel = scene.scorpionRig.readTelemetry();
      expect(liveTel.tick).toBe(0);
      expect(liveTel.action).toBe('rest');
      expect(liveTel.bodyYawRad).toBeCloseTo(Math.PI * 0.5, 5); // still facing +X sideways
      expect(liveTel.bodyWorld).toEqual(SCORPION_FIGHT_POS); // overwritten externally by syncFromMechanisms
      // Internal posX/posZ still at rest bay -> distanceToWalkerM reflects rest bay (~7.749 m), not fight pos (2.8 m)
      expect(liveTel.distanceToWalkerM).toBeCloseTo(Math.hypot(-2.3 - 0, -103.4 - -96.0), 3);

      // FAILURE 2: Ordinary interactLive() in front of emerged scorpion with carried prybar cannot fight it
      expect(walkLiveTo(sim, scene, 0, -96.0, 0.25, true)).toBe(true);
      expect(turnLiveToFace(sim, scene, SCORPION_FIGHT_POS[0], SCORPION_FIGHT_POS[2])).toBe(true);
      expect(sim.state.tools.inventory.prybar.location).toBe('rides_at');
      const fightAttempt = interactLive(sim, LIVE);
      expect(fightAttempt.action).toBe('none');
      expect(sim.state.mechanisms.scorpionHitsTaken).toBe(0);
      expect(sim.state.mechanisms.scorpionDefeated).toBe(false);
      // stateId never transitions to gallery_scorpion_fight under ordinary controls
      expect(sim.state.stateId).toBe('gallery_approaching');

      // FAILURE 3: Walking directly through SCORPION_FIGHT_POS ([0, -2.9, -98.8]) causes 0 collision & 0 setbacks
      expect(walkLiveTo(sim, scene, 0, -99.2, 0.25, true)).toBe(true);
      expect(sim.state.walker.z).toBeLessThanOrEqual(-98.95);
      expect(sim.state.danger.setBackCount).toBe(0);

      // Contrast with pre-stepped inspection (engine.ts:1645-1649): manual setAction + 300 rig.step() ticks
      const rig = scene.scorpionRig;
      rig.resetToRest();
      rig.setAction({ action: 'emerge', targetXZ: [SCORPION_FIGHT_POS[0], SCORPION_FIGHT_POS[2]] });
      for (let i = 0; i < 240; i++) rig.step();
      rig.setAction({ action: 'hiss' });
      for (let i = 0; i < 60; i++) rig.step();
      const preSteppedTel = rig.readTelemetry();
      expect(preSteppedTel.tick).toBe(300);
      expect(preSteppedTel.action).toBe('hiss');
      // Facing +Z toward walker (yaw ~ 0 rad) rather than +X (pi/2)
      expect(Math.abs(preSteppedTel.bodyYawRad)).toBeLessThan(0.25);

      console.log(
        `AREA7_SCORPION_TRACE emergeTick=${emergeTick} singleTickJumpM=${singleTickJumpM.toFixed(3)} ` +
          `liveRigTick=${liveTel.tick} liveRigAction=${liveTel.action} liveYawRad=${liveTel.bodyYawRad.toFixed(3)} ` +
          `fightAction=${fightAttempt.action} passThroughZ=${sim.state.walker.z.toFixed(3)} setBacks=${sim.state.danger.setBackCount} ` +
          `preSteppedTick=${preSteppedTel.tick} preSteppedAction=${preSteppedTel.action} preSteppedYawRad=${preSteppedTel.bodyYawRad.toFixed(3)}`,
      );
    } finally {
      scene.dispose();
    }
  });
});
