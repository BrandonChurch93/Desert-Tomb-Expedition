// The made void curtain (parts row gallery.void-curtain): the model and its map as they lie on disk, in the air's own
// folder (public/assets/gallery/air), held to what is written beside its shader (GALLERY_VOID_CURTAIN in polish.ts).
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { inflateSync } from 'node:zlib';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { describe, expect, it } from 'vitest';
import { GALLERY_BUILT_ASSETS } from './assetManifest';
import { GALLERY_VOID_CURTAIN, createGalleryAir, readGalleryAirMade } from './polish';

const PUBLIC = resolve(__dirname, '../../../public');
// the table's paths are written from the architecture folder, where the loader reads
const onDisk = (file: string): string => resolve(PUBLIC, 'assets/gallery/architecture', file);

/** The triangles of a .glb's one mesh, from its JSON part. */
function glbTriangles(path: string): number {
  const buf = readFileSync(path);
  const json = JSON.parse(buf.toString('utf8', 20, 20 + buf.readUInt32LE(12))) as {
    meshes: Array<{ primitives: Array<{ indices: number }> }>;
    accessors: Array<{ count: number }>;
  };
  expect(json.meshes.length).toBe(1);
  return json.meshes[0].primitives.reduce((sum, prim) => sum + json.accessors[prim.indices].count / 3, 0);
}

/** An 8-bit RGB, non-interlaced PNG whose rows are all written unfiltered or 'up' or 'sub': its texels as r, g, b. */
function readRgbPng(path: string): { width: number; height: number; data: Uint8Array } {
  const buf = readFileSync(path);
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  expect([buf[24], buf[25], buf[28]]).toEqual([8, 2, 0]); // 8 bits, RGB, not interlaced
  const parts: Buffer[] = [];
  for (let at = 8; at < buf.length; ) {
    const length = buf.readUInt32BE(at);
    if (buf.toString('latin1', at + 4, at + 8) === 'IDAT') parts.push(buf.subarray(at + 8, at + 8 + length));
    at += 12 + length;
  }
  const raw = inflateSync(Buffer.concat(parts));
  const stride = width * 3;
  const data = new Uint8Array(stride * height);
  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)];
    const row = y * stride;
    for (let x = 0; x < stride; x += 1) {
      const left = x >= 3 ? data[row + x - 3] : 0;
      const up = y > 0 ? data[row - stride + x] : 0;
      const upLeft = x >= 3 && y > 0 ? data[row - stride + x - 3] : 0;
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
  return { width, height, data };
}

/**
 * A model of the air as it lies on disk. Every made piece of the air has its reader in one list (readGalleryAirMade
 * runs them all), so the test hands each reader its own true file, whichever pieces stand beside the curtain.
 */
async function modelOnDisk(file: string): Promise<THREE.Object3D> {
  return (await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(onDisk(file))).buffer, '')).scene;
}

describe('gallery void curtain (made model and map)', () => {
  it('lists its two files in the air folder, they are there, and none of them lies in the architecture folder', () => {
    const files = [GALLERY_VOID_CURTAIN.glb, GALLERY_VOID_CURTAIN.map];
    for (const file of files) {
      expect(file.startsWith('../air/'), file).toBe(true);
      expect(existsSync(onDisk(file)), file).toBe(true);
    }
    expect(GALLERY_BUILT_ASSETS['gallery.void-curtain']).toEqual(files.map((file) => file.replace('..', '/assets/gallery')));
    const inArchitecture = [
      ...readdirSync(resolve(PUBLIC, 'assets/gallery/architecture')),
      ...readdirSync(resolve(PUBLIC, 'assets/gallery/architecture/maps')),
    ];
    expect(inArchitecture.filter((name) => name.includes('void_curtain'))).toEqual([]);
  });

  it('holds the model to the triangles written beside the shader', () => {
    expect(glbTriangles(onDisk(GALLERY_VOID_CURTAIN.glb))).toBe(GALLERY_VOID_CURTAIN.triangles);
  });

  it("holds the map to the scene's own background (0x020203) on every texel", () => {
    const map = readRgbPng(onDisk(GALLERY_VOID_CURTAIN.map));
    expect([map.width, map.height]).toEqual([16, 16]);
    let other = 0;
    for (let i = 0; i < map.data.length; i += 3) {
      if (map.data[i] !== 2 || map.data[i + 1] !== 2 || map.data[i + 2] !== 3) other += 1;
    }
    expect(other).toBe(0);
  });

  it('reads the map as a colour map and hangs the made cloth with it; with none handed in, nothing hangs', async () => {
    const asked: Array<[string, boolean]> = [];
    const made = await readGalleryAirMade({
      model: modelOnDisk,
      map: async (file, colour) => {
        asked.push([file, colour]);
        return new THREE.Texture();
      },
    });
    expect(asked).toContainEqual([GALLERY_VOID_CURTAIN.map, true]);
    const curtain = made.curtain!;
    const air = createGalleryAir(7, made);
    const cloth = air.group.getObjectByName('gallery_void_curtain') as THREE.Mesh;
    expect(cloth.geometry).toBe(curtain.geometry);
    expect(curtain.geometry.index!.count / 3).toBe(GALLERY_VOID_CURTAIN.triangles);
    expect((cloth.material as THREE.ShaderMaterial).uniforms.uMap.value).toBe(curtain.map);
    air.dispose();
    const bare = createGalleryAir(7);
    const none = bare.group.getObjectByName('gallery_void_curtain') as THREE.Mesh;
    expect(none.geometry.getAttribute('position')).toBeUndefined();
    bare.dispose();
  });
});
