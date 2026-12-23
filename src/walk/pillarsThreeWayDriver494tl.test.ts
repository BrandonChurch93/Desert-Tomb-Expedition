import { readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import { PILLARS_MIRRORS, PILLARS_OIL_TROUGHS } from '../world/pillars/spec';

const DRIVER_PATH = path.resolve(process.cwd(), 'tools/pillars-three-way-walk.mjs');

describe('pillars three-way unseeded driver (Job 494tl)', () => {
  const source = readFileSync(DRIVER_PATH, 'utf8');

  it('exports the reusable Areas 1-5 leg functions for the whole-game driver', async () => {
    const mod = await import(pathToFileURL(DRIVER_PATH).href);
    expect(typeof mod.WAYPOINTS_AREAS_1_TO_5).toBe('object');
    expect(typeof mod.waitDeferredXr).toBe('function');
    expect(typeof mod.reachXr).toBe('function');
    expect(typeof mod.walkToXr).toBe('function');
    expect(typeof mod.runCampAndTombDoorXr).toBe('function');
    expect(typeof mod.runRampAndPillarsXr).toBe('function');
    expect(typeof mod.runAreas1To5Xr).toBe('function');
    expect(typeof mod.runAreas1To5Desktop).toBe('function');
  });

  it('contains zero seeding calls (strictly unseeded walk from Dig Camp to Area 5)', () => {
    const codeOnly = source
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/.*$/gm, '');
    expect(codeOnly).not.toMatch(/\bsessionPlace\b/);
    expect(codeOnly).not.toMatch(/\bsessionMechanisms\b/);
    expect(codeOnly).not.toMatch(/\be\.place\s*\(/);
    expect(codeOnly).not.toMatch(/\be\.mech\s*\(/);
  });

  it('covers all three input modes and holds bridge_keyroom/keyroom.glb for the far-door check', () => {
    expect(source).toContain("mode === 'desktop'");
    expect(source).toContain("mode === 'controller'");
    expect(source).toContain("mode === 'hand'");
    expect(source).toContain('**/assets/bridge_keyroom/keyroom.glb');
  });

  it('matches canonical Hall of Pillars mirror and oil-trough coordinates from spec.ts', async () => {
    const mod = await import(pathToFileURL(DRIVER_PATH).href);
    const wp = mod.WAYPOINTS_AREAS_1_TO_5;
    expect(wp.mirrors).toHaveLength(PILLARS_MIRRORS.length);
    for (let i = 0; i < PILLARS_MIRRORS.length; i++) {
      expect(wp.mirrors[i][0]).toBeCloseTo(PILLARS_MIRRORS[i].centre[0], 2);
      expect(wp.mirrors[i][2]).toBeCloseTo(PILLARS_MIRRORS[i].centre[2], 2);
    }
    const leftTrough = PILLARS_OIL_TROUGHS.find((t) => t.side === 'left');
    expect(leftTrough).toBeDefined();
    const zMin = leftTrough!.centre[2] - leftTrough!.size[2] / 2;
    const zMax = leftTrough!.centre[2] + leftTrough!.size[2] / 2;
    expect(Math.abs(wp.oilTroughTouch[0] - leftTrough!.centre[0])).toBeLessThanOrEqual(
      leftTrough!.size[0] / 2 + 0.05,
    );
    expect(wp.oilTroughTouch[2]).toBeGreaterThanOrEqual(zMin);
    expect(wp.oilTroughTouch[2]).toBeLessThanOrEqual(zMax);
  });
});
