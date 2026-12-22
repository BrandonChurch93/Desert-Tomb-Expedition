// The camp's oil lamp and a headset's press (Ruling 538or item 1, lead, Dec 22, 2026): "In a headset a press lights
// the unlit torch at the lamp only when the torch is held and the walker is within the same 1.6 m of the flame as
// the key under 494og, measured the same way. Default: the press counts only from the hand that holds the torch; an
// empty hand's press at the lamp lights nothing. ... The touch use at 0.65 m stays exactly as it is."
// Item 3: "refusal tests at 1.7 m and with the empty hand."
// The plays are hand-driven: a fresh walk from the start, session frames alone (the head, two controllers, the other
// hand's stick, a squeeze, a trigger). No walker is placed and no state is set. Run in node: no page, no headset
// and no emulator. Nothing here is a headset's number.
import { describe, expect, it } from 'vitest';
import config from '../../../config/showcase.json';
import { buildLayoutColliders, type BoxCollider } from '../../scenes/colliders';
import type { Vec3 } from '../../hands/tools';
import { WalkSimulation } from '../../walk/simulation';
import { liveNumbers } from '../../walk/live-step';
import { newSessionRigState, sessionNumbers, stepSessionFrame, type SessionHandSample, type SessionSample } from '../../walk/session-input';
import { CAMP_LAMP_KEY_REACH_M, CAMP_LAMP_TOUCH_M } from './campTouchUse';
import { CAMP_OIL_LAMP } from './spec';

const live = liveNumbers(config);
const session = sessionNumbers(config);
const say = (line: string): void => console.log(`LAMPPRESS ${line}`);
const f3 = (v: number): string => v.toFixed(3);
const FLAME = CAMP_OIL_LAMP.firePoint;
/** The lamp's own side of the table, clear of the table and the crate at the right edge (campLampReach.test.ts). */
const LAMP_SIDE: readonly [number, number] = [25.3, 53.9];
type Side = 'left' | 'right';

/** A wearer of a headset with two controllers: one session from the walk's start. */
function wearer() {
  const sim = new WalkSimulation(config.seed, config.clock.tickHz);
  const colliders = buildLayoutColliders() as BoxCollider[];
  const w = sim.state.walker;
  const rig = newSessionRigState();
  const local: Record<Side, Vec3> = { left: [-0.25, 0.75, 0], right: [0.25, 0.75, 0] }; // hanging by his sides
  const squeeze: Record<Side, number> = { left: 0, right: 0 };
  const trigger: Record<Side, number> = { left: 0, right: 0 };
  let headYaw = 0;
  let headY = 1.6;
  const sample = (stick: readonly [number, number] | null): SessionSample => {
    const hand = (side: Side): SessionHandSample => ({
      kind: 'controller', position: local[side], quaternion: [0, 0, 0, 1],
      squeeze: squeeze[side], pinch: trigger[side],
      stick: side === 'left' && stick ? stick : [0, 0], stickPressed: false,
    });
    return { head: { position: [0, headY, 0], quaternion: [0, Math.sin(headYaw / 2), 0, Math.cos(headYaw / 2)] }, left: hand('left'), right: hand('right') };
  };
  const frame = (stick: readonly [number, number] | null = null) => stepSessionFrame(sim, colliders, live, session, rig, sample(stick), 1).actions;
  frame(); // the session opens looking where the walker looked
  const me = {
    sim, w, frame,
    lamp: (): number => Math.hypot(FLAME[0] - w.x, FLAME[2] - w.z),
    dist: (p: readonly [number, number]): number => Math.hypot(p[0] - w.x, p[1] - w.z),
    aim: (p: readonly [number, number]) => { headYaw = Math.atan2(-(p[0] - w.x), -(p[1] - w.z)) - rig.rigYaw; },
    /** The stick pushed away, the head kept on the point, until `done` or held still. */
    walkUntil: (p: readonly [number, number], done: () => boolean): void => {
      let still = 0;
      for (let i = 0; i < 6000 && !done() && still < 30; i++) {
        me.aim(p);
        const bx = w.x, bz = w.z;
        frame([0, -1]);
        still = Math.hypot(w.x - bx, w.z - bz) < 1e-6 ? still + 1 : 0;
      }
      frame();
    },
    handTo: (side: Side, p: readonly number[]): number => {
      headY = p[1] - w.y < 0.7 ? 0.8 : 1.6;
      const dx = p[0] - w.x, dz = p[2] - w.z, c = Math.cos(rig.rigYaw), s = Math.sin(rig.rigYaw);
      local[side] = [dx * c - dz * s, p[1] - w.y, dx * s + dz * c];
      return Math.hypot(local[side][0], local[side][1] - headY, local[side][2]);
    },
    hang: () => { headY = 1.6; local.left = [-0.25, 0.75, 0]; local.right = [0.25, 0.75, 0]; },
    /** Where a hand is in the world, and how far that is from the flame in three dimensions. */
    handFromFlame: (side: Side): number => {
      const l = local[side], c = Math.cos(rig.rigYaw), s = Math.sin(rig.rigYaw);
      return Math.hypot(w.x + l[0] * c + l[2] * s - FLAME[0], w.y + l[1] - FLAME[1], w.z - l[0] * s + l[2] * c - FLAME[2]);
    },
    /** The controller squeezed on the torch where it lies in the open crate, and kept squeezed. */
    takeTorch: (side: Side): void => {
      const p = sim.state.tools.positions.torch;
      me.walkUntil([p[0], p[2]], () => me.dist([p[0], p[2]]) <= 0.4);
      me.aim([p[0], p[2]]);
      const far = me.handTo(side, [p[0], p[1] + 0.03, p[2]]);
      frame();
      squeeze[side] = 1;
      const a = frame();
      expect(far, 'the torch: an arm').toBeLessThanOrEqual(1.0);
      expect(a.map((x) => x.action)).toEqual(['pickup']);
      me.hang();
      frame();
    },
    /** A controller's trigger pulled and let go; what the pull did. */
    pull: (side: Side) => {
      trigger[side] = 1;
      const a = frame();
      trigger[side] = 0;
      frame();
      return a;
    },
    /** The empty hand's controller squeezed and opened again; what the squeeze did. */
    squeezeOnce: (side: Side) => {
      squeeze[side] = 1;
      const a = frame();
      squeeze[side] = 0;
      frame();
      return a;
    },
  };
  return me;
}

