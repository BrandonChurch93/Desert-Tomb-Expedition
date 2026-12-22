// The edge of the dig camp's sand, in hand-driven play (restart brief, Dec 21, 2026: "Game and mechanics first";
// kit line 77: "Hand-driven play means only what a person's input can reach: the live step and interact paths on
// desktop keys and headset hands").
// Found on Dec 22, 2026 by walking the camp on the live step: nothing held the walker on the camp's drawn sand. From
// the start he ran 156 m in 60 s on a straight line, round the ends of the cliffs and on outside the tomb's walls,
// and the area and state ids followed his place there.
// These tests walk the live step alone, in node: no page, no headset and no emulator. Nothing here is a headset's
// number.
import { describe, expect, it } from 'vitest';
import config from '../../../config/showcase.json';
import { buildLayoutColliders, floorHeightAt, LAYOUT_AREAS, resolveHorizontalCollision, type BoxCollider } from '../../scenes/colliders';
import { WalkSimulation } from '../../walk/simulation';
import { dropHeldLive, interactLive, liveNumbers, stepLiveTicks, type LiveMoveInput } from '../../walk/live-step';
import { CAMP_SAND_GROUND } from './spec';
import {
  CAMP_SAND_EDGE_KEEP_M,
  CAMP_SAND_HALF_ALONG_M,
  CAMP_SAND_HALF_OUT_M,
  campSandLocal,
  campSandWorld,
  keepOnCampSand,
} from './campSandEdge';

const live = liveNumbers(config);
const HZ = config.clock.tickHz;
const RADIUS = config.walk.bodyWidthM * 0.5;
const EYE = config.walk.eyeHeightM;
const CAMP = LAYOUT_AREAS.find((area) => area.id === '1')!;
const FRONT = LAYOUT_AREAS.find((area) => area.id === '2')!;
const START: [number, number] = [CAMP.path[0].p[0], CAMP.path[0].p[2]];
const MOUTH: [number, number] = [CAMP.doors[0].centre[0], CAMP.doors[0].centre[2]];
const ALONG_MOST = CAMP_SAND_HALF_ALONG_M - CAMP_SAND_EDGE_KEEP_M;
const OUT_MOST = CAMP_SAND_HALF_OUT_M - CAMP_SAND_EDGE_KEEP_M;
const EPS = 1e-6;
const f2 = (v: number): string => v.toFixed(2);
const say = (line: string): void => console.log(`SANDEDGE ${line}`);

/** A walker on the live step at a place of the camp, with the layout's solids. */
function walkerAt(x: number, z: number, yaw = 0) {
  const sim = new WalkSimulation(config.seed, HZ);
  const w = sim.state.walker;
  const y = floorHeightAt(x, z);
  Object.assign(w, { x, y, z, eyeY: y + EYE, yaw, pitch: 0 });
  sim.state.areaId = '1';
  const colliders = buildLayoutColliders() as BoxCollider[];
  const step = (input: Partial<LiveMoveInput>, ticks = 1): number => {
    const bx = w.x, bz = w.z;
    stepLiveTicks(sim, colliders, live, { forward: 0, right: 0, turn: 0, run: false, ...input }, ticks);
    return Math.hypot(w.x - bx, w.z - bz);
  };
  return { sim, w, colliders, step };
}
/** The yaw that walks toward a direction of the floor plan (forward is [-sin yaw, -cos yaw]). */
const yawToward = (dx: number, dz: number): number => Math.atan2(-dx, -dz);
/** On the drawn sand and no nearer its three open edges than the walker is kept. */
const keptOnSand = (x: number, z: number): boolean => {
  const [along, out] = campSandLocal(x, z);
  return Math.abs(along) <= ALONG_MOST + EPS && out <= OUT_MOST + EPS && out >= -CAMP_SAND_HALF_OUT_M - EPS;
};
/** Behind the line of the cliff face, in the box of the canyon and the tomb front (area 2 of the layout). */
const inCanyon = (x: number, z: number): boolean =>
  campSandLocal(x, z)[1] < -CAMP_SAND_HALF_OUT_M + RADIUS + EPS &&
  x >= FRONT.bounds.min[0] && x <= FRONT.bounds.max[0] && z >= FRONT.bounds.min[2] && z <= FRONT.bounds.max[2];

