// walk.mjs <outdir> <label=dist[?query]> ...: a walk through the Key Room doorway, fires lit, carried torch on.
// Per build one fresh page; per step an unmarked PNG + lamp names if the build reports them. No timing.
import { appendFileSync, mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { launch } from '../../../../tools/lib/browser.mjs';
import { writePng } from '../../../../tools/lib/session.mjs';
import { serveDist } from './serve_shm.mjs';
const chrom = () => { try { return execSync('pgrep -fc "[c]hrom"', { encoding: 'utf8' }).trim(); } catch (e) { return String(e.stdout ?? '0').trim() || '0'; } };
if (chrom() !== '0') { console.log('REFUSED: a Chromium is running'); process.exit(2); }
const [dir, ...legs] = process.argv.slice(2);
mkdirSync(dir, { recursive: true });
const STEP = Number(process.env.STEP || 0.5);
const steps = [];
// into the Key Room (hall -> doorway at z -70.2 -> Key Room), then the return walk back into the hall
for (let z = -77; z <= -68.5 + 1e-6; z += STEP) steps.push({ name: `in_${(-z).toFixed(2)}`, cam: [[0, -1.85, z], [0, -1.6, z + 7.7], 43] });
for (let z = -68.5; z >= -77 - 1e-6; z -= STEP) steps.push({ name: `out_${(-z).toFixed(2)}`, cam: [[0, -1.85, z], [0, -1.6, z - 7.7], 43] });
// around the place where the wall's list changes (0.3 m before its front), both ways, and oblique looks at the doorway
for (let z = -71.2; z <= -70.3 + 1e-6; z += 0.1) { steps.push({ name: `tin_${(-z).toFixed(2)}`, cam: [[0, -1.85, z], [0, -1.6, z + 7.7], 43] }); steps.push({ name: `tout_${(-z).toFixed(2)}`, cam: [[0, -1.85, z], [0, -1.6, z - 7.7], 43] }); }
steps.push({ name: 'obl_left', cam: [[-3.5, -1.85, -71.5], [0.5, -2.5, -70.2], 43] });
steps.push({ name: 'obl_right', cam: [[3.0, -1.85, -73.0], [-0.5, -2.5, -70.2], 43] });
steps.push({ name: 'graze_wall', cam: [[-4.3, -1.85, -70.9], [4.0, -1.5, -70.4], 43] });
steps.push({ name: 'jamb_close', cam: [[-0.3, -1.85, -71.0], [0.5, -2.2, -70.2], 43] });
if (process.env.HALL === '1') {
  // the length of the hall instead: north (toward the Burial door) and back south, through every air card
  steps.length = 0;
  for (let z = -72.0; z >= -92.0 - 1e-6; z -= STEP) steps.push({ name: `north_${(-z).toFixed(2)}`, cam: [[0, -1.85, z], [0, -1.6, z - 7.7], 43] });
  for (let z = -92.0; z <= -72.0 + 1e-6; z += STEP) steps.push({ name: `south_${(-z).toFixed(2)}`, cam: [[0.6, -1.85, z], [0, -1.6, z + 7.7], 43] });
}
for (const leg of legs) {
  const [label, rest] = leg.split('=', 2).length === 2 ? [leg.slice(0, leg.indexOf('=')), leg.slice(leg.indexOf('=') + 1)] : [leg, leg];
  const [d, query] = rest.split('?');
  const server = await serveDist({ dir: d });
  const b = await launch({ width: 1280, height: 720 });
  const page = b.page;
  await page.goto(`${server.url}?mode=capture&tier=rough&scene=blockout${query ? '&' + query : ''}`);
  await page.evaluate(() => window.__DTE__.ready);
  await page.evaluate(() => { window.__DTE__.setFormat(1280, 720); return window.__DTE__.setTier('rough'); });
  await page.evaluate(async () => { await window.__DTE__.still('gallery.test'); });
  await page.evaluate(() => window.__DTE__.setTier('rough'));
  const pixels = async () => {
    const chunk = 6 * 1024 * 1024; let from = 0; const parts = []; let length = Infinity, w = 0, h = 0;
    while (from < length) { const r = await page.evaluate(([f, c]) => window.__DTE__.pixels(f, c), [from, chunk]); length = r.length; w = r.width; h = r.height; parts.push(Buffer.from(r.base64, 'base64')); from = r.to; }
    return { width: w, height: h, data: Buffer.concat(parts) };
  };
  for (const s of steps) {
    const r = await page.evaluate(async (c) => { window.__DTE__.setCamera(...c); const r = await window.__DTE__.draw(); return { drawCalls: r.drawCalls }; }, s.cam);
    const png = writePng(`${dir}/${s.name}@${label}.png`, await pixels());
    const lamps = await page.evaluate(() => (window.__GLAMP_NAMES ? window.__GLAMP_NAMES() : null));
    const row = { label, step: s.name, drawCalls: r.drawCalls, sha: String(png.pixelsSha256).slice(0, 12), full: lamps ? lamps.full.join(',') : null, noFixedGlint: lamps ? lamps.noFixedGlint.join(',') : null };
    appendFileSync(`${dir}/walk.jsonl`, JSON.stringify(row) + '\n'); console.log('WALK', JSON.stringify(row).slice(0, 200));
  }
  await b.browser.close(); await server.close();
  for (let i = 0; i < 40 && chrom() !== '0'; i++) await new Promise((r) => setTimeout(r, 250));
}
console.log('WALK_DONE', dir);
