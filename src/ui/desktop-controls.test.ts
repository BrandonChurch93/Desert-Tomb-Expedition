import { describe, expect, it, vi } from 'vitest';
import { bindDesktopControls } from './desktop-controls';

// Use the production listener binding without a renderer or a special game start.
function setup() {
  const doc = { pointerLockElement: null as EventTarget | null };
  const canvas = Object.assign(new EventTarget(), { ownerDocument: doc, requestPointerLock: vi.fn() });
  const win = new EventTarget();
  const held = new Set<string>();
  const actions = { dismissNote: vi.fn(), use: vi.fn(), drop: vi.fn(), satchelKey: vi.fn(), look: vi.fn() };
  bindDesktopControls(canvas as unknown as HTMLCanvasElement, win as unknown as Window, held, actions);
  const fire = (target: EventTarget, name: string, data = {}) =>
    target.dispatchEvent(Object.assign(new Event(name), data));
  const down = () => fire(canvas, 'mousedown');
  const up = () => fire(win, 'mouseup');
  const move = (movementX: number, movementY: number) => fire(win, 'mousemove', { movementX, movementY });
  const click = () => fire(canvas, 'click');
  const key = (name: string, code: string, repeat = false) => fire(win, name, { code, repeat });
  return { canvas, doc, held, actions, down, up, move, click, key };
}

describe('desktop expedition input', () => {
  it('uses once and requests pointer lock on a deliberate click', () => {
    const h = setup(); h.down(); h.up(); h.click();
    expect(h.actions.use).toHaveBeenCalledTimes(1);
    expect(h.canvas.requestPointerLock).toHaveBeenCalledTimes(1);
  });
  it('keeps a five-pixel wobble clickable', () => {
    const h = setup(); h.down(); h.move(3, 4); h.up(); h.click();
    expect(h.actions.look).toHaveBeenCalledWith(3, 4);
    expect(h.actions.use).toHaveBeenCalledTimes(1);
  });
  it('turns the view without using or locking at six pixels, even if the drag returns to its start', () => {
    const h = setup(); h.down(); h.move(3, 0); h.move(-3, 0); h.up(); h.click();
    expect(h.actions.look.mock.calls).toEqual([[3, 0], [-3, 0]]);
    expect(h.actions.use).not.toHaveBeenCalled();
    expect(h.canvas.requestPointerLock).not.toHaveBeenCalled();
    h.down(); h.up(); h.click();
    expect(h.actions.use).toHaveBeenCalledTimes(1);
  });
  it('does not swallow the next deliberate click after a release outside the canvas', () => {
    const h = setup(); h.down(); h.move(40, -8); h.up(); // no canvas click
    h.move(50, 25); h.down(); h.up(); h.click();
    expect(h.actions.look.mock.calls).toEqual([[40, -8]]);
    expect(h.actions.use).toHaveBeenCalledTimes(1);
  });
  it('keeps E and Q independent of mouse suppression and ignores key repeats', () => {
    const h = setup(); h.down(); h.move(20, 1); h.up();
    h.key('keydown', 'KeyE'); h.key('keydown', 'KeyE', true); h.click();
    expect(h.actions.use).toHaveBeenCalledTimes(1);
    h.key('keydown', 'KeyQ'); h.key('keydown', 'KeyQ', true);
    expect(h.actions.drop).toHaveBeenCalledTimes(1);
    h.key('keydown', 'KeyK'); h.key('keydown', 'KeyK', true);
    expect(h.actions.satchelKey).toHaveBeenCalledTimes(1);
    expect(h.held.has('KeyE')).toBe(true);
    h.key('keyup', 'KeyE'); expect(h.held.has('KeyE')).toBe(false);
  });
  it('keeps free pointer-locked look and never suppresses a locked click for mouse travel', () => {
    const h = setup(); h.doc.pointerLockElement = h.canvas;
    h.move(12, -9); h.down(); h.move(24, 10); h.up(); h.click();
    expect(h.actions.look.mock.calls).toEqual([[12, -9], [24, 10]]);
    expect(h.actions.use).toHaveBeenCalledTimes(1);
    expect(h.canvas.requestPointerLock).not.toHaveBeenCalled();
  });
});
