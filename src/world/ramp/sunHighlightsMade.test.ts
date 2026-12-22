// Unit tests for the Entry Ramp's made sunlit patches (part ramp.sun-highlights, Ruling 538mi item 5): the shipped
// files hold what the loader drew in code until now, to the number, and the mesh that carries them reads as built,
// not as a stand-in.

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { describe, expect, it } from 'vitest';
import { isDrawnAsStandIn, resolveObjectPartId } from '../../parts/register';
import {
  RAMP_SUN_HIGHLIGHTS_GLB_URL,
  RAMP_SUN_HIGHLIGHTS_MAP_URL,
  RAMP_SUN_HIGHLIGHTS_NODE,
  RAMP_SUN_HIGHLIGHTS_PART_ID,
  adoptRampSunHighlightsMade,
  prepareRampSunHighlightMap,
  rampSunHighlightsGeometryFrom,
} from './sunHighlightsMade';
import { RAMP_TILT_X_RAD } from './spec';

// pngjs ships no type file; the tools use it from plain .mjs. Here it is asked for by name and given the one
// shape this test reads (8-bit RGBA, row by row from the top).
const { PNG } = createRequire(import.meta.url)('pngjs') as {
  PNG: { sync: { read(file: Buffer): { width: number; height: number; data: Uint8Array } } };
};

const ROOT = resolve(__dirname, '../../..');
const GLB = resolve(ROOT, `public${RAMP_SUN_HIGHLIGHTS_GLB_URL}`);
const MAP = resolve(ROOT, `public${RAMP_SUN_HIGHLIGHTS_MAP_URL}`);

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

/** The five patches as `createRampDayShafts()` built and merged them in code before this ruling: the yardstick. */
function patchesInCode(): THREE.BufferGeometry {
  const tint = (g: THREE.BufferGeometry, hex: number, strength: number): THREE.BufferGeometry => {
    const n = g.attributes.position.count;
    const rgba = new Float32Array(n * 4);
    const c = new THREE.Color(hex);
    for (let i = 0; i < n; i++) {
      rgba[i * 4] = c.r;
      rgba[i * 4 + 1] = c.g;
      rgba[i * 4 + 2] = c.b;
      rgba[i * 4 + 3] = strength;
    }
    g.setAttribute('color', new THREE.BufferAttribute(rgba, 4));
    return g;
  };
  const skyGeo = new THREE.PlaneGeometry(1.18, 1.48);
  skyGeo.rotateX(Math.PI / 2 + RAMP_TILT_X_RAD);
  skyGeo.translate(1.68, 3.365, -6.25);
  const wallBreachGeo = new THREE.PlaneGeometry(2.10, 0.96);
  wallBreachGeo.rotateY(-Math.PI / 2);
  wallBreachGeo.rotateX(RAMP_TILT_X_RAD);
  wallBreachGeo.translate(2.242, 2.74, -6.55);
  const fpGeo = new THREE.PlaneGeometry(3.55, 3.05);
  fpGeo.rotateX(-Math.PI / 2 + RAMP_TILT_X_RAD);
  fpGeo.translate(0.14, 0.125 * -7.55 + 0.006, -7.55);
  const fpCoreGeo = new THREE.PlaneGeometry(2.35, 1.88);
  fpCoreGeo.rotateX(-Math.PI / 2 + RAMP_TILT_X_RAD);
  fpCoreGeo.translate(0.24, 0.125 * -7.62 + 0.008, -7.62);
  const spillGeo = new THREE.PlaneGeometry(3.65, 5.40);
  spillGeo.rotateX(-Math.PI / 2 + RAMP_TILT_X_RAD);
  spillGeo.translate(0.0, 0.125 * -2.80 + 0.012, -2.80);
  const merged = mergeGeometries(
    [
      tint(skyGeo, 0xfff0d2, 0.30),
      tint(wallBreachGeo, 0xffecd0, 0.40),
      tint(fpGeo, 0xffe9c2, 0.28),
      tint(fpCoreGeo, 0xffeec0, 0.34),
      tint(spillGeo, 0xffe5ae, 0.78),
    ],
    false,
  );
  if (!merged) throw new Error('the yardstick did not merge');
  return merged;
}

