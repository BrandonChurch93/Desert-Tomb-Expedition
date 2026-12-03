import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { FixedClock } from './clock';
import { Simulation, type Input } from '../walk/state';
import { readHall } from '../testscene/hall';
import { heavyArena, heavyInitial, heavyWalkInputs } from '../testscene/take';

const config = JSON.parse(readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8'));
const hall = readHall();
const inputs: Input[] = [...heavyWalkInputs(config, hall).inputs, { tick: 40, turn: 0.5 }, { tick: 95, turn: -1, run: true }, { tick: 130, move: [0.5, -1] }, { tick: 200, yaw: 0.3, pitch: -0.2 }];
const run = (groups: number[]) => {
  const sim = new Simulation(heavyInitial(config, hall, config.seed), heavyArena(config, hall));
  sim.addInputs(inputs);
  for (const g of groups) sim.step(g);
  return sim.snapshot();
};

describe('the fixed clock', () => {
  it('the same inputs give the same state at tick N, stepped one at a time or in groups', () => {
    const N = 420;
    const one = run(Array.from({ length: N }, () => 1));
    const groups = run([7, 1, 100, 33, 2, 150, 60, 67]);
    const whole = run([N]);
    expect(one.tick).toBe(N);
    expect(JSON.stringify(groups)).toBe(JSON.stringify(one));
    expect(JSON.stringify(whole)).toBe(JSON.stringify(one));
    expect(one.fires.filter((f) => f >= 0).length).toBeGreaterThan(8);
  });
  it('the state at every tick on the way is the same too', () => {
    const a = new Simulation(heavyInitial(config, hall, config.seed), heavyArena(config, hall)); a.addInputs(inputs);
    for (const n of [60, 61, 200, 201, 333]) { a.step(n - a.state.tick); expect(JSON.stringify(a.snapshot())).toBe(JSON.stringify(run([n]))); }
  });
  it('an input for a tick already past is refused', () => {
    const sim = new Simulation(heavyInitial(config, hall, config.seed), heavyArena(config, hall)); sim.step(10);
    expect(() => sim.addInputs([{ tick: 3, move: [1, 0] }])).toThrow(/tick 3/);
  });
  it('live: ticks follow real time in whole ticks, with the catch-up limit; no wait on the wall clock', () => {
    const c = new FixedClock(config.clock); const ms = 1000 / config.clock.tickHz;
    expect(c.followRealTime(1000)).toBe(0); // the first reading only sets the start
    expect(c.followRealTime(1000 + ms * 1.5)).toBe(1);
    expect(c.followRealTime(1000 + ms * 2.1)).toBe(1); // the half tick owed is kept
    expect(c.followRealTime(1000 + ms * 2.4)).toBe(0);
    expect(c.followRealTime(1000 + ms * 5.4)).toBe(3);
    expect(c.followRealTime(1000 + ms * 500)).toBe(config.clock.maxCatchUpTicks); // a long stall: the limit, the rest dropped
    expect(c.followRealTime(1000 + ms * 501.2)).toBe(1);
    expect(c.followRealTime(900)).toBe(0); // a clock that runs back steps nothing
  });
  it('tests and capture take the clock: it no longer follows real time', () => {
    const c = new FixedClock(config.clock); c.followRealTime(0); c.takeOver();
    expect(c.followRealTime(5000)).toBe(0);
    c.advance(12); expect(c.tick).toBe(12);
    c.release(); expect(c.followRealTime(6000)).toBe(0); expect(c.followRealTime(6000 + 1000 / config.clock.tickHz)).toBe(1);
  });
  it('capture: time is the frame index over clock.captureFps', () => {
    const c = new FixedClock(config.clock);
    expect(c.ticksPerFrame).toBe(config.clock.tickHz / config.clock.captureFps);
    expect(Number.isInteger(c.ticksPerFrame)).toBe(true);
    expect(c.tickOfFrame(0)).toBe(0); expect(c.tickOfFrame(90)).toBe(90 * c.ticksPerFrame);
    expect(c.secondsOfTick(c.tickOfFrame(90))).toBe(90 / config.clock.captureFps);
  });
});
