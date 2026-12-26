// Deterministic layout constants and prop placements for Area 4 (The hall of pillars).
// Every dimension and coordinate matches world/layout.json (Area 4) and kit/sheets/pillars.md.

export type PillarsTier = 'rough' | 'preview' | 'film';

export interface PillarsTierConfig {
  readonly textureSize: number;
  readonly columnRadialSegments: number;
  readonly mirrorRadialSegments: number;
  readonly flameCountPerSide: number;
  readonly dustMoteCount: number;
  readonly debrisCount: number;
}

export interface ColumnSpec {
  readonly id: string;
  readonly side: 'left' | 'right';
  readonly index: number;
  readonly x: number;
  readonly z: number;
  readonly plinthRadius: number;
  readonly plinthHeight: number;
  readonly shaftRadius: number;
  readonly shaftHeight: number;
  readonly plinthCentreY: number;
  readonly shaftCentreY: number;
}

export interface OilTroughSpec {
  readonly id: string;
  readonly side: 'left' | 'right';
  readonly centre: readonly [number, number, number];
  readonly size: readonly [number, number, number];
}

export interface MirrorSpec {
  readonly id: string;
  readonly label: string;
  readonly centre: readonly [number, number, number];
  readonly size: readonly [number, number, number];
  readonly initialYawDeg: number;
  readonly mirrorScale: number;
}

export interface SconceSpec {
  readonly id: string;
  readonly side: 'left' | 'right';
  readonly wallPos: readonly [number, number, number];
  readonly flamePos: readonly [number, number, number];
}

export interface BrazierSpec {
  readonly id: string;
  readonly basePos: readonly [number, number, number];
  readonly flamePos: readonly [number, number, number];
}

export const PILLARS_AREA_ID = '4';
export const PILLARS_UNIT = 'pillars';
export const PILLARS_DEFAULT_SEED = 404;

/** Exact Area 4 room bounds from world/layout.json. */
export const PILLARS_BOUNDS = {
  min: [-5.0, -3.5, -53.0] as const,
  max: [5.0, 5.5, -28.0] as const,
  floorLevel: -3.5,
  ceilingLevel: 5.5,
  width: 10.0, // x-span: [-5.0, 5.0]
  height: 9.0, // y-span: [-3.5, 5.5]
  length: 25.0, // z-span: [-53.0, -28.0]
  centerX: 0.0,
  centerY: 1.0,
  centerZ: -40.5,
} as const;

/** Render budgets from config/showcase.json (budgets.rough) plus unit-level targets. */
export const PILLARS_BUDGET = {
  maxTriangles: 200_000,
  unitMaxTriangles: 35_000,
  maxDrawCalls: 100,
  unitMaxDrawCalls: 35,
  maxTextureMb: 256,
  unitMaxTextureMb: 32,
} as const;

/** Tier LOD and texture resolution settings (never alters layout or object positions). */
export const PILLARS_TIER_CONFIG: Record<PillarsTier, PillarsTierConfig> = {
  rough: {
    textureSize: 256,
    columnRadialSegments: 16,
    mirrorRadialSegments: 12,
    flameCountPerSide: 18,
    dustMoteCount: 64,
    debrisCount: 44,
  },
  preview: {
    textureSize: 256,
    columnRadialSegments: 20,
    mirrorRadialSegments: 16,
    flameCountPerSide: 22,
    dustMoteCount: 84,
    debrisCount: 56,
  },
  film: {
    textureSize: 512,
    columnRadialSegments: 24,
    mirrorRadialSegments: 20,
    flameCountPerSide: 26,
    dustMoteCount: 108,
    debrisCount: 68,
  },
};

/** Exact openings / doors from world/layout.json Area 4. */
export const PILLARS_OPENINGS = {
  rampEntry: {
    name: 'Foot of the ramp into the hall',
    centre: [0.0, -1.4, -28.0] as const,
    width: 4.5,
    height: 4.2,
    leadsTo: '3',
  },
  treasuryDoor: {
    name: 'Treasury door',
    centre: [5.3, -2.5, -39.75] as const,
    width: 1.2,
    height: 2.0,
    leadsTo: '4a',
  },
  farDoor: {
    name: 'Far door of the hall',
    centre: [0.0, -1.05, -53.0] as const,
    width: 2.8,
    height: 4.9,
    leadsTo: '5',
  },
  roofHole: {
    name: 'Hole in the roof',
    centre: [0.0, 5.65, -40.0] as const,
    size: [1.5, 0.4, 1.5] as const,
  },
} as const;

