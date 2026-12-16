import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { buildKeyroomUnit } from '../world/keyroom';
import { KEYROOM_TORCHES } from '../world/keyroom/spec';
import { RAMP_WALL_TORCH_PART_ID } from '../world/ramp/wallTorchLoader';
import {
  KEYROOM_LEGACY_TORCH_MESH_NAMES,
  computeKeyroomTorchPlacement,
  hideKeyroomLegacyTorchMeshes,
} from './keyroomWallTorches';

describe('keyroomWallTorches (Ruling 538bv)', () => {
  it('hides all 5 code-built Key Room torch shaft and flame meshes without altering lights', () => {
    const unit = buildKeyroomUnit({ seed: 1922, torchesLit: true });
    try {
      const beforeLights = unit.lights.map((l) => ({
        visible: l.visible,
        intensity: l.intensity,
        color: l.color.getHex(),
        pos: l.position.toArray(),
      }));

      const hiddenCount = hideKeyroomLegacyTorchMeshes(unit.group);
      expect(hiddenCount).toBe(KEYROOM_LEGACY_TORCH_MESH_NAMES.length);

      for (const name of KEYROOM_LEGACY_TORCH_MESH_NAMES) {
        const obj = unit.group.getObjectByName(name);
        expect(obj, `missing ${name}`).toBeDefined();
        expect(obj!.visible).toBe(false);
        expect(obj!.userData.hiddenBy).toBe(RAMP_WALL_TORCH_PART_ID);
      }

      const afterLights = unit.lights.map((l) => ({
        visible: l.visible,
        intensity: l.intensity,
        color: l.color.getHex(),
        pos: l.position.toArray(),
      }));
      expect(afterLights).toEqual(beforeLights);
    } finally {
      unit.dispose();
    }
  });

  it('computes finite wall-seated placements for both Key Room wall torches', () => {
    expect(KEYROOM_TORCHES.length).toBe(2);
    for (const spec of KEYROOM_TORCHES) {
      const p = computeKeyroomTorchPlacement(spec);
      for (const v of [...p.position, ...p.rotation]) {
        expect(Number.isFinite(v)).toBe(true);
      }
      expect(p.position[0]).toBeCloseTo(spec.bracketPos[0], 5);
      expect(p.position[2]).toBeCloseTo(spec.bracketPos[2], 5);
    }
  });

  it('contains zero light .visible writes (Ruling 505b(A2))', () => {
    const src = readFileSync(resolve(__dirname, 'keyroomWallTorches.ts'), 'utf8');
    expect(src).not.toMatch(/light\s*\.\s*visible\s*=/);
  });
});
