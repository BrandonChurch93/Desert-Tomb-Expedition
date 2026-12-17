// Unit tests for src/world/escape (Phase 4 · Area 9 Escape Sequence):
// Verifies deterministic build & update(t), triangle/draw-call/texture budgets across rough/preview/film tiers,
// Area 9 layout bounds matching world/layout.json, setEscapeProgress(0..1) animation, setActive(active),
// staging-in-code stand-in flags, and clean dispose().

import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import layoutData from '../../../world/layout.json';
import showcaseConfig from '../../../config/showcase.json';
import {
  buildEscapeUnit,
  ESCAPE_AREA_ID,
  ESCAPE_BUDGET,
  ESCAPE_UNIT,
  type EscapeTier,
} from './index';
import { ESCAPE_SAND_CURTAINS } from './spec';

interface LayoutAreaJson {
  id: string;
  bounds: { min: number[]; max: number[] };
  floor_level: number;
}

const area9 = (layoutData.areas as unknown as LayoutAreaJson[]).find(
  (a) => String(a.id) === ESCAPE_AREA_ID,
)!;

describe('src/world/escape (Phase 4 Area 9 escape sequence)', () => {
  it('builds deterministically for the same seed and tier with identical geometry, stats, and update(t)', () => {
    const a = buildEscapeUnit({ seed: 42, tier: 'rough' });
    const b = buildEscapeUnit({ seed: 42, tier: 'rough' });

    expect(a.getBudgetStats()).toEqual(b.getBudgetStats());
    expect(a.meshes.map((m) => m.name)).toEqual(b.meshes.map((m) => m.name));
    expect(a.lights.length).toBe(2);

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

    // Deterministic progression and time animation
    for (const [p, t] of [
      [0.15, 0.4],
      [0.5, 1.85],
      [0.95, 5.2],
    ]) {
      a.setEscapeProgress(p);
      b.setEscapeProgress(p);
      a.update(t);
      b.update(t);

      expect(a.sandFloodInteriorMesh.position.y).toBe(b.sandFloodInteriorMesh.position.y);
      expect(a.sandFloodRampMesh.position.y).toBe(b.sandFloodRampMesh.position.y);
      expect(a.fallingKingMesh.rotation.z).toBe(b.fallingKingMesh.rotation.z);
      expect(a.rescueSpotLight.intensity).toBe(b.rescueSpotLight.intensity);
    }

    a.dispose();
    b.dispose();
  });

  it('stays well within unit caps (<= 30k tris, <= 30 draw calls, <= 24 MB textures) and budgets.rough across rough, preview, and film tiers', () => {
    const roughBudget = showcaseConfig.budgets.rough;
    const tiers: EscapeTier[] = ['rough', 'preview', 'film'];

    for (const tier of tiers) {
      const unit = buildEscapeUnit({ seed: 1, tier });
      const stats = unit.getBudgetStats();

      expect(stats.triangles).toBeGreaterThan(2_000);
      expect(stats.triangles).toBeLessThanOrEqual(ESCAPE_BUDGET.maxTriangles);
      expect(stats.triangles).toBeLessThanOrEqual(roughBudget.triangles);

      expect(stats.drawCalls).toBeGreaterThan(8);
      expect(stats.drawCalls).toBeLessThanOrEqual(ESCAPE_BUDGET.maxDrawCalls);
      expect(stats.drawCalls).toBeLessThanOrEqual(roughBudget.drawCalls);

      expect(stats.textureMb).toBeGreaterThan(0);
      expect(stats.textureMb).toBeLessThanOrEqual(ESCAPE_BUDGET.maxTextureMb);
      expect(stats.textureMb).toBeLessThanOrEqual(roughBudget.textureMb);

      unit.dispose();
    }
  });

  it('matches world/layout.json Area 9 bounds across Areas 8..2/1 exit', () => {
    const unit = buildEscapeUnit({ seed: 1, tier: 'rough', initialProgress: 0.5 });
    unit.group.updateMatrixWorld(true);

    const byName = new Map(unit.meshes.map((m) => [m.name, m]));

    // Interior sand flood spans Areas 8..4 (z in [-112.5, -28.0]) inside Area 9 X bounds
    const interiorBox = new THREE.Box3().setFromObject(byName.get('escape_sand_flood_interior')!);
    expect(interiorBox.min.x).toBeGreaterThanOrEqual(area9.bounds.min[0] - 0.1);
    expect(interiorBox.max.x).toBeLessThanOrEqual(area9.bounds.max[0] + 0.1);
    expect(interiorBox.min.z).toBeCloseTo(area9.bounds.min[2], 0);
    expect(interiorBox.max.z).toBeCloseTo(-28.0, 0);

    // Ramp sand flood spans Area 3 (z in [-28, 0])
    const rampBox = new THREE.Box3().setFromObject(byName.get('escape_sand_flood_ramp')!);
    expect(rampBox.min.z).toBeCloseTo(-28.0, 0);
    expect(rampBox.max.z).toBeCloseTo(0.0, 0);

    // Daylight rescue shaft reaches Area 2/1 canyon mouth exit within Area 9 Z max (29.6)
    const shaftBox = new THREE.Box3().setFromObject(unit.daylightShaftOuterMesh);
    expect(shaftBox.max.z).toBeGreaterThan(20.0);
    expect(shaftBox.max.z).toBeLessThanOrEqual(area9.bounds.max[2] + 0.5);
    expect(shaftBox.max.y).toBeLessThanOrEqual(area9.bounds.max[1] + 0.5);

    // Overall non-instanced group bounds fit inside Area 9 bounds with small volumetric margin
    const totalBox = new THREE.Box3().setFromObject(unit.group);
    expect(totalBox.min.x).toBeGreaterThanOrEqual(area9.bounds.min[0] - 1.0);
    expect(totalBox.max.x).toBeLessThanOrEqual(area9.bounds.max[0] + 1.0);
    expect(totalBox.min.z).toBeGreaterThanOrEqual(area9.bounds.min[2] - 0.5);
    expect(totalBox.max.z).toBeLessThanOrEqual(area9.bounds.max[2] + 1.0);

    unit.dispose();
  });

  it('animates rising sand, toppling king, doorway seal, and rescue daylight across setEscapeProgress(0..1) and setActive()', () => {
    const unit = buildEscapeUnit({ seed: 7, tier: 'rough' });

    // Clamping checks
    unit.setEscapeProgress(-0.5);
    expect(unit.getEscapeProgress()).toBe(0);
    const y0 = unit.sandFloodInteriorMesh.position.y;
    const rampY0 = unit.sandFloodRampMesh.position.y;
    const kingRot0 = unit.fallingKingMesh.rotation.z;
    const light0 = unit.rescueSpotLight.intensity;

    unit.setEscapeProgress(0.5);
    expect(unit.getEscapeProgress()).toBe(0.5);
    const yMid = unit.sandFloodInteriorMesh.position.y;
    const kingRotMid = unit.fallingKingMesh.rotation.z;
    expect(Math.abs(kingRotMid)).toBeCloseTo((45 * Math.PI) / 180, 2);

    unit.setEscapeProgress(1.5);
    expect(unit.getEscapeProgress()).toBe(1);
    const y1 = unit.sandFloodInteriorMesh.position.y;
    const rampY1 = unit.sandFloodRampMesh.position.y;
    const kingRot1 = unit.fallingKingMesh.rotation.z;
    const light1 = unit.rescueSpotLight.intensity;

    // Monotonic rise and collapse progression
    expect(yMid).toBeGreaterThan(y0 + 0.5);
    expect(y1).toBeGreaterThan(yMid + 0.5);
    expect(rampY1).toBeGreaterThan(rampY0 + 0.8);
    expect(Math.abs(kingRot1)).toBeGreaterThan(Math.abs(kingRotMid));
    expect(Math.abs(kingRotMid)).toBeGreaterThan(Math.abs(kingRot0));
    expect(light1).toBeGreaterThan(light0 * 2.5);

    // Time-based update(t) moves sand flood wave & shimmer deterministically
    unit.update(0);
    const t0Y = unit.sandFloodInteriorMesh.position.y;
    unit.update(0.75);
    const t1Y = unit.sandFloodInteriorMesh.position.y;
    expect(t1Y).not.toBe(t0Y);

    // setActive(false) hides group and lights; setActive(true) restores them
    unit.setActive(false);
    expect(unit.isActive()).toBe(false);
    expect(unit.group.visible).toBe(false);
    expect(unit.rescueSpotLight.visible).toBe(false);
    expect(unit.moonLight.visible).toBe(false);

    unit.setActive(true);
    expect(unit.isActive()).toBe(true);
    expect(unit.group.visible).toBe(true);
    expect(unit.rescueSpotLight.visible).toBe(true);
    expect(unit.moonLight.visible).toBe(true);

    unit.dispose();
  });

  it('tags all code staging meshes (including escape.sand-streams) as stand-ins and disposes cleanly', () => {
    const unit = buildEscapeUnit({ seed: 1, tier: 'rough' });
    expect(unit.group.userData.isStandIn).toBe(true);
    expect(unit.group.userData.standin).toBe(true);
    expect(unit.group.userData.unit).toBe(ESCAPE_UNIT);
    expect(unit.group.userData.areaId).toBe(ESCAPE_AREA_ID);

    let meshCount = 0;
    let sandStreamsFound = false;
    unit.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        meshCount += 1;
        const isSandStreams = obj.userData.partId === 'escape.sand-streams';
        if (isSandStreams) sandStreamsFound = true;
        expect(obj.userData.isStandIn).toBe(true);
        expect(obj.userData.standin).toBe(true);
        expect(obj.userData.unit).toBe(ESCAPE_UNIT);
        expect(obj.userData.areaId).toBe(ESCAPE_AREA_ID);
      }
    });

    expect(sandStreamsFound).toBe(true);
    expect(meshCount).toBe(unit.meshes.length);
    expect(meshCount).toBeGreaterThanOrEqual(12);

    // Clean disposal without throwing
    expect(() => unit.dispose()).not.toThrow();
  });

  it('seats curtain_a3_ramp strictly below the sloped Entry Ramp ceiling soffit across its top footprint', () => {
    const c = ESCAPE_SAND_CURTAINS.find((s) => s.id === 'curtain_a3_ramp');
    expect(c).toBeDefined();
    if (!c) return;
    // Entry Ramp ceiling slab (src/world/ramp/spec.ts): centre [0, 2.566, -14.54], thickness 0.30, slope +3.5/28 = +0.125
    const cosSlope = Math.cos((7.125 * Math.PI) / 180);
    const minTopZ = c.topPosition[2] - c.topWidth * 0.5;
    const soffitAtMinZ = 2.566 - 0.15 * cosSlope + (minTopZ - -14.54) * 0.125;
    expect(c.topPosition[1]).toBeLessThan(soffitAtMinZ);
    // Bottom still reaches below rising ramp sand (-1.10 m)
    expect(c.topPosition[1] - c.height).toBeCloseTo(-1.10, 2);
  });
});
