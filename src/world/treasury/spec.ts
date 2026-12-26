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
  readonly hidePos: readonly [number, number, number];
  readonly headingRad: number;
  readonly scale: number;
  readonly scatterDelayS: number;
  readonly scatterDurationS: number;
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

/**
 * West-approach touch pad (0.34 m) on the hero chest's west rim (Ruling 538rh).
 * A walker approaching straight east from the doorway stops at x=9.049 against chest_lower_left;
 * widening the chest's own touch box west from x=10.60 to x=10.26 brings a 0.882 m human arm
 * from 0.919 m to 0.329 m (<= 0.46 m held-tool touch and <= 0.60 m hand reach) without raising
 * game-wide reach or moving the visual chest.
 */
export const TREASURY_CHEST_WEST_TOUCH_PAD_M = 0.34;

const HERO_CHEST_SPEC = TREASURY_CHESTS.find((c) => c.isHeroOpenable)!;

export const TREASURY_CHEST_TOUCH_BOX = {
  min: [
    HERO_CHEST_SPEC.centre[0] - HERO_CHEST_SPEC.size[0] * 0.5 - TREASURY_CHEST_WEST_TOUCH_PAD_M,
    HERO_CHEST_SPEC.centre[1] - HERO_CHEST_SPEC.size[1] * 0.5,
    HERO_CHEST_SPEC.centre[2] - HERO_CHEST_SPEC.size[2] * 0.5,
  ] as const,
  max: [
    HERO_CHEST_SPEC.centre[0] + HERO_CHEST_SPEC.size[0] * 0.5,
    HERO_CHEST_SPEC.centre[1] + HERO_CHEST_SPEC.size[1] * 0.5,
    HERO_CHEST_SPEC.centre[2] + HERO_CHEST_SPEC.size[2] * 0.5,
  ] as const,
} as const;

/** 3D distance in metres from a hand point to the hero chest's touch box (Ruling 538rh). */
export function treasuryChestTouchDistanceM(at: readonly [number, number, number]): number {
  const dx = Math.max(TREASURY_CHEST_TOUCH_BOX.min[0] - at[0], 0, at[0] - TREASURY_CHEST_TOUCH_BOX.max[0]);
  const dy = Math.max(TREASURY_CHEST_TOUCH_BOX.min[1] - at[1], 0, at[1] - TREASURY_CHEST_TOUCH_BOX.max[1]);
  const dz = Math.max(TREASURY_CHEST_TOUCH_BOX.min[2] - at[2], 0, at[2] - TREASURY_CHEST_TOUCH_BOX.max[2]);
  return Math.hypot(dx, dy, dz);
}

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
  // Deep dark-vault chiaroscuro: tight warm amber torch pool so near offerings & chest glow while rear vault falls into shadow.
  lightColor: 0xffcfa0,
  baseIntensity: 10.5,
  distance: 5.85,
  decay: 2.15,
  primaryFlickerHz: 6.2,
  secondaryFlickerHz: 11.7,
  flickerAmplitude: 0.14,
} as const;

/** 3 small scorpions (per S05/inventory) and 5 dark shining scarabs (Point 17). */
export const TREASURY_SMALL_CREATURES: readonly SmallCreatureSpec[] = [
  {
    id: 'small_scorpion_floor_1',
    kind: 'scorpion',
    homePos: [8.25, -3.48, -40.55],
    hidePos: [8.75, -3.5, -42.1],
    headingRad: 0.9,
    scale: 1.0,
    scatterDelayS: 0.08,
    scatterDurationS: 1.2,
  },
  {
    id: 'small_scorpion_floor_2',
    kind: 'scorpion',
    homePos: [8.65, -3.48, -39.35],
    hidePos: [9.55, -3.5, -38.8],
    headingRad: -1.4,
    scale: 0.92,
    scatterDelayS: 0.16,
    scatterDurationS: 1.35,
  },
  {
    id: 'small_scorpion_chest',
    kind: 'scorpion',
    homePos: [9.48, -3.04, -40.05],
    hidePos: [9.95, -3.5, -40.55],
    headingRad: 2.2,
    scale: 0.88,
    scatterDelayS: 0.05,
    scatterDurationS: 1.15,
  },
  {
    id: 'scarab_1',
    kind: 'scarab',
    homePos: [9.15, -3.49, -40.45],
    hidePos: [9.65, -3.5, -40.45],
    headingRad: 0.4,
    scale: 1.0,
    scatterDelayS: 0.1,
    scatterDurationS: 0.9,
  },
  {
    id: 'scarab_2',
    kind: 'scarab',
    homePos: [9.22, -3.49, -39.62],
    hidePos: [9.72, -3.5, -39.35],
    headingRad: 1.8,
    scale: 0.9,
    scatterDelayS: 0.18,
    scatterDurationS: 0.95,
  },
  {
    id: 'scarab_3',
    kind: 'scarab',
    homePos: [7.92, -3.49, -41.78],
    hidePos: [7.95, -3.5, -42.18],
    headingRad: -0.7,
    scale: 1.05,
    scatterDelayS: 0.06,
    scatterDurationS: 0.85,
  },
  {
    id: 'scarab_4',
    kind: 'scarab',
    homePos: [10.18, -3.49, -40.95],
    hidePos: [10.65, -3.5, -41.35],
    headingRad: 2.6,
    scale: 0.95,
    scatterDelayS: 0.24,
    scatterDurationS: 1.05,
  },
  {
    id: 'scarab_5',
    kind: 'scarab',
    homePos: [8.48, -3.49, -38.42],
    hidePos: [8.85, -3.5, -37.35],
    headingRad: -2.1,
    scale: 0.85,
    scatterDelayS: 0.14,
    scatterDurationS: 1.1,
  },
];

