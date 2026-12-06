// Canyon round 7: the nearest stopping point off the route's middle in the canyon's mouth, by the ordinary live step
// (stepLiveTicks, resolveHorizontalCollision, the walker's own body from config/showcase.json) against the authored
// finished rocks as they lie on disk; and one local adjustment, the cut corner of rock 6, proved against the same.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import config from '../../../config/showcase.json';
import { buildLayoutColliders, resolveHorizontalCollision, type BoxCollider } from '../../scenes/colliders';
import { WalkSimulation } from '../../walk/simulation';
import { liveNumbers, stepLiveTicks } from '../../walk/live-step';
import { CUT_LEG_M, CUT_ROCK_NAME, cutRockCorner } from './rockContact';

type Point = readonly [number, number];
const live = liveNumbers(config);
const RADIUS = live.bodyWidthM / 2;
const FLOOR = -1.2;
/** The resolver counts a solid from 0.15 m above the walker's feet (src/scenes/colliders.ts). */
const BAND_FROM = FLOOR + 0.15;
const installed = buildLayoutColliders();
const adjusted = cutRockCorner(installed);
const rock6 = installed.find((c) => c.name === CUT_ROCK_NAME)!;

/** Points of the finished rocks where they reach the walker's body, from the mesh on disk (no transform: its box is the scene's). */
function drawnRockPoints(): Point[] {
  const b = readFileSync(resolve(__dirname, '../../../public/assets/camp/tomb_front_hero.glb'));
  const jsonLength = b.readUInt32LE(12);
  const json = JSON.parse(b.subarray(20, 20 + jsonLength).toString('utf-8'));
  const bin = 20 + jsonLength + 8;
  const read = (i: number): Float32Array | Uint16Array | Uint32Array => {
    const a = json.accessors[i];
    const view = json.bufferViews[a.bufferView];
    const size = a.type === 'VEC3' ? 3 : 1;
    const start = bin + (view.byteOffset ?? 0) + (a.byteOffset ?? 0);
    const copy = new Uint8Array(b.subarray(start, start + a.count * size * (a.componentType === 5123 ? 2 : 4))).buffer;
    return a.componentType === 5126 ? new Float32Array(copy) : a.componentType === 5125 ? new Uint32Array(copy) : new Uint16Array(copy);
  };
  const node = json.nodes.find((n: { name: string }) => n.name === 'front_loose_rocks_hero');
  expect(node.translation ?? node.rotation ?? node.scale ?? node.matrix).toBeUndefined();
  const prim = json.meshes[node.mesh].primitives[0];
  const p = read(prim.attributes.POSITION);
  const idx = read(prim.indices);
  // kept: one point for each centimetre square of the floor plan that any part of a rock in the band lies over
  const seen = new Set<number>();
  const out: Point[] = [];
  const N = 40; // the longest side in plan of a triangle of these rocks that reaches the body, 0.415 m, is so sampled 0.0104 m apart
  for (let t = 0; t < idx.length; t += 3) {
    const [a, c, d] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3];
    for (let i = 0; i <= N; i++) {
      for (let j = 0; j <= N - i; j++) {
        const wa = i / N;
        const wb = j / N;
        const wc = 1 - wa - wb;
        const y = p[a + 1] * wa + p[c + 1] * wb + p[d + 1] * wc;
        if (y < BAND_FROM) continue;
        const x = p[a] * wa + p[c] * wb + p[d] * wc;
        const z = p[a + 2] * wa + p[c + 2] * wb + p[d + 2] * wc;
        const key = Math.round(x * 100) * 100000 + Math.round(z * 100);
        if (seen.has(key)) continue;
        seen.add(key);
        out.push([x, z]);
      }
    }
  }
  return out;
}
const drawn = drawnRockPoints();
/** The drawn points by quarter-metre squares, so that the nearest one is found without reading them all. */
const CELL = 0.25;
const cells = new Map<number, Point[]>();
const cellKey = (i: number, j: number): number => i * 4096 + j;
for (const q of drawn) {
  const key = cellKey(Math.floor(q[0] / CELL), Math.floor(q[1] / CELL));
  const list = cells.get(key);
  if (list) list.push(q); else cells.set(key, [q]);
}
/**
 * Air between the walker's round body and the nearest drawn rock; below zero the body is in the drawn rock.
 * Exact up to half a metre from the body's middle; further than that it answers 0.3 m (0.5 less the body's radius).
 */
