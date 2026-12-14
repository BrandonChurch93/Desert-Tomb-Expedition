// lorder.mjs <dist>: READ ONLY, page only. What does the shell liner cost at near-door, and does WHEN it is drawn
// (its own renderOrder) change the cost or the picture? Same page, interleaved, DRAWS draws a leg.
import { execSync } from 'node:child_process';
import { launch } from '../../../../tools/lib/browser.mjs';
import { serveDist } from './serve_shm.mjs';
let n = '0'; try { n = execSync('pgrep -fc "[c]hrom"', { encoding: 'utf8' }).trim(); } catch (e) { n = String(e.stdout ?? '0').trim() || '0'; }
if (n !== '0') { console.log('REFUSED: a Chromium is running'); process.exit(2); }
const [d] = process.argv.slice(2);
const DRAWS = Number(process.env.DRAWS || 10);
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
await page.evaluate(async () => { window.__DTE__.setFormat(1280, 720); await window.__DTE__.setTier('rough'); await window.__DTE__.still('gallery.test'); });
const pixels = async () => {
  const chunk = 6 * 1024 * 1024; let from = 0; const parts = []; let length = Infinity;
  while (from < length) { const r = await page.evaluate(([f, c]) => window.__DTE__.pixels(f, c), [from, chunk]); length = r.length; parts.push(Buffer.from(r.base64, 'base64')); from += chunk; }
  return Buffer.concat(parts);
};

const found = await page.evaluate(() => {
  window.__liner = null;
  for (const s of window.__scenes) s.traverse((o) => { if (o.name === 'gallery_shell_liner') window.__liner = o; });
  window.__setOrder = (mode) => { const l = window.__liner; l.visible = mode !== 'hidden'; l.renderOrder = mode === 'last' ? 1000 : mode === 'first' ? -1000 : 0; };
  return !!window.__liner;
});
console.log('LORDER liner found', found);
const leg = async (cam, mode) => {
  const r = await page.evaluate(async ([c, mode, n]) => {
    window.__setOrder(mode);
    if (c) window.__DTE__.setCamera(...c);
    let r = await window.__DTE__.draw(); r = await window.__DTE__.draw(); const out = [];
    for (let i = 0; i < n; i++) { const a = performance.now(); r = await window.__DTE__.draw(); out.push(performance.now() - a); }
    const s = [...out].sort((x, y) => x - y);
    window.__setOrder('as-is');
    return { median: (s[Math.floor((n - 1) / 2)] + s[Math.ceil((n - 1) / 2)]) / 2, min: s[0], calls: r.drawCalls };
  }, [cam, mode, DRAWS]);
  return { ...r, data: await pixels() };
};
const diff = (a, o) => { let px = 0, mx = 0; if (!a.equals(o)) for (let i = 0; i < a.length; i += 4) { const dd = Math.max(Math.abs(a[i] - o[i]), Math.abs(a[i + 1] - o[i + 1]), Math.abs(a[i + 2] - o[i + 2])); if (dd) { px++; if (dd > mx) mx = dd; } } return `px ${px} max ${mx}`; };
const MODES = (process.env.MODES || 'hidden|as-is|last|first|hidden|last|as-is|first|hidden').split('|');
const VIEWS = [['near-door', [[0, -1.85, -78.0], [0, -1.6, -70.3], 43]], ['gallery-back', [[0, -1.85, -96.0], [0, -1.6, -72.0], 43]], ['key-inside', [[0.25, -1.85, -66.9], [-0.05, -2.35, -70.3], 55]], ['ceiling_crack', [[0, -1.85, -88.0], [0, 3.0, -84.0], 70]]];
for (const [nm, cam] of VIEWS.slice(0, Number(process.env.VIEWS || 4))) {
  const sums = {}; let asIs = null;
  for (const mode of MODES) {
    const r = await leg(cam, mode); if (mode === 'as-is' && !asIs) asIs = r.data;
    (sums[mode] ??= []).push(r.median);
    console.log('LORDER', nm, mode, 'median', r.median.toFixed(1), 'min', r.min.toFixed(1), 'calls', r.calls, asIs && mode !== 'hidden' ? 'vs as-is: ' + diff(asIs, r.data) : '');
  }
  console.log('LORDER_SUM', nm, Object.entries(sums).map(([k, v]) => `${k} ${(v.reduce((x, y) => x + y, 0) / v.length).toFixed(1)}`).join(' | '));
}
await b.browser.close(); await server.close();
console.log('LORDER_DONE');
