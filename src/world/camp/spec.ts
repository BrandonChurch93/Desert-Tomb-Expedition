// Deterministic layout constants, prop placements, lighting, and budgets for Area 1 (The dig camp).
// Every dimension and coordinate matches world/layout.json (Area 1), config/look.json, and kit/sheets/camp.md.

export type CampTier = 'rough' | 'preview' | 'film';

export interface BoxSolidSpec {
  readonly id: string;
  readonly name: string;
  readonly partId: string;
  readonly centre: readonly [number, number, number];
  readonly size: readonly [number, number, number];
  readonly turnYDeg: number;
}

export interface CampTierConfig {
  readonly textureSize: number;
  readonly sandSegmentsX: number;
  readonly sandSegmentsZ: number;
  readonly cliffSubdiv: number;
  readonly radialSegments: number;
  readonly pebbleCount: number;
  readonly dustMoteCount: number;
  readonly hazeRibbonCount: number;
}

export const CAMP_AREA_ID = '1';
export const CAMP_UNIT = 'camp';
export const CAMP_DEFAULT_SEED = 1922;

/** Exact Area 1 camp bounds from world/layout.json. */
export const CAMP_BOUNDS = {
  min: [12.85, -1.2, 43.63] as const,
  max: [30.75, 1.8, 62.63] as const,
  floorLevel: -1.2,
  turnYDeg: 35,
  campLengthM: 15,
  campWidthM: 12,
} as const;

/** Render budgets from config/showcase.json (budgets.rough). */
export const CAMP_BUDGET = {
  rough: {
    maxTriangles: 200_000,
    maxDrawCalls: 100,
    maxTextureMb: 256,
  },
  preview: {
    maxTriangles: 350_000,
    maxDrawCalls: 100,
    maxTextureMb: 256,
  },
  film: {
    maxTriangles: 600_000,
    maxDrawCalls: 100,
    maxTextureMb: 256,
  },
} as const;

/** Tier-specific detail settings. Positions, bounds, and silhouettes never change across tiers. */
export const CAMP_TIER_CONFIG: Record<CampTier, CampTierConfig> = {
  rough: {
    textureSize: 128,
    sandSegmentsX: 40,
    sandSegmentsZ: 36,
    cliffSubdiv: 4,
    radialSegments: 10,
    pebbleCount: 36,
    dustMoteCount: 64,
    hazeRibbonCount: 5,
  },
  preview: {
    textureSize: 256,
    sandSegmentsX: 64,
    sandSegmentsZ: 56,
    cliffSubdiv: 6,
    radialSegments: 14,
    pebbleCount: 60,
    dustMoteCount: 96,
    hazeRibbonCount: 7,
  },
  film: {
    textureSize: 512,
    sandSegmentsX: 96,
    sandSegmentsZ: 84,
    cliffSubdiv: 8,
    radialSegments: 20,
    pebbleCount: 90,
    dustMoteCount: 140,
    hazeRibbonCount: 9,
  },
};

/** Open sand slab from world/layout.json Area 1 solids[0]. */
export const CAMP_SAND_GROUND: BoxSolidSpec = {
  id: 'sand_ground',
  name: 'Open sand from the cliff out past the camp',
  partId: 'camp.dunes-and-sand-ground',
  centre: [20.362, -1.35, 51.08],
  size: [64.0, 0.3, 55.0],
  turnYDeg: 35,
};

/** Canyon gap opening from world/layout.json Area 1 doors[0]. */
export const CAMP_CANYON_OPENING = {
  name: 'Canyon gap in the cliff, seen from the camp',
  centre: [4.589, 6.3, 28.553] as const,
  width: 2.5,
  height: 15.0,
  leadsTo: '2',
} as const;

/** All 6 red layered sandstone cliff masses from world/layout.json Area 1 solids[1..6]. */
export const CAMP_CLIFFS: readonly BoxSolidSpec[] = [
  {
    id: 'cliff_straight_left',
    name: 'Cliff, left of the straight canyon',
    partId: 'camp.red-rock-cliffs',
    centre: [-16.25, 13.8, 16.0],
    size: [30.0, 30.0, 12.0],
    turnYDeg: 0,
  },
  {
    id: 'cliff_straight_right',
    name: 'Cliff, right of the straight canyon',
    partId: 'camp.red-rock-cliffs',
    centre: [7.575, 13.8, 16.0],
    size: [12.65, 30.0, 12.0],
    turnYDeg: 0,
  },
  {
    id: 'cliff_bent_left',
    name: 'Cliff, left of the bent canyon, out to the face at the mouth',
    partId: 'camp.red-rock-cliffs',
    centre: [-12.051, 13.7, 34.864],
    size: [32.0, 29.8, 8.75],
    turnYDeg: 35,
  },
  {
    id: 'cliff_bent_right',
    name: 'Cliff, right of the bent canyon, out to the face at the mouth',
    partId: 'camp.red-rock-cliffs',
    centre: [16.539, 13.7, 15.546],
    size: [32.0, 29.8, 7.6],
    turnYDeg: 35,
  },
  {
    id: 'cliff_bend_fill_1',
    name: 'Cliff, fill behind the outside of the bend, 1',
    partId: 'camp.red-rock-cliffs',
    centre: [-16.345, 13.6, 27.0],
    size: [29.81, 29.6, 10.0],
    turnYDeg: 0,
  },
  {
    id: 'cliff_bend_fill_2',
    name: 'Cliff, fill behind the outside of the bend, 2',
    partId: 'camp.red-rock-cliffs',
    centre: [-24.125, 13.6, 36.25],
    size: [14.25, 29.6, 8.5],
    turnYDeg: 0,
  },
];

