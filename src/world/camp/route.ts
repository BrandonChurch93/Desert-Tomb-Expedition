// Camp / entrance repair (trial; stand-in): opens the walking route through the camp's cliff masses.
//
// The camp's Blender cliffs (`camp_canyon_cliffs_hero`, four closed rock masses and ten boulders in one mesh) leave a
// channel between them 0.1 to 1.4 m wide whose middle lies about half a metre right of the route, so the walker, who
// walks world/layout.json's 2.5 m canyon, walks inside the left mass (measured, front round 6 report). Here the
// loaded copy of that mesh is reshaped: each mass's skin that faces the route is carried back, on its own side, by
// as much as its own nearest face stands inside the route's wall line there (measured over the run and the height),
// so the skin comes to stand at the wall line with its own facets and relief as they were; deeper into the mass the
// carry dies away. No vertex, triangle or uv is added or removed; normals, the file on disk, its textures, the
// colliders and the walker are not changed. With the switch off the mesh is as loaded.

import * as THREE from 'three';

/** Off: the cliffs are drawn exactly as loaded. */
export const CAMP_ROUTE_OPEN = true;

export const CAMP_ROUTE_CLIFF_MESH = 'camp_canyon_cliffs_hero';

// world/layout.json, Area 2: the canyon's straight leg runs z 10 to 22 on x = 0; its bent leg is turned 35 degrees
// about +y and runs 8 m on to the mouth at [4.589, 28.553]; both are 2.5 m wide; the court is 7 m wide, z 0 to 10.
export const CAMP_ROUTE_BEND_Z = 22;
export const CAMP_ROUTE_TURN_DEG = 35;
export const CAMP_ROUTE_COURT_Z = 10;
export const CAMP_ROUTE_MOUTH_RUN = 30;
export const CAMP_ROUTE_HALF_WIDTH = 1.25;
export const CAMP_ROUTE_COURT_HALF_WIDTH = 3.5;

/** The rock stands at least this far from the route's middle (5 cm beyond the walls' own line). */
export const CAMP_ROUTE_CLEAR = 1.3;
/** At the outer side of the bend the rock stands this much further off (a flat triangle across a corner cuts it). */
const BEND_EXTRA = 0.45;
/** The skin is carried whole to this depth behind its nearest face; */
const RIGID = 1.5;
/** ... and the carry dies away over this much more (longer than 1.5 times the furthest carry, so nothing folds). */
const FALL = 8;
/** The furthest a face is carried (a mass stands at most 2.25 m across the route's middle, measured). */
const MAX_CARRY = 4.2;
/** The measure of a mass's nearest face: cells of this size over the run and the height, */
const CELL = 0.4;
/** ... the nearest within this many cells around, */
const NEAR_CELLS = 2;
/** ... evened over this many (fewer than NEAR_CELLS, so the measure is never further out than the face itself). */
const EVEN_CELLS = 1;
/** Across the mitre of the bend the two legs' carries are blended over this far each way. */
const MITRE = 1.5;
/** The rock masses are reshaped (1700 welded points each); a boulder (42 each) is never reshaped. */
const MASS_MIN_POINTS = 500;
/** Full from the court's mouth to this far past the canyon's mouth; none by FADE_END. */
/** The foot in the court's corner: points this far into the court's side wall go back with it. */
const COURT_BAND = 1.2;
/** A boulder is moved whole only if it stands in by no more than this (one further in is left, and said). */
const BOULDER_MAX = 1.5;
const FULL_END = CAMP_ROUTE_MOUTH_RUN + 0.6;
const FADE_END = CAMP_ROUTE_MOUTH_RUN + 2.4;

const TURN = (CAMP_ROUTE_TURN_DEG * Math.PI) / 180;
const DIR: readonly [number, number] = [Math.sin(TURN), Math.cos(TURN)];
const LAT: readonly [number, number] = [Math.cos(TURN), -Math.sin(TURN)];
const BIS: readonly [number, number] = (() => {
  const l = Math.hypot(DIR[0], 1 + DIR[1]);
  return [DIR[0] / l, (1 + DIR[1]) / l] as const;
})();

