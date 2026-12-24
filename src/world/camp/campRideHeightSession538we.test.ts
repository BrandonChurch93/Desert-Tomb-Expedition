// Rulings 538vw and 538we: a session's own frames at the end of the game. A hand action at a seated head height
// hands that head's height to the tool system (the sixth argument of `stepToolSystem`, from the live step), and the
// walk's own record of the riding things (`state.tools.positions`) then stands at that height: 10 ticks after the
// action, with no further action, each riding thing still rides at the last head height given.
// The accepted limit (538we item 3): the record follows the head at a hand action that does something, not
// between actions; a head that comes up without an action leaves the record where the last action put it.
// Node: no page, no headset. The walk is brought to its end from a cold start by the walk's own route script;
// nothing is seeded: the session's own frames close and open the hand.
import { describe, expect, it } from 'vitest';
import config from '../../../config/showcase.json';
import { buildLayoutColliders, type BoxCollider } from '../../scenes/colliders';
import { WalkSimulation, buildFullRouteScript } from '../../walk/simulation';
import { interactLive, dropHeldLive, liveNumbers, rideHeightM, type LiveHand } from '../../walk/live-step';
import { newSessionRigState, sessionNumbers, stepSessionFrame, type SessionHandSample, type SessionSample } from '../../walk/session-input';
import { createToolSystemState, holsterTool, pickUpTool, syncCarriedPositions } from '../../hands/tools';
import { WAIST_HEIGHT_M, resolveWaistRideHeightM } from '../../hands/waistGear';

const live = liveNumbers(config);
const session = sessionNumbers(config);
const HZ = config.clock.tickHz;
const END = 'escape_canyon_mouth';
type P = [number, number, number];
type Id = 'key' | 'prybar' | 'torch' | 'disc' | 'brush';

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

function atEnd(): WalkSimulation {
  const sim = new WalkSimulation(config.seed, HZ);
  sim.runScript(buildFullRouteScript({ includeTreasury: true, escapeRun: true }));
  expect(sim.state.stateId).toBe(END);
  return sim;
}

/** The things riding on the walker himself (not the torch standing in an iron holder), and how high the record has each. */
function recordedRideM(sim: WalkSimulation): number[] {
  const t = sim.state.tools;
  return (['prybar', 'disc', 'brush', 'key', 'torch'] as Id[])
    .filter((id) => t.inventory[id].location === 'rides_at' && !(id === 'torch' && t.torchHolderId))
    .map((id) => t.positions[id][1] - sim.state.walker.y);
}

/** A session around a walk at its end, the mask in the main (right) hand: one tick a frame; the head and the left hand are set by the test. */
function sessionAtEnd(kind: 'controller' | 'hand', headM: number) {
  const colliders = buildLayoutColliders() as BoxCollider[];
  const rig = newSessionRigState();
  const s = {
    sim: atEnd(), headM, leftAt: [-0.22, headM - 0.5, -0.3] as P, leftClosed: 0, acts: [] as string[],
    frame: (n = 1) => {
      for (let i = 0; i < n; i++) {
        const hand = (side: 'left' | 'right'): SessionHandSample => {
          const main = side === 'right';
          const closed = main ? 1 : s.leftClosed;
          return {
            kind,
            // The right hand holds the mask 0.4 m under the head and 0.3 m ahead, clear of the belt at every head height here.
            position: main ? [0.25, s.headM - 0.4, -0.3] : s.leftAt, quaternion: [0, 0, 0, 1],
            squeeze: kind === 'controller' ? closed : 0,
            pinch: kind === 'controller' ? 0 : closed,
            middlePinch: 0, stick: [0, 0], stickPressed: false,
          };
        };
        const sample: SessionSample = { head: { position: [0, s.headM, 0], quaternion: [0, 0, 0, 1] }, left: hand('left'), right: hand('right') };
        syncSolids(colliders, s.sim.state.mechanisms);
        const r = stepSessionFrame(s.sim, colliders, live, session, rig, sample, 1);
        for (const a of r.actions as any[]) s.acts.push(`${a.hand ?? ''} ${a.kind}: ${a.action}`.trim());
      }
    },
    where: (id: string): string => (s.sim.state.tools.inventory as any)[id].location,
    /** The key off the belt and back on it by the left hand, at the belt as it rides for the head now. */
    takeAndPutBackKey: () => {
      s.leftAt = [-0.25, rideHeightM(s.headM) + 0.05, -0.1];
      s.frame(2);
      s.leftClosed = 1; s.frame(2);
      expect(s.where('key'), s.acts.join('; ')).toBe('other_hand');
      s.leftClosed = 0; s.frame(2);
      expect(s.where('key'), s.acts.join('; ')).toBe('rides_at');
      s.acts = [];
    },
  };
  rig.closed.main = true;
  s.frame(2);
  s.acts = [];
  return s;
}

