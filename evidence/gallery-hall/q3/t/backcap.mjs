// backcap.mjs <outdir> <label=dist> ...: the judge's reverse view (gallery-back-rough = 02-player-back-rough), fires out
// as the judge draws it, then with the fires lit. Unmarked PNGs.
import { mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { launch } from '../../../../tools/lib/browser.mjs';
import { writePng } from '../../../../tools/lib/session.mjs';
import { serveDist } from './serve_shm.mjs';
const chrom = () => { try { return execSync('pgrep -fc "[c]hrom"', { encoding: 'utf8' }).trim(); } catch (e) { return String(e.stdout ?? '0').trim() || '0'; } };
if (chrom() !== '0') { console.log('REFUSED: a Chromium is running'); process.exit(2); }
const [dir, ...legs] = process.argv.slice(2);
mkdirSync(dir, { recursive: true });
const BACK = [[0, -1.85, -96.0], [0, -1.6, -72.0], 43];
for (const leg of legs) {
  const [label, d] = leg.split('=');
  const server = await serveDist({ dir: d });
  const b = await launch({ width: 1280, height: 720 });
  const page = b.page;
  await page.goto(`${server.url}?mode=capture&tier=rough&scene=blockout`);
  await page.evaluate(() => window.__DTE__.ready);
  await page.evaluate(() => { window.__DTE__.setFormat(1280, 720); return window.__DTE__.setTier('rough'); });
  const pixels = async () => {
    const chunk = 6 * 1024 * 1024; let from = 0; const parts = []; let length = Infinity, w = 0, h = 0;
    while (from < length) { const r = await page.evaluate(([f, c]) => window.__DTE__.pixels(f, c), [from, chunk]); length = r.length; w = r.width; h = r.height; parts.push(Buffer.from(r.base64, 'base64')); from = r.to; }
    return { width: w, height: h, data: Buffer.concat(parts) };
  };
  const cam = (c) => page.evaluate(async (c) => { window.__DTE__.setCamera(...c); const r = await window.__DTE__.draw(); return r.drawCalls; }, c);
  console.log('BACK', label, 'out', await cam(BACK), String(writePng(`${dir}/back-out@${label}.png`, await pixels()).pixelsSha256).slice(0, 12));
  await page.evaluate(async () => { await window.__DTE__.still('gallery.test'); });
  await page.evaluate(() => window.__DTE__.setTier('rough'));
  console.log('BACK', label, 'lit', await cam(BACK), String(writePng(`${dir}/back-lit@${label}.png`, await pixels()).pixelsSha256).slice(0, 12));
  await b.browser.close(); await server.close();
  for (let i = 0; i < 40 && chrom() !== '0'; i++) await new Promise((r) => setTimeout(r, 250));
}
console.log('BACK_DONE');
