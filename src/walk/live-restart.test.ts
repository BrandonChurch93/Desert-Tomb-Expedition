// The restart at the end (Ruling 538mh, job 7), on the real key path: key events go into the production listeners
// of `bindDesktopControls`; its actions are wired as `src/main.ts` wires them, and the restart does what
// `Engine.restartAtEnd` does to the walk (only at the end state: a new walk as the engine starts it cold).
// The headset's press goes through `stepSessionFrame`, as `Engine.stepSession` calls it.
// How a test comes to stand at the canyon mouth: by the walk's own route script (`buildFullRouteScript`), which is
// not hand play and is not what is under test here; it leaves every tool, door, fire and trap of the game changed,
// which is what a restart has to clear. The restart press itself is always a real key event or a session's sample.
// The scene's side of the restart (what is drawn) cannot be built without a browser: it is measured there.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { bindDesktopControls } from '../ui/desktop-controls';
import { buildLayoutColliders } from '../scenes/colliders';
import { dropHeldLive, interactLive, liveNumbers, stepLiveTicks } from './live-step';
import {
  RESTART_KEY_CODE,
  RESTART_WORDS_AHEAD_M,
  RESTART_WORDS_CONTROLLER,
  RESTART_WORDS_DESKTOP,
  RESTART_WORDS_HAND,
  atWalkEnd,
  liveRestartPrompts,
  sessionAsksRestart,
} from './live-restart';
import { newSessionRigState, sessionNumbers, stepSessionFrame, type SessionHandSample, type SessionSample } from './session-input';
import { WalkSimulation, buildFullRouteScript } from './simulation';
import { WALK_STATE_TABLE } from './state-table';

