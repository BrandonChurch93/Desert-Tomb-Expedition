// Unit tests for the kings-only surface calibration (src/world/gallery/kings/surface.ts).
import { describe, expect, it } from 'vitest';
import { GALLERY_LIGHTING_CONFIG } from '../lighting';
import { KING_NORMAL_SCALE, KING_NORMAL_SCALE_MULTIPLIER } from './surface';

describe('src/world/gallery/kings/surface (kings-only relief scale)', () => {
  it('multiplies the shared gold relief scale and leaves the shared number alone', () => {
    expect(KING_NORMAL_SCALE).toBeCloseTo(
      GALLERY_LIGHTING_CONFIG.goldNormalScale * KING_NORMAL_SCALE_MULTIPLIER,
      6,
    );
  });

  it('gives the kings crisper relief than the smooth pillar gold, without overshoot', () => {
    expect(KING_NORMAL_SCALE).toBeGreaterThan(GALLERY_LIGHTING_CONFIG.goldNormalScale);
    expect(KING_NORMAL_SCALE).toBeLessThanOrEqual(1.25);
  });
});
