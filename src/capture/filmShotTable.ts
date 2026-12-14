// Phase 6 film shot table (FR-1 / Round 475): derived directly from cut/cut-list.json,
// config/showcase.json, src/walk/state-table.json, and src/capture/filmShots.ts.
// No shots or timings are invented. Where kit and cut list leave an item open, it is marked 'UNKNOWN'
// and listed in FILM_SHOT_TABLE_OPEN_ITEMS.

import showcaseConfig from '../../config/showcase.json';
import cutList from '../../cut/cut-list.json';
import { FILM_SHOTS, type FilmShotId } from './filmShots';

export type HandsInFrame = 'yes' | 'no' | 'UNKNOWN';
export type FilmShotStatus = 'ready' | 'proposed_camera' | 'held_hands_t164';

export interface FilmShotTableRow {
  readonly id: string;
  readonly moment: number;
  readonly scene: string;
  readonly areaId: string;
  readonly picture: string;
  readonly startFrame: number;
  readonly endFrame: number;
  readonly startTick: number;
  readonly endTick: number;
  readonly frames: number;
  readonly cameraSource: string;
  readonly cameraShotId: FilmShotId | null;
  readonly cameraProposal: boolean;
  readonly stateSource: string;
  readonly handsInFrame: HandsInFrame;
  readonly status: FilmShotStatus;
}

export interface FilmLimitsCheck {
  readonly passed: boolean;
  readonly maxSeconds: number;
  readonly bodySecondsLimit: number;
  readonly bodySecondsActual: number;
  readonly maxWithPromptSeconds: number;
  readonly fps: number;
  readonly tickHz: number;
  readonly ticksPerFrame: number;
  readonly momentCount: number;
  readonly wiredKnownCameraCount: number;
  readonly proposedCameraCount: number;
  readonly readyCount: number;
  readonly proposedRenderableCount: number;
  readonly heldHandsCount: number;
  readonly errors: readonly string[];
}

const UNIT_TO_AREA_ID: Record<string, string> = {
  camp: '1',
  front: '2',
  ramp: '3',
  pillars: '4',
  treasury: '4a',
  bridge: '5',
  keyroom: '6',
  gallery: '7',
  scorpion: '7',
  burial: '8',
  escape: '9',
};

const FILM_SHOT_IDS = new Set<string>(FILM_SHOTS.map((s) => s.id));

function resolveCameraShotId(picture: string): FilmShotId | null {
  if (picture === 'S13' && FILM_SHOT_IDS.has('S13a')) return 'S13a';
  if (FILM_SHOT_IDS.has(picture)) return picture as FilmShotId;
  return null;
}

const SHOT_STATE_SOURCE: Record<string, string> = {
  'm1-s1': 'state-table:camp_arrival',
  'm1-s2': 'state-table:camp_arrival->camp_tools_taken',
  'm1-s3': 'state-table:camp_arrival->camp_tools_taken',
  'm1-s4': 'state-table:camp_arrival->camp_tools_taken',
  'm1-s5': 'state-table:camp_tools_taken->camp_torch_lit',
  'm2-s1': 'state-table:front_canyon_entry',
  'm2-s2': 'state-table:front_door_seal->front_seal_cleared',
  'm2-s3': 'state-table:front_seal_cleared->front_door_open',
  'm3-s1': 'state-table:ramp_top->ramp_brazier_lit',
  'm3-s2': 'state-table:ramp_dart_trap->ramp_past_trap',
  'm4-s1': 'state-table:pillars_entry',
  'm4-s2': 'state-table:pillars_entry->pillars_lit',
  'm5-s1': 'state-table:pillars_lit->pillars_mirrors_aligned',
  'm5-s2': 'state-table:pillars_mirrors_aligned',
  'm6-s1': 'state-table:bridge_near_ledge->bridge_extended',
  'm6-s2': 'state-table:bridge_crossing',
  'm6-s3': 'state-table:bridge_crossing->bridge_far_ledge',
  'm7-s1': 'state-table:gallery_entry',
  'm7-s2': 'state-table:gallery_approaching',
  'm7-s3': 'state-table:gallery_approaching',
  'm7-s4': 'state-table:gallery_approaching',
  'm7-s5': 'state-table:gallery_scorpion_fight',
  'm7-s6': 'state-table:gallery_scorpion_fight',
  'm7-s7': 'state-table:gallery_scorpion_fight->gallery_scorpion_defeated',
  'm8-s1': 'state-table:burial_entry->burial_lit',
  'm8-s2': 'state-table:burial_lit',
  'm8-s3': 'state-table:burial_unlocked->burial_lid_open',
  'm8-s4': 'state-table:burial_lid_open->escape_burial_start',
  'm9-s1': 'state-table:escape_gallery_start->escape_gallery_run',
  'm9-s2': 'state-table:escape_bridge_span_run->escape_ramp_run',
  'm9-s3': 'state-table:escape_tomb_front',
  'ending-s1': 'state-table:escape_canyon_mouth',
};

