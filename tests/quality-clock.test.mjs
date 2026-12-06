// The quality clock (kit/05-ARCHITECTURE.md, Tests: "a tick after a restart adds no time; hours
// added are logged"; kit/shared/quality-bar.md, rules 7 to 9), shown on tools/lib/clock-core.mjs.
//
// No test waits on wall time: every moment is a number the test gives to `tick`, and
// tools/clock.mjs is never run, so kit/CLOCK.json is never ticked. Every number of the kit is
// read from config/showcase.json; the lengths of time the tests step are worked out from it.

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { tick, report, formatQualityHours, normalise, maxGapSeconds, limitHours } from '../tools/lib/clock-core.mjs';

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');
const config = JSON.parse(read('config/showcase.json'));

const HOUR = 3600;
const MAX_GAP = maxGapSeconds(config);   // the longest gap between two ticks that is still one running task
const STEP = MAX_GAP / 2;                // a gap that counts
const T0 = Date.parse('2026-12-03T00:00:00.000Z'); // a moment of the test's own; not read from any clock
const BOOT_A = 'boot-a';
const BOOT_B = 'boot-b';
const WORDS = 'Brandon, Dec 9, 2026, 9:00 AM MT: "Keep working on quality, six more hours."';

/** A clock that has been ticked once at T0 on BOOT_A, in a phase, with the given switches. */
function started(opts = {}) {
  return tick({}, config, T0, BOOT_A, { phase: 4, ...opts }).clock;
}
/** Steps a clock through `seconds`, in gaps that each count, on one start of the machine. */
function run(clock, from, seconds, bootId = BOOT_A) {
  let c = clock; let now = from; let left = seconds; let quality = 0; let build = 0;
  while (left > 0) {
    const gap = Math.min(STEP, left);
    now += gap * 1000; left -= gap;
    const r = tick(c, config, now, bootId);
    c = r.clock; quality += r.added.qualitySeconds; build += r.added.buildSeconds;
  }
  return { clock: c, now, quality, build };
}
const logText = (clock) => clock.log.map((e) => e.text).join('\n');

describe('the quality clock: a tick after a restart adds no time', () => {
  it('counts the gap between two ticks on the same start of the machine', () => {
    const a = started({ quality: 'on' });
    const r = tick(a, config, T0 + STEP * 1000, BOOT_A);
    expect(r.added.qualitySeconds).toBe(STEP);
    expect(r.added.buildSeconds).toBe(STEP);
    expect(r.clock.quality.usedHours).toBeCloseTo(STEP / HOUR, 12);
  });

  it('adds nothing when the machine was started again since the last tick, and says why in the log', () => {
    const a = started({ quality: 'on' });
    const before = run(a, T0, STEP).clock;
    const r = tick(before, config, T0 + 2 * STEP * 1000, BOOT_B);
    expect(r.added.qualitySeconds).toBe(0);
    expect(r.added.buildSeconds).toBe(0);
    expect(r.added.why).toMatch(/restart/);
    expect(r.clock.quality.usedHours).toBe(before.quality.usedHours);
    expect(r.clock.build.hoursByPhase).toEqual(before.build.hoursByPhase);
    expect(r.clock.log.at(-1).text).toMatch(/^Tick added no time: .*started again/);
    expect(r.clock.bootId).toBe(BOOT_B);
  });

  it('adds nothing after a restart however short the gap was', () => {
    const a = started({ quality: 'on' });
    const r = tick(a, config, T0 + 1000, BOOT_B);
    expect(r.added.qualitySeconds).toBe(0);
    expect(r.clock.quality.usedHours).toBe(0);
  });

  it('counts again from the tick after the restart, on the new start of the machine', () => {
    const a = started({ quality: 'on' });
    const restarted = tick(a, config, T0 + STEP * 1000, BOOT_B).clock;
    const r = tick(restarted, config, T0 + 2 * STEP * 1000, BOOT_B);
    expect(r.added.qualitySeconds).toBe(STEP);
    expect(r.clock.quality.usedHours).toBeCloseTo(STEP / HOUR, 12);
  });

  it('keeps the state across a restart: the clock still runs, and nothing it held is lost', () => {
    const a = started({ quality: 'on' });
    const used = run(a, T0, 3 * STEP);
    const r = tick(used.clock, config, used.now + STEP * 1000, BOOT_B);
    expect(r.clock.quality.running).toBe(true);
    expect(r.clock.quality.startedAt).toBe(a.quality.startedAt);
    expect(r.clock.phase).toBe(4);
    expect(r.clock.quality.usedHours).toBeCloseTo((3 * STEP) / HOUR, 12);
  });
});

