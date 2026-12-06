import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { placementMatrix, type ArchPlacement, type ArchPlacementFile } from './loader';

const assets = 'public/assets/gallery/architecture';
const layout: ArchPlacementFile = JSON.parse(readFileSync(join(assets, 'placement.json'), 'utf8'));
const tolerance = 0.001; // metres; test physical seating, not the appearance of the contact shadow
const trial = process.env.DTE_GALLERY_BASE_TRIAL;

async function geometry(file: string) {
  const bytes = Uint8Array.from(readFileSync(file));
  const scene = (await new GLTFLoader().parseAsync(bytes.buffer, '')).scene;
  // The architecture loader instances the first mesh's geometry, not its glTF node transform.
  const mesh = scene.getObjectByProperty('isMesh', true) as THREE.Mesh | undefined;
  if (!mesh) throw new Error('No gallery geometry in ' + file);
  return mesh.geometry as THREE.BufferGeometry;
}

function placed(p: ArchPlacement) {
  // InstancedMesh.setMatrixAt stores the loader's result in a Float32 instance attribute.
  return new THREE.Matrix4().fromArray(Float32Array.from(placementMatrix(p).elements));
}

const vertexKey = (v: THREE.Vector3) =>
  [v.x, v.y, v.z].map(n => Math.round(n * 1e6)).join(':'); // weld UV / normal seams at a micron

// Neither version has a sole face. An upward ray from underneath hits the top.
// Find the entire open rim from triangle incidence, without assuming that it is flat:
// selecting only the lowest vertices would miss a lifted corner.
function rim(g: THREE.BufferGeometry) {
  const pos = g.getAttribute('position'), index = g.getIndex();
  const verts: THREE.Vector3[] = [], ids = new Map<string, number>();
  const welded = Array.from({ length: pos.count }, (_, i) => {
    const point = new THREE.Vector3().fromBufferAttribute(pos, i), key = vertexKey(point);
    let id = ids.get(key);
    if (id === undefined) { id = verts.length; ids.set(key, id); verts.push(point); }
    return id;
  });
  const edges = new Map<string, { a: number; b: number; count: number }>();
  const id = (i: number) => welded[index ? index.getX(i) : i];
  for (let i = 0; i < (index?.count ?? pos.count); i += 3) {
    const a = id(i), b = id(i + 1), c = id(i + 2);
    if (a === b || b === c || a === c) continue;
    for (const [u, v] of [[a, b], [b, c], [c, a]]) {
      const key = u < v ? u + ':' + v : v + ':' + u;
      const e = edges.get(key) ?? { a: u, b: v, count: 0 };
      if (++e.count > 2) throw new Error('Non-manifold plinth edge: ' + key);
      edges.set(key, e);
    }
  }
  const open = [...edges.values()].filter(e => e.count === 1);
  const neighbors = new Map<number, number[]>();
  for (const { a, b } of open) {
    for (const [u, v] of [[a, b], [b, a]]) {
      const adjacent = neighbors.get(u) ?? []; adjacent.push(v); neighbors.set(u, adjacent);
    }
  }
  if (open.length < 3 || [...neighbors.values()].some(n => n.length !== 2))
    throw new Error('Expected the open-bottom plinth to have one continuous rim');
  const visited = new Set<number>(), todo = [open[0].a];
  while (todo.length) {
    const u = todo.pop()!;
    if (!visited.has(u)) { visited.add(u); todo.push(...neighbors.get(u)!); }
  }
  if (visited.size !== neighbors.size) throw new Error('Unexpected second opening in the plinth');
  const ends = [...neighbors.keys()].map(id => verts[id]);
  const mids = open.map(({ a, b }) => verts[a].clone().lerp(verts[b], 0.5));
  return { ends, mids };
}

const floors: THREE.Mesh[] = [];
beforeAll(async () => {
  for (const p of layout.placements.filter(p => p.id === 'Gallery floor')) {
    const floor = new THREE.Mesh(await geometry(join(assets, layout.parts[p.part].glb)));
    floor.applyMatrix4(placed(p)); floor.updateMatrixWorld(true); floors.push(floor);
  }
  expect(floors).toHaveLength(1);
});

