// All mechanisms from the Phase 1 state table (src/walk/state-table.json) and kit/02-SUBJECT.md.
// Pure deterministic state + tick advancement. No wall clock, no Math.random.

import { SeededRandom } from '../core/random';
import type { Vec3 } from '../walk/state-table';
import { BURIAL_OIL_FIRE_SECONDS } from '../world/burial/spec';
import { CAMP_MAP_REST, type CampMapLocation } from '../world/camp/spec';

export type EscapeRoomId = 'burial' | 'gallery' | 'keyroom' | 'bridge' | 'pillars' | 'ramp' | 'outside';

export interface MechanismState {
  // Area 1: Camp
  campMapRead: boolean;
  /** The loose map: where it is, the centre of its sheet, and its turn away from the pose it lies in on the table. */
  campMapLocation: CampMapLocation;
  campMapPosition: Vec3;
  campMapYaw: number;
  campClosedCratesOpened: number;
  /** The five closed camp crates one by one (`CAMP_CRATE_LIDS` order): true once its lid is levered open. */
  campCrateLidsOpen: boolean[];

  // Area 2: Tomb front & door seal
  doorSealBrushed: boolean;
  doorSunDiscFitted: boolean;
  doorSunDiscTurned: boolean;
  /** 0 = closed (slab at y=1.6), 1 = fully lowered 3.2 m into floor. */
  tombDoorOpenProgress: number;

  // Area 3: Entry ramp
  rampBrazierLit: boolean;
  rampWallTorchesLit: [boolean, boolean, boolean];
  dartStonePressed: boolean;
  dartsFired: boolean;
  /** `elapsedSeconds` at which the darts last left their holes; `null` while none has (or the trap is ready again). */
  rampDartsFiredAtS: number | null;
  /** After a foot on the stone: `elapsedSeconds` at which the trap is ready again; `null` when no wait runs. */
  rampTrapRearmAtS: number | null;
  /** The ramp's own small scorpions have run from the walker's light (hand play and the scripted walk alike). */
  rampSmallCreaturesScattered: boolean;

  // Area 4: Hall of pillars
  pillarsOilLit: boolean;
  /** 0..1 progress of fire racing round both troughs. */
  pillarsOilFireProgress: number;
  /** 4 bronze mirrors (SP7), each true when turned to align sun beam. */
  mirrorsAligned: [boolean, boolean, boolean, boolean];
  sunBeamHitsSeal: boolean;
  /** Small scorpions on the hall floor (PILLARS_SMALL_SCORPIONS): true once each has run from the light. */
  pillarsSmallScorpionsScattered: boolean[];
  /** 0 = closed, 1 = both leaves slid apart 1.4 m each. */
  pillarsFarDoorOpenProgress: number;

  // Area 4a: Treasury (optional)
  treasuryChestOpened: boolean;
  treasuryJewelTaken: boolean;
  treasuryWallBrushed: boolean;
  treasurySmallCreaturesScattered: boolean;

  // Area 5: Blade bridge
  bridgeOilBasinLit: boolean;
  /** 0 = fire at the basin, 1 = fire has run the left-wall gutter and the far floor channel to both far bowls. */
  bridgeGutterFireProgress: number;
  bridgeFarBowlsLit: boolean;
  bridgeChainPulled: boolean;
  /** 0 = swung away, 1 = swung into place across shaft. */
  bridgeSwingProgress: number;
  /** Four half-moon blades' pendulum angles in radians (out of step). */
  bladeAnglesRad: [number, number, number, number];
  /** True when each blade has fallen into the shaft during the escape. */
  bladeFallen: [boolean, boolean, boolean, boolean];
  /** Small scorpions on the two ledges (BRIDGE_SMALL_SCORPIONS): true once each has run from the light. */
  bridgeSmallScorpionsScattered: boolean[];

  // Area 6: Key room
  keyRoomWallTorchesLit: [boolean, boolean];
  /**
   * Area 6 small scorpions (src/world/keyroom/smallScorpions.ts): whether the walker's lit torch has come into the
   * room, and the second of the walk it did (-1 before). Once scattered they stay in their cracks.
   */
  keyRoomSmallCreaturesScattered: boolean;
  keyRoomSmallCreaturesScatteredAtS: number;
  keyTaken: boolean;
  keyRoomTrapActive: boolean;
  keyRoomDoorsDropped: boolean;
  keyRoomDoorsLockedOpen: boolean;
  keyRoomGearsJammed: boolean;
  /** How far the spiked ceiling slab has descended from rest (0..1.2 m; 0.75 m reaches standing eye height). */
  keyRoomCeilingDropM: number;
  /** Entry & far door slab drop progress (0 = up/open, 1 = fully shut). */
  keyRoomDoorDropProgress: number;

