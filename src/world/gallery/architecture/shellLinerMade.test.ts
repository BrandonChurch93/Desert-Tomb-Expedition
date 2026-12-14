// The made shell liner: the model file and its one map as they lie on disk (public/assets/gallery/liner, written by
// pipeline/blender/gallery_hall/make_shell_liner.py), held corner for corner against the faces that shellLiner.ts
// describes in code, and how the page builds the liner from them.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { inflateSync } from 'node:zlib';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { GALLERY_SHELL_LINER, buildShellLinerGeometry, createShellLinerFromModel } from './shellLiner';

const PUBLIC = resolve(__dirname, '../../../../public');
// the table's paths are written from the architecture folder, where the loader reads
const onDisk = (file: string): string => resolve(PUBLIC, 'assets/gallery/architecture', file);

interface Glb {
  json: {
    meshes: Array<{ primitives: Array<{ indices: number; attributes: Record<string, number>; material?: number }> }>;
    accessors: Array<{ bufferView: number; byteOffset?: number; componentType: number; count: number; type: string }>;
    bufferViews: Array<{ byteOffset?: number; byteLength: number; byteStride?: number }>;
    nodes: Array<{ mesh?: number; translation?: number[]; rotation?: number[]; scale?: number[]; matrix?: number[] }>;
    materials?: unknown[];
    images?: unknown[];
  };
  bin: Buffer;
}

function readGlb(path: string): Glb {
  const buf = readFileSync(path);
  expect(buf.toString('latin1', 0, 4)).toBe('glTF');
  const jsonLength = buf.readUInt32LE(12);
  const json = JSON.parse(buf.toString('utf8', 20, 20 + jsonLength)) as Glb['json'];
  const binAt = 20 + jsonLength;
  const binLength = buf.readUInt32LE(binAt);
  return { json, bin: buf.subarray(binAt + 8, binAt + 8 + binLength) };
}

/** The numbers of one accessor (32-bit floats, or indices of 8, 16 or 32 bits), one after another. */
function numbers(glb: Glb, accessor: number): number[] {
  const acc = glb.json.accessors[accessor];
  const view = glb.json.bufferViews[acc.bufferView];
  const each = { SCALAR: 1, VEC2: 2, VEC3: 3 }[acc.type as 'SCALAR' | 'VEC2' | 'VEC3'];
  const size = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[acc.componentType as 5121 | 5123 | 5125 | 5126];
  const stride = view.byteStride ?? each * size;
  const at = (view.byteOffset ?? 0) + (acc.byteOffset ?? 0);
  const out: number[] = [];
  for (let i = 0; i < acc.count; i += 1) {
    for (let k = 0; k < each; k += 1) {
      const p = at + i * stride + k * size;
      if (acc.componentType === 5126) out.push(glb.bin.readFloatLE(p));
      else if (acc.componentType === 5125) out.push(glb.bin.readUInt32LE(p));
      else if (acc.componentType === 5123) out.push(glb.bin.readUInt16LE(p));
      else out.push(glb.bin.readUInt8(p));
    }
  }
  return out;
}

/** Each triangle as its three corners (x, y, z in 32-bit numbers), turned so that its least corner stands first: the winding is kept. */
function triangleKeys(corners: number[][]): string[] {
  const keys: string[] = [];
  for (let t = 0; t < corners.length; t += 3) {
    const tri = [corners[t], corners[t + 1], corners[t + 2]].map((c) => c.join(','));
    const first = tri.indexOf([...tri].sort()[0]);
    keys.push([tri[first], tri[(first + 1) % 3], tri[(first + 2) % 3]].join(' | '));
  }
  return keys.sort();
}

/** An 8-bit RGB or RGBA, non-interlaced PNG: its texels' channels, and how many a texel has. */
function readPng(path: string): { width: number; height: number; channels: number; data: Uint8Array } {
  const buf = readFileSync(path);
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  expect([buf[24], buf[28]]).toEqual([8, 0]); // 8 bits, not interlaced
  expect([2, 6]).toContain(buf[25]); // RGB or RGBA
  const channels = buf[25] === 2 ? 3 : 4;
  const parts: Buffer[] = [];
  for (let at = 8; at < buf.length; ) {
    const length = buf.readUInt32BE(at);
    if (buf.toString('latin1', at + 4, at + 8) === 'IDAT') parts.push(buf.subarray(at + 8, at + 8 + length));
    at += 12 + length;
  }
  const raw = inflateSync(Buffer.concat(parts));
  const stride = width * channels;
  const data = new Uint8Array(stride * height);
  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)];
    const row = y * stride;
    for (let x = 0; x < stride; x += 1) {
      const left = x >= channels ? data[row + x - channels] : 0;
      const up = y > 0 ? data[row - stride + x] : 0;
      const upLeft = x >= channels && y > 0 ? data[row - stride + x - channels] : 0;
      let predicted = 0;
      if (filter === 1) predicted = left;
      else if (filter === 2) predicted = up;
      else if (filter === 3) predicted = (left + up) >> 1;
      else if (filter === 4) {
        const p = left + up - upLeft;
        const pa = Math.abs(p - left);
        const pb = Math.abs(p - up);
        const pc = Math.abs(p - upLeft);
        predicted = pa <= pb && pa <= pc ? left : pb <= pc ? up : upLeft;
      }
      data[row + x] = (raw[y * (stride + 1) + 1 + x] + predicted) & 255;
    }
  }
  return { width, height, channels, data };
}

