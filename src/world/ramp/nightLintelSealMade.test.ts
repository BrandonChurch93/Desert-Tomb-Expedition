// Unit tests for the Entry Ramp's made night seal over the bottom doorway (part ramp.night-lintel-seal, lead order
// 538mx): the shipped files hold what the loader drew in code until now (same place, same size, same colour), the
// mesh that carries them reads as built, not as a stand-in, and it is still shown in the night escape only.

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { describe, expect, it } from 'vitest';
import { isDrawnAsStandIn, resolveObjectPartId } from '../../parts/register';
import {
  RAMP_NIGHT_LINTEL_SEAL_GLB_URL,
  RAMP_NIGHT_LINTEL_SEAL_MAP_URL,
  RAMP_NIGHT_LINTEL_SEAL_NODE,
  RAMP_NIGHT_LINTEL_SEAL_PART_ID,
  RAMP_NIGHT_LINTEL_SEAL_PLACE,
  mountRampNightLintelSeal,
  prepareRampNightLintelSealMap,
  rampNightLintelSealGeometryFrom,
} from './nightLintelSealMade';
import { RAMP_BOUNDS } from './spec';

// pngjs ships no type file; the tools use it from plain .mjs. Here it is asked for by name and given the one
// shape this test reads (8-bit RGBA, row by row from the top).
const { PNG } = createRequire(import.meta.url)('pngjs') as {
  PNG: { sync: { read(file: Buffer): { width: number; height: number; data: Uint8Array } } };
};

const ROOT = resolve(__dirname, '../../..');
const GLB = resolve(ROOT, `public${RAMP_NIGHT_LINTEL_SEAL_GLB_URL}`);
const MAP = resolve(ROOT, `public${RAMP_NIGHT_LINTEL_SEAL_MAP_URL}`);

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

/** The strip as the loader built it in code before this order, kept here as the yardstick. */
function stripInCode(): THREE.PlaneGeometry {
  return new THREE.PlaneGeometry(RAMP_BOUNDS.width + 0.06, 0.24);
}

async function shippedScene(): Promise<THREE.Object3D> {
  const buf = readFileSync(GLB);
  const gltf = await new GLTFLoader().parseAsync(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '');
  return gltf.scene;
}

