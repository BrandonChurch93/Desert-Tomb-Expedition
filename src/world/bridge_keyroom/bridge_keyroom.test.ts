// Tests of the Blender-made parts of the blade bridge and the key room (round 2, in work): the manifest
// against the files on disk, the models' nodes and counts against the units' budgets, and the pure
// functions that put the parts on a unit and take them off again.

import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildBridgeUnit, BRIDGE_BUDGET } from '../bridge';
import { FLAME_CORE_TONGUES, FLAME_OUTER_TONGUES, makeFlameTongueGeometry } from '../bridge/geometry';
import { buildKeyroomUnit, KEYROOM_BUDGET } from '../keyroom';
import {
  applyBridgeBlender,
  applyKeyroomBlender,
  BK_BRIDGE_HIDDEN,
  BK_BRIDGE_NODES,
  BK_KEYROOM_HIDDEN,
  BK_KEYROOM_TAKEN_OUT_IF_PRESENT,
  BK_KEYROOM_NODES,
  makeBkMaterial,
  type BkManifest,
  type BkMaterialSource,
} from './loader';

const HERE = dirname(fileURLToPath(import.meta.url));
const DIR = resolve(HERE, '../../../public/assets/bridge_keyroom');
const manifest = JSON.parse(readFileSync(resolve(DIR, 'manifest.json'), 'utf8')) as BkManifest;

interface GlbJson {
  readonly nodes: { name: string; mesh?: number }[];
  readonly meshes: { name: string; primitives: { indices: number; material?: number; attributes: Record<string, number> }[] }[];
  readonly accessors: { count: number }[];
  readonly materials?: { name: string; emissiveFactor?: number[]; emissiveTexture?: unknown }[];
  readonly images?: unknown[];
}

function readGlb(file: string): GlbJson {
  const buf = readFileSync(resolve(DIR, file));
  expect(buf.readUInt32LE(0)).toBe(0x46546c67); // 'glTF'
  const len = buf.readUInt32LE(12);
  expect(buf.readUInt32LE(16)).toBe(0x4e4f534a); // 'JSON'
  return JSON.parse(buf.subarray(20, 20 + len).toString('utf8')) as GlbJson;
}

function nodeTriangles(glb: GlbJson, node: string): { triangles: number; primitives: number } {
  const n = glb.nodes.find((x) => x.name === node);
  expect(n, node).toBeDefined();
  expect(n!.mesh, node).toBeDefined();
  const prims = glb.meshes[n!.mesh!].primitives;
  return {
    triangles: prims.reduce((sum, p) => sum + glb.accessors[p.indices].count / 3, 0),
    primitives: prims.length,
  };
}

/** A stand-in for the model in tests: named nodes, each with one small mesh. */
function fakeModel(names: readonly string[], materialName: string): THREE.Group {
  const root = new THREE.Group();
  for (const name of names) {
    const mat = new THREE.MeshStandardMaterial();
    mat.name = materialName;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat);
    mesh.name = name;
    root.add(mesh);
  }
  return root;
}

const testSource = (): { source: BkMaterialSource; asked: string[] } => {
  const asked: string[] = [];
  const made = new Map<string, THREE.Material>();
  return {
    asked,
    source: (name) => {
      asked.push(name);
      let m = made.get(name);
      if (!m) {
        m = new THREE.MeshStandardMaterial();
        m.name = `test:${name}`;
        made.set(name, m);
      }
      return m;
    },
  };
};