const air = ([x, z]: Point): number => {
  let least = 0.5 * 0.5;
  const i0 = Math.floor(x / CELL);
  const j0 = Math.floor(z / CELL);
  for (let i = i0 - 2; i <= i0 + 2; i++) for (let j = j0 - 2; j <= j0 + 2; j++) {
    const list = cells.get(cellKey(i, j));
    if (!list) continue;
    for (const [px, pz] of list) {
      const d = (px - x) * (px - x) + (pz - z) * (pz - z);
      if (d < least) least = d;
    }
  }
  return Math.sqrt(least) - RADIUS;
};

interface Sweep { passed: boolean; end: Point; path: Point[] }
/** W held from (x, z0) straight along the canyon: inward toward the court, or outward toward the camp. */
function sweep(solids: readonly BoxCollider[], x: number, inward: boolean, run = false): Sweep {
  const sim = new WalkSimulation(config.seed, config.clock.tickHz);
  const w = sim.state.walker;
  Object.assign(w, { x, z: inward ? 12.6 : 9.6, y: FLOOR, yaw: inward ? 0 : Math.PI });
  const path: Point[] = [[w.x, w.z]];
  let still = 0;
  for (let tick = 0; tick < 1200 && still < 30; tick++) {
    const before: Point = [w.x, w.z];
    stepLiveTicks(sim, solids as BoxCollider[], live, { forward: 1, right: 0, turn: 0, run }, 1);
    path.push([w.x, w.z]);
    still = Math.hypot(w.x - before[0], w.z - before[1]) < 1e-6 ? still + 1 : 0;
    if (inward ? w.z <= 9.0 : w.z >= 13.2) return { passed: true, end: [w.x, w.z], path };
  }
  return { passed: false, end: [w.x, w.z], path };
}
const cm = (from: number, to: number): number[] => {
  const out: number[] = [];
  for (let i = Math.round(from * 100); i <= Math.round(to * 100); i++) out.push(i / 100);
  return out;
};
/** The start nearest the middle, searched outward by whole centimetres on one side, from which W alone stops short. */
function nearestStop(solids: readonly BoxCollider[], side: -1 | 1, inward: boolean): { x: number; at: Point } {
  for (let i = 0; i <= 105; i++) {
    const s = sweep(solids, (side * i) / 100, inward);
    if (!s.passed) return { x: (side * i) / 100, at: s.end };
  }
  throw new Error('no stop found');
}

describe('canyon mouth: nearest stop off the middle, installed contact against the authored rock', () => {
  it('reads the authored finished rocks where the body can meet them', () => {
    expect(drawn.length).toBeGreaterThan(2000);
    console.info(`[rock-contact] drawn points kept: ${drawn.length}`);
    // rock 6 as drawn stands on its box (centre within 0.05 m)
    const mine = drawn.filter(([x, z]) => Math.abs(x - rock6.centre[0]) < 0.7 && Math.abs(z - rock6.centre[2]) < 0.45);
    const mean = [0, 1].map((k) => mine.reduce((sum, q) => sum + q[k], 0) / mine.length);
    expect(Math.abs(mean[0] - rock6.centre[0])).toBeLessThan(0.05);
    expect(Math.abs(mean[1] - rock6.centre[2])).toBeLessThan(0.05);
  });

  it('the middle passes both ways, walking and running, with no sideways push', () => {
    for (const inward of [true, false]) for (const run of [false, true]) {
      const s = sweep(installed, 0, inward, run);
      expect(s.passed).toBe(true);
      expect(Math.max(...s.path.map(([x]) => Math.abs(x)))).toBeLessThan(1e-9);
    }
  });

  it('walking in, the nearest stop is on the left, 0.40 m off the middle, at the corner of rock 6 box; the right one is at 0.65 m', () => {
    const left = nearestStop(installed, -1, true);
    const right = nearestStop(installed, 1, true);
    expect(left.x).toBeCloseTo(-0.4, 9);
    expect(left.at[0]).toBeCloseTo(-0.4, 6);
    expect(left.at[1]).toBeCloseTo(rock6.centre[2] + rock6.size[2] / 2 + RADIUS, 6); // 11.80: one body radius off the box's canyon face
    expect(right.x).toBeCloseTo(0.65, 9);
    expect(Math.abs(left.x)).toBeLessThan(right.x);
  });

  it('at that stop the box stands clear of the drawn rock: collider and visible boundary differ by 0.2 m there, and nowhere else on that face by more', () => {
    const atStop = air(nearestStop(installed, -1, true).at);
    expect(atStop).toBeGreaterThan(0.17);
    expect(atStop).toBeLessThan(0.23);
    // along the same face, further from the middle, the drawn rock is at the body: the box is right there
    expect(air(sweep(installed, -0.8, true).end)).toBeLessThan(0.06);
  });
});

