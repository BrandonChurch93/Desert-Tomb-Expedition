// hide.mjs <dist>: READ ONLY exploration. Near-door view, fires lit. For each named set (env SETS 'label=regex|...'),
// hides the matching objects, counts the pixels that change against the unhidden picture, and times DRAWS draws,
// with an unhidden timing before each set. Nothing is written to the site; no picture is kept.
import { execSync } from 'node:child_process';
import { launch } from '../../../../tools/lib/browser.mjs';
import { serveDist } from './serve_shm.mjs';
let n = '0'; try { n = execSync('pgrep -fc "[c]hrom"', { encoding: 'utf8' }).trim(); } catch (e) { n = String(e.stdout ?? '0').trim() || '0'; }
if (n !== '0') { console.log('REFUSED: a Chromium is running'); process.exit(2); }
const [d] = process.argv.slice(2);
const SETS = (process.env.SETS || '').split('|').filter(Boolean).map((x) => ({ label: x.slice(0, x.indexOf('=')), re: x.slice(x.indexOf('=') + 1) }));
const N = Number(process.env.DRAWS || 10);
const VIEW = process.env.VIEW || 'near';
const server = await serveDist({ dir: d });
const b = await launch({ width: 1280, height: 720 });
const page = b.page;
await page.addInitScript(() => {
  window.__scenes = [];
  window.__THREE_DEVTOOLS__ = new EventTarget();
  window.__THREE_DEVTOOLS__.addEventListener('observe', (e) => { if (e.detail && e.detail.isScene) window.__scenes.push(e.detail); });
});
await page.goto(`${server.url}?mode=capture&tier=rough&scene=blockout`);
await page.evaluate(() => window.__DTE__.ready);
await page.evaluate(async () => { window.__DTE__.setFormat(1280, 720); await window.__DTE__.setTier('rough'); await window.__DTE__.still('gallery.test'); await window.__DTE__.setTier('rough'); });
if (VIEW === 'near') await page.evaluate(async () => { window.__DTE__.setCamera([0, -1.85, -78.0], [0, -1.6, -70.3], 43); await window.__DTE__.draw(); });
else await page.evaluate(async () => { await window.__DTE__.still('gallery.look'); });
const pixels = async () => {
  const chunk = 6 * 1024 * 1024; let from = 0; const parts = []; let length = Infinity;
  while (from < length) { const r = await page.evaluate(([f, c]) => window.__DTE__.pixels(f, c), [from, chunk]); length = r.length; parts.push(Buffer.from(r.base64, 'base64')); from = r.to; }
  return Buffer.concat(parts);
};
const time = (n) => page.evaluate(async (n) => { let r = await window.__DTE__.draw(); const o = []; for (let i = 0; i < n; i++) { const a = performance.now(); r = await window.__DTE__.draw(); o.push(performance.now() - a); } o.sort((x, y) => x - y); return { median: +o[Math.floor(o.length / 2)].toFixed(1), least: +o[0].toFixed(1), drawCalls: r.drawCalls }; }, n);
const setHidden = (re, hide) => page.evaluate(([re, hide]) => {
  const rx = new RegExp(re); let c = 0;
  for (const s of window.__scenes) s.traverse((o) => { if (o.name && rx.test(o.name)) { if (hide) { if (o.visible) { o.userData.__hid = true; o.visible = false; c++; } } else if (o.userData.__hid) { o.visible = true; delete o.userData.__hid; c++; } } });
  return c;
}, [re, hide]);
const diff = (a, c) => { let px = 0, mx = 0; const ch = a.length / (1280 * 720); for (let i = 0; i < a.length; i += ch) { let m = 0; for (let k = 0; k < 3; k++) { const v = Math.abs(a[i + k] - c[i + k]); if (v > m) m = v; } if (m > 0) px++; if (m > mx) mx = m; } return { px, mx }; };
await time(3);
const ref = await pixels(); const ref2 = await pixels();
console.log('HIDE view', VIEW, 'code', String(server.code).slice(0, 12), 'noise between two unhidden pictures', JSON.stringify(diff(ref, ref2)));
for (const s of SETS) {
  const base = await time(N);
  const c = await setHidden(s.re, true);
  await page.evaluate(() => window.__DTE__.draw());
  const pic = await pixels(); const t = await time(N);
  await setHidden(s.re, false); await page.evaluate(() => window.__DTE__.draw());
  console.log('HIDE', s.label.padEnd(14), 'objects', String(c).padStart(3), 'px changed', String(diff(ref, pic).px).padStart(7), 'max', String(diff(ref, pic).mx).padStart(3), 'shown', base.median, 'hidden', t.median, 'gain ms', (base.median - t.median).toFixed(1), 'calls', base.drawCalls, '->', t.drawCalls);
}
await b.browser.close(); await server.close();
console.log('HIDE_DONE');
