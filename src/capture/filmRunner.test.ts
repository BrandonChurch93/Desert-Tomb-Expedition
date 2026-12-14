import { describe, expect, it } from 'vitest';
import {
  ACTIVE_FILM_SHOT_ID,
  computeFilmInfo,
  computeFilmState,
} from './filmRunner';
import {
  FILM_SHOT_TABLE,
  FILM_SHOT_TABLE_TOTAL_FRAMES,
  getFilmShotRow,
} from './filmShotTable';

describe('Phase 6 film shot table and stateless runner (FR-1)', () => {
  it('covers all 32 shots with contiguous frames and tick = 2 * frame', () => {
    expect(FILM_SHOT_TABLE.length).toBe(32);
    expect(FILM_SHOT_TABLE_TOTAL_FRAMES).toBe(4920);
    let expectedFrame = 0;
    for (const row of FILM_SHOT_TABLE) {
      expect(row.startFrame).toBe(expectedFrame);
      expect(row.endFrame).toBe(expectedFrame + row.frames - 1);
      expect(row.startTick).toBe(row.startFrame * 2);
      expect(row.endTick).toBe(row.endFrame * 2);
      expect(row.frames).toBeGreaterThanOrEqual(60);
      expectedFrame += row.frames;
    }
    expect(expectedFrame).toBe(4920);
  });

  it('returns closed-form stateless filmState(n) independent of call order for m8-s2', () => {
    const info = computeFilmInfo(30);
    expect(info.built).toBe(true);
    expect(info.activeShotId).toBe(ACTIVE_FILM_SHOT_ID);
    expect(info.frames).toBe(180);
    expect(info.ticksPerFrame).toBe(2);

    const row = getFilmShotRow(ACTIVE_FILM_SHOT_ID);
    expect(row.handsInFrame).toBe('no');

    const indices = [0, 15, 30, 45, 60, 75, 90, 105, 120, 135, 150, 179];
    const asc = indices.map((n) => computeFilmState(n));
    const shuffled = [179, 45, 0, 120, 30, 90, 150, 15, 75, 135, 60, 105];
    const shufMap = new Map(shuffled.map((n) => [n, computeFilmState(n)]));

    for (let i = 0; i < indices.length; i++) {
      const n = indices[i];
      expect(shufMap.get(n)).toEqual(asc[i]);
      expect(asc[i].tick).toBe(n * 2);
      expect(asc[i].globalTick).toBe(asc[i].globalFrame * 2);
    }
  });
});
