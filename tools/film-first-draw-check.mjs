#!/usr/bin/env node
// node tools/film-first-draw-check.mjs [--size 320x180] [--tier film] [--fps 30] [--out out/work/film-first-draw-check.json]
//
// Standalone first-draw independence check for film capture (Rulings 538ym/538zi, Order 495bq).
// Opens three fresh capture-mode pages on the built site (scene=blockout, walker's eye):
//   1. from-16341   (reference): first draw at tick 16,341, then compared at 16,821 and 16,833.
//   2. from-15046              : first draw at tick 15,046, then compared at 16,821 and 16,833.
//   3. session-like            : first draw at tick 0, then 13,700, then every 60 ticks to 16,760 (53 draws),
//                                then compared at 16,821 and 16,833.
//
// Compares each non-reference page against from-16341 at ticks 16,821 and 16,833 under Rulings 538ym/538zi:
//   max channel diff <= 8/255, and differing pixels <= max(1, floor(16 * W * H / (1920 * 1080))) (1 px at 320x180).
// Writes a JSON record stamped with codeHash() so `tools/gates/phase-6.mjs` can read it without starting a browser.
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch } from './lib/browser.mjs';
import { serveDist, ensureBuiltAsync } from './lib/serve.mjs';
import { loadConfig } from './lib/config.mjs';
import { ROOT, baseRecord, checkDisk, codeHash, writeJson } from './lib/record.mjs';
import { args, nowS, parseSize } from './lib/session.mjs';

export const COMPARE_TICKS = [16821, 16833];
export const REFERENCE_PAGE_ID = 'from-16341';
export const DEFAULT_SIZE = { width: 320, height: 180 };
export const DEFAULT_TIER = 'film';
export const DEFAULT_FPS = 30;
export const DEFAULT_OUT_REL = 'out/work/film-first-draw-check.json';
export const MAX_CHANNEL_DIFF = 8;
export const FILM_1080P_MAX_DIFFERING_PX = 16;

/** Session-like page pre-comparison ticks: 0, then 13,700 through 16,760 every 60 ticks (53 draws). */
export function buildSessionLikeDrawTicks() {
  const ticks = [0];
  for (let t = 13700; t <= 16760; t += 60) ticks.push(t);
  return ticks;
}

/** The three first-draw independence pages required by Order 495bq. */
export function buildFirstDrawPages() {
  const sessionWarmup = buildSessionLikeDrawTicks();
  return [
    {
      id: REFERENCE_PAGE_ID,
      label: 'first draw 16,341',
      isReference: true,
      firstDrawTick: 16341,
      drawTicks: [16341, ...COMPARE_TICKS],
    },
    {
      id: 'from-15046',
      label: 'first draw 15,046',
      isReference: false,
      firstDrawTick: 15046,
      drawTicks: [15046, ...COMPARE_TICKS],
    },
    {
      id: 'session-like',
      label: 'session-like (0, 13700..16760 by 60)',
      isReference: false,
      firstDrawTick: 0,
      drawTicks: [...sessionWarmup, ...COMPARE_TICKS],
    },
  ];
}

/** Scales the 1920x1080 joint threshold (16 differing px) to the tested frame size, minimum 1 px (Rulings 538ym/538zi). */
export function maxDifferingPixelsForSize(width, height) {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    throw new Error(`film-first-draw-check: invalid frame size ${width}x${height}`);
  }
  return Math.max(1, Math.floor((FILM_1080P_MAX_DIFFERING_PX * width * height) / (1920 * 1080)));
}

