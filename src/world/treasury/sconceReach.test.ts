import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { buildTreasuryUnit } from './index';
import { TREASURY_PEDESTAL } from './spec';
import layout from '../../../world/layout.json';

const room = layout.areas.find(area => String(area.id) === '4a')!;
const pedestal = new Vector3(...TREASURY_PEDESTAL.baseCentre);
pedestal.y += TREASURY_PEDESTAL.height;

describe.each(['rough', 'film'] as const)('treasury wall torch on %s', tier => {
  it('lights the near offerings without reaching the far relief corner', () => {
    const unit = buildTreasuryUnit({ seed: 7, tier, sconceLit: true });
    try {
      expect(unit.lights).toHaveLength(1);
      const [lamp] = unit.lights;
      const corner = new Vector3(room.bounds.max[0], lamp.position.y, room.bounds.min[2]);
      expect(lamp.position.distanceTo(pedestal)).toBeLessThan(lamp.distance);
      expect(lamp.distance).toBeLessThan(lamp.position.distanceTo(corner));
      expect(lamp.castShadow).toBe(false);
    } finally { unit.dispose(); }
  });

  it('restores the same light after pickup, extinguishing and revisiting', () => {
    const unit = buildTreasuryUnit({ seed: 7, tier, sconceLit: false });
    try {
      const [lamp] = unit.lights;
      unit.update(1.75);
      expect([lamp.visible, lamp.intensity]).toEqual([false, 0]);
      unit.setSconceLit(true);
      const lit = lamp.intensity;
      expect(lit).toBeGreaterThan(0);
      unit.setChestOpen(1);
      unit.setJewelTaken(true);
      unit.setSconceLit(false);
      unit.update(4);
      expect([lamp.visible, lamp.intensity]).toEqual([false, 0]);
      unit.setSconceLit(true);
      unit.update(1.75);
      expect(lamp.intensity).toBe(lit);
      expect(unit.lights).toHaveLength(1);
    } finally { unit.dispose(); }
  });
});
