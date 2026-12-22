// The camp's closed crates levered open with the pry bar. Code evidence, not a picture.
// The lids are cut from the model itself (public/assets/camp/camp_closed_crates.glb, read by the same loader class
// the browser uses). The play is hand-driven: a fresh walk, the live step, the live press; no scripted performer.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { describe, expect, it, vi } from 'vitest';
import config from '../../../config/showcase.json';
import { buildLayoutColliders, type BoxCollider } from '../../scenes/colliders';
import { INITIAL_TOOL_POSITIONS, holsterTool, pickUpTool } from '../../hands/tools';
import { WalkSimulation } from '../../walk/simulation';
import { interactLive, liveNumbers, stepLiveTicks } from '../../walk/live-step';
import {
  CAMP_CRATE_LIDS,
  CAMP_CRATE_LIDS_OPENABLE,
  CAMP_CRATE_LID_REGIONS,
  CAMP_CRATE_SEEN_FROM,
  campCrateContestDistance,
  campCrateInReach,
  campCrateLidsInitial,
  distanceToCrateBox,
  pressCampCrate,
  type CampCrateFields,
} from './campCrates';
import { CAMP_MAP_REST } from './campMap';
import { mountCrateLids } from './crateLids';
import { buildCampUnit, CAMP_DEFAULT_SEED } from './index';
import * as campLoader from './loader';

const live = liveNumbers(config);
const colliders = buildLayoutColliders() as BoxCollider[];
const say = (line: string): void => console.log(`CAMPCRATE ${line}`);
const f3 = (v: number): string => v.toFixed(3);
const STILL = { forward: 0, right: 0, turn: 0, run: false };
const OPEN_RAD = (100 * Math.PI) / 180;

function freshSim(): WalkSimulation {
  return new WalkSimulation(config.seed, config.clock.tickHz);
}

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

/** The crates' model as the loader gives it: a group at the origin holding the file's scene, and its meshes. */
async function loadCratesModel(): Promise<{ group: THREE.Group; meshes: THREE.Mesh[]; dispose: () => void }> {
  return loadMadeModel('camp_closed_crates.glb', 'camp.closed-camp-crates');
}

/** The open crate's model as the loader gives it: one made material with a picture on all its meshes. */
async function loadOpenCrateModel(): Promise<{ group: THREE.Group; meshes: THREE.Mesh[]; dispose: () => void }> {
  const model = await loadMadeModel('camp_open_crate.glb', 'camp.open-crate-lined-with-straw');
  const made = new THREE.MeshStandardMaterial({ name: 'camp_open_crate_baked', map: new THREE.Texture() });
  for (const m of model.meshes) m.material = made;
  return model;
}

async function loadMadeModel(name: string, partId: string): Promise<{ group: THREE.Group; meshes: THREE.Mesh[]; dispose: () => void }> {
  const file = readFileSync(resolve(__dirname, `../../../public/assets/camp/${name}`));
  const data = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer;
  const gltf = await new GLTFLoader().parseAsync(data, '');
  const group = new THREE.Group();
  group.name = 'camp_closed_crates_asset';
  const meshes: THREE.Mesh[] = [];
  gltf.scene.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.material = new THREE.MeshStandardMaterial();
      o.userData = { unit: 'camp', areaId: '1', partId, isStandIn: false, standin: false };
      meshes.push(o);
    }
  });
  group.add(gltf.scene);
  return { group, meshes, dispose: () => {} };
}

function triangles(g: THREE.BufferGeometry): number {
  return (g.index ? g.index.count : g.getAttribute('position').count) / 3;
}

/** Every corner of a mesh's faces, where the scene has it. */
function worldCorners(mesh: THREE.Mesh): THREE.Vector3[] {
  mesh.updateWorldMatrix(true, false);
  const g = mesh.geometry;
  const pos = g.getAttribute('position');
  const n = g.index ? g.index.count : pos.count;
  const out: THREE.Vector3[] = [];
  for (let k = 0; k < n; k++) {
    const i = g.index ? g.index.getX(k) : k;
    out.push(new THREE.Vector3(pos.getX(i), pos.getY(i), pos.getZ(i)).applyMatrix4(mesh.matrixWorld));
  }
  return out;
}

