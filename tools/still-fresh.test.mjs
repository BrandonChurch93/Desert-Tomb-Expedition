// Task 80: verify that Engine.still() has zero cross-view carry-over.
// Draws gallery.look.clay -> gallery.look (and camp.test -> gallery.look, gallery.king5.close -> gallery.look)
// in one Engine and asserts pixel equality within the measured SwiftShader noise floor against a fresh Engine.
import { describe, it, expect } from 'vitest';
import { openSession } from './lib/session.mjs';

const REF_PIXELS = 1280 * 720;
const MAX_DIFF_GT1_AT_REF = 48;
const MAX_CHANNEL_DELTA = 15;

function measurePixelDiff(a, b) {
  let diffGt1 = 0;
  let maxDelta = 0;
  for (let i = 0; i < a.length; i += 4) {
    const d = Math.max(
      Math.abs(a[i] - b[i]),
      Math.abs(a[i + 1] - b[i + 1]),
      Math.abs(a[i + 2] - b[i + 2]),
      Math.abs(a[i + 3] - b[i + 3]),
    );
    if (d > maxDelta) maxDelta = d;
    if (d > 1) diffGt1++;
  }
  return { diffGt1, maxDelta };
}

function maxDiffGt1ForFrame(width, height) {
  return Math.max(1, Math.ceil((MAX_DIFF_GT1_AT_REF * (width * height)) / REF_PIXELS));
}

describe('Engine.still() freshness across views (Task 80)', () => {
  it('gallery.look after gallery.look.clay (and after other views) in one Engine matches a fresh Engine within SwiftShader noise', async () => {
    const W = 128;
    const H = 72;
    const maxDiffGt1 = maxDiffGt1ForFrame(W, H);

    const fresh = await openSession({ tier: 'film', scene: 'blockout', quiet: true });
    let freshPx;
    try {
      await fresh.call('setFormat', W, H);
      await fresh.call('still', 'gallery.look');
      freshPx = (await fresh.pixels()).data;
    } finally {
      await fresh.close();
    }

    const reused = await openSession({ tier: 'film', scene: 'blockout', quiet: true });
    try {
      await reused.call('setFormat', W, H);

      // 1. Clay view first, then film view in the same Engine
      await reused.call('still', 'gallery.look.clay');
      await reused.call('still', 'gallery.look');
      const afterClay = measurePixelDiff((await reused.pixels()).data, freshPx);
      expect(afterClay.diffGt1).toBeLessThanOrEqual(maxDiffGt1);
      expect(afterClay.maxDelta).toBeLessThanOrEqual(MAX_CHANNEL_DELTA);

      // 2. Different room / exterior view first, then gallery.look
      await reused.call('still', 'camp.test');
      await reused.call('still', 'gallery.look');
      const afterCamp = measurePixelDiff((await reused.pixels()).data, freshPx);
      expect(afterCamp.diffGt1).toBeLessThanOrEqual(maxDiffGt1);
      expect(afterCamp.maxDelta).toBeLessThanOrEqual(MAX_CHANNEL_DELTA);

      // 3. Different gallery camera (per-gold near set) first, then gallery.look
      await reused.call('still', 'gallery.king5.close');
      await reused.call('still', 'gallery.look');
      const afterKing5 = measurePixelDiff((await reused.pixels()).data, freshPx);
      expect(afterKing5.diffGt1).toBeLessThanOrEqual(maxDiffGt1);
      expect(afterKing5.maxDelta).toBeLessThanOrEqual(MAX_CHANNEL_DELTA);
    } finally {
      await reused.close();
    }
  }, 600_000);
});
