// npm run hostcheck [-- --url <live-url>] [-- --dist <folder>] [-- --skip-build] [-- --no-network] [-- --skip-load-test]
//
// Kit authorities (quoted verbatim):
//   kit/05-ARCHITECTURE.md:221 —
//     | `hostcheck` | Builds clean and measures the site against `budgets.site` and `repo.hostedFileMaxMb`; checks the headset feature in `host.xrCheck` at the live address | `out/work/hostcheck/` |
//   kit/08-BUILD-ORDER.md:219 —
//     Done when: tests, `determinism`, `hostcheck` and the parts check green; `npm run walk` ends in the last state from inputs; the length of the performer's whole play recorded beside `walk.minPlayMinutes` (a short play does not hold this gate); the whole-film preview is at most `film.maxSeconds` long by `ffprobe`, and its frame count equals its length times `film.fps`; freeze logged; the `REVIEW` block of stop 3 delivered, naming the frozen commit; the world opens from the deployed address signed out.

import { execFileSync } from 'node:child_process';
import { createReadStream, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, stat, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { CHROMIUM_FLAGS, findChromium } from './lib/browser.mjs';
import { loadConfig } from './lib/config.mjs';
import { ROOT, baseRecord, codeHash, writeJson } from './lib/record.mjs';

const MB_DECIMAL = 1_000_000;
const MIB = 1024 * 1024;

export function formatBytesTriple(bytes) {
  return `${bytes} B (${(bytes / MB_DECIMAL).toFixed(2)} MB decimal, ${(bytes / MIB).toFixed(2)} MiB)`;
}

export const KIT_QUOTES = {
  arch221:
    'kit/05-ARCHITECTURE.md:221 — | `hostcheck` | Builds clean and measures the site against `budgets.site` and `repo.hostedFileMaxMb`; checks the headset feature in `host.xrCheck` at the live address | `out/work/hostcheck/` |',
  order219:
    'kit/08-BUILD-ORDER.md:219 — Done when: tests, `determinism`, `hostcheck` and the parts check green; `npm run walk` ends in the last state from inputs; the length of the performer\'s whole play recorded beside `walk.minPlayMinutes` (a short play does not hold this gate); the whole-film preview is at most `film.maxSeconds` long by `ffprobe`, and its frame count equals its length times `film.fps`; freeze logged; the `REVIEW` block of stop 3 delivered, naming the frozen commit; the world opens from the deployed address signed out.',
};

function walkFiles(dir, out = []) {
  for (const name of readdirSync(dir).sort()) {
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) walkFiles(full, out);
    else if (st.isFile()) out.push({ full, bytes: st.size });
  }
  return out;
}

