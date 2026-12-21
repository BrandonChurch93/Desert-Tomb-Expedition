// Deterministic layout constants and prop placements for Area 4a (The side room / treasury).
// Every dimension and coordinate matches world/layout.json (Area 4a) and kit/sheets/treasury.md.

export type TreasuryTier = 'rough' | 'preview' | 'film';

export interface TreasuryTierConfig {
  readonly textureSize: number;
  readonly radialSegments: number;
  readonly dustMoteCount: number;
}

export interface ChestSpec {
  readonly id: string;
  readonly centre: readonly [number, number, number];
  readonly size: readonly [number, number, number];
  readonly turnYDeg: number;
  readonly isHeroOpenable: boolean;
  readonly label: string;
}

export interface AmphoraSpec {
  readonly id: string;
  readonly centre: readonly [number, number, number];
  readonly radius: number;
  readonly height: number;
  readonly turnYDeg: number;
  readonly label: string;
}

export interface SmallCreatureSpec {
  readonly id: string;
  readonly kind: 'scorpion' | 'scarab';
  readonly homePos: readonly [number, number, number];
  readonly headingRad: number;
  readonly scale: number;
}

export const TREASURY_AREA_ID = '4a';
export const TREASURY_UNIT = 'treasury';
export const TREASURY_DEFAULT_SEED = 1;

/** Exact Area 4a room bounds from world/layout.json. */
export const TREASURY_BOUNDS = {
  min: [5.6, -3.5, -42.25] as const,
  max: [11.6, -0.9, -37.25] as const,
  floorLevel: -3.5,
  ceilingLevel: -0.9,
  length: 6.0, // x-span: [5.6, 11.6]
  width: 5.0, // z-span: [-42.25, -37.25]
  height: 2.6, // y-span: [-3.5, -0.9]
  centerX: 8.6,
  centerY: -2.2,
  centerZ: -39.75,
} as const;

/** Render budgets from config/showcase.json (budgets.rough) plus unit-level targets. */
export const TREASURY_BUDGET = {
  maxTriangles: 200_000,
  unitMaxTriangles: 35_000,
  maxDrawCalls: 100,
  unitMaxDrawCalls: 35,
  maxTextureMb: 256,
  unitMaxTextureMb: 32,
} as const;

/** Tier LOD and texture resolution settings (never alters layout or object positions). */
export const TREASURY_TIER_CONFIG: Record<TreasuryTier, TreasuryTierConfig> = {
  rough: {
    textureSize: 256,
    radialSegments: 10,
    dustMoteCount: 36,
  },
  preview: {
    textureSize: 256,
    radialSegments: 14,
    dustMoteCount: 54,
  },
  film: {
    textureSize: 512,
    radialSegments: 18,
    dustMoteCount: 72,
  },
};

/** Doorway opening into Area 4 (Hall of Pillars) from world/layout.json. */
export const TREASURY_DOOR = {
  centre: [5.3, -2.5, -39.75] as const,
  width: 1.2,
  height: 2.0,
  leadsTo: '4',
} as const;

/**
 * 7 bronze-banded treasure chests (4 exact layout solids + 3 supporting/back chests per world/inventory.json).
 * The hero top chest at [10.85, -2.825, -39.962] has an animated hinged lid (starts shut per SP8).
 */
export const TREASURY_CHESTS: readonly ChestSpec[] = [
  {
    id: 'chest_lower_left',
    centre: [9.499, -3.275, -40.188],
    size: [0.5, 0.45, 1.0],
    turnYDeg: 0,
    isHeroOpenable: false,
    label: 'Chest, lower left of the stack',
  },
  {
    id: 'chest_lower_right',
    centre: [9.513, -3.275, -39.183],
    size: [0.5, 0.45, 0.8],
    turnYDeg: 0,
    isHeroOpenable: false,
    label: 'Chest, lower right of the stack',
  },
  {
    id: 'chest_hero_top',
    centre: [10.85, -2.825, -39.962],
    size: [0.5, 0.45, 1.0],
    turnYDeg: 0,
    isHeroOpenable: true,
    label: 'Open chest with the gold piece, on top of the stack',
  },
  {
    id: 'chest_back_dark',
    centre: [11.3, -3.275, -39.662],
    size: [0.5, 0.45, 0.9],
    turnYDeg: 0,
    isHeroOpenable: false,
    label: 'Chest at the back, by the black',
  },
  {
    id: 'chest_under_hero',
    centre: [10.85, -3.275, -39.962],
    size: [0.54, 0.45, 1.04],
    turnYDeg: 0,
    isHeroOpenable: false,
    label: 'Chest supporting the hero chest',
  },
  {
    id: 'chest_rear_north',
    centre: [10.65, -3.275, -41.35],
    size: [0.5, 0.45, 0.86],
    turnYDeg: 8,
    isHeroOpenable: false,
    label: 'Chest, rear north corner',
  },
  {
    id: 'chest_rear_south',
    centre: [10.95, -3.275, -38.65],
    size: [0.5, 0.45, 0.82],
    turnYDeg: -6,
    isHeroOpenable: false,
    label: 'Chest, rear south corner',
  },
];

