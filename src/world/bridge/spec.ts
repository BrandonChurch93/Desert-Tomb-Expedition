// Phase 4 specification for Area 5 (The blade bridge / Chasm & Pendulum Bridge).
// All coordinates, bounds, and dimensions come from world/layout.json (Area 5) and config/look.json.

import { BLADE_OMEGA_RAD_S, BLADE_PHASES_RAD } from '../../scenes/mechanisms';

export type BridgeTier = 'rough' | 'preview' | 'film';

export interface BridgeTierConfig {
  readonly textureSize: number;
  readonly radialSegments: number;
  readonly chainLinkSegments: number;
  readonly dustMoteCount: number;
  readonly bladeCurveSegments: number;
}

export interface BridgeBudgetStats {
  readonly triangles: number;
  readonly drawCalls: number;
  readonly textureBytes: number;
  readonly textureMb: number;
  readonly lights: number;
  readonly meshes: number;
}

export interface PendulumBladeSpec {
  readonly id: string;
  readonly index: number;
  readonly z: number;
  readonly pivotY: number;
  readonly chainLength: number;
  readonly restCentreY: number;
  readonly width: number;
  readonly depth: number;
  readonly thickness: number;
  readonly maxLateralSwing: number;
  readonly maxAngleRad: number;
  readonly angularFreqRadPerSec: number;
  readonly phaseOffsetRad: number;
}

export interface BridgePlankSpec {
  readonly index: number;
  readonly id: string;
  readonly width: number;
  readonly thickness: number;
  readonly length: number;
  /** Local Z offset relative to the far-ledge hinge at z = -63.5 (positive toward near ledge). */
  readonly localZ: number;
  /** World Z centre when bridge is deployed level. */
  readonly worldZ: number;
}

export interface BridgeFireSpec {
  readonly id: string;
  readonly name: string;
  readonly kind: 'oilBasin' | 'oilGutter' | 'fireBowl' | 'wallTorch';
  readonly firePoint: readonly [number, number, number];
  readonly color: number;
  readonly intensity: number;
  readonly distance: number;
  readonly decay: number;
  readonly flameScale: number;
  readonly createsPointLight: boolean;
}

export const BRIDGE_AREA_ID = '5';
export const BRIDGE_UNIT = 'bridge';
export const BRIDGE_DEFAULT_SEED = 505;

export const BRIDGE_BOUNDS = {
  min: [-2.75, -15.5, -65.0] as const,
  max: [2.75, 4.5, -54.0] as const,
  floorLevel: -3.5,
  shaftFloorLevel: -15.5,
  ceilingLevel: 4.5,
  chamberWidth: 5.5,
  chamberLength: 11.0,
  chamberHeight: 8.0,
  shaftDepth: 12.0,
  shaftSpanZ: 7.5,
} as const;

export const BRIDGE_BUDGET = {
  maxTriangles: 35_000,
  maxDrawCalls: 35,
  maxTextureMb: 32,
} as const;

export function getBridgeTierConfig(tier: BridgeTier): BridgeTierConfig {
  switch (tier) {
    case 'film':
      return {
        textureSize: 512,
        radialSegments: 20,
        chainLinkSegments: 16,
        dustMoteCount: 96,
        bladeCurveSegments: 18,
      };
    case 'preview':
      return {
        textureSize: 256,
        radialSegments: 14,
        chainLinkSegments: 12,
        dustMoteCount: 64,
        bladeCurveSegments: 14,
      };
    case 'rough':
    default:
      return {
        textureSize: 256,
        radialSegments: 10,
        chainLinkSegments: 9,
        dustMoteCount: 48,
        bladeCurveSegments: 10,
      };
  }
}

