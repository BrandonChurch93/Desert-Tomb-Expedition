// session_shm.mjs: the builder's OWN scratch copy of openSession of tools/lib/session.mjs (option C, lead Dec 11, 4:16 AM MT):
// the same page, served from memory by serve_shm.mjs; it never builds. Not committed; tools/ is not changed.
import { launch } from '../../../../tools/lib/browser.mjs';
import { loadConfig } from '../../../../tools/lib/config.mjs';
import { checkDisk } from '../../../../tools/lib/record.mjs';
import { nowS, writePng } from '../../../../tools/lib/session.mjs';
import { serveDist } from './serve_shm.mjs';
export { writePng };

/** Checks the config (disk checks included), makes sure dist/ matches the build inputs, and opens the page. */
export async function openSession({ mode = 'capture', tier = 'rough', seed = null, scene = null, view = null, width = 1280, height = 720, quiet = false, code: knownCode = null } = {}) {
  const config = loadConfig({ quiet: true });
  const disk = checkDisk(config, 0);
  const server = await serveDist();
  const code = knownCode ?? server.code; const rebuilt = false;
  const b = await launch({ width: Math.min(width, 1920), height: Math.min(height, 1080) });
  const requests = [];
  b.page.on('request', (r) => { if (!r.url().startsWith(server.url) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) requests.push(r.url()); });
  const t0 = nowS();
  const url = `${server.url}?mode=${mode}&tier=${tier}${seed === null ? '' : `&seed=${seed}`}${scene ? `&scene=${encodeURIComponent(scene)}` : ''}${view ? `&view=${encodeURIComponent(view)}` : ''}`;
  await b.page.goto(url);
  await b.page.evaluate(() => window.__DTE__.ready);
  const loadSeconds = nowS() - t0;
  await b.page.evaluate(([w, h]) => window.__DTE__.setFormat(w, h), [width, height]);
  const page = b.page;
  const session = {
    config, disk, code, rebuilt, page, url, loadSeconds, offOriginRequests: requests, chromium: b.chromiumInfo, consoleLines: b.consoleLines,
    call: (name, ...a) => page.evaluate(([n, aa]) => window.__DTE__[n](...aa), [name, a]),
    /** The last drawn frame as raw RGBA (row by row from the top). */
    async pixels() {
      const chunk = 6 * 1024 * 1024; let from = 0; const parts = []; let length = Infinity, width_ = 0, height_ = 0;
      while (from < length) {
        const r = await page.evaluate(([f, c]) => window.__DTE__.pixels(f, c), [from, chunk]);
        length = r.length; width_ = r.width; height_ = r.height; parts.push(Buffer.from(r.base64, 'base64')); from = r.to;
      }
      return { width: width_, height: height_, data: Buffer.concat(parts) };
    },
    async close() { await b.browser.close(); await server.close(); },
  };
  return session;
}

