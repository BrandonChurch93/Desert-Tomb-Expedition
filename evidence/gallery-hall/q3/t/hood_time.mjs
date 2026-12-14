// hood_time.mjs <outdir>: ONE capture page of dist/ as built (rough, blockout, 1280x720). Frame time of trial 2 (the hood over
// the Key Room doorway) against trial 1 in ONE page: the near end wall's own vertices that stand 0.075 m proud (local z = +0.075)
// are set back to z = 0 (= trial 1's flush panel; the hood's two undersides collapse to nothing), then put forward again:
// flush / hood / flush / hood / flush, 15 draws each, at the walking views and the judge's back view. The capture tool only
// moves the DRAWN wall's vertices in the page; no file, no game state. ONE browser job at a time. No pictures.
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { launch } from '../../../../tools/lib/browser.mjs';
import { serveDist } from './serve_shm.mjs';   // option C: the site is served from memory
import { writePng } from '../../../../tools/lib/session.mjs';
let n = '0'; try { n = execSync('pgrep -fc "[c]hrom"', { encoding: 'utf8' }).trim(); } catch (e) { n = String(e.stdout ?? '0').trim() || '0'; }
if (n !== '0') { console.log('REFUSED: a Chromium is running (pgrep -fc chrom =', n, ')'); process.exit(2); }
const [dir] = process.argv.slice(2);
mkdirSync(dir, { recursive: true });
const server = await serveDist();
const b = await launch({ width: 1280, height: 720 });
const page = b.page;
await page.addInitScript(() => {
  window.__scenes = [];
  window.__THREE_DEVTOOLS__ = new EventTarget();
  window.__THREE_DEVTOOLS__.addEventListener('observe', (e) => { if (e.detail && e.detail.isScene) window.__scenes.push(e.detail); });
});
await page.goto(`${server.url}?mode=capture&tier=rough&scene=blockout`);
await page.evaluate(() => window.__DTE__.ready);
await page.evaluate(() => window.__DTE__.setFormat(1280, 720));
await page.evaluate(() => window.__DTE__.setTier('rough'));
const pixels = async () => {
  const chunk = 6 * 1024 * 1024; let from = 0; const parts = []; let length = Infinity, w = 0, h = 0;
  while (from < length) { const r = await page.evaluate(([f, c]) => window.__DTE__.pixels(f, c), [from, chunk]); length = r.length; w = r.width; h = r.height; parts.push(Buffer.from(r.base64, 'base64')); from = r.to; }
  return { width: w, height: h, data: Buffer.concat(parts) };
};

const rec = (o) => appendFileSync(`${dir}/hood-time.jsonl`, JSON.stringify(o) + '\n');
await page.evaluate(() => { window.__DTE__.setCamera([0, -1.85, -78.0], [0, -1.6, -70.3], 43); return window.__DTE__.draw(); });
const found = await page.evaluate(() => {
  let w = null; for (const s of window.__scenes) s.traverse((o) => { if (o.name === 'arch_end_wall_south') w = o; });
  if (!w) return null;
  const p = w.geometry.attributes.position; window.__hoodZ = Float32Array.from({ length: p.count }, (_, i) => p.getZ(i)); window.__wall = w;
  let proud = 0; for (let i = 0; i < p.count; i++) if (Math.abs(p.getZ(i) - 0.075) < 1e-4) proud++;
  return { type: w.type, vertices: p.count, proud, triangles: (w.geometry.index ? w.geometry.index.count : p.count) / 3 };
});
console.log('WALL', JSON.stringify(found));
if (!found || !found.proud) { console.log('NO HOOD VERTICES FOUND'); await b.browser.close(); await server.close(); process.exit(3); }
const timed = (cam, flush) => page.evaluate(async ([c, f]) => {
  const p = window.__wall.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, f && Math.abs(window.__hoodZ[i] - 0.075) < 1e-4 ? 0 : window.__hoodZ[i]);
  p.needsUpdate = true;
  window.__DTE__.setCamera(...c); let r = await window.__DTE__.draw(); const out = [];
  for (let i = 0; i < 15; i++) { const a = performance.now(); r = await window.__DTE__.draw(); out.push(performance.now() - a); }
  const srt = [...out].sort((x, y) => x - y);
  return { wall: f ? 'flush' : 'hood', median: srt[7], min: srt[0], max: srt[14], drawCalls: r.drawCalls, drawCallsASample: r.drawCallsASample, trianglesASample: r.trianglesASample };
}, [cam, flush]);
const WALK = [
  { name: 'walk-back-near', cam: [[0, -1.85, -78.0], [0, -1.6, -70.3], 43] },
  { name: 'walk-back-mid', cam: [[0.6, -1.85, -88.0], [-0.3, -1.7, -72.0], 43] },
  { name: 'gallery-back', cam: [[0, -1.85, -96.0], [0, -1.6, -72.0], 43] },
];
for (const v of WALK) {
  for (const flush of [true, false, true, false, true]) {
    const t = await timed(v.cam, flush);
    rec({ timing: v.name, ...t });
    console.log('TIME', v.name, t.wall, 'median', t.median.toFixed(1), 'min', t.min.toFixed(1), 'max', t.max.toFixed(1), 'calls', t.drawCalls, 'calls a sample', t.drawCallsASample, 'tris a sample', t.trianglesASample);
  }
}
await page.evaluate(() => { const p = window.__wall.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, window.__hoodZ[i]); p.needsUpdate = true; });
const bad = (b.consoleLines ?? []).filter((l) => /error|fail/i.test(String(l))).slice(0, 6).map((l) => String(l).slice(0, 200));
console.log('console lines of concern', bad.length, JSON.stringify(bad).slice(0, 600));
await b.browser.close(); await server.close();
console.log('HOODTIME_DONE', dir);
