import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { buildEscapeUnit } from './index';
import { applyEscapeHeroAsset, ESCAPE_HERO_SPECS, type EscapeHeroTargets } from './heroLoader';
import { ESCAPE_SAND_CONES } from './spec';
import { shapeGalleryDrifts } from './galleryDrifts';
import { setEscapeSandGrowth } from './sandGrowth';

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
  it('changes three indoor shoulders but retains every rim and every exterior vertex and normal in both growth poses', async () => {
    const bytes = Uint8Array.from(readFileSync('public/assets/escape/sand_mounds.glb'));
    const raw = ((await new GLTFLoader().parseAsync(bytes.buffer, '')).scene.getObjectByProperty('isMesh', true) as THREE.Mesh).geometry;
    const a = new THREE.Mesh(raw.clone()), b = new THREE.Mesh(raw.clone());
    shapeGalleryDrifts(b.geometry);
    const v = (attr: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, i: number) =>
      [attr.getX(i), attr.getY(i), attr.getZ(i)];
    const src = a.geometry.getAttribute('position'), dst = b.geometry.getAttribute('position');
    const flag = b.geometry.getAttribute('galleryDrift');
    const exterior: number[] = [], piles = ESCAPE_SAND_CONES.map(() => ({ vertices: 0, changed: 0, rim: 0 }));
    for (let i = 0; i < src.count; i++) {
      const p = v(src, i), q = v(dst, i);
      if (p[2] > 0) { exterior.push(i); expect(flag.getX(i)).toBe(0); continue; }
      const k = ESCAPE_SAND_CONES.findIndex(c => Math.abs(c.centre[2] - p[2]) < 1.8);
      expect(k).toBeGreaterThanOrEqual(0);
      expect(flag.getX(i)).toBe(1); piles[k].vertices++;
      if (Math.abs(p[1]-floor) < 1e-6) { expect(q).toEqual(p); piles[k].rim++; }
      else if (q.some((x, j) => Math.abs(x-p[j]) > 1e-5)) piles[k].changed++;
    }
    expect(exterior).toHaveLength(209);
    for (const p of piles) {
      expect(p.vertices).toBe(155); expect(p.changed).toBeGreaterThan(75); expect(p.rim).toBeGreaterThan(12);
    }
    setEscapeSandGrowth(a, .35); setEscapeSandGrowth(b, .35);
    for (const attr of ['position','normal'] as const) {
      for (const i of exterior) {
        expect(v(a.geometry.getAttribute(attr), i)).toEqual(v(b.geometry.getAttribute(attr), i));
        for (const end of [0, 1])
          expect(v(a.geometry.morphAttributes[attr][end], i)).toEqual(v(b.geometry.morphAttributes[attr][end], i));
      }
    }
  });

  it('keeps a broad, high crown and a thin feathered skirt on all three piles in both growth poses', async () => {
    const bytes = Uint8Array.from(readFileSync('public/assets/escape/sand_mounds.glb'));
    const mesh = (await new GLTFLoader().parseAsync(bytes.buffer, '')).scene.getObjectByProperty('isMesh', true) as THREE.Mesh;
    const g = mesh.geometry, src = g.getAttribute('position').clone();
    shapeGalleryDrifts(g); setEscapeSandGrowth(mesh, 0);
    const depth = g.getAttribute('galleryDepth');
    for (const cone of ESCAPE_SAND_CONES) {
      const ids = Array.from({ length: src.count }, (_, i) => i).filter(i => Math.abs(src.getZ(i)-cone.centre[2]) < 1.8);
      const top = Math.max(...ids.map(i => src.getY(i)-floor));
      const thickness = (i: number) => (src.getY(i)-floor)/top;
      const rim = ids.filter(i => thickness(i) === 0);
      const toe = ids.filter(i => thickness(i) > 0 && thickness(i) < .10);
      const crown = ids.filter(i => thickness(i) > .78 && thickness(i) < .87);
      expect([rim.length, toe.length, crown.length]).toEqual([22, 22, 22]);
      for (const i of ids) expect(depth.getX(i)).toBeCloseTo(thickness(i), 6);
      for (const pose of [g.getAttribute('position'), ...g.morphAttributes.position]) {
        const height = Math.max(...ids.map(i => pose.getY(i)-floor));
        const span = (ring: number[]) => Math.max(...ring.map(i => pose.getX(i))) - Math.min(...ring.map(i => pose.getX(i)));
        expect(span(crown)/span(rim)).toBeGreaterThan(.21);
        expect(Math.min(...crown.map(i => (pose.getY(i)-floor)/height))).toBeGreaterThan(.95);
        expect(Math.max(...toe.map(i => (pose.getY(i)-floor)/height))).toBeLessThan(.012);
        for (const i of rim) expect(pose.getY(i)).toBe(floor);
      }
    }
    mesh.geometry.dispose();
  });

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