/** The soft round map as the code computed it (skTex): 64 x 64, colour 255,244,210, falloff in alpha. */
function mapInCode(): Uint8Array {
  const skN = 64;
  const skData = new Uint8Array(skN * skN * 4);
  for (let y = 0; y < skN; y++) {
    const ny = (y / (skN - 1)) * 2 - 1;
    for (let x = 0; x < skN; x++) {
      const nx = (x / (skN - 1)) * 2 - 1;
      const dist = Math.hypot(nx, ny);
      const edge = Math.max(0, 1.0 - dist);
      const val = Math.min(1, Math.exp(-dist * dist * 3.4) * edge * edge * (3 - 2 * edge) * 1.18);
      const idx = (y * skN + x) * 4;
      skData[idx] = 255;
      skData[idx + 1] = 244;
      skData[idx + 2] = 210;
      skData[idx + 3] = Math.round(255 * val);
    }
  }
  return skData;
}

async function shippedScene(): Promise<THREE.Object3D> {
  const buf = readFileSync(GLB);
  const gltf = await new GLTFLoader().parseAsync(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '');
  return gltf.scene;
}

const worst = (a: ArrayLike<number>, b: ArrayLike<number>): number => {
  let w = a.length === b.length ? 0 : Infinity;
  for (let i = 0; i < a.length; i++) w = Math.max(w, Math.abs(a[i] - b[i]));
  return w;
};

