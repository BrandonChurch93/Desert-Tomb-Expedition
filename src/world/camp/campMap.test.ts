// The camp's map as a loose thing: taken at the table, carried, let go, laid back, left. Code evidence, not a picture.
// The first block needs nothing outside src/world/camp. The second block is ordinary play through the live step's
// own press and let-go (a fresh walk from the start, no state set by hand); it runs only when the wiring of
// reports/camp/restart-job1-map-wiring.patch is in the tree, and says so when it is not.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import config from '../../../config/showcase.json';
import { buildLayoutColliders, type BoxCollider } from '../../scenes/colliders';
import { ALL_TOOL_IDS, INITIAL_TOOL_POSITIONS, pickUpTool } from '../../hands/tools';
import { WalkSimulation } from '../../walk/simulation';
import { dropHeldLive, interactLive, liveNumbers, stepLiveTicks } from '../../walk/live-step';
import {
  CAMP_MAP_REST,
  campMapCarryPose,
  campMapInitial,
  campMapReachDistance,
  campMapWinsPress,
  carryCampMap,
  dropCampMap,
  isCampMapAtRest,
  isOverCampMapTable,
  takeCampMap,
  type CampMapFields,
} from './campMap';
import { buildMapTableAndPropsGeometry } from './geometry';
import { buildCampUnit, CAMP_DEFAULT_SEED } from './index';
import { splitFlatSheet } from './mapSheet';
import { CAMP_MAP_TABLE } from './spec';

const live = liveNumbers(config);
const colliders = buildLayoutColliders() as BoxCollider[];
const say = (line: string): void => console.log(`CAMPMAP ${line}`);
const f3 = (v: number): string => v.toFixed(3);
const STILL = { forward: 0, right: 0, turn: 0, run: false };
const NO_SHAFT = { bridgeSwingProgress: 0, segmentsBroken: 0 };
/** Where the state table has the walker stand to read the map (src/walk/STATE-TABLE.md, `camp_map_read`). */
const READ_STAND: readonly [number, number] = [24.303, 53.293];

function freshSim(): WalkSimulation {
  return new WalkSimulation(config.seed, config.clock.tickHz);
}

/** Turn (the mouse) to face a place and hold W until within `stopM` of it or the ticks run out. */
function walkTo(sim: WalkSimulation, x: number, z: number, stopM: number, maxTicks = 3600): number {
  const w = sim.state.walker;
  let ticks = 0;
  while (Math.hypot(x - w.x, z - w.z) > stopM && ticks < maxTicks) {
    const want = Math.atan2(-(x - w.x), -(z - w.z));
    stepLiveTicks(sim, colliders, live, { forward: 1, right: 0, turn: 0, run: false, yawDelta: want - w.yaw }, 1);
    ticks++;
  }
  return ticks;
}

function face(sim: WalkSimulation, x: number, z: number): void {
  const w = sim.state.walker;
  stepLiveTicks(sim, colliders, live, { ...STILL, yawDelta: Math.atan2(-(x - w.x), -(z - w.z)) - w.yaw }, 1);
}

/** The points of one mesh of a .glb, read straight from the file. */
function glbGeometry(file: string, node: string): THREE.BufferGeometry {
  const b = readFileSync(file);
  const jsonLen = b.readUInt32LE(12);
  const j = JSON.parse(b.subarray(20, 20 + jsonLen).toString('utf-8'));
  const bin = 20 + jsonLen + 8;
  const n = j.nodes.find((x: { name: string }) => x.name === node);
  const prim = j.meshes[n.mesh].primitives[0];
  const read = (i: number): { a: number[]; size: number } => {
    const acc = j.accessors[i];
    const view = j.bufferViews[acc.bufferView];
    const size = ({ SCALAR: 1, VEC2: 2, VEC3: 3 } as Record<string, number>)[acc.type];
    const bytes = acc.componentType === 5126 ? 4 : acc.componentType === 5125 ? 4 : 2;
    const stride = view.byteStride ?? size * bytes;
    const off = bin + (view.byteOffset ?? 0) + (acc.byteOffset ?? 0);
    const a: number[] = [];
    for (let k = 0; k < acc.count; k++) {
      for (let c = 0; c < size; c++) {
        const p = off + k * stride + c * bytes;
        a.push(acc.componentType === 5126 ? b.readFloatLE(p) : acc.componentType === 5125 ? b.readUInt32LE(p) : b.readUInt16LE(p));
      }
    }
    return { a, size };
  };
  const g = new THREE.BufferGeometry();
  const pos = read(prim.attributes.POSITION);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos.a), 3));
  const uv = read(prim.attributes.TEXCOORD_0);
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv.a), 2));
  g.setIndex(read(prim.indices).a);
  return g;
}

