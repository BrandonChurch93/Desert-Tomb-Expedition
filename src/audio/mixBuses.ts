// Live & offline mix routing, room acoustics, and shut-door muffling (kit/12-SOUND.md §8; config/showcase.json mix).
// Pure TypeScript — zero DOM, zero paid calls, deterministic from seed & world state.

import showcaseConfig from '../../config/showcase.json';
import { SeededRandom } from '../core/random';
import { escapeRoomAtZ } from '../scenes/mechanisms';
import type { FullWalkState } from '../walk/simulation';
import type { Vec3 } from '../walk/state-table';

export type MixBusId = 'beds' | 'events' | 'life';

export interface ShowcaseRoomEntry {
  unit: string;
  space: string;
  widthM?: number;
  lengthM?: number;
  heightM?: number;
}

export interface MixConfig {
  programLufs: number;
  truePeakMaxDb: number;
  bedsBelowEventsDb: number;
  soundUnderMusicDb: number;
  muffle: {
    shutDoorHz: number;
  };
  rooms: ShowcaseRoomEntry[];
}

const rawMix = (showcaseConfig as { mix?: Partial<MixConfig> }).mix ?? {};

export const MIX_CONFIG: MixConfig = {
  programLufs: rawMix.programLufs ?? -18,
  truePeakMaxDb: rawMix.truePeakMaxDb ?? -1,
  bedsBelowEventsDb: rawMix.bedsBelowEventsDb ?? 18,
  soundUnderMusicDb: rawMix.soundUnderMusicDb ?? 12,
  muffle: {
    shutDoorHz: rawMix.muffle?.shutDoorHz ?? 800,
  },
  rooms: Array.isArray(rawMix.rooms) ? rawMix.rooms : [],
};

export interface RoomAcoustics {
  unit: string;
  space: string;
  openAir: boolean;
  volumeM3: number;
  surfaceM2: number;
  rt60S: number;
  wetGain: number;
  preDelayS: number;
}

export function busForCue(cue: string, kind: 'shot' | 'loop'): MixBusId {
  if (cue.startsWith('A')) return 'beds';
  if (cue.startsWith('L')) return 'life';
  if (kind === 'loop' && !cue.startsWith('M')) return 'beds';
  return 'events';
}

export function busGainLinear(bus: MixBusId, bedsBelowEventsDb = MIX_CONFIG.bedsBelowEventsDb): number {
  if (bus === 'events') return 1.0;
  if (bus === 'beds') return Math.pow(10, -bedsBelowEventsDb / 20);
  // Life cues sit midway between continuous beds and foreground events.
  return Math.pow(10, -(bedsBelowEventsDb * 0.5) / 20);
}

