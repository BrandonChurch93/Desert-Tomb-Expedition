// Camp / canyon ground apron (trial): a continuous sand surface, with a few half-buried rocks, laid beside and
// beyond the canyon's floor slabs where the page showed nothing under the walker's view: the outer side of the
// bend, the strips left and right of the bent leg, and the band between the bent slab's end and the camp's sand.
//
// It is new geometry only. No cliff point is moved, no collider, no fog, no light, no camera; the walker's band
// (held 1.05 m off the route's middle) is left to the front unit's own slabs, which lie above this surface there.
// It wears the camp's own baked material: the sand's place in the camp's pictures for the surface, the cliffs'
// place for the rocks. Switch CAMP_GROUND_APRON off and nothing here runs.

import * as THREE from 'three';

/** Off: the camp is loaded exactly as before this trial. */
export const CAMP_GROUND_APRON = true;

export const CAMP_GROUND_SAND_MESH = 'camp_sand_terrain_apron';
export const CAMP_GROUND_ROCK_MESH = 'camp_canyon_cliffs_apron_rocks';
/** The rows of the parts list these two stand under (both rows exist already; nothing is added to the list). */
export const CAMP_GROUND_SAND_PART = 'camp.dunes-and-sand-ground';
export const CAMP_GROUND_ROCK_PART = 'camp.red-rock-cliffs';

// The route's floor as the front unit builds it (world/layout.json, Area 2; read, not changed).
const FLOOR_Y = -1.2;
const BEND_Z = 22.0;
const TURN = (35 * Math.PI) / 180;
const SIN = Math.sin(TURN);
const COS = Math.cos(TURN);
const STRAIGHT_HALF = 3.5; // the court slab: x within 3.5 m, z 0 to 22
const BENT_HALF = 1.25; // the bent slab: 1.25 m each side of the middle, from 1.2 m before the bend to 8.4 m past it
const BENT_FROM = -1.2;
const BENT_TO = 8.4;

// The apron's own measures.
const X0 = -9.0;
const X1 = 12.0;
const Z0 = 20.5;
const Z1 = 37.0;
const STEP = 0.25;
/** Under the slabs' top by this much where it passes beneath them, so the slabs, not the apron, are walked on. */
const UNDER = 0.03;
const RISE = 0.5; // the most the sand banks up against the walls, m
const RISE_REACH = 2.2; // m over which the bank climbs
const MOUTH_FROM = 8.4; // past the bend: the bent slab's end
const MOUTH_TO = 9.5; // past the bend: the camp's own sand begins about here (its edge was measured 9.3 to 9.7)
const MOUTH_Y = -1.37; // under the camp's sand (its lowest point is -1.35), so that sand is what shows there
const RUN_END = 13.5; // past the bend: the apron ends here, 4 m in under the camp's sand (a low ray slips 2.8 m under its edge)

// Where the camp's sand lies in the camp's pictures: the terrain's own points map so, to 5 parts in a million.
const sandUv = (x: number, z: number): [number, number] => [
  0.412561128 + 3.37273023e-4 * x + 4.81676999e-4 * z,
  0.433525826 - 4.81685747e-4 * x + 3.37282427e-4 * z,
];
// A stretch of the cliffs' foot in the camp's pictures (the cliff's own points beside the bend lie here).
const ROCK_UV: readonly [number, number] = [0.35, 0.7705];
const ROCK_UV_REACH = 0.004;

export interface GroundPlace {
  /** metres past the bend along the bent leg (negative before it) */
  readonly along: number;
  /** metres to the right of the bent leg's middle, walking out toward the camp (negative: left) */
  readonly side: number;
  /** metres to the nearest of the two floor slabs (0 on a slab) */
  readonly off: number;
}