  // Area 7: Gallery of kings & giant scorpion
  /** 16 wall torches (8 left, 8 right), each lit by touch (SP18). */
  galleryTorchesLit: boolean[];
  gallerySmallScorpionsScattered: boolean;
  scorpionEmerged: boolean;
  scorpionDefeated: boolean;
  scorpionHitsTaken: number;
  scorpionHitsRequired: number;
  scorpionPosition: Vec3;
  scorpionTailRaised: boolean;
  scorpionStrikeCooldownS: number;
  /** After a strike set-back, lit pillar-7 torch stays lit and re-emergence waits until walker next passes z <= -94.85. */
  scorpionReemergeOnPass?: boolean;
  /** First-time torch/prybar cue active on current scorpion approach (cleared once lit torch is in hand or scorpion down). */
  scorpionApproachCueActive?: boolean;
  /** True once the approach cue has fired for this approach (at most once per approach; reset on strike set-back). */
  scorpionApproachCueShown?: boolean;
  /** Cue shown at the gallery_entry restart point after a scorpion strike set-back. */
  scorpionSetBackCueActive?: boolean;

  // Area 8: Burial chamber
  burialOilLit: boolean;
  /** 0 = unlit, 1 = fire has raced from front short troughs to the back wall oil channel (Point 14, 5 s). */
  burialOilFireProgress: number;
  /** Area 8 Point 17 scarabs (src/world/burial/scarabs.ts): scattered once torchlight or oil fire reaches Area 8. */
  burialSmallCreaturesScattered: boolean;
  burialSmallCreaturesScatteredAtS: number;
  sarcophagusUnlocked: boolean;
  /** 0 = closed, 1 = pushed aside half its width (0.75 m). */
  sarcophagusLidOpenProgress: number;
  maskLifted: boolean;

  // Area 9: Escape
  escapeActive: boolean;
  escapeFurthestRoom: EscapeRoomId;
  /** Current rising sand height above floor (m) per escape room. */
  escapeSandLevelM: Record<Exclude<EscapeRoomId, 'outside'>, number>;
  /** Sand level recorded when the walker first crossed into each escape room (restored on set-back). */
  escapeRoomEntrySandM: Record<Exclude<EscapeRoomId, 'outside'>, number>;
  /** Number of bridge span segments (0..5) broken away from far-ledge end behind walker. */
  escapeBridgeSegmentsBroken: number;
  /** Time stopped or turning back on the escape bridge span (seconds). */
  escapeBridgeStallS: number;
  /** Fallen kings in gallery (0..2) and fallen columns in pillars (0..2); aisle always stays passable. */
  escapeKingsToppled: number;
  escapePillarsFallen: number;
  /** Tomb front collapse (0 = intact, 1 = collapsed choking doorway behind walker after exit). */
  escapeTombFrontCollapseProgress: number;
}

/** Z positions of the four swinging bronze blades in Area 5 (from world/layout.json). */
export const BLADE_Z_POSITIONS: readonly [number, number, number, number] = [-57.4, -58.9, -60.4, -61.9];
/** Phase offsets (rad) so the four blades swing out of step. */
export const BLADE_PHASES_RAD: readonly [number, number, number, number] = [0.0, 1.45, 2.95, 4.4];
/** Angular frequency of blade pendulums (rad/s) — ~4.5 s full period. */
export const BLADE_OMEGA_RAD_S = 1.4;
/** Maximum pendulum swing angle (rad): 1.75 m to each side on chains 7.45 m long, as the blades are drawn (Ruling 538qd). */
export const BLADE_MAX_ANGLE_RAD = Math.asin(1.75 / 7.45);

/** Key room spiked ceiling descent rate: 0.75 m travel to standing eye height in 35 s so a first-time player has time to draw the pry bar and jam the gears. */
export const CEILING_DROP_SPEED_MPS = 0.75 / 35.0;
/** Spike tips start 2.4 m above floor; standing eyeHeightM is 1.65 m -> 0.75 m travel catches eyes. */
export const CEILING_SPIKE_REST_HEIGHT_M = 2.4;

/** Planning rate for escape rising sand: ~20 s to reach standing eye height (1.65 m) if walker stops. */
export const ESCAPE_SAND_RISE_RATE_MPS = 1.65 / 20.0;

/**
 * Logged per-room sand rise rates (m/s) for a walker who stops or turns back in the escape
 * (kit/08-BUILD-ORDER.md, Phase 4, step 2; kit/02-SUBJECT.md, How danger works).
 * Each rate gives ~20 s to reach standing eye height (1.65 m) from 0 m.
 */
export const ESCAPE_ROOM_SAND_RISE_MPS: Record<Exclude<EscapeRoomId, 'outside'>, number> = {
  burial: 0.086,   // 19.19 s to 1.65 m
  gallery: 0.0825, // 20.00 s to 1.65 m
  keyroom: 0.088,  // 18.75 s to 1.65 m
  bridge: 0.0825,  // 20.00 s to 1.65 m (ledges only; never rises on span)
  pillars: 0.08,   // 20.63 s to 1.65 m
  ramp: 0.085,     // 19.41 s to 1.65 m
};

