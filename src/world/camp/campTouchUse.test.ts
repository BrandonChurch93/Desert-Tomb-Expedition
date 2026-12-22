// The camp's two uses by touch in a headset session: the hand that holds the unlit torch at the lamp's flame lights
// it, and the hand that holds the pry bar at a shut crate levers its lid, with no press (kit/03-METHOD.md, The hands
// and the tools: "A use is forgiving: it is read by where things end up, not by a precise gesture"). Without it a
// wearer with tracked hands, the torch in one and the bar in the other, has no use left in the camp: a tracked hand
// has no trigger and both hands are shut already. Code evidence, not a picture.
// The plays are hand-driven: a fresh walk, session frames alone (the head, two hands, the other hand's stick, a
// squeeze or a pinch). No walker is placed and nothing is set in them. The checks under "what does not" set a
// state by hand, and say so.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import config from '../../../config/showcase.json';
import { buildLayoutColliders, type BoxCollider } from '../../scenes/colliders';
import type { Vec3 } from '../../hands/tools';
import { WalkSimulation } from '../../walk/simulation';
import { liveNumbers } from '../../walk/live-step';
import { newSessionRigState, sessionNumbers, stepSessionFrame, type SessionHandSample, type SessionSample } from '../../walk/session-input';
import { CAMP_CRATE_LIDS, distanceToCrateBox, type CampCrateLid } from './campCrates';
import { CAMP_OIL_LAMP } from './spec';

const live = liveNumbers(config);
const session = sessionNumbers(config);
const colliders = buildLayoutColliders() as BoxCollider[];
const say = (line: string): void => console.log(`CAMPTOUCH ${line}`);
const f3 = (v: number): string => v.toFixed(3);
const FLAME = CAMP_OIL_LAMP.firePoint;
/** The reaches the touch has: the tool's own length, rounded up to the next 10 mm (the test below ties them to the models). */
const LAMP_TOUCH_M = 0.65;
const BAR_TOUCH_M = 0.46;
type Side = 'left' | 'right';
type Kind = 'controller' | 'hand';

/**
 * A wearer of a headset: one session from the walk's start. He turns his head, pushes the other hand's stick, puts
 * a hand at a place of the world, closes and opens it (a controller's squeeze, a tracked hand's pinch). A tracked
 * hand has no stick: he walks with the controllers, each hand kept shut or open as it is.
 */
