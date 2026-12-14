// Phase 6 film runner (FR-1 / Round 475 / Turn 476): closed-form, order-independent film() and filmState(n)
// wired for all 23 known-camera shots + 9 Turn 476 camera proposals (proposals only, no takes kept).
//
// Hold enforcement:
// - The 20 known-camera + 7 proposed-camera shots with handsInFrame='yes' (27 total) stay HELD ('held_hands_t164') until Hands Trial 164 passes.
// - The 2 no-hands proposed-camera shots (m7-s3, m7-s4) carry status 'proposed_camera' (proposal only, not approved takes).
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

export interface ProposedCameraPath {
  readonly startPos: readonly [number, number, number];
  readonly endPos: readonly [number, number, number];
  readonly startLookAt: readonly [number, number, number];
  readonly endLookAt: readonly [number, number, number];
  readonly vfovDeg: number;
  readonly basis: string;
}

export interface FilmShotWiring {
  readonly shotId: string;
  readonly cameraShotId: FilmShotId | null;
  readonly proposedCamera?: ProposedCameraPath;
  readonly cameraProposal?: boolean;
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
  readonly cameraProposal: boolean;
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

/** Turn 476 camera proposals ONLY (no takes kept, nothing merged): 9 shots built from existing fixed views / walk ticks. */
export const PROPOSED_CAMERA_SHOT_WIRING: Readonly<Record<string, FilmShotWiring>> = {
  'm1-s2': {
    shotId: 'm1-s2',
    cameraShotId: null,
    cameraProposal: true,
    proposedCamera: {
      startPos: [22.987, 0.45, 54.946],
      endPos: [22.96, 0.44, 54.91],
      startLookAt: [22.4, -0.55, 54.1],
      endLookAt: [22.42, -0.56, 54.12],
      vfovDeg: 52,
      basis: 'walk_tick [22.987,-1.2,54.946] take_tool(torch)',
    },
    areaId: '1',
    escapeState: false,
    lighting: CAMP_LIGHTING,
    mechanisms: { escapeActive: false },
  },
  'm1-s3': {
    shotId: 'm1-s3',
    cameraShotId: null,
    cameraProposal: true,
    proposedCamera: {
      startPos: [22.96, 0.44, 54.91],
      endPos: [22.94, 0.43, 54.88],
      startLookAt: [22.42, -0.56, 54.12],
      endLookAt: [22.46, -0.58, 54.14],
      vfovDeg: 52,
      basis: 'walk_tick [22.987,-1.2,54.946] take_tool(prybar)',
    },
    areaId: '1',
    escapeState: false,
    lighting: CAMP_LIGHTING,
    mechanisms: { escapeActive: false },
  },
  'm1-s4': {
    shotId: 'm1-s4',
    cameraShotId: null,
    cameraProposal: true,
    proposedCamera: {
      startPos: [22.94, 0.43, 54.88],
      endPos: [22.90, 0.46, 54.85],
      startLookAt: [22.46, -0.58, 54.14],
      endLookAt: [22.50, -0.52, 54.15],
      vfovDeg: 52,
      basis: 'walk_tick [22.987,-1.2,54.946] take_tool(disc)->camp_tools_taken',
    },
    areaId: '1',
    escapeState: false,
    lighting: CAMP_LIGHTING,
    mechanisms: { escapeActive: false },
  },
  'm7-s2': {
    shotId: 'm7-s2',
    cameraShotId: null,
    cameraProposal: true,
    proposedCamera: {
      startPos: [0.0, -1.85, -70.2],
      endPos: [-2.2, -1.85, -77.35],
      startLookAt: [-0.4, -1.65, -84.0],
      endLookAt: [0.6, -1.65, -88.0],
      vfovDeg: 58,
      basis: 'walk_ticks gallery_entry [0,-3.5,-70.2]->[-2.6,-77.35]',
    },
    areaId: '7',
    escapeState: false,
    lighting: INTERIOR_DARK,
    mechanisms: { escapeActive: false, scorpionDefeated: false },
  },
  'm7-s3': {
    shotId: 'm7-s3',
    cameraShotId: null,
    cameraProposal: true,
    proposedCamera: {
      startPos: [-2.2, -1.85, -84.35],
      endPos: [-1.8, -1.85, -91.35],
      startLookAt: [1.8, -1.55, -90.5],
      endLookAt: [1.2, -1.55, -96.5],
      vfovDeg: 56,
      basis: 'walk_ticks [-2.6,-3.5,-84.35]->[-2.6,-3.5,-91.35] gallery_approaching',
    },
    areaId: '7',
    escapeState: false,
    lighting: INTERIOR_DARK,
    mechanisms: { escapeActive: false, scorpionDefeated: false },
  },
  'm7-s4': {
    shotId: 'm7-s4',
    cameraShotId: null,
    cameraProposal: true,
    proposedCamera: {
      startPos: [0.0, -2.014, -71.277],
      endPos: [0.0, -2.014, -72.0],
      startLookAt: [0.0, -0.918, -81.217],
      endLookAt: [0.0, -0.95, -82.0],
      vfovDeg: 61.84,
      basis: 'fixed_view gallery.look (world/layout.json LOOK)',
    },
    areaId: '7',
    escapeState: false,
    lighting: INTERIOR_DARK,
    mechanisms: { escapeActive: false, scorpionDefeated: false },
  },
  'm7-s6': {
    shotId: 'm7-s6',
    cameraShotId: null,
    cameraProposal: true,
    proposedCamera: {
      startPos: [0.0, -1.85, -96.0],
      endPos: [0.35, -1.85, -95.6],
      startLookAt: [0.0, -2.35, -101.5],
      endLookAt: [0.0, -2.35, -101.5],
      vfovDeg: 54,
      basis: 'fixed_view scorpion.test / walk_tick [0,-3.5,-96] gallery_scorpion_fight',
    },
    areaId: '7',
    escapeState: false,
    lighting: INTERIOR_DARK,
    mechanisms: { escapeActive: false, scorpionDefeated: false },
  },
  'm7-s7': {
    shotId: 'm7-s7',
    cameraShotId: null,
    cameraProposal: true,
    proposedCamera: {
      startPos: [0.35, -1.85, -95.6],
      endPos: [0.0, -1.85, -96.2],
      startLookAt: [0.0, -2.55, -101.5],
      endLookAt: [0.0, -2.85, -101.5],
      vfovDeg: 54,
      basis: 'walk_tick [0,-3.5,-96] strike_scorpion -> gallery_scorpion_defeated',
    },
    areaId: '7',
    escapeState: false,
    lighting: INTERIOR_DARK,
    mechanisms: { escapeActive: false, scorpionDefeated: true },
  },
  'm8-s4': {
    shotId: 'm8-s4',
    cameraShotId: null,
    cameraProposal: true,
    proposedCamera: {
      startPos: [-1.312, -1.35, -111.125],
      endPos: [-1.25, -1.32, -111.08],
      startLookAt: [0.0, -2.15, -111.125],
      endLookAt: [0.0, -2.05, -111.125],
      vfovDeg: 48,
      basis: 'walk_tick [-1.312,-3,-111.125] lift_mask -> escape_burial_start',
    },
    areaId: '8',
    escapeState: true,
    escapeProgressRange: [0.0, 0.08],
    lidSlideRange: [0.55, 0.55],
    lighting: INTERIOR_DARK,
    mechanisms: { escapeActive: true, scorpionDefeated: true, burialOilLit: true, burialKeyUsed: true, sarcophagusOpen: true, maskLifted: true },
  },
};

export const PROPOSED_CAMERA_SHOT_IDS: readonly string[] = Object.keys(PROPOSED_CAMERA_SHOT_WIRING);
export const ALL_WIRED_SHOT_IDS: readonly string[] = [...WIRED_KNOWN_CAMERA_SHOT_IDS, ...PROPOSED_CAMERA_SHOT_IDS];

function sampleProposedCamera(p: ProposedCameraPath, t: number): SampledFilmCamera {
  const lerp3 = (
    a: readonly [number, number, number],
    b: readonly [number, number, number],
  ): [number, number, number] => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
  return {
    t,
    pos: lerp3(p.startPos, p.endPos),
    lookAt: lerp3(p.startLookAt, p.endLookAt),
    vfovDeg: p.vfovDeg,
  };
}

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
    wiredShotIds: ALL_WIRED_SHOT_IDS,
    limits: validateFilmLimits(),
    shots: FILM_SHOT_TABLE,
    openItems: FILM_SHOT_TABLE_OPEN_ITEMS,
    note: 'Turn 476: 23 known-camera shots + 9 proposed cameras wired as proposals only (3 ready, 2 non-hands proposed_camera, 27 hands HELD until Hands Trial 164 passes). No film recording until Brandon releases Review stop 1.',
  };
}

/**
 * Derive the complete world state for shot frame n (0 <= n < row.frames)
 * purely from tick = 2 * n (closed form; zero dependence on prior frames).
 */
export function computeFilmState(frame: number, shotId: string = ACTIVE_FILM_SHOT_ID): FilmFrameState {
  const row = getFilmShotRow(shotId);
  const wiring = KNOWN_CAMERA_SHOT_WIRING[row.id] ?? PROPOSED_CAMERA_SHOT_WIRING[row.id];
  if (!wiring) {
    throw new Error(`filmState(${frame}, "${row.id}"): shot has no wired camera (${row.picture})`);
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
  const camera = wiring.cameraShotId
    ? sampleFilmShotCamera(getFilmShotById(wiring.cameraShotId), t)
    : sampleProposedCamera(wiring.proposedCamera!, t);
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
    cameraProposal: row.cameraProposal,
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
