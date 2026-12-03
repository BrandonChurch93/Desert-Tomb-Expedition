// All mechanisms from the Phase 1 state table (src/walk/state-table.json) and kit/02-SUBJECT.md.
// Pure deterministic state + tick advancement. No wall clock, no Math.random.

import { SeededRandom } from '../core/random';
import type { Vec3 } from '../walk/state-table';

export type EscapeRoomId = 'burial' | 'gallery' | 'keyroom' | 'bridge' | 'pillars' | 'ramp' | 'outside';

export interface MechanismState {
  // Area 1: Camp
  campMapRead: boolean;
  campClosedCratesOpened: number;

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

  // Area 4: Hall of pillars
  pillarsOilLit: boolean;
  /** 0..1 progress of fire racing round both troughs. */
  pillarsOilFireProgress: number;
  /** 4 bronze mirrors (SP7), each true when turned to align sun beam. */
  mirrorsAligned: [boolean, boolean, boolean, boolean];
  sunBeamHitsSeal: boolean;
  /** 0 = closed, 1 = both leaves slid apart 1.4 m each. */
  pillarsFarDoorOpenProgress: number;

  // Area 4a: Treasury (optional)
  treasuryChestOpened: boolean;
  treasuryJewelTaken: boolean;
  treasuryWallBrushed: boolean;
  treasurySmallCreaturesScattered: boolean;

  // Area 5: Blade bridge
  bridgeOilBasinLit: boolean;
  bridgeFarBowlsLit: boolean;
  bridgeChainPulled: boolean;
  /** 0 = swung away, 1 = swung into place across shaft. */
  bridgeSwingProgress: number;
  /** Four half-moon blades' pendulum angles in radians (out of step). */
  bladeAnglesRad: [number, number, number, number];
  /** True when each blade has fallen into the shaft during the escape. */
  bladeFallen: [boolean, boolean, boolean, boolean];

  // Area 6: Key room
  keyRoomWallTorchesLit: [boolean, boolean];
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
  scorpionEmerged: boolean;
  scorpionDefeated: boolean;
  scorpionHitsTaken: number;
  scorpionHitsRequired: number;
  scorpionPosition: Vec3;
  scorpionTailRaised: boolean;
  scorpionStrikeCooldownS: number;

  // Area 8: Burial chamber
  burialOilLit: boolean;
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
/** Maximum pendulum swing angle (rad). */
export const BLADE_MAX_ANGLE_RAD = 0.85;

/** Planning rate for key room spiked ceiling: 0.75 m travel to standing eye height in 20 s. */
export const CEILING_DROP_SPEED_MPS = 0.75 / 20.0;
/** Spike tips start 2.4 m above floor; standing eyeHeightM is 1.65 m -> 0.75 m travel catches eyes. */
export const CEILING_SPIKE_REST_HEIGHT_M = 2.4;

/** Planning rate for escape rising sand: ~20 s to reach standing eye height (1.65 m) if walker stops. */
export const ESCAPE_SAND_RISE_RATE_MPS = 1.65 / 20.0;
/** Time stalled / turning back on escape bridge span before stone breaks beneath walker. */
export const ESCAPE_BRIDGE_STALL_FALL_S = 2.5;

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
  if (z > ESCAPE_ROOM_THRESHOLDS.outside) return 'outside';
  if (z > ESCAPE_ROOM_THRESHOLDS.ramp) return 'ramp';
  if (z > ESCAPE_ROOM_THRESHOLDS.pillars) return 'pillars';
  if (z > ESCAPE_ROOM_THRESHOLDS.bridge) return 'bridge';
  if (z > ESCAPE_ROOM_THRESHOLDS.keyroom) return 'keyroom';
  if (z > ESCAPE_ROOM_THRESHOLDS.gallery) return 'gallery';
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
    campClosedCratesOpened: 0,

    doorSealBrushed: false,
    doorSunDiscFitted: false,
    doorSunDiscTurned: false,
    tombDoorOpenProgress: 0,

    rampBrazierLit: false,
    rampWallTorchesLit: [false, false, false],
    dartStonePressed: false,
    dartsFired: false,

    pillarsOilLit: false,
    pillarsOilFireProgress: 0,
    mirrorsAligned: [false, false, false, false],
    sunBeamHitsSeal: false,
    pillarsFarDoorOpenProgress: 0,

    treasuryChestOpened: false,
    treasuryJewelTaken: false,
    treasuryWallBrushed: false,
    treasurySmallCreaturesScattered: false,

    bridgeOilBasinLit: false,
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
    keyTaken: false,
    keyRoomTrapActive: false,
    keyRoomDoorsDropped: false,
    keyRoomDoorsLockedOpen: false,
    keyRoomGearsJammed: false,
    keyRoomCeilingDropM: 0,
    keyRoomDoorDropProgress: 0,

    galleryTorchesLit: new Array(16).fill(false),
    scorpionEmerged: false,
    scorpionDefeated: false,
    scorpionHitsTaken: 0,
    scorpionHitsRequired: hitsRequired,
    scorpionPosition: [...SCORPION_REST_POS],
    scorpionTailRaised: false,
    scorpionStrikeCooldownS: 0,

    burialOilLit: false,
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
    rampWallTorchesLit: [...m.rampWallTorchesLit],
    mirrorsAligned: [...m.mirrorsAligned],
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

  // Area 7: Scorpion emergence trigger (right pillar 7 torch lit OR walker passes z <= -94.85)
  const rightPillar7Index = 13; // 0..7 left pillars 2..9, 8..15 right pillars 2..9 -> right pillar 7 is index 13
  if (
    !m.scorpionEmerged &&
    !m.scorpionDefeated &&
    (m.galleryTorchesLit[rightPillar7Index] || (walkerPos[2] <= SCORPION_TRIGGER_Z && walkerPos[2] >= -104.5))
  ) {
    m.scorpionEmerged = true;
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
      for (let i = 3; i >= 0; i--) {
        if (walkerPos[2] >= BLADE_Z_POSITIONS[i] - 2.2) {
          m.bladeFallen[i] = true;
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
      m.escapeBridgeStallS = 0;
    }

    // Visual collapse milestones (never land on walker; aisle stays passable)
    if (walkerPos[2] >= -104.5 && walkerPos[2] < -70.0) {
      m.escapeKingsToppled = 2;
    }
    if (walkerPos[2] >= -53.0 && walkerPos[2] < -28.0) {
      m.escapePillarsFallen = 2;
    }

    // Tomb front follows the walker: collapses & chokes doorway as walker gets out (z > 0.5)
    if (walkerPos[2] >= 0.5) {
      m.escapeTombFrontCollapseProgress = Math.min(
        1,
        m.escapeTombFrontCollapseProgress + dtSeconds / 2.5,
      );
    }

    // Rising sand in current escape room:
    // Gains on a walker who stops or turns back (~20 s to eye height);
    // Never catches a walker who keeps moving toward the way out, however slowly.
    if (m.escapeFurthestRoom !== 'outside' && !walkerOnBridgeSpan) {
      const room = m.escapeFurthestRoom;
      if (walkerMovingTowardExit) {
        // Gentle atmospheric rise capped well below eye height (0.45 m) while moving toward exit
        m.escapeSandLevelM[room] = Math.min(0.45, m.escapeSandLevelM[room] + dtSeconds * 0.02);
      } else {
        m.escapeSandLevelM[room] += ESCAPE_SAND_RISE_RATE_MPS * dtSeconds;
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
