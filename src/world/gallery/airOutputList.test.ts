import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// The output list of the gallery's made air files (lead's Ruling 487 item 7, Dec 14 2026).
// The shared output-list test (tools/gallery-output-manifest.test.mjs) reads public/assets/gallery/architecture only,
// so the made air files in public/assets/gallery/air are listed and counted here: every file by path, size and sha256.
// A file that is added, removed or changed without this list being changed in the same commit fails the test.
const HERE = dirname(fileURLToPath(import.meta.url));
const AIR_DIR = resolve(HERE, '../../../public/assets/gallery/air');

type Entry = { part: string; path: string; bytes: number; sha256: string };

const EXPECTED: Entry[] = [
  { part: 'gallery.cobweb-drapes', path: 'cobweb_drapes.glb', bytes: 2004, sha256: 'b6219ed94bcb86849666b443c43b581876dc7da83fdeacc822a266b68500d4f3' },
  { part: 'gallery.floor-mist', path: 'floor_mist.glb', bytes: 40624, sha256: '70751a776c518088c2c1ebb427a49cc771f0cb279277158e755f8de2f0df914b' },
  { part: 'gallery.cobweb-drapes', path: 'maps/cobweb_drapes_albedo.png', bytes: 269359, sha256: '223bdcf04b5d20cb8ed9ad82722398d3c26de71a82dd7c75f81efe474b324605' },
  { part: 'gallery.cobweb-drapes', path: 'maps/cobweb_drapes_film.png', bytes: 238970, sha256: '9b3193ed3cbd3d38573f7aaa2cb647e1f2316370add27b834ac98785b57f4b26' },
  { part: 'gallery.floor-mist', path: 'maps/floor_mist_density.png', bytes: 261004, sha256: 'c039f39d09815b7d6f55c934957c9a894da227fc0f9cfcd86bc6c5cba5745e0c' },
  { part: 'gallery.floor-mist', path: 'maps/floor_mist_shape.png', bytes: 37261, sha256: '043ce96c89df772734bda8d6dc3d68fc6171294f568209a3073e9e0956d637e7' },
  { part: 'gallery.void-curtain', path: 'maps/void_curtain_albedo.png', bytes: 195, sha256: '8aac58dfe24f8ab73c721508281de119979ba59c1ad95e541aeaae09cc958b65' },
  { part: 'gallery.void-curtain', path: 'void_curtain.glb', bytes: 944, sha256: 'fa2976ddc283e0c4c3b4e07bafdbf338299d5e5098d2b0dd8543e0cd33a423d3' },
];

function filesUnder(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name);
    return e.isDirectory() ? filesUnder(path) : [path];
  });
}

function shipped(): Omit<Entry, 'part'>[] {
  return filesUnder(AIR_DIR)
    .map((file) => {
      const data = readFileSync(file);
      return {
        path: relative(AIR_DIR, file).split('\\').join('/'),
        bytes: data.length,
        sha256: createHash('sha256').update(data).digest('hex'),
      };
    })
    .sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
}

describe('shipped gallery air files', () => {
  it('lists every made air file once, by path, size and sha256, and nothing else', () => {
    expect(new Set(EXPECTED.map((e) => e.path)).size).toBe(EXPECTED.length);
    expect(shipped()).toEqual(EXPECTED.map(({ path, bytes, sha256 }) => ({ path, bytes, sha256 })));
  });

  it('counts the three floor mist files at their own weight', () => {
    const mist = EXPECTED.filter((e) => e.part === 'gallery.floor-mist');
    expect(mist.map((e) => e.path)).toEqual(['floor_mist.glb', 'maps/floor_mist_density.png', 'maps/floor_mist_shape.png']);
    expect(mist.reduce((n, e) => n + e.bytes, 0)).toBe(338889);
    expect(EXPECTED.reduce((n, e) => n + e.bytes, 0)).toBe(850361);
  });
});
