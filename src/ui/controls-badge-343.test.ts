import { describe, expect, it } from 'vitest';
import { shouldHideControlsBadge } from './desktop-controls';

describe('Order 343: quiet H: controls badge hides while a world prompt is shown', () => {
  it('hides the quiet controls badge when a floating world prompt is visible', () => {
    expect(shouldHideControlsBadge(false, false, true)).toBe(true);
  });

  it('shows the quiet controls badge when no floating world prompt is visible', () => {
    expect(shouldHideControlsBadge(false, false, false)).toBe(false);
  });

  it('never hides explicit H help (noteUp) or stats HUD', () => {
    expect(shouldHideControlsBadge(true, false, true)).toBe(false);
    expect(shouldHideControlsBadge(false, true, true)).toBe(false);
    expect(shouldHideControlsBadge(true, true, true)).toBe(false);
  });
});
