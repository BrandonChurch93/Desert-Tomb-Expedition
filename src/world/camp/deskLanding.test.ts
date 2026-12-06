// Canyon rounds 10 and 11 (a candidate; nothing in the live page calls it). The desktop's let-go puts a thing 0.75 m
// ahead of the walker whatever is there or on the way: a pry bar let go facing a rock lies inside the rock, and one let
// go against a small rock or the shut tomb door lies on the far side. The candidate (src/world/camp/deskLanding.ts)
// sends the bar out along the same line and stops it short of the first solid it would touch, counted with its own
// bounds (half width 0.13 m, height 0.28 m) and a 0.06 m clearance from the loose rocks; with nothing in its way it lies 0.75 m ahead to
// the last bit, as installed. Measured here with the installed boxes and with round 8's outline of rock 6: open sand,
// the pocket in rock 6 that round 9 found, a wall and a neighbouring rock, both ways past rock 7, the shut and the open
// tomb door, a walker who turns at the corner, and taking the bar back. Places come from world/layout.json and from
// the drawn rocks on disk.
// R11_WIRED=1: the unapplied patch to src/walk/live-step.ts is applied to the tree for the run, and the let-go is the
// live one. Without it the let-go is made here from the candidate and the installed dropTool.
import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import config from '../../../config/showcase.json';
import { buildLayoutColliders, floorHeightAt, LAYOUT_AREAS, resolveHorizontalCollision, type BoxCollider } from '../../scenes/colliders';
import { WalkSimulation } from '../../walk/simulation';
import { dropHeldLive, interactLive, liveNumbers, stepLiveTicks } from '../../walk/live-step';
import { DROPPED_THING_REACH, dropTool, pickUpTool, stepToolSystem } from '../../hands/tools';
import { CUT_ROCK_NAME } from './rockContact';
import { clipRockFootprint, type FootprintCollider } from './rockFootprint';
import { DESK_LANDING_CLEAR_M, DESK_LET_GO_AHEAD_M, deskLanding, thingLiesFree } from './deskLanding';

vi.mock('../../scenes/colliders', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../scenes/colliders')>();
  const { resolveWithFootprints: withFootprints } = await import('./rockFootprint');
  return {
    ...actual,
    // the outline is answered here, as in rounds 8 and 9; the resolver itself is not changed
    resolveHorizontalCollision: (x: number, y: number, z: number, r: number, h: number, colliders: readonly BoxCollider[]) =>
      withFootprints(actual.resolveHorizontalCollision, x, y, z, r, h, colliders),
  };
});

type Point = readonly [number, number];
const WIRED = process.env.R11_WIRED === '1';
const CLEAR = DESK_LANDING_CLEAR_M;
const live = liveNumbers(config);
const RADIUS = live.bodyWidthM / 2;
const FLOOR = -1.2;
const LIES_AT = FLOOR + 0.08;
const TICK_HZ = config.clock.tickHz;
const BAR = DROPPED_THING_REACH.prybar;
const installed = buildLayoutColliders();
const outlined: FootprintCollider[] = clipRockFootprint(installed);
const say = (line: string): void => console.log(`R11 ${line}`);
const f3 = (v: number): string => v.toFixed(3);
const STILL = { forward: 0, right: 0, turn: 0, run: false };
const GO = { forward: 1, right: 0, turn: 0, run: false };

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
  return r.far <= 0.011 && r.top > floorHeightAt(x, z) + 0.08;
};


/** The loose rocks 1 to 8 of the canyon mouth as plan shapes, from the list itself: the box, or the outline where one is carried. */
function rockShapes(solids: readonly FootprintCollider[]): { name: string; shape: Point[] }[] {
  return solids
    .filter((c) => /^Loose rock \d+ at the canyon mouth$/.test(c.name))
    .map((c) => {
      const [hx, hz] = [c.size[0] / 2, c.size[2] / 2];
      const box: Point[] = [[c.centre[0] - hx, c.centre[2] - hz], [c.centre[0] + hx, c.centre[2] - hz], [c.centre[0] + hx, c.centre[2] + hz], [c.centre[0] - hx, c.centre[2] + hz]];
      return { name: c.name, shape: c.footprint ? c.footprint.map((q) => [q[0], q[1]] as Point) : box };
    });
}
/** From a place to a convex plan shape, by this file's own arithmetic (not the resolver's): 0 inside. */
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
const shapes = { box: rockShapes(installed), outline: rockShapes(outlined) };
const toRocks = (which: 'box' | 'outline', x: number, z: number): number => Math.min(...shapes[which].map((r) => toShape(x, z, r.shape)));
const lists = [['box', installed], ['outline', outlined]] as const;