/** Time stalled / turning back on escape bridge span before stone breaks beneath walker. */
export const ESCAPE_BRIDGE_STALL_FALL_S = 2.5;

export interface EscapeBladeDropSpec {
  readonly index: 0 | 1 | 2 | 3;
  readonly name: string;
  readonly bladeZ: number;
  readonly triggerWalkerZ: number;
  readonly landingPos: Vec3;
}

/**
 * Logged drop schedule for the four pendulum blades in Area 5 during the escape.
 * Going out (+z), the walker encounters blades 4 -> 3 -> 2 -> 1; each drops into the
 * 12 m shaft when the walker is 2.2 m ahead of it, landing on the shaft floor (y = -15.15).
 */
export const ESCAPE_BLADE_DROPS: readonly EscapeBladeDropSpec[] = [
  { index: 3, name: 'Bronze blade 4', bladeZ: -61.9, triggerWalkerZ: -64.1, landingPos: [0, -15.15, -61.9] },
  { index: 2, name: 'Bronze blade 3', bladeZ: -60.4, triggerWalkerZ: -62.6, landingPos: [0, -15.15, -60.4] },
  { index: 1, name: 'Bronze blade 2', bladeZ: -58.9, triggerWalkerZ: -61.1, landingPos: [0, -15.15, -58.9] },
  { index: 0, name: 'Bronze blade 1', bladeZ: -57.4, triggerWalkerZ: -59.6, landingPos: [0, -15.15, -57.4] },
] as const;

export interface EscapeFallingPieceSpec {
  readonly id: string;
  readonly kind: 'king' | 'column' | 'ceiling_chunk';
  readonly room: Exclude<EscapeRoomId, 'outside'>;
  readonly name: string;
  readonly triggerWalkerZ: number;
  readonly landingPos: Vec3;
  /** Axis-aligned horizontal half-extents [halfX, halfZ] at rest for walker-cylinder clearance check. */
  readonly halfExtentsXZ: readonly [number, number];
  readonly note: string;
}

/** Logged pre-broken gallery kings that topple in Area 7 while keeping the aisle passable. */
export const ESCAPE_FALLEN_KINGS: readonly EscapeFallingPieceSpec[] = [
  {
    id: 'king_fallen_aisle',
    kind: 'king',
    room: 'gallery',
    name: 'Fallen king across the aisle (King 2 in S12)',
    triggerWalkerZ: -104.5,
    landingPos: [0.677, -3.15, -101.137],
    halfExtentsXZ: [1.55, 0.72],
    note: 'Lands across right-center aisle; leaves left bypass x in [-2.6, -1.0] open.',
  },
  {
    id: 'king_toppling_left',
    kind: 'king',
    room: 'gallery',
    name: 'Toppling king on left flank (S12)',
    triggerWalkerZ: -102.0,
    landingPos: [-2.35, -3.15, -97.222],
    halfExtentsXZ: [1.05, 0.55],
    note: 'Pivots from [-1.158, -3.5, -97.222] toward left wall; leaves x in [-0.9, +2.0] open.',
  },
] as const;

/** Logged Hall of Pillars (Area 4) columns that come down in the escape, keeping the central aisle clear. */
export const ESCAPE_FALLEN_COLUMNS: readonly EscapeFallingPieceSpec[] = [
  {
    id: 'column_left_3',
    kind: 'column',
    room: 'pillars',
    name: 'Column, left 3 (base [-3.9, -3.5, -42.5])',
    triggerWalkerZ: -49.5,
    landingPos: [-2.35, -2.6, -40.2],
    halfExtentsXZ: [0.9, 2.8],
    note: 'Falls along left aisle flank; leaves central aisle x in [-1.45, +3.0] passable.',
  },
  {
    id: 'column_right_2',
    kind: 'column',
    room: 'pillars',
    name: 'Column, right 2 (base [3.9, -3.5, -37.0])',
    triggerWalkerZ: -43.5,
    landingPos: [2.35, -2.6, -34.7],
    halfExtentsXZ: [0.9, 2.8],
    note: 'Falls along right aisle flank; leaves central aisle x in [-3.0, +1.45] passable.',
  },
  {
    id: 'column_left_1',
    kind: 'column',
    room: 'pillars',
    name: 'Column, left 1 (base [-3.9, -3.5, -31.5])',
    triggerWalkerZ: -36.5,
    landingPos: [-2.45, -2.6, -29.8],
    halfExtentsXZ: [0.9, 1.8],
    note: 'Falls along left flank near ramp foot; leaves central aisle x in [-1.55, +3.0] passable.',
  },
] as const;

