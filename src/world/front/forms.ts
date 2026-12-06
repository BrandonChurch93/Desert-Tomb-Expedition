// Front quality round 1 (staging in code): the entrance's large forms, built toward S02.
// The seated guardians, the cut doorway and its facade, the weathered rock round the recess, the court's rock walls
// and the wind-banked sand. Deterministic from the seed; no asset, no Math.random.
// Sizes and places are world/layout.json's (Area 2); the walker's floor (src/scenes/colliders.ts) is not changed.

import * as THREE from 'three';
import { SeededRandom } from '../../core/random';
import type { FrontMaterials } from './materials';
import { FRONT_AREA_ID, FRONT_UNIT, type FrontTier } from './spec';
import { mergeGeometryParts, type GeometryPart } from './geometry';

export interface FrontForms {
  readonly meshes: THREE.Mesh[];
  readonly guardians: THREE.Mesh;
  readonly facade: THREE.Mesh;
  readonly cliff: THREE.Mesh;
  readonly sand: THREE.Mesh;
  readonly disposables: Array<{ dispose(): void }>;
}

/** How fine each tier draws the forms: a tier changes how a thing is drawn, never what it is. */
const DETAIL: Record<FrontTier, number> = { rough: 0.5, preview: 0.75, film: 1 };

// ---------------------------------------------------------------------------------------------------------------
// noise
// ---------------------------------------------------------------------------------------------------------------

function hash3(ix: number, iy: number, iz: number, s: number): number {
  let h = (ix * 374761393 + iy * 668265263 + iz * 2147483647 + s * 1274126177) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}

/** Value noise in [-1, 1]. */
function vnoise(x: number, y: number, z: number, s: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = smooth(x - ix);
  const fy = smooth(y - iy);
  const fz = smooth(z - iz);
  const l = (a: number, b: number, t: number): number => a + (b - a) * t;
  const c = (dx: number, dy: number, dz: number): number => hash3(ix + dx, iy + dy, iz + dz, s);
  const x00 = l(c(0, 0, 0), c(1, 0, 0), fx);
  const x10 = l(c(0, 1, 0), c(1, 1, 0), fx);
  const x01 = l(c(0, 0, 1), c(1, 0, 1), fx);
  const x11 = l(c(0, 1, 1), c(1, 1, 1), fx);
  return l(l(x00, x10, fy), l(x01, x11, fy), fz) * 2 - 1;
}

function fbm(x: number, y: number, z: number, s: number, octaves: number): number {
  let a = 0.5;
  let f = 1;
  let sum = 0;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += a * vnoise(x * f, y * f, z * f, s + i * 17);
    norm += a;
    a *= 0.5;
    f *= 2.03;
  }
  return sum / norm;
}

