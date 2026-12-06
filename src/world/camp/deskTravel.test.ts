// Canyon round 12 (a check on round 11's candidate; nothing in the live page calls it). Round 11 counted 307 let-gos of
// the canyon mouth's net whose bar came to lie nearer than 0.10 m ahead of the walker. This file names why, one let-go
// at a time, with its own arithmetic (plan distances worked out here, not asked of the resolver):
//   bad initial overlap  the bar, lying at his own middle, already touches a solid or is within the clearance of a loose rock;
//   failed settling      the candidate's place is not the furthest allowed place on the way, to the centimetre;
//   near-solid stop      the bar's own width has less than 0.10 m to go before it touches a solid;
//   held by clearance    the bar's own width had further to go, and the clearance from a loose rock holds it nearer.
// It does not walk the whole net again: only the standing places within 0.40 m of a solid are asked (no nearer let-go
// can come from further off: the bar is 0.13 m wide to a side, the clearance 0.06 m, the travel under 0.10 m).
// Then one ordinary let-go from either side of the mouth, one pressed let-go from either side, and the walker pushed
// into the mouth's corners, all walked live with W held.
import { describe, expect, it, vi } from 'vitest';
import config from '../../../config/showcase.json';
import { buildLayoutColliders, floorHeightAt, resolveHorizontalCollision, type BoxCollider } from '../../scenes/colliders';
import { WalkSimulation } from '../../walk/simulation';
import { interactLive, liveNumbers, stepLiveTicks } from '../../walk/live-step';
import { DROPPED_THING_REACH, dropTool, pickUpTool, stepToolSystem } from '../../hands/tools';
import { clipRockFootprint, type FootprintCollider } from './rockFootprint';
import { DESK_LANDING_CLEAR_M, DESK_LANDING_CLEAR_OF, DESK_LET_GO_AHEAD_M, LIES_OVER_FLOOR_M, deskLanding, thingLiesFree } from './deskLanding';

vi.mock('../../scenes/colliders', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../scenes/colliders')>();
  const { resolveWithFootprints: withFootprints } = await import('./rockFootprint');
  return {
    ...actual,
    // the outline is answered here, as in rounds 8 to 11; the resolver itself is not changed
    resolveHorizontalCollision: (x: number, y: number, z: number, r: number, h: number, colliders: readonly BoxCollider[]) =>
      withFootprints(actual.resolveHorizontalCollision, x, y, z, r, h, colliders),
  };
});

type Point = readonly [number, number];
const live = liveNumbers(config);
const RADIUS = live.bodyWidthM / 2;
const FLOOR = -1.2;
const TICK_HZ = config.clock.tickHz;
const BAR = DROPPED_THING_REACH.prybar;
const CLEAR = DESK_LANDING_CLEAR_M;
const SHORT_M = 0.1;
const installed = buildLayoutColliders();
const outlined: FootprintCollider[] = clipRockFootprint(installed);
const lists = [['box', installed as readonly FootprintCollider[]], ['outline', outlined as readonly FootprintCollider[]]] as const;
const say = (line: string): void => console.log(`R12 ${line}`);
const f3 = (v: number): string => v.toFixed(3);
const GO = { forward: 1, right: 0, turn: 0, run: false };
const cmRange = (from: number, to: number, step = 1): number[] => {
  const out: number[] = [];
  for (let i = Math.round(from * 100); i <= Math.round(to * 100); i += step) out.push(i / 100);
  return out;
};

