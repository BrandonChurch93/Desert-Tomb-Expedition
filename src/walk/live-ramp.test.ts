// The Entry Ramp in hand play (Ruling 538ly; src/walk/STATE-TABLE.md, area 3): the brazier, the three wall torches,
// the raised stone by foot and by pry bar, the dart set-back, and the small scorpions' flag.
// Unseeded unless a test's name says SEEDED: every walker starts at the camp's start state and is moved only by the
// live step (mouse look, the forward and side keys) and the take / use / let-go presses, as a person's input would.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { WalkSimulation } from './simulation';
import {
  dropHeldLive,
  interactLive,
  liveInteractionPrompts,
  liveNumbers,
  RAMP_DART_HINT_FADE_SECONDS,
  RAMP_DART_HINT_HOLD_SECONDS,
  RAMP_DART_SETBACK_HINT_CONTROLLER,
  RAMP_DART_SETBACK_HINT_DESKTOP,
  RAMP_DART_SETBACK_HINT_HAND,
  rampDartSetBackHintPrompts,
  stepLiveTicks,
} from './live-step';
import { buildLayoutColliders, type BoxCollider } from '../scenes/colliders';
import {
  RAMP_BRAZIER,
  RAMP_DARTS,
  RAMP_FIRE_LIGHT_REACH_M,
  RAMP_SMALL_CREATURE_LIGHT,
  RAMP_TRAP_PRYBAR_REACH_M,
  RAMP_TRAP_REARM_WAIT_S,
  RAMP_TRAP_STONE,
  RAMP_WALL_TORCHES,
  isOnRampTrapStone,
  rampDartPose,
} from '../world/ramp/spec';

const showcaseConfig = JSON.parse(readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8'));
const layout = JSON.parse(readFileSync(new URL('../../world/layout.json', import.meta.url), 'utf8'));
const nums = liveNumbers(showcaseConfig);

function start() {
  return { sim: new WalkSimulation(showcaseConfig.seed, nums.tickHz), colliders: buildLayoutColliders() };
}
type W = ReturnType<typeof start>;

/** The page's own collider switch for the tomb door slab and the escape-only solids (src/scenes/blockoutCore.ts). */
function sync(w: W): void {
  const m = w.sim.state.mechanisms;
  for (const c of w.colliders as BoxCollider[]) {
    if (c.escapeOnly) c.active = m.escapeActive;
    else if (c.areaId === '2' && (/^Door slab with the socket ring/i.test(c.name) || /^Socket ring on the door slab/i.test(c.name))) {
      c.active = m.tombDoorOpenProgress < 0.85;
    }
  }
}

function idle(w: W, seconds: number): void {
  for (let i = 0; i < Math.round(seconds * nums.tickHz); i++) {
    stepLiveTicks(w.sim, w.colliders, nums, { forward: 0, right: 0, turn: 0, run: false }, 1);
    sync(w);
  }
}

/** Mouse look toward the point and the forward key, a tick at a time; held up by a thing, the side keys, then on. */
function walkTo(w: W, tx: number, tz: number, run = false, maxSeconds = 200): boolean {
  const s = w.sim.state;
  const setBacks = s.danger.setBackCount;
  let best = Infinity, bestTick = s.tick, sidesteps = 0;
  for (let i = 0; i < maxSeconds * nums.tickHz; i++) {
    const dx = tx - s.walker.x, dz = tz - s.walker.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.12) return true;
    stepLiveTicks(w.sim, w.colliders, nums, { forward: 1, right: 0, turn: 0, run, yawDelta: Math.atan2(-dx, -dz) - s.walker.yaw }, 1);
    sync(w);
    if (s.danger.setBackCount !== setBacks) return false;
    if (d < best - 0.004) { best = d; bestTick = s.tick; }
    if (s.tick - bestTick > 0.5 * nums.tickHz) {
      if (sidesteps >= 8) return false;
      const side = sidesteps % 2 === 0 ? 1 : -1;
      const ticks = Math.round((0.7 + 0.5 * Math.floor(sidesteps / 2)) * nums.tickHz);
      for (let k = 0; k < ticks; k++) {
        stepLiveTicks(w.sim, w.colliders, nums, { forward: 0.25, right: side, turn: 0, run: false }, 1);
        sync(w);
      }
      sidesteps += 1; best = Infinity; bestTick = s.tick;
    }
  }
  return false;
}

