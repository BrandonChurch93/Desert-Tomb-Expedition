// Tomb front (staging in code): the entrance's carved face and the rock round the recess, the court's rock walls
// and the straight leg of the slot canyon. A port of quality round 2's rock and facade only: no sand, no ground
// change, no debris, no figure. Deterministic from the seed; no asset, no Math.random.
// Sizes and places are world/layout.json's (Area 2); the walker's floor and colliders are not touched.

import * as THREE from 'three';
import { SeededRandom } from '../../core/random';
import type { FrontMaterials } from './materials';
import type { FrontTextureAtlas } from './textures';
import { FRONT_AREA_ID, FRONT_UNIT, type FrontTier } from './spec';
import type { GeometryPart } from './geometry';

/**
 * The bent leg's two rock walls (past z = 22, turned 35 degrees, 8 m to the mouth). Built here to world/layout.json,
 * and kept off: the walker's own collision test (src/scenes/colliders.ts, resolveHorizontalCollision) turns the two
 * bent-leg cliff boxes the other way round from the layout, so by that test a walker can stand where these walls
 * would be (measured, round 2 report). The walker's floor governs; the colliders are not this unit's to move.
 */
export const FRONT_BENT_LEG_WALLS = false;

export interface FrontForms {
  readonly meshes: THREE.Mesh[];
  readonly facade: THREE.Mesh;
  readonly cliff: THREE.Mesh;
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
  const [mi] = cellOf((s + lean) / 0.8, 9, seed, 0.3);
  const lost = hash3(bi, 8, mi, seed + ci) > 0.9 - rough * 0.05 ? 0.1 + 0.14 * hash3(bi, 9, mi, seed) : 0;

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

/**
 * Rock: each bed its own stone (the bed the form itself is cut in: rockBed's tone), so a change of colour falls on
 * a ledge; creases dark, standing edges worn pale, sand lodged on ledges; the flanks' dressed stone pale.
 */
function rockColour(seed: number) {
  const PALE: Rgb = [222, 170, 130];
  const DEEP: Rgb = [176, 114, 84];
  const CREAM: Rgb = [236, 200, 162];
  const VARNISH: Rgb = [112, 66, 50];
  const DRESSED: Rgb = [226, 178, 136];
  const DRESSED_WARM: Rgb = [212, 156, 114];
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
      c = tone > 0.86 ? CREAM : tone < 0.1 ? mix3(DEEP, VARNISH, 0.4) : mix3(DEEP, PALE, (tone - 0.1) / 0.76);
    } else {
      c = mix3(DEEP, PALE, 0.6);
    }
    // water stains running down from breaks
    const run = 0.5 + 0.5 * fbm(s * 2.6, y * 0.22, 3.9, seed + 67, 2);
    c = mix3(c, VARNISH, 0.22 * sstep(0.62, 0.85, run));
    if (dress > 0) {
      const patch = 0.5 + 0.5 * fbm(s * 0.55, y * 0.45, 0.8, seed + 81, 3);
      const d = mix3(mix3(DRESSED, DRESSED_WARM, sstep(0.35, 0.8, patch)), VARNISH, 0.2 * sstep(0.66, 0.88, run) * sstep(0.4, 3.2, y));
      c = mix3(c, d, dress);
    }
    const m = 1 + 0.07 * fbm(x * 1.4, y * 1.4, z * 1.4, seed + 69, 2);
    let k = m * (1 - 1.0 * Math.max(0, Math.min(0.42, hollow))) * (1 + 0.5 * Math.max(0, Math.min(0.3, -hollow)));
    k *= 1 - 0.14 * sstep(-0.1, -0.7, ny);
    // the slot canyon is 2.5 m wide and 30 m deep: the sun does not reach its walls, so they are painted in shade
    k *= 1 - 0.5 * shade;
    c = [c[0] * k, c[1] * k, c[2] * k];
    // sand lodged on ledges and, thinly, against the foot
    c = mix3(c, SAND_LIGHT, 0.75 * sstep(0.4, 0.85, ny));
    c = mix3(c, SAND_LIGHT, 0.3 * sstep(frontWalkFloor(z) + 0.45, frontWalkFloor(z) + 0.05, y));
    return c;
  };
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
function flankTop(side: number, t: number, seed: number): number {
  const notch = hash3(Math.floor(t * 3.2 + 7), side, 4, seed) > 0.62 ? -0.32 : 0;
  return 4.5 + notch + (hash3(Math.floor(t * 9 + 3), side, 5, seed) - 0.5) * 0.16;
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
    const cut = y < flankTop(Math.sign(x), 0, seed) ? sstep(0.2, 0.03, d) : 0;
    back = back * (1 - cut) + 0.03 * cut;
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
    for (let i = 0; i < 9; i++) breaks.push([bs.range(0.08, 0.92), bs.range(-0.2, 4.3), bs.range(0.14, 0.42), bs.range(0.04, 0.11)]);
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
            back = (bed[0] - 0.1) * fade;
          }
          return [bx - nx * back, y, bz - nz * back, bed[1], 0, dress];
        },
        s < 0,
      ),
    );
  }
  // the rock over the frieze, at the back of the recess: it starts behind the carved wall's top and leans out
  // over it by a hand's width, then stands as ledged rock up the cliff. No roof.
  const xsBack = lines([-FLANK_IN_X - 0.5, FLANK_IN_X + 0.5, fineStep]);
  const ysBack = ys.filter((y) => y >= TOP_Y - 1e-6);
  parts.push(
    grid(
      xsBack,
      ysBack,
      (x, y) => {
        const out = sstep(TOP_Y, TOP_Y + 0.12, y);
        // beds and strips at about half the cliff's measure here: the panel is only 5 m broad
        const bed = rockBed(x * 1.9 + 300, y * 1.5, seed + 12, 1.25);
        return [x, y, WALL_Z - 0.1 + out * (0.24 - Math.min(0.24, bed[0] * 0.8)), bed[1]];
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
          return [s * (COURT_X + bed[0] + lean), y, z, bed[1]];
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
          return [s * x, y, 10.0 + bed[0] * 0.8, bed[1]];
        },
        s < 0,
      ),
    );
  }
  // The slot canyon (layout: 2.5 wide): the straight leg, z 10 to 22, which frames the entrance from the approach,
  // and the bent leg, turned 35 degrees, 8 m on to the mouth at (4.589, 28.553). The walls start flush with the
  // court's mouth and take their own relief further out; never inside their own line (1.25 m from the centre line).
  const ysSlot = lines([-1.5, 7.5, fineStep * 1.5], [7.5, 14, fineStep * 4], [14, TOP, fineStep * 12]);
  const legs: Array<[number[], readonly [number, number, number]]> = [[lines([9.8, BEND_Z, fineStep * 2.2]), [0, 1.5, 5]]];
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
            const p = canyonPoint(a, s * (1.25 + (0.16 + bed[0] * 0.9 + lean) * free));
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
  return parts.map((geometry) => ({ geometry }));
}

