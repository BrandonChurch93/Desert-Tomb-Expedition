// Phase 6 film runner (FR-1 / Round 475): closed-form, order-independent film() and filmState(n)
// wired for all 23 known-camera shots from cut/cut-list.json.
//
// Hold enforcement:
// - The 20 known-camera shots with handsInFrame='yes' stay HELD ('held_hands_t164') until Hands Trial 164 lands.
// - The 9 unknown-camera shots stay HELD ('held_unknown_camera').
// - The 3 no-hands known-camera shots (m1-s1, m8-s2, m9-s3) are 'ready'.
//
// Determinism rule (kit/05-ARCHITECTURE.md "Recording and rendering"):
// filmState(n) derives the complete world state for frame n purely from saved/closed-form data
// for tick 2n, never from frames drawn before it.

import { getFilmShotById, sampleFilmShotCamera, type FilmShotId, type SampledFilmCamera } from './filmShots';
import {
  FILM_SHOT_TABLE,
  FILM_SHOT_TABLE_OPEN_ITEMS,
  FILM_SHOT_TABLE_TOTAL_FRAMES,
  getFilmShotRow,
  validateFilmLimits,
  type FilmLimitsCheck,
  type FilmShotStatus,
  type FilmShotTableRow,
} from './filmShotTable';

export const ACTIVE_FILM_SHOT_ID = 'm8-s2' as const;
export const FILM_TICK_HZ = 60;
export const FILM_FPS = 30;
export const TICKS_PER_FILM_FRAME = FILM_TICK_HZ / FILM_FPS; // 2

export interface FilmLightingState {
  readonly mode: 'dark' | 'bright';
  readonly backgroundHex: number;
  readonly fogHex: number;
  readonly fogDensity: number;
  readonly exposure: number;
}

export interface FilmMechanismSnapshot {
  readonly tombDoorOpenProgress?: number;
  readonly pillarsOilLit?: boolean;
  readonly pillarsBeamAligned?: boolean;
  readonly pillarsDoorOpen?: boolean;
  readonly bridgeOilLit?: boolean;
  readonly bridgeExtended?: boolean;
  readonly scorpionDefeated?: boolean;
  readonly burialOilLit?: boolean;
  readonly burialKeyUsed?: boolean;
  readonly sarcophagusOpen?: boolean;
  readonly maskLifted?: boolean;
  readonly escapeActive?: boolean;
}

export interface FilmShotWiring {
  readonly shotId: string;
  readonly cameraShotId: FilmShotId;
  readonly areaId: string;
  readonly escapeState: boolean;
  readonly escapeProgressRange?: readonly [number, number];
  readonly lidSlideRange?: readonly [number, number];
  readonly lighting: FilmLightingState;
  readonly mechanisms: FilmMechanismSnapshot;
}

export interface FilmFrameState {
  readonly built: true;
  readonly shotId: string;
  readonly status: FilmShotStatus;
  readonly frame: number;
  readonly tick: number;
  readonly globalFrame: number;
  readonly globalTick: number;
  readonly t: number;
  readonly areaId: string;
  readonly handsInFrame: boolean;
  readonly escapeState: boolean;
  readonly escapeProgress: number;
  readonly lidSlide: number;
  readonly carriedTorchActive: false;
  readonly camera: SampledFilmCamera;
  readonly mechanisms: FilmMechanismSnapshot;
  readonly lighting: FilmLightingState;
}

export interface FilmInfoReport {
  readonly built: true;
  readonly activeShotId: string;
  readonly frames: number;
  readonly fps: number;
  readonly tickHz: number;
  readonly ticksPerFrame: number;
  readonly totalCutFrames: number;
  readonly wiredShotIds: readonly string[];
  readonly limits: FilmLimitsCheck;
  readonly shots: readonly FilmShotTableRow[];
  readonly openItems: readonly string[];
  readonly note: string;
}

const CAMP_LIGHTING: FilmLightingState = { mode: 'bright', backgroundHex: 0xdca87c, fogHex: 0xd8a377, fogDensity: 0.0065, exposure: 1.04 };
const FRONT_LIGHTING: FilmLightingState = { mode: 'bright', backgroundHex: 0xc9966e, fogHex: 0xc48f67, fogDensity: 0.0085, exposure: 1.02 };
const INTERIOR_DARK: FilmLightingState = { mode: 'dark', backgroundHex: 0x050507, fogHex: 0x07090f, fogDensity: 0.016, exposure: 1.12 };
const RAMP_DARK: FilmLightingState = { mode: 'dark', backgroundHex: 0x0b0908, fogHex: 0x14100d, fogDensity: 0.018, exposure: 1.1 };
const NIGHT_MOONLIT: FilmLightingState = { mode: 'dark', backgroundHex: 0x060912, fogHex: 0x090d18, fogDensity: 0.0055, exposure: 1.05 };