describe('Rulings 538vw, 538we: a session at the end, the record of the riding things after a hand action', () => {
  for (const kind of ['hand', 'controller'] as const) {
    const way = kind === 'controller' ? 'controllers' : 'tracked hands';
    for (const [headM, rideM] of [[1.6, 0.9], [1.2, 0.6], [1.0, 0.45]] as const) {
      const seated = headM < 1.6 ? 'a seated head' : 'the head';
      it(`${way}, ${seated} at ${headM.toFixed(1)} m: 10 ticks after the key is put back on the belt, every riding thing still rides at ${rideM} m in the record`, () => {
        const a = sessionAtEnd(kind, headM);
        a.takeAndPutBackKey();
        expect(recordedRideM(a.sim).length).toBeGreaterThan(1);
        for (const m of recordedRideM(a.sim)) expect(m).toBeCloseTo(rideM, 6);
        a.leftAt = [-0.22, headM - 0.5, -0.3];
        a.frame(10);
        expect(a.acts).toEqual([]); // no hand action in those 10 ticks
        for (const m of recordedRideM(a.sim)) expect(m).toBeCloseTo(rideM, 6);
        expect(a.where('key')).toBe('rides_at');
        expect(a.sim.state.stateId).toBe(END);
      }, 120_000);
    }

    it(`${way}, seated at 1.2 m, then the head up at 1.6 m with no hand action: 10 ticks later the record still has the last head height given (0.6 m); the next hand action at 1.6 m brings it to 0.9 m`, () => {
      const a = sessionAtEnd(kind, 1.2);
      a.takeAndPutBackKey();
      a.headM = 1.6;
      a.leftAt = [-0.22, 1.1, -0.3];
      a.frame(10);
      expect(a.acts).toEqual([]);
      for (const m of recordedRideM(a.sim)) expect(m).toBeCloseTo(0.6, 6);
      a.takeAndPutBackKey();
      for (const m of recordedRideM(a.sim)) expect(m).toBeCloseTo(0.9, 6);
      a.frame(10);
      for (const m of recordedRideM(a.sim)) expect(m).toBeCloseTo(0.9, 6);
    }, 120_000);
  }
});

describe('Rulings 538va, 538vw, 538wi: one source of the scale (src/walk/live-step.ts) and two pinned copies', () => {
  // Ruling 538wi: the three scale figures have their source in src/walk/live-step.ts (`rideHeightM`); src/hands/tools.ts
  // and src/hands/waistGear.ts each carry a copy, because an import of the live step there closed an import ring
  // (538wh). These tests go red when a copy drifts from the source. A later change to a figure edits all three
  // places in one commit and names 538wi.
  const heads: Array<number | undefined> = [undefined, Number.NaN];
  for (let i = 0; i <= 250; i++) heads.push(i / 100); // 0.00 m to 2.50 m by the centimetre

  it('copy 1, src/hands/waistGear.ts (where the belt is drawn): resolveWaistRideHeightM answers as rideHeightM, head 0 m to 2.5 m by the centimetre', () => {
    expect(WAIST_HEIGHT_M).toBe(rideHeightM());
    for (const h of heads) expect(resolveWaistRideHeightM(h), `head ${h}`).toBeCloseTo(rideHeightM(h), 9);
  });

  it('copy 2, src/hands/tools.ts (the walk\'s record of the riding things): syncCarriedPositions puts a riding thing at rideHeightM, head 0 m to 2.5 m by the centimetre', () => {
    for (const h of heads) {
      const sys = createToolSystemState(); // a fresh one each time: the system keeps the last head height given
      pickUpTool(sys, 'prybar');
      holsterTool(sys, 'prybar');
      syncCarriedPositions(sys, [3, -2, 7], h);
      expect(sys.inventory.prybar.location).toBe('rides_at');
      expect(sys.positions.prybar[1] - -2, `head ${h}`).toBeCloseTo(rideHeightM(h), 9);
    }
  });

  it('source and copy 2 through the live step: a hand takes the key where rideHeightM has the belt, and the record then stands there, head 0.2 m to 2.0 m', () => {
    const colliders = buildLayoutColliders() as BoxCollider[];
    const sim = atEnd();
    const w = sim.state.walker;
    for (let i = 2; i <= 20; i++) {
      const headM = i / 10;
      const rideM = rideHeightM(headM);
      const c = Math.cos(w.yaw), sn = Math.sin(w.yaw);
      // The key's own place on the belt (0.16 m to the left, 0.08 m ahead), 0.05 m over it.
      const at: P = [w.x + c * -0.16 - sn * 0.08, w.y + rideM + 0.05, w.z - sn * -0.16 - c * 0.08];
      const by = { hand: 'other', at, handKind: 'hand', headHeightM: headM } as LiveHand;
      expect(interactLive(sim, live, by).action, `head ${headM}`).toBe('pickup');
      expect(sim.state.tools.inventory.key.location).toBe('other_hand');
      expect(dropHeldLive(sim, colliders, live, by).action, `head ${headM}`).toBe('holster');
      const rec = recordedRideM(sim);
      expect(rec.length).toBeGreaterThan(1);
      for (const m of rec) expect(m, `head ${headM}`).toBeCloseTo(rideM, 6);
    }
  }, 120_000);
});
