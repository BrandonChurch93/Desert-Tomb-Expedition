// Phase 6 film shot table (FR-1): derived directly from cut/cut-list.json (Phase 1 cut list),
// src/walk/state-table.json (Phase 1 walk state table), and src/capture/filmShots.ts.
// No shots or timings are invented. Where kit and cut list leave an item open, it is marked 'UNKNOWN'
// and listed in FILM_SHOT_TABLE_OPEN_ITEMS.

import cutList from '../../cut/cut-list.json';
import { FILM_SHOTS, type FilmShotId } from './filmShots';

export type HandsInFrame = 'yes' | 'no' | 'UNKNOWN';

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
  readonly stateSource: string;
  readonly handsInFrame: HandsInFrame;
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

function resolveCameraSource(shotId: string, picture: string): string {
  if (picture === 'S13' && FILM_SHOT_IDS.has('S13a')) {
    return 'FILM_SHOTS.S13a';
  }
  if (FILM_SHOT_IDS.has(picture as FilmShotId)) {
    return `FILM_SHOTS.${picture}`;
  }
  // Tool close-ups (T-A..T-H) and LOOK have no camera path in src/capture/filmShots.ts or world/layout.json.
  void shotId;
  return 'UNKNOWN';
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

// Derived strictly from cut/cut-list.json action descriptions (first-person hand/tool actions vs gaze/environment shots).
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

const FRAMES_PER_BAR = cutList.grid.framesPerBar; // 60 frames/bar at 30 fps, 120 BPM 4/4 (2 s/bar)
const TICKS_PER_FRAME = 2; // 60 Hz simulation / 30 fps film

function buildFilmShotTable(): readonly FilmShotTableRow[] {
  const rows: FilmShotTableRow[] = [];
  let cursorFrame = 0;
  for (const shot of cutList.shots) {
    const frames = shot.bars * FRAMES_PER_BAR;
    const startFrame = cursorFrame;
    const endFrame = cursorFrame + frames - 1;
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
      cameraSource: resolveCameraSource(shot.id, shot.picture),
      stateSource: SHOT_STATE_SOURCE[shot.id] ?? 'UNKNOWN',
      handsInFrame: SHOT_HANDS_IN_FRAME[shot.id] ?? 'UNKNOWN',
    });
    cursorFrame += frames;
  }
  return rows;
}

export const FILM_SHOT_TABLE: readonly FilmShotTableRow[] = buildFilmShotTable();

export const FILM_SHOT_TABLE_TOTAL_FRAMES = FILM_SHOT_TABLE.reduce((sum, r) => sum + r.frames, 0);

export const FILM_SHOT_TABLE_OPEN_ITEMS: readonly string[] = [
  'Music timing: cut/cut-list.json uses temporary 120 BPM grid (82 bars = 164 s = 4,920 frames) vs config/showcase.json film.timing sum 165 s (m9=19 s); final bar-aligned timings are UNKNOWN until Brandon supplies music.',
  'Camera sources UNKNOWN for 9 shots (m1-s2 T-A, m1-s3 T-B, m1-s4 T-C, m7-s2 T-D, m7-s3 T-E, m7-s4 LOOK, m7-s6 T-H, m7-s7 T-G, m8-s4 T-F): no camera path in src/capture/filmShots.ts or world/layout.json.',
  'Whole-walk performer tick offsets for each shot are UNKNOWN until Phase 6 per-shot performer takes are recorded (held by Review stop 1). Table startTick/endTick are film-timeline ticks (tick = 2 * frame).',
  'Omitted areas: FILM_SHOTS.S05 (treasury) and FILM_SHOTS.S07 (keyroom) exist in src/capture/filmShots.ts and state-table.json, but have no rows in cut/cut-list.json (UNKNOWN whether excluded from final 3-min cut).',
  'With Prompt opening: config/showcase.json film.promptText is "asked at the rough cut"; exact prompt opening length (<= 15 s) and frame count are UNKNOWN.',
];

export function getFilmShotRow(id: string): FilmShotTableRow {
  const row = FILM_SHOT_TABLE.find((r) => r.id === id);
  if (!row) throw new Error(`Unknown film shot id in shot table: ${id}`);
  return row;
}