export function campGroundPlace(x: number, z: number): GroundPlace {
  const along = x * SIN + (z - BEND_Z) * COS;
  const side = x * COS - (z - BEND_Z) * SIN;
  // to the straight slab
  const sx = Math.max(0, Math.abs(x) - STRAIGHT_HALF);
  const sz = Math.max(0, z - BEND_Z);
  const toStraight = Math.hypot(sx, sz);
  // to the bent slab
  const bs = Math.max(0, Math.abs(side) - BENT_HALF);
  const ba = Math.max(0, BENT_FROM - along, along - BENT_TO);
  const toBent = Math.hypot(bs, ba);
  return { along, side, off: Math.min(toStraight, toBent) };
}

const smooth = (a: number, b: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Height of the apron at a place before it is sunk at the mouth: just under the slabs, banked up toward the walls. */
export function campGroundLocalHeight(x: number, z: number): number {
  const p = campGroundPlace(x, z);
  const bank = RISE * (1 - Math.exp(-p.off / RISE_REACH));
  // wind ripples and a slow swell, none on the slabs' edge, growing with the bank
  const grow = Math.min(1, p.off / 0.6);
  const ripple =
    grow *
    (0.022 * Math.sin(2.9 * x + 1.7 * z + 0.6 * Math.sin(0.9 * z)) +
      0.035 * Math.sin(0.83 * x - 0.57 * z + 1.3) +
      0.012 * Math.sin(5.3 * z - 1.1 * x));
  return FLOOR_Y - UNDER + bank + ripple;
}

/** Height of the apron at a place: just under the slabs, banked up toward the walls, sunk under the camp's sand. */
export function campGroundHeight(x: number, z: number): number {
  const local = campGroundLocalHeight(x, z);
  const k = smooth(MOUTH_FROM, MOUTH_TO, campGroundPlace(x, z).along);
  return local * (1 - k) + MOUTH_Y * k;
}

/** The half-buried rocks: where (metres past the bend, metres right of the middle), how big, how flat, turned how. */
export const CAMP_GROUND_ROCKS: readonly {
  readonly along: number;
  readonly side: number;
  readonly radius: number;
  readonly flat: number;
  readonly turn: number;
}[] = [
  // the outer side of the bend
  { along: 0.1, side: -2.2, radius: 0.42, flat: 0.55, turn: 0.4 },
  { along: -0.9, side: -3.3, radius: 0.66, flat: 0.5, turn: 1.9 },
  { along: -1.5, side: -4.7, radius: 0.5, flat: 0.62, turn: 2.6 },
  { along: 1.2, side: -1.95, radius: 0.27, flat: 0.6, turn: 0.9 },
  // left of the bent leg
  { along: 4.5, side: -1.95, radius: 0.3, flat: 0.55, turn: 1.2 },
  { along: 6.2, side: -2.1, radius: 0.37, flat: 0.5, turn: 2.2 },
  // right of the bent leg
  { along: 2.3, side: 1.9, radius: 0.27, flat: 0.6, turn: 0.2 },
  { along: 5.3, side: 1.9, radius: 0.3, flat: 0.52, turn: 1.5 },
  // the open ground left of the canyon's mouth
  { along: 7.3, side: -3.4, radius: 0.58, flat: 0.5, turn: 0.7 },
  { along: 7.6, side: -5.1, radius: 0.8, flat: 0.45, turn: 2.9 },
  { along: 8.1, side: -2.3, radius: 0.33, flat: 0.6, turn: 1.4 },
];

const worldOf = (along: number, side: number): [number, number] => [
  along * SIN + side * COS,
  BEND_Z + along * COS - side * SIN,
];

/** The sand surface: an even net of points 0.25 m apart; squares wholly under a slab or past the end are left out. */
export function buildCampGroundSand(): THREE.BufferGeometry {
  const nx = Math.round((X1 - X0) / STEP) + 1;
  const nz = Math.round((Z1 - Z0) / STEP) + 1;
  const positions = new Float32Array(nx * nz * 3);
  const uvs = new Float32Array(nx * nz * 2);
  const deep = new Uint8Array(nx * nz); // 1: under a slab by 0.3 m or more, or past the apron's end
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const x = X0 + i * STEP;
      const z = Z0 + j * STEP;
      const k = j * nx + i;
      positions[k * 3] = x;
      positions[k * 3 + 1] = campGroundHeight(x, z);
      positions[k * 3 + 2] = z;
      const [u, v] = sandUv(x, z);
      uvs[k * 2] = u;
      uvs[k * 2 + 1] = v;
      const p = campGroundPlace(x, z);
      const underStraight = Math.abs(x) <= STRAIGHT_HALF - 0.3 && z <= BEND_Z - 0.3;
      const underBent =
        Math.abs(p.side) <= BENT_HALF - 0.3 && p.along >= BENT_FROM + 0.3 && p.along <= BENT_TO - 0.3;
      deep[k] = underStraight || underBent || p.along > RUN_END ? 1 : 0;
    }
  }
  const index: number[] = [];
  for (let j = 0; j < nz - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i;
      const b = a + 1;
      const c = a + nx;
      const d = c + 1;
      if (deep[a] && deep[b] && deep[c] && deep[d]) continue;
      // faces up (+y)
      index.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

/** The rocks: low rounded lumps sunk a third into the sand, their skin taken from the cliffs' foot. */
export function buildCampGroundRocks(): THREE.BufferGeometry {
  const RINGS = 6;
  const SEGS = 10;
  const positions: number[] = [];
  const uvs: number[] = [];
  const index: number[] = [];
  CAMP_GROUND_ROCKS.forEach((rock, n) => {
    const [cx, cz] = worldOf(rock.along, rock.side);
    const cy = campGroundHeight(cx, cz) - rock.radius * rock.flat * 0.3;
    const base = positions.length / 3;
    for (let r = 0; r <= RINGS; r++) {
      const lat = (r / RINGS) * Math.PI; // 0 at the top
      for (let s = 0; s <= SEGS; s++) {
        const lon = (s / SEGS) * Math.PI * 2 + rock.turn;
        // an uneven roundness, the same every time
        const lump =
          1 + 0.16 * Math.sin(3 * lon + n * 1.7) * Math.sin(lat) + 0.1 * Math.sin(2 * lat + n) + 0.07 * Math.cos(5 * lon - n);
        const rad = rock.radius * lump;
        const lx = rad * Math.sin(lat) * Math.cos(lon) * 1.25;
        const lz = rad * Math.sin(lat) * Math.sin(lon) * 0.9;
        const ly = rad * Math.cos(lat) * rock.flat;
        positions.push(cx + lx, cy + ly, cz + lz);
        uvs.push(
          ROCK_UV[0] + ROCK_UV_REACH * Math.sin(lat) * Math.cos(lon),
          ROCK_UV[1] + ROCK_UV_REACH * Math.sin(lat) * Math.sin(lon),
        );
      }
    }
    for (let r = 0; r < RINGS; r++) {
      for (let s = 0; s < SEGS; s++) {
        const a = base + r * (SEGS + 1) + s;
        const b = a + 1;
        const c = a + SEGS + 1;
        const d = c + 1;
        // faces outward
        if (r > 0) index.push(a, b, c);
        if (r < RINGS - 1) index.push(b, d, c);
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(positions), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uvs), 2));
  g.setIndex(index);
  g.computeVertexNormals();
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

/** The two meshes, wearing the camp's own material; the caller adds them to the camp and owns their disposal. */
export function buildCampGroundApron(material: THREE.Material): { sand: THREE.Mesh; rocks: THREE.Mesh } {
  const sand = new THREE.Mesh(buildCampGroundSand(), material);
  sand.name = CAMP_GROUND_SAND_MESH;
  sand.userData = { partId: CAMP_GROUND_SAND_PART };
  const rocks = new THREE.Mesh(buildCampGroundRocks(), material);
  rocks.name = CAMP_GROUND_ROCK_MESH;
  rocks.userData = { partId: CAMP_GROUND_ROCK_PART };
  return { sand, rocks };
}
