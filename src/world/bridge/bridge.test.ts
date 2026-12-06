// Unit tests for src/world/bridge (Phase 4 · Area 5 Chasm & Pendulum Bridge):
// Verifies deterministic build & update(t), budgets across rough/preview/film tiers,
// world/layout.json Area 5 bounds, pendulum swing + breakable deck controls,
// staging-in-code stand-in flags, and clean dispose().

import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import layoutData from '../../../world/layout.json';
import showcaseConfig from '../../../config/showcase.json';
import {
  buildBridgeUnit,
  BRIDGE_AREA_ID,
  BRIDGE_BLADES,
  BRIDGE_BUDGET,
  BRIDGE_FIRES,
  BRIDGE_UNIT,
  type BridgeTier,
} from './index';
import { BRIDGE_DECK_SPEC } from './spec';

interface LayoutAreaJson {
  id: string;
  bounds: { min: number[]; max: number[] };
  floor_level: number;
}

const area5 = (layoutData.areas as unknown as LayoutAreaJson[]).find(
  (a) => String(a.id) === BRIDGE_AREA_ID,
)!;

describe('src/world/bridge (Phase 4 Area 5 chasm & pendulum bridge)', () => {
  it('builds deterministically for the same seed and tier with identical geometry, stats, and update(t)', () => {
    const a = buildBridgeUnit({ seed: 42, tier: 'rough' });
    const b = buildBridgeUnit({ seed: 42, tier: 'rough' });

    expect(a.getBudgetStats()).toEqual(b.getBudgetStats());
    expect(a.meshes.map((m) => m.name)).toEqual(b.meshes.map((m) => m.name));
    expect(a.blades.length).toBe(4);
    expect(a.breakableDeck.planks.length).toBe(5);
    expect(a.lights.length).toBe(4);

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

    for (const t of [0.25, 1.4, 3.85]) {
      a.update(t);
      b.update(t);
      for (let i = 0; i < a.blades.length; i++) {
        expect(a.blades[i].getAngleRad()).toBe(b.blades[i].getAngleRad());
        expect(a.blades[i].pivotGroup.rotation.z).toBe(b.blades[i].pivotGroup.rotation.z);
      }
      for (let i = 0; i < a.lights.length; i++) {
        expect(a.lights[i].intensity).toBe(b.lights[i].intensity);
      }
    }

    a.dispose();
    b.dispose();
  });

  it('stays well within unit ceilings and budgets.rough across rough, preview, and film tiers', () => {
    const roughBudget = showcaseConfig.budgets.rough;
    const tiers: BridgeTier[] = ['rough', 'preview', 'film'];

    for (const tier of tiers) {
      const unit = buildBridgeUnit({ seed: 7, tier });
      const stats = unit.getBudgetStats();

      expect(stats.triangles).toBeGreaterThan(2_000);
      expect(stats.triangles).toBeLessThanOrEqual(BRIDGE_BUDGET.maxTriangles);
      expect(stats.triangles).toBeLessThanOrEqual(roughBudget.triangles);

      expect(stats.drawCalls).toBeGreaterThan(10);
      expect(stats.drawCalls).toBeLessThanOrEqual(BRIDGE_BUDGET.maxDrawCalls);
      expect(stats.drawCalls).toBeLessThanOrEqual(roughBudget.drawCalls);

      expect(stats.textureMb).toBeGreaterThan(0);
      expect(stats.textureMb).toBeLessThanOrEqual(BRIDGE_BUDGET.maxTextureMb);
      expect(stats.textureMb).toBeLessThanOrEqual(roughBudget.textureMb);

      unit.dispose();
    }
  });

  it('matches world/layout.json Area 5 bounds, ledges, shaft floor, ceiling, bridge deck, and fire positions', () => {
    const bridge = buildBridgeUnit({ seed: 1, tier: 'rough' });
    bridge.group.updateMatrixWorld(true);

    const byName = new Map(bridge.meshes.map((m) => [m.name, m]));

    // Ledges span full chamber width x in [-2.75, 2.75], z in [-65, -54], top at floor_level (-3.5)
    const ledgesBox = new THREE.Box3().setFromObject(byName.get('bridge_ledges_stone')!);
    expect(ledgesBox.min.x).toBeCloseTo(area5.bounds.min[0], 2);
    expect(ledgesBox.max.x).toBeCloseTo(area5.bounds.max[0], 2);
    expect(ledgesBox.min.z).toBeCloseTo(area5.bounds.min[2], 2);
    expect(ledgesBox.max.z).toBeCloseTo(area5.bounds.max[2], 2);
    expect(ledgesBox.max.y).toBeCloseTo(area5.floor_level, 1);

    // Chasm shaft floor reaches bottom of Area 5 bounds (y <= -15.5)
    const shaftBox = new THREE.Box3().setFromObject(byName.get('bridge_shaft_void')!);
    expect(shaftBox.min.y).toBeLessThanOrEqual(area5.bounds.min[1]);

    // Ceiling sits at top of Area 5 bounds (y >= 4.5)
    const ceilBox = new THREE.Box3().setFromObject(byName.get('bridge_ceiling_stone')!);
    expect(ceilBox.min.y).toBeCloseTo(area5.bounds.max[1], 2);

    // Deployed bridge deck spans chasm z in [-63.5, -56.0], Trial 1 width 1.12 (x in [-0.56, 0.56]), top at -3.5
    const deckBox = new THREE.Box3().setFromObject(bridge.breakableDeck.group);
    expect(deckBox.min.x).toBeCloseTo(-0.56, 2);
    expect(deckBox.max.x).toBeCloseTo(0.56, 2);
    expect(deckBox.min.z).toBeCloseTo(-63.5, 1);
    expect(deckBox.max.z).toBeCloseTo(-56.0, 1);
    expect(deckBox.max.y).toBeCloseTo(area5.floor_level, 2);

    // Fire point lights match world/layout.json Area 5 fire points
    const expectedPointFires = BRIDGE_FIRES.filter((f) => f.createsPointLight);
    expect(bridge.lights.length).toBe(expectedPointFires.length);
    for (let i = 0; i < expectedPointFires.length; i++) {
      const fp = expectedPointFires[i].firePoint;
      expect(bridge.lights[i].position.x).toBeCloseTo(fp[0], 3);
      expect(bridge.lights[i].position.y).toBeCloseTo(fp[1], 3);
      expect(bridge.lights[i].position.z).toBeCloseTo(fp[2], 3);
    }

    bridge.dispose();
  });

  it('animates swinging pendulum blades deterministically and supports breakable deck + escape controls', () => {
    const bridge = buildBridgeUnit({ seed: 11, tier: 'rough' });

    // Blades start out of phase (blade 0 at left extreme, blade 1 at right extreme)
    bridge.update(0);
    const c0At0 = bridge.blades[0].getWorldBladeCentre();
    const c1At0 = bridge.blades[1].getWorldBladeCentre();
    expect(c0At0.x).toBeCloseTo(
      BRIDGE_BLADES[0].chainLength * Math.sin(BRIDGE_BLADES[0].maxAngleRad * Math.sin(BRIDGE_BLADES[0].phaseOffsetRad)),
      2,
    );
    expect(c1At0.x).toBeCloseTo(
      BRIDGE_BLADES[1].chainLength * Math.sin(BRIDGE_BLADES[1].maxAngleRad * Math.sin(BRIDGE_BLADES[1].phaseOffsetRad)),
      2,
    );
    expect(c0At0.z).toBeCloseTo(BRIDGE_BLADES[0].z, 3);

    // Advancing t swings blades across the chasm within [-1.75, +1.75]
    bridge.update(1.1);
    const c0At1 = bridge.blades[0].getWorldBladeCentre();
    expect(c0At1.x).not.toBeCloseTo(c0At0.x, 1);
    expect(Math.abs(c0At1.x)).toBeLessThanOrEqual(BRIDGE_BLADES[0].maxLateralSwing + 1e-4);

    // Escape drop moves blade down into the chasm
    const yBeforeDrop = bridge.blades[0].pivotGroup.position.y;
    bridge.blades[0].setDropped(1);
    expect(bridge.blades[0].pivotGroup.position.y).toBeLessThan(yBeforeDrop - 10);

    // Breakable deck deployment & individual plank collapse
    expect(bridge.breakableDeck.getDeployed()).toBe(1);
    bridge.breakableDeck.setDeployed(0);
    expect(bridge.breakableDeck.group.rotation.x).toBeCloseTo(Math.PI * 0.5, 4);
    bridge.breakableDeck.setDeployed(1);
    expect(bridge.breakableDeck.group.rotation.x).toBeCloseTo(0, 4);

    const plank0RestY = bridge.breakableDeck.planks[0].position.y;
    bridge.breakableDeck.breakPlank(0, 0.8);
    expect(bridge.breakableDeck.getPlankDrop(0)).toBeCloseTo(0.8, 4);
    expect(bridge.breakableDeck.planks[0].position.y).toBeLessThan(plank0RestY - 5);

    bridge.breakableDeck.setCollapseProgress(1);
    for (let i = 0; i < bridge.breakableDeck.planks.length; i++) {
      expect(bridge.breakableDeck.getPlankDrop(i)).toBeCloseTo(1, 4);
      expect(bridge.breakableDeck.planks[i].position.y).toBeLessThan(plank0RestY - 10);
    }

    bridge.breakableDeck.reset();
    for (let i = 0; i < bridge.breakableDeck.planks.length; i++) {
      expect(bridge.breakableDeck.getPlankDrop(i)).toBe(0);
      expect(bridge.breakableDeck.planks[i].position.y).toBeCloseTo(plank0RestY, 4);
    }

    // SP5/SP14 dark-start fire toggle
    bridge.setFiresLit(BRIDGE_FIRES.map(() => false), 0);
    expect(bridge.lights.filter((l) => l.visible).length).toBe(0);

    bridge.dispose();
  });

  it('tags every code-staged mesh as a stand-in with unit = bridge & areaId = 5, and disposes cleanly', () => {
    const bridge = buildBridgeUnit({ seed: 1, tier: 'rough' });
    expect(bridge.group.userData.isStandIn).toBe(true);
    expect(bridge.group.userData.standin).toBe(true);
    expect(bridge.group.userData.unit).toBe(BRIDGE_UNIT);
    expect(bridge.group.userData.areaId).toBe(BRIDGE_AREA_ID);

    let meshCount = 0;
    bridge.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        meshCount += 1;
        expect(obj.userData.isStandIn).toBe(true);
        expect(obj.userData.standin).toBe(true);
        expect(obj.userData.unit).toBe(BRIDGE_UNIT);
        expect(obj.userData.areaId).toBe(BRIDGE_AREA_ID);
      }
    });

    expect(meshCount).toBe(bridge.meshes.length);
    expect(meshCount).toBeGreaterThanOrEqual(20);
    expect(() => bridge.dispose()).not.toThrow();
  });

  it('R28 ruling: reports exact visible vs simulated causeway edge bounds and verifies smooth far-door rise on approach and unobstructed return', async () => {
    const { BRIDGE_SHAFT, fallsIntoBridgeShaft } = await import('../../scenes/colliders');
    const { bridgeFarDoorShutFraction } = await import('../../scenes/blockout');

    // 1. Visible stone causeway edge vs simulated support plane (from world/layout.json Area 5 "Bridge")
    const visibleHalfW = BRIDGE_DECK_SPEC.width / 2; // 0.56 m
    const simHalfW = BRIDGE_SHAFT.deckHalfWidthM; // 0.80 m (from world/layout.json)
    expect(visibleHalfW).toBeCloseTo(0.56, 4);
    expect(simHalfW).toBeCloseTo(0.80, 4);
    // Both edges inside visible stone are supported; outside layout support (|x| > 0.80) falls
    expect(fallsIntoBridgeShaft(-0.55, -60, 1)).toBe(false);
    expect(fallsIntoBridgeShaft(0.55, -60, 1)).toBe(false);
    expect(fallsIntoBridgeShaft(-0.81, -60, 1)).toBe(true);
    expect(fallsIntoBridgeShaft(0.81, -60, 1)).toBe(true);
    // Conflicting 0.24 m strip per side between visible stone (0.56 m) and layout collider (0.80 m):
    expect(fallsIntoBridgeShaft(-0.68, -60, 1)).toBe(false);
    expect(fallsIntoBridgeShaft(0.68, -60, 1)).toBe(false);

    // 2. Smooth far-door rise on approach (zero jump) and unobstructed return
    // Shut in the crossing view (z = -55..-61.8)
    expect(bridgeFarDoorShutFraction(-55.0, false, false, 0)).toBe(1);
    expect(bridgeFarDoorShutFraction(-61.8, false, false, 0)).toBe(1);
    // Smoothly rises across [-61.8, -63.4] at walker step dz = -0.025 m/tick (~1.5 m/s at 60 Hz)
    let prev = 1;
    let maxStep = 0;
    for (let z = -61.8; z >= -63.4; z -= 0.025) {
      const f = bridgeFarDoorShutFraction(z, false, false, 0);
      expect(f).toBeLessThanOrEqual(prev + 1e-9);
      maxStep = Math.max(maxStep, prev - f);
      prev = f;
    }
    // Max single-tick change < 0.025 (i.e. < 0.055 m of the 2.2 m travel — smooth rise, zero jump)
    expect(maxStep).toBeLessThan(0.025);
    // Fully open by z = -63.4 and across far ledge / doorway
    expect(bridgeFarDoorShutFraction(-63.4, false, false, 0)).toBe(0);
    expect(bridgeFarDoorShutFraction(-65.0, false, false, 0)).toBe(0);
    // Unobstructed return after key taken or during escape (across all z)
    for (const z of [-65.0, -63.5, -62.0, -59.5, -55.0]) {
      expect(bridgeFarDoorShutFraction(z, true, false, 0)).toBe(0);
      expect(bridgeFarDoorShutFraction(z, true, true, 0)).toBe(0);
    }
  });
});
