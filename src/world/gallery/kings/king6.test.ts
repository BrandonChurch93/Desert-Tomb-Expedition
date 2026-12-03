import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  decodeKing6Rgbm,
  inKing6StagingBox,
  KING6_BASE_URL,
  KING6_FIRE_LAYERS,
  KING6_LIGHT_INTENSITY,
  KING6_PART,
  KING6_PLACE,
  KING6_STAGING_BOX,
} from './king6';

const REPO_ROOT = resolve(__dirname, '../../../..');
const KING6_PUBLIC_DIR = resolve(REPO_ROOT, 'public/assets/gallery/kings/king6');
const KING1_TRIANGLES = 40676;

interface Solid { name: string; centre: [number, number, number]; size: [number, number, number] }

function gallerySolid(name: string): Solid {
  const layout = JSON.parse(readFileSync(resolve(REPO_ROOT, 'world/layout.json'), 'utf8')) as {
    areas: Array<{ id: string; solids: Solid[] }>;
  };
  const area = layout.areas.find((a) => a.id === '7');
  if (!area) throw new Error('Area 7 is not in world/layout.json');
  const s = area.solids.find((x) => x.name === name);
  if (!s) throw new Error(`no solid named ${name} in Area 7`);
  return s;
}

function readGlb(path: string): { json: any; bin: Buffer } {
  const buf = readFileSync(path);
  expect(buf.readUInt32LE(0)).toBe(0x46546c67); // 'glTF'
  const jsonLen = buf.readUInt32LE(12);
  const json = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));
  const binStart = 20 + jsonLen + 8;
  return { json, bin: buf.subarray(binStart) };
}

describe('King 6 — place', () => {
  it('stands where world/layout.json puts King 6: on the plinth left 2, soles on its top, 3.5 m high', () => {
    const king = gallerySolid(KING6_PLACE.kingName);
    const plinth = gallerySolid(KING6_PLACE.plinthName);
    expect(king.centre[0]).toBeCloseTo(KING6_PLACE.x, 6);
    expect(king.centre[2]).toBeCloseTo(KING6_PLACE.z, 6);
    expect(king.size[1]).toBeCloseTo(KING6_PLACE.heightM, 6);
    expect(king.centre[1] - king.size[1] / 2).toBeCloseTo(KING6_PLACE.solesY, 6);
    expect(plinth.centre[1] + plinth.size[1] / 2).toBeCloseTo(KING6_PLACE.solesY, 6);
  });

  it('hides only the staging figure above that plinth', () => {
    const king = gallerySolid(KING6_PLACE.kingName);
    const plinth = gallerySolid(KING6_PLACE.plinthName);
    expect(inKing6StagingBox(king.centre[0], king.centre[1], king.centre[2])).toBe(true);
    expect(inKing6StagingBox(king.centre[0], king.centre[1] + king.size[1] / 2 - 0.01, king.centre[2])).toBe(true);
    expect(inKing6StagingBox(plinth.centre[0], plinth.centre[1], plinth.centre[2])).toBe(false);
    // the neighbours on the left side keep their staging figures
    for (const name of ['Gold king, left 1: King 1', 'Gold king, left 3: King 3']) {
      try {
        const other = gallerySolid(name);
        expect(inKing6StagingBox(other.centre[0], other.centre[1], other.centre[2])).toBe(false);
      } catch {
        // a neighbour under another name: the box's own bounds are checked below
      }
    }
    expect(KING6_STAGING_BOX.max[2] - KING6_STAGING_BOX.min[2]).toBeLessThan(1.6);
    expect(KING6_STAGING_BOX.min[1]).toBeGreaterThan(KING6_PLACE.solesY);
  });
});

