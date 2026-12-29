// While the loading screen is up (Rulings 538qw and 538qz): the walk is not stepped, the keys and the mouse do
// nothing, and the Enter VR button cannot be pressed, by pointer or by keyboard. The aim: nothing made in code can
// reach the walker's eyes, on the page or in a headset session, however long a made file is refused.
//
// This runs the real `src/main.ts` with the real key listeners (`src/ui/desktop-controls.ts`) and the real fixed
// clock. The engine is a recorder (no drawing), the page is a small stand-in of the few elements `main.ts` touches,
// and the test hands out the frames and the time itself. No real time runs.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FixedClock } from './core/clock';

const h = vi.hoisted(() => ({
  nowMs: 0,
  engine: null as any,
  firstCampReady: Promise.resolve() as Promise<void>,
}));

vi.mock('./core/realtime', () => ({ realNowMs: () => h.nowMs }));
vi.mock('./core/frameYield', () => ({ yieldNextFrame: () => Promise.resolve(), notifySessionFrame: () => {} }));
vi.mock('./core/config', () => ({ loadConfigInPage: () => ({ seed: 7 }) }));
vi.mock('./capture/interface', () => ({ frameInterface: () => ({}) }));
vi.mock('./core/engine', () => ({
  Engine: class {
    canvas: any;
    renderer: any;
    // 50 ticks a second: a frame every 20 ms is one whole tick, with no rounding.
    clock = new FixedClock({ tickHz: 50, physicsSubsteps: 1, captureFps: 50, maxCatchUpTicks: 6 });
    blockout = {
      firstCampReady: h.firstCampReady,
      startPostFirstFrameAssets: vi.fn(),
      startPrefetchChain: vi.fn(),
      prepareAllAreasForHeadset: vi.fn(async () => {}),
    };
    walkSim = { state: { walker: { z: 55 }, tick: 0, areaId: 'camp' } };
    format = { width: 320, height: 180, fps: 60 };
    tier = 'rough';
    roomCullingEnabled = true;
    init = vi.fn(async () => {});
    setFormat = vi.fn();
    setHeadsetPrewarmActive = vi.fn();
    warmupHeadsetAllAreas = vi.fn(async () => {});
    stepBlockoutLive = vi.fn();
    stepBlockoutAutopilot = vi.fn();
    drawDesktopLive = vi.fn();
    drawLive = vi.fn();
    interactBlockout = vi.fn();
    dropHeldBlockout = vi.fn();
    toggleSatchelKeyBlockout = vi.fn();
    restartAtEnd = vi.fn(() => true);
    beginSession = vi.fn();
    endSession = vi.fn();
    constructor() {
      const canvas: any = new EventTarget();
      // The pointer is locked to the canvas, so every mouse move is a look.
      canvas.ownerDocument = { pointerLockElement: canvas };
      canvas.requestPointerLock = () => {};
      this.canvas = canvas;
      this.renderer = {
        domElement: canvas,
        xr: { isPresenting: false, enabled: false, setSession: vi.fn(async () => {}), getReferenceSpace: () => null },
        getContext: () => ({}),
        setAnimationLoop: vi.fn(),
      };
      h.engine = this;
    }
  },
}));

class El extends EventTarget {
  id = '';
  textContent = '';
  disabled = false;
  style: Record<string, string> = {};
  parentNode: unknown = null;
  clientWidth = 320;
  clientHeight = 180;
  setAttribute(): void {}
  remove(): void { this.parentNode = null; }
}

const START_LINES = 'Desert Tomb Expedition';

/** Opens the page at `search` and hands back what the test drives and reads. */
async function openPage(search: string, firstCampReady: Promise<void>) {
  vi.resetModules();
  h.nowMs = 1000;
  h.engine = null;
  h.firstCampReady = firstCampReady;
  const body = {};
  const els = new Map<string, El>();
  for (const id of ['note', 'loading', 'stage']) { const e = new El(); e.id = id; e.parentNode = body; els.set(id, e); }
  const doc = {
    getElementById: (id: string) => { const e = els.get(id); return e && e.parentNode ? e : null; },
    createElement: () => new El(),
    body: { appendChild: (e: El) => { e.parentNode = body; els.set(e.id, e); return e; } },
  };
  const win: any = new EventTarget();
  const frames: Array<() => void> = [];
  const requestSession = vi.fn(async () => ({ addEventListener: () => {}, end: async () => {} }));
  vi.stubGlobal('document', doc);
  vi.stubGlobal('window', win);
  vi.stubGlobal('location', { search });
  vi.stubGlobal('navigator', { xr: { isSessionSupported: async () => true, requestSession } });
  vi.stubGlobal('isSecureContext', true);
  vi.stubGlobal('addEventListener', () => {});
  vi.stubGlobal('requestAnimationFrame', (cb: () => void) => { frames.push(cb); return frames.length; });
  await import('./main');
  await win.__DTE__.ready;
  const settle = async () => { for (let i = 0; i < 4; i++) await new Promise<void>((r) => setTimeout(r, 0)); };
  await settle();
  const fire = (name: string, data: object) => win.dispatchEvent(Object.assign(new Event(name), data));
  return {
    engine: h.engine,
    requestSession,
    settle,
    loadingUp: () => doc.getElementById('loading') !== null,
    note: () => els.get('note')!,
    button: () => doc.getElementById('xr-enter'),
    /** Frames of the page, 20 ms apart: one tick of the clock each. */
    frames: (n: number) => {
      for (let i = 0; i < n; i++) {
        h.nowMs += 20;
        for (const cb of frames.splice(0)) cb();
      }
    },
    keyDown: (code: string) => fire('keydown', { code, repeat: false }),
    keyUp: (code: string) => fire('keyup', { code }),
    mouseMove: (dx: number, dy: number) => fire('mousemove', { movementX: dx, movementY: dy }),
    /** A press of the button that reaches its own listener, as the keyboard's Enter on a focused button does. */
    pressButton: async () => {
      doc.getElementById('xr-enter')!.dispatchEvent(new Event('click'));
      await settle();
    },
  };
}

