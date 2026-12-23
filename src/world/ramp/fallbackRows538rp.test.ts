// Ruling 538rp (494rz): the Entry Ramp's fifteen fallback meshes made in code that sat behind made rows.
// In play none of them can be drawn: the ramp's group stays hidden until the made ramp, the corridors and the
// holders are in (src/scenes/stageRampCorridors.ts), and the tomb's door waits on the same group. So:
//  - eleven are no longer built at all (their builders, materials and three texture sets are gone);
//  - four are still built, because tests of other owners read them from the unit in Node
//    (src/world/corridors/corridors.test.ts: `ramp_foot_wall`; src/world/shared/softVfx.test.ts: a flame and a
//    web). They leave the scene once the made ramp is in, so no row of the mesh list names them.
// The bounds are read from the made ramp's own file, not from a mesh made in code. Collision and play read the
// layout, never the unit. A made ramp that fails to load is loud, and nothing made in code is drawn in its place.

import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import layoutData from '../../../world/layout.json';
import { setSectionLoadRetry } from '../../core/sectionLoadRetry';
import { collectMeshInventory, syncStandInFlags } from '../../parts/register';
import { buildLayoutColliders } from '../../scenes/colliders';
import { buildRampUnit, type RampUnitResult } from './index';
import {
  RAMP_FALLBACKS_OUT_ON_MOUNT_NAMES,
  hideRampStaging,
  takeRampFallbacksOutOfScene,
  type RampManifest,
} from './loader';
import { RAMP_AREA_ID, RAMP_TRAP_STONE } from './spec';

afterEach(() => {
  setSectionLoadRetry(null);
  vi.unstubAllGlobals();
});

/** The eleven that are gone: the unit builds none of them. */
const GONE = [
  'ramp_brazier_embers',
  'ramp_ceiling_corbelled',
  'ramp_dart_holes',
  'ramp_edge_rubble',
  'ramp_floor_limestone',
  'ramp_hardware_bronze',
  'ramp_hardware_iron',
  'ramp_hieroglyph_friezes',
  'ramp_sand_drifts',
  'ramp_trap_stone',
  'ramp_walls_painted',
];
/** The four still built for the Node tests of other owners; out of the scene once the made ramp is in. */
const OUT_ON_MOUNT = ['ramp_cobwebs', 'ramp_flames_core', 'ramp_flames_outer', 'ramp_foot_wall'];
/** The fifteen rows of Ruling 538rp. */
const FIFTEEN = [...GONE, ...OUT_ON_MOUNT].sort();
/** The rows the register (src/parts/register.ts) gives the four in the mesh list. */
const FOUR_ROW_LABELS = ['ramp.cobwebs', 'ramp.painted-side-walls-of-the-ramp', 'ramp.wall-torches-in-holders'];
/** The rows the register gave the fifteen in the mesh list. */
const FIFTEEN_ROW_LABELS = [
  ...FOUR_ROW_LABELS,
  'front.sand-drifts-heaps-and-cones',
  'ramp.braziers-and-fire-bowls',
  'ramp.dart-holes',
  'ramp.flat-stone-ceiling-of-the-ramp',
  'ramp.raised-trap-stone',
  'ramp.stone-floor-slabs',
];
/** The three of Ruling 538ro part B item 3 (out of the scene with the made ramp), and the dust the made card adopts. */
const OTHER_CODE_MADE = ['ramp_clay_jars', 'ramp_daylight_shafts', 'ramp_dust_motes', 'ramp_gilded_sun_discs'];

const ASSETS = resolve(__dirname, '../../../public/assets/ramp');

interface Gltf {
  nodes: { name: string; mesh?: number; translation?: number[]; rotation?: number[]; scale?: number[] }[];
  meshes: { primitives: { attributes: Record<string, number>; indices?: number }[] }[];
  accessors: { count: number; min?: number[]; max?: number[] }[];
}

function readGlb(path: string): Gltf {
  const buf = readFileSync(path);
  expect(buf.toString('ascii', 0, 4)).toBe('glTF');
  const len = buf.readUInt32LE(12);
  return JSON.parse(buf.subarray(20, 20 + len).toString('utf8')) as Gltf;
}

/** The box of a node's own mesh, from the file's accessors (the node carries no move, turn or scale). */
function nodeBox(gltf: Gltf, name: string): { min: number[]; max: number[]; triangles: number } {
  const node = gltf.nodes.find((n) => n.name === name);
  expect(node, `node ${name}`).toBeDefined();
  expect(node!.translation ?? [0, 0, 0]).toEqual([0, 0, 0]);
  expect(node!.rotation ?? [0, 0, 0, 1]).toEqual([0, 0, 0, 1]);
  expect(node!.scale ?? [1, 1, 1]).toEqual([1, 1, 1]);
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
  return { min, max, triangles };
}

