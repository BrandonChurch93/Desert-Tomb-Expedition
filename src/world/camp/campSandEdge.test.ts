// The edge of the dig camp's sand, in hand-driven play (restart brief, Dec 21, 2026: "Game and mechanics first";
// kit line 77: "Hand-driven play means only what a person's input can reach: the live step and interact paths on
// desktop keys and headset hands").
// Found on Dec 22, 2026 by walking the camp on the live step: nothing held the walker on the camp's drawn sand. From
// the start he ran 156 m in 60 s on a straight line, round the ends of the cliffs and on outside the tomb's walls.
// The first edge kept him on the layout's slab. The slab's floor is level and the drawn sand is not: dunes up to
// 1.99 m stand on it, and he walked through them at eye height.
// Ruling 538ov (Dec 22, 2026): "option (b). The walker stops at the dune feet and stays on level sand." Its proof:
// "the same 24-heading test, plus 0 places inside the walkable area where the drawn sand stands more than 0.05 m
// above the floor". Its terms: the edge follows the dune feet; it never blocks the camp apron, the path corridor or
// the canyon gap.
// The drawn sand here is the model itself (public/assets/camp/camp_sand_dunes.glb, read by the loader class the
// browser uses and mended by the camp loader's own function, as the browser mends it).
// These tests walk the live step alone, in node: no page, no headset and no emulator. Nothing here is a headset's
// number.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { beforeAll, describe, expect, it } from 'vitest';
import config from '../../../config/showcase.json';
import { buildLayoutColliders, floorHeightAt, LAYOUT_AREAS, resolveHorizontalCollision, type BoxCollider } from '../../scenes/colliders';
import { WalkSimulation } from '../../walk/simulation';
import { dropHeldLive, interactLive, liveNumbers, stepLiveTicks, type LiveMoveInput } from '../../walk/live-step';
import { healCampCanyonApproachSandCrease } from './loader';
import { CAMP_SAND_GROUND } from './spec';
import { CAMP_SAND_HALF_ALONG_M, CAMP_SAND_HALF_OUT_M, campSandLocal, campSandWorld, keepOnCampSand } from './campSandEdge';

const live = liveNumbers(config);
const HZ = config.clock.tickHz;
const RADIUS = config.walk.bodyWidthM * 0.5;
const EYE = config.walk.eyeHeightM;
const CAMP = LAYOUT_AREAS.find((area) => area.id === '1')!;
const FRONT = LAYOUT_AREAS.find((area) => area.id === '2')!;
const START: [number, number] = [CAMP.path[0].p[0], CAMP.path[0].p[2]];
const MOUTH: [number, number] = [CAMP.doors[0].centre[0], CAMP.doors[0].centre[2]];
const FLOOR_Y = CAMP.bounds.min[1];
/** The ruling's number: the drawn sand may stand this far over the floor where he walks, in metres. */
const LEVEL_M = 0.05;
/** The drawn sand's own apron and path: src/world/camp/geometry.ts (5.8 m round [21.2, 52.8]) and loader.ts (|across| <= 2.6). */
const APRON = { centre: [21.2, 52.8] as [number, number], radiusM: 5.8 };
const CORRIDOR_HALF_M = 2.6;
const EPS = 1e-6;
const f2 = (v: number): string => v.toFixed(2);
const f3 = (v: number): string => v.toFixed(3);
const say = (line: string): void => console.log(`SANDEDGE ${line}`);

// ---- the drawn sand, from the model ----
const GRID = { cols: 69, rows: 61 };
const CELL_ALONG = (2 * CAMP_SAND_HALF_ALONG_M) / (GRID.cols - 1);
const CELL_OUT = (2 * CAMP_SAND_HALF_OUT_M) / (GRID.rows - 1);
interface DrawnSand {
  /** Every point of the mended model, in the world. */
  points: [number, number, number][];
  /** How far the drawn sand stands over the floor at a place, in metres; NaN off the model. */
  over: (x: number, z: number) => number;
}
let sand: DrawnSand;

