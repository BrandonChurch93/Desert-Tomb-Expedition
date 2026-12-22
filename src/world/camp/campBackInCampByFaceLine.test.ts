// Back in the dig camp, by the cliff face and not by z alone (Ruling 538pv item 2, lead, Dec 22, 2026): "`backInCamp`
// (`src/walk/live-states.ts:51`) still by z alone, and the stale comments at lines 24 to 27: measure first. Can
// `backInCamp` be true where `areaIdAtPosition` reads canyon, or false on reachable camp sand? Give the area in m2
// and where. If the answer is above 0: failing test first, then the cure and the comment fix".
//
// world/layout.json turns the camp 35 degrees, so its cliff face, with the canyon gap in it, does not run along one z.
// Since Ruling 538ox item 3 `areaIdAtPosition` parts the camp from the canyon by the line of that face. The three
// steps of the walk's table that bring a walker back to the camp (`return_to_camp_for_tools`,
// `return_to_camp_from_door`, `return_to_camp_for_missing_tool`) still asked for z > 28.553 + 2.0 and nothing else.
//
// Everything here is the layout's numbers and the live step in node. No picture is opened. Not a headset.
import { describe, expect, it } from 'vitest';
import config from '../../../config/showcase.json';
import { areaIdAtPosition, buildLayoutColliders, floorHeightAt, LAYOUT_AREAS, resolveHorizontalCollision, type BoxCollider } from '../../scenes/colliders';
import { WalkSimulation } from '../../walk/simulation';
import { LIVE_STATE_CAMP_RETURN_M, LIVE_STATE_STEPS } from '../../walk/live-states';
import { liveNumbers, stepLiveTicks, type LiveMoveInput } from '../../walk/live-step';
import { CAMP_SAND_HALF_OUT_M, campSandLocal, campSandWorld, keepOnCampSand } from './campSandEdge';

const live = liveNumbers(config);
const HZ = config.clock.tickHz;
const RADIUS = config.walk.bodyWidthM * 0.5;
const EYE = config.walk.eyeHeightM;
const CAMP = LAYOUT_AREAS.find((area) => area.id === '1')!;
const START: [number, number] = [CAMP.path[0].p[0], CAMP.path[0].p[2]];
const MOUTH: [number, number] = [CAMP.doors[0].centre[0], CAMP.doors[0].centre[2]];
const RETURN_ACTS = ['return_to_camp_for_tools', 'return_to_camp_from_door', 'return_to_camp_for_missing_tool'] as const;
const f2 = (v: number): string => v.toFixed(2);
const f3 = (v: number): string => v.toFixed(3);
const say = (line: string): void => console.log(`BACKINCAMP ${line}`);

/** How far a place lies in front of the line of the cliff face (the camp's side), in metres; behind it, below 0. */
const inFrontM = (x: number, z: number): number => campSandLocal(x, z)[1] + CAMP_SAND_HALF_OUT_M;
const campSide = (x: number, z: number): boolean => inFrontM(x, z) >= 0;

const COLLIDERS = buildLayoutColliders() as BoxCollider[];
const free = (x: number, z: number): boolean =>
  resolveHorizontalCollision(x, floorHeightAt(x, z), z, RADIUS, EYE, COLLIDERS).collidedWith.length === 0;
const leftAlone = (x: number, z: number): boolean => {
  const kept = keepOnCampSand(x, z);
  return kept[0] === x && kept[1] === z;
};

/** Every place of a grid a walker can come to from `from`, step by step, each place free and left alone and `within`. */
function flood(from: [number, number], stepM: number, within: (x: number, z: number) => boolean): [number, number][] {
  const first: [number, number] = [Math.round(from[0] / stepM), Math.round(from[1] / stepM)];
  const seen = new Set<string>([first.join(',')]);
  const todo: [number, number][] = [first];
  const out: [number, number][] = [];
  while (todo.length) {
    const [i, j] = todo.pop()!;
    out.push([i * stepM, j * stepM]);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const a = i + di, b = j + dj, key = `${a},${b}`;
      if (seen.has(key)) continue;
      const x = a * stepM, z = b * stepM;
      if (!within(x, z) || !leftAlone(x, z) || !free(x, z)) continue;
      seen.add(key);
      todo.push([a, b]);
    }
  }
  return out;
}

