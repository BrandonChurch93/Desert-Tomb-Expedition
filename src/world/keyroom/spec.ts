// Deterministic layout constants and mechanism specs for Area 6 (The key room / Spiked Ceiling).
// Every dimension and coordinate matches world/layout.json (Area 6) and kit/sheets/keyroom.md.

export type KeyroomTier = 'rough' | 'preview' | 'film';

export interface KeyroomTierConfig {
  readonly textureSize: number;
  readonly spikeRadialSegments: number;
  readonly gearTeethLarge: number;
  readonly gearTeethSmall: number;
  readonly chainLinkSegments: number;
  readonly dustMoteCount: number;
}

export interface TorchSpec {
  readonly id: string;
  readonly bracketPos: readonly [number, number, number];
  readonly flamePos: readonly [number, number, number];
  /** Wall normal pointing into the room (+z for far wall, -x for right wall). */
  readonly wallNormal: readonly [number, number, number];
  readonly label: string;
}

export const KEYROOM_AREA_ID = '6';
export const KEYROOM_UNIT = 'keyroom';
export const KEYROOM_DEFAULT_SEED = 1;

/** Exact Area 6 room bounds from world/layout.json. */
export const KEYROOM_BOUNDS = {
  min: [-2.6, -3.5, -70.0] as const,
  max: [1.4, -0.5, -66.0] as const,
  floorLevel: -3.5,
  restCeilingLevel: -0.5,
  fixedCeilingUnderside: -0.05,
  width: 4.0, // x-span: [-2.6, 1.4]
  length: 4.0, // z-span: [-70.0, -66.0]
  height: 3.0, // y-span: [-3.5, -0.5] to spiked slab underside at rest
  centerX: -0.6,
  centerY: -2.0,
  centerZ: -68.0,
} as const;

/** Render budgets from config/showcase.json (budgets.rough) plus unit-level targets. */
export const KEYROOM_BUDGET = {
  maxTriangles: 200_000,
  unitMaxTriangles: 35_000,
  maxDrawCalls: 100,
  unitMaxDrawCalls: 35,
  maxTextureMb: 256,
  unitMaxTextureMb: 32,
} as const;

/** Tier LOD and texture resolution settings (never alters layout or object positions). */
export const KEYROOM_TIER_CONFIG: Record<KeyroomTier, KeyroomTierConfig> = {
  rough: {
    textureSize: 256,
    spikeRadialSegments: 10,
    gearTeethLarge: 28,
    gearTeethSmall: 18,
    chainLinkSegments: 6,
    dustMoteCount: 64,
  },
  preview: {
    textureSize: 256,
    spikeRadialSegments: 12,
    gearTeethLarge: 32,
    gearTeethSmall: 20,
    chainLinkSegments: 8,
    dustMoteCount: 96,
  },
  film: {
    textureSize: 512,
    spikeRadialSegments: 16,
    gearTeethLarge: 36,
    gearTeethSmall: 24,
    chainLinkSegments: 10,
    dustMoteCount: 128,
  },
};