export function unitForArea(areaId: string, walkerZ: number, stateId?: string): string {
  if (stateId === 'escape_canyon_mouth') return 'front';
  const a = String(areaId);
  if (a === '1') return 'camp';
  if (a === '2') return 'front';
  if (a === '3') return 'ramp';
  if (a === '4') return 'pillars';
  if (a === '4a') return 'treasury';
  if (a === '5') return 'bridge';
  if (a === '6') return 'keyroom';
  if (a === '7') return 'gallery';
  if (a === '8') return 'burial';
  if (a === '9') {
    const stretch = escapeRoomAtZ(walkerZ);
    if (stretch === 'outside') return walkerZ >= 30 ? 'camp' : 'front';
    return stretch;
  }
  return 'camp';
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function roomAcousticsForUnit(unit: string): RoomAcoustics {
  const entry = MIX_CONFIG.rooms.find((r) => r.unit === unit) ?? MIX_CONFIG.rooms[0] ?? {
    unit: 'camp',
    space: 'open air, on sand',
    widthM: 17.9,
    lengthM: 19,
    heightM: 3,
  };
  const w = entry.widthM ?? 6;
  const l = entry.lengthM ?? 8;
  const h = entry.heightM ?? 4;
  const volumeM3 = w * l * h;
  const surfaceM2 = 2 * (w * l + w * h + l * h);
  const openAir = entry.space.toLowerCase().startsWith('open air');

  if (openAir) {
    const canyonWalls = entry.unit === 'front';
    return {
      unit: entry.unit,
      space: entry.space,
      openAir: true,
      volumeM3,
      surfaceM2,
      rt60S: canyonWalls ? 0.28 : 0.0,
      wetGain: canyonWalls ? 0.06 : 0.0,
      preDelayS: canyonWalls ? 0.025 : 0.0,
    };
  }

  // Sabine estimate for stone interiors (average absorption ~0.08).
  const sabineRt60 = (0.161 * volumeM3) / Math.max(1, surfaceM2 * 0.08);
  const rt60S = clamp(sabineRt60, 0.35, 2.4);
  const wetGain = clamp(0.12 + 0.08 * rt60S, 0.14, 0.34);
  const minDim = Math.min(w, l, h);
  const preDelayS = clamp(minDim / 343, 0.005, 0.035);

  return {
    unit: entry.unit,
    space: entry.space,
    openAir: false,
    volumeM3,
    surfaceM2,
    rt60S,
    wetGain,
    preDelayS,
  };
}

/**
 * Returns true if a shut door lies between listener and source (mix.muffle.shutDoorHz = 800 Hz).
 * Covers the 3 closable doors along the Z axis:
 * - Tomb front door at z = 0 (open when tombDoorOpenProgress >= 0.05)
 * - Pillars far door at z = -48 (open when pillarsFarDoorOpenProgress >= 0.05)
 * - Key room dropped doors at z = -65 and z = -71 (shut when keyRoomDoorsDropped && !keyRoomDoorsLockedOpen)
 */
export function isBehindShutDoor(listenerPos: Vec3, sourcePos: Vec3, state: FullWalkState): boolean {
  const lz = listenerPos[2];
  const sz = sourcePos[2];
  const m = state.mechanisms;

  // 1. Tomb front door (z = 0)
  if (m.tombDoorOpenProgress < 0.05) {
    if ((lz > 0.2 && sz < -0.2) || (lz < -0.2 && sz > 0.2)) return true;
  }

  // 2. Pillars far door (z = -48)
  if (m.pillarsFarDoorOpenProgress < 0.05) {
    if ((lz > -47.8 && sz < -48.2) || (lz < -48.2 && sz > -47.8)) return true;
  }

  // 3. Key room dropped doors (z in [-71, -65])
  if (m.keyRoomDoorsDropped && !m.keyRoomDoorsLockedOpen) {
    const lInside = lz <= -65 && lz >= -71;
    const sInside = sz <= -65 && sz >= -71;
    if (lInside !== sInside) return true;
  }

  return false;
}

/** Deterministic stereo impulse response for WebAudio ConvolverNode from RoomAcoustics. */
export function buildRoomImpulse(
  sampleRate: number,
  acoustics: RoomAcoustics,
  seed: number,
): { left: Float32Array; right: Float32Array } {
  const durationS = acoustics.rt60S > 0 ? Math.min(2.5, Math.max(0.15, acoustics.rt60S)) : 0.05;
  const len = Math.max(1, Math.floor(sampleRate * durationS));
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  if (acoustics.wetGain <= 0 || acoustics.rt60S <= 0) {
    return { left, right };
  }

  const rng = new SeededRandom(seed ^ 0x400a1);
  const preSamples = Math.min(len - 1, Math.floor(acoustics.preDelayS * sampleRate));
  const decayRate = 6.907755 / Math.max(0.05, acoustics.rt60S); // ln(1000) / RT60 -> -60 dB at RT60

  for (let i = preSamples; i < len; i++) {
    const t = (i - preSamples) / sampleRate;
    const env = Math.exp(-decayRate * t);
    left[i] = (rng.at('irL', i) * 2 - 1) * env * 0.25;
    right[i] = (rng.at('irR', i) * 2 - 1) * env * 0.25;
  }
  return { left, right };
}
