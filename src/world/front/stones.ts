// Front quality round 6 (staging in code, stand-in): the broken stones at the slot's rim and over the entrance.
// Each is a faceted solid (the hull of a block with corners knocked off), set overlapping its neighbours, painted by
// vertex with its own tone, its fresh breaks, sand lodged on its top, and shade where another stone stands between
// it and the sun. Deterministic from the seed; no asset, no Math.random.

import * as THREE from 'three';
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js';
import { SeededRandom, type RandomStream } from '../../core/random';
import { FRONT_SUN_DIR } from './shade';
import {
  FRONT_R6_COURT_Z_HIGH,
  FRONT_R6_COURT_Z_LOW,
  FRONT_R6_HEAD_Y,
  FRONT_R6_RIM_LINE,
  FRONT_R6_STONES,
} from './r6';

type Rgb = readonly [number, number, number];

const PALE_A: Rgb = [242, 220, 194];
const PALE_B: Rgb = [224, 190, 156];
const RED_A: Rgb = [196, 112, 76];
const RED_B: Rgb = [140, 72, 50];
const VARNISH: Rgb = [92, 50, 38];
const SAND: Rgb = [238, 200, 158];

function lin(v: number): number {
  const c = Math.max(0, Math.min(255, v)) / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}
function mix3(a: Rgb, b: Rgb, t: number): Rgb {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}
function sstep(a: number, b: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
function hash(a: number, b: number, c: number): number {
  let h = (Math.round(a * 977) * 374761393 + Math.round(b * 977) * 668265263 + Math.round(c * 977) * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** One stone as placed: where, how big, how turned, which rock, and what may not be crossed. */
export interface FrontStone {
  readonly centre: readonly [number, number, number];
  readonly half: readonly [number, number, number];
  readonly turnY: number;
  readonly turnZ: number;
  /** 0: the pale stone over the entrance; 1: the slot's red-brown rock. */
  readonly rock: 0 | 1;
  readonly tone: number;
  /** How far the pale stone is the red cliff's (the cliff's face either side of the recess). */
  readonly red?: number;
  /** How far the block leans: its top stands this far to the right of its foot, by its height. */
  readonly shear?: number;
  /** A rim stone: its side (-1, 1); it is cut at the rim's line and at the court's. 0: not a rim stone. */
  readonly rimSide: number;
}

/** The places of the stones: a broken wall of blocks, ledges and fragments over the lintel, and the two rims. */
export function frontR6Stones(seed: number): FrontStone[] {
  if (!FRONT_R6_STONES) return [];
  const out: FrontStone[] = [];
  const r = new SeededRandom(seed).stream('front.r6.stones');
  // over the entrance, and on the cliff's face either side of it: the rock is parted by cracks into uneven masses
  // (a field cut again and again, across or upright, never evenly), each standing a little before or behind its
  // neighbours and overlapping them; some carry a ledge slab or a fallen fragment
  const part = (x0: number, x1: number, y0: number, y1: number, z0: number, depth: number, out2: FrontStone[], red = 0): void => {
    const w = x1 - x0;
    const h = y1 - y0;
    const big = w > 2.0 || h > 1.5;
    if (big || (w > 0.9 && h > 0.7 && r.next() < 0.55)) {
      if (w / 1.35 > h ? r.next() < 0.85 : r.next() < 0.2) {
        const c = x0 + w * r.range(0.32, 0.68);
        part(x0, c, y0, y1, z0, depth + 1, out2, red);
        part(c, x1, y0, y1, z0, depth + 1, out2, red);
      } else {
        const c = y0 + h * r.range(0.32, 0.68);
        part(x0, x1, y0, c, z0, depth + 1, out2, red);
        part(x0, x1, c, y1, z0, depth + 1, out2, red);
      }
      return;
    }
    if (r.next() < 0.06) return; // a mass lost: the rock behind shows, dark
    const proud = r.next() < 0.22 ? r.range(0.2, 0.32) : r.range(0.1, 0.19);
    out2.push({
      centre: [(x0 + x1) / 2, (y0 + y1) / 2, z0 + proud * 0.5 + r.range(0, 0.04)],
      half: [w * 0.54, h * 0.535, proud],
      turnY: r.range(-0.06, 0.06),
      turnZ: r.range(-0.07, 0.07),
      rock: 0,
      tone: r.next(),
      red,
      shear: r.range(-0.16, 0.16),
      rimSide: 0,
    });
    if (w > 0.8 && r.next() < 0.3) {
      out2.push({
        centre: [x0 + w * r.range(0.3, 0.7), y0 + r.range(-0.02, 0.05), z0 + 0.2 + r.range(0, 0.08)],
        half: [w * r.range(0.22, 0.42), r.range(0.05, 0.1), r.range(0.14, 0.2)],
        turnY: r.range(-0.12, 0.12),
        turnZ: r.range(-0.05, 0.05),
        rock: 0,
        tone: r.next(),
        rimSide: 0,
      });
    }
    if (r.next() < 0.14) {
      const f = r.range(0.07, 0.15);
      out2.push({
        centre: [x0 + w * r.range(0.2, 0.8), y1 + f * 0.4, z0 + 0.16 + r.range(0, 0.1)],
        half: [f * r.range(1, 1.7), f, f * r.range(0.8, 1.2)],
        turnY: r.range(-0.8, 0.8),
        turnZ: r.range(-0.2, 0.2),
        rock: 0,
        tone: r.next(),
        rimSide: 0,
      });
    }
  };
  part(-2.28, 2.28, 4.42, 9.9, 0.6, 0, out);
  part(-3.48, -2.2, 3.95, 9.9, 1.1, 0, out, 0.62);
  part(2.2, 3.48, 3.95, 9.9, 1.1, 0, out, 0.62);
  // the slot's two rims: a front column at the corner, and a second one behind it, further into the slot
  for (const s of [-1, 1]) {
    let top = -1.3;
    while (top < 9.8) {
      const h = r.range(0.55, 1.45);
      const hx = r.range(0.16, 0.34);
      const back = r.next() < 0.4 ? r.range(0.16, 0.36) : r.range(0, 0.08);
      out.push({
        centre: [s * (FRONT_R6_RIM_LINE + hx * 0.8 + back), top + h / 2, r.range(9.95, 10.4)],
        half: [hx, h * 0.56, r.range(0.28, 0.55)],
        turnY: r.range(-0.3, 0.3),
        turnZ: r.range(-0.07, 0.07),
        rock: 1,
        tone: r.next(),
        rimSide: s,
      });
      top += h - r.range(0.04, 0.16);
    }
    top = -1.3;
    while (top < 9.8) {
      const h = r.range(0.8, 1.8);
      const hx = r.range(0.2, 0.36);
      out.push({
        centre: [s * (FRONT_R6_RIM_LINE + 0.1 + hx * 0.8 + r.range(0, 0.25)), top + h / 2, r.range(10.6, 11.2)],
        half: [hx, h * 0.55, r.range(0.35, 0.6)],
        turnY: r.range(-0.22, 0.22),
        turnZ: r.range(-0.05, 0.05),
        rock: 1,
        tone: r.next() * 0.7,
        rimSide: s,
      });
      top += h - r.range(0.05, 0.2);
    }
  }
  return out;
}

/** The hull of a block whose corners are knocked off unevenly and whose faces are a little broken. */
function stoneHull(st: FrontStone, r: RandomStream): THREE.Vector3[] {
  const [hx, hy, hz] = st.half;
  const pts: THREE.Vector3[] = [];
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      for (const sz of [-1, 1]) {
        if (r.next() < (st.rimSide !== 0 ? 0.6 : 0.45)) {
          // a knocked corner: three points along its edges instead of the corner itself
          const k = r.range(0.14, 0.5);
          pts.push(new THREE.Vector3(sx * hx * (1 - k * r.range(0.5, 1)), sy * hy, sz * hz));
          pts.push(new THREE.Vector3(sx * hx, sy * hy * (1 - k * r.range(0.4, 1)), sz * hz));
          pts.push(new THREE.Vector3(sx * hx, sy * hy, sz * hz * (1 - k * r.range(0.5, 1))));
        } else {
          pts.push(new THREE.Vector3(sx * hx * r.range(0.86, 1), sy * hy * r.range(0.88, 1), sz * hz * r.range(0.8, 1)));
        }
      }
    }
  }
  // each face a little broken: a point or two standing just proud of it, off its middle
  const axes: Array<readonly [number, number, number]> = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  for (const a of axes) {
    const n = 1 + r.int(2);
    for (let i = 0; i < n; i++) {
      const u = r.range(-0.6, 0.6);
      const v = r.range(-0.6, 0.6);
      const o = 1 + r.range(0.02, 0.1);
      if (a[0] !== 0) pts.push(new THREE.Vector3(a[0] * hx * o, u * hy, v * hz));
      else if (a[1] !== 0) pts.push(new THREE.Vector3(u * hx, a[1] * hy * (1 + (o - 1) * 0.4), v * hz));
      else pts.push(new THREE.Vector3(u * hx, v * hy, a[2] * hz * o));
    }
  }
  const e = new THREE.Euler(0, st.turnY, st.turnZ, 'YZX');
  const shear = st.shear ?? 0;
  for (const p of pts) {
    p.x += shear * p.y;
    p.applyEuler(e);
    p.x += st.centre[0];
    p.y += st.centre[1];
    p.z += st.centre[2];
  }
  if (st.rimSide !== 0) {
    // never inside the rim's line; a stone that reaches below head height never stands out into the court at all
    // (the hull of points behind a line stays behind it)
    let low = Infinity;
    for (const p of pts) low = Math.min(low, p.y);
    const zMin = low < FRONT_R6_HEAD_Y ? FRONT_R6_COURT_Z_LOW : FRONT_R6_COURT_Z_HIGH;
    for (const p of pts) {
      if (p.x * st.rimSide < FRONT_R6_RIM_LINE) p.x = st.rimSide * FRONT_R6_RIM_LINE;
      if (p.z < zMin) p.z = zMin;
    }
  }
  return pts;
}

/** Splits every triangle with an edge longer than `maxEdge` in four (so the paint has somewhere to change). */
function refine(tri: number[], maxEdge: number, passes: number): number[] {
  let cur = tri;
  for (let pass = 0; pass < passes; pass++) {
    const next: number[] = [];
    let split = false;
    for (let i = 0; i < cur.length; i += 9) {
      const a = [cur[i], cur[i + 1], cur[i + 2]];
      const b = [cur[i + 3], cur[i + 4], cur[i + 5]];
      const c = [cur[i + 6], cur[i + 7], cur[i + 8]];
      const longest = Math.max(
        Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]),
        Math.hypot(b[0] - c[0], b[1] - c[1], b[2] - c[2]),
        Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]),
      );
      if (longest <= maxEdge) {
        next.push(...a, ...b, ...c);
        continue;
      }
      split = true;
      const ab = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
      const bc = [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2, (b[2] + c[2]) / 2];
      const ca = [(c[0] + a[0]) / 2, (c[1] + a[1]) / 2, (c[2] + a[2]) / 2];
      next.push(...a, ...ab, ...ca, ...ab, ...b, ...bc, ...ca, ...bc, ...c, ...ab, ...bc, ...ca);
    }
    cur = next;
    if (!split) break;
  }
  return cur;
}