function wearer(kind: Kind, seed?: (sim: WalkSimulation) => void) {
  const sim = new WalkSimulation(config.seed, config.clock.tickHz);
  seed?.(sim);
  const w = sim.state.walker;
  const rig = newSessionRigState();
  const local: Record<Side, Vec3> = { left: [-0.25, 0.75, 0], right: [0.25, 0.75, 0] }; // hanging by his sides
  const grip: Record<Side, number> = { left: 0, right: 0 };
  let headYaw = 0;
  let headY = 1.6;
  const done: { hand: string; kind: string; action: string }[] = [];
  const sample = (stick: readonly [number, number] | null): SessionSample => {
    const k: Kind = stick ? 'controller' : kind;
    const hand = (side: Side): SessionHandSample => ({
      kind: k, position: local[side], quaternion: [0, 0, 0, 1],
      squeeze: k === 'controller' ? grip[side] : 0, pinch: k === 'hand' ? grip[side] : 0,
      stick: side === 'left' && stick ? stick : [0, 0], stickPressed: false,
    });
    return { head: { position: [0, headY, 0], quaternion: [0, Math.sin(headYaw / 2), 0, Math.cos(headYaw / 2)] }, left: hand('left'), right: hand('right') };
  };
  const frame = (stick: readonly [number, number] | null = null) => {
    const r = stepSessionFrame(sim, colliders, live, session, rig, sample(stick), 1);
    for (const a of r.actions) done.push({ hand: a.hand, kind: a.kind, action: a.action });
    return r.actions;
  };
  frame(); // the session opens looking where the walker looked
  const me = {
    sim, w, done, frame,
    dist: (p: readonly [number, number]) => Math.hypot(p[0] - w.x, p[1] - w.z),
    aim: (p: readonly [number, number]) => { headYaw = Math.atan2(-(p[0] - w.x), -(p[1] - w.z)) - rig.rigYaw; },
    /** The stick pushed away, the head kept on the point, until within `stop` of it or held still. */
    walkTo: (p: readonly [number, number], stop = 0.3): boolean => {
      let still = 0;
      for (let i = 0; i < 6000 && me.dist(p) > stop && still < 30; i++) {
        me.aim(p);
        const bx = w.x, bz = w.z;
        frame([0, -1]);
        still = Math.hypot(w.x - bx, w.z - bz) < 1e-6 ? still + 1 : 0;
      }
      frame();
      return me.dist(p) <= stop;
    },
    go: (...points: (readonly [number, number])[]) => { for (const p of points) expect(me.walkTo(p), `to [${p[0]}, ${p[1]}], held at [${f3(w.x)}, ${f3(w.z)}]`).toBe(true); },
    /** A hand put at a place of the world (the head bends to what is low). Returns how far that is from the head. */
    handTo: (side: Side, p: readonly number[]): number => {
      headY = p[1] - w.y < 0.7 ? 0.8 : 1.6;
      const dx = p[0] - w.x, dz = p[2] - w.z, c = Math.cos(rig.rigYaw), s = Math.sin(rig.rigYaw);
      local[side] = [dx * c - dz * s, p[1] - w.y, dx * s + dz * c];
      return Math.hypot(local[side][0], local[side][1] - headY, local[side][2]);
    },
    hang: () => { headY = 1.6; local.left = [-0.25, 0.75, 0]; local.right = [0.25, 0.75, 0]; },
    /** The main hand carried at the shoulder (what it holds is then 1.45 m over the sand), the other hanging. */
    carry: () => { headY = 1.6; local.left = [-0.25, 0.75, 0]; local.right = [0.25, 1.45, -0.05]; },
    handAt: (side: Side): Vec3 => {
      const l = local[side], c = Math.cos(rig.rigYaw), s = Math.sin(rig.rigYaw);
      return [w.x + l[0] * c + l[2] * s, w.y + l[1], w.z - l[0] * s + l[2] * c];
    },
    close: (side: Side) => { grip[side] = 1; return frame(); },
    open: (side: Side) => { grip[side] = 0; return frame(); },
    /** The hand closed on a thing where it lies. */
    take: (side: Side, id: 'torch' | 'prybar' | 'disc') => {
      const p = sim.state.tools.positions[id];
      if (me.dist([p[0], p[2]]) > 0.55) me.walkTo([p[0], p[2]], 0.4);
      me.aim([p[0], p[2]]);
      const far = me.handTo(side, [p[0], p[1] + 0.03, p[2]]);
      frame();
      const a = me.close(side);
      expect(far, `${id}: an arm`).toBeLessThanOrEqual(1.0);
      expect(a.map((x) => x.action), id).toEqual(['pickup']);
      me.hang();
      frame();
    },
    /** The hand opened where a thing rides on him. */
    toRide: (side: Side) => {
      me.handTo(side, [w.x, w.y + 0.9, w.z]);
      frame();
      expect(me.open(side).map((x) => x.action)).toEqual(['holster']);
      me.hang();
      frame();
    },
  };
  return me;
}

/** The point of a crate's top nearest to [x, z] in plan, 0.15 m inside its edge, 0.03 m over the lid. */
function lidPoint(c: CampCrateLid, x: number, z: number): Vec3 {
  const dx = x - c.centre[0], dz = z - c.centre[2], co = Math.cos(c.turnYRad), si = Math.sin(c.turnYRad);
  const hx = c.size[0] * 0.5 - 0.15, hz = c.size[2] * 0.5 - 0.15;
  const lx = Math.max(-hx, Math.min(hx, dx * co - dz * si)), lz = Math.max(-hz, Math.min(hz, dx * si + dz * co));
  return [c.centre[0] + lx * co + lz * si, c.centre[1] + c.size[1] * 0.5 + 0.03, c.centre[2] - lx * si + lz * co];
}
const crate = (id: string): CampCrateLid => CAMP_CRATE_LIDS.find((c) => c.id === id)!;
const far3 = (a: readonly number[], b: readonly number[]): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** How long a tool's model is: the longest side of the box round its points (the models have one node, not scaled). */
function modelLength(path: string): number {
  const b = readFileSync(resolve(process.cwd(), path));
  const j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8'));
  expect(j.nodes.length).toBe(1);
  expect(j.nodes[0].scale).toBeUndefined();
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const m of j.meshes) for (const p of m.primitives) {
    const a = j.accessors[p.attributes.POSITION];
    for (let i = 0; i < 3; i++) { min[i] = Math.min(min[i], a.min[i]); max[i] = Math.max(max[i], a.max[i]); }
  }
  return Math.max(max[0] - min[0], max[1] - min[1], max[2] - min[2]);
}

