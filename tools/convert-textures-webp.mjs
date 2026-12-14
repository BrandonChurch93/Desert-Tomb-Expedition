#!/usr/bin/env node
/**
 * Single lossless WebP conversion path for Desert Tomb Expedition.
 *
 * Guarantees:
 *  - Decoded RGBA pixel identity including alpha (0 differing pixels across R, G, B, A).
 *  - Exact dimension preservation (width x height).
 *  - Never replaces a PNG if WebP is larger (unless --allow-larger is explicitly passed).
 *  - Automatically updates manifests (manifest.json, sheets.json, bytes, sha256) and
 *    runtime/test references (.ts, .mjs) with zero manual edits.
 *  - Optional --browser-check verifies WebP decode identity (RGBA + alpha), WebGL2 upload,
 *    and loader error-on-failure (404 + corrupt bytes, never a blank surface) in headless Chromium.
 *
 * Usage:
 *   node tools/convert-textures-webp.mjs --files-from list.txt --dry-run
 *   node tools/convert-textures-webp.mjs --files-from list.txt --apply
 *   node tools/convert-textures-webp.mjs --files-from list.txt --browser-check --base-ref a760263d
 */
import { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { createServer } from 'node:http';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(__dirname, '..');
const PY_WORKER = join(__dirname, 'lib', 'webp_convert.py');

export const MIN_BROWSER_VERSIONS = {
  recorder: {
    name: 'Playwright Chromium (Google Chrome for Testing)',
    version: '159.0.8154.6',
    status: 'MEASURED',
  },
  playable: [
    { browser: 'Chrome', minLosslessWebpWithAlpha: '23+', status: 'STATED', measuredInSandbox: '159.0.8154.6 (MEASURED)' },
    { browser: 'Edge', minLosslessWebpWithAlpha: '18+ (Chromium Edge 79+)', status: 'STATED', measuredInSandbox: 'UNKNOWN (not installed)' },
    { browser: 'Firefox', minLosslessWebpWithAlpha: '65+', status: 'STATED', measuredInSandbox: 'UNKNOWN (not installed)' },
    { browser: 'Safari', minLosslessWebpWithAlpha: '14+ (macOS 11+ / iOS 14+)', status: 'STATED', measuredInSandbox: 'UNKNOWN (not installed)' },
  ],
};

function parseArgs(argv) {
  const out = {
    files: [],
    filesFrom: null,
    dir: 'public/assets',
    apply: false,
    dryRun: false,
    allowLarger: false,
    browserCheck: false,
    baseRef: 'HEAD',
    workers: 4,
    report: null,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--apply') out.apply = true;
    else if (a === '--dry-run') out.dryRun = true;
    else if (a === '--allow-larger') out.allowLarger = true;
    else if (a === '--browser-check') out.browserCheck = true;
    else if (a === '--files' && argv[i + 1]) out.files.push(...argv[++i].split(',').map((s) => s.trim()).filter(Boolean));
    else if (a === '--files-from' && argv[i + 1]) out.filesFrom = argv[++i];
    else if (a === '--dir' && argv[i + 1]) out.dir = argv[++i];
    else if (a === '--base-ref' && argv[i + 1]) out.baseRef = argv[++i];
    else if (a === '--workers' && argv[i + 1]) out.workers = Number(argv[++i]);
    else if (a === '--report' && argv[i + 1]) out.report = argv[++i];
    else throw new Error(`Unknown argument: ${a}`);
  }
  if (!out.apply && !out.browserCheck) out.dryRun = true;
  return out;
}

function walkFiles(dir, predicate, out = []) {
  if (!existsSync(dir)) return out;
  for (const ent of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, ent.name);
    if (ent.isDirectory()) {
      if (ent.name === 'node_modules' || ent.name === '.git' || ent.name === 'dist' || ent.name === 'out') continue;
      walkFiles(full, predicate, out);
    } else if (predicate(full)) {
      out.push(full);
    }
  }
  return out;
}

function sha256File(absPath) {
  return createHash('sha256').update(readFileSync(absPath)).digest('hex');
}

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function collectInputFiles(opts) {
  const rels = new Set();
  for (const f of opts.files) rels.add(f.replace(/^\/+/, ''));
  if (opts.filesFrom) {
    const lines = readFileSync(opts.filesFrom, 'utf8')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith('#'));
    for (const l of lines) rels.add(l.replace(/^\/+/, ''));
  }
  if (rels.size === 0) {
    const rootDir = resolve(REPO_ROOT, opts.dir);
    for (const abs of walkFiles(rootDir, (p) => p.toLowerCase().endsWith('.png'))) {
      rels.add(relative(REPO_ROOT, abs).replace(/\\/g, '/'));
    }
  }
  return [...rels].sort();
}

