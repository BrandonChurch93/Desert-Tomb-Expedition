// A refused download of a mechanism model (Ruling 538pa). The mechanisms (the gilded doors, the Key Room's gear
// pair, the tomb key, the standing braziers) are downloaded with Blade Bridge and Key Room. In live play nothing
// made in code may be drawn in a refused model's place: the load must stay open (so the scene keeps both rooms
// hidden and the door before them shut) and the refused model must be asked again.
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { setSectionLoadRetry } from '../../core/sectionLoadRetry';
import { BK_SECTION } from '../bridge_keyroom/loader';
import { loadAndAttachHeroMechanisms, MECHANISM_ASSETS, type MechanismAssetId } from './mechanismLoader';

afterEach(() => {
  setSectionLoadRetry(null);
});

const tick = (): Promise<void> => new Promise((r) => setTimeout(r, 0));
const IDS = Object.keys(MECHANISM_ASSETS) as MechanismAssetId[];
const idOf = (url: string): MechanismAssetId => {
  const id = IDS.find((i) => url.endsWith(MECHANISM_ASSETS[i].filename));
  if (!id) throw new Error(`not a mechanism model: ${url}`);
  return id;
};

describe('Mechanisms — a refused model (Ruling 538pa)', () => {
  it('with no rule set (capture, the film, tests) it is one try and the primitive stays, as before', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const asked: string[] = [];
    const result = await loadAndAttachHeroMechanisms({}, {
      loadGlb: async (url) => {
        asked.push(idOf(url));
        throw new Error('refused');
      },
    });
    expect(asked.sort()).toEqual([...IDS].sort());
    expect([...result.failed].sort()).toEqual([...IDS].sort());
    expect(result.loaded).toEqual([]);
    warn.mockRestore();
  });

  it('in live play a refused model is asked again with waits that lengthen, the load stays open, and no primitive is kept', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const waits: number[] = [];
    const sections = new Set<string>();
    const sleepers: Array<() => void> = [];
    setSectionLoadRetry({
      sleep: (ms) => {
        waits.push(ms);
        return new Promise<void>((r) => sleepers.push(r));
      },
      keepGoing: () => true,
      onFailed: (section) => {
        sections.add(section);
      },
    });
    const quiet = async (): Promise<void> => {
      let seen = -1;
      while (seen !== waits.length) {
        seen = waits.length;
        for (let i = 0; i < 8; i++) await tick();
      }
    };

    const asked = new Map<MechanismAssetId, number>();
    let refusing = true;
    let settled: 'open' | 'done' | 'failed' = 'open';
    const p = loadAndAttachHeroMechanisms({}, {
      loadGlb: async (url) => {
        const id = idOf(url);
        asked.set(id, (asked.get(id) ?? 0) + 1);
        // The gear pair is the one refused; the other three come at once.
        if (refusing && id === 'keyroom_gears') throw new Error('refused');
        return new THREE.Group();
      },
    });
    p.then(
      () => (settled = 'done'),
      () => (settled = 'failed'),
    );

    for (let n = 1; n <= 6; n++) {
      await quiet();
      expect(settled).toBe('open');
      expect(asked.get('keyroom_gears')).toBe(n);
      for (const s of sleepers.splice(0)) s();
    }
    await quiet();
    expect(waits).toEqual([1000, 2000, 4000, 8000, 10000, 10000, 10000]);
    expect([...sections]).toEqual([BK_SECTION]);
    expect(settled).toBe('open');
    // The three that came were asked once each, not again.
    for (const id of IDS) if (id !== 'keyroom_gears') expect(asked.get(id), id).toBe(1);

    // The model comes: it is taken, nothing is counted as failed, and no primitive stand-in was kept.
    refusing = false;
    for (const s of sleepers.splice(0)) s();
    const result = await p;
    expect(result.failed).toEqual([]);
    expect([...result.loaded].sort()).toEqual([...IDS].sort());
    expect(asked.get('keyroom_gears')).toBe(8);
    expect(warn.mock.calls.filter((c) => String(c[0]).includes('keeping primitive stand-in'))).toEqual([]);
    warn.mockRestore();
  });
});
