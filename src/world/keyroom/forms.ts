// The key room's large forms, look round 2 (kit/08-BUILD-ORDER.md, Phase 4, step 4: large form first).
//
// What S07 shows of the room's stone and bronze as form, made in code: hewn blocks with broken edges (the
// pedestal, the hanging slab, the shelf under the gear recess), walls laid of large rough blocks with deep
// uneven joints, a close field of long thin spikes on short plain sockets, and a few thin web threads.
// The numbers stand here; the room's place and sizes stay those of world/layout.json (spec.ts).

import * as THREE from 'three';
import { keyroomNoise3 } from './look';

export const KEYROOM_FORMS = {
  /**
   * Spikes under the slab. world/layout.json names them "about 45" (ESTIMATED) and settles no spacing; S07
   * shows about ten across and six deep, close as a comb. The picture is followed: 10 x 6.
   */
  spikesAcross: 9,
  spikesDeep: 5,
  /** world/layout.json: "Spikes 0.5 to 0.7 long". S07's are long: the upper end of that range. */
  spikeLengthM: [0.5, 0.7] as readonly [number, number],
  /** How far a spike may stand off its place in the row (m): rows stay rows. */
  spikeJitterM: 0.05,
  /** How far a spike may lean from plumb (radians): 2 degrees at most. */
  spikeTiltRad: 0.0349,
  /** A spike's root across (m): about one eighth of its mean length of 0.60 m (S07). */
  spikeRootM: 0.075,
  /** The walls' facing blocks. */
  wall: {
    courseM: 0.6,
    blockM: [0.8, 1.45] as readonly [number, number],
    /** How far a block's face stands before the bottom of its joints (m). */
    proudM: 0.055,
    /** How far one side of a block may stand before the other (m): the faces are not in one plane. */
    tiltM: 0.004,
    /** Half the width of a joint, least and most (m): joints are uneven. */
    jointHalfM: [0.003, 0.007] as readonly [number, number],
    /** How far a block's edge wanders in and out along its length (m): no joint is ruled. */
    edgeWanderM: 0.006,
    /** Width of the worn band along a block's edges, least and most (m). */
    bevelM: [0.006, 0.018] as readonly [number, number],
    /** How far a block's face wanders (m). */
    wanderM: 0.003,
    /** Courses are of unequal height: shares of the mean, taken in turn. */
    courseShares: [1, 0.74, 1.2, 0.86, 1.12] as readonly number[],
    /** Radius of a knocked-off corner, most (m). */
    chipM: 0.14,
    /** Size of one facet of a block's face (m). */
    cellM: 0.22,
    /** Where the dark bottom of the joints lies before the wall (m); a block's rim dips behind it. */
    jointDepthM: 0.005,
  },
  /** The floor's flagstones: share of the walls' relief, depth of a row and size of a facet (m). */
  floorRelief: 0.4,
  floorCourseM: 0.72,
  floorCellM: 0.4,
  /** Stone hewn blocks: texture metres per tile for the projected UVs. */
  uvTileM: 1.6,
  /**
   * The shelf under the gear recess: a long block lying on the recess's sill (y -2.7, world/layout.json) and
   * standing 0.26 m out of the left wall (x -2.6), longer than the recess's opening (z -69.5 to -68.5): z -69.95 to -67.85.
   */
  shelf: { center: [-2.71, -2.8, -68.9] as readonly [number, number, number], size: [0.74, 0.24, 2.1] as readonly [number, number, number] },
  /** Web threads: radius (m). */
  threadRadiusM: 0.0016,
} as const;

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, v: number): number => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** A small seeded stream (the same numbers on every machine). */
function stream(seed: number): () => number {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9) >>> 0;
    s = Math.imul(s ^ (s >>> 13), 3266489909) >>> 0;
    return ((s ^ (s >>> 16)) >>> 0) / 4294967296;
  };
}