function meshNamesUnder(root: THREE.Object3D): string[] {
  const names: string[] = [];
  root.traverse((o) => {
    if (o instanceof THREE.Mesh || o instanceof THREE.Points || o instanceof THREE.Sprite) names.push(o.name);
  });
  return names;
}

/** Builds the ramp as a page does: the unit asks for the made ramp only where there is a `window`. */
function buildRampAsInAPage(): RampUnitResult {
  vi.stubGlobal('window', {});
  try {
    return buildRampUnit({ seed: 1 });
  } finally {
    vi.unstubAllGlobals();
  }
}

describe('Entry Ramp: the fifteen fallback meshes made in code (Ruling 538rp, 494rz)', () => {
  it('builds none of the eleven that could never be drawn in play', () => {
    const ramp = buildRampUnit({ seed: 1, tier: 'rough' });
    const built = [...ramp.meshes.map((m) => m.name), ...meshNamesUnder(ramp.group)];
    for (const n of GONE) expect(built, n).not.toContain(n);
    expect('trapStoneMesh' in ramp).toBe(false);
    ramp.dispose();
  });

  it('fails if a row returns: the unit builds these code-made meshes and no other, on every tier', () => {
    for (const tier of ['rough', 'preview', 'film'] as const) {
      const ramp = buildRampUnit({ seed: 1, tier });
      const want = [...OUT_ON_MOUNT, ...OTHER_CODE_MADE].sort();
      expect(ramp.meshes.map((m) => m.name).sort()).toEqual(want);
      expect(meshNamesUnder(ramp.group).sort()).toEqual(want);
      ramp.dispose();
    }
  });

  it('once the made ramp is in, none of the fifteen is in the scene and no row of the mesh list names one', () => {
    expect([...RAMP_FALLBACKS_OUT_ON_MOUNT_NAMES].sort()).toEqual(OUT_ON_MOUNT);
    const ramp = buildRampUnit({ seed: 1, tier: 'rough' });
    // what the unit does when the made ramp arrives (src/world/ramp/index.ts)
    hideRampStaging(ramp.meshes);
    const out = takeRampFallbacksOutOfScene(ramp.meshes);
    expect([...out].sort()).toEqual(OUT_ON_MOUNT);
    const under = meshNamesUnder(ramp.group);
    for (const n of FIFTEEN) expect(under, n).not.toContain(n);
    // of the unit's own code-made meshes only the dust is left in the scene (the made card adopts it)
    expect(under).toEqual(['ramp_dust_motes']);
    // The mesh list names a row by its part where the register knows the mesh's name, else by the mesh's name.
    // Before the made ramp is in, the four are rows of it; after, the only row left is the dust.
    const fresh = buildRampUnit({ seed: 1, tier: 'rough' });
    syncStandInFlags(fresh.group);
    const before = collectMeshInventory(fresh.group).map((r) => r.rawLabel);
    for (const part of FOUR_ROW_LABELS) expect(before, part).toContain(part);
    fresh.dispose();
    syncStandInFlags(ramp.group);
    const rows = collectMeshInventory(ramp.group);
    for (const row of rows) {
      expect(FIFTEEN, row.rawLabel).not.toContain(row.rawLabel);
      expect(FIFTEEN_ROW_LABELS, row.rawLabel).not.toContain(row.rawLabel);
    }
    expect(rows.map((r) => r.rawLabel)).toEqual(['ramp_dust_motes']);
    // the unit still frees the four: they stay in its own list
    for (const n of OUT_ON_MOUNT) {
      const mesh = ramp.meshes.find((m) => m.name === n)!;
      expect(mesh.parent).toBeNull();
      expect(mesh.visible).toBe(false);
    }
    ramp.dispose();
  });

  it('reads the ramp\'s bounds from the made ramp\'s own file: they are the layout\'s Area 3', () => {
    const manifest = JSON.parse(readFileSync(resolve(ASSETS, 'manifest.json'), 'utf8')) as RampManifest;
    const gltf = readGlb(resolve(ASSETS, manifest.mesh));
    const area3 = (layoutData.areas as unknown as { id: string; bounds: { min: number[]; max: number[] }; floor_level: number }[]).find(
      (a) => String(a.id) === RAMP_AREA_ID,
    )!;
    const arch = nodeBox(gltf, manifest.nodes.architecture);
    // floor, walls and ceiling: z is the area's own; in x the made walls stand 0.012 m outside the area's sides
    expect(Math.abs(arch.min[0] - area3.bounds.min[0])).toBeLessThan(0.02);
    expect(Math.abs(arch.max[0] - area3.bounds.max[0])).toBeLessThan(0.02);
    expect(arch.min[2]).toBeCloseTo(area3.bounds.min[2], 3);
    expect(arch.max[2]).toBeCloseTo(area3.bounds.max[2], 3);
    // the floor's top starts at the doorway's level and runs down below the area's foot; the ceiling reaches its top
    expect(arch.max[1]).toBeGreaterThanOrEqual(area3.bounds.max[1] - 1e-4);
    expect(arch.min[1]).toBeLessThan(area3.bounds.min[1]);
    expect(area3.floor_level).toBeLessThan(arch.max[1]);
    expect(area3.floor_level).toBeGreaterThan(arch.min[1]);
    expect(arch.triangles).toBeGreaterThan(500);
    // the raised stone: its box holds the layout's stone, centre for centre on the floor plan
    const stone = nodeBox(gltf, manifest.nodes.trapStone);
    expect((stone.min[0] + stone.max[0]) / 2).toBeCloseTo(RAMP_TRAP_STONE.centre[0], 2);
    expect((stone.min[2] + stone.max[2]) / 2).toBeCloseTo(RAMP_TRAP_STONE.centre[2], 2);
    expect(stone.max[0] - stone.min[0]).toBeCloseTo(RAMP_TRAP_STONE.size[0], 2);
    expect(stone.min[1]).toBeLessThan(RAMP_TRAP_STONE.centre[1]);
    expect(stone.max[1]).toBeGreaterThan(RAMP_TRAP_STONE.centre[1]);
    expect(stone.triangles).toBeGreaterThan(0);
  });

  it('fails loudly if a file of the made ramp is missing or empty: there is no mesh in code to fall back to', () => {
    const manifest = JSON.parse(readFileSync(resolve(ASSETS, 'manifest.json'), 'utf8')) as RampManifest;
    const files = [
      manifest.mesh,
      ...manifest.lightmaps.packs,
      ...Object.values(manifest.materials).flatMap((m) => [m.albedo, m.normal]),
    ].filter((f): f is string => typeof f === 'string' && f.length > 0);
    expect(files.length).toBeGreaterThan(6);
    for (const f of files) {
      const path = resolve(ASSETS, f);
      expect(existsSync(path), `public/assets/ramp/${f}`).toBe(true);
      expect(readFileSync(path).length, `public/assets/ramp/${f}`).toBeGreaterThan(64);
    }
    const gltf = readGlb(resolve(ASSETS, manifest.mesh));
    for (const name of [manifest.nodes.architecture, manifest.nodes.trapStone]) {
      expect(gltf.nodes.some((n) => n.name === name && n.mesh !== undefined), name).toBe(true);
    }
  });

  it('collision and play do not read the unit: the colliders are the layout\'s, with the ramp built or not', () => {
    const before = JSON.stringify(buildLayoutColliders());
    const ramp = buildRampUnit({ seed: 1, tier: 'rough' });
    hideRampStaging(ramp.meshes);
    takeRampFallbacksOutOfScene(ramp.meshes);
    // the stone's press is still taken with no stone made in code to move
    expect(() => {
      ramp.setTrapPressed(1);
      ramp.setTrapPressed(0);
      ramp.setDartsFired(1);
      ramp.update(1.25);
    }).not.toThrow();
    expect(JSON.stringify(buildLayoutColliders())).toBe(before);
    ramp.dispose();
    expect(JSON.stringify(buildLayoutColliders())).toBe(before);
  });

  it('a made ramp that fails to load on its one try is loud, and nothing of the fifteen is drawn in its place', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubGlobal('fetch', async (input: unknown) => {
      throw new TypeError(`refused: ${String(input)}`);
    });
    const ramp = buildRampAsInAPage();
    try {
      await expect(ramp.bakedReady).resolves.toBeNull();
      const loud = error.mock.calls.filter((c) => /\[ramp\.architecture\]/.test(String(c[0])) && /failed to load/.test(String(c[0])));
      expect(loud).toHaveLength(1);
      const under = meshNamesUnder(ramp.group);
      for (const n of FIFTEEN) expect(under, n).not.toContain(n);
    } finally {
      ramp.dispose();
      warn.mockRestore();
      error.mockRestore();
    }
  });
});