/** The three steps' own answer for a walker standing at a place, not in the escape: the code under test, as it is. */
const probe = new WalkSimulation(config.seed, HZ);
let stepsDiffer = 0;
function backInCampAt(x: number, z: number): boolean {
  probe.state.mechanisms.escapeActive = false;
  probe.state.walker.x = x;
  probe.state.walker.z = z;
  const [a, b, c] = RETURN_ACTS.map((act) => LIVE_STATE_STEPS[act](probe.state));
  if (a !== b || a !== c) stepsDiffer++;
  return a;
}
/** The camp's sand a walker can come to from the start, in front of the face line, on a 0.05 m grid (made once). */
const FLOOD_STEP = 0.05;
let floodOnce: [number, number][] | null = null;
const campSand = (): [number, number][] => (floodOnce ??= flood(START, FLOOD_STEP, campSide));
const box = (places: [number, number][]): string => {
  if (!places.length) return 'none';
  const xs = places.map((p) => p[0]), zs = places.map((p) => p[1]);
  return `x ${f2(Math.min(...xs))} to ${f2(Math.max(...xs))}, z ${f2(Math.min(...zs))} to ${f2(Math.max(...zs))}`;
};

/** A walker on the live step at a place, with the layout's solids; every state id written on the way is kept. */
function walkerAt(x: number, z: number, yaw = 0) {
  const sim = new WalkSimulation(config.seed, HZ);
  const w = sim.state.walker;
  const y = floorHeightAt(x, z);
  Object.assign(w, { x, y, z, eyeY: y + EYE, yaw, pitch: 0 });
  sim.state.areaId = '1';
  const ids: { id: string; area: string; at: [number, number] }[] = [{ id: sim.state.stateId, area: sim.state.areaId, at: [x, z] }];
  const step = (input: Partial<LiveMoveInput>): void => {
    stepLiveTicks(sim, COLLIDERS, live, { forward: 0, right: 0, turn: 0, run: false, ...input }, 1);
    if (sim.state.stateId !== ids[ids.length - 1].id) ids.push({ id: sim.state.stateId, area: sim.state.areaId, at: [w.x, w.z] });
  };
  return { sim, w, step, ids };
}
/** The yaw that walks toward a direction of the floor plan (forward is [-sin yaw, -cos yaw]). */
const yawToward = (dx: number, dz: number): number => Math.atan2(-dx, -dz);

