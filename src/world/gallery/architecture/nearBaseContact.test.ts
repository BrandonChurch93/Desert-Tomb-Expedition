import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  BAY1_SAND_TONGUE_SPECS,
  buildDeformedBay1SandGeometry,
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
    expect(rightSpecs.length).toBe(3);
    // Asymmetric placement along z and x (not mirrored left vs right)
    expect(leftSpecs.map((s) => s.anchorZ)).not.toEqual(rightSpecs.map((s) => s.anchorZ));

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

    // Right 1 has turnYDeg = 180: verify visible world-space aisle (x=2.65) and front (z=-74.80) faces
    // get worn-stone displacement after 180-deg Y rotation, while wall face (x=4.25) stays untouched.
    const mergedR1 = buildMergedAllPlinthsGeometry(
      box,
      [{ id: 'Plinth, right 1', part: 'plinth', position: [3.45, -3.15, -75.4], turnYDeg: 180, lightmapRect: [0, 0, 1, 1] }],
      sampler,
      'rough',
    );
    const rPos = mergedR1.getAttribute('position');
    let rAisleWear = 0;
    let rWallWear = 0;
    for (let i = 0; i < rPos.count; i++) {
      const wx = rPos.getX(i);
      const wy = rPos.getY(i);
      if (wy < -3.20 && wx < 2.75) rAisleWear = Math.max(rAisleWear, Math.max(0, wx - 2.65));
      if (wy < -3.20 && wx > 4.15) rWallWear = Math.max(rWallWear, Math.max(0, 4.25 - wx));
    }
    expect(rAisleWear).toBeGreaterThan(0.008);
    expect(rWallWear).toBeLessThan(1e-4);
    mergedR1.dispose();
  });

  it('builds lean rough-tier merged plinth and sand geometries with far fewer triangles than film', () => {
    const sandBase = makeFlatSandPlane(-3.42);
    const sampler = createSandSurfaceSampler(sandBase, [0, 0, 0]);
    const box = new THREE.BoxGeometry(1.6, 0.7, 1.2);
    box.setAttribute('uv1', box.getAttribute('uv').clone());

    const filmTongues = buildNearBaseSandTonguesGeometry(sampler, [0, 0, 0], undefined, 1.0, 'film');
    const roughTongues = buildNearBaseSandTonguesGeometry(sampler, [0, 0, 0], undefined, 1.0, 'rough');
    const cheapTongues = buildNearBaseSandTonguesGeometry(sampler, [0, 0, 0], undefined, 1.0, 'too_cheap');

    const triCount = (g: THREE.BufferGeometry) =>
      (g.getIndex()?.count ?? g.getAttribute('position').count) / 3;

    expect(triCount(roughTongues)).toBeLessThan(triCount(filmTongues) * 0.25);
    expect(triCount(cheapTongues)).toBeLessThan(triCount(roughTongues) * 0.25);

    const mergedSand = mergeSandWithNearTonguesGeometry(sandBase, roughTongues);
    expect(triCount(mergedSand)).toBe(triCount(sandBase) + triCount(roughTongues));

    const mergedPlinths = buildMergedAllPlinthsGeometry(
      box,
      [
        { id: 'Plinth, left 1', part: 'plinth', position: [-3.45, -3.15, -75.4], turnYDeg: 0, lightmapRect: [0, 0, 1, 1] },
        { id: 'Plinth, left 2', part: 'plinth', position: [-3.45, -3.15, -78.9], turnYDeg: 0, lightmapRect: [0, 0, 1, 1] },
      ],
      sampler,
      'rough',
    );
    expect(mergedPlinths.getAttribute('aLmRect').itemSize).toBe(4);
    expect(mergedPlinths.getAttribute('aUvOff').itemSize).toBe(2);
    expect(triCount(mergedPlinths)).toBeGreaterThan(triCount(box) * 2);

    filmTongues.dispose();
    roughTongues.dispose();
    cheapTongues.dispose();
    mergedSand.dispose();
    mergedPlinths.dispose();
    box.dispose();
    sandBase.dispose();
  });

  it('deforms sand.glb in-place only inside Bay 1 while keeping Bays 2-8 and the flagstone lip untouched', () => {
    const geom = new THREE.BufferGeometry();
    const sandOffset: [number, number, number] = [0, -3.5, -87.35];
    const verts = new Float32Array([
      2.583, 0.0383, -74.61 - sandOffset[2], // Right 1 corner trough -> should lift
      1.85,  0.015,  -74.61 - sandOffset[2], // Flagstone lip -> must stay 0 delta
      2.65,  0.18,   -80.50 - sandOffset[2], // Bay 2 far control -> must stay 0 delta
    ]);
    geom.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    geom.setIndex([0, 1, 2]);
    const deformed = buildDeformedBay1SandGeometry(geom, sandOffset, 1.0);
    const pos = deformed.getAttribute('position');
    expect(pos.getY(0)).toBeGreaterThan(0.0383 + 0.08);
    expect(Math.abs(pos.getY(1) - 0.015)).toBeLessThan(1e-6);
    expect(Math.abs(pos.getY(2) - 0.18)).toBeLessThan(1e-6);
    deformed.dispose();
    geom.dispose();
  });
});
