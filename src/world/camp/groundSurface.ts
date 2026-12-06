// Camp / canyon ground, round 2 (trial). Two parts, each with its own switch, both on top of the route repair
// (route.ts) and the round 1 apron (ground.ts):
//
//   A  CAMP_GROUND_COURT    the entrance court's ground beside and behind the court slab: a sand surface banked up
//                           at the court's sides to above the walker's eye, so no downward line of sight passes it.
//   B  CAMP_GROUND_SURFACE  a better surface for the sand beside the walking strip: it wears the strip's own rippled
//                           sand, continued off the slabs' edges at the same world scale and direction, coloured per
//                           point: the strip's colour beside the strip, toward the cliff foot's tone at the rock,
//                           feathered unevenly into the camp's pale sand at the canyon's mouth, where it is laid over
//                           the camp sand's edge instead of being sunk beside it.
//
// New geometry and one new material only. No cliff point, collider, fog, light, camera, walker or camp asset is
// changed; the front unit's slabs and their material are read, never written.

import * as THREE from 'three';
import { campGroundHeight, campGroundLocalHeight, campGroundPlace } from './ground';

/** A: off, the court is left as round 1 left it. */
export const CAMP_GROUND_COURT = true;
/** B: off, the sand keeps round 1's surface (the camp's baked sand, pale and smooth). */
export const CAMP_GROUND_SURFACE = true;
/** B's uneven feather. Off is the rejected control: the same surface with plain, even colour edges. */
export const CAMP_GROUND_SURFACE_FEATHER = true;

export const CAMP_GROUND_COURT_MESH = 'camp_sand_terrain_court';
export const CAMP_GROUND_SURFACE_MESH = 'camp_sand_terrain_apron';
export const CAMP_GROUND_SURFACE_MATERIAL = 'camp_ground_rippled_sand';
/** The front unit's floor mesh, whose material the surface copies when it is first drawn (read only). */
export const FRONT_FLOOR_MESH = 'front_canyon_court_ground';
/**
 * Round 4 (trial): the court's sand beside the slab follows what lies on the slab's rim there. Where the front unit's
 * pale drift covers the rim the sand is pale from the rim on; where the slab is bare it keeps the strip's colour, as
 * before. Colour only: no point of the court's ground moves. Off, the court is round 3's.
 */
export const CAMP_GROUND_COURT_FOLLOWS_DRIFT = true;
/**
 * Round 5 (trial): how far inside the slab's side the drift is looked for, in metres. Round 4 read the rim at one line
 * 0.15 m inside, so that sand beside a strip of bare floor narrower than the drift's own edge stayed the strip's
 * colour. With 1, sand beside the slab is pale wherever pale drift lies within a metre of the rim. Colour of the
 * camp's own sand only: no point moves, nothing is laid on the slab. 0 is round 4.
 */
export const CAMP_GROUND_COURT_RIM_DEPTH: number = 1.0;
/** The front unit's drift, read (never written) for where it covers the court slab's rim. */
export const FRONT_DRIFT_MESH = 'front_sand_drifts_hero';

const FLOOR_Y = -1.2;
const BEND_Z = 22.0;
const TURN = (35 * Math.PI) / 180;
const SIN = Math.sin(TURN);
const COS = Math.cos(TURN);
const STRAIGHT_HALF = 3.5;
const STRAIGHT_LEN = 22.0;
const BENT_HALF = 1.25;
const BENT_FROM = -1.2;
const BENT_LEN = 9.6;

// the camp sand's place in the camp's pictures (as ground.ts)
const sandUv = (x: number, z: number): [number, number] => [
  0.412561128 + 3.37273023e-4 * x + 4.81676999e-4 * z,
  0.433525826 - 4.81685747e-4 * x + 3.37282427e-4 * z,
];

