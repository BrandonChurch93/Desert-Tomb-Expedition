// npm run compare-keys -- [--keys LOOK,S07] [--tier film] [--size 1280x720] [--format jpg] [--quality 88] [--out out/comparisons] [--seed N]
// Generates unmarked side-by-side [reference | render] comparison images for every key in config/showcase.json
// (kit/08-BUILD-ORDER.md:176). By default each still is rendered at its picture's pixel size read from the
// picture's file, and saved as JPEG quality 88 with lowercase key id in the filename.
// No grids, rulers, labels, or lines are drawn over any image.

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, relative, resolve } from 'node:path';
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

const LOOK_TARGET_VIEWS = new Set(['scorpion.test', 'hands.test']);

/**
 * Reads an image file's pixel dimensions directly from the file.
 * Uses fast PNG IHDR header parsing for PNGs, with ffprobe fallback for other formats.
 */
export function readImageDimensions(filePath) {
  const buf = readFileSync(filePath);
  if (
    buf.length >= 24 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  }
  const out = execFileSync(
    'ffprobe',
    ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0:s=x', filePath],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
  ).trim();
  const parsed = parseSize(out, null);
  if (!parsed) throw new Error(`Could not read image dimensions from ${filePath} (got "${out}")`);
  return parsed;
}

/**
 * Resolves every key in config.keys + config.keysPending to its reference file and render view id.
 * Prefers direct config.views[v].beside === keyId, then FALLBACK_KEY_VIEWS.
 * Every output filename holds its key id in lower case.
 */
export function resolveKeyViewMap(config, { format = 'jpg' } = {}) {
  const ext = String(format || 'jpg').toLowerCase().replace(/^\./, '');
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
    const isLookTarget = LOOK_TARGET_VIEWS.has(viewId);
    entries.push({
      keyId,
      refFile: keyDef.file,
      referenceSha256: keyDef.sha256 || null,
      viewId,
      isLookTarget,
      filename: `compare-${keyId.toLowerCase()}-${viewId}.${ext}`,
    });
  }
  return entries;
}

/**
 * Composites an unmarked side-by-side [reference | render] image of dimensions (2 * width) x height.
 * Both panels are fit to width x height with black letterboxing if aspect ratios differ; zero overlays.
 * Uses Pillow for exact JPEG quality (default 88) and ffmpeg for PNG/other formats.
 */
