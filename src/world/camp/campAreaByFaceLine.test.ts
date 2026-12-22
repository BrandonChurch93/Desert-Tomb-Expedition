// The dig camp's sand reads as the dig camp (Ruling 538ox item 3, lead, Dec 22, 2026): "The z-only split (camp sand
// reading as area 2, front_canyon_entry). Yours, as its own piece ... write the failing test and save its failing
// log BEFORE any fix, then the smallest fix ... Say plainly which other areas' lookups the change can touch and show
// they read the same before and after."
//
// world/layout.json turns the camp 35 degrees, so its cliff face, with the canyon gap in it, does not run along one z.
// `areaIdAtPosition` (src/scenes/colliders.ts) parted the camp from the canyon by z alone (z > 28.553), and the
// walk's states did the same (src/walk/live-states.ts, `outOfCamp`): east of the gap a walker on the camp's own sand,
// in front of the face, read as area 2 and was written down as `front_canyon_entry` without having left the camp.
//
// Everything here is the layout's numbers and the live step in node. No picture is opened. Not a headset.
import { describe, expect, it } from 'vitest';
import config from '../../../config/showcase.json';
import { areaIdAtPosition, buildLayoutColliders, floorHeightAt, LAYOUT_AREAS, resolveHorizontalCollision, type BoxCollider } from '../../scenes/colliders';
import { WalkSimulation } from '../../walk/simulation';
import { liveNumbers, stepLiveTicks, type LiveMoveInput } from '../../walk/live-step';
import { CAMP_SAND_HALF_OUT_M, campSandLocal, campSandWorld, keepOnCampSand } from './campSandEdge';

const live = liveNumbers(config);
const HZ = config.clock.tickHz;
const RADIUS = config.walk.bodyWidthM * 0.5;
const EYE = config.walk.eyeHeightM;
const CAMP = LAYOUT_AREAS.find((area) => area.id === '1')!;
const START: [number, number] = [CAMP.path[0].p[0], CAMP.path[0].p[2]];
const MOUTH: [number, number] = [CAMP.doors[0].centre[0], CAMP.doors[0].centre[2]];
const GAP_HALF_M = CAMP.doors[0].width / 2;
const f2 = (v: number): string => v.toFixed(2);
const f3 = (v: number): string => v.toFixed(3);
const say = (line: string): void => console.log(`CAMPAREA ${line}`);

/** How far a place lies in front of the line of the cliff face (the camp's side), in metres; behind it, below 0. */
const inFrontM = (x: number, z: number): number => campSandLocal(x, z)[1] + CAMP_SAND_HALF_OUT_M;
/** On the camp's side of the face line: the side `keepOnCampSand` keeps (src/world/camp/campSandEdge.ts). */
const campSide = (x: number, z: number): boolean => inFrontM(x, z) >= 0;
/** The lookup as it stood before this piece, word for word: the areas parted by z alone. */
function areaByZAlone(x: number, z: number): string {
  if (z > 28.553) return '1';
  if (z > 0.0) return '2';
  if (z > -28.0) return '3';
  if (z >= -42.25 && z <= -37.25 && x >= 5.0) return '4a';
  if (z > -53.5) return '4';
  if (z > -65.5) return '5';
  if (z > -70.1) return '6';
  if (z > -104.75) return '7';
  return '8';
}

const COLLIDERS = buildLayoutColliders() as BoxCollider[];
/** The body's round stands clear of every solid of the layout as it is built (the tomb's door shut). */
const free = (x: number, z: number): boolean =>
  resolveHorizontalCollision(x, floorHeightAt(x, z), z, RADIUS, EYE, COLLIDERS).collidedWith.length === 0;
/** The camp's edge leaves the place as it came. */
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

