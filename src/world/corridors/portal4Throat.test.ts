import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Ruling 538ez / 538fe: Portal 4 throat attenuation (bridge_to_keyroom, z in [-66.02, -64.98], |x| <= 1.0)
 * inside corridorsLoader.ts corridors_portals_minor shader hook (lines 326-357 only).
 */
describe('Ruling 538ez: Portal 4 throat attenuation in corridors_portals_minor shader', () => {
  const srcPath = resolve(__dirname, 'corridorsLoader.ts');
  const src = readFileSync(srcPath, 'utf8');

  // Extract the corridors_portals_minor shader block (anchored at the unique cache key block)
  const blockMatch = src.match(
    /if \(m\.name === 'corridors_portals_minor'\) \{\s*mat\.onBeforeCompile = [\s\S]*?mat\.customProgramCacheKey = \(\): string => '([^']+)';\s*\}/,
  );

  it('gates Portal 4 throat strictly to z in [-66.02, -64.98] and |x| <= 1.0 with attenuation and mild desaturation (Ruling 538kw)', () => {
    expect(blockMatch, 'corridors_portals_minor shader block must exist').not.toBeNull();
    const block = blockMatch![0];

    expect(block).toContain('vCorrMinorWorldPos.z >= -66.02');
    expect(block).toContain('vCorrMinorWorldPos.z <= -64.98');
    expect(block).toContain('abs(vCorrMinorWorldPos.x) <= 1.0');

    const p4Match = block.match(/mix\(vec3\(p4Luma\), outgoingLight, (0\.\d+)\) \* (0\.\d+);/);
    expect(p4Match, 'Portal 4 desaturation + attenuation statement must be present').not.toBeNull();
    const sat = Number(p4Match![1]);
    const atten = Number(p4Match![2]);
    expect(sat).toBeGreaterThanOrEqual(0.60);
    expect(sat).toBeLessThanOrEqual(0.75);
    expect(atten).toBeGreaterThanOrEqual(0.28);
    expect(atten).toBeLessThanOrEqual(0.40);
  });

  it('keeps the close-torch highlight knee active alongside Portal 4 attenuation', () => {
    expect(blockMatch).not.toBeNull();
    const block = blockMatch![0];

    expect(block).toContain('const float CORR_KNEE_START = 0.45;');
    expect(block).toContain('const float CORR_KNEE_CEIL = 0.85;');
    expect(block).toContain('float corrNear = 1.0 - smoothstep(1.5, 2.2, length(vCorrMinorWorldPos - cameraPosition));');
    expect(blockMatch![1]).not.toBe('corridors_portals_minor_torch_knee_v2');
  });

  it('Portal 4 bounds exclude all other minor portals (Portals 3, 5, 6)', () => {
    const inPortal4 = (x: number, z: number): boolean =>
      z >= -66.02 && z <= -64.98 && Math.abs(x) <= 1.0;

    // Portal 4 (bridge_to_keyroom, z in [-66.0, -65.0], |x| <= 0.88)
    expect(inPortal4(0.0, -65.5)).toBe(true);
    expect(inPortal4(0.88, -66.0)).toBe(true);
    expect(inPortal4(-0.88, -65.0)).toBe(true);

    // Portal 3 (hall_to_treasury, x ~ 8..9, z ~ -34)
    expect(inPortal4(8.5, -34.0)).toBe(false);
    // Portal 5 (keyroom_to_gallery, x ~ 0, z ~ -74)
    expect(inPortal4(0.0, -74.0)).toBe(false);
    // Portal 6 (gallery_to_burial, x ~ 0, z ~ -104)
    expect(inPortal4(0.0, -104.0)).toBe(false);
    // Outside Portal 4 width on same z
    expect(inPortal4(1.2, -65.5)).toBe(false);
  });
});