export interface SmallCreaturePose {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
}

/**
 * Deterministic pose for a small treasury scorpion or scarab.
 * - Before light/chest scatter (`scatterStartTime === null`): subtle in-place idle twitch at `homePos`.
 * - Once scattered (`scatterStartTime !== null`): scurries away from the west doorway / light toward
 *   wall cracks and under chests (`hidePos`), staying inside `TREASURY_BOUNDS` and never running onto the walker.
 */
export function computeSmallCreaturePose(
  spec: SmallCreatureSpec,
  index: number,
  t: number,
  scatterStartTime: number | null,
): SmallCreaturePose {
  const floorY = TREASURY_BOUNDS.floorLevel;
  const baseY = spec.homePos[1] < -3.4 ? floorY : spec.homePos[1];

  if (scatterStartTime === null) {
    if (spec.kind === 'scorpion') {
      const twitch = Math.sin(t * (1.8 + index * 0.4) + index * 2.1) * 0.04;
      const yaw = spec.headingRad + Math.sin(t * 0.9 + index * 1.7) * 0.14;
      return {
        x: spec.homePos[0] + twitch * 0.4,
        y: baseY,
        z: spec.homePos[2] + twitch * 0.3,
        yaw,
      };
    }
    const skitter = Math.sin(t * (2.6 + index * 0.35) + index * 1.5) * 0.035;
    const yaw = spec.headingRad + Math.cos(t * 1.4 + index) * 0.18;
    return {
      x: spec.homePos[0] + Math.cos(spec.headingRad) * skitter,
      y: floorY,
      z: spec.homePos[2] + Math.sin(spec.headingRad) * skitter,
      yaw,
    };
  }

  const elapsed = Math.max(0, t - scatterStartTime - spec.scatterDelayS);
  const u = Math.min(1, elapsed / spec.scatterDurationS);
  const ease = 1 - Math.pow(1 - u, 3);
  const x = spec.homePos[0] + (spec.hidePos[0] - spec.homePos[0]) * ease;
  const z = spec.homePos[2] + (spec.hidePos[2] - spec.homePos[2]) * ease;

  let y: number = floorY;
  if (baseY > -3.4) {
    if (u < 0.45) {
      y = baseY;
    } else if (u < 0.72) {
      const dropT = (u - 0.45) / 0.27;
      y = baseY + (floorY - baseY) * dropT * dropT;
    } else {
      y = floorY;
    }
  }

  const travelYaw = Math.atan2(spec.hidePos[2] - spec.homePos[2], spec.hidePos[0] - spec.homePos[0]);
  const turnBlend = Math.min(1, u / 0.2);
  let deltaYaw = travelYaw - spec.headingRad;
  while (deltaYaw > Math.PI) deltaYaw -= Math.PI * 2;
  while (deltaYaw < -Math.PI) deltaYaw += Math.PI * 2;
  const wiggle = u > 0 && u < 1 ? Math.sin(t * 18 + index * 2.3) * 0.16 * (1 - u) : 0;
  const yaw = spec.headingRad + deltaYaw * turnBlend + wiggle;

  return { x, y, z, yaw };
}
