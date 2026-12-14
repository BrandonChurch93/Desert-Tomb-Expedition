// couple.mjs <outdir> <label=dist> <variants,comma>: READ ONLY probe. Rough still gallery.test of one build with the sand heap
// changed in the page only (nothing of the project is touched): full | nomound (draw range 0) | dimem (emissive colour x0.12) | noem (emissive 0)
import { mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { launch } from '../../../../tools/lib/browser.mjs';
import { writePng } from '../../../../tools/lib/session.mjs';
import { serveDist } from './serve_shm.mjs';
let n = '0'; try { n = execSync('pgrep -fc "[c]hrom"', { encoding: 'utf8' }).trim(); } catch (e) { n = String(e.stdout ?? '0').trim() || '0'; }
if (n !== '0') { console.log('REFUSED: a Chromium is running'); process.exit(2); }
const [dir, leg, variants = 'full'] = process.argv.slice(2);
const [label, d] = leg.split('=');
mkdirSync(dir, { recursive: true });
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
await page.evaluate(() => { window.__DTE__.setFormat(1280, 720); return window.__DTE__.setTier('rough'); });
const pixels = async () => {
  const chunk = 6 * 1024 * 1024; let from = 0; const parts = []; let length = Infinity, w = 0, h = 0;
  while (from < length) { const r = await page.evaluate(([f, c]) => window.__DTE__.pixels(f, c), [from, chunk]); length = r.length; w = r.width; h = r.height; parts.push(Buffer.from(r.base64, 'base64')); from = r.to; }
  return { width: w, height: h, data: Buffer.concat(parts) };
};
for (const v of variants.split(',')) {
  const info = await page.evaluate((v) => {
    let scene = null; for (const s of window.__scenes) if (s.getObjectByName('desert-tomb-blockout')) scene = s;
    const m = scene.getObjectByName('gallery_sand_mound'); const mat = m.material;
    if (!m.userData.q3) m.userData.q3 = { count: m.geometry.drawRange.count, em: mat.emissive.clone() };
    m.geometry.setDrawRange(0, m.userData.q3.count); mat.emissive.copy(m.userData.q3.em);
    if (v === 'nomound') m.geometry.setDrawRange(0, 0);
    if (v === 'dimem') mat.emissive.multiplyScalar(0.12);
    if (v === 'noem') mat.emissive.setScalar(0);
    return { transparent: mat.transparent, side: mat.side, depthWrite: mat.depthWrite, em: mat.emissive.toArray(), castShadow: m.castShadow, receiveShadow: m.receiveShadow, renderOrder: m.renderOrder };
  }, v);
  const r = await page.evaluate(() => window.__DTE__.still('gallery.test'));
  const png = writePng(`${dir}/${label}-${v}.png`, await pixels());
  console.log('COUPLE', label, v, String(png.pixelsSha256).slice(0, 12), 'calls', r?.drawCalls, JSON.stringify(info));
}
await b.browser.close(); await server.close();
console.log('COUPLE_DONE', label);
