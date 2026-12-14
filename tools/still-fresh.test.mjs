// Task 80: verify that Engine.still() has zero cross-view carry-over.
// Draws gallery.look.clay -> gallery.look (and camp.test -> gallery.look, gallery.king5.close -> gallery.look)
// in one Engine and asserts pixel-for-pixel equality against a fresh Engine drawing gallery.look.
import { describe, it, expect } from 'vitest';
import { openSession } from './lib/session.mjs';

function countDiffPixels(a, b) {
  let diff = 0;
  for (let i = 0; i < a.length; i += 4) {
    if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2] || a[i + 3] !== b[i + 3]) {
      diff++;
    }
  }
  return diff;
}

describe('Engine.still() freshness across views (Task 80)', () => {
  it('gallery.look after gallery.look.clay (and after other views) in one Engine matches a fresh Engine pixel for pixel', async () => {
    const W = 128;
    const H = 72;

    const fresh = await openSession({ tier: 'film', scene: 'blockout', quiet: true });
    let freshPx;
    let freshSha;
    try {
      await fresh.call('setFormat', W, H);
      const rFresh = await fresh.call('still', 'gallery.look');
      freshSha = rFresh.sha256;
      freshPx = (await fresh.pixels()).data;
    } finally {
      await fresh.close();
    }

    const reused = await openSession({ tier: 'film', scene: 'blockout', quiet: true });
    try {
      await reused.call('setFormat', W, H);

      // 1. Clay view first, then film view in the same Engine
      await reused.call('still', 'gallery.look.clay');
      const rAfterClay = await reused.call('still', 'gallery.look');
      const afterClayPx = (await reused.pixels()).data;
      expect(countDiffPixels(afterClayPx, freshPx)).toBe(0);
      expect(rAfterClay.sha256).toBe(freshSha);

      // 2. Different room / exterior view first, then gallery.look
      await reused.call('still', 'camp.test');
      const rAfterCamp = await reused.call('still', 'gallery.look');
      const afterCampPx = (await reused.pixels()).data;
      expect(countDiffPixels(afterCampPx, freshPx)).toBe(0);
      expect(rAfterCamp.sha256).toBe(freshSha);

      // 3. Different gallery camera (per-gold near set) first, then gallery.look
      await reused.call('still', 'gallery.king5.close');
      const rAfterKing5 = await reused.call('still', 'gallery.look');
      const afterKing5Px = (await reused.pixels()).data;
      expect(countDiffPixels(afterKing5Px, freshPx)).toBe(0);
      expect(rAfterKing5.sha256).toBe(freshSha);
    } finally {
      await reused.close();
    }
  }, 600_000);
});
