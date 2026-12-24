import { describe, expect, it, vi } from 'vitest';
import config from '../../config/showcase.json';
import { BlockoutScene } from '../scenes/blockout';
import { SCORPION_FIGHT_POS } from '../scenes/mechanisms';
import { isScorpionWardedByTorch } from '../walk/desktopEncounter';
import { WalkSimulation, type WalkScriptCommand } from '../walk/simulation';
import { Engine } from './engine';

/**
 * Ruling 538xt / Job 494zu: the giant scorpion is stepped once for each game tick in every view. The route's own
 * walker (`Engine.stepBlockoutAutopilot`: the autopilot page, a capture frame, a film frame) makes the same
 * `stepScorpionTick` call for each tick as a session's frame and the keys views make. Without it (Job 494zk, row 2)
 * the route's scorpion stood still beside a lit torch: 0 m in 414 warded ticks.
 */
const HZ = config.clock.tickHz;
const TICK_M = 1.35 / HZ; // the rig's backing-away speed (src/creatures/scorpion.ts), one game tick

type Stepper = (ticks?: number) => void;
const stepAutopilot = (Engine.prototype as unknown as { stepBlockoutAutopilot: Stepper }).stepBlockoutAutopilot;

/** The walk at the gallery fight: scorpion out at its fight spot, the walker 2.8 m off, a lit torch in the other hand. */
function fightWalk(walkerZ = SCORPION_FIGHT_POS[2] + 2.8): WalkSimulation {
  const sim = new WalkSimulation(config.seed, HZ);
  const s = sim.state;
  s.areaId = '7';
  s.stateId = 'gallery_scorpion_fight';
  s.walker.x = 0; s.walker.y = -3.5; s.walker.z = walkerZ;
  s.tools.inventory.prybar.location = 'main_hand';
  s.tools.inventory.torch.location = 'other_hand';
  s.tools.inventory.torch.lit = true;
  s.mechanisms.scorpionEmerged = true;
  s.mechanisms.scorpionPosition = [...SCORPION_FIGHT_POS];
  return sim;
}

/** The parts of the engine that `stepBlockoutAutopilot` touches, around a real walk and a given scene. */
function engineLike(sim: WalkSimulation, blockout: unknown, queue: WalkScriptCommand[]) {
  const ticks = { advanced: 0 };
  return {
    ticks,
    walkSim: sim,
    blockout,
    config,
    clock: { advance: (n: number) => { ticks.advanced += n; } },
    autopilotQueue: queue,
    autopilotWaitTicks: 0,
    syncBlockoutVisuals: vi.fn(),
  };
}

describe('Ruling 538xt / Job 494zu: the route\'s walker steps the scorpion once for each game tick', () => {
  it('one stepScorpionTick call for each tick, in every kind of route step, with the ward read after the tick', () => {
    const sim = fightWalk(SCORPION_FIGHT_POS[2] + 3.8 + 2 * (config.walk.walkSpeedMps / HZ) - 0.001);
    const calls: Array<{ tick: number; warded: boolean; wardedNow: boolean }> = [];
    const blockout = {
      stepScorpionTick: vi.fn((m: unknown, warded: boolean) => {
        expect(m).toBe(sim.state.mechanisms);
        calls.push({ tick: sim.state.tick, warded, wardedNow: isScorpionWardedByTorch(sim.state) });
      }),
      isEscapeReady: () => true,
      ensureEscapeLoading: vi.fn(),
    };
    const queue: WalkScriptCommand[] = [
      { kind: 'move_to', to: [0, -3.5, SCORPION_FIGHT_POS[2] + 2.8] }, // 49 ticks of walking, the last one an arrival
      { kind: 'wait', seconds: 0.1 }, // 6 ticks
      { kind: 'action', action: 'strike_scorpion' }, // 1 tick
      { kind: 'stall_in_escape' }, // 1 tick (a step the route's walker only passes over)
    ]; // then 3 ticks with the route at its end
    const e = engineLike(sim, blockout, queue);
    const tick0 = sim.state.tick;
    stepAutopilot.call(e, 1);
    stepAutopilot.call(e, 1);
    stepAutopilot.call(e, 58);
    expect(queue.length).toBe(0);
    expect(e.ticks.advanced).toBe(60);
    expect(sim.state.tick).toBe(tick0 + 60);
    expect(blockout.stepScorpionTick).toHaveBeenCalledTimes(60);
    // once after each tick, in order, never two for one tick
    expect(calls.map((c) => c.tick)).toEqual(Array.from({ length: 60 }, (_, i) => tick0 + i + 1));
    // the ward is read anew after each tick: off while the torch is beyond 3.8 m, on from the tick that brings it in
    expect(calls.every((c) => c.warded === c.wardedNow)).toBe(true);
    expect(calls[0].warded).toBe(false);
    expect(calls[1].warded).toBe(true);
    expect(sim.state.mechanisms.scorpionHitsTaken).toBe(1);
    expect(e.syncBlockoutVisuals).toHaveBeenCalledTimes(3);
  });

  it('beside a lit torch the route\'s scorpion backs away at 1.35 m per game second, the same in 1 call of 12 ticks and in 12 calls of 1', () => {
    const run = (calls: number, ticksPerCall: number): number[] => {
      const sim = fightWalk();
      const scene = new BlockoutScene(1);
      try {
        const m = sim.state.mechanisms;
        const e = engineLike(sim, scene, [{ kind: 'wait', seconds: 5 }]);
        e.syncBlockoutVisuals = vi.fn(() => scene.syncFromMechanisms(m, [], false, isScorpionWardedByTorch(sim.state)));
        e.syncBlockoutVisuals();
        for (let i = 0; i < 20; i++) stepAutopilot.call(e, 1); // the rig eases into its walk
        const z0 = m.scorpionPosition[2];
        for (let c = 0; c < calls; c++) stepAutopilot.call(e, ticksPerCall);
        expect(isScorpionWardedByTorch(sim.state)).toBe(true);
        expect(m.scorpionDefeated).toBe(false);
        return [z0, m.scorpionPosition[2]];
      } finally {
        scene.dispose();
      }
    };
    const [a0, a1] = run(12, 1);
    const [b0, b1] = run(1, 12);
    expect(a0).toBeLessThan(SCORPION_FIGHT_POS[2] - 0.2); // it had moved off its spot by the 20th tick
    expect(a0 - a1).toBeCloseTo(12 * TICK_M, 6); // 0.27 m in 12 ticks = 1.35 m per game second
    expect([b0, b1]).toEqual([a0, a1]);
  });
});
