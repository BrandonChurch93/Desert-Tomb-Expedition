// Canyon round 8: rock 6 at the canyon mouth as ONE collider with a convex outline (its box less the one corner where
// no rock is drawn), against the installed box: nearest stop walking in on the left, the right side and the middle as
// controls, the outward approach, and how deep the body already comes into drawn rock. The live step is the ordinary
// one (stepLiveTicks); for this file only, the resolver it calls is answered by resolveWithFootprints, which hands every
// collider without an outline to the ordinary resolver in the list's own order (src/world/camp/rockFootprint.ts).
import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import config from '../../../config/showcase.json';
import { buildLayoutColliders, LAYOUT_AREAS, resolveHorizontalCollision, type BoxCollider } from '../../scenes/colliders';
import { WalkSimulation } from '../../walk/simulation';
import { liveNumbers, stepLiveTicks } from '../../walk/live-step';
import { CUT_LEG_M, CUT_ROCK_NAME, cutRockCorner } from './rockContact';
import { footprintPrismGeometry } from './rockFootprintHelper';
import { clipRockFootprint, pushOutOfFootprint, resolveWithFootprints, type FootprintCollider, type PlanPoint } from './rockFootprint';

vi.mock('../../scenes/colliders', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../scenes/colliders')>();
  const { resolveWithFootprints: withFootprints } = await import('./rockFootprint');
  return {
    ...actual,
    resolveHorizontalCollision: (x: number, y: number, z: number, r: number, h: number, colliders: readonly BoxCollider[]) =>
      withFootprints(actual.resolveHorizontalCollision, x, y, z, r, h, colliders),
  };
});
/** The resolver as it is installed, untouched by the above. */
const ordinary = (await vi.importActual<typeof import('../../scenes/colliders')>('../../scenes/colliders')).resolveHorizontalCollision;

type Point = readonly [number, number];
const live = liveNumbers(config);
const RADIUS = live.bodyWidthM / 2;
const FLOOR = -1.2;
/** The resolver counts a solid from 0.15 m above the walker's feet (src/scenes/colliders.ts). */
const BAND_FROM = FLOOR + 0.15;
const installed = buildLayoutColliders();
/** The proposal: one collider for rock 6, carrying the clipped outline. */
const outlined = clipRockFootprint(installed);
/** Round 7's three boxes, here only to check the outline against; not to be installed. */
const threeBoxes = cutRockCorner(installed);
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


/** Rock 6 with an outline that is its whole box: must behave as the installed box does. */
const wholeBox: FootprintCollider[] = installed.map((c) => {
  if (c.name !== CUT_ROCK_NAME) return c;
  const [hx, hz] = [c.size[0] / 2, c.size[2] / 2];
  return { ...c, footprint: [[c.centre[0] - hx, c.centre[2] - hz], [c.centre[0] + hx, c.centre[2] - hz], [c.centre[0] + hx, c.centre[2] + hz], [c.centre[0] - hx, c.centre[2] + hz]] };
});
const mine = outlined.find((c) => c.name === CUT_ROCK_NAME)!;
const outline = mine.footprint!;
/** Is a point inside the outline, by more than a thousandth of a millimetre? */
const within = (shape: readonly PlanPoint[], x: number, z: number): boolean => {
  let sign = 0;
  for (let i = 0; i < shape.length; i++) {
    const a = shape[i];
    const b = shape[(i + 1) % shape.length];
    const cross = (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]);
    if (Math.abs(cross) < 1e-6) return false;
    if (sign === 0) sign = Math.sign(cross); else if (Math.sign(cross) !== sign) return false;
  }
  return true;
};
/** All 844 sweeps of a list in one line: how many pass, and the sum of every place of every sweep, to a billionth. */
const digest = (solids: readonly BoxCollider[]): string => {
  let passes = 0;
  let places = 0;
  let sum = 0;
  for (const run of [false, true]) for (const inward of [true, false]) for (const x of cm(-1.05, 1.05)) {
    const s = sweep(solids, x, inward, run);
    if (s.passed) passes++;
    places += s.path.length;
    for (const q of s.path) sum += q[0] * 31 + q[1];
  }
  return `${passes} of 844 pass, ${places} places, sum ${sum.toFixed(6)}`;
};
/** The greatest distance between two sweeps, place by place; Infinity when they differ in outcome or in length. */
const apart = (a: Sweep, b: Sweep): number => {
  if (a.passed !== b.passed || a.path.length !== b.path.length) return Infinity;
  let worst = 0;
  for (let i = 0; i < a.path.length; i++) worst = Math.max(worst, Math.abs(a.path[i][0] - b.path[i][0]), Math.abs(a.path[i][1] - b.path[i][1]));
  return worst;
};
const open = (solids: readonly BoxCollider[], x: number, z: number): boolean =>
  resolveHorizontalCollision(x, FLOOR, z, RADIUS - 1e-6, live.eyeHeightM, solids as BoxCollider[]).collidedWith.length === 0;

