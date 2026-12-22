// The Entry Ramp's small scorpions: the ramp's own places, the Treasury's pose function, the ramp's own floor.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { buildRampUnit } from './index';
import { rampSmallCreaturePose, RAMP_SMALL_SCORPIONS_PART_ID } from './smallScorpions';
import { RAMP_BOUNDS, RAMP_SMALL_CREATURES, RAMP_SMALL_CREATURE_LIGHT, RAMP_TRAP_STONE, RAMP_WALL_TORCHES, isOnRampTrapStone, rampFloorY } from './spec';
import { computeSmallCreaturePose, TREASURY_SMALL_CREATURES } from '../treasury/spec';
import { isPartStandIn } from '../../parts/register';

describe('the ramp small scorpions', () => {
  it('three rows of the ramp\'s own, on the ramp floor, below the raised stone, none of them a Treasury place', () => {
    expect(RAMP_SMALL_CREATURES.length).toBe(3);
    const treasuryIds = new Set(TREASURY_SMALL_CREATURES.map((c) => c.id));
    for (const c of RAMP_SMALL_CREATURES) {
      expect(c.kind).toBe('scorpion');
      expect(treasuryIds.has(c.id)).toBe(false);
      const [x, y, z] = c.homePos;
      expect(Math.abs(x)).toBeLessThan(RAMP_BOUNDS.halfWidth - 0.5);
      expect(z).toBeLessThan(RAMP_TRAP_STONE.centre[2] - 3);
      expect(z).toBeGreaterThan(RAMP_BOUNDS.min[2]);
      expect(y).toBeCloseTo(rampFloorY(z), 9);
      expect(isOnRampTrapStone(x, z)).toBe(false);
      // They hide in the foot of a side wall, past its face, further down the ramp than they sat (away from the walker).
      expect(Math.abs(c.hidePos[0])).toBeGreaterThan(RAMP_BOUNDS.halfWidth);
      expect(c.hidePos[2]).toBeLessThan(z);
      expect(c.hidePos[1]).toBeCloseTo(rampFloorY(c.hidePos[2]), 9);
      // Every one sits inside the reach of the light that starts them.
      expect(Math.hypot(x - RAMP_SMALL_CREATURE_LIGHT.centre[0], z - RAMP_SMALL_CREATURE_LIGHT.centre[1])).toBeLessThan(RAMP_SMALL_CREATURE_LIGHT.reachM);
    }
    // The wall torch over them is within the light's reach too: a view with it burning shows them gone.
    const t0 = RAMP_WALL_TORCHES[0]!.centre;
    expect(Math.hypot(t0[0] - RAMP_SMALL_CREATURE_LIGHT.centre[0], t0[2] - RAMP_SMALL_CREATURE_LIGHT.centre[1])).toBeLessThan(RAMP_SMALL_CREATURE_LIGHT.reachM);
  });

  it('the pose is the Treasury function\'s x, z and heading, with the height read from the ramp floor', () => {
    RAMP_SMALL_CREATURES.forEach((spec, i) => {
      for (const [t, start] of [[0, null], [3.7, null], [10.2, 10], [10.6, 10], [11.0, 10], [14, 10]] as const) {
        const theirs = computeSmallCreaturePose(spec, i, t, start);
        const ours = rampSmallCreaturePose(spec, i, t, start);
        expect(ours.x).toBe(theirs.x);
        expect(ours.z).toBe(theirs.z);
        expect(ours.yaw).toBe(theirs.yaw);
        expect(ours.y).toBeCloseTo(rampFloorY(ours.z), 9);
      }
      const sitting = rampSmallCreaturePose(spec, i, 3.7, null);
      expect(Math.hypot(sitting.x - spec.homePos[0], sitting.z - spec.homePos[2])).toBeLessThan(0.05);
      const mid = rampSmallCreaturePose(spec, i, 10 + spec.scatterDelayS + spec.scatterDurationS * 0.3, 10);
      expect(Math.hypot(mid.x - spec.homePos[0], mid.z - spec.homePos[2])).toBeGreaterThan(0.3);
      const gone = rampSmallCreaturePose(spec, i, 14, 10);
      expect(gone.x).toBeCloseTo(spec.hidePos[0], 9);
      expect(gone.z).toBeCloseTo(spec.hidePos[2], 9);
      expect(Math.abs(gone.x)).toBeGreaterThan(RAMP_BOUNDS.halfWidth);
    });
  });

  it('the unit: setCreaturesScattered keeps one start time, takes a given time, and clears', () => {
    const unit = buildRampUnit({ tier: 'rough', initialFiresLit: [false, false, false, false] });
    try {
      expect(unit.getCreatureScatterStartTime()).toBe(null);
      unit.update(5);
      unit.setCreaturesScattered(false);
      expect(unit.getCreatureScatterStartTime()).toBe(null);
      unit.setCreaturesScattered(true);
      expect(unit.getCreatureScatterStartTime()).toBe(5);
      unit.update(6);
      unit.setCreaturesScattered(true);
      expect(unit.getCreatureScatterStartTime()).toBe(5);
      unit.setCreaturesScattered(true, 2);
      expect(unit.getCreatureScatterStartTime()).toBe(2);
      unit.setCreaturesScattered(false);
      expect(unit.getCreatureScatterStartTime()).toBe(null);
    } finally {
      unit.dispose();
    }
  });

  it('no second model, no second pose function: the Treasury\'s files and its built part row are used', () => {
    const src = readFileSync(new URL('./smallScorpions.ts', import.meta.url), 'utf8');
    expect(src).toContain("from '../treasury/smallScorpionsAsset'");
    expect(src).toContain("import { computeSmallCreaturePose, type SmallCreatureSpec } from '../treasury/spec'");
    expect(/assets\/[a-z_/]+\.(glb|png|webp)/.test(src)).toBe(false);
    expect(/function\s+computeSmallCreaturePose/.test(src)).toBe(false);
    const spec = readFileSync(new URL('./spec.ts', import.meta.url), 'utf8');
    expect(/function\s+computeSmallCreaturePose/.test(spec)).toBe(false);
    expect(RAMP_SMALL_SCORPIONS_PART_ID).toBe('treasury.small-scorpions');
    expect(isPartStandIn(RAMP_SMALL_SCORPIONS_PART_ID)).toBe(false);
  });
});
