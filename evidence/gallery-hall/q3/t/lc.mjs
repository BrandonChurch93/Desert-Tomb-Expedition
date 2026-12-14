// lc.mjs <outdir> <distdir> <phase> [mode]: ONE capture page of a build in memory (rough, blockout). Engine trial
// "lamps follow their own room" (quality3/light-culling). Phases:
//   pix   : every still and walking view; the trial as built, and the baseline put back IN THE SAME PAGE (the lamps the
//           culler took out are switched on again just before the lights are counted). Pixels compared exactly.
//   time  : one view a room, baseline / trial / baseline, 15 draws a leg, in ONE page.
//   cross : a walk through every room there and back and there again at 480x270; ms of every single frame. mode =
//           'asbuilt' (nothing touched in the page: use with the baseline build and with the trial build).
// The page's code is not changed; the scene is reached through three.js's own devtools event. Unmarked PNGs only.
import { appendFileSync, mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { launch } from '../../../../tools/lib/browser.mjs';
import { serveDist } from './serve_shm.mjs';
import { writePng } from '../../../../tools/lib/session.mjs';
let n = '0'; try { n = execSync('pgrep -fc "[c]hrom"', { encoding: 'utf8' }).trim(); } catch (e) { n = String(e.stdout ?? '0').trim() || '0'; }
if (n !== '0') { console.log('REFUSED: a Chromium is running (pgrep -fc chrom =', n, ')'); process.exit(2); }
const [dir, dist, phase, modeArg = 'asbuilt'] = process.argv.slice(2);
mkdirSync(dir, { recursive: true });
const server = await serveDist({ dir: dist });
const b = await launch({ width: 1280, height: 720 });
const page = b.page;
await page.addInitScript(() => {
  window.__scenes = [];
  window.__THREE_DEVTOOLS__ = new EventTarget();
  window.__THREE_DEVTOOLS__.addEventListener('observe', (e) => { if (e.detail && e.detail.isScene) window.__scenes.push(e.detail); });
});
await page.goto(`${server.url}?mode=capture&tier=rough&scene=blockout`);
await page.evaluate(() => window.__DTE__.ready);
const rec = (o) => appendFileSync(`${dir}/${phase}.jsonl`, JSON.stringify(o) + '\n');
const df = () => { const f = (p) => Number(execSync(`df -m ${p} | tail -1`, { encoding: 'utf8' }).trim().split(/\s+/)[3]); return { root: f('/'), shm: f('/dev/shm') }; };
const pixels = async () => {
  const chunk = 6 * 1024 * 1024; let from = 0; const parts = []; let length = Infinity, w = 0, h = 0;
  while (from < length) { const r = await page.evaluate(([f, c]) => window.__DTE__.pixels(f, c), [from, chunk]); length = r.length; w = r.width; h = r.height; parts.push(Buffer.from(r.base64, 'base64')); from = r.to; }
  return { width: w, height: h, data: Buffer.concat(parts) };
};
const sha = (p) => createHash('sha256').update(p.data).digest('hex');
const diff = (x, y) => { let px = 0, max = 0, sum = 0; const a = x.data, c = y.data; const ch = a.length / (x.width * x.height);
  for (let i = 0; i < a.length; i += ch) { let m = 0; for (let k = 0; k < Math.min(ch, 3); k++) { const d = Math.abs(a[i + k] - c[i + k]); if (d > m) m = d; sum += c[i + k] - a[i + k]; } if (m > 0) { px++; if (m > max) max = m; } }
  return { px, max, mean: sum / (x.width * x.height * 3) }; };

// the page-side switch: mode 'asbuilt' touches nothing; 'base' puts back the lamps the culler took out; 'keep' puts back only the named ones
const hook = await page.evaluate(() => {
  let scene = null, root = null;
  for (const s of window.__scenes) { const r = s.getObjectByName('desert-tomb-blockout'); if (r) { scene = s; root = r; } }
  if (!scene) return { ok: false };
  window.__lc = { mode: 'asbuilt', keep: [], root, scene };
  const roomOf = (o) => { let p = o; while (p.parent && p.parent !== root) p = p.parent; return p.parent === root ? p.name : null; };
  window.__lc.lamps = () => { const out = []; root.traverse((o) => { if (o.isPointLight || o.isSpotLight) out.push(o); }); return out; };
  window.__lc.shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  window.__lc.roomOf = roomOf;
  const orig = scene.onBeforeRender;
  // EMULATION OF THE TRIAL ON THE BASELINE BUILD (whose culler never touches a light): in mode 'trial' the lamps of
  // every room the culler has just left out get layer mask 0 for this one drawing, and are put back before the next.
  const ROOM = { area_1_camp: 'camp', area_2_front: 'front', area_3_ramp: 'ramp', area_4_pillars: 'pillars', area_4a_treasury: 'treasury', area_5_bridge: 'bridge', area_6_keyroom: 'keyroom', area_7_gallery: 'gallery', area_8_burial: 'burial' };
  const putBack = new Set();
  scene.onBeforeRender = function (...a) {
    for (const l of putBack) l.layers.mask = 1; putBack.clear();
    orig.apply(this, a);
    const L = window.__lc; const lamps = L.lamps();
    if (L.mode === 'trial' || L.mode === 'keep') {
      const vis = window.__DTE__.roomVisibility()?.visible ?? null;
      if (vis) for (const l of lamps) { const room = ROOM[roomOf(l)]; if (room && !vis.includes(room) && l.layers.mask === 1 && !(L.mode === 'keep' && L.keep.includes(l.name))) { l.layers.mask = 0; putBack.add(l); } }
    }
  };
  window.__lc.putBack = putBack;
  // what stands after the last draw: every lamp, its room, whether lit, whether counted
  window.__lc.state = () => L_state();
  function L_state() { const out = []; for (const l of window.__lc.lamps()) { const p = l.getWorldPosition(l.position.clone()); out.push({ name: l.name, type: l.type, room: roomOf(l), shown: window.__lc.shown(l), lit: window.__lc.shown(l) && l.intensity > 0, mask: l.layers.mask, intensity: +l.intensity.toFixed(3), distance: +(l.distance ?? 0).toFixed(2), castShadow: !!l.castShadow, at: p.toArray().map((v) => +v.toFixed(2)) }); } return out; }
  const others = []; scene.traverse((o) => { if (o.isLight && !(o.isPointLight || o.isSpotLight)) others.push({ name: o.name, type: o.type, room: roomOf(o), intensity: +o.intensity.toFixed(3), mask: o.layers.mask }); });
  const elsewhere = []; scene.traverse((o) => { if ((o.isPointLight || o.isSpotLight)) { let u = false; for (let p = o; p; p = p.parent) if (p === root) u = true; if (!u) elsewhere.push(o.name || o.type); } });
  return { ok: true, others, elsewhere, rooms: root.children.map((c) => c.name) };
});
console.log('HOOK', JSON.stringify(hook));
if (!hook.ok) { await b.browser.close(); await server.close(); process.exit(3); }
const TRIAL = /dist_base/.test(dist) ? 'trial' : 'asbuilt';   // the trial build is drawn as built (hash check only)
const setMode = (mode, keep = []) => page.evaluate(([m, k]) => { window.__lc.mode = m; window.__lc.keep = k; }, [mode, keep]);
const lampState = () => page.evaluate(() => window.__lc.state());
// 'out' = shown (so the renderer would count it) but taken out by the culler; 'on' = counted by the renderer
const out = (st) => st.filter((l) => l.shown && l.mask === 0).map((l) => (l.name || l.type) + (l.intensity > 0 ? '' : '(0)'));
const on = (st) => st.filter((l) => l.shown && l.mask !== 0).length;
const drawView = async (v) => {
  await page.evaluate((t) => window.__DTE__.setTier(t), v.tier);
  const t0 = Date.now(); let r;
  if (v.still) r = await page.evaluate((s) => window.__DTE__.still(s), v.still);
  else r = await page.evaluate((c) => { window.__DTE__.setCamera(...c); return window.__DTE__.draw(); }, v.cam);
  return { r, ms: Date.now() - t0 };
};

const W = (name, p, l, f = 50) => ({ name, tier: 'rough', cam: [p, l, f] });
const WALK = [
  W('camp-walk-to-tomb', [21.8, 0.4, 53.1], [2, 2, 15]), W('camp-walk-back', [21.8, 0.4, 53.1], [28, 0, 60]),
  W('front-walk-to-door', [1.1, 0.5, 15], [0, 0.5, 0]), W('front-walk-back', [1.1, 0.5, 15], [21, 0, 50]),
  W('throat-front-ramp-in', [0, 0.5, 0.5], [0, -1, -14]), W('throat-front-ramp-out', [0, 0.5, -0.5], [1, 0.5, 15]),
  W('ramp-walk-fwd', [0, 0.4, -14], [0, -1.5, -28]), W('ramp-walk-back', [0, 0.4, -14], [0, 1.2, 0]),
  W('throat-ramp-pillars-in', [0, -1.85, -27.5], [0, -1.85, -40]), W('throat-ramp-pillars-out', [0, -1.85, -28.5], [0, 0.4, -14]),
  W('pillars-walk-fwd', [0, -1.85, -40], [0, -1.85, -53]), W('pillars-walk-back', [0, -1.85, -40], [0, -1.85, -28]), W('pillars-walk-to-treasury', [0, -1.85, -39.75], [8.6, -2.2, -39.75]),
  W('throat-pillars-treasury', [5.3, -1.85, -39.75], [11.6, -2.2, -41]),
  W('treasury-walk-in', [8.6, -1.85, -39.75], [11.6, -2.2, -41.5]), W('treasury-walk-out', [8.6, -1.85, -39.75], [0, -1.85, -39.75]),
  W('throat-pillars-bridge-in', [0, -1.85, -53.5], [0, -1.85, -65]), W('throat-pillars-bridge-out', [0, -1.85, -53.5], [0, -1.85, -40]),
  W('bridge-walk-fwd', [0, -1.85, -59.5], [0, -1.85, -65]), W('bridge-walk-back', [0, -1.85, -59.5], [0, -1.85, -54]),
  W('throat-bridge-keyroom-in', [0, -1.85, -65.5], [0, -1.85, -70]), W('throat-bridge-keyroom-out', [0, -1.85, -65.5], [0, -1.85, -54]),
  W('keyroom-walk-fwd', [0, -1.85, -68], [0, -1.85, -72]), W('keyroom-walk-back', [0, -1.85, -68], [0, -1.85, -64]),
  { name: 'gallery-fwd-rough', tier: 'rough', cam: [[0, -1.85, -73.0], [0, -1.6, -92.0], 43] },
  { name: 'gallery-back-rough', tier: 'rough', cam: [[0, -1.85, -96.0], [0, -1.6, -72.0], 43] },
  { name: 'gallery-walk-back-near', tier: 'rough', cam: [[0, -1.85, -78.0], [0, -1.6, -70.3], 43] },
  { name: 'gallery-walk-door-close', tier: 'rough', cam: [[0.5, -1.85, -73.0], [-0.6, -1.9, -70.3], 43] },
  { name: 'gallery-walk-back-mid', tier: 'rough', cam: [[0.6, -1.85, -88.0], [-0.3, -1.7, -72.0], 43] },
  W('throat-gallery-burial-in', [0, -1.85, -104.75], [0, -1.85, -112]), W('throat-gallery-burial-out', [0, -1.85, -104.75], [0, -1.85, -90]),
  W('burial-walk-fwd', [0, -1.85, -108.75], [0, -1.85, -112.5]), W('burial-walk-back', [0, -1.85, -108.75], [0, -1.85, -100]),
];
const STILLS = ['camp.test', 'camp.fit', 'exterior.camp', 'exterior.front', 'front.test', 'ramp.test', 'vfx.ramp', 'vfx.pillars', 'pillars.s04', 'corridors.pillars', 'vfx.treasury', 'treasury.s05',
  'vfx.bridge', 'bridge.test', 'bridge.fit', 'vfx.keyroom', 'keyroom.test', 'keyroom.fit', 'mechanisms.keyroom', 'corridors.gallery', 'gallery.look', 'gallery.test',
  'gallery.king1.close', 'gallery.king2.close', 'gallery.king2.face', 'gallery.king3.close', 'gallery.king3.feet', 'gallery.king4.close', 'gallery.king5.close', 'gallery.king6.close', 'gallery.king7.close', 'gallery.king7.front', 'gallery.king8.close',
  'scorpion.test', 'scorpion.fit', 'hands.test', 'burial.test', 'burial.walker', 'burial.mask.close', 'burial.mummy.close', 'escape.s12', 'escape.s13a', 'escape.s13b', 'msg-bright', 'msg-dark', 'props.brush'];
const FILM = ['camp.test', 'front.test', 'ramp.test', 'pillars.s04', 'treasury.s05', 'bridge.test', 'keyroom.test', 'gallery.test', 'gallery.look', 'scorpion.test', 'burial.test', 'escape.s12'];

if (phase === 'pix') {
  await page.evaluate(() => window.__DTE__.setFormat(1280, 720));
  const which = modeArg;   // 'walk', 'rough', 'film' or 'asbuilt' (= all)
  const V = [];
  if (which === 'asbuilt' || which === 'walk') V.push(...WALK);
  if (which === 'asbuilt' || which === 'rough') V.push(...STILLS.map((s) => ({ name: `${s}-rough`, tier: 'rough', still: s })));
  if (which === 'asbuilt' || which === 'film') V.push(...FILM.map((s) => ({ name: `${s}-film`, tier: 'film', still: s })));
  for (const v of V) {
    const free = df(); if (free.root < 1000) { console.log('STOP: / free', free.root); break; }
    let row = { view: v.name, tier: v.tier };
    try {
      await setMode(TRIAL); const t = await drawView(v); const st = await lampState(); const rooms = await page.evaluate(() => window.__DTE__.roomVisibility());
      const taken = out(st);
      row = { ...row, visible: rooms?.visible, zone: rooms?.zone, ms: t.ms, drawCalls: t.r?.drawCalls, triangles: t.r?.trianglesASample, sha: String(t.r?.sha256).slice(0, 12), lampsOn: on(st), lampsOut: taken };
      if (taken.length === 0) { row.verdict = 'same by construction (no shown lamp out)'; }
      else {
        const pt = await pixels();
        await setMode('asbuilt'); const tb = await drawView(v); const pb = await pixels(); const stb = await lampState();
        const d = diff(pb, pt);
        row = { ...row, baseSha: String(tb.r?.sha256).slice(0, 12), baseMs: tb.ms, baseLampsOn: on(stb), px: d.px, max: d.max, mean: +d.mean.toFixed(4) };
        if (d.px > 0) {
          await setMode(TRIAL); await drawView(v); const pt2 = await pixels(); const d2 = diff(pt, pt2); row.noisePx = d2.px; row.noiseMax = d2.max;
          writePng(`${dir}/${v.name}-base.png`, pb); writePng(`${dir}/${v.name}-trial.png`, pt);
          // which lamp does it: each lit lamp that went out, kept on alone
          if (d.px > 10 || d.max > 2) { row.byLamp = {}; const names = [...new Set(taken.map((x) => x.replace(/\(0\)$/, '')))]; for (const name of names) { const others = names.filter((x) => x !== name); await setMode('keep', others); await drawView(v); const pk = await pixels(); const dk = diff(pb, pk); row.byLamp[name] = { px: dk.px, max: dk.max }; } }
        }
        row.verdict = d.px <= 10 && d.max <= 2 ? 'within limit' : 'OVER LIMIT';
        await setMode('asbuilt');
      }
    } catch (e) { row.error = String(e).slice(0, 300); await setMode('asbuilt').catch(() => {}); }
    rec(row); console.log('PIX', JSON.stringify(row));
  }
}

if (phase === 'time') {
  await page.evaluate(() => { window.__DTE__.setFormat(1280, 720); return window.__DTE__.setTier('rough'); });
  const T = ['camp-walk-to-tomb', 'front-walk-to-door', 'ramp-walk-fwd', 'pillars-walk-fwd', 'treasury-walk-out', 'bridge-walk-fwd', 'keyroom-walk-fwd', 'gallery-walk-back-near', 'gallery-back-rough', 'burial-walk-back'];
  for (const name of T) {
    const v = WALK.find((x) => x.name === name);
    for (const mode of ['asbuilt', TRIAL, 'asbuilt', TRIAL]) {
      await setMode(mode);
      const t = await page.evaluate(async (c) => { window.__DTE__.setCamera(...c); let r = await window.__DTE__.draw(); r = await window.__DTE__.draw(); const o = []; for (let i = 0; i < 15; i++) { const a = performance.now(); r = await window.__DTE__.draw(); o.push(performance.now() - a); } const s = [...o].sort((x, y) => x - y); return { median: s[7], min: s[0], max: s[14], drawCalls: r.drawCalls, triangles: r.trianglesASample, sha: String(r.sha256).slice(0, 12) }; }, v.cam);
      const st = await lampState(); const rooms = await page.evaluate(() => window.__DTE__.roomVisibility());
      const row = { view: name, leg: mode === 'asbuilt' ? 'base' : 'trial', ...t, lampsOn: on(st), lampsOut: out(st), visible: rooms?.visible, free: df() };
      rec(row); console.log('TIME', JSON.stringify(row));
    }
  }
  await setMode('asbuilt');
}

if (phase === 'cross') {
  await page.evaluate(() => { window.__DTE__.setFormat(480, 270); return window.__DTE__.setTier('rough'); });
  const P = [[21.8, 0.4, 53], [21.5, 0.4, 44.6], [2, 0.5, 25], [0, 0.5, 3], [0, 0.4, -3], [0, -1.0, -26], [0, -1.85, -30], [0, -1.85, -39.75], [8.6, -1.85, -39.75], [0, -1.85, -39.75], [0, -1.85, -52], [0, -1.85, -56], [0, -1.85, -64], [0, -1.85, -68], [0, -1.85, -72], [0, -1.85, -103], [0, -1.85, -110]];
  const pts = [];
  for (let i = 0; i + 1 < P.length; i++) { const a = P[i], c = P[i + 1]; const len = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]); const step = a[2] > 4 ? 3 : 1; const k = Math.max(1, Math.round(len / step)); for (let j = 0; j < k; j++) pts.push(a.map((v, q) => v + (c[q] - v) * j / k)); }
  pts.push(P[P.length - 1]);
  const legs = [['there-1', pts], ['back-1', [...pts].reverse()], ['there-2', pts], ['back-2', [...pts].reverse()]];
  for (const [leg, list] of legs) {
    for (let i = 0; i < list.length; i++) {
      const p = list[i]; const q = list[Math.min(i + 1, list.length - 1)]; const prev = list[Math.max(i - 1, 0)];
      let dirv = [q[0] - p[0], q[1] - p[1], q[2] - p[2]]; if (Math.hypot(...dirv) < 1e-6) dirv = [p[0] - prev[0], p[1] - prev[1], p[2] - prev[2]];
      const s = 10 / Math.hypot(...dirv); const look = [p[0] + dirv[0] * s, p[1] + dirv[1] * s, p[2] + dirv[2] * s];
      const t = await page.evaluate(async ([pp, ll]) => { window.__DTE__.setCamera(pp, ll, 50); const a = performance.now(); const r = await window.__DTE__.draw(); const ms = performance.now() - a; const a2 = performance.now(); await window.__DTE__.draw(); const ms2 = performance.now() - a2; const st = window.__lc.state(); return { ms, ms2, drawCalls: r.drawCalls, sha: String(r.sha256).slice(0, 12), visible: window.__DTE__.roomVisibility()?.visible, lampsOn: st.filter((l) => l.shown && l.mask !== 0).length, lampsOut: st.filter((l) => l.shown && l.mask === 0).length }; }, [p, look]);
      rec({ leg, i, p: p.map((v) => +v.toFixed(2)), ...t });
    }
    console.log('CROSS leg', leg, 'steps', list.length, JSON.stringify(df()));
  }
}

if (phase === 'shas') {   // the walking views drawn once each in the mode given (asbuilt | trial): hashes only
  await page.evaluate(() => window.__DTE__.setFormat(1280, 720));
  await setMode(modeArg);
  for (const v of WALK) { const t = await drawView(v); const st = await lampState(); const row = { view: v.name, sha: String(t.r?.sha256), lampsOn: on(st), lampsOut: out(st) }; rec(row); console.log('SHA', v.name, row.sha.slice(0, 12), row.lampsOn, JSON.stringify(row.lampsOut)); }
}

if (phase === 'inv') {
  await page.evaluate(() => { window.__DTE__.setFormat(1280, 720); window.__DTE__.setTier('rough'); window.__DTE__.setCamera([0, -1.85, -78.0], [0, -1.6, -70.3], 43); return window.__DTE__.draw(); });
  const st = await lampState(); for (const l of st) { rec(l); console.log('LAMP', JSON.stringify(l)); }
}
const bad = (b.consoleLines ?? []).filter((l) => /error|fail/i.test(String(l))).slice(0, 8).map((l) => String(l).slice(0, 240));
console.log('console lines of concern', bad.length, JSON.stringify(bad));
await b.browser.close(); await server.close();
console.log('LC_DONE', phase, dir);
