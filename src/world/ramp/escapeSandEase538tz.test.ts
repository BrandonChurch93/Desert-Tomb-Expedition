// Ruling 538tz (job 494we, part 2): the ramp's sand in the escape.
// WANTED and kept: while the walker stands still on the ramp the sand rises 0.085 m a second (a set-back at eye height).
// The FAULT: when the walker stepped out again the sand fell to the 0.45 m cap in one tick (about 0.5 m after 10 s).
// The rule: over the cap it eases down at 0.5 m a second to the 0.45 m floor, never more than 0.01 m in one tick.
// Node only, the page's own step code for the keys (`stepLiveTicks`). SEEDED: the kit's own route script is played to
// `escape_ramp_start` (the foot of the ramp in the escape); from there on every tick is the keys' step.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { WalkSimulation, buildFullRouteScript } from '../../walk/simulation';
import { liveNumbers, stepLiveTicks } from '../../walk/live-step';
import { buildLayoutColliders } from '../../scenes/colliders';
import { ESCAPE_ROOM_SAND_RISE_MPS } from '../../scenes/mechanisms';

const showcaseConfig = JSON.parse(readFileSync(process.cwd() + '/config/showcase.json', 'utf8'));
const nums = liveNumbers(showcaseConfig);
const HZ = nums.tickHz;
const CAP_M = 0.45;
const EASE_MPS = 0.5;
const MOST_A_TICK_M = 0.01;

/** SEEDED at the ramp's foot in the escape, then run by the keys up to the middle of the ramp (z -14). */
function onTheRamp() {
  const full = buildFullRouteScript({ includeTreasury: false, escapeRun: true });
  const idx = full.findIndex((c) => c.targetStateId === 'escape_ramp_start');
  expect(idx).toBeGreaterThan(0);
  const sim = new WalkSimulation(showcaseConfig.seed, HZ);
  const colliders = buildLayoutColliders();
  sim.runScript(full.slice(0, idx + 1));
  const s = sim.state;
  const out = (run = true) => {
    const yaw = Math.atan2(-(0 - s.walker.x), -(5 - s.walker.z));
    stepLiveTicks(sim, colliders, nums, { forward: 1, right: 0, turn: 0, run, yawDelta: yaw - s.walker.yaw }, 1);
  };
  const still = (ticks: number) => { for (let i = 0; i < ticks; i++) stepLiveTicks(sim, colliders, nums, { forward: 0, right: 0, turn: 0, run: false, yawDelta: 0 }, 1); };
  const sand = () => s.mechanisms.escapeSandLevelM.ramp;
  let guard = 0;
  while (s.walker.z < -14 && guard++ < 4000) out();
  expect(s.mechanisms.escapeActive).toBe(true);
  expect(s.walker.z).toBeGreaterThanOrEqual(-14);
  expect(s.walker.z).toBeLessThan(-13);
  return { s, out, still, sand };
}

describe('Ruling 538tz: the ramp sand eases down, it does not fall in one tick (SEEDED at the foot of the ramp)', () => {
  it('WANTED, kept: while the walker stands still the sand rises 0.085 m a second', () => {
    const w = onTheRamp();
    const a = w.sand();
    w.still(10 * HZ);
    expect(ESCAPE_ROOM_SAND_RISE_MPS.ramp).toBe(0.085);
    expect(w.sand() - a).toBeCloseTo(0.85, 6);
    expect(w.s.danger.setBackCount).toBe(0);
  });

  it('stand 10 s, step out for one tick: the sand drops at most 0.01 m in that tick', () => {
    const w = onTheRamp();
    w.still(10 * HZ);
    const before = w.sand();
    expect(before).toBeGreaterThan(0.9);
    w.out();
    const drop = before - w.sand();
    expect(drop, `the sand fell ${drop.toFixed(3)} m in one tick (from ${before.toFixed(3)} m)`).toBeLessThanOrEqual(MOST_A_TICK_M + 1e-9);
    expect(drop).toBeGreaterThan(0);
  });

  it('then eases down at 0.5 m a second to the 0.45 m floor, no tick more than 0.01 m, and stays there', () => {
    const w = onTheRamp();
    w.still(10 * HZ);
    const start = w.sand();
    let last = start; let most = 0; let ticks = 0;
    while (w.sand() > CAP_M && ticks < 10 * HZ) {
      w.out(); ticks += 1;
      most = Math.max(most, Math.abs(last - w.sand()));
      expect(w.sand()).toBeCloseTo(Math.max(CAP_M, start - (ticks * EASE_MPS) / HZ), 6);
      last = w.sand();
    }
    expect(most).toBeLessThanOrEqual(MOST_A_TICK_M + 1e-9);
    expect(ticks).toBe(Math.ceil(((start - CAP_M) / EASE_MPS) * HZ - 1e-6));
    expect(w.sand()).toBe(CAP_M);
    for (let i = 0; i < 30; i++) { w.out(); expect(w.sand()).toBe(CAP_M); }
    expect(w.s.walker.z).toBeLessThan(0); // still on the ramp: the ease was the ramp's own
    expect(w.s.danger.setBackCount).toBe(0);
  });

  it('standing again while it eases: the sand rises again from where it is, 0.085 m a second', () => {
    const w = onTheRamp();
    w.still(10 * HZ);
    for (let i = 0; i < 12; i++) w.out();
    const mid = w.sand();
    w.still(HZ);
    expect(w.sand() - mid).toBeCloseTo(0.085, 6);
  });

  it('a walker who never stops is never over the cap: the sand creeps up 0.02 m a second to 0.45 m and no further', () => {
    const w = onTheRamp();
    let last = w.sand();
    expect(last).toBeLessThan(CAP_M);
    let guard = 0;
    while (w.s.walker.z < -1 && guard++ < 4000) {
      w.out(false);
      expect(w.sand()).toBeLessThanOrEqual(CAP_M);
      expect(w.sand() - last).toBeLessThanOrEqual(0.02 / HZ + 1e-9);
      expect(w.sand()).toBeGreaterThanOrEqual(last);
      last = w.sand();
    }
    expect(w.s.walker.z).toBeGreaterThanOrEqual(-1);
    expect(w.s.danger.setBackCount).toBe(0);
  });

  it('WANTED, kept: a walker who stands until the sand is at eye height is set back to the foot of the ramp', () => {
    const w = onTheRamp();
    let secs = 0;
    while (w.s.danger.setBackCount === 0 && secs < 60) { w.still(HZ); secs += 1; }
    expect(w.s.danger.setBackCount).toBe(1);
    expect(w.s.danger.lastSetBack?.id).toBe('sb_escape_ramp');
    expect(secs).toBeGreaterThanOrEqual(17);
    expect(secs).toBeLessThanOrEqual(20);
  });
});
