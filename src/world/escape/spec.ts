// Deterministic layout constants, coordinates, and look specs for Area 9 (The escape).
// Every dimension and placement matches world/layout.json (Area 9), config/look.json, and kit/sheets/escape.md.

export type EscapeTier = 'rough' | 'preview' | 'film';

export interface EscapeBudgetStats {
  readonly triangles: number;
  readonly drawCalls: number;
  readonly textureBytes: number;
  readonly textureMb: number;
  readonly lights: number;
  readonly meshes: number;
}

export interface EscapeSandZoneSpec {
  readonly id: string;
  readonly areaId: string;
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
  readonly baseY: number;
  readonly segmentsX: number;
  readonly segmentsZ: number;
}

export interface EscapeSandConeSpec {
  readonly id: string;
  readonly name: string;
  readonly centre: readonly [number, number, number];
  readonly size: readonly [number, number, number];
}

export interface EscapeSandCurtainSpec {
  readonly id: string;
  readonly areaId: string;
  readonly topPosition: readonly [number, number, number];
  readonly height: number;
  readonly topWidth: number;
  readonly bottomWidth: number;
  readonly turnYDeg: number;
  readonly phase: number;
}

export interface EscapeDustSheetSpec {
  readonly id: string;
  readonly areaId: string;
  readonly centre: readonly [number, number, number];
  readonly width: number;
  readonly height: number;
  readonly turnYDeg: number;
  readonly tiltXDeg: number;
  readonly baseOpacity: number;
  readonly driftSpeed: number;
}

export interface EscapeBoulderSpec {
  readonly id: string;
  readonly name: string;
  readonly centre: readonly [number, number, number];
  readonly size: readonly [number, number, number];
  readonly turnYDeg: number;
}

export const ESCAPE_AREA_ID = '9';
export const ESCAPE_UNIT = 'escape';
export const ESCAPE_DEFAULT_SEED = 1;

/** Exact Area 9 bounds from world/layout.json. */
export const ESCAPE_BOUNDS = {
  min: [-4.4, -3.5, -112.5] as const,
  max: [5.7, 13.8, 29.6] as const,
  floorLevelInterior: -3.5,
  floorLevelThreshold: 0.0,
  floorLevelOutside: -1.2,
} as const;

/** Tight unit budgets from Phase 4 brief (strictly within config/showcase.json budgets.rough). */
export const ESCAPE_BUDGET = {
  maxTriangles: 30_000,
  maxDrawCalls: 30,
  maxTextureMb: 24,
} as const;

/** Rising sand flood vertical travel range across setEscapeProgress(0..1). */
export const ESCAPE_SAND_FLOOD_RANGE = {
  /** Offset below floor at progress = 0 (tucked beneath flagstones). */
  minOffsetY: -0.16,
  /** Maximum flood depth above floor at progress = 1. */
  maxOffsetY: 1.38,
  /** Wave crest amplitude (metres). */
  waveAmplitude: 0.09,
} as const;

