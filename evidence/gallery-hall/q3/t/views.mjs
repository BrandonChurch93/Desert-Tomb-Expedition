// views.mjs <outdir> [which=all]: ONE capture page of dist/ as built (rough, blockout), 1280x720, the judge's views in the
// judge's words, plus walking views at the player's height. Unmarked PNGs, one JSON line a view (pixel hash, draw ms).
// ONE browser job at a time: refuses to start when a Chromium is already running.
import { appendFileSync, mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { openSession, writePng } from './session_shm.mjs';   // option C: the site is served from memory
let n = '0'; try { n = execSync('pgrep -fc "[c]hrom"', { encoding: 'utf8' }).trim(); } catch (e) { n = String(e.stdout ?? '0').trim() || '0'; }
if (n !== '0') { console.log('REFUSED: a Chromium is running (pgrep -fc chrom =', n, ')'); process.exit(2); }
const [dir, which = 'all'] = process.argv.slice(2);
mkdirSync(dir, { recursive: true });
const V = [
  { name: 'gallery-back-rough', tier: 'rough', cam: [[0, -1.85, -96.0], [0, -1.6, -72.0], 43] },
  { name: 'gallery-fwd-rough', tier: 'rough', cam: [[0, -1.85, -73.0], [0, -1.6, -92.0], 43] },
  { name: 'walk-back-near-rough', tier: 'rough', cam: [[0, -1.85, -78.0], [0, -1.6, -70.3], 43] },
  { name: 'walk-door-close-rough', tier: 'rough', cam: [[0.5, -1.85, -73.0], [-0.6, -1.9, -70.3], 43] },
  { name: 'walk-back-mid-rough', tier: 'rough', cam: [[0.6, -1.85, -88.0], [-0.3, -1.7, -72.0], 43] },
  { name: 'gallery-s08-rough', tier: 'rough', still: 'gallery.test' },
  { name: 'gallery-s08-film', tier: 'film', still: 'gallery.test' },
  { name: 'gallery-look-film', tier: 'film', still: 'gallery.look' },
];
const pick = which === 'all' ? V : V.filter((v) => which.split(',').includes(v.name));
const s = await openSession({ tier: 'rough', scene: 'blockout', width: 1280, height: 720, quiet: true });
for (const v of pick) {
  await s.call('setTier', v.tier);
  const t0 = Date.now(); let r;
  if (v.still) r = await s.call('still', v.still);
  else { await s.call('setCamera', ...v.cam); r = await s.call('draw'); }   // the judge's words: setTier, setCamera, draw on the fresh page (no still before)
  const ms = Date.now() - t0;
  const png = writePng(`${dir}/${v.name}.png`, await s.pixels());
  let frameMs = null, frameMin = null, rooms = null;
  if (v.cam) {   // frame time: fifteen more draws of the same view, timed in the page; the median and the least
    const t = await s.page.evaluate(async () => { const out = []; for (let i = 0; i < 15; i++) { const a = performance.now(); await window.__DTE__.draw(); out.push(performance.now() - a); } return out; });
    const srt = [...t].sort((x, y) => x - y); frameMs = srt[7]; frameMin = srt[0];
    rooms = await s.call('roomVisibility');
  }
  appendFileSync(`${dir}/records.jsonl`, JSON.stringify({ view: v.name, tier: v.tier, ms, frameMs, frameMin, drawCalls: r?.drawCalls, triangles: r?.triangles, result: r, rooms, pixelsSha256: png.pixelsSha256 }) + '\n');
  console.log(v.name, String(png.pixelsSha256).slice(0, 12), ms, 'ms', 'frame median', frameMs === null ? '-' : frameMs.toFixed(1), 'least', frameMin === null ? '-' : frameMin.toFixed(1), 'calls', r?.drawCalls, 'triangles', r?.triangles);
}
const bad = (s.consoleLines ?? []).filter((l) => /error|fail/i.test(String(l))).slice(0, 6).map((l) => String(l).slice(0, 200));
console.log('console lines of concern', bad.length, JSON.stringify(bad).slice(0, 600));
await s.close();
console.log('VIEWS_DONE', dir);