/** Logged ceiling chunks that drop beside the escape path (never on the walker). */
export const ESCAPE_CEILING_CHUNKS: readonly EscapeFallingPieceSpec[] = [
  {
    id: 'chunk_burial_east',
    kind: 'ceiling_chunk',
    room: 'burial',
    name: 'Burial chamber ceiling block',
    triggerWalkerZ: -111.0,
    landingPos: [1.85, -3.2, -108.5],
    halfExtentsXZ: [0.45, 0.45],
    note: 'Drops on east flank of burial chamber, clear of central sprint path.',
  },
  {
    id: 'chunk_gallery_right',
    kind: 'ceiling_chunk',
    room: 'gallery',
    name: 'Gallery painted ceiling chunk 1',
    triggerWalkerZ: -95.0,
    landingPos: [1.95, -3.2, -91.0],
    halfExtentsXZ: [0.48, 0.48],
    note: 'Drops beside right pillars, clear of central aisle.',
  },
  {
    id: 'chunk_gallery_left',
    kind: 'ceiling_chunk',
    room: 'gallery',
    name: 'Gallery painted ceiling chunk 2',
    triggerWalkerZ: -85.0,
    landingPos: [-1.95, -3.2, -80.5],
    halfExtentsXZ: [0.48, 0.48],
    note: 'Drops beside left pillars, clear of central aisle.',
  },
  {
    id: 'chunk_pillars_right',
    kind: 'ceiling_chunk',
    room: 'pillars',
    name: 'Hall of pillars ceiling block',
    triggerWalkerZ: -51.0,
    landingPos: [2.1, -3.2, -46.5],
    halfExtentsXZ: [0.5, 0.5],
    note: 'Drops near right column row, clear of central aisle.',
  },
  {
    id: 'chunk_ramp_left',
    kind: 'ceiling_chunk',
    room: 'ramp',
    name: 'Entry ramp lintel chunk 1',
    triggerWalkerZ: -25.0,
    landingPos: [-1.55, -2.1, -18.0],
    halfExtentsXZ: [0.4, 0.4],
    note: 'Drops against left ramp wall, clear of center climb.',
  },
  {
    id: 'chunk_ramp_right',
    kind: 'ceiling_chunk',
    room: 'ramp',
    name: 'Entry ramp lintel chunk 2',
    triggerWalkerZ: -12.0,
    landingPos: [1.55, -0.75, -7.0],
    halfExtentsXZ: [0.4, 0.4],
    note: 'Drops against right ramp wall, clear of center climb.',
  },
] as const;

export const ALL_ESCAPE_FALLING_PIECES: readonly EscapeFallingPieceSpec[] = [
  ...ESCAPE_FALLEN_KINGS,
  ...ESCAPE_FALLEN_COLUMNS,
  ...ESCAPE_CEILING_CHUNKS,
];

/**
 * Checks whether any active falling piece in the escape intersects the walker's upright cylinder
 * (radius = walk.bodyWidthM / 2 = 0.2 m). Returns the IDs of any intersecting pieces (must be empty).
 */
export function findFallingPieceWalkerHits(
  walkerPos: Vec3,
  walkerRadiusM: number,
  m: MechanismState,
): string[] {
  if (!m.escapeActive) return [];
  const hits: string[] = [];
  const [wx, , wz] = walkerPos;
  const checkPiece = (p: EscapeFallingPieceSpec): void => {
    // Order 206: match rounded horizontal collider (circle / stadium) so sliding around a corner never false-hits.
    const r = Math.min(p.halfExtentsXZ[0], p.halfExtentsXZ[1]);
    const ihx = p.halfExtentsXZ[0] - r;
    const ihz = p.halfExtentsXZ[1] - r;
    const cx = Math.max(p.landingPos[0] - ihx, Math.min(wx, p.landingPos[0] + ihx));
    const cz = Math.max(p.landingPos[2] - ihz, Math.min(wz, p.landingPos[2] + ihz));
    if (Math.hypot(wx - cx, wz - cz) < walkerRadiusM + r) {
      hits.push(p.id);
    }
  };
  for (let i = 0; i < m.escapeKingsToppled && i < ESCAPE_FALLEN_KINGS.length; i++) {
    checkPiece(ESCAPE_FALLEN_KINGS[i]);
  }
  for (let i = 0; i < m.escapePillarsFallen && i < ESCAPE_FALLEN_COLUMNS.length; i++) {
    checkPiece(ESCAPE_FALLEN_COLUMNS[i]);
  }
  for (const chunk of ESCAPE_CEILING_CHUNKS) {
    if (wz >= chunk.triggerWalkerZ) {
      checkPiece(chunk);
    }
  }
  return hits;
}