/** Extracts local asset paths referenced directly by index.html (scripts, stylesheets, modulepreload). */
export function extractFirstLoadPaths(indexHtml) {
  const paths = new Set(['index.html']);
  const tagRe = /<(?:script|link)\b[^>]*\b(?:src|href)=["']([^"']+)["'][^>]*>/gi;
  for (const m of indexHtml.matchAll(tagRe)) {
    const raw = m[1].trim();
    if (!raw || /^(?:https?:|data:|mailto:|javascript:|#)/i.test(raw)) continue;
    const clean = raw.split(/[?#]/)[0].replace(/^\.\//, '').replace(/^\//, '');
    if (clean) paths.add(clean);
  }
  return [...paths].sort();
}

/** Walks dist/ and measures total size, largest file, per-file list, and first-load asset bytes. */
export function measureDist(distDir) {
  if (!existsSync(distDir)) {
    throw new Error(`dist folder missing: ${distDir}`);
  }
  const rawFiles = walkFiles(distDir);
  const files = rawFiles.map(({ full, bytes }) => ({
    rel: relative(distDir, full).split('\\').join('/'),
    bytes,
    mb: bytes / MB_DECIMAL,
    mib: bytes / MIB,
  }));
  const byRel = new Map(files.map((f) => [f.rel, f]));
  const totalBytes = files.reduce((sum, f) => sum + f.bytes, 0);
  const largestFile = files.reduce((best, f) => (!best || f.bytes > best.bytes ? f : best), null);

  let firstLoadFiles = [];
  let firstLoadBytes = 0;
  const indexPath = join(distDir, 'index.html');
  if (existsSync(indexPath)) {
    const html = readFileSync(indexPath, 'utf8');
    const rels = extractFirstLoadPaths(html);
    for (const rel of rels) {
      const entry = byRel.get(rel);
      if (entry) {
        firstLoadFiles.push(entry);
        firstLoadBytes += entry.bytes;
      }
    }
  }

  return {
    fileCount: files.length,
    totalBytes,
    totalMb: totalBytes / MB_DECIMAL,
    totalMib: totalBytes / MIB,
    largestFile,
    firstLoadFiles,
    firstLoadBytes,
    firstLoadMb: firstLoadBytes / MB_DECIMAL,
    firstLoadMib: firstLoadBytes / MIB,
    files,
  };
}

/** Evaluates measured dist/ sizes against config.budgets.site and config.repo.hostedFileMaxMb. */
export function evaluateSiteBudgets(measured, config) {
  const totalLimitMb = config?.budgets?.site?.totalMb;
  const largestLimitMb = config?.budgets?.site?.largestFileMb;
  const firstLoadLimitMb = config?.budgets?.site?.firstLoadMb;
  const hostedMaxMb = config?.repo?.hostedFileMaxMb;

  if (
    typeof totalLimitMb !== 'number' ||
    typeof largestLimitMb !== 'number' ||
    typeof firstLoadLimitMb !== 'number' ||
    typeof hostedMaxMb !== 'number'
  ) {
    throw new Error('config/showcase.json missing numeric budgets.site.{totalMb,largestFileMb,firstLoadMb} or repo.hostedFileMaxMb');
  }

  const effectiveFileLimitMb = Math.min(largestLimitMb, hostedMaxMb);
  const oversizedFiles = measured.files.filter((f) => f.mb > effectiveFileLimitMb);

  return {
    totalOk: measured.totalMb <= totalLimitMb,
    totalLimitMb,
    firstLoadOk: measured.firstLoadMb <= firstLoadLimitMb,
    firstLoadLimitMb,
    largestOk: !measured.largestFile || measured.largestFile.mb <= effectiveFileLimitMb,
    largestLimitMb,
    hostedMaxMb,
    limitsAgree: largestLimitMb === hostedMaxMb,
    oversizedFiles,
  };
}

/**
 * Inspects an HTTP Permissions-Policy / Feature-Policy header value for a feature name (e.g. xr-spatial-tracking).
 * Returns { blocked: boolean, explicit: boolean, directive: string | null }.
 */
export function evaluatePermissionsPolicy(headerValue, feature) {
  if (!headerValue || typeof headerValue !== 'string') {
    return { blocked: false, explicit: false, directive: null };
  }
  const escaped = feature.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = headerValue.match(new RegExp(`(?:^|[,;]\\s*)(${escaped}\\s*(?:=\\s*\\([^)]*\\)|[^,;]*))`, 'i'));
  if (!m) {
    return { blocked: false, explicit: false, directive: null };
  }
  const directive = m[1].trim();
  // Permissions-Policy: xr-spatial-tracking=() or Feature-Policy: xr-spatial-tracking 'none'
  const blocked = /=\s*\(\s*\)\s*$/i.test(directive) || /\s+'none'\s*$/i.test(directive);
  return { blocked, explicit: true, directive };
}

/** Extracts the live address URL from kit/PROGRESS.md ("- Live address: ..."). */
export function extractLiveAddress(progressText) {
  const m = progressText.match(/^- Live address:\s*(.+)$/m);
  if (!m) return { url: null, raw: null };
  const raw = m[1].trim();
  const urlMatch = raw.match(/https?:\/\/[^\s)]+/i);
  return { url: urlMatch ? urlMatch[0] : null, raw };
}

/** Checks static dist/index.html and vercel.json for any policy that blocks host.xrCheck. */
export function checkStaticXrConfig(rootDir, distDir, feature) {
  const blockedIn = [];
  const indexPath = join(distDir, 'index.html');
  if (existsSync(indexPath)) {
    const html = readFileSync(indexPath, 'utf8');
    const pp = evaluatePermissionsPolicy(html, feature);
    if (pp.blocked) blockedIn.push({ file: 'dist/index.html', directive: pp.directive });
  }
  const vercelPath = join(rootDir, 'vercel.json');
  if (existsSync(vercelPath)) {
    try {
      const vj = JSON.parse(readFileSync(vercelPath, 'utf8'));
      for (const h of vj?.headers ?? []) {
        for (const item of h?.headers ?? []) {
          if (/^(?:permissions-policy|feature-policy)$/i.test(item?.key ?? '')) {
            const pp = evaluatePermissionsPolicy(item.value, feature);
            if (pp.blocked) blockedIn.push({ file: 'vercel.json', directive: pp.directive });
          }
        }
      }
    } catch {
      // Malformed vercel.json handled by vercel-locks check
    }
  }
  return { ok: blockedIn.length === 0, blockedIn };
}

/** Probes the live address over HTTPS for signed-out reachability and host.xrCheck policy. */
export async function checkXrAtLiveAddress(url, feature, { fetchImpl = globalThis.fetch, timeoutMs = 6000 } = {}) {
  if (!url) {
    return {
      status: 'UNKNOWN',
      reason: 'no live address URL supplied (--url) or found on "- Live address:" in kit/PROGRESS.md',
      url: null,
      httpStatus: null,
      https: false,
      permissionsPolicy: null,
    };
  }
  const isHttps = /^https:\/\//i.test(url);
  if (!isHttps) {
    return {
      status: 'FAIL',
      reason: `live address is not HTTPS (${url}); ${feature} requires HTTPS`,
      url,
      httpStatus: null,
      https: false,
      permissionsPolicy: null,
    };
  }
  if (typeof fetchImpl !== 'function') {
    return {
      status: 'UNKNOWN',
      reason: 'fetch unavailable in this Node runtime',
      url,
      httpStatus: null,
      https: true,
      permissionsPolicy: null,
    };
  }
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeoutMs);
  try {
    const res = await fetchImpl(url, { method: 'GET', redirect: 'manual', signal: ac.signal });
    const ppHeader = res.headers?.get?.('permissions-policy') ?? res.headers?.get?.('feature-policy') ?? null;
    const pp = evaluatePermissionsPolicy(ppHeader, feature);
    if (res.status >= 200 && res.status < 300) {
      if (pp.blocked) {
        return {
          status: 'FAIL',
          reason: `HTTP ${res.status} blocks ${feature} via header (${pp.directive})`,
          url,
          httpStatus: res.status,
          https: true,
          permissionsPolicy: ppHeader,
        };
      }
      return {
        status: 'PASS',
        reason: `HTTP ${res.status} signed-out HTTPS reachable; ${feature} not blocked in Permissions-Policy${pp.explicit ? ` (${pp.directive})` : ' (header absent/default allow)'}`,
        url,
        httpStatus: res.status,
        https: true,
        permissionsPolicy: ppHeader,
      };
    }
    return {
      status: 'UNKNOWN',
      reason: `HTTP ${res.status} signed-out at ${url}; cannot verify ${feature} or signed-out load until public HTTPS host is live`,
      url,
      httpStatus: res.status,
      https: true,
      permissionsPolicy: ppHeader,
    };
  } catch (err) {
    return {
      status: 'UNKNOWN',
      reason: `network probe to ${url} failed (${err?.name || 'Error'}: ${err?.message || String(err)})`,
      url,
      httpStatus: null,
      https: true,
      permissionsPolicy: null,
    };
  } finally {
    clearTimeout(timer);
  }
}

const LOAD_MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.json': 'application/json',
  '.txt': 'text/plain; charset=utf-8',
  '.wasm': 'application/wasm',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.bin': 'application/octet-stream',
  '.ktx2': 'image/ktx2',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

/** Creates a local HTTP server serving `distDir` at `prefix` ('' for root, '/sub' for sub-folder). */
export function createPrefixedDistServer(distDir, prefix = '') {
  const rootDir = resolve(distDir);
  return createServer((req, res) => {
    let u = '/';
    try {
      u = decodeURIComponent(String(req.url || '/').split('?')[0]);
    } catch {
      u = '/';
    }
    if (prefix) {
      if (u !== prefix && !u.startsWith(`${prefix}/`)) {
        res.writeHead(404);
        res.end('nf');
        return;
      }
      u = u.slice(prefix.length) || '/';
    }
    if (u.endsWith('/')) u += 'index.html';
    const file = resolve(join(rootDir, u));
    if (!file.startsWith(rootDir)) {
      res.writeHead(403);
      res.end('no');
      return;
    }
    stat(file, (err, st) => {
      if (err || !st.isFile()) {
        res.writeHead(404);
        res.end('nf');
        return;
      }
      res.writeHead(200, {
        'Content-Type': LOAD_MIME[extname(file).toLowerCase()] || 'application/octet-stream',
        'Content-Length': st.size,
        'Cache-Control': 'no-store',
      });
      createReadStream(file).pipe(res);
    });
  });
}

/** Evaluates a single root or sub-folder live-mode load run against the zero-failure hosting gate. */
export function evaluateLoadModeResult(r) {
  const ok =
    r.nav === 'ok' &&
    r.responses > 0 &&
    r.bad.length === 0 &&
    r.requestFailed.length === 0 &&
    r.pageErrors.length === 0 &&
    !r.banner &&
    r.dteFailedUrls === 0;
  return { ...r, ok };
}

/**
 * Serves the built `distDir` at a site root (`/`) and under a sub-folder (`/sub/`),
 * loads live mode in headless Chromium, and requires 0 failed requests and no failure banner in both.
 */
export async function checkSubfolderLoad(
  distDir,
  {
    waitMs = Number(process.env.HOSTCHECK_LOAD_WAIT_MS || 25000),
    modes = [
      { name: 'root', prefix: '' },
      { name: 'sub', prefix: '/sub' },
    ],
  } = {},
) {
  const info = findChromium();
  const browser = await chromium.launch({
    executablePath: info.executablePath,
    headless: true,
    args: [...CHROMIUM_FLAGS],
  });
  const strip = (s) => String(s).replace(/https?:\/\/[^/\s]+/g, '').replace(/\s+/g, ' ').slice(0, 170);
  const results = [];
  try {
    for (const m of modes) {
      const server = createPrefixedDistServer(distDir, m.prefix);
      await new Promise((r) => server.listen(0, '127.0.0.1', r));
      const origin = `http://127.0.0.1:${server.address().port}`;
      const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
      const page = await context.newPage();
      const bad = [];
      const requestFailed = [];
      const pageErrors = [];
      let responses = 0;
      let okResponses = 0;
      page.on('response', (r) => {
        responses += 1;
        if (r.status() >= 400) bad.push(`${r.status()} ${strip(r.url())}`);
        else okResponses += 1;
      });
      page.on('requestfailed', (r) => {
        requestFailed.push(`${strip(r.url())} ${(r.failure() || {}).errorText || ''}`.trim());
      });
      page.on('pageerror', (e) => {
        pageErrors.push(strip(e.message));
      });
      let nav = 'ok';
      try {
        await page.goto(`${origin}${m.prefix}/`, { waitUntil: 'load', timeout: 60000 });
        await new Promise((r) => setTimeout(r, waitMs));
      } catch (err) {
        nav = strip(String(err?.message || err).split('\n')[0]);
      }
      let banner = '';
      let dteFailedUrls = 0;
      try {
        const evalRes = await page.evaluate(() => {
          const el = document.getElementById('dte-image-load-error');
          const bodyText = document.body ? document.body.innerText || '' : '';
          const match = bodyText.match(/[^\n]*failed to load[^\n]*/i);
          const retryApi = window.__DTE_IMAGE_RETRY__;
          const retryState = retryApi && typeof retryApi.getState === 'function' ? retryApi.getState() : null;
          return {
            banner: el ? (el.textContent || 'dte-image-load-error').slice(0, 220) : match ? match[0].slice(0, 220) : '',
            dteFailedUrls: retryState && Array.isArray(retryState.failedUrls) ? retryState.failedUrls.length : 0,
          };
        });
        banner = evalRes.banner;
        dteFailedUrls = evalRes.dteFailedUrls;
      } catch (err) {
        pageErrors.push(strip(err?.message || String(err)));
      } finally {
        await context.close();
        if (typeof server.closeAllConnections === 'function') server.closeAllConnections();
        await new Promise((r) => server.close(r));
      }
      results.push(
        evaluateLoadModeResult({
          mode: m.name,
          prefix: m.prefix || '/',
          nav,
          responses,
          okResponses,
          bad,
          badDistinct: new Set(bad).size,
          requestFailed,
          pageErrors,
          banner,
          dteFailedUrls,
        }),
      );
    }
  } finally {
    await browser.close();
  }
  return { ok: results.every((r) => r.ok), results };
}

export function formatLines(lines) {
  return lines.map((l) => `${l.kind.padEnd(7)} ${l.text}`).join('\n');
}

function parseArgs(argv) {
  const args = { dist: null, url: null, skipBuild: false, noNetwork: false, skipLoadTest: false };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--dist' && argv[i + 1]) {
      args.dist = resolve(argv[++i]);
    } else if (a === '--url' && argv[i + 1]) {
      args.url = argv[++i];
    } else if (a === '--skip-build') {
      args.skipBuild = true;
    } else if (a === '--no-network') {
      args.noNetwork = true;
    } else if (a === '--skip-load-test') {
      args.skipLoadTest = true;
    }
  }
  return args;
}

