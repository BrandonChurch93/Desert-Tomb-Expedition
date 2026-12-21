// The burial chamber's hall and sarcophagus built in Blender (public/assets/burial/chamber/):
// the manifest, its budget, the three meshes, and that the staging in code is hidden without breaking the lid.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildBurialUnit, BURIAL_BOUNDS, BURIAL_SARCOPHAGUS } from '../index';
import {
  BURIAL_CHAMBER_STAGING_MESH_NAMES,
  burialChamberWithinBudget,
  burialLightIntensity,
  hideBurialChamberStaging,
  sealBurialFloorPerimeterSeam,
  sealBurialStarFriezeSeam,
  type BurialChamberManifest,
} from './loader';

const ROOT = resolve(__dirname, '../../../..');
const DIR = resolve(ROOT, 'public/assets/burial/chamber');
const manifest = JSON.parse(readFileSync(resolve(DIR, 'manifest.json'), 'utf8')) as BurialChamberManifest;

interface GlbJson {
  meshes: { primitives: { attributes: Record<string, number>; indices: number; material: number }[] }[];
  accessors: { count: number; type: string; min?: number[]; max?: number[] }[];
  materials: { name: string; emissiveFactor?: number[] }[];
  images?: unknown[];
}

function readGlb(file: string): GlbJson {
  const buf = readFileSync(resolve(DIR, file));
  const len = buf.readUInt32LE(12);
  return JSON.parse(buf.subarray(20, 20 + len).toString('utf8')) as GlbJson;
}

function glbStats(file: string): { triangles: number; min: number[]; max: number[]; json: GlbJson } {
  const json = readGlb(file);
  let triangles = 0;
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const mesh of json.meshes) {
    for (const prim of mesh.primitives) {
      triangles += json.accessors[prim.indices].count / 3;
      const pos = json.accessors[prim.attributes.POSITION];
      for (let i = 0; i < 3; i++) {
        min[i] = Math.min(min[i], pos.min![i]);
        max[i] = Math.max(max[i], pos.max![i]);
      }
    }
  }
  return { triangles, min, max, json };
}