/** Pixel-by-pixel RGBA comparison between two same-size buffers. */
export function compareRgbaBuffers(refBuf, testBuf, width, height) {
  const totalPixels = width * height;
  const expectedBytes = totalPixels * 4;
  if (!refBuf || !testBuf || refBuf.length !== expectedBytes || testBuf.length !== expectedBytes) {
    throw new Error(
      `film-first-draw-check: RGBA length mismatch (expected ${expectedBytes}, got ref=${refBuf?.length}, test=${testBuf?.length})`,
    );
  }
  let differingPixels = 0;
  let maxChannelDiff = 0;
  for (let i = 0; i < expectedBytes; i += 4) {
    const dr = Math.abs(refBuf[i] - testBuf[i]);
    const dg = Math.abs(refBuf[i + 1] - testBuf[i + 1]);
    const db = Math.abs(refBuf[i + 2] - testBuf[i + 2]);
    const da = Math.abs(refBuf[i + 3] - testBuf[i + 3]);
    const pxMax = Math.max(dr, dg, db, da);
    if (pxMax > 0) {
      differingPixels += 1;
      if (pxMax > maxChannelDiff) maxChannelDiff = pxMax;
    }
  }
  return { totalPixels, differingPixels, maxChannelDiff };
}

/** Evaluates per-page comparison rows against Rulings 538ym/538zi thresholds. */
export function evaluatePageComparisons(pageRows, { width, height, maxChannelDiff = MAX_CHANNEL_DIFF } = {}) {
  const maxDifferingPixels = maxDifferingPixelsForSize(width, height);
  const failedPages = [];
  let worst = { differingPixels: 0, maxChannelDiff: 0, page: null, tick: null };
  const evaluated = pageRows.map((row) => {
    if (row.isReference) {
      return { ...row, passed: true };
    }
    const comparisons = (row.comparisons ?? []).map((c) => {
      const passed = c.maxChannelDiff <= maxChannelDiff && c.differingPixels <= maxDifferingPixels;
      if (
        worst.page === null ||
        c.maxChannelDiff > worst.maxChannelDiff ||
        (c.maxChannelDiff === worst.maxChannelDiff && c.differingPixels > worst.differingPixels)
      ) {
        worst = {
          differingPixels: c.differingPixels,
          maxChannelDiff: c.maxChannelDiff,
          page: row.id,
          tick: c.tick,
        };
      }
      return { ...c, passed };
    });
    const passed = comparisons.length === COMPARE_TICKS.length && comparisons.every((c) => c.passed);
    if (!passed) failedPages.push(row.id);
    return { ...row, comparisons, passed };
  });
  return {
    thresholds: { maxChannelDiff, maxDifferingPixels },
    pages: evaluated,
    failedPages,
    worst,
    passed: failedPages.length === 0 && evaluated.filter((p) => !p.isReference).length > 0,
  };
}

/** Formats the single-line PASS / FAIL / UNKNOWN summary for CLI output and tools/gates/phase-6.mjs. */
export function evaluateFirstDrawStamp(doc, currentCodeHash) {
  const shortCurrent = typeof currentCodeHash === 'string' && currentCodeHash.length >= 12
    ? currentCodeHash.slice(0, 12)
    : String(currentCodeHash ?? 'UNKNOWN');
  if (!doc || typeof doc !== 'object') {
    return {
      status: 'UNKNOWN',
      message: `film first-draw independence UNKNOWN (no record on disk; run npm run film-first-draw-check for code ${shortCurrent})`,
    };
  }
  if (!currentCodeHash || typeof doc.codeHash !== 'string' || doc.codeHash !== currentCodeHash) {
    const stamped = typeof doc.codeHash === 'string' ? doc.codeHash.slice(0, 12) : 'missing';
    return {
      status: 'UNKNOWN',
      message: `film first-draw independence UNKNOWN (record stamp ${stamped} !== current code ${shortCurrent}; run npm run film-first-draw-check)`,
    };
  }
  const size = doc.size ?? `${DEFAULT_SIZE.width}x${DEFAULT_SIZE.height}`;
  const tier = doc.tier ?? DEFAULT_TIER;
  const maxPx = doc.thresholds?.maxDifferingPixels ?? 1;
  const maxCh = doc.thresholds?.maxChannelDiff ?? MAX_CHANNEL_DIFF;
  const worstPx = doc.worst?.differingPixels ?? 0;
  const worstCh = doc.worst?.maxChannelDiff ?? 0;
  const ticks = Array.isArray(doc.compareTicks) ? doc.compareTicks.join(', ') : COMPARE_TICKS.join(', ');
  const pageCount = Array.isArray(doc.pages) ? doc.pages.length : 3;
  if (doc.passed === true) {
    return {
      status: 'PASS',
      message: `film first-draw independence PASS (${pageCount} pages vs ${doc.referencePage ?? REFERENCE_PAGE_ID} at ticks ${ticks}; worst ${worstPx} differing px <= ${maxPx}, max ${worstCh}/255 <= ${maxCh}/255 at ${size} ${tier})`,
    };
  }
  const failedList = Array.isArray(doc.failedPages) && doc.failedPages.length > 0
    ? doc.failedPages.join(', ')
    : 'unspecified-page';
  return {
    status: 'FAIL',
    message: `film first-draw independence FAIL (failed page(s): ${failedList}; worst ${worstPx} differing px, max ${worstCh}/255 vs <= ${maxPx} px, <= ${maxCh}/255 at ${size} ${tier})`,
  };
}