/** Canvas ridge tent from world/layout.json Area 1 solids[10]. */
export const CAMP_TENT: BoxSolidSpec = {
  id: 'canvas_ridge_tent',
  name: 'Canvas ridge tent',
  partId: 'camp.canvas-ridge-tent',
  centre: [17.497, 0.0, 52.397],
  size: [3.5, 2.4, 3.0],
  turnYDeg: 10,
};

/** Open straw-lined wooden crate from world/layout.json Area 1 solids[7]. */
export const CAMP_OPEN_CRATE: BoxSolidSpec = {
  id: 'open_crate',
  name: 'Open crate lined with straw (holds the torch, the pry bar and the sun disc)',
  partId: 'camp.open-crate-lined-with-straw',
  centre: [22.225, -1.05, 54.381],
  size: [1.1, 0.3, 0.6],
  turnYDeg: 62.2,
};

/**
 * Camp look round 10 (the lead's ruling): the open crate is DRAWN larger than the layout's box, at the layout's place
 * and turn (its centre kept): 1.54 x 0.36 x 0.84 m against the layout's 1.1 x 0.3 x 0.6 (1.4 x in plan, 1.2 x in
 * height). The layout's box stays what the walk collides with and what the tools' places are measured in.
 */
// round 15 (the lead: "a tall box ... its front wall hides the inside"; S01's crate is two broad boards high, about a
// fifth as high as it is long): 0.5 -> 0.36 m high. The rim stays where it stood (the tools rest on it), so the foot
// rises 0.14 m; the sand's drift against the crate (forms.ts, CAMP_SAND_BANKS.crate) covers it.
export const CAMP_OPEN_CRATE_DRAWN_SIZE: readonly [number, number, number] = [1.54, 0.36, 0.84];
/**
 * Camp look round 12 (the lead's ruling B: "deepen"): the drawn crate is 0.5 m deep (round 10: 0.36). Its foot stays
 * where round 10's stood, 0.18 m under the layout's centre; its rim stands 0.32 m over the layout's centre. Its place
 * and turn stay the layout's: the crate's centre and the walker's stand beside it also stand in other units' files
 * (src/walk/simulation.ts, src/perform/performer.ts, src/core/engine.ts, tools/walk.mjs) and in kit/sheets/camp.md.
 */
// round 15: the foot stands 0.04 m under the layout's centre (was 0.18); the rim still stands 0.32 m over it.
export const CAMP_OPEN_CRATE_DRAWN_FOOT_BELOW_CENTRE_M = 0.04;

/** Folding trestle map table from world/layout.json Area 1 solids[8]. */
export const CAMP_MAP_TABLE: BoxSolidSpec = {
  id: 'map_table',
  name: 'Folding trestle map table',
  partId: 'camp.folding-trestle-map-table',
  centre: [24.008, -0.825, 52.523],
  size: [1.5, 0.75, 0.7],
  turnYDeg: 8.2,
};

/** Lit oil lamp on map table from world/layout.json Area 1 solids[9] & fires[0]. */
export const CAMP_OIL_LAMP = {
  id: 'oil_lamp',
  name: 'Oil lamp on the table, lit',
  partId: 'camp.oil-lamp-on-the-table',
  centre: [24.36, -0.325, 52.154] as const,
  size: [0.12, 0.25, 0.12] as const,
  turnYDeg: 0,
  firePoint: [24.36, -0.2, 52.154] as const,
} as const;

/** Closed camp crates (5 total in 3 layout placements) from world/layout.json Area 1 solids[11..13]. */
export const CAMP_CLOSED_CRATES: readonly (BoxSolidSpec & { readonly stackCount: number })[] = [
  {
    id: 'closed_crates_stack_right',
    name: 'Closed crates, stack of 3 right of the tent',
    partId: 'camp.closed-camp-crates',
    centre: [20.021, -0.75, 51.375],
    size: [1.6, 0.9, 0.5],
    turnYDeg: 35,
    stackCount: 3,
  },
  {
    id: 'closed_crate_left',
    name: 'Closed crate left of the tent',
    partId: 'camp.closed-camp-crates',
    centre: [19.042, -0.975, 53.892],
    size: [0.8, 0.45, 0.5],
    turnYDeg: 35,
    stackCount: 1,
  },
  {
    id: 'closed_crate_edge_right',
    name: 'Closed crate at the right edge',
    partId: 'camp.closed-camp-crates',
    centre: [24.804, -0.975, 52.38],
    size: [0.8, 0.45, 0.5],
    turnYDeg: 35,
    stackCount: 1,
  },
];

