import { createHash } from 'node:crypto';
import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import layout from '../../../world/layout.json';
import { buildLayoutColliders } from '../../scenes/colliders';
import { buildRampUnit } from '../ramp';
import {
  CORRIDORS_BUDGET,
  CORRIDORS_GLB,
  CORRIDORS_STAGING_MESH_NAMES,
  corridorsWithinBudget,
  hideCorridorsStaging,
  type CorridorsManifest,
} from './corridorsLoader';

const DIR = resolve(__dirname, '../../../public/assets/corridors');
const GLB_PATH = resolve(DIR, CORRIDORS_GLB);
const manifest = JSON.parse(readFileSync(resolve(DIR, 'manifest.json'), 'utf8')) as CorridorsManifest;

interface Gltf {
  meshes: { name: string; primitives: { attributes: Record<string, number>; indices: number; material: number }[] }[];
  accessors: { count: number; min?: number[]; max?: number[] }[];
  materials: { name: string; emissiveFactor?: number[]; emissiveTexture?: unknown; occlusionTexture?: { index: number }; pbrMetallicRoughness: { metallicRoughnessTexture?: { index: number } } }[];
  images: { mimeType: string }[];
}

function readGlb(): Gltf {
  const b = readFileSync(GLB_PATH);
  expect(b.toString('ascii', 0, 4)).toBe('glTF');
  const len = b.readUInt32LE(12);
  return JSON.parse(b.toString('utf8', 20, 20 + len)) as Gltf;
}

describe('corridors kit (public/assets/corridors)', () => {
  const gltf = readGlb();

  it('stays inside the budget: triangles, draw calls, bytes, no emissive', () => {
    const prims = gltf.meshes.flatMap((m) => m.primitives);
    const triangles = prims.reduce((n, p) => n + gltf.accessors[p.indices].count / 3, 0);
    expect(triangles).toBe(manifest.triangles_total);
    expect(triangles).toBeLessThanOrEqual(CORRIDORS_BUDGET.trianglesMax);
    expect(prims.length).toBe(manifest.draw_calls);
    expect(prims.length).toBeLessThanOrEqual(CORRIDORS_BUDGET.drawCallsMax);
    expect(statSync(GLB_PATH).size).toBeLessThanOrEqual(CORRIDORS_BUDGET.bytesMax);
    expect(corridorsWithinBudget(manifest)).toBe(true);
    for (const m of gltf.materials) {
      expect(m.emissiveTexture).toBeUndefined();
      expect((m.emissiveFactor ?? [0, 0, 0]).every((v) => v === 0)).toBe(true);
      // one ORM sheet: occlusion and roughness/metal name the same texture
      expect(m.occlusionTexture?.index).toBe(m.pbrMetallicRoughness.metallicRoughnessTexture?.index);
    }
    expect(gltf.images.length).toBe(gltf.materials.length * 3);
  });

  it('matches its manifest byte for byte', () => {
    const bytes = readFileSync(GLB_PATH);
    expect(bytes.length).toBe(manifest.file.bytes);
    expect(createHash('sha256').update(bytes).digest('hex')).toBe(manifest.file.sha256);
  });

  it('stands at the openings of world/layout.json', () => {
    const openings = layout.areas.flatMap((a) => a.openings as { name: string; centre: number[]; width: number; height: number }[]);
    expect(manifest.portals.length).toBe(6);
    for (const p of manifest.portals) {
      const o = openings.find((x) => x.name === p.opening);
      expect(o, p.opening).toBeDefined();
      expect(p.width).toBe(o!.width);
      expect(p.height).toBe(o!.height);
      expect(p.centre[0]).toBeCloseTo(o!.centre[0], 6);
      expect(p.centre[1]).toBeCloseTo(o!.centre[1], 6);
    }
    const fires = layout.areas.flatMap((a) => a.fires as { name: string; p: number[] }[]);
    for (const s of manifest.sconces) {
      const f = fires.find((x) => x.name === s.fire && x.p[2] === s.p[2]);
      expect(f, s.fire).toBeDefined();
      expect(s.p).toEqual(f!.p);
    }
    // the whole kit lies between the ramp's first wall torch and the burial chamber's near wall, on or above the floor
    for (const m of gltf.meshes) {
      const acc = gltf.accessors[m.primitives[0].attributes.POSITION];
      expect(acc.min![2]).toBeGreaterThanOrEqual(-105.0001);
      expect(acc.max![2]).toBeLessThanOrEqual(-15.0);
      expect(acc.min![1]).toBeGreaterThanOrEqual(-3.5 - 0.02);
      expect(acc.min![0]).toBeGreaterThanOrEqual(-5.0);
      expect(acc.max![0]).toBeLessThanOrEqual(5.6 + 1e-4);
    }
  });

  it('hides only the staging it stands in for and leaves the colliders alone', () => {
    const before = JSON.stringify(buildLayoutColliders());
    const ramp = buildRampUnit({ seed: 1 });
    const root = new THREE.Group();
    root.add(ramp.group);
    const visibleBefore: string[] = [];
    root.traverse((o) => {
      if ((o as THREE.Mesh).isMesh && o.visible) visibleBefore.push(o.name);
    });
    const hidden = hideCorridorsStaging(root);
    expect(hidden).toEqual([...CORRIDORS_STAGING_MESH_NAMES]);
    const visibleAfter: string[] = [];
    root.traverse((o) => {
      if ((o as THREE.Mesh).isMesh && o.visible) visibleAfter.push(o.name);
    });
    expect(visibleBefore.filter((n) => !visibleAfter.includes(n))).toEqual([...CORRIDORS_STAGING_MESH_NAMES]);
    expect(JSON.stringify(buildLayoutColliders())).toBe(before);
    ramp.dispose();
  });
});