describe('the quality clock: hours added are logged', () => {
  it('writes the hours, the new limit and his words into the log and into quality.added', () => {
    const a = started({ quality: 'on' });
    const now = T0 + STEP * 1000;
    const r = tick(a, config, now, BOOT_A, { addHours: 6, words: WORDS });
    expect(r.clock.quality.added).toEqual([{ at: new Date(now).toISOString(), hours: 6, words: WORDS }]);
    const entry = r.clock.log.at(-1);
    expect(entry.at).toBe(new Date(now).toISOString());
    expect(entry.text).toContain('Hours added: 6.');
    expect(entry.text).toContain(`New limit: ${config.quality.hours + 6} hours`);
    expect(entry.text).toContain(WORDS);
    expect(limitHours(r.clock)).toBe(config.quality.hours + 6);
    expect(report(r.clock, config, now).limitHours).toBe(config.quality.hours + 6);
  });

  it('adds to the limit only: the hours used do not change by it', () => {
    const a = started();
    const r = tick(a, config, T0 + STEP * 1000, BOOT_A, { addHours: 6, words: WORDS });
    expect(r.clock.quality.usedHours).toBe(0);
    expect(r.clock.quality.hours).toBe(config.quality.hours);
  });

  it('logs every addition, and the limit is the sum', () => {
    const a = started();
    const one = tick(a, config, T0 + STEP * 1000, BOOT_A, { addHours: 6, words: WORDS }).clock;
    const two = tick(one, config, T0 + 2 * STEP * 1000, BOOT_A, { addHours: 2.5, words: WORDS }).clock;
    expect(two.quality.added.map((e) => e.hours)).toEqual([6, 2.5]);
    expect(two.log.filter((e) => e.text.startsWith('Hours added:'))).toHaveLength(2);
    expect(limitHours(two)).toBe(config.quality.hours + 8.5);
    expect(two.log.at(-1).text).toContain(`New limit: ${config.quality.hours + 8.5} hours`);
  });

  it('adds no hours without his words, and none for a number that is not above 0', () => {
    const a = started();
    const later = T0 + STEP * 1000;
    expect(() => tick(a, config, later, BOOT_A, { addHours: 6 })).toThrow(/words/);
    expect(() => tick(a, config, later, BOOT_A, { addHours: 0, words: WORDS })).toThrow(/above 0/);
    expect(() => tick(a, config, later, BOOT_A, { addHours: 'many', words: WORDS })).toThrow(/above 0/);
    expect(a.quality.added).toEqual([]);
    expect(logText(a)).not.toContain('Hours added');
  });

  it('lifts a clock that was used up', () => {
    const a = started({ quality: 'on', buildDone: true });
    const full = run(a, T0, config.quality.hours * HOUR);
    expect(report(full.clock, config, full.now).usedUp).toBe(true);
    const more = tick(full.clock, config, full.now, BOOT_A, { addHours: 6, words: WORDS }).clock;
    const r = report(more, config, full.now);
    expect(r.usedUp).toBe(false);
    expect(r.leftHours).toBeCloseTo(6, 9);
  });
});

