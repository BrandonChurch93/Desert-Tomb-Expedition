// Canyon round 9 (a candidate check; nothing in the live page calls this). Is rock 6's cut corner a real gain for an
// ordinary walker who carries a thing, lets it go and takes it back? Three cases with the existing input and drop rules
// (stepLiveTicks, dropHeldLive, interactLive): the installed box, the round 8 outline, and one nearby corner that the
// outline does not touch (rock 7, on the other side of the route). Places come from the drawn rocks on disk and from
// world/layout.json. As in round 8, for this file only the resolver the live code calls is answered by
// resolveWithFootprints, which hands every collider without an outline to the ordinary resolver.
import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import config from '../../../config/showcase.json';
import { buildLayoutColliders, LAYOUT_AREAS, resolveHorizontalCollision, type BoxCollider } from '../../scenes/colliders';
import { WalkSimulation } from '../../walk/simulation';
import { dropHeldLive, interactLive, liveNumbers, stepLiveTicks } from '../../walk/live-step';
import { DROPPED_THING_REACH, pickUpTool, type ToolId } from '../../hands/tools';
import { CUT_LEG_M, CUT_ROCK_NAME } from './rockContact';
import { clipRockFootprint } from './rockFootprint';
import { DESK_LANDING_CLEAR_M } from './deskLanding';

vi.mock('../../scenes/colliders', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../scenes/colliders')>();
  const { resolveWithFootprints: withFootprints } = await import('./rockFootprint');
  return {
    ...actual,
    // R9_WIRED=1: round 8's unapplied patch is applied to the tree for the run, and the resolver answers for the outline itself.
    resolveHorizontalCollision: (x: number, y: number, z: number, r: number, h: number, colliders: readonly BoxCollider[]) =>
      process.env.R9_WIRED === '1'
        ? actual.resolveHorizontalCollision(x, y, z, r, h, colliders)
        : withFootprints(actual.resolveHorizontalCollision, x, y, z, r, h, colliders),
  };
});

type Point = readonly [number, number];
const live = liveNumbers(config);
const RADIUS = live.bodyWidthM / 2;
const FLOOR = -1.2;
/** Where a thing let go lies: 0.08 m above the floor (src/walk/live-step.ts). */
const LIES_AT = FLOOR + 0.08;
const TICK_HZ = config.clock.tickHz;
const RETURN_TICKS = Math.ceil(config.messages.returnSeconds * TICK_HZ) + 2;
const installed = buildLayoutColliders();
const outlined = clipRockFootprint(installed);
const rock6 = installed.find((c) => c.name === CUT_ROCK_NAME)!;
const rock7 = installed.find((c) => c.name === 'Loose rock 7 at the canyon mouth')!;
const say = (line: string): void => console.log(`R9 ${line}`);
const f3 = (v: number): string => v.toFixed(3);