/** Interior sand flood zones spanning Areas 8, 7, 6, 5, and 4 (clamped to Area 9 X bounds [-4.4, 4.4]). */
export const ESCAPE_INTERIOR_SAND_ZONES: readonly EscapeSandZoneSpec[] = [
  {
    id: 'sand_flood_area8_burial',
    areaId: '8',
    minX: -3.05,
    maxX: 3.05,
    minZ: -112.3,
    maxZ: -105.0,
    baseY: -3.5,
    segmentsX: 16,
    segmentsZ: 18,
  },
  {
    id: 'sand_flood_area7_gallery',
    areaId: '7',
    minX: -4.25,
    maxX: 4.25,
    minZ: -104.5,
    maxZ: -70.2,
    baseY: -3.5,
    segmentsX: 10,
    segmentsZ: 24,
  },
  {
    id: 'sand_flood_area6_keyroom',
    areaId: '6',
    minX: -2.5,
    maxX: 1.3,
    minZ: -70.0,
    maxZ: -66.0,
    baseY: -3.5,
    segmentsX: 6,
    segmentsZ: 6,
  },
  {
    id: 'sand_flood_area5_bridge_north',
    areaId: '5',
    minX: -2.65,
    maxX: 2.65,
    minZ: -65.0,
    maxZ: -63.35,
    baseY: -3.5,
    segmentsX: 8,
    segmentsZ: 8,
  },
  {
    id: 'sand_flood_area5_bridge_south',
    areaId: '5',
    minX: -2.65,
    maxX: 2.65,
    minZ: -55.65,
    maxZ: -54.0,
    baseY: -3.5,
    segmentsX: 8,
    segmentsZ: 8,
  },
  {
    id: 'sand_flood_area4_pillars',
    areaId: '4',
    minX: -4.3,
    maxX: 5.25,
    minZ: -53.0,
    maxZ: -28.0,
    baseY: -3.5,
    segmentsX: 16,
    segmentsZ: 24,
  },
  {
    id: 'sand_flood_door_pillars_bridge',
    areaId: '5',
    minX: -1.44,
    maxX: 1.44,
    minZ: -54.15,
    maxZ: -52.85,
    baseY: -3.5,
    segmentsX: 6,
    segmentsZ: 6,
  },
  {
    id: 'sand_flood_door_bridge_keyroom',
    areaId: '6',
    minX: -0.66,
    maxX: 0.66,
    minZ: -66.15,
    maxZ: -64.85,
    baseY: -3.5,
    segmentsX: 6,
    segmentsZ: 6,
  },
  {
    id: 'sand_flood_door_burial_gallery',
    areaId: '8',
    minX: -1.16,
    maxX: 1.16,
    minZ: -105.12,
    maxZ: -104.38,
    baseY: -3.5,
    segmentsX: 6,
    segmentsZ: 6,
  },
  {
    id: 'sand_flood_door_gallery_keyroom',
    areaId: '7',
    minX: -0.56,
    maxX: 0.56,
    minZ: -70.4,
    maxZ: -69.85,
    baseY: -3.5,
    segmentsX: 6,
    segmentsZ: 6,
  },
];

/** Sloped Area 3 ramp sand cascade (z in [-28, 0], rises from -3.5 to 0.0, tilt -7.125 deg). */
export const ESCAPE_RAMP_SAND_ZONE = {
  id: 'sand_flood_area3_ramp',
  areaId: '3',
  width: 4.35,
  slopedLength: 27.9,
  centre: [0.0, -1.75, -14.0] as const,
  tiltXDeg: -7.125,
  segmentsX: 8,
  segmentsZ: 20,
} as const;

/** Three gallery floor sand cones from world/layout.json Area 9 solids[2..4]. */
export const ESCAPE_SAND_CONES: readonly EscapeSandConeSpec[] = [
  {
    id: 'escape_sand_cone_1',
    name: 'Sand cone on the gallery floor, 1',
    centre: [-1.6, -3.2, -95.0],
    size: [1.5, 0.6, 1.5],
  },
  {
    id: 'escape_sand_cone_2',
    name: 'Sand cone on the gallery floor, 2',
    centre: [0.2, -3.3, -90.0],
    size: [1.0, 0.4, 1.0],
  },
  {
    id: 'escape_sand_cone_3',
    name: 'Sand cone on the gallery floor, 3',
    centre: [1.2, -3.4, -86.0],
    size: [0.5, 0.2, 0.5],
  },
];