const press = (w: W, by?: Parameters<typeof interactLive>[2]) => { const r = interactLive(w.sim, nums, by); sync(w); return r.action; };
const prompts = (w: W, inSession = false) => liveInteractionPrompts(w.sim.state, nums.eyeHeightM, inSession).map((p) => p.text);

/** From the camp's start by hand: the tools, the lamp, the canyon, the seal, the door down, three steps inside. */
function enterTomb(): W {
  const w = start();
  expect(walkTo(w, 22.987, 54.946, true)).toBe(true);
  expect([press(w), press(w), press(w)]).toEqual(['pickup', 'pickup', 'pickup']);
  expect(walkTo(w, 24.795, 52.949, true)).toBe(true);
  expect(press(w)).toBe('light_torch');
  for (const [x, z] of [[4.589, 28.553], [0, 22], [0, 10], [0, 7], [0, 1.1]]) expect(walkTo(w, x, z, true)).toBe(true);
  expect(press(w)).toBe('door_open');
  idle(w, 8.2);
  expect(walkTo(w, 0, -2.4)).toBe(true);
  expect(w.sim.state.areaId).toBe('3');
  expect(w.sim.state.danger.setBackCount).toBe(0);
  return w;
}

const BRAZIER_SPOT: [number, number] = [1.0, -4.961];
const STONE_EDGE: [number, number] = [0.45, -6.549];
const STONE: [number, number] = [RAMP_TRAP_STONE.centre[0], RAMP_TRAP_STONE.centre[2]];
const torchSpot = (i: number): [number, number] => {
  const t = RAMP_WALL_TORCHES[i]!;
  return [t.centre[0] > 0 ? t.centre[0] - 0.7 : t.centre[0] + 0.7, t.centre[2]];
};

