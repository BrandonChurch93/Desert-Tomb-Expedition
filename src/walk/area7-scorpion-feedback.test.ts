// Area 7 Giant Scorpion visual-feedback candidate telemetry test (simulation only).
//
// Evidence classification:
// - Deterministic source-level simulation telemetry ONLY (no browser, render, or media run).
// - Proves:
//   1. Continuous emergence (rest -> emerge -> hiss) is unchanged.
//   2. Misses (out of range, facing away) and repeated input during cooldown do NOT trigger 'flinch'.
//   3. Each valid non-lethal pry bar hit triggers ScorpionRig's existing 'flinch' action and advances
//      it for SCORPION_FLINCH_DURATION_TICKS (24 ticks) with measurable downward recoil / body deflection,
//      then returns cleanly to 'hiss'.
//   4. The final lethal hit triggers ScorpionRig's existing 'fall' action exactly once (no artificial
//      180-deg mesh flip), lowers the body smoothly onto the gallery floor, and keeps the creature down.
//   5. Walking past into Area 8 and returning to the fight spot with repeated interact presses keeps
//      the creature down in 'fall', does not re-trigger 'fall' or 'flinch', and grants no extra reward.

import { describe, expect, it, vi } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { BlockoutScene } from '../scenes/blockout';
import {
  SCORPION_EMERGE_HISS_TICK,
  SCORPION_FLINCH_DURATION_TICKS,
} from '../scenes/mechanisms';
import { floorHeightAt } from '../scenes/colliders';
import { WalkSimulation } from './simulation';
import { interactLive, liveNumbers, stepLiveTicks, type LiveMoveInput } from './live-step';
import { pickUpTool } from '../hands/tools';

const LIVE = liveNumbers(showcaseConfig);
const STILL: LiveMoveInput = { forward: 0, right: 0, turn: 0, run: false };

function placeWalker(sim: WalkSimulation, x: number, z: number): void {
  const w = sim.state.walker;
  w.x = x;
  w.z = z;
  w.y = floorHeightAt(x, z);
  w.eyeY = w.y + LIVE.eyeHeightM;
  sim.state.areaId = z <= -104.75 ? '8' : '7';
}

function faceTarget(sim: WalkSimulation, tx: number, tz: number): void {
  const w = sim.state.walker;
  w.yaw = Math.atan2(-(tx - w.x), -(tz - w.z));
}

