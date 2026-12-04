/**
 * Gallery kings: placement rulings that belong to the kings alone.
 *
 * King 3 (left 3, the sunburst king) leans. The first ruling (`KING3_LEAN_CONTACT` in ../spec.ts, mirrored in
 * world/layout.json) leaned it 18 degrees along the aisle, toward the entrance, against pillar left 3. Seen from
 * the entrance that lean is foreshortened to almost nothing, and the figure stood straight behind the flame of
 * the pillar-3 torch (bearing -17.2 deg from the look camera; the flame -17.7 deg, 1.9 m nearer).
 *
 * Round 4 ruling (fault gallery-8-r4): a lean of about 20 degrees, inward (toward the aisle) and forward
 * (toward the entrance), and a step inward on the broken plinth, so the leaning silhouette stands clear of the flame.
 */
export const KING3_DRAMATIC_LEAN = {
  /** Lean toward the entrance (+z), degrees: turn about the figure's own z axis. */
  forwardDeg: 11.0,
  /** Lean toward the aisle (+x), degrees: turn about the figure's own x axis. */
  inwardDeg: 17.0,
  /** World offset of the soles from the plinth slot [dx, dy, dz], metres: inward, lifted so the low edge rests, forward. */
  offsetM: [0.55, 0.13, 0.1] as readonly [number, number, number],
} as const;

/** Whole lean off the vertical, degrees. */
export function king3LeanOffVerticalDeg(): number {
  const f = (KING3_DRAMATIC_LEAN.forwardDeg * Math.PI) / 180;
  const i = (KING3_DRAMATIC_LEAN.inwardDeg * Math.PI) / 180;
  return (Math.acos(Math.cos(f) * Math.cos(i)) * 180) / Math.PI;
}

/**
 * Broken stone around King 3's leaning base (fault gallery-8-r4: "substantial broken-stone rubble cluster ...
 * replacing tiny dark pebbles"). Blocks broken from the plinth's inner corner lie on the floor toward the aisle
 * and the entrance, with wedges on the plinth's top under the lifted edge of the base.
 * Floor y = -3.5, plinth top y = -2.8 (world/layout.json: plinth centre -3.15, 0.7 high).
 */
export const KING3_RUBBLE = {
  seed: 30803,
  /** [x, z] centre of the scatter on the floor, and its half-extents, metres. */
  floorCentre: [-2.2, -81.55] as readonly [number, number],
  floorHalf: [0.62, 0.75] as readonly [number, number],
  floorY: -3.5,
  floorCount: 26,
  /** Largest and smallest block half-size on the floor, metres. */
  floorSize: [0.09, 0.28] as readonly [number, number],
  plinthTopY: -2.8,
  /** Wedges on the plinth top beside the base: [x, z, half-size]. */
  wedges: [
    [-3.02, -81.9, 0.1],
    [-2.82, -82.25, 0.085],
    [-3.5, -81.85, 0.075],
    [-2.9, -82.62, 0.07],
  ] as readonly (readonly [number, number, number])[],
  /** Stone colour (sRGB, 0..1) of a facet that faces the fire squarely. */
  stoneSrgb: [0.74, 0.58, 0.4] as readonly [number, number, number],
  /** Share of that colour a facet keeps when it faces away from the fire. */
  shadeFloor: 0.22,
  /** Pillar-3 torch fire point the facets are shaded toward, metres (x -3.4, y -1.0, z -80.85). */
  fireM: [-3.4, -1.0, -80.85] as readonly [number, number, number],
} as const;

export interface King3RubbleBlock {
  readonly position: readonly [number, number, number];
  readonly halfSize: readonly [number, number, number];
  readonly turn: readonly [number, number, number];
}

/** The blocks, the same every time (seeded). */
export function king3RubbleBlocks(): King3RubbleBlock[] {
  const R = KING3_RUBBLE;
  let state = R.seed >>> 0;
  const rnd = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const blocks: King3RubbleBlock[] = [];
  for (let i = 0; i < R.floorCount; i++) {
    // larger blocks near the plinth, smaller ones thrown farther
    const far = rnd();
    const size = R.floorSize[1] - (R.floorSize[1] - R.floorSize[0]) * Math.pow(far, 0.6) * (0.6 + 0.4 * rnd());
    const x = R.floorCentre[0] - R.floorHalf[0] + 2 * R.floorHalf[0] * far * (0.5 + 0.5 * rnd());
    const z = R.floorCentre[1] + (rnd() * 2 - 1) * R.floorHalf[1];
    const half: [number, number, number] = [size * (0.75 + 0.5 * rnd()), size * (0.45 + 0.35 * rnd()), size * (0.7 + 0.5 * rnd())];
    blocks.push({
      position: [x, R.floorY + half[1] * 0.85, z],
      halfSize: half,
      turn: [(rnd() - 0.5) * 0.5, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.5],
    });
  }
  for (const [x, z, size] of R.wedges) {
    const half: [number, number, number] = [size * 1.2, size * 0.6, size];
    blocks.push({
      position: [x, R.plinthTopY + half[1] * 0.8, z],
      halfSize: half,
      turn: [(rnd() - 0.5) * 0.4, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.4],
    });
  }
  return blocks;
}
