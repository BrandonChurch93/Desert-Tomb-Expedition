// The desktop drop key, end to end on the real key path (Ruling 538mh, job 6): key events go into the production
// listeners of `bindDesktopControls`; its actions are wired as `src/main.ts` wires them (E to the live press, Q to the
// live let-go); the held keys and the mouse fill the live move exactly as the page's loop fills it, one tick a frame.
// No tool, timer or message is set by a test after the walker stands where the test starts.
// Time here is game time: the dropped words come `messages.dropSeconds` of game time after the let-go, which is that
// many seconds only when the page keeps `clock.tickHz` ticks a second. A slow browser runs slow, never ahead.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { bindDesktopControls } from './desktop-controls';
import { WalkSimulation } from '../walk/simulation';
import { dropHeldLive, interactLive, liveNumbers, stepLiveTicks } from '../walk/live-step';
import { buildLayoutColliders, floorHeightAt } from '../scenes/colliders';

const config = JSON.parse(readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8'));
const nums = liveNumbers(config);
const colliders = buildLayoutColliders();
const { dropSeconds } = config.messages as { dropSeconds: number };
const DROP_TICKS = Math.round(dropSeconds * nums.tickHz);
type Result = { action: string; detail: string };

/** The walk as the engine starts it cold (`src/core/engine.ts`, the blockout start): at Dig Camp, facing the open crate. */
function coldStart(): WalkSimulation {
  const sim = new WalkSimulation(config.seed, config.clock.tickHz);
  const w = sim.state.walker;
  w.yaw = Math.atan2(-(22.225 - w.x), -(54.381 - w.z));
  w.pitch = -0.1;
  return sim;
}

/** A desktop page around a walk: the production listeners, the wiring of `src/main.ts`, one tick a frame. */
function desktop(sim = coldStart()) {
  const doc = { pointerLockElement: null as EventTarget | null };
  const canvas = Object.assign(new EventTarget(), { ownerDocument: doc, requestPointerLock: () => {} });
  const win = new EventTarget();
  const held = new Set<string>();
  let yawDelta = 0;
  let pitchDelta = 0;
  const uses: Result[] = [];
  const drops: Result[] = [];
  bindDesktopControls(canvas as unknown as HTMLCanvasElement, win as unknown as Window, held, {
    dismissNote: () => {},
    use: () => { uses.push(interactLive(sim, nums, undefined, { canTakeCampCrateTools: () => true })); },
    drop: () => { drops.push(dropHeldLive(sim, colliders, nums)); },
    look: (dx, dy) => { yawDelta -= dx * 0.0025; pitchDelta -= dy * 0.0025; },
  });
  const fire = (name: string, data: object) => win.dispatchEvent(Object.assign(new Event(name), data));
  const page = {
    sim, uses, drops,
    keyDown: (code: string, repeat = false) => fire('keydown', { code, repeat }),
    keyUp: (code: string) => fire('keyup', { code }),
    press: (code: string) => { page.keyDown(code); page.keyUp(code); },
    /** Frames of the page's loop, one tick each. */
    frames: (n: number) => {
      for (let i = 0; i < n; i++) {
        const f = (held.has('KeyW') || held.has('ArrowUp') ? 1 : 0) - (held.has('KeyS') || held.has('ArrowDown') ? 1 : 0);
        const r = (held.has('KeyD') ? 1 : 0) - (held.has('KeyA') ? 1 : 0);
        const t = (held.has('ArrowRight') ? 1 : 0) - (held.has('ArrowLeft') ? 1 : 0);
        const run = held.has('ShiftLeft') || held.has('ShiftRight');
        stepLiveTicks(sim, colliders, nums, { forward: f, right: r, turn: t, run, yawDelta, pitchDelta }, 1);
        yawDelta = 0; pitchDelta = 0;
      }
    },
    /** Holds a key until the test is true, at most `maxFrames` frames. Returns the frames it took. */
    holdUntil: (code: string, done: () => boolean, maxFrames = 3000) => {
      page.keyDown(code);
      let n = 0;
      while (!done() && n < maxFrames) { page.frames(1); n++; }
      page.keyUp(code);
      return n;
    },
  };
  return page;
}
const where = (sim: WalkSimulation) => {
  const inv = sim.state.tools.inventory;
  return { torch: inv.torch.location, prybar: inv.prybar.location, disc: inv.disc.location, brush: inv.brush.location };
};
const words = (sim: WalkSimulation) => sim.state.tools.activeMessages.map((m) => `${m.kind}:${m.thing}:${m.text}`);

/** From the cold start at Dig Camp: walks in to the open crate with W and takes the three things with three presses of E. */
function campWithTools() {
  const page = desktop();
  const w = page.sim.state.walker;
  const startX = w.x;
  page.holdUntil('KeyW', () => startX - w.x >= 1.4);
  page.press('KeyE'); page.press('KeyE'); page.press('KeyE');
  return page;
}

describe('desktop drop key on the real key path (job 6)', () => {
  it('Q lets go of the main hand at once, then of the other hand, and a held Q does not repeat', () => {
    const page = campWithTools();
    const { sim } = page;
    expect(page.uses.map((u) => u.action)).toEqual(['pickup', 'pickup', 'pickup']);
    expect(where(sim)).toEqual({ torch: 'other_hand', prybar: 'main_hand', disc: 'rides_at', brush: 'rides_at' });

    const w = sim.state.walker;
    page.keyDown('KeyQ');
    expect(page.drops).toEqual([{ action: 'drop', detail: 'Dropped prybar' }]);
    expect(where(sim).prybar).toBe('ground');
    const bar = sim.state.tools.positions.prybar;
    expect(Math.hypot(bar[0] - w.x, bar[2] - w.z)).toBeCloseTo(0.75, 6);
    expect(bar[1]).toBeCloseTo(floorHeightAt(bar[0], bar[2]) + 0.08, 6);

    // The key stays down: the browser's repeats let go of nothing more.
    for (let i = 0; i < 30; i++) { page.keyDown('KeyQ', true); page.frames(1); }
    expect(page.drops.length).toBe(1);
    expect(where(sim).torch).toBe('other_hand');
    page.keyUp('KeyQ');

    page.press('KeyQ');
    expect(page.drops[1]).toEqual({ action: 'drop', detail: 'Dropped torch' });
    expect(where(sim)).toEqual({ torch: 'ground', prybar: 'ground', disc: 'rides_at', brush: 'rides_at' });

    // What rides is never let go by Q.
    page.press('KeyQ');
    expect(page.drops[2]).toEqual({ action: 'none', detail: 'No tool held' });
    expect(where(sim)).toEqual({ torch: 'ground', prybar: 'ground', disc: 'rides_at', brush: 'rides_at' });
  });

  it('the dropped words stand above the thing after dropSeconds of game time, not before, and go when E takes it back', () => {
    const page = campWithTools();
    const { sim } = page;
    page.press('KeyQ');
    expect(where(sim).prybar).toBe('ground');
    page.frames(DROP_TICKS - 2);
    expect(words(sim)).toEqual([]);
    page.frames(4);
    expect(words(sim)).toEqual(['dropped_above:prybar:Pick up your pry bar.']);
    const m = sim.state.tools.activeMessages[0]!;
    const bar = sim.state.tools.positions.prybar;
    expect(m.atReadingDistance).toBe(false);
    expect([m.worldPosition[0], m.worldPosition[2]]).toEqual([bar[0], bar[2]]);
    expect(m.worldPosition[1]).toBeGreaterThan(bar[1]);

    page.press('KeyE');
    expect(page.uses.at(-1)).toEqual({ action: 'pickup', detail: 'Picked up prybar' });
    expect(where(sim).prybar).toBe('main_hand');
    expect(words(sim)).toEqual([]);
  });

  it('a key event that carries no code does nothing: the game reads the physical key', () => {
    const page = campWithTools();
    page.keyDown('');
    expect(page.drops).toEqual([]);
    expect(where(page.sim).prybar).toBe('main_hand');
  });

  it('Tomb Front: with the pry bar let go by Q the door seal stays shut and shows its dropped words; taken back, E turns the disc', () => {
    // The walker stands before the Tomb Front door with what he carries from Dig Camp; every step after is a key.
    const sim = new WalkSimulation(config.seed, config.clock.tickHz);
    const st = sim.state;
    const w = st.walker;
    w.x = 0; w.z = 9; w.y = floorHeightAt(0, 9); w.yaw = 0; st.areaId = '2';
    const inv = st.tools.inventory;
    inv.torch.location = 'other_hand'; inv.torch.lit = true; inv.torch.everPickedUp = true;
    inv.prybar.location = 'main_hand'; inv.prybar.everPickedUp = true;
    inv.disc.location = 'rides_at'; inv.disc.everPickedUp = true;
    const page = desktop(sim);

    page.press('KeyQ');
    expect(page.drops).toEqual([{ action: 'drop', detail: 'Dropped prybar' }]);
    const bar = [...st.tools.positions.prybar];
    expect(bar[2]).toBeCloseTo(8.25, 6);

    // On to the door seal, out of reach of the bar: E tries the seal, which stays shut and names the bar.
    page.holdUntil('KeyW', () => w.z <= 3.6);
    page.press('KeyE');
    expect(page.uses.at(-1)).toEqual({ action: 'door_blocked', detail: 'Missing: prybar' });
    expect(st.mechanisms.doorSunDiscTurned).toBe(false);
    expect(st.tools.doorSealMessages.map((m) => [m.thing, m.text, m.atReadingDistance])).toEqual([
      ['prybar', 'Pick up your pry bar.', true],
    ]);
    const at = st.tools.doorSealMessages[0]!.worldPosition;
    expect(at[2]).toBeGreaterThan(w.z); // toward the bar, behind him
    expect(at[2]).toBeLessThan(bar[2]!);

    // Back to the bar with S, E takes it, forward again, E turns the disc.
    page.holdUntil('KeyS', () => w.z >= 6.0);
    page.press('KeyE');
    expect(page.uses.at(-1)).toEqual({ action: 'pickup', detail: 'Picked up prybar' });
    expect(st.tools.doorSealMessages).toEqual([]);
    page.holdUntil('KeyW', () => w.z <= 3.6);
    page.press('KeyE');
    expect(page.uses.at(-1)).toEqual({ action: 'door_open', detail: 'Sun disc turned in door seal' });
    expect(st.mechanisms.doorSunDiscTurned).toBe(true);
    expect(st.tools.doorSealMessages).toEqual([]);
  });
});