function smooth(a: number, b: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** How far a place lies past the mitre of the bend (metres; over 0 on the bent leg's side). */
function pastMitre(x: number, z: number): number {
  return x * BIS[0] + (z - CAMP_ROUTE_BEND_Z) * BIS[1];
}

/** A place in the route's own measure: the run along it (z on the straight leg), the offset to the right, the leg. */
export function campRouteCoords(x: number, z: number): { run: number; lat: number; bent: boolean } {
  const qz = z - CAMP_ROUTE_BEND_Z;
  if (pastMitre(x, z) > 0) {
    return { run: CAMP_ROUTE_BEND_Z + x * DIR[0] + qz * DIR[1], lat: x * LAT[0] + qz * LAT[1], bent: true };
  }
  return { run: z, lat: x, bent: false };
}

export interface CampRouteResult {
  readonly masses: number;
  /** Boulders moved whole off the route. */
  readonly boulders: number;
  readonly moved: number;
  readonly maxMoveM: number;
  /** Points that the carry left inside the clear line and that were set on it (at the bend's blend, mostly). */
  readonly setOnLine: number;
}

/** A mass's nearest face toward the route, by run and height (never further out than the face itself). */
class NearFace {
  private readonly v: Float32Array;
  private readonly nr: number;
  private readonly ny: number;
  constructor(
    samples: number[],
    private readonly r0: number,
    r1: number,
    private readonly y0: number,
    y1: number,
  ) {
    const nr = (this.nr = Math.max(1, Math.ceil((r1 - r0) / CELL)));
    const ny = (this.ny = Math.max(1, Math.ceil((y1 - y0) / CELL)));
    let a = new Float32Array(nr * ny).fill(Infinity);
    for (let i = 0; i < samples.length; i += 3) {
      const ir = Math.floor((samples[i] - r0) / CELL);
      const iy = Math.floor((samples[i + 1] - y0) / CELL);
      if (ir < 0 || iy < 0 || ir >= nr || iy >= ny) continue;
      const k = iy * nr + ir;
      if (samples[i + 2] < a[k]) a[k] = samples[i + 2];
    }
    // the nearest within NEAR_CELLS around
    let b = new Float32Array(nr * ny);
    for (let iy = 0; iy < ny; iy++) {
      for (let ir = 0; ir < nr; ir++) {
        let m = Infinity;
        for (let j = Math.max(0, ir - NEAR_CELLS); j <= Math.min(nr - 1, ir + NEAR_CELLS); j++) m = Math.min(m, a[iy * nr + j]);
        b[iy * nr + ir] = m;
      }
    }
    a = b;
    b = new Float32Array(nr * ny);
    for (let iy = 0; iy < ny; iy++) {
      for (let ir = 0; ir < nr; ir++) {
        let m = Infinity;
        for (let j = Math.max(0, iy - NEAR_CELLS); j <= Math.min(ny - 1, iy + NEAR_CELLS); j++) m = Math.min(m, a[j * nr + ir]);
        b[iy * nr + ir] = m;
      }
    }
    // evened (cells with no rock near them are left out of the evening)
    const c = new Float32Array(nr * ny).fill(Infinity);
    for (let iy = 0; iy < ny; iy++) {
      for (let ir = 0; ir < nr; ir++) {
        let sum = 0;
        let n = 0;
        for (let jy = Math.max(0, iy - EVEN_CELLS); jy <= Math.min(ny - 1, iy + EVEN_CELLS); jy++) {
          for (let jr = Math.max(0, ir - EVEN_CELLS); jr <= Math.min(nr - 1, ir + EVEN_CELLS); jr++) {
            const q = b[jy * nr + jr];
            if (q !== Infinity) {
              sum += q;
              n++;
            }
          }
        }
        if (n > 0) c[iy * nr + ir] = sum / n;
      }
    }
    this.v = c;
  }

  /** The nearest face's offset at a run and height (Infinity where the mass has no rock near). */
  at(run: number, y: number): number {
    const fr = (run - this.r0) / CELL - 0.5;
    const fy = (y - this.y0) / CELL - 0.5;
    const ir = Math.floor(fr);
    const iy = Math.floor(fy);
    const tr = fr - ir;
    const ty = fy - iy;
    let sum = 0;
    let w = 0;
    for (let dy = 0; dy <= 1; dy++) {
      for (let dr = 0; dr <= 1; dr++) {
        const jr = Math.max(0, Math.min(this.nr - 1, ir + dr));
        const jy = Math.max(0, Math.min(this.ny - 1, iy + dy));
        const q = this.v[jy * this.nr + jr];
        if (q === Infinity) continue;
        const ww = (dr ? tr : 1 - tr) * (dy ? ty : 1 - ty);
        sum += q * ww;
        w += ww;
      }
    }
    return w > 1e-6 ? sum / w : Infinity;
  }
}

/**
 * Reshapes the loaded cliffs in place (positions only). Returns what it did.
 * How far a point is moved is a function of the mesh as loaded alone (no chance in it).
 */
export function openCanyonRoute(geometry: THREE.BufferGeometry): CampRouteResult {
  // once only for a geometry (a second loading of the same file must not carry it again)
  const done = geometry.userData.campRouteOpened as CampRouteResult | undefined;
  if (done) return done;
  const pos = geometry.getAttribute('position') as THREE.BufferAttribute;
  const index = geometry.getIndex();
  const count = pos.count;
  // the masses: points joined by triangles, points at one place taken as one
  const parent = new Int32Array(count);
  for (let i = 0; i < count; i++) parent[i] = i;
  const find = (i: number): number => {
    let r = i;
    while (parent[r] !== r) r = parent[r];
    while (parent[i] !== r) {
      const next = parent[i];
      parent[i] = r;
      i = next;
    }
    return r;
  };
  const join = (a: number, b: number): void => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[rb] = ra;
  };
  const first = new Map<string, number>();
  for (let i = 0; i < count; i++) {
    const key = `${Math.round(pos.getX(i) * 1e4)},${Math.round(pos.getY(i) * 1e4)},${Math.round(pos.getZ(i) * 1e4)}`;
    const seen = first.get(key);
    if (seen === undefined) first.set(key, i);
    else join(seen, i);
  }
  const corners = index ? index.count : count;
  const corner = (t: number): number => (index ? index.getX(t) : t);
  for (let t = 0; t + 2 < corners; t += 3) {
    join(corner(t), corner(t + 1));
    join(corner(t), corner(t + 2));
  }
  const sums = new Map<number, { n: number; x: number; z: number }>();
  for (let i = 0; i < count; i++) {
    const r = find(i);
    const s = sums.get(r) ?? { n: 0, x: 0, z: 0 };
    s.n++;
    s.x += pos.getX(i);
    s.z += pos.getZ(i);
    sums.set(r, s);
  }
  // a mass's side: the side of the route its middle lies on
  const side = new Map<number, number>();
  for (const [r, s] of sums) {
    if (s.n < MASS_MIN_POINTS) continue;
    side.set(r, campRouteCoords(s.x / s.n, s.z / s.n).lat > 0 ? 1 : -1);
  }
  // each mass's nearest face toward the route, in the straight leg's measure and in the bent leg's
  const straight = new Map<number, number[]>();
  const bent = new Map<number, number[]>();
  let yLow = Infinity;
  let yHigh = -Infinity;
  const N = 6;
  for (let t = 0; t + 2 < corners; t += 3) {
    const a = corner(t);
    const b = corner(t + 1);
    const c = corner(t + 2);
    const root = find(a);
    const s = side.get(root);
    if (s === undefined) continue;
    let ls = straight.get(root);
    if (!ls) straight.set(root, (ls = []));
    let lb = bent.get(root);
    if (!lb) bent.set(root, (lb = []));
    for (let i = 0; i <= N; i++) {
      for (let j = 0; j <= N - i; j++) {
        const wa = i / N;
        const wb = j / N;
        const wc = 1 - wa - wb;
        const x = pos.getX(a) * wa + pos.getX(b) * wb + pos.getX(c) * wc;
        const y = pos.getY(a) * wa + pos.getY(b) * wb + pos.getY(c) * wc;
        const z = pos.getZ(a) * wa + pos.getZ(b) * wb + pos.getZ(c) * wc;
        const m = pastMitre(x, z);
        yLow = Math.min(yLow, y);
        yHigh = Math.max(yHigh, y);
        if (m < MITRE + 0.5) ls.push(z, y, s * x);
        if (m > -MITRE - 0.5) {
          const qz = z - CAMP_ROUTE_BEND_Z;
          lb.push(CAMP_ROUTE_BEND_Z + x * DIR[0] + qz * DIR[1], y, s * (x * LAT[0] + qz * LAT[1]));
        }
      }
    }
  }
  const faceS = new Map<number, NearFace>();
  const faceB = new Map<number, NearFace>();
  for (const [r, l] of straight) faceS.set(r, new NearFace(l, CAMP_ROUTE_COURT_Z - 3, CAMP_ROUTE_BEND_Z + 4, yLow, yHigh + CELL));
  for (const [r, l] of bent) faceB.set(r, new NearFace(l, CAMP_ROUTE_BEND_Z - 4, FADE_END + 2, yLow, yHigh + CELL));

  const carry = (face: NearFace | undefined, run: number, y: number, u: number): number => {
    if (!face) return 0;
    const near = face.at(run, y);
    if (near === Infinity) return 0;
    const d = Math.max(0, Math.min(MAX_CARRY, CAMP_ROUTE_CLEAR - near));
    return d * (1 - smooth(RIGID, RIGID + FALL, u - near));
  };

  // a boulder that stands into the route is moved whole, off the route, by as much as it stands in (its shape kept)
  const boulder = new Map<number, { s: number; bent: boolean; need: number }>();
  for (const [r, sm] of sums) {
    if (sm.n >= MASS_MIN_POINTS) continue;
    const c = campRouteCoords(sm.x / sm.n, sm.z / sm.n);
    boulder.set(r, { s: c.lat > 0 ? 1 : -1, bent: c.bent, need: 0 });
  }
  for (let i = 0; i < count; i++) {
    const b = boulder.get(find(i));
    if (!b) continue;
    const x = pos.getX(i);
    const qz = pos.getZ(i) - CAMP_ROUTE_BEND_Z;
    const run = b.bent ? CAMP_ROUTE_BEND_Z + x * DIR[0] + qz * DIR[1] : pos.getZ(i);
    const u = b.s * (b.bent ? x * LAT[0] + qz * LAT[1] : x);
    if (run > CAMP_ROUTE_COURT_Z && run < FULL_END && u < CAMP_ROUTE_CLEAR) b.need = Math.max(b.need, CAMP_ROUTE_CLEAR - u);
  }

  let moved = 0;
  let maxMove = 0;
  let setOnLine = 0;
  let boulders = 0;
  for (const b of boulder.values()) if (b.need > 0 && b.need <= BOULDER_MAX) boulders++;
  for (let i = 0; i < count; i++) {
    const root = find(i);
    const bo = boulder.get(root);
    if (bo) {
      if (bo.need > 0 && bo.need <= BOULDER_MAX) {
        const d = bo.s * bo.need;
        pos.setXYZ(i, pos.getX(i) + d * (bo.bent ? LAT[0] : 1), pos.getY(i), pos.getZ(i) + d * (bo.bent ? LAT[1] : 0));
        moved++;
        maxMove = Math.max(maxMove, bo.need);
      }
      continue;
    }
    const s = side.get(root);
    if (s === undefined) continue;
    const x0 = pos.getX(i);
    const y = pos.getY(i);
    const z0 = pos.getZ(i);
    let x = x0;
    let z = z0;
    const m = pastMitre(x0, z0);
    const wb = smooth(-MITRE, MITRE, m);
    // the straight leg: full from the court's mouth, none a metre into the court
    const fs = (1 - wb) * smooth(CAMP_ROUTE_COURT_Z - 1, CAMP_ROUTE_COURT_Z, z0);
    if (fs > 0) x += s * fs * carry(faceS.get(root), z0, y, s * x0);
    // the bent leg: full to just past the canyon's mouth
    const qz = z0 - CAMP_ROUTE_BEND_Z;
    const runB = CAMP_ROUTE_BEND_Z + x0 * DIR[0] + qz * DIR[1];
    const fb = wb * smooth(FADE_END, FULL_END, runB);
    if (fb > 0) {
      const d = s * fb * carry(faceB.get(root), runB, y, s * (x0 * LAT[0] + qz * LAT[1]));
      x += d * LAT[0];
      z += d * LAT[1];
    }
    // what the blend at the mitre leaves inside the clear line is set on it
    const c = campRouteCoords(x, z);
    if (c.run >= CAMP_ROUTE_COURT_Z && c.run <= FULL_END) {
      const need = CAMP_ROUTE_CLEAR + (s < 0 ? BEND_EXTRA * (1 - smooth(0, 2.5, Math.abs(pastMitre(x, z)))) : 0);
      const u = s * c.lat;
      if (u < need) {
        const d = s * (need - u);
        x += d * (c.bent ? LAT[0] : 1);
        z += d * (c.bent ? LAT[1] : 0);
        setOnLine++;
      }
    }
    // the court's own ground (layout: 7 m wide, z 0 to 10): a mass's foot that stands into it is set back to the
    // plane of the court's end wall, with its neighbours inside the court's side wall (so no face is left across the corner)
    if (Math.abs(x) < CAMP_ROUTE_COURT_HALF_WIDTH + COURT_BAND && z > 0 && z < CAMP_ROUTE_COURT_Z + 0.05) z = CAMP_ROUTE_COURT_Z + 0.05;
    if (x !== x0 || z !== z0) {
      pos.setXYZ(i, x, y, z);
      moved++;
      maxMove = Math.max(maxMove, Math.hypot(x - x0, z - z0));
    }
  }
  pos.needsUpdate = true;
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  const result: CampRouteResult = { masses: side.size, boulders, moved, maxMoveM: maxMove, setOnLine };
  geometry.userData.campRouteOpened = result;
  return result;
}