export function composeSideBySideFiles(refPath, renderPath, outPath, width, height, { quality = 88 } = {}) {
  const ext = extname(outPath).toLowerCase();
  if (ext === '.jpg' || ext === '.jpeg') {
    const py = [
      'import sys',
      'from PIL import Image',
      'ref_p, ren_p, out_p, w, h, q = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]), int(sys.argv[5]), int(sys.argv[6])',
      'def fit(im, tw, th):',
      '  im = im.convert("RGB")',
      '  if im.size == (tw, th): return im',
      '  scale = min(tw / im.width, th / im.height)',
      '  nw, nh = max(1, int(round(im.width * scale))), max(1, int(round(im.height * scale)))',
      '  im = im.resize((nw, nh), Image.Resampling.LANCZOS)',
      '  canvas = Image.new("RGB", (tw, th), (0, 0, 0))',
      '  canvas.paste(im, ((tw - nw) // 2, (th - nh) // 2))',
      '  return canvas',
      'left = fit(Image.open(ref_p), w, h)',
      'right = fit(Image.open(ren_p), w, h)',
      'out = Image.new("RGB", (w * 2, h), (0, 0, 0))',
      'out.paste(left, (0, 0))',
      'out.paste(right, (w, 0))',
      'out.save(out_p, format="JPEG", quality=q)',
    ].join('\n');
    execFileSync('python3', ['-c', py, refPath, renderPath, outPath, String(width), String(height), String(quality)], {
      stdio: 'pipe',
    });
    return statSync(outPath).size;
  }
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

function fileSha256(filePath) {
  return createHash('sha256').update(readFileSync(filePath)).digest('hex');
}

function readHeadCommit() {
  try {
    return execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  } catch {
    return null;
  }
}

async function main() {
  const a = args();
  const config = readConfig(ROOT);
  const format = String(a.format || 'jpg').toLowerCase().replace(/^\./, '');
  const quality = a.quality !== undefined ? Number(a.quality) : 88;
  const allEntries = resolveKeyViewMap(config, { format });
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

  const tier = a.tier || 'film';
  const overrideSize = a.size ? parseSize(a.size, null) : null;
  if (a.size && !overrideSize) {
    throw new Error(`Invalid --size "${a.size}" (expected WxH)`);
  }
  const outDir = resolve(ROOT, a.out || 'out/comparisons');
  const relFolder = relative(ROOT, outDir).split('\\').join('/');
  const captureCommit = a['capture-commit'] || readHeadCommit();
  mkdirSync(outDir, { recursive: true });

  const scratchDir = mkdtempSync(join(tmpdir(), 'compare-keys-'));
  const renderCache = new Map();
  const manifest = [];
  const tStart = nowS();

  // Determine initial size from the first entry's picture (or --size override).
  const firstRefAbs = join(ROOT, selected[0].refFile);
  const initialSize = overrideSize ?? readImageDimensions(firstRefAbs);

  const s = await openSession({
    tier,
    seed: a.seed ?? null,
    scene: 'blockout',
    width: initialSize.width,
    height: initialSize.height,
    quiet: true,
  });
  let currentFormat = `${initialSize.width}x${initialSize.height}`;
  let sessionCode = s.code;
  try {
    for (const entry of selected) {
      const refAbs = join(ROOT, entry.refFile);
      if (!existsSync(refAbs)) {
        throw new Error(`Missing reference file for ${entry.keyId}: ${entry.refFile}`);
      }
      const panelSize = overrideSize ?? readImageDimensions(refAbs);
      const formatKey = `${panelSize.width}x${panelSize.height}`;
      const cacheKey = `${entry.viewId}@${formatKey}`;
      let renderPath = renderCache.get(cacheKey);
      let drawSeconds = 0;
      if (!renderPath) {
        if (currentFormat !== formatKey) {
          await s.call('setFormat', panelSize.width, panelSize.height);
          currentFormat = formatKey;
        }
        const t0 = nowS();
        await s.call('still', entry.viewId);
        drawSeconds = Math.round((nowS() - t0) * 100) / 100;
        const px = await s.pixels();
        renderPath = join(scratchDir, `${entry.viewId}-${formatKey}.png`);
        writePng(renderPath, px);
        renderCache.set(cacheKey, renderPath);
      }
      const outPath = join(outDir, entry.filename);
      const bytes = composeSideBySideFiles(refAbs, renderPath, outPath, panelSize.width, panelSize.height, { quality });
      const digest = fileSha256(outPath);
      const imageWidth = panelSize.width * 2;
      const imageHeight = panelSize.height;
      const referenceSha256 = entry.referenceSha256 || fileSha256(refAbs);
      const item = {
        id: entry.keyId,
        imagePath: `${relFolder}/${entry.filename}`,
        outFile: entry.filename,
        sha256: digest,
        width: imageWidth,
        height: imageHeight,
        pixelSize: `${imageWidth}x${imageHeight}`,
        panelWidth: panelSize.width,
        panelHeight: panelSize.height,
        panelPixelSize: formatKey,
        pictureFile: entry.refFile,
        referenceSha256,
        captureCommit,
        view: entry.viewId,
        detail: tier,
        bytes,
        drawSeconds,
      };
      if (entry.isLookTarget) {
        item.lookTargetsNote = 'look targets: what this was made from';
      }
      manifest.push(item);
      console.log(`WROTE ${entry.filename} (panel ${formatKey}, side-by-side ${item.pixelSize}, ${bytes} B, draw ${drawSeconds}s, detail ${tier})`);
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
        code: sessionCode.slice(0, 12),
        captureCommit,
        folder: relFolder,
        tier,
        format,
        quality: format === 'jpg' || format === 'jpeg' ? quality : null,
        sizeMode: overrideSize ? `${overrideSize.width}x${overrideSize.height}` : 'per-picture',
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