const config = JSON.parse(readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8'));
const nums = liveNumbers(config);
const colliders = buildLayoutColliders();
const text = (sim: WalkSimulation) => JSON.stringify(sim.state);

/** The walk as the engine starts it cold (`Engine.reset`): at Dig Camp, facing the open crate. */
function coldStart(): WalkSimulation {
  const sim = new WalkSimulation(config.seed, config.clock.tickHz);
  const w = sim.state.walker;
  w.yaw = Math.atan2(-(22.225 - w.x), -(54.381 - w.z));
  w.pitch = -0.1;
  return sim;
}

/** Stands the walk at the canyon mouth by the route script (see the note at the top). */
function toTheEnd(sim: WalkSimulation): void {
  sim.runScript(buildFullRouteScript({ includeTreasury: true, escapeRun: true }));
  expect(sim.state.stateId).toBe('escape_canyon_mouth');
  expect(sim.state.stateId).toBe(WALK_STATE_TABLE.endStateId);
}

/** A desktop page around a walk: the production listeners, the wiring of `src/main.ts`, one tick a frame. */
function desktop() {
  const doc = { pointerLockElement: null as EventTarget | null };
  const canvas = Object.assign(new EventTarget(), { ownerDocument: doc, requestPointerLock: () => {} });
  const win = new EventTarget();
  const held = new Set<string>();
  const page = {
    sim: coldStart(),
    restarts: 0,
    keyDown: (code: string, repeat = false) => win.dispatchEvent(Object.assign(new Event('keydown'), { code, repeat })),
    keyUp: (code: string) => win.dispatchEvent(Object.assign(new Event('keyup'), { code })),
    press: (code: string) => { page.keyDown(code); page.keyUp(code); },
    frames: (n: number) => {
      for (let i = 0; i < n; i++) {
        const f = (held.has('KeyW') || held.has('ArrowUp') ? 1 : 0) - (held.has('KeyS') || held.has('ArrowDown') ? 1 : 0);
        const r = (held.has('KeyD') ? 1 : 0) - (held.has('KeyA') ? 1 : 0);
        const run = held.has('ShiftLeft') || held.has('ShiftRight');
        stepLiveTicks(page.sim, colliders, nums, { forward: f, right: r, turn: 0, run, yawDelta: 0, pitchDelta: 0 }, 1);
      }
    },
  };
  bindDesktopControls(canvas as unknown as HTMLCanvasElement, win as unknown as Window, held, {
    dismissNote: () => {},
    use: () => { interactLive(page.sim, nums, undefined, { canTakeCampCrateTools: () => true }); },
    drop: () => { dropHeldLive(page.sim, colliders, nums); },
    look: () => {},
    // As Engine.restartAtEnd: nothing unless the walk stands at its end state; then the walk of a cold start.
    restart: () => { if (!atWalkEnd(page.sim.state)) return; page.sim = coldStart(); page.restarts++; },
  });
  return page;
}

describe('the restart at the end, desktop: the R key on the real key path (job 7)', () => {
  it('the key is R', () => {
    expect(RESTART_KEY_CODE).toBe('KeyR');
  });

  it('R does nothing at the Dig Camp start and nothing in the middle of play', () => {
    const page = desktop();
    const atStart = text(page.sim);
    page.press('KeyR');
    expect(page.restarts).toBe(0);
    expect(text(page.sim)).toBe(atStart);

    // Hand play: W in to the open crate, E three times.
    const w = page.sim.state.walker;
    const startX = w.x;
    page.keyDown('KeyW');
    for (let n = 0; startX - w.x < 1.4 && n < 3000; n++) page.frames(1);
    page.keyUp('KeyW');
    page.press('KeyE'); page.press('KeyE'); page.press('KeyE');
    expect(page.sim.state.tools.inventory.torch.everPickedUp).toBe(true);
    const sim = page.sim;
    const mid = text(sim);
    page.press('KeyR');
    expect(page.restarts).toBe(0);
    expect(page.sim).toBe(sim);
    expect(text(page.sim)).toBe(mid);
  });

  it('R at the canyon mouth puts the whole game back at the Dig Camp start: the state is a fresh start, to the letter', () => {
    const page = desktop();
    toTheEnd(page.sim);
    const fresh = coldStart();
    const end = page.sim.state;
    // The end is as far from the start as the game goes.
    expect(end.mechanisms.escapeActive).toBe(true);
    expect(end.tools.inventory.mask.location).toBe('main_hand');
    expect(end.tools.inventory.key.everPickedUp).toBe(true);
    expect(end.tick).toBeGreaterThan(1000);
    expect(text(page.sim)).not.toBe(text(fresh));

    // Keys that are not the restart leave the end standing.
    for (const code of ['KeyE', 'KeyT', 'Space', 'Enter', 'Escape']) page.press(code);
    expect(page.restarts).toBe(0);
    expect(page.sim.state.stateId).toBe('escape_canyon_mouth');

    page.keyDown('KeyR');
    expect(page.restarts).toBe(1);
    expect(page.sim.state.stateId).toBe('camp_arrival');
    expect(page.sim.state.stateId).toBe(WALK_STATE_TABLE.startStateId);
    expect(text(page.sim)).toBe(text(fresh));
    // A held R repeats the key: no second restart (and none could act: the walk is no longer at its end).
    page.keyDown('KeyR', true); page.keyDown('KeyR', true); page.keyUp('KeyR');
    expect(page.restarts).toBe(1);

    // The restarted game plays as a fresh one: the same frames give the same state.
    const again = desktop();
    for (const p of [page, again]) {
      p.keyDown('KeyW'); p.frames(90); p.keyUp('KeyW');
      p.press('KeyE'); p.frames(30);
    }
    expect(text(page.sim)).toBe(text(again.sim));
    expect(page.sim.state.tick).toBe(120);
  });

  it('the words at the end name the press, stand 2 m ahead where the walker looks, and show nowhere else', () => {
    const sim = coldStart();
    const eye = config.walk.eyeHeightM as number;
    expect(liveRestartPrompts(sim.state, eye)).toEqual([]);
    expect(liveRestartPrompts(sim.state, eye, true)).toEqual([]);
    toTheEnd(sim);
    const w = sim.state.walker;
    const [m] = liveRestartPrompts(sim.state, eye);
    expect(m.text).toBe(RESTART_WORDS_DESKTOP);
    expect(m.text).toBe('R: Start again');
    expect(Math.hypot(m.worldPosition[0] - w.x, m.worldPosition[2] - w.z)).toBeCloseTo(RESTART_WORDS_AHEAD_M, 6);
    // Ahead: along the walker's forward, (-sin(yaw), -cos(yaw)).
    const ahead = (m.worldPosition[0] - w.x) * -Math.sin(w.yaw) + (m.worldPosition[2] - w.z) * -Math.cos(w.yaw);
    expect(ahead).toBeCloseTo(RESTART_WORDS_AHEAD_M, 6);
    // Inside the 2.5 m reach within which the world shows a prompt.
    expect(m.walkerDistanceM).toBeLessThanOrEqual(2.5);
    expect(liveRestartPrompts(sim.state, eye, true)[0].text).toBe(RESTART_WORDS_CONTROLLER);
    expect(liveRestartPrompts(sim.state, eye, true, 'controller')[0].text).toBe('Squeeze to start again');
    expect(liveRestartPrompts(sim.state, eye, true, 'hand')[0].text).toBe(RESTART_WORDS_HAND);
    expect(RESTART_WORDS_HAND).toBe('Pinch the air to start again');
    // Engine forwards sessionInputKind so controller vs tracked-hand end words match the active way of play (Ruling 538ta).
    const engineSrc = readFileSync(new URL('../core/engine.ts', import.meta.url), 'utf8');
    expect(engineSrc).toContain('liveRestartPrompts(s, this.config.walk.eyeHeightM, this.inSession, this.sessionInputKind)');
  });
});

describe('the restart at the end, headset: a press that does nothing else (job 7)', () => {
  const n = sessionNumbers(config);
  const hand = (over: Partial<SessionHandSample> = {}): SessionHandSample =>
    ({ kind: 'controller', position: [0, 1.2, -0.3], quaternion: [0, 0, 0, 1], squeeze: 0, pinch: 0, stick: [0, 0], stickPressed: false, ...over });
  const sample = (over: Partial<SessionSample> = {}): SessionSample =>
    ({ head: { position: [0, 1.6, 0], quaternion: [0, 0, 0, 1] }, left: hand({ position: [-0.2, 1.2, -0.3] }), right: hand({ position: [0.2, 1.2, -0.3] }), ...over });

  /** One frame of a session as Engine.stepSession steps it; true if the frame asks for the restart. */
  function frame(sim: WalkSimulation, st: ReturnType<typeof newSessionRigState>, s: SessionSample): boolean {
    const wasAtEnd = atWalkEnd(sim.state);
    const r = stepSessionFrame(sim, colliders, nums, n, st, s, 1);
    return sessionAsksRestart(wasAtEnd, sim.state, r.actions);
  }

  it('at the canyon mouth a controller trigger asks for the restart, once for one pull', () => {
    const sim = coldStart();
    toTheEnd(sim);
    const st = newSessionRigState();
    expect(frame(sim, st, sample())).toBe(false);
    expect(frame(sim, st, sample({ left: hand({ pinch: 1 }) }))).toBe(true);
    // Still held: no second ask until it is let go and pulled again.
    expect(frame(sim, st, sample({ left: hand({ pinch: 1 }) }))).toBe(false);
    expect(frame(sim, st, sample())).toBe(false);
    expect(frame(sim, st, sample({ right: hand({ pinch: 1 }) }))).toBe(true);
  });

  it('a tracked hand that is empty asks by its pinch; letting go never asks', () => {
    const sim = coldStart();
    toTheEnd(sim);
    const st = newSessionRigState();
    const empty = hand({ kind: 'hand', position: [-0.2, 1.2, -0.3] });
    expect(frame(sim, st, sample({ left: empty }))).toBe(false);
    expect(frame(sim, st, sample({ left: { ...empty, pinch: 1 } }))).toBe(true);
    expect(frame(sim, st, sample({ left: empty }))).toBe(false); // the let-go
  });

  it('the same presses anywhere before the end ask nothing', () => {
    const sim = coldStart();
    const st = newSessionRigState();
    expect(frame(sim, st, sample({ left: hand({ pinch: 1 }), right: hand({ pinch: 1 }) }))).toBe(false);
    expect(frame(sim, st, sample({ left: hand({ squeeze: 1 }) }))).toBe(false);
    expect(sessionAsksRestart(false, { stateId: 'escape_canyon_mouth' }, [{ kind: 'use', action: 'none' }])).toBe(false);
    expect(sessionAsksRestart(true, { stateId: 'escape_canyon_mouth' }, [{ kind: 'use', action: 'pickup' }])).toBe(false);
    expect(sessionAsksRestart(true, { stateId: 'escape_canyon_mouth' }, [{ kind: 'release', action: 'none' }])).toBe(false);
    expect(sessionAsksRestart(true, { stateId: 'escape_canyon_mouth' }, [{ kind: 'grab', action: 'none' }])).toBe(true);
  });
});
