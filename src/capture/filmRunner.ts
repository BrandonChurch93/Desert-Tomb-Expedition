// Phase 6 film runner (FR-1): closed-form, order-independent film() and filmState(n)
// for ONE non-escape shot (m8-s2: Burial Chamber Blaze, S10 camera, no hands in frame).
//
// Determinism rule (kit/05-ARCHITECTURE.md "Recording and rendering"):
// filmState(n) derives the complete world state for frame n purely from saved/closed-form data
// for tick 2n, never from frames drawn before it.

import { getFilmShotById, sampleFilmShotCamera, type SampledFilmCamera } from './filmShots';
import {
  FILM_SHOT_TABLE,
  FILM_SHOT_TABLE_OPEN_ITEMS,
  FILM_SHOT_TABLE_TOTAL_FRAMES,
  getFilmShotRow,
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
  readonly escapeActive: boolean;
  readonly scorpionDefeated: boolean;
  readonly burialOilLit: boolean;
  readonly burialKeyUsed: boolean;
  readonly sarcophagusOpen: boolean;
  readonly maskLifted: boolean;
}

export interface FilmFrameState {
  readonly built: true;
  readonly shotId: typeof ACTIVE_FILM_SHOT_ID;
  readonly frame: number;
  readonly tick: number;
  readonly globalFrame: number;
  readonly globalTick: number;
  readonly t: number;
  readonly areaId: '8';
  readonly handsInFrame: false;
  readonly lidSlide: number;
  readonly carriedTorchActive: false;
  readonly camera: SampledFilmCamera;
  readonly mechanisms: FilmMechanismSnapshot;
  readonly lighting: FilmLightingState;
}

export interface FilmInfoReport {
  readonly built: true;
  readonly activeShotId: typeof ACTIVE_FILM_SHOT_ID;
  readonly frames: number;
  readonly fps: number;
  readonly tickHz: number;
  readonly ticksPerFrame: number;
  readonly totalCutFrames: number;
  readonly shots: readonly FilmShotTableRow[];
  readonly openItems: readonly string[];
  readonly note: string;
}

const ACTIVE_ROW = getFilmShotRow(ACTIVE_FILM_SHOT_ID);
const ACTIVE_CAMERA_SPEC = getFilmShotById('S10');

export function computeFilmInfo(fps = FILM_FPS): FilmInfoReport {
  return {
    built: true,
    activeShotId: ACTIVE_FILM_SHOT_ID,
    frames: ACTIVE_ROW.frames,
    fps,
    tickHz: FILM_TICK_HZ,
    ticksPerFrame: TICKS_PER_FILM_FRAME,
    totalCutFrames: FILM_SHOT_TABLE_TOTAL_FRAMES,
    shots: FILM_SHOT_TABLE,
    openItems: FILM_SHOT_TABLE_OPEN_ITEMS,
    note: 'FR-1 groundwork: closed-form stateless runner implemented for shot m8-s2 (Burial Chamber Blaze, S10, no hands in frame). Full film recording remains held by Review stop 1.',
  };
}

/**
 * Derive the complete world state for shot frame n (0 <= n < ACTIVE_ROW.frames)
 * purely from tick = 2 * n (closed form; zero dependence on prior frames).
 */
export function computeFilmState(frame: number): FilmFrameState {
  if (!Number.isInteger(frame) || frame < 0 || frame >= ACTIVE_ROW.frames) {
    throw new Error(
      `filmState(${frame}) out of range for shot ${ACTIVE_FILM_SHOT_ID}: valid frames are 0..${ACTIVE_ROW.frames - 1}`,
    );
  }
  const tick = frame * TICKS_PER_FILM_FRAME;
  const globalFrame = ACTIVE_ROW.startFrame + frame;
  const globalTick = globalFrame * TICKS_PER_FILM_FRAME;
  const t = ACTIVE_ROW.frames > 1 ? frame / (ACTIVE_ROW.frames - 1) : 0;
  const camera = sampleFilmShotCamera(ACTIVE_CAMERA_SPEC, t);

  return {
    built: true,
    shotId: ACTIVE_FILM_SHOT_ID,
    frame,
    tick,
    globalFrame,
    globalTick,
    t,
    areaId: '8',
    handsInFrame: false,
    lidSlide: 0,
    carriedTorchActive: false,
    camera,
    mechanisms: {
      escapeActive: false,
      scorpionDefeated: true,
      burialOilLit: true,
      burialKeyUsed: false,
      sarcophagusOpen: false,
      maskLifted: false,
    },
    lighting: {
      mode: 'dark',
      backgroundHex: 0x050507,
      fogHex: 0x07090f,
      fogDensity: 0.016,
      exposure: 1.12,
    },
  };
}
