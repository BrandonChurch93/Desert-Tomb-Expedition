// npm run compare-keys -- [--keys LOOK,S07] [--tier preview] [--size 1280x720] [--out out/comparisons] [--seed N]
// Generates unmarked side-by-side [reference | render] comparison PNGs for every key in config/showcase.json
// (kit/08-BUILD-ORDER.md:176). No grids, rulers, labels, or lines are drawn over any image.

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openSession, writePng, args, parseSize, nowS } from './lib/session.mjs';
import { ROOT, readConfig } from './lib/checks.mjs';

/** Fallback view mapping for keys in config.keys that are lookTargets rather than a direct view.beside. */
export const FALLBACK_KEY_VIEWS = Object.freeze({
  S09: 'scorpion.test',
  S11: 'burial.test',
  S13: 'front.test',
  S13b: 'front.test',
  'T-A': 'hands.test',
  'T-B': 'hands.test',
  'T-C': 'hands.test',
  'T-D': 'gallery.look',
  'T-E': 'gallery.look',
  'T-F': 'burial.test',
  'T-G': 'scorpion.test',
  'T-H': 'scorpion.test',
});

/**
 * Resolves every key in config.keys + config.keysPending to its reference file and render view id.
 * Prefers direct config.views[v].beside === keyId, then FALLBACK_KEY_VIEWS.
 */
export function resolveKeyViewMap(config) {
  const besideToView = new Map();
  for (const [viewId, viewDef] of Object.entries(config?.views ?? {})) {
    if (viewDef?.beside && viewDef.beside !== 'none' && !besideToView.has(viewDef.beside)) {
      besideToView.set(viewDef.beside, viewId);
    }
  }
  const allKeys = { ...(config?.keys ?? {}), ...(config?.keysPending ?? {}) };
  const entries = [];
  for (const [keyId, keyDef] of Object.entries(allKeys)) {
    const viewId = besideToView.get(keyId) ?? FALLBACK_KEY_VIEWS[keyId] ?? null;
    if (!viewId || !config?.views?.[viewId]) {
      throw new Error(`No view mapped for key "${keyId}"`);
    }
    entries.push({
      keyId,
      refFile: keyDef.file,
      viewId,
      filename: `compare-${keyId}-${viewId}.png`,
    });
  }
  return entries;
}

/**
 * Composites an unmarked side-by-side [reference | render] PNG of dimensions (2 * width) x height via ffmpeg.
 * Both panels are fit to width x height with black letterboxing if aspect ratios differ; zero overlays.
 */
export function composeSideBySideFiles(refPath, renderPath, outPath, width, height) {
  const filter = [
    `[0:v]scale=${width}:${height}:force_original_aspect_ratio=decrease:flags=lanczos,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2:black[l]`,
    `[1:v]scale=${width}:${height}:force_original_aspect_ratio=decrease:flags=lanczos,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2:black[r]`,
    `[l][r]hstack=inputs=2[out]`,
  ].join(';');
  execFileSync(
    'ffmpeg',
    ['-y', '-loglevel', 'error', '-i', refPath, '-i', renderPath, '-filter_complex', filter, '-map', '[out]', '-frames:v', '1', outPath],
    { stdio: 'pipe' },
  );
  return statSync(outPath).size;
}

async function main() {
  const a = args();
  const config = readConfig(ROOT);
  const allEntries = resolveKeyViewMap(config);
  const filterKeys = a.keys
    ? new Set(String(a.keys).split(',').map((k) => k.trim()).filter(Boolean))
    : null;
  const selected = filterKeys
    ? allEntries.filter((e) => filterKeys.has(e.keyId))
    : allEntries;

  if (selected.length === 0) {
    throw new Error(`No matching keys found for --keys ${a.keys}`);
  }
  if (filterKeys) {
    const found = new Set(selected.map((e) => e.keyId));
    const unknown = [...filterKeys].filter((k) => !found.has(k));
    if (unknown.length > 0) throw new Error(`Unknown key id(s): ${unknown.join(', ')}`);
  }

  const tier = a.tier || 'preview';
  const size = parseSize(a.size || '1280x720', { width: 1280, height: 720 });
  const outDir = resolve(ROOT, a.out || 'out/comparisons');
  mkdirSync(outDir, { recursive: true });

  const scratchDir = mkdtempSync(join(tmpdir(), 'compare-keys-'));
  const renderCache = new Map();
  const manifest = [];
  const tStart = nowS();

  const s = await openSession({ tier, seed: a.seed ?? null, scene: 'blockout', quiet: true });
  try {
    await s.call('setFormat', size.width, size.height);
    for (const entry of selected) {
      const refAbs = join(ROOT, entry.refFile);
      if (!existsSync(refAbs)) {
        throw new Error(`Missing reference file for ${entry.keyId}: ${entry.refFile}`);
      }
      let renderPath = renderCache.get(entry.viewId);
      let drawSeconds = 0;
      if (!renderPath) {
        const t0 = nowS();
        await s.call('still', entry.viewId);
        drawSeconds = Math.round((nowS() - t0) * 100) / 100;
        const px = await s.pixels();
        renderPath = join(scratchDir, `${entry.viewId}.png`);
        writePng(renderPath, px);
        renderCache.set(entry.viewId, renderPath);
      }
      const outPath = join(outDir, entry.filename);
      const bytes = composeSideBySideFiles(refAbs, renderPath, outPath, size.width, size.height);
      manifest.push({
        keyId: entry.keyId,
        viewId: entry.viewId,
        refFile: entry.refFile,
        outFile: entry.filename,
        panelSize: `${size.width}x${size.height}`,
        imageSize: `${size.width * 2}x${size.height}`,
        bytes,
        drawSeconds,
      });
      console.log(`WROTE ${entry.filename} (${size.width * 2}x${size.height}, ${bytes} B, draw ${drawSeconds}s)`);
    }
  } finally {
    await s.close();
    rmSync(scratchDir, { recursive: true, force: true });
  }

  const manifestPath = join(outDir, 'manifest.json');
  writeFileSync(
    manifestPath,
    JSON.stringify(
      {
        tier,
        panelSize: size,
        totalSeconds: Math.round((nowS() - tStart) * 100) / 100,
        count: manifest.length,
        items: manifest,
      },
      null,
      2,
    ) + '\n',
  );
  console.log(`Done: ${manifest.length} comparison image(s) written to ${outDir}`);
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1]);
if (isMain) {
  main().catch((err) => {
    console.error(err?.stack || err);
    process.exitCode = 1;
  });
}
