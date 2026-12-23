// Ruling 538rz (494ss): the last four of the Entry Ramp's fifteen fallback meshes made in code are no longer built
// (`ramp_foot_wall`, `ramp_flames_core`, `ramp_flames_outer`, `ramp_cobwebs`). The expectations that read them from
// the unit in the shared tests (src/world/corridors/corridors.test.ts, src/world/shared/softVfx.test.ts) are
// replaced here, in the ramp's own tests, by positive ones:
//  - the ramp builds with 0 of the four, on every tier;
//  - the made models that stand where they stood are in the build and are what the unit draws: the made webs
//    (public/assets/ramp/cobwebs.glb), the made flame tongues (ramp_brazier_flame.glb, ramp_wall_torch_flame.glb)
//    and the corridors' lining of the opening at the ramp's foot (public/assets/corridors/corridors_hero.glb);
//  - the walker is still stopped at the wall at the ramp's foot: the wall's solids are the layout's, not a mesh's.
// What a page draws is measured on the page (tools/ramp-keys-page.mjs with RAMP_WATCH=1); Node draws nothing.

import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import layoutData from '../../../world/layout.json';
import { buildLayoutColliders, type BoxCollider } from '../../scenes/colliders';
import { WalkSimulation } from '../../walk/simulation';
import { liveNumbers, stepLiveTicks } from '../../walk/live-step';
import { buildRampUnit } from './index';
import { createRampFlames } from './flame';
import {
  RAMP_COBWEBS_ALBEDO_URL,
  RAMP_COBWEBS_GLB_URL,
  RAMP_CODE_MADE_MESH_NAMES,
  mountRampCornerCobwebs,
} from './loader';
import { RAMP_AREA_ID, RAMP_FOOT_WALL_SOLIDS } from './spec';
import { RAMP_WALL_TORCH_ASSET_URLS } from './wallTorchLoader';

const PUBLIC = resolve(__dirname, '../../../public');
const showcaseConfig = JSON.parse(readFileSync(resolve(__dirname, '../../../config/showcase.json'), 'utf8'));
const nums = liveNumbers(showcaseConfig);

/** The four of Ruling 538rz. */
const FOUR = ['ramp_cobwebs', 'ramp_flames_core', 'ramp_flames_outer', 'ramp_foot_wall'];

interface Gltf {
  nodes: { name: string; mesh?: number }[];
  meshes: { primitives: { attributes: Record<string, number>; indices?: number }[] }[];
  accessors: { count: number; type: string; componentType: number; bufferView: number; byteOffset?: number; min?: number[]; max?: number[] }[];
  bufferViews: { byteOffset?: number }[];
}

function readGlb(path: string): { gltf: Gltf; bin: Buffer } {
  const file = readFileSync(path);
  expect(file.toString('ascii', 0, 4)).toBe('glTF');
  const jsonLength = file.readUInt32LE(12);
  return {
    gltf: JSON.parse(file.subarray(20, 20 + jsonLength).toString('utf8')) as Gltf,
    bin: file.subarray(20 + jsonLength + 8),
  };
}

/** The triangles and the box of a named node's mesh, from the file's own accessors. */
function nodeMesh(gltf: Gltf, name: string): { triangles: number; min: number[]; max: number[] } {
  const node = gltf.nodes.find((n) => n.name === name);
  expect(node, `node ${name}`).toBeDefined();
  expect(node!.mesh, `node ${name} has a mesh`).toBeDefined();
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  let triangles = 0;
  for (const prim of gltf.meshes[node!.mesh!].primitives) {
    const acc = gltf.accessors[prim.attributes.POSITION];
    for (let i = 0; i < 3; i++) {
      min[i] = Math.min(min[i], acc.min![i]);
      max[i] = Math.max(max[i], acc.max![i]);
    }
    triangles += (prim.indices !== undefined ? gltf.accessors[prim.indices].count : acc.count) / 3;
  }
  return { triangles, min, max };
}