interface Built {
  readonly stone: FrontStone;
  readonly coarse: Float32Array; // the hull's own triangles, for the shade test
  readonly min: readonly [number, number, number];
  readonly max: readonly [number, number, number];
  readonly fine: number[];
}

/** Whether the way from `o` toward the sun is stopped by a triangle of `b` within `reach`. */
function stopped(o: readonly [number, number, number], b: Built, reach: number): boolean {
  const d = FRONT_SUN_DIR;
  // the box first
  let t0 = 0.02;
  let t1 = reach;
  for (let k = 0; k < 3; k++) {
    const inv = 1 / (Math.abs(d[k]) < 1e-9 ? 1e-9 : d[k]);
    let a = (b.min[k] - o[k]) * inv;
    let c = (b.max[k] - o[k]) * inv;
    if (a > c) [a, c] = [c, a];
    t0 = Math.max(t0, a);
    t1 = Math.min(t1, c);
    if (t0 > t1) return false;
  }
  const t = b.coarse;
  for (let i = 0; i < t.length; i += 9) {
    const e1x = t[i + 3] - t[i];
    const e1y = t[i + 4] - t[i + 1];
    const e1z = t[i + 5] - t[i + 2];
    const e2x = t[i + 6] - t[i];
    const e2y = t[i + 7] - t[i + 1];
    const e2z = t[i + 8] - t[i + 2];
    const px = d[1] * e2z - d[2] * e2y;
    const py = d[2] * e2x - d[0] * e2z;
    const pz = d[0] * e2y - d[1] * e2x;
    const det = e1x * px + e1y * py + e1z * pz;
    if (Math.abs(det) < 1e-10) continue;
    const sx = o[0] - t[i];
    const sy = o[1] - t[i + 1];
    const sz = o[2] - t[i + 2];
    const u = (sx * px + sy * py + sz * pz) / det;
    if (u < 0 || u > 1) continue;
    const qx = sy * e1z - sz * e1y;
    const qy = sz * e1x - sx * e1z;
    const qz = sx * e1y - sy * e1x;
    const v = (d[0] * qx + d[1] * qy + d[2] * qz) / det;
    if (v < 0 || u + v > 1) continue;
    const dist = (e2x * qx + e2y * qy + e2z * qz) / det;
    if (dist > 0.02 && dist < reach) return true;
  }
  return false;
}