function fields(): CampMapFields {
  return { campMapRead: false, ...campMapInitial() };
}

describe('camp map: the sheet is parted from the rolled maps it is merged with', () => {
  it('in the drawn model (camp_hero.glb) the flat sheet comes away whole and the two rolled maps stay', () => {
    const g = glbGeometry(resolve(__dirname, '../../../public/assets/camp/camp_hero.glb'), 'camp_parchment_map_hero');
    const before = g.index!.count / 3;
    const split = splitFlatSheet(g)!;
    expect(split).not.toBeNull();
    expect(split.sheetTriangles + split.restTriangles).toBe(before);
    expect(split.sheetTriangles).toBeGreaterThan(0);
    expect(split.restTriangles).toBeGreaterThan(split.sheetTriangles);
    const box = split.sheet.boundingBox!;
    const size = box.getSize(new THREE.Vector3());
    say(`drawn model: ${before} triangles = sheet ${split.sheetTriangles} + rest ${split.restTriangles}; sheet centre (${f3(split.centre.x)}, ${f3(split.centre.y)}, ${f3(split.centre.z)}), box ${f3(size.x)} x ${f3(size.y)} x ${f3(size.z)} m`);
    // The constant the walk uses is the sheet's own centre.
    expect(Math.abs(split.centre.x - CAMP_MAP_REST[0])).toBeLessThan(0.002);
    expect(Math.abs(split.centre.y - CAMP_MAP_REST[1])).toBeLessThan(0.002);
    expect(Math.abs(split.centre.z - CAMP_MAP_REST[2])).toBeLessThan(0.002);
    expect(size.y).toBeLessThan(0.03);
    // The sheet's points are about its own centre now; the rest is where it was.
    expect(Math.abs(box.min.x + box.max.x)).toBeLessThan(1e-4);
    expect(split.rest.boundingBox!.getSize(new THREE.Vector3()).y).toBeGreaterThan(0.05);
    expect(split.sheet.getAttribute('uv').count).toBe(split.sheetTriangles * 3);
  });

  it('in the mesh staged in code the same sheet comes away, and a mesh with one piece is left alone', () => {
    const props = buildMapTableAndPropsGeometry('rough');
    const split = splitFlatSheet(props.parchment)!;
    expect(split).not.toBeNull();
    const size = split.sheet.boundingBox!.getSize(new THREE.Vector3());
    say(`staged mesh: sheet ${split.sheetTriangles} triangles, rest ${split.restTriangles}; sheet centre (${f3(split.centre.x)}, ${f3(split.centre.y)}, ${f3(split.centre.z)}), box ${f3(size.x)} x ${f3(size.y)} x ${f3(size.z)} m`);
    expect(split.sheetTriangles).toBe(8 * 4 * 2);
    expect(isOverCampMapTable(split.centre.x, split.centre.z)).toBe(true);
    expect(splitFlatSheet(new THREE.PlaneGeometry(1, 1))).toBeNull();
  });

  it('the camp unit shows the sheet where it is told: at rest, carried, on the floor, gone', () => {
    const unit = buildCampUnit({ seed: CAMP_DEFAULT_SEED, tier: 'rough' });
    const sheet = unit.group.getObjectByName('camp_map_sheet') as THREE.Mesh;
    expect(sheet).toBeDefined();
    const rest = sheet.position.clone();
    expect(isOverCampMapTable(rest.x, rest.z)).toBe(true);
    unit.setMap('main_hand', [20, 0.1, 50], 0.4);
    expect(sheet.position.toArray()).toEqual([20, 0.1, 50]);
    expect(sheet.visible).toBe(true);
    // carried: tipped (its normal no longer straight up)
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(sheet.quaternion);
    expect(up.y).toBeLessThan(0.7);
    expect(up.y).toBeGreaterThan(0.6);
    unit.setMap('ground', [21, -1.19, 55], 1.0);
    expect(new THREE.Vector3(0, 1, 0).applyQuaternion(sheet.quaternion).y).toBeCloseTo(1, 6);
    expect(sheet.position.y).toBeCloseTo(-1.19, 6);
    unit.setMap('out_of_reach', [0, -14, -60], 0);
    expect(sheet.visible).toBe(false);
    unit.setMap('table', CAMP_MAP_REST, 0);
    expect(sheet.visible).toBe(true);
    expect(sheet.position.distanceTo(rest)).toBe(0);
    expect(sheet.quaternion.angleTo(new THREE.Quaternion())).toBe(0);
    unit.dispose();
  });
});

