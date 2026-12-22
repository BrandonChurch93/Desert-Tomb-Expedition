// Pure, deterministic live-game sound event router (kit/12-SOUND.md §8).
// Diffs consecutive FullWalkState snapshots so every event plays once at the right moment.
// Zero DOM, zero WebAudio, zero Math.random, zero music, zero walker breath/effort,
// zero sound on floating pick-up messages (messages.sound === 'none').

import showcaseConfig from '../../config/showcase.json';
import { SeededRandom } from '../core/random';
import type { FullWalkState } from '../walk/simulation';
import type { Vec3 } from '../walk/state-table';
import { hasPackCue } from './packs';

export interface SoundPlayEvent {
  cue: string;
  position: Vec3;
  spatial: boolean;
  gain?: number;
  reason: string;
}

export interface SoundLoopSpec {
  id: string;
  cue: string;
  position: Vec3;
  spatial: boolean;
  gain: number;
}

export interface SoundStepResult {
  plays: SoundPlayEvent[];
  loops: SoundLoopSpec[];
}

const STEP_LENGTH_M: number = (showcaseConfig as { walk?: { stepLengthM?: number } }).walk?.stepLengthM ?? 0.72;
const LIFE_GAP_MIN_S: number = (showcaseConfig as { mix?: { lifeGapSeconds?: { min?: number } } }).mix?.lifeGapSeconds?.min ?? 4;
const LIFE_GAP_MAX_S: number = (showcaseConfig as { mix?: { lifeGapSeconds?: { max?: number } } }).mix?.lifeGapSeconds?.max ?? 20;

const TOMB_DOOR_POS: Vec3 = [0, 0, 0];
const RAMP_BRAZIER_POS: Vec3 = [0, -2.5, -14];
const PILLARS_OIL_POS: Vec3 = [0, -2.7, -38];
const BRIDGE_POS: Vec3 = [0, -3.5, -59.5];
const KEYROOM_POS: Vec3 = [0, -3.5, -68];
const SARCOPHAGUS_POS: Vec3 = [0, -3.0, -110.5];

/** Pick footstep cue by current area and surface (kit/12-SOUND.md §8). */
export function footstepCueForState(s: FullWalkState): string {
  const area = String(s.areaId);
  if (s.mechanisms.escapeActive && area === '3') return 'F10';
  if (area === '1') {
    // Wooden platform/crates sit near x in [19.5..24.5], z in [51.5..55.5]
    if (s.walker.x >= 19.5 && s.walker.x <= 24.5 && s.walker.z >= 51.5 && s.walker.z <= 55.5) {
      return 'F03';
    }
    return 'F01';
  }
  if (area === '2') return 'F02';
  if (area === '5') return 'F06';
  if (area === '8') return 'F07';
  return 'F04';
}

function countTrue(arr: readonly boolean[]): number {
  let n = 0;
  for (let i = 0; i < arr.length; i++) if (arr[i]) n++;
  return n;
}

export class SoundEventRouter {
  private stepAccumM = 0;
  private lastEventsLen = 0;
  private rng: SeededRandom;
  private rngSeq = 0;
  private nextLifeAtS: number;
  private readonly onlyPackCues: boolean;

  constructor(opts: { seed?: number; onlyPackCues?: boolean } = {}) {
    this.rng = new SeededRandom((opts.seed ?? showcaseConfig.seed) ^ 0x50a9d);
    this.onlyPackCues = opts.onlyPackCues ?? true;
    this.nextLifeAtS = LIFE_GAP_MIN_S + this.rng.at('life', this.rngSeq++) * (LIFE_GAP_MAX_S - LIFE_GAP_MIN_S);
  }

  reset(seed = showcaseConfig.seed): void {
    this.stepAccumM = 0;
    this.lastEventsLen = 0;
    this.rng = new SeededRandom(seed ^ 0x50a9d);
    this.rngSeq = 0;
    this.nextLifeAtS = LIFE_GAP_MIN_S + this.rng.at('life', this.rngSeq++) * (LIFE_GAP_MAX_S - LIFE_GAP_MIN_S);
  }

