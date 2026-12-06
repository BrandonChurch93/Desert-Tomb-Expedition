// Camp / entrance repair (trial): the cliffs as reshaped stand clear of the route the walker walks.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import layout from '../../../world/layout.json';
import {
  CAMP_ROUTE_BEND_Z,
  CAMP_ROUTE_CLIFF_MESH,
  CAMP_ROUTE_COURT_HALF_WIDTH,
  CAMP_ROUTE_COURT_Z,
  CAMP_ROUTE_HALF_WIDTH,
  CAMP_ROUTE_MOUTH_RUN,
  CAMP_ROUTE_TURN_DEG,
  campRouteCoords,
  openCanyonRoute,
} from './route';

/** Reads one mesh of a .glb as it lies on disk (positions, normals, uv, index). */
function readMesh(file: string, name: string): THREE.BufferGeometry {
  const b = readFileSync(file);
  const jsonLength = b.readUInt32LE(12);
  const json = JSON.parse(b.subarray(20, 20 + jsonLength).toString('utf-8'));
  const bin = 20 + jsonLength + 8;
  const read = (i: number): { array: Float32Array | Uint16Array | Uint32Array; size: number } => {
    const a = json.accessors[i];
    const view = json.bufferViews[a.bufferView];
    const size = ({ SCALAR: 1, VEC2: 2, VEC3: 3 } as Record<string, number>)[a.type];
    const start = bin + (view.byteOffset ?? 0) + (a.byteOffset ?? 0);
    const bytes = b.subarray(start, start + a.count * size * (a.componentType === 5123 ? 2 : 4));
    const copy = new Uint8Array(bytes).buffer;
    const array = a.componentType === 5126 ? new Float32Array(copy) : a.componentType === 5125 ? new Uint32Array(copy) : new Uint16Array(copy);
    return { array, size };
  };
  const prim = json.meshes.find((m: { name: string }) => m.name === name).primitives[0];
  const g = new THREE.BufferGeometry();
  for (const [attr, key] of [['position', 'POSITION'], ['normal', 'NORMAL'], ['uv', 'TEXCOORD_0']] as const) {
    const a = read(prim.attributes[key]);
    g.setAttribute(attr, new THREE.BufferAttribute(a.array, a.size));
  }
  g.setIndex(new THREE.BufferAttribute(read(prim.indices).array, 1));
  return g;
}

/** How many of a triangle mesh's sampled points lie where a walker's body or eye can be. */
function inTheWay(g: THREE.BufferGeometry): { route: number; court: number } {
  const p = g.getAttribute('position');
  const idx = g.getIndex()!;
  let route = 0;
  let court = 0;
  for (let t = 0; t < idx.count; t += 3) {
    const a = idx.getX(t);
    const b = idx.getX(t + 1);
    const c = idx.getX(t + 2);
    for (let i = 0; i <= 8; i++) {
      for (let j = 0; j <= 8 - i; j++) {
        const wa = i / 8;
        const wb = j / 8;
        const wc = 1 - wa - wb;
        const x = p.getX(a) * wa + p.getX(b) * wb + p.getX(c) * wc;
        const y = p.getY(a) * wa + p.getY(b) * wb + p.getY(c) * wc;
        const z = p.getZ(a) * wa + p.getZ(b) * wb + p.getZ(c) * wc;
        if (y < -1.2 || y > 6) continue;
        const r = campRouteCoords(x, z);
        if (Math.abs(r.lat) < CAMP_ROUTE_HALF_WIDTH && r.run > CAMP_ROUTE_COURT_Z && r.run < CAMP_ROUTE_MOUTH_RUN) route++;
        if (Math.abs(x) < CAMP_ROUTE_COURT_HALF_WIDTH && z > 0.3 && z < CAMP_ROUTE_COURT_Z) court++;
      }
    }
  }
  return { route, court };
}

const FILE = resolve(__dirname, '../../../public/assets/camp/camp_hero.glb');

