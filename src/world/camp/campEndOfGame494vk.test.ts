// Job 494vk, rulings 538tm and 538tq: the end of the game holds until a deliberate act, an unbroken hold of
// 120 ticks (2.0 s). Node: no page, no headset.
// The walk is brought to its end from a cold start by the walk's own route script (`buildFullRouteScript`, as
// src/walk/live-restart.test.ts stands a walk at its end): every tool is taken and every door is opened by the
// script's own steps. From there every press is a key event into the production listeners of
// `bindDesktopControls`, or a session frame into `stepSessionFrame`, and the restart is asked by the production
// questions `keyHoldAsksRestart` and `sessionAsksRestart` (src/walk/live-restart.ts), called as
// src/core/engine.ts calls them (the last test reads those lines from the source).
import { readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import config from '../../../config/showcase.json';
import { buildLayoutColliders, type BoxCollider } from '../../scenes/colliders';
import { WalkSimulation, buildFullRouteScript } from '../../walk/simulation';
import { dropHeldLive, interactLive, liveNumbers, stepLiveTicks } from '../../walk/live-step';
import { bindDesktopControls } from '../../ui/desktop-controls';
import { newSessionRigState, sessionNumbers, stepSessionFrame, type SessionHandSample, type SessionSample } from '../../walk/session-input';
import { RESTART_HOLD_TICKS, atWalkEnd, keyHoldAsksRestart, liveRestartPrompts, newRestartHold, sessionAsksRestart } from '../../walk/live-restart';
import { WALK_STATE_TABLE } from '../../walk/state-table';

const live = liveNumbers(config);
const session = sessionNumbers(config);
const HZ = config.clock.tickHz;
const EYE = config.walk.eyeHeightM;
const END = 'escape_canyon_mouth';
const STALE = ['Take the torch.', 'Take the sun disc.'];
const lines: string[] = [];
const say = (l: string): void => { lines.push(l); console.log(`VK ${l}`); };

/** The solids that come and go with the game's state, as the page keeps them. */
function syncSolids(colliders: BoxCollider[], m: any): void {
  for (const c of colliders) {
    if (c.escapeOnly) {
      if (/^Heap of boulders where the door was/i.test(c.name)) c.active = m.escapeActive && m.escapeTombFrontCollapseProgress >= 0.85;
      else c.active = m.escapeActive;
    } else if (c.areaId === '2' && (/^Door slab with the socket ring/i.test(c.name) || /^Socket ring on the door slab/i.test(c.name))) {
      c.active = m.tombDoorOpenProgress < 0.85;
    }
  }
}

/** The walk as the engine starts it cold (`Engine.reset`): at Dig Camp, facing the open crate. */
function coldStart(): WalkSimulation {
  const sim = new WalkSimulation(config.seed, HZ);
  const w = sim.state.walker;
  w.yaw = Math.atan2(-(22.225 - w.x), -(54.381 - w.z));
  w.pitch = -0.1;
  return sim;
}

function atTheEnd(): WalkSimulation {
  const sim = coldStart();
  sim.runScript(buildFullRouteScript({ includeTreasury: true, escapeRun: true }));
  expect(sim.state.stateId).toBe(END);
  expect(WALK_STATE_TABLE.endStateId).toBe(END);
  return sim;
}

const held = (sim: WalkSimulation): string[] => [...(sim.state.tools.activeMessages as any[]), ...(((sim.state.tools as any).doorSealMessages ?? []) as any[])].map((x) => String(x.text));
const things = (sim: WalkSimulation): string => { const inv: any = sim.state.tools.inventory; return Object.keys(inv).map((id) => `${id} ${inv[id].location}${inv[id].lit ? ' lit' : ''}`).join(', '); };

/** A desktop page around a walk (at its end unless `from` is given): the production listeners, the wiring of src/main.ts and the engine's count, one tick a frame. */
function desktop(from?: WalkSimulation) {
  const colliders = buildLayoutColliders() as BoxCollider[];
  const doc = { pointerLockElement: null as EventTarget | null };
  const canvas = Object.assign(new EventTarget(), { ownerDocument: doc, requestPointerLock: () => {} });
  const win = new EventTarget();
  const down = new Set<string>();
  const hold = newRestartHold();
  const page = {
    sim: from ?? atTheEnd(), restarts: 0, said: '', rDown: false, ticks: 0, restartAtTick: -1,
    keyDown: (code: string, repeat = false) => win.dispatchEvent(Object.assign(new Event('keydown'), { code, repeat })),
    keyUp: (code: string) => win.dispatchEvent(Object.assign(new Event('keyup'), { code })),
    click: () => { canvas.dispatchEvent(new Event('mousedown')); win.dispatchEvent(new Event('mouseup')); canvas.dispatchEvent(new Event('click')); },
    frames: (n: number) => {
      for (let i = 0; i < n; i++) {
        const f = (down.has('KeyW') || down.has('ArrowUp') ? 1 : 0) - (down.has('KeyS') || down.has('ArrowDown') ? 1 : 0);
        const r = (down.has('KeyD') ? 1 : 0) - (down.has('KeyA') ? 1 : 0);
        const t = (down.has('ArrowRight') ? 1 : 0) - (down.has('ArrowLeft') ? 1 : 0);
        syncSolids(colliders, page.sim.state.mechanisms);
        // As Engine.stepBlockoutLive: the tick, then the hold's count; as Engine.restartAtEnd: the walk of a cold start.
        const wasAtEnd = atWalkEnd(page.sim.state);
        stepLiveTicks(page.sim, colliders, live, { forward: f, right: r, turn: t, run: down.has('ShiftLeft') || down.has('ShiftRight'), yawDelta: 0, pitchDelta: 0 } as any, 1);
        page.ticks++;
        if (keyHoldAsksRestart(hold, wasAtEnd, page.sim.state, page.rDown, 1)) { page.sim = coldStart(); page.restarts++; page.restartAtTick = page.ticks; }
      }
    },
  };
  bindDesktopControls(canvas as unknown as HTMLCanvasElement, win as unknown as Window, down, {
    dismissNote: () => {},
    use: () => { const r = interactLive(page.sim, live, undefined, { canTakeCampCrateTools: () => true }); page.said = `use: ${r.action}${r.detail ? ` (${r.detail})` : ''}`; },
    drop: () => { const r = dropHeldLive(page.sim, colliders, live); page.said = `drop: ${r.action}${r.detail ? ` (${r.detail})` : ''}`; },
    satchelKey: () => { page.said = 'satchel key asked'; },
    look: () => {},
    // As src/main.ts: the page only tells the engine that R is down or up.
    restart: (isDown: boolean) => { page.rDown = isDown; },
  });
  return page;
}

type Press = Partial<Record<'leftTrigger' | 'rightTrigger' | 'leftSqueeze' | 'rightSqueeze' | 'leftPinch' | 'rightPinch' | 'leftMiddle' | 'rightMiddle' | 'leftStickPress' | 'rightStickPress', number>>;

/** A session around a walk at its end: one tick a frame, the engine's own question after each frame (Engine.stepSession). */
function sessionAtEnd(kind: 'controller' | 'hand', leftAt: [number, number, number] = [-0.25, 1.4, -0.35]) {
  const colliders = buildLayoutColliders() as BoxCollider[];
  const rig = newSessionRigState();
  const hold = newRestartHold();
  const s = {
    sim: atTheEnd(), asked: 0, firstAskedAtFrame: -1, frames: 0, acts: [] as string[], p: {} as Press,
    frame: (n = 1) => {
      for (let i = 0; i < n; i++) {
        const hand = (side: 'left' | 'right'): SessionHandSample => {
          // The main (right) hand holds the mask and stays closed on it; the other hand is held up in the air.
          const main = side === 'right';
          const sq = s.p[`${side}Squeeze`] ?? 0, tr = s.p[`${side}Trigger`] ?? 0, pi = s.p[`${side}Pinch`] ?? 0;
          return {
            kind,
            position: main ? [0.25, 1.0, -0.1] : leftAt, quaternion: [0, 0, 0, 1],
            squeeze: kind === 'controller' ? Math.max(main ? 1 : 0, sq) : 0,
            pinch: kind === 'controller' ? tr : Math.max(main ? 1 : 0, pi),
            middlePinch: kind === 'hand' ? (s.p[`${side}Middle`] ?? 0) : 0,
            stick: [0, 0], stickPressed: (s.p[`${side}StickPress`] ?? 0) > 0,
          };
        };
        const sample: SessionSample = { head: { position: [0, 1.6, 0], quaternion: [0, 0, 0, 1] }, left: hand('left'), right: hand('right') };
        const wasAtEnd = atWalkEnd(s.sim.state);
        syncSolids(colliders, s.sim.state.mechanisms);
        const r = stepSessionFrame(s.sim, colliders, live, session, rig, sample, 1);
        s.frames++;
        for (const a of r.actions as any[]) s.acts.push(`${a.hand ?? ''} ${a.kind}: ${a.action}${a.detail ? ` (${a.detail})` : ''}`.trim());
        if (sessionAsksRestart(hold, wasAtEnd, s.sim.state, r.actions, rig, 1)) {
          s.asked++; if (s.firstAskedAtFrame < 0) s.firstAskedAtFrame = s.frames;
          // As Engine.restartAtEnd: the walk of a cold start, the session's floor space laid again, a held press stays held.
          s.sim = coldStart(); rig.started = false;
        }
      }
    },
    /** A press of `ticks` ticks, then let go; returns what the frames told. */
    press: (p: Press, ticks: number): string => {
      const a0 = s.asked, f0 = s.frames; s.acts = []; s.firstAskedAtFrame = -1;
      s.p = p; s.frame(ticks); s.p = {}; s.frame(2);
      return `${s.acts.length ? s.acts.join('; ') : 'no action'} > ${s.asked > a0 ? `ASKS THE RESTART (${s.asked - a0} time(s), first at tick ${s.firstAskedAtFrame - f0} of the press)` : 'no restart asked'}; state ${s.sim.state.stateId}`;
    },
  };
  // The script put the mask in the main hand: the session's own note of that hand is set closed by the test (a
  // wearer who carries the mask out holds his hand closed), and two frames settle it.
  rig.closed.main = true;
  s.frame(2);
  s.acts = []; s.asked = 0;
  return s;
}

describe('494vk item 1: the end of the game on the walk\'s own script from a cold start (node, measured)', () => {
  it('the state the game ends in, and the words', () => {
    const sim = atTheEnd();
    const s = sim.state, w = s.walker, m: any = s.mechanisms;
    say(`1 | COLD START BY THE WALK'S ROUTE SCRIPT (node; a script, not hand play): state ${s.stateId}, area ${s.areaId}, tick ${s.tick} (${(s.tick / HZ).toFixed(1)} s), he at [${w.x.toFixed(3)}, ${w.z.toFixed(3)}]; the escape on ${m.escapeActive}; things: ${things(sim)}`);
    say(`1 | words held in the state at the end: ${held(sim).length ? held(sim).map((t) => `"${t}"`).join('; ') : 'none'}`);
    for (const [way, inS, k] of [['desktop', false, 'controller'], ['controllers', true, 'controller'], ['tracked hands', true, 'hand']] as const) {
      const p = liveRestartPrompts(s as any, EYE, inS, k as any);
      say(`1 | the end words, ${way}: ${p.map((x) => `"${x.text}" ${(x.walkerDistanceM ?? NaN).toFixed(1)} m ahead`).join('; ') || 'none'}`);
    }
    const colliders = buildLayoutColliders() as BoxCollider[];
    syncSolids(colliders, m);
    stepLiveTicks(sim, colliders, live, { forward: 0, right: 0, turn: 0, run: false, yawDelta: 0, pitchDelta: 0 } as any, 60);
    say(`1 | one second on at the end (60 ticks, standing): state ${s.stateId}; words held: ${held(sim).length ? held(sim).map((t) => `"${t}"`).join('; ') : 'none'}`);
    const cold = coldStart();
    stepLiveTicks(cold, colliders, live, { forward: 0, right: 0, turn: 0, run: false, yawDelta: 0, pitchDelta: 0 } as any, 1);
    say(`1 | a cold start, one tick on: state ${cold.state.stateId}; words held: ${held(cold).map((t) => `"${t}"`).join('; ') || 'none'}; things: ${things(cold)}`);
    expect(s.stateId).toBe(END);
  }, 120_000);

  it('desktop: what each key does at the end', () => {
    for (const code of ['KeyE', 'KeyQ', 'KeyK', 'KeyR', 'KeyT', 'KeyF', 'Space', 'Enter', 'Escape', 'Tab', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft']) {
      const page = desktop();
      const before = page.sim.state.walker, x0 = before.x, z0 = before.z, yaw0 = before.yaw;
      page.said = '';
      page.keyDown(code); page.frames(6); page.keyUp(code); page.frames(2);
      const w = page.sim.state.walker;
      const moved = page.restarts ? 0 : Math.hypot(w.x - x0, w.z - z0), turned = page.restarts ? 0 : Math.abs(w.yaw - yaw0);
      say(`1 | desktop key ${code} (down 6 ticks): ${page.restarts ? 'RESTARTS' : 'no restart'}; ${page.said || 'the listeners called nothing'}${moved > 1e-6 ? `; he moved ${moved.toFixed(3)} m` : ''}${turned > 1e-6 ? `; he turned ${turned.toFixed(3)} rad` : ''}; state ${page.sim.state.stateId}; mask ${(page.sim.state.tools.inventory as any).mask.location}`);
    }
    const page = desktop();
    page.said = ''; page.click(); page.frames(2);
    say(`1 | desktop mouse click on the picture: ${page.restarts ? 'RESTARTS' : 'no restart'}; ${page.said || 'the listeners called nothing'}; state ${page.sim.state.stateId}`);
  }, 600_000);

  it('headset: what each control does at the end', () => {
    for (const [name, p] of [['left trigger', { leftTrigger: 1 }], ['right trigger (the hand that holds the mask)', { rightTrigger: 1 }], ['left grip (squeeze)', { leftSqueeze: 1 }], ['left thumbstick pressed', { leftStickPress: 1 }], ['right thumbstick pressed', { rightStickPress: 1 }]] as [string, Press][]) {
      const c = sessionAtEnd('controller');
      say(`1 | controllers, ${name}, 2 ticks: ${c.press(p, 2)}`);
    }
    {
      const c = sessionAtEnd('controller');
      c.acts = []; (c as any).p = {};
      // the right grip let go (it holds the mask) and closed again
      const a0 = c.asked;
      c.frame(1);
      say(`1 | controllers, right grip: it holds the mask; held on, 1 tick: ${c.acts.join('; ') || 'no action'} > ${c.asked > a0 ? 'ASKS THE RESTART' : 'no restart asked'}`);
    }
    for (const [name, p] of [['left index pinch in the air (1.4 m up, 0.35 m ahead)', { leftPinch: 1 }], ['left middle pinch in the air', { leftMiddle: 1 }]] as [string, Press][]) {
      const h = sessionAtEnd('hand');
      say(`1 | tracked hands, ${name}, 2 ticks: ${h.press(p, 2)}; things: ${things(h.sim)}`);
    }
    {
      const h = sessionAtEnd('hand', [-0.25, 1.0, -0.1]);
      say(`1 | tracked hands, left index pinch at the waist (1.0 m up, 0.1 m ahead), 2 ticks: ${h.press({ leftPinch: 1 }, 2)}; things: ${things(h.sim)}`);
    }
  }, 600_000);
});

describe('494vk item 2, ruling 538tm: a single stray press at the end does nothing', () => {
  it('desktop: R pressed and let go at once does not start the game again', () => {
    const page = desktop();
    page.keyDown('KeyR'); page.frames(3); page.keyUp('KeyR'); page.frames(3);
    expect(page.restarts, 'restarts after one short press of R').toBe(0);
    expect(page.sim.state.stateId).toBe(END);
  }, 120_000);

  it('controllers: one short pull of the trigger does not ask the restart', () => {
    const c = sessionAtEnd('controller');
    c.press({ leftTrigger: 1 }, 3);
    expect(c.asked, 'restarts asked by one short trigger pull').toBe(0);
    expect(c.sim.state.stateId).toBe(END);
  }, 120_000);

  it('controllers: one short squeeze of the empty hand does not ask the restart', () => {
    const c = sessionAtEnd('controller');
    c.press({ leftSqueeze: 1 }, 3);
    expect(c.asked, 'restarts asked by one short squeeze').toBe(0);
    expect(c.sim.state.stateId).toBe(END);
  }, 120_000);

  it('tracked hands: one short pinch in the air does not ask the restart', () => {
    const h = sessionAtEnd('hand');
    h.press({ leftPinch: 1 }, 3);
    expect(h.asked, 'restarts asked by one short pinch').toBe(0);
    expect(h.sim.state.stateId).toBe(END);
  }, 120_000);

  it('a press held under 2 s and let go asks nothing (1 s: 60 ticks), three ways', () => {
    const page = desktop();
    page.keyDown('KeyR'); page.frames(60); page.keyUp('KeyR'); page.frames(3);
    const c = sessionAtEnd('controller');
    c.press({ leftTrigger: 1 }, 60);
    const h = sessionAtEnd('hand');
    h.press({ leftPinch: 1 }, 60);
    expect({ desktop: page.restarts, controllers: c.asked, hands: h.asked }).toEqual({ desktop: 0, controllers: 0, hands: 0 });
  }, 120_000);
});

describe('494vk, ruling 538tq: the restart is asked only by an unbroken hold of 120 ticks (2.0 s)', () => {
  it('the hold is 120 ticks, 2.0 s of the walk\'s clock', () => {
    expect(RESTART_HOLD_TICKS).toBe(120);
    expect(RESTART_HOLD_TICKS / HZ).toBe(2);
  });

  it('desktop: R held 119 ticks = 0 restarts; held 120 ticks = 1 restart, on the 120th tick', () => {
    const a = desktop();
    a.keyDown('KeyR'); a.frames(119); a.keyUp('KeyR'); a.frames(130);
    expect(a.restarts, 'R held 119 ticks, then let go').toBe(0);
    expect(a.sim.state.stateId).toBe(END);
    const b = desktop();
    b.keyDown('KeyR'); b.frames(119);
    expect(b.restarts, 'R down, 119 ticks on').toBe(0);
    b.frames(1);
    expect(b.restarts, 'R down, 120 ticks on').toBe(1);
    expect(b.restartAtTick).toBe(120);
    expect(b.sim.state.stateId).toBe('camp_arrival');
    // Still held after the restart: no second restart (the walk is at the camp), and none later for that press.
    b.frames(400); b.keyUp('KeyR');
    expect(b.restarts).toBe(1);
    say(`2 | desktop, R held: 119 ticks then let go: ${a.restarts} restart(s), state ${a.sim.state.stateId}; held on: restart at tick ${b.restartAtTick} of the hold, state ${b.sim.state.stateId}; held 400 ticks more: ${b.restarts} restart(s) in all`);
  }, 120_000);

  it('desktop: key repeat counts as no new press and adds nothing; key up ends the hold and the count starts again from 0', () => {
    const a = desktop();
    a.keyDown('KeyR');
    for (let i = 0; i < 119; i++) { a.frames(1); a.keyDown('KeyR', true); }
    expect(a.restarts, 'R down with a repeat every tick, 119 ticks').toBe(0);
    a.frames(1);
    expect(a.restarts, 'R down with repeats, 120 ticks').toBe(1);
    const b = desktop();
    b.keyDown('KeyR'); b.frames(119); b.keyUp('KeyR'); b.frames(1);
    b.keyDown('KeyR'); b.frames(119); b.keyUp('KeyR'); b.frames(1);
    expect(b.restarts, 'two holds of 119 ticks, one tick apart').toBe(0);
    b.keyDown('KeyR'); b.frames(120);
    expect(b.restarts, 'then one hold of 120 ticks').toBe(1);
    // Repeats alone (the key went down before the listeners heard it) are no press.
    const c = desktop();
    for (let i = 0; i < 200; i++) { c.keyDown('KeyR', true); c.frames(1); }
    expect(c.restarts, 'repeat events alone, 200 ticks').toBe(0);
    say(`2 | desktop, R: a repeat every tick adds nothing (restart at tick ${a.restartAtTick}); two holds of 119 ticks: 0 restarts; repeats alone, 200 ticks: ${c.restarts} restart(s)`);
  }, 120_000);

  it('desktop: R held anywhere before the end does nothing, and a hold begun before the end never counts at the end', () => {
    const cold = desktop(coldStart());
    const before = JSON.stringify(cold.sim.state);
    cold.keyDown('KeyR'); cold.frames(300); cold.keyUp('KeyR');
    const plain = desktop(coldStart());
    plain.frames(300);
    expect(cold.restarts).toBe(0);
    expect(JSON.stringify(cold.sim.state)).toBe(JSON.stringify(plain.sim.state));
    expect(JSON.stringify(cold.sim.state)).not.toBe(before);
    say(`2 | desktop: R held 300 ticks at the camp start: ${cold.restarts} restart(s), the state as with no key`);
    // The end state is terminal (no key leaves it), so the walk-in with R down is put to the question itself.
    const hold = newRestartHold();
    const at = (id: string) => ({ stateId: id });
    for (let i = 0; i < 300; i++) expect(keyHoldAsksRestart(hold, false, at('escape_tomb_front'), true, 1)).toBe(false);
    expect(keyHoldAsksRestart(hold, false, at(END), true, 1), 'the tick he comes to the end on').toBe(false);
    for (let i = 0; i < 300; i++) expect(keyHoldAsksRestart(hold, true, at(END), true, 1), 'R down since before the end').toBe(false);
    expect(keyHoldAsksRestart(hold, true, at(END), false, 1)).toBe(false);
    for (let i = 0; i < 119; i++) expect(keyHoldAsksRestart(hold, true, at(END), true, 1)).toBe(false);
    expect(keyHoldAsksRestart(hold, true, at(END), true, 1), 'let go and held again, the 120th tick').toBe(true);
    // Ticks stepped several to a frame count as they are stepped.
    const h2 = newRestartHold();
    expect(keyHoldAsksRestart(h2, true, at(END), true, 100)).toBe(false);
    expect(keyHoldAsksRestart(h2, true, at(END), true, 19)).toBe(false);
    expect(keyHoldAsksRestart(h2, true, at(END), true, 1)).toBe(true);
  }, 120_000);

  for (const [way, kind, p, what] of [
    ['controllers', 'controller', { leftTrigger: 1 }, 'the trigger of the empty hand'],
    ['controllers', 'controller', { leftSqueeze: 1 }, 'the squeeze of the empty hand'],
    ['tracked hands', 'hand', { leftPinch: 1 }, 'the pinch of the empty hand in the air'],
  ] as const) {
    it(`${way}: ${what} held 119 ticks = 0 restarts; held 120 ticks = 1 restart, on the 120th tick`, () => {
      const a = sessionAtEnd(kind);
      a.p = p; a.frame(119); a.p = {}; a.frame(130);
      expect(a.asked, `${what} held 119 ticks, then let go`).toBe(0);
      expect(a.sim.state.stateId).toBe(END);
      const b = sessionAtEnd(kind);
      const f0 = b.frames;
      b.p = p; b.frame(119);
      expect(b.asked, `${what} down, 119 ticks on`).toBe(0);
      b.frame(1);
      expect(b.asked, `${what} down, 120 ticks on`).toBe(1);
      expect(b.firstAskedAtFrame - f0).toBe(120);
      expect(b.sim.state.stateId).toBe('camp_arrival');
      // Still held after the restart: nothing more (the walk is at the camp).
      b.frame(400);
      expect(b.asked).toBe(1);
      // Two holds of 119 ticks, one tick apart: the count starts again from 0.
      const c = sessionAtEnd(kind);
      c.p = p; c.frame(119); c.p = {}; c.frame(1); c.p = p; c.frame(119); c.p = {}; c.frame(1);
      expect(c.asked, `two holds of 119 ticks of ${what}`).toBe(0);
      say(`2 | ${way}, ${what}: 119 ticks then let go: ${a.asked} restart(s); held on: restart at tick ${b.firstAskedAtFrame - f0} of the hold; two holds of 119 ticks: ${c.asked} restart(s)`);
    }, 120_000);
  }

  it('controllers: the hand that holds the mask never counts, by grip or by trigger', () => {
    const c = sessionAtEnd('controller');
    expect((c.sim.state.tools.inventory as any).mask.location).toBe('main_hand');
    // Its grip is closed on the mask all along; its trigger is pulled and held as well.
    c.p = { rightTrigger: 1 }; c.frame(400);
    expect(c.asked, 'the mask hand: grip held and trigger held, 400 ticks').toBe(0);
    expect(c.sim.state.stateId).toBe(END);
    expect((c.sim.state.tools.inventory as any).mask.location).toBe('main_hand');
    say(`2 | controllers, the hand that holds the mask: grip held and trigger held 400 ticks: ${c.asked} restart(s), state ${c.sim.state.stateId}`);
  }, 120_000);

  it('tracked hands: the hand that holds the mask never counts; a pinch at the waist takes the key and asks nothing', () => {
    const h = sessionAtEnd('hand');
    h.frame(400); // the main hand's pinch holds the mask all along
    expect(h.asked, 'the mask hand pinched 400 ticks').toBe(0);
    const w = sessionAtEnd('hand', [-0.25, 1.0, -0.1]);
    w.p = { leftPinch: 1 }; w.frame(400);
    expect(w.asked, 'the pinch at the waist, held 400 ticks').toBe(0);
    expect(w.sim.state.stateId).toBe(END);
    const taken = Object.entries(w.sim.state.tools.inventory as any).filter(([, t]: any) => t.location === 'other_hand').map(([id]) => id);
    expect(taken, 'what the pinch at the waist took').toEqual(['key']);
    say(`2 | tracked hands: the mask hand pinched 400 ticks: ${h.asked} restart(s); the pinch at the waist held 400 ticks: took ${taken.join(', ')}, ${w.asked} restart(s), state ${w.sim.state.stateId}`);
  }, 120_000);

  it('538tr c: a let-go at 60 ticks sets the count back to zero; the fresh hold needs the full 120, three ways', () => {
    const d = desktop();
    d.keyDown('KeyR'); d.frames(60); d.keyUp('KeyR'); d.frames(1);
    const t0 = d.ticks;
    d.keyDown('KeyR'); d.frames(119);
    expect(d.restarts, 'desktop: 60 ticks, a let-go, then 119 ticks').toBe(0);
    d.frames(1);
    expect(d.restarts).toBe(1);
    expect(d.restartAtTick - t0).toBe(120);
    d.keyUp('KeyR');
    say(`2 | desktop: R held 60 ticks, let go, held again: 0 restarts at 119 ticks of the fresh hold, the restart at tick ${d.restartAtTick - t0} of it`);
    for (const [way, kind, p, what] of [
      ['controllers', 'controller', { leftTrigger: 1 }, 'the trigger of the empty hand'],
      ['controllers', 'controller', { leftSqueeze: 1 }, 'the squeeze of the empty hand'],
      ['tracked hands', 'hand', { leftPinch: 1 }, 'the pinch of the empty hand in the air'],
    ] as const) {
      const a = sessionAtEnd(kind);
      a.p = p; a.frame(60); a.p = {}; a.frame(1);
      const f0 = a.frames;
      a.p = p; a.frame(119);
      expect(a.asked, `${way}, ${what}: 60 ticks, a let-go, then 119 ticks`).toBe(0);
      a.frame(1);
      expect(a.asked).toBe(1);
      expect(a.firstAskedAtFrame - f0).toBe(120);
      say(`2 | ${way}, ${what}: held 60 ticks, let go, held again: 0 restarts at 119 ticks of the fresh hold, the restart at tick ${a.firstAskedAtFrame - f0} of it`);
    }
  }, 120_000);

  it('538tr d (measured, no fix): both hands full at the end, the mask in one and the torch or the pry bar in the other', () => {
    for (const kind of ['controller', 'hand'] as const) {
      for (const thing of ['torch', 'prybar'] as const) {
        const way = kind === 'controller' ? 'controllers' : 'tracked hands';
        // SEEDED: the thing is put into the other hand at the end (the script's end has that hand empty), the hand closed on it.
        const mk = () => {
          const a = sessionAtEnd(kind);
          const inv: any = a.sim.state.tools.inventory;
          inv[thing].location = 'other_hand';
          a.p = kind === 'controller' ? { leftSqueeze: 1 } : { leftPinch: 1 };
          a.frame(4);
          a.acts = []; a.asked = 0;
          return a;
        };
        const closed = kind === 'controller' ? { leftSqueeze: 1 } : { leftPinch: 1 };
        // Every control left to the two full hands, held 300 ticks.
        const tries: Array<[string, Press]> = kind === 'controller'
          ? [['both grips held on (nothing else)', closed], ['the trigger of the hand with the ' + thing, { ...closed, leftTrigger: 1 }], ['the trigger of the mask hand', { ...closed, rightTrigger: 1 }], ['both triggers', { ...closed, leftTrigger: 1, rightTrigger: 1 }]]
          : [['both pinches held on (nothing else)', closed], ['the middle pinch of the hand with the ' + thing, { ...closed, leftMiddle: 1 }], ['the middle pinch of the mask hand', { ...closed, rightMiddle: 1 }]];
        for (const [name, p] of tries) {
          const a = mk();
          expect((a.sim.state.tools.inventory as any)[thing].location, `${way}: the ${thing} is in the other hand`).toBe('other_hand');
          a.p = p; a.frame(300);
          expect(a.asked, `${way}, both hands full (${thing}), ${name}, held 300 ticks`).toBe(0);
          say(`d | ${way}, both hands full (mask, ${thing}; SEEDED into the hand): ${name}, held 300 ticks: ${a.acts.join('; ') || 'no action'} > ${a.asked} restart(s), state ${a.sim.state.stateId}, the ${thing} ${(a.sim.state.tools.inventory as any)[thing].location}`);
        }
        // What he must do first: open the hand that holds the thing; then the same hand, empty, holds its control.
        const b = mk();
        b.p = {}; b.frame(2);
        const after = (b.sim.state.tools.inventory as any)[thing].location;
        const let_go = b.acts.join('; ') || 'no action';
        b.acts = [];
        const f0 = b.frames;
        b.p = kind === 'controller' ? { leftTrigger: 1 } : { leftPinch: 1 };
        b.frame(119);
        const at119 = b.asked;
        b.frame(1);
        expect(at119, `${way}: the ${thing} let go, the empty hand's hold at 119 ticks`).toBe(0);
        expect(b.asked, `${way}: the ${thing} let go, the empty hand's hold at 120 ticks`).toBe(1);
        say(`d | ${way}, both hands full (mask, ${thing}): the hand opened: ${let_go}, the ${thing} then ${after}; then ${kind === 'controller' ? 'its trigger' : 'its pinch in the air'} held: ${b.acts.join('; ') || 'no action'} > ${at119} restart(s) at 119 ticks, ${b.asked} at 120 (first at tick ${b.firstAskedAtFrame < 0 ? 'none' : b.firstAskedAtFrame - f0}), state ${b.sim.state.stateId}`);
        if (kind === 'controller') {
          const c = mk();
          c.p = {}; c.frame(2); c.acts = [];
          const g0 = c.frames;
          c.p = { leftSqueeze: 1 }; c.frame(120);
          say(`d | ${way}, both hands full (mask, ${thing}): the hand opened, then its squeeze held 120 ticks: ${c.acts.join('; ') || 'no action'} > ${c.asked} restart(s) (first at tick ${c.firstAskedAtFrame < 0 ? 'none' : c.firstAskedAtFrame - g0}), state ${c.sim.state.stateId}, the ${thing} ${c.sim.state.stateId === END ? (c.sim.state.tools.inventory as any)[thing].location : '(restarted)'}`);
        }
      }
    }
  }, 120_000);

  it('the words name the hold, per way of play', () => {
    const sim = atTheEnd();
    const words = (inS: boolean, k: 'controller' | 'hand') => liveRestartPrompts(sim.state, EYE, inS, k).map((x) => x.text);
    expect(words(false, 'controller')).toEqual(['Hold R to start again']);
    expect(words(true, 'controller')).toEqual(['Squeeze and hold to start again']);
    expect(words(true, 'hand')).toEqual(['Pinch the air and hold to start again']);
  }, 120_000);

  it('the page and the engine ask the restart by these questions and by nothing else', () => {
    const src = (rel: string) => readFileSync(new URL(rel, import.meta.url), 'utf8');
    const engine = src('../../core/engine.ts'), main = src('../../main.ts'), keys = src('../../ui/desktop-controls.ts');
    expect(engine).toContain('if (sessionAsksRestart(Engine.restartHoldsOf(this).session, wasAtEnd, this.walkSim.state, r.actions, this.sessionState, r.ticks)) this.restartAtEnd();');
    expect(engine).toContain('if (keyHoldAsksRestart(Engine.restartHoldsOf(engine).key, wasAtEnd, engine.walkSim.state, engine.restartKeyDown === true, ticks) && engine.restartAtEnd()) engine.onKeyRestart?.();');
    expect(engine.split('.restartAtEnd()').length - 1, 'places in the engine that start the game again').toBe(2);
    // The holds lie beside the engine, not on it: the stand-in engines of other tests (the engine's own step run on
    // an object with no fields: src/core/live-scene-time.test.ts and two more) must step as before.
    expect(engine).not.toMatch(/this\.(restartKeyHold|restartSessionHold|holdRestartKey)\b/);
    expect(main).toContain('restart: (down) => { engine.restartKeyDown = down && campGateOpen; },');
    expect(main).not.toContain('restartAtEnd');
    expect(keys).toContain('if (e.code === RESTART_KEY_CODE && !e.repeat) actions.restart?.(true);');
    expect(keys).toContain('if (e.code === RESTART_KEY_CODE) actions.restart?.(false);');
  });
});

describe('494vk item 3: no stale take words at the end', () => {
  it('"Take the torch." and "Take the sun disc." are not held in the state at the end, nor a second later', () => {
    const sim = atTheEnd();
    for (const t of STALE) expect(held(sim)).not.toContain(t);
    const colliders = buildLayoutColliders() as BoxCollider[];
    syncSolids(colliders, sim.state.mechanisms);
    stepLiveTicks(sim, colliders, live, { forward: 0, right: 0, turn: 0, run: false, yawDelta: 0, pitchDelta: 0 } as any, 60);
    for (const t of STALE) expect(held(sim)).not.toContain(t);
    for (const [inS, k] of [[false, 'controller'], [true, 'controller'], [true, 'hand']] as const) {
      const p = liveRestartPrompts(sim.state as any, EYE, inS, k as any).map((x) => x.text);
      expect(p).toHaveLength(1);
      for (const t of STALE) expect(p).not.toContain(t);
    }
  }, 120_000);
});

describe('494vk: its lines', () => {
  it('are written', () => {
    if (process.env.VK_LINES) writeFileSync(process.env.VK_LINES, lines.join('\n') + '\n');
    expect(lines.length).toBeGreaterThan(20);
  });
});
