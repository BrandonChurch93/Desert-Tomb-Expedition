// The camp's map as a loose thing: taken at the table, carried, let go, laid back, left. Code evidence, not a picture.
// The first block reads the model file and drives the camp unit with a stand-in for the loaded model (no browser).
// The second is the rules alone. The third is hand-driven play: a fresh walk from the start through the live step's
// own press and let-go (what the desktop keys and the headset hands reach), no state set by hand.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import config from '../../../config/showcase.json';
import { buildLayoutColliders, type BoxCollider } from '../../scenes/colliders';
import { ALL_TOOL_IDS, INITIAL_TOOL_POSITIONS, pickUpTool } from '../../hands/tools';
import { WalkSimulation } from '../../walk/simulation';
import { dropHeldLive, interactLive, liveNumbers, stepLiveTicks } from '../../walk/live-step';
import {
  CAMP_MAP_DESKTOP_REACH_M,
  CAMP_MAP_HALF_LONG_M,
  CAMP_MAP_HALF_SHORT_M,
  CAMP_MAP_LAY_BACK_M,
  CAMP_MAP_REST,
  CAMP_MAP_REST_TURN_RAD,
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
import { buildCampUnit, CAMP_DEFAULT_SEED } from './index';
import * as campLoader from './loader';
import { CAMP_MAP_LIE_ABOVE_M, CAMP_MAP_TABLE } from './spec';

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

/** The points of one mesh of a .glb, read straight from the file. */function fields(): CampMapFields {
  return { campMapRead: false, ...campMapInitial() };
}

const CAMP_LOADERS = [
  'loadCampMapStones', 'loadCampSandDunes', 'loadCampRedRockCliffs', 'loadCampSunShape', 'loadCampRolledMaps',
  'loadCampMetalCans', 'loadCampTentBarrel', 'loadCampCanvasTent', 'loadCampClosedCrates', 'loadCampMapTable',
  'loadCampOpenCrate', 'loadCampFlatMap', 'loadCampOilLamp', 'loadCampShovel', 'loadCampDesertPebbles',
] as const;

describe('camp map: the model is the sheet alone, and the camp unit moves it', () => {
  it('camp_flat_map.glb has one mesh, centred where the spec says, of the size the rules use', () => {
    const b = readFileSync(resolve(__dirname, '../../../public/assets/camp/camp_flat_map.glb'));
    const j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf-8'));
    const nodes = j.nodes.filter((n: { mesh?: number }) => n.mesh !== undefined);
    expect(nodes.length).toBe(1);
    const node = nodes[0];
    const acc = j.accessors[j.meshes[node.mesh].primitives[0].attributes.POSITION];
    const centre = [0, 1, 2].map((k) => node.translation[k] + ((acc.min[k] + acc.max[k]) / 2) * node.scale[k]);
    const half = [0, 1, 2].map((k) => ((acc.max[k] - acc.min[k]) / 2) * node.scale[k]);
    say(`camp_flat_map.glb: node ${node.name}, centre (${centre.map(f3).join(', ')}), half box ${half.map(f3).join(' x ')} m`);
    for (let k = 0; k < 3; k++) expect(centre[k]).toBeCloseTo(CAMP_MAP_REST[k], 5);
    // the box of a sheet of the rules' size, turned with the table
    const c = Math.cos(CAMP_MAP_REST_TURN_RAD), s = Math.sin(CAMP_MAP_REST_TURN_RAD);
    expect(Math.abs(half[0] - (CAMP_MAP_HALF_LONG_M * c + CAMP_MAP_HALF_SHORT_M * s))).toBeLessThan(0.005);
    expect(Math.abs(half[2] - (CAMP_MAP_HALF_LONG_M * s + CAMP_MAP_HALF_SHORT_M * c))).toBeLessThan(0.005);
    expect(isOverCampMapTable(centre[0], centre[2])).toBe(true);
    // it lies on the table top
    const top = CAMP_MAP_TABLE.centre[1] + CAMP_MAP_TABLE.size[1] * 0.5;
    expect(centre[1] - top).toBeCloseTo(CAMP_MAP_LIE_ABOVE_M, 3);
  });

  it('the camp unit shows the loaded map where it is told: at rest, carried, on the floor, gone; before it loads nothing breaks', async () => {
    // before the model has loaded (and in a run with no page) the call is kept and nothing is thrown
    const bare = buildCampUnit({ seed: CAMP_DEFAULT_SEED, tier: 'rough' });
    expect(() => bare.setMap('main_hand', [20, 0.1, 50], 0.4)).not.toThrow();
    bare.dispose();

    // a stand-in for the loaded model: a group at the origin holding one mesh at the map's place, as the loader gives
    const sheet = new THREE.Mesh(new THREE.BoxGeometry(CAMP_MAP_HALF_LONG_M * 2, 0.02, CAMP_MAP_HALF_SHORT_M * 2));
    sheet.position.set(CAMP_MAP_REST[0], CAMP_MAP_REST[1], CAMP_MAP_REST[2]);
    const mapGroup = new THREE.Group();
    mapGroup.name = 'camp_flat_map_asset';
    mapGroup.add(sheet);
    const stub = (name: string) => ({ group: Object.assign(new THREE.Group(), { name }), meshes: [] as THREE.Mesh[], mesh: null, dispose: () => {} });
    vi.stubGlobal('window', { location: { search: '' } });
    const spies = CAMP_LOADERS.map((fn) =>
      vi.spyOn(campLoader, fn).mockImplementation(() =>
        Promise.resolve(fn === 'loadCampFlatMap' ? { group: mapGroup, meshes: [sheet], dispose: () => {} } : stub(`${fn}_stub`)) as never,
      ),
    );
    try {
      const unit = buildCampUnit({ seed: CAMP_DEFAULT_SEED, tier: 'rough' });
      // told before the model arrives: it is shown there as soon as it has
      unit.setMap('main_hand', [20, 0.1, 50], 0.4);
      await unit.assetsReady;
      const at = new THREE.Vector3();
      const up = new THREE.Vector3();
      const read = (): void => {
        unit.group.updateMatrixWorld(true);
        sheet.getWorldPosition(at);
        up.set(0, 1, 0).transformDirection(sheet.matrixWorld);
      };
      read();
      expect(at.distanceTo(new THREE.Vector3(20, 0.1, 50))).toBeLessThan(1e-4);
      // carried: tipped 50 degrees (its face no longer straight up)
      expect(up.y).toBeCloseTo(Math.cos((50 * Math.PI) / 180), 4);
      expect(mapGroup.visible).toBe(true);
      unit.setMap('ground', [21, -1.186, 55], 1.0);
      read();
      expect(at.distanceTo(new THREE.Vector3(21, -1.186, 55))).toBeLessThan(1e-4);
      expect(up.y).toBeCloseTo(1, 5);
      unit.setMap('out_of_reach', [0, -14, -60], 0);
      expect(mapGroup.visible).toBe(false);
      unit.setMap('table', CAMP_MAP_REST, 0);
      read();
      expect(mapGroup.visible).toBe(true);
      expect(mapGroup.position.length()).toBe(0);
      expect(mapGroup.quaternion.angleTo(new THREE.Quaternion())).toBe(0);
      expect(at.distanceTo(new THREE.Vector3(CAMP_MAP_REST[0], CAMP_MAP_REST[1], CAMP_MAP_REST[2]))).toBeLessThan(1e-5);
      say(`camp unit with a stand-in for the loaded model: carried, on the floor, gone and back at rest all land where told`);
      unit.dispose();
    } finally {
      for (const s of spies) s.mockRestore();
      vi.unstubAllGlobals();
    }
  });
});

describe('camp map: the rules of taking, carrying and letting go', () => {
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
    expect(m.campMapPosition[1]).toBeCloseTo(-1.2 + CAMP_MAP_LIE_ABOVE_M, 6);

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

  it('carried: it keeps to the walker; a tool that comes into its hand sends it to the other hand, or a tool to ride (Ruling 538oc item 2)', () => {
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
    pickUpTool(tools, 'torch'); // into the other hand; it cannot ride, so the pry bar goes to the belt and the map to its hand
    carryCampMap(tools, m, moved, live.eyeHeightM, colliders, NO_SHAFT);
    expect(m.campMapLocation).toBe('main_hand');
    expect(tools.inventory.prybar.location).toBe('rides_at');
    expect(tools.inventory.torch.location).toBe('other_hand');
  });
});

describe('camp map in hand-driven play: a fresh walk, the live press and let-go only', () => {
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
    // the next thing in reach is the shut crate at the table's end: the pry bar on the belt levers it open, once
    expect(interactLive(sim, live).action).toBe('pry_camp_crate');
    expect(interactLive(sim, live).action).toBe('none'); // nothing more in reach
    expect(m.campMapLocation).toBe('main_hand');

    face(sim, CAMP_MAP_TABLE.centre[0], CAMP_MAP_TABLE.centre[2]);
    const back = dropHeldLive(sim, colliders, live);
    say(`facing the table, let go: ${back.action} (${back.detail}); at rest ${isCampMapAtRest(m)}; torch ${s.tools.inventory.torch.location}`);
    expect(back.action).toBe('place_on_table');
    expect(isCampMapAtRest(m)).toBe(true);
    expect(s.tools.inventory.torch.location).toBe('other_hand'); // the map went first; the torch is still held
    // and it can be taken again
    expect(interactLive(sim, live).action).toBe('pickup_map');
  });

  it('Rulings 538nv, 538oc: the key takes the map from beside the table only; the first press at the camp entry, 2.92 m off, takes nothing', () => {
    const sim = freshSim();
    const s = sim.state;
    const m = s.mechanisms as typeof s.mechanisms & CampMapFields;
    const w = s.walker;
    const off = (): number => Math.hypot(CAMP_MAP_REST[0] - w.x, CAMP_MAP_REST[2] - w.z);
    // at the entry, not a step taken: the map is the one loose thing within the 3.2 m a lying tool is given
    const atEntry = off();
    const toolsOff = ALL_TOOL_IDS.filter((id) => s.tools.inventory[id].location === 'camp_crate')
      .map((id) => Math.hypot(INITIAL_TOOL_POSITIONS[id][0] - w.x, INITIAL_TOOL_POSITIONS[id][2] - w.z));
    const first = interactLive(sim, live);
    say(`at the entry (${f3(w.x)}, ${f3(w.z)}) the map is ${f3(atEntry)} m off, the nearest tool in the crate ${f3(Math.min(...toolsOff))} m: the press: ${first.action}; map ${m.campMapLocation}, read ${m.campMapRead}, id ${s.stateId}`);
    expect(atEntry).toBeGreaterThan(2.9);
    expect(atEntry).toBeLessThan(3.2);
    expect(Math.min(...toolsOff)).toBeGreaterThan(3.2);
    expect(first.action).toBe('none');
    expect(m.campMapLocation).toBe('table');
    expect(m.campMapRead).toBe(false);
    expect(s.stateId).toBe('camp_arrival');

    // walking up to it on W, down the camp's right side where no tool in the crate is within its 3.2 m:
    // just outside the reach the map still waits, just inside it is taken
    walkTo(sim, 25.5, 53.3, 0.05);
    walkTo(sim, CAMP_MAP_REST[0], CAMP_MAP_REST[2], CAMP_MAP_DESKTOP_REACH_M + 0.1);
    const outside = off();
    const toolsOffThere = Math.min(...ALL_TOOL_IDS.filter((id) => s.tools.inventory[id].location === 'camp_crate')
      .map((id) => Math.hypot(INITIAL_TOOL_POSITIONS[id][0] - w.x, INITIAL_TOOL_POSITIONS[id][2] - w.z)));
    const second = interactLive(sim, live);
    expect(outside).toBeGreaterThan(CAMP_MAP_DESKTOP_REACH_M);
    expect(outside).toBeLessThanOrEqual(CAMP_MAP_DESKTOP_REACH_M + 0.1);
    expect(toolsOffThere).toBeGreaterThan(3.2);
    // the shut crate at the right edge answers that press (no pry bar in a hand): the map does not
    expect(second.action).toBe('camp_crate_blocked');
    expect(m.campMapLocation).toBe('table');
    expect(m.campMapRead).toBe(false);
    walkTo(sim, CAMP_MAP_REST[0], CAMP_MAP_REST[2], CAMP_MAP_DESKTOP_REACH_M - 0.1);
    const inside = off();
    const third = interactLive(sim, live);
    stepLiveTicks(sim, colliders, live, STILL, 1);
    say(`on W by (25.5, 53.3) toward the table: at (${f3(w.x)}, ${f3(w.z)}); ${f3(outside)} m off (nearest tool ${f3(toolsOffThere)} m): ${second.action}; ${f3(inside)} m off: ${third.action}; map ${m.campMapLocation}, read ${m.campMapRead}, id ${s.stateId}`);
    expect(inside).toBeLessThan(CAMP_MAP_DESKTOP_REACH_M);
    expect(inside).toBeGreaterThan(CAMP_MAP_DESKTOP_REACH_M - 0.2);
    expect(third.action).toBe('pickup_map');
    expect(m.campMapLocation).toBe('main_hand');
    expect(m.campMapRead).toBe(true);
    expect(s.stateId).toBe('camp_map_read');

    // let go on the sand away from the table, it lies 0.75 m ahead and the key takes it up again from there
    face(sim, w.x + (w.x - CAMP_MAP_REST[0]), w.z + (w.z - CAMP_MAP_REST[2]));
    const drop = dropHeldLive(sim, colliders, live);
    const where = m.campMapLocation;
    const lying = Math.hypot(m.campMapPosition[0] - w.x, m.campMapPosition[2] - w.z);
    const again = interactLive(sim, live);
    say(`turned away and let go: ${drop.action}, the map on the ${where} ${f3(lying)} m ahead; the press: ${again.action}`);
    expect(drop.action).toBe('drop');
    expect(where).toBe('ground');
    expect(lying).toBeGreaterThan(0.5);
    expect(lying).toBeLessThan(0.8);
    expect(again.action).toBe('pickup_map');
    // the key's reach to the sheet is the distance the key lays it back from
    expect(CAMP_MAP_DESKTOP_REACH_M).toBe(CAMP_MAP_LAY_BACK_M);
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

  it('Ruling 505m kept: while the open crate\'s tools are hidden the press at the crate does nothing; the map is taken only when it is nearer', () => {
    const hidden = { canTakeCampCrateTools: () => false };
    const sim = freshSim();
    const s = sim.state;
    const m = s.mechanisms as typeof s.mechanisms & CampMapFields;
    const crate = INITIAL_TOOL_POSITIONS.prybar;
    // on the line from the map to the pry bar, 1.45 m from the map: the map in the key's reach, the hidden bar nearer
    const span = Math.hypot(crate[0] - CAMP_MAP_REST[0], crate[2] - CAMP_MAP_REST[2]);
    s.walker.x = CAMP_MAP_REST[0] + (crate[0] - CAMP_MAP_REST[0]) * 1.45 / span;
    s.walker.z = CAMP_MAP_REST[2] + (crate[2] - CAMP_MAP_REST[2]) * 1.45 / span;
    const toMap = Math.hypot(CAMP_MAP_REST[0] - s.walker.x, CAMP_MAP_REST[2] - s.walker.z);
    const atCrate = interactLive(sim, live, undefined, hidden);
    expect(toMap).toBeLessThan(CAMP_MAP_DESKTOP_REACH_M); // the map is in reach from there, and still it waits
    expect(Math.hypot(crate[0] - s.walker.x, crate[2] - s.walker.z)).toBeLessThan(toMap);
    expect(atCrate.action).toBe('none');
    expect(m.campMapLocation).toBe('table');
    for (const id of ['torch', 'prybar', 'disc'] as const) expect(s.tools.inventory[id].location).toBe('camp_crate');
    walkTo(sim, READ_STAND[0], READ_STAND[1], 0.05);
    const atTable = interactLive(sim, live, undefined, hidden);
    say(`crate tools hidden: press beside the crate (map ${f3(toMap)} m off): ${atCrate.action}; press at the reading place: ${atTable.action}`);
    expect(atTable.action).toBe('pickup_map');
  });
});