const smooth = (a: number, b: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** A slow uneven field, -1 to 1, the same every time. */
export const groundNoise = (x: number, z: number): number =>
  0.5 * Math.sin(0.9 * x + 1.3 * z + 0.7) + 0.3 * Math.sin(2.1 * x - 1.7 * z + 2.0) + 0.2 * Math.sin(3.7 * x + 2.9 * z + 4.1);

// ---- the strip's own mapping, continued -----------------------------------------------------------------------------
// The front unit builds each slab as a box; a box's top takes its picture once across its width and once along its
// length (the material then repeats it 6 by 6). Continuing that same rule past the slab's edge continues the ripples.

/** The court slab's rule: x -3.5..3.5 and z 0..22 map to 0..1 and 1..0. */
export const straightStripUv = (x: number, z: number): [number, number] => [
  (x + STRAIGHT_HALF) / (2 * STRAIGHT_HALF),
  1 - z / STRAIGHT_LEN,
];
/** The bent slab's rule: 1.25 m each side of its middle and 9.6 m along it, turned 35 degrees. */
export const bentStripUv = (x: number, z: number): [number, number] => {
  const along = x * SIN + (z - BEND_Z) * COS;
  const side = x * COS - (z - BEND_Z) * SIN;
  return [(side + BENT_HALF) / (2 * BENT_HALF), 1 - (along - BENT_FROM) / BENT_LEN];
};
/** Which slab a place is nearer to. */
export function nearerBentSlab(x: number, z: number): boolean {
  const along = x * SIN + (z - BEND_Z) * COS;
  const side = x * COS - (z - BEND_Z) * SIN;
  const toStraight = Math.hypot(Math.max(0, Math.abs(x) - STRAIGHT_HALF), Math.max(0, z - BEND_Z));
  const toBent = Math.hypot(
    Math.max(0, Math.abs(side) - BENT_HALF),
    Math.max(0, BENT_FROM - along, along - (BENT_FROM + BENT_LEN)),
  );
  return toBent < toStraight;
}

// ---- colour, as a multiple of the strip's own colour ----------------------------------------------------------------
// The strip's sand, the cliffs' foot and the camp's sand as they stand in their own pictures (linear light); the
// surface is the strip's picture times one of these per point.
const STRIP_TONE: readonly [number, number, number] = [1, 1, 1];
const ROCK_TONE: readonly [number, number, number] = [0.887, 1.2, 2.99];
const PALE_TONE: readonly [number, number, number] = [1.396, 3.346, 9.86];

const mix3 = (
  a: readonly [number, number, number],
  b: readonly [number, number, number],
  t: number,
): [number, number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** How far a place in the canyon is on the way to the camp's pale sand: 0 the strip's colour, 1 wholly pale. */
export function campGroundPaleness(x: number, z: number): number {
  const p = campGroundPlace(x, z);
  const openSide = smooth(5.5, 8.4, p.along);
  const q = Math.hypot(Math.max(0, p.along - 8.2), Math.max(0, Math.abs(p.side) - 1.6) * openSide);
  // uneven only where the turn to pale has begun: in the canyon itself the sand keeps the strip's colour
  const uneven = 1.2 * Math.min(1, q / 0.8) * groundNoise(x, z);
  return CAMP_GROUND_SURFACE_FEATHER ? smooth(0.2, 5.4, q + uneven) : q > 1.2 ? 1 : 0;
}

/** The colour multiple at a place of the canyon's apron. */
export function campGroundTone(x: number, z: number): [number, number, number] {
  const p = campGroundPlace(x, z);
  const uneven = CAMP_GROUND_SURFACE_FEATHER ? 0.5 * groundNoise(x * 1.7 + 3, z * 1.7 - 2) : 0;
  const rock = CAMP_GROUND_SURFACE_FEATHER ? 0.55 * smooth(0.7, 2.8, p.off + uneven) : p.off > 1.5 ? 0.55 : 0;
  const pale = Math.min(1, campGroundPaleness(x, z) / 0.8);
  return mix3(mix3(STRIP_TONE, ROCK_TONE, rock), PALE_TONE, pale);
}

// ---- A: the court's ground ------------------------------------------------------------------------------------------
const COURT_X = 18.0;
const COURT_Z0 = -15.0;
const COURT_Z1 = 13.0;
const COURT_STEP = 0.5;
/** The bank's crest, above the walker's eye (0.45). */
export const COURT_CREST_Y = 0.85;
const COURT_OUTER_Y = -3.0;
const COURT_END = 14.0; // m off the slab: the surface ends here, on the bank's far side, below the floor

/** Metres from the court slab (0 on it), measured at the court's sides and behind the tomb front. */
export const courtOff = (x: number, z: number): number =>
  Math.hypot(Math.max(0, Math.abs(x) - STRAIGHT_HALF), Math.max(0, -z));

/** Height of the court's ground: just under the slab, level sand for a couple of metres, a bank, its far side. */
export function campCourtHeight(x: number, z: number): number {
  const d = courtOff(x, z);
  const swell = 0.07 * Math.sin(0.55 * x + 0.3 * z + 1.1) + 0.05 * Math.sin(0.9 * z - 0.4 * x + 2.3);
  const base = FLOOR_Y - 0.03 + 0.22 * (1 - Math.exp(-d / 1.6));
  const rise = (COURT_CREST_Y - (FLOOR_Y + 0.19)) * smooth(2.2, 8.0, d);
  const fall = (COURT_CREST_Y - COURT_OUTER_Y) * smooth(9.5, COURT_END, d);
  const y = base + rise - fall + Math.min(1, d / 0.8) * swell;
  // toward the canyon the cliffs stand on this ground: it sinks under the floor there
  const k = smooth(11, 13, z);
  return y * (1 - k) + (FLOOR_Y - 0.5) * k;
}

/** How far pale drift covers the court slab's rim beside a place: 0 bare slab, 1 covered. Side -1 is x < 0. */
export type RimCover = (side: -1 | 1, z: number) => number;

const RIM_INSIDE = 0.15; // m inside the slab's side: where the rim is read
const RIM_STEP = 0.25;
const RIM_REACH = 1.0; // m each way along the rim that a place's cover is averaged over
const RIM_OVER = 0.005; // the drift counts once it stands this far over the floor

/**
 * Reads, from the drift's own points as the page holds them, where it lies over the slab's rim on each side (round 4).
 * The mesh is only read. A place's cover is the covered share of the rim within 1 m along it, sharpened, so that the
 * sand's colour changes over a metre or so and not at a line.
 */
export function driftRimCover(drift: THREE.Mesh, depth: number = CAMP_GROUND_COURT_RIM_DEPTH): RimCover {
  const pos = drift.geometry.getAttribute('position');
  const idx = drift.geometry.getIndex();
  const m = drift.matrixWorld;
  const v = new THREE.Vector3();
  const pts = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(m);
    pts[i * 3] = v.x;
    pts[i * 3 + 1] = v.y;
    pts[i * 3 + 2] = v.z;
  }
  const count = idx ? idx.count / 3 : pos.count / 3;
  const corner = (t: number, c: number): number => (idx ? idx.getX(t * 3 + c) : t * 3 + c);
  const covered = (x: number, z: number): boolean => {
    for (let t = 0; t < count; t++) {
      const a = corner(t, 0) * 3;
      const b = corner(t, 1) * 3;
      const c = corner(t, 2) * 3;
      const d = (pts[b + 2] - pts[c + 2]) * (pts[a] - pts[c]) + (pts[c] - pts[b]) * (pts[a + 2] - pts[c + 2]);
      if (Math.abs(d) < 1e-12) continue;
      const w0 = ((pts[b + 2] - pts[c + 2]) * (x - pts[c]) + (pts[c] - pts[b]) * (z - pts[c + 2])) / d;
      const w1 = ((pts[c + 2] - pts[a + 2]) * (x - pts[c]) + (pts[a] - pts[c]) * (z - pts[c + 2])) / d;
      const w2 = 1 - w0 - w1;
      if (w0 < -1e-6 || w1 < -1e-6 || w2 < -1e-6) continue;
      if (w0 * pts[a + 1] + w1 * pts[b + 1] + w2 * pts[c + 1] > FLOOR_Y + RIM_OVER) return true;
    }
    return false;
  };
  const n = Math.round(COURT_Z1 / RIM_STEP) + 1;
  const table: [Uint8Array, Uint8Array] = [new Uint8Array(n), new Uint8Array(n)];
  for (let i = 0; i < n; i++) {
    const z = Math.max(RIM_STEP, i * RIM_STEP);
    // round 5: the rim counts as covered if the drift stands over the floor anywhere from the rim to `depth` inside
    for (let inside = RIM_INSIDE; inside <= Math.max(RIM_INSIDE, depth) + 1e-9; inside += RIM_STEP) {
      if (!table[0][i] && covered(-(STRAIGHT_HALF - inside), z)) table[0][i] = 1;
      if (!table[1][i] && covered(STRAIGHT_HALF - inside, z)) table[1][i] = 1;
    }
  }
  const reach = Math.round(RIM_REACH / RIM_STEP);
  return (side, z) => {
    const row = table[side < 0 ? 0 : 1];
    const at = Math.round(Math.max(0, z) / RIM_STEP);
    let sum = 0;
    let of = 0;
    for (let i = at - reach; i <= at + reach; i++) {
      if (i < 0 || i >= n) continue;
      sum += row[i];
      of++;
    }
    return of ? smooth(0.35, 0.85, sum / of) : 0;
  };
}

/**
 * The colour multiple at a place of the court's ground (B): the strip's colour at the slab, pale sand beyond. With
 * `rim` (round 4) the sand is pale from the slab on wherever pale drift covers the slab's rim beside it.
 */
export function campCourtTone(x: number, z: number, rim?: RimCover | null): [number, number, number] {
  const d = courtOff(x, z);
  let t = CAMP_GROUND_SURFACE_FEATHER ? smooth(0.3, 2.8, d + 0.8 * groundNoise(x, z)) : d > 1.2 ? 1 : 0;
  if (rim && t < 1) {
    // beside the slab: that side's rim; behind the slab's end (z < 0, between its sides): both rims' ends
    const beside = z >= 0 || Math.abs(x) > STRAIGHT_HALF;
    const c = beside ? rim(x < 0 ? -1 : 1, z) : 0.5 * (rim(-1, 0) + rim(1, 0));
    if (c > 0) t = 1 - (1 - t) * (1 - c);
  }
  return mix3(STRIP_TONE, PALE_TONE, t);
}

/** Round 4: gives the court's ground its colours again from the drift's cover. Colours only; returns how many changed. */
export function recolourCourtGround(geometry: THREE.BufferGeometry, rim: RimCover): number {
  const pos = geometry.getAttribute('position');
  const col = geometry.getAttribute('color');
  if (!(col instanceof THREE.BufferAttribute)) return 0;
  let changed = 0;
  for (let i = 0; i < pos.count; i++) {
    const tone = campCourtTone(pos.getX(i), pos.getZ(i), rim);
    if (Math.abs(col.getX(i) - tone[0]) + Math.abs(col.getY(i) - tone[1]) + Math.abs(col.getZ(i) - tone[2]) > 1e-6) changed++;
    col.setXYZ(i, tone[0], tone[1], tone[2]);
  }
  col.needsUpdate = true;
  return changed;
}

/** Makes the court's ground look for the front unit's drift when drawn, a bounded number of times, and follow it. */
export function followFrontDrift(court: THREE.Mesh): void {
  const before = court.onBeforeRender;
  let tries = 0;
  let done = false;
  court.onBeforeRender = (renderer, scene, camera, geometry, material, group) => {
    before.call(court, renderer, scene, camera, geometry, material, group);
    if (done || tries > 4000) return;
    if (tries++ % 20 !== 0) return;
    const drift = scene.getObjectByName(FRONT_DRIFT_MESH);
    if (!(drift instanceof THREE.Mesh)) return;
    court.userData.rimFollowed = recolourCourtGround(court.geometry, driftRimCover(drift));
    done = true;
  };
}

/** The court's ground. With `surface` it carries the strip's mapping and colours; without, the camp sand's place. */
export function buildCampCourtGround(surface: boolean): THREE.BufferGeometry {
  const nx = Math.round((2 * COURT_X) / COURT_STEP) + 1;
  const nz = Math.round((COURT_Z1 - COURT_Z0) / COURT_STEP) + 1;
  const positions = new Float32Array(nx * nz * 3);
  const uvs = new Float32Array(nx * nz * 2);
  const colors = new Float32Array(nx * nz * 3);
  const out = new Uint8Array(nx * nz);
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const x = -COURT_X + i * COURT_STEP;
      const z = COURT_Z0 + j * COURT_STEP;
      const k = j * nx + i;
      positions[k * 3] = x;
      positions[k * 3 + 1] = campCourtHeight(x, z);
      positions[k * 3 + 2] = z;
      const [u, v] = surface ? straightStripUv(x, z) : sandUv(x, z);
      uvs[k * 2] = u;
      uvs[k * 2 + 1] = v;
      const tone = campCourtTone(x, z);
      colors[k * 3] = tone[0];
      colors[k * 3 + 1] = tone[1];
      colors[k * 3 + 2] = tone[2];
      const underSlab = Math.abs(x) <= STRAIGHT_HALF - 0.3 && z >= 0.3;
      out[k] = underSlab || courtOff(x, z) > COURT_END ? 1 : 0;
    }
  }
  const index: number[] = [];
  for (let j = 0; j < nz - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i;
      const b = a + 1;
      const c = a + nx;
      const d = c + 1;
      if (out[a] && out[b] && out[c] && out[d]) continue;
      index.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  if (surface) g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

// ---- B: the canyon's apron with the strip's surface -----------------------------------------------------------------
const X0 = -9.0;
const X1 = 13.0;
const Z0 = 20.5;
const Z1 = 39.5;
const STEP = 0.25;
const RUN_END = 15.6; // past the bend: 2.1 m further than round 1's, for the longer feather
const OVER = 0.025; // over the camp's sand by this much where the surface is laid on it
const UNDER = 0.105; // under it by this much where the surface has turned wholly pale

export type HeightAt = (x: number, z: number) => number | null;

/** Height of the camp's own sand at a place, from its mesh as loaded; null where that sand does not lie. */
export function campSandHeightSampler(terrain: THREE.Mesh): HeightAt {
  const pos = terrain.geometry.getAttribute('position');
  const idx = terrain.geometry.getIndex();
  terrain.updateMatrixWorld(true);
  const m = terrain.matrixWorld;
  const v = new THREE.Vector3();
  const pts = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(m);
    pts[i * 3] = v.x;
    pts[i * 3 + 1] = v.y;
    pts[i * 3 + 2] = v.z;
  }
  const cells = new Map<number, number[]>();
  const key = (cx: number, cz: number): number => (cx + 512) * 4096 + (cz + 512);
  const count = idx ? idx.count / 3 : pos.count / 3;
  const corner = (t: number, c: number): number => (idx ? idx.getX(t * 3 + c) : t * 3 + c);
  for (let t = 0; t < count; t++) {
    const a = corner(t, 0) * 3;
    const b = corner(t, 1) * 3;
    const c = corner(t, 2) * 3;
    const xa = Math.min(pts[a], pts[b], pts[c]);
    const xb = Math.max(pts[a], pts[b], pts[c]);
    const za = Math.min(pts[a + 2], pts[b + 2], pts[c + 2]);
    const zb = Math.max(pts[a + 2], pts[b + 2], pts[c + 2]);
    if (xb < X0 - 1 || xa > X1 + 1 || zb < Z0 - 1 || za > Z1 + 1) continue;
    for (let cx = Math.floor(Math.max(xa, X0 - 1)); cx <= Math.floor(Math.min(xb, X1 + 1)); cx++) {
      for (let cz = Math.floor(Math.max(za, Z0 - 1)); cz <= Math.floor(Math.min(zb, Z1 + 1)); cz++) {
        const k = key(cx, cz);
        const list = cells.get(k);
        if (list) list.push(t);
        else cells.set(k, [t]);
      }
    }
  }
  return (x, z) => {
    const list = cells.get(key(Math.floor(x), Math.floor(z)));
    if (!list) return null;
    let best: number | null = null;
    for (const t of list) {
      const a = corner(t, 0) * 3;
      const b = corner(t, 1) * 3;
      const c = corner(t, 2) * 3;
      const d = (pts[b + 2] - pts[c + 2]) * (pts[a] - pts[c]) + (pts[c] - pts[b]) * (pts[a + 2] - pts[c + 2]);
      if (Math.abs(d) < 1e-12) continue;
      const w0 = ((pts[b + 2] - pts[c + 2]) * (x - pts[c]) + (pts[c] - pts[b]) * (z - pts[c + 2])) / d;
      const w1 = ((pts[c + 2] - pts[a + 2]) * (x - pts[c]) + (pts[a] - pts[c]) * (z - pts[c + 2])) / d;
      const w2 = 1 - w0 - w1;
      if (w0 < -1e-6 || w1 < -1e-6 || w2 < -1e-6) continue;
      const y = w0 * pts[a + 1] + w1 * pts[b + 1] + w2 * pts[c + 1];
      if (best === null || y > best) best = y;
    }
    return best;
  };
}

