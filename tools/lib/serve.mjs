// A tiny static server for dist/, on 127.0.0.1 only. The site makes no other network call.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, normalize, extname } from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT } from './record.mjs';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.ktx2': 'image/ktx2', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8' };

export async function serveDist({ dir = join(ROOT, 'dist') } = {}) {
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
  return { url: `http://127.0.0.1:${port}/`, close: () => new Promise((r) => server.close(r)) };
}

/** Builds dist/ when it is missing or older than the code (the record of the last build holds the code hash). */
export function ensureBuilt(codeHashNow, { quiet = true } = {}) {
  const stamp = join(ROOT, 'dist', 'build-record.json');
  let have = null;
  try { have = JSON.parse(execFileSync('cat', [stamp], { encoding: 'utf8' })).codeHash; } catch { /* not built */ }
  if (have === codeHashNow) return false;
  execFileSync('node', ['tools/build.mjs'], { cwd: ROOT, stdio: quiet ? ['ignore', 'ignore', 'inherit'] : 'inherit' });
  return true;
}
