// Front quality round 1 (staging in code): the entrance's large forms, built toward S02.
// The seated guardians, the cut doorway and its facade, the weathered rock round the recess, the court's rock walls
// and the wind-banked sand. Deterministic from the seed; no asset, no Math.random.
// Sizes and places are world/layout.json's (Area 2); the walker's floor (src/scenes/colliders.ts) is not changed.

import * as THREE from 'three';
import { applyFrontShade } from './shade';
import { SeededRandom } from '../../core/random';
import type { FrontMaterials } from './materials';
import type { FrontTextureAtlas } from './textures';
import { FRONT_AREA_ID, FRONT_UNIT, type FrontTier } from './spec';
import { mergeGeometryParts, type GeometryPart } from './geometry';
import { FRONT_LINTEL_PROUD, FRONT_LINTEL_TOP, FRONT_R5_FORM, FRONT_R5_MATERIAL } from './r5';
import { FRONT_R6_STONES, frontR6RimBack } from './r6';
import { buildFrontR6Stones, frontR6Behind } from './stones';

/**
 * The figure trial. Off: the shared hero figures stay as they are (Addendum 007 Part B: a figure with a face or
 * hands starts from MPFB's human base shaped by script; the figures built here from swept solids do not, so they
 * may not replace the shared ones). The trial's code is kept for the comparison only.
 */
export const FRONT_FIGURE_TRIAL = false;

/**
 * The bent leg's two rock walls (past z = 22, turned 35 degrees, 8 m to the mouth). Built here to world/layout.json,
 * and kept off: the walker's own collision test (src/scenes/colliders.ts, resolveHorizontalCollision) turns the two
 * bent-leg cliff boxes the other way round from the layout, so by that test a walker can stand where these walls
 * would be (measured, round 2 report). The walker's floor governs; the colliders are not this unit's to move.
 * The bent leg's sand, which lies on the walker's floor, is drawn either way.
 */
export const FRONT_BENT_LEG_WALLS = false;

/**
 * The forms' sand on the bent leg (past the bend, to half a metre short of the mouth). Written, and kept off: it is
 * seen through the canyon's mouth from the camp and changes that view (camp.test at 1360x765: 28 pixels in a box
 * 25 by 2, measured, round 2 report). Off, the bent leg's ground is the first bent floor, a flat box whose top is
 * the walker's floor, drawn as it was, and camp.test is the same picture pixel for pixel.
 */
export const FRONT_BENT_LEG_SAND = false;

export interface FrontForms {
  readonly meshes: THREE.Mesh[];
  readonly guardians: THREE.Mesh | null;
  readonly facade: THREE.Mesh;
  readonly cliff: THREE.Mesh;
  readonly sand: THREE.Mesh | null;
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
    parts.push(blob([s * 0.245, 0.655, 0.985], [0.235, 0.175, 0.095], segs));
  }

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
          { c: [s * 0.615, 0.27, 0.7], rx: 0.155, rz: 0.17 },
          { c: [s * 0.615, 0.1, 0.8], rx: 0.155, rz: 0.165 },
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
/** Turns a panel to face the court (a point inside it): every panel is drawn from the side it is seen from. */
function faceCourt(g: THREE.BufferGeometry, toward: readonly [number, number, number] = [0, 1.5, 5]): THREE.BufferGeometry {
  const n = g.attributes.normal as THREE.BufferAttribute;
  const p = g.attributes.position as THREE.BufferAttribute;
  let sum = 0;
  for (let i = 0; i < n.count; i++) {
    sum += n.getX(i) * (toward[0] - p.getX(i)) + n.getY(i) * (toward[1] - p.getY(i)) + n.getZ(i) * (toward[2] - p.getZ(i));
  }
  if (sum < 0 && g.index) {
    const idx = g.index.array as Uint16Array | Uint32Array;
    for (let i = 0; i < idx.length; i += 3) {
      const t = idx[i + 1];
      idx[i + 1] = idx[i + 2];
      idx[i + 2] = t;
    }
    g.index.needsUpdate = true;
    g.computeVertexNormals();
  }
  return g;
}

/** A point of a panel: x, y, z, then (when given) the bed's tone 0..1, the shade 0..1, how far it is dressed 0..1. */
type Placed = readonly number[];

