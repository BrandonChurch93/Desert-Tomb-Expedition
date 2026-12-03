import { describe, it, expect } from 'vitest';
import { verticalFovFromHorizontal } from './engine';

describe('verticalFovFromHorizontal', () => {
  it('converts 72 deg horizontal at 16:9 to ~44.46 deg vertical', () => {
    const v = verticalFovFromHorizontal(72, 16 / 9);
    expect(v).toBeCloseTo(44.458, 2);
  });

  it('equals horizontal FOV at 1:1 aspect ratio', () => {
    expect(verticalFovFromHorizontal(72, 1)).toBeCloseTo(72, 6);
  });

  it('is wider vertically on portrait aspect ratios', () => {
    expect(verticalFovFromHorizontal(72, 9 / 16)).toBeGreaterThan(72);
  });
});