/** Projects UVs by each triangle's own facing, in metres, and gives every triangle its own flat normal. */
function facet(g: THREE.BufferGeometry, tileM: number, offset: readonly [number, number] = [0, 0]): THREE.BufferGeometry {
  const flat = g.index ? g.toNonIndexed() : g;
  if (flat !== g) g.dispose();
  flat.computeVertexNormals();
  const pos = flat.getAttribute('position') as THREE.BufferAttribute;
  const nor = flat.getAttribute('normal') as THREE.BufferAttribute;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const ax = Math.abs(nor.getX(i));
    const ay = Math.abs(nor.getY(i));
    const az = Math.abs(nor.getZ(i));
    let u: number;
    let v: number;
    if (ay >= ax && ay >= az) {
      u = pos.getX(i);
      v = pos.getZ(i);
    } else if (ax >= az) {
      u = pos.getZ(i);
      v = pos.getY(i);
    } else {
      u = pos.getX(i);
      v = pos.getY(i);
    }
    uv[i * 2] = u / tileM + offset[0];
    uv[i * 2 + 1] = v / tileM + offset[1];
  }
  flat.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return flat;
}

export interface HewnBlockOptions {
  readonly seed: number;
  readonly segments: readonly [number, number, number];
  /** How far a face wanders inward (m). */
  readonly wanderM: number;
  /** How far an edge or a corner is broken back at most (m). */
  readonly chipM: number;
  /** Width of the band along an edge that the breaking reaches (m). */
  readonly chipBandM: number;
  /** Noise cells per metre. */
  readonly freq: number;
  /** The top stays a flat plane; only its rim is broken. */
  readonly flatTop?: boolean;
  /** The underside stays flat and uncut. */
  readonly flatBottom?: boolean;
  /** The top is left uncut altogether (it lies against something). */
  readonly plainTop?: boolean;
}

/**
 * One rough-hewn block, centred on the origin, kept inside the box it is given: faces that wander in flat
 * chisel facets, edges broken back in stretches (deep in places, crisp in others), corners knocked off.
 */
export function createHewnBlockGeometry(w: number, h: number, d: number, o: HewnBlockOptions): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d, o.segments[0], o.segments[1], o.segments[2]);
  const pos = g.getAttribute('position') as THREE.BufferAttribute;
  const hw = w / 2;
  const hh = h / 2;
  const hd = d / 2;
  const band = Math.max(1e-4, o.chipBandM);
  const near = (half: number, v: number): number => clamp01(1 - (half - Math.abs(v)) / band);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const tx = near(hw, x);
    const tz = near(hd, z);
    let ty = near(hh, y);
    if (y < 0 && o.flatBottom) ty = 0;
    if (y > 0 && o.plainTop) ty = 0;
    // where along its edges the block is broken: slow noise, cut off below a threshold
    const slow = keyroomNoise3(x * o.freq * 0.55 + 9.1, y * o.freq * 0.55 - 3.7, z * o.freq * 0.55 + 5.3, o.seed + 11);
    const broken = smooth(-0.2, 0.55, slow);
    const fine = 0.5 + 0.5 * keyroomNoise3(x * o.freq * 2.7, y * o.freq * 2.7, z * o.freq * 2.7, o.seed + 23);
    // crisp where the edge is whole, cut deep where it is broken
    const cut = o.chipM * (0.06 + 0.94 * broken) * (0.5 + 0.5 * fine);
    const eXZ = tx * tz;
    const eXY = tx * ty;
    const eZY = tz * ty;
    let nx = x - Math.sign(x) * cut * Math.max(eXZ, eXY);
    let ny = y - Math.sign(y) * cut * 0.85 * Math.max(eXY, eZY);
    let nz = z - Math.sign(z) * cut * Math.max(eXZ, eZY);
    const wander = o.wanderM * (0.5 + 0.5 * keyroomNoise3(x * o.freq + 1.3, y * o.freq + 7.9, z * o.freq - 2.1, o.seed));
    if (Math.abs(x) >= hw - 1e-6) nx -= Math.sign(x) * wander;
    if (Math.abs(z) >= hd - 1e-6) nz -= Math.sign(z) * wander;
    if (y >= hh - 1e-6 && !o.flatTop && !o.plainTop) ny -= wander * 0.6;
    if (y <= -hh + 1e-6 && !o.flatBottom) ny += wander * 0.6;
    if (o.flatBottom && y <= -hh + 1e-6) ny = -hh;
    if (o.plainTop && y >= hh - 1e-6) ny = hh;
    pos.setXYZ(i, nx, ny, nz);
  }
  // the block touches the box it was given on every side (the layout's sizes stay true to the millimetre)
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < pos.count; i++) {
    const v = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    for (let k = 0; k < 3; k++) {
      lo[k] = Math.min(lo[k], v[k]);
      hi[k] = Math.max(hi[k], v[k]);
    }
  }
  const half = [hw, hh, hd];
  for (let i = 0; i < pos.count; i++) {
    const v = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    for (let k = 0; k < 3; k++) v[k] = -half[k] + ((v[k] - lo[k]) / (hi[k] - lo[k])) * 2 * half[k];
    pos.setXYZ(i, v[0], v[1], v[2]);
  }
  pos.needsUpdate = true;
  return facet(g, KEYROOM_FORMS.uvTileM, [(o.seed % 17) * 0.137, (o.seed % 23) * 0.091]);
}

