// Single unbroken simulated walk from tick 0 at Area 1 Dig Camp through:
//   Area 1 Camp -> Area 2 Tomb Front -> Area 3 Entry Ramp -> Area 4 Hall of Pillars
//   -> Area 5 Blade Bridge near ledge (oil basin + pull chain + 6.0 s deck swing)
//   -> deliberate contact/setback on swinging Blade 1 (sb_bridge_blade -> [0, -3.5, -55.0])
//   -> clean timed forward crossing past all 4 moving blades to far ledge (z <= -63.8)
//   -> clean timed return crossing past all 4 moving blades back to near ledge (z >= -55.2).
//
// Strictly ordinary live controls: stepLiveTicks() + interactLive() + BlockoutScene.syncFromMechanisms().
// Zero teleports, zero seeded state, zero inventory imports, zero clock changes.
// NOTE: This is an instrumented source-level simulated walk (NOT a browser walk).

import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { BlockoutScene } from '../scenes/blockout';
import { bridgeBladeWorldCentre, fallsIntoBridgeShaft, onBridgeDeck } from '../scenes/colliders';
import { WalkSimulation } from './simulation';
import { interactLive, liveNumbers, stepLiveTicks, type LiveMoveInput } from './live-step';
import { PILLARS_MIRRORS } from '../world/pillars/spec';
import { BRIDGE_BLADES } from '../world/bridge/spec';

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

function waitForBladeWindow(
  sim: WalkSimulation,
  scene: BlockoutScene,
  bladeIdx: number,
  wantClear: boolean,
  maxTicks = 600,
): boolean {
  let prevX = bridgeBladeWorldCentre(bladeIdx, sim.state.mechanisms.bladeAnglesRad[bladeIdx])[0];
  for (let t = 0; t < maxTicks; t++) {
    const [bx] = bridgeBladeWorldCentre(bladeIdx, sim.state.mechanisms.bladeAnglesRad[bladeIdx]);
    const movingAway = t > 0 && bx * (bx - prevX) >= 0;
    if (wantClear ? Math.abs(bx) > 1.25 && movingAway : Math.abs(bx) < 0.25) return true;
    prevX = bx;
    stepLiveTicks(sim, scene.colliders, LIVE, STILL, 1);
    scene.syncFromMechanisms(sim.state.mechanisms);
  }
  return false;
}

