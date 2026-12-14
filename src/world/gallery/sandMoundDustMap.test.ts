// The mound's dust puff (GALLERY_SAND_MOUND_DUST_MAP): the file is the one the table names, its tiles lie inside it,
// and the puff's card reads the map, not the page's billow formula.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { GALLERY_LIT_AIR_MAP } from './fire/litAir';
import { GALLERY_SAND_MOUND_DUST_MAP } from './polish';

const ROOT = process.cwd();
const M = GALLERY_SAND_MOUND_DUST_MAP;
/** Rulings 488 (d) and 489 item 4: the dust candidate's two made maps weigh no more than this together. */
const DUST_CAP_BYTES = 55_000;

describe("gallery air: the mound's dust puff map", () => {
  it('is the file the table names, by size and hash; both dust maps together stay under the cap', () => {
    const bytes = readFileSync(join(ROOT, 'public', M.url));
    expect(bytes.length).toBe(M.bytes);
    expect(createHash('sha256').update(bytes).digest('hex')).toBe(M.sha256);
    expect(M.bytes + GALLERY_LIT_AIR_MAP.bytes).toBeLessThanOrEqual(DUST_CAP_BYTES);
  });

  it('is an 8-bit grey PNG of the size the table gives, with both tiles and their gutters inside it, apart', () => {
    const bytes = readFileSync(join(ROOT, 'public', M.url));
    expect(bytes.readUInt32BE(16)).toBe(M.width);
    expect(bytes.readUInt32BE(20)).toBe(M.height);
    expect(bytes[24]).toBe(8);
    expect(bytes[25]).toBe(0);
    for (const [x, y, w, h] of [M.density, M.shape]) {
      expect(x - M.gutter).toBeGreaterThanOrEqual(0);
      expect(y - M.gutter).toBeGreaterThanOrEqual(0);
      expect(x + w + M.gutter).toBeLessThanOrEqual(M.width);
      expect(y + h + M.gutter).toBeLessThanOrEqual(M.height);
    }
    expect(M.density[1] + M.density[3] + M.gutter).toBeLessThanOrEqual(M.shape[1] - M.gutter);
  });

  it('draws the puff from the map: its card no longer uses the billow formula', () => {
    const src = readFileSync(join(ROOT, 'src/world/gallery/polish.ts'), 'utf8');
    const a = src.indexOf('const MOUND_DUST_FRAG = /* glsl */ `');
    expect(a).toBeGreaterThan(-1);
    const frag = src.slice(a, src.indexOf('`;', a));
    expect(frag).toMatch(/texture2D\( uMap,/);
    expect(frag).not.toMatch(/gFbm|gNoise|gHash|AIR_NOISE/);
    const card = src.slice(src.lastIndexOf('new THREE.ShaderMaterial', src.indexOf("puff.name = 'gallery_sand_mound_dust'")));
    expect(card.slice(0, card.indexOf('gallery_sand_mound_dust'))).toMatch(/fragmentShader: MOUND_DUST_FRAG/);
  });
});
