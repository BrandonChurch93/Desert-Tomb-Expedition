import { describe, expect, it } from 'vitest';
import { CAMP_BUILT_ASSETS } from './assetManifest';
import { buildCampUnit } from './index';
import { isPartStandIn, resolveObjectPartId } from '../../parts/register';

describe('camp.sunset-sky-backdrop built asset registration (Ruling 528c)', () => {
  it('registers baked sunset sky map in CAMP_BUILT_ASSETS', () => {
    expect(CAMP_BUILT_ASSETS['camp.sunset-sky-backdrop']).toEqual([
      '/assets/camp/camp_sunset_sky.webp',
    ]);
  });

  it('resolves camp_sunset_sky_backdrop mesh to camp.sunset-sky-backdrop and marks part built', () => {
    const camp = buildCampUnit({ tier: 'rough' });
    const mesh = camp.group.getObjectByName('camp_sunset_sky_backdrop');
    expect(mesh).toBeDefined();
    expect(resolveObjectPartId(mesh!)).toBe('camp.sunset-sky-backdrop');
    expect(isPartStandIn('camp.sunset-sky-backdrop')).toBe(false);
    camp.dispose();
  });
});
