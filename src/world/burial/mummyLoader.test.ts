// Tests for the wrapped body's and the offering mounds' runtime files and loader (in work).  No bpy, no browser.
// The files under public/assets/burial/mummy/ are read from disk and held to the manifest and the budgets.

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  BURIAL_MUMMY_MANIFEST,
  BURIAL_MUMMY_ORIGIN,
  BURIAL_PILES_ORIGIN,
  BURIAL_PROP_BUDGET,
  BURIAL_PROP_FILES,
  BURIAL_PROP_LOADED_NAME,
  BURIAL_PROP_MAP_SIZES,
  BURIAL_PROP_ORIGIN,
  BURIAL_PROP_REPLACES,
  type BurialMummyManifest,
  type BurialPropId,
  checkBurialMummyManifest,
  createBurialPropMaterial,
  mountBurialProp,
} from './mummyLoader';
import { BURIAL_BOUNDS, BURIAL_DAIS, BURIAL_MASK, BURIAL_SARCOPHAGUS } from './spec';

const DIR = new URL('../../../public/assets/burial/mummy/', import.meta.url);
const read = (name: string): Buffer => readFileSync(new URL(name, DIR));
const manifest = JSON.parse(read(BURIAL_MUMMY_MANIFEST).toString('utf8')) as BurialMummyManifest;
const IDS: readonly BurialPropId[] = ['mummy', 'treasure_piles'];

interface GlbJson {
  meshes: Array<{ primitives: Array<{ indices: number; attributes: Record<string, number> }> }>;
  accessors: Array<{ count: number; min?: number[]; max?: number[] }>;
  materials?: Array<{ emissiveFactor?: number[]; emissiveTexture?: unknown }>;
  images?: unknown[];
}

function readGlbJson(buf: Buffer): GlbJson {
  expect(buf.readUInt32LE(0)).toBe(0x46546c67); // 'glTF'
  expect(buf.readUInt32LE(4)).toBe(2);
  expect(buf.readUInt32LE(8)).toBe(buf.length);
  const jsonLen = buf.readUInt32LE(12);
  expect(buf.readUInt32LE(16)).toBe(0x4e4f534a); // 'JSON'
  return JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8')) as GlbJson;
}

function worldBounds(id: BurialPropId): { min: number[]; max: number[] } {
  const gltf = readGlbJson(read(BURIAL_PROP_FILES[id].model));
  const prim = gltf.meshes[0]?.primitives[0];
  const pos = gltf.accessors[prim?.attributes.POSITION ?? -1];
  const o = BURIAL_PROP_ORIGIN[id];
  return {
    min: (pos?.min ?? []).map((c, i) => c + (o[i] ?? 0)),
    max: (pos?.max ?? []).map((c, i) => c + (o[i] ?? 0)),
  };
}