describe('canyon mouth: the cut corner of rock 6, one local adjustment', () => {
  it('changes the one rock only and keeps it inside its box', () => {
    expect(adjusted.length).toBe(installed.length + 2);
    const others = adjusted.filter((c) => c.name !== CUT_ROCK_NAME);
    expect(others).toEqual(installed.filter((c) => c.name !== CUT_ROCK_NAME));
    others.forEach((c) => expect(installed).toContain(c));
    const parts = adjusted.filter((c) => c.name === CUT_ROCK_NAME);
    expect(parts).toHaveLength(3);
    for (const part of parts) {
      const half = part.turnYRad === 0 ? [part.size[0] / 2, part.size[2] / 2] : [part.size[0] / Math.SQRT2, part.size[2] / Math.SQRT2];
      expect(part.centre[0] - half[0]).toBeGreaterThanOrEqual(rock6.centre[0] - rock6.size[0] / 2 - 1e-9);
      expect(part.centre[0] + half[0]).toBeLessThanOrEqual(rock6.centre[0] + rock6.size[0] / 2 + 1e-9);
      expect(part.centre[2] - half[1]).toBeGreaterThanOrEqual(rock6.centre[2] - rock6.size[2] / 2 - 1e-9);
      expect(part.centre[2] + half[1]).toBeLessThanOrEqual(rock6.centre[2] + rock6.size[2] / 2 + 1e-9);
      expect([part.centre[1], part.size[1]]).toEqual([rock6.centre[1], rock6.size[1]]);
    }
  });

  it('failed before, passes after: W held from 0.40 to 0.84 m left of the middle, walking in', () => {
    for (const x of cm(-0.84, -0.4)) {
      expect(sweep(installed, x, true).passed).toBe(false);
      const after = sweep(adjusted, x, true);
      expect(after.passed).toBe(true);
      // it is turned along the cut and leaves by the same lane the installed corner already gave
      expect(after.end[0]).toBeCloseTo(rock6.centre[0] + rock6.size[0] / 2 + RADIUS, 6);
    }
    for (const run of [false, true]) expect(sweep(adjusted, -0.5, true, run).passed).toBe(true);
    const left = nearestStop(adjusted, -1, true);
    // the nearest stop is now rock 8 (0.18 m tall, drawn there), 0.85 m off the middle; rock 6 still stops what gets past rock 8's far side
    const rock8 = installed.find((c) => c.name === 'Loose rock 8 at the canyon mouth')!;
    expect(left.x).toBeCloseTo(rock8.centre[0] + rock8.size[0] / 2, 9);
    expect(left.at[1]).toBeCloseTo(rock8.centre[2] + rock8.size[2] / 2 + RADIUS, 6);
    expect(air(left.at)).toBeLessThan(0.08);
    expect(rock6.centre[0] + rock6.size[0] / 2 - CUT_LEG_M).toBeCloseTo(-0.74, 9); // where the cut ends and the drawn rock begins on that face
  });

  it('the body keeps out of the drawn rock along the cut, comes no deeper into drawn rock anywhere than the installed boxes let it, and is never left overlapping a box', () => {
    // the cut runs from (-0.40, 11.26) to (-0.74, 11.60)
    const maxX = rock6.centre[0] + rock6.size[0] / 2;
    const maxZ = rock6.centre[2] + rock6.size[2] / 2;
    const p1: Point = [maxX, maxZ - CUT_LEG_M];
    const p2: Point = [maxX - CUT_LEG_M, maxZ];
    const toCut = ([x, z]: Point): number => {
      const t = Math.max(0, Math.min(1, ((x - p1[0]) * (p2[0] - p1[0]) + (z - p1[1]) * (p2[1] - p1[1])) / (2 * CUT_LEG_M * CUT_LEG_M)));
      return Math.hypot(x - (p1[0] + t * (p2[0] - p1[0])), z - (p1[1] + t * (p2[1] - p1[1])));
    };
    let deepestInstalled = Infinity;
    let deepestAdjusted = Infinity;
    let leastOnCut = Infinity;
    let touchingCut = 0;
    for (const inward of [true, false]) for (const x of cm(-1.05, 1.05)) {
      for (const [solids, isAdjusted] of [[installed, false], [adjusted, true]] as const) {
        for (const q of sweep(solids, x, inward).path) {
          if (q[1] < 10 || q[1] > 12.2) continue; // the rocks of the mouth stand between z 10.4 and 11.8
          expect(resolveHorizontalCollision(q[0], FLOOR, q[1], RADIUS - 1e-6, live.eyeHeightM, solids).collidedWith).toEqual([]);
          const a = air(q);
          if (isAdjusted) deepestAdjusted = Math.min(deepestAdjusted, a); else deepestInstalled = Math.min(deepestInstalled, a);
          if (isAdjusted && toCut(q) <= RADIUS + 1e-6) {
            touchingCut++;
            leastOnCut = Math.min(leastOnCut, a);
          }
        }
      }
    }
    expect(touchingCut).toBeGreaterThan(200);
    expect(leastOnCut).toBeGreaterThanOrEqual(0);
    expect(leastOnCut).toBeLessThan(0.06); // the cut lies close on the drawn rock
    expect(deepestAdjusted).toBeGreaterThanOrEqual(deepestInstalled - 1e-4); // the same to a tenth of a millimetre
    expect(deepestInstalled).toBeGreaterThan(-0.08);
    console.info(`[rock-contact] deepest in drawn rock: installed ${deepestInstalled.toFixed(4)} m, adjusted ${deepestAdjusted.toFixed(4)} m; least air touching the cut ${leastOnCut.toFixed(4)} m over ${touchingCut} ticks`);
  });

  it('every place the cut newly opens to the body lies beside the cut and outside the drawn rock; no place is closed', () => {
    // a net of one centimetre over rock 6 and a body's width around it; a place is open when the resolver leaves the body where it is
    const open = (solids: readonly BoxCollider[], x: number, z: number): boolean =>
      resolveHorizontalCollision(x, FLOOR, z, RADIUS - 1e-6, live.eyeHeightM, solids as BoxCollider[]).collidedWith.length === 0;
    const maxX = rock6.centre[0] + rock6.size[0] / 2;
    const maxZ = rock6.centre[2] + rock6.size[2] / 2;
    let opened = 0;
    let closed = 0;
    let least = Infinity;
    let farthest = 0;
    for (const x of cm(rock6.centre[0] - rock6.size[0] / 2 - 0.3, maxX + 0.3)) {
      for (const z of cm(rock6.centre[2] - rock6.size[2] / 2 - 0.3, maxZ + 0.3)) {
        const before = open(installed, x, z);
        const after = open(adjusted, x, z);
        if (before && !after) closed++;
        if (!before && after) {
          opened++;
          least = Math.min(least, air([x, z]));
          // how far the body's middle stands from the box's old corner
          farthest = Math.max(farthest, Math.hypot(x - maxX, z - maxZ));
        }
      }
    }
    expect(closed).toBe(0);
    expect(opened).toBeGreaterThan(300);
    expect(least).toBeGreaterThanOrEqual(0);
    expect(farthest).toBeLessThan(CUT_LEG_M + RADIUS);
    console.info(`[rock-contact] places newly open ${opened} (each 1 cm square), least air to drawn rock there ${least.toFixed(4)} m, farthest from the old corner ${farthest.toFixed(3)} m; places closed ${closed}`);
  });

  it('no way out of the route or through rock is made: what the body can reach from the middle is what it reached before, and the opened places', () => {
    // the mouth from wall to wall, on a net of one centimetre; reached = joined to the middle by open places side by side
    const xs = cm(-1.3, 1.3);
    const zs = cm(9.8, 12.6);
    const openNet = (solids: readonly BoxCollider[]): Uint8Array => {
      const net = new Uint8Array(xs.length * zs.length);
      xs.forEach((x, i) => zs.forEach((z, j) => {
        if (resolveHorizontalCollision(x, FLOOR, z, RADIUS - 1e-6, live.eyeHeightM, solids as BoxCollider[]).collidedWith.length === 0) net[i * zs.length + j] = 1;
      }));
      return net;
    };
    const reached = (net: Uint8Array): Uint8Array => {
      const got = new Uint8Array(net.length);
      const start = xs.indexOf(0) * zs.length + zs.indexOf(12.5);
      expect(net[start]).toBe(1);
      const stack = [start];
      got[start] = 1;
      while (stack.length) {
        const at = stack.pop()!;
        const i = Math.floor(at / zs.length);
        const j = at % zs.length;
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const ni = i + di;
          const nj = j + dj;
          if (ni < 0 || nj < 0 || ni >= xs.length || nj >= zs.length) continue;
          const next = ni * zs.length + nj;
          if (net[next] && !got[next]) {
            got[next] = 1;
            stack.push(next);
          }
        }
      }
      return got;
    };
    const openBefore = openNet(installed);
    const openAfter = openNet(adjusted);
    const before = reached(openBefore);
    const after = reached(openAfter);
    let reachedBefore = 0;
    let reachedAfter = 0;
    let lost = 0;
    let gainedOld = 0; // a place open before, not reached before, reached now: a way made through or round rock
    let gainedNew = 0; // a place the cut opened
    let widest = 0;
    let widestBefore = 0;
    for (let k = 0; k < before.length; k++) {
      reachedBefore += before[k];
      reachedAfter += after[k];
      if (before[k] && !after[k]) lost++;
      if (after[k] && !before[k]) {
        if (openBefore[k]) gainedOld++; else gainedNew++;
      }
      // inside the slot (its walls begin at z 10; the court below it is wider)
      if (zs[k % zs.length] >= 10.2) {
        if (after[k]) widest = Math.max(widest, Math.abs(xs[Math.floor(k / zs.length)]));
        if (before[k]) widestBefore = Math.max(widestBefore, Math.abs(xs[Math.floor(k / zs.length)]));
      }
    }
    expect(lost).toBe(0);
    expect(gainedOld).toBe(0);
    expect(gainedNew).toBeGreaterThan(300);
    expect(reachedAfter).toBe(reachedBefore + gainedNew);
    // the slot's walls hold the body's middle within 1.05 m of the route's middle, as before
    expect(widest).toBe(widestBefore);
    expect(widest).toBeLessThanOrEqual(1.05 + 1e-9);
    console.info(`[rock-contact] places reached from the middle: ${reachedBefore} installed, ${reachedAfter} adjusted; newly reached and newly open ${gainedNew}; newly reached but open before ${gainedOld}; lost ${lost}; widest |x| reached in the slot ${widest} (installed ${widestBefore})`);
  });

  it('the opposite side and the middle are untouched: every sweep there is the installed sweep, tick for tick', () => {
    // one box became three, so sums differ in the last float digit; a billionth of a metre is the allowance
    let worst = 0;
    const sameSweep = (after: Sweep, before: Sweep): void => {
      expect(after.passed).toBe(before.passed);
      expect(after.path.length).toBe(before.path.length);
      for (let i = 0; i < before.path.length; i++) {
        worst = Math.max(worst, Math.abs(after.path[i][0] - before.path[i][0]), Math.abs(after.path[i][1] - before.path[i][1]));
      }
      expect(worst).toBeLessThan(1e-9);
    };
    for (const run of [false, true]) {
      // the middle and everything right of it, walking in; rock 7's side stops as before
      for (const x of cm(-0.19, 1.05)) sameSweep(sweep(adjusted, x, true, run), sweep(installed, x, true, run));
      // between the middle lane and the installed corner both pass and leave at the same place;
      // the body is turned aside by the cut's lower corner instead of the box's corner, 0.34 m further in
      for (const x of cm(-0.39, -0.2)) { // at -0.20 itself the installed corner moves the body by one float step
        const before = sweep(installed, x, true, run);
        const after = sweep(adjusted, x, true, run);
        expect(before.passed && after.passed).toBe(true);
        expect(after.end[0]).toBeCloseTo(before.end[0], 6);
        expect(after.end[0]).toBeCloseTo(-0.2, 6);
      }
      // left of what rock 8 turns aside, walking in: the same stops at the same rocks
      for (const x of cm(-1.05, -0.85)) sameSweep(sweep(adjusted, x, true, run), sweep(installed, x, true, run));
      // walking out, the whole width: the court side of rock 6 is not cut
      for (const x of cm(-1.05, 1.05)) sameSweep(sweep(adjusted, x, false, run), sweep(installed, x, false, run));
    }
    expect(sweep(adjusted, 0.8, true).passed).toBe(false);
    expect(sweep(adjusted, -0.9, true).passed).toBe(false);
    expect(sweep(adjusted, -0.6, false).passed).toBe(false);
  });

  it('no way through rock 6: pressed at its middle from every free side, walking and running, the walker never gets inside the cut box', () => {
    const inside = (x: number, z: number): boolean => adjusted.some((c) => {
      if (c.name !== CUT_ROCK_NAME) return false;
      const dx = x - c.centre[0];
      const dz = z - c.centre[2];
      const k = Math.cos(c.turnYRad);
      const s = Math.sin(c.turnYRad);
      return Math.abs(dx * k + dz * s) < c.size[0] / 2 - 1e-6 && Math.abs(-dx * s + dz * k) < c.size[2] / 2 - 1e-6;
    });
    let sides = 0;
    for (const run of [false, true]) for (let k = 0; k < 32; k++) {
      const a = (k / 32) * Math.PI * 2;
      const from: Point = [rock6.centre[0] + Math.cos(a) * 1.0, rock6.centre[2] + Math.sin(a) * 1.0];
      // a start that the installed solids would themselves move is not a place a walker can stand
      if (resolveHorizontalCollision(from[0], FLOOR, from[1], RADIUS, live.eyeHeightM, installed).collidedWith.length) continue;
      sides++;
      const ends: Point[] = [];
      for (const solids of [installed, adjusted]) {
        const sim = new WalkSimulation(config.seed, config.clock.tickHz);
        const w = sim.state.walker;
        Object.assign(w, { x: from[0], z: from[1], y: FLOOR });
        let least = Infinity;
        for (let tick = 0; tick < 240; tick++) {
          w.yaw = Math.atan2(-(rock6.centre[0] - w.x), -(rock6.centre[2] - w.z));
          stepLiveTicks(sim, solids, live, { forward: 1, right: 0, turn: 0, run }, 1);
          if (solids === adjusted) expect(inside(w.x, w.z)).toBe(false);
          least = Math.min(least, air([w.x, w.z]));
        }
        ends.push([w.x, w.z]);
        expect(least).toBeGreaterThan(-0.08);
        expect(Math.hypot(w.x - rock6.centre[0], w.z - rock6.centre[2])).toBeGreaterThan(0.45);
      }
      // off the cut's side of the rock the two end at the same place
      if (!(a > 0.01 && a < Math.PI / 2 + 0.2)) expect(ends[1]).toEqual(ends[0]);
    }
    expect(sides).toBeGreaterThanOrEqual(24);
  });
});