describe('rule 7: the clock runs while the quality team is working, and at no other time', () => {
  it('runs while the quality team is working', () => {
    const a = started({ quality: 'on' });
    const r = run(a, T0, 4 * STEP);
    expect(r.quality).toBe(4 * STEP);
    expect(r.clock.quality.usedHours).toBeCloseTo((4 * STEP) / HOUR, 12);
    expect(report(r.clock, config, r.now).running).toBe(true);
  });

  it('stands while the quality team is not working, while build time is still measured', () => {
    const a = started({ quality: 'on' });
    const worked = run(a, T0, STEP);
    const off = tick(worked.clock, config, worked.now, BOOT_A, { quality: 'off' }).clock;
    const r = run(off, worked.now, 4 * STEP);
    expect(r.quality).toBe(0);
    expect(r.build).toBe(4 * STEP);
    expect(r.clock.quality.usedHours).toBeCloseTo(STEP / HOUR, 12);
    expect(logText(r.clock)).toContain('the quality clock stands (rule 7)');
  });

  it('does not run while the build waits for Brandon, and runs again when the wait is over', () => {
    const a = started({ quality: 'on' });
    const waiting = tick(a, config, T0 + STEP * 1000, BOOT_A, { waiting: 'on' }).clock;
    const usedBefore = waiting.quality.usedHours;
    const held = run(waiting, T0 + STEP * 1000, 6 * STEP);
    expect(held.quality).toBe(0);
    expect(held.build).toBe(0);
    expect(held.clock.quality.usedHours).toBe(usedBefore);
    expect(report(held.clock, config, held.now).running).toBe(false);
    expect(report(held.clock, config, held.now).waitingForBrandon).toBe(true);
    // The tick that ends the wait counts nothing of the wait itself.
    const over = tick(held.clock, config, held.now + STEP * 1000, BOOT_A, { waiting: 'off' });
    expect(over.added.qualitySeconds).toBe(0);
    const again = run(over.clock, held.now + STEP * 1000, 2 * STEP);
    expect(again.quality).toBe(2 * STEP);
    expect(logText(again.clock)).toContain('The build waits for Brandon: the clock does not run (rule 7).');
    expect(logText(again.clock)).toContain('The wait for Brandon is over.');
  });

  it('does not run while no task is running: a gap longer than the longest allowed counts nothing', () => {
    const a = started({ quality: 'on' });
    const r = tick(a, config, T0 + (MAX_GAP + 1) * 1000, BOOT_A);
    expect(r.added.qualitySeconds).toBe(0);
    expect(r.added.buildSeconds).toBe(0);
    expect(r.clock.quality.usedHours).toBe(0);
    expect(r.clock.log.at(-1).text).toMatch(/^Tick added no time: no tick for \d+ minutes/);
    // The longest allowed gap itself still counts.
    const edge = tick(a, config, T0 + MAX_GAP * 1000, BOOT_A);
    expect(edge.added.qualitySeconds).toBe(MAX_GAP);
  });

  it('does not count the time before a task started: the first tick of a task adds nothing', () => {
    const a = started({ quality: 'on' });
    const r = tick(a, config, T0 + STEP * 1000, BOOT_A, { start: true });
    expect(r.added.qualitySeconds).toBe(0);
    expect(r.added.buildSeconds).toBe(0);
    expect(r.clock.log.at(-1).text).toMatch(/^Tick added no time: start of a task/);
  });

  it('counts the time up to a tick under the state before it: switching on counts nothing behind it', () => {
    const a = started();
    const on = tick(a, config, T0 + STEP * 1000, BOOT_A, { quality: 'on' });
    expect(on.added.qualitySeconds).toBe(0);
    const off = tick(on.clock, config, T0 + 2 * STEP * 1000, BOOT_A, { quality: 'off' });
    expect(off.added.qualitySeconds).toBe(STEP);
  });

  it('never counts backwards', () => {
    const a = started({ quality: 'on' });
    const r = tick(a, config, T0 - STEP * 1000, BOOT_A);
    expect(r.added.qualitySeconds).toBe(0);
    expect(r.clock.quality.usedHours).toBe(0);
  });
});

describe('rule 8: the clock starts when the first unit has no stand-in left in it', () => {
  it('is not started, and uses no hours, until it is switched on', () => {
    const a = started();
    const r = run(a, T0, 6 * STEP);
    expect(r.clock.quality.startedAt).toBeNull();
    expect(r.clock.quality.usedHours).toBe(0);
    expect(r.build).toBe(6 * STEP);
    expect(report(r.clock, config, r.now).started).toBe(false);
  });

  it('starts at the tick that switches it on, logs it, and keeps that start for good', () => {
    const a = started();
    const at = T0 + STEP * 1000;
    const on = tick(a, config, at, BOOT_A, { quality: 'on' }).clock;
    expect(on.quality.startedAt).toBe(new Date(at).toISOString());
    expect(report(on, config, at).started).toBe(true);
    expect(on.log.at(-1).text).toContain('The quality clock starts');
    expect(on.log.at(-1).text).toContain('(rule 8)');
    const off = tick(on, config, at + STEP * 1000, BOOT_A, { quality: 'off' }).clock;
    const onAgain = tick(off, config, at + 2 * STEP * 1000, BOOT_A, { quality: 'on' }).clock;
    expect(onAgain.quality.startedAt).toBe(new Date(at).toISOString());
    expect(onAgain.log.filter((e) => e.text.includes('The quality clock starts'))).toHaveLength(1);
  });
});