async function loadDrawnSand(): Promise<DrawnSand> {
  const file = readFileSync(resolve(__dirname, '../../../public/assets/camp/camp_sand_dunes.glb'));
  const data = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer;
  const gltf = await new GLTFLoader().parseAsync(data, '');
  let mesh: THREE.Mesh | null = null;
  gltf.scene.traverse((o) => { if (o instanceof THREE.Mesh) mesh = o; });
  if (!mesh) throw new Error('camp_sand_dunes.glb holds no mesh');
  const dune: THREE.Mesh = mesh;
  if (!healCampCanyonApproachSandCrease(dune)) throw new Error('the camp loader did not mend the dunes');
  dune.updateMatrixWorld(true);
  const pos = dune.geometry.getAttribute('position');
  const points: [number, number, number][] = [];
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(dune.matrixWorld);
    points.push([v.x, v.y, v.z]);
  }
  // its triangles, kept by the cell of the slab's frame their middle lies in
  const index = dune.geometry.getIndex();
  const triangles = (index ? index.count : pos.count) / 3;
  const byCell = new Map<number, [number, number, number][]>();
  const cellKey = (along: number, out: number): number =>
    Math.floor((out + CAMP_SAND_HALF_OUT_M) / CELL_OUT) * 1000 + Math.floor((along + CAMP_SAND_HALF_ALONG_M) / CELL_ALONG);
  for (let t = 0; t < triangles; t++) {
    const tri: [number, number, number] = [0, 1, 2].map((k) => (index ? index.getX(3 * t + k) : 3 * t + k)) as [number, number, number];
    const mx = (points[tri[0]][0] + points[tri[1]][0] + points[tri[2]][0]) / 3;
    const mz = (points[tri[0]][2] + points[tri[1]][2] + points[tri[2]][2]) / 3;
    const key = cellKey(...campSandLocal(mx, mz));
    if (!byCell.has(key)) byCell.set(key, []);
    byCell.get(key)!.push(tri);
  }
  const over = (x: number, z: number): number => {
    const [along, out] = campSandLocal(x, z);
    const row = Math.floor((out + CAMP_SAND_HALF_OUT_M) / CELL_OUT), col = Math.floor((along + CAMP_SAND_HALF_ALONG_M) / CELL_ALONG);
    let best = NaN;
    // his own cell and the eight round it, counted in whole cells: a place on a cell's line is found from either side
    for (const dr of [0, -1, 1]) for (const dc of [0, -1, 1]) {
      for (const [a, b, c] of byCell.get((row + dr) * 1000 + col + dc) ?? []) {
        const [ax, ay, az] = points[a], [bx, by, bz] = points[b], [cx, cy, cz] = points[c];
        const det = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
        if (Math.abs(det) < 1e-12) continue; // a triangle with no area on the plan
        const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / det;
        const w = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / det;
        // the model's points are 32-bit numbers: a place on a triangle's side or corner counts as on it (about 0.1 mm)
        if (u < -1e-4 || w < -1e-4 || u + w > 1 + 1e-4) continue;
        const y = u * ay + w * by + (1 - u - w) * cy - FLOOR_Y;
        if (Number.isNaN(best) || y > best) best = y;
      }
    }
    return best;
  };
  return { points, over };
}
beforeAll(async () => { sand = await loadDrawnSand(); });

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
/** The yaw that walks toward a direction of the slab's own frame. */
const yawAlongOut = (along: number, out: number): number => {
  const a = campSandWorld(0, 0), b = campSandWorld(along, out);
  return yawToward(b[0] - a[0], b[1] - a[1]);
};
/** A place the edge leaves as it came. */
const leftAlone = (x: number, z: number): boolean => {
  const kept = keepOnCampSand(x, z);
  return kept[0] === x && kept[1] === z;
};
/** In front of the line of the cliff face: the edge's own side. Behind it the edge leaves every place as it came. */
const inFront = (x: number, z: number): boolean => campSandLocal(x, z)[1] >= -CAMP_SAND_HALF_OUT_M;
/** A place of the walkable area: in front of the face line and left as it came. */
const walkable = (x: number, z: number): boolean => inFront(x, z) && leftAlone(x, z);
/** In front of the cliff face, where the edge leaves him, with the drawn sand no more than 0.05 m over the floor. */
const onLevelSand = (x: number, z: number): boolean =>
  campSandLocal(x, z)[1] >= -CAMP_SAND_HALF_OUT_M - EPS && leftAlone(x, z) && sand.over(x, z) <= LEVEL_M + EPS;
/** Behind the line of the cliff face, in the box of the canyon and the tomb front (area 2 of the layout). */
const inCanyon = (x: number, z: number): boolean =>
  campSandLocal(x, z)[1] < -CAMP_SAND_HALF_OUT_M + RADIUS + EPS &&
  x >= FRONT.bounds.min[0] && x <= FRONT.bounds.max[0] && z >= FRONT.bounds.min[2] && z <= FRONT.bounds.max[2];

