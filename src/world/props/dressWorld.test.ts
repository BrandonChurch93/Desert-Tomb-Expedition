import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TREASURY_GOLD_HEAP, TREASURY_PEDESTAL } from '../treasury/spec';
import { BURIAL_DAIS, BURIAL_SARCOPHAGUS } from '../burial/spec';
import { setSectionLoadRetry } from '../../core/sectionLoadRetry';
import {
  WORLD_PROP_PLACEMENTS,
  dressWorldWithPropsInBrowser,
  type WorldDressingPropId,
} from './dressWorld';
import type { LoadedTombProp, TombPropId } from './loader';

describe('src/world/props/dressWorld.ts — world prop placement & clipping guards', () => {
  it('places all 4 world dressing props across Treasury and Burial Chamber', () => {
    const usedProps = new Set<WorldDressingPropId>(WORLD_PROP_PLACEMENTS.map((p) => p.propId));
    expect(usedProps).toEqual(
      new Set<WorldDressingPropId>([
        'canopic_jar',
        'urn_terracotta',
        'offering_bowl',
        'scarab_relic',
      ]),
    );
    const areas = new Set(WORLD_PROP_PLACEMENTS.map((p) => p.area));
    expect(areas).toEqual(new Set(['treasury', 'burial']));
  });

  it('seats every prop flush on its supporting flat surface with zero clipping against major solids', () => {
    const pedestalTopY = TREASURY_PEDESTAL.baseCentre[1] + TREASURY_PEDESTAL.height;

    const sarcMinX = BURIAL_SARCOPHAGUS.boxCentre[0] - BURIAL_SARCOPHAGUS.boxSize[0] * 0.5;
    const sarcMaxX = BURIAL_SARCOPHAGUS.boxCentre[0] + BURIAL_SARCOPHAGUS.boxSize[0] * 0.5;
    const sarcMinZ = BURIAL_SARCOPHAGUS.boxCentre[2] - BURIAL_SARCOPHAGUS.boxSize[2] * 0.5;
    const sarcMaxZ = BURIAL_SARCOPHAGUS.boxCentre[2] + BURIAL_SARCOPHAGUS.boxSize[2] * 0.5;

    const daisHalfX = BURIAL_DAIS.platformSize[0] * 0.5;
    const daisHalfZ = BURIAL_DAIS.platformSize[2] * 0.5;

    for (const p of WORLD_PROP_PLACEMENTS) {
      const [x, y, z] = p.position;
      expect(Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z)).toBe(true);

      if (p.area === 'treasury') {
        if (p.surface === 'treasury.pedestal.top') {
          expect(y).toBeCloseTo(pedestalTopY, 3);
          expect(Math.abs(x - TREASURY_PEDESTAL.baseCentre[0])).toBeLessThan(TREASURY_PEDESTAL.width * 0.5);
          expect(Math.abs(z - TREASURY_PEDESTAL.baseCentre[2])).toBeLessThan(TREASURY_PEDESTAL.depth * 0.5);
        } else {
          expect(y).toBeCloseTo(-3.5, 3);
          const distHeap = Math.hypot(
            x - TREASURY_GOLD_HEAP.centre[0],
            z - TREASURY_GOLD_HEAP.centre[2],
          );
          expect(distHeap, `${p.id} must stay clear of gold heap`).toBeGreaterThan(1.0);
        }
      } else if (p.area === 'burial') {
        expect(y).toBeCloseTo(BURIAL_DAIS.platformTopY, 3);
        // Must stay comfortably inside upper dais bounds
        expect(Math.abs(x - BURIAL_DAIS.platformCentre[0])).toBeLessThan(daisHalfX - 0.2);
        expect(Math.abs(z - BURIAL_DAIS.platformCentre[2])).toBeLessThan(daisHalfZ - 0.2);
        // Must stay outside sarcophagus footprint
        const insideSarc =
          x > sarcMinX - 0.2 && x < sarcMaxX + 0.2 && z > sarcMinZ - 0.2 && z < sarcMaxZ + 0.2;
        expect(insideSarc, `${p.id} must not clip sarcophagus`).toBe(false);
      }
    }
  });

  it('is a safe no-op in headless Node environments when window is undefined', async () => {
    const parent = new THREE.Group();
    const dressed = await dressWorldWithPropsInBrowser(parent);
    expect(dressed).toBeNull();
    expect(parent.children).toHaveLength(0);
  });
});

