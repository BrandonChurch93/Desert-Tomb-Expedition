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

import { IRON_TORCH_HOLDERS, type ToolLocation, type ToolSystemState } from '../hands/tools';
import { WalkSimulation, buildFullRouteScript } from '../walk/simulation';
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
  readonly rampBrazierLit?: boolean;
  readonly rampWallTorchesLit?: readonly [boolean, boolean, boolean];
  readonly dartStonePressed?: boolean;
  readonly pillarsOilLit?: boolean;
  readonly pillarsBeamAligned?: boolean;
  readonly pillarsDoorOpen?: boolean;
  readonly sunBeamHitsSeal?: boolean;
  readonly pillarsFarDoorOpenProgress?: number;
  readonly mirrorsAligned?: readonly [boolean, boolean, boolean, boolean];
  readonly bridgeOilLit?: boolean;
  readonly bridgeExtended?: boolean;
  readonly bridgeSwingProgress?: number;
  readonly bridgeOilBasinLit?: boolean;
  readonly bridgeFarBowlsLit?: boolean;
  readonly keyRoomWallTorchesLit?: readonly [boolean, boolean];
  readonly galleryTorchesLit?: readonly boolean[];
  readonly scorpionDefeated?: boolean;
  readonly burialOilLit?: boolean;
  readonly burialKeyUsed?: boolean;
  readonly sarcophagusOpen?: boolean;
  readonly sarcophagusLidOpenProgress?: number;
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

export interface FilmToolSeed {
  readonly torch: { readonly location: ToolLocation; readonly lit: boolean };
  readonly prybar: { readonly location: ToolLocation };
  readonly disc: { readonly location: ToolLocation };
  readonly brush?: { readonly location: ToolLocation };
  readonly key?: { readonly location: ToolLocation };
  readonly mask?: { readonly location: ToolLocation };
  readonly torchHolderId: string | null;
}