describe('back in the dig camp goes by the cliff face (Ruling 538pv item 2)', () => {
  it('nowhere on the floor plan is a walker "back in the camp" where the area reads other than the camp', () => {
    const STEP = 0.1;
    let asked = 0;
    const wrong: [number, number][] = [];
    for (let x = -60; x <= 90; x += STEP) {
      for (let z = -130; z <= 100; z += STEP) {
        asked++;
        if (backInCampAt(x, z) && areaIdAtPosition(x, z) !== '1') wrong.push([x, z]);
      }
    }
    say(`the floor plan x -60 to 90, z -130 to 100 at ${STEP} m: ${asked} places asked; "back in the camp" where the area is not 1: ${wrong.length} (${f2(wrong.length * STEP * STEP)} m2; ${box(wrong)})`);
    expect(wrong.length).toBe(0);
    expect(stepsDiffer, 'the three steps answer alike').toBe(0);
  });

  it(`on the camp's sand a walker can come to, "back in the camp" is said ${LIVE_STATE_CAMP_RETURN_M} m in front of the cliff face and not before, at any z`, () => {
    const STEP = FLOOD_STEP;
    const places = campSand();
    const cell = STEP * STEP;
    const deep = places.filter(([x, z]) => inFrontM(x, z) > LIVE_STATE_CAMP_RETURN_M + STEP);
    const near = places.filter(([x, z]) => inFrontM(x, z) < LIVE_STATE_CAMP_RETURN_M - STEP);
    const deepNotSaid = deep.filter(([x, z]) => !backInCampAt(x, z));
    const nearSaid = near.filter(([x, z]) => backInCampAt(x, z));
    const notSaid = places.filter(([x, z]) => !backInCampAt(x, z));
    const deepest = deepNotSaid.reduce((m, [x, z]) => Math.max(m, inFrontM(x, z)), 0);
    say(`flood ${STEP} m from the start, in front of the face line: ${places.length} places (${f2(places.length * cell)} m2), all area 1: ${places.every(([x, z]) => areaIdAtPosition(x, z) === '1')}`);
    say(`"back in the camp" not said: ${notSaid.length} places (${f2(notSaid.length * cell)} m2; ${box(notSaid)})`);
    say(`more than ${LIVE_STATE_CAMP_RETURN_M} m in front of the face: ${deep.length} places (${f2(deep.length * cell)} m2); not said on ${deepNotSaid.length} of them (${f2(deepNotSaid.length * cell)} m2; ${box(deepNotSaid)}; the deepest ${f2(deepest)} m in front of the face)`);
    say(`less than ${LIVE_STATE_CAMP_RETURN_M} m in front of the face: ${near.length} places (${f2(near.length * cell)} m2); said on ${nearSaid.length} of them (${f2(nearSaid.length * cell)} m2; ${box(nearSaid)})`);
    expect(places.length).toBeGreaterThan(150000);
    expect(deepNotSaid.length).toBe(0);
    expect(nearSaid.length).toBe(0);
  });

  it('a walker who has gone into the canyon and comes back out, then east onto the camp\'s sand more than 3 m in front of the face without ever reaching z 30.553, is written back at camp_arrival', () => {
    const [ox, oz] = campSandWorld(0, 0);
    const [bx, bz] = campSandWorld(0, 1);
    const outward: [number, number] = [bx - ox, bz - oz]; // one metre out from the face
    const from: [number, number] = [MOUTH[0] + outward[0] * 1.0, MOUTH[1] + outward[1] * 1.0];
    const { sim, w, step, ids } = walkerAt(from[0], from[1], yawToward(-outward[0], -outward[1]));
    let frames = 0;
    while (inFrontM(w.x, w.z) > -2.0 && frames < 30 * HZ) { step({ forward: 1 }); frames++; }
    expect(sim.state.stateId).toBe('front_canyon_entry');
    // back out through the gap to half a metre in front of the face
    w.yaw = yawToward(outward[0], outward[1]);
    frames = 0;
    while (inFrontM(w.x, w.z) < 0.5 && frames < 30 * HZ) { step({ forward: 1 }); frames++; }
    expect(inFrontM(w.x, w.z)).toBeGreaterThanOrEqual(0.5);
    expect(sim.state.stateId).toBe('front_canyon_entry');
    // then toward the place of the camp's sand he can come to that lies deepest in front of the face while no more
    // than 1 m over the z of the gap: the camp's own sand east of the gap, where the old rule's z is never reached
    const goal = campSand()
      .filter(([, z]) => z <= MOUTH[1] + 1.0)
      .reduce((best, p) => (inFrontM(p[0], p[1]) > inFrontM(best[0], best[1]) ? p : best));
    let highestZ = w.z;
    frames = 0;
    while (Math.hypot(goal[0] - w.x, goal[1] - w.z) > 0.2 && frames < 30 * HZ) {
      w.yaw = yawToward(goal[0] - w.x, goal[1] - w.z);
      step({ forward: 1 });
      highestZ = Math.max(highestZ, w.z);
      frames++;
    }
    for (let t = 0; t < HZ; t++) step({});
    say(`out of the gap and east to [${f2(goal[0])}, ${f2(goal[1])}] (${f3(inFrontM(goal[0], goal[1]))} m in front of the face, ${f2(goal[0] - MOUTH[0])} m east of the gap's middle): stands at [${f2(w.x)}, ${f2(w.z)}] after ${frames} frames, ${f3(inFrontM(w.x, w.z))} m in front of the face, z ${f2(w.z - MOUTH[1])} m from the z of the gap; highest z on the way ${f3(highestZ)} (the old rule asked for more than ${f3(MOUTH[1] + LIVE_STATE_CAMP_RETURN_M)}); area ${sim.state.areaId}; ids ${ids.map((s) => s.id).join(' > ')}`);
    expect(Math.hypot(goal[0] - w.x, goal[1] - w.z)).toBeLessThanOrEqual(0.2);
    expect(inFrontM(w.x, w.z)).toBeGreaterThan(LIVE_STATE_CAMP_RETURN_M + 1.0);
    expect(highestZ).toBeLessThan(MOUTH[1] + LIVE_STATE_CAMP_RETURN_M);
    expect(sim.state.areaId).toBe('1');
    expect(ids.map((s) => s.id)).toEqual(['camp_arrival', 'front_canyon_entry', 'camp_arrival']);
  });
});
