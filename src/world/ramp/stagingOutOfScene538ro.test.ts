// Ruling 538ro part B item 3: three staging meshes of the ramp were left in the scene, hidden, once the made ramp
// was in, and the mesh list still named them as stand-in rows. They then left the scene with the made ramp (494ry).
// Since Ruling 538rz (494ss) they are not built at all: in play they could never be drawn (the ramp's group stays
// hidden until the made ramp is in, and the made ramp brings its own sun discs, jars and shafts), so the code that
// made them, their materials and their textures are gone. This test fails if one of the three comes back.
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { buildRampUnit, buildRampUnitAsync } from './index';
import { RAMP_CODE_MADE_MESH_NAMES } from './loader';
import { collectMeshInventory, syncStandInFlags } from '../../parts/register';

const THREE_ROWS = ['ramp_clay_jars', 'ramp_daylight_shafts', 'ramp_gilded_sun_discs'];

afterEach(() => {
  vi.unstubAllGlobals();
});

function namesUnder(root: THREE.Object3D): string[] {
  const names: string[] = [];
  root.traverse((o) => { if (o instanceof THREE.Mesh || o instanceof THREE.Points || o instanceof THREE.Sprite) names.push(o.name); });
  return names;
}

describe('the three ramp staging meshes of Ruling 538ro part B item 3 are no longer built (Ruling 538rz)', () => {
  it('names the three rows; none is a mesh the unit makes in code', () => {
    expect(THREE_ROWS).toHaveLength(3);
    for (const n of THREE_ROWS) expect(RAMP_CODE_MADE_MESH_NAMES).not.toContain(n);
  });

  it('with no made ramp (Node) none of the three is built or in the scene, on any tier', async () => {
    for (const tier of ['rough', 'preview', 'film'] as const) {
      const ramp = buildRampUnit({ seed: 1, tier });
      expect(await ramp.bakedReady).toBeNull();
      const under = namesUnder(ramp.group);
      for (const n of THREE_ROWS) {
        expect(under).not.toContain(n);
        expect(ramp.meshes.some((m) => m.name === n)).toBe(false);
      }
      ramp.dispose();
    }
  });

  it('on a page whose made ramp fails on its one try none of the three is in the scene either', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubGlobal('fetch', async (input: unknown) => {
      throw new TypeError(`refused: ${String(input)}`);
    });
    vi.stubGlobal('window', {});
    const ramp = buildRampUnit({ seed: 1, tier: 'rough' });
    vi.unstubAllGlobals();
    vi.stubGlobal('fetch', async (input: unknown) => {
      throw new TypeError(`refused: ${String(input)}`);
    });
    try {
      expect(await ramp.bakedReady).toBeNull();
      const under = namesUnder(ramp.group);
      for (const n of THREE_ROWS) expect(under).not.toContain(n);
      expect(under).toEqual([...RAMP_CODE_MADE_MESH_NAMES]);
    } finally {
      ramp.dispose();
      error.mockRestore();
    }
  });

  it('no row of the mesh list names them, and the only row of the unit is its dust', () => {
    const ramp = buildRampUnit({ seed: 1, tier: 'rough' });
    syncStandInFlags(ramp.group);
    const rows = collectMeshInventory(ramp.group);
    for (const row of rows) for (const n of THREE_ROWS) expect(row.rawLabel).not.toBe(n);
    expect(rows.some((r) => r.resolvedPartId === 'ramp.rayed-sun-discs-at-wall-or-door-size')).toBe(false);
    expect(rows.some((r) => r.resolvedPartId === 'treasury.clay-jars-and-vases')).toBe(false);
    expect(rows.map((r) => r.rawLabel)).toEqual(['ramp_dust_motes']);
    ramp.dispose();
  });

  it('the time-sliced build makes the same unit, and yields a frame before it is put together', async () => {
    let yields = 0;
    const sliced = await buildRampUnitAsync({ seed: 1, tier: 'rough' }, async () => { yields += 1; });
    const whole = buildRampUnit({ seed: 1, tier: 'rough' });
    expect(yields).toBe(1);
    expect(sliced.meshes.map((m) => m.name)).toEqual(whole.meshes.map((m) => m.name));
    expect(sliced.getBudgetStats()).toEqual(whole.getBudgetStats());
    expect(sliced.fireLights.map((l) => l.intensity)).toEqual(whole.fireLights.map((l) => l.intensity));
    sliced.dispose();
    whole.dispose();
  });
});
