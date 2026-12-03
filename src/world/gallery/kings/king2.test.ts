import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { KING2_PART, KING2_PLACE, KING2_STAGING_BOX } from './king2';

const REPO_ROOT = resolve(__dirname, '../../../..');
const PUBLIC_DIR = resolve(REPO_ROOT, 'public');
const KING1_TRIANGLES = 37152;

interface ManifestFile {
  path: string;
  kind: string;
  bytes: number;
  sha256: string;
  triangles?: number;
  size?: number;
}

function readGlbJson(path: string): { json: any; bin: Buffer } {
  const buf = readFileSync(path);
  expect(buf.readUInt32LE(0)).toBe(0x46546c67); // 'glTF'
  const jsonLen = buf.readUInt32LE(12);
  const json = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));
  const binStart = 20 + jsonLen + 8;
  return { json, bin: buf.subarray(binStart) };
}

function solid(name: string): { centre: number[]; size: number[] } {
  const layout = JSON.parse(readFileSync(resolve(REPO_ROOT, 'world/layout.json'), 'utf8'));
  const area = layout.areas.find((a: { id: string }) => a.id === '7');
  const s = area.solids.find((x: { name: string }) => x.name === name);
  expect(s, `solid "${name}" in Area 7`).toBeTruthy();
  return s;
}

describe('King 2 (gallery, right 2): the place', () => {
  it('holds the numbers of world/layout.json', () => {
    const king = solid(KING2_PART.solid);
    const plinth = solid(KING2_PART.plinth);
    expect(king.centre).toEqual([...KING2_PLACE.centre]);
    expect(king.size).toEqual([...KING2_PLACE.size]);
    expect(plinth.centre[1] + plinth.size[1] / 2).toBeCloseTo(KING2_PLACE.soleY, 6);
    expect(king.centre[1] - king.size[1] / 2).toBeCloseTo(KING2_PLACE.soleY, 6);
    expect(king.centre[1] + king.size[1] / 2).toBeCloseTo(KING2_PLACE.crownTopY, 6);
  });

  it('hides staging only above this plinth and short of the wall', () => {
    const plinth = solid(KING2_PART.plinth);
    expect(KING2_STAGING_BOX.min[1]).toBeGreaterThan(plinth.centre[1] + plinth.size[1] / 2);
    expect(KING2_STAGING_BOX.max[0]).toBeLessThan(4.4);
    expect(KING2_STAGING_BOX.min[2]).toBeLessThan(KING2_PLACE.centre[2] - KING2_PLACE.size[2] / 2);
    expect(KING2_STAGING_BOX.max[2]).toBeGreaterThan(KING2_PLACE.centre[2] + KING2_PLACE.size[2] / 2);
    expect(KING2_STAGING_BOX.max[2] - KING2_STAGING_BOX.min[2]).toBeLessThan(1.6);
  });
});

describe('King 2 (gallery, right 2): the files', () => {
  const manifestPath = resolve(PUBLIC_DIR, 'assets/gallery/kings/king2/manifest.json');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as { files: ManifestFile[]; goldIsMetalCheck: Record<string, number> };

  it('has every file of the manifest, with its bytes and sha256, under the size limit', () => {
    const config = JSON.parse(readFileSync(resolve(REPO_ROOT, 'config/showcase.json'), 'utf8'));
    const kinds = manifest.files.map((f) => f.kind).sort();
    expect(kinds).toEqual(['lightmap', 'lightmap', 'lightmap_meta', 'lightmap_meta', 'map_albedo', 'map_normal', 'map_orm', 'model']);
    for (const f of manifest.files) {
      const p = resolve(REPO_ROOT, f.path);
      expect(existsSync(p), f.path).toBe(true);
      expect(statSync(p).size).toBe(f.bytes);
      expect(createHash('sha256').update(readFileSync(p)).digest('hex')).toBe(f.sha256);
      expect(f.bytes).toBeLessThan(config.repo.maxFileMb * 1024 * 1024);
    }
  });

  it('loads what the loader names', () => {
    for (const url of [KING2_PART.glb, KING2_PART.albedo, KING2_PART.normal, KING2_PART.orm, ...KING2_PART.fires.flatMap((f) => [f.png, f.meta])]) {
      expect(existsSync(resolve(PUBLIC_DIR, url.replace(/^\//, ''))), url).toBe(true);
    }
  });

  it('has maps of 2048 by 2048', () => {
    for (const f of manifest.files.filter((x) => x.kind.startsWith('map_'))) {
      const buf = readFileSync(resolve(REPO_ROOT, f.path));
      expect(buf.subarray(1, 4).toString('ascii')).toBe('PNG');
      expect(buf.readUInt32BE(16)).toBe(2048);
      expect(buf.readUInt32BE(20)).toBe(2048);
    }
  });

  it('is one mesh with two UV sets, near King 1 in triangles, standing at its place', () => {
    const model = manifest.files.find((f) => f.kind === 'model')!;
    const { json } = readGlbJson(resolve(REPO_ROOT, model.path));
    expect(json.meshes.length).toBe(1);
    expect(json.meshes[0].primitives.length).toBe(1);
    const prim = json.meshes[0].primitives[0];
    expect(prim.attributes.TEXCOORD_0).toBeDefined();
    expect(prim.attributes.TEXCOORD_1).toBeDefined();
    expect(prim.attributes.NORMAL).toBeDefined();
    expect(prim.attributes.TANGENT).toBeDefined();
    const triangles = json.accessors[prim.indices].count / 3;
    expect(triangles).toBe(model.triangles);
    expect(Math.abs(triangles - KING1_TRIANGLES) / KING1_TRIANGLES).toBeLessThan(0.15);

    // The node carries no transform: the vertices are in the world's own coordinates.
    for (const node of json.nodes) {
      expect(node.translation ?? [0, 0, 0]).toEqual([0, 0, 0]);
      expect(node.rotation ?? [0, 0, 0, 1]).toEqual([0, 0, 0, 1]);
      expect(node.scale ?? [1, 1, 1]).toEqual([1, 1, 1]);
    }
    const pos = json.accessors[prim.attributes.POSITION];
    expect(pos.min[1]).toBeCloseTo(KING2_PLACE.soleY, 2); // soles on the plinth's top
    expect(pos.max[1]).toBeGreaterThan(KING2_PLACE.crownTopY - 0.01); // the cap's top at 3.5 m; the horns stand a little higher
    expect(pos.max[1]).toBeLessThan(KING2_PLACE.crownTopY + 0.08);
    expect((pos.min[2] + pos.max[2]) / 2).toBeGreaterThan(KING2_PLACE.centre[2] - 0.2);
    expect((pos.min[2] + pos.max[2]) / 2).toBeLessThan(KING2_PLACE.centre[2] + 0.2);
    expect(pos.max[0]).toBeLessThan(4.4); // clear of the wall
    expect(pos.min[0]).toBeGreaterThan(2.65); // over the plinth
  });

  it('keeps the gold metal in the baked maps', () => {
    expect(manifest.goldIsMetalCheck.gold_texels).toBeGreaterThan(100000);
    expect(manifest.goldIsMetalCheck.gold_metal_mean).toBeGreaterThan(0.8); // King 1's gold: 0.88
    expect(manifest.goldIsMetalCheck.gold_metal_mean).toBeLessThan(0.95);
    expect(manifest.goldIsMetalCheck.not_gold_metal_mean).toBeLessThan(0.2);
  });
});