describe('gallery shell liner (made model and map)', () => {
  it('lists its two files in a folder of its own, they are there, and none of them lies in the architecture folder', () => {
    for (const file of [GALLERY_SHELL_LINER.glb, GALLERY_SHELL_LINER.map]) {
      expect(file.startsWith('../liner/'), file).toBe(true);
      expect(existsSync(onDisk(file)), file).toBe(true);
    }
    const inArchitecture = [
      ...readdirSync(resolve(PUBLIC, 'assets/gallery/architecture')),
      ...readdirSync(resolve(PUBLIC, 'assets/gallery/architecture/maps')),
    ];
    expect(inArchitecture.filter((name) => name.includes('shell_liner'))).toEqual([]);
  });

  it('holds the model, corner for corner and in the same winding, to the faces written in code', () => {
    const glb = readGlb(onDisk(GALLERY_SHELL_LINER.glb));
    expect(glb.json.meshes.length).toBe(1);
    expect(glb.json.meshes[0].primitives.length).toBe(1);
    const prim = glb.json.meshes[0].primitives[0];
    expect(Object.keys(prim.attributes).sort()).toEqual(['POSITION', 'TEXCOORD_0']); // no normals: it is not lit
    expect(prim.material).toBeUndefined();
    expect(glb.json.materials ?? []).toEqual([]);
    expect(glb.json.images ?? []).toEqual([]);
    // the model stands where it is written: no node moves, turns or scales it
    for (const node of glb.json.nodes) {
      expect(node.matrix).toBeUndefined();
      expect(node.translation ?? [0, 0, 0]).toEqual([0, 0, 0]);
      expect(node.rotation ?? [0, 0, 0, 1]).toEqual([0, 0, 0, 1]);
      expect(node.scale ?? [1, 1, 1]).toEqual([1, 1, 1]);
    }
    const position = numbers(glb, prim.attributes.POSITION);
    const index = numbers(glb, prim.indices);
    expect(index.length / 3).toBe(GALLERY_SHELL_LINER.triangles);
    const made = index.map((i) => [position[i * 3], position[i * 3 + 1], position[i * 3 + 2]]);
    const code = buildShellLinerGeometry().getAttribute('position');
    expect(code.count / 3).toBe(GALLERY_SHELL_LINER.triangles);
    const coded: number[][] = [];
    for (let i = 0; i < code.count; i += 1) coded.push([code.getX(i), code.getY(i), code.getZ(i)]);
    // both are 32-bit numbers: equal means the same bits (a -0 beside a 0 would show as '-0' against '0')
    expect(triangleKeys(made)).toEqual(triangleKeys(coded));
  });

  it('holds the map to black on every texel', () => {
    const map = readPng(onDisk(GALLERY_SHELL_LINER.map));
    expect([map.width, map.height]).toEqual([8, 8]);
    let other = 0;
    for (let i = 0; i < map.data.length; i += map.channels) {
      if (map.data[i] !== 0 || map.data[i + 1] !== 0 || map.data[i + 2] !== 0) other += 1;
      if (map.channels === 4 && map.data[i + 3] !== 255) other += 1;
    }
    expect(other).toBe(0);
  });

  it('builds the liner from the model and the map: the same mesh as before, its colour read from the map', () => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(GALLERY_SHELL_LINER.triangles * 9), 3));
    const scene = new THREE.Group();
    scene.add(new THREE.Mesh(geometry));
    const map = new THREE.Texture();
    let leftOut = false;
    const liner = createShellLinerFromModel(scene, map, { leftOutWhile: () => leftOut });
    expect(liner.mesh.name).toBe('gallery_shell_liner');
    expect(liner.mesh.geometry).toBe(geometry);
    expect(liner.mesh.material.map).toBe(map);
    expect(liner.mesh.material.color.getHex()).toBe(0xffffff); // the map alone says the colour
    expect(liner.mesh.material.side).toBe(THREE.FrontSide);
    expect(liner.mesh.material.fog).toBe(false);
    expect(liner.mesh.material.toneMapped).toBe(false);
    expect(liner.mesh.matrixAutoUpdate).toBe(false);
    expect(liner.mesh.userData).toMatchObject({ standin: false, builtBy: 'blender', areaId: '7', unit: 'gallery', partId: 'gallery.shell-liner' });
    // left out of the room capture exactly as the code-built liner was
    const call = (fn: unknown): void => (fn as () => void).call(liner.mesh);
    leftOut = true;
    call(liner.mesh.onBeforeRender);
    expect(geometry.drawRange.count).toBe(0);
    call(liner.mesh.onAfterRender);
    expect(geometry.drawRange.count).toBe(Infinity);
    leftOut = false;
    call(liner.mesh.onBeforeRender);
    expect(geometry.drawRange.count).toBe(Infinity);
    liner.dispose();
  });

  it('refuses a model that is not the liner', () => {
    expect(() => createShellLinerFromModel(new THREE.Group(), new THREE.Texture())).toThrow('holds 0 meshes');
    const wrong = new THREE.Group();
    const three = new THREE.BufferGeometry();
    three.setAttribute('position', new THREE.BufferAttribute(new Float32Array(27), 3));
    wrong.add(new THREE.Mesh(three));
    expect(() => createShellLinerFromModel(wrong, new THREE.Texture())).toThrow('holds 3 triangles');
  });
});