/** Far door sliding leaves and gold sun seal geometry from world/layout.json Area 4. */
export const PILLARS_FAR_DOOR = {
  frameJambLeft: { centre: [-1.7, -0.5, -52.9] as const, size: [0.6, 6.0, 0.2] as const },
  frameJambRight: { centre: [1.7, -0.5, -52.9] as const, size: [0.6, 6.0, 0.2] as const },
  frameLintel: { centre: [0.0, 1.95, -52.9] as const, size: [2.8, 1.1, 0.2] as const },
  leafLeftCentre: [-0.7, -1.05, -53.125] as const,
  leafRightCentre: [0.7, -1.05, -53.125] as const,
  leafSize: [1.4, 4.9, 0.25] as const,
  slideDistanceM: 1.4,
  sealCentre: [0.0, -1.65, -52.96] as const, // 1.85 m above floor (-3.5)
  sealDiameter: 1.85,
} as const;

/** 8 monumental gilded columns (4 per side at x = ±3.9, z = -31.5 .. -48.0, spacing 5.5 m). */
export const PILLARS_COLUMNS: readonly ColumnSpec[] = (() => {
  const zPositions = [-31.5, -37.0, -42.5, -48.0];
  const list: ColumnSpec[] = [];
  for (const side of ['left', 'right'] as const) {
    const x = side === 'left' ? -3.9 : 3.9;
    for (let i = 0; i < zPositions.length; i++) {
      list.push({
        id: `column_${side}_${i + 1}`,
        side,
        index: i + 1,
        x,
        z: zPositions[i],
        plinthRadius: 1.1,
        plinthHeight: 0.5,
        shaftRadius: 0.9,
        shaftHeight: 8.5,
        plinthCentreY: -3.25,
        shaftCentreY: 1.25,
      });
    }
  }
  return list;
})();

/** Twin oil troughs along both sides of the aisle (with 1.4 m walkway gap on the right for Treasury door). */
export const PILLARS_OIL_TROUGHS: readonly OilTroughSpec[] = [
  {
    id: 'oil_trough_left',
    side: 'left',
    centre: [-2.55, -3.15, -40.5],
    size: [0.6, 0.7, 23.0],
  },
  {
    id: 'oil_trough_right_near',
    side: 'right',
    centre: [2.55, -3.15, -34.025],
    size: [0.6, 0.7, 10.05],
  },
  {
    id: 'oil_trough_right_far',
    side: 'right',
    centre: [2.55, -3.15, -46.225],
    size: [0.6, 0.7, 11.55],
  },
];

/** 4 bronze mirrors on turned stands from world/layout.json Area 4. */
export const PILLARS_MIRRORS: readonly MirrorSpec[] = [
  {
    id: 'mirror_near_right',
    label: 'Bronze mirror on a stand, near right (sun shaft target)',
    centre: [2.0, -2.7, -32.337],
    size: [0.6, 1.6, 0.3],
    initialYawDeg: -130,
    mirrorScale: 1.0,
  },
  {
    id: 'mirror_left',
    label: 'Bronze mirror on a stand, left',
    centre: [-1.867, -2.7, -37.996],
    size: [0.6, 1.6, 0.3],
    initialYawDeg: 45,
    mirrorScale: 0.96,
  },
  {
    id: 'mirror_far_right',
    label: 'Bronze mirror on a stand, far right',
    centre: [2.0, -2.7, -38.382],
    size: [0.6, 1.6, 0.3],
    initialYawDeg: -145,
    mirrorScale: 0.92,
  },
  {
    id: 'mirror_small_far',
    label: 'Bronze mirror on a stand, small, far',
    centre: [2.0, -2.7, -44.993],
    size: [0.6, 1.6, 0.3],
    initialYawDeg: -158,
    mirrorScale: 0.82,
  },
];

/**
 * The drawn path of the sunlight: from the roof hole to the big near-right mirror, then mirror to mirror, then onto
 * the gold sun seal of the far door. `heads[i]` is where the beam meets mirror i of PILLARS_MIRRORS.
 */
export const PILLARS_MIRROR_BEAM = {
  heads: [
    [2.0, -2.05, -32.337],
    [-1.867, -2.07, -37.996],
    [2.0, -2.09, -38.382],
    [2.0, -2.14, -44.993],
  ],
  sealHit: [0.0, -1.65, -52.92],
} as const;

/**
 * The yaw (radians, about the stand) at which mirror `index` throws the drawn beam on: its plate faces half way
 * between the light coming in and the light going out (the plate's face is the pivot's +z). Yaw only: the stands do
 * not tilt, so the up-and-down part of the bounce (22 degrees at the first mirror, 15 at the last) is not drawn.
 */