describe('camp map: the rules of taking, carrying and letting go (no wiring needed)', () => {
  it('the nearer thing wins the press; out of reach it is not taken', () => {
    const m = fields();
    const at = { x: READ_STAND[0], y: -1.2, z: READ_STAND[1], yaw: 0 };
    const d = campMapReachDistance(m, at);
    say(`from the state table's reading place the map is ${f3(d)} m off in plan; the pry bar in the crate ${f3(Math.hypot(INITIAL_TOOL_POSITIONS.prybar[0] - at.x, INITIAL_TOOL_POSITIONS.prybar[2] - at.z))} m`);
    expect(campMapWinsPress(m, at, Number.POSITIVE_INFINITY)).toBe(true);
    expect(campMapWinsPress(m, at, d - 0.01)).toBe(false);
    expect(campMapWinsPress(m, { ...at, x: at.x + 4 }, Number.POSITIVE_INFINITY)).toBe(false);
    // a tracked hand: over the sheet's corner it reaches, 0.5 m above it does not
    const corner: [number, number, number] = [CAMP_MAP_REST[0] + 0.3, CAMP_MAP_REST[1] + 0.1, CAMP_MAP_REST[2] + 0.1];
    expect(campMapWinsPress(m, at, Number.POSITIVE_INFINITY, { hand: 'other', at: corner })).toBe(true);
    expect(campMapWinsPress(m, at, Number.POSITIVE_INFINITY, { hand: 'other', at: [corner[0], corner[1] + 0.5, corner[2]] })).toBe(false);
  });

  it('it goes to an empty hand; a full hand sends its thing to ride; two hands that cannot be freed keep it on the table', () => {
    const sim = freshSim();
    const tools = sim.state.tools;
    const w = { x: READ_STAND[0], y: -1.2, z: READ_STAND[1], yaw: 0 };
    let m = fields();
    expect(takeCampMap(tools, m, w, live.eyeHeightM)).toBe('main');
    expect(m.campMapLocation).toBe('main_hand');
    expect(m.campMapRead).toBe(true);
    expect(takeCampMap(tools, m, w, live.eyeHeightM)).toBeNull(); // held already

    m = fields();
    pickUpTool(tools, 'prybar');
    expect(takeCampMap(tools, m, w, live.eyeHeightM)).toBe('other');

    m = fields();
    pickUpTool(tools, 'torch');
    expect(takeCampMap(tools, m, w, live.eyeHeightM)).toBe('main');
    expect(tools.inventory.prybar.location).toBe('rides_at');
    expect(tools.inventory.torch.location).toBe('other_hand');

    // a torch and the mask cannot ride: the map stays
    m = fields();
    tools.inventory.mask.location = 'main_hand';
    expect(takeCampMap(tools, m, w, live.eyeHeightM)).toBeNull();
    expect(m.campMapLocation).toBe('table');
    expect(m.campMapRead).toBe(false);
  });

  it('let go: on the floor ahead, back in its place at the table, beside a solid and not inside it, down the shaft out of reach', () => {
    const tools = freshSim().state.tools;
    const away = { x: 26.5, y: -1.2, z: 58, yaw: 0.6 };
    let m = fields();
    expect(dropCampMap(m, away, colliders, NO_SHAFT)).toBeNull(); // not held
    takeCampMap(tools, m, away, live.eyeHeightM);
    let r = dropCampMap(m, away, colliders, NO_SHAFT)!;
    expect(r.action).toBe('drop');
    expect(m.campMapLocation).toBe('ground');
    expect(Math.hypot(m.campMapPosition[0] - away.x, m.campMapPosition[2] - away.z)).toBeCloseTo(0.75, 6);
    expect(m.campMapPosition[1]).toBeCloseTo(-1.19, 6);

    // at the table, facing it: back in its own place
    const tx = CAMP_MAP_TABLE.centre[0], tz = CAMP_MAP_TABLE.centre[2];
    const stand = { x: READ_STAND[0], y: -1.2, z: READ_STAND[1], yaw: Math.atan2(-(tx - READ_STAND[0]), -(tz - READ_STAND[1])) };
    m = fields();
    takeCampMap(tools, m, stand, live.eyeHeightM);
    expect(isCampMapAtRest(m)).toBe(false);
    r = dropCampMap(m, stand, colliders, NO_SHAFT)!;
    expect(r.action).toBe('place_on_table');
    expect(isCampMapAtRest(m)).toBe(true);
    // at the table with his back to it: on the floor
    takeCampMap(tools, m, stand, live.eyeHeightM);
    r = dropCampMap(m, { ...stand, yaw: stand.yaw + Math.PI }, colliders, NO_SHAFT)!;
    expect(r.action).toBe('drop');

    // a tracked hand over the table lays it there, where the hand is; a hand below the top does not
    m = fields();
    takeCampMap(tools, m, stand, live.eyeHeightM, { hand: 'other', at: [tx, -0.3, tz] });
    expect(m.campMapLocation).toBe('other_hand');
    expect(dropCampMap(m, stand, colliders, NO_SHAFT, { hand: 'main', at: [tx, -0.3, tz] })).toBeNull(); // the wrong hand
    r = dropCampMap(m, stand, colliders, NO_SHAFT, { hand: 'other', at: [tx + 0.35, -0.3, tz] })!;
    expect(r.action).toBe('place_on_table');
    expect(m.campMapLocation).toBe('table');
    expect(isCampMapAtRest(m)).toBe(false);
    expect(isOverCampMapTable(m.campMapPosition[0], m.campMapPosition[2])).toBe(true);
    takeCampMap(tools, m, stand, live.eyeHeightM, { hand: 'other', at: [tx, -0.3, tz] });
    r = dropCampMap(m, stand, colliders, NO_SHAFT, { hand: 'other', at: [tx, -1.0, tz] })!;
    expect(r.action).toBe('drop');
    // let go inside the table's solid: it lies on the floor beside the table, not under its middle
    const out = Math.hypot(m.campMapPosition[0] - tx, m.campMapPosition[2] - tz);
    say(`let go by a hand inside the table: lies (${f3(m.campMapPosition[0])}, ${f3(m.campMapPosition[1])}, ${f3(m.campMapPosition[2])}), ${f3(out)} m from the table's middle`);
    expect(isOverCampMapTable(m.campMapPosition[0], m.campMapPosition[2])).toBe(false);

    // over the open shaft under the blade bridge: out of reach, and not to be taken again
    m = fields();
    const bridge = { x: 0, y: -3.5, z: -58, yaw: 0 };
    takeCampMap(tools, m, bridge, live.eyeHeightM);
    r = dropCampMap(m, { ...bridge, x: 1.6, yaw: -Math.PI / 2 }, colliders, NO_SHAFT)!;
    say(`let go 0.75 m off the bridge's side: ${r.action} (${r.detail}); lies at y ${f3(m.campMapPosition[1])}`);
    expect(r.action).toBe('drop_unreachable');
    expect(campMapReachDistance(m, bridge)).toBe(Number.POSITIVE_INFINITY);
  });

  it('carried: it keeps to the walker; a tool that comes into its hand sends it to the other hand, or to the floor', () => {
    const tools = freshSim().state.tools;
    const w = { x: 30, y: -1.2, z: 60, yaw: 1.1 };
    const m = fields();
    takeCampMap(tools, m, w, live.eyeHeightM);
    const moved = { ...w, x: 33, z: 57, yaw: -0.4 };
    carryCampMap(tools, m, moved, live.eyeHeightM, colliders, NO_SHAFT);
    const pose = campMapCarryPose(moved, live.eyeHeightM, 'main');
    expect(m.campMapPosition).toEqual(pose.position);
    expect(Math.hypot(m.campMapPosition[0] - moved.x, m.campMapPosition[2] - moved.z)).toBeLessThan(0.6);
    pickUpTool(tools, 'prybar'); // into the main hand
    carryCampMap(tools, m, moved, live.eyeHeightM, colliders, NO_SHAFT);
    expect(m.campMapLocation).toBe('other_hand');
    pickUpTool(tools, 'torch'); // into the other hand
    carryCampMap(tools, m, moved, live.eyeHeightM, colliders, NO_SHAFT);
    expect(m.campMapLocation).toBe('ground');
  });
});