/** Gallery z threshold where scorpion emerges (right pillar 7, world/layout.json & kit/02-SUBJECT.md). */
export const SCORPION_TRIGGER_Z = -94.85;
export const SCORPION_REST_POS: Vec3 = [-2.3, -2.9, -103.4];
export const SCORPION_FIGHT_POS: Vec3 = [0.0, -2.9, -98.8];

/** Escape room entry Z thresholds going outward (+z direction). */
export const ESCAPE_ROOM_THRESHOLDS: Record<Exclude<EscapeRoomId, 'burial'>, number> = {
  gallery: -104.5,
  keyroom: -70.0,
  bridge: -65.0,
  pillars: -53.0,
  ramp: -28.0,
  outside: 0.0,
};

/** The escape's room at a depth z into the tomb, by the thresholds above (a thing's room, as the walker's is found). */
export function escapeRoomAtZ(z: number): EscapeRoomId {
  if (z >= ESCAPE_ROOM_THRESHOLDS.outside) return 'outside';
  if (z >= ESCAPE_ROOM_THRESHOLDS.ramp) return 'ramp';
  if (z >= ESCAPE_ROOM_THRESHOLDS.pillars) return 'pillars';
  if (z >= ESCAPE_ROOM_THRESHOLDS.bridge) return 'bridge';
  if (z >= ESCAPE_ROOM_THRESHOLDS.keyroom) return 'keyroom';
  if (z >= ESCAPE_ROOM_THRESHOLDS.gallery) return 'gallery';
  return 'burial';
}

export const ESCAPE_ROOM_ORDER: readonly EscapeRoomId[] = [
  'burial',
  'gallery',
  'keyroom',
  'bridge',
  'pillars',
  'ramp',
  'outside',
] as const;

export function createInitialMechanismState(seed: number): MechanismState {
  const rng = new SeededRandom(seed);
  // creatures.scorpion.hitsToFall: "three or four" drawn from the seed.
  const hitsRequired = rng.stream('scorpion').int(2) === 0 ? 3 : 4;

  return {
    campMapRead: false,
    campMapLocation: 'table',
    campMapPosition: [CAMP_MAP_REST[0], CAMP_MAP_REST[1], CAMP_MAP_REST[2]],
    campMapYaw: 0,
    campClosedCratesOpened: 0,
    campCrateLidsOpen: [false, false, false, false, false],

    doorSealBrushed: false,
    doorSunDiscFitted: false,
    doorSunDiscTurned: false,
    tombDoorOpenProgress: 0,

    rampBrazierLit: false,
    rampWallTorchesLit: [false, false, false],
    dartStonePressed: false,
    dartsFired: false,
    rampDartsFiredAtS: null,
    rampTrapRearmAtS: null,
    rampSmallCreaturesScattered: false,

    pillarsOilLit: false,
    pillarsOilFireProgress: 0,
    mirrorsAligned: [false, false, false, false],
    pillarsSmallScorpionsScattered: [false, false, false, false],
    bridgeSmallScorpionsScattered: [false, false, false],
    sunBeamHitsSeal: false,
    pillarsFarDoorOpenProgress: 0,

    treasuryChestOpened: false,
    treasuryJewelTaken: false,
    treasuryWallBrushed: false,
    treasurySmallCreaturesScattered: false,

    bridgeOilBasinLit: false,
    bridgeGutterFireProgress: 0,
    bridgeFarBowlsLit: false,
    bridgeChainPulled: false,
    bridgeSwingProgress: 0,
    bladeAnglesRad: [
      Math.sin(BLADE_PHASES_RAD[0]) * BLADE_MAX_ANGLE_RAD,
      Math.sin(BLADE_PHASES_RAD[1]) * BLADE_MAX_ANGLE_RAD,
      Math.sin(BLADE_PHASES_RAD[2]) * BLADE_MAX_ANGLE_RAD,
      Math.sin(BLADE_PHASES_RAD[3]) * BLADE_MAX_ANGLE_RAD,
    ],
    bladeFallen: [false, false, false, false],

    keyRoomWallTorchesLit: [false, false],
    keyRoomSmallCreaturesScattered: false,
    keyRoomSmallCreaturesScatteredAtS: -1,
    keyTaken: false,
    keyRoomTrapActive: false,
    keyRoomDoorsDropped: false,
    keyRoomDoorsLockedOpen: false,
    keyRoomGearsJammed: false,
    keyRoomCeilingDropM: 0,
    keyRoomDoorDropProgress: 0,

    galleryTorchesLit: new Array(16).fill(false),
    gallerySmallScorpionsScattered: false,
    scorpionEmerged: false,
    scorpionDefeated: false,
    scorpionHitsTaken: 0,
    scorpionHitsRequired: hitsRequired,
    scorpionPosition: [...SCORPION_REST_POS],
    scorpionTailRaised: false,
    scorpionStrikeCooldownS: 0,
    scorpionApproachCueActive: false,
    scorpionApproachCueShown: false,
    scorpionSetBackCueActive: false,

    burialOilLit: false,
    burialOilFireProgress: 0,
    burialSmallCreaturesScattered: false,
    burialSmallCreaturesScatteredAtS: -1,
    sarcophagusUnlocked: false,
    sarcophagusLidOpenProgress: 0,
    maskLifted: false,

    escapeActive: false,
    escapeFurthestRoom: 'burial',
    escapeSandLevelM: {
      burial: 0,
      gallery: 0,
      keyroom: 0,
      bridge: 0,
      pillars: 0,
      ramp: 0,
    },
    escapeRoomEntrySandM: {
      burial: 0,
      gallery: 0,
      keyroom: 0,
      bridge: 0,
      pillars: 0,
      ramp: 0,
    },
    escapeBridgeSegmentsBroken: 0,
    escapeBridgeStallS: 0,
    escapeKingsToppled: 0,
    escapePillarsFallen: 0,
    escapeTombFrontCollapseProgress: 0,
  };
}

