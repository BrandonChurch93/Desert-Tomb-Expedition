// Ruling 538rp / 494sj: `pillars_far_door_surround` was left in the scene (hidden) once the made
// `far_door_surround` mesh from `/assets/pillars_treasury/hall_far_door.glb` mounted, so the mesh
// inventory still listed 1 hidden stand-in row. Once the made surround is in, the fallback leaves
// the scene graph while staying in `unit.meshes` so `dispose()` still frees it.
import { describe, expect, it } from 'vitest';
import { existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import {
  PILLARS_FAR_DOOR_SURROUND_FALLBACK_NAME,
  buildPillarsUnit,
  retireFarDoorSurroundFallback,
} from './index';
import { collectMeshInventory, syncStandInFlags } from '../../parts/register';
import { buildLayoutColliders } from '../../scenes/colliders';

const ROOT = resolve(import.meta.dirname, '../../..');

function namesUnder(root: THREE.Object3D): string[] {
  const names: string[] = [];
  root.traverse((o) => {
    if (o instanceof THREE.Mesh || o instanceof THREE.Points || o instanceof THREE.Sprite) {
      names.push(o.name);
    }
  });
  return names;
}

describe('pillars_far_door_surround leaves the scene once the made far door is in (Ruling 538rp / 494sj)', () => {
  it('with no made far door (Node headless build), the fallback stands in the scene as before', () => {
    const unit = buildPillarsUnit({ seed: 1, tier: 'rough' });
    expect(namesUnder(unit.group)).toContain(PILLARS_FAR_DOOR_SURROUND_FALLBACK_NAME);
    unit.dispose();
  });

  it('once retired for the made far door, pillars_far_door_surround leaves the scene and mesh inventory has 0 rows for it', () => {
    const unit = buildPillarsUnit({ seed: 1, tier: 'rough' });
    const before = namesUnder(unit.group);
    expect(before).toContain(PILLARS_FAR_DOOR_SURROUND_FALLBACK_NAME);

    const retired = retireFarDoorSurroundFallback(unit.group);
    expect(retired).not.toBeNull();
    expect(retired!.visible).toBe(false);
    expect(retired!.parent).toBeNull();

    const after = namesUnder(unit.group);
    expect(after).not.toContain(PILLARS_FAR_DOOR_SURROUND_FALLBACK_NAME);
    expect(after.length).toBe(before.length - 1);

    syncStandInFlags(unit.group);
    const rows = collectMeshInventory(unit.group);
    expect(rows.some((r) => r.rawLabel === PILLARS_FAR_DOOR_SURROUND_FALLBACK_NAME)).toBe(false);

    // Calling retire again is a safe no-op
    expect(retireFarDoorSurroundFallback(unit.group)).toBeNull();

    // The unit still holds the fallback in unit.meshes so dispose() frees it cleanly
    expect(unit.meshes.some((m) => m.name === PILLARS_FAR_DOOR_SURROUND_FALLBACK_NAME)).toBe(true);
    unit.dispose();
  });

  it('collision and play do not depend on the retired fallback mesh', () => {
    const unit = buildPillarsUnit({ seed: 1, tier: 'rough' });
    retireFarDoorSurroundFallback(unit.group);
    unit.setFarDoorOpen(1);
    const farDoorColliders = buildLayoutColliders().filter(
      (c) => c.areaId === '4' && /^Far door leaf/i.test(c.name),
    );
    expect(farDoorColliders.length).toBe(2);
    unit.dispose();
  });

  it('the made far door model and surround maps exist on disk (fails loudly if missing)', () => {
    const files = [
      'public/assets/pillars_treasury/hall_far_door.glb',
      'public/assets/pillars_treasury/hall_far_door_surround_albedo.png',
      'public/assets/pillars_treasury/hall_far_door_surround_emissive.png',
      'public/assets/pillars_treasury/hall_far_door_surround_bump.png',
    ];
    for (const rel of files) {
      const full = resolve(ROOT, rel);
      expect(existsSync(full), `Missing made far door asset: ${rel}`).toBe(true);
      expect(statSync(full).size, `Empty made far door asset: ${rel}`).toBeGreaterThan(0);
    }
  });
});
