// Unit tests for the Entry Ramp's made shafts of daylight (part ramp.daylight-shafts, Ruling 538mi item 5):
// the shipped files hold what the loader drew in code until now, to the number, and the mesh that carries them
// reads as built, not as a stand-in.

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { describe, expect, it } from 'vitest';
import { isDrawnAsStandIn, resolveObjectPartId } from '../../parts/register';
import {
  RAMP_DAY_SHAFTS_GLB_URL,
  RAMP_DAY_SHAFTS_MAP_URL,
  RAMP_DAY_SHAFTS_NODE,
  RAMP_DAY_SHAFTS_PART_ID,
  adoptRampDayShaftsMade,
  prepareRampDayShaftMap,
  rampDayShaftsGeometryFrom,
} from './dayShaftsMade';
import { RAMP_DAY_SHAFT, rampShaftProfile } from './loader';

// pngjs ships no type file; the tools use it from plain .mjs. Here it is asked for by name and given the one
// shape this test reads (8-bit RGBA, row by row from the top).
const { PNG } = createRequire(import.meta.url)('pngjs') as {
  PNG: { sync: { read(file: Buffer): { width: number; height: number; data: Uint8Array } } };
};

const ROOT = resolve(__dirname, '../../..');
const GLB = resolve(ROOT, `public${RAMP_DAY_SHAFTS_GLB_URL}`);
const MAP = resolve(ROOT, `public${RAMP_DAY_SHAFTS_MAP_URL}`);

interface Glb {
  json: {
    nodes: { name: string; mesh?: number }[];
    meshes: { name: string; primitives: { attributes: Record<string, number>; indices: number }[] }[];
    accessors: { bufferView: number; componentType: number; count: number; type: string }[];
    bufferViews: { byteOffset: number; byteLength: number }[];
  };
  bin: Buffer;
}

function readGlb(path: string): Glb {
  const buf = readFileSync(path);
  const jsonLen = buf.readUInt32LE(12);
  const json = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));
  const binStart = 20 + jsonLen + 8;
  return { json, bin: buf.subarray(binStart, binStart + buf.readUInt32LE(20 + jsonLen)) };
}

function accessorValues(glb: Glb, index: number): number[] {
  const acc = glb.json.accessors[index];
  const view = glb.json.bufferViews[acc.bufferView];
  const per = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[acc.type] ?? 1;
  const out: number[] = [];
  for (let i = 0; i < acc.count * per; i++) {
    out.push(
      acc.componentType === 5126
        ? glb.bin.readFloatLE(view.byteOffset + i * 4)
        : glb.bin.readUInt16LE(view.byteOffset + i * 2),
    );
  }
  return out;
}