export const BRIDGE_SOLIDS = {
  nearLedge: { centre: [0, -9.5, -55.0] as const, size: [5.5, 12.0, 2.0] as const },
  farLedge: { centre: [0, -9.5, -64.25] as const, size: [5.5, 12.0, 1.5] as const },
  shaftFloor: { centre: [0, -15.65, -59.75] as const, size: [5.5, 0.3, 7.5] as const },
  ceiling: { centre: [0, 4.65, -59.5] as const, size: [5.5, 0.3, 11.0] as const },
  leftWall: { centre: [-3.0, -5.5, -59.5] as const, size: [0.5, 20.0, 11.0] as const },
  rightWall: { centre: [3.0, -5.5, -59.5] as const, size: [0.5, 20.0, 11.0] as const },
  farWallLeft: { centre: [-1.675, 0.5, -65.5] as const, size: [2.15, 8.0, 1.0] as const },
  farWallOver: { centre: [0, 1.6, -65.5] as const, size: [1.2, 5.8, 1.0] as const },
  farWallRight: { centre: [1.675, 0.5, -65.5] as const, size: [2.15, 8.0, 1.0] as const },
  farDoorSurroundLeft: { centre: [-0.8, -2.2, -64.96] as const, size: [0.4, 2.6, 0.08] as const },
  farDoorSurroundRight: { centre: [0.8, -2.2, -64.96] as const, size: [0.4, 2.6, 0.08] as const },
  farDoorSurroundTop: { centre: [0, -1.1, -64.96] as const, size: [1.2, 0.4, 0.08] as const },
  sunDisc: { centre: [0, -0.1, -64.95] as const, size: [1.1, 1.1, 0.1] as const },
  leftPillar: { centre: [-1.6, 0.5, -64.5] as const, size: [0.85, 8.0, 0.85] as const },
  rightPillar: { centre: [1.6, 0.5, -64.5] as const, size: [0.85, 8.0, 0.85] as const },
  leftFireBowl: { centre: [-2.1, -3.2, -64.2] as const, size: [1.0, 0.6, 1.0] as const },
  rightFireBowl: { centre: [2.1, -3.2, -64.2] as const, size: [1.0, 0.6, 1.0] as const },
  oilBasin: { centre: [-2.3, -3.3, -55.2] as const, size: [0.5, 0.4, 0.5] as const },
  oilGutter: { centre: [-2.65, -3.6, -59.5] as const, size: [0.2, 0.2, 11.0] as const },
  farOilChannel: { centre: [-0.225, -3.49, -64.825] as const, size: [4.65, 0.02, 0.15] as const },
  pullChain: { centre: [2.2, -2.0, -55.6] as const, size: [0.1, 3.0, 0.1] as const },
} as const;

export const BRIDGE_DECK_SPEC = {
  width: 1.6,
  pavingWidth: 1.12,
  shoulderWidth: 0.24,
  thickness: 0.4,
  totalLength: 7.5,
  plankCount: 5,
  /** Hinge sits at the far ledge lip (z = -63.5, y = -3.7 centre of 0.4m thick slab). */
  hingePos: [0, -3.7, -63.5] as const,
  /** Deployed world centre matches world/layout.json Area 5 shown.centre. */
  deployedCentre: [0, -3.7, -59.75] as const,
} as const;

export const BRIDGE_PLANKS: readonly BridgePlankSpec[] = Array.from(
  { length: BRIDGE_DECK_SPEC.plankCount },
  (_, index) => {
    const length = BRIDGE_DECK_SPEC.totalLength / BRIDGE_DECK_SPEC.plankCount; // 1.5 m
    // index 0 is nearest to near ledge (z = -56.75), index 4 is nearest to far ledge (z = -62.75)
    const worldZ = -56.0 - (index + 0.5) * length;
    const localZ = worldZ - BRIDGE_DECK_SPEC.hingePos[2]; // positive toward +z
    return {
      index,
      id: `bridge_deck_plank_${index}`,
      width: BRIDGE_DECK_SPEC.width,
      thickness: BRIDGE_DECK_SPEC.thickness,
      length,
      localZ,
      worldZ,
    };
  },
);

