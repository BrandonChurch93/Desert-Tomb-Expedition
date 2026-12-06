import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { buildEscapeUnit } from './index';
import { applyEscapeHeroAsset, ESCAPE_HERO_SPECS, type EscapeHeroTargets } from './heroLoader';
import { ESCAPE_SAND_CONES } from './spec';

const floor = -3.5;
const progressSamples = [0, 0.35, 0.55, 0.8, 1, 0.55];

async function mountedSand(hero: boolean, tier: 'rough' | 'film') {
  const unit = buildEscapeUnit({ seed: 1, tier, initialProgress: 0.55 });
  const byName = (name: string) => unit.group.getObjectByName(name) as THREE.Mesh;
  const mesh = byName('escape_sand_cones');
  if (hero) {
    const bytes = Uint8Array.from(readFileSync('public/assets/escape/sand_mounds.glb'));
    const scene = (await new GLTFLoader().parseAsync(bytes.buffer, '')).scene;
    const native = scene.getObjectByProperty('isMesh', true) as THREE.Mesh;
    const targets: EscapeHeroTargets = {
      group: unit.group, sandConesMesh: mesh, brokenLintelsMesh: byName('escape_broken_lintels'),
      ceilingChunksMesh: byName('escape_falling_ceiling_chunks') as THREE.InstancedMesh,
      rubbleBlocksMesh: byName('escape_falling_rubble_blocks') as THREE.InstancedMesh,
      doorwayHeapMesh: unit.doorwayHeapMesh,
    };
    const spec = ESCAPE_HERO_SPECS.find((s) => s.id === 'sand_mounds')!;
    applyEscapeHeroAsset(targets, { spec, geometry: native.geometry,
      material: new THREE.MeshStandardMaterial(), dispose: () => {} });
  }
  return { unit, mesh };
}

describe('escape floor sand: actual triangles under each ceiling stream', () => {
  for (const [label, hero, tier] of [
    ['rough fallback', false, 'rough'], ['film fallback', false, 'film'], ['shipped GLB', true, 'film'],
  ] as const) {
    it(label + ' stays under all three streams while widening and rising above the same floor', async () => {
      const { unit, mesh } = await mountedSand(hero, tier);
      try {
        const vent = new THREE.Raycaster();
        const pos = mesh.geometry.getAttribute('position');
        const world = new THREE.Vector3();
        const down = new THREE.Vector3(0, -1, 0);
        const records: number[][] = [];
        // Check the asynchronous GLB swap at the current escape time, BEFORE another update.
        for (const p of [undefined, ...progressSamples]) {
          if (p !== undefined) unit.setEscapeProgress(p);
          mesh.updateWorldMatrix(true, false);
          const tops: number[] = [];
          for (const cone of ESCAPE_SAND_CONES) {
            const [x, , z] = cone.centre;
            vent.set(new THREE.Vector3(x, 6, z), down);
            const hit = vent.intersectObject(mesh, false)[0];
            expect(hit, label + ': no sand at stream ' + cone.id + ', progress ' + p).toBeDefined();
            expect(hit.point.y).toBeGreaterThan(floor + 0.02);
            let bottom = Infinity, minX = Infinity, maxX = -Infinity;
            for (let i = 0; i < pos.count; i++) {
              if (Math.abs(pos.getZ(i) - z) > 1.8) continue;
              mesh.getVertexPosition(i, world).applyMatrix4(mesh.matrixWorld);
              bottom = Math.min(bottom, world.y);
              minX = Math.min(minX, world.x); maxX = Math.max(maxX, world.x);
            }
            expect(bottom).toBeCloseTo(floor, 4);
            tops.push(hit.point.y, maxX - minX);
          }
          if (hero) {
            let exteriorBase = Infinity;
            for (let i = 0; i < pos.count; i++) {
              if (pos.getZ(i) < 0) continue;
              mesh.getVertexPosition(i, world).applyMatrix4(mesh.matrixWorld);
              exteriorBase = Math.min(exteriorBase, world.y);
            }
            expect(exteriorBase).toBeCloseTo(-0.82, 4);
          }
          records.push(tops);
        }
        for (let i = 0; i < 6; i++) {
          for (let step = 2; step <= 5; step++) {
            expect(records[step][i]).toBeGreaterThan(records[step - 1][i]);
          }
          expect(records[0][i]).toBeCloseTo(records[3][i], 5);
          expect(records[6][i]).toBeCloseTo(records[3][i], 5);
        }
      } finally { unit.dispose(); }
    });
  }

  it('all shipped gallery peaks protrude above the actual moving sheet of sand', async () => {
    const { unit, mesh } = await mountedSand(true, 'film');
    try {
      const down = new THREE.Vector3(0, -1, 0), ray = new THREE.Raycaster();
      for (const p of [0.35, 0.55, 0.8, 1]) {
        unit.setEscapeProgress(p);
        for (const t of [0, 2.4, 5]) {
          unit.update(t);
          unit.group.updateMatrixWorld(true);
          for (const cone of ESCAPE_SAND_CONES) {
            ray.set(new THREE.Vector3(cone.centre[0], 6, cone.centre[2]), down);
            const summit = ray.intersectObject(mesh, false)[0];
            const sheet = ray.intersectObject(unit.sandFloodInteriorMesh, false)[0];
            expect(summit).toBeDefined(); expect(sheet).toBeDefined();
            expect(summit.point.y - sheet.point.y,
              `sand above flood at ${cone.id} p=${p} t=${t}`).toBeGreaterThan(0.05);
          }
        }
      }
    } finally { unit.dispose(); }
  });
});
