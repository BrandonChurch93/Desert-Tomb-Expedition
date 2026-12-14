// w1.mjs <outdir> <dist>: one fresh capture page per MODE (env MODES, '|' separated ?glamp= specs; 'none' = as head).
// Per mode: judge views (fires out), lit stills, near-door view lit; pictures (unmarked PNG) + timed draws (env DRAWS).
import { appendFileSync, mkdirSync, readFileSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { launch } from '../../../../tools/lib/browser.mjs';
import { writePng } from '../../../../tools/lib/session.mjs';
import { serveDist } from './serve_shm.mjs';
const chrom = () => { try { return execSync('pgrep -fc "[c]hrom"', { encoding: 'utf8' }).trim(); } catch (e) { return String(e.stdout ?? '0').trim() || '0'; } };
if (chrom() !== '0') { console.log('REFUSED: a Chromium is running'); process.exit(2); }
const [dir, d] = process.argv.slice(2);
// LEGS='label=dist|label=dist': each leg its own build (mode none); else MODES on the one <dist>
const LEGS = process.env.LEGS ? process.env.LEGS.split('|').map((x) => ({ mode: 'none', label: x.split('=')[0], dist: x.split('=')[1] })) : null;
const MODES = LEGS ? LEGS.map((l) => l.label) : (process.env.MODES || 'none').split('|');
const N = Number(process.env.DRAWS || 9);
const PICS = process.env.PICS !== '0';
const LITE = process.env.LITE === '1'; // skip fires-out and film pictures
mkdirSync(dir, { recursive: true });
const NEAR = [[0, -1.85, -78.0], [0, -1.6, -70.3], 43];
const FWD = [[0, -1.85, -73.0], [0, -1.6, -92.0], 43];
const BACK = [[0, -1.85, -96.0], [0, -1.6, -72.0], 43];
let k = 0;
const FIRST = new Map();
// w1t: REF=<w1.jsonl of an earlier run>, REFLEG=<its leg>, REFDIR, REFTAGS='2-trial,1-head': leg 1 of this run is the same build as that leg;
// where its pixels' sha256 equals the logged one, the picture already on disk is the before picture and no second copy is written.
const REF = new Map();
if (process.env.REF) {
  for (const line of readFileSync(process.env.REF, 'utf8').split('\n').filter(Boolean)) {
    const r = JSON.parse(line); if (String(r.leg) !== String(process.env.REFLEG) || !r.sha) continue;
    const name = r.view === 'look-rough-draw' ? 'look-rough' : r.view;
    const file = (process.env.REFTAGS || '').split(',').map((t) => `${process.env.REFDIR}/${name}@${t}.png`).find((f) => existsSync(f));
    if (file) REF.set(name, { sha: r.sha, file });
  }
  console.log('W1T reference pictures', REF.size);
}
for (const modeOrLabel of MODES) {
  k++; const tag = `${k}-${modeOrLabel.replace(/[^a-zA-Z0-9]+/g, '_')}`;
  const mode = LEGS ? 'none' : modeOrLabel;
  const server = await serveDist({ dir: LEGS ? LEGS[k - 1].dist : d });
  const b = await launch({ width: 1280, height: 720 });
  const page = b.page;
  await page.goto(`${server.url}?mode=capture&tier=rough&scene=blockout${mode === 'none' ? '' : '&' + (process.env.PARAM || 'glamp') + '=' + encodeURIComponent(mode)}`);
  await page.evaluate(() => window.__DTE__.ready);
  await page.evaluate(() => { window.__DTE__.setFormat(1280, 720); return window.__DTE__.setTier('rough'); });
  const pixels = async () => {
    const chunk = 6 * 1024 * 1024; let from = 0; const parts = []; let length = Infinity, w = 0, h = 0;
    while (from < length) { const r = await page.evaluate(([f, c]) => window.__DTE__.pixels(f, c), [from, chunk]); length = r.length; w = r.width; h = r.height; parts.push(Buffer.from(r.base64, 'base64')); from = r.to; }
    return { width: w, height: h, data: Buffer.concat(parts) };
  };
  // w1s: a later leg's picture is saved only if its pixels differ from the first leg's (mail 52 item 5); the log holds the numbers.
  const shot = async (name) => {
    const px = await pixels(); const raw = createHash('sha256').update(px.data).digest('hex');
    if (k === 1 && REF.has(name) && REF.get(name).sha === raw.slice(0, 12)) { FIRST.set(name, { raw, sha: raw.slice(0, 12) }); console.log('W1T leg 1 not saved: pixels identical (sha256 of the pixels) to the saved picture', REF.get(name).file, name, raw.slice(0, 12)); return raw.slice(0, 12); }
    if (FIRST.has(name) && FIRST.get(name).raw === raw) { console.log('W1S not saved (0 changed pixels against leg 1)', name, tag); return FIRST.get(name).sha; }
    const png = writePng(`${dir}/${name}@${tag}.png`, px); const sha = String(png.pixelsSha256).slice(0, 12);
    if (!FIRST.has(name)) FIRST.set(name, { raw, sha });
    return sha;
  };
  const cam = (c) => page.evaluate(async (c) => { window.__DTE__.setCamera(...c); const r = await window.__DTE__.draw(); return { drawCalls: r.drawCalls, triangles: r.triangles ?? r.trianglesASample ?? null }; }, c);
  const time = (n) => page.evaluate(async (n) => { let r = await window.__DTE__.draw(); r = await window.__DTE__.draw(); const o = []; for (let i = 0; i < n; i++) { const a = performance.now(); r = await window.__DTE__.draw(); o.push(performance.now() - a); } const s = [...o].sort((x, y) => x - y); return { median: +s[Math.floor(n / 2)].toFixed(1), least: +s[0].toFixed(1), greatest: +s[n - 1].toFixed(1), draws: n, drawCalls: r.drawCalls, triangles: r.triangles ?? r.trianglesASample ?? null }; }, n);
  const rec = (row) => { const full = { leg: k, mode: modeOrLabel, code: String(server.code).slice(0, 12), ...row }; appendFileSync(`${dir}/w1.jsonl`, JSON.stringify(full) + '\n'); console.log('W1', JSON.stringify(full)); };
  if (PICS && !LITE) {
    await cam(FWD); rec({ view: 'fwd-out', sha: await shot('fwd-out') });
    await cam(BACK); rec({ view: 'back-out', sha: await shot('back-out') });
    await cam(NEAR); rec({ view: 'near-out', sha: await shot('near-out') });
  }
  await page.evaluate(async () => { await window.__DTE__.still('gallery.test'); });
  if (PICS) rec({ view: 's08-rough', sha: await shot('s08-rough') });
  await page.evaluate(() => window.__DTE__.setTier('rough'));
  await cam(NEAR); const tn = await time(N); rec({ view: 'near-lit', ...tn, sha: PICS ? await shot('near-lit') : null });
  if (PICS) { await cam(BACK); rec({ view: 'back-lit', sha: await shot('back-lit') }); await cam(FWD); rec({ view: 'fwd-lit', sha: await shot('fwd-lit') }); }
  await page.evaluate(async () => { await window.__DTE__.setTier('rough'); await window.__DTE__.still('gallery.look'); });
  const tl = await time(N); rec({ view: 'look-rough-draw', ...tl, sha: PICS ? await shot('look-rough') : null });
  if (PICS && !LITE) {
    await page.evaluate(async () => { await window.__DTE__.setTier('film'); await window.__DTE__.still('gallery.test'); });
    rec({ view: 's08-film', sha: await shot('s08-film') });
    await page.evaluate(async () => { await window.__DTE__.still('gallery.look'); });
    rec({ view: 'look-film', sha: await shot('look-film') });
  }
  const lamps = await page.evaluate(() => (window.__GLAMP_NAMES ? window.__GLAMP_NAMES() : null));
  if (lamps) rec({ view: 'lamps', lamps });
  const bad = (b.consoleLines ?? []).filter((l) => /error|fail/i.test(String(l))).slice(0, 6).map((l) => String(l).slice(0, 240));
  if (bad.length) console.log('console lines of concern', JSON.stringify(bad));
  await b.browser.close(); await server.close();
  for (let i = 0; i < 40 && chrom() !== '0'; i++) await new Promise((r) => setTimeout(r, 250));
}
console.log('W1_DONE', dir);
