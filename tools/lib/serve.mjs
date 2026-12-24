// A tiny static server for dist/, on 127.0.0.1 only. The site makes no other network call.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { join, normalize, extname } from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { ROOT, codeHash, packsDigest } from './record.mjs';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.ktx2': 'image/ktx2', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8' };

/** Reads the recorded build-input hash and packs digest from dist/build-record.json, or null when missing/unreadable. */
export function readDistStamp(root = ROOT) {
  const indexHtml = join(root, 'dist', 'index.html');
  const stamp = join(root, 'dist', 'build-record.json');
  if (!existsSync(indexHtml) || !existsSync(stamp)) return null;
  try {
    const parsed = JSON.parse(readFileSync(stamp, 'utf8'));
    if (typeof parsed?.codeHash !== 'string') return null;
    const p = parsed.packs;
    const packs =
      p && typeof p === 'object' && typeof p.count === 'number' && typeof p.bytes === 'number' && typeof p.sha256 === 'string'
        ? { count: p.count, bytes: p.bytes, sha256: p.sha256 }
        : null;
    return { codeHash: parsed.codeHash, packs };
  } catch {
    return null;
  }
}

/** Reads the recorded build-input hash from dist/build-record.json, or null when missing/unreadable. */
export function readDistCodeHash(root = ROOT) {
  return readDistStamp(root)?.codeHash ?? null;
}

function packsMatch(a, b) {
  if (!a || !b) return false;
  return a.count === b.count && a.bytes === b.bytes && a.sha256 === b.sha256;
}

/**
 * Single freshness gate for dist/: rebuilds whenever dist/ is missing or its recorded
 * build-input hash OR sound-pack digest (dist/build-record.json) differs from the current
 * workspace state (Ruling 538yc). Never relies on file mtimes. Returns true when a rebuild ran.
 */
export function ensureBuilt(codeHashNow, { quiet = true, root = ROOT, runBuild, packsNow } = {}) {
  const wantCode = codeHashNow ?? codeHash(root);
  const wantPacks = packsNow ?? packsDigest(root);
  const have = readDistStamp(root);
  if (have && have.codeHash === wantCode && packsMatch(have.packs, wantPacks)) return false;
  if (runBuild) {
    runBuild();
  } else {
    execFileSync('node', ['tools/build.mjs'], { cwd: root, stdio: quiet ? ['ignore', 'ignore', 'inherit'] : 'inherit' });
  }
  return true;
}

/**
 * Async version of ensureBuilt for test workers and async callers so the Node event loop
 * keeps answering RPC heartbeats while `tools/build.mjs` runs.
 */
export async function ensureBuiltAsync(codeHashNow, { quiet = true, root = ROOT, runBuild, packsNow } = {}) {
  const wantCode = codeHashNow ?? codeHash(root);
  const wantPacks = packsNow ?? packsDigest(root);
  const have = readDistStamp(root);
  if (have && have.codeHash === wantCode && packsMatch(have.packs, wantPacks)) return false;
  if (runBuild) {
    await runBuild();
  } else {
    await new Promise((resolve, reject) => {
      const child = spawn('node', ['tools/build.mjs'], {
        cwd: root,
        stdio: quiet ? ['ignore', 'ignore', 'inherit'] : 'inherit',
      });
      child.on('error', reject);
      child.on('close', (code, signal) => {
        if (code === 0) resolve();
        else reject(new Error(`tools/build.mjs exited with ${signal ? `signal ${signal}` : `code ${code}`}`));
      });
    });
  }
  return true;
}

export async function serveDist({ dir = join(ROOT, 'dist'), ensureFresh = true, root = ROOT, quiet = true, code = null } = {}) {
  let currentCode = code;
  let rebuilt = false;
  if (ensureFresh && dir === join(root, 'dist')) {
    currentCode = currentCode ?? codeHash(root);
    rebuilt = await ensureBuiltAsync(currentCode, { quiet, root });
  } else if (currentCode === null) {
    currentCode = readDistCodeHash(root);
  }
  if (!existsSync(join(dir, 'index.html'))) throw new Error(`no built site at ${dir}: run npm run build first`);
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://x');
      let p = normalize(decodeURIComponent(url.pathname));
      if (p.endsWith('/')) p += 'index.html';
      const file = join(dir, p);
      if (!file.startsWith(dir)) { res.writeHead(403).end(); return; }
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
      res.end(body);
    } catch {
      res.writeHead(404).end('not found');
    }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  return { url: `http://127.0.0.1:${port}/`, code: currentCode, rebuilt, close: () => new Promise((r) => server.close(r)) };
}
