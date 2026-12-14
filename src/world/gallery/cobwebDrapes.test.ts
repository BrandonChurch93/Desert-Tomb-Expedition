// The made cobweb drapes (parts row gallery.cobweb-drapes): the model and the two maps as they lie on disk, held to
// the counts written beside their shader (GALLERY_COBWEB_DRAPES in polish.ts), and how the maps are put on the card.
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { inflateSync } from 'node:zlib';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { describe, expect, it } from 'vitest';
import { GALLERY_BUILT_ASSETS } from './assetManifest';
import { GALLERY_COBWEB_DRAPES, createGalleryAir, readGalleryAirMade } from './polish';

const PUBLIC = resolve(__dirname, '../../../public');
// the table's paths are written from the architecture folder, where the loader reads
const onDisk = (file: string): string => resolve(PUBLIC, 'assets/gallery/architecture', file);

/** An 8-bit RGBA, non-interlaced PNG as rows of r, g, b, a. */
function readRgbaPng(path: string): { width: number; height: number; data: Uint8Array } {
  const buf = readFileSync(path);
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  expect([buf[24], buf[25], buf[28]]).toEqual([8, 6, 0]); // 8 bits, RGBA, not interlaced
  const parts: Buffer[] = [];
  for (let at = 8; at < buf.length; ) {
    const length = buf.readUInt32BE(at);
    if (buf.toString('latin1', at + 4, at + 8) === 'IDAT') parts.push(buf.subarray(at + 8, at + 8 + length));
    at += 12 + length;
  }
  const raw = inflateSync(Buffer.concat(parts));
  const stride = width * 4;
  const data = new Uint8Array(stride * height);
  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)];
    const row = y * stride;
    for (let x = 0; x < stride; x += 1) {
      const left = x >= 4 ? data[row + x - 4] : 0;
      const up = y > 0 ? data[row - stride + x] : 0;
      const upLeft = x >= 4 && y > 0 ? data[row - stride + x - 4] : 0;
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

/**
 * A model of the air as it lies on disk. Every made piece of the air has its reader in one list (readGalleryAirMade
 * runs them all), so the test hands each reader its own true file, whichever pieces hang beside the drapes.
 */
async function modelOnDisk(file: string): Promise<THREE.Object3D> {
  return (await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(onDisk(file))).buffer, '')).scene;
}

describe('gallery cobweb drapes (made model and maps)', () => {
  it('lists its three files in the air folder, and they are there', () => {
    const files = [GALLERY_COBWEB_DRAPES.glb, GALLERY_COBWEB_DRAPES.map, GALLERY_COBWEB_DRAPES.film];
    for (const file of files) expect(existsSync(onDisk(file)), file).toBe(true);
    expect(GALLERY_BUILT_ASSETS['gallery.cobweb-drapes']).toEqual(files.map((file) => file.replace('..', '/assets/gallery')));
  });

  it('holds the model to the triangles written beside the shader', () => {
    expect(glbTriangles(onDisk(GALLERY_COBWEB_DRAPES.glb))).toBe(GALLERY_COBWEB_DRAPES.triangles);
  });

  it('holds the thread map to one colour on every texel (its colour is turned to light after the soft reading) and both maps to one size', () => {
    const threads = readRgbaPng(onDisk(GALLERY_COBWEB_DRAPES.map));
    const film = readRgbaPng(onDisk(GALLERY_COBWEB_DRAPES.film));
    expect([threads.width, threads.height]).toEqual([2048, 1024]);
    expect([film.width, film.height]).toEqual([2048, 1024]);
    expect(GALLERY_COBWEB_DRAPES.threadColourFlat).toBe(true);
    const [r, g, b] = threads.data;
    let other = 0;
    let filled = 0;
    for (let i = 0; i < threads.data.length; i += 4) {
      if (threads.data[i] !== r || threads.data[i + 1] !== g || threads.data[i + 2] !== b) other += 1;
      if (threads.data[i + 3] > 0) filled += 1;
    }
    expect(other).toBe(0);
    expect(filled).toBeGreaterThan(0);
    // the film map is read in its red only: its green and blue say the same, its alpha nothing
    let unlike = 0;
    for (let i = 0; i < film.data.length; i += 4) {
      if (film.data[i + 1] !== film.data[i] || film.data[i + 2] !== film.data[i] || film.data[i + 3] !== 255) unlike += 1;
    }
    expect(unlike).toBe(0);
  });

  it('asks for both maps as plain numbers (the thread colour is turned to light in the shader) and the film in one channel', async () => {
    const asked: Array<[string, boolean]> = [];
    const made = await readGalleryAirMade({
      model: modelOnDisk,
      map: async (file, colour) => {
        asked.push([file, colour]);
        return new THREE.Texture();
      },
    });
    expect(asked).toContainEqual([GALLERY_COBWEB_DRAPES.map, false]);
    expect(asked).toContainEqual([GALLERY_COBWEB_DRAPES.film, false]);
    const drapes = made.drapes!;
    expect(drapes.map.format).toBe(THREE.RGBAFormat);
    expect(drapes.film.format).toBe(THREE.RedFormat);
    const air = createGalleryAir(7, made);
    const webs = air.group.getObjectByName('gallery_cobweb_drapes') as THREE.Mesh;
    const material = webs.material as THREE.ShaderMaterial;
    expect(material.uniforms.uMap.value).toBe(drapes.map);
    expect(material.uniforms.uFilm.value).toBe(drapes.film);
    // the colour's turning to light stands in the shader, once
    expect(material.fragmentShader.split('vec3( 2.4 )').length).toBe(2);
    expect(air.triangles - createGalleryAir(7).triangles).toBe(GALLERY_COBWEB_DRAPES.triangles);
    air.dispose();
  });
});
