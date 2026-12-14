// order.mjs <dist>: READ ONLY, page only. Does drawing the hall's own shell FIRST (renderOrder below 0 on its own meshes)
// change the frame time or the picture? Same page, A/B/A/B, DRAWS draws a leg, near-door and gallery.look.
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
const names = await page.evaluate(() => {
  window.__arch = []; const out = [];
  for (const s of window.__scenes) s.traverse((o) => { if (o.isMesh && /^arch_/.test(o.name)) { const m = Array.isArray(o.material) ? o.material[0] : o.material; window.__arch.push(o); out.push(`${o.name}:${m.transparent ? 'transparent' : 'opaque'}:order${o.renderOrder}:mat${m.id}`); } });
  window.__setOrder = (mode) => { for (const o of window.__arch) { const m = Array.isArray(o.material) ? o.material[0] : o.material; const shell = /^arch_(end_wall_south|wall_side|floor|ceiling|beam|end_wall)$/.test(o.name); o.renderOrder = mode === 'wall' ? (o.name === 'arch_end_wall_south' ? -10 : 0) : mode === 'shell' ? (shell && !m.transparent ? -10 : 0) : 0; } };
  return out;
});
console.log('ORDER hall meshes', names.join(' '));
const leg = async (cam, mode) => {
  const r = await page.evaluate(async ([c, mode, n]) => {
    window.__setOrder(mode);
    if (c) window.__DTE__.setCamera(...c); else await window.__DTE__.still('gallery.look');
    let r = await window.__DTE__.draw(); const out = [];
    for (let i = 0; i < n; i++) { const a = performance.now(); r = await window.__DTE__.draw(); out.push(performance.now() - a); }
    const s = [...out].sort((x, y) => x - y);
    return { median: (s[Math.floor((n - 1) / 2)] + s[Math.ceil((n - 1) / 2)]) / 2, min: s[0], calls: r.drawCalls };
  }, [cam, mode, DRAWS]);
  return { ...r, data: await pixels() };
};
const diff = (a, o) => { let px = 0, mx = 0; if (!a.equals(o)) for (let i = 0; i < a.length; i += 4) { const dd = Math.max(Math.abs(a[i] - o[i]), Math.abs(a[i + 1] - o[i + 1]), Math.abs(a[i + 2] - o[i + 2])); if (dd) { px++; if (dd > mx) mx = dd; } } return `px ${px} max ${mx}`; };
for (const [nm, cam] of [['near-door', [[0, -1.85, -78.0], [0, -1.6, -70.3], 43]], ['gallery.look', null], ['gallery-back', [[0, -1.85, -96.0], [0, -1.6, -72.0], 43]]]) {
  let first = null;
  for (const mode of ['as-is', 'wall', 'shell', 'as-is', 'shell', 'wall', 'as-is']) {
    const r = await leg(cam, mode); if (!first) first = r.data;
    console.log('ORDER', nm, mode, 'median', r.median.toFixed(1), 'min', r.min.toFixed(1), 'calls', r.calls, 'vs first as-is:', diff(first, r.data));
  }
}
await b.browser.close(); await server.close();
console.log('ORDER_DONE');
