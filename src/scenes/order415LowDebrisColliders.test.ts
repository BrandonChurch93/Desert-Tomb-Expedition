import { describe, expect, it } from 'vitest';
import config from '../../config/showcase.json';
import { buildLayoutColliders, floorHeightAt, resolveHorizontalCollision } from './colliders';

const BODY_RADIUS = config.walk.bodyWidthM * 0.5; // 0.20 m
const EYE_HEIGHT = config.walk.eyeHeightM; // 1.65 m

describe('Order 415 — interior low debris, decorative trims, and rounded prop colliders (areas 3-8)', () => {
  const colliders = buildLayoutColliders();

  it('marks decorative wall trims, sconces, and lock lips in areas 3, 6, 7, 8 as stepOver for walkers while keeping 1 mm drop probes solid', () => {
    const expectedStepOver: Array<[string, string]> = [
      ['3', 'Dart hole row, left wall'],
      ['3', 'Dart hole row, right wall'],
      ['6', 'Wall torch, far wall'],
      ['6', 'Wall torch, right wall'],
      ['7', 'Wall torch on pillar, left 2'],
      ['7', 'Wall torch on pillar, right 9'],
      ['8', 'Lock at the foot of the sarcophagus'],
    ];

    for (const [areaId, name] of expectedStepOver) {
      const c = colliders.find((x) => x.areaId === areaId && x.name === name);
      expect(c, `missing collider ${areaId}:${name}`).toBeDefined();
      expect(c!.stepOver, `${areaId}:${name} should be stepOver`).toBe(true);

      // Walking player (0.20 m radius) is not stopped by this decorative collider alone
      const y = floorHeightAt(c!.centre[0], c!.centre[2]);
      const walkRes = resolveHorizontalCollision(c!.centre[0], y, c!.centre[2], BODY_RADIUS, EYE_HEIGHT, [c!]);
      expect(walkRes.collidedWith).toHaveLength(0);

      // 1 mm dropped-tool probe still sees it when within the vertical band
      const cMinY = c!.centre[1] - c!.size[1] / 2;
      const cMaxY = c!.centre[1] + c!.size[1] / 2;
      if (cMaxY >= y + 0.15 && cMinY <= y + EYE_HEIGHT) {
        const dropRes = resolveHorizontalCollision(c!.centre[0], y, c!.centre[2], 0.001, EYE_HEIGHT, [c!]);
        expect(dropRes.collidedWith).toContain(name);
      }
    }
  });

  it('lets a walker brush straight along the Area 3 ramp wall past the decorative dart hole rows without snagging', () => {
    const leftWallX = -2.25 + BODY_RADIUS; // -2.05 m (flush against ramp left wall, inside dart hole row x = -2.22)
    for (const z of [-6.5, -7.5, -8.11, -9.0, -9.8]) {
      const y = floorHeightAt(leftWallX, z);
      const res = resolveHorizontalCollision(leftWallX, y, z, BODY_RADIUS, EYE_HEIGHT, colliders);
      expect(res.collidedWith).not.toContain('Dart hole row, left wall');
    }
  });

  it('rounds cylindrical props, debris heaps, and sharp-cornered interior obstacles in areas 3-8 so off-center walkers slide smoothly', () => {
    const expectedRounded: Array<[string, string]> = [
      ['3', 'Brazier on a tripod'],
      ['4', 'Column block, left 1'],
      ['4', 'Bronze mirror on a stand, left'],
      ['4a', 'Clay jar, right foreground'],
      ['4a', 'Spoked wheel leaning on the carved wall'],
      ['4a', 'Gold statue, toppled against the carved wall'],
      ['5', 'Fire bowl, left, on the far ledge'],
      ['5', 'Small oil basin on the near ledge'],
      ['5', 'Pull chain for the bridge'],
      ['8', 'Dark heap left of the platform'],
      ['8', 'Dark heap right of the platform'],
    ];
    for (const [areaId, name] of expectedRounded) {
      const c = colliders.find((x) => x.areaId === areaId && x.name === name);
      expect(c, `missing collider ${areaId}:${name}`).toBeDefined();
      expect(c!.rounded, `${areaId}:${name} should be rounded`).toBe(true);
    }

    const expectedCornerRadius: Array<[string, string]> = [
      ['4a', 'Chest, lower left of the stack'],
      ['6', 'Pedestal'],
      ['7', 'Plinth, left 1'],
      ['7', 'Plinth, right 8'],
      ['8', 'Sarcophagus box'],
      ['8', 'Short fire trough, left of the steps'],
      ['8', 'Short fire trough, right of the steps'],
      ['8', 'Treasure along the left wall (chests, jars, stands)'],
    ];
    for (const [areaId, name] of expectedCornerRadius) {
      const c = colliders.find((x) => x.areaId === areaId && x.name === name);
      expect(c, `missing collider ${areaId}:${name}`).toBeDefined();
      expect(c!.cornerRadius ?? 0, `${areaId}:${name} should have cornerRadius > 0`).toBeGreaterThan(0);
    }

    // Off-center approach into Burial Chamber short fire trough nose glides inward toward x=0 corridor
    const trough = colliders.find((x) => x.areaId === '8' && x.name === 'Short fire trough, left of the steps')!;
    const hitX = trough.centre[0] + trough.size[0] / 2 - 0.04; // just inside inner corner of left trough
    const hitZ = trough.centre[2] + trough.size[2] / 2 + BODY_RADIUS - 0.05;
    const res = resolveHorizontalCollision(hitX, -3.5, hitZ, BODY_RADIUS, EYE_HEIGHT, [trough]);
    expect(res.x).toBeGreaterThan(hitX); // deflected +X toward the center step corridor
  });

  it('leaves walls, structural pillars, hazards, and escape-only Area 9 colliders untouched', () => {
    const walls = colliders.filter((c) => c.category === 'wall');
    for (const w of walls) {
      expect(w.stepOver).toBeFalsy();
      expect(w.rounded).toBeFalsy();
    }

    const hazards: Array<[string, string]> = [
      ['5', 'Bronze blade 1'],
      ['5', 'Bronze blade 4'],
      ['6', 'Bronze spikes under the slab (about 45)'],
      ['7', 'Giant scorpion'],
      ['8', 'Fire channel along the back wall'],
    ];
    for (const [areaId, name] of hazards) {
      const c = colliders.find((x) => x.areaId === areaId && x.name === name);
      expect(c, `missing hazard ${areaId}:${name}`).toBeDefined();
      expect(c!.stepOver).toBeFalsy();
      expect(c!.rounded).toBeFalsy();
    }

    // Escape-only Area 9 rocks/boulders remain untouched for escape builder
    const boulder1 = colliders.find((x) => x.areaId === '9' && x.name === 'Large boulder on the sand, 1');
    const sandCone3 = colliders.find((x) => x.areaId === '9' && x.name === 'Sand cone on the gallery floor, 3');
    expect(boulder1?.rounded).toBeFalsy();
    expect(sandCone3?.stepOver).toBeFalsy();
  });
});