describe('the dig camp\'s sand reads as the dig camp, at any z (Ruling 538ox item 3)', () => {
  it('every place of the camp\'s sand a walker can come to from the start, in front of the cliff face, is area 1', () => {
    const STEP = 0.05;
    const places = flood(START, STEP, campSide);
    const other = places.filter(([x, z]) => areaIdAtPosition(x, z) !== '1');
    const xs = other.map((p) => p[0]), zs = other.map((p) => p[1]);
    say(`flood ${STEP} m from the start, in front of the face line: ${places.length} places (${f2(places.length * STEP * STEP)} m2); ${other.length} read an area other than 1 (${f2(other.length * STEP * STEP)} m2)${other.length ? `, x ${f2(Math.min(...xs))} to ${f2(Math.max(...xs))}, z ${f2(Math.min(...zs))} to ${f2(Math.max(...zs))}, read as ${[...new Set(other.map(([x, z]) => areaIdAtPosition(x, z)))].join(',')}` : ''}`);
    expect(places.length).toBeGreaterThan(150000);
    // the sand east of the gap, where the face runs below the z of the gap, is among them
    expect(places.some(([x, z]) => z < MOUTH[1] - 1.0 && x > MOUTH[0] + GAP_HALF_M)).toBe(true);
    expect(other.length).toBe(0);
  });

  it('from the start, W and Shift held 60 s on the heading that ends east of the gap: he is on the camp\'s sand, in area 1, and no canyon state is written', () => {
    const { sim, w, step, ids } = walkerAt(START[0], START[1], (30 * Math.PI) / 180);
    const areas = new Set<string>();
    for (let t = 0; t < 60 * HZ; t++) {
      step({ forward: 1, run: true });
      areas.add(sim.state.areaId);
    }
    say(`heading 30 deg, 60 s: ends [${f2(w.x)}, ${f2(w.z)}], ${f3(inFrontM(w.x, w.z))} m in front of the face line, ${f2(MOUTH[1] - w.z)} m below the z of the gap; area ${sim.state.areaId}; areas on the way ${[...areas].join(',')}; states ${ids.map((s) => `${s.area}/${s.id}`).join(' > ')}`);
    expect(campSide(w.x, w.z)).toBe(true);
    expect(leftAlone(w.x, w.z)).toBe(true);
    expect(w.z).toBeLessThan(MOUTH[1]); // the spot the old lookup misread: below the z of the gap
    expect(sim.state.areaId).toBe('1');
    expect([...areas]).toEqual(['1']);
    expect(ids.map((s) => s.id)).not.toContain('front_canyon_entry');
    expect(sim.state.danger.setBackCount).toBe(0);
  });

  it('`front_canyon_entry` is written once he is behind the cliff face, not before: through the gap\'s middle, along its east side and along its west side', () => {
    const [ax, az] = campSandWorld(1, 0), [ox, oz] = campSandWorld(0, 0);
    const along: [number, number] = [ax - ox, az - oz]; // one metre along the face, on the floor plan
    const [bx, bz] = campSandWorld(0, 1);
    const outward: [number, number] = [bx - ox, bz - oz]; // one metre out from the face
    const offset = GAP_HALF_M - RADIUS - 0.25; // beside the gap's wall, a quarter metre clear of it
    for (const [name, off] of [['middle', 0], ['east side', offset], ['west side', -offset]] as [string, number][]) {
      const from: [number, number] = [MOUTH[0] + along[0] * off + outward[0] * 3, MOUTH[1] + along[1] * off + outward[1] * 3];
      const { sim, w, step, ids } = walkerAt(from[0], from[1], yawToward(-outward[0], -outward[1]));
      let frames = 0;
      while (inFrontM(w.x, w.z) > -2.0 && frames < 30 * HZ) { step({ forward: 1 }); frames++; }
      const entry = ids.find((s) => s.id === 'front_canyon_entry');
      say(`the gap's ${name} (${f2(off)} m along the face from its middle): from [${f2(from[0])}, ${f2(from[1])}] 3 m in front, walked ${frames} frames to [${f2(w.x)}, ${f2(w.z)}], ${f3(-inFrontM(w.x, w.z))} m behind the face; front_canyon_entry written at ${entry ? `[${f3(entry.at[0])}, ${f3(entry.at[1])}], ${f3(-inFrontM(entry.at[0], entry.at[1]))} m behind the face, area ${entry.area}` : 'no place'}; ends area ${sim.state.areaId}, ${sim.state.stateId}`);
      expect(inFrontM(w.x, w.z), name).toBeLessThanOrEqual(-2.0);
      expect(entry, name).toBeDefined();
      expect(campSide(entry!.at[0], entry!.at[1]), `${name}: written on the camp's side`).toBe(false);
      expect(entry!.area, name).toBe('2');
      // and no later than a body's width behind the face
      expect(-inFrontM(entry!.at[0], entry!.at[1]), name).toBeLessThanOrEqual(2 * RADIUS + GAP_HALF_M);
      expect(sim.state.areaId, name).toBe('2');
      expect(sim.state.stateId, name).toBe('front_canyon_entry');
    }
  });

  it('through the gap and back out the walk reads as it did: area 2 and `front_canyon_entry` 1 m inside, area 1 again on the camp\'s path', () => {
    const { sim, w, step } = walkerAt(START[0], START[1]);
    let frames = 0;
    while (w.z > MOUTH[1] - 1.0 && frames < 60 * HZ) {
      w.yaw = yawToward(MOUTH[0] - w.x, MOUTH[1] - 1.5 - w.z);
      step({ forward: 1, run: true });
      frames++;
    }
    say(`start to 1 m inside the gap: ${frames} frames, stands [${f2(w.x)}, ${f2(w.z)}], area ${sim.state.areaId}, ${sim.state.stateId}`);
    expect(sim.state.areaId).toBe('2');
    expect(sim.state.stateId).toBe('front_canyon_entry');
    const lamp = CAMP.path[3].p;
    let back = 0;
    while (Math.hypot(lamp[0] - w.x, lamp[2] - w.z) > 1.5 && back < 60 * HZ) {
      w.yaw = yawToward(lamp[0] - w.x, lamp[2] - w.z);
      step({ forward: 1, run: true });
      back++;
    }
    say(`back out to the table: ${back} frames, stands [${f2(w.x)}, ${f2(w.z)}], area ${sim.state.areaId}, ${sim.state.stateId}`);
    expect(Math.hypot(lamp[0] - w.x, lamp[2] - w.z)).toBeLessThanOrEqual(1.5);
    expect(sim.state.areaId).toBe('1');
    expect(sim.state.stateId).not.toBe('front_canyon_entry');
  });
});