// ---- this file's own arithmetic -------------------------------------------------------------------------------
/** From a place to a convex plan shape: 0 inside. */
function toShape(x: number, z: number, shape: readonly Point[]): number {
  let inside = true;
  let least = Infinity;
  let turn = 0;
  for (let i = 0; i < shape.length; i++) turn += shape[i][0] * shape[(i + 1) % shape.length][1] - shape[(i + 1) % shape.length][0] * shape[i][1];
  for (let i = 0; i < shape.length; i++) {
    const a = shape[i];
    const b = shape[(i + 1) % shape.length];
    const [ex, ez] = [b[0] - a[0], b[1] - a[1]];
    if (Math.sign(turn) * (ex * (z - a[1]) - ez * (x - a[0])) < 0) inside = false;
    const t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez)));
    least = Math.min(least, Math.hypot(x - a[0] - t * ex, z - a[1] - t * ez));
  }
  return inside ? 0 : least;
}
/** The plan corners of a solid: its outline where it carries one, else its box turned as the walker meets it. */
function planOf(c: FootprintCollider): Point[] {
  if (c.footprint) return c.footprint.map((q) => [q[0], q[1]] as Point);
  const turn = c.canyonDrawnYaw ? -c.turnYRad : c.turnYRad;
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  const [hx, hz] = [c.size[0] / 2, c.size[2] / 2];
  return ([[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]] as Point[]).map(([lx, lz]) => [c.centre[0] + lx * cos - lz * sin, c.centre[2] + lx * sin + lz * cos] as Point);
}
interface Solid { name: string; loose: boolean; kind: string; lowY: number; topY: number; plan: Point[]; reach: number; mid: Point }
const solidsOf = new Map<readonly FootprintCollider[], Solid[]>();
/** The solids that stop a walker (walls and obstacles that are there), as plan shapes with their heights. */
function solids(list: readonly FootprintCollider[]): Solid[] {
  let had = solidsOf.get(list);
  if (!had) {
    had = list
      .filter((c) => c.active && (c.category === 'wall' || c.category === 'obstacle'))
      .map((c) => ({
        name: c.name,
        loose: DESK_LANDING_CLEAR_OF.test(c.name),
        kind: c.kind,
        lowY: c.centre[1] - c.size[1] / 2,
        topY: c.centre[1] + c.size[1] / 2,
        plan: planOf(c),
        reach: Math.hypot(c.size[0], c.size[2]) / 2,
        mid: [c.centre[0], c.centre[2]] as Point,
      }));
    solidsOf.set(list, had);
  }
  return had;
}
/** The solids near a place that stand in a band of heights. */
const near = (all: Solid[], x: number, z: number, within: number, low: number, top: number): Solid[] =>
  all.filter((s) => s.topY >= low && s.lowY <= top && Math.hypot(s.mid[0] - x, s.mid[1] - z) <= s.reach + within);
/** The nearest of some solids to a place: its plan distance and its name. */
function nearest(some: Solid[], x: number, z: number): { far: number; solid: Solid | null } {
  let far = Infinity;
  let solid: Solid | null = null;
  for (const s of some) {
    const d = toShape(x, z, s.plan);
    if (d < far) { far = d; solid = s; }
  }
  return { far, solid };
}
const barBand = (x: number, z: number): [number, number] => [floorHeightAt(x, z) + LIES_OVER_FLOOR_M, floorHeightAt(x, z) + LIES_OVER_FLOOR_M + BAR.up];
const bodyBand = (x: number, z: number): [number, number] => [floorHeightAt(x, z) + 0.15, floorHeightAt(x, z) + live.eyeHeightM];