describe('src/world/ramp/sunHighlightsMade (the made sunlit patches, Ruling 538mi)', () => {
  it('ships one node with the five patches exactly where the code drew them, each point with its colour and strength', () => {
    const glb = readGlb(GLB);
    expect(glb.json.nodes.map((n) => n.name)).toEqual([RAMP_SUN_HIGHLIGHTS_NODE]);
    expect(glb.json.meshes).toHaveLength(1);
    const prim = glb.json.meshes[0].primitives[0];
    expect(Object.keys(prim.attributes).sort()).toEqual(['COLOR_0', 'NORMAL', 'POSITION', 'TEXCOORD_0']);
    const want = patchesInCode();
    const pos = accessorValues(glb, prim.attributes.POSITION);
    expect(pos).toHaveLength(20 * 3);
    expect(accessorValues(glb, prim.indices)).toEqual(Array.from(want.getIndex()?.array ?? []));
    expect(want.getIndex()?.count).toBe(10 * 3);
    expect(accessorValues(glb, prim.attributes.TEXCOORD_0)).toEqual(Array.from(want.getAttribute('uv').array));
    // the points: the file holds 32-bit floats, as the code's geometry did
    expect(worst(pos, want.getAttribute('position').array)).toBeLessThan(1e-6);
    expect(worst(accessorValues(glb, prim.attributes.NORMAL), want.getAttribute('normal').array)).toBeLessThan(1e-6);
    expect(worst(accessorValues(glb, prim.attributes.COLOR_0), want.getAttribute('color').array)).toBeLessThan(1e-6);
    console.log(
      `sun highlights, file against code: points worst ${worst(pos, want.getAttribute('position').array)}, colours worst ${worst(accessorValues(glb, prim.attributes.COLOR_0), want.getAttribute('color').array)}`,
    );
  });

  it('ships a 64 x 64 map equal, value for value, to what the code computed', () => {
    const png = PNG.sync.read(readFileSync(MAP));
    expect([png.width, png.height]).toEqual([64, 64]);
    const want = mapInCode();
    let different = 0;
    for (let i = 0; i < want.length; i++) if (png.data[i] !== want[i]) different++;
    expect(different).toBe(0);
  });

  it('takes the patches out of the shipped file as the real GLTF loader hands it over', async () => {
    const scene = await shippedScene();
    // the loader gives each name out once; the file's own name stays beside it in userData.name
    const names: string[] = [];
    scene.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) names.push(String(o.userData.name));
    });
    expect(names).toEqual([RAMP_SUN_HIGHLIGHTS_NODE]);
    const patches = rampSunHighlightsGeometryFrom(scene);
    const want = patchesInCode();
    expect(patches.type).toBe('BufferGeometry');
    expect(patches.getAttribute('position').count).toBe(20);
    expect(patches.getAttribute('color').itemSize).toBe(4);
    expect(worst(patches.getAttribute('position').array, want.getAttribute('position').array)).toBeLessThan(1e-6);
    expect(worst(patches.getAttribute('color').array, want.getAttribute('color').array)).toBeLessThan(1e-6);
    expect(Array.from(patches.getAttribute('uv').array)).toEqual(Array.from(want.getAttribute('uv').array));
    expect(patches.getIndex()?.count).toBe(30);
  });

  it('refuses a file without the patches', () => {
    const scene = new THREE.Group();
    const other = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial());
    other.name = 'something_else';
    scene.add(other);
    expect(() => rampSunHighlightsGeometryFrom(scene)).toThrow(/no mesh named/);
  });

  it('reads as a stand-in with nothing on it, and as built once the made patches and map are on', async () => {
    const material = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true });
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
    mesh.name = RAMP_SUN_HIGHLIGHTS_NODE;
    mesh.userData = { unit: 'ramp', areaId: '3', baked: true };
    expect(resolveObjectPartId(mesh)).toBeNull();
    expect(isDrawnAsStandIn(mesh, resolveObjectPartId(mesh))).toBe(true);

    const map = prepareRampSunHighlightMap(new THREE.Texture({ width: 64, height: 64 } as unknown as HTMLImageElement));
    const made = { geometry: rampSunHighlightsGeometryFrom(await shippedScene()), map };
    adoptRampSunHighlightsMade(mesh, made);

    expect(mesh.geometry).toBe(made.geometry);
    expect(mesh.geometry.type).toBe('BufferGeometry');
    expect(material.map).toBe(map);
    expect(map.colorSpace).toBe(THREE.SRGBColorSpace);
    expect(map.flipY).toBe(false);
    expect(map.premultiplyAlpha).toBe(false);
    expect(map.generateMipmaps).toBe(false);
    expect(map.minFilter).toBe(THREE.LinearFilter);
    expect(mesh.userData).toMatchObject({ unit: 'ramp', areaId: '3', baked: true });
    expect(resolveObjectPartId(mesh)).toBe(RAMP_SUN_HIGHLIGHTS_PART_ID);
    expect(isDrawnAsStandIn(mesh, resolveObjectPartId(mesh))).toBe(false);
  });

  it('draws nothing of the patches in code any more, and lists the made files in the part row', () => {
    const loader = readFileSync(resolve(ROOT, 'src/world/ramp/loader.ts'), 'utf8');
    expect(loader).not.toContain('skTex');
    expect(loader).not.toContain('wallBreachGeo');
    expect(loader).not.toContain('new THREE.PlaneGeometry(3.65, 5.40)');
    expect(loader).toContain('adoptRampSunHighlightsMade(');

    const parts = JSON.parse(readFileSync(resolve(ROOT, 'parts/PARTS.json'), 'utf8')) as {
      units: Record<string, { parts: { id: string; state: string; method: string; files: { path: string; sha256: string; bytes: number }[] }[] }>;
    };
    const row = parts.units.ramp.parts.find((p) => p.id === RAMP_SUN_HIGHLIGHTS_PART_ID);
    expect(row?.state).toBe('built');
    expect(row?.method).toBe('mesh');
    expect(row?.files.map((f) => f.path)).toEqual([
      `public${RAMP_SUN_HIGHLIGHTS_GLB_URL}`,
      `public${RAMP_SUN_HIGHLIGHTS_MAP_URL}`,
    ]);
    for (const f of row?.files ?? []) {
      const buf = readFileSync(resolve(ROOT, f.path));
      expect(buf.length).toBe(f.bytes);
      expect(createHash('sha256').update(buf).digest('hex')).toBe(f.sha256);
    }
  });
});
