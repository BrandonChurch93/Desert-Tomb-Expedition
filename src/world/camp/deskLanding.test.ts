// Canyon round 10 (a candidate; nothing in the live page calls it). The desktop's let-go puts a thing 0.75 m ahead of
// the walker whatever is there, so a pry bar let go facing a rock lies inside the rock. The candidate
// (src/world/camp/deskLanding.ts) leaves the open-sand place as it is and, when that place is in a rock or a wall,
// lets the thing lie on the near free sand along the same line. Measured here at the canyon mouth with the installed
// boxes and with round 8's outline of rock 6: the pocket in rock 6's middle that round 9 found, a wall and a
// neighbouring rock, a walker who turns at the corner, and taking the thing back. Places come from world/layout.json
// and from the drawn rocks on disk. The bar is counted with its own half width as well as its middle.
// R10_WIRED=1: the unapplied patch to src/walk/live-step.ts is applied to the tree for the run, and the let-go is the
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
import { DESK_LET_GO_AHEAD_M, deskLanding, thingLiesFree } from './deskLanding';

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
const WIRED = process.env.R10_WIRED === '1';
const live = liveNumbers(config);
const RADIUS = live.bodyWidthM / 2;
const FLOOR = -1.2;
const LIES_AT = FLOOR + 0.08;
const TICK_HZ = config.clock.tickHz;
const BAR = DROPPED_THING_REACH.prybar;
const installed = buildLayoutColliders();
const outlined: FootprintCollider[] = clipRockFootprint(installed);
const say = (line: string): void => console.log(`R10 ${line}`);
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


/** The loose rocks 5 to 8 of the canyon mouth as plan shapes, from the list itself: the box, or the outline where one is carried. */
function rockShapes(solids: readonly FootprintCollider[]): { name: string; shape: Point[] }[] {
  return solids
    .filter((c) => /^Loose rock [5-8] at the canyon mouth$/.test(c.name))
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
  resolveHorizontalCollision(x, FLOOR, z, RADIUS, live.eyeHeightM, solids as BoxCollider[]).collidedWith.length === 0;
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
  expect([p[0], p[1], p[2]]).toEqual([l.x, LIES_AT, l.z]);
  return { at: [p[0], p[2]], aheadM: l.aheadM, moved: l.moved };
}
/** The let-go at a landing already worked out: the live one when the patch is applied, else dropTool. Returns where the bar lies. */
function letGoAt(sim: WalkSimulation, solids: readonly BoxCollider[], l: { x: number; z: number }): Point {
  const y = floorHeightAt(l.x, l.z) + 0.08;
  if (WIRED) expect(dropHeldLive(sim, solids as BoxCollider[], live).action).toBe('drop');
  else dropTool(sim.state.tools, 'prybar', [l.x, y, l.z]);
  const p = sim.state.tools.positions.prybar;
  expect([p[0], p[1], p[2]]).toEqual([l.x, y, l.z]);
  return [p[0], p[2]];
}
const cmRange = (from: number, to: number, step = 1): number[] => {
  const out: number[] = [];
  for (let i = Math.round(from * 100); i <= Math.round(to * 100); i += step) out.push(i / 100);
  return out;
};

