// Pure, deterministic live-game sound event router (kit/12-SOUND.md §8).
// Diffs consecutive FullWalkState snapshots so every event plays once at the right moment.
// Zero DOM, zero WebAudio, zero Math.random, zero music, zero walker breath/effort,
// zero sound on floating pick-up messages (messages.sound === 'none').

import showcaseConfig from '../../config/showcase.json';
import { SeededRandom } from '../core/random';
import { escapeRoomAtZ } from '../scenes/mechanisms';
import type { FullWalkState } from '../walk/simulation';
import type { Vec3 } from '../walk/state-table';
import { hasPackCue } from './packs';

export interface SoundPlayEvent {
  cue: string;
  position: Vec3;
  spatial: boolean;
  gain?: number;
  reason: string;
  silent?: boolean;
}

export interface SoundLoopSpec {
  id: string;
  cue: string;
  position: Vec3;
  spatial: boolean;
  gain: number;
  silent?: boolean;
}

export interface SoundEventLogEntry {
  tick: number;
  elapsedSeconds: number;
  cue: string;
  kind: 'shot' | 'loop';
  position: Vec3;
  spatial: boolean;
  gain: number;
  reason: string;
  silent: boolean;
}

export interface SoundStepResult {
  plays: SoundPlayEvent[];
  loops: SoundLoopSpec[];
}

const STEP_LENGTH_M: number = (showcaseConfig as { walk?: { stepLengthM?: number } }).walk?.stepLengthM ?? 0.72;
const LIFE_GAP_MIN_S: number = (showcaseConfig as { mix?: { lifeGapSeconds?: { min?: number } } }).mix?.lifeGapSeconds?.min ?? 4;
const LIFE_GAP_MAX_S: number = (showcaseConfig as { mix?: { lifeGapSeconds?: { max?: number } } }).mix?.lifeGapSeconds?.max ?? 20;

const CAMP_LAMP_POS: Vec3 = [22, 1.2, 53];
const TOMB_DOOR_POS: Vec3 = [0, 0, 0];
const RAMP_BRAZIER_POS: Vec3 = [0, -2.5, -14];
const PILLARS_OIL_POS: Vec3 = [0, -2.7, -38];
const PILLARS_DOOR_POS: Vec3 = [0, -2.7, -48];
const BRIDGE_POS: Vec3 = [0, -3.5, -59.5];
const KEYROOM_POS: Vec3 = [0, -3.5, -68];
const SARCOPHAGUS_POS: Vec3 = [0, -3.0, -110.5];
const TREASURY_EVENT_CUES: Readonly<Record<string, string>> = {
  treasury_pot_pickup: 'P07',
  treasury_pot_set_down: 'P08',
  treasury_pot_smash: 'P09',
  treasury_pot_prybar_break: 'P10',
  treasury_shards_scatter: 'P11',
  treasury_jar_break: 'P12',
  treasury_pot_roll: 'P13',
  treasury_pot_sand_land: 'P14',
  treasury_jar_lid_lift: 'P15',
  treasury_coins_drop: 'P17',
  treasury_coin_single_drop: 'P18',
  treasury_gold_cup_pickup: 'P20',
  treasury_gold_drop_stone: 'P21',
  treasury_hand_heap: 'P22',
  treasury_pile_slides: 'P23',
  sun_disc_knock: 'P05',
};

const SHARDS_BREAK_EVENTS = new Set([
  'treasury_pot_smash',
  'treasury_pot_prybar_break',
  'treasury_shards_scatter',
  'treasury_jar_break',
]);

function isOutsideArea(area: string, z: number, stateId?: string): boolean {
  return stateId === 'escape_canyon_mouth' || area === '1' || (area === '9' && escapeRoomAtZ(z) === 'outside');
}

function isSandArea(area: string, z: number): boolean {
  return area === '1' || area === '2' || area === '8' || (area === '9' && escapeRoomAtZ(z) === 'outside');
}

function isHeld(loc: string): boolean {
  return loc === 'main_hand' || loc === 'other_hand';
}

/** Pick footstep cue by current area and surface (kit/12-SOUND.md §8). */
export function footstepCueForState(s: FullWalkState): string {
  const area = String(s.areaId);
  const outside = isOutsideArea(area, s.walker.z, s.stateId);
  if (s.mechanisms.escapeActive) {
    if (area === '3' || (area === '9' && escapeRoomAtZ(s.walker.z) === 'ramp')) return 'F10';
    if (!outside && area !== '2') return 'F09';
  }
  if (outside) {
    // Wooden platform/crates sit near x in [19.5..24.5], z in [51.5..55.5]
    if (area === '1' && s.walker.x >= 19.5 && s.walker.x <= 24.5 && s.walker.z >= 51.5 && s.walker.z <= 55.5) {
      return 'F03';
    }
    return 'F01';
  }
  if (area === '2') return 'F02';
  if (area === '3') return 'F05';
  if (area === '5') return 'F06';
  if (area === '8') return 'F07';
  return 'F04';
}

function countTrue(arr: readonly boolean[]): number {
  let n = 0;
  for (let i = 0; i < arr.length; i++) if (arr[i]) n++;
  return n;
}

const SCORPION_TORCH_WARD_DIST_M = 3.8;
const SCORPION_TORCH_WARD_RELEASE_DIST_M = 5.5;

