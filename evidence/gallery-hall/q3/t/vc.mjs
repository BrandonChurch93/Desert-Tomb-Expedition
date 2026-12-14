// vc.mjs <dist>: READ ONLY, page-only switch. Near-door, fires lit: 30 draws with the end wall's vertex shade on / off / on / off / on (same page, same triangles).
import { execSync } from 'node:child_process';
import { launch } from '../../../../tools/lib/browser.mjs';
import { serveDist } from './serve_shm.mjs';
let n = '0'; try { n = execSync('pgrep -fc "[c]hrom"', { encoding: 'utf8' }).trim(); } catch (e) { n = String(e.stdout ?? '0').trim() || '0'; }
if (n !== '0') { console.log('REFUSED: a Chromium is running'); process.exit(2); }
const server = await serveDist({ dir: process.argv[2] });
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
await page.evaluate(async (c) => { window.__DTE__.setCamera(...c); await window.__DTE__.draw(); }, [[0, -1.85, -78.0], [0, -1.6, -70.3], 43]);
const set = (mode) => page.evaluate((mode) => { let m = null; for (const s of window.__scenes) s.traverse((o) => { if (o.name === 'arch_end_wall_south') m = o; });
  if (!m) return 'no mesh';
  if (mode === 'on' || mode === 'off') { m.material.vertexColors = mode === 'on'; m.material.needsUpdate = true; m.geometry.setDrawRange(0, Infinity); }
  if (mode === 'few') { m.material.vertexColors = true; m.material.needsUpdate = true; m.geometry.setDrawRange(0, 300); }   // only 100 triangles of the wall drawn: what the triangles themselves cost
  return m.material.name + ' vertexColors ' + m.material.vertexColors + ' index ' + m.geometry.index.count; }, mode);
const time = (n) => page.evaluate(async (n) => { let r = await window.__DTE__.draw(); r = await window.__DTE__.draw(); const o = []; for (let i = 0; i < n; i++) { const a = performance.now(); r = await window.__DTE__.draw(); o.push(performance.now() - a); } o.sort((x, y) => x - y); return { median: +o[n >> 1].toFixed(1), least: +o[0].toFixed(1), calls: r.drawCalls, tris: r.triangles ?? null }; }, n);
for (const mode of (process.env.SEQ || 'on|off|on|off|on').split('|')) { const what = await set(mode); console.log('VC', mode, JSON.stringify(await time(30)), what); }
await b.browser.close(); await server.close(); console.log('VC_DONE');