describe('burial mummy and offering mounds: runtime files', () => {
  it('match the manifest byte for byte (size and sha256) and hold the budgets', () => {
    expect(checkBurialMummyManifest(manifest)).toEqual([]);
    expect(manifest.state).toBe('in work');
    let total = 0;
    for (const id of IDS) {
      const f = BURIAL_PROP_FILES[id];
      for (const name of [f.model, f.albedo, f.normal, f.orm]) {
        const buf = read(name);
        const entry = manifest.files[name];
        expect(entry, name).toBeDefined();
        expect(buf.length, name).toBe(entry?.bytes);
        expect(createHash('sha256').update(buf).digest('hex'), name).toBe(entry?.sha256);
        total += buf.length;
      }
    }
    expect(total).toBe(manifest.totalBytes);
  });

  it('each model is one draw call within its triangle budget, with no glow and no picture inside', () => {
    for (const id of IDS) {
      const gltf = readGlbJson(read(BURIAL_PROP_FILES[id].model));
      const prims = gltf.meshes.flatMap((m) => m.primitives);
      expect(prims.length, id).toBe(1);
      let tris = 0;
      for (const p of prims) {
        tris += (gltf.accessors[p.indices]?.count ?? 0) / 3;
        expect(p.attributes.TEXCOORD_0, id).toBeDefined();
        expect(p.attributes.NORMAL, id).toBeDefined();
        expect(p.attributes.TANGENT, id).toBeDefined();
      }
      expect(tris, id).toBe(manifest.assets[id]?.triangles);
      expect(tris, id).toBeLessThanOrEqual(BURIAL_PROP_BUDGET[id].maxTriangles);
      expect(gltf.images ?? [], id).toEqual([]);
      for (const m of gltf.materials ?? []) {
        expect(m.emissiveTexture).toBeUndefined();
        for (const c of m.emissiveFactor ?? [0, 0, 0]) {
          expect(c).toBe(0);
        }
      }
    }
  });

  it('the maps are square eight-bit RGB PNG files of an allowed size', () => {
    for (const id of IDS) {
      const f = BURIAL_PROP_FILES[id];
      for (const name of [f.albedo, f.normal, f.orm]) {
        const buf = read(name);
        expect(buf.subarray(0, 8).toString('hex'), name).toBe('89504e470d0a1a0a');
        expect(BURIAL_PROP_MAP_SIZES, name).toContain(buf.readUInt32BE(16));
        expect(buf.readUInt32BE(20), name).toBe(buf.readUInt32BE(16));
        expect(buf.readUInt32BE(16), name).toBe(manifest.mapSize);
        expect(buf.readUInt8(24), name).toBe(8);
        expect(buf.readUInt8(25), name).toBe(2);
      }
    }
  });

  it('the body lies inside the sarcophagus cavity, life size, head under the mask, below the lid', () => {
    const b = worldBounds('mummy');
    const s = BURIAL_SARCOPHAGUS;
    const inner = {
      minX: s.boxCentre[0] - s.boxSize[0] / 2 + s.wallThickness,
      maxX: s.boxCentre[0] + s.boxSize[0] / 2 - s.wallThickness,
      minZ: s.boxCentre[2] - s.boxSize[2] / 2 + s.wallThickness,
      maxZ: s.boxCentre[2] + s.boxSize[2] / 2 - s.wallThickness,
      floorY: s.boxCentre[1] - s.boxSize[1] / 2 + s.bottomThickness,
      rimY: s.boxCentre[1] + s.boxSize[1] / 2,
    };
    expect(BURIAL_MUMMY_ORIGIN[1]).toBeCloseTo(inner.floorY, 6);
    expect(b.min[0]).toBeGreaterThan(inner.minX);
    expect(b.max[0]).toBeLessThan(inner.maxX);
    expect(b.min[2]).toBeGreaterThan(inner.minZ);
    expect(b.max[2]).toBeLessThan(inner.maxZ);
    expect(b.min[1]).toBeGreaterThanOrEqual(inner.floorY - 1e-4);
    expect(b.max[1]).toBeLessThan(inner.rimY);
    // life size: a grown man, wrapped
    const length = (b.max[2] ?? 0) - (b.min[2] ?? 0);
    expect(length).toBeGreaterThan(1.6);
    expect(length).toBeLessThan(2.0);
    // the head end is the far end (-z) and reaches under the mask's place
    expect(b.min[2]).toBeLessThan(BURIAL_MASK.centre[2]);
    expect(Math.abs(((b.min[0] ?? 0) + (b.max[0] ?? 0)) / 2 - BURIAL_MASK.centre[0])).toBeLessThan(0.02);
  });

  it('the two mounds flank the dais: one each side, on the floor, clear of the platform and the walls', () => {
    const b = worldBounds('treasure_piles');
    const daisHalf = BURIAL_DAIS.platformSize[0] / 2;
    expect(BURIAL_PILES_ORIGIN[1]).toBe(BURIAL_BOUNDS.floorY);
    expect(b.min[0]).toBeGreaterThan(BURIAL_BOUNDS.min[0]);
    expect(b.max[0]).toBeLessThan(BURIAL_BOUNDS.max[0]);
    expect(b.min[0]).toBeLessThan(-daisHalf);
    expect(b.max[0]).toBeGreaterThan(daisHalf);
    expect(b.min[1]).toBeGreaterThan(BURIAL_BOUNDS.floorY - 0.06);
    expect(b.max[1]).toBeLessThan(BURIAL_BOUNDS.floorY + 1.0);
    const zMin = BURIAL_DAIS.platformCentre[2] - BURIAL_DAIS.platformSize[2] / 2;
    const zMax = BURIAL_DAIS.platformCentre[2] + BURIAL_DAIS.platformSize[2] / 2;
    expect(b.min[2]).toBeGreaterThan(zMin);
    expect(b.max[2]).toBeLessThan(zMax);
    const mounds = (manifest.assets.treasure_piles as unknown as { mounds: Array<{ min: number[]; max: number[] }> }).mounds;
    expect(mounds.length).toBe(2);
    // each mound keeps to its own side of the platform's edge
    expect((mounds[0]?.max[0] ?? 0) + BURIAL_PILES_ORIGIN[0]).toBeLessThanOrEqual(-daisHalf);
    expect((mounds[1]?.min[0] ?? 0) + BURIAL_PILES_ORIGIN[0]).toBeGreaterThanOrEqual(daisHalf);
  });
});