function scorpionTorchWardDist(s: FullWalkState): number {
  const m = s.mechanisms;
  if (!m.scorpionEmerged || m.scorpionDefeated || m.escapeActive || String(s.areaId) !== '7') return Infinity;
  const torch = s.tools.inventory.torch;
  if (!torch.lit || !isHeld(torch.location)) return Infinity;
  return Math.hypot(s.walker.x - m.scorpionPosition[0], s.walker.z - m.scorpionPosition[2]);
}

export class SoundEventRouter {
  private stepAccumM = 0;
  private scorpionStepAccumM = 0;
  private lastEventsLen = 0;
  private ceilingWindingAnnounced = false;
  private scorpionWardActive = false;
  private nextBladeGroanAtS = 0;
  private prevBladeVelSign = 0;
  private nextScorpionRestAtS = 0;
  private rng: SeededRandom;
  private rngSeq = 0;
  private nextLifeAtS: number;
  private treasuryShardsOnFloor = false;
  private prevLoopCues = new Map<string, string>();
  private eventLog: SoundEventLogEntry[] = [];
  private currentTick = 0;
  private currentElapsedSeconds = 0;
  private readonly initialSeed: number;
  private readonly onlyPackCues: boolean;

  constructor(opts: { seed?: number; onlyPackCues?: boolean } = {}) {
    this.initialSeed = opts.seed ?? showcaseConfig.seed;
    this.rng = new SeededRandom(this.initialSeed ^ 0x50a9d);
    this.onlyPackCues = opts.onlyPackCues ?? true;
    this.nextLifeAtS = LIFE_GAP_MIN_S + this.rng.at('life', this.rngSeq++) * (LIFE_GAP_MAX_S - LIFE_GAP_MIN_S);
  }

  reset(seed = showcaseConfig.seed): void {
    this.stepAccumM = 0;
    this.scorpionStepAccumM = 0;
    this.lastEventsLen = 0;
    this.ceilingWindingAnnounced = false;
    this.scorpionWardActive = false;
    this.nextBladeGroanAtS = 0;
    this.prevBladeVelSign = 0;
    this.nextScorpionRestAtS = 0;
    this.treasuryShardsOnFloor = false;
    this.prevLoopCues.clear();
    this.eventLog = [];
    this.rng = new SeededRandom(seed ^ 0x50a9d);
    this.rngSeq = 0;
    this.nextLifeAtS = LIFE_GAP_MIN_S + this.rng.at('life', this.rngSeq++) * (LIFE_GAP_MAX_S - LIFE_GAP_MIN_S);
  }

  getEventLog(): readonly SoundEventLogEntry[] {
    return this.eventLog;
  }

  clearEventLog(): void {
    this.eventLog = [];
  }

  private recordLog(entry: SoundEventLogEntry): void {
    this.eventLog.push(entry);
    if (this.eventLog.length > 4000) {
      this.eventLog.shift();
    }
  }

  private canEmit(cue: string): boolean {
    if (!cue || cue === 'U01' || cue === 'U02' || cue === 'H25') return false;
    return this.onlyPackCues ? hasPackCue(cue) : true;
  }

  private push(plays: SoundPlayEvent[], cue: string, position: Vec3, spatial: boolean, reason: string, gain?: number): void {
    if (!this.canEmit(cue)) return;
    const silent = !hasPackCue(cue);
    const pos: Vec3 = [position[0], position[1], position[2]];
    plays.push({
      cue,
      position: pos,
      spatial,
      reason,
      ...(gain !== undefined ? { gain } : {}),
      ...(silent ? { silent: true } : {}),
    });
    this.recordLog({
      tick: this.currentTick,
      elapsedSeconds: this.currentElapsedSeconds,
      cue,
      kind: 'shot',
      position: pos,
      spatial,
      gain: gain ?? 0.85,
      reason,
      silent,
    });
  }