describe('the edge of the dig camp sand: the slab the layout draws', () => {
  it('is the layout\'s own floor, the slab the camp draws, and its near side is the cliff face with the canyon gap in the middle', () => {
    const floor = CAMP.solids.find((solid) => /^Open sand\b/.test(solid.name))!;
    expect(floor.centre).toEqual(CAMP_SAND_GROUND.centre);
    expect(floor.size).toEqual(CAMP_SAND_GROUND.size);
    expect(floor.turn_y_deg).toBe(CAMP_SAND_GROUND.turnYDeg);
    expect(CAMP_SAND_HALF_ALONG_M).toBe(32);
    expect(CAMP_SAND_HALF_OUT_M).toBe(27.5);
    const mouth = campSandLocal(MOUTH[0], MOUTH[1]);
    say(`canyon gap in the slab's frame: along ${mouth[0].toFixed(3)}, out ${mouth[1].toFixed(3)} (the near side is out -27.5)`);
    expect(Math.abs(mouth[0])).toBeLessThan(0.01);
    expect(mouth[1]).toBeCloseTo(-CAMP_SAND_HALF_OUT_M, 2);
    // the two frames are each other's inverse
    const back = campSandWorld(...campSandLocal(START[0], START[1]));
    expect(back[0]).toBeCloseTo(START[0], 9);
    expect(back[1]).toBeCloseTo(START[1], 9);
  });

  it('moves no place of the walk: every path point of every area, every camp prop and the door seal are given back as they came', () => {
    let points = 0;
    for (const area of LAYOUT_AREAS) {
      for (const stop of area.path ?? []) {
        expect(keepOnCampSand(stop.p[0], stop.p[2]), `${area.id}: ${stop.note}`).toEqual([stop.p[0], stop.p[2]]);
        points++;
      }
    }
    for (const prop of CAMP.solids.filter((solid) => solid.kind === 'prop')) {
      expect(keepOnCampSand(prop.centre[0], prop.centre[2]), prop.name).toEqual([prop.centre[0], prop.centre[2]]);
      expect(keptOnSand(prop.centre[0], prop.centre[2]), prop.name).toBe(true);
      points++;
    }
    expect(keepOnCampSand(0, 1.1)).toEqual([0, 1.1]);
    say(`${points} path points and camp props, none moved`);
    expect(points).toBeGreaterThan(20);
  });

  it('gives a place past an open side back as the nearest place 1.0 m inside it, and leaves the rest alone', () => {
    expect(CAMP_SAND_EDGE_KEEP_M).toBe(1.0);
    const far = keepOnCampSand(...campSandWorld(3, 40));
    expect(campSandLocal(far[0], far[1])[0]).toBeCloseTo(3, 9);
    expect(campSandLocal(far[0], far[1])[1]).toBeCloseTo(OUT_MOST, 9);
    const end = keepOnCampSand(...campSandWorld(-50, -4));
    expect(campSandLocal(end[0], end[1])[0]).toBeCloseTo(-ALONG_MOST, 9);
    expect(campSandLocal(end[0], end[1])[1]).toBeCloseTo(-4, 9);
    const corner = keepOnCampSand(...campSandWorld(90, 90));
    expect(campSandLocal(corner[0], corner[1])[0]).toBeCloseTo(ALONG_MOST, 9);
    expect(campSandLocal(corner[0], corner[1])[1]).toBeCloseTo(OUT_MOST, 9);
    // behind the line of the cliff face: not this file's
    const behind = campSandWorld(60, -40);
    expect(keepOnCampSand(behind[0], behind[1])).toEqual(behind);
  });
});

