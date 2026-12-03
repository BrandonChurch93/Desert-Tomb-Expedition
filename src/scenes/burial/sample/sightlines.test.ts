// Unit tests for the four Phase 3 Review stop 1 sightline sample builders:
//   - src/scenes/burial/sample/index.ts   (Area 8: burial)
//   - src/scenes/keyroom/sample/index.ts  (Area 6: keyroom)
//   - src/scenes/bridge/sample/index.ts   (Area 5: bridge)
//   - src/scenes/pillars/sample/index.ts  (Area 4: pillars)
// Verifies determinism, zero userData.standin meshes, finite bounding boxes matching
// world/layout.json area bounds, and triangle/draw-call budgets.

import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { LAYOUT_AREAS, type LayoutArea } from '../../colliders';
import { buildBurialSample } from './index';
import { buildKeyroomSample } from '../../keyroom/sample';
import { buildBridgeSample } from '../../bridge/sample';
import { buildPillarsSample } from '../../pillars/sample';

interface GenericSampleResult {
  unit: string;
  areaId: string;
  group: THREE.Group;
  meshes: THREE.Mesh[];
  replacedSolidNames: string[];
  triangles: number;
  drawCalls: number;
  dispose: () => void;
}

const BUILDERS: Array<{
  name: string;
  unit: string;
  areaId: string;
  build: (seed?: number) => GenericSampleResult;
  maxTriangles: number;
  maxDrawCalls: number;
}> = [
  {
    name: 'buildBurialSample',
    unit: 'burial',
    areaId: '8',
    build: buildBurialSample,
    maxTriangles: 5000,
    maxDrawCalls: 30,
  },
  {
    name: 'buildKeyroomSample',
    unit: 'keyroom',
    areaId: '6',
    build: buildKeyroomSample,
    maxTriangles: 3000,
    maxDrawCalls: 25,
  },
  {
    name: 'buildBridgeSample',
    unit: 'bridge',
    areaId: '5',
    build: buildBridgeSample,
    maxTriangles: 3000,
    maxDrawCalls: 25,
  },
  {
    name: 'buildPillarsSample',
    unit: 'pillars',
    areaId: '4',
    build: buildPillarsSample,
    maxTriangles: 3000,
    maxDrawCalls: 20,
  },
];

function getArea(unit: string): LayoutArea {
  const area = LAYOUT_AREAS.find((a) => a.unit === unit);
  if (!area) throw new Error(`Area "${unit}" not found in world/layout.json`);
  return area;
}

/** Computes the union bounding box of all solids declared for an area in world/layout.json. */
function layoutSolidsUnionBox(area: LayoutArea): THREE.Box3 {
  const box = new THREE.Box3();
  for (const s of area.solids) {
    const hx = s.size[0] / 2;
    const hy = s.size[1] / 2;
    const hz = s.size[2] / 2;
    box.expandByPoint(new THREE.Vector3(s.centre[0] - hx, s.centre[1] - hy, s.centre[2] - hz));
    box.expandByPoint(new THREE.Vector3(s.centre[0] + hx, s.centre[1] + hy, s.centre[2] + hz));
  }
  return box;
}

/** Deterministic FNV-1a fingerprint of all mesh geometry transforms and procedural DataTexture bytes. */
function fingerprintSample(result: GenericSampleResult): {
  meshSignature: string;
  textureHash: number;
} {
  const parts: string[] = [];
  let texHash = 0x811c9dc5;
  const seenTex = new Set<THREE.Texture>();

  result.group.updateMatrixWorld(true);
  result.group.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const pos = obj.geometry.getAttribute('position');
    const b = new THREE.Box3().setFromObject(obj);
    parts.push(
      `${obj.name}|v=${pos?.count ?? 0}|p=${obj.position.toArray().map((n) => n.toFixed(4)).join(',')}|` +
        `r=${obj.rotation.toArray().slice(0, 3).map((n) => Number(n).toFixed(4)).join(',')}|` +
        `min=${b.min.toArray().map((n) => n.toFixed(4)).join(',')}|` +
        `max=${b.max.toArray().map((n) => n.toFixed(4)).join(',')}`,
    );

    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const m of mats) {
      if (!(m instanceof THREE.MeshStandardMaterial)) continue;
      for (const tex of [m.map, m.bumpMap, m.roughnessMap]) {
        if (!tex || seenTex.has(tex)) continue;
        seenTex.add(tex);
        const data = (tex as THREE.DataTexture).image?.data as Uint8Array | undefined;
        if (data) {
          // Sample every 13th byte deterministically for a fast, collision-resistant fingerprint
          for (let i = 0; i < data.length; i += 13) {
            texHash ^= data[i];
            texHash = Math.imul(texHash, 0x01000193);
          }
        }
      }
    }
  });

  return {
    meshSignature: parts.join('\n'),
    textureHash: texHash >>> 0,
  };
}

