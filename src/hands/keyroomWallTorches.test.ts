import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { buildKeyroomUnit } from '../world/keyroom';
import { KEYROOM_TORCHES } from '../world/keyroom/spec';
import { RAMP_WALL_TORCH_PART_ID } from '../world/ramp/wallTorchLoader';
import {
  KEYROOM_LEGACY_TORCH_MESH_NAMES,
  WALL_HOLDER_BACKPLATE_LOCAL_Z,
  computeKeyroomBracketPlacement,
  computeKeyroomTorchPlacement,
  hideKeyroomLegacyTorchMeshes,
} from './keyroomWallTorches';

describe('keyroomWallTorches (Rulings 538bv & 538cf)', () => {
  it('hides all 6 code-built Key Room torch bracket, shaft, and flame meshes without altering lights', () => {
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
      expect(KEYROOM_LEGACY_TORCH_MESH_NAMES).toContain('keyroom_chains_iron');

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

  it('computes finite wall-seated placements for both made brackets and torches', () => {
    expect(KEYROOM_TORCHES.length).toBe(2);
    for (const spec of KEYROOM_TORCHES) {
      const bp = computeKeyroomBracketPlacement(spec);
      const tp = computeKeyroomTorchPlacement(spec);
      for (const v of [...bp.position, ...bp.rotation, ...tp.position, ...tp.rotation]) {
        expect(Number.isFinite(v)).toBe(true);
      }
      // Backplate at local z = WALL_HOLDER_BACKPLATE_LOCAL_Z seats flush on the room wall (x=+1.40 or z=-70.00)
      const [nx, , nz] = spec.wallNormal;
      const backX = bp.position[0] + nx * WALL_HOLDER_BACKPLATE_LOCAL_Z;
      const backZ = bp.position[2] + nz * WALL_HOLDER_BACKPLATE_LOCAL_Z;
      if (nx !== 0) expect(backX).toBeCloseTo(1.4, 3);
      if (nz !== 0) expect(backZ).toBeCloseTo(-70.0, 3);
      // Torch shaft centers horizontally on the bracket socket cup
      expect(tp.position[0]).toBeCloseTo(bp.position[0], 5);
      expect(tp.position[2]).toBeCloseTo(bp.position[2], 5);
    }
  });

  it('contains zero light .visible writes (Ruling 505b(A2))', () => {
    const src = readFileSync(resolve(__dirname, 'keyroomWallTorches.ts'), 'utf8');
    expect(src).not.toMatch(/light\s*\.\s*visible\s*=/);
  });
});