function gate(): { ready: Promise<void>; open: () => void } {
  let open = () => {};
  const ready = new Promise<void>((r) => { open = r; });
  return { ready, open };
}

afterEach(() => { vi.unstubAllGlobals(); });

describe('while the loading screen is up (Rulings 538qw, 538qz)', () => {
  it('the walk is not stepped and the keys and the mouse do nothing; they work once it is gone', async () => {
    const camp = gate(); // a refused camp file: the first load is not over
    const page = await openPage('?mode=live', camp.ready);
    const e = page.engine;

    page.keyDown('KeyW');
    page.mouseMove(40, 12);
    page.frames(120);
    for (const code of ['KeyE', 'KeyQ', 'KeyK', 'KeyR']) { page.keyDown(code); page.keyUp(code); }
    page.frames(120);

    expect(page.loadingUp()).toBe(true);
    expect(e.stepBlockoutLive.mock.calls.length, 'walk steps under the loading screen').toBe(0);
    expect(e.blockout.startPostFirstFrameAssets.mock.calls.length, 'later downloads started by a key').toBe(0);
    expect(e.interactBlockout.mock.calls.length, 'E under the loading screen').toBe(0);
    expect(e.dropHeldBlockout.mock.calls.length, 'Q under the loading screen').toBe(0);
    expect(e.toggleSatchelKeyBlockout.mock.calls.length, 'K under the loading screen').toBe(0);
    expect(e.restartAtEnd.mock.calls.length, 'R under the loading screen').toBe(0);
    expect(page.note().textContent, 'the start lines are still there to be read').toContain(START_LINES);
    expect(e.drawDesktopLive.mock.calls.length, 'the one drawing under the loading screen, as before').toBe(1);

    // The file arrives: the loading screen goes, and the game plays from its first tick.
    camp.open();
    await page.settle();
    expect(page.loadingUp()).toBe(false);
    expect(e.stepBlockoutLive.mock.calls.length).toBe(0);
    page.frames(1);
    expect(e.stepBlockoutLive.mock.calls.length).toBe(1);
    const [input, ticks] = e.stepBlockoutLive.mock.calls[0];
    // W is still held, so the walker walks; the look made under the loading screen is not owed.
    expect(input).toEqual({ forward: 1, right: 0, turn: 0, run: false, yawDelta: 0, pitchDelta: 0 });
    // One frame, one tick: the time spent under the loading screen is not caught up.
    expect(ticks).toBe(1);
    page.keyDown('KeyE');
    expect(e.interactBlockout.mock.calls.length).toBe(1);
    expect(page.note().textContent).toBe('H: controls');
  });

  it('the Enter VR button is disabled and starts no session; it is enabled once the loading screen is gone', async () => {
    const camp = gate();
    const page = await openPage('?mode=live', camp.ready);
    page.frames(10);

    const button = page.button();
    expect(button, 'the button is on the page').not.toBeNull();
    expect(page.loadingUp()).toBe(true);
    expect(button!.disabled, 'disabled under the loading screen').toBe(true);
    await page.pressButton();
    expect(page.requestSession.mock.calls.length, 'sessions asked for under the loading screen').toBe(0);
    expect(page.engine.beginSession.mock.calls.length).toBe(0);

    camp.open();
    await page.settle();
    expect(page.loadingUp()).toBe(false);
    expect(button!.disabled, 'enabled once the loading screen is gone').toBe(false);
    await page.pressButton();
    expect(page.requestSession.mock.calls.length).toBe(1);
    expect(page.engine.beginSession.mock.calls.length).toBe(1);
  });

  it('a button that comes after the loading screen has gone is enabled from the start', async () => {
    const page = await openPage('?mode=live', Promise.resolve());
    page.frames(3);
    await page.settle();
    expect(page.loadingUp()).toBe(false);
    expect(page.button()!.disabled).toBe(false);
  });

  it('an ordinary first load: no tick is stepped before the loading screen goes, then one tick a frame', async () => {
    const page = await openPage('?mode=live', Promise.resolve());
    const e = page.engine;
    page.frames(1); // the first frame draws once under the loading screen and waits for the camp
    await page.settle();
    expect(page.loadingUp()).toBe(false);
    expect(e.stepBlockoutLive.mock.calls.length).toBe(0);
    expect(e.blockout.prepareAllAreasForHeadset.mock.calls.length, 'the headset area preparation starts after it').toBe(1);
    page.frames(5);
    expect(e.stepBlockoutLive.mock.calls.map((c: unknown[]) => c[1])).toEqual([1, 1, 1, 1, 1]);
  });

  it('autopilot is not held: it steps from its second frame and clears the loading screen at its first drawing', async () => {
    const page = await openPage('?mode=autopilot', gate().ready);
    const e = page.engine;
    page.frames(1);
    expect(page.loadingUp()).toBe(false);
    page.frames(3);
    expect(e.stepBlockoutAutopilot.mock.calls.map((c: unknown[]) => c[0])).toEqual([1, 1, 1]);
    expect(e.stepBlockoutLive.mock.calls.length).toBe(0);
    expect(page.button(), 'no Enter VR button in autopilot').toBeNull();
  });
});