export function cloneMechanismState(m: MechanismState): MechanismState {
  return {
    ...m,
    campMapPosition: [...m.campMapPosition],
    campCrateLidsOpen: [...m.campCrateLidsOpen],
    rampWallTorchesLit: [...m.rampWallTorchesLit],
    mirrorsAligned: [...m.mirrorsAligned],
    pillarsSmallScorpionsScattered: [...m.pillarsSmallScorpionsScattered],
    bridgeSmallScorpionsScattered: [...m.bridgeSmallScorpionsScattered],
    bladeAnglesRad: [...m.bladeAnglesRad],
    bladeFallen: [...m.bladeFallen],
    keyRoomWallTorchesLit: [...m.keyRoomWallTorchesLit],
    galleryTorchesLit: m.galleryTorchesLit.slice(),
    scorpionPosition: [...m.scorpionPosition],
    escapeSandLevelM: { ...m.escapeSandLevelM },
    escapeRoomEntrySandM: { ...m.escapeRoomEntrySandM },
  };
}

/** Returns the horizontal X centre of blade `index` (0..3) at its current swing angle. */
export function bladeTipX(angleRad: number, chainLengthM = 4.2): number {
  return Math.sin(angleRad) * chainLengthM;
}

/** Check if the four mirrors are all aligned to bounce sunlight onto the far door seal. */
export function areAllMirrorsAligned(m: MechanismState): boolean {
  return m.mirrorsAligned.every(Boolean);
}

/** Seconds the fire takes from the bridge room's oil basin to its two far bowls (world/layout.json: 4 s, CHOSEN). */
export const BRIDGE_GUTTER_FIRE_SECONDS = 4.0;