  private canEmit(cue: string): boolean {
    if (!cue || cue === 'U01' || cue === 'U02') return false;
    return this.onlyPackCues ? hasPackCue(cue) : true;
  }

  private push(plays: SoundPlayEvent[], cue: string, position: Vec3, spatial: boolean, reason: string, gain?: number): void {
    if (!this.canEmit(cue)) return;
    plays.push({ cue, position: [position[0], position[1], position[2]], spatial, reason, ...(gain !== undefined ? { gain } : {}) });
  }

  step(prev: FullWalkState | null, next: FullWalkState): SoundStepResult {
    const plays: SoundPlayEvent[] = [];
    const loops: SoundLoopSpec[] = [];
    const wPos: Vec3 = [next.walker.x, next.walker.y, next.walker.z];
    const headPos: Vec3 = [next.walker.x, next.walker.y + 1.6, next.walker.z];

    if (prev) {
      const pm = prev.mechanisms;
      const nm = next.mechanisms;

      // 1. Footsteps every walk.stepLengthM of real horizontal movement (ignore teleports/set-backs)
      const movedM = Math.hypot(next.walker.x - prev.walker.x, next.walker.z - prev.walker.z);
      if (movedM > 1e-4 && movedM < 2.5 && next.danger.setBackCount === prev.danger.setBackCount) {
        this.stepAccumM += movedM;
        if (this.stepAccumM >= STEP_LENGTH_M) {
          this.stepAccumM %= STEP_LENGTH_M;
          this.push(plays, footstepCueForState(next), wPos, true, 'footstep');
        }
      }

      // 2. Set-backs & return (Group U, from config/showcase.json danger.causes)
      if (next.danger.setBackCount > prev.danger.setBackCount) {
        const rec = next.danger.lastSetBack;
        const cue = rec?.cue ?? 'U03';
        this.push(plays, cue, headPos, false, `setback:${rec?.id ?? 'unknown'}`);
      }
      if (prev.danger.flashRemainingSeconds > 0 && next.danger.flashRemainingSeconds <= 0) {
        this.push(plays, 'U06', headPos, false, 'setback_return');
      }

      // 3. Tools & pick-ups
      if (!prev.tools.inventory.torch.lit && next.tools.inventory.torch.lit) {
        this.push(plays, 'H15', headPos, true, 'torch_lit_camp');
      }
      if (prev.tools.inventory.torch.location !== 'door_seal_holder' && next.tools.inventory.torch.location === 'door_seal_holder') {
        this.push(plays, 'H19', headPos, true, 'torch_in_holder');
      }
      if (prev.tools.inventory.disc.location === 'camp_crate' && next.tools.inventory.disc.location !== 'camp_crate') {
        this.push(plays, 'P04', headPos, true, 'pickup_disc');
      }
      if (prev.mechanisms.campMapLocation === 'table' && next.mechanisms.campMapLocation !== 'table') {
        this.push(plays, 'P01', headPos, true, 'pickup_map');
      }
      if (next.mechanisms.campClosedCratesOpened > prev.mechanisms.campClosedCratesOpened) {
        this.push(plays, 'H08', wPos, true, 'crate_pried');
      }
      if (prev.tools.inventory.prybar.location !== 'ground' && next.tools.inventory.prybar.location === 'ground') {
        this.push(plays, 'H09', wPos, true, 'prybar_dropped');
      }

      // 4. Doors, traps, fire & mechanisms
      if (!pm.doorSunDiscFitted && nm.doorSunDiscFitted) {
        this.push(plays, 'M01', TOMB_DOOR_POS, true, 'sun_disc_fitted');
      }
      if (pm.tombDoorOpenProgress <= 0 && nm.tombDoorOpenProgress > 0) {
        this.push(plays, 'M04', TOMB_DOOR_POS, true, 'tomb_door_start');
      }
      if (pm.tombDoorOpenProgress < 1 && nm.tombDoorOpenProgress >= 1) {
        this.push(plays, 'M06', TOMB_DOOR_POS, true, 'tomb_door_stop');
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
      if (!pm.dartsFired && nm.dartsFired) {
        this.push(plays, 'M09', wPos, true, 'darts_fired');
      }
      if (!pm.pillarsOilLit && nm.pillarsOilLit) {
        this.push(plays, 'M28', PILLARS_OIL_POS, true, 'pillars_oil_lit');
      }
      if (!pm.treasuryChestOpened && nm.treasuryChestOpened) {
        this.push(plays, 'H08', wPos, true, 'treasury_chest_opened');
      }
      if (!pm.treasuryJewelTaken && nm.treasuryJewelTaken) {
        this.push(plays, 'P17', headPos, true, 'treasury_jewel_taken');
      }
      if (!pm.treasuryWallBrushed && nm.treasuryWallBrushed) {
        this.push(plays, 'H26', headPos, true, 'treasury_wall_brushed');
      }
      if (!pm.bridgeOilBasinLit && nm.bridgeOilBasinLit) {
        this.push(plays, 'M28', BRIDGE_POS, true, 'bridge_oil_lit');
      }
      if (!pm.bridgeChainPulled && nm.bridgeChainPulled) {
        this.push(plays, 'M15', BRIDGE_POS, true, 'bridge_chain_pulled');
      }
      if (!pm.keyRoomDoorsDropped && nm.keyRoomDoorsDropped) {
        this.push(plays, 'M22', KEYROOM_POS, true, 'keyroom_doors_dropped');
      }
      if (!pm.keyRoomGearsJammed && nm.keyRoomGearsJammed) {
        this.push(plays, 'H07', KEYROOM_POS, true, 'keyroom_gears_jammed');
      }
      if (!pm.burialOilLit && nm.burialOilLit) {
        this.push(plays, 'M28', SARCOPHAGUS_POS, true, 'burial_oil_lit');
      }
      if (pm.sarcophagusLidOpenProgress <= 0 && nm.sarcophagusLidOpenProgress > 0) {
        this.push(plays, 'M32', SARCOPHAGUS_POS, true, 'sarcophagus_lid_start');
      }
      if (!pm.maskLifted && nm.maskLifted) {
        this.push(plays, 'P25', SARCOPHAGUS_POS, true, 'mask_lifted');
      }

      // 5. Creatures (giant scorpion + small scorpions scatter)
      if (!pm.scorpionEmerged && nm.scorpionEmerged) {
        this.push(plays, 'C09', nm.scorpionPosition, true, 'scorpion_emerge');
      }
      if (!pm.scorpionTailRaised && nm.scorpionTailRaised && nm.scorpionEmerged && !nm.scorpionDefeated) {
        this.push(plays, 'C07', nm.scorpionPosition, true, 'scorpion_hiss');
      }
      if (nm.scorpionHitsTaken > pm.scorpionHitsTaken) {
        this.push(plays, 'H05', nm.scorpionPosition, true, 'prybar_hit_scorpion');
      }
      if (!pm.scorpionDefeated && nm.scorpionDefeated) {
        this.push(plays, 'C12', nm.scorpionPosition, true, 'scorpion_defeated');
      }
      if (
        (!pm.rampSmallCreaturesScattered && nm.rampSmallCreaturesScattered) ||
        (!pm.treasurySmallCreaturesScattered && nm.treasurySmallCreaturesScattered) ||
        (!pm.keyRoomSmallCreaturesScattered && nm.keyRoomSmallCreaturesScattered) ||
        (!pm.gallerySmallScorpionsScattered && nm.gallerySmallScorpionsScattered) ||
        countTrue(nm.pillarsSmallScorpionsScattered) > countTrue(pm.pillarsSmallScorpionsScattered) ||
        countTrue(nm.bridgeSmallScorpionsScattered) > countTrue(pm.bridgeSmallScorpionsScattered)
      ) {
        this.push(plays, 'C03', wPos, true, 'small_scorpions_scatter');
      }

      // 6. Escape collapse milestones
      if (!pm.escapeActive && nm.escapeActive) {
        this.push(plays, 'E02', headPos, false, 'escape_start');
      }
      if (nm.escapeKingsToppled > pm.escapeKingsToppled) {
        this.push(plays, 'E05', wPos, true, 'escape_king_toppled');
      }
      if (nm.escapePillarsFallen > pm.escapePillarsFallen) {
        this.push(plays, 'E10', wPos, true, 'escape_pillar_fallen');
      }
      if (pm.escapeTombFrontCollapseProgress <= 0 && nm.escapeTombFrontCollapseProgress > 0) {
        this.push(plays, 'E13', TOMB_DOOR_POS, true, 'escape_tomb_front_collapse');
      }

      // 7. New explicit WalkEvents (e.g. prybar swing without hit, or custom cue on event)
      if (next.events.length < this.lastEventsLen) {
        this.lastEventsLen = next.events.length;
      }
      for (let i = this.lastEventsLen; i < next.events.length; i++) {
        const ev = next.events[i];
        if (ev.detail.startsWith('Desktop pry bar:') && nm.scorpionHitsTaken === pm.scorpionHitsTaken) {
          this.push(plays, 'H01', headPos, true, 'prybar_swing');
        }
      }
      this.lastEventsLen = next.events.length;

      // 8. Seeded ambient life (Group L) — deterministic timer, never in capture
      if (next.elapsedSeconds >= this.nextLifeAtS) {
        this.nextLifeAtS = next.elapsedSeconds + LIFE_GAP_MIN_S + this.rng.at('life', this.rngSeq++) * (LIFE_GAP_MAX_S - LIFE_GAP_MIN_S);
        const area = String(next.areaId);
        const hasFire = next.tools.inventory.torch.lit || nm.rampBrazierLit || nm.pillarsOilLit || nm.burialOilLit;
        const lifeCue = hasFire && this.rng.at('life', this.rngSeq++) < 0.45
          ? 'L08'
          : area === '1' || area === '2'
            ? (this.rng.at('life', this.rngSeq++) < 0.5 ? 'L01' : 'L05')
            : (this.rng.at('life', this.rngSeq++) < 0.5 ? 'L09' : 'L10');
        this.push(plays, lifeCue, wPos, true, 'ambient_life', 0.45);
      }
    } else {
      this.lastEventsLen = next.events.length;
    }

    // 9. Active continuous beds & moving-mechanism loops
    const nm = next.mechanisms;
    const area = String(next.areaId);
    const addLoop = (id: string, cue: string, position: Vec3, spatial: boolean, gain: number) => {
      if (!this.canEmit(cue)) return;
      loops.push({ id, cue, position, spatial, gain });
    };

    if (area === '2') {
      addLoop('bed_front_sand', 'A04', [0, 0, 12], false, 0.22);
    }
    if (next.tools.inventory.torch.lit && (next.tools.inventory.torch.location === 'main_hand' || next.tools.inventory.torch.location === 'other_hand')) {
      addLoop('bed_torch_hand', 'A07', headPos, false, 0.16);
    }
    if (
      (area === '3' && countTrue(nm.rampWallTorchesLit) > 0) ||
      (area === '6' && countTrue(nm.keyRoomWallTorchesLit) > 0) ||
      (area === '7' && countTrue(nm.galleryTorchesLit) > 0)
    ) {
      addLoop('bed_wall_torch', 'A08', wPos, false, 0.14);
    }
    if (nm.escapeActive && area !== '1' && area !== '2') {
      addLoop('bed_escape_sand', 'A19', wPos, false, 0.28);
    }
    if (nm.tombDoorOpenProgress > 0 && nm.tombDoorOpenProgress < 1) {
      addLoop('mech_tomb_door', 'M05', TOMB_DOOR_POS, true, 0.55);
    }
    if (area === '5' && !nm.bladeFallen.every(Boolean)) {
      addLoop('mech_bridge_blades', 'M18', BRIDGE_POS, true, 0.35);
    }
    if (nm.keyRoomTrapActive && !nm.keyRoomGearsJammed && nm.keyRoomCeilingDropM > 0) {
      addLoop('mech_keyroom_ceiling', 'M24', KEYROOM_POS, true, 0.5);
    }
    if (nm.sarcophagusLidOpenProgress > 0 && nm.sarcophagusLidOpenProgress < 1) {
      addLoop('mech_sarcophagus_lid', 'M33', SARCOPHAGUS_POS, true, 0.55);
    }

    return { plays, loops };
  }
}
