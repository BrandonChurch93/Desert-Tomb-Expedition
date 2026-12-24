// The piece-start rule and the tier the page's kings' table reads (follows Order 495bc), with no browser.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { kingsAt, kingsMismatch, kingsStartRule, readKingsSchedule } from './lib/film-kings.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const schedule = readKingsSchedule(join(ROOT, 'tools/film-kings-schedule.json'));
const ids = schedule.kings.map((k) => k.id);
const tableOf = (tier, isLow) => ids.map((id) => ({ id, tier, isLow: isLow[id] }));

describe('the piece-start rule and the tier the kings\' table reads', () => {
  it('a table that reads rough follows the schedule, exactly as before', () => {
    for (const tick of [0, schedule.fromTick, 16581, 16821, schedule.toTick + 5]) {
      const rule = kingsStartRule(schedule, tick, ids.map(() => 'rough'));
      expect(rule).toEqual({ ...kingsAt(schedule, tick), by: 'schedule', tableTier: 'rough' });
    }
    const at = kingsStartRule(schedule, 16581, ['rough']);
    expect(at.warmTicks.length).toBeGreaterThan(0);
    expect(Object.values(at.isLow).some(Boolean)).toBe(true);
  });

  it('a page with no table yet is treated as one that switches: the schedule decides', () => {
    expect(kingsStartRule(schedule, 16581, [])).toEqual({ ...kingsAt(schedule, 16581), by: 'schedule', tableTier: 'rough' });
    expect(kingsStartRule(schedule, 16581)).toEqual({ ...kingsAt(schedule, 16581), by: 'schedule', tableTier: 'rough' });
  });

  it('a table that reads film or preview needs no warm-up draw and every king on the full model, at any tick', () => {
    for (const tier of ['film', 'preview']) {
      for (const tick of [0, 16581, 16821, schedule.toTick + 5]) {
        const rule = kingsStartRule(schedule, tick, ids.map(() => tier));
        expect(rule.by).toBe('tier'); expect(rule.tableTier).toBe(tier); expect(rule.covered).toBe(true);
        expect(rule.warmTicks).toEqual([]);
        expect(Object.keys(rule.isLow).sort()).toEqual([...ids].sort());
        expect(Object.values(rule.isLow).every((v) => v === false)).toBe(true);
      }
    }
  });

  it('on such a page the all-full table passes, and one king on the lighter model is named', () => {
    const rule = kingsStartRule(schedule, 16581, ['film']);
    expect(kingsMismatch(rule.isLow, tableOf('film', rule.isLow))).toEqual([]);
    const oneLow = { ...rule.isLow, [ids[0]]: true };
    expect(kingsMismatch(rule.isLow, tableOf('film', oneLow))).toEqual([{ id: ids[0], expected: 'full', read: 'lighter' }]);
  });

  it('the rough schedule laid on an all-full table is the stop the rule now avoids', () => {
    const rough = kingsAt(schedule, 16581);
    const allFull = Object.fromEntries(ids.map((id) => [id, false]));
    expect(kingsMismatch(rough.isLow, tableOf('film', allFull)).length).toBeGreaterThan(0);
  });

  it('a table that reads two tiers at once is refused, and so is a tick that is not whole', () => {
    expect(() => kingsStartRule(schedule, 16581, ['rough', 'film'])).toThrow(/more than one tier/);
    expect(() => kingsStartRule(schedule, 1.5, ['film'])).toThrow(/whole tick/);
    expect(() => kingsStartRule(schedule, 1.5, ['rough'])).toThrow(/whole tick/);
  });

  it('the recorder asks the page for the tier before it warms anything', () => {
    const src = readFileSync(join(ROOT, 'tools/record-walk.mjs'), 'utf8');
    const ask = src.indexOf('kingsStartRule(kingsSchedule, target');
    const warm = src.indexOf('for (const w of want.warmTicks)');
    expect(ask).toBeGreaterThan(0); expect(warm).toBeGreaterThan(ask);
    expect(src).not.toMatch(/kingsAt\(kingsSchedule/);
  });
});
