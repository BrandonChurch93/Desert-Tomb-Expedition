import { describe, expect, it } from 'vitest';
import { CAMP_BUILT_ASSETS } from './assetManifest';
import { buildCampUnit } from './index';
import { isPartStandIn, resolveObjectPartId } from '../../parts/register';

describe('camp.sunlit-dust-motes built asset registration (Ruling 528c)', () => {
  it('registers baked dust mote map in CAMP_BUILT_ASSETS', () => {
    expect(CAMP_BUILT_ASSETS['camp.sunlit-dust-motes']).toEqual([
      '/assets/camp/camp_dust_mote.webp',
    ]);
  });

  it('resolves camp_sunlit_dust_motes mesh to camp.sunlit-dust-motes and marks part built', () => {
    const camp = buildCampUnit({ tier: 'rough' });
    const mesh = camp.group.getObjectByName('camp_sunlit_dust_motes');
    expect(mesh).toBeDefined();
    expect(resolveObjectPartId(mesh!)).toBe('camp.sunlit-dust-motes');
    expect(isPartStandIn('camp.sunlit-dust-motes')).toBe(false);
    camp.dispose();
  });
});
