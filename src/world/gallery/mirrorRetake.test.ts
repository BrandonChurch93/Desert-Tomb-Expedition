// The room mirror's retake rule: live and headset keep their cadence, capture and probe pages retake on every new tick.
import { describe, expect, it } from 'vitest';
import { mirrorExactFramesFor, mirrorRetakeOnTick } from './lighting';

describe('gallery room mirror: retake on a new tick', () => {
  it('counts only capture and probe pages as exact-frame pages', () => {
    expect(mirrorExactFramesFor('?mode=capture&tier=rough')).toBe(true);
    expect(mirrorExactFramesFor('?mode=probe&tier=film')).toBe(true);
    expect(mirrorExactFramesFor('?mode=live&tier=film')).toBe(false);
    expect(mirrorExactFramesFor('?tier=rough')).toBe(false);
    expect(mirrorExactFramesFor('')).toBe(false);
  });

  it('leaves live and headset cadence as it was: no room retake, near gold only on the film tier with a fire lit', () => {
    for (const tier of ['rough', 'headset', 'film']) {
      for (const perGoldAllowed of [true, false]) {
        for (const anyLit of [true, false]) {
          const r = mirrorRetakeOnTick({ exactFrames: false, tier, perGoldAllowed, anyLit });
          expect(r.zone).toBe(false);
          expect(r.perGold).toBe(tier === 'film' && perGoldAllowed && anyLit);
        }
      }
    }
  });

  it('retakes the room on every new tick of a capture or probe page, on every tier, lit or not', () => {
    for (const tier of ['rough', 'headset', 'film']) {
      for (const anyLit of [true, false]) {
        const r = mirrorRetakeOnTick({ exactFrames: true, tier, perGoldAllowed: true, anyLit });
        expect(r.zone).toBe(true);
        expect(r.perGold).toBe(tier === 'film' && anyLit);
      }
    }
  });
});