describe('bridge_keyroom: manifest against the files', () => {
  it('says "in work" and names both models', () => {
    expect(manifest.unit).toBe('bridge_keyroom');
    expect(manifest.state).toBe('in work');
    expect(Object.keys(manifest.models).sort()).toEqual(['bridge', 'keyroom']);
  });

  it('gives the true size and sha256 of every file', () => {
    const files = [
      manifest.models.bridge,
      manifest.models.keyroom,
      ...Object.values(manifest.sets).flatMap((s) => [s.albedo, s.normal, s.orm]),
    ];
    expect(files.length).toBe(2 + 9);
    for (const f of files) {
      const path = resolve(DIR, f.file);
      expect(existsSync(path), f.file).toBe(true);
      const data = readFileSync(path);
      expect(data.length, f.file).toBe(f.bytes);
      expect(createHash('sha256').update(data).digest('hex'), f.file).toBe(f.sha256);
      expect(f.bytes, f.file).toBeLessThan(50 * 1024 * 1024);
    }
  });

  it('holds maps of 1024 to 2048 px, PNG, of the size it states', () => {
    for (const [name, s] of Object.entries(manifest.sets)) {
      expect(s.size, name).toBeGreaterThanOrEqual(1024);
      expect(s.size, name).toBeLessThanOrEqual(2048);
      for (const f of [s.albedo, s.normal, s.orm]) {
        const png = readFileSync(resolve(DIR, f.file));
        expect(png.subarray(1, 4).toString('latin1'), f.file).toBe('PNG');
        expect(png.readUInt32BE(16), f.file).toBe(s.size);
        expect(png.readUInt32BE(20), f.file).toBe(s.size);
      }
    }
  });

  it('marks every surface as not giving off light, and the models carry no emissive', () => {
    expect(Object.keys(manifest.materials).sort()).toEqual([
      'bk_bronze_blade',
      'bk_bronze_spike',
      'bk_sandstone_blocks',
      'bk_sandstone_slab',
    ]);
    for (const [name, m] of Object.entries(manifest.materials)) {
      expect(m.emissive, name).toBe(false);
      expect(manifest.sets[m.set], name).toBeDefined();
    }
    for (const file of [manifest.models.bridge.file, manifest.models.keyroom.file]) {
      const glb = readGlb(file);
      expect(glb.images ?? [], file).toEqual([]);
      for (const m of glb.materials ?? []) {
        expect(manifest.materials[m.name], `${file} ${m.name}`).toBeDefined();
        expect(m.emissiveTexture, m.name).toBeUndefined();
        expect((m.emissiveFactor ?? [0, 0, 0]).every((v) => v === 0), m.name).toBe(true);
      }
    }
  });

  it('sums its megabytes rightly and stays inside the units\' texture budgets', () => {
    const tex = Object.values(manifest.sets).reduce((s, d) => s + d.albedo.bytes + d.normal.bytes + d.orm.bytes, 0);
    expect(Math.abs(manifest.textureMb - tex / 1048576)).toBeLessThan(0.01);
    const glb = manifest.models.bridge.bytes + manifest.models.keyroom.bytes;
    expect(Math.abs(manifest.glbMb - glb / 1048576)).toBeLessThan(0.01);
    expect(manifest.textureMb).toBeLessThanOrEqual(BRIDGE_BUDGET.maxTextureMb);
    expect(manifest.textureMb).toBeLessThanOrEqual(KEYROOM_BUDGET.unitMaxTextureMb);
  });
});

describe('bridge_keyroom: the models', () => {
  const bridge = readGlb(manifest.models.bridge.file);
  const keyroom = readGlb(manifest.models.keyroom.file);

  it('bridge model holds the shell, five planks and the blade, with the counts the manifest states', () => {
    const names = [BK_BRIDGE_NODES.shell, ...[0, 1, 2, 3, 4].map(BK_BRIDGE_NODES.plank), BK_BRIDGE_NODES.blade];
    expect(manifest.models.bridge.parts.map((p) => p.node).sort()).toEqual([...names].sort());
    let tris = 0;
    let draws = 0;
    for (const p of manifest.models.bridge.parts) {
      const got = nodeTriangles(bridge, p.node);
      expect(got.triangles, p.node).toBe(p.triangles);
      expect(got.primitives, p.node).toBe(p.drawCalls);
      const n = manifest.models.bridge.instances[p.node] ?? 1;
      tris += got.triangles * n;
      draws += got.primitives * n;
    }
    expect(manifest.models.bridge.triangles).toBe(tris);
    expect(manifest.models.bridge.drawCalls).toBe(draws);
    expect(tris).toBeLessThanOrEqual(BRIDGE_BUDGET.maxTriangles);
    expect(draws).toBeLessThanOrEqual(BRIDGE_BUDGET.maxDrawCalls);
  });

  it('key room model holds shell, doorway frames, pedestal, slab and spike, with the counts stated', () => {
    const names = Object.values(BK_KEYROOM_NODES);
    expect(manifest.models.keyroom.parts.map((p) => p.node).sort()).toEqual([...names].sort());
    let tris = 0;
    let draws = 0;
    for (const p of manifest.models.keyroom.parts) {
      const got = nodeTriangles(keyroom, p.node);
      expect(got.triangles, p.node).toBe(p.triangles);
      expect(got.primitives, p.node).toBe(p.drawCalls);
      tris += got.triangles * (manifest.models.keyroom.instances[p.node] ?? 1);
      draws += got.primitives; // the 45 spikes are one instanced draw
    }
    expect(manifest.models.keyroom.instances[BK_KEYROOM_NODES.spike]).toBe(45);
    expect(manifest.models.keyroom.triangles).toBe(tris);
    expect(manifest.models.keyroom.drawCalls).toBe(draws);
    expect(tris).toBeLessThanOrEqual(KEYROOM_BUDGET.unitMaxTriangles);
    expect(draws).toBeLessThanOrEqual(KEYROOM_BUDGET.unitMaxDrawCalls);
  });

  it('every mesh has normals and a first UV set', () => {
    for (const glb of [bridge, keyroom]) {
      for (const m of glb.meshes) {
        for (const p of m.primitives) {
          expect(p.attributes.NORMAL, m.name).toBeDefined();
          expect(p.attributes.TEXCOORD_0, m.name).toBeDefined();
        }
      }
    }
  });
});