  step(prev: FullWalkState | null, next: FullWalkState): SoundStepResult {
    const plays: SoundPlayEvent[] = [];
    const loops: SoundLoopSpec[] = [];
    this.currentTick = next.tick;
    this.currentElapsedSeconds = next.elapsedSeconds;
    const wPos: Vec3 = [next.walker.x, next.walker.y, next.walker.z];
    const headPos: Vec3 = [next.walker.x, next.walker.y + 1.6, next.walker.z];
    const area = String(next.areaId);

    // Full walk restart (e.g. restartAtEnd -> fresh WalkSimulation at tick 0): reset router & suppress end->start diff shots.
    if (prev && (next.tick < prev.tick || next.elapsedSeconds < prev.elapsedSeconds)) {
      this.reset(this.initialSeed);
      prev = null;
    }

    if (prev) {
      const pm = prev.mechanisms;
      const nm = next.mechanisms;
      const pi = prev.tools.inventory;
      const ni = next.tools.inventory;
      const isSetBack = next.danger.setBackCount > prev.danger.setBackCount;
      if (isSetBack) {
        this.scorpionStepAccumM = 0;
      }

      // 1. Footsteps every walk.stepLengthM of real horizontal movement (ignore teleports/set-backs),
      // plus immediate surface-matched feedback on every tracked-hands arm-swing step (Ruling 538rh / 494ra).
      const movedM = Math.hypot(next.walker.x - prev.walker.x, next.walker.z - prev.walker.z);
      const handStepFired = (next.walker.handSwingSteps ?? 0) > (prev.walker.handSwingSteps ?? 0);
      if (movedM > 1e-4 && movedM < 2.5 && next.danger.setBackCount === prev.danger.setBackCount) {
        this.stepAccumM += movedM;
        if (this.stepAccumM >= STEP_LENGTH_M || handStepFired) {
          this.stepAccumM = handStepFired ? 0 : this.stepAccumM % STEP_LENGTH_M;
          this.push(plays, footstepCueForState(next), wPos, true, 'footstep');
          if (area === '4a' && this.treasuryShardsOnFloor) {
            this.push(plays, 'F08', wPos, true, 'broken_pottery_underfoot');
          }
          this.push(plays, 'F11', wPos, false, 'clothes_and_kit', 0.35);
        }
      }

      // 2. Set-backs & return (Group U, from config/showcase.json danger.causes: U03/U04/U05)
      if (next.danger.setBackCount > prev.danger.setBackCount) {
        const rec = next.danger.lastSetBack;
        const cue = rec?.cue ?? 'U03';
        this.push(plays, cue, headPos, false, `setback:${rec?.id ?? 'unknown'}`);
      }
      if (prev.danger.flashRemainingSeconds > 0 && next.danger.flashRemainingSeconds <= 0) {
        this.push(plays, 'U06', headPos, false, 'setback_return');
      }

      // 3. Tools & pick-ups (suppressed on set-back frames so restoreToolsAfterSetBack emits no spurious holster/satchel/drop cues)
      if (!isSetBack) {
        if (!isHeld(pi.prybar.location) && isHeld(ni.prybar.location)) {
          if (pi.prybar.location === 'rides_at') {
            this.push(plays, 'H03', headPos, true, 'prybar_from_belt');
          } else {
            const fromCrate = pi.prybar.location === 'camp_crate';
            this.push(plays, fromCrate ? 'H01' : 'H14', headPos, true, fromCrate ? 'prybar_from_crate' : 'pickup_prybar');
          }
        }
        if (isHeld(pi.prybar.location) && ni.prybar.location === 'rides_at') {
          this.push(plays, 'H02', headPos, true, 'prybar_to_belt');
        }
        if (!isHeld(pi.torch.location) && isHeld(ni.torch.location)) {
          const cue = pi.torch.location === 'door_seal_holder' ? 'H20' : 'H23';
          this.push(plays, cue, headPos, true, cue === 'H20' ? 'torch_from_holder' : 'pickup_torch');
        }
        if (!pi.torch.lit && ni.torch.lit) {
          this.push(plays, 'H15', headPos, true, 'torch_lit_camp');
        }
        if (ni.torch.lit && isHeld(ni.torch.location)) {
          const yawDelta = Math.abs(Math.atan2(
            Math.sin(next.walker.yaw - prev.walker.yaw),
            Math.cos(next.walker.yaw - prev.walker.yaw),
          ));
          if (yawDelta >= 0.35) {
            this.push(plays, 'H16', headPos, true, 'torch_moved_air', 0.65);
          }
        }
        if (pi.torch.location !== 'door_seal_holder' && ni.torch.location === 'door_seal_holder') {
          this.push(plays, 'H19', headPos, true, 'torch_in_holder');
        }
        if (pi.torch.location !== 'ground' && ni.torch.location === 'ground') {
          this.push(plays, isSandArea(area, next.walker.z) ? 'H22' : 'H21', wPos, true, 'torch_dropped');
        }
        if (pi.disc.location === 'camp_crate' && ni.disc.location !== 'camp_crate') {
          this.push(plays, 'P04', headPos, true, 'pickup_disc');
          this.push(plays, 'P03', wPos, true, 'packing_straw');
        }
        if (pi.disc.location !== 'ground' && ni.disc.location === 'ground') {
          this.push(plays, isSandArea(area, next.walker.z) ? 'P28' : 'P06', wPos, true, isSandArea(area, next.walker.z) ? 'metal_dropped_sand' : 'bronze_dropped_stone');
        }
        if (pi.key.location !== 'ground' && ni.key.location === 'ground' && isSandArea(area, next.walker.z)) {
          this.push(plays, 'P28', wPos, true, 'metal_dropped_sand');
        }
        if (
          (pi.brush.location === 'rides_at' && isHeld(ni.brush.location)) ||
          (isHeld(pi.brush.location) && ni.brush.location === 'rides_at')
        ) {
          this.push(plays, 'H29', headPos, true, isHeld(ni.brush.location) ? 'brush_from_belt' : 'brush_to_belt');
        }
        if (pi.brush.location !== 'ground' && ni.brush.location === 'ground') {
          this.push(plays, 'H30', wPos, true, 'brush_dropped');
        }
        if (
          (pi.disc.location !== 'rides_at' && ni.disc.location === 'rides_at') ||
          (pi.disc.location === 'rides_at' && ni.disc.location !== 'rides_at') ||
          (pi.key.location !== 'rides_at' && ni.key.location === 'rides_at') ||
          (pi.key.location === 'rides_at' && ni.key.location !== 'rides_at')
        ) {
          this.push(plays, 'P29', headPos, true, 'satchel_item');
        }
        if (isHeld(pi.mask.location) && !isHeld(ni.mask.location)) {
          this.push(plays, ni.mask.location === 'ground' ? 'P27' : 'P26', wPos, true, ni.mask.location === 'ground' ? 'mask_dropped' : 'mask_set_down');
        }
        if (pm.campMapLocation === 'table' && nm.campMapLocation !== 'table') {
          this.push(plays, 'P01', headPos, true, 'map_unrolled');
          this.push(plays, 'P02', headPos, true, 'pickup_map');
        }
        if (nm.campClosedCratesOpened > pm.campClosedCratesOpened) {
          this.push(plays, 'H06', wPos, true, 'crate_pried_wood');
          this.push(plays, 'H09', wPos, true, 'crate_lid_levered');
          this.push(plays, 'P03', wPos, true, 'packing_straw');
        }
        if (pi.prybar.location !== 'ground' && ni.prybar.location === 'ground') {
          this.push(plays, isSandArea(area, next.walker.z) ? 'H12' : 'H13', wPos, true, 'prybar_dropped');
        }
      }

      // 4. Doors, traps, fire & mechanisms
      if (!pm.doorSealBrushed && nm.doorSealBrushed) {
        this.push(plays, 'H26', TOMB_DOOR_POS, true, 'door_seal_brushed');
        this.push(plays, 'H28', TOMB_DOOR_POS, true, 'swept_sand_runs_away');
      }
      if (!pm.doorSunDiscFitted && nm.doorSunDiscFitted) {
        this.push(plays, 'M01', TOMB_DOOR_POS, true, 'sun_disc_fitted');
        this.push(plays, 'P05', TOMB_DOOR_POS, true, 'sun_disc_knocks');
      }
      if (!pm.doorSunDiscTurned && nm.doorSunDiscTurned) {
        this.push(plays, 'M02', TOMB_DOOR_POS, true, 'sun_disc_turned');
        this.push(plays, 'M03', TOMB_DOOR_POS, true, 'sun_disc_lock_releases');
      }
      if (pm.tombDoorOpenProgress <= 0 && nm.tombDoorOpenProgress > 0) {
        this.push(plays, 'M04', TOMB_DOOR_POS, true, 'tomb_door_start');
      }
      if (pm.tombDoorOpenProgress < 1 && nm.tombDoorOpenProgress >= 1) {
        this.push(plays, 'M06', TOMB_DOOR_POS, true, 'tomb_door_stop');
        this.push(plays, 'M07', TOMB_DOOR_POS, true, 'tomb_breathes_out');
      }
      if (!pm.rampBrazierLit && nm.rampBrazierLit) {
        this.push(plays, 'H18', RAMP_BRAZIER_POS, true, 'ramp_brazier_lit');
      }
      if (countTrue(nm.rampWallTorchesLit) > countTrue(pm.rampWallTorchesLit)) {
        this.push(plays, 'H17', headPos, true, 'ramp_wall_torch_lit');
      }
      if (countTrue(nm.keyRoomWallTorchesLit) > countTrue(pm.keyRoomWallTorchesLit)) {
        this.push(plays, 'H17', headPos, true, 'keyroom_wall_torch_lit');
      }
      if (countTrue(nm.galleryTorchesLit) > countTrue(pm.galleryTorchesLit)) {
        this.push(plays, 'H17', headPos, true, 'gallery_wall_torch_lit');
      }
      if (!pm.dartStonePressed && nm.dartStonePressed) {
        this.push(plays, 'M08', wPos, true, 'dart_stone_sinks');
      }
      if (!pm.dartsFired && nm.dartsFired) {
        this.push(plays, 'M09', wPos, true, 'darts_fired');
        this.push(plays, 'M10', wPos, true, 'darts_hit_wall');
      }
      if (!pm.pillarsOilLit && nm.pillarsOilLit) {
        this.push(plays, 'M28', PILLARS_OIL_POS, true, 'pillars_oil_lit');
      }
      if (countTrue(nm.mirrorsAligned) > countTrue(pm.mirrorsAligned)) {
        this.push(plays, 'M11', wPos, true, 'mirror_aligned');
        this.push(plays, 'M12', wPos, true, 'mirror_settles');
      }
      if (pm.pillarsFarDoorOpenProgress <= 0 && nm.pillarsFarDoorOpenProgress > 0) {
        this.push(plays, 'M13', PILLARS_DOOR_POS, true, 'pillars_door_crack');
        this.push(plays, 'M14', PILLARS_DOOR_POS, true, 'pillars_door_open');
      }
      if (!pm.treasuryChestOpened && nm.treasuryChestOpened) {
        this.push(plays, 'H10', wPos, true, 'treasury_chest_forced');
        this.push(plays, 'H11', wPos, true, 'treasury_chest_opened');
      }
      if (!pm.treasuryJewelTaken && nm.treasuryJewelTaken) {
        this.push(plays, 'P19', headPos, true, 'treasury_jewel_taken');
        this.push(plays, 'P16', headPos, true, 'treasury_coins_handful');
        this.push(plays, 'P22', headPos, true, 'treasury_hand_heap');
        this.push(plays, 'P23', wPos, true, 'treasury_pile_slides');
      }
      if (!pm.treasuryWallBrushed && nm.treasuryWallBrushed) {
        this.push(plays, 'H26', headPos, true, 'treasury_wall_brushed');
        this.push(plays, 'H27', headPos, true, 'treasury_painted_wall_brushed');
        this.push(plays, 'H28', headPos, true, 'swept_sand_runs_away');
      }
      if (!pm.bridgeOilBasinLit && nm.bridgeOilBasinLit) {
        this.push(plays, 'M28', BRIDGE_POS, true, 'bridge_oil_lit');
      }
      if (!pm.bridgeChainPulled && nm.bridgeChainPulled) {
        this.push(plays, 'M15', BRIDGE_POS, true, 'bridge_chain_pulled');
      }
      if (pm.bridgeSwingProgress <= 0 && nm.bridgeSwingProgress > 0) {
        this.push(plays, 'M16', BRIDGE_POS, true, 'bridge_swing_start');
      }
      if (pm.bridgeSwingProgress < 1 && nm.bridgeSwingProgress >= 1) {
        this.push(plays, 'M17', BRIDGE_POS, true, 'bridge_locked');
        this.push(plays, 'M20', BRIDGE_POS, true, 'grit_falls_into_shaft');
      }
      if (area === '5' && !nm.escapeActive && nm.bridgeSwingProgress >= 1 && nm.bladeAnglesRad.length > 0 && pm.bladeAnglesRad.length > 0) {
        const vel = nm.bladeAnglesRad[0] - pm.bladeAnglesRad[0];
        const velSign = vel > 1e-4 ? 1 : vel < -1e-4 ? -1 : this.prevBladeVelSign;
        if (this.prevBladeVelSign !== 0 && velSign !== this.prevBladeVelSign && Math.abs(nm.bladeAnglesRad[0]) >= 0.18 && next.elapsedSeconds >= this.nextBladeGroanAtS) {
          this.push(plays, 'M19', BRIDGE_POS, true, 'blade_chains_groan', 0.6);
          this.nextBladeGroanAtS = next.elapsedSeconds + 4.0;
        }
        this.prevBladeVelSign = velSign;
      }
      if (!pm.keyTaken && nm.keyTaken) {
        this.push(plays, 'P24', KEYROOM_POS, true, 'key_lifted');
        this.push(plays, 'M21', KEYROOM_POS, true, 'pedestal_sinks');
      }
      if (!pm.keyRoomTrapActive && nm.keyRoomTrapActive) {
        this.push(plays, 'M23', KEYROOM_POS, true, 'ceiling_starts');
        this.ceilingWindingAnnounced = false;
      }
      if (!pm.keyRoomDoorsDropped && nm.keyRoomDoorsDropped) {
        this.push(plays, 'M22', KEYROOM_POS, true, 'keyroom_doors_dropped');
      }
      if (!pm.keyRoomDoorsLockedOpen && nm.keyRoomDoorsLockedOpen) {
        this.push(plays, 'M26', KEYROOM_POS, true, 'keyroom_far_door_lifts');
      }
      if (!pm.keyRoomGearsJammed && nm.keyRoomGearsJammed) {
        this.push(plays, 'M24', KEYROOM_POS, true, 'keyroom_gears_jammed');
        this.push(plays, 'M25', KEYROOM_POS, true, 'keyroom_mechanism_strains_stops');
        this.push(plays, 'H07', KEYROOM_POS, true, 'keyroom_gears_bronze_hit');
      }
      if (pm.keyRoomGearsJammed && !nm.keyRoomGearsJammed) {
        this.push(plays, 'M35', KEYROOM_POS, true, 'prybar_pulled_from_gears');
      }
      if (nm.keyRoomCeilingDropM < pm.keyRoomCeilingDropM - 1e-4 && !this.ceilingWindingAnnounced) {
        this.ceilingWindingAnnounced = true;
        this.push(plays, 'M27', KEYROOM_POS, true, 'ceiling_winds_up');
      }
      if (!pm.burialOilLit && nm.burialOilLit) {
        this.push(plays, 'M28', SARCOPHAGUS_POS, true, 'burial_oil_lit');
      }
      if (!pm.sarcophagusUnlocked && nm.sarcophagusUnlocked) {
        this.push(plays, 'M29', SARCOPHAGUS_POS, true, 'key_into_lock');
        this.push(plays, 'M30', SARCOPHAGUS_POS, true, 'key_turns');
        this.push(plays, 'M31', SARCOPHAGUS_POS, true, 'lock_opens');
      }
      if (pm.sarcophagusLidOpenProgress <= 0 && nm.sarcophagusLidOpenProgress > 0) {
        this.push(plays, 'M32', SARCOPHAGUS_POS, true, 'sarcophagus_lid_start');
        this.push(plays, 'M34', SARCOPHAGUS_POS, true, 'sarcophagus_old_air_dust');
      }
      if (pm.sarcophagusLidOpenProgress < 0.75 && nm.sarcophagusLidOpenProgress >= 0.75) {
        this.push(plays, 'M33', SARCOPHAGUS_POS, true, 'sarcophagus_lid_crash');
      }
      if (pm.sarcophagusLidOpenProgress < 1 && nm.sarcophagusLidOpenProgress >= 1) {
        this.push(plays, 'M36', SARCOPHAGUS_POS, true, 'sarcophagus_lid_rest');
      }
      if (!pm.maskLifted && nm.maskLifted) {
        this.push(plays, 'P25', SARCOPHAGUS_POS, true, 'mask_lifted');
      }

      // 5. Creatures (giant scorpion + small scorpions + scarabs scatter)
      if (!pm.scorpionEmerged && nm.scorpionEmerged) {
        this.push(plays, 'C03', nm.scorpionPosition, true, 'scorpion_emerge');
      }
      if (nm.scorpionEmerged && !nm.scorpionDefeated) {
        const scorpMoved = Math.hypot(
          nm.scorpionPosition[0] - pm.scorpionPosition[0],
          nm.scorpionPosition[2] - pm.scorpionPosition[2],
        );
        if (scorpMoved > 1e-4 && scorpMoved < 2.5) {
          this.scorpionStepAccumM += scorpMoved;
          if (this.scorpionStepAccumM >= 0.85) {
            this.scorpionStepAccumM %= 0.85;
            this.push(plays, 'C04', nm.scorpionPosition, true, 'scorpion_footfalls', 0.65);
          }
        } else if (scorpMoved <= 1e-4 && area === '7' && !nm.escapeActive && !this.scorpionWardActive && next.elapsedSeconds >= this.nextScorpionRestAtS) {
          this.push(plays, 'C06', nm.scorpionPosition, true, 'scorpion_at_rest', 0.55);
          this.nextScorpionRestAtS = next.elapsedSeconds + 5.0;
        }
      }
      const wardDist = scorpionTorchWardDist(next);
      const wasWarded = this.scorpionWardActive;
      const nowWarded = wasWarded
        ? wardDist <= SCORPION_TORCH_WARD_RELEASE_DIST_M
        : wardDist <= SCORPION_TORCH_WARD_DIST_M;
      this.scorpionWardActive = nowWarded;
      if (!wasWarded && nowWarded && nm.scorpionHitsTaken === pm.scorpionHitsTaken) {
        this.push(plays, 'H24', headPos, true, 'flame_thrust_scorpion');
        this.push(plays, 'C11', nm.scorpionPosition, true, 'scorpion_recoils_fire');
      }
      if (wasWarded && !nowWarded && nm.scorpionEmerged && !nm.scorpionDefeated) {
        this.push(plays, 'C07', nm.scorpionPosition, true, 'scorpion_ward_end_hiss');
      }
      if (!nowWarded && !pm.scorpionTailRaised && nm.scorpionTailRaised && nm.scorpionEmerged && !nm.scorpionDefeated) {
        this.push(plays, 'C08', nm.scorpionPosition, true, 'scorpion_tail_lifts');
        this.push(plays, 'C07', nm.scorpionPosition, true, 'scorpion_hiss');
        this.push(plays, 'C05', nm.scorpionPosition, true, 'scorpion_claws_snap');
      }
      if (!nowWarded && pm.scorpionTailRaised && !nm.scorpionTailRaised && nm.scorpionEmerged && !nm.scorpionDefeated) {
        this.push(plays, 'C09', nm.scorpionPosition, true, 'scorpion_tail_strikes');
      }
      if (nm.scorpionHitsTaken > pm.scorpionHitsTaken) {
        this.push(plays, 'H08', nm.scorpionPosition, true, 'prybar_hit_scorpion');
        this.push(plays, 'C10', nm.scorpionPosition, true, 'scorpion_hurt');
        if (!nm.scorpionDefeated && ni.torch.lit) {
          this.push(plays, 'H24', headPos, true, 'flame_thrust_scorpion');
          this.push(plays, 'C11', nm.scorpionPosition, true, 'scorpion_recoils_fire');
        }
      }
      if (!pm.scorpionDefeated && nm.scorpionDefeated) {
        this.push(plays, 'C12', nm.scorpionPosition, true, 'scorpion_defeated');
        this.push(plays, 'C13', nm.scorpionPosition, true, 'scorpion_last_twitches', 0.7);
      }
      if (!pm.treasurySmallCreaturesScattered && nm.treasurySmallCreaturesScattered) {
        this.push(plays, 'C02', wPos, true, 'scarabs_scatter');
      }
      if (
        (!pm.rampSmallCreaturesScattered && nm.rampSmallCreaturesScattered) ||
        (!pm.keyRoomSmallCreaturesScattered && nm.keyRoomSmallCreaturesScattered) ||
        (!pm.gallerySmallScorpionsScattered && nm.gallerySmallScorpionsScattered) ||
        countTrue(nm.pillarsSmallScorpionsScattered) > countTrue(pm.pillarsSmallScorpionsScattered) ||
        countTrue(nm.bridgeSmallScorpionsScattered) > countTrue(pm.bridgeSmallScorpionsScattered)
      ) {
        this.push(plays, 'C01', wPos, true, 'small_scorpions_scatter');
      }

      // 6. Escape collapse milestones
      if (!pm.escapeActive && nm.escapeActive) {
        this.push(plays, 'E01', headPos, false, 'escape_chamber_answers');
        this.push(plays, 'E02', headPos, false, 'escape_start');
        this.push(plays, 'E03', headPos, true, 'escape_sand_burst');
        this.push(plays, 'E04', headPos, true, 'escape_wall_cracks');
        this.push(plays, 'E12', headPos, true, 'escape_small_debris', 0.7);
      }
      if (nm.escapeKingsToppled > pm.escapeKingsToppled) {
        this.push(plays, 'E07', wPos, true, 'escape_king_toppled');
        this.push(plays, 'E05', wPos, true, 'escape_king_block_break');
        this.push(plays, 'E12', wPos, true, 'escape_small_debris', 0.65);
      }
      if (nm.escapePillarsFallen > pm.escapePillarsFallen) {
        this.push(plays, 'E10', wPos, true, 'escape_column_falls');
        this.push(plays, 'E11', wPos, true, 'escape_column_drum_floor');
        this.push(plays, 'E12', wPos, true, 'escape_small_debris', 0.65);
      }
      if (countTrue(nm.bladeFallen) > countTrue(pm.bladeFallen)) {
        this.push(plays, 'E09', BRIDGE_POS, true, 'escape_blades_fall');
        this.push(plays, 'E08', BRIDGE_POS, true, 'escape_bridge_breaks');
      }
      if (pm.escapeTombFrontCollapseProgress <= 0 && nm.escapeTombFrontCollapseProgress > 0) {
        this.push(plays, 'E06', TOMB_DOOR_POS, true, 'escape_ceiling_slab');
        this.push(plays, 'E13', TOMB_DOOR_POS, true, 'escape_tomb_front_collapse');
      }
      if (pm.escapeTombFrontCollapseProgress < 1 && nm.escapeTombFrontCollapseProgress >= 1) {
        this.push(plays, 'E14', TOMB_DOOR_POS, true, 'escape_sand_slides_rubble');
        this.push(plays, 'E15', TOMB_DOOR_POS, true, 'escape_last_pebbles');
        this.push(plays, 'E16', TOMB_DOOR_POS, true, 'escape_sand_settles_stillness');
      }

      // 7. New explicit WalkEvents (e.g. prybar swing without hit, prybar stone strike)
      if (next.events.length < this.lastEventsLen) {
        this.lastEventsLen = next.events.length;
      }
      for (let i = this.lastEventsLen; i < next.events.length; i++) {
        const ev = next.events[i] as { type: string; detail: string; position?: Vec3 };
        if ((ev.detail.startsWith('Desktop pry bar:') || ev.detail === 'Session pry bar: swing') && nm.scorpionHitsTaken === pm.scorpionHitsTaken) {
          this.push(plays, 'H04', headPos, true, 'prybar_swing');
        }
        if (ev.type === 'prybar_stone_strike') {
          this.push(plays, 'H05', ev.position ?? headPos, true, 'prybar_stone_strike');
        }
      }
      // 7b. Area 4a Treasury pot, coin & treasure WalkEvents
      for (let i = this.lastEventsLen; i < next.events.length; i++) {
        const ev = next.events[i] as { detail: string; position?: Vec3 };
        if (SHARDS_BREAK_EVENTS.has(ev.detail)) {
          this.treasuryShardsOnFloor = true;
        }
        const treasuryCue = TREASURY_EVENT_CUES[ev.detail];
        if (treasuryCue) {
          this.push(plays, treasuryCue, ev.position ?? wPos, true, ev.detail);
        }
      }
      this.lastEventsLen = next.events.length;

      // 8. Seeded ambient life (Group L) — deterministic timer, never in capture
      if (next.elapsedSeconds >= this.nextLifeAtS) {
        this.nextLifeAtS = next.elapsedSeconds + LIFE_GAP_MIN_S + this.rng.at('life', this.rngSeq++) * (LIFE_GAP_MAX_S - LIFE_GAP_MIN_S);
        const hasFire = ni.torch.lit || nm.rampBrazierLit || nm.pillarsOilLit || nm.burialOilLit;
        const r = this.rng.at('life', this.rngSeq++);
        const endOutside = next.stateId === 'escape_canyon_mouth';
        let lifeCue: string;
        if (this.onlyPackCues) {
          lifeCue = hasFire && r < 0.45
            ? 'L08'
            : area === '2' && !endOutside && r > 0.82
              ? 'L06'
              : isOutsideArea(area, next.walker.z, next.stateId) || area === '2'
                ? (this.rng.at('life', this.rngSeq++) < 0.5 ? 'L01' : 'L05')
                : (this.rng.at('life', this.rngSeq++) < 0.5 ? 'L09' : 'L10');
        } else {
          const outsideNow = isOutsideArea(area, next.walker.z, next.stateId);
          const pool = endOutside
            ? ['L01', 'L05', 'L13']
            : outsideNow && area === '1'
              ? (nm.escapeActive ? ['L01', 'L02', 'L03', 'L04', 'L05', 'L07', 'L13'] : ['L01', 'L02', 'L03', 'L04', 'L05', 'L07'])
              : area === '2'
                ? ['L01', 'L02', 'L05', 'L06', 'L07']
                : hasFire
                  ? ['L08', 'L09', 'L10', 'L11', 'L12']
                  : ['L09', 'L10', 'L11', 'L12'];
          lifeCue = pool[Math.floor(r * pool.length) % pool.length] ?? 'L09';
        }
        this.push(plays, lifeCue, wPos, true, 'ambient_life', 0.45);
      }
    } else {
      this.lastEventsLen = next.events.length;
    }

    // 9. Active continuous beds & moving-mechanism loops
    const nm = next.mechanisms;
    const endOutside = next.stateId === 'escape_canyon_mouth';
    const outside = isOutsideArea(area, next.walker.z, next.stateId);
    const nextLoopCues = new Map<string, string>();
    const addLoop = (id: string, cue: string, position: Vec3, spatial: boolean, gain: number) => {
      if (!this.canEmit(cue)) return;
      const silent = !hasPackCue(cue);
      const pos: Vec3 = [position[0], position[1], position[2]];
      loops.push({ id, cue, position: pos, spatial, gain, ...(silent ? { silent: true } : {}) });
      nextLoopCues.set(id, cue);
      if (this.prevLoopCues.get(id) !== cue) {
        this.recordLog({
          tick: this.currentTick,
          elapsedSeconds: this.currentElapsedSeconds,
          cue,
          kind: 'loop',
          position: pos,
          spatial,
          gain,
          reason: id,
          silent,
        });
      }
    };

    if (outside) {
      addLoop('bed_camp_wind', nm.escapeActive ? 'A22' : 'A01', [22, 1.5, 53], false, 0.2);
      if (area === '1') {
        addLoop('bed_camp_canvas', 'A02', [18, 1.8, 52], true, 0.16);
        addLoop('bed_camp_lamp', 'A05', CAMP_LAMP_POS, true, 0.18);
      }
    }
    if (area === '2' && !endOutside) {
      addLoop('bed_canyon_wind', 'A03', [0, 1.0, 22], false, 0.2);
      addLoop('bed_front_sand', 'A04', [0, 0, 12], false, 0.22);
    }
    if (!outside && area !== '2') {
      addLoop('bed_tomb_air', 'A06', wPos, false, 0.14);
    }
    if (area === '3' || area === '4') {
      addLoop('bed_sand_trickle', 'A13', wPos, false, 0.12);
    }
    if (area === '4') {
      addLoop('bed_pillars_tall_hall', 'A12', PILLARS_OIL_POS, false, 0.16);
    }
    if ((area === '3' && nm.rampBrazierLit) || (area === '5' && nm.bridgeOilBasinLit)) {
      addLoop('bed_brazier', 'A09', area === '3' ? RAMP_BRAZIER_POS : BRIDGE_POS, true, 0.2);
    }
    if (area === '5') {
      addLoop('bed_bridge_shaft', 'A14', BRIDGE_POS, false, 0.18);
    }
    if (next.tools.inventory.torch.lit && isHeld(next.tools.inventory.torch.location)) {
      addLoop('bed_torch_hand', 'A07', headPos, false, 0.16);
    }
    if (
      (area === '3' && countTrue(nm.rampWallTorchesLit) > 0) ||
      (area === '6' && countTrue(nm.keyRoomWallTorchesLit) > 0) ||
      (area === '7' && countTrue(nm.galleryTorchesLit) > 0)
    ) {
      addLoop('bed_wall_torch', 'A08', wPos, false, 0.14);
    }
    if (
      (area === '4' && nm.pillarsOilLit) ||
      (area === '5' && nm.bridgeOilBasinLit) ||
      (area === '8' && nm.burialOilLit)
    ) {
      addLoop('bed_oil_channel', 'A10', wPos, false, 0.2);
      if ((area === '4' && nm.pillarsOilLit) || (area === '8' && nm.burialOilLit)) {
        addLoop('bed_oil_fire_front', 'A11', area === '4' ? PILLARS_OIL_POS : SARCOPHAGUS_POS, true, 0.16);
      }
    }
    if (nm.escapeActive && !outside && area !== '2') {
      addLoop('bed_escape_rumble', 'A18', wPos, false, 0.26);
      addLoop('bed_escape_sand', 'A19', wPos, false, 0.28);
      addLoop('bed_escape_sand_room', 'A20', wPos, false, 0.22);
      if (area === '3' || (area === '9' && escapeRoomAtZ(next.walker.z) === 'ramp')) {
        addLoop('bed_escape_sand_river', 'A21', wPos, false, 0.24);
      }
    }
    if (nm.tombDoorOpenProgress > 0 && nm.tombDoorOpenProgress < 1) {
      addLoop('mech_tomb_door', 'M05', TOMB_DOOR_POS, true, 0.55);
    }
    if (area === '5' && !nm.bladeFallen.every(Boolean)) {
      addLoop('mech_bridge_clockwork', 'A15', BRIDGE_POS, true, 0.24);
      addLoop('mech_bridge_blades', 'M18', BRIDGE_POS, true, 0.35);
    }
    if (area === '6' && nm.keyRoomTrapActive && !nm.keyRoomGearsJammed) {
      addLoop('mech_keyroom_gears', 'A16', KEYROOM_POS, true, 0.32);
      if (nm.keyRoomCeilingDropM > 0) {
        addLoop('mech_keyroom_ceiling_grind', 'A17', KEYROOM_POS, true, 0.35);
      }
    }

    this.prevLoopCues = nextLoopCues;
    return { plays, loops };
  }
}