function sstep(a: number, b: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

// ---------------------------------------------------------------------------------------------------------------
// swept solids: a superellipse carried along a path (limbs, trunk, head, rays)
// ---------------------------------------------------------------------------------------------------------------

interface Section {
  /** centre */
  c: readonly [number, number, number];
  /** half size along the reference axis */
  rx: number;
  /** half size across it */
  rz: number;
  /** superellipse exponent: 2 round, 4 and more boxy */
  n?: number;
}

function catmull(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

/** Interpolates `sub` steps between each pair of control sections (Catmull-Rom on centre, radii and exponent). */
function refine(sections: readonly Section[], sub: number): Section[] {
  if (sub <= 1) return sections.map((s) => ({ ...s }));
  const out: Section[] = [];
  const n = sections.length;
  const at = (i: number): Section => sections[Math.max(0, Math.min(n - 1, i))];
  for (let i = 0; i < n - 1; i++) {
    const s0 = at(i - 1);
    const s1 = at(i);
    const s2 = at(i + 1);
    const s3 = at(i + 2);
    for (let k = 0; k < sub; k++) {
      const t = k / sub;
      out.push({
        c: [
          catmull(s0.c[0], s1.c[0], s2.c[0], s3.c[0], t),
          catmull(s0.c[1], s1.c[1], s2.c[1], s3.c[1], t),
          catmull(s0.c[2], s1.c[2], s2.c[2], s3.c[2], t),
        ],
        rx: Math.max(0.002, catmull(s0.rx, s1.rx, s2.rx, s3.rx, t)),
        rz: Math.max(0.002, catmull(s0.rz, s1.rz, s2.rz, s3.rz, t)),
        n: Math.max(1.6, catmull(s0.n ?? 2, s1.n ?? 2, s2.n ?? 2, s3.n ?? 2, t)),
      });
    }
  }
  out.push({ ...sections[n - 1] });
  return out;
}

/**
 * A closed solid: superellipse rings along the sections, capped at both ends.
 * `ref` is the axis `rx` is measured along (it need only be roughly square to the path).
 */
function sweep(
  control: readonly Section[],
  ref: readonly [number, number, number],
  ringSegs: number,
  sub: number,
): THREE.BufferGeometry {
  const secs = refine(control, sub);
  const m = secs.length;
  const pos: number[] = [];
  const idx: number[] = [];
  const refV = new THREE.Vector3(ref[0], ref[1], ref[2]).normalize();
  const t = new THREE.Vector3();
  const u = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let i = 0; i < m; i++) {
    const a = secs[Math.max(0, i - 1)].c;
    const b = secs[Math.min(m - 1, i + 1)].c;
    t.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    u.copy(refV).addScaledVector(t, -refV.dot(t)).normalize();
    v.crossVectors(t, u);
    const s = secs[i];
    const e = 2 / (s.n ?? 2);
    for (let k = 0; k < ringSegs; k++) {
      const th = (k / ringSegs) * Math.PI * 2;
      const co = Math.cos(th);
      const si = Math.sin(th);
      const cs = Math.sign(co) * Math.pow(Math.abs(co), e) * s.rx;
      const sn = Math.sign(si) * Math.pow(Math.abs(si), e) * s.rz;
      pos.push(s.c[0] + u.x * cs + v.x * sn, s.c[1] + u.y * cs + v.y * sn, s.c[2] + u.z * cs + v.z * sn);
    }
  }
  for (let i = 0; i < m - 1; i++) {
    for (let k = 0; k < ringSegs; k++) {
      const k1 = (k + 1) % ringSegs;
      const a = i * ringSegs + k;
      const b = i * ringSegs + k1;
      const c = (i + 1) * ringSegs + k;
      const d = (i + 1) * ringSegs + k1;
      idx.push(a, b, d, a, d, c);
    }
  }
  // caps
  const c0 = pos.length / 3;
  pos.push(secs[0].c[0], secs[0].c[1], secs[0].c[2]);
  const c1 = c0 + 1;
  pos.push(secs[m - 1].c[0], secs[m - 1].c[1], secs[m - 1].c[2]);
  for (let k = 0; k < ringSegs; k++) {
    const k1 = (k + 1) % ringSegs;
    idx.push(c0, k1, k);
    idx.push(c1, (m - 1) * ringSegs + k, (m - 1) * ringSegs + k1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** A squashed ball. */
function blob(
  c: readonly [number, number, number],
  r: readonly [number, number, number],
  segs: number,
): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, segs, Math.max(6, Math.floor(segs * 0.6)));
  g.scale(r[0], r[1], r[2]);
  g.translate(c[0], c[1], c[2]);
  g.deleteAttribute('uv');
  return g;
}

/** A block with softened edges, by a boxy superellipse swept upright. */
function block(
  min: readonly [number, number, number],
  max: readonly [number, number, number],
  n: number,
  segs: number,
): THREE.BufferGeometry {
  const cx = (min[0] + max[0]) / 2;
  const cz = (min[2] + max[2]) / 2;
  const rx = (max[0] - min[0]) / 2;
  const rz = (max[2] - min[2]) / 2;
  const h = max[1] - min[1];
  const b = Math.min(0.03, h * 0.15);
  return sweep(
    [
      { c: [cx, min[1], cz], rx: rx - b, rz: rz - b, n },
      { c: [cx, min[1] + b, cz], rx, rz, n },
      { c: [cx, max[1] - b, cz], rx, rz, n },
      { c: [cx, max[1], cz], rx: rx - b, rz: rz - b, n },
    ],
    [1, 0, 0],
    segs,
    1,
  );
}

/** Wears a solid: moves each vertex along its normal by noise of its place, then renews the normals. */
function weather(g: THREE.BufferGeometry, seed: number, amp: number, scale: number, chips: number): void {
  const p = g.attributes.position as THREE.BufferAttribute;
  const nrm = g.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    let d = fbm(x * scale, y * scale, z * scale, seed, 3) * amp;
    // broad shallow losses: stone flaked away in patches
    const c = fbm(x * 1.7 + 9.1, y * 1.7, z * 1.7, seed + 71, 2);
    if (c > 0.28) d -= (c - 0.28) * chips;
    p.setXYZ(i, x + nrm.getX(i) * d, y + nrm.getY(i) * d, z + nrm.getZ(i) * d);
  }
  p.needsUpdate = true;
  g.computeVertexNormals();
}

// ---------------------------------------------------------------------------------------------------------------
// the seated guardians
// ---------------------------------------------------------------------------------------------------------------

interface GuardianLook {
  readonly seed: number;
  /** rays shortened by breakage: index -> share of length kept */
  readonly broken: ReadonlyMap<number, number>;
  readonly headTurn: number;
  readonly shoulderDrop: number;
}

/**
 * One seated guardian, facing +z, its middle at x = 0, the court floor at y = -1.2, its back to the wall at z = 0.3.
 * Read from S02: a massive bare trunk 1.6 m across the shoulders, upper arms hanging, forearms laid forward on the
 * thighs, hands flat by the knees, a close cap with side flaps, and a half-round fan of 17 flat rays behind the head,
 * its top at 2.4 m. Inside the layout's box (1.7 x 3.6 x 1.5).
 */
function buildGuardian(look: GuardianLook, detail: number): GeometryPart[] {
  const segs = Math.max(12, Math.round(28 * detail));
  const sub = detail >= 1 ? 4 : detail >= 0.75 ? 3 : 2;
  const X: readonly [number, number, number] = [1, 0, 0];
  const parts: THREE.BufferGeometry[] = [];

  // throne block and the back pillar that ties the trunk to the wall
  parts.push(block([-0.74, -1.2, 0.3], [0.74, -0.42, 1.2], 7, segs));
  parts.push(block([-0.4, -0.45, 0.3], [0.4, 1.55, 0.56], 6, segs));

  // hips and lap
  parts.push(
    sweep(
      [
        { c: [0, -0.5, 0.82], rx: 0.6, rz: 0.4, n: 4 },
        { c: [0, -0.3, 0.82], rx: 0.62, rz: 0.42, n: 3.6 },
        { c: [0, -0.12, 0.8], rx: 0.56, rz: 0.38, n: 3.2 },
        { c: [0, -0.04, 0.78], rx: 0.46, rz: 0.3, n: 3 },
      ],
      X,
      segs,
      sub,
    ),
  );

  // trunk: hips to neck, broad at the chest, drawn in a little at the waist
  const sd = look.shoulderDrop;
  parts.push(
    sweep(
      [
        { c: [0, -0.2, 0.74], rx: 0.5, rz: 0.3, n: 2.8 },
        { c: [0, 0.1, 0.71], rx: 0.44, rz: 0.28, n: 2.5 },
        { c: [0, 0.4, 0.7], rx: 0.5, rz: 0.305, n: 2.4 },
        { c: [0, 0.66, 0.71], rx: 0.575, rz: 0.34, n: 2.4 },
        { c: [0, 0.82 + sd, 0.7], rx: 0.6, rz: 0.32, n: 2.4 },
        { c: [0, 0.92 + sd, 0.69], rx: 0.52, rz: 0.285, n: 2.2 },
        { c: [0, 1.0 + sd, 0.68], rx: 0.38, rz: 0.245, n: 2.1 },
        { c: [0, 1.07, 0.68], rx: 0.26, rz: 0.215, n: 2 },
        { c: [0, 1.13, 0.68], rx: 0.19, rz: 0.195, n: 2 },
        { c: [0, 1.2, 0.69], rx: 0.17, rz: 0.185, n: 2 },
      ],
      X,
      segs,
      sub,
    ),
  );
  // chest: two low swells; belly: one lower still
  for (const s of [-1, 1]) {
    parts.push(blob([s * 0.235, 0.66, 0.92], [0.225, 0.17, 0.07], segs));
  }
  parts.push(blob([0, 0.2, 0.86], [0.34, 0.3, 0.1], segs));

  for (const s of [-1, 1]) {
    // shoulder
    // arm: shoulder, elbow, forearm laid forward and inward, wrist
    parts.push(
      sweep(
        [
          { c: [s * 0.5, 0.93 + sd, 0.68], rx: 0.1, rz: 0.17 },
          { c: [s * 0.585, 0.86 + sd, 0.68], rx: 0.185, rz: 0.23 },
          { c: [s * 0.615, 0.72 + sd, 0.68], rx: 0.2, rz: 0.24 },
          { c: [s * 0.64, 0.5, 0.68], rx: 0.17, rz: 0.205 },
          { c: [s * 0.655, 0.27, 0.7], rx: 0.14, rz: 0.17 },
          { c: [s * 0.65, 0.1, 0.8], rx: 0.15, rz: 0.165 },
          { c: [s * 0.58, 0.04, 1.05], rx: 0.15, rz: 0.14 },
          { c: [s * 0.46, 0.025, 1.28], rx: 0.12, rz: 0.105 },
          { c: [s * 0.4, 0.015, 1.4], rx: 0.11, rz: 0.075 },
        ],
        X,
        segs,
        sub,
      ),
    );
    // hand, flat on the thigh by the knee
    parts.push(
      sweep(
        [
          { c: [s * 0.4, 0.01, 1.36], rx: 0.11, rz: 0.06, n: 2.6 },
          { c: [s * 0.37, 0.005, 1.47], rx: 0.125, rz: 0.055, n: 3 },
          { c: [s * 0.35, -0.01, 1.58], rx: 0.115, rz: 0.045, n: 3 },
          { c: [s * 0.345, -0.05, 1.655], rx: 0.09, rz: 0.03, n: 3 },
        ],
        X,
        segs,
        sub,
      ),
    );
    // thigh, knee, shin
    parts.push(
      sweep(
        [
          { c: [s * 0.31, -0.28, 0.72], rx: 0.25, rz: 0.22, n: 2.5 },
          { c: [s * 0.32, -0.27, 1.1], rx: 0.245, rz: 0.215, n: 2.5 },
          { c: [s * 0.33, -0.27, 1.4], rx: 0.225, rz: 0.2, n: 2.6 },
          { c: [s * 0.33, -0.33, 1.56], rx: 0.21, rz: 0.2, n: 2.6 },
          { c: [s * 0.33, -0.56, 1.6], rx: 0.2, rz: 0.2, n: 2.6 },
          { c: [s * 0.33, -0.85, 1.57], rx: 0.185, rz: 0.19, n: 2.6 },
          { c: [s * 0.33, -1.1, 1.54], rx: 0.17, rz: 0.17, n: 2.6 },
          { c: [s * 0.33, -1.2, 1.54], rx: 0.17, rz: 0.17, n: 2.6 },
        ],
        X,
        segs,
        sub,
      ),
    );
    // foot
    parts.push(
      sweep(
        [
          { c: [s * 0.33, -1.11, 1.42], rx: 0.16, rz: 0.09, n: 3 },
          { c: [s * 0.33, -1.12, 1.6], rx: 0.17, rz: 0.08, n: 3 },
          { c: [s * 0.335, -1.14, 1.76], rx: 0.15, rz: 0.06, n: 3 },
        ],
        X,
        segs,
        sub,
      ),
    );
    // side flap of the cap, over the ear down to the collar bone
    parts.push(
      sweep(
        [
          { c: [s * 0.25, 1.64, 0.66], rx: 0.055, rz: 0.2, n: 3 },
          { c: [s * 0.262, 1.4, 0.65], rx: 0.06, rz: 0.19, n: 3 },
          { c: [s * 0.272, 1.2, 0.64], rx: 0.055, rz: 0.17, n: 3 },
          { c: [s * 0.285, 1.08, 0.64], rx: 0.045, rz: 0.14, n: 3 },
        ],
        X,
        segs,
        sub,
      ),
    );
    // eye: a low lid under the brow
    parts.push(blob([s * 0.096, 1.552, 0.975], [0.056, 0.026, 0.03], Math.max(8, Math.floor(segs / 2))));
  }

  // the stiff front of the kilt across the lap, and its tab between the knees
  parts.push(block([-0.34, -0.09, 0.98], [0.34, -0.02, 1.5], 5, segs));
  parts.push(block([-0.13, -1.0, 1.42], [0.13, -0.1, 1.56], 5, segs));

  // head
  const hx = look.headTurn;
  parts.push(
    sweep(
      [
        { c: [hx, 1.1, 0.77], rx: 0.115, rz: 0.15, n: 2.2 },
        { c: [hx, 1.17, 0.76], rx: 0.18, rz: 0.215, n: 2.4 },
        { c: [hx, 1.3, 0.735], rx: 0.22, rz: 0.265, n: 2.6 },
        { c: [hx, 1.5, 0.72], rx: 0.238, rz: 0.285, n: 2.5 },
        { c: [hx, 1.66, 0.71], rx: 0.242, rz: 0.29, n: 2.4 },
        { c: [hx, 1.78, 0.7], rx: 0.22, rz: 0.27, n: 2.3 },
        { c: [hx, 1.86, 0.7], rx: 0.14, rz: 0.18, n: 2 },
      ],
      X,
      segs,
      sub,
    ),
  );
  // the cap: a close shell with a flat lower edge over the brow
  parts.push(
    sweep(
      [
        { c: [hx, 1.61, 0.7], rx: 0.262, rz: 0.315, n: 2.4 },
        { c: [hx, 1.7, 0.7], rx: 0.268, rz: 0.32, n: 2.4 },
        { c: [hx, 1.8, 0.695], rx: 0.245, rz: 0.295, n: 2.2 },
        { c: [hx, 1.88, 0.69], rx: 0.18, rz: 0.22, n: 2.1 },
        { c: [hx, 1.915, 0.69], rx: 0.09, rz: 0.1, n: 2 },
      ],
      X,
      segs,
      sub,
    ),
  );
  // neck guard behind
  parts.push(block([hx - 0.26, 1.08, 0.42], [hx + 0.26, 1.66, 0.6], 4, segs));
  // brow: one bar, lower in the middle
  parts.push(
    sweep(
      [
        { c: [hx - 0.195, 1.625, 0.93], rx: 0.03, rz: 0.03 },
        { c: [hx - 0.097, 1.612, 0.985], rx: 0.038, rz: 0.034 },
        { c: [hx, 1.598, 1.0], rx: 0.034, rz: 0.032 },
        { c: [hx + 0.097, 1.612, 0.985], rx: 0.038, rz: 0.034 },
        { c: [hx + 0.195, 1.625, 0.93], rx: 0.03, rz: 0.03 },
      ],
      [0, 1, 0],
      Math.max(8, Math.floor(segs / 2)),
      sub,
    ),
  );
  // nose
  parts.push(
    sweep(
      [
        { c: [hx, 1.6, 0.985], rx: 0.03, rz: 0.03, n: 2.4 },
        { c: [hx, 1.5, 1.02], rx: 0.04, rz: 0.04, n: 2.4 },
        { c: [hx, 1.41, 1.05], rx: 0.058, rz: 0.05, n: 2.6 },
        { c: [hx, 1.375, 1.03], rx: 0.05, rz: 0.035, n: 2.6 },
      ],
      X,
      Math.max(8, Math.floor(segs / 2)),
      sub,
    ),
  );
  // mouth and chin
  parts.push(
    sweep(
      [
        { c: [hx - 0.088, 1.283, 0.955], rx: 0.02, rz: 0.018 },
        { c: [hx, 1.29, 0.992], rx: 0.026, rz: 0.03 },
        { c: [hx + 0.088, 1.283, 0.955], rx: 0.02, rz: 0.018 },
      ],
      [0, 1, 0],
      Math.max(8, Math.floor(segs / 2)),
      sub,
    ),
  );
  parts.push(blob([hx, 1.19, 0.93], [0.1, 0.07, 0.07], Math.max(8, Math.floor(segs / 2))));
  // the fan behind the head: a band and 19 flat rays over a half round, its middle at the cap's rim, in relief on the wall
  const fy = 1.76;
  const fz = 0.5;
  const A0 = (-2 * Math.PI) / 180;
  const A1 = (182 * Math.PI) / 180;
  const RAYS = 19;
  const rs = new SeededRandom(look.seed).stream('front.guardian.rays');
  for (let i = 0; i < RAYS; i++) {
    const a = A0 + ((A1 - A0) * i) / (RAYS - 1);
    const long = i % 2 === 0 ? 0.66 : 0.63;
    const len = (long + rs.range(-0.01, 0.01)) * (look.broken.get(i) ?? 1);
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const at = (r: number): readonly [number, number, number] => [hx + ca * r, fy + sa * r, fz];
    const w = 0.034;
    parts.push(
      sweep(
        [
          { c: at(0.24), rx: w * 0.6, rz: 0.04, n: 6 },
          { c: at(len - 0.03), rx: w, rz: 0.038, n: 6 },
          { c: at(len - 0.008), rx: w * (look.broken.has(i) ? 0.95 : 0.72), rz: 0.034, n: 3 },
          { c: at(len), rx: w * (look.broken.has(i) ? 0.8 : 0.3), rz: 0.026, n: 3 },
        ],
        [-sa, ca, 0],
        8,
        1,
      ),
    );
  }

  for (const g of parts) weather(g, look.seed, 0.011, 4.2, 0.06);
  return parts.map((geometry) => ({ geometry }));
}

// ---------------------------------------------------------------------------------------------------------------
// panels: a grid on a plane, each point moved by a function (walls, rock faces, sand)
// ---------------------------------------------------------------------------------------------------------------

function range(a: number, b: number, step: number): number[] {
  const n = Math.max(1, Math.round((b - a) / step));
  const out: number[] = [];
  for (let i = 0; i <= n; i++) out.push(a + ((b - a) * i) / n);
  return out;
}

/** Joins runs of grid lines, each with its own step, without doubling the shared ends. */
function lines(...runs: Array<readonly [number, number, number]>): number[] {
  const out: number[] = [];
  for (const [a, b, step] of runs) {
    const r = range(a, b, step);
    if (out.length > 0) r.shift();
    out.push(...r);
  }
  return out;
}

/**
 * A grid over `us` x `vs`; `place` gives each point's place in the world. `keep` drops quads (an opening).
 * `flip` turns the faces round.
 */
function grid(
  us: readonly number[],
  vs: readonly number[],
  place: (u: number, v: number) => readonly [number, number, number],
  flip: boolean,
  keep?: (u: number, v: number) => boolean,
): THREE.BufferGeometry {
  const nu = us.length;
  const nv = vs.length;
  const pos = new Float32Array(nu * nv * 3);
  let o = 0;
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      const p = place(us[i], vs[j]);
      pos[o++] = p[0];
      pos[o++] = p[1];
      pos[o++] = p[2];
    }
  }
  const idx: number[] = [];
  for (let j = 0; j < nv - 1; j++) {
    for (let i = 0; i < nu - 1; i++) {
      if (keep && !keep((us[i] + us[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2)) continue;
      const a = j * nu + i;
      const b = a + 1;
      const c = a + nu;
      const d = c + 1;
      if (flip) idx.push(a, d, b, a, c, d);
      else idx.push(a, b, d, a, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------------------------------------------------------
// the rock: one function of place, so that faces meeting at an edge agree
// ---------------------------------------------------------------------------------------------------------------

/**
 * How far a rock face stands back (positive: into the rock) at a point, by the point's height `y` and its run `s`
 * along the face. Massive faces: a broad swell, fine level beds that break at a few upright fractures, a few deep
 * upright cuts. `rough` scales the beds and the breakage (the recess's flanks are rougher than the court's walls).
 */
export function rockRecess(s: number, y: number, seed: number, rough: number): number {
  // upright fractures: the face between two of them is one strip with its own beds
  const warp = fbm(s * 0.21, y * 0.13, 3.3, seed + 5, 2) * 1.6;
  const sw = s + warp;
  const cell = 2.3;
  const ci = Math.floor(sw / cell);
  const cf = sw / cell - ci;
  const dEdge = Math.min(cf, 1 - cf) * cell; // distance to the nearer fracture
  const deep = hash3(ci + (cf > 0.5 ? 1 : 0), 3, 2, seed);
  const crackDepth = deep > 0.5 ? 0.3 + (deep - 0.5) * 0.9 : 0.1;
  const crackW = 0.07 + crackDepth * 0.35;
  const crack = crackDepth * Math.max(0, 1 - dEdge / crackW);

  // level beds of uneven thickness; each strip has its own heights and each bed its own standing back
  const stripSeed = seed + ci * 131;
  const yw = y + fbm(3.7 + ci * 1.3, y * 0.33, 0.5, seed + 15, 2) * 1.7 + fbm(s * 0.5, y * 0.2, 1.1, seed + 9, 2) * 0.14;
  const bedH = 0.75 + hash3(ci, 1, 9, seed) * 0.55;
  const yb = (yw + hash3(ci, 2, 9, seed) * 3) / bedH;
  const bi = Math.floor(yb);
  const bf = yb - bi;
  const stepped = hash3(bi, 4, 0, stripSeed) > 0.4 ? 1 : 0.25;
  const back = (hash3(bi, 5, 0, stripSeed) - 0.45) * 0.42 * rough * stepped + (hash3(ci, 11, 3, seed) - 0.5) * 0.3 * rough;
  // the bed's upper edge is worn round, its foot undercut
  const round = 0.11 * rough * sstep(0.72, 1, bf) * sstep(0.72, 1, bf);
  const dj = Math.min(bf, 1 - bf) * bedH;
  const joint = hash3(bi + (bf > 0.5 ? 1 : 0), 6, 0, stripSeed) > 0.5 ? 0.12 * Math.max(0, 1 - dj / 0.13) : 0;
  // blocks broken out below a bed line, here and there
  const lost =
    hash3(bi, 8, Math.floor(sw / 0.9), stripSeed) > 0.88 - rough * 0.14
      ? 0.11 * rough * sstep(0, 0.2, bf) * sstep(1, 0.6, bf)
      : 0;

  const swell = fbm(s * 0.16, y * 0.11, 0.7, seed + 3, 3) * 0.3;
  const fine = fbm(s * 1.9, y * 3.4, 4.2, seed + 13, 3) * 0.03 * (0.6 + rough * 0.4);
  return crack + back + round + joint + lost + swell * 0.42 + fine;
}

// ---------------------------------------------------------------------------------------------------------------
// the walker's floor in the court (src/scenes/colliders.ts, floorHeightAt), which the sand follows
// ---------------------------------------------------------------------------------------------------------------

export function frontWalkFloor(z: number): number {
  if (z >= 7) return -1.2;
  if (z <= 0) return 0;
  return -1.2 + (1.2 * (7 - z)) / 7;
}

/** The drawn sand's height in the court and the canyon's first metres. */
export function frontSandHeight(x: number, z: number, seed: number): number {
  let h = frontWalkFloor(z);
  // low dunes and the wind's ripples (lying across the canyon's draught)
  h += fbm(x * 0.42, z * 0.42, 0.3, seed + 21, 3) * 0.05;
  const rp = z * 19.5 + x * 4.2 + fbm(x * 0.9, z * 0.9, 2.2, seed + 23, 2) * 5.5;
  const rAmp = 0.011 * (0.55 + 0.45 * fbm(x * 0.6, z * 0.6, 5.1, seed + 25, 2));
  h += (Math.sin(rp) * 0.75 + Math.sin(rp * 2 + 0.7) * 0.25) * rAmp;
  // the drift banks high to the right, over the right figure's lap and up the recess's right flank (the layout's
  // high drift), and against the door
  const bank = sstep(0.3, 3.0, x) * sstep(4.6, 0.8, z);
  h += bank * 0.46;
  h += 0.1 * sstep(1.5, 0.3, z) * sstep(-0.9, 0.2, x);
  // sand blown against the foot of the walls
  const toWall = 3.5 - Math.abs(x);
  h += 0.16 * sstep(0.9, 0.0, toWall) * (0.6 + 0.4 * fbm(z * 0.7, 1.3, x, seed + 27, 2)) * sstep(11.5, 9.5, z);
  // the wind's scour on the left: the drift falls away to the left figure's feet, as S02 shows them clear
  const fall = sstep(-0.42, -1.45, x) * sstep(4.0, 2.3, z);
  h -= 0.8 * fall * (0.92 + 0.08 * fbm(x * 1.1, z * 1.1, 6.3, seed + 29, 2));
  return h;
}

// ---------------------------------------------------------------------------------------------------------------
// build
// ---------------------------------------------------------------------------------------------------------------

function tag(mesh: THREE.Mesh, solidName: string, kind: string): THREE.Mesh {
  mesh.userData = {
    isStandIn: true,
    standin: true,
    unit: FRONT_UNIT,
    areaId: FRONT_AREA_ID,
    solidName,
    kind,
    moves: false,
    stagingInCode: true,
  };
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** Lays a texture by the world: each face by its own lie, `tile` metres to one repeat. */
function worldUv(g: THREE.BufferGeometry, tile: number): void {
  const p = g.attributes.position as THREE.BufferAttribute;
  const n = g.attributes.normal as THREE.BufferAttribute;
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i));
    const ay = Math.abs(n.getY(i));
    const az = Math.abs(n.getZ(i));
    if (ay >= ax && ay >= az) uv.setXY(i, p.getX(i) / tile, p.getZ(i) / tile);
    else if (ax >= az) uv.setXY(i, p.getZ(i) / tile, p.getY(i) / tile);
    else uv.setXY(i, p.getX(i) / tile, p.getY(i) / tile);
  }
  uv.needsUpdate = true;
}

const WALL_Z = 0.46; // the carved face, 16 cm proud of the door slab's face: the doorway reads as cut into it
const RECESS_X = 2.2;
const SPLAY_X = 2.78;
const FACE_Z = 1.1;
const TOP_Y = 3.7;
const LIP = 0; // the rock over the recess is cut back on a slope: this much higher at the face than at the wall
const COURT_X = 3.5;

function buildFacade(seed: number, detail: number): GeometryPart[] {
  const parts: THREE.BufferGeometry[] = [];
  const step = 0.045 / detail;
  const DOOR = 0.6;
  const DOOR_TOP = 3.2;
  const FRIEZE_BOTTOM = 3.33;

  // the face: its place by x and y. Round the door a plain sunk margin; chips and shallow level joints elsewhere.
  const dents: Array<[number, number, number, number]> = [];
  const ds = new SeededRandom(seed).stream('front.facade.dents');
  for (let i = 0; i < 26; i++) dents.push([ds.range(-2.2, 2.2), ds.range(-0.6, 3.3), ds.range(0.06, 0.22), ds.range(0.012, 0.045)]);
  const faceZ = (x: number, y: number): number => {
    let z = WALL_Z;
    // the doorway's margin: a flat band 0.16 wide, sunk 2.5 cm, with a bevel into the opening
    const dx = Math.abs(x) - DOOR;
    const dy = y - DOOR_TOP;
    const dOut = Math.max(dx, dy);
    if (dOut < 0.16) z -= 0.025 * sstep(0.16, 0.13, dOut);
    if (dOut < 0.035) z -= 0.05 * sstep(0.035, 0, dOut);
    z += fbm(x * 1.3, y * 1.3, 0.5, seed + 31, 3) * 0.014;
    // shallow level joints, wandering, not ruled
    for (const jy of [0.92, 2.05, 2.88]) {
      const yy = jy + fbm(x * 0.8, jy, 0.1, seed + 33, 2) * 0.07;
      const open = 0.5 + 0.5 * fbm(x * 0.6, jy * 3, 1.7, seed + 35, 2);
      z -= 0.012 * open * Math.exp(-((y - yy) * (y - yy)) / 0.0006);
    }
    for (const [cx, cy, r, d] of dents) {
      const q = ((x - cx) * (x - cx) + (y - cy) * (y - cy)) / (r * r);
      if (q < 1) z -= d * (1 - q) * (1 - q);
    }
    // worn back toward the foot, where blown sand has scoured it
    z -= 0.03 * sstep(0.6, -0.9, y) * (0.5 + 0.5 * fbm(x * 2, y * 2, 3.1, seed + 37, 2));
    return z;
  };
  const xsL = range(-RECESS_X - 0.06, -DOOR, step);
  const xsR = range(DOOR, RECESS_X + 0.06, step);
  const ysWall = range(-1.35, FRIEZE_BOTTOM, step);
  parts.push(grid(xsL, ysWall, (x, y) => [x, y, faceZ(x, y)], false));
  parts.push(grid(xsR, ysWall, (x, y) => [x, y, faceZ(x, y)], false));
  // over the door
  parts.push(grid(range(-DOOR, DOOR, step), range(DOOR_TOP, FRIEZE_BOTTOM, step), (x, y) => [x, y, faceZ(x, y)], false));
  // the doorway's own cheeks and head, from the face back to the wall's back (seen when the slab is down)
  const zs = range(0, 1, 0.25);
  for (const s of [-1, 1]) {
    parts.push(
      grid(zs, range(-0.02, DOOR_TOP, 0.2), (t, y) => [s * DOOR, y, faceZ(s * DOOR, y) * t - 0.02 * (1 - t)], s > 0),
    );
  }
  parts.push(grid(range(-DOOR, DOOR, 0.2), zs, (x, t) => [x, DOOR_TOP, faceZ(x, DOOR_TOP) * t - 0.02 * (1 - t)], false));

  // the star frieze: a sunk band between two plain rails, eleven raised stars
  const bandZ = (x: number, y: number): number => {
    const mid = (FRIEZE_BOTTOM + TOP_Y) / 2;
    const half = (TOP_Y - FRIEZE_BOTTOM) / 2;
    const e = Math.abs(y - mid) / half;
    const rail = sstep(0.72, 0.8, e);
    return WALL_Z - 0.03 + rail * 0.055 + fbm(x * 1.6, y * 1.6, 0.9, seed + 41, 2) * 0.008;
  };
  parts.push(
    grid(range(-RECESS_X - 0.06, RECESS_X + 0.06, step), range(FRIEZE_BOTTOM, TOP_Y + 0.04, step / 2), (x, y) => [x, y, bandZ(x, y)], false),
  );
  const STARS = 11;
  for (let i = 0; i < STARS; i++) {
    const cx = -1.9 + (3.8 * i) / (STARS - 1);
    const shape = new THREE.Shape();
    const turn = (hash3(i, 1, 1, seed) - 0.5) * 0.12;
    for (let k = 0; k < 10; k++) {
      const a = (k * Math.PI) / 5 + Math.PI / 2 + turn;
      const r = k % 2 === 0 ? 0.108 : 0.047;
      if (k === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    shape.closePath();
    const star = new THREE.ExtrudeGeometry(shape, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2 });
    star.translate(cx, (FRIEZE_BOTTOM + TOP_Y) / 2 - 0.005, WALL_Z - 0.035);
    star.deleteAttribute('uv');
    parts.push(star);
  }
  return parts.map((geometry) => ({ geometry }));
}

function buildCliff(seed: number, detail: number): GeometryPart[] {
  const parts: THREE.BufferGeometry[] = [];
  const fineStep = 0.11 / detail;
  const TOP = 30;

  // The face the recess is cut into (z = 1.1), from wall to wall, with the opening left out below 3.7 m.
  // Near the opening's edges the face is worn round and stands back; its beds are rougher there.
  const edgeDist = (x: number, y: number): number => {
    // distance to the opening's outline (0 on it), outside it
    const dx = Math.abs(x) - SPLAY_X;
    const dy = y - (TOP_Y + LIP);
    if (dx >= 0 && dy <= 0) return dx;
    if (dx < 0 && dy >= 0) return dy;
    if (dx >= 0 && dy >= 0) return Math.hypot(dx, dy);
    return 0;
  };
  const faceAt = (x: number, y: number): readonly [number, number, number] => {
    const d = edgeDist(x, y);
    const rough = 0.6 + 0.9 * sstep(1.4, 0.0, d);
    let back = rockRecess(x + 40, y, seed, rough);
    back += 0.1 * sstep(0.32, 0, d) * sstep(0.32, 0, d); // the worn arris
    // over the recess the rock stands back almost to the carved wall and leans out again higher up: a low lip
    // over the frieze, not a roof
    if (y > TOP_Y) {
      back += (FACE_Z - WALL_Z - 0.2) * sstep(TOP_Y + 3.4, TOP_Y, y) * sstep(SPLAY_X + 0.45, SPLAY_X - 0.35, Math.abs(x));
    }
    // the foot spreads forward a little under the sand line
    const foot = 0.25 * sstep(0.4, -1.3, y) * sstep(SPLAY_X - 0.2, SPLAY_X + 0.5, Math.abs(x));
    return [x, y, FACE_Z - back + foot];
  };
  const xs = lines([-COURT_X - 0.35, -SPLAY_X, fineStep], [-SPLAY_X, SPLAY_X, fineStep], [SPLAY_X, COURT_X + 0.35, fineStep]);
  const ys = lines([-1.4, TOP_Y + LIP, fineStep], [TOP_Y + LIP, 6.5, fineStep], [6.5, 12, fineStep * 3], [12, TOP, fineStep * 12]);
  parts.push(grid(xs, ys, faceAt, false, (x, y) => !(Math.abs(x) < SPLAY_X && y < TOP_Y + LIP)));

  // the splayed flanks of the recess: from the face's edge in to the carved wall
  const ysFlank = ys.filter((y) => y <= TOP_Y + LIP + 1e-6);
  const yLow = ysFlank[0];
  const ts = range(0, 1, fineStep / 0.95);
  for (const s of [-1, 1]) {
    const nx = -s * 0.8;
    const nz = 0.6; // the flank's outward lie, roughly
    parts.push(
      grid(
        ts,
        ysFlank,
        (t, y) => {
          const e = faceAt(s * SPLAY_X, y);
          const v = (y - yLow) / (TOP_Y + LIP - yLow);
          const yi = yLow + v * (TOP_Y + 0.03 - yLow);
          const ix = s * (RECESS_X - 0.03);
          const iz = WALL_Z - 0.1;
          // the foot of the flank spreads toward the door: fallen and worn rock under the sand line
          const spread = 0.34 * sstep(0.9, -1.3, y) * (s < 0 ? 1 : 0.55);
          const bx = e[0] + (ix - e[0]) * t - s * spread * Math.sin(t * Math.PI) * 0.9;
          const bz = e[2] + (iz - e[2]) * t + spread * Math.sin(t * Math.PI) * 0.5;
          const fade = Math.sin(t * Math.PI); // agree with the face at one edge and with the wall at the other
          const back = (rockRecess(t * 0.95 + s * 17 + 90, y, seed + 2, 1.5) - 0.02) * fade * sstep(1, 0.9, v);
          return [bx - nx * back, e[1] + (yi - e[1]) * t, bz - nz * back];
        },
        s < 0,
      ),
    );
  }
  // the underside of the rock over the recess, from the face's lower edge back to the carved wall's top
  const xsTop = xs.filter((x) => Math.abs(x) <= SPLAY_X + 1e-6);
  parts.push(
    grid(
      xsTop,
      ts,
      (x, t) => {
        const e = faceAt(x, TOP_Y + LIP);
        const xi = (x / SPLAY_X) * (RECESS_X - 0.03);
        const sag = 0.06 * Math.sin(t * Math.PI) * fbm(x * 0.9, t * 2, 0.4, seed + 51, 2);
        return [x + (xi - x) * t, e[1] + (TOP_Y + 0.03 - e[1]) * t - sag, e[2] + (WALL_Z - 0.1 - e[2]) * t];
      },
      true,
    ),
  );

  // the court's two rock walls (x = -3.5 and 3.5), from behind the face to the canyon's mouth, and the mouth's
  // own wall (z = 10) either side of the slot
  const zsCourt = lines([FACE_Z - 0.45, 10.4, fineStep]);
  for (const s of [-1, 1]) {
    parts.push(
      grid(
        zsCourt,
        ys,
        (z, y) => {
          const back = rockRecess(z + (s < 0 ? 0 : 70), y, seed + 4 + (s < 0 ? 0 : 3), 0.75);
          const lean = 0.012 * Math.max(0, y); // the walls stand a little open toward the sky
          return [s * (COURT_X + back + lean), y, z];
        },
        s > 0,
      ),
    );
    const xsMouth = lines([1.25, COURT_X + 0.5, fineStep * 1.6]);
    parts.push(
      grid(
        xsMouth,
        ys,
        (x, y) => {
          const back = rockRecess(x * 1.0 + (s < 0 ? 120 : 150), y, seed + 6, 0.7);
          return [s * x, y, 10.0 + back * 0.8];
        },
        s < 0,
      ),
    );
  }
  return parts.map((geometry) => ({ geometry }));
}

function buildSand(seed: number, detail: number): GeometryPart[] {
  const step = 0.075 / detail;
  const xs = range(-COURT_X - 0.3, COURT_X + 0.3, step);
  const zs = lines([0.2, 10.2, step], [10.2, 18.2, step * 2.5]);
  const g = grid(xs, zs, (x, z) => [x, frontSandHeight(x, z, seed), z], true);
  return [{ geometry: g }];
}

/**
 * The entrance's forms. Four meshes: guardians, facade, rock, sand.
 */
export function buildFrontForms(materials: FrontMaterials, tier: FrontTier, rng: SeededRandom): FrontForms {
  const detail = DETAIL[tier];
  const seed = rng.stream('front.forms').int(100000) + 11;

  const left = buildGuardian({ seed: seed + 1, broken: new Map([[13, 0.62]]), headTurn: 0.0, shoulderDrop: 0 }, detail);
  const right = buildGuardian(
    { seed: seed + 2, broken: new Map([[3, 0.7], [4, 0.86], [15, 0.55]]), headTurn: -0.012, shoulderDrop: -0.015 },
    detail,
  );
  const mL = new THREE.Matrix4().makeTranslation(-1.4, 0, 0);
  const mR = new THREE.Matrix4().makeTranslation(1.4, 0, 0);
  const guardiansGeom = mergeGeometryParts([
    ...left.map((p) => ({ geometry: p.geometry, matrix: mL })),
    ...right.map((p) => ({ geometry: p.geometry, matrix: mR })),
  ]);
  worldUv(guardiansGeom, 1.6);
  const guardians = tag(new THREE.Mesh(guardiansGeom, materials.carvedReliefLight), 'Seated stone figures', 'statue');
  guardians.name = 'front_forms_guardians';

  const facadeGeom = mergeGeometryParts(buildFacade(seed + 3, detail));
  worldUv(facadeGeom, 2.2);
  const facade = tag(new THREE.Mesh(facadeGeom, materials.carvedSandstone), 'Tomb front, carved face', 'wall');
  facade.name = 'front_forms_facade';

  const cliffGeom = mergeGeometryParts(buildCliff(seed + 4, detail));
  worldUv(cliffGeom, 6);
  const cliff = tag(new THREE.Mesh(cliffGeom, materials.layeredRedCliff), 'Rock round the recess and court walls', 'rock');
  cliff.name = 'front_forms_cliff';

  const sandGeom = mergeGeometryParts(buildSand(seed + 5, detail));
  worldUv(sandGeom, 3);
  const sand = tag(new THREE.Mesh(sandGeom, materials.rippledSand), 'Sand drift up to the door', 'floor');
  sand.name = 'front_forms_sand';
  sand.castShadow = false;

  return {
    meshes: [guardians, facade, cliff, sand],
    guardians,
    facade,
    cliff,
    sand,
    disposables: [guardiansGeom, facadeGeom, cliffGeom, sandGeom],
  };
}
