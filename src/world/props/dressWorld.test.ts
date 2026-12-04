import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CAMP_MAP_TABLE, CAMP_OIL_LAMP } from '../camp/spec';
import { TREASURY_GOLD_HEAP, TREASURY_PEDESTAL } from '../treasury/spec';
import { BURIAL_DAIS, BURIAL_SARCOPHAGUS } from '../burial/spec';
import {
  WORLD_PROP_PLACEMENTS,
  dressWorldWithPropsInBrowser,
  type WorldDressingPropId,
} from './dressWorld';

describe('src/world/props/dressWorld.ts — world prop placement & clipping guards', () => {
  it('places all 5 world dressing props across Dig Camp, Treasury, and Burial Chamber', () => {
    const usedProps = new Set<WorldDressingPropId>(WORLD_PROP_PLACEMENTS.map((p) => p.propId));
    expect(usedProps).toEqual(
      new Set<WorldDressingPropId>([
        'canopic_jar',
        'urn_terracotta',
        'offering_bowl',
        'scarab_relic',
        'camp_journal_lantern',
      ]),
    );
    const areas = new Set(WORLD_PROP_PLACEMENTS.map((p) => p.area));
    expect(areas).toEqual(new Set(['camp', 'treasury', 'burial']));
  });

  it('seats every prop flush on its supporting flat surface with zero clipping against major solids', () => {
    const campTableTopY = CAMP_MAP_TABLE.centre[1] + CAMP_MAP_TABLE.size[1] * 0.5;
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

      if (p.area === 'camp') {
        expect(y).toBeCloseTo(campTableTopY, 3);
        const distLamp = Math.hypot(x - CAMP_OIL_LAMP.centre[0], z - CAMP_OIL_LAMP.centre[2]);
        expect(distLamp, 'camp_journal_lantern must stay clear of oil lamp').toBeGreaterThan(0.5);
      } else if (p.area === 'treasury') {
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