const EDGE_ALONG = 9.8; // past the bend: the camp sand's edge lies at 9.6 to 9.75 (measured from its mesh)
const worldOf = (along: number, side: number): [number, number] => [
  along * SIN + side * COS,
  BEND_Z + along * COS - side * SIN,
];

/**
 * Height of the apron under B. Where the camp's sand lies, the surface is laid on it while it still has colour to
 * lose and goes under it once it has none. Before that sand's edge it climbs (or falls) from round 1's bank to the
 * edge's own height over the last 1.7 m, so there is no step and no trough at the mouth. Without the camp's sand
 * (no sampler) it is round 1's height.
 */
export function campSurfaceHeight(x: number, z: number, campSand: HeightAt | null): number {
  if (!campSand) return campGroundHeight(x, z);
  const lay = OVER - (OVER + UNDER) * smooth(0.8, 1, campGroundPaleness(x, z));
  const sand = campSand(x, z);
  if (sand !== null) return sand + lay;
  const p = campGroundPlace(x, z);
  const local = campGroundLocalHeight(x, z);
  const edge = campSand(...worldOf(EDGE_ALONG, p.side));
  if (edge === null) return p.along > 8.4 ? campGroundHeight(x, z) : local;
  const k = smooth(8.0, EDGE_ALONG - 0.08, p.along);
  return local * (1 - k) + (edge + lay) * k;
}