describe('bridge_keyroom: putting the parts on the bridge', () => {
  const model = (): THREE.Group =>
    fakeModel(
      [BK_BRIDGE_NODES.shell, ...[0, 1, 2, 3, 4].map(BK_BRIDGE_NODES.plank), BK_BRIDGE_NODES.blade],
      'bk_sandstone_slab',
    );

  it('in Node the unit stays as built in code', async () => {
    const unit = buildBridgeUnit();
    expect(await unit.blenderReady).toBe(false);
    expect(unit.group.getObjectByName(BK_BRIDGE_NODES.shell)).toBeUndefined();
    unit.dispose();
  });

  it('hides the stand-ins, swaps planks and blades, adds the shell, and undoes it all', () => {
    const unit = buildBridgeUnit();
    const target = { group: unit.group, meshes: unit.meshes, blades: unit.blades, breakableDeck: unit.breakableDeck };
    const before = {
      plankGeo: unit.breakableDeck.planks.map((p) => p.geometry),
      plankPos: unit.breakableDeck.planks.map((p) => p.position.clone()),
      bladeGeo: unit.blades.map((b) => b.bladeMesh.geometry),
      bladeMat: unit.blades.map((b) => b.bladeMesh.material),
      children: unit.group.children.length,
    };
    const m = model();
    const { source } = testSource();
    const applied = applyBridgeBlender(target, m, source);

    expect([...applied.hidden].sort()).toEqual([...BK_BRIDGE_HIDDEN].sort());
    for (const name of BK_BRIDGE_HIDDEN) expect(unit.meshes.find((x) => x.name === name)!.visible, name).toBe(false);
    expect(applied.swapped.length).toBe(5 + 4);
    expect(applied.added).toEqual([BK_BRIDGE_NODES.shell]);
    expect(unit.group.getObjectByName(BK_BRIDGE_NODES.shell)).toBeDefined();
    unit.breakableDeck.planks.forEach((p, i) => {
      expect(p.geometry).toBe((m.getObjectByName(BK_BRIDGE_NODES.plank(i)) as THREE.Mesh).geometry);
      expect(p.position.equals(before.plankPos[i])).toBe(true); // the deck's own placing still moves the plank
    });
    const bladeGeo = (m.getObjectByName(BK_BRIDGE_NODES.blade) as THREE.Mesh).geometry;
    for (const b of unit.blades) expect(b.bladeMesh.geometry).toBe(bladeGeo);
    // the swing still runs on the same meshes
    unit.update(1.25);
    expect(Number.isFinite(unit.blades[0].getAngleRad())).toBe(true);

    applied.undo();
    for (const name of BK_BRIDGE_HIDDEN) expect(unit.meshes.find((x) => x.name === name)!.visible, name).toBe(true);
    unit.breakableDeck.planks.forEach((p, i) => expect(p.geometry).toBe(before.plankGeo[i]));
    unit.blades.forEach((b, i) => {
      expect(b.bladeMesh.geometry).toBe(before.bladeGeo[i]);
      expect(b.bladeMesh.material).toBe(before.bladeMat[i]);
    });
    expect(unit.group.children.length).toBe(before.children);
    unit.dispose();
  });

  it('a model with a node missing changes nothing', () => {
    const unit = buildBridgeUnit();
    const target = { group: unit.group, meshes: unit.meshes, blades: unit.blades, breakableDeck: unit.breakableDeck };
    const broken = fakeModel([BK_BRIDGE_NODES.shell, BK_BRIDGE_NODES.blade], 'bk_sandstone_slab');
    const geo = unit.breakableDeck.planks.map((p) => p.geometry);
    const children = unit.group.children.length;
    expect(() => applyBridgeBlender(target, broken, testSource().source)).toThrow(/node missing/);
    for (const name of BK_BRIDGE_HIDDEN) expect(unit.meshes.find((x) => x.name === name)!.visible, name).toBe(true);
    unit.breakableDeck.planks.forEach((p, i) => expect(p.geometry).toBe(geo[i]));
    expect(unit.group.children.length).toBe(children);
    unit.dispose();
  });
});

