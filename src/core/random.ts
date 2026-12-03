// Seeded random: one generator from `seed`, with a named stream per system (kit/05-ARCHITECTURE.md, Determinism).
// Integer arithmetic only (Math.imul, shifts, xor), so every machine gives the same values.
// A float is a 32-bit integer divided by 2^32, which is exact.

/** FNV-1a over the UTF-16 code units of a name: the number of a stream. */
export function hashString(name: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < name.length; i++) {
    h ^= name.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** A full-avalanche mix of one 32-bit integer (the murmur3 finaliser). */
export function mix32(x: number): number {
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return (x ^ (x >>> 16)) >>> 0;
}

/** Mixes several integers into one 32-bit integer. Stateless: the same inputs always give the same output. */
export function hashInts(...values: number[]): number {
  let h = 0x9e3779b9;
  for (let i = 0; i < values.length; i++) {
    h = mix32((h ^ (values[i] | 0)) + Math.imul(i + 1, 0x632be5ab));
  }
  return h >>> 0;
}

const U32 = 4294967296;
export function toUnit(u32: number): number { return (u32 >>> 0) / U32; }

/** One stream: its own state, so a call added in one stream does not shift another. */
export class RandomStream {
  private a: number;
  readonly name: string;
  readonly seed: number;
  constructor(seed: number, name: string) {
    this.seed = seed >>> 0;
    this.name = name;
    this.a = mix32((seed >>> 0) ^ hashString(name)) | 0;
  }
  /** The next 32-bit integer (mulberry32). */
  nextU32(): number {
    this.a = (this.a + 0x6d2b79f5) | 0;
    let t = Math.imul(this.a ^ (this.a >>> 15), 1 | this.a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) >>> 0;
  }
  /** A number in [0, 1). */
  next(): number { return this.nextU32() / U32; }
  /** A number in [min, max). */
  range(min: number, max: number): number { return min + (max - min) * this.next(); }
  /** A whole number in [0, n). */
  int(n: number): number { return Math.floor(this.next() * n); }
}

/** The generator of a seed: hands out the stream of each system by name. */
export class SeededRandom {
  readonly seed: number;
  private streams = new Map<string, RandomStream>();
  constructor(seed: number) { this.seed = seed >>> 0; }
  /** The one stream of that name (made on first use, then kept). */
  stream(name: string): RandomStream {
    let s = this.streams.get(name);
    if (!s) { s = new RandomStream(this.seed, name); this.streams.set(name, s); }
    return s;
  }
  /** A fresh stream of that name, from its start. */
  fresh(name: string): RandomStream { return new RandomStream(this.seed, name); }
  /** A stateless value in [0, 1) for a stream and up to three integers (a tick, an index): for functions of the tick. */
  at(name: string, a = 0, b = 0, c = 0): number { return toUnit(hashInts(this.seed, hashString(name), a, b, c)); }
}

/** Smooth noise over time, a function of (seed, stream, index, t) only: value noise between hashed integers. Range [-1, 1]. */
export function smoothNoise(seed: number, stream: number, index: number, t: number): number {
  const i = Math.floor(t);
  const f = t - i;
  const a = toUnit(hashInts(seed, stream, index, i));
  const b = toUnit(hashInts(seed, stream, index, i + 1));
  const s = f * f * (3 - 2 * f);
  return (a + (b - a) * s) * 2 - 1;
}