/** The apron's net as round 1's, in two pieces: each wears the mapping of the slab it is nearer to. */
export function buildCampGroundSurface(campSand: HeightAt | null): THREE.BufferGeometry {
  const nx = Math.round((X1 - X0) / STEP) + 1;
  const nz = Math.round((Z1 - Z0) / STEP) + 1;
  const deep = new Uint8Array(nx * nz);
  const height = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const x = X0 + i * STEP;
      const z = Z0 + j * STEP;
      const p = campGroundPlace(x, z);
      const underStraight = Math.abs(x) <= STRAIGHT_HALF - 0.3 && z <= BEND_Z - 0.3;
      const underBent =
        Math.abs(p.side) <= BENT_HALF - 0.3 && p.along >= BENT_FROM + 0.3 && p.along <= BENT_FROM + BENT_LEN - 0.3;
      deep[j * nx + i] = underStraight || underBent || p.along > RUN_END ? 1 : 0;
      height[j * nx + i] = campSurfaceHeight(x, z, campSand);
    }
  }
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const index: number[] = [];
  const seen: [Map<number, number>, Map<number, number>] = [new Map(), new Map()];
  const point = (k: number, bent: boolean): number => {
    const map = seen[bent ? 1 : 0];
    const had = map.get(k);
    if (had !== undefined) return had;
    const x = X0 + (k % nx) * STEP;
    const z = Z0 + Math.floor(k / nx) * STEP;
    const n = positions.length / 3;
    positions.push(x, height[k], z);
    const uv = bent ? bentStripUv(x, z) : straightStripUv(x, z);
    uvs.push(uv[0], uv[1]);
    const tone = campGroundTone(x, z);
    colors.push(tone[0], tone[1], tone[2]);
    map.set(k, n);
    return n;
  };
  for (let j = 0; j < nz - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i;
      const b = a + 1;
      const c = a + nx;
      const d = c + 1;
      if (deep[a] && deep[b] && deep[c] && deep[d]) continue;
      const bent = nearerBentSlab(X0 + (i + 0.5) * STEP, Z0 + (j + 0.5) * STEP);
      index.push(point(a, bent), point(c, bent), point(b, bent), point(b, bent), point(c, bent), point(d, bent));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(positions), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uvs), 2));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(colors), 3));
  g.setIndex(index);
  g.computeVertexNormals();
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

