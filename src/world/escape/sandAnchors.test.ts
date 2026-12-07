import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { buildEscapeUnit } from './index';
import { applyEscapeHeroAsset, ESCAPE_HERO_SPECS, type EscapeHeroTargets } from './heroLoader';
import { ESCAPE_SAND_CONES, ESCAPE_SAND_FLOOD_RANGE } from './spec';
import { shapeGalleryDrifts } from './galleryDrifts';
import { setEscapeSandGrowth } from './sandGrowth';

const floor = -3.5;
const progressSamples = [0, 0.35, 0.55, 0.8, 1, 0.55];

function growthEnds(geometry: THREE.BufferGeometry, key: 'position' | 'normal') {
  const ends = geometry.morphAttributes[key];
  if (!ends || ends.length !== 2) throw new Error(`Expected both sand growth poses for ${key}`);
  return ends;
}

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
      const am = growthEnds(a.geometry, attr), bm = growthEnds(b.geometry, attr);
      for (const i of exterior) {
        expect(v(a.geometry.getAttribute(attr), i)).toEqual(v(b.geometry.getAttribute(attr), i));
        for (const end of [0, 1])
          expect(v(am[end], i)).toEqual(v(bm[end], i));
      }
    }
  });

  it('keeps three distinct crests, a sloping upper ring and the thin grain edge in both growth poses', async () => {
    const bytes = Uint8Array.from(readFileSync('public/assets/escape/sand_mounds.glb'));
    const mesh = (await new GLTFLoader().parseAsync(bytes.buffer, '')).scene.getObjectByProperty('isMesh', true) as THREE.Mesh;
    const g = mesh.geometry, control = new THREE.Mesh(g.clone());
    setEscapeSandGrowth(control, 0);
    const originals = [control.geometry.getAttribute('position'), ...growthEnds(control.geometry, 'position')];
    const src = originals[0];
    shapeGalleryDrifts(g); setEscapeSandGrowth(mesh, 0);
    const depth = g.getAttribute('galleryDepth');
    const poses = [g.getAttribute('position'), ...growthEnds(g, 'position')];
    const aspect: number[][] = poses.map(() => []);
    const rise: number[][] = poses.map(() => []);
    const relativeToOriginal: number[][] = poses.map(() => []);
    for (const cone of ESCAPE_SAND_CONES) {
      const ids = Array.from({ length: src.count }, (_, i) => i).filter(i => Math.abs(src.getZ(i)-cone.centre[2]) < 1.8);
      const top = Math.max(...ids.map(i => src.getY(i)-floor));
      const thickness = (i: number) => (src.getY(i)-floor)/top;
      const rim = ids.filter(i => thickness(i) === 0);
      const toe = ids.filter(i => thickness(i) > 0 && thickness(i) < .10);
      const crown = ids.filter(i => thickness(i) > .78 && thickness(i) < .87);
      const tips = ids.filter(i => thickness(i) > .99);
      expect(tips).toHaveLength(1);
      expect([rim.length, toe.length, crown.length]).toEqual([22, 22, 22]);
      for (const i of ids) expect(depth.getX(i)).toBeCloseTo(thickness(i), 6);
      const base = poses[0];
      const baseHeight = Math.max(...ids.map(i => base.getY(i)-floor));
      const footHeight = Math.max(...toe.map(i => base.getY(i)-floor));
      // Preserve the 209 physical foot; the tops are deliberately no longer the same height.
      expect(footHeight/top).toBeCloseTo(.0079, 3);
      for (const [j, pose] of poses.entries()) {
        const height = Math.max(...ids.map(i => pose.getY(i)-floor));
        const originalHeight = Math.max(...ids.map(i => originals[j].getY(i)-floor));
        relativeToOriginal[j].push(height / originalHeight);
        // Only the fully grown pose includes a common flood allowance. Subtract
        // that shared rise to compare the underlying three shapes at every pose.
        const sharedRise = j === 2 ? ESCAPE_SAND_FLOOD_RANGE.maxOffsetY : 0;
        rise[j].push((height - sharedRise) / (originalHeight - sharedRise));
        const span = (ring: number[], axis: 'getX'|'getY'|'getZ') =>
          Math.max(...ring.map(i => pose[axis](i))) - Math.min(...ring.map(i => pose[axis](i)));
        aspect[j].push(span(crown,'getX')/span(crown,'getZ'));
        expect(span(crown,'getY')/height).toBeGreaterThan(.04);
        expect(Math.min(...crown.map(i => (pose.getY(i)-floor)/height))).toBeGreaterThan(.7);
        if (cone !== ESCAPE_SAND_CONES[0]) {
          // Use the actual innermost fan ring and its tip. A point or a
          // level disk could both pass an upper-ring aspect test alone.
          const meanY = crown.reduce((sum, i) => sum + pose.getY(i), 0) / crown.length;
          const riseFromRing = (pose.getY(tips[0]) - meanY) / height;
          expect(Math.abs(riseFromRing)).toBeLessThan(.055);
          expect(span(crown,'getX') * span(crown,'getZ') /
            (span(rim,'getX') * span(rim,'getZ'))).toBeGreaterThan(.060);
        }
        expect(Math.max(...toe.map(i => (pose.getY(i)-floor)/height))).toBeCloseTo(footHeight/baseHeight, 5);
        for (const i of rim) expect(pose.getY(i)).toBe(floor);
      }
    }
    for (const [ridge, bank, shelf] of aspect) {
      expect(ridge).toBeGreaterThan(1.8); expect(bank).toBeLessThan(1);
      expect(shelf).toBeGreaterThan(1.1); expect(shelf).toBeLessThan(1.6);
    }
    for (const [ridge, bank, shelf] of rise) {
      expect(bank-ridge).toBeGreaterThan(.18);
      expect(ridge-shelf).toBeGreaterThan(.07);
    }
    for (const values of relativeToOriginal) {
      const ordered = [...values].sort((a,b) => a-b);
      expect(Math.min(ordered[1]-ordered[0], ordered[2]-ordered[1])).toBeGreaterThan(.015);
    }
    control.geometry.dispose(); mesh.geometry.dispose();
  });

  it('rounds the first ridge into its original peak without a spike or a level crown in any pose', async () => {
    const { unit, mesh } = await mountedSand(true, 'film');
    try {
      const g = mesh.geometry, p = g.getAttribute('position'), depth = g.getAttribute('galleryDepth');
      const ids = Array.from({ length: p.count }, (_, i) => i)
        .filter(i => Math.abs(p.getZ(i) - ESCAPE_SAND_CONES[0].centre[2]) < 1.8);
      const ring = ids.filter(i => depth.getX(i) > .78 && depth.getX(i) < .87);
      const tips = ids.filter(i => depth.getX(i) > .99);
      expect([ring.length, tips.length]).toEqual([22, 1]);
      expect(p.getY(tips[0]) - floor).toBeCloseTo(.4896, 5);
      for (const pose of [p, ...growthEnds(g, 'position')]) {
        const top = pose.getY(tips[0]), height = top - floor;
        expect(Math.max(...ids.map(i => pose.getY(i)))).toBe(top);
        const gaps = ring.map(i => (top - pose.getY(i)) / height);
        // A point has too large a drop; a flattened fan lacks a windward/lee difference.
        expect(Math.max(...gaps)).toBeLessThan(.10);
        expect(Math.min(...gaps)).toBeGreaterThan(.012);
        expect(Math.max(...gaps) - Math.min(...gaps)).toBeGreaterThan(.045);
      }
    } finally { unit.dispose(); }
  });

  it('tapers the low shelf through its shoulder without moving the grain foot in either morph', async () => {
    const { unit, mesh } = await mountedSand(true, 'film');
    try {
      const g = mesh.geometry, depth = g.getAttribute('galleryDepth'), mask = g.getAttribute('galleryDrift');
      const p = g.getAttribute('position'), all = Array.from({length: p.count}, (_, i) => i);
      const foot = all.filter(i => mask.getX(i) === 1 && depth.getX(i) <= .22);
      const shelf = all.filter(i => Math.abs(p.getZ(i) - ESCAPE_SAND_CONES[2].centre[2]) < 1.8);
      const ring = (lo: number, hi: number) => shelf.filter(i => depth.getX(i) > lo && depth.getX(i) < hi);
      const shoulder = ring(.45,.51), crown = ring(.78,.87);
      expect([foot.length, shoulder.length, crown.length]).toEqual([198, 22, 22]);
      // XYZ little-endian float32 triples for every protected vertex in source
      // order, captured on the shipped 211 mesh, not generated by this test.
      const pinnedFoot = [
        'b85dd81350deb5eec7ba34bb705984d56fd2e515482532e406dab617399c6318',
        '1b4cfbfe7bed435765d905403d2dac479351bc8b8d4148f10c96aaed0e59371d',
        '37782aadf7873bde50146dc32648d36a8c384a7ab30377a4b928fd0c4682df1b',
      ];
      for (const [index, pose] of [p, ...growthEnds(g, 'position')].entries()) {
        const bytes = Buffer.alloc(foot.length * 12);
        foot.forEach((i,j) => [pose.getX(i),pose.getY(i),pose.getZ(i)]
          .forEach((x,k) => bytes.writeFloatLE(x, 12*j+4*k)));
        expect(createHash('sha256').update(bytes).digest('hex')).toBe(pinnedFoot[index]);
        const span = (ids: number[], axis: 'getX'|'getY'|'getZ') =>
          Math.max(...ids.map(i => pose[axis](i))) - Math.min(...ids.map(i => pose[axis](i)));
        const peak = Math.max(...shelf.map(i => pose.getY(i)-floor));
        const shoulderRise = shoulder.reduce((v,i) => v + pose.getY(i)-floor,0)/shoulder.length;
        // A fat cap or a shoulder left high like a stump must fail. Also
        // reject the opposite failures: a needle tip and a level crest.
        for (const axis of ['getX','getZ'] as const) {
          const ratio = span(crown,axis)/span(shoulder,axis);
          expect(ratio).toBeGreaterThan(.36); expect(ratio).toBeLessThan(.50);
        }
        expect(shoulderRise/peak).toBeGreaterThan(.52);
        expect(shoulderRise/peak).toBeLessThan(.66);
        expect(span(crown,'getY')/peak).toBeGreaterThan(.04);
      }
    } finally { unit.dispose(); }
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
      const samples: {id: string; progress: number; timeS: number; sandY: number; floodY: number; clearanceM: number}[] = [];
      // The original three times plus the top of the production wave for seed 1.
      const crestTime = (Math.PI/2 - .31)/1.7;
      for (const p of [0, 0.35, 0.55, 0.8, 1]) {
        unit.setEscapeProgress(p);
        for (const t of [0, 2.4, 5, crestTime]) {
          unit.update(t);
          unit.group.updateMatrixWorld(true);
          for (const cone of ESCAPE_SAND_CONES) {
            ray.set(new THREE.Vector3(cone.centre[0], 6, cone.centre[2]), down);
            const summit = ray.intersectObject(mesh, false)[0];
            const sheet = ray.intersectObject(unit.sandFloodInteriorMesh, false)[0];
            expect(summit).toBeDefined(); expect(sheet).toBeDefined();
            samples.push({id:cone.id, progress:p, timeS:t, sandY:summit.point.y,
              floodY:sheet.point.y, clearanceM:summit.point.y-sheet.point.y});
            expect(summit.point.y - sheet.point.y,
              `sand above flood at ${cone.id} p=${p} t=${t}`).toBeGreaterThan(0.05);
          }
        }
      }
      if (process.env.ESCAPE_SAND_AUDIT === '1') console.info('VENT_SAMPLES ' + JSON.stringify(samples));
    } finally { unit.dispose(); }
  });
});
