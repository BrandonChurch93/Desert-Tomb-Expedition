// soot.mjs <outdir> <dist> <variants ;-separated name:r,g,b,cover,blotch,edge> [views=test,look,back] [tier=rough]: READ ONLY probe of the
// ceiling soot: one page of one build, the soot's uniforms set in the page only (nothing of the project is touched).
import { mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { launch } from '../../../../tools/lib/browser.mjs';
import { writePng } from '../../../../tools/lib/session.mjs';
import { serveDist } from './serve_shm.mjs';
let n = '0'; try { n = execSync('pgrep -fc "[c]hrom"', { encoding: 'utf8' }).trim(); } catch (e) { n = String(e.stdout ?? '0').trim() || '0'; }
if (n !== '0') { console.log('REFUSED: a Chromium is running'); process.exit(2); }
const [dir, d, variants, views = 'test,look,back', tier = 'rough'] = process.argv.slice(2);
mkdirSync(dir, { recursive: true });
const server = await serveDist({ dir: d });
const b = await launch({ width: 1280, height: 720 });
const page = b.page;
const errs = []; page.on('console', (m) => { if (/error|ERROR/.test(m.text())) errs.push(m.text().slice(0, 300)); });
await page.addInitScript(() => {
  window.__scenes = [];
  window.__THREE_DEVTOOLS__ = new EventTarget();
  window.__THREE_DEVTOOLS__.addEventListener('observe', (e) => { if (e.detail && e.detail.isScene) window.__scenes.push(e.detail); });
});
await page.goto(`${server.url}?mode=capture&tier=rough&scene=blockout`);
await page.evaluate(() => window.__DTE__.ready);
await page.evaluate((t) => { window.__DTE__.setFormat(1280, 720); return window.__DTE__.setTier(t); }, tier);
const pixels = async () => {
  const chunk = 6 * 1024 * 1024; let from = 0; const parts = []; let length = Infinity, w = 0, h = 0;
  while (from < length) { const r = await page.evaluate(([f, c]) => window.__DTE__.pixels(f, c), [from, chunk]); length = r.length; w = r.width; h = r.height; parts.push(Buffer.from(r.base64, 'base64')); from = r.to; }
  return { width: w, height: h, data: Buffer.concat(parts) };
};
for (const v of variants.split(';')) {
  const [name, nums] = v.split(':'); const q = nums.split(',').map(Number);
  const info = await page.evaluate((q) => {
    let scene = null; for (const s of window.__scenes) if (s.getObjectByName('desert-tomb-blockout')) scene = s;
    const found = []; const u = window.__gallerySoot; u.uSoot.value.set(q[0], q[1], q[2], q[3]); u.uSootShape.value.x = q[4]; u.uSootShape.value.y = q[5]; found.push('set');
    return found;
  }, q);
  for (const view of views.split(',')) {
    if (view === 'back') { await page.evaluate(() => { window.__DTE__.setCamera([0, -1.85, -96.0], [0, -1.6, -72.0], 43); return window.__DTE__.draw(); }); }
    else if (view === 'fwd') { await page.evaluate(() => { window.__DTE__.setCamera([0, -1.85, -73.0], [0, -1.6, -92.0], 43); return window.__DTE__.draw(); }); }
    else await page.evaluate((s) => window.__DTE__.still(s), view === 'test' ? 'gallery.test' : 'gallery.look');
    const png = writePng(`${dir}/${name}-${view}.png`, await pixels());
    console.log('SOOT', name, view, String(png.pixelsSha256).slice(0, 12), JSON.stringify(info));
  }
}
console.log('CONSOLE', JSON.stringify(errs.slice(0,4)).slice(0,900)); await b.browser.close(); await server.close();
console.log('SOOT_DONE');
