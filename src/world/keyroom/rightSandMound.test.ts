import { describe, expect, it } from 'vitest';
import {
  KEYROOM_RIGHT_SAND_MOUND_ALBEDO_PATH,
  KEYROOM_RIGHT_SAND_MOUND_ASSET_PATH,
} from './rightSandMoundLoader';
import { KEYROOM_BUILT_ASSETS } from './assetManifest';
import { buildKeyroomUnit } from './index';
import { isPartStandIn, resolveObjectPartId } from '../../parts/register';

describe('keyroom right sand mound built asset', () => {
  it('registers keyroom_right_sand_mound as built (not a stand-in)', () => {
    const unit = buildKeyroomUnit();
    const mound = unit.group.getObjectByName('keyroom_right_sand_mound');
    expect(mound).toBeDefined();
    expect(resolveObjectPartId(mound!)).toBe('keyroom.right-sand-mound');
    expect(isPartStandIn('keyroom.right-sand-mound')).toBe(false);
    unit.dispose();
  });

  it('lists the GLB and WebP map in the keyroom built-asset manifest', () => {
    const manifest = KEYROOM_BUILT_ASSETS['keyroom.right-sand-mound'];
    expect(manifest).toContain(KEYROOM_RIGHT_SAND_MOUND_ASSET_PATH);
    expect(manifest).toContain(KEYROOM_RIGHT_SAND_MOUND_ALBEDO_PATH);
  });
});
