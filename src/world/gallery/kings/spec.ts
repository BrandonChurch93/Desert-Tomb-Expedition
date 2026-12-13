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
 * Broken stone around King 3's leaning base (faults gallery-8-r4 and gallery-5-r5).
 *
 * Round 4's blocks were clean, bright, light-grey faceted rocks sitting on top of the floor. Round 5: warm dusty
 * ochre-tan weathered sandstone measured against the plinths and the sand in the `gallery.look` still (plinth 3
 * aisle face about [180,114,47], sand about [220,167,93], sRGB 0..255, on main `039d7b5`), a darker dusty contact at the bottom, sand dust on the faces that look up, pitted rounded-block shapes
 * with one broken face each, every block settled part-way into the sand, and a dense apron of small sand-dusted
 * chips and gravel around them.
 * Floor y = -3.5, plinth top y = -2.8 (world/layout.json: plinth centre -3.15, 0.7 high).
 */
export const KING3_RUBBLE = {
  seed: 30803,
  /** [x, z] centre of the scatter on the floor, and its half-extents, metres. */
  floorCentre: [-2.2, -81.55] as readonly [number, number],
  floorHalf: [0.62, 0.75] as readonly [number, number],
  floorY: -3.5,
  floorCount: 20,
  /** Largest and smallest block half-size on the floor, metres. */
  floorSize: [0.094, 0.283] as readonly [number, number],
  /** Large chunks broken from the plinth's inner corner (plinth x -4.25..-2.65, z -83.0..-81.8): [x, z, half-size]. */
  chunks: [
    [-2.42, -81.62, 0.35],
    [-2.3, -82.4, 0.31],
    [-2.8, -81.3, 0.28],
    [-1.95, -81.95, 0.23],
  ] as readonly (readonly [number, number, number])[],
  plinthTopY: -2.8,
  /** Wedges on the plinth top beside the base: [x, z, half-size]. */
  wedges: [
    [-3.02, -81.9, 0.1],
    [-2.82, -82.25, 0.085],
    [-3.5, -81.85, 0.075],
    [-2.9, -82.62, 0.07],
    // q3 Defect A: broken sandstone plinth wedges tucked directly under King 3's raised back heels & south arch
    [-3.40, -82.32, 0.195],
    [-3.14, -82.42, 0.135],
  ] as readonly (readonly [number, number, number])[],
  /** Share of a floor block's half-height that sits below the floor line (settled into the sand): least, most. */
  settle: [0.3, 0.85] as readonly [number, number],
  /** How square a block is: 0 a ball, 1 a cube. */
  boxiness: 0.95,
  /** Depth of the pits, as a share of the block's radius. */
  pit: 0.085,
  /** The apron of chips and gravel. */
  gravel: {
    count: 760,
    centre: [-2.25, -81.65] as readonly [number, number],
    /** Spread (one sigma) in x and z, metres, and the box no chip leaves. */
    sigma: [0.52, 0.66] as readonly [number, number],
    xRange: [-2.95, -1.0] as readonly [number, number],
    zRange: [-83.25, -80.15] as readonly [number, number],
    size: [0.016, 0.062] as readonly [number, number],
    settle: [0.35, 0.9] as readonly [number, number],
    /** Share of sand dust on a chip: least, most. */
    dust: [0.4, 0.85] as readonly [number, number],
  },
  /** Stone that faces the fire squarely, stone turned away from it, the dusty contact at the bottom, and sand dust (sRGB 0..1). */
  // q3 Trial 139: match warm rose-cream sandstone of Bay 3 broken plinth & soften harsh black sand-contact edge
  litSrgb: [0.95, 0.68, 0.50] as readonly [number, number, number],
  shadeSrgb: [0.36, 0.21, 0.14] as readonly [number, number, number],
  contactSrgb: [0.14, 0.085, 0.055] as readonly [number, number, number],
  // round 8 + q3 Trial 139: warm sandy-cream limestone dust matching Bay 3 plinth top & floor sand
  dustSrgb: [0.96, 0.72, 0.53] as readonly [number, number, number],
  /** Height above its base line over which a block's dark contact fades out, metres. */
  contactFadeM: 0.3,
  /** Pillar-3 torch fire point the faces are shaded toward, metres (x -3.4, y -1.0, z -80.85). */
  fireM: [-3.4, -1.0, -80.85] as readonly [number, number, number],
  /** Most sand dust a block's upward faces carry (the chips carry their own share). */
  blockDust: 0.62,
} as const;