describe('Phase 3 Review stop 1 sightline samples', () => {
  for (const spec of BUILDERS) {
    describe(`${spec.name} (Area ${spec.areaId} · ${spec.unit})`, () => {
      it('is deterministic for the same seed and varies procedural textures across seeds', () => {
        const a = spec.build(42);
        const b = spec.build(42);
        const c = spec.build(99);

        expect(a.unit).toBe(spec.unit);
        expect(a.areaId).toBe(spec.areaId);
        expect(a.meshes.length).toBeGreaterThan(0);
        expect(a.meshes.length).toBe(b.meshes.length);
        expect(a.triangles).toBe(b.triangles);
        expect(a.drawCalls).toBe(b.drawCalls);

        const fpA = fingerprintSample(a);
        const fpB = fingerprintSample(b);
        const fpC = fingerprintSample(c);

        expect(fpA.meshSignature).toBe(fpB.meshSignature);
        expect(fpA.textureHash).toBe(fpB.textureHash);
        expect(fpA.textureHash).not.toBe(fpC.textureHash);

        a.dispose();
        b.dispose();
        c.dispose();
      });

      it('marks zero meshes as userData.standin', () => {
        const sample = spec.build(1);
        let meshCount = 0;
        sample.group.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            meshCount++;
            expect(obj.userData.standin).toBe(false);
            expect(obj.userData.unit).toBe(spec.unit);
            expect(obj.userData.areaId).toBe(spec.areaId);
          }
        });
        expect(meshCount).toBe(sample.meshes.length);
        expect(meshCount).toBeGreaterThan(0);
        sample.dispose();
      });

      it('produces finite bounding boxes matching world/layout.json area bounds', () => {
        const area = getArea(spec.unit);
        const sample = spec.build(1);
        sample.group.updateMatrixWorld(true);

        const sampleBox = new THREE.Box3().setFromObject(sample.group);
        expect(sampleBox.isEmpty()).toBe(false);
        for (const v of [...sampleBox.min.toArray(), ...sampleBox.max.toArray()]) {
          expect(Number.isFinite(v)).toBe(true);
        }

        // Must overlap the interior area bounds from world/layout.json
        const areaBoundsBox = new THREE.Box3(
          new THREE.Vector3(...area.bounds.min),
          new THREE.Vector3(...area.bounds.max),
        );
        expect(sampleBox.intersectsBox(areaBoundsBox)).toBe(true);

        // Must stay within the union of the area's world/layout.json solids (allowing <= 0.15 m for relief/molding)
        const solidsBox = layoutSolidsUnionBox(area).expandByScalar(0.15);
        expect(sampleBox.min.x).toBeGreaterThanOrEqual(solidsBox.min.x);
        expect(sampleBox.min.y).toBeGreaterThanOrEqual(solidsBox.min.y);
        expect(sampleBox.min.z).toBeGreaterThanOrEqual(solidsBox.min.z);
        expect(sampleBox.max.x).toBeLessThanOrEqual(solidsBox.max.x);
        expect(sampleBox.max.y).toBeLessThanOrEqual(solidsBox.max.y);
        expect(sampleBox.max.z).toBeLessThanOrEqual(solidsBox.max.z);

        // Every replacedSolidName must exist in world/layout.json for this area
        const solidNames = new Set(area.solids.map((s) => s.name));
        expect(sample.replacedSolidNames.length).toBeGreaterThan(0);
        for (const name of sample.replacedSolidNames) {
          expect(solidNames.has(name)).toBe(true);
        }

        sample.dispose();
      });

      it('stays within triangle and draw-call budgets', () => {
        const sample = spec.build(1);
        expect(sample.triangles).toBeGreaterThan(0);
        expect(sample.triangles).toBeLessThanOrEqual(spec.maxTriangles);
        expect(sample.drawCalls).toBeGreaterThan(0);
        expect(sample.drawCalls).toBeLessThanOrEqual(spec.maxDrawCalls);
        sample.dispose();
      });
    });
  }

  it('keeps combined triangle and draw-call totals well inside rough-tier budgets', () => {
    const built = BUILDERS.map((b) => b.build(1));
    const totalTriangles = built.reduce((sum, r) => sum + r.triangles, 0);
    const totalDrawCalls = built.reduce((sum, r) => sum + r.drawCalls, 0);

    // Combined sightlines should use a small fraction of the 200,000 rough-tier triangle budget
    expect(totalTriangles).toBeGreaterThan(500);
    expect(totalTriangles).toBeLessThanOrEqual(15000);
    expect(totalDrawCalls).toBeLessThanOrEqual(100);

    for (const r of built) r.dispose();
  });
});
