// soffit.mjs <outdir> (from near.mjs; views of the beams' undersides) with env LEGS='label=dist|label=dist': quick look pictures only (near-door lit, gallery-back lit), unmarked PNG. No timing.
import { mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { launch } from '../../../../tools/lib/browser.mjs';
import { writePng } from '../../../../tools/lib/session.mjs';
const WP = (f, px) => (/\/walk-[^/]*$/.test(f) ? writePng(f, px) : null);
import { serveDist } from './serve_shm.mjs';
const chrom = () => { try { return execSync('pgrep -fc "[c]hrom"', { encoding: 'utf8' }).trim(); } catch (e) { return String(e.stdout ?? '0').trim() || '0'; } };
if (chrom() !== '0') { console.log('REFUSED: a Chromium is running'); process.exit(2); }
const dir = process.argv[2]; mkdirSync(dir, { recursive: true });
const NEAR = [[0, -1.85, -78.0], [0, -1.6, -70.3], 43];
const BACK = [[0, -1.85, -96.0], [0, -1.6, -72.0], 43];
for (const leg of process.env.LEGS.split('|')) {
  const [label, dist] = leg.split('=');
  const server = await serveDist({ dir: dist });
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
  const cam = (c) => page.evaluate(async (c) => { window.__DTE__.setCamera(...c); await window.__DTE__.draw(); await window.__DTE__.draw(); }, c);
  await page.evaluate(async () => { await window.__DTE__.still('gallery.test'); });
  await page.evaluate(() => window.__DTE__.setTier('rough'));
  await cam([[0, -1.85, -73.0], [0, -1.6, -92.0], 43]); WP(`${dir}/fwd-lit@${label}.png`, await pixels());
  await cam([[-1.0, -1.85, -77.0], [-3.0, -2.9, -78.9], 43]); WP(`${dir}/walk-plinth-left@${label}.png`, await pixels());
  await cam([[1.0, -1.85, -88.0], [3.0, -2.9, -86.1], 43]); WP(`${dir}/walk-plinth-right@${label}.png`, await pixels());
  await cam([[0, -1.85, -78.0], [0, -1.6, -70.3], 43]); WP(`${dir}/near-lit@${label}.png`, await pixels());
  await cam(BACK); WP(`${dir}/back-lit@${label}.png`, await pixels());
  await page.evaluate(async () => { await window.__DTE__.setTier('rough'); await window.__DTE__.still('gallery.look'); await window.__DTE__.draw(); });
  WP(`${dir}/look-rough@${label}.png`, await pixels());
  const bad = (b.consoleLines ?? []).filter((l) => /error|fail/i.test(String(l))).slice(0, 4).map((l) => String(l).slice(0, 200));
  console.log('NEAR', label, dist, 'console errors', bad.length, bad.join(' || '));
  await b.browser.close(); await server.close();
}
console.log('NEAR_DONE');
