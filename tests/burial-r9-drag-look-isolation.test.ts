import { describe, expect, it } from 'vitest';
import { createDragClickGuard, DRAG_CLICK_SUPPRESS_PX } from '../src/ui/drag-click-guard';

describe('Burial R9 mouse drag vs click guard', () => {
  it('suppresses the trailing click after a look drag >= threshold', () => {
    const g = createDragClickGuard();
    g.onMouseDown();
    expect(g.isDragging()).toBe(true);
    g.onMouseMove(-20, -4, false);
    g.onMouseUp();
    expect(g.isDragging()).toBe(false);
    expect(g.consumeClickSuppression()).toBe(true);
    // Consumed once; a subsequent stationary click is not suppressed
    expect(g.consumeClickSuppression()).toBe(false);
  });

  it('allows a deliberate stationary click or sub-threshold tremor', () => {
    const g = createDragClickGuard();
    g.onMouseDown();
    g.onMouseMove(1, 1, false);
    expect(Math.hypot(1, 1)).toBeLessThan(DRAG_CLICK_SUPPRESS_PX);
    g.onMouseUp();
    expect(g.consumeClickSuppression()).toBe(false);
  });

  it('does not suppress click when pointer is already locked', () => {
    const g = createDragClickGuard();
    g.onMouseDown();
    g.onMouseMove(-100, 0, true);
    g.onMouseUp();
    expect(g.consumeClickSuppression()).toBe(false);
  });
});
