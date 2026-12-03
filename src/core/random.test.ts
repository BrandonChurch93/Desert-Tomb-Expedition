import { describe, it, expect } from 'vitest';
import { SeededRandom, RandomStream, hashInts, hashString, smoothNoise } from './random';

describe('seeded random', () => {
  it('the same seed and stream give the same values', () => {
    const a = new SeededRandom(1922).stream('fire'), b = new SeededRandom(1922).stream('fire');
    const va = Array.from({ length: 200 }, () => a.nextU32()), vb = Array.from({ length: 200 }, () => b.nextU32());
    expect(va).toEqual(vb);
    expect(new Set(va).size).toBeGreaterThan(190);
  });
  it('known values: the arithmetic is whole numbers only, the same on every machine', () => {
    const s = new RandomStream(1922, 'fire');
    const v = [s.nextU32(), s.nextU32(), s.nextU32()];
    for (const x of v) { expect(Number.isInteger(x)).toBe(true); expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThan(2 ** 32); }
    expect(v).toEqual(KNOWN);
    expect(hashString('fire')).toBe(KNOWN_HASH);
  });
  it('another seed or another stream gives other values', () => {
    const a = new SeededRandom(1922).stream('fire').nextU32();
    expect(new SeededRandom(1923).stream('fire').nextU32()).not.toBe(a);
    expect(new SeededRandom(1922).stream('dust').nextU32()).not.toBe(a);
  });
  it('a call added in one stream does not shift another', () => {
    const one = new SeededRandom(1922); const two = new SeededRandom(1922);
    const plain = Array.from({ length: 50 }, () => one.stream('dust').next());
    const mixed: number[] = [];
    for (let i = 0; i < 50; i++) { two.stream('fire').next(); if (i % 3 === 0) two.stream('fire').next(); two.stream('sand').int(9); mixed.push(two.stream('dust').next()); }
    expect(mixed).toEqual(plain);
  });
  it('stateless values are functions of the seed, the stream and the tick only', () => {
    const r = new SeededRandom(1922);
    const a = r.at('sparks', 120, 3); r.stream('sparks').next(); r.at('sparks', 7, 7);
    expect(r.at('sparks', 120, 3)).toBe(a);
    expect(hashInts(1, 2, 3)).toBe(hashInts(1, 2, 3)); expect(hashInts(1, 2, 3)).not.toBe(hashInts(1, 3, 2));
    const n = smoothNoise(1922, hashString('flicker'), 4, 12.375);
    expect(smoothNoise(1922, hashString('flicker'), 4, 12.375)).toBe(n);
    expect(Math.abs(n)).toBeLessThanOrEqual(1);
  });
});
const KNOWN: number[] = [4192447632, 3623359429, 2300070694];
const KNOWN_HASH = 2393577177;