describe('src/world/ramp/nightLintelSealMade (the made night seal over the bottom doorway, order 538mx)', () => {
  it('ships one node with the strip of the size, the points and the order the code drew', () => {
    const glb = readGlb(GLB);
    expect(glb.json.nodes.map((n) => n.name)).toEqual([RAMP_NIGHT_LINTEL_SEAL_NODE]);
    expect(glb.json.meshes).toHaveLength(1);
    const prim = glb.json.meshes[0].primitives[0];
    expect(Object.keys(prim.attributes).sort()).toEqual(['NORMAL', 'POSITION', 'TEXCOORD_0']);
    const want = stripInCode();
    const pos = accessorValues(glb, prim.attributes.POSITION);
    expect(pos).toHaveLength(4 * 3);
    // the file holds float32, as the graphics card gets them from the code's strip too
    expect(pos).toEqual(Array.from(want.getAttribute('position').array));
    expect(accessorValues(glb, prim.attributes.NORMAL)).toEqual(Array.from(want.getAttribute('normal').array));
    expect(accessorValues(glb, prim.attributes.TEXCOORD_0)).toEqual(Array.from(want.getAttribute('uv').array));
    expect(accessorValues(glb, prim.indices)).toEqual(Array.from(want.getIndex()?.array ?? []));
    const xs = pos.filter((_, i) => i % 3 === 0);
    const ys = pos.filter((_, i) => i % 3 === 1);
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(4.56, 5);
    expect(Math.max(...ys) - Math.min(...ys)).toBeCloseTo(0.24, 5);
  });

  it('ships its own map: 8 x 8, every texel the colour the code used (0x1b1008), opaque', () => {
    const png = PNG.sync.read(readFileSync(MAP));
    expect([png.width, png.height]).toEqual([8, 8]);
    let different = 0;
    for (let i = 0; i < 8 * 8; i++) {
      const want = [0x1b, 0x10, 0x08, 255];
      for (let c = 0; c < 4; c++) if (png.data[i * 4 + c] !== want[c]) different++;
    }
    expect(different).toBe(0);
  });

  it('takes the strip out of the shipped file as the real GLTF loader hands it over', async () => {
    const scene = await shippedScene();
    // the loader gives each name out once; the file's own name stays beside it in userData.name
    const names: string[] = [];
    scene.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) names.push(String(o.userData.name));
    });
    expect(names).toEqual([RAMP_NIGHT_LINTEL_SEAL_NODE]);
    const strip = rampNightLintelSealGeometryFrom(scene);
    const want = stripInCode();
    expect(strip.type).toBe('BufferGeometry');
    expect(Array.from(strip.getAttribute('position').array)).toEqual(Array.from(want.getAttribute('position').array));
    expect(Array.from(strip.getAttribute('uv').array)).toEqual(Array.from(want.getAttribute('uv').array));
    expect(strip.getIndex()?.count).toBe(6);
  });

  it('refuses a file without the strip', () => {
    const scene = new THREE.Group();
    const other = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial());
    other.name = 'something_else';
    scene.add(other);
    expect(() => rampNightLintelSealGeometryFrom(scene)).toThrow(/no mesh named/);
  });

  it('stands in the same place, hidden until night, and reads as built where the code-drawn strip was a stand-in', async () => {
    // as it was: a strip made in code, no map, no part row
    const old = new THREE.Mesh(stripInCode(), new THREE.MeshBasicMaterial({ color: 0x1b1008 }));
    old.name = RAMP_NIGHT_LINTEL_SEAL_NODE;
    old.userData = { unit: 'ramp', areaId: '3', baked: true };
    expect(resolveObjectPartId(old)).toBeNull();
    expect(isDrawnAsStandIn(old, resolveObjectPartId(old))).toBe(true);

    const map = prepareRampNightLintelSealMap(new THREE.Texture({ width: 8, height: 8 } as unknown as HTMLImageElement));
    const seal = mountRampNightLintelSeal({ geometry: rampNightLintelSealGeometryFrom(await shippedScene()), map });
    expect(seal.mesh.name).toBe(RAMP_NIGHT_LINTEL_SEAL_NODE);
    expect(seal.mesh.position.toArray()).toEqual([0, 0.72, -27.48]);
    expect([...RAMP_NIGHT_LINTEL_SEAL_PLACE]).toEqual([0, 0.72, -27.48]);
    expect(seal.mesh.scale.toArray()).toEqual([1, 1, 1]);
    expect(seal.mesh.rotation.toArray().slice(0, 3)).toEqual([0, 0, 0]);
    expect(seal.mesh.visible).toBe(false);
    expect(seal.material.map).toBe(map);
    expect(seal.material.color.getHex()).toBe(0xffffff);
    expect(seal.material.side).toBe(THREE.FrontSide);
    expect(seal.material.fog).toBe(false);
    expect(seal.material.transparent).toBe(false);
    expect(map.colorSpace).toBe(THREE.SRGBColorSpace);
    expect(map.flipY).toBe(false);
    expect(map.generateMipmaps).toBe(false);
    expect(seal.mesh.userData).toMatchObject({ unit: 'ramp', areaId: '3', baked: true });
    expect(resolveObjectPartId(seal.mesh)).toBe(RAMP_NIGHT_LINTEL_SEAL_PART_ID);
    expect(isDrawnAsStandIn(seal.mesh, resolveObjectPartId(seal.mesh))).toBe(false);
  });

  it('draws nothing of the seal in code any more, keeps the night-only rule, and lists the made files in the part row', () => {
    const loader = readFileSync(resolve(ROOT, 'src/world/ramp/loader.ts'), 'utf8');
    expect(loader).not.toContain('new THREE.PlaneGeometry(RAMP_BOUNDS.width + 0.06, 0.24)');
    expect(loader).not.toContain('0x1b1008');
    expect(loader).toContain('const nightLintelSeal = mountRampNightLintelSeal(nightLintelSealMade);');
    expect(loader).toContain('nightLintelSeal.mesh.visible = day <= 0.001;');

    const parts = JSON.parse(readFileSync(resolve(ROOT, 'parts/PARTS.json'), 'utf8')) as {
      units: Record<string, { parts: { id: string; state: string; method: string; files: { path: string; sha256: string; bytes: number }[] }[] }>;
    };
    const row = parts.units.ramp.parts.find((p) => p.id === RAMP_NIGHT_LINTEL_SEAL_PART_ID);
    expect(row?.state).toBe('built');
    expect(row?.method).toBe('mesh');
    expect(row?.files.map((f) => f.path)).toEqual([
      `public${RAMP_NIGHT_LINTEL_SEAL_GLB_URL}`,
      `public${RAMP_NIGHT_LINTEL_SEAL_MAP_URL}`,
    ]);
    for (const f of row?.files ?? []) {
      const buf = readFileSync(resolve(ROOT, f.path));
      expect(buf.length).toBe(f.bytes);
      expect(createHash('sha256').update(buf).digest('hex')).toBe(f.sha256);
    }
  });
});