/**
 * The surface's material. Until the front unit's floor has been seen it is a plain sand of the strip's mean colour;
 * the first time one of its meshes is drawn in a scene that holds that floor, it takes that floor's own pictures,
 * colour and roughness (shared, not copied; they stay the front unit's to dispose).
 */
export function createCampGroundSurfaceMaterial(): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({
    name: CAMP_GROUND_SURFACE_MATERIAL,
    roughness: 0.9,
    metalness: 0,
    vertexColors: true,
  });
  material.color.setRGB(0.4184, 0.1249, 0.0242);
  return material;
}

/** Makes a mesh look for the front unit's floor when drawn, a bounded number of times, and take its look. */
export function adoptStripLook(mesh: THREE.Mesh, material: THREE.MeshStandardMaterial): void {
  let tries = 0;
  mesh.onBeforeRender = (_renderer, scene) => {
    if (material.userData.adopted || tries > 4000) return;
    if (tries++ % 20 !== 0) return;
    const floor = scene.getObjectByName(FRONT_FLOOR_MESH);
    const src = floor instanceof THREE.Mesh ? floor.material : null;
    if (!(src instanceof THREE.MeshStandardMaterial) || !src.map) return;
    material.map = src.map;
    material.bumpMap = src.bumpMap;
    material.bumpScale = src.bumpScale;
    material.roughnessMap = src.roughnessMap;
    material.roughness = src.roughness;
    material.metalness = src.metalness;
    material.color.copy(src.color);
    material.userData.adopted = true;
    material.needsUpdate = true;
  };
}