/** Two dull grey metal cans from world/layout.json Area 1 solids[14]. */
export const CAMP_METAL_CANS: BoxSolidSpec = {
  id: 'metal_cans',
  name: 'Metal cans (2)',
  partId: 'camp.metal-cans',
  centre: [20.984, -1.025, 51.558],
  size: [0.6, 0.35, 0.3],
  turnYDeg: 35,
};

/** Walker path waypoints in Area 1 (used to keep walking corridor level on sand). */
export const CAMP_PATH_POINTS: readonly (readonly [number, number, number])[] = [
  [25.556, -1.2, 55.011],
  [24.303, -1.2, 53.293],
  [22.987, -1.2, 54.946],
  [24.795, -1.2, 52.949],
  [4.589, -1.2, 28.553],
];

/** Area 1 lighting & atmosphere targets for sunlit desert camp & canyon cliffs. */
// `sun` and `sky` are the walk's lights as they stood before the camp's look round 1 (other views and the live walk
// still draw with them). `look` is the camp's look, set from the picture `S01` (the picture wins over words) and
// switched on by the unit's `setLook(true)`, so far for the `camp.test` still only.
// Look sun: read off `S01` at about 9-10 degrees up and 38 degrees right of the `camp.test` view's middle, which is
// azimuth 178 in this file's own measure (x = sin, z = cos). Strength is high because flat sand under a 10 degree
// sun takes only 17 % of it; `config/look.json` (4.2, #ff9b42, azimuth 248) leaves the sand dark and puts the sun
// on the left of this view. Look sky: warm dust-scattered fill, strong enough that shadows on the sand stay brown;
// its lower half is the light thrown back by the sunlit sand (about three times the sky's own), which is what
// lights the sides of things that face away from the sun in `S01`.
export const CAMP_LIGHT_SPEC = {
  sun: {
    color: 0xffd299,
    strength: 2.6,
    elevationDeg: 34.0,
    azimuthDeg: 68.0,
    shadowBias: -0.0004,
  },
  sky: {
    color: 0xffe4be,
    groundColor: 0x9e6e42,
    strength: 1.05,
  },
  look: {
    sun: {
      color: 0xffc09a,
      strength: 11.0,
      elevationDeg: 10.0,
      azimuthDeg: 178.0,
      shadowBias: -0.0006,
    },
    sky: {
      color: 0xa28e85,
      groundColor: 0xffe2cb,
      strength: 3.4,
    },
  },
  campLamp: {
    color: 0xff9f45,
    strength: 0.85,
    rangeM: 4.2,
    decay: 2.0,
    burnsOnArrival: true,
    flicker: {
      seedStream: 'fires-flicker',
      amplitude: 0.14,
      primaryHz: 6.2,
      secondaryHz: 11.7,
    },
  },
  fog: {
    color: 0x261a14,
    density: 0.004,
    startDistanceM: 18.0,
  },
  exposure: 0.95,
  /** The `camp.test` still: pale dust colour behind the gap, thin distance haze (no even haze). */
  still: { background: 0xf0d2a4, fogColor: 0xe6b482, fogDensity: 0.0045 },
} as const;

/**
 * Camp look round 7: the camera of `camp.fit` (round 11: it stands here in the unit's spec, as `bridge.fit` and
 * `keyroom.fit` take theirs from their specs; `engine.still('camp.fit')` reads it).
 * Fitted by least squares to S01 on the layout's own places: the open crate's four rim corners (weight 4), the tent's
 * ridge ends and the table top's four corners (weight 1), the slot (weight 2, across only), the sun's direction and the
 * horizon (weight 2). With every weight equal the fit lands 7 cm from the layout's camera of `camp.test`: the layout
 * was placed through that camera, and S01's crate is larger than the inventory's. This one stands low and near level
 * (1.10 m over the sand, 8.1 degrees down), 2.1 m before the crate.
 */
export const CAMP_FIT_CAMERA = {
  // round 10: fitted again after the crate's change (the drawn crate's rim, the tent's ridge, the table's top, the
  // slot, the sun, the horizon; the table's right corner weighted so that the table stands whole in the frame)
  p: [24.444, 0.176, 56.051] as readonly [number, number, number],
  lookAt: [19.068, -1.399, 47.767] as readonly [number, number, number],
  vfovDeg: 51.14,
} as const;
