import { describe, it, expect } from 'vitest';
import { srgbToLab, deltaE76, analyzeImage, compareImages } from './patch-compare.mjs';

function makeSolidImage(width, height, r, g, b) {
  const data = new Uint8Array(width * height * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
    data[i + 3] = 255;
  }
  return { width, height, data };
}

describe('tools/patch-compare.mjs (deterministic CIE Lab 15-patch & whole-frame)', () => {
  it('converts black and white to exact D65 CIE Lab endpoints', () => {
    const blk = srgbToLab(0, 0, 0);
    const wht = srgbToLab(255, 255, 255);
    expect(blk.L).toBeCloseTo(0, 4);
    expect(blk.a).toBeCloseTo(0, 4);
    expect(blk.b).toBeCloseTo(0, 4);
    expect(wht.L).toBeCloseTo(100, 3);
    expect(wht.a).toBeCloseTo(0, 2);
    expect(wht.b).toBeCloseTo(0, 2);
    expect(deltaE76(blk, wht)).toBeCloseTo(100, 3);
  });

  it('produces zero Delta-E on identical images and deterministic 5x3 + 4x3 patches', () => {
    const img = makeSolidImage(20, 12, 200, 140, 60);
    const res = compareImages(img, img);
    expect(res.grid5x3.patches).toHaveLength(15);
    expect(res.grid4x3.patches).toHaveLength(12);
    expect(res.grid5x3.meanDeltaE).toBe(0);
    expect(res.grid4x3.meanDeltaE).toBe(0);
    expect(res.renderWholeFrame.warmPct).toBeCloseTo(100, 4);
    expect(res.renderWholeFrame.meanWarmChroma).toBeGreaterThan(20);
  });

  it('classifies near-black, neutral, warm, green, blue, and red buckets cleanly to 100%', () => {
    const img = makeSolidImage(10, 6, 4, 4, 4);
    const a = analyzeImage(img);
    expect(a.wholeFrame.nearBlackPct).toBeCloseTo(100, 4);
    const sum =
      a.wholeFrame.nearBlackPct +
      a.wholeFrame.neutralPct +
      a.wholeFrame.warmPct +
      a.wholeFrame.greenPct +
      a.wholeFrame.bluePct +
      a.wholeFrame.redPct;
    expect(sum).toBeCloseTo(100, 4);
  });

  it('identifies the worst patch by location name when one patch differs', () => {
    const ref = makeSolidImage(50, 30, 120, 100, 80);
    const render = makeSolidImage(50, 30, 120, 100, 80);
    // Paint the floor-mid patch (row 2: y in 20..29, col 2: x in 20..29) bright white
    for (let y = 20; y < 30; y++) {
      for (let x = 20; x < 30; x++) {
        const o = (y * 50 + x) * 4;
        render.data[o] = 255;
        render.data[o + 1] = 255;
        render.data[o + 2] = 255;
      }
    }
    const res = compareImages(render, ref);
    expect(res.grid5x3.worst3[0].name).toBe('floor-mid');
    expect(res.grid5x3.worst3[0].deltaE).toBeGreaterThan(40);
  });
});
