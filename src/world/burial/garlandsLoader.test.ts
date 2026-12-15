// Tests for the burial dried flower garlands standalone runtime files and loader.  No bpy, no browser.

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  BURIAL_GARLANDS_BUDGET,
  BURIAL_GARLANDS_FILES,
  BURIAL_GARLANDS_LOADED_NAME,
  BURIAL_GARLANDS_MANIFEST,
  BURIAL_GARLANDS_MAP_SIZES,
  BURIAL_GARLANDS_ORIGIN,
  BURIAL_GARLANDS_REPLACES,
  type BurialGarlandsManifest,
  checkBurialGarlandsManifest,
  createBurialGarlandsMaterial,
  mountBurialGarlands,
} from './garlandsLoader';
import { BURIAL_MASK, BURIAL_SARCOPHAGUS } from './spec';
import { buildBurialUnit } from './index';

const DIR = new URL('../../../public/assets/burial/garlands/', import.meta.url);
const read = (name: string): Buffer => readFileSync(new URL(name, DIR));
const manifest = JSON.parse(read(BURIAL_GARLANDS_MANIFEST).toString('utf8')) as BurialGarlandsManifest;

interface GlbJson {
  nodes?: Array<{ translation?: number[]; scale?: number[] }>;
  meshes: Array<{ primitives: Array<{ indices: number; attributes: Record<string, number> }> }>;
  accessors: Array<{ count: number; min?: number[]; max?: number[] }>;
  materials?: Array<{ emissiveFactor?: number[]; emissiveTexture?: unknown }>;
  images?: unknown[];
}

function readGlbJson(buf: Buffer): GlbJson {
  expect(buf.readUInt32LE(0)).toBe(0x46546c67);
  expect(buf.readUInt32LE(4)).toBe(2);
  expect(buf.readUInt32LE(8)).toBe(buf.length);
  const jsonLen = buf.readUInt32LE(12);
  expect(buf.readUInt32LE(16)).toBe(0x4e4f534a);
  return JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8')) as GlbJson;
}

describe('burial dried flower garlands: runtime files', () => {
  it('match the manifest byte for byte (size and sha256) and hold the budgets', () => {
    expect(checkBurialGarlandsManifest(manifest)).toEqual([]);
    let total = 0;
    for (const name of [
      BURIAL_GARLANDS_FILES.model,
      BURIAL_GARLANDS_FILES.albedo,
      BURIAL_GARLANDS_FILES.normal,
      BURIAL_GARLANDS_FILES.orm,
    ]) {
      const buf = read(name);
      const entry = manifest.files[name];
      expect(entry, name).toBeDefined();
      expect(buf.length, name).toBe(entry?.bytes);
      expect(createHash('sha256').update(buf).digest('hex'), name).toBe(entry?.sha256);
      total += buf.length;
    }
    expect(total).toBe(manifest.totalBytes);
  });

  it('is one draw call within its triangle budget, with full PBR attributes, no glow and no embedded image', () => {
    const gltf = readGlbJson(read(BURIAL_GARLANDS_FILES.model));
    const prims = gltf.meshes.flatMap((m) => m.primitives);
    expect(prims.length).toBe(1);
    const prim = prims[0]!;
    const tris = (gltf.accessors[prim.indices]?.count ?? 0) / 3;
    expect(prim.attributes.POSITION).toBeDefined();
    expect(prim.attributes.NORMAL).toBeDefined();
    expect(prim.attributes.TANGENT).toBeDefined();
    expect(prim.attributes.TEXCOORD_0).toBeDefined();
    expect(tris).toBe(manifest.asset.triangles);
    expect(tris).toBeLessThanOrEqual(BURIAL_GARLANDS_BUDGET.maxTriangles);
    expect(gltf.images ?? []).toEqual([]);
    for (const m of gltf.materials ?? []) {
      expect(m.emissiveTexture).toBeUndefined();
      for (const c of m.emissiveFactor ?? [0, 0, 0]) {
        expect(c).toBe(0);
      }
    }
  });

  it('the maps are square WebP files matching manifest.mapSize', () => {
    for (const name of [
      BURIAL_GARLANDS_FILES.albedo,
      BURIAL_GARLANDS_FILES.normal,
      BURIAL_GARLANDS_FILES.orm,
    ]) {
      const buf = read(name);
      expect(buf.subarray(0, 4).toString('ascii'), name).toBe('RIFF');
      expect(buf.subarray(8, 12).toString('ascii'), name).toBe('WEBP');
      const chunk = buf.subarray(12, 16).toString('ascii');
      let width = 0;
      let height = 0;
      if (chunk === 'VP8 ') {
        width = buf.readUInt16LE(26) & 0x3fff;
        height = buf.readUInt16LE(28) & 0x3fff;
      } else if (chunk === 'VP8L') {
        const bits = buf.readUInt32LE(21);
        width = (bits & 0x3fff) + 1;
        height = ((bits >> 14) & 0x3fff) + 1;
      } else if (chunk === 'VP8X') {
        width = 1 + (buf[24]! | (buf[25]! << 8) | (buf[26]! << 16));
        height = 1 + (buf[27]! | (buf[28]! << 8) | (buf[29]! << 16));
      }
      expect(BURIAL_GARLANDS_MAP_SIZES, name).toContain(width);
      expect(height, name).toBe(width);
      expect(width, name).toBe(manifest.mapSize);
    }
  });

  it('the two garlands lie inside the sarcophagus cavity, flanking the mask and below the lid', () => {
    const gltf = readGlbJson(read(BURIAL_GARLANDS_FILES.model));
    const prim = gltf.meshes[0]?.primitives[0];
    const pos = gltf.accessors[prim?.attributes.POSITION ?? -1];
    const node = gltf.nodes?.[0];
    const sc = node?.scale ?? [1, 1, 1];
    const tr = node?.translation ?? [0, 0, 0];
    const min = (pos?.min ?? []).map((c, i) => c * (sc[i] ?? 1) + (tr[i] ?? 0) + (BURIAL_GARLANDS_ORIGIN[i] ?? 0));
    const max = (pos?.max ?? []).map((c, i) => c * (sc[i] ?? 1) + (tr[i] ?? 0) + (BURIAL_GARLANDS_ORIGIN[i] ?? 0));
    const s = BURIAL_SARCOPHAGUS;
    const inner = {
      minX: s.boxCentre[0] - s.boxSize[0] / 2 + s.wallThickness,
      maxX: s.boxCentre[0] + s.boxSize[0] / 2 - s.wallThickness,
      minZ: s.boxCentre[2] - s.boxSize[2] / 2 + s.wallThickness,
      maxZ: s.boxCentre[2] + s.boxSize[2] / 2 - s.wallThickness,
      floorY: s.boxCentre[1] - s.boxSize[1] / 2 + s.bottomThickness,
      rimY: s.boxCentre[1] + s.boxSize[1] / 2,
    };
    expect(min[0]).toBeGreaterThan(inner.minX);
    expect(max[0]).toBeLessThan(inner.maxX);
    expect(min[0]).toBeLessThan(BURIAL_MASK.centre[0] - 0.12);
    expect(max[0]).toBeGreaterThan(BURIAL_MASK.centre[0] + 0.12);
    expect(min[1]).toBeGreaterThan(inner.floorY);
    expect(max[1]).toBeLessThan(inner.rimY);
    expect(min[2]).toBeGreaterThan(inner.minZ);
    expect(max[2]).toBeLessThan(inner.maxZ);
  });
});

