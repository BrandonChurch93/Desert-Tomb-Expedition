import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { makeTake, serializeTake, takeHash, parseTake, momentAt } from './take';
import { sha256Text, sha256Bytes } from '../core/sha256';
import { createHash } from 'node:crypto';
import { readHall } from '../testscene/hall';
import { HEAVY_PRESET, heavyArena, heavyInitial, heavyWalkInputs } from '../testscene/take';

const config = JSON.parse(readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8'));
const hall = readHall();
const make = (seed = config.seed) => { const { inputs, ticks } = heavyWalkInputs(config, hall); return makeTake(HEAVY_PRESET, heavyInitial(config, hall, seed), heavyArena(config, hall), inputs, ticks); };

describe('takes', () => {
  it('a take made twice is the same file', () => {
    const a = serializeTake(make()), b = serializeTake(make());
    expect(a).toBe(b);
    expect(takeHash(make())).toBe(createHash('sha256').update(a).digest('hex'));
  });
  it('a take read back and written again is the same file', () => {
    const a = serializeTake(make());
    expect(serializeTake(parseTake(a))).toBe(a);
  });
  it('the take holds a row for every tick, every fire lit in order, and no made-up sound events', () => {
    const t = make();
    expect(t.walker.length).toBe(t.ticks + 1);
    expect(t.fires.length).toBe(16); expect(t.fires.every((f) => f >= 0)).toBe(true);
    for (let i = 1; i < 16; i++) expect(t.fires[i]).toBeGreaterThan(t.fires[i - 1]);
    expect(t.events).toEqual([]);
    expect(t.walker[t.ticks][1]).toBeLessThan(t.walker[0][1]); // the walker went down the hall (towards -z)
  });
  it('a moment of a take is a function of the take and the time only', () => {
    const t = make();
    expect(momentAt(t, 100.5)).toEqual(momentAt(t, 100.5));
    expect(momentAt(t, 100.5).z).toBeCloseTo((t.walker[100][1] + t.walker[101][1]) / 2, 12);
  });
  it('the page sha256 is the same as node\'s', () => {
    expect(sha256Text('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    const big = new Uint8Array(100003).map((_, i) => (i * 31) & 255);
    expect(sha256Bytes(big)).toBe(createHash('sha256').update(big).digest('hex'));
  });
});
