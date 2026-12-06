// Area 7 Giant Scorpion ordinary desktop encounter test (simulation only, independent of inspection camera).
//
// Evidence classification:
// - Deterministic source-level simulation ONLY (NOT browser or visible-pixel proof).
// - Test 1 (Negative + Positive Control in one unbroken unseeded camp walk):
//   * Negative control: walker ignores the emerged scorpion and tries to walk past it ->
//     sb_gallery_scorpion triggers, sets walker back to gallery_entry [0, -3.5, -70.2], resets
//     scorpion whole in dark end bay (hits cleared, rig back at 'rest'), keeps lit gallery torches
//     lit, and does NOT prematurely re-emerge until walker next crosses z <= -94.85.
//   * Positive control: walker returns down Area 7 past z <= -94.85 -> scorpion re-emerges ->
//     out-of-range & facing-away return 'none' -> carried pry bar at permitted range [0, -96.0]
//     strikes scorpionHitsRequired times (3 or 4 seeded) -> defeats scorpion -> repeated interact
//     after defeat returns 'none' with no repeated awards -> walker gets through once past
//     SCORPION_FIGHT_POS to the Burial Chamber threshold (z <= -104.5, areaId === '8') with 0
//     further setbacks.
// - Test 2 (Explicitly seeded missing-prybar gate): verifies strike_scorpion_blocked when prybar is missing.

import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { BlockoutScene } from '../scenes/blockout';
import {
  SCORPION_EMERGE_HISS_TICK,
  SCORPION_FIGHT_POS,
  SCORPION_REST_POS,
  SCORPION_TRIGGER_Z,
} from '../scenes/mechanisms';
import { bridgeBladeWorldCentre, floorHeightAt } from '../scenes/colliders';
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