describe('canyon mouth, rock 6 as one collider with a convex outline', () => {
  it('keeps one collider for each solid of world/layout.json: same count, same ids, same order; rock 6 keeps its centre and size', () => {
    const solids = LAYOUT_AREAS.reduce((sum, area) => sum + area.solids.length, 0);
    expect(installed.length).toBe(solids);
    expect(outlined.length).toBe(solids);
    expect(outlined.map((c) => c.id)).toEqual(installed.map((c) => c.id));
    outlined.forEach((c, i) => {
      if (c.name === CUT_ROCK_NAME) return;
      expect(c).toBe(installed[i]);
      expect((c as FootprintCollider).footprint).toBeUndefined();
    });
    expect(outlined.filter((c) => c.footprint)).toHaveLength(1);
    const { footprint, ...rest } = mine;
    expect(rest).toEqual(rock6);
    // five corners, convex, inside the box, and less than the box by the cut corner alone
    expect(footprint).toHaveLength(5);
    let area = 0;
    for (let i = 0; i < 5; i++) {
      const [a, b, c] = [outline[i], outline[(i + 1) % 5], outline[(i + 2) % 5]];
      area += (a[0] * b[1] - b[0] * a[1]) / 2;
      expect((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])).toBeGreaterThan(0);
      expect(Math.abs(a[0] - rock6.centre[0])).toBeLessThanOrEqual(rock6.size[0] / 2 + 1e-12);
      expect(Math.abs(a[1] - rock6.centre[2])).toBeLessThanOrEqual(rock6.size[2] / 2 + 1e-12);
    }
    expect(area).toBeCloseTo(rock6.size[0] * rock6.size[2] - (CUT_LEG_M * CUT_LEG_M) / 2, 9);
    expect(outline[2]).toEqual([-0.4, expect.closeTo(11.26, 9)]);
    expect(outline[3]).toEqual([expect.closeTo(-0.74, 9), 11.6]);
  });

  it('an outline answers as a box answers: with the whole box for its outline, rock 6 gives the installed sweeps and the installed pushes', () => {
    let worst = 0;
    for (const run of [false, true]) for (const inward of [true, false]) for (const x of cm(-1.05, 1.05)) {
      worst = Math.max(worst, apart(sweep(wholeBox, x, inward, run), sweep(installed, x, inward, run)));
    }
    expect(worst).toBeLessThan(1e-9);
    // and place by place round the rock, the body's middle inside it as well as outside
    let worstPush = 0;
    let knifeEdges = 0;
    let tossUps = 0;
    let places = 0;
    const box = [rock6];
    const asOutline = [wholeBox.find((c) => c.name === CUT_ROCK_NAME)!];
    for (const x of cm(rock6.centre[0] - 0.8, rock6.centre[0] + 0.8)) for (const z of cm(rock6.centre[2] - 0.7, rock6.centre[2] + 0.7)) {
      // with its middle inside the rock and exactly as deep below two sides, which side the body is put out through is
      // a toss-up, and box and outline toss differently; those places are left out (no body's middle gets inside: below)
      const [dx, dz] = [x - rock6.centre[0], z - rock6.centre[2]];
      const depths = [rock6.size[0] / 2 - dx, rock6.size[0] / 2 + dx, rock6.size[2] / 2 - dz, rock6.size[2] / 2 + dz].sort((p, q) => p - q);
      if (depths[0] > -1e-9 && depths[1] - depths[0] < 1e-9) {
        tossUps++;
        continue;
      }
      places++;
      const a = ordinary(x, FLOOR, z, RADIUS, live.eyeHeightM, box);
      const b = resolveHorizontalCollision(x, FLOOR, z, RADIUS, live.eyeHeightM, asOutline);
      // touched or not may differ only where the body is exactly its radius away, and then nothing is moved
      if (b.collidedWith.length !== a.collidedWith.length) knifeEdges++;
      worstPush = Math.max(worstPush, Math.abs(a.x - b.x), Math.abs(a.z - b.z));
    }
    expect(worstPush).toBeLessThan(1e-9);
    // the same conditions as a box: not met above the body's height band, nor when switched off
    for (const solids of [box, asOutline, [mine]]) {
      expect(resolveHorizontalCollision(-0.9, FLOOR + 0.5, 11.2, RADIUS, live.eyeHeightM, solids).collidedWith).toEqual([]);
      expect(resolveHorizontalCollision(-0.9, FLOOR, 11.2, RADIUS, live.eyeHeightM, solids.map((c) => ({ ...c, active: false }))).collidedWith).toEqual([]);
      expect(resolveHorizontalCollision(-0.9, FLOOR, 11.2, RADIUS, live.eyeHeightM, solids).collidedWith).toEqual([CUT_ROCK_NAME]);
    }
    console.info(`[rock-footprint] whole-box outline against the installed box: sweeps apart at most ${worst.toExponential(1)} m, pushes ${worstPush.toExponential(1)} m (${knifeEdges} places exactly a radius away, told apart as touched or not, moved by neither; ${places} places compared, ${tossUps} toss-ups inside the rock left out)`);
  });

  it('nearest stop walking in on the left: 0.40 m off the middle on the installed box, 0.85 m with the outline; what stopped between them passes', () => {
    const before = nearestStop(installed, -1, true);
    const after = nearestStop(outlined, -1, true);
    expect(before.x).toBeCloseTo(-0.4, 9);
    expect(before.at[1]).toBeCloseTo(11.8, 6);
    expect(air(before.at)).toBeGreaterThan(0.17);
    expect(after.x).toBeCloseTo(-0.85, 9);
    expect(after.at[1]).toBeCloseTo(11.92, 6); // rock 8's face, not rock 6
    expect(air(after.at)).toBeLessThan(0.08);
    for (const run of [false, true]) for (const x of cm(-0.84, -0.4)) {
      expect(sweep(installed, x, true, run).passed).toBe(false);
      const s = sweep(outlined, x, true, run);
      expect(s.passed).toBe(true);
      expect(s.end[0]).toBeCloseTo(-0.2, 6);
    }
    console.info(`[rock-footprint] nearest left stop walking in: installed start ${before.x} at (${before.at[0].toFixed(3)}, ${before.at[1].toFixed(3)}) air ${air(before.at).toFixed(3)} m; outlined start ${after.x} at (${after.at[0].toFixed(3)}, ${after.at[1].toFixed(3)}) air ${air(after.at).toFixed(3)} m`);
  });

  it('controls: the right side and the middle walking in are the installed sweeps', () => {
    let worst = 0;
    for (const run of [false, true]) {
      for (const x of cm(-0.19, 1.05)) worst = Math.max(worst, apart(sweep(outlined, x, true, run), sweep(installed, x, true, run)));
      // left of what rock 8 turns aside: the same stops
      for (const x of cm(-1.05, -0.85)) worst = Math.max(worst, apart(sweep(outlined, x, true, run), sweep(installed, x, true, run)));
      // between the middle lane and the installed corner: pass before and after, leaving at the same place
      for (const x of cm(-0.39, -0.2)) {
        const [b, a] = [sweep(installed, x, true, run), sweep(outlined, x, true, run)];
        expect(b.passed && a.passed).toBe(true);
        expect(a.end[0]).toBeCloseTo(b.end[0], 6);
      }
      const middle = sweep(outlined, 0, true, run);
      expect(middle.passed).toBe(true);
      expect(Math.max(...middle.path.map(([x]) => Math.abs(x)))).toBeLessThan(1e-9);
    }
    expect(worst).toBeLessThan(1e-9);
    const right = nearestStop(outlined, 1, true);
    expect(right.x).toBeCloseTo(0.65, 9);
    expect(right.at).toEqual(nearestStop(installed, 1, true).at);
    console.info(`[rock-footprint] controls walking in (right, middle, far left): apart at most ${worst.toExponential(1)} m; right stop start ${right.x} at (${right.at[0].toFixed(3)}, ${right.at[1].toFixed(3)}) air ${air(right.at).toFixed(3)} m`);
  });

  it('outward approach: every sweep from the court toward the camp is the installed sweep', () => {
    let worst = 0;
    let passes = 0;
    for (const run of [false, true]) for (const x of cm(-1.05, 1.05)) {
      const s = sweep(outlined, x, false, run);
      if (s.passed && !run) passes++;
      worst = Math.max(worst, apart(s, sweep(installed, x, false, run)));
    }
    expect(worst).toBeLessThan(1e-9);
    const [left, right] = [nearestStop(outlined, -1, false), nearestStop(outlined, 1, false)];
    expect(left).toEqual(nearestStop(installed, -1, false));
    expect(right).toEqual(nearestStop(installed, 1, false));
    console.info(`[rock-footprint] walking out: ${passes} of 211 starts pass, apart from installed at most ${worst.toExponential(1)} m; nearest stops left start ${left.x} at (${left.at[0].toFixed(3)}, ${left.at[1].toFixed(3)}) air ${air(left.at).toFixed(3)} m, right start ${right.x} at (${right.at[0].toFixed(3)}, ${right.at[1].toFixed(3)}) air ${air(right.at).toFixed(3)} m`);
  });

  it('how deep the body already comes into drawn rock is not made deeper, on the sweeps or at any place it can stand', () => {
    // on the sweeps
    const deepest = (solids: readonly BoxCollider[]): { air: number; at: Point } => {
      let least = { air: Infinity, at: [0, 0] as Point };
      for (const inward of [true, false]) for (const x of cm(-1.05, 1.05)) for (const q of sweep(solids, x, inward).path) {
        if (q[1] < 10 || q[1] > 12.2) continue;
        const a = air(q);
        if (a < least.air) least = { air: a, at: q };
      }
      return least;
    };
    const [before, after] = [deepest(installed), deepest(outlined)];
    expect(after.air).toBeGreaterThanOrEqual(before.air - 1e-4);
    expect(before.air).toBeGreaterThan(-0.08);
    // at every place the body can stand, wall to wall, on a net of one centimetre
    const standing = (solids: readonly BoxCollider[]): { air: number; at: Point; under: number } => {
      let least = { air: Infinity, at: [0, 0] as Point, under: 0 };
      for (const x of cm(-1.3, 1.3)) for (const z of cm(10.2, 12.2)) {
        if (!open(solids, x, z)) continue;
        const a = air([x, z]);
        if (a < 0) least.under++;
        if (a < least.air) least = { ...least, air: a, at: [x, z] };
      }
      return least;
    };
    const [stoodBefore, stoodAfter] = [standing(installed), standing(outlined)];
    expect(stoodAfter.air).toBe(stoodBefore.air);
    expect(stoodAfter.at).toEqual(stoodBefore.at);
    expect(stoodAfter.under).toBe(stoodBefore.under);
    // what the outline opens holds no drawn rock; nothing is closed; all of it lies by the old corner
    let opened = 0;
    let closed = 0;
    let least = Infinity;
    let farthest = 0;
    const corner: Point = [rock6.centre[0] + rock6.size[0] / 2, rock6.centre[2] + rock6.size[2] / 2];
    for (const x of cm(-1.3, 1.3)) for (const z of cm(10.2, 12.2)) {
      const [b, a] = [open(installed, x, z), open(outlined, x, z)];
      if (b && !a) closed++;
      if (!b && a) {
        opened++;
        least = Math.min(least, air([x, z]));
        farthest = Math.max(farthest, Math.hypot(x - corner[0], z - corner[1]));
      }
    }
    expect(closed).toBe(0);
    expect(opened).toBeGreaterThan(300);
    expect(least).toBeGreaterThanOrEqual(0);
    expect(farthest).toBeLessThan(CUT_LEG_M + RADIUS);
    console.info(`[rock-footprint] deepest in drawn rock on the sweeps: installed ${before.air.toFixed(4)} m at (${before.at[0].toFixed(3)}, ${before.at[1].toFixed(3)}), outlined ${after.air.toFixed(4)} m at (${after.at[0].toFixed(3)}, ${after.at[1].toFixed(3)})`);
    console.info(`[rock-footprint] deepest at any standing place: installed ${stoodBefore.air.toFixed(4)} m at (${stoodBefore.at[0]}, ${stoodBefore.at[1]}), ${stoodBefore.under} places under zero; outlined ${stoodAfter.air.toFixed(4)} m at (${stoodAfter.at[0]}, ${stoodAfter.at[1]}), ${stoodAfter.under} places under zero`);
    console.info(`[rock-footprint] places opened ${opened}, least air there ${least.toFixed(4)} m, farthest from the old corner ${farthest.toFixed(3)} m; closed ${closed}`);
  });

  it('no way through the rock or out of the route: reach from the middle grows by the opened places alone; pressed from every free side the body stays out of the outline', () => {
    const xs = cm(-1.3, 1.3);
    const zs = cm(9.8, 12.6);
    const reach = (solids: readonly BoxCollider[]): { net: Uint8Array; got: Uint8Array } => {
      const net = new Uint8Array(xs.length * zs.length);
      xs.forEach((x, i) => zs.forEach((z, j) => { if (open(solids, x, z)) net[i * zs.length + j] = 1; }));
      const got = new Uint8Array(net.length);
      const start = xs.indexOf(0) * zs.length + zs.indexOf(12.5);
      const stack = [start];
      got[start] = net[start];
      while (stack.length) {
        const at = stack.pop()!;
        const [i, j] = [Math.floor(at / zs.length), at % zs.length];
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const [ni, nj] = [i + di, j + dj];
          if (ni < 0 || nj < 0 || ni >= xs.length || nj >= zs.length) continue;
          const next = ni * zs.length + nj;
          if (net[next] && !got[next]) { got[next] = 1; stack.push(next); }
        }
      }
      return { net, got };
    };
    const [before, after] = [reach(installed), reach(outlined)];
    const count = { before: 0, after: 0, lost: 0, gainedOld: 0, gainedNew: 0 };
    for (let k = 0; k < before.got.length; k++) {
      count.before += before.got[k];
      count.after += after.got[k];
      if (before.got[k] && !after.got[k]) count.lost++;
      if (after.got[k] && !before.got[k]) { if (before.net[k]) count.gainedOld++; else count.gainedNew++; }
    }
    expect(count.lost).toBe(0);
    expect(count.gainedOld).toBe(0);
    expect(count.after).toBe(count.before + count.gainedNew);
    expect(count.gainedNew).toBeGreaterThan(300);
    let sides = 0;
    for (const run of [false, true]) for (let k = 0; k < 32; k++) {
      const a = (k / 32) * Math.PI * 2;
      const from: Point = [rock6.centre[0] + Math.cos(a), rock6.centre[2] + Math.sin(a)];
      if (ordinary(from[0], FLOOR, from[1], RADIUS, live.eyeHeightM, installed).collidedWith.length) continue; // not a place to stand
      sides++;
      const ends: Point[] = [];
      for (const solids of [installed, outlined]) {
        const sim = new WalkSimulation(config.seed, config.clock.tickHz);
        const w = sim.state.walker;
        Object.assign(w, { x: from[0], z: from[1], y: FLOOR });
        for (let tick = 0; tick < 240; tick++) {
          w.yaw = Math.atan2(-(rock6.centre[0] - w.x), -(rock6.centre[2] - w.z));
          stepLiveTicks(sim, solids, live, { forward: 1, right: 0, turn: 0, run }, 1);
          if (solids === outlined) {
            expect(within(outline, w.x, w.z)).toBe(false);
            expect(pushOutOfFootprint(w.x, w.z, RADIUS - 1e-6, outline).hit).toBe(false);
          }
          expect(air([w.x, w.z])).toBeGreaterThan(-0.08);
        }
        ends.push([w.x, w.z]);
      }
      if (!(a > 0.01 && a < Math.PI / 2 + 0.2)) {
        expect(ends[1][0]).toBeCloseTo(ends[0][0], 9);
        expect(ends[1][1]).toBeCloseTo(ends[0][1], 9);
      }
    }
    expect(sides).toBeGreaterThanOrEqual(24);
    console.info(`[rock-footprint] places reached from the middle: installed ${count.before}, outlined ${count.after}; gained and newly open ${count.gainedNew}; gained but open before ${count.gainedOld}; lost ${count.lost}; pressed from ${sides / 2} free sides of 32`);
  });

  it('the rule for a thing let go reads the outline as it reads a box: in the cut corner the hand is in free air, inside the outline it is in a solid', () => {
    // src/walk/live-step.ts, dropHeldLive: the walker's own test in a band no taller than the hand; a point inside a
    // solid is pushed further than the body's radius
    const pushed = (x: number, z: number, solids: readonly BoxCollider[]): number => {
      const r = resolveHorizontalCollision(x, rock6.centre[1] - 0.15, z, RADIUS, 0.15, solids as BoxCollider[]);
      return Math.hypot(r.x - x, r.z - z);
    };
    // a hand's place in the corner that was cut, 0.05 m in from each of the box's two sides
    const inCorner: Point = [rock6.centre[0] + rock6.size[0] / 2 - 0.05, rock6.centre[2] + rock6.size[2] / 2 - 0.05];
    expect(pushed(inCorner[0], inCorner[1], installed)).toBeGreaterThan(RADIUS);
    expect(pushed(inCorner[0], inCorner[1], outlined)).toBeLessThan(RADIUS);
    // the rock's middle: in a solid both ways, and pushed alike
    expect(pushed(rock6.centre[0], rock6.centre[2] + 0.1, outlined)).toBeGreaterThan(RADIUS);
    expect(pushed(rock6.centre[0], rock6.centre[2] + 0.1, outlined)).toBeCloseTo(pushed(rock6.centre[0], rock6.centre[2] + 0.1, installed), 9);
  });

  it('the shape to draw for it in the colliders view stands where the box stands, less the corner', () => {
    const geometry = footprintPrismGeometry(mine);
    const box = geometry.boundingBox!;
    expect(box.max.x - box.min.x).toBeCloseTo(rock6.size[0], 6);
    expect(box.max.y - box.min.y).toBeCloseTo(rock6.size[1], 6);
    expect(box.max.z - box.min.z).toBeCloseTo(rock6.size[2], 6);
    expect((box.max.x + box.min.x) / 2).toBeCloseTo(0, 6);
    expect((box.max.z + box.min.z) / 2).toBeCloseTo(0, 6);
    const p = geometry.getAttribute('position');
    expect(p.count).toBe(10);
    expect(geometry.getIndex()!.count).toBe((5 * 2 + 3 * 2) * 3);
    // no corner of it in the corner that was cut
    for (let i = 0; i < p.count; i++) expect(p.getX(i) + p.getZ(i)).toBeLessThanOrEqual(rock6.size[0] / 2 + rock6.size[2] / 2 - CUT_LEG_M + 1e-6);
    geometry.dispose();
  });

  it('agrees with the three boxes of round 7: the same starts pass and stop, ending at the same places', () => {
    let worstEnd = 0;
    let worstTicks = 0;
    for (const run of [false, true]) for (const inward of [true, false]) for (const x of cm(-1.05, 1.05)) {
      const [a, b] = [sweep(outlined, x, inward, run), sweep(threeBoxes, x, inward, run)];
      expect(a.passed).toBe(b.passed);
      worstTicks = Math.max(worstTicks, Math.abs(a.path.length - b.path.length));
      // a pass ends on the first tick over the line, so compare where it leaves across the route, and a stop where it stands
      worstEnd = Math.max(worstEnd, Math.abs(a.end[0] - b.end[0]), a.passed ? 0 : Math.abs(a.end[1] - b.end[1]));
    }
    expect(worstEnd).toBeLessThan(1e-6);
    expect(worstTicks).toBeLessThanOrEqual(2);
    console.info(`[rock-footprint] digest, installed: ${digest(installed)}`);
    console.info(`[rock-footprint] digest, outlined: ${digest(outlined)}`);
    console.info(`[rock-footprint] outline against round 7's three boxes, all 844 sweeps: same passes and stops; ends apart at most ${worstEnd.toExponential(1)} m; lengths apart at most ${worstTicks} ticks`);
  });
});
