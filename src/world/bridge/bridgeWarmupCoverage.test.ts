import { describe, expect, it } from 'vitest';
import { buildBridgeUnit } from './index';
import { collectWarmupMeshesForAreas, PILLARS_FAR_DOOR_WARMUP_AREAS } from '../../scene/roomWarmup';

describe('bridge doorway pre-warm coverage', () => {
  it('includes hidden fire-lit FX meshes (bridge_lit_air_glow and bridge_dust_motes) in area 5 warmup while fires are unlit', () => {
    const unit = buildBridgeUnit({ seed: 1, tier: 'rough', smallScorpionAssets: false });
    try {
      unit.setFiresLit([false, false, false], 0);
      const air = unit.group.getObjectByName('bridge_lit_air_glow');
      const motes = unit.group.getObjectByName('bridge_dust_motes');
      expect(air).toBeTruthy();
      expect(motes).toBeTruthy();
      expect(air!.visible).toBe(false);
      expect(motes!.visible).toBe(false);

      const collected = collectWarmupMeshesForAreas(unit.group, PILLARS_FAR_DOOR_WARMUP_AREAS);
      const names = new Set(collected.map((o) => o.name));
      expect(names.has('bridge_lit_air_glow')).toBe(true);
      expect(names.has('bridge_dust_motes')).toBe(true);
    } finally {
      unit.dispose();
    }
  });
});