export function pillarsMirrorAlignedYaw(index: number): number {
  const pts: ReadonlyArray<readonly [number, number, number]> = [
    PILLARS_LIGHTING.roofShaft.origin, ...PILLARS_MIRROR_BEAM.heads, PILLARS_MIRROR_BEAM.sealHit,
  ];
  const a = pts[index]!, b = pts[index + 1]!, c = pts[index + 2]!;
  const unit = (v: readonly [number, number, number], w: readonly [number, number, number]): [number, number, number] => {
    const d: [number, number, number] = [w[0] - v[0], w[1] - v[1], w[2] - v[2]];
    const len = Math.hypot(d[0], d[1], d[2]);
    return [d[0] / len, d[1] / len, d[2] / len];
  };
  const din = unit(a, b), dout = unit(b, c);
  return Math.atan2(dout[0] - din[0], dout[2] - din[2]);
}

/**
 * How many legs of the mirror beam are lit: leg k leaves mirror k, and is lit when mirrors 0 to k are all turned
 * (the sun shaft always lands on mirror 0). 4 legs lit is the beam on the seal. Walk state table line 141: "Sun beam
 * jumps mirror to mirror onto seal".
 */
export function pillarsBeamLegs(mirrorsAligned: readonly boolean[]): number {
  let legs = 0;
  while (legs < PILLARS_MIRROR_BEAM.heads.length && mirrorsAligned[legs] === true) legs += 1;
  return legs;
}

/** Wall sconces mounted between columns on the left and right sandstone walls. */
export const PILLARS_SCONCES: readonly SconceSpec[] = [
  {
    id: 'sconce_left_near',
    side: 'left',
    wallPos: [-4.95, -0.9, -34.25],
    flamePos: [-4.68, -0.52, -34.25],
  },
  {
    id: 'sconce_left_far',
    side: 'left',
    wallPos: [-4.95, -0.9, -45.25],
    flamePos: [-4.68, -0.52, -45.25],
  },
  {
    id: 'sconce_right_near',
    side: 'right',
    wallPos: [4.95, -0.9, -34.25],
    flamePos: [4.68, -0.52, -34.25],
  },
  {
    id: 'sconce_right_far',
    side: 'right',
    wallPos: [4.95, -0.9, -45.25],
    flamePos: [4.68, -0.52, -45.25],
  },
];

/** Two ceremonial bronze braziers flanking the sealed far door. */
export const PILLARS_BRAZIERS: readonly BrazierSpec[] = [
  {
    id: 'brazier_far_left',
    basePos: [-2.15, -3.5, -51.6],
    flamePos: [-2.15, -2.28, -51.6],
  },
  {
    id: 'brazier_far_right',
    basePos: [2.15, -3.5, -51.6],
    flamePos: [2.15, -2.28, -51.6],
  },
];

/** Lighting parameters matching config/look.json (`openings` and `fires.kinds.oilTrough`). */
export const PILLARS_LIGHTING = {
  roofShaft: {
    origin: [0.0, 5.45, -40.0] as const,
    target: [2.0, -2.32, -32.337] as const,
    dayColor: 0xfff0d6,
    dayIntensity: 8.5,
    nightColor: 0x9eb8de,
    nightIntensity: 0.42,
    distance: 30.0,
    decay: 1.15,
  },
  troughFireLights: [
    { id: 'trough_light_left_near', pos: [-2.55, -2.35, -34.5] as const },
    { id: 'trough_light_left_far', pos: PILLARS_BRAZIERS[0].flamePos },
    { id: 'trough_light_right_near', pos: [2.55, -2.35, -34.0] as const },
    { id: 'trough_light_right_far', pos: PILLARS_BRAZIERS[1].flamePos },
  ],
  troughLightColor: 0xffa042,
  troughBaseIntensity: 10.8,
  troughDistance: 30.0,
  troughDecay: 1.22,
  primaryFlickerHz: 6.2,
  secondaryFlickerHz: 11.7,
  flickerAmplitude: 0.14,
} as const;

/**
 * The trough fire race. kit/02-SUBJECT.md line 94: "Fire races round the whole room from the point of lighting";
 * world/layout.json area 4: "Touch the torch to the left oil trough ...; fire runs round the hall 6 s."
 * The walker lights the entry end of the left trough (live press at [-1.9, -29.6]). Builder's choice, logged: the
 * fire runs down the left trough to the far door, crosses by the two far bowls, and runs back up the right trough
 * (over the 1.4 m treasury gap) to the entry, at one even speed. The numbers are the drawn flame rows of geometry.ts.
 */