const SHOT_HANDS_IN_FRAME: Record<string, HandsInFrame> = {
  'm1-s1': 'no',
  'm1-s2': 'yes',
  'm1-s3': 'yes',
  'm1-s4': 'yes',
  'm1-s5': 'yes',
  'm2-s1': 'yes',
  'm2-s2': 'yes',
  'm2-s3': 'yes',
  'm3-s1': 'yes',
  'm3-s2': 'yes',
  'm4-s1': 'yes',
  'm4-s2': 'yes',
  'm5-s1': 'yes',
  'm5-s2': 'yes',
  'm6-s1': 'yes',
  'm6-s2': 'yes',
  'm6-s3': 'yes',
  'm7-s1': 'yes',
  'm7-s2': 'yes',
  'm7-s3': 'no',
  'm7-s4': 'no',
  'm7-s5': 'yes',
  'm7-s6': 'yes',
  'm7-s7': 'yes',
  'm8-s1': 'yes',
  'm8-s2': 'no',
  'm8-s3': 'yes',
  'm8-s4': 'yes',
  'm9-s1': 'yes',
  'm9-s2': 'yes',
  'm9-s3': 'no',
  'ending-s1': 'yes',
};

const FRAMES_PER_BAR = cutList.grid.framesPerBar;
const TICKS_PER_FRAME = showcaseConfig.clock.tickHz / showcaseConfig.film.fps;

const PROPOSED_CAMERA_SOURCE: Record<string, string> = {
  'm1-s2': 'PROPOSAL:walk_tick:camp_crate_torch',
  'm1-s3': 'PROPOSAL:walk_tick:camp_crate_prybar',
  'm1-s4': 'PROPOSAL:walk_tick:camp_crate_disc',
  'm7-s2': 'PROPOSAL:walk_tick:gallery_near_pillars',
  'm7-s3': 'PROPOSAL:walk_tick:gallery_mid_kings',
  'm7-s4': 'PROPOSAL:fixed_view:gallery.look',
  'm7-s6': 'PROPOSAL:fixed_view:scorpion.test',
  'm7-s7': 'PROPOSAL:walk_tick:scorpion_defeated',
  'm8-s4': 'PROPOSAL:walk_tick:burial_lift_mask',
};

function buildFilmShotTable(): readonly FilmShotTableRow[] {
  const rows: FilmShotTableRow[] = [];
  let cursorFrame = 0;
  for (const shot of cutList.shots) {
    const frames = shot.bars * FRAMES_PER_BAR;
    const startFrame = cursorFrame;
    const endFrame = cursorFrame + frames - 1;
    const cameraShotId = resolveCameraShotId(shot.picture);
    const cameraProposal = cameraShotId === null;
    const handsInFrame = SHOT_HANDS_IN_FRAME[shot.id] ?? 'UNKNOWN';
    const status: FilmShotStatus =
      handsInFrame === 'yes'
        ? 'held_hands_t164'
        : cameraProposal
          ? 'proposed_camera'
          : 'ready';
    rows.push({
      id: shot.id,
      moment: shot.moment,
      scene: shot.unit,
      areaId: UNIT_TO_AREA_ID[shot.unit] ?? 'UNKNOWN',
      picture: shot.picture,
      startFrame,
      endFrame,
      startTick: startFrame * TICKS_PER_FRAME,
      endTick: endFrame * TICKS_PER_FRAME,
      frames,
      cameraSource: cameraShotId
        ? `FILM_SHOTS.${cameraShotId}`
        : (PROPOSED_CAMERA_SOURCE[shot.id] ?? 'UNKNOWN'),
      cameraShotId,
      cameraProposal,
      stateSource: SHOT_STATE_SOURCE[shot.id] ?? 'UNKNOWN',
      handsInFrame,
      status,
    });
    cursorFrame += frames;
  }
  return rows;
}

export const FILM_SHOT_TABLE: readonly FilmShotTableRow[] = buildFilmShotTable();
export const FILM_SHOT_TABLE_TOTAL_FRAMES = FILM_SHOT_TABLE.reduce((sum, r) => sum + r.frames, 0);

