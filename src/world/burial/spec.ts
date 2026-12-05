// Area 8 (The burial chamber) canonical specification derived from world/layout.json,
// world/inventory.json, config/look.json, and config/showcase.json.

export type BurialTier = 'rough' | 'preview' | 'film';

export interface BurialTierConfig {
  readonly textureSize: number;
  readonly radialSegments: number;
  readonly vaultSegments: number;
  readonly moteCount: number;
  readonly gritCount: number;
  readonly flameTonguesBack: number;
  readonly flameTonguesTrough: number;
}

export const BURIAL_TIER_CONFIG: Record<BurialTier, BurialTierConfig> = {
  rough: {
    textureSize: 128,
    radialSegments: 10,
    vaultSegments: 10,
    moteCount: 42,
    gritCount: 90,
    flameTonguesBack: 26,
    flameTonguesTrough: 10,
  },
  preview: {
    textureSize: 256,
    radialSegments: 14,
    vaultSegments: 14,
    moteCount: 64,
    gritCount: 130,
    flameTonguesBack: 32,
    flameTonguesTrough: 12,
  },
  film: {
    textureSize: 512,
    radialSegments: 18,
    vaultSegments: 18,
    moteCount: 84,
    gritCount: 170,
    flameTonguesBack: 38,
    flameTonguesTrough: 14,
  },
};

export const BURIAL_AREA_ID = '8' as const;
export const BURIAL_UNIT = 'burial' as const;
export const BURIAL_DEFAULT_SEED = 8080;

export const BURIAL_BUDGET = {
  unitMaxTriangles: 40_000,
  unitMaxDrawCalls: 40,
  unitMaxTextureMb: 32,
} as const;

export type Vec3 = readonly [number, number, number];

/** Exact Area 8 bounds from world/layout.json (scaled 1.25x about the doorway). */
export const BURIAL_BOUNDS = {
  min: [-3.125, -3.5, -112.5] as Vec3,
  max: [3.125, 0.7, -105.0] as Vec3,
  floorY: -3.5,
  ceilingY: 0.7,
  widthX: 6.25,
  heightY: 4.2,
  lengthZ: 7.5,
  centreX: 0.0,
  centreY: -1.4,
  centreZ: -108.75,
} as const;

/** Doorway from Area 7 (The gallery of kings) at z = -105.0. */
export const BURIAL_DOORWAY = {
  centre: [0.0, -2.2, -105.0] as Vec3,
  width: 2.2,
  height: 2.6,
  halfWidth: 1.1,
  topY: -0.9,
} as const;

/** Stepped dais (upper platform + lower step) from world/layout.json Area 8. */
export const BURIAL_DAIS = {
  platformCentre: [0.0, -3.25, -109.875] as Vec3,
  platformSize: [3.75, 0.5, 3.75] as Vec3,
  platformTopY: -3.0,
  lowerStepCentre: [0.0, -3.375, -107.75] as Vec3,
  lowerStepSize: [3.75, 0.25, 0.5] as Vec3,
  lowerStepTopY: -3.25,
} as const;

/** Carved black speckled granite sarcophagus & horizontal sliding lid. */
export const BURIAL_SARCOPHAGUS = {
  boxCentre: [0.0, -2.625, -110.25] as Vec3,
  boxSize: [1.5, 0.75, 2.75] as Vec3,
  wallThickness: 0.16,
  bottomThickness: 0.14,
  lidRestCentre: [0.0, -2.125, -110.25] as Vec3,
  lidSize: [1.5, 0.25, 2.75] as Vec3,
  /** Horizontal slide distance toward +x when frac = 1.0 (never falls). */
  lidMaxSlideX: 0.75,
  lockCentre: [0.0, -2.562, -108.85] as Vec3,
  lockSize: [0.15, 0.15, 0.04] as Vec3,
} as const;

/** Hero life-size gold burial mask resting face-up inside the sarcophagus. */
export const BURIAL_MASK = {
  centre: [0.0, -2.475, -111.188] as Vec3,
  boundsSize: [0.36, 0.22, 0.44] as Vec3,
} as const;

/** Fire channel along the back wall + two short fire troughs flanking the front steps. */
export const BURIAL_FIRE_TROUGHS = {
  backChannel: {
    centre: [0.0, -3.312, -112.25] as Vec3,
    size: [6.25, 0.375, 0.5] as Vec3,
  },
  leftShort: {
    centre: [-0.812, -3.312, -106.5] as Vec3,
    size: [0.5, 0.375, 2.0] as Vec3,
  },
  rightShort: {
    centre: [0.812, -3.312, -106.5] as Vec3,
    size: [0.5, 0.375, 2.0] as Vec3,
  },
} as const;

export interface BurialLightSpec {
  readonly id: string;
  readonly pos: Vec3;
  readonly color: number;
  readonly baseIntensity: number;
  readonly distance: number;
  readonly decay: number;
  readonly phaseOffset: number;
}

