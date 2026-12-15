import { describe, expect, it } from 'vitest';
import { createPillarsTextureAtlas } from './textures';
import { buildPillarsUnit } from './index';
import type { PillarsTier } from './spec';

describe('Pillars texture atlas (Ruling 505q P2A dead-work removal)', () => {
  it('allocates zero unused sandstoneFloor PBR bytes across all tiers and disposes cleanly', () => {
    const tiers: PillarsTier[] = ['rough', 'preview', 'film'];
    for (const tier of tiers) {
      const t0 = performance.now();
      const atlas = createPillarsTextureAtlas(1, tier);
      const elapsedMs = performance.now() - t0;

      expect(atlas.totalBytes).toBe(0);
      expect(elapsedMs).toBeLessThan(10);
      expect(() => atlas.dispose()).not.toThrow();
    }
  });

  it('reports live material texture bytes (sandDriftMap + cobwebMap) accurately in unit budget stats', () => {
    const unit = buildPillarsUnit({ seed: 1, tier: 'rough' });
    const stats = unit.getBudgetStats();

    // 256x256x4 (sandDriftMap) + 256x256x4 (cobwebMap) = 524,288 B = 0.500 MiB
    expect(stats.textureBytes).toBe(256 * 256 * 4 * 2);
    expect(stats.textureMb).toBe(0.5);
    expect(() => unit.dispose()).not.toThrow();
  });
});