describe('canyon mouth, round 10: the desktop let-go lands on the near free sand when its place is in a rock or a wall', () => {
  it('adds no collider and changes none: the lists keep their length, ids and numbers', () => {
    const solids = LAYOUT_AREAS.reduce((sum, area) => sum + area.solids.length, 0);
    const before = [JSON.stringify(installed), JSON.stringify(outlined)];
    for (let k = 0; k < 64; k++) for (const [, list] of lists) deskLanding(-0.53, 11.68, (k * Math.PI) / 32, 'prybar', list);
    expect([JSON.stringify(installed), JSON.stringify(outlined)]).toEqual(before);
    expect(installed.length).toBe(solids);
    expect(outlined.length).toBe(solids);
    say(`colliders ${installed.length} / ${outlined.length}, layout solids ${solids}; wired ${WIRED}`);
  });

  it('on open sand the thing lies 0.75 m ahead, to the last bit, as installed; where it is moved, the installed place was in a solid', () => {
    for (const [name, list] of lists) {
      let lets = 0;
      let same = 0;
      let moved = 0;
      for (const x of cmRange(-1.05, 1.05, 10)) for (const z of cmRange(9.6, 13.0, 10)) {
        if (!stands(list, x, z)) continue;
        for (let k = 0; k < 32; k++) {
          const yaw = (k * Math.PI) / 16;
          const l = deskLanding(x, z, yaw, 'prybar', list);
          const [ix, iz] = installedPlace(x, z, yaw);
          lets++;
          if (l.moved) {
            moved++;
            expect(thingLiesFree(ix, iz, 'prybar', list)).toBe(false);
            expect(l.aheadM).toBeLessThan(DESK_LET_GO_AHEAD_M);
          } else {
            same++;
            expect(l.x).toBe(ix);
            expect(l.z).toBe(iz);
            expect(l.aheadM).toBe(0.75);
          }
        }
      }
      // the lane's middle, clear of every rock by more than the let-go: nothing moves at all
      let lane = 0;
      for (const x of cmRange(0.0, 0.2, 5)) for (const z of cmRange(12.3, 12.6, 5)) for (let k = 0; k < 32; k++) {
        const yaw = (k * Math.PI) / 16;
        if (toRocks('box', ...installedPlace(x, z, yaw)) <= BAR.side || Math.abs(installedPlace(x, z, yaw)[0]) > 0.9) continue;
        const sim = walkerAt(x, z, yaw);
        const got = letGo(sim, list);
        expect(got.moved).toBe(false);
        expect(got.at).toEqual(installedPlace(x, z, yaw));
        lane++;
      }
      say(`open sand, ${name}: ${lets} let-gos from standing places 10 cm apart, 32 facings: ${same} lie 0.75 m ahead exactly as installed, ${moved} moved (installed place in a solid); ${lane} let-gos in the lane's middle all as installed`);
      expect(lane).toBeGreaterThan(300);
    }
  });

  it('the pocket in rock 6 that round 9 found is no longer reached; nowhere at the canyon mouth does the bar lie under drawn rock or in a collider', () => {
    // round 9's one case
    for (const [name, list] of lists) {
      if (name === 'box') { expect(stands(list, -0.53, 11.68)).toBe(false); continue; }
      const sim = walkerAt(-0.53, 11.68, Math.PI / 4);
      const [ix, iz] = installedPlace(-0.53, 11.68, Math.PI / 4);
      expect(underRock(ix, iz)).toBe(true);
      const got = letGo(sim, list);
      const far = toRock(got.at[0], got.at[1]).far;
      say(`pocket, ${name}: stood (-0.530, 11.680) facing 45 deg; installed place (${f3(ix)}, ${f3(iz)}) under drawn rock; candidate lies (${f3(got.at[0])}, ${f3(got.at[1])}), ${f3(got.aheadM)} m ahead; middle to drawn rock ${f3(far)} m, edge of the bar to drawn rock ${f3(far - BAR.side)} m; press: ${interactLive(sim, live).action}`);
      expect(underRock(got.at[0], got.at[1])).toBe(false);
    }
    for (const [name, list] of lists) {
      let lets = 0;
      let wasUnder = 0;
      let nowUnder = 0;
      let moved = 0;
      let crossByWidth = 0;
      let wasCrossByWidth = 0;
      let leastEdge = 9;
      let leastToShape = 9;
      let leastAhead = 9;
      for (const x of cmRange(-1.05, 1.05, 5)) for (const z of cmRange(9.9, 12.6, 5)) {
        if (!stands(list, x, z)) continue;
        for (let k = 0; k < 32; k++) {
          const yaw = (k * Math.PI) / 16;
          const [ix, iz] = installedPlace(x, z, yaw);
          const l = deskLanding(x, z, yaw, 'prybar', list);
          lets++;
          if (underRock(ix, iz)) wasUnder++;
          if (toRock(ix, iz).far < BAR.side) wasCrossByWidth++;
          if (underRock(l.x, l.z)) nowUnder++;
          const edge = toRock(l.x, l.z).far - BAR.side;
          if (edge < 0) crossByWidth++;
          leastEdge = Math.min(leastEdge, edge);
          // by this file's own arithmetic: the bar's edge is clear of every loose rock's collider shape
          leastToShape = Math.min(leastToShape, toRocks(name, l.x, l.z) - BAR.side);
          if (l.moved) { moved++; leastAhead = Math.min(leastAhead, l.aheadM); }
        }
      }
      say(`canyon mouth, ${name}: ${lets} let-gos (standing places 5 cm apart, 32 facings). Installed rule: bar's middle under drawn rock ${wasUnder}, bar within its half width of drawn rock ${wasCrossByWidth}. Candidate: middle under drawn rock ${nowUnder}; moved ${moved}, least distance ahead ${f3(leastAhead)} m; bar's edge nearer drawn rock than 0: ${crossByWidth}, worst ${leastEdge.toFixed(4)} m; bar's edge to the nearest rock collider at least ${leastToShape.toFixed(4)} m`);
      expect(nowUnder).toBe(0);
      expect(leastToShape).toBeGreaterThan(-1e-9);
    }
  });

  it('round 9\'s walks with W held: with the candidate the bar never lies under drawn rock, and one press takes it back', () => {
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

  it('a wall and a neighbouring rock: the bar stops short of the first solid on its line and does not land in the gap beyond it', () => {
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
      expect(n.at[1]).toBeGreaterThan(11.72); // on his side of rock 8
      // every moved let-go at the mouth: no loose rock's collider comes within the bar's half width anywhere between him and where it lies
      let movedLets = 0;
      let crossed = 0;
      for (const x of cmRange(-1.05, 1.05, 10)) for (const z of cmRange(9.9, 12.6, 10)) {
        if (!stands(list, x, z)) continue;
        for (let k = 0; k < 32; k++) {
          const yaw = (k * Math.PI) / 16;
          const l = deskLanding(x, z, yaw, 'prybar', list);
          if (!l.moved) continue;
          movedLets++;
          for (let d = 0.005; d <= l.aheadM; d += 0.005) {
            if (toRocks(name, x - Math.sin(yaw) * d, z - Math.cos(yaw) * d) < BAR.side - 1e-9) { crossed++; break; }
          }
        }
      }
      say(`  ${name}: ${movedLets} moved let-gos (10 cm, 32 facings); a loose rock's collider within the bar's half width between him and the bar: ${crossed}`);
      expect(crossed).toBe(0);
    }
    // kept as installed, on purpose narrow: a place 0.75 m ahead that is free beyond a rock is still used
    let beyond = 0;
    let short = 0;
    let all = 0;
    for (const x of cmRange(0.65, 0.85, 4)) for (const ticks of [30, 45, 60, 75, 90, 120]) {
      const sim = walkerAt(x, 12.6, 0);
      stepLiveTicks(sim, installed, live, GO, ticks);
      const w = sim.state.walker;
      const wide = deskLanding(w.x, w.z, w.yaw, 'prybar', installed, true);
      const stood = w.z;
      const got = letGo(sim, installed);
      all++;
      if (!got.moved && stood > 11.0 && got.at[1] < 10.6) {
        beyond++;
        // the wider variant (not in the offered patch): the same let-go stops short of rock 7
        if (wide.moved && wide.z > 11.0 + BAR.side - 1e-9) short++;
      }
    }
    say(`not changed by the candidate: at rock 7, ${beyond} of ${all} let-gos still lie on the sand beyond the rock, as installed`);
    say(`  wider variant (stop at the first solid): ${short} of those ${beyond} lie on his side of rock 7 instead`);
    // the wider variant on open sand: still the installed place wherever the whole line is free
    let wide = 0;
    let wideMoved = 0;
    let narrowMoved = 0;
    for (const x of cmRange(-1.05, 1.05, 10)) for (const z of cmRange(9.9, 12.6, 10)) {
      if (!stands(installed, x, z)) continue;
      for (let k = 0; k < 32; k++) {
        const yaw = (k * Math.PI) / 16;
        const a = deskLanding(x, z, yaw, 'prybar', installed);
        const b = deskLanding(x, z, yaw, 'prybar', installed, true);
        wide++;
        if (a.moved) { narrowMoved++; expect(b).toEqual(a); }
        if (b.moved) wideMoved++;
        else expect([b.x, b.z]).toEqual(installedPlace(x, z, yaw));
      }
    }
    say(`  wider variant at the mouth: ${wide} let-gos; moved by the candidate ${narrowMoved}, by the wider variant ${wideMoved} (the same places for the first ${narrowMoved}; ${wideMoved - narrowMoved} more that pass through a solid to free sand as installed)`);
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
        if (underRock(got.at[0], got.at[1])) under++;
        if (got.moved) moved++;
        ahead.push(got.aheadM);
        leastEdge = Math.min(leastEdge, toRock(got.at[0], got.at[1]).far - BAR.side);
        if (interactLive(sim, live).action === 'pickup' && sim.state.tools.inventory.prybar.location === 'main_hand') back++;
      }
      say(`turning at the corner, ${name}: stood (${f3(stood[0])}, ${f3(stood[1])}), 64 facings a full turn round; installed rule under drawn rock ${wasUnder}; candidate under drawn rock ${under}, moved ${moved}, lying ${f3(Math.min(...ahead))}..${f3(Math.max(...ahead))} m ahead, bar's edge to drawn rock at least ${leastEdge.toFixed(4)} m; taken back by one press ${back} of 64`);
      expect(under).toBe(0);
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
      say(`taking back, ${name}: bar lies (${f3(got.at[0])}, ${f3(got.at[1])}), ${f3(got.aheadM)} m ahead; words "${words.text}" at height ${f3(words.worldPosition[1])}, inside drawn rock ${wordsInRock}; from ${f3(farAway)} m the press gives ${farPress} (bar ${still}); back at ${f3(nearBy)} m the press gives ${nearPress} (bar ${sim.state.tools.inventory.prybar.location})`);
      expect(wordsInRock).toBe(false);
      expect(farAway).toBeGreaterThan(3.2);
      expect(still).toBe('ground');
      expect(nearPress).toBe('pickup');
      expect(sim.state.tools.inventory.prybar.location).toBe('main_hand');
    }
  });

  it('the same area further in, the shut tomb door: what the candidate does and does not change there', () => {
    // the first place straight down the middle where the door's solids stop the body, from the scene's own list
    let z = 8;
    while (z > 0.3 && stands(installed, 0, z)) z -= 0.01;
    const stand = z + 0.02;
    expect(stands(installed, 0, stand)).toBe(true);
    const stopper = resolveHorizontalCollision(0, FLOOR, z, RADIUS, live.eyeHeightM, installed).collidedWith;
    const [ix, iz] = installedPlace(0, stand, 0);
    const farFree = thingLiesFree(ix, iz, 'prybar', installed);
    const narrow = deskLanding(0, stand, 0, 'prybar', installed);
    const wide = deskLanding(0, stand, 0, 'prybar', installed, true);
    const sim = walkerAt(0, stand, 0);
    const got = letGoAt(sim, installed, narrow);
    say(`tomb door: the body is stopped at z ${f3(z)} by [${stopper.join('; ')}]; stood (0.000, ${f3(stand)}) facing in; installed place (${f3(ix)}, ${f3(iz)}) free for the bar ${farFree}; candidate lies (${f3(got[0])}, ${f3(got[1])}), ${f3(narrow.aheadM)} m ahead, moved ${narrow.moved}; wider variant lies (${f3(wide.x)}, ${f3(wide.z)}), ${f3(wide.aheadM)} m ahead, moved ${wide.moved}; press: ${interactLive(sim, live).action}`);
    expect(thingLiesFree(narrow.x, narrow.z, 'prybar', installed)).toBe(true);
  });
});