// Ruling 538pm item 4: each drawn blade swings at the speed and phase of the blade that sets the walker back
// (`stepMechanisms`, `bladeAnglesRad`), so the blade a player sees crosses the bridge's middle on the tick the acting
// blade does. The drawn swing stays the layout's: 1.75 m to each side on chains 7.45 m long.
const BLADE_CHAIN_LENGTH = 7.45;
const BLADE_MAX_SWING = 1.75;
const BLADE_MAX_ANGLE_RAD = Math.asin(BLADE_MAX_SWING / BLADE_CHAIN_LENGTH); // ~0.2371 rad (~13.59 deg)

export const BRIDGE_BLADES: readonly PendulumBladeSpec[] = [
  {
    id: 'bridge_pendulum_0',
    index: 0,
    z: -57.4,
    pivotY: 4.5,
    chainLength: BLADE_CHAIN_LENGTH,
    restCentreY: -2.95,
    width: 1.5,
    depth: 0.7,
    thickness: 0.08,
    maxLateralSwing: BLADE_MAX_SWING,
    maxAngleRad: BLADE_MAX_ANGLE_RAD,
    angularFreqRadPerSec: BLADE_OMEGA_RAD_S,
    phaseOffsetRad: BLADE_PHASES_RAD[0],
  },
  {
    id: 'bridge_pendulum_1',
    index: 1,
    z: -58.9,
    pivotY: 4.5,
    chainLength: BLADE_CHAIN_LENGTH,
    restCentreY: -2.95,
    width: 1.5,
    depth: 0.7,
    thickness: 0.08,
    maxLateralSwing: BLADE_MAX_SWING,
    maxAngleRad: BLADE_MAX_ANGLE_RAD,
    angularFreqRadPerSec: BLADE_OMEGA_RAD_S,
    phaseOffsetRad: BLADE_PHASES_RAD[1],
  },
  {
    id: 'bridge_pendulum_2',
    index: 2,
    z: -60.4,
    pivotY: 4.5,
    chainLength: BLADE_CHAIN_LENGTH,
    restCentreY: -2.95,
    width: 1.5,
    depth: 0.7,
    thickness: 0.08,
    maxLateralSwing: BLADE_MAX_SWING,
    maxAngleRad: BLADE_MAX_ANGLE_RAD,
    angularFreqRadPerSec: BLADE_OMEGA_RAD_S,
    phaseOffsetRad: BLADE_PHASES_RAD[2],
  },
  {
    id: 'bridge_pendulum_3',
    index: 3,
    z: -61.9,
    pivotY: 4.5,
    chainLength: BLADE_CHAIN_LENGTH,
    restCentreY: -2.95,
    width: 1.5,
    depth: 0.7,
    thickness: 0.08,
    maxLateralSwing: BLADE_MAX_SWING,
    maxAngleRad: BLADE_MAX_ANGLE_RAD,
    angularFreqRadPerSec: BLADE_OMEGA_RAD_S,
    phaseOffsetRad: BLADE_PHASES_RAD[3],
  },
] as const;

export const BRIDGE_WALL_TORCH_POSITIONS: readonly (readonly [number, number, number])[] = [] as const;

export const BRIDGE_FIRES: readonly BridgeFireSpec[] = [
  {
    id: 'oil_basin_near',
    name: 'Oil basin on the near ledge',
    kind: 'oilBasin',
    firePoint: [-2.3, -3.08, -55.2],
    color: 0xffba70,
    intensity: 4.4,
    distance: 10.5,
    decay: 1.72,
    flameScale: 0.56,
    createsPointLight: true,
  },
  {
    id: 'oil_gutter_left',
    name: 'Oil gutter along the left wall',
    kind: 'oilGutter',
    firePoint: [-2.56, -3.45, -59.75],
    color: 0xffcca0,
    intensity: 2.6,
    distance: 8.0,
    decay: 1.95,
    flameScale: 0.34,
    createsPointLight: true,
  },
  {
    id: 'fire_bowl_left',
    name: 'Fire bowl, left, far ledge',
    kind: 'fireBowl',
    firePoint: [-2.1, -2.90, -64.2],
    color: 0xffa44a,
    intensity: 16.5,
    distance: 18.0,
    decay: 1.46,
    flameScale: 1.65,
    createsPointLight: true,
  },
  {
    id: 'fire_bowl_right',
    name: 'Fire bowl, right, far ledge',
    kind: 'fireBowl',
    firePoint: [2.1, -2.90, -64.2],
    color: 0xffa44a,
    intensity: 16.5,
    distance: 18.0,
    decay: 1.46,
    flameScale: 1.65,
    createsPointLight: true,
  },
];