/** A node's mesh as a geometry, read value for value from the shipped file. */
function nodeGeometry(path: string, name: string): THREE.BufferGeometry {
  const { gltf, bin } = readGlb(path);
  const node = gltf.nodes.find((n) => n.name === name)!;
  const prim = gltf.meshes[node.mesh!].primitives[0];
  const read = (index: number): number[] => {
    const acc = gltf.accessors[index];
    const view = gltf.bufferViews[acc.bufferView];
    const size = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[acc.type as 'SCALAR' | 'VEC2' | 'VEC3' | 'VEC4'];
    const at = (view.byteOffset ?? 0) + (acc.byteOffset ?? 0);
    const values: number[] = [];
    for (let i = 0; i < acc.count * size; i++) {
      if (acc.componentType === 5126) values.push(bin.readFloatLE(at + i * 4));
      else if (acc.componentType === 5123) values.push(bin.readUInt16LE(at + i * 2));
      else if (acc.componentType === 5125) values.push(bin.readUInt32LE(at + i * 4));
      else throw new Error(`component type ${acc.componentType} is not read here`);
    }
    return values;
  };
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(read(prim.attributes.POSITION), 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(read(prim.attributes.NORMAL), 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(read(prim.attributes.TEXCOORD_0), 2));
  geo.setIndex(read(prim.indices!));
  return geo;
}

function meshesUnder(root: THREE.Object3D): THREE.Mesh[] {
  const out: THREE.Mesh[] = [];
  root.traverse((o) => {
    if (o instanceof THREE.Mesh) out.push(o);
  });
  return out;
}

/** True when the object and every group above it are set to be drawn. */
function setToDraw(o: THREE.Object3D): boolean {
  for (let at: THREE.Object3D | null = o; at; at = at.parent) if (!at.visible) return false;
  return true;
}

describe('Entry Ramp: the last four fallback meshes made in code are out (Ruling 538rz, 494ss)', () => {
  it('builds with 0 of ramp_foot_wall, ramp_flames_core, ramp_flames_outer and ramp_cobwebs, on every tier', () => {
    for (const tier of ['rough', 'preview', 'film'] as const) {
      const ramp = buildRampUnit({ seed: 7, tier });
      const listed = ramp.meshes.map((m) => m.name);
      const under = meshesUnder(ramp.group).map((m) => m.name);
      for (const n of FOUR) {
        expect(listed.filter((x) => x === n), `${tier} ${n}`).toHaveLength(0);
        expect(under.filter((x) => x === n), `${tier} ${n}`).toHaveLength(0);
      }
      // no mesh of the unit is a flame, a web or a wall made in code; the dust is the one mesh it makes
      expect(under.filter((x) => /flame|cobweb|wall/.test(x))).toEqual([]);
      expect(listed).toEqual([...RAMP_CODE_MADE_MESH_NAMES]);
      expect(under).toEqual([...RAMP_CODE_MADE_MESH_NAMES]);
      // the unit still runs its fires, its stone and its darts with nothing in code to move
      expect(() => {
        ramp.setFiresLit([true, true, true, true], 0.5);
        ramp.setFiresLit([false, false, false, false], 0.75);
        ramp.setTrapPressed(1);
        ramp.setDartsFired(1);
        ramp.update(1.25);
      }).not.toThrow();
      ramp.dispose();
    }
  });

  it('keeps what the shared soft-effects test read from the ramp: its dust is a round soft mote on a plane', () => {
    const ramp = buildRampUnit({ seed: 7, tier: 'rough' });
    const motes = meshesUnder(ramp.group).filter(
      (m) => /dust_?mote/i.test(m.name) || /dust_?mote/i.test((m.material as THREE.Material).name),
    );
    expect(motes.length).toBeGreaterThan(0);
    for (const m of motes) {
      expect(m.geometry.type).toBe('PlaneGeometry');
      expect((m.material as THREE.Material).userData.softMote).toBe(true);
    }
    ramp.update(1.25);
    ramp.dispose();
  });

  it('the made webs are in the build and are what the unit mounts: thread webs, set to be drawn, no plain film', () => {
    const glbPath = resolve(PUBLIC, RAMP_COBWEBS_GLB_URL.replace(/^\//, ''));
    expect(existsSync(glbPath), RAMP_COBWEBS_GLB_URL).toBe(true);
    expect(existsSync(resolve(PUBLIC, RAMP_COBWEBS_ALBEDO_URL.replace(/^\//, ''))), RAMP_COBWEBS_ALBEDO_URL).toBe(true);
    const { gltf } = readGlb(glbPath);
    expect(nodeMesh(gltf, 'ramp_corner_cobwebs_merged').triangles).toBe(416);
    // the unit's own mount of the made webs (src/world/ramp/loader.ts), given a mesh of the file's point count
    // (the file's points are packed whole numbers, which the page's loader unpacks; their values are not read here)
    const points = gltf.accessors[gltf.meshes[gltf.nodes.find((n) => n.name === 'ramp_corner_cobwebs_merged')!.mesh!].primitives[0].attributes.POSITION].count;
    expect(points).toBeGreaterThan(0);
    const webGeo = new THREE.BufferGeometry();
    webGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(points * 3), 3));
    const scene = new THREE.Group();
    scene.add(new THREE.Mesh(webGeo, new THREE.MeshStandardMaterial()));
    const mounted = mountRampCornerCobwebs(scene, new THREE.Texture());
    expect(mounted.group.name).toBe('ramp_corner_cobwebs');
    const webs = meshesUnder(mounted.group);
    expect(webs.map((w) => w.name)).toEqual(['ramp_corner_cobwebs_merged']);
    for (const w of webs) {
      expect(setToDraw(w)).toBe(true);
      expect((w.material as THREE.Material).userData.softWeb).toBe(true);
      expect((w.material as THREE.MeshBasicMaterial).map).not.toBeNull();
      expect(w.userData.isStandIn).toBeUndefined();
      expect((w.geometry.getAttribute('position') as THREE.BufferAttribute).count).toBe(points);
    }
    for (const d of mounted.disposables) d.dispose();
  });

  it('the made flame tongues are in the build and are what the unit draws: sculpted, shader-lit, never a cone', () => {
    const brazierGlb = resolve(PUBLIC, 'assets/ramp/ramp_brazier_flame.glb');
    const torchGlb = resolve(PUBLIC, RAMP_WALL_TORCH_ASSET_URLS.flameGlb.replace(/^\//, ''));
    expect(nodeMesh(readGlb(brazierGlb).gltf, 'ramp_brazier_flame_tongue').triangles).toBe(448);
    const torch = readGlb(torchGlb).gltf;
    expect(nodeMesh(torch, 'torch_flame_tongues').triangles).toBe(672);
    expect(nodeMesh(torch, 'torch_flame_core').triangles).toBe(240);
    // the rig the unit builds from the made tongue once the made ramp is in (src/world/ramp/index.ts)
    const rig = createRampFlames(
      [{ name: 'brazier', position: [1.85, 0.33, -5.4] as const, width: 1.12, height: 0.88 }],
      7,
      nodeGeometry(brazierGlb, 'ramp_brazier_flame_tongue'),
    );
    expect(rig.group.name).toBe('ramp_sculpted_flames');
    rig.update([true], 1.25);
    const flames = meshesUnder(rig.group);
    expect(flames.length).toBeGreaterThan(0);
    for (const f of flames) {
      expect(f.geometry.type).not.toBe('ConeGeometry');
      expect((f.material as THREE.ShaderMaterial).isShaderMaterial).toBe(true);
      expect((f.geometry.getAttribute('uv') as THREE.BufferAttribute | undefined)?.count ?? 0).toBeGreaterThan(0);
    }
    // lit, a flame is set to be drawn; put out, none is
    expect(flames.some((f) => setToDraw(f) && (!(f instanceof THREE.InstancedMesh) || f.count > 0))).toBe(true);
    rig.update([false], 1.5);
    expect(flames.some((f) => setToDraw(f) && (!(f instanceof THREE.InstancedMesh) || f.count > 0))).toBe(false);
    rig.dispose();
  });

  it('the corridors\' made lining stands in the opening at the ramp\'s foot, through the whole thickness of the wall', () => {
    const dir = resolve(PUBLIC, 'assets/corridors');
    const manifest = JSON.parse(readFileSync(resolve(dir, 'manifest.json'), 'utf8')) as {
      portals: { name: string; opening: string; centre: number[]; width: number; height: number; from: number; to: number }[];
    };
    const portal = manifest.portals.find((p) => p.name === 'ramp_foot')!;
    expect(portal.opening).toBe('Foot of the ramp into the hall');
    const wallZ = RAMP_FOOT_WALL_SOLIDS.map((s) => [s.centre[2] - s.size[2] / 2, s.centre[2] + s.size[2] / 2]);
    for (const [z0, z1] of wallZ) {
      // the lining runs from the wall's ramp-side face to beyond its hall-side face
      expect(portal.from).toBeGreaterThanOrEqual(z1 - 1e-9);
      expect(portal.to).toBeLessThanOrEqual(z0 + 1e-9);
    }
    const opening = RAMP_FOOT_WALL_SOLIDS.find((s) => s.id === 'ramp_foot_wall_over')!;
    expect(portal.width).toBe(opening.size[0]);
    const major = nodeMesh(readGlb(resolve(dir, 'corridors_hero.glb')).gltf, 'corridors_portals_major');
    expect(major.triangles).toBeGreaterThan(1000);
    // the made mesh reaches the wall's ramp-side face and stands wider than the opening on both sides
    expect(major.max[2]).toBeCloseTo(portal.from, 3);
    expect(major.min[0]).toBeLessThan(-opening.size[0] / 2);
    expect(major.max[0]).toBeGreaterThan(opening.size[0] / 2);
  });

  it('SEEDED (the walker put in the hall, the door open): he is still stopped at the wall at the ramp\'s foot', () => {
    const solids = (layoutData.areas as unknown as { id: string; solids: { name: string; centre: number[]; size: number[] }[] }[])
      .find((a) => String(a.id) === RAMP_AREA_ID)!
      .solids.filter((s) => /^Wall at the foot of the ramp/.test(s.name));
    // the wall's solids are the layout's own, value for value what the spec names
    expect(solids.map((s) => s.name)).toEqual(RAMP_FOOT_WALL_SOLIDS.map((s) => s.name));
    expect(solids.map((s) => s.centre)).toEqual(RAMP_FOOT_WALL_SOLIDS.map((s) => [...s.centre]));
    expect(solids.map((s) => s.size)).toEqual(RAMP_FOOT_WALL_SOLIDS.map((s) => [...s.size]));

    const hallFaceZ = RAMP_FOOT_WALL_SOLIDS[0].centre[2] - RAMP_FOOT_WALL_SOLIDS[0].size[2] / 2;
    const radius = nums.bodyWidthM * 0.5;
    const walkIntoWall = (colliders: BoxCollider[], x: number): { z: number; hit: BoxCollider[] } => {
      const walls = colliders.filter((c) => /^Wall at the foot of the ramp/.test(c.name));
      expect(walls).toHaveLength(3);
      for (const c of walls) expect(c.active).toBe(true);
      const sim = new WalkSimulation(showcaseConfig.seed, nums.tickHz);
      const s = sim.state;
      s.mechanisms.tombDoorOpenProgress = 1;
      s.walker.x = x;
      s.walker.z = hallFaceZ - 1.2;
      s.walker.y = -3.5;
      s.areaId = '4';
      // three seconds of the forward key, looking straight at the wall (toward +z)
      for (let i = 0; i < 3 * nums.tickHz; i++) {
        stepLiveTicks(sim, colliders, nums, { forward: 1, right: 0, turn: 0, run: true, yawDelta: Math.PI - s.walker.yaw }, 1);
      }
      expect(s.danger.setBackCount).toBe(0);
      expect(Math.abs(s.walker.x - x)).toBeLessThan(0.05);
      return { z: s.walker.z, hit: walls };
    };

    const before = JSON.stringify(buildLayoutColliders());
    const withNoUnit = [-3.6, 3.6].map((x) => walkIntoWall(buildLayoutColliders(), x).z);
    const ramp = buildRampUnit({ seed: 1, tier: 'rough' });
    const withUnit = [-3.6, 3.6].map((x) => walkIntoWall(buildLayoutColliders(), x).z);
    ramp.dispose();
    for (const z of [...withNoUnit, ...withUnit]) {
      // he walked 1.2 m less his body's half-width and no further: his body stands against the wall's hall face
      expect(z).toBeLessThanOrEqual(hallFaceZ - radius + 0.02);
      expect(z).toBeGreaterThan(hallFaceZ - radius - 0.1);
    }
    expect(withUnit).toEqual(withNoUnit);
    expect(JSON.stringify(buildLayoutColliders())).toBe(before);

    // through the opening between the wall's parts he walks on, up onto the ramp
    const sim = new WalkSimulation(showcaseConfig.seed, nums.tickHz);
    const s = sim.state;
    const colliders = buildLayoutColliders();
    s.mechanisms.tombDoorOpenProgress = 1;
    s.walker.x = 0;
    s.walker.z = hallFaceZ - 1.2;
    s.walker.y = -3.5;
    s.areaId = '4';
    for (let i = 0; i < 3 * nums.tickHz; i++) {
      stepLiveTicks(sim, colliders, nums, { forward: 1, right: 0, turn: 0, run: true, yawDelta: Math.PI - s.walker.yaw }, 1);
    }
    expect(s.walker.z).toBeGreaterThan(hallFaceZ + 0.5 + 1);
  });
});
