// The lit dust's made map (GALLERY_LIT_AIR_MAP): the file is the one the table names, the page lays its tiles out as
// the script did, and none of the dust's pattern is left in the page's code.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { GALLERY_LIT_AIR_MAP, galleryLitAirMapTiles } from './litAir';

const ROOT = process.cwd();
const MAP_PATH = join(ROOT, 'public', GALLERY_LIT_AIR_MAP.url);
/** Ruling 488 (d): the dust candidate's made files weigh no more than this together. */
const DUST_CAP_BYTES = 55_000;

describe('gallery lit air: the made dust map', () => {
  it('is the file the table names, by size and hash, under the cap', () => {
    const bytes = readFileSync(MAP_PATH);
    expect(bytes.length).toBe(GALLERY_LIT_AIR_MAP.bytes);
    expect(createHash('sha256').update(bytes).digest('hex')).toBe(GALLERY_LIT_AIR_MAP.sha256);
    expect(bytes.length).toBeLessThanOrEqual(DUST_CAP_BYTES);
  });

  it('is an 8-bit grey PNG of the size the layout gives', () => {
    const bytes = readFileSync(MAP_PATH);
    expect(bytes.subarray(1, 4).toString('latin1')).toBe('PNG');
    expect(bytes.readUInt32BE(16)).toBe(GALLERY_LIT_AIR_MAP.width);
    expect(bytes.readUInt32BE(20)).toBe(GALLERY_LIT_AIR_MAP.height);
    expect(bytes[24]).toBe(8); // bits a channel
    expect(bytes[25]).toBe(0); // grey
    expect(galleryLitAirMapTiles().height).toBe(GALLERY_LIT_AIR_MAP.height);
  });

  it('lays out 18 density strips, 18 shape tiles and 3 spark tiles, none over another, all inside the map', () => {
    const t = galleryLitAirMapTiles();
    const M = GALLERY_LIT_AIR_MAP;
    const all = [
      ...t.density.sheet,
      ...t.density.bank,
      ...t.density.veil,
      ...t.shape.sheet,
      ...t.shape.bank,
      ...t.shape.veil,
      t.mote,
      t.emberCore,
      t.emberHalo,
    ];
    expect(t.density.sheet.length + t.density.bank.length + t.density.veil.length).toBe(18);
    expect(t.shape.sheet.length + t.shape.bank.length + t.shape.veil.length).toBe(18);
    expect(all.length).toBe(39);
    const px = all.map(([x, y, w, h]) => [
      Math.round(x * M.width),
      Math.round(y * M.height),
      Math.round(w * M.width),
      Math.round(h * M.height),
    ]);
    for (const [x, y, w, h] of px) {
      expect(x - M.gutter).toBeGreaterThanOrEqual(0);
      expect(y - M.gutter).toBeGreaterThanOrEqual(0);
      expect(x + w + M.gutter).toBeLessThanOrEqual(M.width);
      expect(y + h + M.gutter).toBeLessThanOrEqual(M.height);
    }
    for (let i = 0; i < px.length; i++) {
      for (let j = i + 1; j < px.length; j++) {
        const [ax, ay, aw, ah] = px[i];
        const [bx, by, bw, bh] = px[j];
        const apart =
          ax + aw + M.gutter <= bx - M.gutter ||
          bx + bw + M.gutter <= ax - M.gutter ||
          ay + ah + M.gutter <= by - M.gutter ||
          by + bh + M.gutter <= ay - M.gutter;
        expect(apart, `tiles ${i} and ${j}`).toBe(true);
      }
    }
    // the first strip and the last spark stand where the script's own log put them
    expect(px[0]).toEqual([2, 2, 108, 24]);
    expect(px[38]).toEqual([58, 450, 24, 24]);
  });

  it('keeps none of the dust, mote or ember pattern in the page: the three programs read the map', () => {
    const src = readFileSync(join(ROOT, 'src/world/gallery/fire/litAir.ts'), 'utf8');
    expect(src).not.toMatch(/dustBillow/);
    expect(src).not.toMatch(/uLayerPhase/);
    const part = (name: string): string => {
      const a = src.indexOf(`const ${name} = /* glsl */ \``);
      expect(a, name).toBeGreaterThan(-1);
      return src.slice(a, src.indexOf('`;', a));
    };
    for (const name of ['MOTE_FRAG', 'ROLLING_DUST_FRAG', 'EMBER_FRAG']) {
      const frag = part(name);
      expect(frag, name).toMatch(/texture2D\(uMap,/);
      expect(frag, name).not.toMatch(/\bexp\(/);
      if (name !== 'EMBER_FRAG') expect(frag, name).not.toMatch(/\b(sin|cos)\(/);
    }
    // an ember's tilt (how its made body is turned) is the only sine and cosine left in the three
    expect(part('EMBER_FRAG').match(/\b(sin|cos)\(/g)?.length).toBe(2);
  });

  it('names a script that is kept beside the map', () => {
    expect(GALLERY_LIT_AIR_MAP.script.endsWith('.py')).toBe(true);
    // the clone the tests run in may be a sparse one without the pipeline folder: then the commit is what holds it
    const here = join(ROOT, GALLERY_LIT_AIR_MAP.script);
    if (existsSync(join(ROOT, 'pipeline/blender/gallery_hall'))) expect(existsSync(here)).toBe(true);
  });
});