const CAMP_LOADERS = [
  'loadCampMapStones', 'loadCampSandDunes', 'loadCampRedRockCliffs', 'loadCampSunShape', 'loadCampRolledMaps',
  'loadCampMetalCans', 'loadCampTentBarrel', 'loadCampCanvasTent', 'loadCampClosedCrates', 'loadCampMapTable',
  'loadCampOpenCrate', 'loadCampFlatMap', 'loadCampOilLamp', 'loadCampShovel', 'loadCampDesertPebbles',
] as const;

describe('camp crates: the lids are the model\'s own top slats', () => {
  it('camp_closed_crates.glb: three lids found, nothing lost, each tips back on its far edge over the open crate\'s made straw', async () => {
    const model = await loadCratesModel();
    expect(model.meshes.length).toBe(1);
    const mesh = model.meshes[0];
    const whole = triangles(mesh.geometry);
    const before = new THREE.Box3().setFromPoints(worldCorners(mesh));
    // the straw comes from the open crate's made model (Ruling 538rj): its mesh, its material, its picture coordinates
    const openModel = await loadOpenCrateModel();
    expect(openModel.meshes.length).toBe(1);
    const openMesh = openModel.meshes[0];
    const madeUv = openMesh.geometry.getAttribute('uv');
    const madePairs = new Set<string>();
    for (let i = 0; i < madeUv.count; i++) madePairs.add(`${madeUv.getX(i).toFixed(5)},${madeUv.getY(i).toFixed(5)}`);
    const mounted = mountCrateLids(mesh, CAMP_CRATE_LID_REGIONS, CAMP_CRATE_LID_REGIONS.map((r) => r.id), CAMP_CRATE_SEEN_FROM, openMesh);
    expect(mounted.parts.length).toBe(3);
    const strawSaid: string[] = [];
    let lidTris = 0;
    mounted.parts.forEach((part, k) => {
      const region = CAMP_CRATE_LID_REGIONS[k];
      const crate = CAMP_CRATE_LIDS[region.index];
      expect(part, `a lid for ${crate.id}`).not.toBeNull();
      const p = part!;
      const lidMesh = p.lid.children[0] as THREE.Mesh;
      // three slats (12 faces each) and the inner box's top (2); the inner box's four sides and floor (10)
      expect(triangles(lidMesh.geometry)).toBe(38);
      expect(triangles(p.inside.geometry)).toBe(10);
      lidTris += triangles(lidMesh.geometry);
      for (const name of Object.keys(mesh.geometry.attributes)) {
        expect(lidMesh.geometry.getAttribute(name), `lid has ${name}`).toBeDefined();
        expect(p.inside.geometry.getAttribute(name), `inside has ${name}`).toBeDefined();
      }
      expect(lidMesh.material).toBe(mesh.material);
      expect(p.inside.material).toBe(mesh.material);
      // the straw is drawn in the open crate's own made material, which has a picture; nothing of its own is coloured by code
      expect(p.straw, `straw for ${crate.id}`).not.toBeNull();
      const strawMesh = p.straw!;
      expect(strawMesh.material).toBe(openMesh.material);
      expect((strawMesh.material as THREE.MeshStandardMaterial).map).toBeTruthy();
      expect(strawMesh.geometry.getAttribute('color')).toBeUndefined();
      expect(triangles(strawMesh.geometry)).toBe(208);
      const strawUv = strawMesh.geometry.getAttribute('uv');
      expect(strawUv.count).toBe(strawMesh.geometry.getAttribute('position').count);
      expect(strawMesh.geometry.getAttribute('uv1')).toBe(strawUv);
      for (let i = 0; i < strawUv.count; i++) {
        expect(madePairs.has(`${strawUv.getX(i).toFixed(5)},${strawUv.getY(i).toFixed(5)}`), `straw point ${i} keeps a picture coordinate of the model`).toBe(true);
      }
      expect(strawMesh.userData.partId).toBe('camp.closed-camp-crates');

      // shut: the lid lies just under the crate's top, about the crate's size; nothing inside shows
      mounted.set([false, false, false]);
      const shut = new THREE.Box3().setFromPoints(worldCorners(lidMesh));
      expect(shut.max.y).toBeCloseTo(region.topY - 0.010, 3);
      expect(shut.min.y).toBeCloseTo(region.topY - 0.026, 3);
      expect(p.inside.visible).toBe(false);
      expect(strawMesh.visible).toBe(false);
      expect(p.lid.quaternion.angleTo(new THREE.Quaternion())).toBe(0);
      for (const c of worldCorners(lidMesh)) expect(distanceToCrateBox(crate, [c.x, c.y, c.z])).toBeLessThan(0.11);

      // the hinge is the far long edge
      const hingeFar = Math.hypot(p.lid.position.x - CAMP_CRATE_SEEN_FROM[0], p.lid.position.z - CAMP_CRATE_SEEN_FROM[1]);
      const lidMid = shut.getCenter(new THREE.Vector3());
      const middleFar = Math.hypot(lidMid.x - CAMP_CRATE_SEEN_FROM[0], lidMid.z - CAMP_CRATE_SEEN_FROM[1]);
      expect(hingeFar).toBeGreaterThan(middleFar);

      // open: tipped 100 degrees; the free edge has risen by nearly the lid's short side and gone back past the hinge
      const open = [false, false, false];
      open[k] = true;
      mounted.set(open);
      expect(p.lid.quaternion.angleTo(new THREE.Quaternion())).toBeCloseTo(OPEN_RAD, 5);
      expect(p.inside.visible).toBe(true);
      expect(strawMesh.visible).toBe(true);
      const up = new THREE.Box3().setFromPoints(worldCorners(lidMesh));
      const rise = up.max.y - p.lid.position.y;
      expect(rise).toBeGreaterThan(0.42);
      expect(rise).toBeLessThan(0.5);
      let behind = 0;
      for (const c of worldCorners(lidMesh)) {
        if ((lidMid.x - p.lid.position.x) * (c.x - p.lid.position.x) + (lidMid.z - p.lid.position.z) * (c.z - p.lid.position.z) < -1e-4) behind++;
      }
      expect(behind).toBeGreaterThan(0);

      // inside: the inner box from its floor to just under the slats, every face looking up or toward its middle
      const corners = worldCorners(p.inside);
      const box = new THREE.Box3().setFromPoints(corners);
      expect(box.max.y).toBeCloseTo(region.topY - 0.024, 3);
      expect(box.min.y).toBeCloseTo(region.topY - 0.426, 3);
      const mid = box.getCenter(new THREE.Vector3());
      const n = new THREE.Vector3();
      for (let t = 0; t < corners.length; t += 3) {
        n.crossVectors(corners[t + 1].clone().sub(corners[t]), corners[t + 2].clone().sub(corners[t])).normalize();
        const centre = corners[t].clone().add(corners[t + 1]).add(corners[t + 2]).multiplyScalar(1 / 3);
        if (Math.abs(n.y) > 0.99) expect(n.y).toBeGreaterThan(0);
        else expect(n.dot(mid.clone().sub(centre).setY(0))).toBeGreaterThan(0);
        // the stored normals were turned with the faces
        const stored = new THREE.Vector3().fromBufferAttribute(p.inside.geometry.getAttribute('normal'), t);
        expect(stored.dot(n)).toBeGreaterThan(0.9);
      }
      // straw: inside the inner box, above its floor, under the rim; every face looks up
      const strawCorners = worldCorners(strawMesh);
      const strawBox = new THREE.Box3().setFromPoints(strawCorners);
      expect(strawBox.min.y).toBeGreaterThan(box.min.y + 0.03);
      expect(strawBox.max.y).toBeLessThan(box.min.y + 0.10);
      strawSaid.push(`${crate.id}: ${triangles(strawMesh.geometry)} faces, ${f3(strawBox.min.y - box.min.y)} to ${f3(strawBox.max.y - box.min.y)} m above the floor, ${f3(strawBox.max.x - strawBox.min.x)} x ${f3(strawBox.max.z - strawBox.min.z)} m on the level in a box of ${f3(box.max.x - box.min.x)} x ${f3(box.max.z - box.min.z)} m`);
      for (const c of strawCorners) expect(box.clone().expandByScalar(1e-4).containsPoint(c)).toBe(true);
      for (let t = 0; t < strawCorners.length; t += 3) {
        n.crossVectors(strawCorners[t + 1].clone().sub(strawCorners[t]), strawCorners[t + 2].clone().sub(strawCorners[t]));
        expect(n.y).toBeGreaterThan(0);
      }
      const size = shut.getSize(new THREE.Vector3());
      say(`${crate.id}: lid 38 triangles, top y ${f3(shut.max.y)}, hinge (${f3(p.lid.position.x)}, ${f3(p.lid.position.y)}, ${f3(p.lid.position.z)}) ${f3(hingeFar)} m from where the camp is walked through (lid's middle ${f3(middleFar)} m); open it rises ${f3(rise)} m; inside y ${f3(box.min.y)} to ${f3(box.max.y)}; straw ${triangles(strawMesh.geometry)} triangles, y ${f3(strawBox.min.y)} to ${f3(strawBox.max.y)}; lid's box in plan ${f3(size.x)} x ${f3(size.z)} m`);
    });
    // nothing lost and nothing moved: what is left and the lids together are the whole model, in the same box
    expect(triangles(mesh.geometry) + lidTris).toBe(whole);
    mounted.set([false, false, false]);
    const after = new THREE.Box3().setFromPoints(worldCorners(mesh));
    for (const part of mounted.parts) for (const c of worldCorners(part!.lid.children[0] as THREE.Mesh)) after.expandByPoint(c);
    expect(after.min.distanceTo(before.min)).toBeLessThan(1e-5);
    expect(after.max.distanceTo(before.max)).toBeLessThan(1e-5);
    say(`camp_closed_crates.glb: ${whole} triangles = ${triangles(mesh.geometry)} left + ${lidTris} in three lids; position numbers kept as ${mesh.geometry.getAttribute('position').array.constructor.name}`);
    for (const l of strawSaid) say(`made straw | ${l}`);
    mounted.dispose();
    expect(triangles(mesh.geometry)).toBe(whole);
  });

  it('without the open crate\'s model no straw is drawn: the lids still open, nothing made by code lies in the crates', async () => {
    const model = await loadCratesModel();
    const mesh = model.meshes[0];
    for (const from of [null, new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.2, 0.3), new THREE.MeshStandardMaterial())]) {
      const mounted = mountCrateLids(mesh, CAMP_CRATE_LID_REGIONS, CAMP_CRATE_LID_REGIONS.map((r) => r.id), CAMP_CRATE_SEEN_FROM, from);
      expect(mounted.meshes.length).toBe(6); // three lids and three insides
      for (const part of mounted.parts) {
        expect(part).not.toBeNull();
        expect(part!.straw).toBeNull();
      }
      expect(() => mounted.set([true, true, true])).not.toThrow();
      for (const part of mounted.parts) {
        expect(part!.inside.visible).toBe(true);
        expect(part!.lid.quaternion.angleTo(new THREE.Quaternion())).toBeCloseTo(OPEN_RAD, 5);
      }
      for (const r of CAMP_CRATE_LID_REGIONS) expect(model.group.getObjectByName(`camp_closed_crate_straw_${r.id}`)).toBeUndefined();
      mounted.dispose();
    }
    say('no made straw to cut from (no model, or a mesh with no all-upward piece of 24 faces): 0 straw meshes, lids open as told');
  });

  it('the camp unit shows each crate shut or with its lid up, as told; before the model loads nothing breaks', async () => {
    const bare = buildCampUnit({ seed: CAMP_DEFAULT_SEED, tier: 'rough' });
    expect(() => bare.setCrateLids([false, false, true, true, true])).not.toThrow();
    bare.dispose();

    const model = await loadCratesModel();
    const openModel = await loadOpenCrateModel();
    const stub = (name: string) => ({ group: Object.assign(new THREE.Group(), { name }), meshes: [] as THREE.Mesh[], mesh: null, dispose: () => {} });
    vi.stubGlobal('window', { location: { search: '' } });
    const spies = CAMP_LOADERS.map((fn) =>
      vi.spyOn(campLoader, fn).mockImplementation(() =>
        Promise.resolve(fn === 'loadCampClosedCrates' ? model : fn === 'loadCampOpenCrate' ? openModel : stub(`${fn}_stub`)) as never,
      ),
    );
    try {
      const unit = buildCampUnit({ seed: CAMP_DEFAULT_SEED, tier: 'rough' });
      // told before the model arrives: shown so as soon as it has
      unit.setCrateLids([false, false, true, false, false]);
      await unit.assetsReady;
      const lidOf = (id: string) => unit.group.getObjectByName(`camp_closed_crate_lid_${id}`);
      const insideOf = (id: string) => unit.group.getObjectByName(`camp_closed_crate_inside_${id}`);
      const strawOf = (id: string) => unit.group.getObjectByName(`camp_closed_crate_straw_${id}`);
      for (const crate of CAMP_CRATE_LIDS) {
        expect(Boolean(lidOf(crate.id)), `${crate.id} has a lid of its own`).toBe(!crate.blocked);
      }
      const angle = (id: string): number => lidOf(id)!.quaternion.angleTo(new THREE.Quaternion());
      expect(angle('stack_top')).toBeCloseTo(OPEN_RAD, 5);
      expect(insideOf('stack_top')!.visible).toBe(true);
      expect(strawOf('stack_top')!.visible).toBe(true);
      expect(angle('left_of_tent')).toBe(0);
      expect(strawOf('right_edge')!.visible).toBe(false);
      unit.setCrateLids([false, false, true, true, true]);
      for (const id of ['stack_top', 'left_of_tent', 'right_edge']) {
        expect(angle(id)).toBeCloseTo(OPEN_RAD, 5);
        expect(strawOf(id)!.visible).toBe(true);
      }
      unit.setCrateLids([false, false, false, false, false]);
      for (const id of ['stack_top', 'left_of_tent', 'right_edge']) {
        expect(angle(id)).toBe(0);
        expect(insideOf(id)!.visible).toBe(false);
        expect(strawOf(id)!.visible).toBe(false);
      }
      // the new meshes are among the asset's own, so they follow its night look and shadows
      expect(model.meshes.length).toBe(1 + 9);
      // each straw is the open crate's made straw in the open crate's made material
      for (const id of ['stack_top', 'left_of_tent', 'right_edge']) {
        const s = strawOf(id) as THREE.Mesh;
        expect(s.material).toBe(openModel.meshes[0].material);
        expect(s.geometry.getAttribute('uv')).toBeDefined();
      }
      say(`camp unit with the real crates model: lids ${['stack_top', 'left_of_tent', 'right_edge'].map((id) => lidOf(id)!.name).join(', ')}; shut, open and shut again as told`);
      unit.dispose();
    } finally {
      for (const s of spies) s.mockRestore();
      vi.unstubAllGlobals();
    }
  });
});

