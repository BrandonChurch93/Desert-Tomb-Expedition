// Unit tests for src/world/bridge (Phase 4 · Area 5 Chasm & Pendulum Bridge):
// Verifies deterministic build & update(t), budgets across rough/preview/film tiers,
// world/layout.json Area 5 bounds, pendulum swing + breakable deck controls,
// staging-in-code stand-in flags, and clean dispose().

import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { flushFarDoorGildedReveal } from './farDoorGildedLoader';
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
import { BRIDGE_SOLIDS } from './spec';
import { createBridgeMaterials } from './materials';
import { createBridgeTextureAtlas } from './textures';
import { createBridgeEnvMap } from './envMap';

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

    // Ledges & ceiling bounds stay aligned to Area 5 layout (shell fallbacks removed in 494sl behind bridge.glb)
    for (const removed of ['bridge_chasm_walls', 'bridge_ceiling_stone', 'bridge_ledges_stone', 'bridge_far_wall_stone']) {
      expect(byName.has(removed), removed).toBe(false);
    }
    expect(BRIDGE_SOLIDS.nearLedge.centre[0] - BRIDGE_SOLIDS.nearLedge.size[0] / 2).toBeCloseTo(area5.bounds.min[0], 2);
    expect(BRIDGE_SOLIDS.nearLedge.centre[0] + BRIDGE_SOLIDS.nearLedge.size[0] / 2).toBeCloseTo(area5.bounds.max[0], 2);
    expect(BRIDGE_SOLIDS.farLedge.centre[2] - BRIDGE_SOLIDS.farLedge.size[2] / 2).toBeCloseTo(area5.bounds.min[2], 2);
    expect(BRIDGE_SOLIDS.nearLedge.centre[2] + BRIDGE_SOLIDS.nearLedge.size[2] / 2).toBeCloseTo(area5.bounds.max[2], 2);
    expect(BRIDGE_SOLIDS.nearLedge.centre[1] + BRIDGE_SOLIDS.nearLedge.size[1] / 2).toBeCloseTo(area5.floor_level, 1);

    // Chasm shaft floor reaches bottom of Area 5 bounds (y <= -15.5)
    const shaftBox = new THREE.Box3().setFromObject(byName.get('bridge_shaft_void')!);
    expect(shaftBox.min.y).toBeLessThanOrEqual(area5.bounds.min[1]);

    // Ceiling solid sits at top of Area 5 bounds (y >= 4.5)
    expect(BRIDGE_SOLIDS.ceiling.centre[1] - BRIDGE_SOLIDS.ceiling.size[1] / 2).toBeCloseTo(area5.bounds.max[1], 2);

    // Deployed bridge deck spans chasm z in [-63.5, -56.0], width 1.6 (x in [-0.8, 0.8]), top at -3.5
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

    // Blades start out of phase, as the acting blades do (Ruling 538pm item 4): blade 0 at the middle, blade 1
    // near its right extreme (phase 1.45 rad).
    bridge.update(0);
    const c0At0 = bridge.blades[0].getWorldBladeCentre();
    const c1At0 = bridge.blades[1].getWorldBladeCentre();
    expect(c0At0.x).toBeCloseTo(0, 6);
    expect(c1At0.x).toBeGreaterThan(BRIDGE_BLADES[1].maxLateralSwing * 0.99);
    expect(c1At0.x).toBeLessThanOrEqual(BRIDGE_BLADES[1].maxLateralSwing + 1e-9);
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

  it('R29 portable deck: verifies 1.60 m bounds (1.12 m paving + 2x0.24 m shoulders), rough/film agreement, 4 foot positions, and collapse', async () => {
    const { BRIDGE_SHAFT, fallsIntoBridgeShaft, onBridgeDeck, overBridgeShaft, floorHeightAt } =
      await import('../../scenes/colliders');
    const roughBridge = buildBridgeUnit({ seed: 1, tier: 'rough' });
    const filmBridge = buildBridgeUnit({ seed: 1, tier: 'film' });
    roughBridge.group.updateMatrixWorld(true);
    filmBridge.group.updateMatrixWorld(true);

    const filmDeckBox = new THREE.Box3();
    for (let i = 0; i < 5; i++) {
      const rp = roughBridge.group.getObjectByName(`bridge_deck_plank_${i}`)!;
      const fp = filmBridge.group.getObjectByName(`bridge_deck_plank_${i}`)!;
      const rb = new THREE.Box3().setFromObject(rp);
      const fb = new THREE.Box3().setFromObject(fp);
      expect(rb.min.x).toBeCloseTo(-0.8, 4);
      expect(rb.max.x).toBeCloseTo(0.8, 4);
      expect(fb.min.x).toBeCloseTo(-0.8, 4);
      expect(fb.max.x).toBeCloseTo(0.8, 4);
      expect(Math.abs(rb.min.x - fb.min.x)).toBeLessThan(1e-4);
      expect(Math.abs(rb.max.x - fb.max.x)).toBeLessThan(1e-4);
      // Overall bounds can pass even if the walker's feet float over the strips.
      // Raycast the actual paving and shoulders of every plank in both tiers.
      for (const [part, box] of [[rp, rb], [fp, fb]] as const) {
        const z = box.getCenter(new THREE.Vector3()).z;
        for (const x of [-0.82, -0.78, -0.60, 0, 0.60, 0.78, 0.82]) {
          const ray = new THREE.Raycaster(new THREE.Vector3(x, 0, z), new THREE.Vector3(0, -1, 0));
          const hit = ray.intersectObject(part, false)[0];
          const supported = onBridgeDeck(x, z, 1);
          expect(Boolean(hit)).toBe(supported);
          if (supported) expect(hit!.point.y).toBeCloseTo(floorHeightAt(x, z), 4);
        }
      }
      filmDeckBox.union(fb);
    }
    expect(filmDeckBox.min.x).toBeCloseTo(-BRIDGE_SHAFT.deckHalfWidthM, 4);
    expect(filmDeckBox.max.x).toBeCloseTo(BRIDGE_SHAFT.deckHalfWidthM, 4);

    for (const foot of [
      { x: -0.78, z: -59.75, supported: true },
      { x: -0.82, z: -59.75, supported: false },
      { x: 0.78, z: -59.75, supported: true },
      { x: 0.82, z: -59.75, supported: false },
    ]) {
      expect(foot.x >= filmDeckBox.min.x && foot.x <= filmDeckBox.max.x).toBe(foot.supported);
      expect(onBridgeDeck(foot.x, foot.z, 1)).toBe(foot.supported);
      expect(fallsIntoBridgeShaft(foot.x, foot.z, 1)).toBe(!foot.supported);
      expect(overBridgeShaft(foot.x, foot.z)).toBe(true);
      if (foot.supported) expect(floorHeightAt(foot.x, foot.z)).toBeCloseTo(-3.5, 4);
    }

    filmBridge.breakableDeck.breakPlank(2, 1);
    filmBridge.group.updateMatrixWorld(true);
    expect(new THREE.Box3().setFromObject(filmBridge.group.getObjectByName('bridge_deck_plank_2')!).max.y).toBeLessThan(-10.0);
    roughBridge.dispose();
    filmBridge.dispose();
  });

  it('R3 sunburst direction: confirms all 13 sculpted relief ribs on both faces radiate outward from the sun hub', () => {
    const bridge = buildBridgeUnit({ seed: 1, tier: 'film' });
    const bladeMesh = bridge.blades[0].bladeMesh;
    expect(bladeMesh).toBeDefined();

    // Blade local coordinates match buildSingleBladeGeometry:
    // depth = spec.depth * 1.12, thick = spec.thickness * 1.1, topY = depth * 0.46, hub at (0, topY - 0.08).
    const spec = BRIDGE_BLADES[0];
    const depth = spec.depth * 1.12;
    const thick = spec.thickness * 1.1;
    const topY = depth * 0.46;
    const hubX = 0;
    const hubY = topY - 0.08;
    const ribLen = depth * 0.56;
    const halfLen = ribLen * 0.5;
    const midDist = 0.21 + ribLen * 0.46;

    const pos = bladeMesh.geometry.attributes.position as THREE.BufferAttribute;
    const ribCount = 13;

    // For both faces (-1 rear, +1 front) and every rib, verify vertices exist near both
    // the inner hub-side end and outer rim-side end along the true radial ray (+cos(a), -sin(a)),
    // proving the rib long axis is collinear with the radial ray rather than inverted.
    for (const face of [-1, 1]) {
      const zExpected = face * (thick * 0.48);
      for (let r = 0; r < ribCount; r++) {
        const frac = (r + 0.5) / ribCount;
        const a = Math.PI * 0.09 + frac * Math.PI * 0.82;
        const dx = Math.cos(a);
        const dy = -Math.sin(a);
        const innerX = hubX + dx * (midDist - halfLen);
        const innerY = hubY + dy * (midDist - halfLen);
        const outerX = hubX + dx * (midDist + halfLen);
        const outerY = hubY + dy * (midDist + halfLen);

        let minInnerDist = Infinity;
        let minOuterDist = Infinity;
        for (let i = 0; i < pos.count; i++) {
          const vz = pos.getZ(i);
          if (Math.abs(vz - zExpected) > 0.025) continue;
          const vx = pos.getX(i);
          const vy = pos.getY(i);
          const di = Math.hypot(vx - innerX, vy - innerY);
          const do_ = Math.hypot(vx - outerX, vy - outerY);
          if (di < minInnerDist) minInnerDist = di;
          if (do_ < minOuterDist) minOuterDist = do_;
        }

        // BoxGeometry half-width is 0.014 m, so true radial endpoints have vertices within 0.02 m.
        // The former rotation misses this tolerance on an off-centre rib.
        expect(minInnerDist).toBeLessThan(0.025);
        expect(minOuterDist).toBeLessThan(0.025);
      }
    }

    bridge.dispose();
  });

  it('R5 central sun-boss regression: confirms no central geometry protrudes above the straight top spine bar', () => {
    const bridge = buildBridgeUnit({ seed: 1, tier: 'film' });
    const spec = BRIDGE_BLADES[0];
    const depth = spec.depth * 1.12;
    const topY = depth * 0.46;
    // Top spine bar #2 sits at y = topY + 0.045 with height 0.055 -> top plane is topY + 0.0725.
    const spineTopY = topY + 0.0725;

    for (const blade of bridge.blades) {
      const pos = blade.bladeMesh.geometry.attributes.position as THREE.BufferAttribute;
      let maxCenterY = -Infinity;
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        // Central span strictly between the left/right shackle bosses at x = ±0.56
        if (Math.abs(vx) < 0.42) {
          const vy = pos.getY(i);
          if (vy > maxCenterY) maxCenterY = vy;
        }
      }
      // Old full CylinderGeometry reached topY + 0.120 (+4.75 cm above spineTopY).
      // True semicircular half-disc boss stays cleanly below the spine bar top.
      expect(maxCenterY).toBeLessThanOrEqual(spineTopY + 1e-4);
    }

    bridge.dispose();
  });

  it('R8 deck relief: separates weathered limestone relief/fissures from general darkening while holding deck value, roughness, env response, and ledges unchanged', () => {
    const bridge = buildBridgeUnit({ seed: 1, tier: 'film' });
    bridge.group.updateMatrixWorld(true);

    const refAtlas = createBridgeTextureAtlas(1, 'film');
    const refEnv = createBridgeEnvMap();
    const refMats = createBridgeMaterials(refAtlas, refEnv);
    const ledgesMat = refMats.ledgeStone;
    const deckMat = bridge.breakableDeck.planks[0].material as THREE.MeshStandardMaterial;

    // Dedicated deckPaving texture leaves ledgeStone's atlas.bridgeDeck untouched
    expect(deckMat.map).toBeDefined();
    expect(ledgesMat.map).toBeDefined();
    expect(deckMat.map).not.toBe(ledgesMat.map);

    // Installed deck value, roughness, and environment response held unchanged
    expect(deckMat.color.getHex()).toBe(0xd0c8ba);
    expect(deckMat.roughness).toBeCloseTo(0.86, 4);
    expect(deckMat.bumpScale).toBeCloseTo(0.15, 4);

    bridge.setFiresLit(BRIDGE_FIRES.map(() => false), 0);
    bridge.update(1.0);
    expect(deckMat.envMapIntensity).toBe(0);
    bridge.setFiresLit(BRIDGE_FIRES.map(() => true), 1);
    bridge.update(2.0);
    expect(deckMat.envMapIntensity).toBeGreaterThan(0.24);
    expect(deckMat.envMapIntensity).toBeLessThanOrEqual(0.36);

    // Mean albedo brightness matched within +/-4% of atlas.bridgeDeck, while height variance is strictly higher
    const deckImg = deckMat.map!.image as { data: Uint8Array };
    const ledgeImg = ledgesMat.map!.image as { data: Uint8Array };
    const meanLum = (data: Uint8Array): number => {
      let sum = 0;
      const px = data.length / 4;
      for (let i = 0; i < data.length; i += 4) {
        sum += 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
      }
      return sum / px;
    };
    const ratio = meanLum(deckImg.data) / meanLum(ledgeImg.data);
    expect(ratio).toBeGreaterThan(0.96);
    expect(ratio).toBeLessThan(1.06);

    // Effective local relief strength (bumpScale * mean adjacent texel height delta) is strictly stronger
    const meanLocalGrad = (data: Uint8Array, size: number): number => {
      let sum = 0;
      let n = 0;
      for (let y = 0; y < size - 1; y++) {
        for (let x = 0; x < size - 1; x++) {
          const idx = (y * size + x) * 4;
          const v = data[idx];
          sum += Math.abs(data[idx + 4] - v) + Math.abs(data[idx + size * 4] - v);
          n += 2;
        }
      }
      return sum / n;
    };
    const deckBumpImg = deckMat.bumpMap!.image as { data: Uint8Array; width: number };
    const ledgeBumpImg = ledgesMat.bumpMap!.image as { data: Uint8Array; width: number };
    const deckRelief = deckMat.bumpScale * meanLocalGrad(deckBumpImg.data, deckBumpImg.width);
    const ledgeRelief = ledgesMat.bumpScale * meanLocalGrad(ledgeBumpImg.data, ledgeBumpImg.width);
    expect(deckRelief).toBeGreaterThan(ledgeRelief * 2.0);

    refMats.dispose();
    refAtlas.dispose();
    refEnv.dispose();
    bridge.dispose();
  });

  it('Ruling 538jb B1: keeps cobweb.opacity at 0 while cobweb.map is null so untextured quads never show', () => {
    const bridge = buildBridgeUnit({ seed: 1, tier: 'rough' });
    const cobwebMesh = bridge.meshes.find((m) => m.name === 'bridge_cobwebs')!;
    const cobwebMat = cobwebMesh.material as THREE.MeshBasicMaterial;
    expect(cobwebMat.map).toBeNull();
    expect(cobwebMat.opacity).toBe(0);

    // Lighting up fires while untextured must keep opacity at 0
    bridge.setFiresLit(BRIDGE_FIRES.map(() => true), 1);
    bridge.update(1.5);
    expect(cobwebMat.opacity).toBe(0);

    bridge.dispose();
  });

  it('Ruling 538jb B2: keeps bridge_far_door_gilded flush with the 1.2 x 2.2 m doorway opening and splits inward reveal triangles into group 1', () => {
    const bridge = buildBridgeUnit({ seed: 1, tier: 'rough' });
    const gilded = bridge.meshes.find((m) => m.name === 'bridge_far_door_gilded')!;
    const pos = gilded.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      if (z <= -64.8 && z >= -65.05 && y < -1.3001) {
        expect(Math.abs(x)).toBeGreaterThanOrEqual(0.5999);
      }
      if (z <= -64.8 && z >= -65.05 && Math.abs(x) < 0.5999) {
        expect(y).toBeGreaterThanOrEqual(-1.3001);
      }
    }
    bridge.dispose();

    // Verify flushFarDoorGildedReveal clamps an overhanging inner jamb box to |x| >= 0.60 and splits its inward face into group 1
    const overhang = new THREE.BoxGeometry(0.14, 2.5, 0.14);
    overhang.translate(-0.66, -2.25, -64.91);
    const split = flushFarDoorGildedReveal(overhang);
    expect(split).toBe(true);
    expect(overhang.groups.length).toBe(2);
    expect(overhang.groups[1].materialIndex).toBe(1);
    const oPos = overhang.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < oPos.count; i++) {
      expect(oPos.getX(i)).toBeLessThanOrEqual(-0.5999);
    }
    overhang.dispose();
  });
});