/** An opening in a wall, in the wall's own measure: along it (u, m from its start) and in height (world y). */
export interface WallHole {
  readonly u0: number;
  readonly u1: number;
  readonly y0: number;
  readonly y1: number;
  /** A doorway: its two sides and its head are lined this deep into the wall (m). */
  readonly revealM?: number;
}

export interface BlockWallSpec {
  /** World place of the wall's start at y = 0 (the wall's plane: the bottom of the joints). */
  readonly origin: readonly [number, number, number];
  /** Unit direction along the wall. */
  readonly along: readonly [number, number, number];
  /** Unit direction out of the wall, into the room. */
  readonly out: readonly [number, number, number];
  readonly lengthM: number;
  readonly y0: number;
  readonly y1: number;
  readonly holes: readonly WallHole[];
  readonly seed: number;
  /** The direction the courses are stacked in (default: straight up). A floor of flagstones lies with `out` up. */
  readonly up?: readonly [number, number, number];
  /** Share of the walls' relief (proud, tilt, wander): flagstones lie nearly flat. Default 1. */
  readonly relief?: number;
  /** Height of a course and size of a facet (m), where they differ from the walls'. */
  readonly courseM?: number;
  readonly cellM?: number;
  /** Share of the walls' worn band along a block's edges. Default 1. */
  readonly bevel?: number;
}

/**
 * Walls laid of large rough blocks: courses of uneven blocks, each a hewn face standing before the wall's
 * plane, worn back toward its edges, its corners knocked off here and there, with joints of uneven width
 * between, and a dark sheet behind them as the bottom of the joints. One geometry each for all the walls given.
 */