export interface CampGroundRound2 {
  readonly meshes: THREE.Mesh[];
  readonly dispose: () => void;
}

/**
 * Round 2's meshes for the camp, by the switches: the court's ground (A), and the apron with the strip's surface (B;
 * the caller then leaves round 1's sand out). `matte` is the camp's own baked material, worn by A when B is off.
 */
export function buildCampGroundRound2(matte: THREE.Material, campSandMesh: THREE.Mesh | null): CampGroundRound2 {
  const meshes: THREE.Mesh[] = [];
  const surface = CAMP_GROUND_SURFACE ? createCampGroundSurfaceMaterial() : null;
  if (surface) {
    const apron = new THREE.Mesh(
      buildCampGroundSurface(campSandMesh ? campSandHeightSampler(campSandMesh) : null),
      surface,
    );
    apron.name = CAMP_GROUND_SURFACE_MESH;
    adoptStripLook(apron, surface);
    meshes.push(apron);
  }
  if (CAMP_GROUND_COURT) {
    const court = new THREE.Mesh(buildCampCourtGround(surface !== null), surface ?? matte);
    court.name = CAMP_GROUND_COURT_MESH;
    if (surface) adoptStripLook(court, surface);
    if (surface && CAMP_GROUND_COURT_FOLLOWS_DRIFT) followFrontDrift(court);
    meshes.push(court);
  }
  for (const mesh of meshes) {
    mesh.userData = { partId: 'camp.dunes-and-sand-ground' };
    mesh.castShadow = false;
    mesh.receiveShadow = true;
  }
  return {
    meshes,
    dispose: () => {
      for (const mesh of meshes) mesh.geometry.dispose();
      surface?.dispose();
    },
  };
}
