import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { inspectGallery, inventory, meshTriangles } from './gallery-architecture-inventory.mjs';

describe('shipped gallery architecture', () => {
  it('rejects a mesh that has material UVs but no baked-light UVs', () => {
    const url = new URL('../public/assets/gallery/architecture/beam.glb', import.meta.url);
    const b = Buffer.from(readFileSync(url));
    const i = b.indexOf(Buffer.from('"TEXCOORD_1"'), 20);
    expect(i).toBeGreaterThan(19);
    expect(i).toBeLessThan(20 + b.readUInt32LE(12));
    b.write('"TEXCOORD_X"', i, 'ascii'); // In-memory fixture; no asset is written.
    expect(() => meshTriangles(b, 'fixture')).toThrow('TEXCOORD_1');
  });
  it('counts triangle primitives from every exported GLB, weighted by actual placements', () => {
    const { placement, next, manifest, triangles } = inspectGallery();
    expect(placement).toEqual(next);
    expect(triangles).toBe(manifest.triangles);
    const cfg = JSON.parse(readFileSync(new URL('../config/showcase.json', import.meta.url), 'utf8'));
    expect(triangles).toBeLessThan(cfg.budgets.rough.triangles);
  });
  it('covers every shipped architecture file once, including the files read by the loaders', () => {
    const { manifest } = inspectGallery();
    const actual = inventory();
    expect(new Set(manifest.files.map((e) => e.path)).size).toBe(manifest.files.length);
    expect(actual.files).toHaveLength(manifest.files.length);
    expect(manifest.files).toEqual(expect.arrayContaining(actual.files));
    expect(manifest.bytes).toBe(actual.bytes);
  });
});