function parseExtraChromiumArgs() {
  const extra = (process.env.DTE_CHROMIUM_ARGS || '').trim().split(/\s+/).filter(Boolean);
  return extra;
}

async function readPixels(page) {
  const chunk = 6 * 1024 * 1024;
  let from = 0;
  let length = Infinity;
  let width = 0;
  let height = 0;
  const parts = [];
  while (from < length) {
    const r = await page.evaluate(([f, c]) => window.__DTE__.pixels(f, c), [from, chunk]);
    length = r.length;
    width = r.width;
    height = r.height;
    parts.push(Buffer.from(r.base64, 'base64'));
    from = r.to;
  }
  return { width, height, data: Buffer.concat(parts) };
}

async function runPageSpec({ serverUrl, tier, size, fps, seed, spec, extraArgs }) {
  const t0 = nowS();
  const b = await launch({ width: Math.min(size.width, 1920), height: Math.min(size.height, 1080), extraArgs });
  const page = b.page;
  const call = (name, ...aa) => page.evaluate(([n, x]) => window.__DTE__[n](...x), [name, aa]);
  const captured = new Map();
  let renderer = 'UNKNOWN';
  let samples = null;
  try {
    const url = `${serverUrl}?mode=capture&tier=${tier}&scene=blockout${seed === null ? '' : `&seed=${seed}`}`;
    await page.goto(url);
    await page.evaluate(() => window.__DTE__.ready);
    await call('setFormat', size.width, size.height, fps);
    try {
      const info = await call('info');
      samples = info?.samples ?? null;
      renderer = info?.gl?.renderer ?? 'UNKNOWN';
    } catch { /* stays UNKNOWN */ }

    let tick = (await call('state')).tick;
    if (tick !== 0) throw new Error(`film-first-draw-check: page ${spec.id} opened at tick ${tick}, not 0`);
    const stepTo = async (target) => {
      while (tick < target) {
        const n = Math.min(600, target - tick);
        await call('step', n);
        tick += n;
      }
    };
    const compareSet = new Set(COMPARE_TICKS);
    for (let i = 0; i < spec.drawTicks.length; i += 1) {
      const targetTick = spec.drawTicks[i];
      await stepTo(targetTick);
      await call('draw');
      if (compareSet.has(targetTick)) {
        const px = await readPixels(page);
        if (px.width !== size.width || px.height !== size.height || px.data.length !== size.width * size.height * 4) {
          throw new Error(`film-first-draw-check: ${spec.id} tick ${targetTick} returned ${px.width}x${px.height}`);
        }
        captured.set(targetTick, px.data);
      }
      if (spec.drawTicks.length > 5 && ((i + 1) % 15 === 0 || i === spec.drawTicks.length - 1)) {
        console.log(`film-first-draw-check: ${spec.id} draw ${i + 1}/${spec.drawTicks.length} (tick ${targetTick}) at ${(nowS() - t0).toFixed(1)} s`);
      }
    }
    const pageErrors = b.consoleLines.filter((l) => l.startsWith('[pageerror]'));
    return {
      captured,
      wallSeconds: Math.round((nowS() - t0) * 1000) / 1000,
      renderer,
      samples,
      chromium: b.chromiumInfo,
      pageErrors,
    };
  } finally {
    await b.browser.close();
  }
}