describe('Area 7 Giant Scorpion ordinary desktop encounter (simulation only)', () => {
  it('enforces setback/reset when ignored (negative control), then prybar defeat, getting through once, and no repeated awards (positive control)', () => {
    const sim = new WalkSimulation(1, LIVE.tickHz);
    const scene = new BlockoutScene(1);
    try {
      scene.syncFromMechanisms(sim.state.mechanisms);

      // 1. Unseeded progression from Area 1 Camp -> Area 6 Key Room -> Area 7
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

      // Light left pillar 2 (index 0) and right pillar 7 (index 13) -> scorpion emerges
      const torch0 = GALLERY_TORCHES[0];
      expect(walkLiveTo(sim, scene, -2.3, torch0.z, 0.2, true)).toBe(true);
      expect(turnLiveToFace(sim, scene, torch0.x, torch0.z)).toBe(true);
      expect(interactLive(sim, LIVE).action).toBe('light_gallery_torch');

      const rightPillar7 = GALLERY_TORCHES[13];
      expect(walkLiveTo(sim, scene, 2.3, SCORPION_TRIGGER_Z + 0.55, 0.15, true)).toBe(true);
      expect(turnLiveToFace(sim, scene, rightPillar7.x, rightPillar7.z)).toBe(true);
      expect(interactLive(sim, LIVE).action).toBe('light_gallery_torch');

      // Let scorpion finish emerging to SCORPION_FIGHT_POS ([0, -2.88, -98.81])
      stepLiveTicks(sim, scene.colliders, LIVE, STILL, SCORPION_EMERGE_HISS_TICK + 10);
      scene.syncFromMechanisms(sim.state.mechanisms);
      expect(sim.state.mechanisms.scorpionEmerged).toBe(true);

      // Land 1 partial prybar hit at permitted range [0, -96.0] to verify setback clears prior hits
      expect(walkLiveTo(sim, scene, 0, -96.0, 0.2, true)).toBe(true);
      expect(turnLiveToFace(sim, scene, SCORPION_FIGHT_POS[0], SCORPION_FIGHT_POS[2])).toBe(true);
      expect(interactLive(sim, LIVE).action).toBe('strike_scorpion');
      expect(sim.state.mechanisms.scorpionHitsTaken).toBe(1);

      // 2. NEGATIVE CONTROL: walker ignores the undefeated creature and walks straight toward/past it
      for (let t = 0; t < 300 && sim.state.danger.setBackCount === 0; t++) {
        stepLiveTicks(sim, scene.colliders, LIVE, { forward: 1, right: 0, turn: 0, run: true }, 1);
        scene.syncFromMechanisms(sim.state.mechanisms);
      }
      expect(sim.state.danger.setBackCount).toBe(1);
      expect(sim.state.danger.lastSetBack?.id).toBe('sb_gallery_scorpion');
      expect(sim.state.stateId).toBe('gallery_entry');
      expect(sim.state.walker.x).toBeCloseTo(0, 3);
      expect(sim.state.walker.z).toBeCloseTo(-70.2, 3);
      // Scorpion reset whole in dark end bay, prior hits cleared, lit torches stay lit
      expect(sim.state.mechanisms.scorpionEmerged).toBe(false);
      expect(sim.state.mechanisms.scorpionEmergeTicks).toBe(0);
      expect(sim.state.mechanisms.scorpionHitsTaken).toBe(0);
      expect(sim.state.mechanisms.scorpionDefeated).toBe(false);
      expect(sim.state.mechanisms.galleryTorchesLit[0]).toBe(true);
      expect(sim.state.mechanisms.galleryTorchesLit[13]).toBe(true);
      expect(scene.scorpionRig.readTelemetry().action).toBe('rest');
      expect(scene.scorpionRig.readTelemetry().tick).toBe(0);

      // Wait 30 ticks at gallery_entry (-70.2): scorpion must NOT prematurely re-emerge while walker is far away
      stepLiveTicks(sim, scene.colliders, LIVE, STILL, 30);
      scene.syncFromMechanisms(sim.state.mechanisms);
      expect(sim.state.mechanisms.scorpionEmerged).toBe(false);
      const setBackTick = sim.state.tick;

      // 3. POSITIVE CONTROL: walk back down Area 7 (clearing central aisle rubble at z ~ -84.5) past z <= -94.85 -> scorpion re-emerges
      expect(walkLiveTo(sim, scene, 1.5, -85.0, 0.25, true)).toBe(true);
      expect(walkLiveTo(sim, scene, 0, -95.1, 0.15, true)).toBe(true);
      expect(sim.state.mechanisms.scorpionEmerged).toBe(true);
      stepLiveTicks(sim, scene.colliders, LIVE, STILL, SCORPION_EMERGE_HISS_TICK + 10);
      scene.syncFromMechanisms(sim.state.mechanisms);

      // Out-of-range check at z = -94.5 (dist ~4.3 m > 3.2 m) -> returns 'none'
      expect(walkLiveTo(sim, scene, 0, -94.5, 0.15, true)).toBe(true);
      expect(turnLiveToFace(sim, scene, SCORPION_FIGHT_POS[0], SCORPION_FIGHT_POS[2])).toBe(true);
      expect(interactLive(sim, LIVE).action).toBe('none');

      // Facing-away check at permitted range [0, -96.0] -> returns 'none'
      expect(walkLiveTo(sim, scene, 0, -96.0, 0.15, true)).toBe(true);
      expect(turnLiveToFace(sim, scene, 0, -90.0)).toBe(true);
      expect(interactLive(sim, LIVE).action).toBe('none');

      // Face scorpion at permitted range [0, -96.0] with carried prybar -> strike until defeated (3 or 4 seeded)
      expect(turnLiveToFace(sim, scene, SCORPION_FIGHT_POS[0], SCORPION_FIGHT_POS[2])).toBe(true);
      const hitsRequired = sim.state.mechanisms.scorpionHitsRequired;
      expect(hitsRequired === 3 || hitsRequired === 4).toBe(true);
      for (let h = 1; h < hitsRequired; h++) {
        const res = interactLive(sim, LIVE, undefined, scene.colliders);
        expect(res.action).toBe('strike_scorpion');
        expect(sim.state.mechanisms.scorpionHitsTaken).toBe(h);
        expect(sim.state.mechanisms.scorpionDefeated).toBe(false);
        expect(sim.state.stateId).toBe('gallery_scorpion_fight');
        stepLiveTicks(sim, scene.colliders, LIVE, STILL, 30);
        scene.syncFromMechanisms(sim.state.mechanisms);
      }
      const killRes = interactLive(sim, LIVE, undefined, scene.colliders);
      expect(killRes.action).toBe('defeat_scorpion');
      expect(sim.state.mechanisms.scorpionHitsTaken).toBe(hitsRequired);
      expect(sim.state.mechanisms.scorpionDefeated).toBe(true);
      expect(sim.state.stateId).toBe('gallery_scorpion_defeated');
      scene.syncFromMechanisms(sim.state.mechanisms);
      const defeatTick = sim.state.tick;

      // 4. NO REPEATED AWARDS AFTER DEFEAT: pressing interact again returns 'none' and never increments hits
      for (let extra = 0; extra < 3; extra++) {
        expect(interactLive(sim, LIVE).action).toBe('none');
      }
      expect(sim.state.mechanisms.scorpionHitsTaken).toBe(hitsRequired);
      expect(sim.state.mechanisms.scorpionDefeated).toBe(true);

      // 5. GETTING THROUGH ONCE: walk cleanly past SCORPION_FIGHT_POS (-98.8) into Area 8 (z <= -104.75)
      expect(walkLiveTo(sim, scene, 0, -103.5, 0.25, true)).toBe(true);
      expect(walkLiveTo(sim, scene, 0, -105.2, 0.25, true)).toBe(true);
      expect(sim.state.walker.z).toBeLessThanOrEqual(-104.75);
      expect(sim.state.areaId).toBe('8');
      expect(sim.state.danger.setBackCount).toBe(1); // 0 additional setbacks after defeat

      console.log(
        `AREA7_SCORPION_ENCOUNTER setBackTick=${setBackTick} defeatTick=${defeatTick} ` +
          `hits=${hitsRequired}/${hitsRequired} burialEntryZ=${sim.state.walker.z.toFixed(3)} ` +
          `area=${sim.state.areaId} totalSetBacks=${sim.state.danger.setBackCount}`,
      );
    } finally {
      scene.dispose();
    }
  });

  it('blocks striking the emerged scorpion when prybar is missing (explicitly seeded pose)', () => {
    const sim = new WalkSimulation(1, LIVE.tickHz);
    const scene = new BlockoutScene(1);
    try {
      sim.state.walker.x = 0;
      sim.state.walker.z = -96.0;
      sim.state.walker.y = floorHeightAt(0, -96.0);
      sim.state.walker.yaw = 0; // facing -z toward SCORPION_FIGHT_POS
      sim.state.areaId = '7';
      sim.state.mechanisms.scorpionEmerged = true;
      sim.state.mechanisms.scorpionEmergeTicks = SCORPION_EMERGE_HISS_TICK + 10;
      scene.syncFromMechanisms(sim.state.mechanisms);

      // Prybar is still at camp_crate -> strike_scorpion_blocked
      expect(interactLive(sim, LIVE).action).toBe('strike_scorpion_blocked');
      expect(sim.state.mechanisms.scorpionHitsTaken).toBe(0);
      expect(sim.state.mechanisms.scorpionDefeated).toBe(false);
      expect(sim.state.mechanisms.scorpionPosition[0]).toBeCloseTo(SCORPION_FIGHT_POS[0], 1);
      expect(SCORPION_REST_POS[2]).toBe(-103.4);
    } finally {
      scene.dispose();
    }
  });
});