/** The drawn rocks from the mesh on disk, at every height: for each centimetre square of the plan, the top of the rock over it. */
function drawnRockTops(): Map<number, { x: number; z: number; top: number }> {
  const b = readFileSync(resolve(__dirname, '../../../public/assets/camp/tomb_front_hero.glb'));
  const jsonLength = b.readUInt32LE(12);
  const json = JSON.parse(b.subarray(20, 20 + jsonLength).toString('utf-8'));
  const bin = 20 + jsonLength + 8;
  const read = (i: number): Float32Array | Uint16Array | Uint32Array => {
    const a = json.accessors[i];
    const view = json.bufferViews[a.bufferView];
    const size = a.type === 'VEC3' ? 3 : 1;
    const start = bin + (view.byteOffset ?? 0) + (a.byteOffset ?? 0);
    const copy = new Uint8Array(b.subarray(start, start + a.count * size * (a.componentType === 5123 ? 2 : 4))).buffer;
    return a.componentType === 5126 ? new Float32Array(copy) : a.componentType === 5125 ? new Uint32Array(copy) : new Uint16Array(copy);
  };
  const node = json.nodes.find((n: { name: string }) => n.name === 'front_loose_rocks_hero');
  expect(node.translation ?? node.rotation ?? node.scale ?? node.matrix).toBeUndefined();
  const prim = json.meshes[node.mesh].primitives[0];
  const p = read(prim.attributes.POSITION);
  const idx = read(prim.indices);
  const tops = new Map<number, { x: number; z: number; top: number }>();
  const N = 40;
  for (let t = 0; t < idx.length; t += 3) {
    const [a, c, d] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3];
    // only the rocks of the canyon mouth: the plan round rocks 5 to 8
    if (Math.min(p[a + 2], p[c + 2], p[d + 2]) > 12.6 || Math.max(p[a + 2], p[c + 2], p[d + 2]) < 9.8) continue;
    for (let i = 0; i <= N; i++) {
      for (let j = 0; j <= N - i; j++) {
        const wa = i / N;
        const wb = j / N;
        const wc = 1 - wa - wb;
        const x = p[a] * wa + p[c] * wb + p[d] * wc;
        const y = p[a + 1] * wa + p[c + 1] * wb + p[d + 1] * wc;
        const z = p[a + 2] * wa + p[c + 2] * wb + p[d + 2] * wc;
        const key = Math.round(x * 100) * 100000 + Math.round(z * 100);
        const had = tops.get(key);
        if (!had) tops.set(key, { x, z, top: y });
        else if (y > had.top) had.top = y;
      }
    }
  }
  return tops;
}
const tops = drawnRockTops();
const CELL = 0.25;
const cells = new Map<number, { x: number; z: number; top: number }[]>();
const cellKey = (i: number, j: number): number => i * 4096 + j;
for (const q of tops.values()) {
  const key = cellKey(Math.floor(q.x / CELL), Math.floor(q.z / CELL));
  const list = cells.get(key);
  if (list) list.push(q); else cells.set(key, [q]);
}
/** From a place on the plan to the nearest drawn rock, metres (exact up to 0.5 m), and the top of the rock there. */
function toRock(x: number, z: number): { far: number; top: number } {
  let least = 0.25;
  let top = FLOOR;
  const i0 = Math.floor(x / CELL);
  const j0 = Math.floor(z / CELL);
  for (let i = i0 - 2; i <= i0 + 2; i++) for (let j = j0 - 2; j <= j0 + 2; j++) {
    const list = cells.get(cellKey(i, j));
    if (!list) continue;
    for (const q of list) {
      const d = (q.x - x) * (q.x - x) + (q.z - z) * (q.z - z);
      if (d < least) { least = d; top = q.top; }
    }
  }
  return { far: Math.sqrt(least), top };
}
/** A thing lying at this place lies under drawn rock: rock is drawn over the place (samples lie up to 0.0104 m apart) and stands above where it lies. */
const underRock = (x: number, z: number): boolean => {
  const r = toRock(x, z);
  return r.far <= 0.011 && r.top > LIES_AT;
};

const inBox = (c: BoxCollider, x: number, z: number): boolean =>
  Math.abs(x - c.centre[0]) < c.size[0] / 2 && Math.abs(z - c.centre[2]) < c.size[2] / 2;
/** The corner round 8 cuts from rock 6: inside the box, beyond the cut line. */
const maxX6 = rock6.centre[0] + rock6.size[0] / 2;
const maxZ6 = rock6.centre[2] + rock6.size[2] / 2;
const inCut = (x: number, z: number): boolean => inBox(rock6, x, z) && x + z > maxX6 + maxZ6 - CUT_LEG_M;

function walkerAt(x: number, z: number, yaw: number, carry: ToolId = 'prybar'): WalkSimulation {
  const sim = new WalkSimulation(config.seed, TICK_HZ);
  Object.assign(sim.state.walker, { x, z, y: FLOOR, yaw });
  sim.state.areaId = '2';
  pickUpTool(sim.state.tools, carry, 'main');
  return sim;
}
const stands = (solids: readonly BoxCollider[], x: number, z: number): boolean => {
  const r = resolveHorizontalCollision(x, FLOOR, z, RADIUS, live.eyeHeightM, solids as BoxCollider[]);
  return Math.hypot(r.x - x, r.z - z) < 1e-9;
};