/** The sheets as `createRampDayShafts()` built them in code before this ruling, kept here as the yardstick. */
function sheetsInCode(): { positions: number[]; uvs: number[]; indices: number[] } {
  const src = new THREE.Vector3(...RAMP_DAY_SHAFT.source);
  const tgt = new THREE.Vector3(...RAMP_DAY_SHAFT.target);
  const axis = tgt.clone().sub(src).normalize();
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const side = new THREE.Vector3();
  for (let k = 0; k < RAMP_DAY_SHAFT.sheets; k++) {
    const t = k - (RAMP_DAY_SHAFT.sheets - 1) / 2;
    side.set(1, 0, 0).applyAxisAngle(axis, t * 0.10).normalize();
    const a = src.clone().addScaledVector(side, t * 0.02);
    const b = tgt.clone().addScaledVector(side, t * 0.05);
    const wa = 0.40;
    const wb = 1.08;
    const base = positions.length / 3;
    for (const [p, w, v] of [
      [a, -wa, 0],
      [a, wa, 0],
      [b, wb, 1],
      [b, -wb, 1],
    ] as [THREE.Vector3, number, number][]) {
      positions.push(p.x + side.x * w, p.y + side.y * w, p.z + side.z * w);
      uvs.push(w < 0 ? 0 : 1, v);
    }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  return { positions, uvs, indices };
}

function madeGeometry(): THREE.BufferGeometry {
  const glb = readGlb(GLB);
  const prim = glb.json.meshes[0].primitives[0];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(accessorValues(glb, prim.attributes.POSITION), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(accessorValues(glb, prim.attributes.TEXCOORD_0), 2));
  g.setIndex(accessorValues(glb, prim.indices));
  return g;
}

describe('src/world/ramp/dayShaftsMade (the made shafts of daylight, Ruling 538mi)', () => {
  it('ships one node with the three sheets exactly where the code drew them', () => {
    const glb = readGlb(GLB);
    expect(glb.json.nodes.map((n) => n.name)).toEqual([RAMP_DAY_SHAFTS_NODE]);
    expect(glb.json.meshes).toHaveLength(1);
    const prim = glb.json.meshes[0].primitives[0];
    expect(Object.keys(prim.attributes).sort()).toEqual(['POSITION', 'TEXCOORD_0']);
    const want = sheetsInCode();
    const pos = accessorValues(glb, prim.attributes.POSITION);
    const uv = accessorValues(glb, prim.attributes.TEXCOORD_0);
    expect(pos).toHaveLength(12 * 3);
    expect(accessorValues(glb, prim.indices)).toEqual(want.indices);
    expect(want.indices).toHaveLength(6 * 3);
    expect(uv).toEqual(want.uvs);
    let worst = 0;
    for (let i = 0; i < pos.length; i++) worst = Math.max(worst, Math.abs(pos[i] - want.positions[i]));
    // float32 in the file against float64 in code: under a hundredth of a millimetre
    expect(worst).toBeLessThan(1e-5);
  });

  it('ships a 128 x 128 map equal, value for value, to what the code computed', () => {
    const png = PNG.sync.read(readFileSync(MAP));
    expect([png.width, png.height]).toEqual([128, 128]);
    let different = 0;
    for (let y = 0; y < 128; y++) {
      const vf = y / 127;
      for (let x = 0; x < 128; x++) {
        const p = rampShaftProfile(x / 127, vf);
        const i = (y * 128 + x) * 4;
        const want = [
          Math.round(255 * p * 1.0),
          Math.round(255 * p * (0.91 - 0.05 * vf)),
          Math.round(255 * p * (0.72 - 0.10 * vf)),
          255,
        ];
        for (let c = 0; c < 4; c++) if (png.data[i + c] !== want[c]) different++;
      }
    }
    expect(different).toBe(0);
  });

  it('reads as a stand-in with nothing on it, and as built once the made sheets and map are on', () => {
    const material = new THREE.MeshBasicMaterial();
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
    mesh.name = RAMP_DAY_SHAFTS_NODE;
    mesh.userData = { unit: 'ramp', areaId: '3', baked: true };
    expect(resolveObjectPartId(mesh)).toBeNull();
    expect(isDrawnAsStandIn(mesh, resolveObjectPartId(mesh))).toBe(true);

    const map = new THREE.Texture({ width: 128, height: 128 } as unknown as HTMLImageElement);
    const made = { geometry: madeGeometry(), map: prepareRampDayShaftMap(map) };
    adoptRampDayShaftsMade(mesh, material, made);

    expect(mesh.geometry).toBe(made.geometry);
    expect(mesh.geometry.type).toBe('BufferGeometry');
    expect(mesh.geometry.getAttribute('position').count).toBe(12);
    expect(mesh.geometry.getAttribute('uv').count).toBe(12);
    expect(material.map).toBe(map);
    expect(map.colorSpace).toBe(THREE.NoColorSpace);
    expect(map.flipY).toBe(false);
    expect(map.generateMipmaps).toBe(false);
    expect(map.minFilter).toBe(THREE.LinearFilter);
    expect(mesh.userData.unit).toBe('ramp');
    expect(resolveObjectPartId(mesh)).toBe(RAMP_DAY_SHAFTS_PART_ID);
    expect(isDrawnAsStandIn(mesh, resolveObjectPartId(mesh))).toBe(false);
  });

  it('finds the sheets in a loaded file by name and refuses a file without them', () => {
    const scene = new THREE.Group();
    const other = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial());
    other.name = 'something_else';
    scene.add(other);
    expect(() => rampDayShaftsGeometryFrom(scene)).toThrow(/no mesh named/);
    const sheets = new THREE.Mesh(madeGeometry(), new THREE.MeshBasicMaterial());
    sheets.name = RAMP_DAY_SHAFTS_NODE;
    scene.add(sheets);
    expect(rampDayShaftsGeometryFrom(scene)).toBe(sheets.geometry);
  });

  it('takes the sheets out of the shipped file as the real GLTF loader hands it over', async () => {
    const buf = readFileSync(GLB);
    const gltf = await new GLTFLoader().parseAsync(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '');
    // the loader gives each name out once; the file's own name stays beside it in userData.name
    const names: string[] = [];
    gltf.scene.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) names.push(String(o.userData.name));
    });
    expect(names).toEqual([RAMP_DAY_SHAFTS_NODE]);
    const sheets = rampDayShaftsGeometryFrom(gltf.scene);
    expect(sheets.type).toBe('BufferGeometry');
    expect(Array.from(sheets.getAttribute('position').array)).toEqual(Array.from(madeGeometry().getAttribute('position').array));
    expect(Array.from(sheets.getAttribute('uv').array)).toEqual(Array.from(madeGeometry().getAttribute('uv').array));
    expect(sheets.getIndex()?.count).toBe(18);
  });

  it('draws nothing of the shafts in code any more, and lists the made files in the part row', () => {
    const loader = readFileSync(resolve(ROOT, 'src/world/ramp/loader.ts'), 'utf8');
    const start = loader.indexOf('function createRampDayShafts()');
    const end = loader.indexOf("mesh.name = 'ramp_day_shafts_baked'");
    expect(start).toBeGreaterThan(0);
    expect(end).toBeGreaterThan(start);
    const body = loader.slice(start, end);
    expect(body).not.toContain('DataTexture');
    expect(body).not.toContain('rampShaftProfile(');
    expect(body).not.toContain('Float32BufferAttribute');
    expect(loader).toContain('adoptRampDayShaftsMade(shafts.mesh, shafts.material, dayShaftsMade);');

    const parts = JSON.parse(readFileSync(resolve(ROOT, 'parts/PARTS.json'), 'utf8')) as {
      units: Record<string, { parts: { id: string; state: string; method: string; files: { path: string; sha256: string; bytes: number }[] }[] }>;
    };
    const row = parts.units.ramp.parts.find((p) => p.id === RAMP_DAY_SHAFTS_PART_ID);
    expect(row?.state).toBe('built');
    expect(row?.method).toBe('mesh');
    expect(row?.files.map((f) => f.path)).toEqual([
      `public${RAMP_DAY_SHAFTS_GLB_URL}`,
      `public${RAMP_DAY_SHAFTS_MAP_URL}`,
    ]);
    for (const f of row?.files ?? []) {
      const buf = readFileSync(resolve(ROOT, f.path));
      expect(buf.length).toBe(f.bytes);
      expect(createHash('sha256').update(buf).digest('hex')).toBe(f.sha256);
    }
  });
});