/** Spiked ceiling slab & bronze spikes (world/layout.json Area 6). */
export const KEYROOM_SPIKED_CEILING = {
  centerX: -0.6,
  centerZ: -68.0,
  slabSize: [3.0, 0.45, 2.5] as const,
  /** Slab underside Y at rest (3.0 m above floor -3.5; slab centre at -0.275). */
  restUndersideY: -0.5,
  /** S07/P07 shown state: 0.7 m down from rest (slab centre -0.975, spike tips -1.8). */
  s07UndersideY: -1.2,
  /** Lowest underside Y where spike tips touch floor (-3.5 + 0.6 = -2.9). */
  spikeFloorContactY: -2.9,
  /** Absolute lowest underside Y (slab hits floor). */
  minUndersideY: -3.5,
  /** Maximum travel distance from rest to floor (3.0 m). */
  maxTravelM: 3.0,
  // world/layout.json, world/inventory.json and the sheet: about 45, 9 by 5 across 2.8 by 2.3 m (the lead's
  // ruling, look round 2: 45, not 60; S07's dense read comes from stout spikes seen nearly edge-on).
  // look round 10 (the lead: closely set, about three rows deep, long needles; sides cut, not the count): 13 by 6
  // look round 13 (the lead: a dense block with no gaps between runs): 16 by 6
  // look round 14 (the lead: many, close-set, round, set as S07's rows; fewer and flat like blades before): 18 by 5,
  // rounder (nine sides) and stouter at the root, every other row half a spacing aside. What in the walk rests on the
  // layout's "about 45": nothing by count (the layout's solid is one block 0.6 m deep; the hit test is the slab's)
  // look round 15 (the lead: spread over most of the width, 62.4 % of the frame against S07's 49.1; found by code:
  // the front row hung 1.39 m before the eye, 0.52 m nearer than the block's front, and S07 shows a bare band of
  // the underside before its first row): 16 by 5 in a field 2.2 by 1.4 m, set 0.24 m toward the right wall and
  // 0.15 m toward the far wall of the slab's middle (spikeFieldOffset); the slab and its hit test are as they were
  // look round 16 (the lead: short thick cones in two rows; S07 at full size: slim shanks about ten times as long
  // as the root is wide, about 22 in the front row, close behind one another): 20 by 5, slimmer (forms.ts), the
  // field 0.12 m nearer the way in again (the spikes drew 45.0 % of the width against S07's 49.1)
  // look round 17 (the lead: across 42.6 % against S07's 49.1; longer, heavier, closer set): 24 by 4 (20 by 5 before): 0.093 m
  // apart across (0.108 before), heavier at the root (forms.ts); the field as broad as world/layout.json's block of spikes
  // lets it be toward the right wall (x to 0.8) and its front row 0.075 m nearer the way in
  spikeGridCols: 21, // the lead's note of 8:21 PM (the spikes crowd into a comb): 24 before
  spikeGridRows: 4,
  // look round 7 (S07: one tight block of rows): the field drawn closer, inside world/layout.json's block of 2.8 by 2.3
  // look round 16, the lead's note of 2:06 PM (set like a comb; S07: closer set, a dense hanging mass): [2.2, 1.4] before
  spikeFieldSize: [2.14, 1.0] as const, // look round 17: [2.05, 1.2] before
  spikeFieldOffset: [0.25, 0.17] as const, // look round 17: [0.24, -0.03] before
  spikeBaseRadius: 0.042,
  spikeCollarRadius: 0.062,
  spikeCollarHeight: 0.032,
  // world/layout.json: "0.5 to 0.7 long", mean 0.60
  // look round 10 (the lead: lengthen them): the short end raised; the longest, and so the lowest point, stays 0.7
  // look round 11 (S07: of uneven lengths): the short end lower again; the longest stays 0.7
  // look round 13 (the lead: long): the short end raised; the longest stays 0.7
  // look round 15 (the lead: even in length; S07: uneven): the short end 0.48 (0.58 before); the longest stays 0.7
  // look round 16 (the lead: short): 0.54 (0.48 before); the longest stays 0.7
  // the lead's note of 2:06 PM (lengthen them): 0.56 (0.44 before); the longest stays 0.7 (the hit test)
  spikeMinLength: 0.5, // the lead's note of 8:21 PM (a comb: even teeth): 0.56 before
  spikeMaxLength: 0.7,
} as const;

/** Central sandstone pedestal & bronze key mechanism (world/layout.json Area 6). */
export const KEYROOM_PEDESTAL = {
  center: [-0.6, -3.0, -68.0] as const,
  size: [0.8, 1.0, 0.8] as const,
  topY: -2.5,
  keyCenter: [-0.6, -2.46, -68.0] as const,
  keyLength: 0.36,
} as const;

/** Left-wall gear recess, interlocking bronze gears, and iron chain (world/layout.json Area 6). */
export const KEYROOM_GEAR_RECESS = {
  openingZMin: -69.5,
  // look round 15 (the lead's ruling: the recess widened to 1.25 m in its own wall): world/layout.json's opening is
  // z -69.5 to -68.5; here it reaches 0.25 m further toward the way in. No wall moves; the layout is not changed here.
  openingZMax: -68.25,
  sillY: -2.7, // 0.8 m above floor -3.5
  topY: -1.3, // 1.4 m high
  innerWallX: -2.6,
  backWallX: -3.1,
  largeGearCenter: [-2.9, -2.02, -69.18] as const,
  largeGearDiameter: 0.8,
  smallGearCenter: [-2.82, -2.14, -68.74] as const,
  smallGearDiameter: 0.5,
  chainX: -2.86,
  chainZ: -69.0,
} as const;

/** Entry and exit drop-door slabs (world/layout.json Area 6). */
export const KEYROOM_DOORS = {
  entry: {
    x: 0.0,
    z: -65.85,
    width: 1.2,
    height: 2.2,
    depth: 0.3,
    openCenterY: -0.2,
    shutCenterY: -2.4,
  },
  exit: {
    x: 0.0,
    z: -70.15,
    width: 1.0,
    height: 2.0,
    depth: 0.3,
    openCenterY: -0.5,
    shutCenterY: -2.5,
  },
} as const;

