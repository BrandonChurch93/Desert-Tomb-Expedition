// Ruling 538ro part B item 3: three staging meshes of the ramp were left in the scene, hidden, once the made ramp
// was in, and the mesh list still named them as stand-in rows. Once the made ramp is in they are out of the scene.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { buildRampUnit } from './index';
import {
  RAMP_STAGING_KEPT_NAMES,
  RAMP_STAGING_MESH_NAMES,
  RAMP_STAGING_OUT_OF_SCENE_NAMES,
  hideRampStaging,
} from './loader';
import { collectMeshInventory, syncStandInFlags } from '../../parts/register';

const THREE_ROWS = ['ramp_clay_jars', 'ramp_daylight_shafts', 'ramp_gilded_sun_discs'];

function namesUnder(root: THREE.Object3D): string[] {
  const names: string[] = [];
  root.traverse((o) => { if (o instanceof THREE.Mesh || o instanceof THREE.Points || o instanceof THREE.Sprite) names.push(o.name); });
  return names;
}

describe('the ramp staging that leaves the scene once the made ramp is in (Ruling 538ro part B item 3)', () => {
  it('names the three rows, each one a staging mesh the made ramp replaces', () => {
    expect([...RAMP_STAGING_OUT_OF_SCENE_NAMES].sort()).toEqual(THREE_ROWS);
    for (const n of RAMP_STAGING_OUT_OF_SCENE_NAMES) expect(RAMP_STAGING_MESH_NAMES).toContain(n);
  });

  it('with no made ramp (Node, a failed one try) the three stand in the scene as before', async () => {
    const ramp = buildRampUnit({ seed: 1, tier: 'rough' });
    expect(await ramp.bakedReady).toBeNull();
    const under = namesUnder(ramp.group);
    for (const n of THREE_ROWS) expect(under).toContain(n);
    ramp.dispose();
  });

  it('once the made ramp is in, the three are out of the scene and no row of the mesh list names them', () => {
    const ramp = buildRampUnit({ seed: 1, tier: 'rough' });
    const before = namesUnder(ramp.group);
    const hidden = hideRampStaging(ramp.meshes);
    // what is hidden is what it was: every staging mesh the made ramp replaces
    expect([...hidden].sort()).toEqual([...RAMP_STAGING_MESH_NAMES].sort());
    const after = namesUnder(ramp.group);
    for (const n of THREE_ROWS) {
      expect(after).not.toContain(n);
      expect(ramp.meshes.find((m) => m.name === n)!.parent).toBeNull();
    }
    // nothing else left the scene
    expect([...after].sort()).toEqual(before.filter((n) => !THREE_ROWS.includes(n)).sort());
    // the kept staging is untouched and the other replaced staging is still there, hidden
    for (const m of ramp.meshes) {
      if (RAMP_STAGING_KEPT_NAMES.includes(m.name)) { expect(m.parent).toBe(ramp.group); expect(m.userData.hiddenBy).toBeUndefined(); }
      if (RAMP_STAGING_MESH_NAMES.includes(m.name) && !THREE_ROWS.includes(m.name)) { expect(m.parent).toBe(ramp.group); expect(m.visible).toBe(false); }
    }
    syncStandInFlags(ramp.group);
    const rows = collectMeshInventory(ramp.group);
    for (const row of rows) for (const n of THREE_ROWS) expect(row.rawLabel).not.toBe(n);
    expect(rows.some((r) => r.resolvedPartId === 'ramp.rayed-sun-discs-at-wall-or-door-size')).toBe(false);
    expect(rows.some((r) => r.resolvedPartId === 'treasury.clay-jars-and-vases')).toBe(false);
    ramp.dispose();
  });

  it('the unit still frees them: they stay in its own list of meshes', () => {
    const ramp = buildRampUnit({ seed: 1, tier: 'rough' });
    hideRampStaging(ramp.meshes);
    for (const n of THREE_ROWS) expect(ramp.meshes.some((m) => m.name === n)).toBe(true);
    ramp.dispose();
  });
});
