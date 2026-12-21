import { describe, expect, it } from 'vitest';
import {
  KEYROOM_TORCH_SOOT_ASSET_PATH,
  KEYROOM_TORCH_SOOT_MAP_PATH,
} from './torchSootPlumesLoader';
import { KEYROOM_BUILT_ASSETS } from './assetManifest';
import { buildKeyroomUnit } from './index';
import { isPartStandIn, resolveObjectPartId } from '../../parts/register';

describe('keyroom wall torch soot plumes built asset', () => {
  it('registers keyroom_torch_soot_plumes as built (not a stand-in)', () => {
    const unit = buildKeyroomUnit();
    const soot = unit.group.getObjectByName('keyroom_torch_soot_plumes');
    expect(soot).toBeDefined();
    expect(resolveObjectPartId(soot!)).toBe('keyroom.torch-soot-plumes');
    expect(isPartStandIn('keyroom.torch-soot-plumes')).toBe(false);
    unit.dispose();
  });

  it('lists the GLB and WebP map in the keyroom built-asset manifest', () => {
    const manifest = KEYROOM_BUILT_ASSETS['keyroom.torch-soot-plumes'];
    expect(manifest).toContain(KEYROOM_TORCH_SOOT_ASSET_PATH);
    expect(manifest).toContain(KEYROOM_TORCH_SOOT_MAP_PATH);
  });
});
