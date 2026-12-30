import { createDragClickGuard } from './drag-click-guard';
import { RESTART_KEY_CODE } from '../walk/live-restart';

type DesktopActions = {
  dismissNote(): void;
  toggleHelp?(): void;
  use(): void;
  drop(): void;
  satchelKey?(): void;
  /** The restart at the end (R, held: Ruling 538tq): told when the key goes down and when it is let go. */
  restart?(down: boolean): void;
  look(dx: number, dy: number): void;
};

/** Desktop only. A drag rotates the view; its trailing click must not use a nearby object. */
export function bindDesktopControls(
  canvas: HTMLCanvasElement, events: Window, held: Set<string>, actions: DesktopActions,
): void {
  const guard = createDragClickGuard();
  const locked = () => canvas.ownerDocument.pointerLockElement === canvas;
  canvas.addEventListener('mousedown', () => guard.onMouseDown());
  // The press may end off the canvas, with no trailing canvas click.
  events.addEventListener('mouseup', () => guard.onMouseUp());
  events.addEventListener('mousemove', (e) => {
    const pointerLocked = locked();
    if (!pointerLocked && !guard.isDragging()) return;
    guard.onMouseMove(e.movementX, e.movementY, pointerLocked);
    actions.look(e.movementX, e.movementY);
  });
  canvas.addEventListener('click', () => {
    actions.dismissNote();
    if (guard.consumeClickSuppression()) return;
    actions.use();
    if (!locked() && typeof canvas.requestPointerLock === 'function') {
      // Older browsers return void; others may reject asynchronously if lock is unavailable.
      try { void Promise.resolve(canvas.requestPointerLock()).catch(() => {}); } catch { /* optional */ }
    }
  });
  events.addEventListener('keydown', (e) => {
    if (e.code === 'KeyH' && !e.repeat) {
      actions.toggleHelp?.();
      return;
    }
    actions.dismissNote();
    held.add(e.code);
    if (e.code === 'KeyE' && !e.repeat) actions.use();
    if (e.code === 'KeyQ' && !e.repeat) actions.drop();
    if (e.code === 'KeyK' && !e.repeat) actions.satchelKey?.();
    if (e.code === RESTART_KEY_CODE && !e.repeat) actions.restart?.(true);
  });
  events.addEventListener('keyup', (e) => {
    held.delete(e.code);
    if (e.code === RESTART_KEY_CODE) actions.restart?.(false);
  });
}

/**
 * Order 343: hide the bottom-left quiet 'H: controls' badge while any floating world prompt is visible
 * on desktop so the badge never covers low prompt lines (e.g. at 640x360), while leaving explicit H help
 * (`noteUp`) and `?stats=1` unaffected.
 */
export function shouldHideControlsBadge(
  noteUp: boolean,
  stats: boolean,
  hasVisibleWorldPrompt: boolean,
): boolean {
  return !noteUp && !stats && hasVisibleWorldPrompt;
}

/**
 * Order 347: hide the Enter VR info card (`#xr-needs`) while any floating world prompt is visible
 * on desktop so it never covers in-game prompt lines (e.g. at 640x360), restoring it as soon as
 * no prompt is shown while keeping `#xr-enter` reachable and `#xr-why` ("Open in its own tab") untouched.
 */
export function shouldHideEnterVrCard(
  hasVisibleWorldPrompt: boolean,
  inSession: boolean,
): boolean {
  return !inSession && hasVisibleWorldPrompt;
}