function walkerAt(x: number, z: number, yaw: number): WalkSimulation {
  const sim = new WalkSimulation(config.seed, TICK_HZ);
  Object.assign(sim.state.walker, { x, z, y: FLOOR, yaw });
  sim.state.areaId = '2';
  pickUpTool(sim.state.tools, 'prybar', 'main');
  return sim;
}
/**
 * The body can stand here: no solid touches it. (Not "the resolver leaves it where it is": at the very middle of rock 5
 * the single pass puts the body out of rock 5 and rock 6 puts it back, to the same place.)
 */
const stands = (solids: readonly BoxCollider[], x: number, z: number): boolean =>
  resolveHorizontalCollision(x, floorHeightAt(x, z), z, RADIUS, live.eyeHeightM, solids as BoxCollider[]).collidedWith.length === 0;
/** The installed place: 0.75 m ahead, whatever is there (src/walk/live-step.ts). */
const installedPlace = (x: number, z: number, yaw: number): Point => [x - Math.sin(yaw) * 0.75, z - Math.cos(yaw) * 0.75];
/** The desktop's let-go with the candidate: the live one when the patch is applied, else made here from the candidate and dropTool. */
function letGo(sim: WalkSimulation, solids: readonly BoxCollider[]): { at: Point; aheadM: number; moved: boolean } {
  const w = sim.state.walker;
  const l = deskLanding(w.x, w.z, w.yaw, 'prybar', solids);
  if (WIRED) {
    expect(dropHeldLive(sim, solids as BoxCollider[], live).action).toBe('drop');
  } else {
    dropTool(sim.state.tools, 'prybar', [l.x, floorHeightAt(l.x, l.z) + 0.08, l.z]);
    stepToolSystem(sim.state.tools, 0, [w.x, w.y, w.z], live.eyeHeightM, true);
  }
  const p = sim.state.tools.positions.prybar;
  expect(sim.state.tools.inventory.prybar.location).toBe('ground');
  expect([p[0], p[1], p[2]]).toEqual([l.x, floorHeightAt(l.x, l.z) + 0.08, l.z]);
  return { at: [p[0], p[2]], aheadM: l.aheadM, moved: l.moved };
}
/** Round 10's rule, kept here to count what round 11 changes: the installed place when the bar is free there; else the furthest free place on the line, starting from him. No clearance. */
function round10Landing(x: number, z: number, yaw: number, solids: readonly BoxCollider[]): { x: number; z: number; aheadM: number; moved: boolean } {
  const [ix, iz] = installedPlace(x, z, yaw);
  if (thingLiesFree(ix, iz, 'prybar', solids)) return { x: ix, z: iz, aheadM: 0.75, moved: false };
  let ahead = 0;
  for (let i = 1; i < 75; i++) {
    if (!thingLiesFree(x - Math.sin(yaw) * i * 0.01, z - Math.cos(yaw) * i * 0.01, 'prybar', solids)) break;
    ahead = i * 0.01;
  }
  return { x: x - Math.sin(yaw) * ahead, z: z - Math.cos(yaw) * ahead, aheadM: ahead, moved: true };
}
/** The nearest that the straight way from a place to another comes to a plan shape, sampled every 5 mm, by this file's own arithmetic. */
function wayToShape(from: Point, to: Point, shape: readonly Point[]): number {
  const far = Math.hypot(to[0] - from[0], to[1] - from[1]);
  let least = Infinity;
  const n = Math.max(1, Math.ceil(far / 0.005));
  for (let i = 0; i <= n; i++) least = Math.min(least, toShape(from[0] + ((to[0] - from[0]) * i) / n, from[1] + ((to[1] - from[1]) * i) / n, shape));
  return least;
}
const cmRange = (from: number, to: number, step = 1): number[] => {
  const out: number[] = [];
  for (let i = Math.round(from * 100); i <= Math.round(to * 100); i += step) out.push(i / 100);
  return out;
};


interface Let { x: number; z: number; yaw: number; now: ReturnType<typeof deskLanding>; r10: ReturnType<typeof round10Landing> }
/** Every let-go of the net at the canyon mouth, worked out once for each list: standing places 10 cm apart, 16 facings. */
const nets = new Map<string, Let[]>();
function net(name: 'box' | 'outline', list: readonly BoxCollider[]): Let[] {
  const had = nets.get(name);
  if (had) return had;
  const out: Let[] = [];
  for (const x of cmRange(-1.05, 1.05, 10)) for (const z of cmRange(9.6, 13.0, 10)) {
    if (!stands(list, x, z)) continue;
    for (let k = 0; k < 16; k++) {
      const yaw = (k * Math.PI) / 8;
      out.push({ x, z, yaw, now: deskLanding(x, z, yaw, 'prybar', list), r10: round10Landing(x, z, yaw, list) });
    }
  }
  nets.set(name, out);
  return out;
}
const rock7 = shapes.box.find((r) => r.name === 'Loose rock 7 at the canyon mouth')!;

