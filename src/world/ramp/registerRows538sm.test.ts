// Ruling 538sm (494tt): fifteen rows of the mesh list (src/parts/register.ts, the "// Ramp (Area 3)" block) named
// meshes that nothing builds any more: thirteen were fallback meshes made in code (out with Ruling 538rp, 494rz, and
// Ruling 538rz, 494ss) and two were staging meshes (out with Ruling 538ro). The fifteen rows are gone; the six rows
// that are left name a mesh of a made file under public/assets/ramp, or the group the loader puts one in.
// A row that comes back fails here, and so does a row of the six that goes.

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MESH_TO_PART_ID, PARTS_REGISTER, resolveObjectPartId } from '../../parts/register';
import { buildRampUnit } from './index';

/** The fifteen rows removed: no code builds a mesh of this name and no made file holds one. */
const REMOVED = [
  'ramp_ceiling_corbelled',
  'ramp_clay_jars',
  'ramp_cobwebs',
  'ramp_dart_holes',
  'ramp_edge_rubble',
  'ramp_flames_core',
  'ramp_flames_outer',
  'ramp_floor_limestone',
  'ramp_foot_wall',
  'ramp_gilded_sun_discs',
  'ramp_hardware_bronze',
  'ramp_hardware_iron',
  'ramp_hieroglyph_friezes',
  'ramp_sand_drifts',
  'ramp_walls_painted',
];

/** The six rows kept, each with the row of parts/PARTS.json it names and the made file that holds the mesh. */
const KEPT: ReadonlyArray<readonly [name: string, partId: string, file: string, node: string]> = [
  // the group src/world/ramp/loader.ts puts the made corbels in; the made mesh is the next row
  ['ramp_ceiling_corbels', 'ramp.flat-stone-ceiling-of-the-ramp', 'ceiling_corbels.glb', 'ramp_ceiling_corbels_merged'],
  ['ramp_ceiling_corbels_merged', 'ramp.flat-stone-ceiling-of-the-ramp', 'ceiling_corbels.glb', 'ramp_ceiling_corbels_merged'],
  ['ramp_corner_cobwebs_merged', 'ramp.cobwebs', 'cobwebs.glb', 'ramp_corner_cobwebs_merged'],
  ['ramp_dart_bezels_mesh', 'ramp.dart-holes', 'dart_holes.glb', 'ramp_dart_bezels_mesh'],
  ['ramp_brazier_embers', 'ramp.braziers-and-fire-bowls', 'ramp_brazier.glb', 'ramp_brazier_embers'],
  ['ramp_trap_stone', 'ramp.raised-trap-stone', 'trap_stone.glb', 'ramp_trap_stone'],
];

const PUBLIC = resolve(__dirname, '../../../public');
const RAMP_ASSETS = join(PUBLIC, 'assets/ramp');
const LOADER = resolve(__dirname, 'loader.ts');

/** The names of the nodes and meshes a made file holds (read from the file's own JSON part). */
function namesInGlb(path: string): string[] {
  const buf = readFileSync(path);
  expect(buf.toString('ascii', 0, 4), path).toBe('glTF');
  const json = JSON.parse(buf.subarray(20, 20 + buf.readUInt32LE(12)).toString('utf8')) as {
    nodes?: { name?: string }[];
    meshes?: { name?: string }[];
  };
  return [...(json.nodes ?? []), ...(json.meshes ?? [])].map((n) => n.name ?? '');
}

function glbFilesUnder(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) out.push(...glbFilesUnder(path));
    else if (entry.endsWith('.glb')) out.push(path);
  }
  return out;
}

function meshNamesUnder(root: THREE.Object3D): string[] {
  const names: string[] = [];
  root.traverse((o) => {
    if (o instanceof THREE.Mesh || o instanceof THREE.Points || o instanceof THREE.Sprite) names.push(o.name);
  });
  return names;
}

function named(name: string): THREE.Object3D {
  const obj = new THREE.Object3D();
  obj.name = name;
  return obj;
}

describe('Entry Ramp: the rows of the mesh list (Ruling 538sm, 494tt)', () => {
  it('has no row for the fifteen meshes that nothing builds, and a mesh of such a name finds no row', () => {
    expect(REMOVED).toHaveLength(15);
    expect(new Set(REMOVED).size).toBe(15);
    for (const name of REMOVED) {
      expect(MESH_TO_PART_ID.has(name), name).toBe(false);
      expect(resolveObjectPartId(named(name)), name).toBeNull();
    }
  });

  it('none of the fifteen is built in code on any tier, and no made file of the build holds one', () => {
    for (const tier of ['rough', 'preview', 'film'] as const) {
      const ramp = buildRampUnit({ seed: 1, tier });
      const built = [...ramp.meshes.map((m) => m.name), ...meshNamesUnder(ramp.group)];
      for (const name of REMOVED) expect(built, `${tier} ${name}`).not.toContain(name);
      ramp.dispose();
    }
    const files = glbFilesUnder(PUBLIC);
    expect(files.length).toBeGreaterThan(100);
    const held = new Set(files.flatMap((f) => namesInGlb(f)));
    for (const name of REMOVED) expect(held.has(name), name).toBe(false);
  });

  it('keeps the six rows whose mesh a made file of the ramp holds, each on its row of parts/PARTS.json', () => {
    expect(KEPT).toHaveLength(6);
    const loaderText = readFileSync(LOADER, 'utf8');
    for (const [name, partId, file, node] of KEPT) {
      expect(MESH_TO_PART_ID.get(name), name).toBe(partId);
      expect(PARTS_REGISTER.has(partId), partId).toBe(true);
      expect(resolveObjectPartId(named(name)), name).toBe(partId);
      expect(namesInGlb(join(RAMP_ASSETS, file)), `${file} holds ${node}`).toContain(node);
      // the one row that is not a file's own mesh is the group the loader makes for it
      if (name !== node) expect(loaderText).toContain(`group.name = '${name}';`);
    }
    // the mesh list holds these six rows for the ramp and no other
    const rampRows = [...MESH_TO_PART_ID.keys()].filter((k) => k.startsWith('ramp_')).sort();
    expect(rampRows).toEqual(KEPT.map(([name]) => name).sort());
  });
});