/**
 * Fitted S06 camera (`bridge.fit`), computed from Area 5 layout bounds (`world/layout.json`):
 * stands inside the near doorway reveal (z = -52.95) with 43 deg vfov so the near door posts
 * stay thin (~5% each side), the near ledge is visible at the bottom, ceiling beams stay above
 * frame, and both far pillars, fire bowls, and the sun-crowned doorway match S06's framing.
 */
export const BRIDGE_FIT_CAMERA = {
  p: [0.0, -1.74, -52.42] as readonly [number, number, number],
  lookAt: [0.0, -2.92, -62.5] as readonly [number, number, number],
  vfovDeg: 47.0,
} as const;

/**
 * How far along the fire's 4 s run (0 at the basin, 1 at the far bowls) the gutter's one drawn flame stands:
 * basin z -55.2, flame z -59.75, far bowls z -64.2.
 */
export const BRIDGE_GUTTER_FLAME_AT = (59.75 - 55.2) / (64.2 - 55.2);

/**
 * The lit flags the bridge unit draws, one per fire of BRIDGE_FIRES, from the game state: the basin at once, the
 * gutter's flame when the running fire reaches it, the two far bowls when it arrives.
 */
export function bridgeFiresLitFlags(
  basinLit: boolean,
  gutterFireProgress: number,
  farBowlsLit: boolean,
): boolean[] {
  const gutter = farBowlsLit || (basinLit && gutterFireProgress >= BRIDGE_GUTTER_FLAME_AT);
  return [basinLit, gutter, farBowlsLit, farBowlsLit];
}

export const BRIDGE_S06_FIRES_LIT: readonly boolean[] = [
  true, // near oil basin
  true, // left wall oil gutter
  true, // left fire bowl
  true, // right fire bowl
] as const;

export const BRIDGE_LIGHTING = {
  flicker: {
    amplitude: 0.14,
    primaryHz: 6.2,
    secondaryHz: 11.7,
  },
} as const;

/**
 * 3 small scorpions in the bridge room (walk state table, area 5: they scatter away from the walker's light).
 * Builder's choice, logged: two on the near ledge and one on the far ledge, none on the span. Each runs away from
 * the middle of the ledge to a dark place inside a solid of world/layout.json, where it is out of sight: the foot of
 * the small oil basin, the foot of the right wall, the foot of the right fire bowl.
 * The shape is Treasury's SmallCreatureSpec (src/world/treasury/spec.ts) so the same run is used.
 */
export const BRIDGE_SMALL_SCORPIONS = [
  { id: 'bridge_small_scorpion_near_left', kind: 'scorpion', homePos: [-1.05, -3.48, -54.55], hidePos: [-2.3, -3.5, -55.2], headingRad: 2.4, scale: 0.95, scatterDelayS: 0.05, scatterDurationS: 0.9 },
  { id: 'bridge_small_scorpion_near_right', kind: 'scorpion', homePos: [1.15, -3.48, -54.45], hidePos: [2.9, -3.5, -54.6], headingRad: -0.4, scale: 1.0, scatterDelayS: 0.12, scatterDurationS: 1.0 },
  { id: 'bridge_small_scorpion_far_right', kind: 'scorpion', homePos: [0.95, -3.48, -64.0], hidePos: [1.95, -3.5, -64.25], headingRad: 1.2, scale: 0.9, scatterDelayS: 0.08, scatterDurationS: 0.8 },
] as const;