export interface FilmFrameState {
  readonly built: true;
  readonly shotId: string;
  readonly status: FilmShotStatus;
  readonly cameraProposal: boolean;
  readonly frame: number;
  readonly tick: number;
  readonly realWalkTick?: number;
  readonly globalFrame: number;
  readonly globalTick: number;
  readonly t: number;
  readonly areaId: string;
  readonly handsInFrame: boolean;
  readonly toolSeed: FilmToolSeed | null;
  readonly escapeState: boolean;
  readonly escapeProgress: number;
  readonly lidSlide: number;
  readonly carriedTorchActive: boolean;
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
  'm1-s5': {
    shotId: 'm1-s5',
    cameraShotId: 'S01',
    proposedCamera: {
      startPos: [22.15, 0.12, 53.75],
      endPos: [22.75, 0.05, 53.55],
      startLookAt: [24.05, -0.55, 52.35],
      endLookAt: [24.18, -0.50, 52.28],
      vfovDeg: 52,
      basis: 'Turn 481 camera fix: folding trestle map table & lit oil lamp framed in foreground',
    },
    areaId: '1',
    escapeState: false,
    lighting: CAMP_LIGHTING,
    mechanisms: { escapeActive: false },
  },
  'm2-s1': { shotId: 'm2-s1', cameraShotId: 'S02', areaId: '2', escapeState: false, lighting: FRONT_LIGHTING, mechanisms: { escapeActive: false, tombDoorOpenProgress: 0 } },
  'm2-s2': { shotId: 'm2-s2', cameraShotId: 'S02', areaId: '2', escapeState: false, lighting: FRONT_LIGHTING, mechanisms: { escapeActive: false, tombDoorOpenProgress: 0 } },
  'm2-s3': { shotId: 'm2-s3', cameraShotId: 'S02', areaId: '2', escapeState: false, lighting: FRONT_LIGHTING, mechanisms: { escapeActive: false, tombDoorOpenProgress: 0.65 } },
  'm3-s1': {
    shotId: 'm3-s1',
    cameraShotId: 'S03',
    proposedCamera: {
      startPos: [-0.095, 1.55, -1.645],
      endPos: [0.0, 0.65, -9.2],
      startLookAt: [0.45, -0.55, -11.4],
      endLookAt: [0.0, -1.55, -18.5],
      vfovDeg: 45.83,
      basis: 'Turn 479 camera fix: upper ramp descent and torch lighting',
    },
    areaId: '3',
    escapeState: false,
    lighting: RAMP_DARK,
    mechanisms: { escapeActive: false, tombDoorOpenProgress: 1 },
  },
  'm3-s2': {
    shotId: 'm3-s2',
    cameraShotId: 'S03',
    proposedCamera: {
      startPos: [0.0, -0.55, -14.2],
      endPos: [0.0, -1.65, -20.8],
      startLookAt: [0.0, -2.35, -22.0],
      endLookAt: [0.0, -2.55, -26.5],
      vfovDeg: 48,
      basis: 'Turn 479 camera fix: lower ramp dart-trap floor stone progression',
    },
    areaId: '3',
    escapeState: false,
    lighting: RAMP_DARK,
    mechanisms: { escapeActive: false, tombDoorOpenProgress: 1 },
  },
  'm4-s1': { shotId: 'm4-s1', cameraShotId: 'S04', areaId: '4', escapeState: false, lighting: INTERIOR_DARK, mechanisms: { escapeActive: false, pillarsOilLit: false } },
  'm4-s2': { shotId: 'm4-s2', cameraShotId: 'S04', areaId: '4', escapeState: false, lighting: INTERIOR_DARK, mechanisms: { escapeActive: false, pillarsOilLit: true } },
  'm5-s1': {
    shotId: 'm5-s1',
    cameraShotId: 'S04',
    proposedCamera: {
      startPos: [-0.65, -1.85, -35.2],
      endPos: [0.55, -1.85, -39.5],
      startLookAt: [1.8, -1.7, -38.5],
      endLookAt: [-1.4, -1.5, -45.0],
      vfovDeg: 50,
      basis: 'Turn 479 camera fix: Hall of Pillars bronze mirror alignment & beam bounce',
    },
    areaId: '4',
    escapeState: false,
    lighting: INTERIOR_DARK,
    mechanisms: { escapeActive: false, pillarsOilLit: true, pillarsBeamAligned: false, mirrorsAligned: [true, true, false, false], sunBeamHitsSeal: false, pillarsFarDoorOpenProgress: 0 },
  },
  'm5-s2': {
    shotId: 'm5-s2',
    cameraShotId: 'S04',
    proposedCamera: {
      startPos: [0.0, -1.85, -43.5],
      endPos: [0.0, -1.85, -48.0],
      startLookAt: [0.0, -1.55, -53.0],
      endLookAt: [0.0, -1.55, -53.2],
      vfovDeg: 46,
      basis: 'Turn 479 camera fix: glowing far-door sun seal & sliding stone leaves opening to Bridge',
    },
    areaId: '4',
    escapeState: false,
    lighting: INTERIOR_DARK,
    mechanisms: { escapeActive: false, pillarsOilLit: true, pillarsBeamAligned: true, pillarsDoorOpen: true, mirrorsAligned: [true, true, true, true], sunBeamHitsSeal: true, pillarsFarDoorOpenProgress: 0.72 },
  },
  'm6-s1': {
    shotId: 'm6-s1',
    cameraShotId: 'S06',
    proposedCamera: {
      startPos: [-0.55, -1.75, -54.3],
      endPos: [0.0, -1.85, -54.8],
      startLookAt: [0.25, -3.4, -58.5],
      endLookAt: [0.0, -2.35, -62.5],
      vfovDeg: 44,
      basis: 'Turn 479 camera fix: Bridge near ledge, oil gutter & chasm glance',
    },
    areaId: '5',
    escapeState: false,
    lighting: INTERIOR_DARK,
    mechanisms: { escapeActive: false, bridgeOilLit: true, bridgeExtended: true, bridgeOilBasinLit: true, bridgeFarBowlsLit: true, bridgeSwingProgress: 0.65 },
  },
  'm6-s2': {
    shotId: 'm6-s2',
    cameraShotId: 'S06',
    proposedCamera: {
      startPos: [0.0, -1.85, -55.6],
      endPos: [0.0, -1.85, -58.8],
      startLookAt: [0.0, -2.15, -64.5],
      endLookAt: [0.0, -2.0, -65.2],
      vfovDeg: 42,
      basis: 'Turn 479 camera fix: mid-bridge crossing cleanly between swinging blade chains',
    },
    areaId: '5',
    escapeState: false,
    lighting: INTERIOR_DARK,
    mechanisms: { escapeActive: false, bridgeOilLit: true, bridgeExtended: true, bridgeOilBasinLit: true, bridgeFarBowlsLit: true, bridgeSwingProgress: 1.0 },
  },
  'm6-s3': {
    shotId: 'm6-s3',
    cameraShotId: 'S06',
    proposedCamera: {
      startPos: [0.0, -1.85, -61.2],
      endPos: [0.0, -1.85, -64.2],
      startLookAt: [0.0, -1.9, -66.5],
      endLookAt: [0.0, -1.95, -68.0],
      vfovDeg: 46,
      basis: 'Turn 479 camera fix: far ledge between fire bowls entering gilded Key Room doorway',
    },
    areaId: '5',
    escapeState: false,
    lighting: INTERIOR_DARK,
    mechanisms: { escapeActive: false, bridgeOilLit: true, bridgeExtended: true, bridgeOilBasinLit: true, bridgeFarBowlsLit: true, bridgeSwingProgress: 1.0 },
  },
  'm7-s1': {
    shotId: 'm7-s1',
    cameraShotId: 'S08',
    proposedCamera: {
      startPos: [0.0, -1.85, -71.5],
      endPos: [0.0, -1.85, -74.0],
      startLookAt: [0.0, -1.65, -83.5],
      endLookAt: [0.0, -1.65, -86.0],
      vfovDeg: 58,
      basis: 'Turn 482 proposal: 1.65 m eye height (y=-1.85), walker-lit Pillars 2-3 L/R (4 torches)',
    },
    areaId: '7',
    escapeState: false,
    lighting: INTERIOR_DARK,
    mechanisms: { escapeActive: false, scorpionDefeated: false },
  },
  'm7-s5': {
    shotId: 'm7-s5',
    cameraShotId: 'S09',
    proposedCamera: {
      startPos: [1.95, -1.85, -104.05],
      endPos: [1.85, -1.85, -103.95],
      startLookAt: [-1.80, -2.85, -101.80],
      endLookAt: [-1.75, -2.85, -101.70],
      vfovDeg: 52,
      basis: 'Ruling 486/487 camera-first re-place: north-east angle framing giant scorpion against lit Gallery aisle',
    },
    areaId: '7',
    escapeState: false,
    lighting: INTERIOR_DARK,
    mechanisms: { escapeActive: false, scorpionDefeated: false },
  },
  'm8-s1': { shotId: 'm8-s1', cameraShotId: 'S10', areaId: '8', escapeState: false, lighting: INTERIOR_DARK, mechanisms: { escapeActive: false, scorpionDefeated: true, burialOilLit: false } },
  'm8-s2': { shotId: 'm8-s2', cameraShotId: 'S10', areaId: '8', escapeState: false, lighting: INTERIOR_DARK, mechanisms: { escapeActive: false, scorpionDefeated: true, burialOilLit: true, burialKeyUsed: false, sarcophagusOpen: false, maskLifted: false } },
  'm8-s3': {
    shotId: 'm8-s3',
    cameraShotId: 'S11',
    proposedCamera: {
      startPos: [-0.48, -1.82, -110.50],
      endPos: [-0.34, -2.00, -110.90],
      startLookAt: [-0.04, -2.46, -111.10],
      endLookAt: [0.0, -2.47, -111.18],
      vfovDeg: 50,
      basis: 'Turn 481 camera fix: open -x cavity side looking straight down at gold burial mask',
    },
    areaId: '8',
    escapeState: false,
    lidSlideRange: [0.75, 1.0],
    lighting: INTERIOR_DARK,
    mechanisms: { escapeActive: false, scorpionDefeated: true, burialOilLit: true, burialKeyUsed: true, sarcophagusOpen: true, maskLifted: false },
  },
  'm9-s1': {
    shotId: 'm9-s1',
    cameraShotId: 'S12',
    proposedCamera: {
      startPos: [0.45, -1.65, -103.5],
      endPos: [0.35, -1.65, -95.5],
      startLookAt: [0.0, -1.75, -88.0],
      endLookAt: [0.0, -1.75, -82.0],
      vfovDeg: 57,
      basis: 'Turn 479 camera fix: collapsing Gallery of Kings sprint past fallen king',
    },
    areaId: '9',
    escapeState: true,
    escapeProgressRange: [0.15, 0.40],
    lighting: INTERIOR_DARK,
    mechanisms: { escapeActive: true, scorpionDefeated: true, burialOilLit: true, maskLifted: true },
  },
  'm9-s2': {
    shotId: 'm9-s2',
    cameraShotId: 'S12',
    proposedCamera: {
      startPos: [0.0, -1.75, -49.0],
      endPos: [0.0, -1.75, -34.0],
      startLookAt: [0.0, -1.45, -28.0],
      endLookAt: [0.0, -0.5, -18.0],
      vfovDeg: 56,
      basis: 'Turn 479 camera fix: escape run through falling Hall of Pillars toward entry ramp & night exit',
    },
    areaId: '9',
    escapeState: true,
    escapeProgressRange: [0.45, 0.78],
    lighting: INTERIOR_DARK,
    mechanisms: { escapeActive: true, scorpionDefeated: true, pillarsOilLit: true, burialOilLit: true, maskLifted: true },
  },
  'm9-s3': { shotId: 'm9-s3', cameraShotId: 'S13a', areaId: '9', escapeState: true, escapeProgressRange: [0.85, 0.96], lighting: NIGHT_MOONLIT, mechanisms: { escapeActive: true, scorpionDefeated: true, burialOilLit: true, maskLifted: true } },
  'ending-s1': {
    shotId: 'ending-s1',
    cameraShotId: 'S13b',
    proposedCamera: {
      startPos: [4.2, 0.45, 29.2],
      endPos: [5.8, 0.45, 31.8],
      startLookAt: [14.0, 0.25, 42.0],
      endLookAt: [23.8, -0.25, 52.0],
      vfovDeg: 36,
      basis: 'Turn 479 camera fix: advanced past canyon mouth throat to clear left-edge stone jamb clipping',
    },
    areaId: '9',
    escapeState: true,
    escapeProgressRange: [0.98, 1.0],
    lighting: NIGHT_MOONLIT,
    mechanisms: { escapeActive: true, scorpionDefeated: true, burialOilLit: true, maskLifted: true },
  },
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
      startPos: [-1.5, -1.85, -83.5],
      endPos: [-1.2, -1.85, -89.5],
      startLookAt: [1.9, -1.85, -89.5],
      endLookAt: [1.6, -1.85, -95.0],
      vfovDeg: 56,
      basis: 'Turn 484 unmerged reframe proposal: 1.65 m eye height (y=-1.85), slight right/down aim shift onto lit kings & floor (12 torches, pre-scorpion)',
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
      startPos: [0.0, -1.85, -71.5],
      endPos: [0.0, -1.85, -73.0],
      startLookAt: [0.0, -1.45, -84.0],
      endLookAt: [0.0, -1.45, -86.0],
      vfovDeg: 60,
      basis: 'Turn 482 proposal: 1.65 m eye height (y=-1.85, raised from -2.014), walker-lit Pillars 2-7 L/R (12 torches)',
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
      startPos: [1.65, -1.85, -103.95],
      endPos: [1.55, -1.85, -103.85],
      startLookAt: [-1.60, -2.75, -101.20],
      endLookAt: [-1.55, -2.75, -101.10],
      vfovDeg: 54,
      basis: 'Ruling 486/487 camera-first re-place: north-east strike angle framing giant scorpion beside prybar against lit Gallery aisle',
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
      startPos: [1.85, -1.85, -103.95],
      endPos: [1.75, -1.85, -103.85],
      startLookAt: [-1.40, -2.95, -101.00],
      endLookAt: [-1.35, -2.95, -100.90],
      vfovDeg: 54,
      basis: 'Ruling 486/487 camera-first re-place: north-east angle framing defeated scorpion against lit Gallery aisle',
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
      startPos: [-1.48, -1.46, -110.52],
      endPos: [-1.42, -1.44, -110.48],
      startLookAt: [0.10, -1.62, -111.25],
      endLookAt: [0.10, -1.58, -111.25],
      vfovDeg: 50,
      basis: 'Ruling 486/487 m8-s4 camera re-place: hero angle on lifted gold burial mask against lit gold walls & oil flames (zero lighting change)',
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

const SEED_LIT_TORCH_AND_PRYBAR: FilmToolSeed = {
  torch: { location: 'other_hand', lit: true },
  prybar: { location: 'main_hand' },
  disc: { location: 'rides_at' },
  torchHolderId: null,
};

const SEED_ESCAPE_MASK_AND_TORCH: FilmToolSeed = {
  torch: { location: 'other_hand', lit: true },
  prybar: { location: 'rides_at' },
  disc: { location: 'rides_at' },
  mask: { location: 'main_hand' },
  torchHolderId: null,
};

/**
 * Per-shot tool seeds for every shot with handsInFrame='yes' (Turn 477 follow-up).
 * Shots without handsInFrame carry toolSeed=null; mounting hands without a seed throws.
 */
export const SHOT_TOOL_SEEDS: Readonly<Record<string, FilmToolSeed>> = {
  // 7 Turn 477 hands proposal shots (exact per-moment tool states):
  'm1-s2': {
    torch: { location: 'other_hand', lit: false },
    prybar: { location: 'camp_crate' },
    disc: { location: 'camp_crate' },
    torchHolderId: null,
  },
  'm1-s3': {
    torch: { location: 'other_hand', lit: false },
    prybar: { location: 'main_hand' },
    disc: { location: 'camp_crate' },
    torchHolderId: null,
  },
  'm1-s4': {
    torch: { location: 'rides_at', lit: false },
    prybar: { location: 'rides_at' },
    disc: { location: 'main_hand' },
    torchHolderId: null,
  },
  'm7-s2': SEED_LIT_TORCH_AND_PRYBAR,
  'm7-s6': SEED_LIT_TORCH_AND_PRYBAR,
  'm7-s7': SEED_LIT_TORCH_AND_PRYBAR,
  'm8-s4': {
    torch: { location: 'rides_at', lit: true },
    prybar: { location: 'rides_at' },
    disc: { location: 'rides_at' },
    mask: { location: 'main_hand' },
    torchHolderId: 'holder_sarcophagus',
  },
  // 20 known-camera hands shots:
  'm1-s5': SEED_LIT_TORCH_AND_PRYBAR,
  'm2-s1': SEED_LIT_TORCH_AND_PRYBAR,
  'm2-s2': {
    torch: { location: 'door_seal_holder', lit: true },
    prybar: { location: 'rides_at' },
    disc: { location: 'rides_at' },
    brush: { location: 'main_hand' },
    torchHolderId: 'holder_door_seal',
  },
  'm2-s3': {
    torch: { location: 'door_seal_holder', lit: true },
    prybar: { location: 'rides_at' },
    disc: { location: 'main_hand' },
    torchHolderId: 'holder_door_seal',
  },
  'm3-s1': SEED_LIT_TORCH_AND_PRYBAR,
  'm3-s2': SEED_LIT_TORCH_AND_PRYBAR,
  'm4-s1': SEED_LIT_TORCH_AND_PRYBAR,
  'm4-s2': SEED_LIT_TORCH_AND_PRYBAR,
  'm5-s1': SEED_LIT_TORCH_AND_PRYBAR,
  'm5-s2': SEED_LIT_TORCH_AND_PRYBAR,
  'm6-s1': SEED_LIT_TORCH_AND_PRYBAR,
  'm6-s2': SEED_LIT_TORCH_AND_PRYBAR,
  'm6-s3': SEED_LIT_TORCH_AND_PRYBAR,
  'm7-s1': SEED_LIT_TORCH_AND_PRYBAR,
  'm7-s5': SEED_LIT_TORCH_AND_PRYBAR,
  'm8-s1': SEED_LIT_TORCH_AND_PRYBAR,
  'm8-s3': {
    torch: { location: 'rides_at', lit: true },
    prybar: { location: 'rides_at' },
    disc: { location: 'rides_at' },
    torchHolderId: 'holder_sarcophagus',
  },
  'm9-s1': SEED_ESCAPE_MASK_AND_TORCH,
  'm9-s2': SEED_ESCAPE_MASK_AND_TORCH,
  'ending-s1': SEED_ESCAPE_MASK_AND_TORCH,
};

/** Throws if a shot mounts hands without a per-shot tool seed. */
export function requireFilmToolSeed(state: Pick<FilmFrameState, 'shotId' | 'handsInFrame' | 'toolSeed'>): FilmToolSeed {
  if (!state.handsInFrame) {
    throw new Error(`Shot "${state.shotId}" does not mount hands (handsInFrame=false)`);
  }
  if (!state.toolSeed) {
    throw new Error(`Shot "${state.shotId}" mounts hands without a per-shot tool seed`);
  }
  return state.toolSeed;
}

/** Apply a closed-form per-shot tool seed to ToolSystemState before calling BlockoutScene.syncTools(). */
export function applyFilmToolSeed(tools: ToolSystemState, seed: FilmToolSeed): void {
  tools.inventory.torch.location = seed.torch.location;
  tools.inventory.torch.lit = seed.torch.lit;
  tools.inventory.prybar.location = seed.prybar.location;
  tools.inventory.disc.location = seed.disc.location;
  if (seed.brush) tools.inventory.brush.location = seed.brush.location;
  if (seed.key) tools.inventory.key.location = seed.key.location;
  if (seed.mask) tools.inventory.mask.location = seed.mask.location;
  tools.torchHolderId = seed.torchHolderId;
  if (seed.torchHolderId) {
    const holder = IRON_TORCH_HOLDERS.find((h) => h.id === seed.torchHolderId);
    if (holder) {
      tools.positions.torch = [holder.position[0], holder.position[1], holder.position[2]];
    }
  }
}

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

interface GalleryWalkTickSnapshot {
  readonly tick: number;
  readonly galleryTorchesLit: readonly boolean[];
  readonly carriedTorchLit: boolean;
}

let cachedGalleryWalkLegs: Readonly<Record<string, readonly GalleryWalkTickSnapshot[]>> | null = null;

/**
 * Runs the real WalkSimulation up to Area 7 entry (`gallery_entry`), then steps the performer's
 * real walk down the Gallery of Kings across shots `m7-s1`..`m7-s4`.
 * Every wall torch that ignites does so solely by real performer touch inside WalkSimulation.stepOneTick()
 * — zero hand-set fire counts and zero borrowed Look Pick state.
 */
function getGalleryWalkLegs(): Readonly<Record<string, readonly GalleryWalkTickSnapshot[]>> {
  if (cachedGalleryWalkLegs) return cachedGalleryWalkLegs;
  const sim = new WalkSimulation(1922, FILM_TICK_HZ);
  const fullScript = buildFullRouteScript({ includeTreasury: false });
  const entryIdx = fullScript.findIndex((c) => c.targetStateId === 'gallery_entry');
  const prefix = entryIdx >= 0 ? fullScript.slice(0, entryIdx + 1) : fullScript;
  sim.runScript(prefix);

  const recordLeg = (runLeg: () => void): GalleryWalkTickSnapshot[] => {
    const snaps: GalleryWalkTickSnapshot[] = [];
    const pushSnap = () => {
      const torch = sim.state.tools.inventory.torch;
      snaps.push({
        tick: sim.state.tick,
        galleryTorchesLit: [...sim.state.mechanisms.galleryTorchesLit],
        carriedTorchLit:
          torch.lit && (torch.location === 'other_hand' || torch.location === 'main_hand'),
      });
    };
    pushSnap();
    sim.onTick = () => pushSnap();
    runLeg();
    sim.onTick = undefined;
    return snaps;
  };

  // Player-reachable pre-walk for m7-s1: walker enters gallery and touches Pillars 2 & 3 L/R (4/16 lit)
  sim.moveTo([-2.6, -3.5, -77.35]);
  sim.moveTo([2.6, -3.5, -77.35]);
  sim.moveTo([-2.6, -3.5, -80.85]);
  sim.moveTo([2.6, -3.5, -80.85]);
  sim.moveTo([0.0, -3.5, -72.75]);

  // m7-s1: 1.65 m view down the newly lit entrance bays (4/16 lit by walker touch)
  const m7s1 = recordLeg(() => {
    sim.moveTo([0.0, -3.5, -74.0]);
  });

  // m7-s2: continues from m7-s1 (camera kept as on c18e338c), walker touches Pillar 4 L (4 -> 5 lit)
  const m7s2 = recordLeg(() => {
    sim.moveTo([-2.6, -3.5, -84.35]);
  });

  // Player-reachable walk before m7-s3: walker finishes lighting Pillars 4 R through 7 L/R (12/16 lit, pre-scorpion)
  sim.moveTo([2.6, -3.5, -84.35]);
  sim.moveTo([-2.6, -3.5, -87.85]);
  sim.moveTo([2.6, -3.5, -87.85]);
  sim.moveTo([-2.6, -3.5, -91.35]);
  sim.moveTo([2.6, -3.5, -91.35]);
  sim.moveTo([-2.6, -3.5, -94.85]);
  sim.moveTo([2.6, -3.5, -94.85]);

  // m7-s3: 1.65 m view across mid-hall kings with Pillars 2-7 L/R lit (12/16 lit, pre-scorpion state)
  const m7s3 = recordLeg(() => {
    sim.moveTo([-1.2, -3.5, -89.5]);
  });

  // m7-s4: 1.65 m wide view down the lit Gallery of Kings (12/16 lit, Pillars 8-9 dark at far end)
  const m7s4 = recordLeg(() => {
    sim.waitSeconds(2.0);
  });

  cachedGalleryWalkLegs = {
    'm7-s1': m7s1,
    'm7-s2': m7s2,
    'm7-s3': m7s3,
    'm7-s4': m7s4,
  };
  return cachedGalleryWalkLegs;
}

interface RealWalkShotSnapshot {
  readonly tick: number;
  readonly mechanisms: FilmMechanismSnapshot;
}

type RealWalkWiredShotId = 'm3-s1' | 'm3-s2' | 'm7-s5' | 'm7-s6' | 'm7-s7' | 'm9-s1' | 'm9-s2';

const REAL_WALK_WIRED_SHOTS = new Set<string>([
  'm3-s1',
  'm3-s2',
  'm7-s5',
  'm7-s6',
  'm7-s7',
  'm9-s1',
  'm9-s2',
]);

let cachedRealWalkShotLegs: Readonly<Record<RealWalkWiredShotId, readonly RealWalkShotSnapshot[]>> | null = null;

/**
 * Runs the real recorded walk (`WalkSimulation(1922, 60)` executing `buildFullRouteScript({ includeTreasury: false, escapeRun: true })`)
 * once and captures the exact per-tick mechanism/fire state for the 7 shots whose prior wiring showed
 * states the real walk never produces:
 * - Two ramp shots: m3-s1 (ramp_top -> ramp_brazier_lit + wait), m3-s2 (ramp_dart_trap -> ramp_past_trap)
 * - Three scorpion shots: m7-s5, m7-s6 (gallery_scorpion_fight), m7-s7 (gallery_scorpion_defeated)
 * - Two escape shots: m9-s1 (escape_gallery_start -> escape_gallery_run), m9-s2 (escape_bridge_span_run -> escape_ramp_run)
 */
function getRealWalkShotLegs(): Readonly<Record<RealWalkWiredShotId, readonly RealWalkShotSnapshot[]>> {
  if (cachedRealWalkShotLegs) return cachedRealWalkShotLegs;
  const sim = new WalkSimulation(1922, FILM_TICK_HZ);
  const fullScript = buildFullRouteScript({ includeTreasury: false, escapeRun: true });
  const byTick: RealWalkShotSnapshot[] = [];

  const captureSnap = (): RealWalkShotSnapshot => {
    const m = sim.state.mechanisms;
    return {
      tick: sim.state.tick,
      mechanisms: {
        tombDoorOpenProgress: m.tombDoorOpenProgress,
        rampBrazierLit: m.rampBrazierLit,
        rampWallTorchesLit: [m.rampWallTorchesLit[0], m.rampWallTorchesLit[1], m.rampWallTorchesLit[2]],
        dartStonePressed: m.dartStonePressed,
        pillarsOilLit: m.pillarsOilLit,
        sunBeamHitsSeal: m.sunBeamHitsSeal,
        pillarsFarDoorOpenProgress: m.pillarsFarDoorOpenProgress,
        mirrorsAligned: [m.mirrorsAligned[0], m.mirrorsAligned[1], m.mirrorsAligned[2], m.mirrorsAligned[3]],
        bridgeSwingProgress: m.bridgeSwingProgress,
        bridgeOilBasinLit: m.bridgeOilBasinLit,
        bridgeFarBowlsLit: m.bridgeFarBowlsLit,
        keyRoomWallTorchesLit: [m.keyRoomWallTorchesLit[0], m.keyRoomWallTorchesLit[1]],
        galleryTorchesLit: [...m.galleryTorchesLit],
        scorpionDefeated: m.scorpionDefeated,
        burialOilLit: m.burialOilLit,
        sarcophagusLidOpenProgress: m.sarcophagusLidOpenProgress,
        maskLifted: m.maskLifted,
        escapeActive: m.escapeActive,
      },
    };
  };

  byTick.push(captureSnap());
  sim.onTick = () => {
    byTick.push(captureSnap());
  };

  const cmdEndTick: number[] = [];
  for (let i = 0; i < fullScript.length; i++) {
    sim.runScript([fullScript[i]]);
    cmdEndTick.push(sim.state.tick);
  }
  sim.onTick = undefined;

  const findCmdIdx = (pred: (c: (typeof fullScript)[number], i: number) => boolean): number => {
    const idx = fullScript.findIndex(pred);
    if (idx < 0) throw new Error('Real walk script missing expected command for film state wiring');
    return idx;
  };

  const rampTopIdx = findCmdIdx((c) => c.targetStateId === 'ramp_top');
  const rampBrazierIdx = findCmdIdx((c) => c.targetStateId === 'ramp_brazier_lit');
  const rampDartIdx = findCmdIdx((c) => c.targetStateId === 'ramp_dart_trap');
  const rampPastIdx = findCmdIdx((c) => c.targetStateId === 'ramp_past_trap');
  const scorpFightIdx = findCmdIdx((c) => c.targetStateId === 'gallery_scorpion_fight');
  const scorpDefeatedIdx = findCmdIdx((c) => c.targetStateId === 'gallery_scorpion_defeated');
  const escGalleryStartIdx = findCmdIdx((c) => c.targetStateId === 'escape_gallery_start');
  const escGalleryRunIdx = findCmdIdx((c) => c.targetStateId === 'escape_gallery_run');
  const escBridgeSpanIdx = findCmdIdx((c) => c.targetStateId === 'escape_bridge_span_run');
  const escRampRunIdx = findCmdIdx((c) => c.targetStateId === 'escape_ramp_run');

  const sliceTicks = (startTick: number, endTick: number): readonly RealWalkShotSnapshot[] =>
    byTick.slice(startTick, endTick + 1);

  cachedRealWalkShotLegs = {
    // m3-s1: ramp_top -> end of 4s wait after light_ramp_brazier
    'm3-s1': sliceTicks(cmdEndTick[rampTopIdx], cmdEndTick[rampBrazierIdx + 1]),
    // m3-s2: ramp_dart_trap -> ramp_past_trap (brazier lit, ramp wall torches still unlit)
    'm3-s2': sliceTicks(cmdEndTick[rampDartIdx], cmdEndTick[rampPastIdx]),
    // m7-s5: gallery_scorpion_fight arrival -> end of wait after strike 1 (6/16 torches lit)
    'm7-s5': sliceTicks(cmdEndTick[scorpFightIdx], cmdEndTick[scorpFightIdx + 2]),
    // m7-s6: strike 2 -> end of wait after strike 3 (6/16 torches lit)
    'm7-s6': sliceTicks(cmdEndTick[scorpFightIdx + 2] + 1, cmdEndTick[scorpDefeatedIdx - 1]),
    // m7-s7: gallery_scorpion_defeated -> approach to far end before lighting [6, 15] (6/16 torches lit)
    'm7-s7': sliceTicks(cmdEndTick[scorpDefeatedIdx], cmdEndTick[scorpDefeatedIdx + 1]),
    // m9-s1: escape_gallery_start -> escape_gallery_run (8/16 torches lit)
    'm9-s1': sliceTicks(cmdEndTick[escGalleryStartIdx], cmdEndTick[escGalleryRunIdx]),
    // m9-s2: escape_bridge_span_run -> escape_ramp_run (pillars oil + ramp brazier + 3 ramp torches lit)
    'm9-s2': sliceTicks(cmdEndTick[escBridgeSpanIdx], cmdEndTick[escRampRunIdx]),
  };
  return cachedRealWalkShotLegs;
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
  const t = row.frames > 1 ? frame / (row.frames - 1) : 0;
  const galleryLeg =
    row.id === 'm7-s1' || row.id === 'm7-s2' || row.id === 'm7-s3' || row.id === 'm7-s4'
      ? getGalleryWalkLegs()[row.id]
      : undefined;
  const gallerySnap = galleryLeg
    ? galleryLeg[Math.min(galleryLeg.length - 1, Math.round(t * (galleryLeg.length - 1)))]
    : undefined;

  const realWalkLeg = REAL_WALK_WIRED_SHOTS.has(row.id)
    ? getRealWalkShotLegs()[row.id as RealWalkWiredShotId]
    : undefined;
  const realWalkSnap = realWalkLeg
    ? realWalkLeg[Math.min(realWalkLeg.length - 1, Math.round(t * (realWalkLeg.length - 1)))]
    : undefined;

  const tick = frame * TICKS_PER_FILM_FRAME;
  const globalFrame = row.startFrame + frame;
  const globalTick = globalFrame * TICKS_PER_FILM_FRAME;
  const camera = wiring.proposedCamera
    ? sampleProposedCamera(wiring.proposedCamera, t)
    : sampleFilmShotCamera(getFilmShotById(wiring.cameraShotId!), t);
  const escapeProgress = wiring.escapeProgressRange
    ? wiring.escapeProgressRange[0] + (wiring.escapeProgressRange[1] - wiring.escapeProgressRange[0]) * t
    : 0;
  const lidSlide = wiring.lidSlideRange
    ? wiring.lidSlideRange[0] + (wiring.lidSlideRange[1] - wiring.lidSlideRange[0]) * t
    : 0;

  const handsInFrame = row.handsInFrame === 'yes';
  const toolSeed = handsInFrame ? (SHOT_TOOL_SEEDS[row.id] ?? null) : null;
  const carriedTorchActive = gallerySnap
    ? gallerySnap.carriedTorchLit
    : Boolean(
        toolSeed &&
          toolSeed.torch.lit &&
          (toolSeed.torch.location === 'other_hand' || toolSeed.torch.location === 'main_hand'),
      );

  const mechanisms: FilmMechanismSnapshot = gallerySnap
    ? { ...wiring.mechanisms, galleryTorchesLit: [...gallerySnap.galleryTorchesLit] }
    : realWalkSnap
      ? {
          ...wiring.mechanisms,
          ...realWalkSnap.mechanisms,
          rampWallTorchesLit: realWalkSnap.mechanisms.rampWallTorchesLit
            ? ([...realWalkSnap.mechanisms.rampWallTorchesLit] as [boolean, boolean, boolean])
            : undefined,
          mirrorsAligned: realWalkSnap.mechanisms.mirrorsAligned
            ? ([...realWalkSnap.mechanisms.mirrorsAligned] as [boolean, boolean, boolean, boolean])
            : undefined,
          keyRoomWallTorchesLit: realWalkSnap.mechanisms.keyRoomWallTorchesLit
            ? ([...realWalkSnap.mechanisms.keyRoomWallTorchesLit] as [boolean, boolean])
            : undefined,
          galleryTorchesLit: realWalkSnap.mechanisms.galleryTorchesLit
            ? [...realWalkSnap.mechanisms.galleryTorchesLit]
            : undefined,
        }
      : { ...wiring.mechanisms };

  return {
    built: true,
    shotId: row.id,
    status: row.status,
    cameraProposal: row.cameraProposal,
    frame,
    tick,
    ...(realWalkSnap ? { realWalkTick: realWalkSnap.tick } : {}),
    globalFrame,
    globalTick,
    t,
    areaId: wiring.areaId,
    handsInFrame,
    toolSeed,
    escapeState: wiring.escapeState,
    escapeProgress,
    lidSlide,
    carriedTorchActive,
    camera,
    mechanisms,
    lighting: wiring.lighting,
  };
}