const wired = 'campMapLocation' in freshSim().state.mechanisms;
if (!wired) say('NOT WIRED: reports/camp/restart-job1-map-wiring.patch is not in this tree; the ordinary-play block is skipped');

describe.skipIf(!wired)('camp map in ordinary play: a fresh walk, the live press and let-go only', () => {
  it('read at the table, picked up, carried, dropped and left; no message; the tools and the torch as before', () => {
    const sim = freshSim();
    const s = sim.state;
    const m = s.mechanisms as typeof s.mechanisms & CampMapFields;
    const w = s.walker;
    expect(m.campMapLocation).toBe('table');
    expect(m.campMapRead).toBe(false);

    const ticks = walkTo(sim, READ_STAND[0], READ_STAND[1], 0.05);
    const take = interactLive(sim, live);
    say(`walked from the start to the reading place in ${ticks} ticks, stands (${f3(w.x)}, ${f3(w.z)}); press: ${take.action} (${take.detail}); campMapRead ${m.campMapRead}; map ${m.campMapLocation}; tools: ${ALL_TOOL_IDS.map((id) => `${id} ${s.tools.inventory[id].location}`).join(', ')}`);
    expect(take.action).toBe('pickup_map');
    expect(m.campMapRead).toBe(true);
    expect(m.campMapLocation).toBe('main_hand');
    for (const id of ['torch', 'prybar', 'disc'] as const) expect(s.tools.inventory[id].location).toBe('camp_crate');

    // carried 4 m out onto the sand and let go there
    walkTo(sim, 27.5, 57.0, 0.1);
    expect(Math.hypot(m.campMapPosition[0] - w.x, m.campMapPosition[2] - w.z)).toBeLessThan(0.6);
    const before = { x: w.x, z: w.z };
    const drop = dropHeldLive(sim, colliders, live);
    stepLiveTicks(sim, colliders, live, STILL, 120);
    // A twin walks the same way and never touches the map: the messages shown are the same, word for word.
    const twin = freshSim();
    walkTo(twin, READ_STAND[0], READ_STAND[1], 0.05);
    walkTo(twin, 27.5, 57.0, 0.1);
    stepLiveTicks(twin, colliders, live, STILL, 120);
    const shown = (x: WalkSimulation): string[] => [...x.state.tools.activeMessages, ...x.state.tools.doorSealMessages].map((p) => `${p.thing}: ${p.text}`);
    say(`carried to (${f3(before.x)}, ${f3(before.z)}); let go: ${drop.action} (${drop.detail}); map ${m.campMapLocation} at (${f3(m.campMapPosition[0])}, ${f3(m.campMapPosition[1])}, ${f3(m.campMapPosition[2])}); messages 2 s after: ${JSON.stringify(shown(sim))}; the twin that never touched the map: ${JSON.stringify(shown(twin))}`);
    expect(drop.action).toBe('drop');
    expect(m.campMapLocation).toBe('ground');
    expect(twin.state.walker.x).toBe(w.x);
    expect(twin.state.walker.z).toBe(w.z);
    expect(shown(sim)).toEqual(shown(twin));
    expect(shown(sim).filter((t) => /map/i.test(t))).toEqual([]);

    // left there: the tools are taken and the torch is lit as before, and the map still lies where it was let go
    const lay: [number, number, number] = [m.campMapPosition[0], m.campMapPosition[1], m.campMapPosition[2]];
    walkTo(sim, INITIAL_TOOL_POSITIONS.prybar[0], INITIAL_TOOL_POSITIONS.prybar[2], 1.0);
    const presses: string[] = [];
    for (let i = 0; i < 3; i++) {
      presses.push(interactLive(sim, live).action);
      stepLiveTicks(sim, colliders, live, STILL, 30);
    }
    expect(presses).toEqual(['pickup', 'pickup', 'pickup']);
    walkTo(sim, 24.36, 52.154, 1.2);
    const lit = interactLive(sim, live);
    expect(lit.action).toBe('light_torch');
    expect(s.tools.inventory.torch.lit).toBe(true);
    expect(m.campMapPosition).toEqual(lay);
    // far from it for a minute: still no message about it (the tools' reminders are the tools' own)
    walkTo(sim, 24, 40, 0.5);
    stepLiveTicks(sim, colliders, live, STILL, 60 * 60);
    const texts = [...s.tools.activeMessages, ...s.tools.doorSealMessages].map((x) => x.text);
    say(`three presses at the crate: ${presses.join(', ')}; press at the lamp: ${lit.action}; walked ${f3(Math.hypot(lay[0] - w.x, lay[2] - w.z))} m from the map and stood a minute; messages: ${JSON.stringify(texts)}; map still ${m.campMapLocation} at (${f3(m.campMapPosition[0])}, ${f3(m.campMapPosition[2])})`);
    expect(texts.filter((t) => /map/i.test(t))).toEqual([]);
    expect(m.campMapLocation).toBe('ground');
  });

  it('with the three tools in hand and the torch unlit, the press at the lamp lights the torch; the next takes the map; it is laid back', () => {
    const sim = freshSim();
    const s = sim.state;
    const m = s.mechanisms as typeof s.mechanisms & CampMapFields;
    walkTo(sim, INITIAL_TOOL_POSITIONS.prybar[0], INITIAL_TOOL_POSITIONS.prybar[2], 1.0);
    for (let i = 0; i < 3; i++) interactLive(sim, live);
    walkTo(sim, READ_STAND[0], READ_STAND[1], 0.05);
    const first = interactLive(sim, live);
    const second = interactLive(sim, live);
    say(`at the table with the tools: first press ${first.action}, second ${second.action}; map ${m.campMapLocation}; tools: ${(['torch', 'prybar', 'disc'] as const).map((id) => `${id} ${s.tools.inventory[id].location}`).join(', ')}`);
    expect(first.action).toBe('light_torch');
    expect(second.action).toBe('pickup_map');
    expect(m.campMapLocation).toBe('main_hand');
    expect(s.tools.inventory.prybar.location).toBe('rides_at');
    expect(s.tools.inventory.torch.location).toBe('other_hand');
    expect(interactLive(sim, live).action).toBe('none'); // nothing more in reach

    face(sim, CAMP_MAP_TABLE.centre[0], CAMP_MAP_TABLE.centre[2]);
    const back = dropHeldLive(sim, colliders, live);
    say(`facing the table, let go: ${back.action} (${back.detail}); at rest ${isCampMapAtRest(m)}; torch ${s.tools.inventory.torch.location}`);
    expect(back.action).toBe('place_on_table');
    expect(isCampMapAtRest(m)).toBe(true);
    expect(s.tools.inventory.torch.location).toBe('other_hand'); // the map went first; the torch is still held
    // and it can be taken again
    expect(interactLive(sim, live).action).toBe('pickup_map');
  });

  it('a tracked hand takes it at the sheet and lets it go under the hand; a copy of the state keeps its own place', () => {
    const sim = freshSim();
    const s = sim.state;
    const m = s.mechanisms as typeof s.mechanisms & CampMapFields;
    walkTo(sim, READ_STAND[0], READ_STAND[1], 0.05);
    const over: [number, number, number] = [CAMP_MAP_REST[0] + 0.2, CAMP_MAP_REST[1] + 0.08, CAMP_MAP_REST[2] + 0.1];
    expect(interactLive(sim, live, { hand: 'other', at: over, useOnly: true }).action).toBe('none'); // a use alone takes nothing
    const take = interactLive(sim, live, { hand: 'other', at: over });
    expect(take.action).toBe('pickup_map');
    expect(m.campMapLocation).toBe('other_hand');
    const copy = sim.snapshot().mechanisms as typeof s.mechanisms & CampMapFields;
    stepLiveTicks(sim, colliders, live, { forward: 1, right: 0, turn: 0, run: false, yawDelta: Math.PI }, 60);
    expect(copy.campMapPosition).not.toEqual(m.campMapPosition);
    const hand: [number, number, number] = [s.walker.x + 0.3, -0.2, s.walker.z + 0.3];
    expect(dropHeldLive(sim, colliders, live, { hand: 'main', at: hand }).action).toBe('none'); // the empty hand
    const drop = dropHeldLive(sim, colliders, live, { hand: 'other', at: hand });
    say(`tracked hand: ${take.action}; let go at (${f3(hand[0])}, ${f3(hand[2])}): ${drop.action}; map ${m.campMapLocation} at (${f3(m.campMapPosition[0])}, ${f3(m.campMapPosition[1])}, ${f3(m.campMapPosition[2])})`);
    expect(drop.action).toBe('drop');
    expect(m.campMapPosition[0]).toBeCloseTo(hand[0], 6);
    expect(m.campMapPosition[2]).toBeCloseTo(hand[2], 6);
  });
});
