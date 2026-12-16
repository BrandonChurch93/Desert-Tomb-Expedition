#!/usr/bin/env node
// Deterministic baker for Key Room shell/frame/monolith sandstone WebP maps (Ruling 537e).
// Compiles src/world/keyroom/textures.ts in-memory with esbuild, extracts the exact RGBA
// arrays for shellAshlar, frameStone, and monolithStone (albedo + tangent-space normal),
// and encodes them to public/assets/keyroom/*.webp via Pillow (method=6, quality=92).
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as esbuild from 'esbuild';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '../..');
const OUT_DIR = join(REPO, 'public/assets/keyroom');
const TMP_BUNDLE = join(REPO, 'out/work/.tmp_bake_keyroom_textures.mjs');
const TMP_RAW_DIR = join(REPO, 'out/work/.tmp_bake_keyroom_raw');

mkdirSync(OUT_DIR, { recursive: true });
mkdirSync(TMP_RAW_DIR, { recursive: true });

await esbuild.build({
  entryPoints: [join(REPO, 'src/world/keyroom/textures.ts')],
  bundle: true,
  format: 'esm',
  platform: 'node',
  packages: 'external',
  outfile: TMP_BUNDLE,
});

const { createKeyroomTextureAtlas } = await import(pathToFileURL(TMP_BUNDLE).href);
const atlas = createKeyroomTextureAtlas(1, 'rough');
await atlas.ready;

const specs = [
  { name: 'shell_ashlar_albedo.webp', tex: atlas.shellAshlarMap, quality: 92 },
  { name: 'shell_ashlar_normal.webp', tex: atlas.shellAshlarNormal, quality: 92 },
  { name: 'frame_stone_albedo.webp', tex: atlas.frameStoneMap, quality: 92 },
  { name: 'frame_stone_normal.webp', tex: atlas.frameStoneNormal, quality: 92 },
  { name: 'monolith_stone_albedo.webp', tex: atlas.monolithStoneMap, quality: 92 },
  { name: 'monolith_stone_normal.webp', tex: atlas.monolithStoneNormal, quality: 92 },
];

const manifest = [];
for (const s of specs) {
  const img = s.tex.image;
  const rawPath = join(TMP_RAW_DIR, `${s.name}.rgba`);
  writeFileSync(rawPath, Buffer.from(img.data.buffer, img.data.byteOffset, img.data.byteLength));
  manifest.push({
    raw: rawPath,
    out: join(OUT_DIR, s.name),
    width: img.width,
    height: img.height,
    quality: s.quality,
  });
}

const pyCode = `
import json, sys
from PIL import Image
items = json.loads(sys.argv[1])
for it in items:
    with open(it['raw'], 'rb') as f:
        data = f.read()
    im = Image.frombytes('RGBA', (it['width'], it['height']), data)
    im.convert('RGB').save(it['out'], format='WEBP', quality=it['quality'], method=6)
`;
const py = spawnSync('python3', ['-c', pyCode, JSON.stringify(manifest)], { stdio: 'inherit' });
if (py.status !== 0) {
  throw new Error(`Pillow WebP encode failed with status ${py.status}`);
}

atlas.dispose();
rmSync(TMP_BUNDLE, { force: true });
rmSync(TMP_RAW_DIR, { recursive: true, force: true });

let total = 0;
for (const s of specs) {
  const p = join(OUT_DIR, s.name);
  const buf = readFileSync(p);
  total += buf.length;
  const sha = createHash('sha256').update(buf).digest('hex');
  console.log(`${s.name.padEnd(28)} ${String(buf.length).padStart(7)} B  sha256=${sha}`);
}
console.log(`TOTAL: ${total} B (${(total / 1024).toFixed(1)} KiB)`);
