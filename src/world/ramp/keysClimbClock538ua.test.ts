// Ruling 538ua (job 494we, part 1): the climb out by real desktop keys from a seeded escape state.
// A test takes the clock to seed a state (`sessionTestStart`); from then on the page steps no tick of its own
// (src/main.ts: the live loop returns while `clock.stepped`), so held keys move nothing. The capture interface's
// `sessionTestRelease` gives the clock back once no session is on: the page's own clock and real keys drive the walk
// from the seeded state. Capture use only: nothing in live play calls it.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { frameInterface } from '../../capture/interface';
import { FixedClock } from '../../core/clock';
import type { Engine } from '../../core/engine';

function seededPage(inSession = false) {
  const clock = new FixedClock({ tickHz: 60, physicsSubsteps: 1, captureFps: 60, maxCatchUpTicks: 4 });
  const engine = { clock, inSession, reset: () => {}, sessionReport: () => ({ presenting: inSession }) };
  return { clock, engine, api: frameInterface(engine as unknown as Engine) };
}

describe('Ruling 538ua: the clock a test took is given back for real keys', () => {
  it('after a seeded start the clock stays held: the page steps no tick, however long real time runs', () => {
    const { clock, api } = seededPage();
    api.sessionTestStart();
    expect(clock.stepped).toBe(true);
    expect(clock.followRealTime(1000)).toBe(0);
    expect(clock.followRealTime(6000)).toBe(0);
  });

  it('sessionTestRelease gives the clock back: the page steps by real time again', () => {
    const { clock, api } = seededPage();
    api.sessionTestStart();
    expect(api.sessionTestRelease()).toBe(true);
    expect(clock.stepped).toBe(false);
    expect(clock.followRealTime(1000)).toBe(0); // the first reading only sets the time to count from
    expect(clock.followRealTime(1050)).toBe(3); // 50 ms at 60 ticks a second
    expect(clock.followRealTime(6000)).toBe(4); // a long frame: at most maxCatchUpTicks, the rest dropped
  });

  it('refuses while a session is on (its frames step the held clock), and holds the clock still', () => {
    const { clock, api } = seededPage(true);
    api.sessionTestStart();
    expect(api.sessionTestRelease()).toBe(false);
    expect(clock.stepped).toBe(true);
  });

  it('does nothing when no test holds the clock', () => {
    const { clock, api } = seededPage();
    expect(api.sessionTestRelease()).toBe(false);
    expect(clock.stepped).toBe(false);
  });

  it('is never reached in live play: only the capture interface names it', () => {
    const names = (f: string) => readFileSync(f, 'utf8').includes('sessionTestRelease');
    expect(['src/main.ts', 'src/core/engine.ts'].filter(names)).toEqual([]);
    expect(names('src/capture/interface.ts')).toBe(true);
  });
});