export interface King3RubbleBlock {
  readonly position: readonly [number, number, number];
  readonly halfSize: readonly [number, number, number];
  readonly turn: readonly [number, number, number];
  /** The line the block stands on: the floor or the plinth top. */
  readonly baseY: number;
}

export interface King3GravelChip extends King3RubbleBlock {
  /** Share of sand dust over the chip, 0..1. */
  readonly dust: number;
}

function king3RubbleRng(seed: number): () => number {
  let state = seed >>> 0;
  return (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The blocks, the same every time (seeded): the large chunks first, then the floor scatter, then the wedges. */
export function king3RubbleBlocks(): King3RubbleBlock[] {
  const R = KING3_RUBBLE;
  const rnd = king3RubbleRng(R.seed);
  const blocks: King3RubbleBlock[] = [];
  const onFloor = (x: number, z: number, size: number): void => {
    const half: [number, number, number] = [size * (0.8 + 0.45 * rnd()), size * (0.5 + 0.35 * rnd()), size * (0.75 + 0.45 * rnd())];
    const settle = R.settle[0] + (R.settle[1] - R.settle[0]) * rnd();
    blocks.push({
      position: [x, R.floorY + half[1] * (1 - settle), z],
      halfSize: half,
      turn: [(rnd() - 0.5) * 0.6, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.6],
      baseY: R.floorY,
    });
  };
  for (const [x, z, size] of R.chunks) onFloor(x, z, size);
  for (let i = 0; i < R.floorCount; i++) {
    // larger blocks near the plinth, smaller ones thrown farther
    const far = rnd();
    const size = R.floorSize[1] - (R.floorSize[1] - R.floorSize[0]) * Math.pow(far, 0.6) * (0.6 + 0.4 * rnd());
    const x = R.floorCentre[0] - R.floorHalf[0] + 2 * R.floorHalf[0] * far * (0.5 + 0.5 * rnd());
    const z = R.floorCentre[1] + (rnd() * 2 - 1) * R.floorHalf[1];
    onFloor(x, z, size);
  }
  for (const [x, z, size] of R.wedges) {
    const half: [number, number, number] = [size * 1.2, size * 0.6, size];
    blocks.push({
      position: [x, R.plinthTopY + half[1] * 0.8, z],
      halfSize: half,
      turn: [(rnd() - 0.5) * 0.4, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.4],
      baseY: R.plinthTopY,
    });
  }
  return blocks;
}

/** The apron of small chips and gravel, the same every time (seeded): densest at the blocks, thinning outward. */
export function king3GravelChips(): King3GravelChip[] {
  const R = KING3_RUBBLE;
  const G = R.gravel;
  const rnd = king3RubbleRng(R.seed ^ 0x5bd1e995);
  const bell = (): number => (rnd() + rnd() + rnd() - 1.5) * 2; // about one sigma
  const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
  const chips: King3GravelChip[] = [];
  for (let i = 0; i < G.count; i++) {
    let x = clamp(G.centre[0] + bell() * G.sigma[0], G.xRange[0], G.xRange[1]);
    const z = clamp(G.centre[1] + bell() * G.sigma[1], G.zRange[0], G.zRange[1]);
    // nothing inside the plinth (x -4.25..-2.65, z -83.0..-81.8): such a chip lies against its aisle face
    if (x < -2.62 && z < -81.78 && z > -83.02) x = -2.6 + rnd() * 0.3;
    const size = G.size[0] + (G.size[1] - G.size[0]) * Math.pow(rnd(), 1.8);
    const half: [number, number, number] = [size * (0.8 + 0.6 * rnd()), size * (0.35 + 0.35 * rnd()), size * (0.7 + 0.6 * rnd())];
    const settle = G.settle[0] + (G.settle[1] - G.settle[0]) * rnd();
    chips.push({
      position: [x, R.floorY + half[1] * (1 - settle), z],
      halfSize: half,
      turn: [(rnd() - 0.5) * 0.9, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.9],
      baseY: R.floorY,
      dust: G.dust[0] + (G.dust[1] - G.dust[0]) * rnd(),
    });
  }
  return chips;
}