describe('public/assets/burial/chamber (Area 8 hall and sarcophagus, built in Blender)', () => {
  it('lists every file with its true size and sha256, inside the budget of 40,000 triangles and 15 MB', () => {
    let bytes = 0;
    for (const f of manifest.files) {
      const p = resolve(ROOT, f.path);
      expect(existsSync(p), f.path).toBe(true);
      const data = readFileSync(p);
      expect(data.length, f.path).toBe(f.bytes);
      expect(createHash('sha256').update(data).digest('hex'), f.path).toBe(f.sha256);
      bytes += data.length;
    }
    expect(manifest.totals.bytes).toBe(bytes);
    expect(manifest.budget.trianglesMax).toBe(40000);
    expect(manifest.budget.bytesMax).toBe(15 * 1024 * 1024);
    expect(manifest.totals.triangles).toBeLessThanOrEqual(40000);
    expect(bytes + readFileSync(resolve(DIR, 'manifest.json')).length).toBeLessThan(15 * 1024 * 1024);
    expect(burialChamberWithinBudget(manifest)).toBe(true);
  });

  it('holds three meshes with two UV sets, no picture inside a .glb, and the triangles the manifest states', () => {
    let triangles = 0;
    for (const [name, def] of Object.entries(manifest.meshes)) {
      const s = glbStats(def.glb);
      expect(s.triangles, name).toBe(def.triangles);
      expect(s.json.images, name).toBeUndefined();
      for (const mesh of s.json.meshes) {
        for (const prim of mesh.primitives) {
          expect(Object.keys(prim.attributes), name).toEqual(
            expect.arrayContaining(['POSITION', 'NORMAL', 'TEXCOORD_0', 'TEXCOORD_1']),
          );
          expect(Object.keys(manifest.materials)).toContain(s.json.materials[prim.material].name);
        }
      }
      for (const m of s.json.materials) {
        expect(m.emissiveFactor ?? [0, 0, 0], `${name} ${m.name}`).toEqual([0, 0, 0]);
      }
      triangles += s.triangles;
    }
    expect(triangles).toBe(manifest.totals.triangles);
    expect(Object.keys(manifest.meshes).sort()).toEqual([
      'burial_chamber',
      'burial_sarcophagus_base',
      'burial_sarcophagus_lid',
      'burial_sarcophagus_lock',
    ]);
  });

  it('states zero emissive on every material and a map set of albedo, normal and orm for each', () => {
    for (const [name, def] of Object.entries(manifest.materials)) {
      expect(def.emissive, name).toEqual([0, 0, 0]);
      for (const kind of ['albedo', 'normal', 'orm'] as const) {
        expect(existsSync(resolve(DIR, def[kind])), `${name} ${kind}`).toBe(true);
      }
    }
    expect(manifest.light.uvSet).toBe(1);
    expect(existsSync(resolve(DIR, manifest.light.file))).toBe(true);
  });

  it('stands inside the bounds of area 8 in world/layout.json, the lid a mesh of its own about its rest centre', () => {
    const hall = glbStats(manifest.meshes.burial_chamber.glb);
    const eps = 1e-3;
    for (let i = 0; i < 3; i++) {
      expect(hall.min[i]).toBeGreaterThanOrEqual(BURIAL_BOUNDS.min[i] - eps);
      expect(hall.max[i]).toBeLessThanOrEqual(BURIAL_BOUNDS.max[i] + eps);
    }
    expect(hall.min[0]).toBeCloseTo(BURIAL_BOUNDS.min[0], 3);
    expect(hall.max[0]).toBeCloseTo(BURIAL_BOUNDS.max[0], 3);
    expect(hall.min[1]).toBeCloseTo(BURIAL_BOUNDS.min[1], 3);
    expect(hall.max[1]).toBeCloseTo(BURIAL_BOUNDS.max[1], 3);

    expect(manifest.meshes.burial_sarcophagus_lid.moves).toBe(true);
    expect(manifest.meshes.burial_sarcophagus_base.moves).toBe(false);
    expect(manifest.lid.restCentre).toEqual([...BURIAL_SARCOPHAGUS.lidRestCentre]);
    const lid = glbStats(manifest.meshes.burial_sarcophagus_lid.glb);
    const half = BURIAL_SARCOPHAGUS.lidSize.map((v) => v / 2);
    // CHOSEN: the lid's rim overhangs the layout's 1.5 x 2.75 box by at most 0.04 a side; its height is the layout's.
    for (let i = 0; i < 3; i++) {
      const over = i === 1 ? eps : 0.04;
      expect(lid.min[i]).toBeGreaterThanOrEqual(-half[i] - over);
      expect(lid.max[i]).toBeLessThanOrEqual(half[i] + over);
    }
    expect(lid.max[1] - lid.min[1]).toBeCloseTo(BURIAL_SARCOPHAGUS.lidSize[1], 3);

    const base = glbStats(manifest.meshes.burial_sarcophagus_base.glb);
    expect(base.min[1]).toBeCloseTo(BURIAL_SARCOPHAGUS.boxCentre[1] - BURIAL_SARCOPHAGUS.boxSize[1] / 2, 3);
    expect(base.max[1]).toBeCloseTo(BURIAL_SARCOPHAGUS.boxCentre[1] + BURIAL_SARCOPHAGUS.boxSize[1] / 2, 3);
  });

  it('mounts the south-wall bronze sconce clear of the west doorway jamb and flush with the inner south wall', () => {
    const buf = readFileSync(resolve(DIR, manifest.meshes.burial_chamber.glb));
    const jsonLen = buf.readUInt32LE(12);
    const gltf = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8')) as GlbJson & {
      bufferViews: { byteOffset?: number; byteStride?: number }[];
      accessors: { bufferView: number; byteOffset?: number; count: number }[];
    };
    const binStart = 20 + jsonLen + 8;
    const bronzePrim = gltf.meshes[0].primitives.find(
      (p) => gltf.materials[p.material].name === 'burial_bronze',
    );
    expect(bronzePrim).toBeDefined();
    const posAcc = gltf.accessors[bronzePrim!.attributes.POSITION];
    const bv = gltf.bufferViews[posAcc.bufferView];
    const offset = binStart + (bv.byteOffset ?? 0) + (posAcc.byteOffset ?? 0);
    const stride = bv.byteStride ?? 12;

    let sconceCount = 0;
    let maxX = -Infinity;
    let maxZ = -Infinity;
    for (let i = 0; i < posAcc.count; i++) {
      const x = buf.readFloatLE(offset + i * stride);
      const z = buf.readFloatLE(offset + i * stride + 8);
      if (z > -105.5) {
        sconceCount++;
        if (x > maxX) maxX = x;
        if (z > maxZ) maxZ = z;
      }
    }
    expect(sconceCount).toBe(260);
    expect(maxX).toBeLessThanOrEqual(-1.65);
    expect(maxZ).toBeLessThanOrEqual(-105.02 + 1e-4);
  });

  it('hides only the staging it stands in for, and the lid still slides with a built lid hung under its group', () => {
    const unit = buildBurialUnit({ seed: 8080, tier: 'rough' });
    const hidden = hideBurialChamberStaging(unit.meshes);
    expect([...hidden].sort()).toEqual([...BURIAL_CHAMBER_STAGING_MESH_NAMES].sort());
    for (const m of unit.meshes) {
      expect(m.visible, m.name).toBe(!BURIAL_CHAMBER_STAGING_MESH_NAMES.includes(m.name));
    }
    expect(unit.maskGroup.visible).toBe(true);
    expect(unit.meshes.find((m) => m.name === 'burial_sarcophagus_lock')?.visible).toBe(false);

    const builtLid = new THREE.Group();
    unit.sarcophagusLid.add(builtLid);
    unit.setLidSlide(0);
    unit.group.updateMatrixWorld(true);
    const rest = new THREE.Vector3().setFromMatrixPosition(builtLid.matrixWorld);
    expect(rest.toArray()).toEqual([...BURIAL_SARCOPHAGUS.lidRestCentre]);
    unit.setLidSlide(1);
    unit.group.updateMatrixWorld(true);
    const open = new THREE.Vector3().setFromMatrixPosition(builtLid.matrixWorld);
    expect(open.x - rest.x).toBeCloseTo(BURIAL_SARCOPHAGUS.lidMaxSlideX, 6);
    expect(open.y).toBe(rest.y);
    expect(open.z).toBe(rest.z);
    unit.setMaskTaken(true);
    expect(unit.maskGroup.visible).toBe(false);
    unit.dispose();
  });

  it('shows no baked firelight while the fires are unlit, and keeps the staging in Node', async () => {
    expect(burialLightIntensity(manifest.light.scale, false)).toBe(0);
    expect(burialLightIntensity(manifest.light.scale, true)).toBeGreaterThan(0);
    expect(burialLightIntensity(manifest.light.scale, true, 0.5)).toBeCloseTo(
      burialLightIntensity(manifest.light.scale, true) / 2,
      9,
    );
    const unit = buildBurialUnit({ seed: 1, tier: 'rough' });
    expect(await unit.chamberReady).toBeNull();
    expect(unit.meshes.every((m) => m.userData.hiddenBy === undefined)).toBe(true);
    unit.dispose();
  });

  it('seals the burial_star frieze seam at load time and fails loudly if moved count !== 8', () => {
    const buf = readFileSync(resolve(DIR, 'burial_chamber.glb'));
    const jsonLen = buf.readUInt32LE(12);
    const json = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8')) as {
      meshes: { primitives: { attributes: Record<string, number>; material: number }[] }[];
      materials: { name: string }[];
      accessors: { bufferView: number; byteOffset?: number; count: number; type: string }[];
      bufferViews: { byteOffset?: number }[];
    };
    const binStart = 20 + jsonLen + 8;
    const starMatIdx = json.materials.findIndex((m) => m.name === 'burial_star');
    expect(starMatIdx).toBeGreaterThanOrEqual(0);
    const prim = json.meshes[0].primitives.find((p) => p.material === starMatIdx);
    expect(prim).toBeDefined();

    const readFloatAttr = (accIdx: number, itemSize: number): Float32Array => {
      const acc = json.accessors[accIdx];
      const bv = json.bufferViews[acc.bufferView];
      const start = binStart + (bv.byteOffset ?? 0) + (acc.byteOffset ?? 0);
      const out = new Float32Array(acc.count * itemSize);
      for (let i = 0; i < out.length; i++) out[i] = buf.readFloatLE(start + i * 4);
      return out;
    };

    const makeStarGeo = (): THREE.BufferGeometry => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(readFloatAttr(prim!.attributes.POSITION, 3), 3));
      g.setAttribute('normal', new THREE.BufferAttribute(readFloatAttr(prim!.attributes.NORMAL, 3), 3));
      g.setAttribute('uv', new THREE.BufferAttribute(readFloatAttr(prim!.attributes.TEXCOORD_0, 2), 2));
      g.setAttribute('uv1', new THREE.BufferAttribute(readFloatAttr(prim!.attributes.TEXCOORD_1, 2), 2));
      return g;
    };

    const geo = makeStarGeo();
    const posBefore = Float32Array.from(geo.getAttribute('position').array as Float32Array);
    const uvBefore = Float32Array.from(geo.getAttribute('uv').array as Float32Array);
    const uv1Before = Float32Array.from(geo.getAttribute('uv1').array as Float32Array);
    const norm = geo.getAttribute('normal');

    const moved = sealBurialStarFriezeSeam(geo);
    expect(moved).toBe(8);

    const pos = geo.getAttribute('position');
    const uv = geo.getAttribute('uv');
    const uv1 = geo.getAttribute('uv1');
    let west = 0;
    let east = 0;
    let north = 0;
    let south = 0;
    let untouchedTop = 0;

    for (let i = 0; i < pos.count; i++) {
      const y0 = posBefore[i * 3 + 1];
      const ny = norm.getY(i);
      if (Math.abs(ny) < 0.01 && Math.abs(y0 - -0.5) < 0.001) {
        // Bottom wall vertex: extended to y = -0.78 and nudged 2 mm outward along wall normal
        expect(pos.getY(i)).toBeCloseTo(-0.78, 5);
        const nx = norm.getX(i);
        const nz = norm.getZ(i);
        if (nx > 0.5) {
          expect(pos.getX(i)).toBeCloseTo(-3.127, 5);
          west++;
        } else if (nx < -0.5) {
          expect(pos.getX(i)).toBeCloseTo(3.127, 5);
          east++;
        } else if (nz > 0.5) {
          expect(pos.getZ(i)).toBeCloseTo(-112.502, 5);
          north++;
        } else if (nz < -0.5) {
          expect(pos.getZ(i)).toBeCloseTo(-105.018, 5);
          south++;
        }
      } else {
        // Top wall & ceiling vertices must be completely untouched
        expect(pos.getX(i)).toBe(posBefore[i * 3]);
        expect(pos.getY(i)).toBe(posBefore[i * 3 + 1]);
        expect(pos.getZ(i)).toBe(posBefore[i * 3 + 2]);
        expect(uv.getX(i)).toBe(uvBefore[i * 2]);
        expect(uv.getY(i)).toBe(uvBefore[i * 2 + 1]);
        expect(uv1.getX(i)).toBe(uv1Before[i * 2]);
        expect(uv1.getY(i)).toBe(uv1Before[i * 2 + 1]);
        untouchedTop++;
      }
    }
    expect({ west, east, north, south, untouchedTop }).toEqual({
      west: 2,
      east: 2,
      north: 2,
      south: 2,
      untouchedTop: 12,
    });

    // Fail loudly if moved count !== 8 (0 on already-sealed geo, 7 if one bottom vertex is shifted)
    expect(() => sealBurialStarFriezeSeam(geo)).toThrow(/expected 8 bottom wall vertices, moved 0/);
    const geo7 = makeStarGeo();
    const p7 = geo7.getAttribute('position');
    const n7 = geo7.getAttribute('normal');
    for (let i = 0; i < p7.count; i++) {
      if (Math.abs(n7.getY(i)) < 0.01 && Math.abs(p7.getY(i) - -0.5) < 0.001) {
        p7.setY(i, -0.4);
        break;
      }
    }
    expect(() => sealBurialStarFriezeSeam(geo7)).toThrow(/expected 8 bottom wall vertices, moved 7/);
    geo.dispose();
    geo7.dispose();
  });

  it('seals the burial_stone floor perimeter T-junctions at load time and fails loudly if corner count !== 4', () => {
    const buf = readFileSync(resolve(DIR, 'burial_chamber.glb'));
    const jsonLen = buf.readUInt32LE(12);
    const json = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8')) as {
      meshes: { primitives: { attributes: Record<string, number>; material: number }[] }[];
      materials: { name: string }[];
      accessors: { bufferView: number; byteOffset?: number; count: number; type: string }[];
      bufferViews: { byteOffset?: number }[];
    };
    const binStart = 20 + jsonLen + 8;
    const stoneMatIdx = json.materials.findIndex((m) => m.name === 'burial_stone');
    expect(stoneMatIdx).toBeGreaterThanOrEqual(0);
    const prim = json.meshes[0].primitives.find((p) => p.material === stoneMatIdx);
    expect(prim).toBeDefined();

    const readFloatAttr = (accIdx: number, itemSize: number): Float32Array => {
      const acc = json.accessors[accIdx];
      const bv = json.bufferViews[acc.bufferView];
      const start = binStart + (bv.byteOffset ?? 0) + (acc.byteOffset ?? 0);
      const out = new Float32Array(acc.count * itemSize);
      for (let i = 0; i < out.length; i++) out[i] = buf.readFloatLE(start + i * 4);
      return out;
    };

    const makeStoneGeo = (): THREE.BufferGeometry => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(readFloatAttr(prim!.attributes.POSITION, 3), 3));
      g.setAttribute('normal', new THREE.BufferAttribute(readFloatAttr(prim!.attributes.NORMAL, 3), 3));
      g.setAttribute('uv', new THREE.BufferAttribute(readFloatAttr(prim!.attributes.TEXCOORD_0, 2), 2));
      g.setAttribute('uv1', new THREE.BufferAttribute(readFloatAttr(prim!.attributes.TEXCOORD_1, 2), 2));
      return g;
    };

    const geo = makeStoneGeo();
    const posBefore = Float32Array.from(geo.getAttribute('position').array as Float32Array);
    const uvBefore = Float32Array.from(geo.getAttribute('uv').array as Float32Array);
    const uv1Before = Float32Array.from(geo.getAttribute('uv1').array as Float32Array);
    const norm = geo.getAttribute('normal');

    const moved = sealBurialFloorPerimeterSeam(geo);
    expect(moved).toBe(4);

    const pos = geo.getAttribute('position');
    const uv = geo.getAttribute('uv');
    const uv1 = geo.getAttribute('uv1');
    let movedCorners = 0;
    let untouched = 0;

    for (let i = 0; i < pos.count; i++) {
      const x0 = posBefore[i * 3];
      const y0 = posBefore[i * 3 + 1];
      const z0 = posBefore[i * 3 + 2];
      const isCorner =
        norm.getY(i) > 0.9 &&
        Math.abs(y0 - -3.5) < 0.001 &&
        Math.abs(Math.abs(x0) - 3.125) < 0.001 &&
        (Math.abs(z0 - -112.5) < 0.001 || Math.abs(z0 - -105.0) < 0.001);
      if (isCorner) {
        expect(pos.getY(i)).toBe(-3.5);
        expect(pos.getX(i)).toBeCloseTo(x0 < 0 ? -3.175 : 3.175, 5);
        expect(pos.getZ(i)).toBeCloseTo(z0 < -108.75 ? -112.55 : -105.0, 5);
        expect(uv1.getX(i)).toBeGreaterThan(0);
        expect(uv1.getX(i)).toBeLessThan(1);
        expect(uv1.getY(i)).toBeGreaterThan(0);
        expect(uv1.getY(i)).toBeLessThan(1);
        movedCorners++;
      } else {
        expect(pos.getX(i)).toBe(x0);
        expect(pos.getY(i)).toBe(y0);
        expect(pos.getZ(i)).toBe(z0);
        expect(uv.getX(i)).toBe(uvBefore[i * 2]);
        expect(uv.getY(i)).toBe(uvBefore[i * 2 + 1]);
        expect(uv1.getX(i)).toBe(uv1Before[i * 2]);
        expect(uv1.getY(i)).toBe(uv1Before[i * 2 + 1]);
        untouched++;
      }
    }
    expect(movedCorners).toBe(4);
    expect(untouched).toBe(pos.count - 4);

    // Fail loudly if corner count !== 4 (0 on already-sealed geo, 3 if one corner is shifted)
    expect(() => sealBurialFloorPerimeterSeam(geo)).toThrow(/expected 4 floor corner vertices, found 0/);
    const geo3 = makeStoneGeo();
    const p3 = geo3.getAttribute('position');
    const n3 = geo3.getAttribute('normal');
    for (let i = 0; i < p3.count; i++) {
      if (n3.getY(i) > 0.9 && Math.abs(p3.getY(i) - -3.5) < 0.001) {
        p3.setX(i, 0);
        break;
      }
    }
    expect(() => sealBurialFloorPerimeterSeam(geo3)).toThrow(/expected 4 floor corner vertices, found 3/);
    geo.dispose();
    geo3.dispose();
  });
});
