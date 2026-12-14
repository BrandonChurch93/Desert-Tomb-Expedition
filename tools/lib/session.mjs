// One way for every helper to open the built page in capture mode and draw from it.
import { PNG } from 'pngjs';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { launch } from './browser.mjs';
import { serveDist, ensureBuiltAsync } from './serve.mjs';
import { loadConfig } from './config.mjs';
import { codeHash, sha256, checkDisk } from './record.mjs';

export function args(argv = process.argv.slice(2)) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) { const k = a.slice(2); const eq = k.indexOf('='); if (eq >= 0) out[k.slice(0, eq)] = k.slice(eq + 1); else if (i + 1 < argv.length && !argv[i + 1].startsWith('--')) out[k] = argv[++i]; else out[k] = true; }
    else out._.push(a);
  }
  return out;
}
export function parseSize(text, fallback) {
  const m = /^(\d+)x(\d+)$/.exec(String(text || ''));
  return m ? { width: Number(m[1]), height: Number(m[2]) } : fallback;
}
export const nowS = () => Number(process.hrtime.bigint()) / 1e9;

/** Checks the config (disk checks included), makes sure dist/ matches the build inputs, and opens the page. */
export async function openSession({ mode = 'capture', tier = 'rough', seed = null, scene = null, view = null, width = 1280, height = 720, quiet = false, code: knownCode = null } = {}) {
  const config = loadConfig({ quiet: true });
  const disk = checkDisk(config, 0);
  const code = knownCode ?? codeHash();
  const rebuilt = await ensureBuiltAsync(code, { quiet });
  if (rebuilt && !quiet) console.log(`dist/ was rebuilt: build inputs changed (code ${code.slice(0, 12)})`);
  const server = await serveDist({ ensureFresh: false, code });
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

/** Writes raw RGBA as a PNG (no metadata, fixed settings). Returns the sha256 of the file in its place and of its pixels. */
export function writePng(path, { width, height, data }) {
  const png = new PNG({ width, height, colorType: 6, inputColorType: 6, bitDepth: 8, inputHasAlpha: true });
  data.copy(png.data);
  const buf = PNG.sync.write(png, { colorType: 6, deflateLevel: 6, filterType: 4 });
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, buf);
  const onDisk = readFileSync(path);
  const back = PNG.sync.read(onDisk);
  return { path, bytes: onDisk.length, fileSha256: sha256(onDisk), pixelsSha256: sha256(Buffer.from(back.data.buffer, back.data.byteOffset, back.data.length)), pixelsWhat: 'sha256 of the decoded pixels: raw RGBA, 8 bits, row by row from the top, no header' };
}
/** The sha256 of a PNG file in its place and of its decoded pixels. */
export function hashPng(path) {
  const onDisk = readFileSync(path); const back = PNG.sync.read(onDisk);
  return { bytes: onDisk.length, width: back.width, height: back.height, fileSha256: sha256(onDisk), pixelsSha256: sha256(Buffer.from(back.data.buffer, back.data.byteOffset, back.data.length)) };
}