/** Closed-form wiring for all 23 known-camera shots in cut/cut-list.json. */
export const KNOWN_CAMERA_SHOT_WIRING: Readonly<Record<string, FilmShotWiring>> = {
  'm1-s1': { shotId: 'm1-s1', cameraShotId: 'S01', areaId: '1', escapeState: false, lighting: CAMP_LIGHTING, mechanisms: { escapeActive: false } },
  'm1-s5': { shotId: 'm1-s5', cameraShotId: 'S01', areaId: '1', escapeState: false, lighting: CAMP_LIGHTING, mechanisms: { escapeActive: false } },
  'm2-s1': { shotId: 'm2-s1', cameraShotId: 'S02', areaId: '2', escapeState: false, lighting: FRONT_LIGHTING, mechanisms: { escapeActive: false, tombDoorOpenProgress: 0 } },
  'm2-s2': { shotId: 'm2-s2', cameraShotId: 'S02', areaId: '2', escapeState: false, lighting: FRONT_LIGHTING, mechanisms: { escapeActive: false, tombDoorOpenProgress: 0 } },
  'm2-s3': { shotId: 'm2-s3', cameraShotId: 'S02', areaId: '2', escapeState: false, lighting: FRONT_LIGHTING, mechanisms: { escapeActive: false, tombDoorOpenProgress: 0.65 } },
  'm3-s1': { shotId: 'm3-s1', cameraShotId: 'S03', areaId: '3', escapeState: false, lighting: RAMP_DARK, mechanisms: { escapeActive: false, tombDoorOpenProgress: 1 } },
  'm3-s2': { shotId: 'm3-s2', cameraShotId: 'S03', areaId: '3', escapeState: false, lighting: RAMP_DARK, mechanisms: { escapeActive: false, tombDoorOpenProgress: 1 } },
  'm4-s1': { shotId: 'm4-s1', cameraShotId: 'S04', areaId: '4', escapeState: false, lighting: INTERIOR_DARK, mechanisms: { escapeActive: false, pillarsOilLit: false } },
  'm4-s2': { shotId: 'm4-s2', cameraShotId: 'S04', areaId: '4', escapeState: false, lighting: INTERIOR_DARK, mechanisms: { escapeActive: false, pillarsOilLit: true } },
  'm5-s1': { shotId: 'm5-s1', cameraShotId: 'S04', areaId: '4', escapeState: false, lighting: INTERIOR_DARK, mechanisms: { escapeActive: false, pillarsOilLit: true, pillarsBeamAligned: false } },
  'm5-s2': { shotId: 'm5-s2', cameraShotId: 'S04', areaId: '4', escapeState: false, lighting: INTERIOR_DARK, mechanisms: { escapeActive: false, pillarsOilLit: true, pillarsBeamAligned: true, pillarsDoorOpen: true } },
  'm6-s1': { shotId: 'm6-s1', cameraShotId: 'S06', areaId: '5', escapeState: false, lighting: INTERIOR_DARK, mechanisms: { escapeActive: false, bridgeOilLit: true, bridgeExtended: true } },
  'm6-s2': { shotId: 'm6-s2', cameraShotId: 'S06', areaId: '5', escapeState: false, lighting: INTERIOR_DARK, mechanisms: { escapeActive: false, bridgeOilLit: true, bridgeExtended: true } },
  'm6-s3': { shotId: 'm6-s3', cameraShotId: 'S06', areaId: '5', escapeState: false, lighting: INTERIOR_DARK, mechanisms: { escapeActive: false, bridgeOilLit: true, bridgeExtended: true } },
  'm7-s1': { shotId: 'm7-s1', cameraShotId: 'S08', areaId: '7', escapeState: false, lighting: INTERIOR_DARK, mechanisms: { escapeActive: false, scorpionDefeated: false } },
  'm7-s5': { shotId: 'm7-s5', cameraShotId: 'S09', areaId: '7', escapeState: false, lighting: INTERIOR_DARK, mechanisms: { escapeActive: false, scorpionDefeated: false } },
  'm8-s1': { shotId: 'm8-s1', cameraShotId: 'S10', areaId: '8', escapeState: false, lighting: INTERIOR_DARK, mechanisms: { escapeActive: false, scorpionDefeated: true, burialOilLit: false } },
  'm8-s2': { shotId: 'm8-s2', cameraShotId: 'S10', areaId: '8', escapeState: false, lighting: INTERIOR_DARK, mechanisms: { escapeActive: false, scorpionDefeated: true, burialOilLit: true, burialKeyUsed: false, sarcophagusOpen: false, maskLifted: false } },
  'm8-s3': { shotId: 'm8-s3', cameraShotId: 'S11', areaId: '8', escapeState: false, lidSlideRange: [0, 0.55], lighting: INTERIOR_DARK, mechanisms: { escapeActive: false, scorpionDefeated: true, burialOilLit: true, burialKeyUsed: true, sarcophagusOpen: true, maskLifted: false } },
  'm9-s1': { shotId: 'm9-s1', cameraShotId: 'S12', areaId: '9', escapeState: true, escapeProgressRange: [0.15, 0.40], lighting: INTERIOR_DARK, mechanisms: { escapeActive: true, scorpionDefeated: true, burialOilLit: true, maskLifted: true } },
  'm9-s2': { shotId: 'm9-s2', cameraShotId: 'S12', areaId: '9', escapeState: true, escapeProgressRange: [0.45, 0.78], lighting: INTERIOR_DARK, mechanisms: { escapeActive: true, scorpionDefeated: true, burialOilLit: true, maskLifted: true } },
  'm9-s3': { shotId: 'm9-s3', cameraShotId: 'S13a', areaId: '9', escapeState: true, escapeProgressRange: [0.85, 0.96], lighting: NIGHT_MOONLIT, mechanisms: { escapeActive: true, scorpionDefeated: true, burialOilLit: true, maskLifted: true } },
  'ending-s1': { shotId: 'ending-s1', cameraShotId: 'S13b', areaId: '9', escapeState: true, escapeProgressRange: [0.98, 1.0], lighting: NIGHT_MOONLIT, mechanisms: { escapeActive: true, scorpionDefeated: true, burialOilLit: true, maskLifted: true } },
};

