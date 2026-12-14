// doorw.mjs <outdir> with env LEGS='head=dist|trial=dist': player-height looks at the key-room doorway in the hall's south wall
// (hall side, key-room side, both south corners), fires out and lit. Unmarked pictures. No timing.
// To spare the main disk the pictures are JPEG (quality 92, written by PIL from the raw pixels through a pipe, no temporary file);
// the numbers (changed pixels, max and mean per channel, box) are taken from the raw pixels in memory, head leg against trial leg.
// A later leg's picture is not saved when it has 0 changed pixels against leg 1 (mail 52 item 5).
import { mkdirSync } from 'node:fs';
import { execSync, execFileSync } from 'node:child_process';
import { launch } from '../../../../tools/lib/browser.mjs';
import { serveDist } from './serve_shm.mjs';
const chrom = () => { try { return execSync('pgrep -fc "[c]hrom"', { encoding: 'utf8' }).trim(); } catch (e) { return String(e.stdout ?? '0').trim() || '0'; } };
if (chrom() !== '0') { console.log('REFUSED: a Chromium is running'); process.exit(2); }
const dir = process.argv[2]; mkdirSync(dir, { recursive: true });
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const PY = "import sys;from PIL import Image;w,h,o=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3];Image.frombytes('RGBA',(w,h),sys.stdin.buffer.read()).convert('RGB').save(o,quality=92)";
const VIEWS_OUT = [
  ['near-out', [[0, -1.85, -78.0], [0, -1.6, -70.3], 43]],
  ['door-oblique-out', [[1.3, -1.85, -73.6], [0, -2.3, -70.3], 43]],
  ['keyroom-side-out', [[0.9, -1.85, -67.3], [0, -2.3, -70.2], 43]],
];
const VIEWS_LIT = [
  ['near-lit', [[0, -1.85, -78.0], [0, -1.6, -70.3], 43]],
  ['door-front', [[0, -1.85, -73.0], [0, -2.3, -70.3], 43]],
  ['door-oblique', [[1.3, -1.85, -73.6], [0, -2.3, -70.3], 43]],
  ['door-head', [[0.5, -1.85, -71.9], [-0.3, -1.3, -70.3], 43]],
  ['keyroom-side', [[0.9, -1.85, -67.3], [0, -2.3, -70.2], 43]],
  ['corner-left', [[-2.2, -1.85, -74.5], [-4.4, -1.9, -70.3], 43]],
  ['corner-right', [[2.2, -1.85, -74.5], [4.4, -1.9, -70.3], 43]],
];
const FIRST = new Map();
let k = 0;
for (const leg of process.env.LEGS.split('|')) {
  k++;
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
  const shot = async (name, c) => {
    if (ONLY && !ONLY.includes(name)) return;
    await cam(c); const px = await pixels();
    let save = true;
    if (!FIRST.has(name)) FIRST.set(name, px);
    else {
      const a = FIRST.get(name).data, d = px.data; let n = 0; const mx = [0, 0, 0], sm = [0, 0, 0]; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
      for (let i = 0; i < d.length; i += 4) {
        const dr = Math.abs(a[i] - d[i]), dg = Math.abs(a[i + 1] - d[i + 1]), db = Math.abs(a[i + 2] - d[i + 2]);
        if (dr | dg | db) { n++; const p = i / 4, x = p % px.width, y = (p / px.width) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        if (dr > mx[0]) mx[0] = dr; if (dg > mx[1]) mx[1] = dg; if (db > mx[2]) mx[2] = db; sm[0] += dr; sm[1] += dg; sm[2] += db;
      }
      const np = d.length / 4;
      console.log('DOORW', name, label, 'changed px', n, 'max', mx.join(','), 'mean', sm.map((s) => (s / np).toFixed(3)).join(','), 'box', n ? [x0, y0, x1, y1].join(',') : '-');
      save = n > 0;
    }
    if (save) execFileSync('python3', ['-c', PY, String(px.width), String(px.height), `${dir}/${name}@${label}.jpg`], { input: px.data, maxBuffer: 1 << 26 });
  };
  for (const [n, c] of VIEWS_OUT) await shot(n, c);
  await page.evaluate(async () => { await window.__DTE__.still('gallery.test'); });
  await page.evaluate(() => window.__DTE__.setTier('rough'));
  for (const [n, c] of VIEWS_LIT) await shot(n, c);
  const bad = (b.consoleLines ?? []).filter((l) => /error|fail/i.test(String(l))).slice(0, 4).map((l) => String(l).slice(0, 200));
  console.log('DOORW_LEG', label, dist, 'console errors', bad.length, bad.join(' || '));
  await b.browser.close(); await server.close();
  for (let i = 0; i < 40 && chrom() !== '0'; i++) await new Promise((r) => setTimeout(r, 250));
}
console.log('DOORW_DONE');
