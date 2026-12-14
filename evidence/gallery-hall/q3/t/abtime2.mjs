// abtime.mjs <outdir> <label=dir> <label=dir> ... : frame time of built sites against each other in ONE run, ONE Chromium at a
// time: each leg opens the capture page of one build served from memory (rough, blockout, 1280x720), draws each view twice
// to settle, then N draws timed in the page (median, least, drawCalls, triangles, pixel hash). Legs run in the order given
// (give base trial base ...). No pictures, no file of the project is touched.
import { appendFileSync, mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { launch } from '../../../../tools/lib/browser.mjs';
import { serveDist } from './serve_shm.mjs';
const chrom = () => { try { return execSync('pgrep -fc "[c]hrom"', { encoding: 'utf8' }).trim(); } catch (e) { return String(e.stdout ?? '0').trim() || '0'; } };
if (chrom() !== '0') { console.log('REFUSED: a Chromium is running'); process.exit(2); }
const [dir, ...legs] = process.argv.slice(2);
const N = Number(process.env.DRAWS || 15);
mkdirSync(dir, { recursive: true });
const V = [
  ['gallery-back-rough', [[0, -1.85, -96.0], [0, -1.6, -72.0], 43]],
  ['gallery-fwd-rough', [[0, -1.85, -73.0], [0, -1.6, -92.0], 43]],
  ['walk-back-near-rough', [[0, -1.85, -78.0], [0, -1.6, -70.3], 43]],
  ['walk-back-mid-rough', [[0.6, -1.85, -88.0], [-0.3, -1.7, -72.0], 43]],
].filter((v) => !process.env.VIEWS || process.env.VIEWS.split(',').includes(v[0]));
const df = () => Number(execSync("df -m / | tail -1 | awk '{print $4}'", { encoding: 'utf8' }).trim());
let k = 0;
for (const leg of legs) {
  const [label, d] = leg.split('='); k++;
  const server = await serveDist({ dir: d });
  const b = await launch({ width: 1280, height: 720 });
  const page = b.page;
  await page.goto(`${server.url}?mode=capture&tier=rough&scene=blockout`);
  await page.evaluate(() => window.__DTE__.ready);
  await page.evaluate(() => { window.__DTE__.setFormat(1280, 720); return window.__DTE__.setTier('rough'); });
  // PRE=still: a lit still is drawn first (as a judge's page that has made its stills), then rough again
  if (process.env.PRE === 'still') { await page.evaluate(async () => { await window.__DTE__.still('gallery.test'); await window.__DTE__.setTier('rough'); }); }
  if (process.env.PRE === 'look') { await page.evaluate(async () => { await window.__DTE__.setTier('film'); await window.__DTE__.still('gallery.look'); await window.__DTE__.setTier('rough'); }); }
  for (const [name, cam] of V) {
    const t = await page.evaluate(async ([c, n]) => {
      window.__DTE__.setCamera(...c); let r = await window.__DTE__.draw(); r = await window.__DTE__.draw();
      const o = []; for (let i = 0; i < n; i++) { const a = performance.now(); r = await window.__DTE__.draw(); o.push(performance.now() - a); }
      const s = [...o].sort((x, y) => x - y);
      return { median: +s[Math.floor(n / 2)].toFixed(1), least: +s[0].toFixed(1), greatest: +s[n - 1].toFixed(1), draws: n, drawCalls: r.drawCalls, triangles: r.triangles ?? r.trianglesASample ?? null, sha: String(r.sha256 ?? '').slice(0, 12) };
    }, [cam, N]);
    const row = { leg: k, label, pre: process.env.PRE || 'none', code: String(server.code).slice(0, 12), view: name, ...t, free: df() };
    appendFileSync(`${dir}/abtime.jsonl`, JSON.stringify(row) + '\n'); console.log('TIME', JSON.stringify(row));
  }
  await b.browser.close(); await server.close();
  for (let i = 0; i < 40 && chrom() !== '0'; i++) await new Promise((r) => setTimeout(r, 250));
}
console.log('ABTIME_DONE', dir);