interface DeskDrop { stoodAt: Point; liesAt: Point; action: string; under: boolean; inSolid: boolean; wordsInRock: boolean; back: string; then: string }
/**
 * The desktop's walker: W held straight in from the camp side for `ticks`, the thing let go by the press, a wait until
 * its dropped words stand over it, W held on for a second, then the press that takes it back.
 */
function deskDrop(solids: readonly BoxCollider[], x: number, ticks: number, z0 = 12.6): DeskDrop {
  const sim = walkerAt(x, z0, 0);
  const w = sim.state.walker;
  const go = { forward: 1, right: 0, turn: 0, run: false };
  stepLiveTicks(sim, solids as BoxCollider[], live, go, ticks);
  const stoodAt: Point = [w.x, w.z];
  const action = dropHeldLive(sim, solids as BoxCollider[], live).action;
  const at = sim.state.tools.positions.prybar;
  const liesAt: Point = [at[0], at[2]];
  expect(at[1]).toBeCloseTo(LIES_AT, 9);
  stepLiveTicks(sim, solids as BoxCollider[], live, { forward: 0, right: 0, turn: 0, run: false }, Math.ceil(config.messages.dropSeconds * TICK_HZ) + 2);
  const words = sim.state.tools.activeMessages.find((m) => m.thing === 'prybar');
  expect(words?.kind).toBe('dropped_above');
  const over = toRock(words!.worldPosition[0], words!.worldPosition[2]);
  const wordsInRock = over.far <= 0.011 && over.top > words!.worldPosition[1];
  stepLiveTicks(sim, solids as BoxCollider[], live, go, TICK_HZ);
  const back = interactLive(sim, live).action;
  return {
    stoodAt, liesAt, action, back, wordsInRock,
    under: underRock(at[0], at[2]),
    inSolid: solids.some((c) => (c.category === 'obstacle' || c.category === 'wall') && c.centre[1] - c.size[1] / 2 < LIES_AT && inBox(c, at[0], at[2]) && !(solids === outlined && c === outlined.find((o) => o.name === CUT_ROCK_NAME) && inCut(at[0], at[2]))),
    then: sim.state.tools.inventory.prybar.location,
  };
}

interface HandDrop { action: string; where: string; afterWait: string; back: string }
/** A tracked hand lets the pry bar go at a place, waits past the time a thing out of reach takes to come back, then reaches for it. */
function handDrop(solids: readonly BoxCollider[], stand: Point, at: readonly [number, number, number]): HandDrop {
  const sim = walkerAt(stand[0], stand[1], 0);
  const r = dropHeldLive(sim, solids as BoxCollider[], live, { hand: 'main', at: [at[0], at[1], at[2]] });
  const where = sim.state.tools.inventory.prybar.location;
  stepLiveTicks(sim, solids as BoxCollider[], live, { forward: 0, right: 0, turn: 0, run: false }, RETURN_TICKS);
  const afterWait = sim.state.tools.inventory.prybar.location;
  let back = 'not tried';
  if (afterWait === 'ground') {
    const p = sim.state.tools.positions.prybar;
    back = interactLive(sim, live, { hand: 'main', at: [p[0], p[1] + 0.1, p[2]] }).action;
  }
  return { action: r.action, where, afterWait, back };
}
const cmRange = (from: number, to: number, step = 1): number[] => {
  const out: number[] = [];
  for (let i = Math.round(from * 100); i <= Math.round(to * 100); i += step) out.push(i / 100);
  return out;
};
/** A hand low enough to be beside the rock (rock 6's own middle height, 0.3 m over the sand), and a hand at the height things ride at (0.9 m), over the rock's top. */
const LOW = rock6.centre[1];
const HIGH = FLOOR + 0.9;