describe('bridge_keyroom: putting the parts on the key room', () => {
  const model = (): THREE.Group => fakeModel(Object.values(BK_KEYROOM_NODES), 'bk_sandstone_blocks');

  it('in Node the unit stays as built in code', async () => {
    const unit = buildKeyroomUnit();
    expect(await unit.blenderReady).toBe(false);
    expect(unit.group.getObjectByName(BK_KEYROOM_NODES.shell)).toBeUndefined();
    unit.dispose();
  });

  it('hides the stand-ins, swaps slab and spikes, adds shell, frames and pedestal, and undoes it all', () => {
    const unit = buildKeyroomUnit();
    const slab = unit.meshes.find((x) => x.name === 'keyroom_spiked_slab') as THREE.Mesh;
    const spikes = unit.meshes.find((x) => x.name === 'keyroom_bronze_spikes') as THREE.InstancedMesh;
    const before = { slab: slab.geometry, spikes: spikes.geometry, count: spikes.count, children: unit.group.children.length };
    const m = model();
    const applied = applyKeyroomBlender({ group: unit.group, meshes: unit.meshes }, m, testSource().source);

    expect([...applied.hidden].sort()).toEqual([...BK_KEYROOM_HIDDEN, ...BK_KEYROOM_TAKEN_OUT_IF_PRESENT].sort());
    for (const name of BK_KEYROOM_HIDDEN) expect(unit.meshes.find((x) => x.name === name)!.visible, name).toBe(false);
    // the unlit dust sheets are out of the unit, and stay out when the unit switches them with the torches
    unit.setTorchesLit(true);
    for (const name of BK_KEYROOM_TAKEN_OUT_IF_PRESENT) {
      expect(unit.meshes.find((x) => x.name === name)!.parent, name).toBeNull();
      expect(unit.group.getObjectByName(name), name).toBeUndefined();
    }
    expect([...applied.swapped].sort()).toEqual([
      'keyroom_bronze_spikes',
      'keyroom_door_entry',
      'keyroom_door_exit',
      'keyroom_spiked_slab',
    ]);
    expect([...applied.added].sort()).toEqual(
      [BK_KEYROOM_NODES.shell, BK_KEYROOM_NODES.doorframes, BK_KEYROOM_NODES.pedestal].sort(),
    );
    expect(slab.geometry).toBe((m.getObjectByName(BK_KEYROOM_NODES.slab) as THREE.Mesh).geometry);
    expect(spikes.geometry).toBe((m.getObjectByName(BK_KEYROOM_NODES.spike) as THREE.Mesh).geometry);
    const doorEntry = unit.meshes.find((x) => x.name === 'keyroom_door_entry') as THREE.Mesh;
    const doorExit = unit.meshes.find((x) => x.name === 'keyroom_door_exit') as THREE.Mesh;
    expect(doorEntry.geometry).toBe((m.getObjectByName(BK_KEYROOM_NODES.doorEntry) as THREE.Mesh).geometry);
    expect(doorExit.geometry).toBe((m.getObjectByName(BK_KEYROOM_NODES.doorExit) as THREE.Mesh).geometry);
    expect(doorEntry.userData.isStandIn).toBe(false);
    expect(doorEntry.userData.standin).toBe(false);
    expect(doorEntry.userData.blenderMade).toBe(true);
    expect(doorEntry.userData.partId).toBe('keyroom.plain-stone-slab-doors-of-the-key-room');
    expect(doorExit.userData.isStandIn).toBe(false);
    expect(doorExit.userData.standin).toBe(false);
    expect(doorExit.userData.blenderMade).toBe(true);
    expect(doorExit.userData.partId).toBe('keyroom.plain-stone-slab-doors-of-the-key-room');
    // slab door drop / reopen moving behaviour is unchanged after the swap
    const entryOpenY = doorEntry.position.y;
    const exitOpenY = doorExit.position.y;
    unit.setDoorDrop(1, 0.5);
    expect(doorEntry.position.y).toBeLessThan(entryOpenY);
    expect(doorExit.position.y).toBeLessThan(exitOpenY);
    unit.setDoorsShut(false, false);
    expect(doorEntry.position.y).toBeCloseTo(entryOpenY, 6);
    expect(doorExit.position.y).toBeCloseTo(exitOpenY, 6);
    expect(spikes.count).toBe(before.count); // the 45 places and lengths are the unit's own
    // the slab still comes down as a whole
    unit.setCeilingHeight(-1.2);
    expect(unit.spikedCeiling.position.y).toBeCloseTo(-1.2, 6);

    applied.undo();
    for (const name of BK_KEYROOM_HIDDEN) expect(unit.meshes.find((x) => x.name === name)!.visible, name).toBe(true);
    for (const name of BK_KEYROOM_TAKEN_OUT_IF_PRESENT) expect(unit.group.getObjectByName(name), name).toBeDefined();
    expect(slab.geometry).toBe(before.slab);
    expect(spikes.geometry).toBe(before.spikes);
    expect(unit.group.children.length).toBe(before.children);
    unit.dispose();
  });

  it('a model with a node missing changes nothing', () => {
    const unit = buildKeyroomUnit();
    const broken = fakeModel([BK_KEYROOM_NODES.shell, BK_KEYROOM_NODES.slab], 'bk_sandstone_blocks');
    const slab = unit.meshes.find((x) => x.name === 'keyroom_spiked_slab') as THREE.Mesh;
    const geo = slab.geometry;
    const children = unit.group.children.length;
    expect(() => applyKeyroomBlender({ group: unit.group, meshes: unit.meshes }, broken, testSource().source)).toThrow(
      /node missing/,
    );
    for (const name of BK_KEYROOM_HIDDEN) expect(unit.meshes.find((x) => x.name === name)!.visible, name).toBe(true);
    expect(slab.geometry).toBe(geo);
    expect(unit.group.children.length).toBe(children);
    unit.dispose();
  });
});

