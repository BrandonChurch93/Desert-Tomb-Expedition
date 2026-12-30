import { describe, expect, it } from 'vitest';
import { shouldHideEnterVrCard } from './desktop-controls';

describe('Order 347: Enter VR info card (#xr-needs) clears desktop world prompts', () => {
  it('hides the Enter VR card on desktop while a floating world prompt is visible', () => {
    expect(shouldHideEnterVrCard(true, false)).toBe(true);
  });

  it('keeps the Enter VR card visible when no floating world prompt is showing', () => {
    expect(shouldHideEnterVrCard(false, false)).toBe(false);
  });

  it('does not toggle the Enter VR card during an immersive XR session', () => {
    expect(shouldHideEnterVrCard(true, true)).toBe(false);
    expect(shouldHideEnterVrCard(false, true)).toBe(false);
  });
});
