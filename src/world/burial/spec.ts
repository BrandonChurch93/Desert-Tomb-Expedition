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
  /** Horizontal slide distance toward +x when frac = 1.0 (never falls; clears the entire golden mask by frac = 0.85). */
  lidMaxSlideX: 1.2,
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

/** Four flickering fire PointLights matching config/look.json fires.flicker. */
export const BURIAL_FIRE_LIGHTS: readonly BurialLightSpec[] = [
  {
    id: 'burial_fire_back_left',
    pos: [-1.55, -2.78, -112.0],
    color: 0xff9635,
    baseIntensity: 5.4,
    distance: 16.0,
    decay: 2.0,
    phaseOffset: 0.0,
  },
  {
    id: 'burial_fire_back_right',
    pos: [1.55, -2.78, -112.0],
    color: 0xff9635,
    baseIntensity: 5.4,
    distance: 16.0,
    decay: 2.0,
    phaseOffset: 1.7,
  },
  {
    id: 'burial_fire_trough_left',
    pos: [-0.812, -2.86, -106.5],
    color: 0xffa03c,
    baseIntensity: 4.3,
    distance: 11.2,
    decay: 2.0,
    phaseOffset: 3.1,
  },
  {
    id: 'burial_fire_trough_right',
    pos: [0.812, -2.86, -106.5],
    color: 0xffa03c,
    baseIntensity: 4.3,
    distance: 11.2,
    decay: 2.0,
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

/** 8 dark wood treasure chests with brass bands heaped in tiered stacks along left & right walls, clear of braziers (S10). */
export const BURIAL_CHESTS: readonly ChestPlacement[] = [
  // Left wall foreground stack (clear of front brazier)
  { pos: [-2.68, -3.27, -107.18], size: [0.58, 0.46, 0.86], yawDeg: 6 },
  { pos: [-2.70, -2.86, -107.20], size: [0.48, 0.36, 0.72], yawDeg: -4 },
  // Left wall rear-flank 2-tier stack behind brazier (clearly framed in walker & ref views, S10)
  { pos: [-2.68, -3.28, -110.05], size: [0.60, 0.44, 0.88], yawDeg: 10 },
  { pos: [-2.71, -2.89, -110.08], size: [0.48, 0.34, 0.70], yawDeg: 4 },
  // Right wall foreground stack
  { pos: [2.68, -3.27, -107.22], size: [0.58, 0.46, 0.86], yawDeg: -6 },
  { pos: [2.70, -2.86, -107.24], size: [0.48, 0.36, 0.72], yawDeg: 4 },
  // Right wall rear-flank 2-tier stack behind brazier (clearly framed in walker & ref views, S10)
  { pos: [2.68, -3.28, -110.10], size: [0.60, 0.44, 0.88], yawDeg: -10 },
  { pos: [2.71, -2.89, -110.06], size: [0.48, 0.34, 0.70], yawDeg: -4 },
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

export const BURIAL_WALL_TORCH_HOLDER: Vec3 = [-1.92, -1.82, -105.10];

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

/** Seconds the burial chamber oil fire takes to race from the front short troughs to the back wall channel (Point 14, layout estimate 5 s). */
export const BURIAL_OIL_FIRE_SECONDS = 5.0;

/** Width of each flame's ignition ramp in normalized fire-race progress. */
export const BURIAL_FIRE_IGNITE_BAND = 0.12;

function smoothstep01(edge0: number, edge1: number, x: number): number {
  if (edge1 <= edge0) return x >= edge1 ? 1 : 0;
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Normalized progress threshold [0..0.86] at which a flame tongue at `(x, z)` ignites during the
 * Area 8 oil fire race: south front troughs ignite first (z = -105.5 -> -107.5 over 0..0.36),
 * then the back wall oil channel races outward from center to corners (0.42..0.86).
 * Since max threshold + BURIAL_FIRE_IGNITE_BAND <= 0.98 < 1.0, progress = 1.0 is 100% full flame.
 */
export function burialFireIgnitionThreshold(x: number, z: number): number {
  if (z > -110.0) {
    const u = Math.max(0, Math.min(1, (-105.5 - z) / 2.0));
    return u * 0.36;
  }
  const u = Math.max(0, Math.min(1, Math.abs(x) / (BURIAL_BOUNDS.widthX * 0.5)));
  return 0.42 + u * 0.44;
}

/** Smooth [0..1] scale for one flame tongue at `(x, z)` given normalized fire-race `progress` in [0..1]. */
export function burialFlameRaceScale(x: number, z: number, progress: number): number {
  const p = Math.max(0, Math.min(1, progress));
  if (p <= 0) return 0;
  if (p >= 1) return 1;
  const thresh = burialFireIgnitionThreshold(x, z);
  return smoothstep01(thresh, Math.min(1, thresh + BURIAL_FIRE_IGNITE_BAND), p);
}

/** Smooth [0..1] intensity gain for one of the 4 `BURIAL_FIRE_LIGHTS` during the 5 s oil fire race. */
export function burialLightRaceGain(lightId: string, progress: number): number {
  const p = Math.max(0, Math.min(1, progress));
  if (p <= 0) return 0;
  if (p >= 1) return 1;
  if (lightId.includes('trough')) {
    return smoothstep01(0.0, 0.45, p);
  }
  return smoothstep01(0.38, 0.95, p);
}

