// Job 494xk, ruling 538uq item 3: the line at the end when the hand that does not hold the mask is full.
// With both hands full no hand can ask the restart (Ruling 538tq: only a hand that holds nothing counts), so the
// line must say what to do first. Controllers: "Release one grip, then squeeze and hold to start again". Tracked
// hands: "Open one hand, then pinch the air and hold to start again". With that hand empty the lines stay as they
// are; desktop stays "Hold R to start again". Node: no page, no headset.
// The walk is brought to its end from a cold start by the walk's own route script, as in
// campEndOfGame494vk.test.ts; the torch and the pry bar are SEEDED into the other hand (the script's end has
// that hand empty); the key is taken off the belt by the session's own grab at the waist (not seeded).
import { describe, expect, it } from 'vitest';
import config from '../../../config/showcase.json';
import { buildLayoutColliders, type BoxCollider } from '../../scenes/colliders';
import { WalkSimulation, buildFullRouteScript } from '../../walk/simulation';
import { liveNumbers } from '../../walk/live-step';
import { newSessionRigState, sessionNumbers, stepSessionFrame, type SessionHandSample, type SessionSample } from '../../walk/session-input';
import { atWalkEnd, liveRestartPrompts, newRestartHold, sessionAsksRestart } from '../../walk/live-restart';

const live = liveNumbers(config);
const session = sessionNumbers(config);
const HZ = config.clock.tickHz;
const EYE = config.walk.eyeHeightM;
const END = 'escape_canyon_mouth';
const AIR: [number, number, number] = [-0.25, 1.4, -0.35];
const WAIST: [number, number, number] = [-0.25, 1.0, -0.1];

const DESKTOP = 'Hold R to start again';
const CONTROLLER = 'Squeeze and hold to start again';
const HAND = 'Pinch the air and hold to start again';
const CONTROLLER_FULL = 'Release one grip, then squeeze and hold to start again';
const HAND_FULL = 'Open one hand, then pinch the air and hold to start again';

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

function coldStart(): WalkSimulation {
  const sim = new WalkSimulation(config.seed, HZ);
  const w = sim.state.walker;
  w.yaw = Math.atan2(-(22.225 - w.x), -(54.381 - w.z));
  w.pitch = -0.1;
  return sim;
}

/** A session around a walk at its end, the mask in the main (right) hand: one tick a frame, the engine's own question after each. */
function sessionAtEnd(kind: 'controller' | 'hand', leftAt: [number, number, number] = AIR) {
  const colliders = buildLayoutColliders() as BoxCollider[];
  const rig = newSessionRigState();
  const hold = newRestartHold();
  const sim = coldStart();
  sim.runScript(buildFullRouteScript({ includeTreasury: true, escapeRun: true }));
  expect(sim.state.stateId).toBe(END);
  const s = {
    sim, asked: 0, askedAtFrame: -1, frames: 0, acts: [] as string[], leftClosed: 0, leftAt,
    frame: (n = 1) => {
      for (let i = 0; i < n; i++) {
        const hand = (side: 'left' | 'right'): SessionHandSample => {
          const main = side === 'right';
          const closed = main ? 1 : s.leftClosed;
          return {
            kind,
            position: main ? [0.25, 1.0, -0.1] : s.leftAt, quaternion: [0, 0, 0, 1],
            squeeze: kind === 'controller' ? closed : 0,
            pinch: kind === 'controller' ? 0 : closed,
            middlePinch: 0, stick: [0, 0], stickPressed: false,
          };
        };
        const sample: SessionSample = { head: { position: [0, 1.6, 0], quaternion: [0, 0, 0, 1] }, left: hand('left'), right: hand('right') };
        const wasAtEnd = atWalkEnd(s.sim.state);
        syncSolids(colliders, s.sim.state.mechanisms);
        const r = stepSessionFrame(s.sim, colliders, live, session, rig, sample, 1);
        s.frames++;
        for (const a of r.actions as any[]) s.acts.push(`${a.hand ?? ''} ${a.kind}: ${a.action}${a.detail ? ` (${a.detail})` : ''}`.trim());
        if (sessionAsksRestart(hold, wasAtEnd, s.sim.state, r.actions, rig, 1)) { s.asked++; if (s.askedAtFrame < 0) s.askedAtFrame = s.frames; }
      }
    },
    words: (inSession: boolean, k: 'controller' | 'hand'): string[] => liveRestartPrompts(s.sim.state, EYE, inSession, k).map((x) => x.text),
    where: (id: string): string => (s.sim.state.tools.inventory as any)[id].location,
  };
  rig.closed.main = true;
  s.frame(2);
  s.acts = []; s.asked = 0;
  return s;
}

