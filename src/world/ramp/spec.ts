// Deterministic layout constants, coordinates, and look specs for Area 3 (The entry ramp).
// Every dimension and placement matches world/layout.json (Area 3), config/look.json, and kit/sheets/ramp.md.

import type { SmallCreatureSpec } from '../treasury/spec';

export type RampTier = 'rough' | 'preview' | 'film';

export type RampSide = 'left' | 'right';

export interface RampTorchSpec {
  readonly index: number;
  readonly id: string;
  readonly side: RampSide;
  readonly centre: readonly [number, number, number];
  readonly size: readonly [number, number, number];
  readonly firePoint: readonly [number, number, number];
  readonly tiltXDeg: number;
}

export interface RampWalkerHolderSpec {
  readonly id: string;
  readonly side: RampSide;
  readonly position: readonly [number, number, number];
}

export interface RampBoxSolidSpec {
  readonly id: string;
  readonly name: string;
  readonly centre: readonly [number, number, number];
  readonly size: readonly [number, number, number];
  readonly tiltXDeg: number;
}

export interface RampBudgetStats {
  readonly triangles: number;
  readonly drawCalls: number;
  readonly textureBytes: number;
  readonly textureMb: number;
  readonly lights: number;
  readonly meshes: number;
}

export const RAMP_AREA_ID = '3';
export const RAMP_UNIT = 'ramp';
export const RAMP_DEFAULT_SEED = 1;

/** Slope angle: 3.5 m drop over 28.0 m horizontal run (atan(0.125) = 7.125 deg). */
export const RAMP_TILT_X_DEG = -7.125;
export const RAMP_TILT_X_RAD = (RAMP_TILT_X_DEG * Math.PI) / 180;
export const RAMP_SLOPE_COS = Math.cos(Math.abs(RAMP_TILT_X_RAD));
export const RAMP_SLOPE_SIN = Math.sin(Math.abs(RAMP_TILT_X_RAD));

/** Exact Area 3 room bounds from world/layout.json. */
export const RAMP_BOUNDS = {
  min: [-2.25, -3.5, -28.0] as const,
  max: [2.25, 4.2, 0.0] as const,
  width: 4.5,
  halfWidth: 2.25,
  height: 4.2,
  length: 28.0,
  slopedLength: 28.218,
  dropY: 3.5,
  floorLevelTop: 0.0,
  floorLevelBottom: -3.5,
} as const;

/** Render budgets from config/showcase.json (budgets.rough). */
export const RAMP_BUDGET = {
  maxTriangles: 200_000,
  maxDrawCalls: 100,
  maxTextureMb: 256,
} as const;

/** Returns the top floor surface Y coordinate at horizontal position z in [-28, 0]. */
export function rampFloorY(z: number): number {
  return (z / RAMP_BOUNDS.length) * RAMP_BOUNDS.dropY;
}

/**
 * Returns a world-space point offset along the sloped ramp floor normal from (x, rampFloorY(z), z).
 * Positive normalOffset moves perpendicular-up from the sloped floor.
 */
export function rampSurfacePoint(
  x: number,
  z: number,
  normalOffset = 0,
): [number, number, number] {
  const baseY = rampFloorY(z);
  return [
    x,
    baseY + normalOffset * RAMP_SLOPE_COS,
    z - normalOffset * RAMP_SLOPE_SIN,
  ];
}

/** Primary architectural solids from world/layout.json Area 3. */
export const RAMP_ARCH_SOLIDS = {
  floor: {
    id: 'ramp_floor_slab',
    name: 'Ramp floor of stone slabs',
    centre: [0.0, -1.899, -13.981] as const,
    size: [4.5, 0.3, 28.218] as const,
    tiltXDeg: RAMP_TILT_X_DEG,
  },
  ceiling: {
    id: 'ramp_ceiling_slab',
    name: 'Ramp ceiling',
    centre: [0.0, 2.566, -14.54] as const,
    size: [4.5, 0.3, 28.218] as const,
    tiltXDeg: RAMP_TILT_X_DEG,
  },
  leftWall: {
    id: 'ramp_wall_left',
    name: 'Ramp left wall with painted relief',
    centre: [-2.5, 0.334, -14.26] as const,
    size: [0.5, 4.8, 28.218] as const,
    tiltXDeg: RAMP_TILT_X_DEG,
  },
  rightWall: {
    id: 'ramp_wall_right',
    name: 'Ramp right wall with painted relief',
    centre: [2.5, 0.334, -14.26] as const,
    size: [0.5, 4.8, 28.218] as const,
    tiltXDeg: RAMP_TILT_X_DEG,
  },
} as const;