function grid(
  us: readonly number[],
  vs: readonly number[],
  place: (u: number, v: number) => Placed,
  flip: boolean,
  keep?: (u: number, v: number) => boolean,
  toward?: readonly [number, number, number],
): THREE.BufferGeometry {
  const nu = us.length;
  const nv = vs.length;
  const pos = new Float32Array(nu * nv * 3);
  const aux = new Float32Array(nu * nv * 3);
  let o = 0;
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      const p = place(us[i], vs[j]);
      aux[o] = p.length > 3 ? p[3] : -1;
      aux[o + 1] = p.length > 4 ? p[4] : 0;
      aux[o + 2] = p.length > 5 ? p[5] : 0;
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
  g.setAttribute('aux', new THREE.BufferAttribute(aux, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return faceCourt(g, toward);
}

// ---------------------------------------------------------------------------------------------------------------
// the rock: one function of place, so that faces meeting at an edge agree
// ---------------------------------------------------------------------------------------------------------------

/** The cell a run falls in when the cells' edges are thrown off the even spacing: its number and its two edges. */
function cellOf(t: number, a: number, seed: number, jitter: number): readonly [number, number, number] {
  let i = Math.floor(t);
  const edge = (k: number): number => k + (hash3(k, a, 17, seed) - 0.5) * 2 * jitter;
  if (t < edge(i)) i -= 1;
  else if (t >= edge(i + 1)) i += 1;
  return [i, edge(i), edge(i + 1)];
}

/** How far a bed or a strip stands back: a few fixed steps, so neighbours meet at a ledge and not on a slope. */
const SETBACKS = [0, 0, 0.04, 0.1, 0.18, 0.3] as const;

/**
 * A rock face at a point, by the point's height `y` and its run `s` along the face: how far it stands back
 * (positive: into the rock, never less than 0) and the tone (0..1) of the bed the point lies in.
 * Ledges, not swells: upright fractures cut the face into strips, each its own plane (set back by a step and turned
 * a little); level beds of uneven thickness, thrown a hand's width at each fracture, each set back by a step, some
 * undercut at the foot; blocks lost out of a bed, square-edged. The same bed gives the colour (see rockColour).
 * `rough` scales the steps (the recess's edges are rougher than the court's walls).
 */
export function rockBed(s: number, y: number, seed: number, rough: number): readonly [number, number] {
  const STRIP = 2.7;
  const lean = fbm(s * 0.21, y * 0.07, 3.3, seed + 5, 2) * 0.3; // a fracture is not plumb
  const sw = (s + lean) / STRIP;
  const [ci, c0, c1] = cellOf(sw, 1, seed, 0.3);
  const width = (c1 - c0) * STRIP;
  const cf = (sw - c0) / (c1 - c0);
  const dEdge = Math.min(cf, 1 - cf) * width;
  const near = cf > 0.5 ? ci + 1 : ci;
  const open = hash3(near, 3, 2, seed);
  const crack = open > 0.35 ? (0.09 + open * 0.14) * Math.max(0, 1 - dEdge / 0.09) : 0;
  const stripBack = SETBACKS[Math.floor(hash3(ci, 11, 3, seed) * 6)] * 0.45;
  const turnRate = (hash3(ci, 12, 3, seed) - 0.5) * 0.12;
  const turn = turnRate * (cf - 0.5) * width + Math.abs(turnRate) * 0.5 * width;

  // beds
  const BED = 0.62;
  const yw = y + s * 0.02 + (hash3(ci, 2, 9, seed) - 0.5) * 0.16 + fbm(s * 0.5, y * 0.2, 1.1, seed + 9, 2) * 0.04;
  const [bi, b0, b1] = cellOf(yw / BED, 5, seed, 0.38);
  const bf = (yw / BED - b0) / (b1 - b0);
  const own = hash3(bi, 5, ci, seed) > 0.84 ? ci : 0; // some beds break their own way in a strip
  const bedBack = SETBACKS[Math.floor(hash3(bi, 6, own, seed) * 6)];
  const under = hash3(bi, 7, 0, seed) > 0.55 ? 0.045 * sstep(0.3, 0.0, bf) : 0;
  const [mi, m0, m1] = cellOf((s + lean) / 0.8, 9, seed, 0.3);
  // round 3: a lost block is a weathered hollow, eased in over a hand's breadth from its four edges, not a square notch
  const mf = ((s + lean) / 0.8 - m0) / (m1 - m0);
  const lostEase =
    sstep(0, 0.22, Math.min(mf, 1 - mf) * (m1 - m0) * 0.8) * sstep(0, 0.16, Math.min(bf, 1 - bf) * (b1 - b0) * BED);
  const lost = hash3(bi, 8, mi, seed + ci) > 0.9 - rough * 0.05 ? (0.1 + 0.14 * hash3(bi, 9, mi, seed)) * lostEase : 0;

  const swell = (0.5 + 0.5 * fbm(s * 0.16, y * 0.11, 0.7, seed + 3, 3)) * 0.07;
  const fine = (0.5 + 0.5 * fbm(s * 1.9, y * 3.4, 4.2, seed + 13, 3)) * 0.016;
  const back = Math.min(0.75, rough * (stripBack + turn + bedBack + lost + under)) + crack + swell + fine;
  return [back, hash3(bi, 21, 0, seed)];
}

/** How far a rock face stands back at a point (see rockBed). */
export function rockRecess(s: number, y: number, seed: number, rough: number): number {
  return rockBed(s, y, seed, rough)[0];
}

// ---------------------------------------------------------------------------------------------------------------
// the walker's floor in the court (src/scenes/colliders.ts, floorHeightAt), which the sand follows
// ---------------------------------------------------------------------------------------------------------------

export function frontWalkFloor(z: number): number {
  if (z >= 7) return -1.2;
  if (z <= 0) return 0;
  return -1.2 + (1.2 * (7 - z)) / 7;
}

/** The drift takes this far from the edge of the ground no walker can reach to come to its full slope. */
const BANK_FEATHER = 0.4;

/**
 * The high drift against the right figure (world/layout.json, Area 2: x 0.75..3.5, z 0.3..3.2, top 0.3), kept to the
 * ground no walker can stand on: the right figure's own box (x 0.55..2.25, z 0.3..1.8) and the right flank's
 * (x 2.2..3.5, z 0..1.1). Returns the rise above the walker's floor: 0 on every point a walker can reach, feathered
 * from 0 at that ground's edge to a bank at half a metre a metre, capped at the layout's top.
 */
export function frontBankRise(x: number, z: number): number {
  if (x <= 0.75 || x >= 3.5 || z >= 1.8) return 0;
  let d: number;
  if (x <= 2.25) {
    d = Math.min(1.8 - z, x - 0.75);
    d = z > 1.1 ? Math.min(d, 2.25 - x) : Math.min(d, Math.hypot(2.25 - x, 1.1 - z));
  } else {
    if (z >= 1.1) return 0;
    d = 1.1 - z;
  }
  if (d <= 0) return 0;
  // round 3: no kerb and no step. The drift feathers out of the floor at the box's edge (rise 0 and slope 0 there)
  // and climbs to half a metre a metre further in.
  const rise = 0.5 * d * sstep(0, BANK_FEATHER, d);
  return Math.max(0, Math.min(rise, 0.28 - frontWalkFloor(z)));
}

/**
 * The drawn sand's height. On every point a walker can reach it is the walker's floor and the wind's ripples on it
 * (2 to 18 mm); it rises only on ground no walker can stand on.
 */
export function frontSandHeight(x: number, z: number, seed: number): number {
  const rp = z * 19.5 + x * 4.2 + fbm(x * 0.9, z * 0.9, 2.2, seed + 23, 2) * 5.5;
  const rAmp = 0.004 + 0.004 * (0.5 + 0.5 * fbm(x * 0.6, z * 0.6, 5.1, seed + 25, 2));
  let h = frontWalkFloor(z) + 0.01 + (Math.sin(rp) * 0.75 + Math.sin(rp * 2 + 0.7) * 0.25) * rAmp;
  h += frontBankRise(x, z);
  // sand lodged in the angle of the court's walls: only beyond the walls' own line, where no walker's foot comes
  // (round 3: from an uneven line and on a long slope; round 2's even 0.25 m step read as a kerb along the walls)
  if (z < 10) {
    const from = 3.5 + 0.14 * (0.5 + 0.5 * fbm(z * 0.9, x > 0 ? 3.1 : 7.7, 1.3, seed + 27, 2));
    h += 0.16 * sstep(from, from + 0.7, Math.abs(x));
  }
  return h;
}

// ---------------------------------------------------------------------------------------------------------------
// the canyon's run: straight to z = 22, then turned 35 degrees to the mouth (world/layout.json, Area 2)
// ---------------------------------------------------------------------------------------------------------------

const BEND_Z = 22;
const BEND_RAD = (35 * Math.PI) / 180;
const BEND_DIR: readonly [number, number] = [Math.sin(BEND_RAD), Math.cos(BEND_RAD)];
/** The run at the mouth: 8 m past the bend, at (4.589, 28.553). */
const MOUTH_RUN = BEND_Z + 8;

/**
 * A point of the canyon by its run `a` along the centre line (a = z on the straight leg) and its offset `v` to the
 * right of it. Across the bend the cross direction turns evenly and is lengthened so that a point stays `v` from
 * its own leg's centre line: the walls meet at the layout's two corners (z 21.606 inside, 22.394 outside).
 */
function canyonPoint(a: number, v: number): readonly [number, number] {
  const theta = BEND_RAD * sstep(BEND_Z - 1, BEND_Z + 1, a);
  const own = a > BEND_Z ? BEND_RAD : 0;
  const len = v / Math.cos(theta - own);
  const cx = a > BEND_Z ? (a - BEND_Z) * BEND_DIR[0] : 0;
  const cz = a > BEND_Z ? BEND_Z + (a - BEND_Z) * BEND_DIR[1] : a;
  return [cx + Math.cos(theta) * len, cz - Math.sin(theta) * len];
}

// ---------------------------------------------------------------------------------------------------------------
// build
// ---------------------------------------------------------------------------------------------------------------

type Rgb = readonly [number, number, number];
const lin = (v: number): number => Math.pow(Math.max(0, v) / 255, 2.2);
const mix3 = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/**
 * Paints a solid by vertex: `fn` gives the colour (sRGB, 0..255) from the place, the normal and the hollow
 * (above 0 in a crease, below 0 on a standing edge; the mean neighbour's offset along the normal, in edge lengths).
 */
function paint(
  g: THREE.BufferGeometry,
  fn: (
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    hollow: number,
    tone: number,
    shade: number,
    dress: number,
  ) => Rgb,
): void {
  const aux = (g.attributes.aux as THREE.BufferAttribute | undefined) ?? null;
  const p = g.attributes.position as THREE.BufferAttribute;
  const n = g.attributes.normal as THREE.BufferAttribute;
  const count = p.count;
  const sx = new Float32Array(count);
  const sy = new Float32Array(count);
  const sz = new Float32Array(count);
  const sl = new Float32Array(count);
  const sn = new Uint16Array(count);
  const idx = g.index ? (g.index.array as Uint16Array | Uint32Array) : null;
  if (idx) {
    for (let i = 0; i < idx.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        const a = idx[i + k];
        const b = idx[i + ((k + 1) % 3)];
        const ex = p.getX(b) - p.getX(a);
        const ey = p.getY(b) - p.getY(a);
        const ez = p.getZ(b) - p.getZ(a);
        const l = Math.hypot(ex, ey, ez);
        sx[a] += ex; sy[a] += ey; sz[a] += ez; sl[a] += l; sn[a] += 1;
        sx[b] -= ex; sy[b] -= ey; sz[b] -= ez; sl[b] += l; sn[b] += 1;
      }
    }
  }
  const col = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const nx = n.getX(i);
    const ny = n.getY(i);
    const nz = n.getZ(i);
    let hollow = 0;
    if (sn[i] > 0 && sl[i] > 0) hollow = (sx[i] * nx + sy[i] * ny + sz[i] * nz) / sl[i];
    const c = fn(
      p.getX(i),
      p.getY(i),
      p.getZ(i),
      nx,
      ny,
      nz,
      hollow,
      aux ? aux.getX(i) : -1,
      aux ? aux.getY(i) : 0,
      aux ? aux.getZ(i) : 0,
    );
    col[i * 3] = lin(c[0]);
    col[i * 3 + 1] = lin(c[1]);
    col[i * 3 + 2] = lin(c[2]);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
}

/**
 * Joins painted solids into one: place, normal, colour; the uv is laid afterwards by `worldUv`.
 * `creaseDeg`: a corner whose face lies further than this from the rounded normal takes its face's own normal, so a
 * ledge or a broken face shows as an edge and is not shaded round.
 */
function mergePainted(parts: readonly THREE.BufferGeometry[], creaseDeg = 0): THREE.BufferGeometry {
  const flat = parts.map((g) => (g.index ? g.toNonIndexed() : g));
  let total = 0;
  for (const g of flat) total += g.attributes.position.count;
  const pos = new Float32Array(total * 3);
  const nrm = new Float32Array(total * 3);
  const col = new Float32Array(total * 3);
  let o = 0;
  for (const g of flat) {
    const c = g.attributes.position.count * 3;
    pos.set((g.attributes.position.array as Float32Array).subarray(0, c), o);
    nrm.set((g.attributes.normal.array as Float32Array).subarray(0, c), o);
    if (g.attributes.color) col.set((g.attributes.color.array as Float32Array).subarray(0, c), o);
    else col.fill(1, o, o + c);
    o += c;
  }
  if (creaseDeg > 0) {
    const limit = Math.cos((creaseDeg * Math.PI) / 180);
    for (let i = 0; i + 8 < total * 3; i += 9) {
      const ux = pos[i + 3] - pos[i];
      const uy = pos[i + 4] - pos[i + 1];
      const uz = pos[i + 5] - pos[i + 2];
      const vx = pos[i + 6] - pos[i];
      const vy = pos[i + 7] - pos[i + 1];
      const vz = pos[i + 8] - pos[i + 2];
      let fx = uy * vz - uz * vy;
      let fy = uz * vx - ux * vz;
      let fz = ux * vy - uy * vx;
      const fl = Math.hypot(fx, fy, fz);
      if (fl < 1e-12) continue;
      fx /= fl;
      fy /= fl;
      fz /= fl;
      for (let k = i; k < i + 9; k += 3) {
        if (nrm[k] * fx + nrm[k + 1] * fy + nrm[k + 2] * fz < limit) {
          nrm[k] = fx;
          nrm[k + 1] = fy;
          nrm[k + 2] = fz;
        }
      }
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(total * 2), 2));
  for (const g of flat) g.dispose();
  for (const g of parts) g.dispose();
  return out;
}

const SAND_LIGHT: Rgb = [238, 200, 158];
const SAND_DEEP: Rgb = [216, 168, 124];

/**
 * Rock: each bed its own stone (the bed the form itself is cut in: rockBed's tone), so a change of colour falls on
 * a ledge; creases dark, standing edges worn pale, sand lodged on ledges; the flanks' dressed stone pale.
 */
function rockColour(seed: number) {
  // round 3: the sheet's red layered cliff (#8C4830 to #B56241), a little lifted; the laminae are laid per pixel in
  // shade.ts, so a bed's own tone moves the colour only a little and no bed stands out as a block
  const PALE: Rgb = [196, 112, 76];
  const DEEP: Rgb = [150, 78, 52];
  const VARNISH: Rgb = [96, 52, 38];
  const DRESSED: Rgb = [226, 178, 136];
  const DRESSED_WARM: Rgb = [212, 156, 114];
  const PALE_STONE: Rgb = [238, 204, 168];
  const PALE_WARM: Rgb = [220, 174, 134];
  return (
    x: number,
    y: number,
    z: number,
    _nx: number,
    ny: number,
    _nz: number,
    hollow: number,
    tone: number,
    shade: number,
    dress: number,
  ): Rgb => {
    const s = x + z * 0.6;
    let c: Rgb;
    if (tone >= 0) {
      c = mix3(DEEP, PALE, 0.3 + 0.45 * tone);
    } else {
      c = mix3(DEEP, PALE, 0.6);
    }
    // water stains running down from breaks
    const run = 0.5 + 0.5 * fbm(s * 2.6, y * 0.22, 3.9, seed + 67, 2);
    c = mix3(c, VARNISH, 0.16 * sstep(0.62, 0.85, run));
    if (dress > 0) {
      const patch = 0.5 + 0.5 * fbm(s * 0.55, y * 0.45, 0.8, seed + 81, 3);
      const d = mix3(mix3(DRESSED, DRESSED_WARM, sstep(0.35, 0.8, patch)), VARNISH, 0.2 * sstep(0.66, 0.88, run) * sstep(0.4, 3.2, y));
      c = mix3(c, d, dress);
    }
    if (FRONT_R5_MATERIAL) {
      // round 5: over the entrance the cliff is the pale stone the front is cut from (S02), bed by bed a little
      // warmer or paler, stained where water runs; it goes over into the red cliff higher up and to the sides
      const pale = frontPaleOverEntrance(x, y, z) * (1 - dress);
      const stone = mix3(mix3(PALE_WARM, PALE_STONE, tone >= 0 ? 0.25 + 0.75 * tone : 0.6), VARNISH, 0.22 * sstep(0.6, 0.85, run));
      c = mix3(c, stone, pale);
    }
    const m = 1 + 0.05 * fbm(x * 1.4, y * 1.4, z * 1.4, seed + 69, 2);
    let k = m * (1 - 0.55 * Math.max(0, Math.min(0.42, hollow))) * (1 + 0.25 * Math.max(0, Math.min(0.3, -hollow)));
    k *= 1 - 0.14 * sstep(-0.1, -0.7, ny);
    // the slot canyon is 2.5 m wide and 30 m deep: the sun does not reach its walls, so they are painted in shade
    // (round 3: the shade itself is drawn per pixel in shade.ts; only a trace is left in the colour)
    k *= 1 - 0.12 * shade;
    c = [c[0] * k, c[1] * k, c[2] * k];
    // sand lodged on ledges and, thinly, against the foot
    c = mix3(c, SAND_LIGHT, 0.5 * sstep(0.6, 0.92, ny));
    c = mix3(c, SAND_LIGHT, 0.3 * sstep(frontWalkFloor(z) + 0.45, frontWalkFloor(z) + 0.05, y));
    return c;
  };
}

/**
 * Round 5 (material): how far the rock at a place is the pale stone over the entrance: 1 over the recess from the
 * frieze up, going over into the red cliff between 6.5 and 11 m up and beyond the recess's sides. The shader's twin
 * is frontPale (shade.ts).
 */
export function frontPaleOverEntrance(x: number, y: number, z: number): number {
  return sstep(1.5, 1.2, z) * sstep(4.9, 4.2, Math.abs(x)) * sstep(3.62, 3.74, y) * sstep(11, 6.5, y);
}

/** The carved face: one pale dressed stone, stained under the frieze, scoured pale at the foot. */
function wallColour(seed: number) {
  const BASE: Rgb = [226, 178, 136];
  const WARM: Rgb = [212, 156, 114];
  const STAIN: Rgb = [150, 98, 72];
  return (x: number, y: number, z: number, _nx: number, ny: number, _nz: number, hollow: number): Rgb => {
    const patch = 0.5 + 0.5 * fbm(x * 0.55, y * 0.45, 0.8, seed + 81, 3);
    let c = mix3(BASE, WARM, sstep(0.35, 0.8, patch));
    const run = 0.5 + 0.5 * fbm(x * 3.1, y * 0.3, 2.4, seed + 83, 2);
    c = mix3(c, STAIN, 0.34 * sstep(0.6, 0.85, run) * sstep(0.4, 3.2, y));
    const m = 1 + 0.06 * fbm(x * 2.2, y * 2.2, z * 2.2, seed + 85, 2);
    let k = m * (1 - 1.7 * Math.max(0, Math.min(0.4, hollow))) * (1 + 0.45 * Math.max(0, Math.min(0.3, -hollow)));
    k *= 1 - 0.35 * sstep(-0.1, -0.7, ny);
    c = [c[0] * k, c[1] * k, c[2] * k];
    c = mix3(c, SAND_LIGHT, 0.4 * sstep(frontWalkFloor(z) + 1.0, frontWalkFloor(z) + 0.1, y));
    return c;
  };
}

/** Sand: pale on the crests, deeper in the troughs and where it lies in the lee of the walls. */
function sandColour(seed: number) {
  return (x: number, y: number, z: number, _nx: number, ny: number, nz: number, hollow: number): Rgb => {
    const patch = 0.5 + 0.5 * fbm(x * 0.5, z * 0.5, 0.2, seed + 91, 3);
    let c = mix3(SAND_DEEP, SAND_LIGHT, 0.35 + 0.65 * sstep(0.2, 0.8, patch));
    void y;
    const k = (1 - 2.2 * Math.max(0, Math.min(0.2, hollow))) * (1 + 0.8 * Math.max(0, Math.min(0.2, -hollow))) * (0.93 + 0.5 * Math.max(-0.2, Math.min(0.2, nz))) * (0.9 + 0.1 * ny);
    c = [c[0] * k, c[1] * k, c[2] * k];
    if (FRONT_R5_MATERIAL) {
      // round 5: where the sand lies against stone it is in the stone's lee: a little deeper, most at the contact
      const d = z < 10 ? Math.min(COURT_X - Math.abs(x), Math.abs(x) > 1.3 ? 10 - z : 9) : 1.3 - Math.abs(x);
      const lee = (z < 10 ? sstep(1.2, 2.0, z) : sstep(BEND_Z - 0.4, BEND_Z - 1.4, z)) * 0.2 * sstep(0.32, 0.0, d);
      c = [c[0] * (1 - lee), c[1] * (1 - lee * 1.08), c[2] * (1 - lee * 1.15)];
    }
    return c;
  };
}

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
  // by triangle (the joined solids are not indexed): one projection for its three corners, so no face is smeared
  const p = g.attributes.position as THREE.BufferAttribute;
  const n = g.attributes.normal as THREE.BufferAttribute;
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i + 2 < p.count; i += 3) {
    const ax = Math.abs(n.getX(i) + n.getX(i + 1) + n.getX(i + 2));
    const ay = Math.abs(n.getY(i) + n.getY(i + 1) + n.getY(i + 2));
    const az = Math.abs(n.getZ(i) + n.getZ(i + 1) + n.getZ(i + 2));
    for (let k = i; k < i + 3; k++) {
      if (ay > (ax + az) * 1.6) uv.setXY(k, p.getX(k) / tile, p.getZ(k) / tile);
      else if (ax >= az) uv.setXY(k, p.getZ(k) / tile, p.getY(k) / tile);
      else uv.setXY(k, p.getX(k) / tile, p.getY(k) / tile);
    }
  }
  uv.needsUpdate = true;
}