describe('canyon mouth, rounds 10 and 11: the desktop let-go stops the bar short of the first solid on its way', () => {
  it('adds no collider and changes none: the lists keep their length, ids and numbers', () => {
    const solids = LAYOUT_AREAS.reduce((sum, area) => sum + area.solids.length, 0);
    const before = [JSON.stringify(installed), JSON.stringify(outlined)];
    for (let k = 0; k < 64; k++) for (const [, list] of lists) deskLanding(-0.53, 11.68, (k * Math.PI) / 32, 'prybar', list);
    expect([JSON.stringify(installed), JSON.stringify(outlined)]).toEqual(before);
    expect(installed.length).toBe(solids);
    expect(outlined.length).toBe(solids);
    say(`colliders ${installed.length} / ${outlined.length}, layout solids ${solids}; wired ${WIRED}`);
  });

  it('the drawn rocks of the canyon mouth stand out past their solids by less than the clearance', () => {
    for (const name of ['box', 'outline'] as const) {
      let most = 0;
      let at: Point = [0, 0];
      for (const q of tops.values()) {
        if (q.top <= floorHeightAt(q.x, q.z) + 0.08) continue; // nothing drawn there at the height where a thing lies
        const d = toRocks(name, q.x, q.z);
        if (d > most) { most = d; at = [q.x, q.z]; }
      }
      expect(shapes[name].length).toBe(8);
      say(`drawn rock past its solid (loose rocks 1 to 8), ${name}: at most ${most.toFixed(4)} m, at (${f3(at[0])}, ${f3(at[1])}); clearance ${CLEAR} m; the bar's half width ${BAR.side} m, height ${BAR.up} m`);
      expect(most).toBeLessThan(CLEAR);
    }
  });

  it('an unobstructed let-go lies 0.75 m ahead, to the last bit, as installed; a moved one had a solid on its way or at its place', () => {
    for (const [name, list] of lists) {
      const all = net(name, list);
      let same = 0;
      let moved = 0;
      let through = 0;
      let byClearance = 0;
      let mostShortened = 0;
      let nearerThanR10 = 0;
      for (const l of all) {
        const [ix, iz] = installedPlace(l.x, l.z, l.yaw);
        if (!l.now.moved) {
          same++;
          expect(l.now.x).toBe(ix);
          expect(l.now.z).toBe(iz);
          expect(l.now.aheadM).toBe(0.75);
          expect(l.r10.moved).toBe(false);
          continue;
        }
        moved++;
        expect(l.now.aheadM).toBeLessThan(DESK_LET_GO_AHEAD_M);
        expect(l.now.aheadM).toBeLessThanOrEqual(l.r10.aheadM + 1e-9);
        expect(thingLiesFree(l.now.x, l.now.z, 'prybar', list) || l.now.aheadM === 0).toBe(true);
        if (l.r10.moved) { if (l.now.aheadM < l.r10.aheadM - 1e-9) nearerThanR10++; continue; }
        // round 10 left this one 0.75 m ahead. Either the bar, at its own width, touches a solid on the way (thrown through), or only the clearance stops it.
        let touches = false;
        for (let i = 1; i < 75 && !touches; i++) touches = !thingLiesFree(l.x - Math.sin(l.yaw) * i * 0.01, l.z - Math.cos(l.yaw) * i * 0.01, 'prybar', list);
        if (touches) through++;
        else { byClearance++; mostShortened = Math.max(mostShortened, 0.75 - l.now.aheadM); }
      }
      // the lane's middle, clear of every rock by more than the let-go: nothing moves at all
      let lane = 0;
      for (const x of cmRange(0.0, 0.2, 5)) for (const z of cmRange(12.3, 12.6, 5)) for (let k = 0; k < 32; k++) {
        const yaw = (k * Math.PI) / 16;
        const ip = installedPlace(x, z, yaw);
        if (shapes.box.some((r) => toShape(x, z, r.shape) < 0.75 + BAR.side + CLEAR + 0.02 && wayToShape([x, z], ip, r.shape) <= BAR.side + CLEAR + 0.01) || Math.abs(ip[0]) > 0.85) continue;
        const sim = walkerAt(x, z, yaw);
        const got = letGo(sim, list);
        expect(got.moved).toBe(false);
        expect(got.at).toEqual(ip);
        lane++;
      }
      say(`open sand, ${name}: ${all.length} let-gos (standing places 10 cm apart, 16 facings): ${same} lie 0.75 m ahead exactly as installed; ${moved} moved. Against round 10: ${through} more stopped that went through a solid to free sand; ${byClearance} more stopped by the clearance from a loose rock alone, shortened by at most ${f3(mostShortened)} m; ${nearerThanR10} that round 10 moved lie nearer him; ${lane} let-gos in the lane's middle all as installed`);
      expect(lane).toBeGreaterThan(300);
    }
  });

  it('nowhere at the canyon mouth does the bar lie under drawn rock, cross drawn rock with its edge, or come within the clearance of a rock\'s solid', () => {
    // round 9's one case: the pocket in rock 6
    for (const [name, list] of lists) {
      if (name === 'box') { expect(stands(list, -0.53, 11.68)).toBe(false); continue; }
      const sim = walkerAt(-0.53, 11.68, Math.PI / 4);
      const [ix, iz] = installedPlace(-0.53, 11.68, Math.PI / 4);
      expect(underRock(ix, iz)).toBe(true);
      const got = letGo(sim, list);
      const far = toRock(got.at[0], got.at[1]).far;
      say(`pocket, ${name}: stood (-0.530, 11.680) facing 45 deg; installed place (${f3(ix)}, ${f3(iz)}) under drawn rock; candidate lies (${f3(got.at[0])}, ${f3(got.at[1])}), ${f3(got.aheadM)} m ahead; middle to drawn rock ${f3(far)} m, edge of the bar to drawn rock ${f3(far - BAR.side)} m; press: ${interactLive(sim, live).action}`);
      expect(far).toBeGreaterThan(BAR.side);
    }
    for (const [name, list] of lists) {
      const all = net(name, list).filter((l) => l.z >= 9.9 && l.z <= 12.6);
      let wasUnder = 0;
      let wasCross = 0;
      let r10Cross = 0;
      let r10Worst = 9;
      let nowUnder = 0;
      let nowCross = 0;
      let leastEdge = 9;
      let leastToShape = 9;
      let leastAhead = 9;
      let under10cm = 0;
      let moved = 0;
      for (const l of all) {
        const [ix, iz] = installedPlace(l.x, l.z, l.yaw);
        if (underRock(ix, iz)) wasUnder++;
        if (toRock(ix, iz).far < BAR.side) wasCross++;
        const r10Edge = toRock(l.r10.x, l.r10.z).far - BAR.side;
        if (r10Edge < 0) r10Cross++;
        r10Worst = Math.min(r10Worst, r10Edge);
        if (underRock(l.now.x, l.now.z)) nowUnder++;
        const edge = toRock(l.now.x, l.now.z).far - BAR.side;
        if (edge < 0) nowCross++;
        leastEdge = Math.min(leastEdge, edge);
        // by this file's own arithmetic: the bar's edge to every loose rock's solid
        leastToShape = Math.min(leastToShape, toRocks(name, l.now.x, l.now.z) - BAR.side);
        if (l.now.moved) { moved++; leastAhead = Math.min(leastAhead, l.now.aheadM); if (l.now.aheadM < 0.1) under10cm++; }
      }
      say(`canyon mouth, ${name}: ${all.length} let-gos. Installed rule: bar's middle under drawn rock ${wasUnder}, bar's edge crossing drawn rock ${wasCross}. Round 10: edge crossing ${r10Cross}, worst ${r10Worst.toFixed(4)} m. Round 11: middle under drawn rock ${nowUnder}; edge crossing ${nowCross}, least gap from the bar's edge to drawn rock ${leastEdge.toFixed(4)} m, to a rock's solid ${leastToShape.toFixed(4)} m; moved ${moved}, least distance ahead ${f3(leastAhead)} m, nearer than 0.10 m ahead ${under10cm}`);
      expect(nowUnder).toBe(0);
      expect(nowCross).toBe(0);
      expect(leastToShape).toBeGreaterThan(CLEAR - 1e-6);
    }
    // the court before the tomb, round loose rocks 1 to 4 (the same area 2)
    let lets = 0;
    let wasUnder = 0;
    let wasCross = 0;
    let nowUnder = 0;
    let nowCross = 0;
    let moved = 0;
    let leastEdge = 9;
    for (const x of cmRange(-3.4, 3.6, 20)) for (const z of cmRange(6.6, 9.8, 20)) {
      if (!stands(installed, x, z)) continue;
      for (let k = 0; k < 16; k++) {
        const yaw = (k * Math.PI) / 8;
        const [ix, iz] = installedPlace(x, z, yaw);
        const l = deskLanding(x, z, yaw, 'prybar', installed);
        lets++;
        if (underRock(ix, iz)) wasUnder++;
        if (toRock(ix, iz).far < BAR.side) wasCross++;
        if (underRock(l.x, l.z)) nowUnder++;
        const edge = toRock(l.x, l.z).far - BAR.side;
        if (edge < 0) nowCross++;
        leastEdge = Math.min(leastEdge, edge);
        if (l.moved) moved++;
      }
    }
    say(`court, loose rocks 1 to 4, box: ${lets} let-gos (standing places 20 cm apart, 16 facings). Installed rule: bar's middle under drawn rock ${wasUnder}, bar's edge crossing drawn rock ${wasCross}. Round 11: middle under drawn rock ${nowUnder}; edge crossing ${nowCross}, least gap from the bar's edge to drawn rock ${leastEdge.toFixed(4)} m; moved ${moved}`);
    expect(lets).toBeGreaterThan(2000);
    expect(nowUnder).toBe(0);
    expect(nowCross).toBe(0);
  });

  it('round 9\'s walks with W held: the bar never lies under drawn rock, and one press takes it back', () => {
    for (const [name, list] of lists) {
      let cases = 0;
      let under = 0;
      let back = 0;
      let moved = 0;
      const ahead: number[] = [];
      for (const x of cmRange(-0.84, -0.4, 4)) for (const ticks of [30, 45, 60, 75, 90, 120]) {
        const sim = walkerAt(x, 12.6, 0);
        stepLiveTicks(sim, list as BoxCollider[], live, GO, ticks);
        const got = letGo(sim, list);
        cases++;
        if (underRock(got.at[0], got.at[1])) under++;
        if (got.moved) { moved++; ahead.push(got.aheadM); }
        stepLiveTicks(sim, list as BoxCollider[], live, GO, TICK_HZ);
        if (interactLive(sim, live).action === 'pickup' && sim.state.tools.inventory.prybar.location === 'main_hand') back++;
      }
      say(`W held, ${name}: ${cases} cases; under drawn rock ${under}; moved ${moved}${ahead.length ? `, lying ${f3(Math.min(...ahead))}..${f3(Math.max(...ahead))} m ahead` : ''}; taken back by one press ${back}`);
      expect(under).toBe(0);
      expect(back).toBe(cases);
    }
  });

  it('a wall and a neighbouring rock: the bar stops short of the first solid on its way', () => {
    for (const [name, list] of lists) {
      // the canyon's left bank, faced square on from beside it
      const wall = walkerAt(-0.95, 12.3, Math.PI / 2);
      expect(stands(list, -0.95, 12.3)).toBe(true);
      const [wx, wz] = installedPlace(-0.95, 12.3, Math.PI / 2);
      const inWall = resolveHorizontalCollision(wx, LIES_AT - 0.15, wz, BAR.side, BAR.up + 0.15, list as BoxCollider[]).collidedWith;
      const w = letGo(wall, list);
      expect(w.moved).toBe(true);
      expect(thingLiesFree(w.at[0], w.at[1], 'prybar', list)).toBe(true);
      // the body's middle is held within 1.05 m of the canyon's middle here; the bar, narrower than the body, lies no further out than its own width allows
      expect(Math.abs(w.at[0])).toBeLessThanOrEqual(1.05 + RADIUS - BAR.side + 0.011);
      say(`wall, ${name}: stood (-0.950, 12.300) facing the left bank; installed place (${f3(wx)}, ${f3(wz)}) is in [${inWall.join('; ')}]; candidate lies (${f3(w.at[0])}, ${f3(w.at[1])}), ${f3(w.aheadM)} m ahead; press: ${interactLive(wall, live).action}`);
      // rock 8 stands between him and rock 6
      const near = walkerAt(-0.75, 11.95, 0);
      expect(stands(list, -0.75, 11.95)).toBe(true);
      const [nx, nz] = installedPlace(-0.75, 11.95, 0);
      const n = letGo(near, list);
      const rock8 = shapes[name].find((r) => r.name === 'Loose rock 8 at the canyon mouth')!;
      const rock6 = shapes[name].find((r) => r.name === CUT_ROCK_NAME)!;
      say(`neighbouring rock, ${name}: stood (-0.750, 11.950) facing in; installed place (${f3(nx)}, ${f3(nz)}) under drawn rock ${underRock(nx, nz)}; candidate lies (${f3(n.at[0])}, ${f3(n.at[1])}), ${f3(n.aheadM)} m ahead; bar's edge to rock 8 ${f3(toShape(n.at[0], n.at[1], rock8.shape) - BAR.side)} m, to rock 6 ${f3(toShape(n.at[0], n.at[1], rock6.shape) - BAR.side)} m; press: ${interactLive(near, live).action}`);
      expect(n.moved).toBe(true);
      expect(n.at[1] - BAR.side).toBeGreaterThan(11.72); // the whole bar on his side of rock 8
      // every let-go of the net, moved or not: no loose rock's solid comes within the bar's half width anywhere between him and where it lies
      let lets = 0;
      let crossed = 0;
      let r10Crossed = 0;
      for (const l of net(name, list)) {
        lets++;
        // only the rocks a let-go from here can come to
        const near = shapes[name].filter((r) => toShape(l.x, l.z, r.shape) < 0.75 + BAR.side);
        if (near.some((r) => wayToShape([l.x, l.z], [l.now.x, l.now.z], r.shape) < BAR.side - 1e-9)) crossed++;
        if (near.some((r) => wayToShape([l.x, l.z], [l.r10.x, l.r10.z], r.shape) < BAR.side - 1e-9)) r10Crossed++;
      }
      say(`  ${name}: ${lets} let-gos; a loose rock's solid within the bar's half width between him and the bar: round 10 ${r10Crossed}, round 11 ${crossed}`);
      expect(crossed).toBe(0);
    }
  });

  it('both ways past rock 7: pressed against it from the canyon side and from the camp side, the bar lies on his side with its whole width, and one press takes it back', () => {
    for (const [name, list] of lists) {
      for (const way of [{ label: 'walking in (from the camp side)', fromZ: 12.0, yaw: 0 }, { label: 'walking out (from the tomb side)', fromZ: 9.7, yaw: Math.PI }]) {
        let lets = 0;
        let wasThrough = 0;
        let wasIn = 0;
        let r10Through = 0;
        let nowThrough = 0;
        let asInstalled = 0;
        let back = 0;
        let leastEdge = 9;
        const ahead: number[] = [];
        for (const x of cmRange(0.5, 1.05, 5)) {
          if (!stands(list, x, way.fromZ)) continue;
          const sim = walkerAt(x, way.fromZ, way.yaw);
          stepLiveTicks(sim, list as BoxCollider[], live, GO, 90);
          const w = sim.state.walker;
          // only where the rock has stopped him
          if (toShape(w.x, w.z, rock7.shape) > RADIUS + 0.02) continue;
          const stood: Point = [w.x, w.z];
          for (let k = 0; k < 24; k++) {
            if (k > 0) stepLiveTicks(sim, list as BoxCollider[], live, { ...STILL, yawDelta: Math.PI / 12 }, 1);
            expect([w.x, w.z]).toEqual(stood);
            const ip = installedPlace(w.x, w.z, w.yaw);
            const r10 = round10Landing(w.x, w.z, w.yaw, list);
            const ipClear = toShape(ip[0], ip[1], rock7.shape) >= BAR.side;
            const ipWay = wayToShape(stood, ip, rock7.shape) < BAR.side - 1e-9;
            if (!ipClear) wasIn++;
            else if (ipWay) wasThrough++;
            if (wayToShape(stood, [r10.x, r10.z], rock7.shape) < BAR.side - 1e-9) r10Through++;
            const got = letGo(sim, list);
            lets++;
            if (!got.moved) { asInstalled++; expect(got.at).toEqual(ip); }
            // finite bounds: at no point between him and where it lies does the bar, with its half width, touch the rock; where it lies its edge keeps the clearance
            if (wayToShape(stood, got.at, rock7.shape) < BAR.side - 1e-9) nowThrough++;
            const edge = toShape(got.at[0], got.at[1], rock7.shape) - BAR.side;
            leastEdge = Math.min(leastEdge, edge);
            // straight at the rock's face: the whole bar is on his side of that face
            if (k === 0 && Math.abs(w.x - 0.9) < 0.2) {
              if (way.yaw === 0) expect(got.at[1] - BAR.side).toBeGreaterThanOrEqual(11.0);
              else expect(got.at[1] + BAR.side).toBeLessThanOrEqual(10.6);
            }
            if (got.moved) ahead.push(got.aheadM);
            if (interactLive(sim, live).action === 'pickup' && sim.state.tools.inventory.prybar.location === 'main_hand') back++;
          }
        }
        say(`rock 7, ${name}, ${way.label}: ${lets} let-gos (pressed against the rock, 24 facings a full turn round). Installed rule: ${wasThrough} lie beyond the rock, thrown through it; ${wasIn} lie in it. Round 10: ${r10Through} still thrown through. Round 11: ${nowThrough} thrown through; bar's edge to the rock's solid at least ${leastEdge.toFixed(4)} m; ${asInstalled} with nothing in the way lie 0.75 m ahead as installed; moved ones lie ${ahead.length ? `${f3(Math.min(...ahead))}..${f3(Math.max(...ahead))}` : '-'} m ahead; taken back by one press ${back} of ${lets}`);
        expect(lets).toBeGreaterThan(50);
        expect(wasThrough).toBeGreaterThan(0);
        expect(nowThrough).toBe(0);
        expect(leastEdge).toBeGreaterThan(CLEAR - 1e-6);
        expect(asInstalled).toBeGreaterThan(0);
        expect(back).toBe(lets);
      }
    }
  });

  it('the tomb door: shut, the bar lies on his side of the slab with its whole width; open, it goes through the doorway as installed', () => {
    const slabFaceZ = 0.3; // world/layout.json: the door slab, centre z 0.15, 0.3 m thick
    const open = installed.map((c) => (/^Door slab with the socket ring|^Socket ring on the door slab/i.test(c.name) ? { ...c, active: false } : c));
    expect(open.filter((c) => !c.active).length - installed.filter((c) => !c.active).length).toBe(2);
    let lets = 0;
    let wasBeyond = 0;
    let wasIn = 0;
    let nowBeyond = 0;
    let back = 0;
    let openAsInstalled = 0;
    let openThrough = 0;
    let leastGap = 9;
    const ahead: number[] = [];
    const stoodAt: number[] = [];
    for (const x of cmRange(-0.3, 0.3, 10)) {
      const sim = walkerAt(x, 2.2, 0);
      stepLiveTicks(sim, installed, live, GO, 120);
      const w = sim.state.walker;
      expect(w.y).toBe(floorHeightAt(w.x, w.z));
      expect(w.z).toBeLessThan(0.34 + RADIUS + 0.02); // the slab, or the socket ring on it (face at z 0.34), has stopped him
      expect(sim.state.areaId).toBe('2');
      stoodAt.push(w.z);
      const stood: Point = [w.x, w.z];
      stepLiveTicks(sim, installed, live, { ...STILL, yawDelta: -Math.PI / 3 - Math.PI / 18 }, 1);
      for (let k = 0; k <= 12; k++) {
        stepLiveTicks(sim, installed, live, { ...STILL, yawDelta: Math.PI / 18 }, 1);
        expect([w.x, w.z]).toEqual(stood);
        const ip = installedPlace(w.x, w.z, w.yaw);
        if (ip[1] + BAR.side < 0) wasBeyond++;
        else if (ip[1] - BAR.side < slabFaceZ && Math.abs(ip[0]) < 0.6 + BAR.side) wasIn++;
        // the door open (its solids switched off, as src/scenes/blockout.ts does past 0.85 of the way)
        const through = deskLanding(w.x, w.z, w.yaw, 'prybar', open);
        if (!through.moved) { openAsInstalled++; expect([through.x, through.z]).toEqual(ip); if (ip[1] < slabFaceZ) openThrough++; }
        const got = letGo(sim, installed);
        lets++;
        if (got.at[1] - BAR.side < slabFaceZ) nowBeyond++;
        leastGap = Math.min(leastGap, got.at[1] - BAR.side - slabFaceZ);
        if (got.moved) ahead.push(got.aheadM);
        if (interactLive(sim, live).action === 'pickup' && sim.state.tools.inventory.prybar.location === 'main_hand') back++;
      }
    }
    say(`tomb door, shut: stopped by the slab or its socket ring at z ${f3(Math.min(...stoodAt))}..${f3(Math.max(...stoodAt))}; ${lets} let-gos (7 places across the doorway, 13 facings from 60 deg left to 60 deg right). Installed rule: ${wasBeyond} lie wholly beyond the slab, ${wasIn} in it. Round 11: ${nowBeyond} in or beyond it; the bar's edge to the slab's face at least ${leastGap.toFixed(4)} m; moved ones lie ${f3(Math.min(...ahead))}..${f3(Math.max(...ahead))} m ahead; taken back by one press ${back} of ${lets}`);
    say(`tomb door, open: of the same ${lets} let-gos ${openAsInstalled} lie 0.75 m ahead exactly as installed, ${openThrough} of them through the doorway`);
    expect(wasBeyond).toBeGreaterThan(0);
    expect(nowBeyond).toBe(0);
    expect(leastGap).toBeGreaterThan(-1e-6);
    expect(back).toBe(lets);
    expect(openThrough).toBeGreaterThan(0);
  });

  it('a walker who turns at the corner with the mouse: at every facing the bar lies free, not under drawn rock, and one press takes it back', () => {
    for (const [name, list] of lists) {
      const sim = walkerAt(-0.6, 12.6, 0);
      stepLiveTicks(sim, list as BoxCollider[], live, GO, 45);
      const w = sim.state.walker;
      const stood: Point = [w.x, w.z];
      let wasUnder = 0;
      let under = 0;
      let moved = 0;
      let back = 0;
      let leastEdge = 9;
      const ahead: number[] = [];
      for (let k = 0; k < 64; k++) {
        stepLiveTicks(sim, list as BoxCollider[], live, { ...STILL, yawDelta: Math.PI / 32 }, 1);
        expect([w.x, w.z]).toEqual(stood);
        if (underRock(...installedPlace(w.x, w.z, w.yaw))) wasUnder++;
        const got = letGo(sim, list);
        expect(thingLiesFree(got.at[0], got.at[1], 'prybar', list)).toBe(true);
        expect(toRocks(name, got.at[0], got.at[1]) - BAR.side).toBeGreaterThan(CLEAR - 1e-6);
        if (underRock(got.at[0], got.at[1])) under++;
        if (got.moved) moved++;
        ahead.push(got.aheadM);
        leastEdge = Math.min(leastEdge, toRock(got.at[0], got.at[1]).far - BAR.side);
        if (interactLive(sim, live).action === 'pickup' && sim.state.tools.inventory.prybar.location === 'main_hand') back++;
      }
      say(`turning at the corner, ${name}: stood (${f3(stood[0])}, ${f3(stood[1])}), 64 facings a full turn round; installed rule under drawn rock ${wasUnder}; candidate under drawn rock ${under}, moved ${moved}, lying ${f3(Math.min(...ahead))}..${f3(Math.max(...ahead))} m ahead, bar's edge to drawn rock at least ${leastEdge.toFixed(4)} m; taken back by one press ${back} of 64`);
      expect(under).toBe(0);
      expect(leastEdge).toBeGreaterThan(0);
      expect(back).toBe(64);
    }
  });

  it('taking it back: the dropped words stand over the bar in the open; from beyond the press\'s reach nothing is taken, and on coming back one press takes it', () => {
    for (const [name, list] of lists) {
      const sim = walkerAt(-0.6, 12.6, 0);
      stepLiveTicks(sim, list as BoxCollider[], live, GO, 45);
      const got = letGo(sim, list);
      stepLiveTicks(sim, list as BoxCollider[], live, STILL, Math.ceil(config.messages.dropSeconds * TICK_HZ) + 2);
      const words = sim.state.tools.activeMessages.find((m) => m.thing === 'prybar')!;
      expect(words.kind).toBe('dropped_above');
      const over = toRock(words.worldPosition[0], words.worldPosition[2]);
      const wordsInRock = over.far <= 0.011 && over.top > words.worldPosition[1];
      // away toward the camp, past the press's 3.2 m, and back
      const w = sim.state.walker;
      stepLiveTicks(sim, list as BoxCollider[], live, { ...STILL, yawDelta: Math.PI }, 1);
      stepLiveTicks(sim, list as BoxCollider[], live, GO, 4 * TICK_HZ);
      const farAway = Math.hypot(w.x - got.at[0], w.z - got.at[1]);
      const farPress = interactLive(sim, live).action;
      const still = sim.state.tools.inventory.prybar.location;
      stepLiveTicks(sim, list as BoxCollider[], live, { ...STILL, yawDelta: Math.PI }, 1);
      stepLiveTicks(sim, list as BoxCollider[], live, GO, 3 * TICK_HZ);
      const nearBy = Math.hypot(w.x - got.at[0], w.z - got.at[1]);
      const nearPress = interactLive(sim, live).action;
      say(`taking back, ${name}: bar lies (${f3(got.at[0])}, ${f3(got.at[1])}), ${f3(got.aheadM)} m ahead; words "${words.text}" ${f3(words.worldPosition[1] - LIES_AT)} m above the bar, inside drawn rock ${wordsInRock}; from ${f3(farAway)} m the press gives ${farPress} (bar ${still}); back at ${f3(nearBy)} m the press gives ${nearPress} (bar ${sim.state.tools.inventory.prybar.location})`);
      expect(wordsInRock).toBe(false);
      expect(farAway).toBeGreaterThan(3.2);
      expect(still).toBe('ground');
      expect(nearPress).toBe('pickup');
      expect(sim.state.tools.inventory.prybar.location).toBe('main_hand');
    }
  });
});