type Why = 'bad initial overlap' | 'failed settling' | 'near-solid stop' | 'held by clearance';
interface Read {
  why: Why;
  /** At his own middle: from the bar's edge to the nearest solid, and to the edge of the nearest loose rock's clearance. */
  ownAt0: number;
  clearAt0: number;
  /** How far the bar's own width can go before it touches a solid (0.75: nothing touched), and what it touches. */
  ownGoes: number;
  stopper: Solid | null;
  /** The furthest place on that way that also keeps the clearance (-1: none). */
  best: number;
  /** The loose rock whose clearance holds the bar back just past the best place (null: none). */
  holder: Solid | null;
  /** From the body's edge to the nearest solid at the body's heights (negative: the body stands in it). */
  bodyGap: number;
  bodyNearest: string;
}
/** One let-go read by this file's own arithmetic, a millimetre at a time along the way. */
function read(all: Solid[], x: number, z: number, yaw: number, aheadM: number): Read {
  const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
  const [low, top] = barBand(x, z);
  const inBand = near(all, x, z, 1.2, low, top);
  const loose = inBand.filter((s) => s.loose);
  const EPS = 1e-9;
  const own0 = nearest(inBand, x, z);
  const clear0 = nearest(loose, x, z);
  let ownGoes = DESK_LET_GO_AHEAD_M;
  let stopper: Solid | null = null;
  let best = clear0.far - BAR.side - CLEAR >= -EPS && own0.far - BAR.side >= -EPS ? 0 : -1;
  let holder: Solid | null = null;
  for (let i = 1; i <= 750; i++) {
    const d = i / 1000;
    const [px, pz] = [x - sin * d, z - cos * d];
    const o = nearest(inBand, px, pz);
    if (o.far - BAR.side < -EPS) { ownGoes = (i - 1) / 1000; stopper = o.solid; break; }
    const c = nearest(loose, px, pz);
    if (c.far - BAR.side - CLEAR >= -EPS) { best = d; holder = null; } else if (!holder) holder = c.solid;
  }
  if (best >= DESK_LET_GO_AHEAD_M) holder = null;
  const [bLow, bTop] = bodyBand(x, z);
  const body = nearest(near(all, x, z, 1.2, bLow, bTop), x, z);
  const atZero = own0.far - BAR.side < -1e-6 || clear0.far - BAR.side - CLEAR < -1e-6;
  // the candidate looks a centimetre at a time: its place may be up to a centimetre short of the best, never past it
  const settled = best >= 0 ? aheadM <= best + 1e-6 && aheadM >= best - 0.0101 : aheadM === 0;
  const why: Why = atZero ? 'bad initial overlap' : !settled ? 'failed settling' : ownGoes < SHORT_M + 0.005 ? 'near-solid stop' : 'held by clearance';
  return { why, ownAt0: own0.far - BAR.side, clearAt0: clear0.far - BAR.side - CLEAR, ownGoes, stopper, best, holder, bodyGap: body.far - RADIUS, bodyNearest: body.solid?.name ?? 'none' };
}
const kindOf = (s: Solid | null): string => (!s ? 'nothing' : s.loose ? 'a loose rock' : s.kind === 'rock' ? 'a cliff or bank' : `a ${s.kind}`);

const stands = (list: readonly BoxCollider[], x: number, z: number): boolean =>
  resolveHorizontalCollision(x, floorHeightAt(x, z), z, RADIUS, live.eyeHeightM, list as BoxCollider[]).collidedWith.length === 0;
function walkerAt(x: number, z: number, yaw: number): WalkSimulation {
  const sim = new WalkSimulation(config.seed, TICK_HZ);
  Object.assign(sim.state.walker, { x, z, y: FLOOR, yaw });
  sim.state.areaId = '2';
  pickUpTool(sim.state.tools, 'prybar', 'main');
  return sim;
}
/** The desktop's let-go made from the candidate and the installed dropTool, then one press to take it back after a second of W. */
function letGoAndTakeBack(sim: WalkSimulation, list: readonly BoxCollider[]): { landing: ReturnType<typeof deskLanding>; back: boolean } {
  const w = sim.state.walker;
  const landing = deskLanding(w.x, w.z, w.yaw, 'prybar', list);
  dropTool(sim.state.tools, 'prybar', [landing.x, floorHeightAt(landing.x, landing.z) + LIES_OVER_FLOOR_M, landing.z]);
  stepToolSystem(sim.state.tools, 0, [w.x, w.y, w.z], live.eyeHeightM, true);
  expect(sim.state.tools.inventory.prybar.location).toBe('ground');
  stepLiveTicks(sim, list as BoxCollider[], live, GO, TICK_HZ);
  const back = interactLive(sim, live).action === 'pickup' && sim.state.tools.inventory.prybar.location === 'main_hand';
  return { landing, back };
}