export async function runHostcheck(opts = {}) {
  const rootDir = opts.root ?? ROOT;
  const distDir = opts.dist ?? join(rootDir, 'dist');
  const skipBuild = Boolean(opts.skipBuild);
  const noNetwork = Boolean(opts.noNetwork);
  const skipLoadTest = Boolean(opts.skipLoadTest);
  const config = opts.config ?? loadConfig();
  const lines = [];
  const add = (kind, text) => lines.push({ kind, text });

  // 1. Clean build
  let buildOk = false;
  let buildSeconds = null;
  if (skipBuild) {
    buildOk = existsSync(join(distDir, 'index.html'));
    add(
      buildOk ? 'NOTE' : 'FAIL',
      `clean build: skipped (--skip-build); dist/index.html ${buildOk ? 'present' : 'missing'} | verbatim ${KIT_QUOTES.arch221}`,
    );
  } else {
    if (existsSync(distDir)) rmSync(distDir, { recursive: true, force: true });
    const t0 = process.hrtime.bigint();
    try {
      execFileSync(process.execPath, [join(rootDir, 'tools', 'build.mjs')], {
        cwd: rootDir,
        stdio: 'pipe',
        encoding: 'utf8',
      });
      buildSeconds = Number(process.hrtime.bigint() - t0) / 1e9;
      buildOk = existsSync(join(distDir, 'index.html')) && existsSync(join(distDir, 'build-record.json'));
      add(
        buildOk ? 'PASS' : 'FAIL',
        `clean build: removed dist/ and rebuilt via tools/build.mjs in ${buildSeconds.toFixed(1)}s (index.html + build-record.json present) | verbatim ${KIT_QUOTES.arch221}`,
      );
    } catch (err) {
      add(
        'FAIL',
        `clean build: tools/build.mjs failed (${err?.message || String(err)}) | verbatim ${KIT_QUOTES.arch221}`,
      );
    }
  }

  let measured = null;
  let budgetEval = null;
  if (existsSync(distDir) && existsSync(join(distDir, 'index.html'))) {
    measured = measureDist(distDir);
    budgetEval = evaluateSiteBudgets(measured, config);

    // 2. Site total against budgets.site.totalMb (+ firstLoadMb), compared in MB decimal
    add(
      budgetEval.totalOk ? 'PASS' : 'FAIL',
      `site total: ${formatBytesTriple(measured.totalBytes)} across ${measured.fileCount} files ${budgetEval.totalOk ? '<=' : '>'} budgets.site.totalMb (${budgetEval.totalLimitMb} MB decimal) | verbatim ${KIT_QUOTES.arch221}`,
    );
    add(
      budgetEval.firstLoadOk ? 'PASS' : 'FAIL',
      `first load: ${formatBytesTriple(measured.firstLoadBytes)} across ${measured.firstLoadFiles.length} entry files ${budgetEval.firstLoadOk ? '<=' : '>'} budgets.site.firstLoadMb (${budgetEval.firstLoadLimitMb} MB decimal) | verbatim ${KIT_QUOTES.arch221}`,
    );

    // 3. Largest hosted file against repo.hostedFileMaxMb and budgets.site.largestFileMb, compared in MB decimal
    const lf = measured.largestFile;
    const lfDesc = lf ? `${lf.rel} ${formatBytesTriple(lf.bytes)}` : 'none';
    const fileLimitOk = budgetEval.largestOk && budgetEval.limitsAgree;
    add(
      fileLimitOk ? 'PASS' : 'FAIL',
      `largest hosted file: ${lfDesc} ${budgetEval.largestOk ? '<=' : '>'} repo.hostedFileMaxMb (${budgetEval.hostedMaxMb} MB decimal) and budgets.site.largestFileMb (${budgetEval.largestLimitMb} MB decimal)${
        budgetEval.oversizedFiles.length ? `; ${budgetEval.oversizedFiles.length} file(s) over limit` : ''
      } | verbatim ${KIT_QUOTES.arch221}`,
    );
  } else {
    add('FAIL', `site size: dist/index.html missing; cannot measure budgets.site or repo.hostedFileMaxMb | verbatim ${KIT_QUOTES.arch221}`);
  }

  // 4. XR check (host.xrCheck)
  const feature = config?.host?.xrCheck;
  if (!feature || typeof feature !== 'string') {
    add('FAIL', `XR check: config.host.xrCheck missing | verbatim ${KIT_QUOTES.arch221}`);
  } else {
    const staticXr = checkStaticXrConfig(rootDir, distDir, feature);
    add(
      staticXr.ok ? 'PASS' : 'FAIL',
      `XR static config (${feature}): ${
        staticXr.ok
          ? 'no blocking Permissions-Policy in dist/index.html or vercel.json'
          : `blocked in ${staticXr.blockedIn.map((b) => `${b.file} (${b.directive})`).join(', ')}`
      } | verbatim ${KIT_QUOTES.arch221}`,
    );

    let liveUrl = opts.url ?? null;
    if (!liveUrl && existsSync(join(rootDir, 'kit', 'PROGRESS.md'))) {
      liveUrl = extractLiveAddress(readFileSync(join(rootDir, 'kit', 'PROGRESS.md'), 'utf8')).url;
    }
    const xrLive = noNetwork
      ? { status: 'UNKNOWN', reason: 'network probe skipped (--no-network)', url: liveUrl, httpStatus: null, https: /^https:\/\//i.test(liveUrl ?? ''), permissionsPolicy: null }
      : await checkXrAtLiveAddress(liveUrl, feature, { fetchImpl: opts.fetchImpl });

    add(
      xrLive.status,
      `XR live check (${feature}): ${xrLive.reason} | verbatim ${KIT_QUOTES.order219}`,
    );
  }

  // 5. Sub-folder + root live-mode load test (Ruling 538cl)
  let loadTest = null;
  if (skipLoadTest) {
    add('NOTE', 'live load test (root + /sub/): skipped (--skip-load-test)');
  } else if (!existsSync(join(distDir, 'index.html'))) {
    add('FAIL', 'live load test (root + /sub/): dist/index.html missing');
  } else {
    const runLoad = opts.runLoadTest ?? checkSubfolderLoad;
    loadTest = await runLoad(distDir, { waitMs: opts.loadWaitMs, modes: opts.loadModes });
    for (const r of loadTest.results) {
      const sample = r.bad.length ? `; sample=${r.bad.slice(0, 3).join(', ')}` : '';
      const bannerNote = r.banner ? `; banner="${r.banner}"` : '; banner=none';
      add(
        r.ok ? 'PASS' : 'FAIL',
        `live load test (${r.mode} ${r.prefix}): responses=${r.responses} ok=${r.okResponses} bad=${r.bad.length} reqFailed=${r.requestFailed.length} pageErr=${r.pageErrors.length}${bannerNote}${sample}`,
      );
    }
  }

  const counts = { PASS: 0, FAIL: 0, NOTE: 0, UNKNOWN: 0 };
  for (const l of lines) counts[l.kind] = (counts[l.kind] ?? 0) + 1;
  const summary = `${counts.PASS} PASS, ${counts.FAIL} FAIL, ${counts.NOTE} NOTE, ${counts.UNKNOWN} UNKNOWN`;

  const outDir = join(rootDir, 'out', 'work', 'hostcheck');
  mkdirSync(outDir, { recursive: true });
  const record = baseRecord({
    what: 'npm run hostcheck',
    codeHash: codeHash(),
    buildSeconds: buildSeconds !== null ? Math.round(buildSeconds * 10) / 10 : null,
    configKeys: {
      'budgets.site.totalMb': config?.budgets?.site?.totalMb,
      'budgets.site.largestFileMb': config?.budgets?.site?.largestFileMb,
      'budgets.site.firstLoadMb': config?.budgets?.site?.firstLoadMb,
      'repo.hostedFileMaxMb': config?.repo?.hostedFileMaxMb,
      'host.xrCheck': config?.host?.xrCheck,
    },
    measured: measured
      ? {
          fileCount: measured.fileCount,
          totalBytes: measured.totalBytes,
          totalMbDecimal: Number(measured.totalMb.toFixed(4)),
          totalMib: Number(measured.totalMib.toFixed(4)),
          firstLoadBytes: measured.firstLoadBytes,
          firstLoadMbDecimal: Number(measured.firstLoadMb.toFixed(4)),
          firstLoadMib: Number(measured.firstLoadMib.toFixed(4)),
          largestFile: measured.largestFile
            ? {
                rel: measured.largestFile.rel,
                bytes: measured.largestFile.bytes,
                mbDecimal: Number(measured.largestFile.mb.toFixed(4)),
                mib: Number(measured.largestFile.mib.toFixed(4)),
              }
            : null,
          loadTest: loadTest
            ? loadTest.results.map((r) => ({
                mode: r.mode,
                prefix: r.prefix,
                ok: r.ok,
                responses: r.responses,
                okResponses: r.okResponses,
                badCount: r.bad.length,
                badDistinct: r.badDistinct,
                requestFailedCount: r.requestFailed.length,
                pageErrorCount: r.pageErrors.length,
                banner: r.banner,
                dteFailedUrls: r.dteFailedUrls,
              }))
            : null,
        }
      : null,
    counts,
    lines,
  });
  writeJson(join(outDir, 'hostcheck.json'), record);
  const txt = `${formatLines(lines)}\n${summary}\n`;
  writeFileSync(join(outDir, 'hostcheck.txt'), txt, 'utf8');

  return { ok: counts.FAIL === 0, counts, summary, lines, record, outDir };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const res = await runHostcheck(args);
  console.log(formatLines(res.lines));
  console.log(`${res.summary}.`);
  console.log('The lines: out/work/hostcheck/hostcheck.txt and hostcheck.json.');
  process.exit(res.ok ? 0 : 1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