describe('Integrated single unbroken simulated walk from camp (Area 4 + Area 5 oil/chain + R10 moving blades)', () => {
  it('reaches Area 5 from unseeded camp, demonstrates deliberate Blade 1 setback, then crosses cleanly to far ledge and back to near ledge', () => {
    const sim = new WalkSimulation(1, LIVE.tickHz);
    const scene = new BlockoutScene(1);
    try {
      scene.syncFromMechanisms(sim.state.mechanisms);
      expect(sim.state.tick).toBe(0);
      expect(sim.state.areaId).toBe('1');

      // 1. Area 1 Camp: walk to open crate, pick up torch/disc/prybar, light torch at oil lamp
      expect(walkLiveTo(sim, scene, 22.99, 54.95, 0.7)).toBe(true);
      expect(interactLive(sim, LIVE).action).toBe('pickup');
      expect(interactLive(sim, LIVE).action).toBe('pickup');
      expect(interactLive(sim, LIVE).action).toBe('pickup');
      expect(walkLiveTo(sim, scene, 24.36, 53.0, 0.9)).toBe(true);
      expect(interactLive(sim, LIVE).action).toBe('light_torch');
      expect(sim.state.tools.inventory.torch.lit).toBe(true);

      // 2. Area 2 Canyon & Tomb Front: walk to door seal, open door, wait 481 ticks (8.0 s)
      for (const [wx, wz] of [[18, 46], [10, 36], [4.5, 28.5], [0, 22], [0, 10], [0, 1.8]] as const) {
        expect(walkLiveTo(sim, scene, wx, wz, 1.0)).toBe(true);
      }
      expect(interactLive(sim, LIVE).action).toBe('door_open');
      stepLiveTicks(sim, scene.colliders, LIVE, STILL, 481);
      scene.syncFromMechanisms(sim.state.mechanisms);
      expect(sim.state.mechanisms.tombDoorOpenProgress).toBe(1);
      expect(scene.frontUnit.entrySlab.position.y).toBeCloseTo(scene.refs.tombDoorBaseY - 3.2, 5);

      // 3. Area 3 Entry Ramp -> Area 4 Hall of Pillars
      for (const [wx, wz] of [[0, -2], [-1.1, -8], [-0.5, -18], [0, -28.5]] as const) {
        expect(walkLiveTo(sim, scene, wx, wz, 0.8)).toBe(true);
      }
      expect(sim.state.danger.setBackCount).toBe(0);

      // 4. Area 4 Hall of Pillars: align all 4 bronze mirrors in canonical order (0 -> 1 -> 2 -> 3)
      for (let i = 0; i < PILLARS_MIRRORS.length; i++) {
        const m = PILLARS_MIRRORS[i];
        const standX = m.centre[0] > 0 ? m.centre[0] - 0.8 : m.centre[0] + 0.8;
        expect(walkLiveTo(sim, scene, standX, m.centre[2], 0.5)).toBe(true);
        expect(interactLive(sim, LIVE).action).toBe('align_mirror');
        scene.syncFromMechanisms(sim.state.mechanisms);
      }
      expect(sim.state.mechanisms.sunBeamHitsSeal).toBe(true);
      stepLiveTicks(sim, scene.colliders, LIVE, STILL, 181);
      scene.syncFromMechanisms(sim.state.mechanisms);
      expect(sim.state.mechanisms.pillarsFarDoorOpenProgress).toBe(1);

      // 5. Cross Area 4 far door onto Area 5 near ledge, light oil basin, pull chain, wait 6.0 s
      expect(walkLiveTo(sim, scene, 0, -55.0, 0.45)).toBe(true);
      expect(sim.state.areaId).toBe('5');

      expect(walkLiveTo(sim, scene, -1.75, -55.2, 0.45)).toBe(true);
      expect(interactLive(sim, LIVE).action).toBe('light_bridge_oil');
      expect(sim.state.mechanisms.bridgeOilBasinLit).toBe(true);
      expect(sim.state.mechanisms.bridgeFarBowlsLit).toBe(true);
      scene.syncFromMechanisms(sim.state.mechanisms);

      expect(walkLiveTo(sim, scene, 1.8, -55.4, 0.45)).toBe(true);
      expect(interactLive(sim, LIVE).action).toBe('pull_bridge_chain');
      expect(sim.state.mechanisms.bridgeChainPulled).toBe(true);
      stepLiveTicks(sim, scene.colliders, LIVE, STILL, 361);
      scene.syncFromMechanisms(sim.state.mechanisms);
      expect(sim.state.mechanisms.bridgeSwingProgress).toBe(1);
      expect(scene.bridgeUnit.breakableDeck.group.rotation.x).toBeCloseTo(0, 5);
      expect(onBridgeDeck(0, -57.0, 1)).toBe(true);
      expect(fallsIntoBridgeShaft(0, -57.0, 1)).toBe(false);

      // 6. Deliberate contact/setback on Blade 1 (z = -57.4):
      //    Walk onto the span just before Blade 1, wait until Blade 1 sweeps across centre, step into it.
      expect(walkLiveTo(sim, scene, 0, -56.4, 0.25, false)).toBe(true);
      expect(sim.state.danger.setBackCount).toBe(0);
      expect(waitForBladeWindow(sim, scene, 0, false)).toBe(true);
      const beforeStrikeTick = sim.state.tick;
      for (let t = 0; t < 180 && sim.state.danger.setBackCount === 0; t++) {
        const w = sim.state.walker;
        const desiredYaw = Math.atan2(-w.x, -(-57.4 - w.z));
        const diff = normAngle(desiredYaw - w.yaw);
        const turn = Math.abs(diff) > 0.04 ? (diff < 0 ? 1 : -1) : 0;
        const forward = Math.abs(diff) < 0.35 ? 1 : 0;
        stepLiveTicks(sim, scene.colliders, LIVE, { forward, right: 0, turn, run: true }, 1);
        scene.syncFromMechanisms(sim.state.mechanisms);
      }
      expect(sim.state.danger.setBackCount).toBe(1);
      const strikeTick = sim.state.tick;
      expect(strikeTick).toBeGreaterThan(beforeStrikeTick);
      expect(sim.state.walker.x).toBeCloseTo(0, 3);
      expect(sim.state.walker.z).toBeCloseTo(-55.0, 3);
      // Persisted state after setback: oil basin & far bowls stay lit, bridge stays extended
      expect(sim.state.mechanisms.bridgeOilBasinLit).toBe(true);
      expect(sim.state.mechanisms.bridgeFarBowlsLit).toBe(true);
      expect(sim.state.mechanisms.bridgeChainPulled).toBe(true);
      expect(sim.state.mechanisms.bridgeSwingProgress).toBe(1);

      // 7. Clean timed forward crossing: near ledge -> past Blades 0, 1, 2, 3 -> far ledge (z <= -63.8)
      const forwardStops: readonly [number, number][] = [
        [0, -56.85], // before blade 0 (-57.4)
        [1, -58.35], // before blade 1 (-58.9)
        [2, -59.85], // before blade 2 (-60.4)
        [3, -61.35], // before blade 3 (-61.9)
      ];
      for (const [bladeIdx, waitZ] of forwardStops) {
        expect(walkLiveTo(sim, scene, 0, waitZ, 0.12, true)).toBe(true);
        expect(waitForBladeWindow(sim, scene, bladeIdx, true)).toBe(true);
        const clearZ = BRIDGE_BLADES[bladeIdx].z - 0.55;
        expect(walkLiveTo(sim, scene, 0, clearZ, 0.12, true)).toBe(true);
      }
      expect(walkLiveTo(sim, scene, 0, -64.0, 0.25, true)).toBe(true);
      expect(sim.state.walker.z).toBeLessThanOrEqual(-63.75);
      expect(sim.state.areaId).toBe('5');
      expect(sim.state.danger.setBackCount).toBe(1);
      const farLedgeTick = sim.state.tick;
      const farLedgeZ = sim.state.walker.z;

      // 8. Clean timed return crossing: far ledge -> past Blades 3, 2, 1, 0 -> near ledge (z >= -55.2)
      const returnStops: readonly [number, number][] = [
        [3, -62.45], // south of blade 3 (-61.9)
        [2, -60.95], // south of blade 2 (-60.4)
        [1, -59.45], // south of blade 1 (-58.9)
        [0, -57.95], // south of blade 0 (-57.4)
      ];
      for (const [bladeIdx, waitZ] of returnStops) {
        expect(walkLiveTo(sim, scene, 0, waitZ, 0.12, true)).toBe(true);
        expect(waitForBladeWindow(sim, scene, bladeIdx, true)).toBe(true);
        const clearZ = BRIDGE_BLADES[bladeIdx].z + 0.55;
        expect(walkLiveTo(sim, scene, 0, clearZ, 0.12, true)).toBe(true);
      }
      expect(walkLiveTo(sim, scene, 0, -55.0, 0.25, true)).toBe(true);
      expect(sim.state.walker.z).toBeGreaterThanOrEqual(-55.25);
      expect(sim.state.areaId).toBe('5');
      expect(sim.state.danger.setBackCount).toBe(1);

      console.log(
        `INTEGRATION_R10_WALK_TELEMETRY strikeTick=${strikeTick} farLedgeTick=${farLedgeTick} ` +
          `farLedgeZ=${farLedgeZ.toFixed(3)} returnTick=${sim.state.tick} ` +
          `returnPos=[${sim.state.walker.x.toFixed(3)},${sim.state.walker.y.toFixed(3)},${sim.state.walker.z.toFixed(3)}] ` +
          `setBacks=${sim.state.danger.setBackCount}`,
      );
    } finally {
      scene.dispose();
    }
  });
});
