import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Ruling 538hd: Portal 6 throat attenuation (gallery_to_burial, z in [-105.02, -104.48], |x| <= 1.25)
 * inside corridorsLoader.ts corridors_portals_minor shader hook.
 */
describe('Ruling 538hd: Portal 6 throat attenuation in corridors_portals_minor shader', () => {
  const srcPath = resolve(__dirname, 'corridorsLoader.ts');
  const src = readFileSync(srcPath, 'utf8');

  const blockMatch = src.match(
    /if \(m\.name === 'corridors_portals_minor'\) \{\s*mat\.onBeforeCompile = [\s\S]*?mat\.customProgramCacheKey = \(\): string => '([^']+)';\s*\}/,
  );

  it('gates Portal 6 throat strictly to z in [-105.02, -104.48] and |x| <= 1.25 with attenuation and mild desaturation', () => {
    expect(blockMatch, 'corridors_portals_minor shader block must exist').not.toBeNull();
    const block = blockMatch![0];

    expect(block).toContain('vCorrMinorWorldPos.z >= -105.02');
    expect(block).toContain('vCorrMinorWorldPos.z <= -104.48');
    expect(block).toContain('abs(vCorrMinorWorldPos.x) <= 1.25');

    const p6Match = block.match(/mix\(vec3\(p6Luma\), outgoingLight, (0\.\d+)\) \* (0\.\d+);/);
    expect(p6Match, 'Portal 6 desaturation + attenuation statement must be present').not.toBeNull();
    const sat = Number(p6Match![1]);
    const atten = Number(p6Match![2]);
    expect(sat).toBeGreaterThanOrEqual(0.65);
    expect(sat).toBeLessThanOrEqual(0.85);
    expect(atten).toBeGreaterThanOrEqual(0.30);
    expect(atten).toBeLessThanOrEqual(0.45);
    expect(blockMatch![1]).toBe('corridors_portals_minor_torch_knee_p4_p6_v4');
  });

  it('Portal 6 bounds cover gallery_to_burial and exclude Portals 1..5', () => {
    const inPortal6 = (x: number, z: number): boolean =>
      z >= -105.02 && z <= -104.48 && Math.abs(x) <= 1.25;

    // Portal 6 (gallery_to_burial: z in [-105.0, -104.5], |x| <= 1.1)
    expect(inPortal6(0.0, -104.75)).toBe(true);
    expect(inPortal6(1.1, -105.0)).toBe(true);
    expect(inPortal6(-1.1, -104.5)).toBe(true);

    // Portals 1..5 must all be excluded
    expect(inPortal6(0.0, -27.875)).toBe(false); // P1 ramp_foot
    expect(inPortal6(0.0, -53.5)).toBe(false);   // P2 hall_to_bridge
    expect(inPortal6(5.3, -39.75)).toBe(false);  // P3 hall_to_treasury
    expect(inPortal6(0.0, -65.5)).toBe(false);   // P4 bridge_to_keyroom
    expect(inPortal6(0.0, -70.1)).toBe(false);   // P5 keyroom_to_gallery
    expect(inPortal6(1.5, -104.75)).toBe(false); // Outside Portal 6 width
  });
});