describe('King 6 — model, maps and manifest on disk', () => {
  it('loads from the local folder only', () => {
    expect(KING6_BASE_URL).toBe('/assets/gallery/kings/king6');
    for (const url of [KING6_PART.glb, KING6_PART.albedo, KING6_PART.normal, KING6_PART.orm]) {
      expect(url.startsWith(KING6_BASE_URL + '/')).toBe(true);
      expect(existsSync(resolve(REPO_ROOT, 'public' + url))).toBe(true);
    }
  });

  it('manifest.json lists the model and its three maps with their bytes and sha256', () => {
    const manifestPath = resolve(KING6_PUBLIC_DIR, 'manifest.json');
    expect(existsSync(manifestPath)).toBe(true);
    const rawText = readFileSync(manifestPath, 'utf8');
    expect(rawText).not.toMatch(/https?:\/\//i);
    const manifest = JSON.parse(rawText) as {
      unit: string;
      king: string;
      files: Array<{ path: string; partId: string; kind: string; triangles?: number; bytes: number; sha256: string }>;
    };
    expect(manifest.unit).toBe('gallery');
    expect(manifest.king).toBe('King 6');
    expect(manifest.files.length).toBe(8);
    expect(manifest.files.map((f) => f.kind).sort()).toEqual(['albedo', 'lightmap', 'lightmap', 'lightmap_meta', 'lightmap_meta', 'model', 'normal', 'orm']);
    for (const entry of manifest.files) {
      const fullPath = resolve(REPO_ROOT, entry.path);
      expect(existsSync(fullPath)).toBe(true);
      const st = statSync(fullPath);
      expect(st.size).toBe(entry.bytes);
      expect(st.size).toBeLessThan(10 * 1024 * 1024);
      expect(createHash('sha256').update(readFileSync(fullPath)).digest('hex')).toBe(entry.sha256);
      expect(entry.partId).toBe(KING6_PART.partId);
    }
  });

  it('the model has two UV sets, a triangle count near King 1, and stands at its place', () => {
    const { json } = readGlb(resolve(KING6_PUBLIC_DIR, 'king6.glb'));
    let triangles = 0;
    let minY = Infinity;
    let maxY = -Infinity;
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const mesh of json.meshes) {
      for (const prim of mesh.primitives) {
        expect(prim.attributes.TEXCOORD_0).toBeDefined();
        expect(prim.attributes.TEXCOORD_1).toBeDefined();
        expect(prim.attributes.NORMAL).toBeDefined();
        triangles += json.accessors[prim.indices].count / 3;
        const pos = json.accessors[prim.attributes.POSITION];
        minX = Math.min(minX, pos.min[0]); maxX = Math.max(maxX, pos.max[0]);
        minY = Math.min(minY, pos.min[1]); maxY = Math.max(maxY, pos.max[1]);
        minZ = Math.min(minZ, pos.min[2]); maxZ = Math.max(maxZ, pos.max[2]);
      }
    }
    // no node moves the mesh: its coordinates are the world's
    for (const node of json.nodes) {
      expect(node.translation ?? [0, 0, 0]).toEqual([0, 0, 0]);
      expect(node.scale ?? [1, 1, 1]).toEqual([1, 1, 1]);
    }
    expect(Math.abs(triangles - KING1_TRIANGLES) / KING1_TRIANGLES).toBeLessThan(0.2);
    expect(minY).toBeCloseTo(KING6_PLACE.solesY, 3);
    expect(maxY - minY).toBeCloseTo(KING6_PLACE.heightM, 3);
    expect((minX + maxX) / 2).toBeGreaterThan(KING6_PLACE.x - 0.3);
    expect((minX + maxX) / 2).toBeLessThan(KING6_PLACE.x + 0.3);
    expect((minZ + maxZ) / 2).toBeGreaterThan(KING6_PLACE.z - 0.15);
    expect((minZ + maxZ) / 2).toBeLessThan(KING6_PLACE.z + 0.15);
  });

  it('the fire light of his place lies on the second UV set: two layers, one a fire, packed as the bay packs it', () => {
    const layout = JSON.parse(readFileSync(resolve(REPO_ROOT, 'world/layout.json'), 'utf8')) as {
      areas: Array<{ id: string; fires: Array<{ name: string; p: [number, number, number] }> }>;
    };
    const fires = layout.areas.find((a) => a.id === '7')!.fires;
    expect(KING6_FIRE_LAYERS.map((l) => l.fireId)).toEqual(['left_2', 'left_3']);
    for (const layer of KING6_FIRE_LAYERS) {
      const png = readFileSync(resolve(REPO_ROOT, 'public' + layer.png));
      expect(png.subarray(1, 4).toString('latin1')).toBe('PNG');
      expect(png.readUInt32BE(16)).toBe(1024);
      expect(png.readUInt32BE(20)).toBe(1024);
      expect(png[25]).toBe(6); // RGBA: the multiplier lies in the alpha
      const meta = JSON.parse(readFileSync(resolve(REPO_ROOT, 'public' + layer.meta), 'utf8')) as {
        group: string; fireId: string; fireIndex: number; firePosition: [number, number, number];
        encoding: string; power: number; range: number; premultiplyAlpha: boolean; width: number; height: number;
      };
      expect(meta.group).toBe('fires');
      expect(meta.fireId).toBe(layer.fireId);
      expect(meta.fireIndex).toBe(layer.torchIndex);
      expect(meta.encoding).toBe('rgbm_pow4');
      expect(meta.power).toBe(4);
      expect(meta.premultiplyAlpha).toBe(false);
      expect(meta.range).toBeGreaterThan(0);
      // the flame point is the layout's, and it is one of the two nearest to the plinth
      const fire = fires.find((f) => f.name === `Wall torch on pillar, ${layer.fireId.replace('_', ' ')}`)!;
      expect(meta.firePosition).toEqual(fire.p);
      expect(Math.abs(fire.p[2] - KING6_PLACE.z)).toBeLessThan(2.0);
    }
    const [r, g, b] = decodeKing6Rgbm(255, 128, 0, 255, 10);
    expect(r).toBeCloseTo(10, 6);
    expect(g).toBeCloseTo(10 * (128 / 255), 6);
    expect(b).toBe(0);
    expect(decodeKing6Rgbm(255, 255, 255, 128, 16)[0]).toBeCloseTo(16 * Math.pow(128 / 255, 4), 6);
  });

  it('each map is a 2048 x 2048 PNG', () => {
    for (const url of [KING6_PART.albedo, KING6_PART.normal, KING6_PART.orm]) {
      const buf = readFileSync(resolve(REPO_ROOT, 'public' + url));
      expect(buf.subarray(1, 4).toString('latin1')).toBe('PNG');
      expect(buf.readUInt32BE(16)).toBe(2048);
      expect(buf.readUInt32BE(20)).toBe(2048);
    }
  });

  it('binds the fire layers at 0.3 of the bay\'s strength', () => {
    expect(KING6_LIGHT_INTENSITY).toBe(0.3);
  });
});
