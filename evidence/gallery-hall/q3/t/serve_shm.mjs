// serve_shm.mjs: the builder's OWN scratch copy of the static server of tools/lib/serve.mjs (lead's ruling of Dec 11,
// 4:16 AM MT, option C). It serves a built site from memory (/dev/shm/q3/dist unless DTE_DIST_DIR says otherwise), on
// 127.0.0.1 only, and never builds. Not committed; tools/ is not changed.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { join, normalize, extname } from 'node:path';

export const DIST = process.env.DTE_DIST_DIR || '/dev/shm/q3/dist';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.ktx2': 'image/ktx2', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8' };

export async function serveDist({ dir = DIST } = {}) {
  if (!existsSync(join(dir, 'index.html'))) throw new Error(`no built site at ${dir}: run out/work/q3/build_shm.sh first`);
  let code = null;
  try { code = JSON.parse(readFileSync(join(dir, 'build-record.json'), 'utf8')).codeHash ?? null; } catch { /* none */ }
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
  console.log('SERVED FROM', dir, 'code', String(code).slice(0, 12));
  return { url: `http://127.0.0.1:${port}/`, code, rebuilt: false, dir, close: () => new Promise((r) => server.close(r)) };
}
