#!/usr/bin/env node
/**
 * Deterministic pre-bake script for Area 3 (Entry Ramp) procedural PBR textures.
 * Evaluates createRampTextureAtlas(1, tier) from src/world/ramp/textures.ts in headless Node
 * and encodes all 6 PBR sets (albedo, roughness, bump) at 256px (rough/preview) and 512px (film)
 * to static WebP files under public/assets/ramp/procedural/.
 *
 * Usage: node tools/bake-ramp-textures.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const REPO_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT_DIR = path.join(REPO_ROOT, 'public/assets/ramp/procedural');
const SET_NAMES = [
  'limestoneFloor',
  'corbelCeiling',
  'hieroglyphWall',
  'sandDrift',
  'terracottaClay',
  'hammeredGold',
];
const CHANNELS = [
  { key: 'map', suffix: 'albedo' },
  { key: 'roughnessMap', suffix: 'roughness' },
  { key: 'bumpMap', suffix: 'bump' },
];
const TIERS = [
  { tier: 'rough', size: 256 },
  { tier: 'film', size: 512 },
];

fs.mkdirSync(OUT_DIR, { recursive: true });

// Compile src/world/ramp/textures.ts to a temp ESM file inside out/work so Node resolves node_modules/three.
const workBase = path.join(REPO_ROOT, 'out/work');
fs.mkdirSync(workBase, { recursive: true });
const tmpDir = fs.mkdtempSync(path.join(workBase, 'bake-ramp-'));
const bundlePath = path.join(tmpDir, 'ramp-textures.mjs');

try {
  await build({
    entryPoints: [path.join(REPO_ROOT, 'src/world/ramp/textures.ts')],
    bundle: true,
    format: 'esm',
    platform: 'node',
    external: ['three'],
    outfile: bundlePath,
  });

  const mod = await import(pathToFileURL(bundlePath).href);
  const { createRampTextureAtlas } = mod;

  let totalBytes = 0;
  let maxFileBytes = 0;
  let fileCount = 0;

  for (const { tier, size } of TIERS) {
    const atlas = createRampTextureAtlas(1, tier);
    for (const setName of SET_NAMES) {
      const set = atlas[setName];
      for (const { key, suffix } of CHANNELS) {
        const tex = set[key];
        const rgba = tex.image?.data;
        if (!(rgba instanceof Uint8Array) || rgba.length !== size * size * 4) {
          throw new Error(`Unexpected RGBA buffer for ${setName}.${key} at ${size}px`);
        }
        const rawPath = path.join(tmpDir, `${setName}_${suffix}_${size}.rgba`);
        const outPath = path.join(OUT_DIR, `${setName}_${suffix}_${size}.webp`);
        fs.writeFileSync(rawPath, rgba);
        execFileSync('python3', [
          '-c',
          `import sys; from PIL import Image
raw = open(sys.argv[1], 'rb').read()
size = int(sys.argv[2])
mode = 'RGB' if sys.argv[4] == 'albedo' else 'L'
img = Image.frombytes('RGBA', (size, size), raw)
img = img.convert(mode)
img.save(sys.argv[3], 'WEBP', quality=92, method=6)`,
          rawPath,
          String(size),
          outPath,
          suffix,
        ]);
        const bytes = fs.statSync(outPath).size;
        totalBytes += bytes;
        if (bytes > maxFileBytes) maxFileBytes = bytes;
        fileCount++;
      }
    }
    atlas.dispose();
  }

  console.log(
    JSON.stringify(
      {
        outDir: path.relative(REPO_ROOT, OUT_DIR),
        fileCount,
        totalBytes,
        maxFileBytes,
      },
      null,
      2,
    ),
  );
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