/** Update continuous deterministic mechanism animations on every fixed tick. */
export function stepMechanisms(
  m: MechanismState,
  dtSeconds: number,
  elapsedSeconds: number,
  walkerPos: Vec3,
  walkerMovingTowardExit: boolean,
  walkerOnBridgeSpan: boolean,
): void {
  // Area 2: Tomb door slab grinds down over 8 s once sun disc is turned
  if (m.doorSunDiscTurned && m.tombDoorOpenProgress < 1) {
    m.tombDoorOpenProgress = Math.min(1, m.tombDoorOpenProgress + dtSeconds / 8.0);
  }

  // Area 4: Oil trough fire races round hall in 6 s
  if (m.pillarsOilLit && m.pillarsOilFireProgress < 1) {
    m.pillarsOilFireProgress = Math.min(1, m.pillarsOilFireProgress + dtSeconds / 6.0);
  }

  // Area 4: Far door leaves slide apart once sun beam hits seal
  if (m.sunBeamHitsSeal && m.pillarsFarDoorOpenProgress < 1) {
    m.pillarsFarDoorOpenProgress = Math.min(1, m.pillarsFarDoorOpenProgress + dtSeconds / 3.0);
  }

  // Area 5: Fire runs from the lit basin along the gutter to the two far bowls in 4 s (world/layout.json, CHOSEN)
  if (m.bridgeFarBowlsLit) {
    m.bridgeGutterFireProgress = 1;
  } else if (m.bridgeOilBasinLit) {
    m.bridgeGutterFireProgress = Math.min(1, m.bridgeGutterFireProgress + dtSeconds / BRIDGE_GUTTER_FIRE_SECONDS);
    if (m.bridgeGutterFireProgress >= 1) m.bridgeFarBowlsLit = true;
  }

  // Area 5: Bridge swings into place in 6 s once chain is pulled
  if (m.bridgeChainPulled && m.bridgeSwingProgress < 1) {
    m.bridgeSwingProgress = Math.min(1, m.bridgeSwingProgress + dtSeconds / 6.0);
  }

  // Area 5: Four swinging blades oscillate out of step until they fall in the escape
  for (let i = 0; i < 4; i++) {
    if (!m.bladeFallen[i]) {
      m.bladeAnglesRad[i] =
        Math.sin(elapsedSeconds * BLADE_OMEGA_RAD_S + BLADE_PHASES_RAD[i]) * BLADE_MAX_ANGLE_RAD;
    }
  }

  // Area 6: Key room doors & spiked ceiling
  if (m.keyRoomTrapActive && !m.keyRoomGearsJammed) {
    m.keyRoomDoorDropProgress = Math.min(1, m.keyRoomDoorDropProgress + dtSeconds / 1.0);
    m.keyRoomCeilingDropM += CEILING_DROP_SPEED_MPS * dtSeconds;
  } else if (m.keyRoomDoorsLockedOpen) {
    // Both slabs lift and lock open; ceiling stays where it stopped
    m.keyRoomDoorDropProgress = Math.max(0, m.keyRoomDoorDropProgress - dtSeconds / 3.0);
  }

  // Area 7: Scorpion emergence trigger (right pillar 7 torch lit OR walker passes z <= -94.85;
  // after a strike set-back, lit torches stay lit and re-emergence waits for walker to pass z <= -94.85).
  const rightPillar7Index = 13; // 0..7 left pillars 2..9, 8..15 right pillars 2..9 -> right pillar 7 is index 13
  const passedTriggerZ = walkerPos[2] <= SCORPION_TRIGGER_Z && walkerPos[2] >= -104.5;
  if (
    !m.scorpionEmerged &&
    !m.scorpionDefeated &&
    (passedTriggerZ || (!m.scorpionReemergeOnPass && m.galleryTorchesLit[rightPillar7Index]))
  ) {
    m.scorpionEmerged = true;
    m.scorpionReemergeOnPass = false;
    m.scorpionPosition = [...SCORPION_FIGHT_POS];
  }
  if (m.scorpionEmerged && !m.scorpionDefeated) {
    m.scorpionStrikeCooldownS = Math.max(0, m.scorpionStrikeCooldownS - dtSeconds);
    // Deterministic telegraph: tail lifts periodically before striking
    const cycle = elapsedSeconds % 3.0;
    m.scorpionTailRaised = cycle >= 1.5 && cycle < 2.4;
  } else {
    m.scorpionTailRaised = false;
  }

  // Area 8: Oil fire races from front short troughs to back wall channel over 5 s (Point 14)
  if (m.burialOilLit && m.burialOilFireProgress < 1) {
    m.burialOilFireProgress = Math.min(1, m.burialOilFireProgress + dtSeconds / BURIAL_OIL_FIRE_SECONDS);
  }

  // Area 8: Sarcophagus lid slides aside
  if (m.sarcophagusUnlocked && m.sarcophagusLidOpenProgress > 0 && m.sarcophagusLidOpenProgress < 1) {
    m.sarcophagusLidOpenProgress = Math.min(1, m.sarcophagusLidOpenProgress + dtSeconds / 6.0);
  }

  // Area 9: Escape dynamics
  if (m.escapeActive) {
    // Advance furthest room reached going out (+z) — never moves back
    const currentIdx = ESCAPE_ROOM_ORDER.indexOf(m.escapeFurthestRoom);
    for (let i = currentIdx + 1; i < ESCAPE_ROOM_ORDER.length; i++) {
      const candidate = ESCAPE_ROOM_ORDER[i] as Exclude<EscapeRoomId, 'burial'>;
      if (walkerPos[2] >= ESCAPE_ROOM_THRESHOLDS[candidate]) {
        m.escapeFurthestRoom = candidate;
        if (candidate !== 'outside') {
          m.escapeRoomEntrySandM[candidate] = m.escapeSandLevelM[candidate];
        }
      }
    }

    // Blades drop into shaft before walker reaches each on the way out (+z)
    if (walkerPos[2] >= -65.0 && walkerPos[2] <= -54.0) {
      for (const drop of ESCAPE_BLADE_DROPS) {
        if (walkerPos[2] >= drop.triggerWalkerZ) {
          m.bladeFallen[drop.index] = true;
        }
      }
    }

    // Bridge span breaks piece by piece behind walker from far-ledge end (-63.5 -> -56.0)
    if (walkerOnBridgeSpan) {
      const progressAcross = Math.max(0, Math.min(1, (walkerPos[2] - -63.5) / 7.5));
      m.escapeBridgeSegmentsBroken = Math.max(
        m.escapeBridgeSegmentsBroken,
        Math.min(4, Math.floor(progressAcross * 5)),
      );
      if (walkerMovingTowardExit) {
        m.escapeBridgeStallS = Math.max(0, m.escapeBridgeStallS - dtSeconds * 0.5);
      } else {
        m.escapeBridgeStallS += dtSeconds;
      }
    } else {
      // Once the walker clears onto the near ledge (z >= -56.0), the final span segment breaks away behind them
      if (walkerPos[2] >= -56.0 && m.escapeFurthestRoom !== 'burial' && m.escapeFurthestRoom !== 'gallery' && m.escapeFurthestRoom !== 'keyroom') {
        m.escapeBridgeSegmentsBroken = 5;
      }
      m.escapeBridgeStallS = 0;
    }

    // Visual collapse milestones (triggered by walker position; never land on walker; aisle stays passable)
    if (walkerPos[2] >= -104.5 && walkerPos[2] < -70.0) {
      let kings = 0;
      for (const k of ESCAPE_FALLEN_KINGS) {
        if (walkerPos[2] >= k.triggerWalkerZ) kings += 1;
      }
      m.escapeKingsToppled = Math.max(m.escapeKingsToppled, kings);
    }
    if (walkerPos[2] >= -53.0 && walkerPos[2] < -28.0) {
      let cols = 0;
      for (const c of ESCAPE_FALLEN_COLUMNS) {
        if (walkerPos[2] >= c.triggerWalkerZ) cols += 1;
      }
      m.escapePillarsFallen = Math.max(m.escapePillarsFallen, cols);
    }

    // Tomb front follows the walker, not a clock:
    // Doorway stays open while walker exits (z <= 3.2, clear of boulder heap z in [0.3, 3.0]),
    // then collapses behind them monotonically as they move into the canyon court (z = 3.2 -> 8.2).
    if (walkerPos[2] > 3.2) {
      const targetCollapse = Math.min(1, (walkerPos[2] - 3.2) / 5.0);
      m.escapeTombFrontCollapseProgress = Math.max(
        m.escapeTombFrontCollapseProgress,
        targetCollapse,
      );
    }

    // Rising sand in the room where the walker stands (never on bridge span, never outside doorway):
    // Gains on a walker who stops or turns back at that room's logged rate (~20 s to 1.65 m eye height);
    // Never catches a walker who keeps moving toward the way out, however slowly.
    const walkerRoom = escapeRoomAtZ(walkerPos[2]);
    if (walkerRoom !== 'outside' && !walkerOnBridgeSpan) {
      if (walkerMovingTowardExit) {
        // Gentle atmospheric rise capped well below eye height (0.45 m) while moving toward exit
        const lv = m.escapeSandLevelM[walkerRoom];
        // Rulings 538tz, 538um: in every room, sand that rose over the cap eases down to it at 0.5 m/s, never more than 0.01 m a tick
        m.escapeSandLevelM[walkerRoom] = lv > 0.45
          ? Math.max(0.45, lv - Math.min(0.01, dtSeconds * 0.5))
          : Math.min(0.45, lv + dtSeconds * 0.02);
      } else {
        m.escapeSandLevelM[walkerRoom] += ESCAPE_ROOM_SAND_RISE_MPS[walkerRoom] * dtSeconds;
      }
    }
  }
}