export const FILM_SHOT_TABLE_OPEN_ITEMS: readonly string[] = [
  'Music timing: cut/cut-list.json uses temporary 120 BPM grid (82 bars = 164 s = 4,920 frames) vs config/showcase.json film.timing sum 165 s (m9=19 s); final bar-aligned timings are UNKNOWN until Brandon supplies music.',
  'Camera proposals wired (Turn 476, proposals only — not approved takes): 9 shots (m1-s2 T-A, m1-s3 T-B, m1-s4 T-C, m7-s2 T-D, m7-s3 T-E, m7-s4 LOOK, m7-s6 T-H, m7-s7 T-G, m8-s4 T-F) wired from existing fixed views / walk ticks; 7 hands shots remain HELD for Hands Trial 164.',
  'Whole-walk performer tick offsets for each shot are UNKNOWN until Phase 6 per-shot performer takes are recorded (held by Review stop 1). Table startTick/endTick are film-timeline ticks (tick = 2 * frame).',
  'Omitted areas: FILM_SHOTS.S05 (treasury) and FILM_SHOTS.S07 (keyroom) exist in src/capture/filmShots.ts and state-table.json, but have no rows in cut/cut-list.json (see kit/01-BRIEF.md:110).',
  'With Prompt opening: config/showcase.json film.promptText is "asked at the rough cut"; exact prompt opening length (<= 15 s) and frame count are UNKNOWN.',
];

export function getFilmShotRow(id: string): FilmShotTableRow {
  const row = FILM_SHOT_TABLE.find((r) => r.id === id);
  if (!row) throw new Error(`Unknown film shot id in shot table: ${id}`);
  return row;
}

/** Enforce kit film limits: 180 s maximum, 30 fps (whole ticks/frame), 9 moments in order, min shot length, no gaps/overlaps. */
export function validateFilmLimits(): FilmLimitsCheck {
  const errors: string[] = [];
  const maxSeconds = showcaseConfig.film.maxSeconds;
  const bodySecondsLimit = showcaseConfig.film.bodySeconds;
  const fps = showcaseConfig.film.fps;
  const tickHz = showcaseConfig.clock.tickHz;
  const ticksPerFrame = tickHz / fps;
  const bodySecondsActual = FILM_SHOT_TABLE_TOTAL_FRAMES / fps;
  const maxPrompt = cutList.limits.maxPromptOpeningSeconds;
  const maxWithPromptSeconds = bodySecondsActual + maxPrompt;

  if (fps !== 30 || cutList.grid.fps !== fps) {
    errors.push(`fps mismatch: config=${fps}, cutList=${cutList.grid.fps} (expected 30)`);
  }
  if (!Number.isInteger(ticksPerFrame) || ticksPerFrame !== 2) {
    errors.push(`tickHz/fps must be integer 2, got ${tickHz}/${fps}`);
  }
  if (bodySecondsActual > bodySecondsLimit) {
    errors.push(`body ${bodySecondsActual}s exceeds film.bodySeconds ${bodySecondsLimit}s`);
  }
  if (maxWithPromptSeconds > maxSeconds) {
    errors.push(`With Prompt max ${maxWithPromptSeconds}s exceeds film.maxSeconds ${maxSeconds}s`);
  }
  if (showcaseConfig.film.moments.length !== 9) {
    errors.push(`expected 9 moments in config, found ${showcaseConfig.film.moments.length}`);
  }

  let expectedFrame = 0;
  let lastMoment = 0;
  const seenMoments = new Set<number>();
  const minFrames = showcaseConfig.film.minShotSeconds * fps;
  for (const r of FILM_SHOT_TABLE) {
    if (r.startFrame !== expectedFrame || r.endFrame !== expectedFrame + r.frames - 1) {
      errors.push(`non-contiguous frame range on ${r.id}`);
    }
    if (r.startTick !== r.startFrame * ticksPerFrame || r.endTick !== r.endFrame * ticksPerFrame) {
      errors.push(`tick != 2*frame on ${r.id}`);
    }
    if (r.frames < minFrames) {
      errors.push(`shot ${r.id} has ${r.frames} frames < min ${minFrames}`);
    }
    if (r.moment < lastMoment) {
      errors.push(`moment order regressed at ${r.id}: ${r.moment} < ${lastMoment}`);
    }
    lastMoment = r.moment;
    seenMoments.add(r.moment);
    expectedFrame += r.frames;
  }
  for (let m = 1; m <= 9; m++) {
    if (!seenMoments.has(m)) errors.push(`missing moment ${m} in cut list`);
  }

  const readyCount = FILM_SHOT_TABLE.filter((r) => r.status === 'ready').length;
  const proposedRenderableCount = FILM_SHOT_TABLE.filter((r) => r.status === 'proposed_camera').length;
  const heldHandsCount = FILM_SHOT_TABLE.filter((r) => r.status === 'held_hands_t164').length;
  const wiredKnownCameraCount = FILM_SHOT_TABLE.filter((r) => !r.cameraProposal).length;
  const proposedCameraCount = FILM_SHOT_TABLE.filter((r) => r.cameraProposal).length;

  return {
    passed: errors.length === 0,
    maxSeconds,
    bodySecondsLimit,
    bodySecondsActual,
    maxWithPromptSeconds,
    fps,
    tickHz,
    ticksPerFrame,
    momentCount: seenMoments.size,
    wiredKnownCameraCount,
    proposedCameraCount,
    readyCount,
    proposedRenderableCount,
    heldHandsCount,
    errors,
  };
}
