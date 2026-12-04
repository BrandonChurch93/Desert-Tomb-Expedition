// Tests for the hero gold burial mask's runtime files and loader (in work).  No bpy, no browser.
// The files under public/assets/burial/mask/ are read from disk and held to the manifest and the budgets.

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  BURIAL_MASK_BUDGET,
  BURIAL_MASK_FILES,
  BURIAL_MASK_LOADED_NAME,
  type BurialMaskManifest,
  checkBurialMaskManifest,
  createBurialMaskMaterial,
  mountBurialMask,
} from './loader';

const DIR = new URL('../../../../public/assets/burial/mask/', import.meta.url);
const read = (name: string): Buffer => readFileSync(new URL(name, DIR));
const manifest = JSON.parse(read(BURIAL_MASK_FILES.manifest).toString('utf8')) as BurialMaskManifest;

interface GlbJson {
  meshes: Array<{ primitives: Array<{ indices: number; attributes: Record<string, number>; material?: number }> }>;
  accessors: Array<{ count: number; min?: number[]; max?: number[] }>;
  materials?: Array<{ emissiveFactor?: number[]; emissiveTexture?: unknown }>;
  images?: unknown[];
  textures?: unknown[];
}

function readGlbJson(buf: Buffer): GlbJson {
  expect(buf.readUInt32LE(0)).toBe(0x46546c67); // 'glTF'
  expect(buf.readUInt32LE(4)).toBe(2);
  expect(buf.readUInt32LE(8)).toBe(buf.length);
  const jsonLen = buf.readUInt32LE(12);
  expect(buf.readUInt32LE(16)).toBe(0x4e4f534a); // 'JSON'
  return JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8')) as GlbJson;
}

describe('burial mask runtime files', () => {
  it('match the manifest byte for byte (size and sha256) and hold the budgets', () => {
    expect(checkBurialMaskManifest(manifest)).toEqual([]);
    let total = 0;
    for (const name of [
      BURIAL_MASK_FILES.model,
      BURIAL_MASK_FILES.albedo,
      BURIAL_MASK_FILES.normal,
      BURIAL_MASK_FILES.orm,
    ]) {
      const buf = read(name);
      const entry = manifest.files[name];
      expect(entry, name).toBeDefined();
      expect(buf.length, name).toBe(entry?.bytes);
      expect(createHash('sha256').update(buf).digest('hex'), name).toBe(entry?.sha256);
      total += buf.length;
    }
    expect(total).toBe(manifest.totalBytes);
    expect(total).toBeLessThan(BURIAL_MASK_BUDGET.maxTotalBytes);
    expect(manifest.state).toBe('in work');
  });

  it('the model is one draw call within the triangle budget, with no glow and no picture inside', () => {
    const gltf = readGlbJson(read(BURIAL_MASK_FILES.model));
    const prims = gltf.meshes.flatMap((m) => m.primitives);
    expect(prims.length).toBe(manifest.drawCalls);
    expect(prims.length).toBeLessThanOrEqual(BURIAL_MASK_BUDGET.maxDrawCalls);
    let tris = 0;
    for (const p of prims) {
      tris += (gltf.accessors[p.indices]?.count ?? 0) / 3;
      expect(p.attributes.TEXCOORD_0).toBeDefined();
      expect(p.attributes.NORMAL).toBeDefined();
      expect(p.attributes.TANGENT).toBeDefined();
    }
    expect(tris).toBe(manifest.triangles);
    expect(tris).toBeLessThanOrEqual(BURIAL_MASK_BUDGET.maxTriangles);
    expect(gltf.images ?? []).toEqual([]);
    for (const m of gltf.materials ?? []) {
      expect(m.emissiveTexture).toBeUndefined();
      for (const c of m.emissiveFactor ?? [0, 0, 0]) {
        expect(c).toBe(0);
      }
    }
  });

  it('the model lies face-up at life size: x across, y high, z long, centred on its origin', () => {
    const gltf = readGlbJson(read(BURIAL_MASK_FILES.model));
    const prim = gltf.meshes[0]?.primitives[0];
    const pos = gltf.accessors[prim?.attributes.POSITION ?? -1];
    const min = pos?.min ?? [];
    const max = pos?.max ?? [];
    const size = [0, 1, 2].map((i) => (max[i] ?? 0) - (min[i] ?? 0));
    // manifest boundsSize is the upright build: x across, y deep, z tall -> lying: x, height, length
    expect(size[0]).toBeCloseTo(manifest.boundsSize[0], 3);
    expect(size[1]).toBeCloseTo(manifest.boundsSize[1], 3);
    expect(size[2]).toBeCloseTo(manifest.boundsSize[2], 3);
    for (let i = 0; i < 3; i++) {
      expect((max[i] ?? 0) + (min[i] ?? 0)).toBeCloseTo(0, 3);
    }
    // life size: a head with its hood and collar, not a scaled prop
    expect(size[0]).toBeGreaterThan(0.25);
    expect(size[0]).toBeLessThan(0.45);
    expect(size[2]).toBeGreaterThan(0.33);
    expect(size[2]).toBeLessThan(0.5);
  });

  it('the three maps are 2048 x 2048 eight-bit RGB PNG files', () => {
    for (const name of [BURIAL_MASK_FILES.albedo, BURIAL_MASK_FILES.normal, BURIAL_MASK_FILES.orm]) {
      const buf = read(name);
      expect(buf.subarray(0, 8).toString('hex'), name).toBe('89504e470d0a1a0a');
      expect(buf.readUInt32BE(16), name).toBe(BURIAL_MASK_BUDGET.mapSize);
      expect(buf.readUInt32BE(20), name).toBe(BURIAL_MASK_BUDGET.mapSize);
      expect(buf.readUInt8(24), name).toBe(8);
      expect(buf.readUInt8(25), name).toBe(2);
    }
  });
});