describe('Area 7 Giant Scorpion visual-feedback candidate (flinch & fall telemetry, simulation only)', () => {
  it('plays existing flinch on valid hits, ignores misses/repeats, plays fall once on final hit, stays down, and gives no extra reward on return', () => {
    const sim = new WalkSimulation(1, LIVE.tickHz);
    const scene = new BlockoutScene(1);
    const setActionSpy = vi.spyOn(scene.scorpionRig, 'setAction');
    try {
      pickUpTool(sim.state.tools, 'prybar', 'main');
      placeWalker(sim, 0, -96.0);
      sim.state.mechanisms.galleryTorchesLit[13] = true;

      // 1. Continuous emergence unchanged: rest -> emerge -> hiss at SCORPION_EMERGE_HISS_TICK
      stepLiveTicks(sim, scene.colliders, LIVE, STILL, SCORPION_EMERGE_HISS_TICK + 10);
      scene.syncFromMechanisms(sim.state.mechanisms);
      const hissTel = scene.scorpionRig.readTelemetry();
      expect(hissTel.action).toBe('hiss');
      const hissY = hissTel.bodyWorld[1];

      // 2. Misses (out of range at z=-95.5, facing away at z=-96.0) MUST NOT flinch
      placeWalker(sim, 0, -95.5);
      faceTarget(sim, hissTel.bodyWorld[0], hissTel.bodyWorld[2]);
      expect(interactLive(sim, LIVE, undefined, scene.colliders).action).toBe('none');
      scene.syncFromMechanisms(sim.state.mechanisms);
      expect(scene.scorpionRig.readTelemetry().action).toBe('hiss');

      placeWalker(sim, 0, -96.0);
      faceTarget(sim, 0, -90.0); // facing +Z away
      expect(interactLive(sim, LIVE, undefined, scene.colliders).action).toBe('none');
      scene.syncFromMechanisms(sim.state.mechanisms);
      expect(scene.scorpionRig.readTelemetry().action).toBe('hiss');
      expect(setActionSpy.mock.calls.filter(([c]) => c.action === 'flinch')).toHaveLength(0);

      // 3. Valid non-lethal hit 1 -> advances existing 'flinch' for SCORPION_FLINCH_DURATION_TICKS (24 ticks)
      faceTarget(sim, hissTel.bodyWorld[0], hissTel.bodyWorld[2]);
      const hitsReq = sim.state.mechanisms.scorpionHitsRequired;
      expect(interactLive(sim, LIVE, undefined, scene.colliders).action).toBe('strike_scorpion');
      scene.syncFromMechanisms(sim.state.mechanisms);
      expect(scene.scorpionRig.readTelemetry().action).toBe('flinch');

      // Repeated input during cooldown MUST NOT re-trigger or extend flinch
      expect(interactLive(sim, LIVE, undefined, scene.colliders).action).toBe('strike_scorpion_cooldown');
      scene.syncFromMechanisms(sim.state.mechanisms);
      expect(setActionSpy.mock.calls.filter(([c]) => c.action === 'flinch')).toHaveLength(1);

      let flinchTicksObserved = 0;
      let minFlinchY = Infinity;
      for (let i = 0; i < SCORPION_FLINCH_DURATION_TICKS; i++) {
        stepLiveTicks(sim, scene.colliders, LIVE, STILL, 1);
        scene.syncFromMechanisms(sim.state.mechanisms);
        const t = scene.scorpionRig.readTelemetry();
        if (t.action === 'flinch') {
          flinchTicksObserved += 1;
          minFlinchY = Math.min(minFlinchY, t.bodyWorld[1]);
        }
        // Repeated input mid-flinch (at tick 5) does not re-trigger flinch
        if (i === 5) {
          expect(interactLive(sim, LIVE, undefined, scene.colliders).action).toBe('strike_scorpion_cooldown');
          scene.syncFromMechanisms(sim.state.mechanisms);
        }
      }
      expect(flinchTicksObserved).toBe(SCORPION_FLINCH_DURATION_TICKS);
      expect(minFlinchY).toBeLessThan(hissY - 0.08); // clear downward recoil dip during flinch
      expect(setActionSpy.mock.calls.filter(([c]) => c.action === 'flinch')).toHaveLength(1);

      // One tick after flinch duration ends, rig returns cleanly to 'hiss'
      stepLiveTicks(sim, scene.colliders, LIVE, STILL, 1);
      scene.syncFromMechanisms(sim.state.mechanisms);
      expect(scene.scorpionRig.readTelemetry().action).toBe('hiss');

      // Wait out remainder of 0.45 s swing cooldown (total 30 ticks since hit 1), land remaining non-lethal hits
      stepLiveTicks(sim, scene.colliders, LIVE, STILL, 5);
      scene.syncFromMechanisms(sim.state.mechanisms);
      for (let h = 2; h < hitsReq; h++) {
        expect(interactLive(sim, LIVE, undefined, scene.colliders).action).toBe('strike_scorpion');
        scene.syncFromMechanisms(sim.state.mechanisms);
        expect(scene.scorpionRig.readTelemetry().action).toBe('flinch');
        stepLiveTicks(sim, scene.colliders, LIVE, STILL, 30);
        scene.syncFromMechanisms(sim.state.mechanisms);
        expect(scene.scorpionRig.readTelemetry().action).toBe('hiss');
      }
      expect(setActionSpy.mock.calls.filter(([c]) => c.action === 'flinch')).toHaveLength(hitsReq - 1);

      // 4. Final lethal hit -> plays existing 'fall' ONCE, lowers body onto floor, stays down
      expect(interactLive(sim, LIVE, undefined, scene.colliders).action).toBe('defeat_scorpion');
      scene.syncFromMechanisms(sim.state.mechanisms);
      expect(scene.scorpionRig.readTelemetry().action).toBe('fall');
      expect(setActionSpy.mock.calls.filter(([c]) => c.action === 'fall')).toHaveLength(1);

      let fallTicksObserved = 0;
      for (let i = 0; i < 100; i++) {
        stepLiveTicks(sim, scene.colliders, LIVE, STILL, 1);
        scene.syncFromMechanisms(sim.state.mechanisms);
        if (scene.scorpionRig.readTelemetry().action === 'fall') fallTicksObserved += 1;
      }
      expect(fallTicksObserved).toBe(100);
      const fallenTel = scene.scorpionRig.readTelemetry();
      expect(fallenTel.action).toBe('fall');
      expect(fallenTel.bodyWorld[1]).toBeLessThan(hissY - 0.25); // lowered onto gallery floor

      // 5. Walk past into Area 8 and return to [0, -96.0]: stays down, no re-fall, no flinch, no extra reward
      placeWalker(sim, 0, -105.2);
      stepLiveTicks(sim, scene.colliders, LIVE, STILL, 30);
      scene.syncFromMechanisms(sim.state.mechanisms);
      placeWalker(sim, 0, -96.0);
      faceTarget(sim, fallenTel.bodyWorld[0], fallenTel.bodyWorld[2]);
      for (let r = 0; r < 3; r++) {
        expect(interactLive(sim, LIVE, undefined, scene.colliders).action).toBe('none');
        stepLiveTicks(sim, scene.colliders, LIVE, STILL, 10);
        scene.syncFromMechanisms(sim.state.mechanisms);
      }
      const afterReturnTel = scene.scorpionRig.readTelemetry();
      expect(afterReturnTel.action).toBe('fall');
      expect(afterReturnTel.bodyWorld[1]).toBeCloseTo(fallenTel.bodyWorld[1], 2);
      expect(sim.state.mechanisms.scorpionHitsTaken).toBe(hitsReq);
      expect(setActionSpy.mock.calls.filter(([c]) => c.action === 'fall')).toHaveLength(1);
      expect(setActionSpy.mock.calls.filter(([c]) => c.action === 'flinch')).toHaveLength(hitsReq - 1);

      console.log(
        `AREA7_SCORPION_FEEDBACK hissY=${hissY.toFixed(3)} minFlinchY=${minFlinchY.toFixed(3)} ` +
          `flinchTicks=${flinchTicksObserved} fallenY=${fallenTel.bodyWorld[1].toFixed(3)} ` +
          `afterReturnY=${afterReturnTel.bodyWorld[1].toFixed(3)} fallCalls=1 flinchCalls=${hitsReq - 1}`,
      );
    } finally {
      setActionSpy.mockRestore();
      scene.dispose();
    }
  });
});