export async function main(argv = process.argv.slice(2)) {
  const a = args(argv);
  const tier = String(a.tier || DEFAULT_TIER);
  const size = parseSize(a.size, DEFAULT_SIZE);
  const fps = Number(a.fps ?? DEFAULT_FPS);
  const seed = a.seed !== undefined ? Number(a.seed) : null;
  const outPath = resolve(ROOT, String(a.out || DEFAULT_OUT_REL));
  const extraArgs = parseExtraChromiumArgs();

  const config = loadConfig({ quiet: true });
  const disk = checkDisk(config, 0);
  const code = codeHash(ROOT);
  const rebuilt = await ensureBuiltAsync(code, { quiet: false });
  const server = await serveDist({ ensureFresh: false, code });

  const tStart = nowS();
  const specs = buildFirstDrawPages();
  const rawResults = new Map();
  let renderer = 'UNKNOWN';
  let samples = null;
  let chromiumInfo = null;
  const allPageErrors = [];
  try {
    for (const spec of specs) {
      console.log(`film-first-draw-check: running ${spec.id} (${spec.drawTicks.length} draws, ${size.width}x${size.height} ${tier})...`);
      const res = await runPageSpec({ serverUrl: server.url, tier, size, fps, seed, spec, extraArgs });
      rawResults.set(spec.id, res);
      if (renderer === 'UNKNOWN' && res.renderer !== 'UNKNOWN') renderer = res.renderer;
      if (samples === null && res.samples !== null) samples = res.samples;
      if (!chromiumInfo) chromiumInfo = res.chromium;
      for (const err of res.pageErrors) allPageErrors.push(`${spec.id}: ${err}`);
      console.log(`film-first-draw-check: ${spec.id} done in ${res.wallSeconds.toFixed(2)} s`);
    }
  } finally {
    await server.close();
  }

  const refCaptured = rawResults.get(REFERENCE_PAGE_ID).captured;
  const pageRows = specs.map((spec) => {
    const res = rawResults.get(spec.id);
    if (spec.isReference) {
      return {
        id: spec.id,
        label: spec.label,
        isReference: true,
        firstDrawTick: spec.firstDrawTick,
        drawCount: spec.drawTicks.length,
        wallSeconds: res.wallSeconds,
        comparisons: [],
      };
    }
    const comparisons = COMPARE_TICKS.map((tick) => ({
      tick,
      ...compareRgbaBuffers(refCaptured.get(tick), res.captured.get(tick), size.width, size.height),
    }));
    return {
      id: spec.id,
      label: spec.label,
      isReference: false,
      firstDrawTick: spec.firstDrawTick,
      drawCount: spec.drawTicks.length,
      wallSeconds: res.wallSeconds,
      comparisons,
    };
  });

  const evaluated = evaluatePageComparisons(pageRows, { width: size.width, height: size.height });
  const totalWallSeconds = Math.round((nowS() - tStart) * 1000) / 1000;
  const record = baseRecord({
    what: 'tools/film-first-draw-check.mjs',
    codeHash: code,
    rebuilt,
    tier,
    samples,
    seed,
    fps,
    size: `${size.width}x${size.height}`,
    referencePage: REFERENCE_PAGE_ID,
    compareTicks: COMPARE_TICKS,
    thresholds: evaluated.thresholds,
    pages: evaluated.pages,
    failedPages: evaluated.failedPages,
    worst: evaluated.worst,
    passed: evaluated.passed && allPageErrors.length === 0,
    wallSeconds: totalWallSeconds,
    wallMinutes: Math.round((totalWallSeconds / 60) * 1000) / 1000,
    pageErrors: allPageErrors,
    renderer,
    chromium: chromiumInfo,
    disk,
  });

  writeJson(outPath, record);
  const verdict = evaluateFirstDrawStamp(record, code);
  console.log(`${verdict.status} ${outPath}:1 ${verdict.message}`);
  console.log(`film-first-draw-check: total ${totalWallSeconds.toFixed(2)} s (${record.wallMinutes.toFixed(2)} min); code ${code.slice(0, 12)}; renderer ${renderer}`);
  if (!record.passed) process.exitCode = 1;
  return record;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await main();
}
