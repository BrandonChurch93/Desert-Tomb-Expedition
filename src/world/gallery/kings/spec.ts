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
  floorCentre: [-2.22, -81.6] as readonly [number, number],
  floorHalf: [0.68, 0.88] as readonly [number, number],
  floorY: -3.5,
  floorCount: 34,
  /** Largest and smallest block half-size on the floor, metres. */
  floorSize: [0.068, 0.255] as readonly [number, number],
  /** Large broken masonry blocks fractured from the plinth's inner corner: [x, z, half-size]. */
  chunks: [
    [-2.44, -81.65, 0.39],
    [-2.28, -82.38, 0.35],
    [-2.78, -81.28, 0.32],
    [-1.92, -81.92, 0.27],
    [-2.58, -82.02, 0.29],
    [-2.12, -81.18, 0.24],
  ] as readonly (readonly [number, number, number])[],
  plinthTopY: -2.8,
  /** Broken stone wedges & fragments on the plinth top beside the base: [x, z, half-size]. */
  wedges: [
    [-3.02, -81.9, 0.11],
    [-2.82, -82.25, 0.095],
    [-3.5, -81.85, 0.082],
    [-2.9, -82.62, 0.078],
    [-3.22, -82.08, 0.068],
    [-2.76, -81.98, 0.074],
  ] as readonly (readonly [number, number, number])[],
  /** Share of a floor block's half-height that sits below the floor line (settled into the sand): least, most. */
  settle: [0.24, 0.72] as readonly [number, number],
  /** How square a block is: 0 a ball, 1 a cube. */
  boxiness: 0.98,
  /** Depth of the pits, as a share of the block's radius. */
  pit: 0.065,
  /** The apron of chips and gravel. */
  gravel: {
    count: 920,
    centre: [-2.25, -81.65] as readonly [number, number],
    /** Spread (one sigma) in x and z, metres, and the box no chip leaves. */
    sigma: [0.56, 0.72] as readonly [number, number],
    xRange: [-3.05, -1.0] as readonly [number, number],
    zRange: [-83.35, -80.05] as readonly [number, number],
    size: [0.016, 0.068] as readonly [number, number],
    settle: [0.3, 0.85] as readonly [number, number],
    /** Share of sand dust on a chip: least, most. */
    dust: [0.4, 0.82] as readonly [number, number],
  },
  /** Stone that faces the fire squarely, stone turned away from it, the dusty contact at the bottom, and sand dust (sRGB 0..1). */
  // round 21B: weathered grey limestone matched to the front plinths' stone, with pale dusty sand on upward faces
  litSrgb: [0.68, 0.66, 0.62] as readonly [number, number, number],
  shadeSrgb: [0.54, 0.52, 0.48] as readonly [number, number, number],
  contactSrgb: [0.34, 0.32, 0.29] as readonly [number, number, number],
  dustSrgb: [0.66, 0.61, 0.52] as readonly [number, number, number],
  /** Height above its base line over which a block's dark contact fades out, metres. */
  contactFadeM: 0.22,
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

/**
 * Six wall torches nearest King 3's rubble, matching `lightmaps.json` indices and fire positions.
 * Each entry is [torchIndex, fx, fy, fz].
 */
export const KING3_RUBBLE_TORCHES: readonly (readonly [number, number, number, number])[] = [
  [0, -3.4, -1.0, -77.35],
  [1, -3.4, -1.0, -80.85],
  [2, -3.4, -1.0, -84.35],
  [8, 3.4, -1.0, -77.35],
  [9, 3.4, -1.0, -80.85],
  [10, 3.4, -1.0, -84.35],
] as const;

const KING3_OCCLUDER_PILLARS: readonly (readonly [number, number])[] = [
  [-3.95, -77.35],
  [-3.95, -80.85],
  [-3.95, -84.35],
  [3.95, -77.35],
  [3.95, -80.85],
  [3.95, -84.35],
];

