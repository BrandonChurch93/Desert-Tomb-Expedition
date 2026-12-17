/**
 * Ruling 538kd guard test: no new `#include <dithering_fragment>` shader hooks in `src/` play-path code,
 * and every fixed allow-listed site must be decremented/removed here in the same owner candidate.
 *
 * Why: Three.js runs `#include <tonemapping_fragment>` and `#include <colorspace_fragment>` BEFORE
 * `#include <dithering_fragment>`. In a direct sRGB WebXR headset session, writing linear RGB at
 * `dithering_fragment` bypasses tone-mapping and sRGB encoding and darkens walls/surfaces.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = join(import.meta.dirname, '..');
const SRC_DIR = join(ROOT, 'src');

/**
 * Exact count of `#include <dithering_fragment>` occurrences per non-test source file on base `494ig`
 * (each `.replace('#include <dithering_fragment>', '... #include <dithering_fragment> ...')` site contributes 2).
 *
 * Owners fixing a site under Ruling 538kd MUST decrement its count (or delete the key when 0) in the same commit.
 */
const DITHERING_HOOK_ALLOWLIST = {
  'src/world/bridge/materials.ts': 2,  // 1 site (Bridge)
  'src/world/burial/materials.ts': 4,  // 2 sites (Burial)
  'src/world/camp/loader.ts': 2,       // 1 site (Camp pilot)
  'src/world/escape/nightSky.ts': 8,   // 4 sites (Escape; 5th site already moved to tonemapping_fragment in 494ic)
  'src/world/front/materials.ts': 4,   // 2 sites (Front)
  'src/world/keyroom/materials.ts': 2, // 1 site (Key Room)
  'src/world/ramp/loader.ts': 2,       // 1 site (Ramp)
};

function walkPlayPathFiles(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      walkPlayPathFiles(full, out);
      continue;
    }
    if (!/\.(ts|tsx|js|mjs)$/.test(entry.name)) continue;
    if (/\.test\.(ts|tsx|js|mjs)$/.test(entry.name)) continue;
    out.push(full);
  }
  return out;
}

describe('Ruling 538kd dithering_fragment hook guard', () => {
  it('forbids new dithering_fragment hooks and requires owners to ratchet down the allow-list when fixing sites', () => {
    const found = {};
    for (const file of walkPlayPathFiles(SRC_DIR)) {
      const text = readFileSync(file, 'utf8');
      const matches = text.match(/#include\s*<dithering_fragment>/g);
      if (matches && matches.length > 0) {
        const rel = relative(ROOT, file).replace(/\\/g, '/');
        found[rel] = matches.length;
      }
    }

    const sortedFound = Object.fromEntries(Object.entries(found).sort(([a], [b]) => a.localeCompare(b)));
    const sortedExpected = Object.fromEntries(
      Object.entries(DITHERING_HOOK_ALLOWLIST).sort(([a], [b]) => a.localeCompare(b)),
    );

    expect(
      sortedFound,
      'Dithering-fragment hook mismatch: never add new `#include <dithering_fragment>` hooks; when fixing an allow-listed site under Ruling 538kd, decrement or remove its entry in tools/dithering-hook-guard.test.mjs in the same commit.',
    ).toEqual(sortedExpected);
  });
});
