import { describe, expect, it } from 'vitest';
import {
  KEYROOM_RECESS_SILL_ALBEDO_PATH,
  KEYROOM_RECESS_SILL_ASSET_PATH,
  KEYROOM_RECESS_SILL_NORMAL_PATH,
} from './recessSillLoader';
import { KEYROOM_BUILT_ASSETS } from './assetManifest';
import { buildKeyroomUnit } from './index';
import { isPartStandIn, resolveObjectPartId } from '../../parts/register';

describe('keyroom gear recess sill stone built asset', () => {
  it('registers keyroom_recess_sill_stone as built (not a stand-in)', () => {
    const unit = buildKeyroomUnit();
    const sill = unit.group.getObjectByName('keyroom_recess_sill_stone');
    expect(sill).toBeDefined();
    expect(resolveObjectPartId(sill!)).toBe('keyroom.recess-sill-stone');
    expect(isPartStandIn('keyroom.recess-sill-stone')).toBe(false);
    unit.dispose();
  });

  it('lists the GLB and WebP maps in the keyroom built-asset manifest', () => {
    const manifest = KEYROOM_BUILT_ASSETS['keyroom.recess-sill-stone'];
    expect(manifest).toContain(KEYROOM_RECESS_SILL_ASSET_PATH);
    expect(manifest).toContain(KEYROOM_RECESS_SILL_ALBEDO_PATH);
    expect(manifest).toContain(KEYROOM_RECESS_SILL_NORMAL_PATH);
  });
});