describe('the entry ramp, by hand', () => {
  it('the places used are those of world/layout.json and of the state table', () => {
    const find = (o: unknown, name: string): { centre: number[]; size: number[] } | null => {
      if (!o || typeof o !== 'object') return null;
      const r = o as Record<string, unknown>;
      if (r.name === name && Array.isArray(r.centre)) return r as unknown as { centre: number[]; size: number[] };
      for (const v of Object.values(r)) { const f = find(v, name); if (f) return f; }
      return null;
    };
    const stone = find(layout, RAMP_TRAP_STONE.name)!;
    expect(stone.centre).toEqual([...RAMP_TRAP_STONE.centre]);
    expect(stone.size).toEqual([...RAMP_TRAP_STONE.size]);
    expect(isOnRampTrapStone(STONE[0], STONE[1])).toBe(true);
    // The left of the stone, where the state table sends the walker past it, is off the stone.
    expect(isOnRampTrapStone(-0.9, -7.789)).toBe(false);
    expect(isOnRampTrapStone(STONE_EDGE[0], STONE_EDGE[1])).toBe(false);
    expect(Math.hypot(STONE_EDGE[0] - STONE[0], STONE_EDGE[1] - STONE[1])).toBeLessThan(RAMP_TRAP_PRYBAR_REACH_M);
    expect(Math.hypot(BRAZIER_SPOT[0] - RAMP_BRAZIER.centre[0], BRAZIER_SPOT[1] - RAMP_BRAZIER.centre[2])).toBeLessThan(RAMP_FIRE_LIGHT_REACH_M);
  });

  it('the brazier: nothing from out of reach, one press with the lit torch beside it, once', () => {
    const w = enterTomb();
    const s = w.sim.state;
    expect(press(w)).toBe('none');
    expect(prompts(w)).toEqual([]);
    expect(walkTo(w, ...BRAZIER_SPOT)).toBe(true);
    expect(prompts(w)).toEqual(['E: Light brazier']);
    // in a headset session the prompt shows with no control named (Ruling 538lz, joined in 494kq)
    expect(prompts(w, true)).toEqual(['Light brazier']);
    expect(press(w)).toBe('light_ramp_brazier');
    expect(s.mechanisms.rampBrazierLit).toBe(true);
    expect(s.mechanisms.rampWallTorchesLit).toEqual([false, false, false]);
    expect(s.stateId).toBe('ramp_brazier_lit');
    expect(prompts(w)).toEqual([]);
    expect(press(w)).toBe('none');
    expect(s.danger.setBackCount).toBe(0);
  });

  it('the brazier, headset: the grip press and the use press both light it from beside it', () => {
    for (const useOnly of [false, true]) {
      const w = enterTomb();
      expect(walkTo(w, ...BRAZIER_SPOT)).toBe(true);
      const at: [number, number, number] = [RAMP_BRAZIER.firePoint[0], RAMP_BRAZIER.firePoint[1], RAMP_BRAZIER.firePoint[2]];
      expect(press(w, { hand: 'other', at, useOnly })).toBe('light_ramp_brazier');
      expect(w.sim.state.mechanisms.rampBrazierLit).toBe(true);
    }
  });

  it('the three wall torches: each lit by its own press at its own place, the others left dark', () => {
    const w = enterTomb();
    const m = w.sim.state.mechanisms;
    expect(walkTo(w, -0.9, -6.5)).toBe(true);
    expect(walkTo(w, -0.9, -9.2)).toBe(true);
    const seen: boolean[][] = [];
    for (let i = 0; i < 3; i++) {
      expect(walkTo(w, ...torchSpot(i))).toBe(true);
      const tc = RAMP_WALL_TORCHES[i].centre;
      w.sim.state.walker.yaw = Math.atan2(-(tc[0] - w.sim.state.walker.x), -(tc[2] - w.sim.state.walker.z));
      expect(prompts(w)).toEqual(['E: Light wall torch']);
      expect(press(w)).toBe('light_ramp_wall_torch');
      seen.push([...m.rampWallTorchesLit]);
      expect(press(w)).toBe('none');
    }
    expect(seen).toEqual([[true, false, false], [true, true, false], [true, true, true]]);
    expect(m.rampBrazierLit).toBe(false);
    expect(walkTo(w, 0, -27.6)).toBe(true);
    expect(walkTo(w, 0, -28.6, false, 10)).toBe(true);
    expect(w.sim.state.areaId).toBe('4');
    expect(w.sim.state.danger.setBackCount).toBe(0);
  });

  it('at the ramp\'s foot, the last wall torch and the hall\'s oil trough both in reach: two prompts, the wall torch on the first press, the trough on the second', () => {
    // The trough answers by distance alone, from the ramp's foot too (Ruling 538mm, joined in 494mc). The ramp's own
    // things come first on a press; the trough's prompt stays up beside them and the next press lights it.
    const w = enterTomb();
    const m = w.sim.state.mechanisms;
    expect(walkTo(w, -0.9, -6.5)).toBe(true);
    expect(walkTo(w, -0.9, -9.2)).toBe(true);
    expect(walkTo(w, -1.2, -27.0)).toBe(true);
    expect(w.sim.state.areaId).toBe('3');
    // Order 420 (F04): face the last wall torch so it is in view at the ramp's foot
    const lastTorch = RAMP_WALL_TORCHES[2]!;
    w.sim.state.walker.yaw = Math.atan2(-(lastTorch.centre[0] - w.sim.state.walker.x), -(lastTorch.centre[2] - w.sim.state.walker.z));
    expect(prompts(w)).toEqual(['E: Light wall torch', 'E: Light oil trough']);
    expect(press(w)).toBe('light_ramp_wall_torch');
    expect(m.rampWallTorchesLit).toEqual([false, false, true]);
    expect(m.pillarsOilLit).toBe(false);
    expect(prompts(w)).toEqual(['E: Light oil trough']);
    expect(press(w)).toBe('light_pillars_oil');
    expect(m.pillarsOilLit).toBe(true);
    expect(prompts(w)).toEqual([]);
    expect(press(w)).toBe('none');
    expect(w.sim.state.danger.setBackCount).toBe(0);
  });

  it('the raised stone by foot: the darts set the walker back to the top, the trap stands ready again, fires and tools stay', () => {
    const w = enterTomb();
    const s = w.sim.state;
    const m = s.mechanisms;
    expect(walkTo(w, ...BRAZIER_SPOT)).toBe(true);
    expect(press(w)).toBe('light_ramp_brazier');
    const toolsBefore = Object.values(s.tools.inventory).map((t) => `${t.id}:${t.location}`);
    expect(walkTo(w, ...STONE_EDGE)).toBe(true);
    expect(s.danger.setBackCount).toBe(0);

    expect(walkTo(w, ...STONE)).toBe(false);
    expect(s.danger.setBackCount).toBe(1);
    expect(s.danger.lastSetBack?.id).toBe('sb_ramp_dart');
    expect([s.walker.x, s.walker.y, s.walker.z]).toEqual([0, 0, 0]);
    expect(s.stateId).toBe('ramp_top');
    expect(s.danger.flashRemainingSeconds).toBeGreaterThan(0);
    expect(s.events.some((e) => e.type === 'setback' && e.cue === 'U03')).toBe(true);
    // The darts are in flight from this moment; the stone stays down for the wait.
    const firedAt = m.rampDartsFiredAtS;
    expect(m.dartStonePressed).toBe(true);
    expect(m.dartsFired).toBe(true);
    expect(firedAt).not.toBe(null);
    expect(m.rampTrapRearmAtS).toBeCloseTo(firedAt! + RAMP_TRAP_REARM_WAIT_S, 9);
    expect(m.rampBrazierLit).toBe(true);
    expect(Object.values(s.tools.inventory).map((t) => `${t.id}:${t.location}`)).toEqual(toolsBefore);
    expect(s.tools.inventory.torch.lit).toBe(true);

    idle(w, 1);
    expect(s.danger.flashRemainingSeconds).toBe(0);
    expect([s.walker.x, s.walker.z]).toEqual([0, 0]);
    expect(m.dartStonePressed).toBe(true);
    expect(m.rampDartsFiredAtS).toBe(firedAt);
    // Every dart has struck by now and is still drawn.
    for (const d of RAMP_DARTS) expect(rampDartPose(d, s.elapsedSeconds, firedAt).progress).toBe(1);

    idle(w, RAMP_TRAP_REARM_WAIT_S - 1 + 0.05);
    // Ready to trigger again: the stone is up, the darts are gone, no wait is left running.
    expect(m.dartStonePressed).toBe(false);
    expect(m.dartsFired).toBe(false);
    expect(m.rampDartsFiredAtS).toBe(null);
    expect(m.rampTrapRearmAtS).toBe(null);
    expect(s.danger.setBackCount).toBe(1);
    expect(walkTo(w, ...STONE_EDGE)).toBe(true);
    expect(walkTo(w, ...STONE)).toBe(false);
    expect(s.danger.setBackCount).toBe(2);
    expect(s.danger.lastSetBack?.id).toBe('sb_ramp_dart');
    expect(m.rampDartsFiredAtS).toBeGreaterThan(firedAt!);
  });

  it('straight back at a run after the darts: the trap is ready before the foot can reach the stone, and it fires again', () => {
    const w = enterTomb();
    const s = w.sim.state;
    const m = s.mechanisms;
    expect(walkTo(w, ...STONE_EDGE)).toBe(true);
    expect(walkTo(w, ...STONE)).toBe(false);
    expect(s.danger.setBackCount).toBe(1);
    const firedAt = m.rampDartsFiredAtS!;
    // No pause at the top: run straight down the stone's own line.
    expect(walkTo(w, ...STONE, true)).toBe(false);
    expect(s.danger.setBackCount).toBe(2);
    expect(m.rampDartsFiredAtS! - firedAt).toBeGreaterThan(RAMP_TRAP_REARM_WAIT_S);
    expect(m.dartStonePressed).toBe(true);
  });

  it('the raised stone passed on its left: no darts, no set-back, the stone still proud', () => {
    const w = enterTomb();
    const s = w.sim.state;
    expect(walkTo(w, -0.9, -6.5)).toBe(true);
    expect(walkTo(w, -0.9, -7.789)).toBe(true);
    expect(walkTo(w, -0.9, -9.2)).toBe(true);
    expect(s.danger.setBackCount).toBe(0);
    expect(s.mechanisms.dartStonePressed).toBe(false);
    expect(s.mechanisms.dartsFired).toBe(false);
  });

  it('the raised stone by pry bar: pressed from beside it, the darts are spent and the walker crosses it safely', () => {
    const w = enterTomb();
    const s = w.sim.state;
    const m = s.mechanisms;
    expect(walkTo(w, ...BRAZIER_SPOT)).toBe(true);
    expect(press(w)).toBe('light_ramp_brazier');
    expect(walkTo(w, ...STONE_EDGE)).toBe(true);
    expect(prompts(w)).toEqual(['E: Press stone with pry bar']);
    expect(press(w)).toBe('press_dart_stone_prybar');
    expect(m.dartStonePressed).toBe(true);
    expect(m.dartsFired).toBe(true);
    expect(s.danger.setBackCount).toBe(0);
    expect(prompts(w)).toEqual([]);
    expect(press(w)).toBe('none');
    // The darts fly at the press and no wait runs: pressed with the bar, the trap is spent for good.
    const firedAt = m.rampDartsFiredAtS;
    expect(firedAt).not.toBe(null);
    expect(m.rampTrapRearmAtS).toBe(null);

    expect(walkTo(w, ...STONE)).toBe(true);
    idle(w, 2);
    expect(isOnRampTrapStone(s.walker.x, s.walker.z)).toBe(true);
    expect(walkTo(w, 0.45, -9.2)).toBe(true);
    expect(s.danger.setBackCount).toBe(0);
    expect(m.dartStonePressed).toBe(true);
    idle(w, RAMP_TRAP_REARM_WAIT_S + 1);
    expect(m.dartStonePressed).toBe(true);
    expect(m.dartsFired).toBe(true);
    expect(m.rampDartsFiredAtS).toBe(firedAt);
  });

  it('with the pry bar and the torch let go far behind: no press of the stone, no fire lit, and the foot still fires the darts', () => {
    const w = enterTomb();
    const s = w.sim.state;
    // The let-go press puts down what is in a hand: the pry bar, then the torch, just inside the doorway.
    expect([dropHeldLive(w.sim, w.colliders, nums).detail, dropHeldLive(w.sim, w.colliders, nums).detail]).toEqual(['Dropped prybar', 'Dropped torch']);
    sync(w);
    expect([s.tools.inventory.prybar.location, s.tools.inventory.torch.location]).toEqual(['ground', 'ground']);
    expect(s.tools.inventory.torch.lit).toBe(true);
    expect(walkTo(w, ...STONE_EDGE)).toBe(true);
    expect(prompts(w)).toEqual([]);
    expect(press(w)).toBe('none');
    expect(s.mechanisms.dartStonePressed).toBe(false);
    expect(s.mechanisms.rampBrazierLit).toBe(false);
    expect(walkTo(w, ...STONE)).toBe(false);
    expect(s.danger.lastSetBack?.id).toBe('sb_ramp_dart');
  });

  it('the small scorpions: they sit until the lit torch comes within reach of them, then the flag is set, once', () => {
    const w = enterTomb();
    const s = w.sim.state;
    const m = s.mechanisms;
    expect(m.rampSmallCreaturesScattered).toBe(false);
    expect(walkTo(w, -0.9, -6.5)).toBe(true);
    expect(walkTo(w, -0.9, -8.4)).toBe(true);
    const [lx, lz] = RAMP_SMALL_CREATURE_LIGHT.centre;
    expect(Math.hypot(s.walker.x - lx, s.walker.z - lz)).toBeGreaterThan(RAMP_SMALL_CREATURE_LIGHT.reachM);
    expect(m.rampSmallCreaturesScattered).toBe(false);
    expect(walkTo(w, 0, -9.6)).toBe(true);
    expect(Math.hypot(s.walker.x - lx, s.walker.z - lz)).toBeLessThan(RAMP_SMALL_CREATURE_LIGHT.reachM);
    expect(m.rampSmallCreaturesScattered).toBe(true);
    // They do not come back: up the ramp again and the flag stands.
    expect(walkTo(w, -0.9, -8.4)).toBe(true);
    expect(walkTo(w, -0.9, -5.0)).toBe(true);
    expect(m.rampSmallCreaturesScattered).toBe(true);
  });

  it('SEEDED (the collapse begun, the walker put on the ramp): a foot on the stone in the escape fires nothing', () => {
    const w = start();
    const s = w.sim.state;
    s.mechanisms.escapeActive = true;
    s.mechanisms.tombDoorOpenProgress = 1;
    s.walker.x = 0.45; s.walker.z = -9.2; s.walker.y = -9.2 * 0.125;
    s.areaId = '3';
    sync(w);
    expect(walkTo(w, ...STONE, true, 20)).toBe(true);
    expect(isOnRampTrapStone(s.walker.x, s.walker.z)).toBe(true);
    expect(s.danger.lastSetBack?.id).not.toBe('sb_ramp_dart');
    expect(s.mechanisms.dartStonePressed).toBe(false);
    expect(press(w)).not.toBe('press_dart_stone_prybar');
    expect(prompts(w)).toEqual([]);
  });

  it('dart set-back hint: shows mode-specific wording (desktop, controllers, tracked hands) on sb_ramp_dart and fades out on its own', () => {
    const w = enterTomb();
    const s = w.sim.state;
    // Before stepping on the stone: no set-back hint in any mode.
    expect(rampDartSetBackHintPrompts(s, nums.eyeHeightM, false)).toEqual([]);
    expect(rampDartSetBackHintPrompts(s, nums.eyeHeightM, true, 'controller')).toEqual([]);
    expect(rampDartSetBackHintPrompts(s, nums.eyeHeightM, true, 'hand')).toEqual([]);

    // Step on the raised stone -> set back to ramp top; hint appears immediately at full opacity.
    expect(walkTo(w, ...STONE)).toBe(false);
    expect(s.danger.lastSetBack?.id).toBe('sb_ramp_dart');

    const desk = rampDartSetBackHintPrompts(s, nums.eyeHeightM, false);
    const ctrl = rampDartSetBackHintPrompts(s, nums.eyeHeightM, true, 'controller');
    const hand = rampDartSetBackHintPrompts(s, nums.eyeHeightM, true, 'hand');
    expect(desk).toHaveLength(1);
    expect(ctrl).toHaveLength(1);
    expect(hand).toHaveLength(1);
    expect(desk[0].text).toBe(RAMP_DART_SETBACK_HINT_DESKTOP);
    expect(ctrl[0].text).toBe(RAMP_DART_SETBACK_HINT_CONTROLLER);
    expect(hand[0].text).toBe(RAMP_DART_SETBACK_HINT_HAND);
    expect(desk[0].opacity).toBe(1);
    expect(ctrl[0].opacity).toBe(1);
    expect(hand[0].opacity).toBe(1);

    // Still at full opacity just before hold ends.
    idle(w, RAMP_DART_HINT_HOLD_SECONDS - 0.5);
    expect(rampDartSetBackHintPrompts(s, nums.eyeHeightM, false)[0].opacity).toBe(1);

    // Mid-fade: strictly between 0 and 1.
    idle(w, 0.5 + RAMP_DART_HINT_FADE_SECONDS * 0.5);
    const mid = rampDartSetBackHintPrompts(s, nums.eyeHeightM, false);
    expect(mid).toHaveLength(1);
    expect(mid[0].opacity).toBeGreaterThan(0);
    expect(mid[0].opacity).toBeLessThan(1);

    // Past hold + fade: gone by itself.
    idle(w, RAMP_DART_HINT_FADE_SECONDS * 0.6);
    expect(rampDartSetBackHintPrompts(s, nums.eyeHeightM, false)).toEqual([]);
    expect(rampDartSetBackHintPrompts(s, nums.eyeHeightM, true, 'controller')).toEqual([]);
    expect(rampDartSetBackHintPrompts(s, nums.eyeHeightM, true, 'hand')).toEqual([]);

    // Second set-back shows the hint again at full opacity.
    expect(walkTo(w, ...STONE)).toBe(false);
    expect(s.danger.setBackCount).toBe(2);
    expect(rampDartSetBackHintPrompts(s, nums.eyeHeightM, false)[0].opacity).toBe(1);
  });
});