/** Four flickering fire PointLights matching config/look.json fires.flicker and gold-wall bounce. */
export const BURIAL_FIRE_LIGHTS: readonly BurialLightSpec[] = [
  {
    id: 'burial_fire_back_left',
    pos: [-1.55, -1.65, -111.5],
    color: 0xffc078,
    baseIntensity: 10.5,
    distance: 18.0,
    decay: 1.5,
    phaseOffset: 0.0,
  },
  {
    id: 'burial_fire_back_right',
    pos: [1.55, -1.65, -111.5],
    color: 0xffc078,
    baseIntensity: 10.5,
    distance: 18.0,
    decay: 1.5,
    phaseOffset: 1.7,
  },
  {
    id: 'burial_fire_trough_left',
    pos: [-1.05, -1.95, -107.8],
    color: 0xffb464,
    baseIntensity: 8.5,
    distance: 14.0,
    decay: 1.5,
    phaseOffset: 3.1,
  },
  {
    id: 'burial_fire_trough_right',
    pos: [1.05, -1.95, -107.8],
    color: 0xffb464,
    baseIntensity: 8.5,
    distance: 14.0,
    decay: 1.5,
    phaseOffset: 4.8,
  },
];

export const BURIAL_FLICKER = {
  primaryHz: 6.2,
  secondaryHz: 11.7,
  amplitude: 0.14,
} as const;

export interface ChestPlacement {
  readonly pos: Vec3;
  readonly size: Vec3;
  readonly yawDeg: number;
}

/** 7 dark wood treasure chests with metal bands heaped along left & right walls. */
export const BURIAL_CHESTS: readonly ChestPlacement[] = [
  // Left wall stack (4 chests)
  { pos: [-2.68, -3.24, -106.75], size: [0.64, 0.52, 0.96], yawDeg: 4 },
  { pos: [-2.66, -2.77, -106.78], size: [0.56, 0.42, 0.84], yawDeg: -3 },
  { pos: [-2.65, -2.42, -106.76], size: [0.42, 0.28, 0.56], yawDeg: 6 },
  { pos: [-2.52, -3.3, -108.0], size: [0.54, 0.4, 0.72], yawDeg: 18 },
  // Right wall stack (3 chests)
  { pos: [2.68, -3.24, -107.45], size: [0.64, 0.52, 0.94], yawDeg: -5 },
  { pos: [2.66, -2.77, -107.42], size: [0.54, 0.42, 0.8], yawDeg: 4 },
  { pos: [2.56, -3.29, -108.65], size: [0.56, 0.42, 0.78], yawDeg: -14 },
];

export interface CanopicJarSpec {
  readonly pos: Vec3;
  readonly yawDeg: number;
  readonly headKind: 'falcon' | 'jackal' | 'baboon' | 'royal';
}

/** 4 ceremonial canopic jars flanking the dais corners. */
export const BURIAL_CANOPIC_JARS: readonly CanopicJarSpec[] = [
  { pos: [-2.08, -3.5, -108.55], yawDeg: 25, headKind: 'falcon' },
  { pos: [2.08, -3.5, -108.55], yawDeg: -25, headKind: 'jackal' },
  { pos: [-2.08, -3.5, -111.35], yawDeg: 15, headKind: 'baboon' },
  { pos: [2.08, -3.5, -111.35], yawDeg: -15, headKind: 'royal' },
];

/** 4 tall ceremonial dark-metal braziers / tripod stands + 1 iron wall torch holder. */
export const BURIAL_BRAZIERS: readonly Vec3[] = [
  [-2.24, -3.5, -106.15],
  [2.24, -3.5, -106.15],
  [-2.35, -3.5, -109.25],
  [2.35, -3.5, -109.25],
];

export const BURIAL_WALL_TORCH_HOLDER: Vec3 = [-1.42, -2.05, -105.08];

/** Two dark shimmering coin/rubble heaps left and right of the dais (layout solids). */
export const BURIAL_DARK_HEAPS: readonly { readonly centre: Vec3; readonly size: Vec3 }[] = [
  { centre: [-2.406, -3.312, -110.25], size: [0.938, 0.375, 1.0] },
  { centre: [2.406, -3.312, -110.25], size: [0.938, 0.375, 1.0] },
];

/** 3 sculpted rayed sun discs centered on back, left, and right gold walls. */
export const BURIAL_SUN_DISCS: readonly {
  readonly pos: Vec3;
  readonly rotY: number;
  readonly radius: number;
}[] = [
  { pos: [0.0, -1.72, -112.44], rotY: 0, radius: 0.44 },
  { pos: [-3.08, -1.68, -108.55], rotY: Math.PI / 2, radius: 0.44 },
  { pos: [3.08, -1.68, -108.55], rotY: -Math.PI / 2, radius: 0.44 },
];