/**
 * The stones as painted solids (place, flat normal, colour by vertex), ready to be joined into the rock.
 * `floorAt` gives the walker's floor under a place (for the dust at a stone's foot).
 */
export function buildFrontR6Stones(seed: number, floorAt: (z: number) => number): THREE.BufferGeometry[] {
  const stones = frontR6Stones(seed);
  if (stones.length === 0) return [];
  const r = new SeededRandom(seed).stream('front.r6.hulls');
  const built: Built[] = [];
  for (const st of stones) {
    const hull = new ConvexGeometry(stoneHull(st, r));
    const p = hull.attributes.position.array as Float32Array;
    const coarse = new Float32Array(p);
    hull.dispose();
    const min: [number, number, number] = [Infinity, Infinity, Infinity];
    const max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < coarse.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        min[k] = Math.min(min[k], coarse[i + k]);
        max[k] = Math.max(max[k], coarse[i + k]);
      }
    }
    built.push({ stone: st, coarse, min, max, fine: refine(Array.from(coarse), 0.5, 1) });
  }
  const out: THREE.BufferGeometry[] = [];
  built.forEach((b, bi) => {
    const st = b.stone;
    const n = b.fine.length / 3;
    const pos = new Float32Array(b.fine);
    const nrm = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const e = new THREE.Euler(0, st.turnY, st.turnZ, 'YZX');
    const inv = new THREE.Quaternion().setFromEuler(e).invert();
    const local = new THREE.Vector3();
    for (let i = 0; i < n * 3; i += 9) {
      const ux = pos[i + 3] - pos[i];
      const uy = pos[i + 4] - pos[i + 1];
      const uz = pos[i + 5] - pos[i + 2];
      const vx = pos[i + 6] - pos[i];
      const vy = pos[i + 7] - pos[i + 1];
      const vz = pos[i + 8] - pos[i + 2];
      let fx = uy * vz - uz * vy;
      let fy = uz * vx - ux * vz;
      let fz = ux * vy - uy * vx;
      const fl = Math.hypot(fx, fy, fz) || 1;
      fx /= fl;
      fy /= fl;
      fz /= fl;
      // a facet that lies along none of the block's own faces is a break: fresher, paler
      local.set(fx, fy, fz).applyQuaternion(inv);
      const along = Math.max(Math.abs(local.x), Math.abs(local.y), Math.abs(local.z));
      const broken = sstep(0.93, 0.74, along);
      const facet = hash(fx + bi, fy, fz);
      for (let k = i; k < i + 9; k += 3) {
        nrm[k] = fx;
        nrm[k + 1] = fy;
        nrm[k + 2] = fz;
        const x = pos[k];
        const y = pos[k + 1];
        const z = pos[k + 2];
        let c: Rgb;
        if (st.rock === 0) {
          // the pale stone; higher up it goes over into the red cliff, as the rock behind it does
          const pale = mix3(PALE_B, PALE_A, 0.15 + 0.85 * st.tone);
          const red = mix3(RED_B, RED_A, 0.3 + 0.6 * st.tone);
          c = mix3(red, pale, sstep(11, 6.5, y) * (1 - (st.red ?? 0)));
          c = mix3(c, VARNISH, 0.3 * sstep(0.72, 0.95, hash(bi, 3, 1)) * (1 - broken));
          c = mix3(c, PALE_A, 0.45 * broken);
        } else {
          c = mix3(RED_B, RED_A, 0.1 + 0.8 * st.tone);
          c = mix3(c, VARNISH, 0.45 * sstep(0.55, 0.9, hash(bi, 5, 2)) * (1 - broken));
          c = mix3(c, [214, 138, 96], 0.5 * broken);
        }
        let kk = 0.9 + 0.16 * facet;
        // under-faces are darker; the stone's foot is in the shade of what it stands on
        kk *= 1 - 0.3 * sstep(-0.15, -0.7, fy);
        kk *= 1 - 0.22 * sstep(b.min[1] + 0.14, b.min[1], y);
        // shade where another stone stands between this place and the sun, or holds this place inside itself
        const o: [number, number, number] = [x + fx * 0.015, y + fy * 0.015, z + fz * 0.015];
        let dark = 0;
        for (let j = 0; j < built.length && dark < 1; j++) {
          if (j === bi) continue;
          const q = built[j];
          if (o[0] > q.min[0] + 0.03 && o[0] < q.max[0] - 0.03 && o[1] > q.min[1] + 0.03 && o[1] < q.max[1] - 0.03 && o[2] > q.min[2] + 0.03 && o[2] < q.max[2] - 0.03) dark = Math.max(dark, 0.75);
          else if (stopped(o, q, 2.5)) dark = Math.max(dark, 0.6);
        }
        kk *= 1 - 0.5 * dark;
        c = [c[0] * kk, c[1] * kk, c[2] * kk];
        // sand lodged on tops; dust at the foot of what stands in the sand
        c = mix3(c, SAND, 0.5 * sstep(0.7, 0.95, fy) * (1 - dark));
        const foot = floorAt(z);
        c = mix3(c, SAND, 0.32 * sstep(foot + 0.4, foot + 0.05, y));
        col[k] = lin(c[0]);
        col[k + 1] = lin(c[1]);
        col[k + 2] = lin(c[2]);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    out.push(g);
  });
  return out;
}

/**
 * How far the rock at a place stands behind the stones (1 right behind them): there it is painted darker, so the
 * gaps between stones read as joints and hollows.
 */
export function frontR6Behind(x: number, y: number, z: number): number {
  if (!FRONT_R6_STONES) return 0;
  const over = sstep(3.6, 3.45, Math.abs(x)) * sstep(Math.abs(x) > 2.2 ? 3.9 : 4.4, Math.abs(x) > 2.2 ? 4.05 : 4.55, y) * sstep(10.4, 9.6, y) * sstep(1.3, 1.15, z);
  const rim = sstep(1.2, 1.26, Math.abs(x)) * sstep(2.3, 1.9, Math.abs(x)) * sstep(9.6, 9.9, z) * sstep(11.8, 11.2, z) * sstep(10.6, 9.6, y);
  return Math.max(over, rim);
}