/** Eleven pouring sand curtains from ceiling vents across Areas 8, 7, 4, 3, and 2. */
export const ESCAPE_SAND_CURTAINS: readonly EscapeSandCurtainSpec[] = [
  // Area 8: Burial chamber seam pours
  { id: 'curtain_a8_left', areaId: '8', topPosition: [-2.1, 0.55, -110.2], height: 4.05, topWidth: 0.42, bottomWidth: 0.85, turnYDeg: 18, phase: 0.1 },
  { id: 'curtain_a8_right', areaId: '8', topPosition: [2.0, 0.55, -107.6], height: 4.05, topWidth: 0.38, bottomWidth: 0.78, turnYDeg: -24, phase: 1.4 },
  // Area 7: Five gallery ceiling streams (3 aligned directly over the 3 floor cones + 2 flanks, per S12)
  { id: 'curtain_a7_cone1', areaId: '7', topPosition: [-1.6, 2.9, -95.0], height: 6.4, topWidth: 0.48, bottomWidth: 1.25, turnYDeg: 8, phase: 0.5 },
  { id: 'curtain_a7_cone2', areaId: '7', topPosition: [0.2, 2.9, -90.0], height: 6.4, topWidth: 0.42, bottomWidth: 1.05, turnYDeg: -12, phase: 2.1 },
  { id: 'curtain_a7_cone3', areaId: '7', topPosition: [1.2, 2.9, -86.0], height: 6.4, topWidth: 0.34, bottomWidth: 0.82, turnYDeg: 15, phase: 3.3 },
  { id: 'curtain_a7_flank_l', areaId: '7', topPosition: [-2.55, 2.9, -99.2], height: 6.4, topWidth: 0.52, bottomWidth: 1.15, turnYDeg: 22, phase: 4.0 },
  { id: 'curtain_a7_flank_r', areaId: '7', topPosition: [2.45, 2.9, -80.4], height: 6.4, topWidth: 0.44, bottomWidth: 0.96, turnYDeg: -19, phase: 5.2 },
  // Area 4: Hall of pillars ceiling fissures
  { id: 'curtain_a4_far', areaId: '4', topPosition: [-2.4, 5.4, -46.0], height: 8.9, topWidth: 0.65, bottomWidth: 1.45, turnYDeg: 10, phase: 1.9 },
  { id: 'curtain_a4_near', areaId: '4', topPosition: [2.2, 5.4, -34.5], height: 8.9, topWidth: 0.58, bottomWidth: 1.35, turnYDeg: -14, phase: 3.7 },
  // Area 3: Entry ramp ceiling cascade
  { id: 'curtain_a3_ramp', areaId: '3', topPosition: [-0.8, 2.4, -14.5], height: 4.2, topWidth: 0.5, bottomWidth: 1.05, turnYDeg: 6, phase: 2.8 },
  // Area 2: Thin sand trickle over the collapsed doorway boulder heap (S13)
  { id: 'curtain_a2_door', areaId: '2', topPosition: [0.15, 3.3, 1.05], height: 3.6, topWidth: 0.55, bottomWidth: 1.15, turnYDeg: 0, phase: 0.9 },
];

/** Toppled & falling gallery kings from world/layout.json Area 9 solids[0..1] (S12). */
export const ESCAPE_FALLEN_KING = {
  id: 'escape_fallen_king',
  name: 'Fallen king across the aisle (King 2 in P12), broken open at the waist',
  centre: [0.677, -3.15, -101.137] as const,
  size: [3.5, 0.7, 1.0] as const,
  turnYDeg: -155.5,
} as const;

export const ESCAPE_FALLING_KING = {
  id: 'escape_falling_king',
  name: 'King falling from the right, caught at about 45 degrees (P12)',
  /** Pivot base on floor near plinth edge so tilting around Z sweeps the crown across the aisle. */
  pivotBase: [-2.15, -3.48, -97.222] as const,
  centreAtMid: [-1.158, -2.263, -97.222] as const,
  size: [0.8, 3.5, 1.0] as const,
  midTiltZDeg: 45,
  maxTiltZDeg: 76,
} as const;

/** Doorway boulder heap & court boulders from world/layout.json Area 9 solids[5..7] (S13). */
export const ESCAPE_DOORWAY_HEAP: EscapeBoulderSpec = {
  id: 'escape_doorway_boulder_heap',
  name: 'Heap of boulders where the door was (about 20 blocks)',
  centre: [0.0, 0.05, 1.65],
  size: [6.0, 2.5, 2.7],
  turnYDeg: 0,
};

export const ESCAPE_COURT_BOULDERS: readonly EscapeBoulderSpec[] = [
  {
    id: 'escape_court_boulder_1',
    name: 'Large boulder on the sand, 1',
    centre: [2.2, -0.6, 6.5],
    size: [2.6, 1.2, 1.6],
    turnYDeg: 20,
  },
  {
    id: 'escape_court_boulder_2',
    name: 'Large boulder on the sand, 2',
    centre: [2.6, -0.8, 9.0],
    size: [2.0, 0.8, 1.2],
    turnYDeg: 0,
  },
];