function runPythonConvert(tasks, workers) {
  const res = spawnSync('python3', [PY_WORKER], {
    input: JSON.stringify({ tasks, workers }),
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  if (res.status !== 0) {
    throw new Error(`webp_convert.py failed (exit ${res.status}): ${res.stderr}`);
  }
  return JSON.parse(res.stdout).results;
}

/**
 * Computes shortest collision-free trailing path key for each converted PNG across all PNGs in public/assets.
 */
function buildSuffixMap(convertedRels, allAssetPngRels) {
  const allParts = allAssetPngRels.map((p) => p.split('/'));
  const map = new Map();
  for (const rel of convertedRels) {
    const parts = rel.split('/');
    let suffix = parts[parts.length - 1];
    for (let k = 1; k <= parts.length; k++) {
      const cand = parts.slice(parts.length - k).join('/');
      const matches = allParts.filter((ap) => ap.slice(ap.length - k).join('/') === cand);
      if (matches.length <= 1) {
        suffix = cand;
        break;
      }
    }
    map.set(rel, {
      pngSuffix: suffix,
      webpSuffix: suffix.replace(/\.png$/i, '.webp'),
      pngRel: rel,
      webpRel: rel.replace(/\.png$/i, '.webp'),
    });
  }
  return map;
}

/**
 * Updates all JSON manifests under public/assets/ for the converted files.
 * Also re-hashes secondary JSON files (like sheets.json) inside sibling manifest.json files.
 */
function updateJsonManifests(convertedByPngRel, apply) {
  const jsonFiles = walkFiles(join(REPO_ROOT, 'public', 'assets'), (p) => p.endsWith('.json')).sort();
  const updatedJsonRels = [];
  const changedSecondaryJson = new Map(); // repoRel -> { bytes, sha256 }

  const matchConverted = (strVal, jsonDirRel) => {
    if (typeof strVal !== 'string' || !strVal.toLowerCase().endsWith('.png')) return null;
    const clean = strVal.replace(/^\/+/, '');
    if (convertedByPngRel.has(clean)) return convertedByPngRel.get(clean);
    if (clean.startsWith('assets/') && convertedByPngRel.has(`public/${clean}`)) {
      return convertedByPngRel.get(`public/${clean}`);
    }
    const joined = `${jsonDirRel}/${clean}`.replace(/\/+/g, '/');
    if (convertedByPngRel.has(joined)) return convertedByPngRel.get(joined);
    return null;
  };

  // Pass 1: update non-manifest JSON files first (e.g. sheets.json) so their new hashes can flow into manifest.json.
  const ordered = [
    ...jsonFiles.filter((p) => basename(p) !== 'manifest.json'),
    ...jsonFiles.filter((p) => basename(p) === 'manifest.json'),
  ];

  for (const abs of ordered) {
    const jsonRel = relative(REPO_ROOT, abs).replace(/\\/g, '/');
    const jsonDirRel = dirname(jsonRel).replace(/\\/g, '/');
    const raw = readFileSync(abs, 'utf8');
    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      continue;
    }
    let dirty = false;

    const visit = (node) => {
      if (Array.isArray(node)) {
        for (let i = 0; i < node.length; i++) {
          if (typeof node[i] === 'string') {
            const hit = matchConverted(node[i], jsonDirRel);
            if (hit) {
              node[i] = node[i].replace(/\.png$/i, '.webp');
              dirty = true;
            }
          } else if (node[i] && typeof node[i] === 'object') {
            visit(node[i]);
          }
        }
        return;
      }
      if (!node || typeof node !== 'object') return;

      // Check if this object describes a file entry (path or file)
      let matchedAsset = null;
      let matchedSecondary = null;
      for (const key of ['path', 'file']) {
        if (typeof node[key] === 'string') {
          const hit = matchConverted(node[key], jsonDirRel);
          if (hit) {
            node[key] = node[key].replace(/\.png$/i, '.webp');
            matchedAsset = hit;
            dirty = true;
          } else {
            const clean = node[key].replace(/^\/+/, '');
            const sec = changedSecondaryJson.get(clean) || changedSecondaryJson.get(`${jsonDirRel}/${clean}`);
            if (sec) matchedSecondary = sec;
          }
        }
      }
      if (matchedAsset) {
        if ('bytes' in node && node.bytes !== matchedAsset.webp_bytes) {
          node.bytes = matchedAsset.webp_bytes;
          dirty = true;
        }
        if ('sha256' in node && node.sha256 !== matchedAsset.sha256) {
          node.sha256 = matchedAsset.sha256;
          dirty = true;
        }
      }
      if (matchedSecondary) {
        if ('bytes' in node && node.bytes !== matchedSecondary.bytes) {
          node.bytes = matchedSecondary.bytes;
          dirty = true;
        }
        if ('sha256' in node && node.sha256 !== matchedSecondary.sha256) {
          node.sha256 = matchedSecondary.sha256;
          dirty = true;
        }
      }

      for (const [k, v] of Object.entries(node)) {
        if (k === 'path' || k === 'file') continue;
        if (typeof v === 'string') {
          const hit = matchConverted(v, jsonDirRel);
          if (hit) {
            node[k] = v.replace(/\.png$/i, '.webp');
            dirty = true;
          }
        } else if (v && typeof v === 'object') {
          visit(v);
        }
      }
    };

    visit(data);
    if (dirty) {
      const nextText = JSON.stringify(data, null, 2) + '\n';
      updatedJsonRels.push(jsonRel);
      if (apply) {
        writeFileSync(abs, nextText, 'utf8');
        if (basename(abs) !== 'manifest.json') {
          changedSecondaryJson.set(jsonRel, {
            bytes: Buffer.byteLength(nextText, 'utf8'),
            sha256: createHash('sha256').update(nextText, 'utf8').digest('hex'),
          });
        }
      }
    }
  }
  return updatedJsonRels;
}

/**
 * Automatically updates runtime code & test references (.ts, .mjs) for converted PNGs.
 */
function updateCodeAndTests(suffixMap, apply) {
  const candidates = [
    ...walkFiles(join(REPO_ROOT, 'src'), (p) => p.endsWith('.ts') || p.endsWith('.mjs')),
    ...walkFiles(join(REPO_ROOT, 'tools'), (p) => (p.endsWith('.ts') || p.endsWith('.mjs')) && resolve(p) !== resolve(fileURLToPath(import.meta.url))),
  ].sort();

  const rules = [...suffixMap.values()].map(({ pngSuffix, webpSuffix }) => ({
    re: new RegExp(`(^|['"\`/])${escapeRegExp(pngSuffix)}(?=['"\`?#]|$)`, 'g'),
    replacement: `$1${webpSuffix}`,
  }));

  const updatedFiles = [];
  for (const abs of candidates) {
    const orig = readFileSync(abs, 'utf8');
    let next = orig;
    for (const r of rules) {
      next = next.replace(r.re, r.replacement);
    }
    if (next !== orig) {
      const rel = relative(REPO_ROOT, abs).replace(/\\/g, '/');
      updatedFiles.push(rel);
      if (apply) writeFileSync(abs, next, 'utf8');
    }
  }
  return updatedFiles;
}

/**
 * Browser decode & loader-error verification in Playwright Chromium.
 * Decodes every converted .webp alongside its original .png from baseRef, checks exact
 * dimensions and 0 differing RGBA pixels (including alpha), checks WebGL2 texImage2D upload,
 * and checks that 404 + corrupt .webp files reject with a loader error (not a blank surface).
 */
async function runBrowserDecodeCheck(pngRels, baseRef) {
  const { launch } = await import(join(REPO_ROOT, 'tools', 'lib', 'browser.mjs'));
  const webpRels = pngRels.map((p) => p.replace(/\.png$/i, '.webp'));
  const pngBlobCache = new Map();

  const server = createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (url.pathname === '/check.html') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      res.end('<!doctype html><html><body><canvas id="c"></canvas><canvas id="gl"></canvas></body></html>');
      return;
    }
    if (url.pathname === '/fail/missing.webp') {
      res.writeHead(404, { 'content-type': 'text/plain' });
      res.end('not found');
      return;
    }
    if (url.pathname === '/fail/corrupt.webp') {
      res.writeHead(200, { 'content-type': 'image/webp' });
      res.end(Buffer.from('RIFF\x10\x00\x00\x00WEBPVP8Lcorrupt_payload_bytes'));
      return;
    }
    if (url.pathname.startsWith('/orig/')) {
      const rel = decodeURIComponent(url.pathname.slice('/orig/'.length));
      try {
        let buf = pngBlobCache.get(rel);
        if (!buf) {
          buf = execFileSync('git', ['show', `${baseRef}:${rel}`], { cwd: REPO_ROOT, maxBuffer: 64 * 1024 * 1024 });
          pngBlobCache.set(rel, buf);
        }
        res.writeHead(200, { 'content-type': 'image/png', 'cache-control': 'no-store' });
        res.end(buf);
      } catch {
        res.writeHead(404).end('orig missing');
      }
      return;
    }
    if (url.pathname.startsWith('/webp/')) {
      const rel = decodeURIComponent(url.pathname.slice('/webp/'.length));
      const abs = join(REPO_ROOT, rel);
      if (!existsSync(abs)) {
        res.writeHead(404).end('webp missing');
        return;
      }
      res.writeHead(200, { 'content-type': 'image/webp', 'cache-control': 'no-store' });
      res.end(readFileSync(abs));
      return;
    }
    res.writeHead(404).end();
  });

  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;
  const b = await launch({ width: 320, height: 180 });
  try {
    await b.page.goto(`${baseUrl}/check.html`);
    const summary = await b.page.evaluate(async ({ baseUrl, pairs }) => {
      const c2d = document.getElementById('c');
      const ctx = c2d.getContext('2d', { willReadFrequently: true });
      const glCanvas = document.getElementById('gl');
      const gl = glCanvas.getContext('webgl2');

      const decodeToRgba = async (url) => {
        const resp = await fetch(url);
        if (!resp.ok) throw new Error(`HTTP ${resp.status} for ${url}`);
        const blob = await resp.blob();
        const bmp = await createImageBitmap(blob, {
          colorSpaceConversion: 'none',
          premultiplyAlpha: 'none',
        });
        c2d.width = bmp.width;
        c2d.height = bmp.height;
        ctx.clearRect(0, 0, bmp.width, bmp.height);
        ctx.drawImage(bmp, 0, 0);
        const imgData = ctx.getImageData(0, 0, bmp.width, bmp.height);
        const out = { width: bmp.width, height: bmp.height, data: imgData.data, bmp };
        return out;
      };

      let checked = 0;
      let identical = 0;
      let webglOk = 0;
      const failures = [];

      for (const pair of pairs) {
        const orig = await decodeToRgba(`${baseUrl}/orig/${encodeURIComponent(pair.png)}`);
        const webp = await decodeToRgba(`${baseUrl}/webp/${encodeURIComponent(pair.webp)}`);
        checked++;
        let diffPx = 0;
        let maxDiff = 0;
        if (orig.width !== webp.width || orig.height !== webp.height) {
          failures.push({ file: pair.webp, reason: `dim ${orig.width}x${orig.height} vs ${webp.width}x${webp.height}` });
        } else {
          const a = orig.data;
          const d = webp.data;
          for (let i = 0; i < a.length; i += 4) {
            const dr = Math.abs(a[i] - d[i]);
            const dg = Math.abs(a[i + 1] - d[i + 1]);
            const db = Math.abs(a[i + 2] - d[i + 2]);
            const da = Math.abs(a[i + 3] - d[i + 3]);
            const m = Math.max(dr, dg, db, da);
            if (m > 0) {
              diffPx++;
              if (m > maxDiff) maxDiff = m;
            }
          }
          if (diffPx === 0) identical++;
          else failures.push({ file: pair.webp, reason: `diffPx=${diffPx}, maxDiff=${maxDiff}` });
        }

        // WebGL2 upload check
        if (gl) {
          const tex = gl.createTexture();
          gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, webp.bmp);
          const err = gl.getError();
          gl.deleteTexture(tex);
          if (err === gl.NO_ERROR) webglOk++;
          else failures.push({ file: pair.webp, reason: `webgl err=${err}` });
        }
        orig.bmp.close();
        webp.bmp.close();
      }

      // Loader failure checks: 404 and corrupt HTTP 200 MUST reject, never produce a blank image
      const testImgFail = (url) =>
        new Promise((resolve) => {
          const img = new Image();
          img.onload = () => resolve({ rejected: false, w: img.naturalWidth, h: img.naturalHeight });
          img.onerror = () => resolve({ rejected: true });
          img.src = url;
        });

      const missingCheck = await testImgFail(`${baseUrl}/fail/missing.webp`);
      const corruptCheck = await testImgFail(`${baseUrl}/fail/corrupt.webp`);

      return {
        userAgent: navigator.userAgent,
        checked,
        identical,
        webglOk,
        failures,
        missingRejected: missingCheck.rejected,
        corruptRejected: corruptCheck.rejected,
      };
    }, { baseUrl, pairs: pngRels.map((png, idx) => ({ png, webp: webpRels[idx] })) });

    return { ...summary, chromium: b.chromiumInfo };
  } finally {
    await b.browser.close();
    await new Promise((r) => server.close(r));
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const inputRels = collectInputFiles(opts);
  if (inputRels.length === 0) throw new Error('No input PNG files found.');

  if (opts.browserCheck && !opts.apply && !opts.dryRun) {
    const browserResult = await runBrowserDecodeCheck(inputRels, opts.baseRef);
    console.log(JSON.stringify({ browserResult, minBrowserVersions: MIN_BROWSER_VERSIONS }, null, 2));
    if (
      browserResult.identical !== browserResult.checked ||
      browserResult.webglOk !== browserResult.checked ||
      !browserResult.missingRejected ||
      !browserResult.corruptRejected
    ) {
      process.exitCode = 1;
    }
    return;
  }

  const tmpDir = opts.dryRun ? mkdtempSync('/dev/shm/webp-dryrun-') : null;
  try {
    const tasks = inputRels.map((rel) => {
      const src = join(REPO_ROOT, rel);
      const webpRel = rel.replace(/\.png$/i, '.webp');
      const dst = opts.dryRun ? join(tmpDir, webpRel) : join(REPO_ROOT, webpRel);
      return { rel, webpRel, src, dst, allow_larger: opts.allowLarger };
    });

    const results = runPythonConvert(tasks, opts.workers);
    const failed = results.filter((r) => !r.ok);
    const skippedLarger = results.filter((r) => r.ok && r.skipped_larger);
    const converted = results.filter((r) => r.ok && !r.skipped_larger);

    if (failed.length > 0) {
      console.error('CONVERSION FAILURES:', JSON.stringify(failed, null, 2));
      process.exitCode = 1;
      return;
    }

    const convertedByPngRel = new Map();
    for (let i = 0; i < results.length; i++) {
      const r = results[i];
      if (r.ok && !r.skipped_larger) {
        convertedByPngRel.set(tasks[i].rel, { ...r, pngRel: tasks[i].rel, webpRel: tasks[i].webpRel });
      }
    }

    if (opts.apply) {
      for (const item of convertedByPngRel.values()) {
        unlinkSync(join(REPO_ROOT, item.pngRel));
      }
    }

    const allAssetPngRels = walkFiles(join(REPO_ROOT, 'public', 'assets'), (p) => p.toLowerCase().endsWith('.png'))
      .map((p) => relative(REPO_ROOT, p).replace(/\\/g, '/'))
      .concat([...convertedByPngRel.keys()]);
    const suffixMap = buildSuffixMap([...convertedByPngRel.keys()], [...new Set(allAssetPngRels)]);

    const updatedManifests = updateJsonManifests(convertedByPngRel, opts.apply);
    const updatedCode = updateCodeAndTests(suffixMap, opts.apply);

    const pngTotal = converted.reduce((s, r) => s + r.png_bytes, 0);
    const webpTotal = converted.reduce((s, r) => s + r.webp_bytes, 0);
    const savedBytes = pngTotal - webpTotal;
    const savedPct = pngTotal > 0 ? (savedBytes / pngTotal) * 100 : 0;

    let browserResult = null;
    if (opts.browserCheck && opts.apply) {
      browserResult = await runBrowserDecodeCheck([...convertedByPngRel.keys()], opts.baseRef);
      if (
        browserResult.identical !== browserResult.checked ||
        browserResult.webglOk !== browserResult.checked ||
        !browserResult.missingRejected ||
        !browserResult.corruptRejected
      ) {
        process.exitCode = 1;
      }
    }

    const summary = {
      mode: opts.apply ? 'apply' : 'dry-run',
      inputCount: inputRels.length,
      convertedCount: converted.length,
      skippedLargerCount: skippedLarger.length,
      skippedLargerFiles: skippedLarger.map((r) => ({
        file: relative(REPO_ROOT, r.src),
        png_bytes: r.png_bytes,
        webp_bytes: r.webp_bytes,
      })),
      alphaFileCount: converted.filter((r) => r.has_alpha).length,
      allDecodedRgbaIdentical: converted.every((r) => r.diff_pixels === 0),
      pngBytes: pngTotal,
      webpBytes: webpTotal,
      savedBytes,
      savedPct: Number(savedPct.toFixed(2)),
      updatedManifests,
      updatedCode,
      browserResult,
      minBrowserVersions: MIN_BROWSER_VERSIONS,
    };

    if (opts.report) {
      writeFileSync(opts.report, JSON.stringify({ summary, files: results }, null, 2) + '\n', 'utf8');
    }
    console.log(JSON.stringify(summary, null, 2));
  } finally {
    if (tmpDir) rmSync(tmpDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
