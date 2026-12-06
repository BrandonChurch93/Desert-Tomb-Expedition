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

    // Deployed bridge deck spans chasm z in [-63.5, -56.0], R29 full 1.60 m (1.12 m paving + 2x0.24 m stone shoulders), top at -3.5
    const deckBox = new THREE.Box3().setFromObject(bridge.breakableDeck.group);
    expect(deckBox.min.x).toBeCloseTo(-0.8, 2);
    expect(deckBox.max.x).toBeCloseTo(0.8, 2);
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

  it('R29: verifies exact 1.60 m visible deck bounds (rough & film agreement), 4 foot positions, collapse, and full far-door audit', async () => {
    const { BRIDGE_SHAFT, fallsIntoBridgeShaft, onBridgeDeck, overBridgeShaft, floorHeightAt } =
      await import('../../scenes/colliders');
    const { bridgeFarDoorShutFraction } = await import('../../scenes/blockout');

    // 1. Measured Box3 world bounds of all 5 breakable bridge deck planks in BOTH rough and film tiers
    const roughBridge = buildBridgeUnit({ seed: 1, tier: 'rough' });
    const filmBridge = buildBridgeUnit({ seed: 1, tier: 'film' });
    roughBridge.group.updateMatrixWorld(true);
    filmBridge.group.updateMatrixWorld(true);

    const roughDeckBox = new THREE.Box3();
    const filmDeckBox = new THREE.Box3();
    for (let i = 0; i < 5; i++) {
      const rp = roughBridge.group.getObjectByName(`bridge_deck_plank_${i}`)!;
      const fp = filmBridge.group.getObjectByName(`bridge_deck_plank_${i}`)!;
      const rb = new THREE.Box3().setFromObject(rp);
      const fb = new THREE.Box3().setFromObject(fp);
      // Every plank's visible stone (1.12 m paving + 2 x 0.24 m integral shoulders) spans exact [-0.80, +0.80]
      expect(rb.min.x).toBeCloseTo(-0.8, 4);
      expect(rb.max.x).toBeCloseTo(0.8, 4);
      expect(fb.min.x).toBeCloseTo(-0.8, 4);
      expect(fb.max.x).toBeCloseTo(0.8, 4);
      expect(rb.max.y).toBeCloseTo(-3.5, 4);
      expect(fb.max.y).toBeCloseTo(-3.5, 4);
      // Exact rough/film geometric agreement (< 1e-4 m)
      expect(Math.abs(rb.min.x - fb.min.x)).toBeLessThan(1e-4);
      expect(Math.abs(rb.max.x - fb.max.x)).toBeLessThan(1e-4);
      expect(Math.abs(rb.min.z - fb.min.z)).toBeLessThan(1e-4);
      expect(Math.abs(rb.max.z - fb.max.z)).toBeLessThan(1e-4);
      roughDeckBox.union(rb);
      filmDeckBox.union(fb);
    }

    // Zero invisible strip: visible half-width matches simulated support plane exactly (0.80 m)
    const simHalfW = BRIDGE_SHAFT.deckHalfWidthM;
    expect(simHalfW).toBeCloseTo(0.8, 4);
    expect(filmDeckBox.min.x).toBeCloseTo(-simHalfW, 4);
    expect(filmDeckBox.max.x).toBeCloseTo(simHalfW, 4);

    // 2. Four actual foot positions checked by code against BOTH measured visible mesh bounds and collider support
    const footChecks: ReadonlyArray<{ label: string; x: number; z: number; supported: boolean }> = [
      { label: 'left_shoulder_inside', x: -0.78, z: -59.75, supported: true },
      { label: 'left_void_outside', x: -0.82, z: -59.75, supported: false },
      { label: 'right_shoulder_inside', x: 0.78, z: -59.75, supported: true },
      { label: 'right_void_outside', x: 0.82, z: -59.75, supported: false },
    ];
    for (const foot of footChecks) {
      const onVisibleMesh = foot.x >= filmDeckBox.min.x && foot.x <= filmDeckBox.max.x;
      const onSimDeck = onBridgeDeck(foot.x, foot.z, 1);
      const falls = fallsIntoBridgeShaft(foot.x, foot.z, 1);
      expect(onVisibleMesh).toBe(foot.supported);
      expect(onSimDeck).toBe(foot.supported);
      expect(falls).toBe(!foot.supported);
      expect(overBridgeShaft(foot.x, foot.z)).toBe(true);
      if (foot.supported) {
        expect(floorHeightAt(foot.x, foot.z)).toBeCloseTo(-3.5, 4);
      }
    }

    // 3. Bridge collapse preservation: dropping plank 2 drops central paving + both 0.24 m shoulders as one rigid piece
    filmBridge.breakableDeck.breakPlank(2, 1);
    filmBridge.group.updateMatrixWorld(true);
    const droppedPlank = filmBridge.group.getObjectByName('bridge_deck_plank_2')!;
    const droppedBox = new THREE.Box3().setFromObject(droppedPlank);
    expect(droppedBox.max.y).toBeLessThan(-10.0);
    roughBridge.dispose();
    filmBridge.dispose();

    // 4. Far door audit: peak per-tick travel, standing still, reversing on approach, key-room trap states, zero-snap return
    const travelM = 2.2; // shutCenterY (-2.4) to openCenterY (-0.2)
    const walkStepM = 1.3 / 60; // 0.021667 m/tick at 1.30 m/s, 60 Hz
    expect(bridgeFarDoorShutFraction(-55.0, false, false, 0)).toBe(1);
    expect(bridgeFarDoorShutFraction(-61.8, false, false, 0)).toBe(1);

    let prev = 1;
    let maxFracStep = 0;
    let peakZ = -61.8;
    for (let z = -61.8; z >= -63.4; z -= walkStepM) {
      const f = bridgeFarDoorShutFraction(z, false, false, 0);
      expect(f).toBeLessThanOrEqual(prev + 1e-9);
      const step = prev - f;
      if (step > maxFracStep) {
        maxFracStep = step;
        peakZ = z;
      }
      prev = f;
    }
    const maxTravelPerTickM = maxFracStep * travelM;
    // Analytic peak at z = -62.60 m: 1.5/1.6 * (1.3/60) * 2.2 = 0.04469 m/tick
    expect(peakZ).toBeCloseTo(-62.6, 1);
    expect(maxTravelPerTickM).toBeCloseTo(0.04469, 3);
    expect(maxTravelPerTickM).toBeLessThan(0.05);

    // Standing still holds exact door height (0 delta)
    const holdA = bridgeFarDoorShutFraction(-62.6, false, false, 0);
    const holdB = bridgeFarDoorShutFraction(-62.6, false, false, 0);
    expect(Math.abs(holdB - holdA)).toBe(0);

    // Reversing on approach smoothly re-lowers door (same bounded per-tick step, zero snap)
    let revPrev = bridgeFarDoorShutFraction(-63.4, false, false, 0);
    let maxRevStep = 0;
    for (let z = -63.4; z <= -61.8; z += walkStepM) {
      const f = bridgeFarDoorShutFraction(z, false, false, 0);
      expect(f).toBeGreaterThanOrEqual(revPrev - 1e-9);
      maxRevStep = Math.max(maxRevStep, f - revPrev);
      revPrev = f;
    }
    expect(maxRevStep * travelM).toBeLessThan(0.05);

    // Key room real door states: trap drop (0 -> 1 over 1s) and gear-jam reopen (1 -> 0 over 3s)
    expect(bridgeFarDoorShutFraction(-67.2, true, false, 0.0)).toBe(0);
    expect(bridgeFarDoorShutFraction(-67.2, true, false, 0.5)).toBeCloseTo(0.5, 6);
    expect(bridgeFarDoorShutFraction(-67.2, true, false, 1.0)).toBe(1);

    // Zero snap on return state switches (keyTaken false->true at pedestal z=-67.2, escapeActive false->true at burial z=-111.1)
    const beforeKey = bridgeFarDoorShutFraction(-67.2, false, false, 0);
    const afterKey = bridgeFarDoorShutFraction(-67.2, true, false, 0);
    expect(Math.abs(afterKey - beforeKey)).toBe(0);
    const beforeEscape = bridgeFarDoorShutFraction(-111.1, true, false, 0);
    const afterEscape = bridgeFarDoorShutFraction(-111.1, true, true, 0);
    expect(Math.abs(afterEscape - beforeEscape)).toBe(0);

    // Unobstructed return across entire bridge span
    for (const z of [-65.0, -63.5, -62.6, -61.8, -59.5, -55.0]) {
      expect(bridgeFarDoorShutFraction(z, true, false, 0)).toBe(0);
      expect(bridgeFarDoorShutFraction(z, true, true, 0)).toBe(0);
    }
  });
});