describe('canyon mouth, round 12: why the bar of round 11 lay nearer than 0.10 m ahead in 307 let-gos', () => {
  const EXPECTED = { box: 307, outline: 303 } as const;

  it('each of them is a stop at a solid within reach or a hold by the clearance: none starts in a solid, none fails to settle', () => {
    for (const [name, list] of lists) {
      const all = solids(list);
      let places = 0;
      let asked = 0;
      const shorts: { x: number; z: number; yaw: number; aheadM: number; r: Read }[] = [];
      for (const x of cmRange(-1.05, 1.05, 10)) for (const z of cmRange(9.9, 12.6, 10)) {
        if (!stands(list, x, z)) continue;
        places++;
        const [low] = barBand(x, z);
        const [, top] = bodyBand(x, z);
        if (nearest(near(all, x, z, 0.4, low, top), x, z).far > 0.4) continue;
        asked++;
        for (let k = 0; k < 16; k++) {
          const yaw = (k * Math.PI) / 8;
          const l = deskLanding(x, z, yaw, 'prybar', list);
          if (l.moved && l.aheadM < SHORT_M) shorts.push({ x, z, yaw, aheadM: l.aheadM, r: read(all, x, z, yaw, l.aheadM) });
        }
      }
      const count = (why: Why): number => shorts.filter((s) => s.r.why === why).length;
      const stops = shorts.filter((s) => s.r.why === 'near-solid stop');
      const held = shorts.filter((s) => s.r.why === 'held by clearance');
      const by = (of: typeof shorts, key: (s: (typeof shorts)[number]) => string): string => {
        const m = new Map<string, number>();
        for (const s of of) m.set(key(s), (m.get(key(s)) ?? 0) + 1);
        return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ');
      };
      const range = (of: number[]): string => (of.length ? `${f3(Math.min(...of))}..${f3(Math.max(...of))}` : 'none');
      say(`${name}: ${places} standing places in the net, ${asked} of them within 0.40 m of a solid, ${asked * 16} let-gos asked; nearer than 0.10 m ahead ${shorts.length} (round 11 counted ${EXPECTED[name]})`);
      say(`${name}: bad initial overlap ${count('bad initial overlap')}; failed settling ${count('failed settling')}; near-solid stop ${stops.length}; held by clearance ${held.length}`);
      say(`${name}: at his own middle the bar's edge is ${range(shorts.map((s) => s.r.ownAt0))} m from the nearest solid and ${range(shorts.map((s) => s.r.clearAt0))} m outside the nearest loose rock's clearance; his body's edge is ${range(shorts.map((s) => s.r.bodyGap))} m from the nearest solid`);
      say(`${name}: near-solid stops by what the bar's own width meets: ${by(stops, (s) => kindOf(s.r.stopper))}; by name: ${by(stops, (s) => s.r.stopper?.name ?? 'nothing')}; the bar's own width could go ${range(stops.map((s) => s.r.ownGoes))} m, it lies ${range(stops.map((s) => s.aheadM))} m ahead`);
      say(`${name}: near-solid stops where the clearance takes more than a centimetre off what the bar's own width could go: ${stops.filter((s) => s.r.ownGoes - s.aheadM > 0.0101).length}, at most ${f3(Math.max(0, ...stops.map((s) => s.r.ownGoes - s.aheadM)))} m`);
      say(`${name}: held by clearance, by the rock that holds: ${by(held, (s) => s.r.holder?.name ?? 'none')}; the bar's own width could go ${range(held.map((s) => s.r.ownGoes))} m before ${by(held, (s) => kindOf(s.r.stopper))}; it lies ${range(held.map((s) => s.aheadM))} m ahead, ${range(held.map((s) => s.r.ownGoes - s.aheadM))} m short of that`);
      say(`${name}: distance ahead of all ${shorts.length}: ${by(shorts, (s) => f3(s.aheadM))}`);
      say(`${name}: his body's edge to the nearest solid, of all ${shorts.length}: ${by(shorts, (s) => (s.r.bodyGap < 0.005 ? 'touching (under 0.005 m)' : s.r.bodyGap < 0.055 ? 'under 0.055 m' : s.r.bodyGap < 0.105 ? 'under 0.105 m' : '0.105 m and more'))}`);
      const lost = shorts.filter((s) => s.r.best - s.aheadM > 1e-6);
      // his body exactly at touching distance: the candidate's first centimetre falls on the clearance's very edge and is refused
      const onEdge = lost.filter((s) => Math.abs(s.r.best * 100 - Math.round(s.r.best * 100)) < 1e-6 && s.r.best - s.aheadM > 0.0099);
      say(`${name}: lying short of the furthest allowed place as this file finds it a millimetre at a time (the candidate looks a centimetre at a time): ${lost.length}, by at most ${f3(Math.max(0, ...lost.map((s) => s.r.best - s.aheadM)))} m; of them a whole centimetre short because a step falls on the very edge of what is allowed: ${onEdge.length}`);
      const there = shorts.map((s) => {
        const free = thingLiesFree(s.x - Math.sin(s.yaw) * 0.75, s.z - Math.cos(s.yaw) * 0.75, 'prybar', list);
        return !free ? 'in a solid' : s.r.ownGoes < DESK_LET_GO_AHEAD_M ? 'free, thrown through a solid on the way' : 'free with a free way, within the clearance of a loose rock';
      });
      const tally = new Map<string, number>();
      for (const t of there) tally.set(t, (tally.get(t) ?? 0) + 1);
      say(`${name}: where the installed rule put the bar of these ${shorts.length}: ${[...tally.entries()].map(([k, v]) => `${k} ${v}`).join('; ')}`);
      say(`${name}: stops at a cliff by the standing place's x: ${by(stops.filter((s) => !s.r.stopper?.loose), (s) => s.x.toFixed(2))}; standing places of the net at x 1.05: ${cmRange(9.9, 12.6, 10).filter((z) => stands(list, 1.05, z)).length}, at x -1.05: ${cmRange(9.9, 12.6, 10).filter((z) => stands(list, -1.05, z)).length}`);
      const worst = [...held].sort((a, b) => b.r.ownGoes - b.aheadM - (a.r.ownGoes - a.aheadM))[0];
      if (worst) say(`${name}: the let-go the clearance shortens most: standing (${worst.x}, ${worst.z}) facing ${f3(worst.yaw)} rad; lies ${f3(worst.aheadM)} m ahead; own width could go ${f3(worst.r.ownGoes)} m to ${worst.r.stopper?.name ?? 'the end of the way'}; held by ${worst.r.holder?.name}`);
      expect(shorts.length).toBe(EXPECTED[name]);
      expect(count('bad initial overlap')).toBe(0);
      expect(count('failed settling')).toBe(0);
      expect(stops.length + held.length).toBe(shorts.length);
    }
  });

  it('walked live: an ordinary let-go from either side of the mouth goes 0.75 m as installed; with W held into a rock from either side it stops within a centimetre of where the arithmetic says', () => {
    const walks = [
      { label: 'ordinary, from the canyon side walking in', x: 0.125, z: 12.6, yaw: 0, ticks: 30 },
      { label: 'ordinary, from the court side walking out', x: 0.125, z: 9.4, yaw: Math.PI, ticks: 30 },
      { label: 'W held towards rock 6, from the canyon side walking in', x: -0.6, z: 12.6, yaw: 0, ticks: 90 },
      { label: 'W held towards rock 5, from the court side walking out', x: -0.9, z: 9.6, yaw: Math.PI, ticks: 90 },
      { label: 'W held towards rock 7, from the canyon side walking in', x: 0.8, z: 12.0, yaw: 0, ticks: 90 },
      { label: 'W held towards rock 7, from the court side walking out', x: 0.8, z: 9.7, yaw: Math.PI, ticks: 90 },
    ];
    for (const [name, list] of lists) {
      const all = solids(list);
      for (const walk of walks) {
        const sim = walkerAt(walk.x, walk.z, walk.yaw);
        stepLiveTicks(sim, list as BoxCollider[], live, GO, walk.ticks);
        const w = sim.state.walker;
        const [x, z, yaw] = [w.x, w.z, w.yaw];
        const l = deskLanding(x, z, yaw, 'prybar', list);
        const r = read(all, x, z, yaw, l.aheadM);
        // the way, a centimetre at a time, by this file's own arithmetic: the least room the bar's edge has
        const [low, top] = barBand(x, z);
        let leastOwn = Infinity;
        for (let i = 0; i <= Math.round(l.aheadM * 100); i++) leastOwn = Math.min(leastOwn, nearest(near(all, x, z, 1.2, low, top), x - Math.sin(yaw) * i * 0.01, z - Math.cos(yaw) * i * 0.01).far - BAR.side);
        const got = letGoAndTakeBack(sim, list);
        const ordinary = walk.label.startsWith('ordinary');
        say(`live, ${name}, ${walk.label}: stood (${f3(x)}, ${f3(z)}), body's edge ${f3(r.bodyGap)} m from ${r.bodyNearest}; bar lies ${f3(l.aheadM)} m ahead at (${f3(l.x)}, ${f3(l.z)}), ${l.moved ? 'moved' : 'as installed'}; on its way the bar's edge comes no nearer a solid than ${f3(leastOwn)} m; at his middle ${f3(r.ownAt0)} m; own width could go ${f3(r.ownGoes)} m${r.stopper ? ` to ${r.stopper.name}` : ''}, furthest allowed place ${f3(r.best)} m${l.moved ? `: ${r.why}` : ''}; one press takes it back: ${got.back}`);
        expect(got.back).toBe(true);
        expect(r.why === 'bad initial overlap' || r.why === 'failed settling').toBe(false);
        expect(leastOwn).toBeGreaterThan(-1e-6);
        if (ordinary) {
          expect(l.moved).toBe(false);
          expect([l.x, l.z]).toEqual([x - Math.sin(yaw) * 0.75, z - Math.cos(yaw) * 0.75]);
          expect(r.ownGoes).toBe(DESK_LET_GO_AHEAD_M);
        } else {
          // the rock has stopped him; with round 8's outline he slides round rock 6's cut corner and faces along it
          expect(r.bodyGap).toBeLessThan(0.005);
          if (r.ownGoes < SHORT_M + 0.005) expect(l.aheadM).toBeLessThan(SHORT_M);
          else expect(name).toBe('outline');
        }
      }
    }
  });

  it('pushed live into the corners of the mouth: where the body comes to rest, the bar at his middle touches no solid', () => {
    const corners = [
      { label: 'between rock 5 and rock 6', x: -0.2, z: 10.3, yaw: (3 * Math.PI) / 4 },
      { label: 'between rock 6 and rock 8', x: -0.3, z: 12.2, yaw: Math.PI / 4 },
      { label: 'between rock 7 and the right cliff, canyon side', x: 0.6, z: 11.6, yaw: -Math.PI / 4 },
      { label: 'between rock 7 and the right cliff, court side', x: 0.6, z: 10.0, yaw: (-3 * Math.PI) / 4 },
      { label: 'between rock 5 and the left cliff, court side', x: -0.6, z: 9.9, yaw: (3 * Math.PI) / 4 },
      { label: 'between rock 8 and the left cliff, canyon side', x: -0.6, z: 12.3, yaw: Math.PI / 4 },
    ];
    for (const [name, list] of lists) {
      const all = solids(list);
      for (const corner of corners) {
        const sim = walkerAt(corner.x, corner.z, corner.yaw);
        stepLiveTicks(sim, list as BoxCollider[], live, GO, 150);
        const w = sim.state.walker;
        const before: Point = [w.x, w.z];
        stepLiveTicks(sim, list as BoxCollider[], live, GO, 1);
        const rest = Math.hypot(w.x - before[0], w.z - before[1]);
        const [x, z, yaw] = [w.x, w.z, w.yaw];
        const l = deskLanding(x, z, yaw, 'prybar', list);
        const r = read(all, x, z, yaw, l.aheadM);
        const [low, top] = barBand(x, z);
        const lies = nearest(near(all, l.x, l.z, 1.2, low, top), l.x, l.z);
        const loose = nearest(near(all, l.x, l.z, 1.2, low, top).filter((s) => s.loose), l.x, l.z);
        const got = letGoAndTakeBack(sim, list);
        say(`corner, ${name}, ${corner.label}: comes to rest at (${f3(x)}, ${f3(z)}) (moves ${rest.toFixed(4)} m in a further tick), body's edge ${r.bodyGap.toFixed(4)} m from ${r.bodyNearest}; at his middle the bar's edge is ${f3(r.ownAt0)} m from a solid and ${f3(r.clearAt0)} m outside a loose rock's clearance; bar lies ${f3(l.aheadM)} m ahead, its edge ${f3(lies.far - BAR.side)} m from ${lies.solid?.name} and ${f3(loose.far - BAR.side)} m from a loose rock's solid: ${l.moved ? r.why : 'as installed'}; one press takes it back: ${got.back}`);
        expect(got.back).toBe(true);
        expect(lies.far - BAR.side).toBeGreaterThan(-1e-6);
        expect(r.ownAt0).toBeGreaterThan(-1e-6);
      }
    }
  });
});