describe('the touch reaches are the tools\' own lengths', () => {
  it('the torch is no longer than 0.65 m and the pry bar no longer than 0.46 m, each within 30 mm of that', () => {
    const torch = modelLength('public/assets/tools/torch/torch.glb');
    const bar = modelLength('public/assets/tools/prybar/prybar.glb');
    say(`the torch's model is ${f3(torch)} m long, the pry bar's ${f3(bar)} m`);
    expect(torch).toBeLessThanOrEqual(LAMP_TOUCH_M);
    expect(torch).toBeGreaterThan(LAMP_TOUCH_M - 0.03);
    expect(bar).toBeLessThanOrEqual(BAR_TOUCH_M);
    expect(bar).toBeGreaterThan(BAR_TOUCH_M - 0.03);
  });
});

describe.each<Kind>(['hand', 'controller'])('the camp played with full hands in a session (%s): no press after the things are taken', (kind) => {
  const me = wearer(kind);
  const inv = me.sim.state.tools.inventory;
  const m = me.sim.state.mechanisms;
  const lids = (): string => m.campCrateLidsOpen.map((b) => (b ? 1 : 0)).join('');
  let taken = 0;

  it('he takes the torch into the other hand, the disc to where it rides, the pry bar into the main hand: both hands are shut', () => {
    me.take('left', 'torch');
    me.take('right', 'disc');
    me.toRide('right');
    me.take('right', 'prybar');
    expect([inv.torch.location, inv.torch.lit, inv.disc.location, inv.prybar.location]).toEqual(['other_hand', false, 'rides_at', 'main_hand']);
    taken = me.done.length;
    expect(me.done.map((a) => `${a.kind} ${a.action}`)).toEqual(['grab pickup', 'grab pickup', 'release holster', 'grab pickup']);
  });

  it('1 m south of the lamp, hands hanging, the torch is unlit; held 0.70 m from the flame it is unlit; held 0.60 m from it, it is lit', () => {
    me.go([22.7, 52.9], [22.9, 51.6]);
    expect(me.walkTo([FLAME[0], FLAME[2] - 1.0], 0.05)).toBe(true);
    me.aim([FLAME[0], FLAME[2]]);
    me.frame();
    const hangs = far3(me.handAt('left'), FLAME);
    expect(hangs).toBeGreaterThan(LAMP_TOUCH_M);
    expect(inv.torch.lit).toBe(false);
    // toward the flame, at the flame's own height, from the south
    const reachA = me.handTo('left', [FLAME[0], FLAME[1], FLAME[2] - 0.70]);
    for (let i = 0; i < 30; i++) me.frame();
    expect(inv.torch.lit).toBe(false);
    const reachB = me.handTo('left', [FLAME[0], FLAME[1], FLAME[2] - 0.60]);
    const a = me.frame();
    expect(reachB).toBeLessThanOrEqual(1.0);
    expect(a.map((x) => [x.hand, x.kind, x.action, x.detail])).toEqual([['other', 'use', 'light_torch', 'Lit torch at camp oil lamp']]);
    expect(far3(a[0].at, FLAME)).toBeCloseTo(0.60, 6);
    expect(inv.torch.lit).toBe(true);
    for (let i = 0; i < 30; i++) expect(me.frame()).toEqual([]); // lit already: nothing more
    say(`${kind}: at [${f3(me.w.x)}, ${f3(me.w.z)}] the torch hand hanging is ${f3(hangs)} m from the flame: unlit; held 0.700 m from it (${f3(reachA)} m from the head) for 30 ticks: unlit; held 0.600 m from it (${f3(reachB)} m from the head): lit at that tick, no press`);
    me.hang();
    me.frame();
  });

  it('at each crate that can be opened the hand that holds the bar goes to the lid and the lid is levered up; the two under the stack stay shut', () => {
    expect(lids()).toBe('00000');
    // Each way ends about 1 m from the crate, on a side where a person can reach its lid. On the way the bar is
    // carried at the shoulder: a bar that hangs by his side is within its own length of a crate he walks up to.
    const ways: Record<string, (readonly [number, number])[]> = {
      right_edge: [[25.6, 50.9], [26.3, 52.75]],
      stack_top: [[26.3, 52.75], [26.2, 51.8], [25.6, 51.0], [20.9, 50.2], [20.2, 50.3], [19.5, 50.63]],
      left_of_tent: [[20.2, 50.3], [21.8, 50.6], [21.6, 52.8], [19.95, 54.9]],
    };
    const told: string[] = [];
    for (const id of ['right_edge', 'stack_top', 'left_of_tent']) {
      const c = crate(id);
      const mid: readonly [number, number] = [c.centre[0], c.centre[2]];
      me.carry();
      me.go(...ways[id]);
      const before = lids();
      me.walkTo(mid, 0.45); // up to it: its solid holds him at its side
      me.aim(mid);
      for (let i = 0; i < 30; i++) me.frame();
      const carried = distanceToCrateBox(c, me.handAt('right'));
      expect(carried, `${id}: the bar at the shoulder is clear of it`).toBeGreaterThan(BAR_TOUCH_M);
      expect(lids(), `${id}: nothing opens on the way`).toBe(before);
      const lid = lidPoint(c, me.w.x, me.w.z);
      const reach = me.handTo('right', lid);
      const a = me.frame();
      expect(reach, `${id}: an arm`).toBeLessThanOrEqual(1.0);
      expect(a.map((x) => [x.hand, x.kind, x.action]), id).toEqual([['main', 'use', 'pry_camp_crate']]);
      expect(lids(), id).not.toBe(before);
      for (let i = 0; i < 30; i++) expect(me.frame(), `${id}: open already`).toEqual([]);
      told.push(`${id}: he stands at [${f3(me.w.x)}, ${f3(me.w.z)}], the bar at his shoulder ${f3(carried)} m from the crate's box: shut; the bar hand at the lid, ${f3(reach)} m from the head, ${f3(distanceToCrateBox(c, lid))} m from the box: lids ${before} > ${lids()}`);
      me.carry();
      me.frame();
    }
    say(`${kind}: ${told.join(' ; ')}`);
    expect(lids()).toBe('00111');
    expect(m.campClosedCratesOpened).toBe(3);
    const since = me.done.slice(taken).map((a) => `${a.kind} ${a.action}`);
    expect(since).toEqual(['use light_torch', 'use pry_camp_crate', 'use pry_camp_crate', 'use pry_camp_crate']);
    expect([inv.torch.location, inv.torch.lit, inv.prybar.location]).toEqual(['other_hand', true, 'main_hand']);
    say(`${kind}: every action after the things were taken: ${since.join(', ')}; no hand was opened or closed`);
  });
});