/** Layered rolling dust & haze sheets across the escape path. */
export const ESCAPE_DUST_SHEETS: readonly EscapeDustSheetSpec[] = [
  { id: 'dust_a7_rubble_right', areaId: '7', centre: [1.85, -2.18, -99.8], width: 3.4, height: 1.9, turnYDeg: -18, tiltXDeg: 0, baseOpacity: 0.72, driftSpeed: 0.26 },
  { id: 'dust_a7_rubble_right_plume', areaId: '7', centre: [1.45, -1.95, -98.4], width: 3.6, height: 2.2, turnYDeg: 16, tiltXDeg: 0, baseOpacity: 0.66, driftSpeed: 0.22 },
  { id: 'dust_a7_rubble_left', areaId: '7', centre: [-1.55, -2.22, -99.0], width: 3.0, height: 1.7, turnYDeg: 14, tiltXDeg: 0, baseOpacity: 0.64, driftSpeed: 0.24 },
  { id: 'dust_a7_column_impact', areaId: '7', centre: [0.35, -2.25, -97.2], width: 3.6, height: 1.6, turnYDeg: -8, tiltXDeg: 0, baseOpacity: 0.68, driftSpeed: 0.21 },
  { id: 'dust_a7_near', areaId: '7', centre: [1.55, -2.30, -96.5], width: 3.8, height: 1.8, turnYDeg: -14, tiltXDeg: 0, baseOpacity: 0.62, driftSpeed: 0.22 },
  { id: 'dust_a7_mid', areaId: '7', centre: [-0.35, -2.25, -88.5], width: 4.8, height: 1.8, turnYDeg: 8, tiltXDeg: 0, baseOpacity: 0.56, driftSpeed: 0.19 },
  { id: 'dust_a7_doorway_haze', areaId: '7', centre: [0.0, -2.05, -73.0], width: 3.8, height: 2.0, turnYDeg: 0, tiltXDeg: 0, baseOpacity: 0.58, driftSpeed: 0.15 },
  { id: 'dust_a4_pillars', areaId: '4', centre: [0.0, -2.55, -40.5], width: 5.2, height: 1.4, turnYDeg: 8, tiltXDeg: 0, baseOpacity: 0.3, driftSpeed: 0.24 },
  { id: 'dust_a3_ramp', areaId: '3', centre: [0.0, -1.65, -14.0], width: 2.8, height: 0.9, turnYDeg: 0, tiltXDeg: -7.125, baseOpacity: 0.32, driftSpeed: 0.28 },
  { id: 'dust_a2_front_low', areaId: '2', centre: [-0.6, -0.35, 4.2], width: 6.2, height: 1.8, turnYDeg: 5, tiltXDeg: 0, baseOpacity: 0.34, driftSpeed: 0.16 },
  { id: 'dust_a2_canyon_floor', areaId: '2', centre: [0.2, -0.65, 11.5], width: 4.8, height: 1.3, turnYDeg: -4, tiltXDeg: 0, baseOpacity: 0.26, driftSpeed: 0.14 },
];

/** Blinding warm canyon-mouth daylight rescue shaft (Area 2/1 exit) + overhead moonlight (config/look.json). */
export const ESCAPE_LIGHTING = {
  rescueDaylight: {
    color: 0xffdfa8,
    coreColor: 0xfff6dc,
    maxIntensity: 6.8,
    distance: 34.0,
    decay: 1.65,
    /** Canyon mouth opening [4.589, 6.3, 28.553] in world/layout.json Area 2. */
    canyonMouthSource: [4.2, 8.2, 27.6] as const,
    canyonMouthTarget: [0.6, -0.9, 19.2] as const,
    /** Tomb doorway threshold rescue shaft shining into the top of Area 3 ramp. */
    exitThresholdSource: [0.0, 2.9, 2.2] as const,
    exitThresholdTarget: [0.0, -0.4, -6.5] as const,
  },
  nightMoon: {
    color: 0xb8cceb,
    intensity: 0.85,
    position: [3.2, 13.0, 14.0] as const,
    target: [0.0, -1.0, 4.0] as const,
  },
} as const;

/** Tier-based detail parameters (changes how a thing is drawn, never what/where it is). */
export function getEscapeTierConfig(tier: EscapeTier): {
  readonly textureSize: number;
  readonly floodSegmentScale: number;
  readonly ceilingChunkCount: number;
  readonly rubbleBlockCount: number;
  readonly debrisSparkCount: number;
  readonly radialSegments: number;
} {
  if (tier === 'film') {
    return {
      textureSize: 512,
      floodSegmentScale: 1.25,
      ceilingChunkCount: 16,
      rubbleBlockCount: 36,
      debrisSparkCount: 144,
      radialSegments: 16,
    };
  }
  if (tier === 'preview') {
    return {
      textureSize: 256,
      floodSegmentScale: 1.0,
      ceilingChunkCount: 14,
      rubbleBlockCount: 30,
      debrisSparkCount: 104,
      radialSegments: 12,
    };
  }
  return {
    textureSize: 256,
    floodSegmentScale: 0.75,
    ceilingChunkCount: 12,
    rubbleBlockCount: 24,
    debrisSparkCount: 72,
    radialSegments: 10,
  };
}