describe('burial dried flower garlands loader', () => {
  it('the material uses all three PBR maps, double-sided petals, and no emissive', () => {
    const maps = { albedo: new THREE.Texture(), normal: new THREE.Texture(), orm: new THREE.Texture() };
    const mat = createBurialGarlandsMaterial(maps);
    expect(mat.map).toBe(maps.albedo);
    expect(mat.normalMap).toBe(maps.normal);
    expect(mat.aoMap).toBe(maps.orm);
    expect(mat.roughnessMap).toBe(maps.orm);
    expect(mat.metalnessMap).toBe(maps.orm);
    expect(mat.side).toBe(THREE.DoubleSide);
    expect(mat.emissive.getHex()).toBe(0);
    expect(mat.emissiveMap).toBeNull();
    mat.dispose();
  });

  it('mounting places the garlands at BURIAL_GARLANDS_ORIGIN and hides burial_body_garlands', () => {
    const group = new THREE.Group();
    const standIn = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), new THREE.MeshBasicMaterial());
    standIn.name = BURIAL_GARLANDS_REPLACES[0]!;
    group.add(standIn);
    const other = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), new THREE.MeshBasicMaterial());
    other.name = 'burial_sarcophagus_box';
    group.add(other);
    const model = new THREE.Group();
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), new THREE.MeshBasicMaterial());
    model.add(mesh);
    const mat = new THREE.MeshStandardMaterial();
    const mounted = mountBurialGarlands(group, model, mat);
    expect(mounted).toEqual([mesh]);
    expect(mesh.material).toBe(mat);
    expect(standIn.visible).toBe(false);
    expect(other.visible).toBe(true);
    expect(model.parent).toBe(group);
    expect(model.name).toBe(BURIAL_GARLANDS_LOADED_NAME);
    expect(model.position.toArray()).toEqual([...BURIAL_GARLANDS_ORIGIN]);
  });

  it('hides mounted garlands when the sarcophagus lid is closed and shows them when open', () => {
    const unit = buildBurialUnit();
    const model = new THREE.Group();
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), new THREE.MeshBasicMaterial());
    model.add(mesh);
    const mat = new THREE.MeshStandardMaterial();
    mountBurialGarlands(unit.group, model, mat);
    unit.setLidSlide(0);
    expect(model.visible).toBe(false);
    unit.setLidSlide(0.5);
    expect(model.visible).toBe(true);
    unit.setLidSlide(1);
    expect(model.visible).toBe(true);
    unit.setLidSlide(0);
    expect(model.visible).toBe(false);
    mat.dispose();
    mesh.geometry.dispose();
    unit.dispose();
  });
});
