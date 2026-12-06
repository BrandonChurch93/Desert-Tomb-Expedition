// The gold things' reflection pictures are taken in a fixed order by lasting id, never in the order their files arrived.
import { describe, expect, it } from 'vitest';
import { GOLD_CAPTURE_ORDER, goldCaptureOrder } from './lighting';
import { FAR_BAY_KING_CLONES, IN_WORK_KINGS } from './kings/loader';

const ids = (list: readonly { readonly id: string }[]): string[] => list.map((t) => t.id);

describe('gallery gold mirrors: the order the pictures are taken in', () => {
  it('lists every king the gallery declares, once: the kings in work, the far bays, then bay 1', () => {
    expect([...GOLD_CAPTURE_ORDER]).toEqual([...ids(IN_WORK_KINGS), ...ids(FAR_BAY_KING_CLONES), 'king_left1']);
    expect(new Set(GOLD_CAPTURE_ORDER).size).toBe(GOLD_CAPTURE_ORDER.length);
  });

  it('gives the same order whichever way the kings arrived', () => {
    const quiet = GOLD_CAPTURE_ORDER.map((id) => ({ id }));
    const king7Late = [...quiet.filter((t) => t.id !== 'king7'), { id: 'king7' }];
    const king2Late = [...quiet.filter((t) => t.id !== 'king2'), { id: 'king2' }];
    const backward = [...quiet].reverse();
    for (const arrived of [quiet, king7Late, king2Late, backward]) {
      expect(ids(goldCaptureOrder(arrived))).toEqual([...GOLD_CAPTURE_ORDER]);
    }
  });

  it('puts an id the list does not hold after the listed ones, by its own characters, and leaves the input as it was', () => {
    const arrived = [{ id: 'zeta' }, { id: 'king_left1' }, { id: 'Alpha' }, { id: 'king7' }, { id: 'alpha' }];
    const before = ids(arrived);
    expect(ids(goldCaptureOrder(arrived))).toEqual(['king7', 'king_left1', 'Alpha', 'alpha', 'zeta']);
    expect(ids(arrived)).toEqual(before);
    expect(ids(goldCaptureOrder(new Map(arrived.map((t) => [t.id, t])).values()))).toEqual(['king7', 'king_left1', 'Alpha', 'alpha', 'zeta']);
  });
});