describe('the edge of the dig camp sand: the drawn sand and the dune feet', () => {
  it('is the layout\'s own floor, the slab the camp draws, and its near side is the cliff face with the canyon gap in the middle', () => {
    const floor = CAMP.solids.find((solid) => /^Open sand\b/.test(solid.name))!;
    expect(floor.centre).toEqual(CAMP_SAND_GROUND.centre);
    expect(floor.size).toEqual(CAMP_SAND_GROUND.size);
    expect(floor.turn_y_deg).toBe(CAMP_SAND_GROUND.turnYDeg);
    expect(CAMP_SAND_HALF_ALONG_M).toBe(32);
    expect(CAMP_SAND_HALF_OUT_M).toBe(27.5);
    expect(FLOOR_Y).toBe(-1.2);
    const mouth = campSandLocal(MOUTH[0], MOUTH[1]);
    say(`canyon gap in the slab's frame: along ${mouth[0].toFixed(3)}, out ${mouth[1].toFixed(3)} (the near side is out -27.5)`);
    expect(Math.abs(mouth[0])).toBeLessThan(0.01);
    expect(mouth[1]).toBeCloseTo(-CAMP_SAND_HALF_OUT_M, 2);
    // the two frames are each other's inverse
    const back = campSandWorld(...campSandLocal(START[0], START[1]));
    expect(back[0]).toBeCloseTo(START[0], 9);
    expect(back[1]).toBeCloseTo(START[1], 9);
  });

  it('the table of level sand in the code is the model\'s: the cells whose four corners stand no more than 0.05 m over the floor, joined to the start', async () => {
    expect(sand.points.length).toBe(GRID.cols * GRID.rows);
    // the model's points lie on the slab's own grid, row by row
    let off = 0, over = 0, lowest = 0, highest = 0;
    const height = new Float64Array(sand.points.length);
    for (const p of sand.points) {
      const [along, out] = campSandLocal(p[0], p[2]);
      const col = Math.round((along + CAMP_SAND_HALF_ALONG_M) / CELL_ALONG), row = Math.round((out + CAMP_SAND_HALF_OUT_M) / CELL_OUT);
      off = Math.max(off, Math.abs(along - (col * CELL_ALONG - CAMP_SAND_HALF_ALONG_M)), Math.abs(out - (row * CELL_OUT - CAMP_SAND_HALF_OUT_M)));
      height[row * GRID.cols + col] = p[1] - FLOOR_Y;
      if (p[1] - FLOOR_Y > LEVEL_M) over++;
      lowest = Math.min(lowest, p[1] - FLOOR_Y);
      highest = Math.max(highest, p[1] - FLOOR_Y);
    }
    expect(off).toBeLessThan(0.005);
    const level = (row: number, col: number): boolean =>
      row >= 0 && col >= 0 && row < GRID.rows - 1 && col < GRID.cols - 1 &&
      [height[row * GRID.cols + col], height[row * GRID.cols + col + 1], height[(row + 1) * GRID.cols + col], height[(row + 1) * GRID.cols + col + 1]].every((h) => h <= LEVEL_M);
    const [startAlong, startOut] = campSandLocal(START[0], START[1]);
    const first: [number, number] = [Math.floor((startOut + CAMP_SAND_HALF_OUT_M) / CELL_OUT), Math.floor((startAlong + CAMP_SAND_HALF_ALONG_M) / CELL_ALONG)];
    expect(level(...first), 'the start stands on level sand').toBe(true);
    const joined = new Set<number>([first[0] * 1000 + first[1]]);
    const todo: [number, number][] = [first];
    while (todo.length) {
      const [row, col] = todo.pop()!;
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const key = (row + dr) * 1000 + col + dc;
        if (joined.has(key) || !level(row + dr, col + dc)) continue;
        joined.add(key);
        todo.push([row + dr, col + dc]);
      }
    }
    // row by row out from the cliff face: [first level cell, one past the last], one run to a row
    const rows: [number, number][] = [];
    let cells = 0;
    for (let row = 0; row < GRID.rows - 1; row++) {
      const cols = [...joined].filter((key) => Math.floor(key / 1000) === row).map((key) => key % 1000).sort((a, b) => a - b);
      if (!cols.length) continue;
      expect(rows.length, 'the level rows run out from the cliff face with none left out').toBe(row);
      expect(cols[cols.length - 1] - cols[0] + 1, `row ${row} is one run`).toBe(cols.length);
      rows.push([cols[0], cols[cols.length - 1] + 1]);
      cells += cols.length;
    }
    say(`the mended model: ${sand.points.length} points, ${over} of them more than ${LEVEL_M} m over the floor (lowest ${f3(lowest)}, highest ${f3(highest)}); ${cells} level cells joined to the start in ${rows.length} rows, ${f2(cells * CELL_ALONG * CELL_OUT)} m2 of the slab's ${4 * CAMP_SAND_HALF_ALONG_M * CAMP_SAND_HALF_OUT_M}`);
    const baked = await import('./campDuneFeet');
    expect(baked.CAMP_DUNE_FEET_LEVEL_M).toBe(LEVEL_M);
    expect([baked.CAMP_DUNE_GRID_CELLS_ALONG, baked.CAMP_DUNE_GRID_CELLS_OUT]).toEqual([GRID.cols - 1, GRID.rows - 1]);
    expect(baked.CAMP_DUNE_FEET_ROWS.map((run: readonly [number, number]) => [...run]), `the model's rows: ${JSON.stringify(rows)}`).toEqual(rows);
  });

  it('nowhere in the walkable area does the drawn sand stand more than 0.05 m over the floor', () => {
    // every place of the slab on a 0.05 m grid that the edge leaves alone, and every point of the model it leaves alone
    const STEP = 0.05;
    let places = 0, over = 0, highest = -Infinity, offModel = 0, onRim = 0;
    const worst: string[] = [];
    for (let out = -CAMP_SAND_HALF_OUT_M; out <= CAMP_SAND_HALF_OUT_M + EPS; out += STEP) {
      for (let along = -CAMP_SAND_HALF_ALONG_M; along <= CAMP_SAND_HALF_ALONG_M + EPS; along += STEP) {
        const [x, z] = campSandWorld(along, out);
        if (!walkable(x, z)) continue;
        places++;
        let h = sand.over(x, z);
        if (Number.isNaN(h)) {
          // the model's rim along the face line lies a hair inside the slab's (its points are within 5 mm of the grid): read 5 mm in
          const [rx, rz] = campSandWorld(along, out + 0.005);
          h = sand.over(rx, rz);
          if (Number.isNaN(h)) { offModel++; continue; }
          onRim++;
        }
        highest = Math.max(highest, h);
        if (h > LEVEL_M + EPS) { over++; if (worst.length < 6) worst.push(`[${f2(x)}, ${f2(z)}] ${f3(h)}`); }
      }
    }
    let points = 0, pointsOver = 0;
    for (const p of sand.points) {
      if (!walkable(p[0], p[2])) continue;
      points++;
      if (p[1] - FLOOR_Y > LEVEL_M + EPS) pointsOver++;
    }
    say(`walkable area on a ${STEP} m grid: ${places} places (${f2(places * STEP * STEP)} m2), ${over} with the drawn sand more than ${LEVEL_M} m over the floor (highest ${f3(highest)} m), ${onRim} on the model's rim at the face line (read 5 mm in), ${offModel} off the model${worst.length ? `: ${worst.join(' ')}` : ''}; ${points} points of the model in it, ${pointsOver} over`);
    expect(over).toBe(0);
    expect(pointsOver).toBe(0);
    expect(offModel).toBe(0);
    expect(places * STEP * STEP).toBeGreaterThan(400);
    expect(places * STEP * STEP).toBeLessThan(520);
  });

  it('moves no place of the walk: every path point of every area, every camp prop, the door seal and the camp\'s own path with 1 m to either side', () => {
    let points = 0;
    for (const area of LAYOUT_AREAS) {
      for (const stop of area.path ?? []) {
        expect(keepOnCampSand(stop.p[0], stop.p[2]), `${area.id}: ${stop.note}`).toEqual([stop.p[0], stop.p[2]]);
        points++;
      }
    }
    for (const prop of CAMP.solids.filter((solid) => solid.kind === 'prop')) {
      expect(keepOnCampSand(prop.centre[0], prop.centre[2]), prop.name).toEqual([prop.centre[0], prop.centre[2]]);
      expect(onLevelSand(prop.centre[0], prop.centre[2]), prop.name).toBe(true);
      points++;
    }
    expect(keepOnCampSand(0, 1.1)).toEqual([0, 1.1]);
    // the camp's own path, every 0.1 m, and 1 m to either side of it
    let beside = 0;
    const moved: string[] = [];
    for (let i = 0; i + 1 < CAMP.path.length; i++) {
      const a = CAMP.path[i].p, b = CAMP.path[i + 1].p;
      const length = Math.hypot(b[0] - a[0], b[2] - a[2]);
      const side: [number, number] = [-(b[2] - a[2]) / length, (b[0] - a[0]) / length];
      for (let d = 0; d <= length; d += 0.1) {
        for (const s of [-1, -0.5, 0, 0.5, 1]) {
          const x = a[0] + ((b[0] - a[0]) * d) / length + side[0] * s, z = a[2] + ((b[2] - a[2]) * d) / length + side[1] * s;
          beside++;
          if (!leftAlone(x, z)) moved.push(`leg ${i} at ${f2(d)} m, ${s} m aside`);
        }
      }
    }
    say(`${points} path points and camp props, none moved; ${beside} places on the camp's path and up to 1 m beside it, ${moved.length} moved`);
    expect(points).toBeGreaterThan(20);
    expect(moved).toEqual([]);
  });

  it('never blocks the camp apron, the path corridor or the canyon gap: every place of them is left as it came', () => {
    const STEP = 0.1;
    let apron = 0, corridor = 0, gap = 0;
    const moved: string[] = [];
    for (let dx = -APRON.radiusM; dx <= APRON.radiusM; dx += STEP) for (let dz = -APRON.radiusM; dz <= APRON.radiusM; dz += STEP) {
      if (Math.hypot(dx, dz) > APRON.radiusM) continue;
      apron++;
      if (!onLevelSand(APRON.centre[0] + dx, APRON.centre[1] + dz)) moved.push(`apron [${f2(APRON.centre[0] + dx)}, ${f2(APRON.centre[1] + dz)}]`);
    }
    // the corridor: from the cliff face out to the apron, 2.6 m to either side of the gap's line
    const apronOut = campSandLocal(APRON.centre[0], APRON.centre[1])[1];
    for (let out = -CAMP_SAND_HALF_OUT_M + 0.05; out <= apronOut; out += STEP) for (let along = -CORRIDOR_HALF_M; along <= CORRIDOR_HALF_M + EPS; along += STEP) {
      corridor++;
      const [x, z] = campSandWorld(along, out);
      if (!onLevelSand(x, z)) moved.push(`corridor along ${f2(along)}, out ${f2(out)}`);
    }
    // the gap itself and 3 m either side of the face line, as wide as the layout's door
    const half = CAMP.doors[0].width / 2;
    for (let out = -CAMP_SAND_HALF_OUT_M - 3; out <= -CAMP_SAND_HALF_OUT_M + 3; out += 0.05) for (let along = -half; along <= half + EPS; along += 0.05) {
      gap++;
      const [x, z] = campSandWorld(along, out);
      if (!leftAlone(x, z)) moved.push(`gap along ${f2(along)}, out ${f2(out)}`);
    }
    say(`apron (${APRON.radiusM} m round [${APRON.centre}]): ${apron} places; corridor (${CORRIDOR_HALF_M} m either side of the gap's line, face to apron): ${corridor}; gap (${CAMP.doors[0].width} m wide, 3 m either side of the face): ${gap}; moved or not level: ${moved.length}${moved.length ? `: ${moved.slice(0, 6).join('; ')}` : ''}`);
    expect(moved).toEqual([]);
  });

  it('changes no place outside the dig camp: behind the line of the cliff face every place is given back as it came', () => {
    let behind = 0, changed = 0;
    for (let x = -120; x <= 160; x += 1) for (let z = -120; z <= 160; z += 1) {
      if (campSandLocal(x, z)[1] >= -CAMP_SAND_HALF_OUT_M) continue;
      behind++;
      if (!leftAlone(x, z)) changed++;
    }
    // every area but the camp: its path points, its doors and the corners of its box
    let named = 0;
    for (const area of LAYOUT_AREAS.filter((a) => a.id !== '1')) {
      const spots: [number, number][] = [
        ...(area.path ?? []).map((stop): [number, number] => [stop.p[0], stop.p[2]]),
        ...(area.doors ?? []).map((door): [number, number] => [door.centre[0], door.centre[2]]),
        [area.bounds.min[0], area.bounds.min[2]], [area.bounds.max[0], area.bounds.min[2]],
        [area.bounds.min[0], area.bounds.max[2]], [area.bounds.max[0], area.bounds.max[2]],
      ];
      for (const [x, z] of spots) {
        named++;
        if (campSandLocal(x, z)[1] < -CAMP_SAND_HALF_OUT_M) expect(leftAlone(x, z), `area ${area.id} [${x}, ${z}]`).toBe(true);
      }
    }
    say(`behind the face line on a 1 m grid from -120 to 160: ${behind} places, ${changed} changed; ${named} path points, doors and box corners of the other areas`);
    expect(behind).toBeGreaterThan(20000);
    expect(changed).toBe(0);
  });

  it('gives a place on the dunes or past the slab back as the nearest place of the level sand, and gives the same answer each time', () => {
    // every level place on a 0.1 m grid, to measure the nearest by
    const level: [number, number][] = [];
    for (let out = -CAMP_SAND_HALF_OUT_M; out <= CAMP_SAND_HALF_OUT_M; out += 0.1) for (let along = -CAMP_SAND_HALF_ALONG_M; along <= CAMP_SAND_HALF_ALONG_M; along += 0.1) {
      const p = campSandWorld(along, out);
      if (walkable(p[0], p[1])) level.push(p);
    }
    const asked: [number, number][] = [[3, 40], [-50, -4], [90, 90], [10, -20], [-10, -10], [5.7, 6.2], [20, 5], [-25, 12], [0, 20], [-31.5, 26.9], [31.9, -27.4], [4, -15]];
    let farthest = 0;
    for (const [along, out] of asked) {
      const from = campSandWorld(along, out);
      const kept = keepOnCampSand(from[0], from[1]);
      expect(kept, `along ${along}, out ${out}: moved`).not.toEqual(from);
      expect(keepOnCampSand(from[0], from[1])).toEqual(kept);
      expect(onLevelSand(kept[0], kept[1]), `along ${along}, out ${out}: kept on level sand`).toBe(true);
      const moved = Math.hypot(kept[0] - from[0], kept[1] - from[1]);
      const nearest = Math.min(...level.map((p) => Math.hypot(p[0] - from[0], p[1] - from[1])));
      farthest = Math.max(farthest, moved);
      expect(moved, `along ${along}, out ${out}: no level place is nearer`).toBeLessThanOrEqual(nearest + 1e-9);
      expect(moved, `along ${along}, out ${out}: it is the nearest`).toBeGreaterThan(nearest - 0.15);
    }
    say(`${asked.length} places on the dunes or past the slab: each given back as the nearest level place (measured against ${level.length} level places on a 0.1 m grid), moved up to ${f2(farthest)} m`);
    // behind the line of the cliff face: not this file's
    const behind = campSandWorld(60, -40);
    expect(keepOnCampSand(behind[0], behind[1])).toEqual(behind);
  });

  it('reads no wall clock and no random source', () => {
    for (const name of ['campSandEdge.ts', 'campDuneFeet.ts']) {
      const source = readFileSync(resolve(__dirname, name), 'utf8');
      expect(source, name).not.toMatch(/\bDate\b|performance\.|Math\.random|crypto\.|setTimeout|setInterval/);
    }
  });
});