export function createBlockWallGeometry(walls: readonly BlockWallSpec[]): {
  geometry: THREE.BufferGeometry;
  joints: THREE.BufferGeometry;
  blocks: number;
} {
  const f = KEYROOM_FORMS.wall;
  const positions: number[] = [];
  const uvs: number[] = [];
  const normals: number[] = [];
  const backing: number[] = [];
  let blocks = 0;
  for (const wall of walls) {
    const rnd = stream(wall.seed * 7919 + 13);
    const A = new THREE.Vector3(...wall.along);
    const O = new THREE.Vector3(...wall.origin);
    const N = new THREE.Vector3(...wall.out);
    const up = new THREE.Vector3(...(wall.up ?? [0, 1, 0]));
    const relief = wall.relief ?? 1;
    const courseM = wall.courseM ?? f.courseM;
    const cellM = wall.cellM ?? f.cellM;
    // winding: a triangle (u, y) -> (u+, y) -> (u, y+) faces along x up; turn it if that is not `out`
    const flip = new THREE.Vector3().crossVectors(A, up).dot(N) < 0;
    const at = (u: number, y: number, depth: number): THREE.Vector3 =>
      new THREE.Vector3().copy(O).addScaledVector(A, u).addScaledVector(up, y).addScaledVector(N, depth);

    const breaks = new Set<number>([wall.y0, wall.y1]);
    for (const h of wall.holes) {
      if (h.y0 > wall.y0 && h.y0 < wall.y1) breaks.add(h.y0);
      if (h.y1 > wall.y0 && h.y1 < wall.y1) breaks.add(h.y1);
    }
    const ys = [...breaks].sort((a, b) => a - b);
    for (let b = 0; b + 1 < ys.length; b++) {
      const n = Math.max(1, Math.round((ys[b + 1] - ys[b]) / courseM));
      const shares = Array.from({ length: n }, (_, c) => f.courseShares[(c + b * 2 + wall.seed) % f.courseShares.length]);
      const shareSum = shares.reduce((a, v) => a + v, 0);
      let c1 = ys[b];
      for (let c = 0; c < n; c++) {
        const c0 = c1;
        c1 = c === n - 1 ? ys[b + 1] : c0 + ((ys[b + 1] - ys[b]) * shares[c]) / shareSum;
        // what is left of the wall's length in this course
        let spans: Array<[number, number]> = [[0, wall.lengthM]];
        for (const h of wall.holes) {
          if (!(h.y0 < c1 - 1e-4 && h.y1 > c0 + 1e-4)) continue;
          const next: Array<[number, number]> = [];
          for (const [s, e] of spans) {
            if (h.u1 <= s || h.u0 >= e) next.push([s, e]);
            else {
              if (h.u0 - s > 0.05) next.push([s, h.u0]);
              if (e - h.u1 > 0.05) next.push([h.u1, e]);
            }
          }
          spans = next;
        }
        for (const [s, e] of spans) {
          // the bottom of the joints: one dark sheet a hair before the wall, behind this stretch of the course
          const jd = f.jointDepthM * relief;
          const q = [at(s, c0, jd), at(e, c0, jd), at(s, c1, jd), at(e, c1, jd)];
          for (const k of flip ? [0, 2, 1, 1, 2, 3] : [0, 1, 2, 1, 3, 2]) backing.push(q[k].x, q[k].y, q[k].z);
          let p = s;
          let first = true;
          while (p < e - 1e-4) {
            let len = f.blockM[0] + (f.blockM[1] - f.blockM[0]) * rnd();
            if (first) len *= 0.45 + 0.55 * rnd(); // courses break joint
            first = false;
            if (e - (p + len) < f.blockM[0] * 0.55) len = e - p;
            emitBlock(p, p + len, c0, c1);
            p += len;
          }
        }
      }
    }

    function emitBlock(u0: number, u1: number, y0: number, y1: number): void {
      blocks++;
      const j = (): number => f.jointHalfM[0] + (f.jointHalfM[1] - f.jointHalfM[0]) * rnd();
      const a0 = u0 + j();
      const a1 = u1 - j();
      const b0 = y0 + j();
      const b1 = y1 - j();
      const lw = a1 - a0;
      const lh = b1 - b0;
      if (lw < 0.03 || lh < 0.03) return;
      const seed = wall.seed * 131 + blocks * 17;
      const proud = f.proudM * relief * (0.7 + 0.3 * rnd());
      const tiltU = (rnd() - 0.5) * 2 * f.tiltM * relief;
      const tiltV = (rnd() - 0.5) * 2 * f.tiltM * relief;
      // which corners are knocked off, and how far
      const chips = [0, 1, 2, 3].map(() => (rnd() < 0.5 ? f.chipM * (0.4 + 0.6 * rnd()) : 0));
      const corners: Array<[number, number]> = [
        [a0, b0],
        [a1, b0],
        [a0, b1],
        [a1, b1],
      ];
      const offU = rnd() * 7;
      const offV = rnd() * 7;
      // rows of points: the rim (in the joint), the arris (the face's edge), then the face
      const margin = f.edgeWanderM + f.bevelM[1] + 0.02;
      const line = (lo: number, hi: number): number[] => {
        const span = hi - lo;
        if (span < 2 * margin + 0.04) return [lo, lo, (lo + hi) / 2, hi, hi];
        const n = Math.max(1, Math.round((span - 2 * margin) / cellM));
        const out = [lo, lo];
        for (let q = 0; q <= n; q++) out.push(lo + margin + ((span - 2 * margin) * q) / n);
        out.push(hi, hi);
        return out;
      };
      const us = line(a0, a1);
      const vs = line(b0, b1);
      const nu = us.length - 1;
      const nv = vs.length - 1;
      const wob = (u: number, y: number): number => f.edgeWanderM * (0.5 + 0.5 * keyroomNoise3(u * 3.1 + 4.2, y * 3.1 - 1.9, 8.8, seed + 3));
      const bev = (u: number, y: number): number =>
        (wall.bevel ?? 1) * (f.bevelM[0] + (f.bevelM[1] - f.bevelM[0]) * (0.5 + 0.5 * keyroomNoise3(u * 2.3, y * 2.3, 1.7, seed)));
      const P: THREE.Vector3[][] = [];
      const UV: Array<Array<[number, number]>> = [];
      for (let i = 0; i <= nu; i++) {
        P.push([]);
        UV.push([]);
        for (let k = 0; k <= nv; k++) {
          let u = us[i];
          let y = vs[k];
          const ring = Math.min(i, nu - i, k, nv - k);
          // along each edge the rim and the arris wander in together; the arris stands a bevel's width further in
          const uIn = Math.min(Math.max(u, a0 + margin), a1 - margin);
          const yIn = Math.min(Math.max(y, b0 + margin), b1 - margin);
          const narrow = lw < 2 * margin + 0.04 || lh < 2 * margin + 0.04 ? 0.25 : 1;
          if (i <= 1) u = a0 + narrow * (wob(a0, yIn) + (i === 1 ? bev(a0, yIn) : 0));
          if (i >= nu - 1) u = a1 - narrow * (wob(a1, yIn) + (i === nu - 1 ? bev(a1, yIn) : 0));
          if (k <= 1) y = b0 + narrow * (wob(uIn, b0) + (k === 1 ? bev(uIn, b0) : 0));
          if (k >= nv - 1) y = b1 - narrow * (wob(uIn, b1) + (k === nv - 1 ? bev(uIn, b1) : 0));
          let depth = 0;
          if (ring >= 1) {
            const tilt = tiltU * ((u - a0) / lw - 0.5) + tiltV * ((y - b0) / lh - 0.5);
            const wander = f.wanderM * relief * (0.5 + 0.5 * keyroomNoise3(u * 3.4, y * 3.4, 3.3, seed + 5));
            const fine = ring >= 2 ? f.wanderM * relief * 0.35 * keyroomNoise3(u * 9, y * 9, 5.1, seed + 9) : 0;
            // a face never dips behind the bottom of its own joints
            depth = Math.max((proud + tilt - wander - fine) * (ring === 1 ? 0.9 : 1), f.jointDepthM * relief + 0.003 * relief);
            for (let c = 0; c < 4; c++) {
              if (chips[c] <= 0) continue;
              const cd = Math.hypot(u - corners[c][0], y - corners[c][1]);
              depth *= smooth(chips[c] * 0.4, chips[c] * 1.15, cd);
            }
          }
          P[i].push(at(u, y, depth));
          UV[i].push([u / KEYROOM_FORMS.uvTileM + offU, y / KEYROOM_FORMS.uvTileM + offV]);
        }
      }
      // one normal a point, from its neighbours: a face is one worked surface, its worn edges turn away softly
      const NR: THREE.Vector3[][] = [];
      const du = new THREE.Vector3();
      const dv = new THREE.Vector3();
      for (let i = 0; i <= nu; i++) {
        NR.push([]);
        for (let k = 0; k <= nv; k++) {
          du.subVectors(P[Math.min(i + 1, nu)][k], P[Math.max(i - 1, 0)][k]);
          dv.subVectors(P[i][Math.min(k + 1, nv)], P[i][Math.max(k - 1, 0)]);
          const nr = new THREE.Vector3().crossVectors(du, dv);
          if (flip) nr.negate();
          if (nr.lengthSq() < 1e-14 || nr.normalize().dot(N) <= 0.02) nr.copy(N);
          NR[i].push(nr);
        }
      }
      const push = (i: number, k: number): void => {
        const v = P[i][k];
        positions.push(v.x, v.y, v.z);
        normals.push(NR[i][k].x, NR[i][k].y, NR[i][k].z);
        uvs.push(UV[i][k][0], UV[i][k][1]);
      };
      for (let i = 0; i < nu; i++) {
        for (let k = 0; k < nv; k++) {
          // the cells' diagonals turn about, so no grain runs across the face
          const turn = (i + k) % 2 === 0;
          const tri: Array<[number, number]> = turn
            ? [
                [i, k],
                [i + 1, k],
                [i, k + 1],
                [i + 1, k],
                [i + 1, k + 1],
                [i, k + 1],
              ]
            : [
                [i, k],
                [i + 1, k],
                [i + 1, k + 1],
                [i, k],
                [i + 1, k + 1],
                [i, k + 1],
              ];
          if (flip) {
            for (let t = 0; t < 6; t += 3) [tri[t + 1], tri[t + 2]] = [tri[t + 2], tri[t + 1]];
          }
          for (const [qi, qk] of tri) push(qi, qk);
        }
      }
    }

    // the openings' sides and heads: plain stone a wall's thickness deep, so no opening shows a gap
    for (const h of wall.holes) {
      if (!h.revealM) continue;
      const d = -h.revealM;
      const quads: THREE.Vector3[][] = [
        [at(h.u0, h.y0, f.proudM), at(h.u0, h.y0, d), at(h.u0, h.y1, f.proudM), at(h.u0, h.y1, d)],
        [at(h.u1, h.y0, d), at(h.u1, h.y0, f.proudM), at(h.u1, h.y1, d), at(h.u1, h.y1, f.proudM)],
        [at(h.u0, h.y1, d), at(h.u1, h.y1, d), at(h.u0, h.y1, f.proudM), at(h.u1, h.y1, f.proudM)],
      ];
      for (const q of quads) {
        const order = flip ? [0, 2, 1, 1, 2, 3] : [0, 1, 2, 1, 3, 2];
        const qn = new THREE.Vector3()
          .crossVectors(new THREE.Vector3().subVectors(q[order[1]], q[order[0]]), new THREE.Vector3().subVectors(q[order[2]], q[order[0]]))
          .normalize();
        for (const k of order) {
          positions.push(q[k].x, q[k].y, q[k].z);
          normals.push(qn.x, qn.y, qn.z);
          uvs.push((q[k].x + q[k].z) / KEYROOM_FORMS.uvTileM, q[k].y / KEYROOM_FORMS.uvTileM);
        }
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  const joints = new THREE.BufferGeometry();
  joints.setAttribute('position', new THREE.Float32BufferAttribute(backing, 3));
  joints.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((backing.length / 3) * 2), 2));
  joints.computeVertexNormals();
  return { geometry, joints, blocks };
}

/**
 * One long thin spike, unit length along -y from y = 0 (scaled in y per instance): a short plain socket at
 * the slab, a long shank and a drawn point. No collar, no band.
 */
export function createThinSpikeParts(radialSegments: number): Array<{ geometry: THREE.BufferGeometry; matrix: THREE.Matrix4 }> {
  const seg = Math.max(6, radialSegments);
  const at = (y: number): THREE.Matrix4 => new THREE.Matrix4().makeTranslation(0, y, 0);
  // a stout cast spike (the lead's ruling, look round 2): a short flanged collar at the root, then one straight
  // taper from the root (spikeRootM across, an eighth of the mean length) to a sharp tip
  const root = KEYROOM_FORMS.spikeRootM / 2;
  return [
    { geometry: new THREE.CylinderGeometry(root * 1.5, root * 1.5, 0.022, seg, 1), matrix: at(-0.011) },
    { geometry: new THREE.CylinderGeometry(root * 1.26, root * 1.17, 0.07, seg, 1), matrix: at(-0.057) },
    { geometry: new THREE.CylinderGeometry(root, 0.0006, 0.908, seg, 3, true), matrix: at(-0.546) },
  ];
}

/**
 * A thin web thread from one point to another, hanging a little: a few straight pieces along a shallow sag.
 * Returns the matrices for a unit cylinder (its axis +y, height 1).
 */
export function threadMatrices(
  from: readonly [number, number, number],
  to: readonly [number, number, number],
  sagM: number,
  pieces = 5,
): THREE.Matrix4[] {
  const out: THREE.Matrix4[] = [];
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  const pt = (t: number): THREE.Vector3 => new THREE.Vector3().lerpVectors(a, b, t).add(new THREE.Vector3(0, -sagM * 4 * t * (1 - t), 0));
  const yAxis = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < pieces; i++) {
    const p0 = pt(i / pieces);
    const p1 = pt((i + 1) / pieces);
    const dir = new THREE.Vector3().subVectors(p1, p0);
    const len = dir.length();
    if (len < 1e-5) continue;
    const q = new THREE.Quaternion().setFromUnitVectors(yAxis, dir.clone().divideScalar(len));
    out.push(new THREE.Matrix4().compose(new THREE.Vector3().addVectors(p0, p1).multiplyScalar(0.5), q, new THREE.Vector3(1, len, 1)));
  }
  return out;
}