export const WIRED_KNOWN_CAMERA_SHOT_IDS: readonly string[] = Object.keys(KNOWN_CAMERA_SHOT_WIRING);

export function computeFilmInfo(fps = FILM_FPS, shotId: string = ACTIVE_FILM_SHOT_ID): FilmInfoReport {
  const row = getFilmShotRow(shotId);
  return {
    built: true,
    activeShotId: row.id,
    frames: row.frames,
    fps,
    tickHz: FILM_TICK_HZ,
    ticksPerFrame: TICKS_PER_FILM_FRAME,
    totalCutFrames: FILM_SHOT_TABLE_TOTAL_FRAMES,
    wiredShotIds: WIRED_KNOWN_CAMERA_SHOT_IDS,
    limits: validateFilmLimits(),
    shots: FILM_SHOT_TABLE,
    openItems: FILM_SHOT_TABLE_OPEN_ITEMS,
    note: 'Round 475: all 23 known-camera shots wired (3 ready, 20 HELD until Hands Trial 164 lands; 9 unknown-camera shots held). Full film recording remains held by Review stop 1.',
  };
}

/**
 * Derive the complete world state for shot frame n (0 <= n < row.frames)
 * purely from tick = 2 * n (closed form; zero dependence on prior frames).
 */
export function computeFilmState(frame: number, shotId: string = ACTIVE_FILM_SHOT_ID): FilmFrameState {
  const row = getFilmShotRow(shotId);
  const wiring = KNOWN_CAMERA_SHOT_WIRING[row.id];
  if (!wiring) {
    throw new Error(`filmState(${frame}, "${row.id}"): shot has UNKNOWN camera source (${row.picture})`);
  }
  if (!Number.isInteger(frame) || frame < 0 || frame >= row.frames) {
    throw new Error(
      `filmState(${frame}, "${row.id}") out of range: valid frames are 0..${row.frames - 1}`,
    );
  }
  const tick = frame * TICKS_PER_FILM_FRAME;
  const globalFrame = row.startFrame + frame;
  const globalTick = globalFrame * TICKS_PER_FILM_FRAME;
  const t = row.frames > 1 ? frame / (row.frames - 1) : 0;
  const camera = sampleFilmShotCamera(getFilmShotById(wiring.cameraShotId), t);
  const escapeProgress = wiring.escapeProgressRange
    ? wiring.escapeProgressRange[0] + (wiring.escapeProgressRange[1] - wiring.escapeProgressRange[0]) * t
    : 0;
  const lidSlide = wiring.lidSlideRange
    ? wiring.lidSlideRange[0] + (wiring.lidSlideRange[1] - wiring.lidSlideRange[0]) * t
    : 0;

  return {
    built: true,
    shotId: row.id,
    status: row.status,
    frame,
    tick,
    globalFrame,
    globalTick,
    t,
    areaId: wiring.areaId,
    handsInFrame: row.handsInFrame === 'yes',
    escapeState: wiring.escapeState,
    escapeProgress,
    lidSlide,
    carriedTorchActive: false,
    camera,
    mechanisms: { ...wiring.mechanisms },
    lighting: wiring.lighting,
  };
}
