// Job 494xq, rulings 538uw and 538va: the session's own frames at the end of the game, the head at 1.6 m, 1.2 m,
// 1.0 m and 0.9 m. The things on the walker ride at a height taken from the tracked head (0.9 m at head 1.6 m;
// 0.6 m at 1.2 m; 0.45 m at 1.0 m; 0.375 m at 0.9 m), so a squeeze or pinch in the air under a low head finds
// nothing to take (the press the end's restart rule reads) and does not take the key off the belt. The row that
// failed live (Escape's row 11): head at 0.9 m, a pinch 0.7 m up and 0.35 m ahead.
// The head's height reaches the walk by two lines of stepSessionFrame (src/walk/session-input.ts, ruling 538va).
// Node: no page, no headset. The walk is brought to its end from a cold start by the walk's own route script;
// nothing is seeded: the session's own frames close and open the hand. The test reads only what every base has
// (the frame's actions), so it stands with or without the 120-tick hold of job 494vk.
import { describe, expect, it } from 'vitest';
import config from '../../../config/showcase.json';
import { buildLayoutColliders, type BoxCollider } from '../../scenes/colliders';
import { WalkSimulation, buildFullRouteScript } from '../../walk/simulation';
import { liveNumbers } from '../../walk/live-step';
import { newSessionRigState, sessionNumbers, stepSessionFrame, type SessionHandSample, type SessionSample } from '../../walk/session-input';

const live = liveNumbers(config);
const session = sessionNumbers(config);
const HZ = config.clock.tickHz;
const END = 'escape_canyon_mouth';
type P = [number, number, number];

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

/** A session around a walk at its end, the mask in the main (right) hand, the head at `headM`: one tick a frame. */
function sessionAtEnd(kind: 'controller' | 'hand', headM: number, leftAt: P) {
  const colliders = buildLayoutColliders() as BoxCollider[];
  const rig = newSessionRigState();
  const sim = new WalkSimulation(config.seed, HZ);
  sim.runScript(buildFullRouteScript({ includeTreasury: true, escapeRun: true }));
  expect(sim.state.stateId).toBe(END);
  const s = {
    sim, foundNothing: 0, frames: 0, acts: [] as string[], leftClosed: 0,
    frame: (n = 1) => {
      for (let i = 0; i < n; i++) {
        const hand = (side: 'left' | 'right'): SessionHandSample => {
          const main = side === 'right';
          const closed = main ? 1 : s.leftClosed;
          return {
            kind,
            // The right hand holds the mask 0.4 m under the head and 0.3 m ahead, clear of the belt at every head height here.
            position: main ? [0.25, headM - 0.4, -0.3] : leftAt, quaternion: [0, 0, 0, 1],
            squeeze: kind === 'controller' ? closed : 0,
            pinch: kind === 'controller' ? 0 : closed,
            middlePinch: 0, stick: [0, 0], stickPressed: false,
          };
        };
        const sample: SessionSample = { head: { position: [0, headM, 0], quaternion: [0, 0, 0, 1] }, left: hand('left'), right: hand('right') };
        syncSolids(colliders, s.sim.state.mechanisms);
        const r = stepSessionFrame(s.sim, colliders, live, session, rig, sample, 1);
        s.frames++;
        for (const a of r.actions as any[]) s.acts.push(`${a.hand ?? ''} ${a.kind}: ${a.action}${a.detail ? ` (${a.detail})` : ''}`.trim());
        // A fresh press that found nothing to use or take: what the end's restart rule reads (src/walk/live-restart.ts).
        if ((r.actions as any[]).some((a) => a.kind !== 'release' && a.action === 'none')) s.foundNothing++;
      }
    },
    where: (id: string): string => (s.sim.state.tools.inventory as any)[id].location,
  };
  rig.closed.main = true;
  s.frame(2);
  s.acts = []; s.foundNothing = 0;
  return s;
}

/** The left hand closed at `at` and held 150 ticks, then opened there: where the key is while held and after, and how many presses found nothing. */
function heldClose(kind: 'controller' | 'hand', headM: number, at: P): { held: string; after: string; mask: string; foundNothing: number; end: boolean; acts: string } {
  const a = sessionAtEnd(kind, headM, at);
  expect(a.where('key')).toBe('rides_at');
  expect(a.where('mask')).toBe('main_hand');
  a.leftClosed = 1; a.frame(150);
  const held = a.where('key');
  const foundNothing = a.foundNothing;
  a.leftClosed = 0; a.frame(2);
  return { held, after: a.where('key'), mask: a.where('mask'), foundNothing, end: a.sim.state.stateId === END, acts: a.acts.join('; ') };
}

describe('Job 494xq, rulings 538uw and 538va: a session at the end, the riding height taken from the tracked head', () => {
  for (const kind of ['hand', 'controller'] as const) {
    const way = kind === 'controller' ? 'controllers' : 'tracked hands';
    const close = kind === 'controller' ? 'squeeze' : 'pinch';
    // head height, the hand in the air (0.2 m under the head, 0.35 m ahead), the hand at the belt as it rides for that head (0.1 m ahead)
    const rows: Array<[number, P, P]> = [
      [1.6, [-0.25, 1.4, -0.35], [-0.25, 1.0, -0.1]],
      [1.2, [-0.25, 1.0, -0.35], [-0.25, 0.6, -0.1]],
      [1.0, [-0.25, 0.8, -0.35], [-0.25, 0.5, -0.1]],
      [0.9, [-0.25, 0.7, -0.35], [-0.25, 0.45, -0.1]],
    ];
    for (const [headM, air, belt] of rows) {
      it(`${way}, head at ${headM.toFixed(1)} m${headM === 0.9 ? ', THE FAIL ROW' : ''}: a ${close} in the air (${air[1]} m up, 0.35 m ahead) finds nothing to take and leaves the key on the belt`, () => {
        const r = heldClose(kind, headM, air);
        expect(r, r.acts).toMatchObject({ held: 'rides_at', after: 'rides_at', mask: 'main_hand', foundNothing: 1, end: true });
      }, 120_000);

      it(`${way}, head at ${headM.toFixed(1)} m: a ${close} at the belt as it rides (${belt[1]} m up, 0.1 m ahead) takes the key; the hand opened there puts it back`, () => {
        const r = heldClose(kind, headM, belt);
        expect(r, r.acts).toMatchObject({ held: 'other_hand', after: 'rides_at', mask: 'main_hand', foundNothing: 0, end: true });
      }, 120_000);
    }

    it(`${way}, head at 0.9 m: a ${close} where the belt rode before this job (1.0 m up, 0.1 m ahead) finds nothing there now`, () => {
      const r = heldClose(kind, 0.9, [-0.25, 1.0, -0.1]);
      expect(r, r.acts).toMatchObject({ held: 'rides_at', after: 'rides_at', mask: 'main_hand', foundNothing: 1, end: true });
    }, 120_000);
  }
});