describe('src/world/props/dressWorld.ts — Ruling 538pa refused prop download holds', () => {
  const origWindow = (globalThis as { window?: unknown }).window;

  afterEach(() => {
    setSectionLoadRetry(null);
    if (origWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = origWindow;
    }
    vi.restoreAllMocks();
  });

  function makeLoadedProp(id: TombPropId): { asset: LoadedTombProp; disposed: () => boolean } {
    let isDisposed = false;
    const group = new THREE.Group();
    group.name = `tomb_prop_${id}`;
    return {
      asset: {
        id,
        group,
        dispose: () => {
          isDisposed = true;
        },
      },
      disposed: () => isDisposed,
    };
  }

  it('retries a refused prop download via loadSection in live play and mounts nothing until it succeeds', async () => {
    (globalThis as { window?: unknown }).window = {};
    const waits: number[] = [];
    const failedSections: string[] = [];
    setSectionLoadRetry({
      sleep: async (ms) => {
        waits.push(ms);
      },
      keepGoing: () => true,
      onFailed: (section) => {
        failedSections.push(section);
      },
    });

    const attempts = new Map<TombPropId, number>();
    const loadProp = async (id: TombPropId): Promise<LoadedTombProp> => {
      const n = (attempts.get(id) ?? 0) + 1;
      attempts.set(id, n);
      if (id === 'scarab_relic' && n <= 2) {
        throw new Error(`refused ${id} #${n}`);
      }
      return makeLoadedProp(id).asset;
    };

    const parent = new THREE.Group();
    const treasuryPlacements = WORLD_PROP_PLACEMENTS.filter((p) => p.area === 'treasury');
    const dressed = await dressWorldWithPropsInBrowser(parent, {
      placements: treasuryPlacements,
      loadProp,
    });

    expect(attempts.get('scarab_relic')).toBe(3);
    expect(waits).toEqual([1000, 2000]);
    expect(failedSections).toEqual(['props:scarab_relic', 'props:scarab_relic']);
    expect(dressed).not.toBeNull();
    expect(dressed?.group.children).toHaveLength(treasuryPlacements.length);
    expect(parent.children).toHaveLength(1);
    dressed?.dispose();
  });

  it('holds the section open while a prop stays refused in live play, draws nothing, and disposes siblings on stop', async () => {
    (globalThis as { window?: unknown }).window = {};
    let alive = true;
    let fails = 0;
    setSectionLoadRetry({
      sleep: async () => {
        if (fails >= 3) alive = false;
      },
      keepGoing: () => alive,
      onFailed: () => {
        fails += 1;
      },
    });

    const sibling = makeLoadedProp('offering_bowl');
    const loadProp = async (id: TombPropId): Promise<LoadedTombProp> => {
      if (id === 'canopic_jar') {
        throw new Error('refused canopic_jar');
      }
      return sibling.asset;
    };

    const parent = new THREE.Group();
    const burialPlacements = WORLD_PROP_PLACEMENTS.filter((p) => p.area === 'burial');
    await expect(
      dressWorldWithPropsInBrowser(parent, {
        placements: burialPlacements,
        loadProp,
      }),
    ).rejects.toThrow('refused canopic_jar');

    expect(fails).toBe(3);
    expect(parent.children).toHaveLength(0);
    expect(sibling.disposed()).toBe(true);
  });

  it('keeps one-try warn-and-skip behaviour outside live play (capture, film, tests)', async () => {
    (globalThis as { window?: unknown }).window = {};
    setSectionLoadRetry(null);
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const attempts = new Map<TombPropId, number>();
    const loadProp = async (id: TombPropId): Promise<LoadedTombProp> => {
      attempts.set(id, (attempts.get(id) ?? 0) + 1);
      if (id === 'scarab_relic') throw new Error('refused once');
      return makeLoadedProp(id).asset;
    };

    const parent = new THREE.Group();
    const treasuryPlacements = WORLD_PROP_PLACEMENTS.filter((p) => p.area === 'treasury');
    const dressed = await dressWorldWithPropsInBrowser(parent, {
      placements: treasuryPlacements,
      loadProp,
    });

    expect(attempts.get('scarab_relic')).toBe(1);
    expect(warnSpy).toHaveBeenCalledTimes(1);
    expect(dressed).not.toBeNull();
    expect(dressed?.group.children).toHaveLength(treasuryPlacements.length - 1);
    dressed?.dispose();
  });
});