const WALL_Z = 0.46; // the carved face, 16 cm proud of the door slab's face: the doorway reads as cut into it
const RECESS_X = 2.2;
const SPLAY_X = 3.3; // the recess opens to this at the cliff face: flanks 1.45 m broad (round 1: 2.78, 0.96 m)
const FLANK_IN_X = 2.05; // where a flank meets the carved wall, behind the wall's edge
const FLANK_IN_Z = WALL_Z - 0.1;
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

/** Where a flank's dressed stone ends and the rock above it begins: a broken line, by the run `t` across the flank. */
function flankTop(_side: number, _t: number, _seed: number): number {
  // round 3: one level cut. Round 2's broken line (notches by cell) stood as teeth where rock met dressed stone.
  return 4.5;
}

/** A fallen block: a box by its centre, size, turn and tilt, its corners knocked about; faces flat (see mergePainted). */
function fallenBlock(
  cx: number,
  cy: number,
  cz: number,
  w: number,
  h: number,
  d: number,
  turn: number,
  tilt: number,
  seed: number,
  tone: number,
  shade: number,
): THREE.BufferGeometry {
  const pos = new Float32Array(24);
  const aux = new Float32Array(24);
  const ct = Math.cos(turn);
  const st = Math.sin(turn);
  for (let i = 0; i < 8; i++) {
    const sx = i & 1 ? 0.5 : -0.5;
    const sy = i & 2 ? 0.5 : -0.5;
    const sz = i & 4 ? 0.5 : -0.5;
    const j = (k: number): number => (hash3(i, k, 3, seed) - 0.5) * 0.3;
    const top = sy > 0 ? 0.86 : 1;
    const lx = (sx + j(1) * 0.5) * w * top;
    let ly = (sy + j(2) * 0.4) * h;
    const lz = (sz + j(3) * 0.5) * d * top;
    ly += lx * tilt;
    pos[i * 3] = cx + lx * ct + lz * st;
    pos[i * 3 + 1] = cy + ly;
    pos[i * 3 + 2] = cz - lx * st + lz * ct;
    aux[i * 3] = tone;
    aux[i * 3 + 1] = shade;
    aux[i * 3 + 2] = 0;
  }
  // corners: bit 0 = +x, bit 1 = +y, bit 2 = +z; faces wound outward
  const idx = [
    0, 2, 3, 0, 3, 1, // -z
    4, 5, 7, 4, 7, 6, // +z
    0, 4, 6, 0, 6, 2, // -x
    1, 3, 7, 1, 7, 5, // +x
    2, 6, 7, 2, 7, 3, // +y
    0, 1, 5, 0, 5, 4, // -y
  ];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aux', new THREE.BufferAttribute(aux, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/**
 * Fallen blocks and chips, each seated in the sand, only on ground no walker can stand on: the flanks' feet (the
 * layout's flank boxes), the kerb that holds the right figure's drift (inside that figure's own box and the right
 * flank's), the foot of the court's walls beyond the walls' own line, and the foot of the canyon's walls beyond
 * theirs.
 */
function buildDebris(seed: number): THREE.BufferGeometry[] {
  // round 3: no kerb, no chips. Round 2's kerb along the right figure's drift and its chips at the walls' feet were
  // small boxes and read as cubes. What is left: a few broken stones, rounded and worn, half sunk at each flank's foot
  // (inside the layout's flank boxes, where no walker can stand).
  const out: THREE.BufferGeometry[] = [];
  const r = new SeededRandom(seed).stream('front.debris');
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const ax = FLANK_IN_X + 0.3 + (i + r.range(0.1, 0.9)) * ((SPLAY_X - 0.25 - FLANK_IN_X - 0.3) / 3);
      const zf = FLANK_IN_Z + ((ax - FLANK_IN_X) * (FACE_Z - FLANK_IN_Z)) / (SPLAY_X - FLANK_IN_X);
      const room = 1.04 - zf;
      const rad = Math.min(0.24, room * 0.42) * r.range(0.6, 1);
      if (rad < 0.05) continue;
      const x = s * ax;
      const z = zf + rad + r.range(0, Math.max(0, room - rad * 2));
      const ry = rad * r.range(0.5, 0.8);
      const y = frontWalkFloor(z) + 0.01 + frontBankRise(x, z) * 0.65 + ry * r.range(-0.1, 0.25);
      const g = blob([0, 0, 0], [rad * r.range(1.0, 1.5), ry, rad], 9);
      g.rotateY(r.range(0, Math.PI));
      g.rotateZ(r.range(-0.25, 0.25));
      g.translate(x, y, z);
      weather(g, seed + 31 + out.length * 13, rad * 0.22, 5.5, rad * 0.5);
      // fallen from the dressed flank: the flank's pale stone
      const aux = new Float32Array((g.attributes.position as THREE.BufferAttribute).count * 3);
      for (let k = 0; k < aux.length; k += 3) {
        aux[k] = 0.5;
        aux[k + 2] = 0.85;
      }
      g.setAttribute('aux', new THREE.BufferAttribute(aux, 3));
      out.push(g);
    }
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// round 5: the rock's form over the entrance, at the slot's rim and at the walls' feet
// ---------------------------------------------------------------------------------------------------------------

/**
 * Stone lost from the lintel course: spalls along its lower and upper arris (flat-bottomed, their edges worn) and
 * its two ends knocked off. Returns how far the face stands back there.
 */
function lintelChip(x: number, y: number, seed: number): number {
  let c = 0;
  const CELL = 0.42;
  const i0 = Math.floor(x / CELL);
  for (let i = i0 - 1; i <= i0 + 1; i++) {
    if (hash3(i, 31, 7, seed) < 0.4) continue;
    const cx = (i + 0.2 + 0.6 * hash3(i, 32, 7, seed)) * CELL;
    const cy = TOP_Y + 0.05; // the lower arris; the upper one is broken in lengths (lintelTop)
    // long along the arris and shallow up the face: the edge is broken off, the face is not dented
    const r = 0.05 + 0.07 * hash3(i, 34, 7, seed);
    const q = Math.hypot((x - cx) * 0.42, (y - cy) * 1.0) / r;
    // a spall: flat-bottomed, its edge broken off short (a quarter of its radius), not a worn dent
    if (q < 1) c = Math.max(c, (0.06 + 0.07 * hash3(i, 35, 7, seed)) * (q < 0.76 ? 1 : (1 - q) / 0.24));
  }
  return Math.min(0.17, c);
}

/**
 * The lintel course's upper edge: lengths of it are broken away (0.07 to 0.24 m lower, their ends short and steep),
 * and its right corner is lost. A broken outline, where trial c had dents in the face.
 */
function lintelTop(x: number, seed: number): number {
  const LEN = 0.55;
  const [ci, c0, c1] = cellOf(x / LEN, 61, seed, 0.35);
  const f = (x / LEN - c0) / (c1 - c0);
  const dEnd = Math.min(f, 1 - f) * (c1 - c0) * LEN;
  // a break runs aslant, deepest at one end of its length: not a square notch
  const slant = 0.3 + 0.7 * (hash3(ci, 64, 0, seed) > 0.5 ? f : 1 - f);
  const notch = hash3(ci, 62, 0, seed) > 0.58 ? (0.07 + 0.17 * hash3(ci, 63, 0, seed)) * slant * sstep(0, 0.04, dEnd) : 0;
  const corner = 0.36 * sstep(1.52, 1.62, x) + 0.12 * sstep(-1.75, -1.86, x);
  return FRONT_LINTEL_TOP - Math.max(notch, corner);
}

/** Round 5: the two joints of the cliff over the lintel, by height: where each stands (the shader draws them dark). */
export function frontCliffJointX(k: number, y: number): number {
  return (k === 1 ? -0.95 + (y - 5) * 0.07 : 1.2 - (y - 5) * 0.05) + 0.05 * Math.sin(y * 2.1 + k * 1.7);
}

/**
 * The cliff over the lintel course (S02): level beds of uneven thickness across the whole breadth, each standing back
 * by a small step and rounded at its lip, some undercut; two joints, not plumb, thrown at a bed; hollows weathered
 * out of a bed. Shallow (under 0.3 m), so a hard shadow across it does not stand as teeth. Returns how far it stands
 * back and its bed's tone.
 */
function cliffOverLintel(x: number, y: number, seed: number): readonly [number, number] {
  const BED = 0.5;
  const yw = y + x * 0.025 + fbm(x * 0.45, y * 0.2, 1.1, seed + 9, 2) * 0.07;
  const [bi, b0, b1] = cellOf(yw / BED, 5, seed, 0.4);
  const thick = (b1 - b0) * BED;
  const bf = (yw / BED - b0) / (b1 - b0);
  const step = [0, 0.025, 0.05, 0.085, 0.12][Math.floor(hash3(bi, 6, 0, seed) * 5)];
  // the bed's lip: its upper arris worn round, its foot undercut where the bed below stands further out
  const lip = 0.035 * sstep(0.1, 0.0, (1 - bf) * thick);
  const under = hash3(bi, 7, 0, seed) > 0.45 ? 0.05 * sstep(0.14, 0.0, bf * thick) : 0;
  let joint = 0;
  for (const k of [1, 2]) {
    joint = Math.max(joint, (0.05 + 0.05 * hash3(bi, 33 + k, 0, seed)) * sstep(0.08, 0.0, Math.abs(x - frontCliffJointX(k, y))));
  }
  const [mi, m0, m1] = cellOf(x / 1.1, 9, seed, 0.3);
  const mf = (x / 1.1 - m0) / (m1 - m0);
  const ease = sstep(0, 0.2, Math.min(mf, 1 - mf) * (m1 - m0) * 1.1) * sstep(0, 0.1, Math.min(bf, 1 - bf) * thick);
  const lost = hash3(bi, 8, mi, seed) > 0.86 ? (0.06 + 0.07 * hash3(bi, 9, mi, seed)) * ease : 0;
  const swell = (0.5 + 0.5 * fbm(x * 0.5, y * 0.3, 0.7, seed + 3, 3)) * 0.05;
  const fine = (0.5 + 0.5 * fbm(x * 2.3, y * 3.6, 4.2, seed + 13, 3)) * 0.014;
  return [Math.min(0.3, step + lip + under + lost) + joint + swell + fine, hash3(bi, 21, 0, seed)];
}

/**
 * Blocks lost from the slot's rim at the court's mouth: by height, in courses of uneven thickness, the corner stands
 * back by this much (never forward of the wall's own line), most at the mouth and back at the line a block's length in.
 */
export function rimBreak(side: number, a: number, y: number, seed: number): number {
  const k = side > 0 ? 1 : 2;
  const [ci] = cellOf((y + 1.5) / 0.85, 40 + k, seed, 0.36);
  if (hash3(ci, 44, k, seed) < 0.36) return 0;
  const depth = 0.07 + 0.31 * hash3(ci, 45, k, seed);
  const len = 0.35 + 0.8 * hash3(ci, 46, k, seed);
  return depth * sstep(10 + len, 10 + len * 0.4, a);
}

/**
 * A ledge at a wall's foot: 1 where the foot stands out to the wall's own line (a shelf of uneven height, in
 * lengths of about a metre and a half, some lengths without one), 0 above it. Its ends are worn off.
 */
function footLedge(run: number, h: number, seed: number): number {
  const LEN = 1.5;
  const [ci, c0, c1] = cellOf(run / LEN, 51, seed, 0.4);
  if (hash3(ci, 52, 0, seed) < 0.3) return 0;
  const top = 0.1 + 0.5 * hash3(ci, 53, 0, seed) + 0.09 * fbm(run * 1.7, 0.3, 1.7, seed + 55, 2);
  const f = (run / LEN - c0) / (c1 - c0);
  const dEnd = Math.min(f, 1 - f) * (c1 - c0) * LEN;
  // its nose is not a ruled line: along its run it stands between half way and all the way out to the wall's line
  const nose = 0.45 + 0.55 * sstep(-0.35, 0.45, fbm(run * 1.3, 0.7, 2.9, seed + 56, 2));
  return sstep(top + 0.09, top - 0.05, h) * sstep(0, 0.22, dEnd) * nose;
}

/** Sand banked against the walls' feet: its rise over the drawn sand, by the distance `d` inside the wall's line. */
function sandBank(run: number, d: number, side: number, seed: number): number {
  const amp = 0.03 + 0.09 * (0.5 + 0.5 * fbm(run * 0.8, side * 3.1, 2.7, seed + 57, 2));
  // it starts inside the reach of the body's edge only (the body's centre comes no nearer a wall's line than its
  // radius, 0.2 m): where a walker's centre can stand, the sand is the walker's floor as before
  const wide = 0.1 + 0.1 * (0.5 + 0.5 * fbm(run * 0.55, side * 5.3, 0.9, seed + 59, 2));
  return amp * sstep(wide, -0.22, d);
}

/** The banked sand's rise at a place (round 5; 0 with the form off). */
export function frontSandBank(x: number, z: number, seed: number): number {
  if (!FRONT_R5_FORM) return 0;
  const s = x < 0 ? -1 : 1;
  if (z < 10) {
    // the court's walls, from the flanks' feet to the mouth; and the mouth's own wall either side of the slot
    let h = sandBank(z + (s < 0 ? 0 : 31), COURT_X - Math.abs(x), s, seed) * sstep(1.2, 2.0, z);
    h = Math.max(h, sandBank(x * 1.0 + 60, 10 - z, s, seed) * sstep(1.3, 1.75, Math.abs(x)));
    return h;
  }
  // the straight leg (its run is z, its offset x); thinner
  return 0.7 * sandBank(z + (s < 0 ? 90 : 130), 1.3 - Math.abs(x), s, seed) * sstep(10.0, 10.5, z) * sstep(BEND_Z - 0.4, BEND_Z - 1.4, z);
}

/**
 * Rubble at the walls' feet: worn stones of several sizes, half sunk in the banked sand, in loose groups; each lies
 * against the wall's own line (no part of a stone further than 0.18 m inside it).
 */
function buildRubble(seed: number): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  const r = new SeededRandom(seed).stream('front.rubble');
  const stone = (x: number, z: number, rad: number, shade: number): void => {
    const ry = rad * r.range(0.45, 0.75);
    const y = frontSandHeight(x, z, seed - 16) + frontSandBank(x, z, seed - 16) + ry * r.range(-0.25, 0.2);
    const g = blob([0, 0, 0], [rad * r.range(1.0, 1.6), ry, rad * r.range(0.8, 1.1)], rad > 0.14 ? 9 : 7);
    g.rotateY(r.range(0, Math.PI));
    g.rotateZ(r.range(-0.3, 0.3));
    g.translate(x, y, z);
    weather(g, seed + 37 + out.length * 13, rad * 0.24, 5.5, rad * 0.55);
    const aux = new Float32Array((g.attributes.position as THREE.BufferAttribute).count * 3);
    const tone = r.range(0.25, 0.75);
    for (let k = 0; k < aux.length; k += 3) {
      aux[k] = tone;
      aux[k + 1] = shade;
    }
    g.setAttribute('aux', new THREE.BufferAttribute(aux, 3));
    out.push(g);
  };
  const group = (place: (run: number, inside: number) => readonly [number, number], run: number, shade: number): void => {
    const n = 1 + Math.floor(r.range(0, 3.99));
    for (let i = 0; i < n; i++) {
      const rad = i === 0 ? r.range(0.09, 0.2) : r.range(0.04, 0.1);
      // a stone's far edge lies at most 0.18 m inside the wall's line (its longest half is 1.6 rad): within the
      // reach of the body's edge, never where the body's centre can stand
      const p = place(run + (i === 0 ? 0 : r.range(-0.45, 0.45)), 0.18 - rad * 1.6 - r.range(0, 0.1));
      stone(p[0], p[1], rad, shade);
    }
  };
  for (const s of [-1, 1]) {
    // the court's walls
    for (let i = 0; i < 4; i++) group((run, inside) => [s * (COURT_X - inside), run], 2.0 + (i + r.range(0.1, 0.9)) * 1.9, 0);
    // the slot's walls, straight leg (wall line 1.25; the rock itself stands at least 0.16 m beyond it)
    for (let i = 0; i < 5; i++) group((run, inside) => [s * (1.3 - inside), run], 10.7 + (i + r.range(0.1, 0.9)) * 2.1, 1);
  }
  return out;
}

function buildCliff(seed: number, detail: number): GeometryPart[] {
  const parts: THREE.BufferGeometry[] = [];
  const fineStep = 0.11 / detail;
  const TOP = 30;

  // The face the recess is cut into (z = 1.1), from wall to wall, with the opening left out.
  // Near the opening's edges the rock is rougher; where the flank is dressed the arris is a cut edge.
  const faceAt = (x: number, y: number): Placed => {
    const d = Math.max(0, Math.abs(x) - SPLAY_X);
    const rough = 0.6 + 0.9 * sstep(1.4, 0.0, d);
    const bed = rockBed(x + 40, y, seed, rough);
    let back = bed[0];
    // round 3: the strip between the recess's edge and the court's wall (0.2 m and the wall's lean) is one plane at
    // every height, so it meets the flank and the court's wall in two straight arrises (round 2: two rough faces
    // crossing there stood as teeth); dressed up to the flank's cut, rock above
    const plane = sstep(0.75, 0.45, d);
    const cut = y < flankTop(Math.sign(x), 0, seed) ? plane : 0;
    back = back * (1 - plane) + 0.03 * plane;
    // the foot spreads forward a little under the sand line
    const foot = 0.25 * sstep(0.4, -1.3, y) * sstep(SPLAY_X - 0.2, SPLAY_X + 0.5, Math.abs(x));
    return [x, y, FACE_Z - back + foot, bed[1], 0, cut];
  };
  const xs = lines([-COURT_X - 1.2, -SPLAY_X, fineStep], [-SPLAY_X, SPLAY_X, fineStep], [SPLAY_X, COURT_X + 1.2, fineStep]);
  const ys = lines([-1.4, TOP_Y + LIP, fineStep], [TOP_Y + LIP, 6.5, fineStep], [6.5, 12, fineStep * 3], [12, TOP, fineStep * 12]);
  parts.push(grid(xs, ys, faceAt, false, (x) => !(Math.abs(x) < SPLAY_X)));

  // The splayed flanks of the recess, from the face's edge in to the carved wall: dressed stone (a cut plane, leaning
  // back a little, with breaks) up to a broken line near 4.5 m; above it the rock, standing proud of the cut.
  const flankLen = Math.hypot(SPLAY_X - FLANK_IN_X, FACE_Z - FLANK_IN_Z);
  const ts = range(0, 1, fineStep / flankLen);
  for (const s of [-1, 1]) {
    const nx = (-s * (FACE_Z - FLANK_IN_Z)) / flankLen;
    const nz = (SPLAY_X - FLANK_IN_X) / flankLen; // the flank's outward lie
    const breaks: Array<[number, number, number, number]> = [];
    const bs = new SeededRandom(seed).stream(`front.flank.breaks.${s}`);
    for (let i = 0; i < 4; i++) breaks.push([bs.range(0.12, 0.88), bs.range(-0.2, 4.0), bs.range(0.2, 0.5), bs.range(0.015, 0.04)]);
    parts.push(
      grid(
        ts,
        ys,
        (t, y) => {
          const e = faceAt(s * SPLAY_X, y);
          const bx = e[0] + (s * FLANK_IN_X - e[0]) * t;
          const bz = e[2] + (FLANK_IN_Z - e[2]) * t;
          const fade = Math.sin(t * Math.PI); // agree with the face at one edge and with the wall at the other
          const bed = rockBed(t * flankLen + s * 17 + 90, y, seed + 2, 1.2);
          let back: number;
          let dress = 0;
          if (y < flankTop(s, t, seed)) {
            dress = 1;
            back = 0.07 * fade + 0.014 * Math.max(0, y) * fade + fbm(t * 3, y * 2.2, s, seed + 73, 2) * 0.008;
            for (const [bt, by, br, bd] of breaks) {
              const q = Math.hypot((t - bt) * flankLen, (y - by) * 0.8) / br;
              if (q < 1) back += bd * (q < 0.6 ? 1 : (1 - q) / 0.4) * fade; // a spalled face: flat-bottomed, its edge worn
            }
          } else {
            // round 3: flat toward the carved wall, so the rock over the frieze meets it in a straight line
            back = (bed[0] - 0.1) * fade * sstep(0.62, 0.38, t);
          }
          return [bx - nx * back, y, bz - nz * back, bed[1], 0, dress];
        },
        s < 0,
      ),
    );
  }
  // the rock over the frieze, at the back of the recess: it starts behind the carved wall's top and leans out
  // over it by a hand's width, then stands as ledged rock up the cliff. No roof.
  const xsBack = lines([-FLANK_IN_X - 0.5, FLANK_IN_X + 0.5, FRONT_R5_FORM ? fineStep * 0.5 : fineStep]);
  // round 5: finer rows through the lintel course and the first metre of cliff over it
  const ysBack = FRONT_R5_FORM
    ? lines([TOP_Y, TOP_Y + 0.06, 0.03], [TOP_Y + 0.06, FRONT_LINTEL_TOP - 0.4, fineStep * 0.5], [FRONT_LINTEL_TOP - 0.4, FRONT_LINTEL_TOP + 0.06, 0.03], [FRONT_LINTEL_TOP + 0.06, 5.6, fineStep * 0.5]).concat(ys.filter((y) => y > 5.6 + fineStep * 0.4))
    : ys.filter((y) => y >= TOP_Y - 1e-6);
  parts.push(
    grid(
      xsBack,
      ysBack,
      (x, y) => {
        if (FRONT_R5_FORM) {
          // round 5: a lintel course over the frieze, a hand's breadth proud of the carved face, its arrises spalled
          // and its ends knocked off; over it the cliff stands back on a ledge and is broken into beds and lost blocks
          const flat = sstep(1.9, 1.3, Math.abs(x)); // no relief at the two ends, where it runs into the flanks
          const span = sstep(2.3, 1.95, Math.abs(x));
          const rise = sstep(TOP_Y, TOP_Y + 0.05, y);
          const top = lintelTop(x, seed + 16);
          const course = sstep(top + 0.02, top - 0.02, y);
          const bed = cliffOverLintel(x, y, seed + 12);
          const lintel = 0.24 + (FRONT_LINTEL_PROUD - 0.14 - lintelChip(x, y, seed + 14)) * span + fbm(x * 3.1, y * 3.1, 0.4, seed + 15, 2) * 0.006;
          const cliff = 0.24 - (0.07 + bed[0]) * flat;
          const z = WALL_Z - 0.1 + rise * (lintel * course + cliff * (1 - course));
          return [x, y, z, bed[1], 0, FRONT_R5_MATERIAL ? course * rise * sstep(2.5, 2.2, Math.abs(x)) : 0];
        }
        const out = sstep(TOP_Y, TOP_Y + 0.12, y);
        // beds and strips at about half the cliff's measure here: the panel is only 5 m broad
        const bed = rockBed(x * 1.9 + 300, y * 1.5, seed + 12, 0.5);
        // round 3: no relief at its two ends, where it runs into the flanks and where the right flank's shadow
        // falls on it (a hard shadow across ledges stands as teeth)
        const relief = sstep(1.9, 1.3, Math.abs(x));
        return [x, y, WALL_Z - 0.1 + out * (0.24 - Math.min(0.24, bed[0] * 0.8) * relief), bed[1]];
      },
      false,
    ),
  );

  // the court's two rock walls (x = -3.5 and 3.5), from behind the face to the canyon's mouth, and the mouth's
  // own wall (z = 10) either side of the slot. Never inside the walls' own line.
  const zsCourt = lines([FACE_Z - 0.45, 10.4, fineStep]);
  for (const s of [-1, 1]) {
    parts.push(
      grid(
        zsCourt,
        ys,
        (z, y) => {
          const bed = rockBed(z + (s < 0 ? 0 : 70), y, seed + 4 + (s < 0 ? 0 : 3), 0.8);
          const lean = 0.012 * Math.max(0, y); // the walls stand a little open toward the sky
          // round 5: at the foot a ledge stands out to the wall's own line, of uneven height, in lengths
          const ledge = FRONT_R5_FORM ? footLedge(z + (s < 0 ? 0 : 23), y - frontWalkFloor(z), seed + 31) * sstep(1.7, 2.3, z) * sstep(9.95, 9.6, z) : 0;
          const back = bed[0] * (1 - ledge) + ledge * (0.015 + 0.03 * (0.5 + 0.5 * fbm(z * 2.3, y * 2.3, s, seed + 33, 2)));
          // round 3: flat where it meets the cliff's face (z = 1.1), taking its relief within a metre
          return [s * (COURT_X + back * sstep(1.15, 2.1, z) + lean * (1 - ledge)), y, z, bed[1]];
        },
        s > 0,
      ),
    );
    const xsMouth = lines([1.25, COURT_X + 1.2, fineStep * 1.6]);
    parts.push(
      grid(
        xsMouth,
        ys,
        (x, y) => {
          const bed = rockBed(x * 1.0 + (s < 0 ? 120 : 150), y, seed + 6, 0.75);
          // round 5: its edge at the slot follows the rim's breaks
          // round 6: and stands back behind the rim's stones
          const edge = FRONT_R5_FORM ? 1.25 + rimBreak(s, 10, y, seed + 35) + frontR6RimBack(10) : 1.25;
          return [s * Math.max(x, edge), y, 10.0 + bed[0] * 0.8, bed[1]];
        },
        s < 0,
      ),
    );
  }
  // The slot canyon (layout: 2.5 wide): the straight leg, z 10 to 22, which frames the entrance from the approach,
  // and the bent leg, turned 35 degrees, 8 m on to the mouth at (4.589, 28.553). The walls start flush with the
  // court's mouth and take their own relief further out; never inside their own line (1.25 m from the centre line).
  const ysSlot = lines([-1.5, 7.5, fineStep * 1.5], [7.5, 14, fineStep * 4], [14, TOP, fineStep * 12]);
  // round 5: finer along the first metre and a half, where the rim is broken
  const legs: Array<[number[], readonly [number, number, number]]> = [
    [FRONT_R5_FORM ? lines([9.8, 11.4, fineStep], [11.4, BEND_Z, fineStep * 2.2]) : lines([9.8, BEND_Z, fineStep * 2.2]), [0, 1.5, 5]],
  ];
  if (FRONT_BENT_LEG_WALLS) {
    legs.push([lines([BEND_Z, MOUTH_RUN, fineStep * 2.2]), [BEND_DIR[0] * 4, 1.5, BEND_Z + BEND_DIR[1] * 4]]);
  }
  for (const s of [-1, 1]) {
    for (const [runs, toward] of legs) {
      parts.push(
        grid(
          runs,
          ysSlot,
          (a, y) => {
            const free = sstep(10.3, 11.2, a);
            const bed = rockBed(a + (s < 0 ? 200 : 260), y, seed + 8 + (s < 0 ? 0 : 1), 1.3);
            const lean = 0.008 * Math.max(0, y);
            // round 5: blocks lost from the rim at the court's mouth; a ledge at the foot, out to 3 cm from the line
            const rim = FRONT_R5_FORM ? rimBreak(s, a, y, seed + 35) + frontR6RimBack(a) : 0;
            const ledge = FRONT_R5_FORM ? footLedge(a + (s < 0 ? 40 : 71), y - frontWalkFloor(a), seed + 31) * sstep(10.9, 11.6, a) * sstep(BEND_Z - 0.3, BEND_Z - 1.2, a) : 0;
            const stand = (0.16 + bed[0] * 0.9 + lean) * (1 - ledge) + ledge * (0.03 + 0.03 * (0.5 + 0.5 * fbm(a * 2.3, y * 2.3, s, seed + 33, 2)));
            const p = canyonPoint(a, s * (1.25 + stand * free + rim));
            // in shade from just inside the court's mouth; the light comes in again at the far mouth
            const shade = sstep(10.15, 11.6, a) * (0.45 + 0.55 * sstep(MOUTH_RUN, MOUTH_RUN - 3, a));
            return [p[0], y, p[1], bed[1], shade];
          },
          s > 0,
          undefined,
          toward,
        ),
      );
    }
  }
  parts.push(...buildDebris(seed + 21));
  if (FRONT_R5_FORM) parts.push(...buildRubble(seed + 17));
  return parts.map((geometry) => ({ geometry }));
}

function buildSand(seed: number, detail: number): GeometryPart[] {
  const step = 0.075 / detail;
  // the court
  const xs = range(-COURT_X - 0.3, COURT_X + 0.3, step);
  const court = grid(xs, lines([0.2, 10.2, step]), (x, z) => [x, frontSandHeight(x, z, seed) + frontSandBank(x, z, seed), z], true);
  // the canyon: the straight leg and 0.6 m round the bend, where it comes down onto the first bent floor (flat, at the
  // walker's floor), which is drawn from there on (index.ts). With FRONT_BENT_LEG_SAND it runs on to half a metre
  // short of the mouth instead. Its first row lies a finger under the court's last.
  const sandEnd = FRONT_BENT_LEG_SAND ? MOUTH_RUN - 0.5 : BEND_Z + 0.6;
  const runs = lines([10.1, 10.2, 0.1], [10.2, 18.5, step * 1.5], [18.5, sandEnd, step * 3]);
  const vs = range(-1.95, 1.95, step * 1.5);
  const canyon = grid(runs, vs, (a, v) => {
    const p = canyonPoint(a, v);
    const h = frontSandHeight(p[0], p[1], seed) + frontSandBank(p[0], p[1], seed) - (a < 10.15 ? 0.012 : 0);
    const end = sstep(sandEnd - 0.6, sandEnd, a);
    const floor = frontWalkFloor(p[1]);
    return [p[0], h + (floor + 0.001 - h) * end, p[1]];
  }, true);
  return [{ geometry: court }, { geometry: canyon }];
}

export interface FrontFormsOptions {
  /** Off: the carved face and the rock only (the sand and the ground stay as they were). */
  readonly sand?: boolean;
}

/**
 * The entrance's forms. Four meshes: guardians, facade, rock, sand.
 */
export function buildFrontForms(
  materials: FrontMaterials,
  atlas: FrontTextureAtlas,
  tier: FrontTier,
  rng: SeededRandom,
  options: FrontFormsOptions = {},
): FrontForms {
  const detail = DETAIL[tier];
  const seed = rng.stream('front.forms').int(100000) + 11;
  const disposables: Array<{ dispose(): void }> = [];
  const meshes: THREE.Mesh[] = [];

  // paint: the forms' own materials. Colour is laid by vertex (beds, stains, worn edges, creases, lodged sand);
  // the map gives only grain, so nothing reads as coursed masonry.
  const stone = (name: string, bump: number, strata: number, set = atlas.weatheredStone): THREE.MeshStandardMaterial => {
    const m = new THREE.MeshStandardMaterial({
      name,
      map: set.map,
      roughnessMap: set.roughnessMap,
      bumpMap: set.bumpMap,
      bumpScale: bump,
      color: 0xffffff,
      roughness: 0.93,
      metalness: 0,
      vertexColors: true,
    });
    applyFrontShade(m, { strata });
    disposables.push(m);
    return m;
  };
  const sandMat = materials.rippledSand.clone();
  sandMat.name = 'front_forms_sand';
  sandMat.color.set(0xffffff);
  sandMat.map = null;
  sandMat.vertexColors = true;
  applyFrontShade(sandMat, { strata: 0 });
  disposables.push(sandMat);

  let guardians: THREE.Mesh | null = null;
  if (FRONT_FIGURE_TRIAL) {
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
    guardians = tag(new THREE.Mesh(guardiansGeom, materials.carvedReliefLight), 'Seated stone figures', 'statue');
    guardians.name = 'front_forms_guardians';
    guardians.userData.figureTrial = true;
    disposables.push(guardiansGeom);
    meshes.push(guardians);
  }

  const wallPaint = wallColour(seed + 3);
  const facadeParts = buildFacade(seed + 3, detail).map((p) => p.geometry);
  for (const g of facadeParts) paint(g, wallPaint);
  const facadeGeom = mergePainted(facadeParts);
  worldUv(facadeGeom, 1.3);
  const facade = tag(new THREE.Mesh(facadeGeom, stone('front_forms_carved_face', 0.02, 0.3)), 'Tomb front, carved face', 'wall');
  facade.name = 'front_forms_facade';

  const rockPaint = rockColour(seed + 4);
  const cliffParts = buildCliff(seed + 4, detail).map((p) => p.geometry);
  // round 6: the rock right behind the stones is painted darker (joints and hollows between them)
  const rockPaint6: typeof rockPaint = (x, y, z, nx, ny, nz, hollow, tone, shade, dress) => {
    const c = rockPaint(x, y, z, nx, ny, nz, hollow, tone, shade, dress);
    const k = 1 - 0.5 * frontR6Behind(x, y, z);
    return [c[0] * k, c[1] * k, c[2] * k];
  };
  for (const g of cliffParts) paint(g, FRONT_R6_STONES ? rockPaint6 : rockPaint);
  // round 6: the broken stones at the rim and over the entrance, painted each by itself, joined into the rock
  if (FRONT_R6_STONES) cliffParts.push(...buildFrontR6Stones(seed + 41, frontWalkFloor));
  const cliffGeom = mergePainted(cliffParts, 34);
  worldUv(cliffGeom, 2.4);
  const cliff = tag(new THREE.Mesh(cliffGeom, stone('front_forms_rock', 0.1, 1)), 'Rock round the recess and court walls', 'rock');
  cliff.name = 'front_forms_cliff';

  meshes.push(facade, cliff);
  disposables.push(facadeGeom, cliffGeom);

  let sand: THREE.Mesh | null = null;
  if (options.sand !== false) {
    const sandPaint = sandColour(seed + 5);
    const sandParts = buildSand(seed + 5, detail).map((p) => p.geometry);
    for (const g of sandParts) paint(g, sandPaint);
    const sandGeom = mergePainted(sandParts);
    worldUv(sandGeom, 3);
    sand = tag(new THREE.Mesh(sandGeom, sandMat), 'Sand on the walker\'s floor, court and canyon', 'floor');
    sand.name = 'front_forms_sand';
    sand.castShadow = false;
    meshes.push(sand);
    disposables.push(sandGeom);
  }
  return { meshes, guardians, facade, cliff, sand, disposables };
}