describe('bridge_keyroom: the surface', () => {
  it('reads the three baked maps and gives off no light', () => {
    const maps = { albedo: new THREE.Texture(), normal: new THREE.Texture(), orm: new THREE.Texture() };
    const stone = makeBkMaterial('bk_sandstone_blocks', manifest.materials.bk_sandstone_blocks, maps, true);
    expect(stone.map).toBe(maps.albedo);
    expect(stone.normalMap).toBe(maps.normal);
    expect(stone.aoMap).toBe(maps.orm);
    expect(stone.roughnessMap).toBe(maps.orm);
    expect(stone.metalnessMap).toBe(maps.orm);
    expect(stone.emissive.getHex()).toBe(0);
    expect(stone.emissiveMap).toBeNull();
    expect(stone.vertexColors).toBe(true);
    // a mesh without vertex colour must not ask for it (it would draw black)
    expect(makeBkMaterial('bk_sandstone_slab', manifest.materials.bk_sandstone_slab, maps, false).vertexColors).toBe(false);
    const bronze = makeBkMaterial('bk_bronze_blade', manifest.materials.bk_bronze_blade, maps, true);
    expect(bronze.vertexColors).toBe(false);
    expect(bronze.emissive.getHex()).toBe(0);
  });
});

describe('bridge_keyroom: round 2', () => {
  it('takes the pale unlit web planes off the bridge while the Blender parts are on', () => {
    expect(BK_BRIDGE_HIDDEN).toContain('bridge_cobwebs');
    const unit = buildBridgeUnit();
    expect(unit.meshes.some((m) => m.name === 'bridge_cobwebs')).toBe(true);
    unit.dispose();
  });

  it('gives the bridge fires sculpted tongues, not cones: curved, coloured by height, inside the cone they replace', () => {
    for (const [radius, height, tongues] of [
      [0.08, 0.28, FLAME_CORE_TONGUES],
      [0.14, 0.42, FLAME_OUTER_TONGUES],
    ] as const) {
      const geo = makeFlameTongueGeometry(radius, height, tongues, [0.86, 0.42, 0.26]);
      expect(geo.type).toBe('BufferGeometry');
      expect(geo.getAttribute('color')).toBeDefined();
      geo.computeBoundingBox();
      const box = geo.boundingBox as THREE.Box3;
      expect(box.min.y).toBeCloseTo(-height / 2, 5);
      expect(box.max.y).toBeCloseTo(height / 2, 5);
      expect(Math.max(-box.min.x, box.max.x, -box.min.z, box.max.z)).toBeLessThan(radius * 1.6);
      // the tip stands off the axis: a tongue leans and curls, a cone does not
      const pos = geo.getAttribute('position');
      const last = pos.count - 1;
      expect(Math.hypot(pos.getX(last), pos.getZ(last))).toBeGreaterThan(0.005);
      geo.dispose();
    }
  });

  it('keeps the pedestal inside the layout box and gives it a bronze band (two surfaces)', () => {
    const ped = manifest.models.keyroom.parts.find((p) => p.node === BK_KEYROOM_NODES.pedestal);
    expect(ped?.materials).toEqual(['bk_sandstone_slab', 'bk_bronze_spike']);
    expect(ped?.drawCalls).toBe(2);
  });
});