function probe(g: THREE.BufferGeometry, matrix: THREE.Matrix4, support = floors) {
  const { ends, mids } = rim(g), ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0);
  const points = [...ends, ...mids].map(v => v.clone().applyMatrix4(matrix));
  const floorBounds = new THREE.Box3();
  for (const f of support) floorBounds.expandByObject(f);
  const startY = Math.max(floorBounds.max.y, ...points.map(p => p.y)) + 1;
  let missing = 0, minGap = Infinity, maxGap = -Infinity;
  for (const p of points) {
    ray.set(new THREE.Vector3(p.x, startY, p.z), down);
    const hit = ray.intersectObjects(support, false)[0];
    if (!hit) { missing++; continue; }
    const gap = p.y - hit.point.y;
    minGap = Math.min(minGap, gap); maxGap = Math.max(maxGap, gap);
  }
  return { edges: mids.length, samples: points.length, missing, minGap, maxGap };
}
const seated = (r: ReturnType<typeof probe>) =>
  r.missing === 0 && r.minGap >= -tolerance && r.maxGap <= tolerance;

for (const [side, short] of [['left', 'l'], ['right', 'r']] as const) {
  const p = layout.placements.find(p => p.id === 'Plinth, ' + side + ' 1')!;
  const shipped = join(assets, layout.parts[p.part].glb);
  const variants = [['installed', shipped]];
  if (trial) variants.push(['film trial', join(trial, 'plinth_near_' + short + '.glb')]);
  for (const [label, file] of variants) describe(label + ' ' + side + ' gallery base', () => {
    let g: THREE.BufferGeometry;
    beforeAll(async () => { g = await geometry(file); });
    it('rests on the placed floor at every rim vertex and edge midpoint', () => {
      const r = probe(g, placed(p));
      if (trial) console.info('PLINTH_CONTACT', label, side, JSON.stringify(r));
      expect(seated(r), JSON.stringify(r)).toBe(true);
    });
    it('detects a lift, a sink, a single raised rim vertex and missing floor', () => {
      const base = placed(p), dy = 0.005;
      const lift = probe(g, base.clone().premultiply(new THREE.Matrix4().makeTranslation(0, dy, 0)));
      const sink = probe(g, base.clone().premultiply(new THREE.Matrix4().makeTranslation(0, -dy, 0)));
      expect(seated(lift)).toBe(false); expect(lift.minGap).toBeGreaterThan(tolerance);
      expect(seated(sink)).toBe(false); expect(sink.maxGap).toBeLessThan(-tolerance);
      const bent = g.clone(), pos = bent.getAttribute('position'), v = new THREE.Vector3();
      const corner = vertexKey(rim(g).ends[0]);
      for (let i = 0; i < pos.count; i++) {
        if (vertexKey(v.fromBufferAttribute(pos, i)) === corner) pos.setY(i, pos.getY(i) + dy);
      }
      const uneven = probe(bent, base); bent.dispose();
      expect(seated(uneven)).toBe(false); expect(Math.abs(uneven.minGap)).toBeLessThan(tolerance);
      expect(uneven.maxGap).toBeGreaterThan(tolerance);
      const offFloor = probe(g, base.clone().premultiply(new THREE.Matrix4().makeTranslation(100, 0, 0)));
      expect(seated(offFloor)).toBe(false); expect(offFloor.missing).toBe(offFloor.samples);
    });
    it('rejects partial support even when all remaining hits are at floor height', () => {
      const floor = floors[0].clone();
      const rightEdge = new THREE.Box3().setFromObject(floor).max.x;
      floor.position.x += p.position[0] - rightEdge;
      floor.updateMatrixWorld(true);
      const partial = probe(g, placed(p), [floor]);
      expect(partial.missing).toBeGreaterThan(0); expect(partial.missing).toBeLessThan(partial.samples);
      expect(Math.abs(partial.minGap)).toBeLessThan(tolerance);
      expect(Math.abs(partial.maxGap)).toBeLessThan(tolerance); expect(seated(partial)).toBe(false);
    });
  });
}