describe('rule 9: no more than half of the hours before the build team has finished', () => {
  const half = config.quality.hours / 2;

  it('reports the half and what is left of it while the build team has not finished', () => {
    const a = started({ quality: 'on' });
    const r = run(a, T0, 2 * HOUR);
    const rep = report(r.clock, config, r.now);
    expect(rep.halfHours).toBe(half);
    expect(rep.leftBeforeBuildDoneHours).toBeCloseTo(half - 2, 9);
    expect(rep.halfReached).toBe(false);
  });

  it('says the half is reached once half of the hours are used, with the other half still left', () => {
    const a = started({ quality: 'on' });
    const r = run(a, T0, half * HOUR);
    const rep = report(r.clock, config, r.now);
    expect(rep.usedHours).toBeCloseTo(half, 9);
    expect(rep.halfReached).toBe(true);
    expect(rep.leftBeforeBuildDoneHours).toBe(0);
    expect(rep.leftHours).toBeCloseTo(half, 9);
    expect(rep.usedUp).toBe(false);
  });

  it('frees the half kept for the finished film when the build team has finished, and logs it', () => {
    const a = started({ quality: 'on' });
    const r = run(a, T0, half * HOUR);
    const done = tick(r.clock, config, r.now, BOOT_A, { buildDone: true }).clock;
    const rep = report(done, config, r.now);
    expect(rep.halfReached).toBe(false);
    expect(rep.leftBeforeBuildDoneHours).toBeNull();
    expect(rep.leftHours).toBeCloseTo(half, 9);
    expect(done.log.at(-1).text).toContain('The build team has finished');
    expect(done.log.at(-1).text).toContain('rules 9');
  });

  it('takes the half of the limit with the hours added to it', () => {
    const a = started();
    const more = tick(a, config, T0 + STEP * 1000, BOOT_A, { addHours: 6, words: WORDS }).clock;
    expect(report(more, config, T0 + STEP * 1000).halfHours).toBe((config.quality.hours + 6) / 2);
  });
});

describe('the Dec 4 graphics review: the review time and the running state are independent', () => {
  const hours = config.quality.hours;
  for (const used of [hours / 2, hours, hours + 1]) {
    it(`reports the actual state at ${used} hours without stopping work or adding time`, () => {
      const { clock, now } = run(started({ quality: 'on' }), T0, used * HOUR);
      const before = structuredClone(clock);
      const label = formatQualityHours(report(clock, config, now));
      expect(label).toContain(`${used.toFixed(2)} used of ${hours}, ${Math.max(0, hours - used).toFixed(2)} left until review`);
      expect(label).toContain('clock is running');
      expect(label.includes('review due now')).toBe(used >= hours);
      expect(label).toContain('Only Brandon can extend');
      expect(label).not.toMatch(/rests|held back|clock is used up/i);
      expect(clock).toEqual(before);
    });
  }
  it('distinguishes an actual wait or idle clock even when review is due', () => {
    const { clock, now } = run(started({ quality: 'on' }), T0, hours * HOUR);
    const waiting = tick(clock, config, now, BOOT_A, { waiting: 'on' }).clock;
    expect(formatQualityHours(report(waiting, config, now))).toContain('the build waits for Brandon. Graphics review due now.');
    const idle = tick(clock, config, now, BOOT_A, { quality: 'off' }).clock;
    expect(formatQualityHours(report(idle, config, now))).toContain('the quality team is not working. Graphics review due now.');
    const later = tick(clock, config, now, BOOT_A, { addHours: 6, words: WORDS }).clock;
    expect(formatQualityHours(report(later, config, now))).toContain(`${hours.toFixed(2)} used of ${hours + 6}, 6.00 left until review`);
  });
});

describe('the clock has no clock of its own', () => {
  it('reads no time for itself: every moment is given to it', () => {
    const source = read('tools/lib/clock-core.mjs');
    expect(source).not.toMatch(/Date\.now\s*\(|new Date\(\s*\)|performance\.now|setTimeout|setInterval|process\.hrtime/);
  });

  it('gives the same clock for the same ticks, and changes nothing it was handed', () => {
    const a = started({ quality: 'on' });
    const copy = structuredClone(a);
    const one = tick(a, config, T0 + STEP * 1000, BOOT_A, { status: true });
    const two = tick(a, config, T0 + STEP * 1000, BOOT_A, { status: true });
    expect(one).toEqual(two);
    expect(a).toEqual(copy);
    expect(one.clock.lastStatusAt).toBe(new Date(T0 + STEP * 1000).toISOString());
  });

  it('takes its hours from the config, whatever the file held', () => {
    const c = normalise({ quality: { hours: 1, pickedOn: 'someone else' } }, config);
    expect(c.quality.hours).toBe(config.quality.hours);
    expect(c.quality.pickedOn).toBe(config.quality.pickedOn);
    expect(MAX_GAP).toBe(config.work.statusMaxGapMinutes * config.work.overrunFactor * 60);
  });

  it('leaves the repo\'s own clock file alone: this test ticks nothing on disk', () => {
    const before = read('kit/CLOCK.json');
    const clock = JSON.parse(before);
    tick(clock, config, T0, BOOT_A, { quality: 'on' });
    expect(read('kit/CLOCK.json')).toBe(before);
  });
});
