// Deterministic layout constants and specifications for Area 2 (The canyon and the tomb front).
// Every dimension and coordinate matches world/layout.json (Area 2), world/inventory.json, and kit/sheets/front.md.

export type FrontTier = 'rough' | 'preview' | 'film';

export interface FrontTierConfig {
  readonly textureSize: number;
  readonly radialSegments: number;
  readonly terrainSegments: number;
  readonly wispCount: number;
}

export interface FrontLooseRockSpec {
  readonly index: number;
  readonly name: string;
  readonly centre: readonly [number, number, number];
  readonly size: readonly [number, number, number];
}

export interface FrontSeatedFigureSpec {
  readonly side: 'left' | 'right';
  readonly name: string;
  readonly centre: readonly [number, number, number];
  readonly size: readonly [number, number, number];
  readonly buriedToLap: boolean;
}

export const FRONT_AREA_ID = '2';
export const FRONT_UNIT = 'front';
/** The parts row that the zero-triangle handle `front_canyon_exit_haze` belongs to (it draws nothing). */
export const FRONT_EXIT_HAZE_HANDLE_PART_ID = 'front.slot-canyon';
export const FRONT_DEFAULT_SEED = 1;

/** Exact Area 2 bounds from world/layout.json. */
export const FRONT_BOUNDS = {
  min: [-3.5, -1.2, 0.0] as const,
  max: [5.7, 13.8, 29.6] as const,
  floorLevel: -1.2,
  thresholdY: 0.0,
  courtWidth: 7.0,
  courtLength: 10.0,
  canyonWidth: 2.5,
  canyonStraightLength: 12.0,
  canyonBentLength: 8.0,
  canyonBendDeg: 35,
} as const;

/** Render budgets from config/showcase.json (budgets.rough). */
export const FRONT_BUDGET = {
  maxTriangles: 200_000,
  maxDrawCalls: 100,
  maxTextureMb: 256,
} as const;

/** Quality tier parameters (rough = Quest 3 live; preview/film = offline capture). */
export const FRONT_TIER_CONFIG: Record<FrontTier, FrontTierConfig> = {
  rough: {
    textureSize: 128,
    radialSegments: 12,
    terrainSegments: 16,
    wispCount: 8,
  },
  preview: {
    textureSize: 256,
    radialSegments: 16,
    terrainSegments: 24,
    wispCount: 12,
  },
  film: {
    textureSize: 512,
    radialSegments: 24,
    terrainSegments: 32,
    wispCount: 16,
  },
};

/** Layout solids for ground, sand drifts, cliff walls, and carved tomb facade (world/layout.json Area 2). */
export const FRONT_SOLIDS = {
  canyonCourtGround: {
    centre: [0.0, -1.35, 11.0] as const,
    size: [7.0, 0.3, 22.0] as const,
    turnYDeg: 0,
  },
  canyonBentGround: {
    centre: [2.065, -1.35, 24.949] as const,
    size: [2.5, 0.3, 9.6] as const,
    turnYDeg: 35,
  },
  courtWallLeft: {
    centre: [-8.375, 13.8, 5.0] as const,
    size: [9.75, 30.0, 10.0] as const,
  },
  courtWallRight: {
    centre: [8.375, 13.8, 5.0] as const,
    size: [9.75, 30.0, 10.0] as const,
  },
  sandDriftMain: {
    centre: [0.0, -0.797, 3.837] as const,
    size: [7.0, 0.4, 6.51] as const,
    tiltXDeg: 10.62,
  },
  sandDriftRightHigh: {
    centre: [2.125, -0.45, 1.75] as const,
    size: [2.75, 1.5, 2.9] as const,
  },
  carvedFaceLeft: {
    centre: [-1.4, 1.25, 0.15] as const,
    size: [1.6, 4.9, 0.3] as const,
  },
  carvedFaceRight: {
    centre: [1.4, 1.25, 0.15] as const,
    size: [1.6, 4.9, 0.3] as const,
  },
  lintelAndFrieze: {
    centre: [0.0, 3.45, 0.15] as const,
    size: [1.2, 0.5, 0.3] as const,
    friezeWidth: 4.2,
    friezeHeight: 0.35,
    starCount: 11,
  },
  cliffLeftRecess: {
    centre: [-2.85, 13.8, 0.55] as const,
    size: [1.3, 30.0, 1.1] as const,
  },
  cliffRightRecess: {
    centre: [2.85, 13.8, 0.55] as const,
    size: [1.3, 30.0, 1.1] as const,
  },
  cliffOverRecess: {
    centre: [0.0, 16.25, 0.55] as const,
    size: [4.4, 25.1, 1.1] as const,
  },
  entrySlab: {
    centre: [0.0, 1.6, 0.15] as const,
    size: [1.2, 3.2, 0.3] as const,
    travelDownM: 3.2,
  },
  sealSocket: {
    worldCentre: [0.0, 0.9, 0.32] as const,
    // Relative to entrySlab centre [0, 1.6, 0.15]
    localOffset: [0.0, -0.7, 0.17] as const,
    outerDiameter: 0.9,
    innerSeatDiameter: 0.38,
    depth: 0.04,
    rayCount: 16,
  },
} as const;

/** Two seated carved sandstone guardian figures with rayed headdresses flanking the doorway. */
export const FRONT_SEATED_FIGURES: readonly FrontSeatedFigureSpec[] = [
  {
    side: 'left',
    name: 'Seated stone figure, left',
    centre: [-1.4, 0.6, 1.05],
    size: [1.7, 3.6, 1.5],
    buriedToLap: false,
  },
  {
    side: 'right',
    name: 'Seated stone figure, right',
    centre: [1.4, 0.6, 1.05],
    size: [1.7, 3.6, 1.5],
    buriedToLap: true,
  },
];

/** All 8 loose dark red rocks at the canyon mouth from world/layout.json Area 2. */
export const FRONT_LOOSE_ROCKS: readonly FrontLooseRockSpec[] = [
  { index: 1, name: 'Loose rock 1 at the canyon mouth', centre: [-2.6, -0.93, 9.0], size: [0.9, 0.54, 0.72] },
  { index: 2, name: 'Loose rock 2 at the canyon mouth', centre: [-1.9, -1.05, 7.4], size: [0.5, 0.3, 0.4] },
  { index: 3, name: 'Loose rock 3 at the canyon mouth', centre: [2.9, -0.84, 8.6], size: [1.2, 0.72, 0.96] },
  { index: 4, name: 'Loose rock 4 at the canyon mouth', centre: [2.0, -1.02, 9.4], size: [0.6, 0.36, 0.48] },
  { index: 5, name: 'Loose rock 5 at the canyon mouth', centre: [-0.9, -1.08, 10.6], size: [0.4, 0.24, 0.32] },
  { index: 6, name: 'Loose rock 6 at the canyon mouth', centre: [-0.9, -0.9, 11.2], size: [1.0, 0.6, 0.8] },
  { index: 7, name: 'Loose rock 7 at the canyon mouth', centre: [0.9, -1.05, 10.8], size: [0.5, 0.3, 0.4] },
  { index: 8, name: 'Loose rock 8 at the canyon mouth', centre: [-1.0, -1.11, 11.6], size: [0.3, 0.18, 0.24] },
];

/** Judged test camera from world/layout.json Area 2 (S02 / front.test). */
export const FRONT_TEST_CAMERA = {
  position: [0.043, 0.45, 16.882] as const,
  lookAt: [-0.136, 0.585, 6.885] as const,
  vfovDeg: 32.71,
} as const;