describe('the edge of the dig camp sand: on the live step', () => {
  it('from the start, W and Shift held for 60 s on each of 24 headings: he ends on level sand or in the canyon, never on a dune and never outside', () => {
    const outside: string[] = [];
    let onSand = 0, canyon = 0, farthest = 0, highest = 0;
    for (let k = 0; k < 24; k++) {
      const yaw = (k * 15 * Math.PI) / 180;
      const { sim, w, step } = walkerAt(START[0], START[1], yaw);
      // every tick of the minute: the drawn sand under him
      let overOnTheWay = 0;
      for (let t = 0; t < 60 * HZ; t++) {
        step({ forward: 1, run: true });
        if (campSandLocal(w.x, w.z)[1] >= -CAMP_SAND_HALF_OUT_M) overOnTheWay = Math.max(overOnTheWay, sand.over(w.x, w.z));
      }
      highest = Math.max(highest, overOnTheWay);
      const [along, out] = campSandLocal(w.x, w.z);
      const gone = Math.hypot(w.x - START[0], w.z - START[1]);
      farthest = Math.max(farthest, gone);
      const where = inCanyon(w.x, w.z) ? 'canyon' : onLevelSand(w.x, w.z) ? 'sand' : 'OUTSIDE';
      if (where === 'sand') onSand++;
      if (where === 'canyon') canyon++;
      say(`heading ${k * 15} deg: ends [${f2(w.x)}, ${f2(w.z)}] (along ${f2(along)}, out ${f2(out)}), ${f2(gone)} m from the start, ${where}, drawn sand under him on the way up to ${f3(overOnTheWay)} m over the floor, area ${sim.state.areaId}, ${sim.state.stateId}, set-backs ${sim.state.danger.setBackCount}`);
      if (where === 'OUTSIDE' || overOnTheWay > LEVEL_M + EPS) outside.push(`${k * 15} deg at [${f2(w.x)}, ${f2(w.z)}] ${where}, sand up to ${f3(overOnTheWay)} m`);
      expect(['1', '2'], `heading ${k * 15}`).toContain(sim.state.areaId);
      expect(sim.state.danger.setBackCount).toBe(0);
    }
    say(`24 headings: ${onSand} end on level sand, ${canyon} in the canyon, ${outside.length} outside or on a dune; farthest ${f2(farthest)} m from the start; drawn sand under him at any tick up to ${f3(highest)} m over the floor`);
    expect(outside).toEqual([]);
  });

  it('stops at the foot of a dune, slides along it, and walks back in from there', () => {
    // from the start along the cliff: the dune foot stands a few metres off
    const { w, step } = walkerAt(START[0], START[1], yawAlongOut(1, 0));
    const from = campSandLocal(w.x, w.z);
    step({ forward: 1, run: true }, 10 * HZ);
    const foot = campSandLocal(w.x, w.z);
    say(`from the start (along ${f2(from[0])}, out ${f2(from[1])}) on a run along the cliff for 10 s: stands at along ${f3(foot[0])}, out ${f3(foot[1])}, ${f2(foot[0] - from[0])} m on; drawn sand under him ${f3(sand.over(w.x, w.z))} m over the floor`);
    expect(foot[0] - from[0]).toBeGreaterThan(1.5);
    expect(foot[0] - from[0]).toBeLessThan(8);
    expect(foot[1]).toBeCloseTo(from[1], 6);
    expect(onLevelSand(w.x, w.z)).toBe(true);
    // there he stands still
    expect(step({ forward: 1, run: true }, HZ)).toBeLessThan(1e-9);
    // 0.5 m further on the drawn sand stands higher than the ruling's number: this is the foot
    const past = campSandWorld(foot[0] + 0.5, foot[1]);
    expect(sand.over(past[0], past[1])).toBeGreaterThan(LEVEL_M);
    // at 45 degrees to the foot he slides along it at the part of his speed that lies along it
    w.yaw = yawAlongOut(1, -1);
    const slid = step({ forward: 1, run: true }, HZ / 2);
    const after = campSandLocal(w.x, w.z);
    say(`at 45 degrees to the foot for 0.5 s: ${f3(slid)} m along it (run ${config.walk.runSpeedMps} m/s at 45 deg for 0.5 s = ${f3(config.walk.runSpeedMps * Math.SQRT1_2 * 0.5)}), stands at along ${f3(after[0])}, out ${f3(after[1])}`);
    expect(after[0]).toBeCloseTo(foot[0], 6);
    expect(slid).toBeCloseTo(config.walk.runSpeedMps * Math.SQRT1_2 * 0.5, 3);
    // S (backward) takes him off the foot at once, and a turn toward the start runs him back at his full speed
    w.yaw = yawAlongOut(1, 0);
    expect(step({ forward: -1 }, HZ)).toBeCloseTo(config.walk.walkSpeedMps, 3);
    w.yaw = yawToward(START[0] - w.x, START[1] - w.z);
    const back = step({ forward: 1, run: true }, HZ / 2);
    say(`back toward the start: ${f3(back)} m in 0.5 s (run ${config.walk.runSpeedMps} m/s for 0.5 s = ${f3(config.walk.runSpeedMps * 0.5)})`);
    expect(back).toBeCloseTo(config.walk.runSpeedMps * 0.5, 3);
  });

  it('a headset head\'s own step onto a dune is held the same way', () => {
    const { w, step } = walkerAt(START[0], START[1], yawAlongOut(1, 0));
    step({ forward: 1, run: true }, 10 * HZ);
    const foot = campSandLocal(w.x, w.z);
    step({ forward: -1 }, HZ / 2);
    const inside = campSandLocal(w.x, w.z);
    const edge: [number, number] = [w.x, w.z];
    const beyond = campSandWorld(inside[0] + 4, inside[1]);
    step({ headShift: [beyond[0] - edge[0], beyond[1] - edge[1]] });
    const now = campSandLocal(w.x, w.z);
    say(`head stepped 4 m toward the dune from ${f2(foot[0] - inside[0])} m inside its foot: stands at along ${f3(now[0])}, out ${f3(now[1])} (the foot is at along ${f3(foot[0])})`);
    expect(now[0]).toBeCloseTo(foot[0], 6);
    expect(now[1]).toBeCloseTo(inside[1], 6);
  });

  it('the way through the canyon gap is open in both directions: from the start through the gap, and back out to the start', () => {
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
    // and back out, to the place on the camp's own path 15 m from the gap
    const lamp = CAMP.path[3].p;
    const leg = Math.hypot(lamp[0] - MOUTH[0], lamp[2] - MOUTH[1]);
    const mark: [number, number] = [MOUTH[0] + ((lamp[0] - MOUTH[0]) * 15) / leg, MOUTH[1] + ((lamp[2] - MOUTH[1]) * 15) / leg];
    const straight = Math.hypot(mark[0] - w.x, mark[1] - w.z);
    let back = 0;
    while (Math.hypot(mark[0] - w.x, mark[1] - w.z) > 0.1 && back < 60 * HZ) {
      w.yaw = yawToward(mark[0] - w.x, mark[1] - w.z);
      step({ forward: 1, run: true });
      back++;
    }
    say(`back out to the camp's path 15 m from the gap [${f2(mark[0])}, ${f2(mark[1])}]: ${back} frames (${f2(back / HZ)} s) for ${f2(straight)} m in a straight line, stands [${f2(w.x)}, ${f2(w.z)}], area ${sim.state.areaId}, ${sim.state.stateId}`);
    expect(Math.hypot(mark[0] - w.x, mark[1] - w.z)).toBeLessThanOrEqual(0.1);
    expect(back / HZ).toBeLessThan((straight / config.walk.runSpeedMps) * 1.05 + 0.1);
    expect(onLevelSand(w.x, w.z)).toBe(true);
    expect(sim.state.areaId).toBe('1');
  });

  it('a thing let go with the key at the foot of a dune is taken up again', () => {
    // the tools from the open crate, by the key
    const crate = CAMP.path[2].p;
    const { sim, w, colliders, step } = walkerAt(crate[0], crate[2]);
    for (let i = 0; i < 3; i++) interactLive(sim, live, undefined, { canTakeCampCrateTools: () => true });
    const inv = sim.state.tools.inventory;
    const heldId = (['torch', 'prybar', 'disc'] as const).find((id) => inv[id].location === 'main_hand' || inv[id].location === 'other_hand');
    expect(heldId, 'a tool in a hand after three presses at the crate').toBeDefined();
    // straight out from the cliff to the foot of the dune beyond the camp
    w.yaw = yawAlongOut(0, 1);
    const from = campSandLocal(w.x, w.z);
    step({ forward: 1, run: true }, 30 * HZ);
    const foot = campSandLocal(w.x, w.z);
    expect(foot[1] - from[1]).toBeGreaterThan(3);
    expect(onLevelSand(w.x, w.z)).toBe(true);
    expect(step({ forward: 1, run: true }, HZ)).toBeLessThan(1e-9);
    const let_go = dropHeldLive(sim, colliders, live);
    const dropped = (['torch', 'prybar', 'disc'] as const).find((id) => inv[id].location === 'ground');
    expect(dropped, `let go: ${let_go.action} ${let_go.detail}`).toBeDefined();
    const at = sim.state.tools.positions[dropped!]!;
    const local = campSandLocal(at[0], at[2]);
    say(`at the foot (along ${f2(foot[0])}, out ${f2(foot[1])}) let go of the ${dropped}: it lies at along ${f2(local[0])}, out ${f2(local[1])}, y ${f3(at[1])}, ${f2(Math.hypot(at[0] - w.x, at[2] - w.z))} m from him; the drawn sand there stands ${f3(sand.over(at[0], at[2]))} m over the floor (KNOWN LIMIT: a thing let go facing a dune lies ahead of the foot, where the sand has begun to rise)`);
    expect(Math.abs(local[0])).toBeLessThan(CAMP_SAND_HALF_ALONG_M);
    expect(local[1]).toBeLessThan(CAMP_SAND_HALF_OUT_M);
    const taken = interactLive(sim, live, undefined, { canTakeCampCrateTools: () => true });
    say(`the key again: ${taken.action}, ${taken.detail}`);
    expect(inv[dropped!].location).not.toBe('ground');
  });

  it('the camp is closed: every place a walker can come to from the start is on level sand or in the canyon', () => {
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
      if (inCanyon(x, z)) canyonCells++; else if (onLevelSand(x, z)) sandCells++; else outside.push(`[${f2(x)}, ${f2(z)}]`);
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const a = i + di, b = j + dj, key = `${a},${b}`;
        if (seen.has(key)) continue;
        const nx = a * STEP, nz = b * STEP;
        // a step is taken as the live step takes it: kept on the sand first, then held by the solids.
        // The flood stops at the tomb's threshold (z = 0): the rooms behind the door are not the camp's.
        if (!leftAlone(nx, nz) || nz < 0 || !free(nx, nz)) continue;
        seen.add(key);
        todo.push([a, b]);
      }
    }
    say(`flood from the start on a ${STEP} m grid: ${sandCells} places on level sand (${f2(sandCells * STEP * STEP)} m2), ${canyonCells} in the canyon and the court, ${outside.length} outside or on a dune${outside.length ? `: ${outside.slice(0, 6).join(' ')}` : ''}`);
    expect(outside).toEqual([]);
    expect(sandCells).toBeGreaterThan(6500);
    expect(sandCells).toBeLessThan(8500);
    expect(canyonCells).toBeGreaterThan(100);
  });
});