describe('camp cliffs and the walking route', () => {
  it('takes the route from world/layout.json (Area 2)', () => {
    const area = (layout as { areas: Array<{ id: string; openings: Array<{ centre: number[]; width: number }> }> }).areas.find((a) => a.id === '2')!;
    const mouth = area.openings[0];
    const court = area.openings[1];
    expect(mouth.width).toBe(CAMP_ROUTE_HALF_WIDTH * 2);
    expect(court.centre[2]).toBe(CAMP_ROUTE_COURT_Z);
    const r = campRouteCoords(mouth.centre[0], mouth.centre[2]);
    expect(r.run).toBeCloseTo(CAMP_ROUTE_MOUTH_RUN, 2);
    expect(r.lat).toBeCloseTo(0, 2);
    expect(campRouteCoords(0, 16)).toEqual({ run: 16, lat: 0, bent: false });
    expect(CAMP_ROUTE_BEND_Z + 8).toBe(CAMP_ROUTE_MOUTH_RUN);
    expect(CAMP_ROUTE_TURN_DEG).toBe(35);
  });

  it('as loaded, the cliffs stand in the route; reshaped, no sampled point of them does', () => {
    const before = readMesh(FILE, CAMP_ROUTE_CLIFF_MESH);
    const was = inTheWay(before);
    const after = readMesh(FILE, CAMP_ROUTE_CLIFF_MESH);
    const did = openCanyonRoute(after);
    const now = inTheWay(after);
    console.log('Camp cliffs in the route (sampled points)', { asLoaded: was, reshaped: now, did });
    expect(was.route).toBeGreaterThan(1000);
    expect(now.route).toBe(0);
    expect(now.court).toBe(0);
    expect(did.masses).toBe(4);
  });

  it('adds and removes nothing: the same points, triangles and uv; the boulders and the far rock are not moved', () => {
    const before = readMesh(FILE, CAMP_ROUTE_CLIFF_MESH);
    const after = readMesh(FILE, CAMP_ROUTE_CLIFF_MESH);
    openCanyonRoute(after);
    expect(after.getAttribute('position').count).toBe(before.getAttribute('position').count);
    expect(Array.from(after.getIndex()!.array)).toEqual(Array.from(before.getIndex()!.array));
    expect(Array.from(after.getAttribute('uv').array)).toEqual(Array.from(before.getAttribute('uv').array));
    const p = before.getAttribute('position');
    const q = after.getAttribute('position');
    let far = 0;
    for (let i = 0; i < p.count; i++) {
      const r = campRouteCoords(p.getX(i), p.getZ(i));
      if (Math.abs(r.lat) > 11.5 || r.run > 33) {
        far++;
        expect([q.getX(i), q.getY(i), q.getZ(i)]).toEqual([p.getX(i), p.getY(i), p.getZ(i)]);
      }
      expect(q.getY(i)).toBe(p.getY(i));
    }
    expect(far).toBeGreaterThan(3000);
  });

  it('opens no seam: points that lie together as loaded lie together reshaped', () => {
    const before = readMesh(FILE, CAMP_ROUTE_CLIFF_MESH);
    const after = readMesh(FILE, CAMP_ROUTE_CLIFF_MESH);
    openCanyonRoute(after);
    const p = before.getAttribute('position');
    const q = after.getAttribute('position');
    const first = new Map<string, number>();
    let shared = 0;
    let apart = 0;
    let worst = 0;
    for (let i = 0; i < p.count; i++) {
      const key = `${Math.round(p.getX(i) * 1e4)},${Math.round(p.getY(i) * 1e4)},${Math.round(p.getZ(i) * 1e4)}`;
      const j = first.get(key);
      if (j === undefined) {
        first.set(key, i);
        continue;
      }
      shared++;
      const d = Math.hypot(q.getX(i) - q.getX(j), q.getY(i) - q.getY(j), q.getZ(i) - q.getZ(j));
      worst = Math.max(worst, d);
      if (d > 1e-4) apart++;
    }
    console.log('Camp cliffs, points lying together', { shared, apart, worstM: worst });
    expect(shared).toBeGreaterThan(100);
    expect(apart).toBe(0);
  });
});