describe('canyon mouth, round 9: carrying, letting go and taking back at rock 6 with its cut corner', () => {
  it('keeps one collider for each solid of world/layout.json, and outlines rock 6 alone', () => {
    const solids = LAYOUT_AREAS.reduce((sum, area) => sum + area.solids.length, 0);
    expect(installed.length).toBe(solids);
    expect(outlined.length).toBe(solids);
    expect(outlined.map((c) => c.id)).toEqual(installed.map((c) => c.id));
    expect(outlined.filter((c) => c.footprint).map((c) => c.name)).toEqual([CUT_ROCK_NAME]);
    say(`colliders ${outlined.length} layout solids ${solids}`);
  });

  it('opens to the body only sand beside the cut: every opened place is within the body\'s radius of the cut corner, clear of drawn rock; none is closed', () => {
    let opened = 0;
    let closed = 0;
    let leastAir = 9;
    let farthest = 0;
    for (const x of cmRange(-1.05, 0.2)) for (const z of cmRange(10.4, 12.4)) {
      const was = stands(installed, x, z);
      const is = stands(outlined, x, z);
      if (was && !is) closed++;
      if (!was && is) {
        opened++;
        // the nearest place of the cut corner (a triangle): clamp into the box corner, then onto the cut's side of the line
        const cx = Math.min(x, maxX6);
        const cz = Math.min(z, maxZ6);
        const overLine = cx + cz - (maxX6 + maxZ6 - CUT_LEG_M);
        const [nx, nz] = overLine >= 0 ? [cx, cz] : [cx - overLine / 2, cz - overLine / 2];
        farthest = Math.max(farthest, Math.hypot(x - nx, z - nz));
        leastAir = Math.min(leastAir, toRock(x, z).far - RADIUS);
      }
    }
    say(`body places opened ${opened} closed ${closed}; least air to drawn rock ${leastAir.toFixed(4)} m; farthest from the cut corner ${farthest.toFixed(4)} m`);
    expect(closed).toBe(0);
    expect(opened).toBe(934);
    expect(farthest).toBeLessThan(RADIUS);
    expect(leastAir).toBeGreaterThan(0);
  });

  it('a hand low beside the rock: in the cut corner the box calls free sand "out of reach" and the outline lets the thing lie there and be taken back; the rest of the rock is unchanged', () => {
    const stand: Point = [-0.45, 11.85];
    expect(stands(installed, stand[0], stand[1]) && stands(outlined, stand[0], stand[1])).toBe(true);
    let cut = 0;
    let cutClearOfRock = 0;
    let leastToRock = 9;
    let farthestReach = 0;
    let touchesByOwnWidth = 0;
    let rest = 0;
    for (const x of cmRange(-1.38, -0.42, 2)) for (const z of cmRange(10.82, 11.58, 2)) {
      const old = handDrop(installed, stand, [x, LOW, z]);
      const now = handDrop(outlined, stand, [x, LOW, z]);
      // the installed box: anywhere inside it the thing is out of reach and comes back to the belt by itself
      expect(old).toEqual({ action: 'drop_unreachable', where: 'unreachable', afterWait: 'rides_at', back: 'not tried' });
      if (inCut(x, z) && x + z > maxX6 + maxZ6 - CUT_LEG_M + 1e-9) {
        cut++;
        expect(now).toEqual({ action: 'drop', where: 'ground', afterWait: 'ground', back: 'pickup' });
        const r = toRock(x, z);
        if (!underRock(x, z)) cutClearOfRock++;
        leastToRock = Math.min(leastToRock, r.far);
        if (r.far < DROPPED_THING_REACH.prybar.side) touchesByOwnWidth++;
        farthestReach = Math.max(farthestReach, Math.hypot(x - stand[0], z - stand[1]));
      } else if (x + z < maxX6 + maxZ6 - CUT_LEG_M - 1e-9) {
        rest++;
        expect(now).toEqual(old);
      }
    }
    say(`low hand, cut corner: ${cut} places 2 cm apart; box: all out of reach, back on the belt after ${config.messages.returnSeconds} s; outline: all lie on the sand and are taken back by the hand`);
    say(`low hand, cut corner: ${cutClearOfRock} of ${cut} not under drawn rock; nearest drawn rock ${leastToRock.toFixed(4)} m; ${touchesByOwnWidth} lie nearer than the pry bar's own half width ${DROPPED_THING_REACH.prybar.side} m; farthest from the body's middle ${farthestReach.toFixed(3)} m`);
    say(`low hand, rest of rock 6: ${rest} places, box and outline the same (out of reach, back on the belt)`);
    expect(cut).toBeGreaterThan(100);
    expect(cutClearOfRock).toBe(cut);
    expect(rest).toBeGreaterThan(1000);
  });

  it('a hand at riding height over the rock, and the desktop press: box and outline give the same result, place for place', () => {
    const stand: Point = [-0.45, 11.85];
    let high = 0;
    let highGround = 0;
    let highUnder = 0;
    for (const x of cmRange(-1.38, -0.42, 4)) for (const z of cmRange(10.82, 11.58, 4)) {
      const old = handDrop(installed, stand, [x, HIGH, z]);
      const now = handDrop(outlined, stand, [x, HIGH, z]);
      expect(now).toEqual(old);
      high++;
      if (old.where === 'ground') highGround++;
      if (old.where === 'ground' && underRock(x, z)) highUnder++;
    }
    say(`hand over the rock's top: ${high} places, box and outline the same; ${highGround} let the thing fall to the floor (the others are in the canyon's bank: out of reach, back on the belt); ${highUnder} of them leave it lying under drawn rock (as installed)`);
    // the desktop press from one standing place both allow, facing 16 ways
    // Round 11 reconciles this with its let-go (reports/camp/canyon-rock-r11-desk-landing-in-let-go.patch, unapplied).
    // As installed the bar lies 0.75 m ahead whatever is there, so box and outline must agree place for place: that
    // is still required here. With round 11's let-go on the tree the bar stops short of the first solid on its way,
    // so where the outline has cut rock 6's corner away it may lie further on than under the box. Then, and only
    // then, a difference is allowed, and it has to be that one: the same line, the outline's bar further ahead, the
    // box's rock 6 in the bar's way between the two places and nothing in its way under the outline.
    // Which let-go is on the tree is read from the let-go itself: facing the canyon's left bank from beside it, the
    // installed rule leaves the bar inside the bank.
    const probe = walkerAt(-0.95, 12.3, Math.PI / 2);
    dropHeldLive(probe, installed as BoxCollider[], live);
    const nearSide = probe.state.tools.positions.prybar[0] > -1.5;
    const bar = DROPPED_THING_REACH.prybar;
    const barTouches = (solids: readonly BoxCollider[], x: number, z: number, clearM: number): string[] =>
      resolveHorizontalCollision(x, LIES_AT - 0.15, z, bar.side + clearM, bar.up + 0.15, solids as BoxCollider[]).collidedWith;
    let same = 0;
    let further = 0;
    let under = 0;
    let underOutline = 0;
    for (let k = 0; k < 16; k++) {
      const yaw = (k * Math.PI) / 8;
      const res = [installed, outlined].map((solids) => {
        const sim = walkerAt(stand[0], stand[1], yaw);
        const action = dropHeldLive(sim, solids as BoxCollider[], live).action;
        const p = sim.state.tools.positions.prybar;
        return { action, x: p[0], z: p[2], back: interactLive(sim, live).action };
      });
      expect(res[0].back).toBe('pickup');
      expect(res[1].back).toBe('pickup');
      expect(res[1].action).toBe(res[0].action);
      if (!nearSide || (res[1].x === res[0].x && res[1].z === res[0].z)) {
        expect(res[1]).toEqual(res[0]);
        same++;
      } else {
        const ahead = res.map((r) => (stand[0] - r.x) * Math.sin(yaw) + (stand[1] - r.z) * Math.cos(yaw));
        for (const [i, r] of res.entries()) expect(Math.hypot(r.x - (stand[0] - Math.sin(yaw) * ahead[i]), r.z - (stand[1] - Math.cos(yaw) * ahead[i]))).toBeLessThan(1e-9);
        expect(ahead[1]).toBeGreaterThan(ahead[0]);
        let boxInTheWay = false;
        for (let d = ahead[0] + 0.01; d <= ahead[1] + 1e-9; d += 0.01) {
          const [x, z] = [stand[0] - Math.sin(yaw) * d, stand[1] - Math.cos(yaw) * d];
          if (barTouches(installed, x, z, DESK_LANDING_CLEAR_M).includes(CUT_ROCK_NAME)) boxInTheWay = true;
          expect(barTouches(outlined, x, z, 0)).toEqual([]);
        }
        expect(boxInTheWay).toBe(true);
        further++;
      }
      if (underRock(res[0].x, res[0].z)) under++;
      if (underRock(res[1].x, res[1].z)) underOutline++;
    }
    expect(same + further).toBe(16);
    if (!nearSide) expect(further).toBe(0);
    say(`desktop press from (${stand[0]}, ${stand[1]}) facing 16 ways: ${same} the same under box and outline; ${under} land under drawn rock; all taken back by one press`);
    say(`  the let-go on the tree: ${nearSide ? 'round 11 (stops short of the first solid)' : 'installed (0.75 m ahead whatever is there)'}; ${further} of 16 lie further on under the outline, each with the box's cut-away corner in the bar's way; under drawn rock: box ${under}, outline ${underOutline}`);
  });

  it('the desktop walker with W held from the camp side: where the thing lands when let go on the way, box against outline', () => {
    const starts = cmRange(-0.84, -0.4, 4);
    const whens = [30, 45, 60, 75, 90, 120];
    const tally = { old: { under: 0, inSolid: 0, words: 0, back: 0 }, now: { under: 0, inSolid: 0, words: 0, back: 0 } };
    let cases = 0;
    let worse = 0;
    let better = 0;
    const worseList: string[] = [];
    for (const x of starts) for (const ticks of whens) {
      const old = deskDrop(installed, x, ticks);
      const now = deskDrop(outlined, x, ticks);
      cases++;
      for (const [t, d] of [[tally.old, old], [tally.now, now]] as const) {
        if (d.under) t.under++;
        if (d.inSolid) t.inSolid++;
        if (d.wordsInRock) t.words++;
        if (d.back === 'pickup' && d.then === 'main_hand') t.back++;
      }
      if (now.under && !old.under) { worse++; worseList.push(`start ${x} after ${ticks} ticks stood (${f3(now.stoodAt[0])}, ${f3(now.stoodAt[1])}) lies (${f3(now.liesAt[0])}, ${f3(now.liesAt[1])})`); }
      if (old.under && !now.under) better++;
    }
    say(`W held, starts ${starts[0]}..${starts[starts.length - 1]} every 4 cm, let go after ${whens.join('/')} ticks: ${cases} cases`);
    say(`  box: lands under drawn rock ${tally.old.under}, inside a solid ${tally.old.inSolid}, its dropped words stand inside drawn rock ${tally.old.words}, taken back by one press ${tally.old.back}`);
    say(`  outline: lands under drawn rock ${tally.now.under}, inside a solid ${tally.now.inSolid}, its dropped words stand inside drawn rock ${tally.now.words}, taken back by one press ${tally.now.back}`);
    say(`  under drawn rock with the box and on open sand with the outline: ${better}; the other way round: ${worse}${worseList.length ? ` (${worseList.slice(0, 4).join('; ')})` : ''}`);
    const one = { old: deskDrop(installed, -0.6, 60), now: deskDrop(outlined, -0.6, 60) };
    say(`  one case, start -0.60, let go after 60 ticks: box stood (${f3(one.old.stoodAt[0])}, ${f3(one.old.stoodAt[1])}) lies (${f3(one.old.liesAt[0])}, ${f3(one.old.liesAt[1])}) under rock ${one.old.under}; outline stood (${f3(one.now.stoodAt[0])}, ${f3(one.now.stoodAt[1])}) lies (${f3(one.now.liesAt[0])}, ${f3(one.now.liesAt[1])}) under rock ${one.now.under}`);
    expect(tally.old.back).toBe(cases);
    expect(tally.now.back).toBe(cases);
    expect(tally.now.under).toBeLessThanOrEqual(tally.old.under);
  });

  it('from the opened places, facing 16 ways, the desktop press: where the thing lands, and that one press takes it back', () => {
    let places = 0;
    let lets = 0;
    let under = 0;
    let underNew = 0;
    let back = 0;
    const newList: string[] = [];
    // could the box's walker let a thing go to this same place? Is there a place 0.75 m from it, in the canyon's slot, where the box lets him stand?
    const boxReaches = (lx: number, lz: number): boolean => {
      for (let k = 0; k < 3600; k++) {
        const yaw = (k * Math.PI) / 1800;
        const sx = lx + Math.sin(yaw) * 0.75;
        const sz = lz + Math.cos(yaw) * 0.75;
        if (Math.abs(sx) <= 1.05 && sz >= 9.6 && sz <= 13.2 && stands(installed, sx, sz)) return true;
      }
      return false;
    };
    for (const x of cmRange(-1.05, 0.2, 2)) for (const z of cmRange(10.4, 12.4, 2)) {
      if (stands(installed, x, z) || !stands(outlined, x, z)) continue;
      places++;
      for (let k = 0; k < 16; k++) {
        const sim = walkerAt(x, z, (k * Math.PI) / 8);
        expect(dropHeldLive(sim, outlined as BoxCollider[], live).action).toBe('drop');
        const p = sim.state.tools.positions.prybar;
        lets++;
        if (underRock(p[0], p[2])) {
          under++;
          if (!boxReaches(p[0], p[2])) { underNew++; newList.push(`stood (${f3(x)}, ${f3(z)}) facing ${k * 22.5} deg lies (${f3(p[0])}, ${f3(p[2])}) top of rock there ${f3(toRock(p[0], p[2]).top)}`); }
        }
        if (interactLive(sim, live).action === 'pickup') back++;
      }
    }
    say(`opened places (2 cm apart) ${places}, let-gos ${lets}: land under drawn rock ${under}, of them at a place where the box's walker could not let a thing go ${underNew}; taken back by one press ${back}`);
    for (const line of newList) say(`  ${line}`);
    expect(back).toBe(lets);
  });

  it('what the desktop press newly reaches that is not open sand: a pocket in the middle of rock 6, measured; a thing let go there is still taken back by one press', () => {
    // where each list lets the body stand, to the centimetre, in the canyon's slot
    const X0 = -105;
    const Z0 = 960;
    const W = 211;
    const H = 361;
    const grid = (solids: readonly BoxCollider[]): Uint8Array => {
      const g = new Uint8Array(W * H);
      for (let i = 0; i < W; i++) for (let j = 0; j < H; j++) g[i * H + j] = stands(solids, (X0 + i) / 100, (Z0 + j) / 100) ? 1 : 0;
      return g;
    };
    const [was, is] = [grid(installed), grid(outlined)];
    const reached = (g: Uint8Array, lx: number, lz: number): boolean => {
      for (let k = 0; k < 1440; k++) {
        const yaw = (k * Math.PI) / 720;
        const i = Math.round((lx + Math.sin(yaw) * 0.75) * 100) - X0;
        const j = Math.round((lz + Math.cos(yaw) * 0.75) * 100) - Z0;
        if (i >= 0 && i < W && j >= 0 && j < H && g[i * H + j]) return true;
      }
      return false;
    };
    let newly = 0;
    let newlyUnder = 0;
    let newlyOpen = 0;
    let lost = 0;
    let box = [9, -9, 99, -99];
    for (const x of cmRange(-1.6, 0.6)) for (const z of cmRange(10.2, 12.2)) {
      const a = reached(was, x, z);
      const b = reached(is, x, z);
      if (a && !b) lost++;
      if (!a && b) {
        newly++;
        if (underRock(x, z)) {
          newlyUnder++;
          box = [Math.min(box[0], x), Math.max(box[1], x), Math.min(box[2], z), Math.max(box[3], z)];
        } else newlyOpen++;
      }
    }
    say(`desktop let-go places (1 cm net) reached with the outline and not with the box: ${newly}; under drawn rock ${newlyUnder} (x ${box[0]}..${box[1]}, z ${box[2]}..${box[3]}), not under drawn rock ${newlyOpen}; reached with the box and not with the outline: ${lost}`);
    // one let-go into the pocket, by the ordinary press
    const sim = walkerAt(-0.53, 11.68, Math.PI / 4);
    expect(stands(outlined, -0.53, 11.68) && !stands(installed, -0.53, 11.68)).toBe(true);
    expect(dropHeldLive(sim, outlined as BoxCollider[], live).action).toBe('drop');
    const p = sim.state.tools.positions.prybar;
    stepLiveTicks(sim, outlined as BoxCollider[], live, { forward: 0, right: 0, turn: 0, run: false }, Math.ceil(config.messages.dropSeconds * TICK_HZ) + 2);
    const words = sim.state.tools.activeMessages.find((m) => m.thing === 'prybar')!;
    const over = toRock(words.worldPosition[0], words.worldPosition[2]);
    const back = interactLive(sim, live).action;
    say(`  one let-go into it: stood (-0.530, 11.680) facing 45 deg, lies (${f3(p[0])}, ${f3(p[2])}) at height ${f3(p[1])}, drawn rock's top there ${f3(toRock(p[0], p[2]).top)}; its words "${words.text}" stand at height ${f3(words.worldPosition[1])}, rock's top under them ${f3(over.top)}; the press from where he stands: ${back}, then ${sim.state.tools.inventory.prybar.location}`);
    expect(lost).toBe(0);
    expect(back).toBe('pickup');
  });

  it('the control, rock 7 across the route: the same walk, let-go and hand, the same under box and outline', () => {
    const maxZ7 = rock7.centre[2] + rock7.size[2] / 2;
    const minX7 = rock7.centre[0] - rock7.size[0] / 2;
    let desk = 0;
    let deskUnder = 0;
    let deskBehind = 0;
    for (const x of cmRange(0.65, 0.85, 4)) for (const ticks of [30, 45, 60, 75, 90, 120]) {
      const old = deskDrop(installed, x, ticks);
      const now = deskDrop(outlined, x, ticks);
      expect(now).toEqual(old);
      expect(old.back).toBe('pickup');
      desk++;
      if (old.under) deskUnder++;
      if (!old.under && old.liesAt[1] < rock7.centre[2] - rock7.size[2] / 2) deskBehind++;
    }
    const stand: Point = [0.4, 11.25];
    expect(stands(installed, stand[0], stand[1]) && stands(outlined, stand[0], stand[1])).toBe(true);
    let hand = 0;
    for (const x of cmRange(minX7 + 0.02, minX7 + CUT_LEG_M, 2)) for (const z of cmRange(maxZ7 - CUT_LEG_M, maxZ7 - 0.02, 2)) {
      if ((x - minX7) + (maxZ7 - z) >= CUT_LEG_M) continue; // the like corner of rock 7, toward the route and the camp
      const old = handDrop(installed, stand, [x, rock7.centre[1], z]);
      const now = handDrop(outlined, stand, [x, rock7.centre[1], z]);
      expect(now).toEqual(old);
      expect(old).toEqual({ action: 'drop_unreachable', where: 'unreachable', afterWait: 'rides_at', back: 'not tried' });
      hand++;
    }
    say(`control rock 7: W held ${desk} cases the same under box and outline (under drawn rock ${deskUnder}, on the sand beyond the rock ${deskBehind}, all taken back by one press); low hand in its like corner ${hand} places the same (out of reach, back on the belt)`);
  });
});
