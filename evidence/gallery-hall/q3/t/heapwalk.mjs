// heapwalk.mjs <outdir> <label=dist> ...: READ ONLY. Player-height views of the sand heap from close by (fires out), a fresh page a build.
import { mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { launch } from '../../../../tools/lib/browser.mjs';
import { writePng } from '../../../../tools/lib/session.mjs';
import { serveDist } from './serve_shm.mjs';
const chrom = () => { try { return execSync('pgrep -fc "[c]hrom"', { encoding: 'utf8' }).trim(); } catch (e) { return String(e.stdout ?? '0').trim() || '0'; } };
if (chrom() !== '0') { console.log('REFUSED'); process.exit(2); }
const [dir, ...legs] = process.argv.slice(2); mkdirSync(dir, { recursive: true });
const V = [['walk-heap-south', [[0.9, -1.85, -81.6], [0, -3.2, -85.0], 43]], ['walk-heap-north', [[-0.9, -1.85, -87.6], [0, -3.2, -85.0], 43]]];
for (const leg of legs) {
  const [label, d] = leg.split('=');
  const server = await serveDist({ dir: d });
  const b = await launch({ width: 1280, height: 720 }); const page = b.page;
  await page.goto(`${server.url}?mode=capture&tier=rough&scene=blockout`);
  await page.evaluate(() => window.__DTE__.ready);
  await page.evaluate(() => { window.__DTE__.setFormat(1280, 720); return window.__DTE__.setTier('rough'); });
  for (const [name, cam] of V) {
    await page.evaluate(async (c) => { window.__DTE__.setCamera(...c); return window.__DTE__.draw(); }, cam);
    const chunk = 6 * 1024 * 1024; let from = 0; const parts = []; let length = Infinity, w = 0, h = 0;
    while (from < length) { const r = await page.evaluate(([f, c]) => window.__DTE__.pixels(f, c), [from, chunk]); length = r.length; w = r.width; h = r.height; parts.push(Buffer.from(r.base64, 'base64')); from = r.to; }
    const png = writePng(`${dir}/${label}-${name}.png`, { width: w, height: h, data: Buffer.concat(parts) });
    console.log('HEAPWALK', label, name, String(png.pixelsSha256).slice(0, 12));
  }
  await b.browser.close(); await server.close();
  for (let i = 0; i < 40 && chrom() !== '0'; i++) await new Promise((r) => setTimeout(r, 250));
}
console.log('HEAPWALK_DONE');
