// Unit tests for src/world/ramp (Phase 4 · Area 3 Entry Ramp):
// Verifies deterministic build & update(t), triangle/draw-call/texture budgets across tiers,
// bounding boxes matching world/layout.json Area 3, daylight-to-torchlight transition gradient,
// trap stone & fire controls, and stand-in flags.

import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import layoutData from '../../../world/layout.json';
import showcaseConfig from '../../../config/showcase.json';
import {
  buildRampUnit,
  RAMP_AREA_ID,
  RAMP_BUDGET,
  RAMP_UNIT,
  type RampTier,
} from './index';
import { RAMP_BRAZIER, RAMP_FOOT_WALL_SOLIDS, RAMP_TRAP_STONE, RAMP_WALL_TORCHES } from './spec';

interface LayoutAreaJson {
  id: string;
  bounds: { min: number[]; max: number[] };
  floor_level: number;
}

const area3 = (layoutData.areas as unknown as LayoutAreaJson[]).find(
  (a) => String(a.id) === RAMP_AREA_ID,
)!;

describe('src/world/ramp (Phase 4 Area 3 entry ramp)', () => {
  it('builds deterministically for the same seed and tier with identical geometry, stats, and update(t)', () => {
    const a = buildRampUnit({ seed: 42, tier: 'rough' });
    const b = buildRampUnit({ seed: 42, tier: 'rough' });

    expect(a.getBudgetStats()).toEqual(b.getBudgetStats());
    expect(a.meshes.map((m) => m.name)).toEqual(b.meshes.map((m) => m.name));
    expect(a.lights.length).toBe(5); // 1 doorway daylight + 1 brazier + 3 wall torches

    for (let i = 0; i < a.meshes.length; i++) {
      const posA = a.meshes[i].geometry.attributes.position as THREE.BufferAttribute;
      const posB = b.meshes[i].geometry.attributes.position as THREE.BufferAttribute;
      expect(posA.count).toBe(posB.count);
      for (const idx of [0, Math.floor(posA.count / 2), posA.count - 1]) {
        expect(posA.getX(idx)).toBe(posB.getX(idx));
        expect(posA.getY(idx)).toBe(posB.getY(idx));
        expect(posA.getZ(idx)).toBe(posB.getZ(idx));
      }
    }

    // Deterministic update(t) across timestamps
    for (const t of [0.25, 1.5, 4.75]) {
      a.update(t);
      b.update(t);
      for (let i = 0; i < a.fireLights.length; i++) {
        expect(a.fireLights[i].intensity).toBe(b.fireLights[i].intensity);
      }
    }

    a.dispose();
    b.dispose();
  });

  it('stays well within budgets.rough (triangles, draw calls, texture MB) across rough, preview, and film tiers', () => {
    const roughBudget = showcaseConfig.budgets.rough;
    const tiers: RampTier[] = ['rough', 'preview', 'film'];

    for (const tier of tiers) {
      const unit = buildRampUnit({ seed: 1, tier });
      const stats = unit.getBudgetStats();

      // The unit's own count is of what it makes in code. That is now its dust alone (Rulings 538rp, 538rz): 96
      // triangles on rough, 128 on preview, 192 on film, in 1 draw call, with no texture made in code. The made
      // ramp's own triangles and maps are counted from its manifest (src/world/ramp/loader.test.ts).
      expect(stats.triangles).toBe({ rough: 96, preview: 128, film: 192 }[tier]);
      expect(stats.triangles).toBeLessThanOrEqual(roughBudget.triangles);
      expect(stats.triangles).toBeLessThanOrEqual(RAMP_BUDGET.maxTriangles);

      expect(stats.drawCalls).toBe(1);
      expect(stats.drawCalls).toBeLessThanOrEqual(roughBudget.drawCalls);
      expect(stats.drawCalls).toBeLessThanOrEqual(RAMP_BUDGET.maxDrawCalls);

      expect(stats.textureMb).toBe(0);
      expect(stats.textureBytes).toBe(0);
      expect(stats.textureMb).toBeLessThanOrEqual(roughBudget.textureMb);
      expect(stats.textureMb).toBeLessThanOrEqual(RAMP_BUDGET.maxTextureMb);

      unit.dispose();
    }
  });

  it('matches world/layout.json Area 3 bounds, slope, trap stone, brazier, and torch coordinates', () => {
    const ramp = buildRampUnit({ seed: 1, tier: 'rough' });
    ramp.group.updateMatrixWorld(true);

    // The floor, the ceiling and the raised stone are the made ramp's (src/world/ramp/loader.ts); the meshes in
    // code that stood behind them are gone (Ruling 538rp, 494rz). Their bounds against Area 3 and the stone's
    // place are read from the made ramp's own file in src/world/ramp/fallbackRows538rp.test.ts.
    expect(ramp.meshes.map((m) => m.name)).not.toContain('ramp_floor_limestone');
    expect(ramp.meshes.map((m) => m.name)).not.toContain('ramp_ceiling_corbelled');
    expect(ramp.meshes.map((m) => m.name)).not.toContain('ramp_trap_stone');
    // The wall at the ramp's foot is no longer built in code (Ruling 538rz, 494ss); it is the layout's solids that
    // stand across the area's far end, and the walker's stop at them is in src/world/ramp/fallbacksOut538rz.test.ts.
    expect(ramp.meshes.map((m) => m.name)).not.toContain('ramp_foot_wall');
    const footMinX = Math.min(...RAMP_FOOT_WALL_SOLIDS.map((s) => s.centre[0] - s.size[0] / 2));
    const footMaxX = Math.max(...RAMP_FOOT_WALL_SOLIDS.map((s) => s.centre[0] + s.size[0] / 2));
    const footMinZ = Math.min(...RAMP_FOOT_WALL_SOLIDS.map((s) => s.centre[2] - s.size[2] / 2));
    const footMaxZ = Math.max(...RAMP_FOOT_WALL_SOLIDS.map((s) => s.centre[2] + s.size[2] / 2));
    expect(footMinX).toBeLessThanOrEqual(area3.bounds.min[0]);
    expect(footMaxX).toBeGreaterThanOrEqual(area3.bounds.max[0]);
    expect(footMaxZ).toBeCloseTo(area3.bounds.min[2] + 0.5, 3);
    expect(footMinZ).toBeCloseTo(area3.bounds.min[2], 3);
    // The stone's press is taken with no stone in code to move (the made stone moves in src/world/ramp/loader.ts)
    expect(RAMP_TRAP_STONE.centre[2]).toBeLessThan(area3.bounds.max[2]);
    expect(RAMP_TRAP_STONE.centre[2]).toBeGreaterThan(area3.bounds.min[2]);
    expect(() => ramp.setTrapPressed(1)).not.toThrow();

    // Brazier & 3 wall torch lights match exact layout fire points
    expect(ramp.fireLights[0].position.x).toBeCloseTo(RAMP_BRAZIER.firePoint[0], 3);
    expect(ramp.fireLights[0].position.y).toBeCloseTo(RAMP_BRAZIER.firePoint[1], 3);
    expect(ramp.fireLights[0].position.z).toBeCloseTo(RAMP_BRAZIER.firePoint[2], 3);
    for (let i = 0; i < RAMP_WALL_TORCHES.length; i++) {
      const fp = RAMP_WALL_TORCHES[i].firePoint;
      const light = ramp.fireLights[i + 1];
      expect(light.position.x).toBeCloseTo(fp[0], 3);
      expect(light.position.y).toBeCloseTo(fp[1], 3);
      expect(light.position.z).toBeCloseTo(fp[2], 3);
    }

    ramp.dispose();
  });

  it('tags every code-staged mesh as a stand-in with unit = ramp and isStandIn = true', () => {
    const ramp = buildRampUnit({ seed: 1, tier: 'rough' });
    expect(ramp.group.userData.isStandIn).toBe(true);
    expect(ramp.group.userData.unit).toBe(RAMP_UNIT);

    let meshCount = 0;
    ramp.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        meshCount += 1;
        expect(obj.userData.isStandIn).toBe(true);
        expect(obj.userData.standin).toBe(true);
        expect(obj.userData.areaId).toBe(RAMP_AREA_ID);
        expect(obj.userData.unit).toBe(RAMP_UNIT);
      }
    });
    expect(meshCount).toBe(ramp.meshes.length);
    // one is left in code, the dust (Rulings 538rp, 538rz); the exact list is pinned in fallbackRows538rp.test.ts
    expect(meshCount).toBe(1);

    ramp.dispose();
  });

  it('implements daylight-to-torchlight gradient, flicker animation, and SP5/SP14 dark-start control', () => {
    const ramp = buildRampUnit({ seed: 7, tier: 'rough' });

    // Daylight opening at top of ramp (z ~ 0) transitions down to brazier & wall torches along -z
    expect(ramp.daylightLight.visible).toBe(true);
    expect(ramp.daylightLight.position.z).toBeGreaterThan(ramp.fireLights[0].position.z);
    expect(ramp.fireLights[0].position.z).toBeGreaterThan(ramp.fireLights[1].position.z);
    expect(ramp.fireLights[1].position.z).toBeGreaterThan(ramp.fireLights[2].position.z);
    expect(ramp.fireLights[2].position.z).toBeGreaterThan(ramp.fireLights[3].position.z);

    // Flame flicker changes intensity over time deterministically
    ramp.update(0);
    const i0 = ramp.fireLights[0].intensity;
    ramp.update(0.37);
    const i1 = ramp.fireLights[0].intensity;
    expect(i0).toBeGreaterThan(0);
    expect(i1).toBeGreaterThan(0);
    expect(i1).not.toBe(i0);

    // SP5/SP14 dark start: extinguishing all fires leaves zero active fire lights while daylight remains controllable
    ramp.setFiresLit([false, false, false, false], 0);
    expect(ramp.fireLights.filter((l) => l.visible).length).toBe(0);
    expect(ramp.daylightLight.visible).toBe(true);

    ramp.setDaylightStrength(0);
    expect(ramp.daylightLight.visible).toBe(false);

    ramp.dispose();
  });
});