const told = (a: readonly { hand: string; kind: string; action: string; detail: string }[]): string =>
  a.length ? a.map((x) => `${x.hand} ${x.kind}: ${x.action} (${x.detail})`).join('; ') : 'nothing';

describe('the camp lamp by a headset\'s press (Ruling 538or item 1)', () => {
  for (const side of ['left', 'right'] as const) {
    const empty: Side = side === 'left' ? 'right' : 'left';
    const slot = side === 'right' ? 'main_hand' : 'other_hand';
    /** From the start: the torch taken in `side`, round to the lamp's side of the table, toward the flame to `m` from it. */
    const toLamp = (m: number) => {
      const me = wearer();
      me.takeTorch(side);
      expect(me.sim.state.tools.inventory.torch.location).toBe(slot);
      expect(me.sim.state.tools.inventory.torch.lit).toBe(false);
      me.walkUntil(LAMP_SIDE, () => me.dist(LAMP_SIDE) <= 0.05);
      me.walkUntil([FLAME[0], FLAME[2]], () => me.lamp() <= m);
      return me;
    };

    it(`the torch in the ${side} controller, the walker 1.7 m from the flame: its trigger does not light it`, () => {
      const me = toLamp(1.7);
      const torch = me.sim.state.tools.inventory.torch;
      const far = me.lamp();
      const farHand = me.handFromFlame(side);
      const atFar = me.pull(side);
      say(`${side} holds the torch; walker ${f3(far)} m from the flame at [${f3(me.w.x)}, ${f3(me.w.z)}], the hand ${f3(farHand)} m from it: the torch hand's trigger did ${told(atFar)}; lit ${torch.lit}`);
      expect(far).toBeLessThanOrEqual(1.7);
      expect(far).toBeGreaterThan(CAMP_LAMP_KEY_REACH_M);
      expect(farHand).toBeGreaterThan(CAMP_LAMP_TOUCH_M);
      expect(atFar.some((a) => a.action === 'light_torch')).toBe(false);
      expect(torch.lit).toBe(false);
    });

    it(`the torch in the ${side} controller, the walker 1.5 m from the flame: the empty hand's trigger and squeeze light nothing, the torch hand's trigger lights it`, () => {
      const me = toLamp(1.5);
      const torch = me.sim.state.tools.inventory.torch;
      const near = me.lamp();
      const nearHand = me.handFromFlame(side);
      const emptyPull = me.pull(empty);
      const litAfterPull = torch.lit;
      const emptySqueeze = me.squeezeOnce(empty);
      const litAfterSqueeze = torch.lit;
      say(`${side} holds the torch; walker ${f3(near)} m from the flame, the torch hand ${f3(nearHand)} m from it: the empty ${empty} hand's trigger did ${told(emptyPull)}, lit ${litAfterPull}; its squeeze did ${told(emptySqueeze)}, lit ${litAfterSqueeze}`);
      expect(near).toBeLessThan(CAMP_LAMP_KEY_REACH_M);
      expect(near).toBeGreaterThan(1.4);
      expect(nearHand).toBeGreaterThan(CAMP_LAMP_TOUCH_M);
      expect(emptyPull.some((a) => a.action === 'light_torch')).toBe(false);
      expect(litAfterPull).toBe(false);
      expect(emptySqueeze.some((a) => a.action === 'light_torch')).toBe(false);
      expect(litAfterSqueeze).toBe(false);
      expect(torch.location).toBe(slot);

      // The same place, the trigger of the hand that holds the torch: lit.
      const own = me.pull(side);
      say(`the same place: the torch hand's trigger did ${told(own)}; lit ${torch.lit}, ${me.sim.state.stateId}`);
      expect(own.map((a) => [a.kind, a.action])).toEqual([['use', 'light_torch']]);
      expect(torch.lit).toBe(true);
      expect(me.sim.state.stateId).toBe('camp_torch_lit');
    });
  }

  it('the reach is the key\'s own number and the touch is as it was', () => {
    expect(CAMP_LAMP_KEY_REACH_M).toBe(1.6);
    expect(CAMP_LAMP_TOUCH_M).toBe(0.65);
  });
});