describe('494xk, ruling 538uq item 3: the end line when the hand that does not hold the mask is full', () => {
  for (const kind of ['controller', 'hand'] as const) {
    const way = kind === 'controller' ? 'controllers' : 'tracked hands';
    const plain = kind === 'controller' ? CONTROLLER : HAND;
    const full = kind === 'controller' ? CONTROLLER_FULL : HAND_FULL;

    it(`${way}: that hand empty, the line stays as it is`, () => {
      const a = sessionAtEnd(kind);
      expect(a.where('mask')).toBe('main_hand');
      expect(a.words(true, kind)).toEqual([plain]);
      expect(a.words(false, kind)).toEqual([DESKTOP]);
    }, 120_000);

    for (const thing of ['torch', 'prybar'] as const) {
      it(`${way}: mask and ${thing === 'torch' ? 'torch' : 'pry bar'}: the line says to open one hand first; the hand opened, the line is the old one and the hold starts the game again`, () => {
        const a = sessionAtEnd(kind);
        // SEEDED: the thing is put into the other hand at the end, the hand closed on it.
        (a.sim.state.tools.inventory as any)[thing].location = 'other_hand';
        a.leftClosed = 1; a.frame(4);
        expect(a.where(thing)).toBe('other_hand');
        expect(a.where('mask')).toBe('main_hand');
        expect(a.words(true, kind), `${way}, mask and ${thing}`).toEqual([full]);
        expect(a.words(false, kind), 'desktop stays').toEqual([DESKTOP]);
        // The line that was shown would do nothing: the full hand held on asks no restart.
        a.frame(300);
        expect(a.asked, `${way}, both hands full, held 300 ticks`).toBe(0);
        expect(a.words(true, kind)).toEqual([full]);
        // He opens that hand: the thing falls; the line is the old one; the hold of the empty hand restarts on tick 120.
        a.leftClosed = 0; a.frame(2);
        expect(a.where(thing)).not.toBe('other_hand');
        expect(a.words(true, kind), `${way}, the hand opened`).toEqual([plain]);
        const f0 = a.frames;
        a.leftClosed = 1; a.frame(119);
        expect(a.asked).toBe(0);
        a.frame(1);
        expect(a.asked).toBe(1);
        expect(a.askedAtFrame - f0).toBe(120);
      }, 120_000);
    }

    it(`${way}: mask and the key taken at the belt: the line says to open one hand first; the key back on the belt, the line is the old one`, () => {
      const a = sessionAtEnd(kind, WAIST);
      expect(a.where('key')).not.toBe('other_hand');
      expect(a.words(true, kind)).toEqual([plain]);
      // Not seeded: the session's own grab at the waist takes the key off the belt.
      a.leftClosed = 1; a.frame(4);
      expect(a.where('key'), `${way}: the grab at the waist took the key (${a.acts.join('; ')})`).toBe('other_hand');
      expect(a.words(true, kind), `${way}, mask and key`).toEqual([full]);
      expect(a.words(false, kind), 'desktop stays').toEqual([DESKTOP]);
      a.frame(300);
      expect(a.asked, `${way}, the key held 300 ticks`).toBe(0);
      a.leftClosed = 0; a.frame(2);
      expect(a.where('key')).not.toBe('other_hand');
      expect(a.words(true, kind), `${way}, the key back on the belt`).toEqual([plain]);
    }, 120_000);
  }

  it('the words stand where the old line stood: one line, 2.0 m ahead, same height', () => {
    const a = sessionAtEnd('hand');
    const before = liveRestartPrompts(a.sim.state, EYE, true, 'hand');
    (a.sim.state.tools.inventory as any).torch.location = 'other_hand';
    const after = liveRestartPrompts(a.sim.state, EYE, true, 'hand');
    expect(after).toHaveLength(1);
    expect(after[0].worldPosition).toEqual(before[0].worldPosition);
    expect(after[0].walkerDistanceM).toBe(2.0);
    expect({ ...after[0], text: '' }).toEqual({ ...before[0], text: '' });
  }, 120_000);
});