/**
 * The entrance's forms. Two meshes: the carved face and the rock.
 */
export function buildFrontForms(
  _materials: FrontMaterials,
  atlas: FrontTextureAtlas,
  tier: FrontTier,
  rng: SeededRandom,
): FrontForms {
  const detail = DETAIL[tier];
  const seed = rng.stream('front.forms').int(100000) + 11;
  const disposables: Array<{ dispose(): void }> = [];
  const meshes: THREE.Mesh[] = [];

  // paint: the forms' own materials. Colour is laid by vertex (beds, stains, worn edges, creases, lodged sand);
  // the map gives only grain, so nothing reads as coursed masonry.
  const stone = (name: string, bump: number, set = atlas.weatheredStone): THREE.MeshStandardMaterial => {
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
    disposables.push(m);
    return m;
  };
  const wallPaint = wallColour(seed + 3);
  const facadeParts = buildFacade(seed + 3, detail).map((p) => p.geometry);
  for (const g of facadeParts) paint(g, wallPaint);
  const facadeGeom = mergePainted(facadeParts);
  worldUv(facadeGeom, 1.3);
  const facade = tag(new THREE.Mesh(facadeGeom, stone('front_forms_carved_face', 0.02)), 'Tomb front, carved face', 'wall');
  facade.name = 'front_forms_facade';

  const rockPaint = rockColour(seed + 4);
  const cliffParts = buildCliff(seed + 4, detail).map((p) => p.geometry);
  for (const g of cliffParts) paint(g, rockPaint);
  const cliffGeom = mergePainted(cliffParts, 34);
  worldUv(cliffGeom, 2.4);
  const cliff = tag(new THREE.Mesh(cliffGeom, stone('front_forms_rock', 0.1)), 'Rock round the recess and court walls', 'rock');
  cliff.name = 'front_forms_cliff';

  meshes.push(facade, cliff);
  disposables.push(facadeGeom, cliffGeom);

  return { meshes, facade, cliff, disposables };
}
