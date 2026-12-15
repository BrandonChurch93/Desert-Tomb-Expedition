#!/usr/bin/env node
/**
 * Measure live first-download bytes before spawn (Ruling 510b / LF).
 *
 * Method:
 *   Serve dist/ over uncompressed local HTTP, launch headless Playwright Chromium
 *   (1280x720, ANGLE SwiftShader, --disable-dev-shm-usage), enable CDP Network with
 *   cacheDisabled=true and emulateNetworkConditions(10 Mbit/s down/up = 1,250,000 B/s,
 *   20 ms latency), navigate to /?tier=rough&scene=blockout&play=1 (domcontentloaded),
 *   record every requestId from Network.requestWillBeSent before !document.getElementById('loading'),
 *   and sum Network.loadingFinished encodedDataLength across all those requestIds once settled.
 *
 * Usage:
 *   node tools/first-download.mjs [--dist dist] [--runs 3] [--cap 15000000] [--json]
 *
 * Default output is one line: bytes, files, margin to the cap.
 * Exits non-zero if max bytes > cap (or on console errors / unsettled pre-spawn requests).
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

export const DEFAULT_CAP_BYTES = 15_000_000;
export const DEFAULT_RUNS = 3;

const MIME = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.glb': 'model/gltf-binary',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

export function parseArgs(argv) {
  let distDir = 'dist';
  let runs = DEFAULT_RUNS;
  let capBytes = DEFAULT_CAP_BYTES;
  let json = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--dist' && argv[i + 1]) {
      distDir = argv[++i];
    } else if (a === '--runs' && argv[i + 1]) {
      runs = Number(argv[++i]);
    } else if (a === '--cap' && argv[i + 1]) {
      capBytes = Number(argv[++i]);
    } else if (a === '--json') {
      json = true;
    } else if (!a.startsWith('-')) {
      distDir = a;
    }
  }
  if (!Number.isInteger(runs) || runs < 1) {
    throw new Error(`--runs must be a positive integer, got ${runs}`);
  }
  if (!Number.isFinite(capBytes) || capBytes <= 0) {
    throw new Error(`--cap must be a positive number of bytes, got ${capBytes}`);
  }
  return { distDir: path.resolve(distDir), runs, capBytes, json };
}

export function evaluateFirstDownload(runResults, capBytes = DEFAULT_CAP_BYTES) {
  if (!Array.isArray(runResults) || runResults.length === 0) {
    throw new Error('runResults must be a non-empty array');
  }
  const bytesList = runResults.map((r) => r.preSpawnBytes);
  const filesList = runResults.map((r) => r.preSpawnFilesWithBytes);
  const maxBytes = Math.max(...bytesList);
  const minBytes = Math.min(...bytesList);
  const maxFiles = Math.max(...filesList);
  const minFiles = Math.min(...filesList);
  const marginBytes = capBytes - maxBytes;
  const totalErrors = runResults.reduce((acc, r) => acc + (r.consoleErrorsCount || 0), 0);
  const totalUnsettled = runResults.reduce((acc, r) => acc + (r.unsettledCount || 0), 0);
  const pass = maxBytes <= capBytes && totalErrors === 0 && totalUnsettled === 0;
  return {
    pass,
    maxBytes,
    minBytes,
    bytesList,
    maxFiles,
    minFiles,
    filesList,
    capBytes,
    marginBytes,
    totalErrors,
    totalUnsettled,
  };
}

export function formatFirstDownloadLine(summary) {
  const status = summary.pass ? 'PASS' : 'FAIL';
  const marginSign = summary.marginBytes >= 0 ? '+' : '';
  const filesStr =
    summary.minFiles === summary.maxFiles
      ? `${summary.maxFiles}`
      : `${summary.minFiles}-${summary.maxFiles}`;
  return (
    `FIRST_DOWNLOAD ${status}` +
    ` max=${summary.maxBytes} B` +
    ` min=${summary.minBytes} B` +
    ` runs=${summary.bytesList.join(',')}` +
    ` files=${filesStr}` +
    ` margin=${marginSign}${summary.marginBytes} B` +
    ` cap=${summary.capBytes} B` +
    ` errors=${summary.totalErrors}` +
    (summary.totalUnsettled > 0 ? ` unsettled=${summary.totalUnsettled}` : '')
  );
}

async function measureOnce(distDir) {
  const server = http.createServer((req, res) => {
    const urlPath = (req.url || '/').split('?')[0];
    const filePath = path.join(distDir, urlPath === '/' ? 'index.html' : urlPath);
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      res.writeHead(404);
      res.end('not found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  const browser = await chromium.launch({
    headless: true,
    args: [
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
      '--disable-dev-shm-usage',
    ],
  });

  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      downloadThroughput: (10 * 1000 * 1000) / 8,
      uploadThroughput: (10 * 1000 * 1000) / 8,
      latency: 20,
    });

    const preSpawnReqIds = new Set();
    const reqUrlById = new Map();
    const finishedBytesById = new Map();
    const settledIds = new Set();
    let spawned = false;

    cdp.on('Network.requestWillBeSent', (e) => {
      if (!spawned) {
        preSpawnReqIds.add(e.requestId);
        reqUrlById.set(e.requestId, e.request?.url || '');
      }
    });
    cdp.on('Network.loadingFinished', (e) => {
      if (preSpawnReqIds.has(e.requestId)) {
        finishedBytesById.set(
          e.requestId,
          (finishedBytesById.get(e.requestId) || 0) + (e.encodedDataLength || 0),
        );
        settledIds.add(e.requestId);
      }
    });
    cdp.on('Network.loadingFailed', (e) => {
      if (preSpawnReqIds.has(e.requestId)) {
        settledIds.add(e.requestId);
      }
    });

    const consoleErrors = [];
    page.on('console', (m) => {
      if (m.type() === 'error') consoleErrors.push(m.text());
    });
    page.on('pageerror', (e) => consoleErrors.push(String(e)));

    await page.goto(`http://127.0.0.1:${port}/?tier=rough&scene=blockout&play=1`, {
      waitUntil: 'domcontentloaded',
      timeout: 90_000,
    });
    await page.waitForFunction(() => !document.getElementById('loading'), { timeout: 90_000 });
    spawned = true;
    await page.waitForFunction(() => Boolean(window.__DTE__?.sessionPlace), { timeout: 30_000 });

    const deadline = Date.now() + 20_000;
    while (settledIds.size < preSpawnReqIds.size && Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 100));
    }

    const files = [];
    let preSpawnBytes = 0;
    for (const id of preSpawnReqIds) {
      const bytes = finishedBytesById.get(id) || 0;
      preSpawnBytes += bytes;
      const rawUrl = reqUrlById.get(id) || '';
      const relPath = rawUrl.replace(`http://127.0.0.1:${port}`, '');
      files.push({ path: relPath, bytes, settled: settledIds.has(id) });
    }
    files.sort((a, b) => b.bytes - a.bytes);

    return {
      preSpawnBytes,
      preSpawnFilesRequested: preSpawnReqIds.size,
      preSpawnFilesWithBytes: files.filter((f) => f.bytes > 0).length,
      unsettledCount: files.filter((f) => !f.settled).length,
      consoleErrorsCount: consoleErrors.length,
      top10: files.slice(0, 10),
    };
  } finally {
    await browser.close();
    server.close();
  }
}

async function main() {
  const { distDir, runs, capBytes, json } = parseArgs(process.argv.slice(2));
  if (!fs.existsSync(path.join(distDir, 'index.html'))) {
    console.error(`FIRST_DOWNLOAD FAIL missing ${path.join(distDir, 'index.html')} (run npm run build first)`);
    process.exit(2);
  }
  const runResults = [];
  for (let i = 0; i < runs; i++) {
    runResults.push(await measureOnce(distDir));
  }
  const summary = evaluateFirstDownload(runResults, capBytes);
  console.log(formatFirstDownloadLine(summary));
  if (json) {
    console.log(JSON.stringify({ summary, runs: runResults }, null, 2));
  }
  if (!summary.pass) {
    process.exit(1);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((err) => {
    console.error(`FIRST_DOWNLOAD FAIL ${err?.message || err}`);
    process.exit(1);
  });
}