describe('burial mask loader', () => {
  it('checkBurialMaskManifest names every broken budget', () => {
    const bad: BurialMaskManifest = {
      ...manifest,
      triangles: 30_000,
      drawCalls: 5,
      emissive: true,
      mapSize: 1024,
    };
    const problems = checkBurialMaskManifest(bad);
    expect(problems.length).toBe(4);
    const heavy: BurialMaskManifest = {
      ...manifest,
      totalBytes: 11 * 1024 * 1024,
      files: { ...manifest.files, 'mask.glb': { bytes: 11 * 1024 * 1024 - 1, sha256: '' } },
    };
    expect(checkBurialMaskManifest(heavy).length).toBeGreaterThan(0);
  });

  it('the material has all three maps and no glow', () => {
    const maps = { albedo: new THREE.Texture(), normal: new THREE.Texture(), orm: new THREE.Texture() };
    const mat = createBurialMaskMaterial(maps);
    expect(mat.map).toBe(maps.albedo);
    expect(mat.normalMap).toBe(maps.normal);
    expect(mat.aoMap).toBe(maps.orm);
    expect(mat.roughnessMap).toBe(maps.orm);
    expect(mat.metalnessMap).toBe(maps.orm);
    expect(mat.emissive.getHex()).toBe(0);
    expect(mat.emissiveMap).toBeNull();
    mat.dispose();
  });

  it('mounting hides the stand-in, keeps the group pick-up flag working, and uses one material', () => {
    const group = new THREE.Group();
    const standIn = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), new THREE.MeshBasicMaterial());
    group.add(standIn);
    const model = new THREE.Group();
    const part = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), new THREE.MeshBasicMaterial());
    model.add(part);
    const mat = new THREE.MeshStandardMaterial();
    const meshes = mountBurialMask(group, model, mat);
    expect(meshes).toEqual([part]);
    expect(part.material).toBe(mat);
    expect(standIn.visible).toBe(false);
    expect(model.parent).toBe(group);
    expect(model.name).toBe(BURIAL_MASK_LOADED_NAME);
    group.visible = false;
    expect(group.visible).toBe(false);
    expect(model.visible).toBe(true);
  });
});