/**
 * Ray-cast baked irradiance per torch channel at a rubble vertex (same calibration as the plinth
 * lightmaps: direct torchlight with pillar/plinth occlusion + warm stone bounce, zero fill when
 * unlit). Writes 6 scalar irradiance values into `out` at `offset`.
 */
export function king3RubbleVertexTorchChannels(
  px: number,
  py: number,
  pz: number,
  nx: number,
  ny: number,
  nz: number,
  out: Float32Array,
  offset: number,
): void {
  const hAbove = Math.min(1, Math.max(0, (py - KING3_RUBBLE.floorY) / 0.14));
  const ao = 0.56 + 0.44 * hAbove;
  const flux = 2.05;
  const bounceK = 0.14;
  const r2 = 0.54 * 0.54;
  // Broken plinth AABB occluder: [-4.10..-2.80, -3.50..-2.80, -82.88..-81.92]
  const bx0 = -4.1;
  const bx1 = -2.8;
  const by0 = -3.5;
  const by1 = -2.8;
  const bz0 = -82.88;
  const bz1 = -81.92;

  for (let ti = 0; ti < KING3_RUBBLE_TORCHES.length; ti++) {
    const [, lx, ly, lz] = KING3_RUBBLE_TORCHES[ti]!;
    const dx = lx - px;
    const dy = ly - py;
    const dz = lz - pz;
    const d2 = dx * dx + dy * dy + dz * dz;
    const dist = Math.sqrt(d2) || 1e-6;
    const dirx = dx / dist;
    const diry = dy / dist;
    const dirz = dz / dist;
    const ndotlRaw = nx * dirx + ny * diry + nz * dirz;
    const ndotl = Math.max(0, ndotlRaw);

    let vis = 1.0;
    const seg2 = dx * dx + dz * dz || 1e-6;
    for (let pi = 0; pi < KING3_OCCLUDER_PILLARS.length; pi++) {
      const [cx, cz] = KING3_OCCLUDER_PILLARS[pi]!;
      const t = ((cx - px) * dx + (cz - pz) * dz) / seg2;
      if (t > 0.04 && t < 0.9) {
        const ox = px + t * dx - cx;
        const oz = pz + t * dz - cz;
        const cd2 = ox * ox + oz * oz;
        const occ = Math.min(1, Math.max(0, (cd2 - r2 * 0.8) / (r2 * 0.55)));
        vis *= occ;
      }
    }
    // Ray vs broken plinth AABB
    const invX = Math.abs(dx) > 1e-6 ? 1 / dx : 1e6;
    const invY = Math.abs(dy) > 1e-6 ? 1 / dy : 1e6;
    const invZ = Math.abs(dz) > 1e-6 ? 1 / dz : 1e6;
    const tx0 = (bx0 - px) * invX;
    const tx1 = (bx1 - px) * invX;
    const ty0 = (by0 - py) * invY;
    const ty1 = (by1 - py) * invY;
    const tz0 = (bz0 - pz) * invZ;
    const tz1 = (bz1 - pz) * invZ;
    const tmin = Math.max(0, Math.min(tx0, tx1), Math.min(ty0, ty1), Math.min(tz0, tz1));
    const tmax = Math.min(1, Math.max(tx0, tx1), Math.max(ty0, ty1), Math.max(tz0, tz1));
    if (tmax > tmin && tmin > 0.03 && tmin < 0.96) {
      vis *= Math.min(1, Math.max(0.14, 1 - (tmax - tmin) * 8));
    }

    const poolRolloff = Math.exp(-d2 / 55.0);
    const distFalloff = 1.0 / (d2 + 0.55);
    const direct = flux * vis * Math.pow(ndotl, 0.78) * distFalloff * (0.55 + 0.75 * poolRolloff);
    const wrap = Math.min(1, Math.max(0, (ndotlRaw + 0.45) / 1.45));
    const bounce = flux * bounceK * (0.4 + 0.6 * wrap) * (1.0 / (d2 + 3.8)) * (0.45 + 0.55 * poolRolloff);
    out[offset + ti] = (direct + bounce) * ao;
  }
}
