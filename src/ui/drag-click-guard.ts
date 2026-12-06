export const DRAG_CLICK_SUPPRESS_PX = 6;

export interface DragClickGuard {
  onMouseDown(): void;
  onMouseMove(dx: number, dy: number, pointerLocked: boolean): void;
  onMouseUp(): void;
  consumeClickSuppression(): boolean;
  isDragging(): boolean;
}

/**
 * Distinguishes a mouse drag-to-look gesture from a deliberate canvas click so
 * releasing a look drag does not trigger the trailing browser `click` interact.
 */
export function createDragClickGuard(thresholdPx = DRAG_CLICK_SUPPRESS_PX): DragClickGuard {
  let dragging = false;
  let dragDistPx = 0;
  let suppressNextClick = false;

  return {
    onMouseDown() {
      dragging = true;
      dragDistPx = 0;
      suppressNextClick = false;
    },
    onMouseMove(dx: number, dy: number, pointerLocked: boolean) {
      if (dragging && !pointerLocked) {
        dragDistPx += Math.hypot(dx, dy);
      }
    },
    onMouseUp() {
      if (dragging && dragDistPx >= thresholdPx) {
        suppressNextClick = true;
      }
      dragging = false;
    },
    consumeClickSuppression(): boolean {
      if (!suppressNextClick) return false;
      suppressNextClick = false;
      return true;
    },
    isDragging(): boolean {
      return dragging;
    },
  };
}
