import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { evaluateFlameState } from './flame';
import { BAY1_PARTS } from './loader';
import { decodeRgbmPow4, encodeRgbmPow4, RGBM_POWER } from './rgbm';

const REPO_ROOT = resolve(__dirname, '../../../..');
const BAY1_PUBLIC_DIR = resolve(REPO_ROOT, 'public/assets/gallery/bay1');

describe('Gallery Bay Left 1 — RGBM power 4 lightmap codec', () => {
  it('round-trips linear HDR irradiance accurately from peak down to deep shadow', () => {
    const peak = 307.86;
    const samples: Array<[number, number, number]> = [
      [peak, peak * 0.5, peak * 0.15],
      [12.4, 6.1, 1.8],
      [0.45, 0.21, 0.06],
      [0.015, 0.007, 0.002],
      [0.0, 0.0, 0.0],
    ];
    for (const [r, g, b] of samples) {
      const [r8, g8, b8, a8] = encodeRgbmPow4(r, g, b, peak);
      expect(a8).toBeGreaterThanOrEqual(1);
      expect(a8).toBeLessThanOrEqual(255);
      const [dr, dg, db] = decodeRgbmPow4(r8, g8, b8, a8, peak);
      const maxOrig = Math.max(r, g, b);
      if (maxOrig > peak / 65025) {
        const err = Math.max(Math.abs(dr - r), Math.abs(dg - g), Math.abs(db - b));
        expect(err / maxOrig).toBeLessThan(0.02);
      } else {
        expect(dr).toBeCloseTo(0, 4);
      }
    }
    expect(RGBM_POWER).toBe(4);
  });
});

describe('Gallery Bay Left 1 — procedural flame', () => {
  it('is deterministic for a given (tick, seed) and varies continuously across ticks', () => {
    const a = evaluateFlameState(42, 7);
    const b = evaluateFlameState(42, 7);
    expect(a).toEqual(b);

    const c = evaluateFlameState(43, 7);
    expect(c.flicker).not.toBe(a.flicker);
    expect(c.flicker).toBeGreaterThan(0.5);
    expect(c.flicker).toBeLessThan(1.4);
  });
});

describe('Gallery Bay Left 1 — shipping manifest and assets on disk', () => {
  it('manifest.json lists only King 1 model, 3 PBR maps, and fires_left2_king1 lightmap with valid sha256 and <= 10 MB', () => {
    const manifestPath = resolve(BAY1_PUBLIC_DIR, 'manifest.json');
    expect(existsSync(manifestPath)).toBe(true);
    const rawText = readFileSync(manifestPath, 'utf8');
    // Zero external URLs allowed in public/ (dist-check requirement)
    expect(rawText).not.toMatch(/https?:\/\//i);

    const manifest = JSON.parse(rawText) as {
      unit: string;
      bay: string;
      lightGroup: string;
      files: Array<{
        path: string;
        partId: string;
        kind: string;
        bytes: number;
        sha256: string;
      }>;
    };

    expect(manifest.unit).toBe('gallery');
    expect(manifest.bay).toBe('bay_left_1');
    expect(manifest.lightGroup).toBe('fires');
    expect(BAY1_PARTS.length).toBe(1);
    expect(BAY1_PARTS[0]?.id).toBe('king_left1');
    // 1 model + 3 PBR maps + 5 torch sheets (png + json) + sheets.json = 15 entries
    expect(manifest.files.length).toBe(BAY1_PARTS.length * 4 + 5 * 2 + 1);

    // Unused bay1 architecture files must stay pruned
    for (const pruned of ['plinth_left1.glb', 'pillar_left2.glb', 'torch_left2.glb', 'wall_left_bay1.glb', 'floor_bay1.glb', 'fires_left2.png']) {
      expect(existsSync(resolve(BAY1_PUBLIC_DIR, pruned))).toBe(false);
    }

    for (const entry of manifest.files) {
      const fullPath = resolve(REPO_ROOT, entry.path);
      expect(existsSync(fullPath)).toBe(true);
      const st = statSync(fullPath);
      expect(st.size).toBe(entry.bytes);
      expect(st.size).toBeLessThan(10 * 1024 * 1024);
      const actualSha = createHash('sha256').update(readFileSync(fullPath)).digest('hex');
      expect(actualSha).toBe(entry.sha256);
    }

    const lmMeta = JSON.parse(
      readFileSync(resolve(BAY1_PUBLIC_DIR, 'fires_left2_king1.json'), 'utf8'),
    ) as { group: string; encoding: string; power: number; range: number; premultiplyAlpha: boolean };
    expect(lmMeta.group).toBe('fires');
    expect(lmMeta.encoding).toBe('rgbm_pow4');
    expect(lmMeta.power).toBe(4);
    expect(lmMeta.premultiplyAlpha).toBe(false);
    expect(lmMeta.range).toBeGreaterThan(0);
  });
});