describe('the other areas\' lookups read as they did (Ruling 538ox item 3)', () => {
  it('every doorway, path point and box corner of every area reads the area it read by z alone, and each doorway reads a named area', () => {
    /** What each area's doorways read, written out: [area, door, x, z, the area the lookup gives]. */
    const DOORWAYS: readonly [string, number, number, number, string][] = [
      ['1', 0, 4.589, 28.553, '2'],
      ['2', 0, 4.589, 28.553, '2'], ['2', 1, 0, 10, '2'], ['2', 2, 0, 0, '3'],
      ['3', 0, 0, -28, '4'],
      ['4', 0, 0, -53, '4'], ['4', 1, 5.3, -39.75, '4a'],
      ['4a', 0, 5.3, -39.75, '4a'],
      ['5', 0, 0, -54, '5'], ['5', 1, 0, -65, '5'],
      ['6', 0, 0, -66, '6'], ['6', 1, 0, -70, '6'],
      ['7', 0, 0, -70.2, '7'], ['7', 1, 0, -104.5, '7'],
      ['8', 0, 0, -105, '8'],
    ];
    let doors = 0;
    for (const area of LAYOUT_AREAS) {
      (area.doors ?? []).forEach((door, i) => {
        const row = DOORWAYS.find((d) => d[0] === area.id && d[1] === i);
        expect(row, `area ${area.id} door ${i} "${door.name}" is in the list`).toBeDefined();
        expect([door.centre[0], door.centre[2]], `area ${area.id} door ${i}`).toEqual([row![2], row![3]]);
        expect(areaIdAtPosition(door.centre[0], door.centre[2]), `area ${area.id} door ${i} "${door.name}"`).toBe(row![4]);
        doors++;
      });
    }
    expect(doors).toBe(DOORWAYS.length);
    let named = 0;
    const differ: string[] = [];
    for (const area of LAYOUT_AREAS) {
      const spots: [number, number][] = [
        ...(area.path ?? []).map((stop): [number, number] => [stop.p[0], stop.p[2]]),
        ...(area.doors ?? []).map((door): [number, number] => [door.centre[0], door.centre[2]]),
        ...(area.openings ?? []).map((o): [number, number] => [o.centre[0], o.centre[2]]),
        [area.bounds.min[0], area.bounds.min[2]], [area.bounds.max[0], area.bounds.min[2]],
        [area.bounds.min[0], area.bounds.max[2]], [area.bounds.max[0], area.bounds.max[2]],
      ];
      for (const [x, z] of spots) {
        named++;
        if (areaIdAtPosition(x, z) !== areaByZAlone(x, z)) differ.push(`area ${area.id} [${x}, ${z}]: ${areaByZAlone(x, z)} by z alone, now ${areaIdAtPosition(x, z)}, ${f3(inFrontM(x, z))} m in front of the face`);
      }
    }
    say(`${doors} doorways read as listed; ${named} path points, doorways, openings and box corners of the ${LAYOUT_AREAS.length} areas: ${differ.length} read another area than by z alone${differ.length ? `: ${differ.join('; ')}` : ''}`);
    expect(differ).toEqual([]);
  });

  it('on a grid over the whole floor plan the lookup differs from z alone only in front of the camp\'s cliff face at the z of the gap or below it, and nowhere at or below z 0', () => {
    let places = 0, same = 0, toCamp = 0, toCanyon = 0, elsewhere = 0, atOrBelowZero = 0;
    for (let i = -480; i <= 640; i++) for (let j = -480; j <= 640; j++) {
      const x = i * 0.25, z = j * 0.25;
      places++;
      const was = areaByZAlone(x, z), now = areaIdAtPosition(x, z);
      if (was === now) { same++; continue; }
      if (z <= 0) atOrBelowZero++;
      if (was === '2' && now === '1' && campSide(x, z) && z > 0 && z <= 28.553) toCamp++;
      else if (was === '1' && now === '2' && !campSide(x, z) && z > 28.553) toCanyon++;
      else elsewhere++;
    }
    say(`grid 0.25 m, x and z from -120 to 160: ${places} places, ${same} read as by z alone; ${toCamp} read 1 where z alone read 2 (in front of the face, z 28.553 or less); ${toCanyon} read 2 where z alone read 1 (behind the face, z over 28.553); ${elsewhere} differ any other way; ${atOrBelowZero} differ at or below z 0`);
    expect(places).toBe(1121 * 1121);
    expect(elsewhere).toBe(0);
    expect(toCanyon).toBe(0);
    expect(atOrBelowZero).toBe(0);
  });

  it('the canyon and the court, walked from the bend with the tomb\'s door shut: every place behind the cliff face is area 2', () => {
    const STEP = 0.1;
    const bend = LAYOUT_AREAS.find((area) => area.id === '2')!.path[1].p;
    const places = flood([bend[0], bend[2]], STEP, (x, z) => !campSide(x, z) && z > 0.05);
    const other = places.filter(([x, z]) => areaIdAtPosition(x, z) !== '2');
    const byZ = places.filter(([x, z]) => areaByZAlone(x, z) !== '2');
    const zs = places.map((p) => p[1]);
    say(`flood ${STEP} m from the bend [${bend[0]}, ${bend[2]}], behind the face line: ${places.length} places (${f2(places.length * STEP * STEP)} m2), z ${f2(Math.min(...zs))} to ${f2(Math.max(...zs))}; ${other.length} read an area other than 2${other.length ? ` (${f2(other.length * STEP * STEP)} m2, up to ${f3(Math.max(...other.map(([x, z]) => -inFrontM(x, z))))} m behind the face)` : ''}; by z alone ${byZ.length} did`);
    expect(places.length).toBeGreaterThan(1000);
    expect(Math.min(...zs)).toBeLessThan(2); // down to the tomb's door
    // none worse than by z alone
    expect(other.length).toBeLessThanOrEqual(byZ.length);
    for (const [x, z] of other) expect(areaByZAlone(x, z), `[${x}, ${z}]`).toBe('1');
  });
});
