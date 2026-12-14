// stable7.mjs: READ ONLY. Fresh pages of one build (env LEGS='label=dist@file.glb:ms+file2.glb:ms|...'), the hall's stone files held back as given.
// On each page: rough stills gallery.test and gallery.look, the near-door, gallery-fwd and gallery-back cameras under each, then the two film stills.
// Reports the px that differ from the first page. Unmarked, no pictures kept.
import { execSync } from 'node:child_process';
import { launch } from '../../../../tools/lib/browser.mjs';
import { serveDist } from './serve_shm.mjs';
let n = '0'; try { n = execSync('pgrep -fc "[c]hrom"', { encoding: 'utf8' }).trim(); } catch (e) { n = String(e.stdout ?? '0').trim() || '0'; }
if (n !== '0') { console.log('REFUSED: a Chromium is running'); process.exit(2); }
const LEGS = process.env.LEGS.split('|').map((x) => { const [label, rest] = x.split('='); const [dist, d] = rest.split('@'); return { label, dist, delays: (d || '').split('+').filter(Boolean).map((s) => s.split(':')) }; });
const T = () => new Date().toLocaleTimeString('en-GB', { timeZone: 'America/Boise' });
const CAMS = [['near', [[0, -1.85, -78.0], [0, -1.6, -70.3], 43]], ['fwd', [[0, -1.85, -73.0], [0, -1.6, -92.0], 43]], ['back', [[0, -1.85, -96.0], [0, -1.6, -72.0], 43]]];
const first = {};
const diff = (a, o) => { let px = 0, mx = 0; const at = []; if (!a.equals(o)) for (let i = 0; i < a.length; i += 4) { const dd = Math.max(Math.abs(a[i] - o[i]), Math.abs(a[i + 1] - o[i + 1]), Math.abs(a[i + 2] - o[i + 2])); if (dd) { px++; if (dd > mx) mx = dd; if (at.length < 6) at.push(`${(i / 4) % 1280},${Math.floor(i / 4 / 1280)}`); } } return `px ${px} max ${mx}${at.length ? ' at ' + at.join(' ') : ''}`; };
let k = 0; let worst = 0;
for (const leg of LEGS) {
  k++;
  const server = await serveDist({ dir: leg.dist });
  const b = await launch({ width: 1280, height: 720 });
  const page = b.page;
  for (const [file, ms] of leg.delays) await page.route(`**/${file}`, async (route) => { await new Promise((r) => setTimeout(r, Number(ms))); await route.continue(); });
  console.log('PAGE', k, leg.label, leg.dist, 'held back', JSON.stringify(leg.delays), T());
  await page.goto(`${server.url}?mode=capture&tier=rough&scene=blockout`);
  await page.evaluate(() => window.__DTE__.ready);
  await page.evaluate(() => { window.__DTE__.setFormat(1280, 720); });
  const pixels = async () => {
    const chunk = 6 * 1024 * 1024; let from = 0; const parts = []; let length = Infinity;
    while (from < length) { const r = await page.evaluate(([f, c]) => window.__DTE__.pixels(f, c), [from, chunk]); length = r.length; parts.push(Buffer.from(r.base64, 'base64')); from += chunk; }
    return Buffer.concat(parts);
  };
  const note = async (name) => { const d = await pixels(); if (!first[name]) { first[name] = d; console.log('  ', name, 'reference'); } else { const s = diff(d, first[name]); if (!s.startsWith('px 0')) worst++; console.log('  ', name, s); } };
  for (const [tier, views] of [['rough', ['gallery.test', 'gallery.look']], ['film', ['gallery.look', 'gallery.test']]]) {
    await page.evaluate(async (t) => { await window.__DTE__.setTier(t); }, tier);
    for (const v of views) {
      await page.evaluate(async (v) => { await window.__DTE__.still(v); }, v);
      await note(`${tier}:${v}`);
      if (tier === 'rough') for (const [nm, cam] of CAMS) { await page.evaluate(async (c) => { window.__DTE__.setCamera(...c); await window.__DTE__.draw(); await window.__DTE__.draw(); }, cam); await note(`${tier}:${v}:${nm}`); }
    }
  }
  await b.browser.close(); await server.close();
}
console.log('STABLE_DONE views that differ from the first page:', worst, T());