/**
 * Look round 17, a trial the lead ruled (to be taken back as one commit): an inner lining of masonry before the far
 * wall, inside world/layout.json's room, which is not changed. S07 implies a room about 3.4 m deep where the layout
 * gives 4.0. The lining stands `backM` deep before the far wall (its face at z -69.4); the far door stands at the end
 * of a passage that deep, drawn as S07's tall recess (`recessHalfW` to each side of the door's middle, `recessHeightM`
 * high). The slab's far edge (z -69.25) clears the lining's plane by 0.15 m. The lining has no collider: the walker's
 * stands and its way to the far door along x 0 lie outside it.
 */
export const KEYROOM_LINING = {
  backM: 0.6,
  recessHalfW: 0.7,
  recessHeightM: 2.65,
  /**
   * Look round 17, the lead's note of 8:21 PM (the lined room must clear the slab and the whole far flame through
   * the slab's travel): the far torch stands in a slot of its own in the lining, on the layout's far wall, so its
   * head and its whole flame lie behind the lining's face and the slab's far edge passes 0.15 m before that face.
   * Half its width (m), about the torch's x, and its head's height over the floor.
   */
  torchSlotHalfW: 0.45,
  torchSlotHeightM: 2.3,
} as const;
/** The far wall's face as drawn: the lining's plane. */
export const KEYROOM_INNER_BACK_Z = KEYROOM_BOUNDS.min[2] + KEYROOM_LINING.backM;

/** Two wall torches matching world/layout.json Area 6 fires and config/look.json fires.kinds.wallTorch. */
export const KEYROOM_TORCHES: readonly TorchSpec[] = [
  {
    id: 'torch_far_wall',
    // look round 13 (the lead's ruling of 9:01 AM, Dec 5: S07 holds over the layout's estimated height; S07 lights the key
    // from behind): the holder 0.65 m lower and 0.15 m to the right of world/layout.json's place ([-1.49, -1.3, -69.9]
    // its flame, 2.2 m over the floor; here 1.55 m), still fixed to the far wall. The layout is not changed here.
    // look round 17 (the lining, a trial): 0.6 m nearer with the wall it is fixed to (z -69.9 before)
    // the lead's note of 8:21 PM: back on the layout's far wall (z -69.9, the layout's own), in a slot of the lining; 0.11 m nearer the layout's x
    bracketPos: [-1.45, -2.25, -69.9],
    flamePos: [-1.45, -1.95, -69.9],
    wallNormal: [0, 0, 1],
    label: 'Wall torch, far wall',
  },
  {
    id: 'torch_right_wall',
    // look round 15 (the lead's ruling: the right torch 0.4 m lower; its flame was cut by the frame's top): world/layout.json's
    // place is [1.3, -1.6, -67.4], flame [1.3, -1.3, -67.4]; here 0.4 m lower on the same wall. The layout is not changed here.
    bracketPos: [1.3, -2.0, -67.4],
    flamePos: [1.3, -1.7, -67.4],
    wallNormal: [-1, 0, 0],
    label: 'Wall torch, right wall',
  },
] as const;

/** Wall torch firelight parameters from config/look.json (fires.kinds.wallTorch + fires.flicker). */
export const KEYROOM_TORCH_LIGHT = {
  color: 0xff8c2e,
  baseIntensity: 3.6,
  distance: 11.5,
  decay: 2.0,
  flickerAmplitude: 0.14,
  primaryFlickerHz: 6.2,
  secondaryFlickerHz: 11.7,
} as const;

/**
 * Fitted S07 camera (`keyroom.fit`). Look round 11 (the lead's ruling: the camera fitted by code on the unit's
 * branch stands, and replaces the round 6 camera): level (no pitch, no roll, so the walls' verticals stand
 * upright as S07's do), inside the room 0.05 m before the wall of the way in, solved on twelve S07 landmarks
 * with the field held at or under 75 degrees. Round 6's camera, which this replaces: p [0.932, -1.458, -66.05],
 * lookAt [-1.677, -1.867, -70.296], vfov 70.69 (pitch -4.7 degrees).
 */
export const KEYROOM_FIT_CAMERA = {
  // the height is the walker's eye (config/showcase.json walk.eyeHeightM 1.65 above the floor at -3.5): S07's spike
  // tips stand at the frame's middle height, which a level camera shows only from the tips' own height (-1.9)
  // look round 12 (the lead's ruling: the doorway camera is allowed where the walker can stand, at the walk's eye
  // height, upright): in the way in, 0.317 m before the room, where the walker's middle (body 0.4 m wide in a
  // passage 1.1 m wide) can stand; level; solved on the same twelve landmarks with no jamb and no soffit of the
  // doorway inside the frame. Round 11's camera, which this replaces: p [0.529, -1.85, -66.05],
  // lookAt [-0.837, -1.85, -69.81], vfov 74.91.
  p: [0.307, -1.85, -65.683] as readonly [number, number, number],
  lookAt: [-0.824, -1.85, -69.52] as readonly [number, number, number],
  vfovDeg: 71.06,
} as const;
