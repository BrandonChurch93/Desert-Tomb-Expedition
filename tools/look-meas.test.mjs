import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { PNG } from 'pngjs';
import {
  angularDiffDeg,
  formatMarkdown,
  measureFiles,
  measurePair,
  parseBoxSpec,
  resizeAreaAverage,
  srgbToLab,
} from './look-meas.mjs';

function makePng(width, height, fillFn) {
  const png = new PNG({ width, height });
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [r, g, b, a = 255] = fillFn(x, y);
      const idx = (y * width + x) * 4;
      png.data[idx] = r;
      png.data[idx + 1] = g;
      png.data[idx + 2] = b;
      png.data[idx + 3] = a;
    }
  }
  return png;
}

describe('tools/look-meas.mjs', () => {
  it('converts reference sRGB D65 primaries, black, and white to known CIELAB values', () => {
    const black = srgbToLab(0, 0, 0);
    expect(black.L).toBeCloseTo(0, 4);
    expect(black.C).toBeCloseTo(0, 4);

    const white = srgbToLab(255, 255, 255);
    expect(white.L).toBeCloseTo(100, 3);
    expect(white.C).toBeCloseTo(0, 2);

    const red = srgbToLab(255, 0, 0);
    expect(red.L).toBeCloseTo(53.24, 1);
    expect(red.a).toBeCloseTo(80.09, 1);
    expect(red.b).toBeCloseTo(67.20, 1);
    expect(red.C).toBeCloseTo(104.55, 1);
    expect(red.h).toBeCloseTo(40.0, 1);

    const midGray = srgbToLab(128, 128, 128);
    expect(midGray.L).toBeCloseTo(53.59, 1);
    expect(midGray.C).toBeLessThan(0.05);
  });

  it('scales a still of another size to the picture size by area averaging', () => {
    // 4x4 still with 2x2 blocks of pure black and pure white -> 2x2 average should be exact 127.5
    const src = makePng(4, 4, (x, y) => ((x + y) % 2 === 0 ? [0, 0, 0] : [255, 255, 255]));
    const resized = resizeAreaAverage(4, 4, src.data, 2, 2);
    expect(resized.width).toBe(2);
    expect(resized.height).toBe(2);
    for (let i = 0; i < resized.data.length; i++) {
      expect(resized.data[i]).toBeCloseTo(127.5, 4);
    }
  });

  it('computes exact known band, whole-frame, and custom-box metrics side by side with differences', () => {
    // 4x8 picture:
    //   top quarter (y=0..1): pure black (L*=0, C*=0)
    //   middle half (y=2..5): pure sRGB red (L*≈53.24, C*≈104.55, h*≈40.0°)
    //   bottom quarter (y=6..7): pure white (L*=100, C*=0)
    const pic = makePng(4, 8, (_x, y) => {
      if (y < 2) return [0, 0, 0];
      if (y < 6) return [255, 0, 0];
      return [255, 255, 255];
    });

    // 8x16 still (2x size to exercise area averaging):
    //   top quarter (y=0..3): pure white (L*=100, C*=0)
    //   middle half (y=4..11): pure sRGB green (L*≈87.73, C*≈119.78, h*≈136.0°)
    //   bottom quarter (y=12..15): pure black (L*=0, C*=0)
    const still = makePng(8, 16, (_x, y) => {
      if (y < 4) return [255, 255, 255];
      if (y < 12) return [0, 255, 0];
      return [0, 0, 0];
    });

    const report = measurePair(pic, still, [parseBoxSpec('center=0.25,0.25,0.75,0.75')]);
    expect(report.scaledToPicture).toBe(true);
    expect(report.regions.map((r) => r.name)).toEqual([
      'whole',
      'top_quarter',
      'middle_half',
      'bottom_quarter',
      'center',
    ]);

    const byName = Object.fromEntries(report.regions.map((r) => [r.name, r]));

    // Top quarter: pic black (L*=0, h=null), still white (L*=100, h=null)
    expect(byName.top_quarter.picture.L_mean).toBeCloseTo(0, 3);
    expect(byName.top_quarter.picture.share_L_lt_20).toBe(1);
    expect(byName.top_quarter.picture.share_L_gt_50).toBe(0);
    expect(byName.top_quarter.picture.h_median).toBeNull();
    expect(byName.top_quarter.still.L_mean).toBeCloseTo(100, 3);
    expect(byName.top_quarter.still.share_L_lt_20).toBe(0);
    expect(byName.top_quarter.still.share_L_gt_50).toBe(1);
    expect(byName.top_quarter.diff.L_mean).toBeCloseTo(100, 3);
    expect(byName.top_quarter.diff.h_median).toBeNull();

    // Middle half & center box: pic pure red, still pure green
    const red = srgbToLab(255, 0, 0);
    const green = srgbToLab(0, 255, 0);
    for (const region of [byName.middle_half, byName.center]) {
      expect(region.picture.L_mean).toBeCloseTo(red.L, 2);
      expect(region.picture.C_mean).toBeCloseTo(red.C, 2);
      expect(region.picture.h_median).toBeCloseTo(red.h, 2);
      expect(region.still.L_mean).toBeCloseTo(green.L, 2);
      expect(region.still.C_mean).toBeCloseTo(green.C, 2);
      expect(region.still.h_median).toBeCloseTo(green.h, 2);
      expect(region.diff.h_median).toBeCloseTo(angularDiffDeg(green.h, red.h), 2);
    }

    // Whole frame shares:
    //   pic: 25% black (L<20), 50% red (L≈53.24 > 50), 25% white (L=100 > 50) -> lt20=0.25, gt50=0.75
    //   still: 25% white, 50% green (L≈87.73 > 50), 25% black -> lt20=0.25, gt50=0.75
    expect(byName.whole.picture.share_L_lt_20).toBeCloseTo(0.25, 4);
    expect(byName.whole.picture.share_L_gt_50).toBeCloseTo(0.75, 4);
    expect(byName.whole.still.share_L_lt_20).toBeCloseTo(0.25, 4);
    expect(byName.whole.still.share_L_gt_50).toBeCloseTo(0.75, 4);
    // Only middle-half pixels have C* > 8, so whole-frame median hue equals red / green hue.
    expect(byName.whole.picture.h_median).toBeCloseTo(red.h, 2);
    expect(byName.whole.still.h_median).toBeCloseTo(green.h, 2);

    const md = formatMarkdown(report);
    expect(md).toContain('| whole | picture |');
    expect(md).toContain('| whole | still |');
    expect(md).toContain('| whole | diff (still-pic) |');
    expect(md).toContain('| center | picture |');
  });

  it('runs read-only from CLI and prints both Markdown table and JSON without writing files', () => {
    const dir = mkdtempSync(join(tmpdir(), 'look-meas-'));
    try {
      const picPath = join(dir, 'pic.png');
      const stillPath = join(dir, 'still.png');
      writeFileSync(picPath, PNG.sync.write(makePng(4, 4, () => [200, 120, 40])));
      writeFileSync(stillPath, PNG.sync.write(makePng(8, 8, () => [180, 110, 45])));

      const fileReport = measureFiles(picPath, stillPath, [parseBoxSpec('mid=0.25,0.25,0.75,0.75')]);
      expect(fileReport.scaledToPicture).toBe(true);

      const out = execFileSync(
        process.execPath,
        [resolve('tools/look-meas.mjs'), picPath, stillPath, 'mid=0.25,0.25,0.75,0.75'],
        { encoding: 'utf8' },
      );
      expect(out).toContain('| Region | Source | L* mean |');
      const jsonStart = out.indexOf('\n{\n');
      expect(jsonStart).toBeGreaterThan(0);
      const parsed = JSON.parse(out.slice(jsonStart + 1));
      expect(parsed.regions.length).toBe(5);
      expect(parsed.regions[4].name).toBe('mid');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