describe('the edge of the dig camp sand: on the live step', () => {
  it('from the start, W and Shift held for 60 s on each of 24 headings: he ends on the drawn sand or in the canyon, never outside', () => {
    const outside: string[] = [];
    let onSand = 0, canyon = 0, farthest = 0;
    for (let k = 0; k < 24; k++) {
      const yaw = (k * 15 * Math.PI) / 180;
      const { sim, w, step } = walkerAt(START[0], START[1], yaw);
      step({ forward: 1, run: true }, 60 * HZ);
      const [along, out] = campSandLocal(w.x, w.z);
      const gone = Math.hypot(w.x - START[0], w.z - START[1]);
      farthest = Math.max(farthest, gone);
      const where = inCanyon(w.x, w.z) ? 'canyon' : keptOnSand(w.x, w.z) ? 'sand' : 'OUTSIDE';
      if (where === 'sand') onSand++;
      if (where === 'canyon') canyon++;
      say(`heading ${k * 15} deg: ends [${f2(w.x)}, ${f2(w.z)}] (along ${f2(along)}, out ${f2(out)}), ${f2(gone)} m from the start, ${where}, area ${sim.state.areaId}, ${sim.state.stateId}, set-backs ${sim.state.danger.setBackCount}`);
      if (where === 'OUTSIDE') outside.push(`${k * 15} deg at [${f2(w.x)}, ${f2(w.z)}] ${sim.state.stateId}`);
      expect(['1', '2'], `heading ${k * 15}`).toContain(sim.state.areaId);
      expect(sim.state.danger.setBackCount).toBe(0);
    }
    say(`24 headings: ${onSand} end on the sand, ${canyon} in the canyon, ${outside.length} outside; farthest ${f2(farthest)} m from the start`);
    expect(outside).toEqual([]);
    expect(farthest).toBeLessThan(Math.hypot(2 * CAMP_SAND_HALF_ALONG_M, 2 * CAMP_SAND_HALF_OUT_M));
  });

  it('slides along the far side, stops in the corner, and walks back in from there', () => {
    // out from the camp at 45 degrees to the far side
    const outward = campSandWorld(1, 1), origin = campSandWorld(0, 0);
    const d: [number, number] = [outward[0] - origin[0], outward[1] - origin[1]];
    const { w, step } = walkerAt(START[0], START[1], yawToward(d[0], d[1]));
    let frames = 0;
    while (campSandLocal(w.x, w.z)[1] < OUT_MOST - 1e-9 && frames < 60 * HZ) { step({ forward: 1, run: true }); frames++; }
    const reached = campSandLocal(w.x, w.z);
    expect(reached[1]).toBeCloseTo(OUT_MOST, 6);
    // one second more: he goes on along the side at the part of his speed that lies along it
    const moved = step({ forward: 1, run: true }, HZ);
    const after = campSandLocal(w.x, w.z);
    say(`far side reached after ${frames} frames at along ${f2(reached[0])}; one second more: ${f2(moved)} m along it (run ${config.walk.runSpeedMps} m/s at 45 deg = ${f2(config.walk.runSpeedMps * Math.SQRT1_2)})`);
    expect(after[1]).toBeCloseTo(OUT_MOST, 6);
    expect(moved).toBeCloseTo(config.walk.runSpeedMps * Math.SQRT1_2, 3);
    expect(after[0]).toBeGreaterThan(reached[0]);
    // on into the corner: there he stands still
    step({ forward: 1, run: true }, 30 * HZ);
    const corner = campSandLocal(w.x, w.z);
    expect(corner[0]).toBeCloseTo(ALONG_MOST, 6);
    expect(corner[1]).toBeCloseTo(OUT_MOST, 6);
    expect(step({ forward: 1, run: true }, HZ)).toBeLessThan(1e-9);
    // S (backward) takes him out of the corner at once, and a turn toward the camp walks him back
    expect(step({ forward: -1 }, HZ)).toBeCloseTo(config.walk.walkSpeedMps, 3);
    w.yaw = yawToward(START[0] - w.x, START[1] - w.z);
    const back = step({ forward: 1, run: true }, 5 * HZ);
    say(`corner at along ${f2(corner[0])}, out ${f2(corner[1])}; back toward the camp: ${f2(back)} m in 5 s`);
    expect(back).toBeCloseTo(5 * config.walk.runSpeedMps, 2);
  });

  it('a headset head\'s own step past the edge is held the same way', () => {
    const edge = campSandWorld(-ALONG_MOST + 0.3, 5);
    const beyond = campSandWorld(-ALONG_MOST - 4, 5);
    const { w, step } = walkerAt(edge[0], edge[1]);
    step({ headShift: [beyond[0] - edge[0], beyond[1] - edge[1]] });
    const now = campSandLocal(w.x, w.z);
    say(`head stepped 4.3 m past the left end: stands at along ${f2(now[0])}, out ${f2(now[1])}`);
    expect(now[0]).toBeCloseTo(-ALONG_MOST, 6);
    expect(now[1]).toBeCloseTo(5, 6);
  });

  it('the way to the canyon is open as before: from the start to the gap and through it', () => {
    const { sim, w, step } = walkerAt(START[0], START[1]);
    let frames = 0;
    while (w.z > MOUTH[1] - 1.0 && frames < 60 * HZ) {
      w.yaw = yawToward(MOUTH[0] - w.x, MOUTH[1] - 1.5 - w.z);
      step({ forward: 1, run: true });
      frames++;
    }
    say(`start to 1 m inside the gap: ${frames} frames (${f2(frames / HZ)} s), stands [${f2(w.x)}, ${f2(w.z)}], area ${sim.state.areaId}, ${sim.state.stateId}`);
    expect(w.z).toBeLessThanOrEqual(MOUTH[1] - 1.0);
    expect(inCanyon(w.x, w.z)).toBe(true);
    expect(sim.state.areaId).toBe('2');
    expect(sim.state.stateId).toBe('front_canyon_entry');
  });

  it('a thing let go with the key at the edge lies on the drawn sand and is taken up again', () => {
    // the tools from the open crate, by the key
    const crate = CAMP.path[2].p;
    const { sim, w, colliders, step } = walkerAt(crate[0], crate[2]);
    for (let i = 0; i < 3; i++) interactLive(sim, live, undefined, { canTakeCampCrateTools: () => true });
    const inv = sim.state.tools.inventory;
    const heldId = (['torch', 'prybar', 'disc'] as const).find((id) => inv[id].location === 'main_hand' || inv[id].location === 'other_hand');
    expect(heldId, 'a tool in a hand after three presses at the crate').toBeDefined();
    // straight out from the cliff to the far side
    const far = campSandWorld(campSandLocal(w.x, w.z)[0], OUT_MOST + 10);
    w.yaw = yawToward(far[0] - w.x, far[1] - w.z);
    step({ forward: 1, run: true }, 30 * HZ);
    expect(campSandLocal(w.x, w.z)[1]).toBeCloseTo(OUT_MOST, 6);
    const let_go = dropHeldLive(sim, colliders, live);
    const dropped = (['torch', 'prybar', 'disc'] as const).find((id) => inv[id].location === 'ground');
    expect(dropped, `let go: ${let_go.action} ${let_go.detail}`).toBeDefined();
    const at = sim.state.tools.positions[dropped!]!;
    const local = campSandLocal(at[0], at[2]);
    say(`let go of the ${dropped} at the far side: it lies at along ${f2(local[0])}, out ${f2(local[1])} (the slab ends at out ${CAMP_SAND_HALF_OUT_M}), ${f2(Math.hypot(at[0] - w.x, at[2] - w.z))} m from him`);
    expect(local[1]).toBeLessThan(CAMP_SAND_HALF_OUT_M);
    expect(local[1]).toBeGreaterThan(OUT_MOST);
    const taken = interactLive(sim, live, undefined, { canTakeCampCrateTools: () => true });
    say(`the key again: ${taken.action}, ${taken.detail}`);
    expect(inv[dropped!].location).not.toBe('ground');
  });

  it('the camp is closed: every place a walker can come to from the start is on the sand or in the canyon', () => {
    const colliders = buildLayoutColliders() as BoxCollider[];
    const STEP = 0.25;
    const free = (x: number, z: number): boolean => resolveHorizontalCollision(x, floorHeightAt(x, z), z, RADIUS, EYE, colliders).collidedWith.length === 0;
    const seen = new Set<string>();
    const todo: [number, number][] = [[Math.round(START[0] / STEP), Math.round(START[1] / STEP)]];
    seen.add(todo[0].join(','));
    let sandCells = 0, canyonCells = 0;
    const outside: string[] = [];
    while (todo.length) {
      const [i, j] = todo.pop()!;
      const x = i * STEP, z = j * STEP;
      if (inCanyon(x, z)) canyonCells++; else if (keptOnSand(x, z)) sandCells++; else outside.push(`[${f2(x)}, ${f2(z)}]`);
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const a = i + di, b = j + dj, key = `${a},${b}`;
        if (seen.has(key)) continue;
        const nx = a * STEP, nz = b * STEP;
        // a step is taken as the live step takes it: kept on the sand first, then held by the solids.
        // The flood stops at the tomb's threshold (z = 0): the rooms behind the door are not the camp's.
        const kept = keepOnCampSand(nx, nz);
        if (kept[0] !== nx || kept[1] !== nz || nz < 0 || !free(nx, nz)) continue;
        seen.add(key);
        todo.push([a, b]);
      }
    }
    say(`flood from the start on a ${STEP} m grid: ${sandCells} places on the sand (${f2(sandCells * STEP * STEP)} m2), ${canyonCells} in the canyon and the court, ${outside.length} outside${outside.length ? `: ${outside.slice(0, 6).join(' ')}` : ''}`);
    expect(outside).toEqual([]);
    expect(sandCells).toBeGreaterThan(40000);
    expect(canyonCells).toBeGreaterThan(100);
  });
});