/** Framing wall pieces at the foot of the ramp (hall near wall, z = -27.75). */
export const RAMP_FOOT_WALL_SOLIDS: readonly RampBoxSolidSpec[] = [
  {
    id: 'ramp_foot_wall_left',
    name: 'Wall at the foot of the ramp (hall near wall), part left of opening 1',
    centre: [-3.625, 1.0, -27.75],
    size: [2.75, 9.0, 0.5],
    tiltXDeg: 0,
  },
  {
    id: 'ramp_foot_wall_over',
    name: 'Wall at the foot of the ramp (hall near wall), part over opening 1',
    centre: [0.0, 3.1, -27.75],
    size: [4.5, 4.8, 0.5],
    tiltXDeg: 0,
  },
  {
    id: 'ramp_foot_wall_right',
    name: 'Wall at the foot of the ramp (hall near wall), part right of the openings',
    centre: [3.625, 1.0, -27.75],
    size: [2.75, 9.0, 0.5],
    tiltXDeg: 0,
  },
];

/** Openings at top (from Area 2 tomb front) and foot (into Area 4 hall of pillars). */
export const RAMP_DOORS = {
  fromFront: {
    centre: [0.0, 1.6, 0.0] as const,
    width: 1.2,
    height: 3.2,
  },
  toPillars: {
    centre: [0.0, -1.4, -28.0] as const,
    width: 4.5,
    height: 4.2,
  },
} as const;

/** Raised floor stone (dart trap) from world/layout.json Area 3. */
export const RAMP_TRAP_STONE = {
  name: 'Raised floor stone (dart trap)',
  centre: [0.45, -0.914, -7.797] as const,
  size: [1.4, 0.12, 0.9] as const,
  tiltXDeg: RAMP_TILT_X_DEG,
  pressDepthM: 0.05,
} as const;

/** Dart hole rows on both walls from world/layout.json Area 3 (7 holes per wall, 0.12 m diameter). */
export const RAMP_DART_HOLES = {
  leftCentre: [-2.24, 0.397, -8.112] as const,
  rightCentre: [2.24, 0.397, -8.112] as const,
  rowLength: 3.6,
  holeCountPerWall: 7,
  holeDiameter: 0.12,
  tiltXDeg: RAMP_TILT_X_DEG,
} as const;

/** Tripod bronze brazier from world/layout.json Area 3. */
export const RAMP_BRAZIER = {
  name: 'Brazier on a tripod',
  centre: [1.85, -0.136, -5.324] as const,
  size: [0.5, 1.05, 0.5] as const,
  firePoint: [1.85, 0.434, -5.396] as const,
  tiltXDeg: RAMP_TILT_X_DEG,
} as const;

/** Three iron wall torch sconces from world/layout.json Area 3. */
export const RAMP_WALL_TORCHES: readonly RampTorchSpec[] = [
  {
    index: 0,
    id: 'ramp_torch_left_1',
    side: 'left',
    centre: [-2.15, 0.521, -15.182],
    size: [0.15, 0.6, 0.15],
    firePoint: [-2.15, 0.819, -15.219],
    tiltXDeg: RAMP_TILT_X_DEG,
  },
  {
    index: 1,
    id: 'ramp_torch_right_1',
    side: 'right',
    centre: [2.15, -0.099, -20.143],
    size: [0.15, 0.6, 0.15],
    firePoint: [2.15, 0.198, -20.18],
    tiltXDeg: RAMP_TILT_X_DEG,
  },
  {
    index: 2,
    id: 'ramp_torch_left_2',
    side: 'left',
    centre: [-2.15, -0.719, -25.105],
    size: [0.15, 0.6, 0.15],
    firePoint: [-2.15, -0.422, -25.142],
    tiltXDeg: RAMP_TILT_X_DEG,
  },
];

/** Two forged iron wall holders for the walker's own carried torch (kit/02-SUBJECT.md). */
export const RAMP_WALKER_TORCH_HOLDERS: readonly RampWalkerHolderSpec[] = [
  {
    id: 'ramp_walker_holder_near',
    side: 'left',
    position: rampSurfacePoint(-2.2, -6.4, 1.45),
  },
  {
    id: 'ramp_walker_holder_far',
    side: 'right',
    position: rampSurfacePoint(2.2, -24.2, 1.45),
  },
];