/** Reset key room after spiked ceiling set-back (doors up, ceiling at rest, key back on pedestal, gears free; lit torches stay lit). */
export function resetKeyRoomAfterCeilingSetBack(m: MechanismState): void {
  m.keyTaken = false;
  m.keyRoomTrapActive = false;
  m.keyRoomDoorsDropped = false;
  m.keyRoomDoorsLockedOpen = false;
  m.keyRoomGearsJammed = false;
  m.keyRoomCeilingDropM = 0;
  m.keyRoomDoorDropProgress = 0;
}

/** Reset scorpion after strike set-back (whole again in dark end bay, hits reset; lit torches stay lit). */
export function resetScorpionAfterSetBack(m: MechanismState): void {
  m.scorpionEmerged = false;
  m.scorpionDefeated = false;
  m.scorpionHitsTaken = 0;
  m.scorpionPosition = [...SCORPION_REST_POS];
  m.scorpionTailRaised = false;
  m.scorpionStrikeCooldownS = 0;
  m.scorpionReemergeOnPass = true;
  m.scorpionApproachCueActive = false;
  m.scorpionApproachCueShown = false;
  m.scorpionSetBackCueActive = true;
}

/** Reset an escape room to how it stood when the walker entered it on the way out. */
export function resetEscapeRoomAfterSetBack(m: MechanismState, room: Exclude<EscapeRoomId, 'outside'>): void {
  m.escapeSandLevelM[room] = m.escapeRoomEntrySandM[room];
  if (room === 'bridge') {
    m.escapeBridgeSegmentsBroken = 0;
    m.escapeBridgeStallS = 0;
    m.bladeFallen = [false, false, false, false];
  } else if (room === 'gallery') {
    m.escapeKingsToppled = 0;
  } else if (room === 'pillars') {
    m.escapePillarsFallen = 0;
  }
}
