// survey2.mjs (as survey.mjs, and env BASEHIDE='name,name' holds those objects hidden through every leg, the base legs too)
// survey.mjs <dist> <rows.json>: READ ONLY, diagnostic, ONE page. The toggle cost survey at the near-door view (lead's order of Dec 11, 9:16 PM):
// rough 1280x720, after still('gallery.test'), fires lit. Base leg, then for each row: the row's objects hidden (or lights off, or a flag set),
// DRAWS timed draws, everything put back, base leg again. Saving of a row = mean of the base legs on either side minus the row's median.
// Nothing is written to the tree; no pictures. rows.json: [{ label, hide: [names or 'prefix*'], lights: [names], flag: 'skipEnvCapture' }]
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { launch } from '../../../../tools/lib/browser.mjs';
import { serveDist } from './serve_shm.mjs';
let n = '0'; try { n = execSync('pgrep -fc "[c]hrom"', { encoding: 'utf8' }).trim(); } catch (e) { n = String(e.stdout ?? '0').trim() || '0'; }
if (n !== '0') { console.log('REFUSED: a Chromium is running'); process.exit(2); }
const [d, rowsFile] = process.argv.slice(2);
const DRAWS = Number(process.env.DRAWS || 30);
const VIEW = process.env.VIEW || 'near';
const rows = JSON.parse(readFileSync(rowsFile, 'utf8'));
const T = () => new Date().toLocaleTimeString('en-GB', { timeZone: 'America/Boise' });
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
if (VIEW === 'look') await page.evaluate(async () => { await window.__DTE__.still('gallery.look'); });
else await page.evaluate(async () => { window.__DTE__.setCamera([0, -1.85, -78.0], [0, -1.6, -70.3], 43); await window.__DTE__.draw(); });
await page.evaluate(() => { window.__sc = null; for (const s of window.__scenes) if (s.getObjectByName('desert-tomb-blockout')) window.__sc = s; });
const sha = () => page.evaluate(async () => { const r0 = await window.__DTE__.pixels(0, 4); const len = r0.length; let h = 2166136261; const chunk = 3 * 1024 * 1024; for (let from = 0; from < len; from += chunk) { const r = await window.__DTE__.pixels(from, chunk); const s = atob(r.base64); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } } return h.toString(16); });
const time = (n) => page.evaluate(async (n) => { let r = await window.__DTE__.draw(); r = await window.__DTE__.draw(); const o = []; for (let i = 0; i < n; i++) { const a = performance.now(); r = await window.__DTE__.draw(); o.push(performance.now() - a); } const s = [...o].sort((x, y) => x - y); return { median: +s[Math.floor(n / 2)].toFixed(1), least: +s[0].toFixed(1), greatest: +s[n - 1].toFixed(1), calls: r.drawCalls, tris: r.triangles ?? r.trianglesASample ?? null }; }, n);
const apply = (row) => page.evaluate((row) => {
  const match = (name, pat) => (pat.endsWith('*') ? name.startsWith(pat.slice(0, -1)) : name === pat);
  const tris = (o) => { const g = o.geometry; if (!g) return 0; const c = g.index ? g.index.count : (g.attributes.position?.count ?? 0); const dr = g.drawRange; const k = Math.min(c, dr.count === Infinity ? c : dr.count); return Math.round(k / 3) * (o.isInstancedMesh ? o.count : 1); };
  window.__undo = []; let objects = 0, hiddenTris = 0, lights = 0; const missing = [];
  for (const pat of row.hide ?? []) { let hit = 0; window.__sc.traverse((o) => { if (!o.name || !match(o.name, pat) || !o.visible) return; hit++; objects++; o.traverse((c) => { if (c.isMesh || c.isPoints) hiddenTris += tris(c); }); window.__undo.push([o, 'visible', o.visible]); o.visible = false; }); if (!hit) missing.push(pat); }
  for (const pat of row.lights ?? []) { let hit = 0; window.__sc.traverse((o) => { if (!o.isLight || !match(o.name || o.type, pat) || !o.visible) return; hit++; lights++; window.__undo.push([o, 'visible', o.visible]); o.visible = false; }); if (!hit) missing.push('light ' + pat); }
  if (row.shadowOff) window.__sc.traverse((o) => { if (o.isLight && o.castShadow && (row.shadowOff === '*' || match(o.name || o.type, row.shadowOff))) { lights++; window.__undo.push([o, 'castShadow', true]); o.castShadow = false; } });
  if (row.flag) { window.__undo.push([window.__sc.userData, row.flag, window.__sc.userData[row.flag]]); window.__sc.userData[row.flag] = true; }
  return { objects, hiddenTris, lights, missing };
}, row);
const undo = () => page.evaluate(() => { for (const [o, key, was] of window.__undo.reverse()) { if (was === undefined && key !== 'visible' && key !== 'castShadow') delete o[key]; else o[key] = was; } window.__undo = []; });
const BASEHIDE = (process.env.BASEHIDE || '').split(',').filter(Boolean);
if (BASEHIDE.length) { const r = await apply({ hide: BASEHIDE }); await page.evaluate(() => { window.__undo = []; }); console.log('SURVEY_BASEHIDE held hidden through every leg:', BASEHIDE.join(','), JSON.stringify(r)); }
const first = await time(DRAWS); const sha0 = await sha();
console.log('SURVEY_BASE', 0, JSON.stringify(first), 'picture', sha0, T());
let before = first; const out = [];
for (const row of rows) {
  const a = await apply(row); const t = await time(DRAWS); await undo(); const after = await time(DRAWS);
  const base = (before.median + after.median) / 2; const saved = base - t.median;
  const rec = { label: row.label, savedMs: +saved.toFixed(1), pctOfFrame: +(100 * saved / base).toFixed(2), callsRemoved: after.calls - t.calls, trisRemoved: (after.tris ?? 0) - (t.tris ?? 0), median: t.median, baseBefore: before.median, baseAfter: after.median, baseApartPct: +(100 * Math.abs(before.median - after.median) / base).toFixed(2), objects: a.objects, lights: a.lights, trisOfHidden: a.hiddenTris, missing: a.missing };
  out.push(rec); console.log('SURVEY', JSON.stringify(rec), T());
  before = after;
}
const sha1 = await sha();
console.log('SURVEY_END picture after all rows put back', sha1, sha1 === sha0 ? 'EQUAL to the first' : 'DIFFERS from the first', T());
out.sort((x, y) => y.savedMs - x.savedMs);
for (const r of out) console.log('RANK', String(r.savedMs).padStart(7), 'ms', String(r.pctOfFrame).padStart(6), '%', 'calls', String(r.callsRemoved).padStart(4), 'tris', String(r.trisRemoved).padStart(7), '|', r.label, r.baseApartPct > 2 ? '(base legs ' + r.baseApartPct + '% apart: OVER 2%)' : '');
await b.browser.close(); await server.close();
console.log('SURVEY_DONE', T());