/**
 * Hand play on the ramp (Ruling 538ly): how near the walker stands to light a fire or to press the raised stone
 * with the pry bar. None has a key in `config/showcase.json`: the builder's numbers, as the 3.0 m at the camp lamp is.
 */
export const RAMP_FIRE_LIGHT_REACH_M = 3.0;
export const RAMP_TRAP_PRYBAR_REACH_M = 2.0;

/** True when the point (x, z) on the floor lies on the raised stone's own footprint (world/layout.json, Area 3). */
export function isOnRampTrapStone(x: number, z: number): boolean {
  return (
    Math.abs(x - RAMP_TRAP_STONE.centre[0]) <= RAMP_TRAP_STONE.size[0] / 2 &&
    Math.abs(z - RAMP_TRAP_STONE.centre[2]) <= RAMP_TRAP_STONE.size[2] / 2
  );
}

function rampSmallCreature(
  id: string,
  home: readonly [number, number],
  hide: readonly [number, number],
  headingRad: number,
  scale: number,
  scatterDelayS: number,
  scatterDurationS: number,
): SmallCreatureSpec {
  return {
    id,
    kind: 'scorpion',
    homePos: [home[0], rampFloorY(home[1]), home[1]],
    hidePos: [hide[0], rampFloorY(hide[1]), hide[1]],
    headingRad,
    scale,
    scatterDelayS,
    scatterDurationS,
  };
}

/**
 * The ramp's own three small scorpions (kit/02-SUBJECT.md, Small reactions: every area inside). They sit on the
 * floor below the raised stone and run from the light into the foot of a side wall (x beyond the 2.25 m wall face),
 * away from the walker coming down. The places are the builder's, logged; the shape of a row is the Treasury's
 * `SmallCreatureSpec` and the pose is the Treasury's `computeSmallCreaturePose` (src/world/treasury/spec.ts).
 */
export const RAMP_SMALL_CREATURES: readonly SmallCreatureSpec[] = [
  rampSmallCreature('ramp_small_scorpion_1', [-0.7, -12.4], [-2.34, -13.4], -2.3, 1.0, 0.06, 1.25),
  rampSmallCreature('ramp_small_scorpion_2', [0.55, -13.2], [2.34, -14.0], 0.7, 0.92, 0.14, 1.35),
  rampSmallCreature('ramp_small_scorpion_3', [-0.15, -14.1], [2.34, -15.0], 2.6, 0.88, 0.1, 1.45),
];

/** The light of a lit torch within this far of this floor point (x, z) sends the ramp's small scorpions running. */
export const RAMP_SMALL_CREATURE_LIGHT = {
  centre: [0.0, -13.2] as const,
  reachM: 4.2,
} as const;

/**
 * Default fire state for S03 showcase view: [brazier, torchLeft1, torchRight1, torchLeft2].
 * Gameplay dark start (SP5/SP14) passes [false, false, false, false].
 */
export const RAMP_S03_FIRES_LIT: readonly boolean[] = [true, true, true, true];

/** Lighting constants from config/look.json (openings + fires groups, no fill group). */
export const RAMP_LIGHTING = {
  daylight: {
    color: 0xffe8c8,
    intensity: 1.4,
    distance: 15.5,
    decay: 1.85,
    sourcePosition: [0.0, 2.35, -0.25] as const,
    targetPosition: [0.45, -0.9, -7.8] as const,
  },
  brazier: {
    color: 0xff8324,
    intensity: 4.4,
    distance: 13.0,
    decay: 2.0,
  },
  wallTorch: {
    color: 0xff8c2e,
    intensity: 3.6,
    distance: 11.5,
    decay: 2.0,
  },
  flicker: {
    amplitude: 0.14,
    primaryHz: 6.2,
    secondaryHz: 11.7,
  },
} as const;

/** Tier-based detail parameters (changes how a thing is drawn, never what/where it is). */
export function getRampTierConfig(tier: RampTier): {
  readonly textureSize: number;
  readonly radialSegments: number;
  readonly sandDriftSegments: number;
  readonly dustMoteCount: number;
} {
  if (tier === 'film') {
    return {
      textureSize: 512,
      radialSegments: 16,
      sandDriftSegments: 16,
      dustMoteCount: 96,
    };
  }
  if (tier === 'preview') {
    return {
      textureSize: 256,
      radialSegments: 12,
      sandDriftSegments: 12,
      dustMoteCount: 64,
    };
  }
  return {
    textureSize: 256,
    radialSegments: 10,
    sandDriftSegments: 10,
    dustMoteCount: 48,
  };
}
