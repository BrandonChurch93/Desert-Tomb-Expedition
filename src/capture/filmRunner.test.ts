import { describe, expect, it } from 'vitest';
import {
  ACTIVE_FILM_SHOT_ID,
  KNOWN_CAMERA_SHOT_WIRING,
  WIRED_KNOWN_CAMERA_SHOT_IDS,
  computeFilmInfo,
  computeFilmState,
} from './filmRunner';
import {
  FILM_SHOT_TABLE,
  FILM_SHOT_TABLE_TOTAL_FRAMES,
  getFilmShotRow,
  validateFilmLimits,
} from './filmShotTable';

describe('Phase 6 film shot table, 23 wired shots, holds, and kit limits (Round 475)', () => {
  it('enforces kit limits: 180 s max, 30 fps, 9 moments, 0 gaps/overlaps', () => {
    const limits = validateFilmLimits();
    expect(limits.passed).toBe(true);
    expect(limits.errors).toEqual([]);
    expect(limits.maxSeconds).toBe(180);
    expect(limits.bodySecondsLimit).toBe(165);
    expect(limits.bodySecondsActual).toBe(164);
    expect(limits.maxWithPromptSeconds).toBe(179);
    expect(limits.fps).toBe(30);
    expect(limits.ticksPerFrame).toBe(2);
    expect(limits.momentCount).toBe(9);
    expect(FILM_SHOT_TABLE.length).toBe(32);
    expect(FILM_SHOT_TABLE_TOTAL_FRAMES).toBe(4920);
  });

  it('wires all 23 known-camera shots with 3 ready, 20 HELD for Hands T164, and 9 unknown-camera', () => {
    expect(WIRED_KNOWN_CAMERA_SHOT_IDS.length).toBe(23);
    const ready = FILM_SHOT_TABLE.filter((r) => r.status === 'ready');
    const heldHands = FILM_SHOT_TABLE.filter((r) => r.status === 'held_hands_t164');
    const unknownCam = FILM_SHOT_TABLE.filter((r) => r.status === 'held_unknown_camera');
    expect(ready.map((r) => r.id)).toEqual(['m1-s1', 'm8-s2', 'm9-s3']);
    expect(heldHands.length).toBe(20);
    expect(unknownCam.length).toBe(9);

    for (const id of WIRED_KNOWN_CAMERA_SHOT_IDS) {
      expect(KNOWN_CAMERA_SHOT_WIRING[id]).toBeDefined();
      const row = getFilmShotRow(id);
      const s0 = computeFilmState(0, id);
      const sLast = computeFilmState(row.frames - 1, id);
      expect(s0.tick).toBe(0);
      expect(sLast.tick).toBe((row.frames - 1) * 2);
      expect(s0.status).toBe(row.status);
    }
    for (const u of unknownCam) {
      expect(() => computeFilmState(0, u.id)).toThrow(/UNKNOWN camera source/);
    }
  });

  it('returns closed-form stateless filmState(n) independent of call order across shot kinds', () => {
    const info = computeFilmInfo(30);
    expect(info.built).toBe(true);
    expect(info.activeShotId).toBe(ACTIVE_FILM_SHOT_ID);
    expect(info.wiredShotIds.length).toBe(23);

    for (const shotId of ['m1-s1', 'm6-s2', 'm8-s2', 'm9-s3']) {
      const row = getFilmShotRow(shotId);
      const last = row.frames - 1;
      const asc = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, last];
      const shuf = [last, 40, 0, 90, 20, 70, 100, 10, 60, 80, 30, 50];
      const ascStates = asc.map((n) => computeFilmState(n, shotId));
      const shufMap = new Map(shuf.map((n) => [n, computeFilmState(n, shotId)]));
      for (let i = 0; i < asc.length; i++) {
        expect(shufMap.get(asc[i])).toEqual(ascStates[i]);
      }
    }
  });
});
