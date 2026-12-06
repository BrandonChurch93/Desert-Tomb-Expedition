import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  BAY1_SAND_TONGUE_SPECS,
  buildMergedAllPlinthsGeometry,
  buildNearBaseSandTonguesGeometry,
  buildWornNearPlinthGeometry,
  createSandSurfaceSampler,
  isBay1NearPlinth,
  mergeSandWithNearTonguesGeometry,
} from './nearBaseContact';

function makeFlatSandPlane(y = -3.3): THREE.BufferGeometry {
  const geom = new THREE.PlaneGeometry(10, 10, 4, 4);
  geom.rotateX(-Math.PI / 2);
  geom.translate(0, y + 3.5, 12.0); // sandOffset is [0, -3.5, -87.35], so z=12 -> world z=-75.35
  const uv = geom.getAttribute('uv');
  geom.setAttribute('uv1', uv.clone());
  return geom;
}

describe('nearBaseContact (R56B Bay 1 windward sand tongues + worn stone edges)', () => {
  it('targets strictly the Bay 1 plinth pair and leaves Bays 2-8 untouched', () => {
    expect(
      isBay1NearPlinth({
        id: 'Plinth, left 1',
        part: 'plinth',
        position: [-3.45, -3.15, -75.4],
        lightmapRect: [0, 0, 1, 1],
      }),
    ).toBe(true);
    expect(
      isBay1NearPlinth({
        id: 'Plinth, right 1',
        part: 'plinth',
        position: [3.45, -3.15, -75.4],
        lightmapRect: [0, 0, 1, 1],
      }),
    ).toBe(true);
    expect(
      isBay1NearPlinth({
        id: 'Plinth, left 2',
        part: 'plinth',
        position: [-3.45, -3.15, -78.9],
        lightmapRect: [0, 0, 1, 1],
      }),
    ).toBe(false);
    expect(
      isBay1NearPlinth({
        id: 'Plinth, left 3',
        part: 'plinth_broken',
        position: [-3.45, -3.15, -82.4],
        lightmapRect: [0, 0, 1, 1],
      }),
    ).toBe(false);
  });

  it('builds asymmetric windward sand tongues with upward (+Y) normals and deterministic output', () => {
    const sandOffset: readonly [number, number, number] = [0, -3.5, -87.35];
    const sampler = createSandSurfaceSampler(makeFlatSandPlane(-3.32), sandOffset);

    const leftSpecs = BAY1_SAND_TONGUE_SPECS.filter((s) => s.anchorX < 0);
    const rightSpecs = BAY1_SAND_TONGUE_SPECS.filter((s) => s.anchorX > 0);
    expect(leftSpecs.length).toBe(3);
    expect(rightSpecs.length).toBe(2); // genuinely asymmetric left vs right

    const g1 = buildNearBaseSandTonguesGeometry(sampler, sandOffset);
    const g2 = buildNearBaseSandTonguesGeometry(sampler, sandOffset);
    expect(g1.getAttribute('position').array).toEqual(g2.getAttribute('position').array);

    const norm = g1.getAttribute('normal');
    let avgNy = 0;
    for (let i = 0; i < norm.count; i++) avgNy += norm.getY(i);
    avgNy /= norm.count;
    // All sand-tongue normals must point upward (+Y) so FrontSide lit rendering never back-face culls them
    expect(avgNy).toBeGreaterThan(0.8);
  });

  it('wears only the lower contact band of Bay 1 plinths while keeping the top face exact for king seating', () => {
    const sandOffset: readonly [number, number, number] = [0, -3.5, -87.35];
    const sampler = createSandSurfaceSampler(makeFlatSandPlane(-3.3), sandOffset);
    const box = new THREE.BoxGeometry(1.6, 0.7, 1.2);
    box.setAttribute('uv1', box.getAttribute('uv').clone());

    const wornL = buildWornNearPlinthGeometry(box, [-3.45, -3.15, -75.4], 'left', sampler);
    const pos = wornL.getAttribute('position');
    let maxTopDeviation = 0;
    let maxLowerWear = 0;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      if (y > 0.34) {
        maxTopDeviation = Math.max(maxTopDeviation, Math.abs(y - 0.35));
      }
      if (y < -0.05 && Math.abs(z - 0.6) < 0.08) {
        maxLowerWear = Math.max(maxLowerWear, Math.max(0, 0.6 - z));
      }
      if (y < -0.05 && Math.abs(x - 0.8) < 0.08) {
        maxLowerWear = Math.max(maxLowerWear, Math.max(0, 0.8 - x));
      }
    }
    expect(maxTopDeviation).toBeLessThan(1e-5);
    expect(maxLowerWear).toBeGreaterThan(0.01);
    expect(maxLowerWear).toBeLessThan(0.06);
  });
});