describe('camp crates: the rules of the press', () => {
  it('five crates, three can be opened; the two under the stack never open', () => {
    expect(CAMP_CRATE_LIDS.length).toBe(5);
    expect(CAMP_CRATE_LIDS_OPENABLE).toBe(3);
    expect(freshSim().state.mechanisms.campCrateLidsOpen).toEqual(campCrateLidsInitial());
    const sim = freshSim();
    const inv = sim.state.tools.inventory;
    pickUpTool(sim.state.tools, 'prybar');
    const m: CampCrateFields = { campClosedCratesOpened: 0, campCrateLidsOpen: campCrateLidsInitial() };
    // standing at the middle of a lower crate of the stack, the press opens the top crate and then nothing
    const low = CAMP_CRATE_LIDS[0].centre;
    const first = pressCampCrate(m, inv, { x: low[0], z: low[2] });
    expect(first?.action).toBe('pry_camp_crate');
    expect(m.campCrateLidsOpen).toEqual([false, false, true, false, false]);
    expect(pressCampCrate(m, inv, { x: low[0], z: low[2] })).toBeNull();
    expect(pressCampCrate(m, inv, { x: CAMP_CRATE_LIDS[1].centre[0], z: CAMP_CRATE_LIDS[1].centre[2] })).toBeNull();
    expect(m.campClosedCratesOpened).toBe(1);
  });

  it('without the pry bar the press is answered and nothing opens; with it in a hand or on the belt the lid opens once', () => {
    const sim = freshSim();
    const inv = sim.state.tools.inventory;
    const m: CampCrateFields = { campClosedCratesOpened: 0, campCrateLidsOpen: campCrateLidsInitial() };
    const c = CAMP_CRATE_LIDS[3].centre;
    const at = { x: c[0] + 1.0, z: c[2] + 0.5 };
    expect(campCrateInReach(m, at)).toBe(3);
    expect(campCrateContestDistance(m, inv, at)).toBe(Number.POSITIVE_INFINITY);
    expect(pressCampCrate(m, inv, at)).toEqual({ action: 'camp_crate_blocked', detail: 'Missing: prybar' });
    expect(m.campClosedCratesOpened).toBe(0);
    pickUpTool(sim.state.tools, 'prybar');
    holsterTool(sim.state.tools, 'prybar');
    expect(campCrateContestDistance(m, inv, at)).toBeCloseTo(Math.hypot(1.0, 0.5), 6);
    expect(pressCampCrate(m, inv, at)?.action).toBe('pry_camp_crate');
    expect(m.campClosedCratesOpened).toBe(1);
    expect(pressCampCrate(m, inv, at)).toBeNull(); // open already
    // out of reach: 1.9 m off
    expect(campCrateInReach(m, { x: CAMP_CRATE_LIDS[4].centre[0] + 1.9, z: CAMP_CRATE_LIDS[4].centre[2] })).toBe(-1);
    // a tracked hand: on the lid it reaches; half a metre over it does not
    const e = CAMP_CRATE_LIDS[4];
    const top: [number, number, number] = [e.centre[0], e.centre[1] + e.size[1] * 0.5 + 0.1, e.centre[2]];
    expect(campCrateInReach(m, at, { hand: 'main', at: top })).toBe(4);
    expect(campCrateInReach(m, at, { hand: 'main', at: [top[0], top[1] + 0.5, top[2]] })).toBe(-1);
  });
});