/** 3 large cracked clay amphorae / jars from world/layout.json Area 4a. */
export const TREASURY_AMPHORAE: readonly AmphoraSpec[] = [
  {
    id: 'amphora_fg',
    centre: [8.894, -3.05, -38.575],
    radius: 0.275,
    height: 0.9,
    turnYDeg: 18,
    label: 'Clay jar, right foreground',
  },
  {
    id: 'amphora_mid',
    centre: [9.394, -3.05, -38.025],
    radius: 0.275,
    height: 0.9,
    turnYDeg: -42,
    label: 'Clay jar, right, second',
  },
  {
    id: 'amphora_rear',
    centre: [9.994, -3.05, -37.875],
    radius: 0.275,
    height: 0.9,
    turnYDeg: 64,
    label: 'Clay jar, right, third',
  },
];

/** Toppled gold statue with rayed crown leaning against the carved north wall (world/layout.json). */
export const TREASURY_TOPPLED_STATUE = {
  centre: [9.224, -2.7, -41.9] as const,
  size: [0.5, 1.6, 0.5] as const,
  tiltXDeg: -25,
  tiltZDeg: 0,
} as const;

/** Spoked bronze/gilded wheel leaning on the carved north wall (world/layout.json). */
export const TREASURY_SPOKED_WHEEL = {
  centre: [8.832, -3.0, -41.95] as const,
  diameter: 1.0,
  depth: 0.2,
  spokes: 8,
} as const;

/** Heap of gold bowls, ewers, goblets, jar, bangles, beads, and coins on drifted sand (world/layout.json). */
export const TREASURY_GOLD_HEAP = {
  centre: [7.232, -3.3, -41.35] as const,
  size: [1.6, 0.4, 1.2] as const,
} as const;

/** Offering spot against the south wall holding the bronze sun disc, ceremonial goblets, and scarab relic (clear of walker path and s05 right foreground). */
export const TREASURY_PEDESTAL = {
  baseCentre: [6.85, -3.5, -37.65] as const,
  width: 0.65,
  height: 0.0,
  depth: 0.65,
  sunDiscDiameter: 0.38,
} as const;

/** Warm flickering wall sconce & iron torch holder inside the doorway (matches src/hands/tools.ts holder_treasury_entry). */
export const TREASURY_SCONCE = {
  bracketPos: [5.95, -2.1, -38.6] as const,
  flamePos: [6.02, -1.72, -38.6] as const,
  // R13 isolated local physical falloff (no dynamic shadows, no extra lamp, no exposure shift)
  // Warm pale ivory-amber torchlight so grey-taupe carved stone stays cool grey-taupe while gold gleams.
  lightColor: 0xffddb8,
  baseIntensity: 6.4,
  distance: 5.65,
  decay: 2.35,
  primaryFlickerHz: 6.2,
  secondaryFlickerHz: 11.7,
  flickerAmplitude: 0.14,
} as const;

/** 3 small scorpions (per S05/inventory) and 5 dark shining scarabs (Point 17). */
export const TREASURY_SMALL_CREATURES: readonly SmallCreatureSpec[] = [
  { id: 'small_scorpion_floor_1', kind: 'scorpion', homePos: [8.25, -3.48, -40.55], headingRad: 0.9, scale: 1.0 },
  { id: 'small_scorpion_floor_2', kind: 'scorpion', homePos: [8.65, -3.48, -39.35], headingRad: -1.4, scale: 0.92 },
  { id: 'small_scorpion_chest', kind: 'scorpion', homePos: [9.48, -3.04, -40.05], headingRad: 2.2, scale: 0.88 },
  { id: 'scarab_1', kind: 'scarab', homePos: [9.15, -3.49, -40.45], headingRad: 0.4, scale: 1.0 },
  { id: 'scarab_2', kind: 'scarab', homePos: [9.22, -3.49, -39.62], headingRad: 1.8, scale: 0.9 },
  { id: 'scarab_3', kind: 'scarab', homePos: [7.92, -3.49, -41.78], headingRad: -0.7, scale: 1.05 },
  { id: 'scarab_4', kind: 'scarab', homePos: [10.18, -3.49, -40.95], headingRad: 2.6, scale: 0.95 },
  { id: 'scarab_5', kind: 'scarab', homePos: [8.48, -3.49, -38.42], headingRad: -2.1, scale: 0.85 },
];