describe('burial mummy loader', () => {
  it('checkBurialMummyManifest names every broken budget', () => {
    const mummy = manifest.assets.mummy;
    const piles = manifest.assets.treasure_piles;
    if (!mummy || !piles) throw new Error('manifest lacks an asset');
    const bad: BurialMummyManifest = {
      ...manifest,
      emissive: true,
      mapSize: 512,
      assets: {
        mummy: { ...mummy, triangles: 12_001, drawCalls: 2 },
        treasure_piles: { ...piles, triangles: 8_001, originWorld: [0, 0, 0] },
      },
    };
    expect(checkBurialMummyManifest(bad).length).toBe(6);
  });

  it('the material has all three maps and no glow', () => {
    const maps = { albedo: new THREE.Texture(), normal: new THREE.Texture(), orm: new THREE.Texture() };
    const mat = createBurialPropMaterial('mummy', maps);
    expect(mat.map).toBe(maps.albedo);
    expect(mat.normalMap).toBe(maps.normal);
    expect(mat.aoMap).toBe(maps.orm);
    expect(mat.roughnessMap).toBe(maps.orm);
    expect(mat.metalnessMap).toBe(maps.orm);
    expect(mat.emissive.getHex()).toBe(0);
    expect(mat.emissiveMap).toBeNull();
    mat.dispose();
  });

  it('mounting puts each model at its origin, hides the stand-ins it replaces, and uses one material', () => {
    for (const id of IDS) {
      const group = new THREE.Group();
      const standIns = BURIAL_PROP_REPLACES[id].map((name) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), new THREE.MeshBasicMaterial());
        m.name = name;
        group.add(m);
        return m;
      });
      const other = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), new THREE.MeshBasicMaterial());
      other.name = 'burial_sarcophagus_box';
      group.add(other);
      const model = new THREE.Group();
      const part = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), new THREE.MeshBasicMaterial());
      model.add(part);
      const mat = new THREE.MeshStandardMaterial();
      const meshes = mountBurialProp(id, group, model, mat);
      expect(meshes).toEqual([part]);
      expect(part.material).toBe(mat);
      for (const s of standIns) expect(s.visible).toBe(false);
      expect(other.visible).toBe(true);
      expect(model.parent).toBe(group);
      expect(model.name).toBe(BURIAL_PROP_LOADED_NAME[id]);
      expect(model.position.toArray()).toEqual([...BURIAL_PROP_ORIGIN[id]]);
    }
  });

  it('pillow and beaded necklaces GLB and baked WebP maps are valid and contain zero embedded images', () => {
    const gltf = readGlbJson(read('mummy_pillow_necklaces.glb'));
    expect(gltf.meshes.length).toBe(2);
    expect(gltf.images ?? []).toEqual([]);
    for (const m of gltf.meshes) {
      expect(m.primitives.length).toBe(1);
      const p = m.primitives[0]!;
      expect(p.attributes.POSITION).toBeDefined();
      expect(p.attributes.NORMAL).toBeDefined();
      expect(p.attributes.TEXCOORD_0).toBeDefined();
      expect(p.indices).toBeDefined();
    }
    for (const mapName of ['mummy_beads_albedo.webp', 'mummy_beads_orm.webp']) {
      const buf = read(mapName);
      expect(buf.subarray(0, 4).toString('ascii'), mapName).toBe('RIFF');
      expect(buf.subarray(8, 12).toString('ascii'), mapName).toBe('WEBP');
    }
  });
});