describe('what does not light or lever (states set by hand for these checks)', () => {
  const south: readonly [number, number] = [FLAME[0], FLAME[2] - 1.0];
  const held = (set: (sim: WalkSimulation) => void) => wearer('hand', (sim) => {
    sim.state.walker.x = south[0]; sim.state.walker.z = south[1];
    set(sim);
  });
  const atFlame: Vec3 = [FLAME[0], FLAME[1] + 0.05, FLAME[2]];

  it('the torch lit already, on the ground, or in the other of the two hands: a hand at the flame lights nothing', () => {
    const lit = held((sim) => { sim.state.tools.inventory.torch.location = 'other_hand'; sim.state.tools.inventory.torch.lit = true; });
    lit.handTo('left', atFlame);
    expect(lit.frame()).toEqual([]);
    const lying = held((sim) => { sim.state.tools.inventory.torch.location = 'ground'; });
    lying.handTo('left', atFlame);
    expect(lying.frame()).toEqual([]);
    expect(lying.sim.state.tools.inventory.torch.lit).toBe(false);
    // the unlit torch in the main hand, which hangs by his side 1 m off; the empty other hand at the flame
    const wrong = held((sim) => { sim.state.tools.inventory.torch.location = 'main_hand'; });
    expect(far3(wrong.handAt('right'), FLAME)).toBeGreaterThan(LAMP_TOUCH_M);
    wrong.handTo('left', atFlame);
    expect(wrong.frame()).toEqual([]);
    expect(wrong.sim.state.tools.inventory.torch.lit).toBe(false);
    // and the main hand, with the torch, at the flame: lit
    wrong.handTo('right', atFlame);
    expect(wrong.frame().map((a) => [a.hand, a.action])).toEqual([['main', 'light_torch']]);
  });

  it('the bar on its loop or in the other of the two hands: a hand at a lid levers nothing; the bar hand 0.50 m from the box levers nothing, 0.44 m from it levers', () => {
    const c = crate('right_edge');
    const stand = (sim: WalkSimulation) => { sim.state.walker.x = c.centre[0] + 0.9; sim.state.walker.z = c.centre[2] + 0.9; };
    const top: Vec3 = [c.centre[0], c.centre[1] + c.size[1] * 0.5 + 0.03, c.centre[2]];
    const loop = wearer('hand', (sim) => { stand(sim); sim.state.tools.inventory.prybar.location = 'rides_at'; });
    loop.handTo('right', top);
    expect(loop.frame()).toEqual([]);
    const wrong = wearer('hand', (sim) => { stand(sim); sim.state.tools.inventory.prybar.location = 'other_hand'; });
    expect(distanceToCrateBox(c, wrong.handAt('left'))).toBeGreaterThan(BAR_TOUCH_M);
    wrong.handTo('right', top);
    expect(wrong.frame()).toEqual([]);
    expect(wrong.sim.state.mechanisms.campCrateLidsOpen).toEqual([false, false, false, false, false]);
    const bar = wearer('hand', (sim) => { stand(sim); sim.state.tools.inventory.prybar.location = 'main_hand'; });
    const over = (up: number): Vec3 => [c.centre[0], c.centre[1] + c.size[1] * 0.5 + up, c.centre[2]];
    bar.handTo('right', over(0.50));
    expect(bar.frame()).toEqual([]);
    bar.handTo('right', over(0.44));
    expect(bar.frame().map((a) => [a.hand, a.kind, a.action, a.detail])).toEqual([['main', 'use', 'pry_camp_crate', 'Levered open the crate at the right edge']]);
    expect(bar.sim.state.mechanisms.campCrateLidsOpen).toEqual([false, false, false, false, true]);
  });

  it('the bar hand at the far end of a crate under the stack, 0.5 m from the top crate: nothing opens', () => {
    const low = crate('stack_lower_left');
    const top = crate('stack_top');
    const co = Math.cos(low.turnYRad), si = Math.sin(low.turnYRad);
    // 0.1 m beyond the lower left crate's outer end, at that crate's mid height
    const end: Vec3 = [low.centre[0] - 0.5 * co, low.centre[1], low.centre[2] + 0.5 * si];
    expect(distanceToCrateBox(low, end)).toBeCloseTo(0.1, 6);
    expect(distanceToCrateBox(top, end)).toBeGreaterThan(BAR_TOUCH_M);
    const bar = wearer('hand', (sim) => { sim.state.walker.x = end[0] - 0.5 * co; sim.state.walker.z = end[2] + 0.5 * si; sim.state.tools.inventory.prybar.location = 'main_hand'; });
    bar.handTo('right', end);
    for (let i = 0; i < 30; i++) expect(bar.frame()).toEqual([]);
    expect(bar.sim.state.mechanisms.campCrateLidsOpen).toEqual([false, false, false, false, false]);
  });
});
