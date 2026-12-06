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
    flameCountPerSide: 36,
    dustMoteCount: 64,
    debrisCount: 160,
  },
  preview: {
    textureSize: 256,
    columnRadialSegments: 20,
    mirrorRadialSegments: 16,
    flameCountPerSide: 44,
    dustMoteCount: 84,
    debrisCount: 210,
  },
  film: {
    textureSize: 512,
    columnRadialSegments: 24,
    mirrorRadialSegments: 20,
    flameCountPerSide: 54,
    dustMoteCount: 108,
    debrisCount: 260,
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
  sealDiameter: 1.0,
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
    target: [2.0, -2.15, -32.337] as const,
    dayColor: 0xfff0d6,
    dayIntensity: 13.5,
    nightColor: 0x9eb8de,
    nightIntensity: 0.42,
    distance: 28.0,
    decay: 1.2,
  },
  troughFireLights: [
    { id: 'trough_light_left_near', pos: [-2.45, -1.85, -34.2] as const },
    { id: 'trough_light_left_far', pos: [-1.95, -1.35, -50.2] as const },
    { id: 'trough_light_right_near', pos: [2.45, -1.85, -33.8] as const },
    { id: 'trough_light_right_far', pos: [1.95, -1.35, -50.2] as const },
  ],
  troughLightColor: 0xffc278,
  troughBaseIntensity: 8.2,
  troughDistance: 24.0,
  troughDecay: 1.32,
  primaryFlickerHz: 6.2,
  secondaryFlickerHz: 11.7,
  flickerAmplitude: 0.14,
} as const;
