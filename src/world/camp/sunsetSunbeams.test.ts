import { describe, expect, it } from 'vitest';
import { CAMP_BUILT_ASSETS } from './assetManifest';
import { buildCampUnit } from './index';
import { isPartStandIn, resolveObjectPartId } from '../../parts/register';

describe('camp.sunset-sunbeams built asset registration (Ruling 528c)', () => {
  it('registers baked sunset sunbeam map in CAMP_BUILT_ASSETS', () => {
    expect(CAMP_BUILT_ASSETS['camp.sunset-sunbeams']).toEqual([
      '/assets/camp/camp_sunset_sunbeam.webp',
    ]);
  });

  it('resolves camp_sunset_sunbeams mesh to camp.sunset-sunbeams and marks part built', () => {
    const camp = buildCampUnit({ tier: 'rough' });
    const mesh = camp.group.getObjectByName('camp_sunset_sunbeams');
    expect(mesh).toBeDefined();
    expect(resolveObjectPartId(mesh!)).toBe('camp.sunset-sunbeams');
    expect(isPartStandIn('camp.sunset-sunbeams')).toBe(false);
    camp.dispose();
  });
});
