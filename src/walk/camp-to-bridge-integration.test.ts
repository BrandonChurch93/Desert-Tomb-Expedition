// Single unbroken simulated walk from tick 0 at Area 1 Dig Camp through:
//   Area 1 Camp -> Area 2 Tomb Front -> Area 3 Entry Ramp -> Area 4 Hall of Pillars
//   -> Area 5 Blade Bridge near ledge (oil basin + pull chain + 6.0 s deck swing)
//   -> attempt past first moving blade (Bronze blade 1, z = -57.4) toward far ledge & return ledge.
//
// Strictly ordinary live controls: stepLiveTicks() + interactLive() + BlockoutScene.syncFromMechanisms().
// Zero teleports, zero seeded state, zero inventory imports, zero clock changes.
// NOTE: This is an instrumented source-level simulated walk (NOT a browser walk).

import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { BlockoutScene } from '../scenes/blockout';
import { fallsIntoBridgeShaft, onBridgeDeck, resolveHorizontalCollision } from '../scenes/colliders';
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
    scene.bridgeUnit.update(sim.state.tick / LIVE.tickHz);
  }
  return false;
}

describe('Integrated single unbroken simulated walk from camp (Area 4 + Area 5 oil/chain)', () => {
  it('reaches Area 5 near ledge, lights oil basin, deploys bridge, and records exact first block at Bronze blade 1', () => {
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

      // 5. Cross Area 4 far door onto Area 5 near ledge
      expect(walkLiveTo(sim, scene, 0, -55.0, 0.45)).toBe(true);
      expect(sim.state.areaId).toBe('5');

      // 5a. Walk to oil basin [-1.75, -55.2], light with carried lit torch
      expect(walkLiveTo(sim, scene, -1.75, -55.2, 0.45)).toBe(true);
      expect(interactLive(sim, LIVE).action).toBe('light_bridge_oil');
      expect(sim.state.mechanisms.bridgeOilBasinLit).toBe(true);
      expect(sim.state.mechanisms.bridgeFarBowlsLit).toBe(true);
      scene.syncFromMechanisms(sim.state.mechanisms);

      // 5b. Walk to pull chain [1.8, -55.4], pull chain, wait 361 ticks (6.0 s) for bridge deck to level
      expect(walkLiveTo(sim, scene, 1.8, -55.4, 0.45)).toBe(true);
      expect(interactLive(sim, LIVE).action).toBe('pull_bridge_chain');
      expect(sim.state.mechanisms.bridgeChainPulled).toBe(true);
      stepLiveTicks(sim, scene.colliders, LIVE, STILL, 361);
      scene.syncFromMechanisms(sim.state.mechanisms);
      scene.bridgeUnit.update(sim.state.tick / LIVE.tickHz);
      expect(sim.state.mechanisms.bridgeSwingProgress).toBe(1);
      expect(scene.bridgeUnit.breakableDeck.group.rotation.x).toBeCloseTo(0, 5);
      expect(onBridgeDeck(0, -57.0, 1)).toBe(true);
      expect(fallsIntoBridgeShaft(0, -57.0, 1)).toBe(false);

      // 5c. Line up at start of bridge [0, -55.8] and walk onto the deployed span toward Blade 1 (z = -57.4)
      expect(walkLiveTo(sim, scene, 0, -55.8, 0.35)).toBe(true);
      const blade1 = scene.bridgeUnit.blades[0];
      const blade1Collider = scene.colliders.find((c) => c.areaId === '5' && /^Bronze blade 1$/i.test(c.name))!;
      expect(blade1Collider).toBeDefined();

      // Advance in normal live ticks across a full Blade 1 swing cycle (~4.7 s = 285 ticks)
      // while trying to walk straight forward across Blade 1 toward the far ledge (z = -64.0).
      let maxBlade1LateralM = 0;
      for (let t = 0; t < 285; t++) {
        const w = sim.state.walker;
        const desiredYaw = Math.atan2(-w.x, -(-64.0 - w.z));
        const diff = normAngle(desiredYaw - w.yaw);
        const turn = Math.abs(diff) > 0.04 ? (diff < 0 ? 1 : -1) : 0;
        const forward = Math.abs(diff) < 0.35 ? 1 : 0;
        stepLiveTicks(sim, scene.colliders, LIVE, { forward, right: 0, turn, run: false }, 1);
        scene.syncFromMechanisms(sim.state.mechanisms);
        scene.bridgeUnit.update(sim.state.tick / LIVE.tickHz);
        const lateralM = Math.abs(Math.sin(blade1.getAngleRad()) * BRIDGE_BLADES[0].chainLength);
        if (lateralM > maxBlade1LateralM) maxBlade1LateralM = lateralM;
      }

      // Measure exact collision vs drawn state at Blade 1:
      // On main + Area 4 + Area 5 oil/chain (without Bridge R10 blade collider sync),
      // Bronze blade 1's static layout collider remains pinned at rest x = 0, z = -57.4,
      // blocking the walker on the span (~z = -57.04) even while the drawn blade swings >1.4 m clear,
      // so the far ledge (z = -64.0) and return crossing are blocked at Bronze blade 1.
      expect(maxBlade1LateralM).toBeGreaterThan(1.4);
      expect(blade1Collider.centre[0]).toBe(0);
      expect(blade1Collider.centre[2]).toBeCloseTo(-57.4, 3);
      const probe = resolveHorizontalCollision(
        0,
        sim.state.walker.y,
        -57.4,
        LIVE.bodyWidthM * 0.5,
        LIVE.eyeHeightM,
        scene.colliders,
      );
      expect(probe.collidedWith).toContain('Bronze blade 1');
      // Walker stepped onto the deployed bridge span (z < -56.0) with 0 setbacks, stopped at Blade 1's rest collider
      expect(sim.state.walker.z).toBeLessThan(-56.5);
      expect(sim.state.walker.z).toBeGreaterThan(-57.4);
      expect(sim.state.danger.setBackCount).toBe(0);

      // Log exact reached telemetry for reproducible audit
      console.log(
        `INTEGRATION_WALK_TELEMETRY tick=${sim.state.tick} elapsedS=${(sim.state.tick / LIVE.tickHz).toFixed(2)} ` +
          `pos=[${sim.state.walker.x.toFixed(3)},${sim.state.walker.y.toFixed(3)},${sim.state.walker.z.toFixed(3)}] ` +
          `area=${sim.state.areaId} stateId=${sim.state.stateId} setBacks=${sim.state.danger.setBackCount} ` +
          `blade1Collider=[${blade1Collider.centre.join(',')}] blade1AngleRad=${blade1.getAngleRad().toFixed(3)}`,
      );
    } finally {
      scene.dispose();
    }
  });
});