export const PILLARS_FIRE_RACE = {
  /** Left trough flames, entry end to far end (z). */
  leftStartZ: -29.4,
  leftEndZ: -51.6,
  /** Across the far end between the two troughs' centre lines (x -2.55 to 2.55). */
  crossM: 5.1,
  /** Right trough flames, far end back to the entry end (z). */
  rightStartZ: -51.65,
  rightEndZ: -29.3,
  /** Part of the whole run a flame takes to stand up once the fire reaches it. */
  riseShare: 0.04,
} as const;

const PILLARS_FIRE_RACE_LEFT_M = PILLARS_FIRE_RACE.leftStartZ - PILLARS_FIRE_RACE.leftEndZ;
const PILLARS_FIRE_RACE_RIGHT_M = PILLARS_FIRE_RACE.rightEndZ - PILLARS_FIRE_RACE.rightStartZ;
/** Length of the whole run in metres (22.2 + 5.1 + 22.35). */
export const PILLARS_FIRE_RACE_LENGTH_M =
  PILLARS_FIRE_RACE_LEFT_M + PILLARS_FIRE_RACE.crossM + PILLARS_FIRE_RACE_RIGHT_M;

/** How far along the fire's run (0 at the point of lighting, 1 at its end) the place [x, z] of the hall lies. */
export function pillarsFireRaceAlong(x: number, z: number): number {
  const clamp = (v: number, hi: number): number => Math.min(hi, Math.max(0, v));
  const metres = x < 0
    ? clamp(PILLARS_FIRE_RACE.leftStartZ - z, PILLARS_FIRE_RACE_LEFT_M)
    : PILLARS_FIRE_RACE_LEFT_M + PILLARS_FIRE_RACE.crossM + clamp(z - PILLARS_FIRE_RACE.rightStartZ, PILLARS_FIRE_RACE_RIGHT_M);
  return metres / PILLARS_FIRE_RACE_LENGTH_M;
}

/**
 * How high the fire stands (0 none, 1 full) at a place `along` the run when the race's progress
 * (`pillarsOilFireProgress`, 0 to 1 over 6 s) is `progress`. Nothing burns at progress 0; all burns at progress 1.
 */
export function pillarsFireRaceBurn(progress: number, along: number): number {
  const rise = PILLARS_FIRE_RACE.riseShare;
  const p = Math.min(1, Math.max(0, progress));
  return Math.min(1, Math.max(0, (p * (1 + rise) - along) / rise));
}

/** True once the racing fire has come to the place [x, z]. */
export function pillarsFireRaceReached(progress: number, x: number, z: number): boolean {
  return pillarsFireRaceBurn(progress, pillarsFireRaceAlong(x, z)) > 0;
}

/**
 * 4 small scorpions on the hall floor (walk state table, area 4: they scatter away from the walker's light).
 * Builder's choice, logged: each sits on the open aisle floor between the two oil troughs, clear of the four mirror
 * stands and of the centre line, and runs sideways (away from the aisle the walker comes down) to the dark foot of
 * the nearer trough, inside the trough block of world/layout.json, where it is out of sight.
 * The shape is Treasury's SmallCreatureSpec (src/world/treasury/spec.ts) so the same run is used.
 */
export const PILLARS_SMALL_SCORPIONS = [
  { id: 'pillars_small_scorpion_1', kind: 'scorpion', homePos: [-1.45, -3.48, -33.4], hidePos: [-2.5, -3.5, -33.9], headingRad: 0.6, scale: 1.0, scatterDelayS: 0.06, scatterDurationS: 0.95 },
  { id: 'pillars_small_scorpion_2', kind: 'scorpion', homePos: [1.6, -3.48, -35.6], hidePos: [2.5, -3.5, -36.3], headingRad: -2.1, scale: 0.92, scatterDelayS: 0.12, scatterDurationS: 0.85 },
  { id: 'pillars_small_scorpion_3', kind: 'scorpion', homePos: [-1.7, -3.48, -42.2], hidePos: [-2.5, -3.5, -41.6], headingRad: 1.9, scale: 1.0, scatterDelayS: 0.05, scatterDurationS: 0.8 },
  { id: 'pillars_small_scorpion_4', kind: 'scorpion', homePos: [1.35, -3.48, -47.4], hidePos: [2.5, -3.5, -48.1], headingRad: -0.8, scale: 0.88, scatterDelayS: 0.15, scatterDurationS: 1.0 },
] as const;