describe('camp crates in hand-driven play: a fresh walk, the live press only', () => {
  it('without the pry bar a press at the stack opens nothing; with it each of the three lids is levered open once', () => {
    const sim = freshSim();
    const s = sim.state;
    const m = s.mechanisms;
    const w = s.walker;
    const lines: string[] = [];

    // from the start round to the far side of the stack, the tools still lying in the open crate, out of reach
    const stack = CAMP_CRATE_LIDS[2].centre;
    const t0 = walkTo(sim, 20.5, 50.3, 0.15);
    const toolsOff = (['torch', 'prybar', 'disc'] as const).map((id) => Math.hypot(INITIAL_TOOL_POSITIONS[id][0] - w.x, INITIAL_TOOL_POSITIONS[id][2] - w.z));
    const mapOff = Math.hypot(CAMP_MAP_REST[0] - w.x, CAMP_MAP_REST[2] - w.z);
    const bare = interactLive(sim, live);
    say(`from the start to the far side of the stack in ${t0} ticks, stands (${f3(w.x)}, ${f3(w.z)}), ${f3(Math.hypot(stack[0] - w.x, stack[2] - w.z))} m from the top crate's middle; nearest tool ${f3(Math.min(...toolsOff))} m off, the map ${f3(mapOff)} m; press without the pry bar: ${bare.action} (${bare.detail})`);
    expect(Math.min(...toolsOff)).toBeGreaterThan(3.2);
    expect(mapOff).toBeGreaterThan(3.2);
    expect(bare.action).toBe('camp_crate_blocked');
    expect(m.campClosedCratesOpened).toBe(0);

    // the tools, the torch, then the three crates
    // Rulings 538my, 538nc, 538ne: the stack and the cans stand as they are drawn and both stop him; round them on open sand.
    for (const via of [[21.5, 50.8], [21.9, 51.6], [22.6, 53.2]]) walkTo(sim, via[0], via[1], 0.2, 1200);
    walkTo(sim, INITIAL_TOOL_POSITIONS.prybar[0], INITIAL_TOOL_POSITIONS.prybar[2], 1.0);
    for (let i = 0; i < 3; i++) { interactLive(sim, live); stepLiveTicks(sim, colliders, live, STILL, 30); }
    walkTo(sim, 24.36, 52.154, 1.2);
    expect(interactLive(sim, live).action).toBe('light_torch');
    for (const { index } of CAMP_CRATE_LID_REGIONS) {
      const crate = CAMP_CRATE_LIDS[index];
      let ticks = 0;
      for (const via of ROUND[crate.id] ?? []) ticks += walkTo(sim, via[0], via[1], 0.2, 1200);
      ticks += walkTo(sim, crate.centre[0], crate.centre[2], 1.2, 1200);
      const d = Math.hypot(crate.centre[0] - w.x, crate.centre[2] - w.z);
      const presses: string[] = [];
      for (let k = 0; k < 4 && !m.campCrateLidsOpen[index]; k++) presses.push(interactLive(sim, live).action);
      lines.push(`${crate.id}: ${ticks} ticks, stands (${f3(w.x)}, ${f3(w.z)}) ${f3(d)} m from its middle, presses ${presses.join(' > ')}, open ${m.campCrateLidsOpen[index]}`);
      expect(m.campCrateLidsOpen[index]).toBe(true);
      expect(presses[presses.length - 1]).toBe('pry_camp_crate');
    }
    const after = interactLive(sim, live);
    say(`with the pry bar ${s.tools.inventory.prybar.location}: ${lines.join('; ')}; campClosedCratesOpened ${m.campClosedCratesOpened}; lids ${JSON.stringify(m.campCrateLidsOpen)}; one more press: ${after.action}`);
    expect(m.campClosedCratesOpened).toBe(3);
    expect(m.campCrateLidsOpen).toEqual([false, false, true, true, true]);
    // a copy of the state keeps its own list
    const copy = sim.snapshot().mechanisms;
    copy.campCrateLidsOpen[0] = true;
    expect(m.campCrateLidsOpen[0]).toBe(false);
    // the tools are all still with the walker and the torch is lit: nothing needed was lost on the way
    for (const id of ['torch', 'prybar', 'disc'] as const) expect(['main_hand', 'other_hand', 'rides_at']).toContain(s.tools.inventory[id].location);
    expect(s.tools.inventory.torch.lit).toBe(true);
  });

  it('a tracked hand on a lid: a use with the pry bar on the belt opens it; a hand away from every crate does not', () => {
    const sim = freshSim();
    const s = sim.state;
    const m = s.mechanisms;
    walkTo(sim, INITIAL_TOOL_POSITIONS.prybar[0], INITIAL_TOOL_POSITIONS.prybar[2], 1.0);
    for (let i = 0; i < 3; i++) interactLive(sim, live);
    const crate = CAMP_CRATE_LIDS[3];
    for (const via of ROUND[crate.id] ?? []) walkTo(sim, via[0], via[1], 0.2, 1200);
    walkTo(sim, crate.centre[0], crate.centre[2], 1.0);
    const top: [number, number, number] = [crate.centre[0], crate.centre[1] + crate.size[1] * 0.5 + 0.05, crate.centre[2]];
    const away = interactLive(sim, live, { hand: 'other', at: [top[0], top[1] + 0.8, top[2]], useOnly: true });
    const use = interactLive(sim, live, { hand: 'other', at: top, useOnly: true });
    say(`tracked hand 0.8 m over the lid: ${away.action}; on the lid: ${use.action} (${use.detail}); opened ${m.campClosedCratesOpened}`);
    expect(away.action).not.toBe('pry_camp_crate');
    expect(use.action).toBe('pry_camp_crate');
    expect(m.campCrateLidsOpen[3]).toBe(true);
  });
});

/** The stack stands between its own front and the crate left of the tent: that one is walked to round the stack. */
const ROUND: Record<string, readonly (readonly [number, number])[]> = { left_of_tent: [[21.4, 53.0], [20.3, 54.3]] };
