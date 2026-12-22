#!/usr/bin/env node
/**
 * The wait after a refused download is lifted (Ruling 538qp item 1), measured from the built page at playable
 * detail (rough), page 320 x 180, drawn by software. Nothing here is a number from a headset.
 *
 * One run is one case: a set of files refused as a failed download, a door, and a kind of page.
 *
 *   --refuse keyroom   every file under /assets/keyroom/ or /assets-playable/keyroom/ (Entry Ramp's case)
 *            bridge    the fire bowls' flame picture and the two files of the made dust mote (bridge-quiet-reask)
 *            pillars   the flame picture and the two files of the mirror beam (pillars-quiet-reask)
 *   --door   2         the arch at the foot of the ramp; its section is pillars_treasury
 *            3         the far door of the Hall of Pillars; its section is bridge_keyroom
 *   --page   plain     no session and no walker: the sections are asked for by ensureDeferredForZ, as Entry
 *                      Ramp's script does (z 50, 28, 11, -19, -51, -96, -104; every 500 ms, 200 ms after the lift)
 *            session   the emulated Quest 3 session (iwer): the walker stands at the door and pushes at it by
 *                      the stick, two ticks stepped at a time, one tick to a frame, until it has passed
 *   --mbit   10        the link, set just before the lift: that many Mbit/s down and up, 20 ms latency (0: none)
 *   --held   20        seconds the refusal is held, from the first refused ask
 *   --json   <path>    where the run's marks are written (not under the repository's tracked files)
 *
 * Read after the lift, with no reload of the page:
 *   - where the files leave and arrive (the driver's requests): first ask, last download ended, files, bytes;
 *   - in the page, by hooks this tool puts in before the page's own code (no file of the site is changed):
 *     pictures decoded (createImageBitmap and image elements), textures and buffers sent to the graphics card,
 *     programs linked, each frame's start and length, tasks of the page above 50 ms;
 *   - when each unit of the section is first counted as drawn (looked at about once a second; the door-hold
 *     cue's dust is the door's own and is not counted);
 *   - the sizes the page draws at (the viewports it sets);
 *   - when the section's own flag reads ready (looked at every 50 ms in the page): the flag the door's hold reads;
 *   - in the session: the frames and ticks from the lift to ready, and the ticks and seconds from ready until
 *     the walker has passed the door.
 *
 * No picture is saved or opened. No wait is without a bound. Exit 1 if the section did not come ready, or, in
 * the session, the walker was not held before the lift or did not pass after it.
 *
 *   node tools/lift-wait-measure.mjs --refuse bridge --door 3 --page session
 */
import { writeFileSync } from 'node:fs';
import { loadavg } from 'node:os';
import { args } from './lib/session.mjs';
import { openEmulator, wearer } from './lib/emulator.mjs';
import { loadConfig } from './lib/config.mjs';

const a = args();
const REFUSALS = {
  keyroom: { all: /\/assets(-playable)?\/keyroom\// },
  bridge: {
    'flame picture': /\/assets\/bridge_keyroom\/bridge_flame_plume\.webp/,
    'mote card': /\/assets\/bridge_keyroom\/bridge_dust_mote_card\.glb/,
    'mote map': /\/assets\/bridge_keyroom\/bridge_dust_mote\.png/,
  },
  pillars: {
    'flame picture': /\/assets\/bridge_keyroom\/bridge_flame_plume\.webp/,
    'beam model': /\/assets\/pillars_treasury\/hall_mirror_beams\.glb/,
    'beam map': /\/assets\/pillars_treasury\/hall_mirror_beam_profile\.png/,
  },
};
const DOORS = {
  2: { section: 'pillars_treasury', units: ['pillars', 'treasury'], id: 'door2_pillars_arch', mech: { tombDoorOpenProgress: 1 }, from: [0, -17.85], heldZ: -18.0001, passedZ: -18.3, driveZ: [40, 20, -10, -20] },
  3: { section: 'bridge_keyroom', units: ['bridge', 'keyroom'], id: 'door3_bridge_keyroom', mech: { pillarsFarDoorOpenProgress: 1, sunBeamHitsSeal: true }, from: [0, -52.2], heldZ: -53.0, passedZ: -53.5, driveZ: [40, 20, -20, -40, -52] },
};
/** Entry Ramp's asking of the sections on the plain page (out/work/king7_X/lift_split.mjs, as mailed Dec 22). */
const PLAIN_DRIVE_Z = [50, 28, 11, -19, -51, -96, -104];
const refuseName = String(a.refuse || 'bridge');
const doorNo = Number(a.door || 3);
const pageKind = String(a.page || 'session');
const mbit = a.mbit === undefined ? 10 : Number(a.mbit);
const heldS = a.held === undefined ? 20 : Number(a.held);
const FILES = REFUSALS[refuseName];
const DOOR = DOORS[doorNo];
if (!FILES || !DOOR || !['plain', 'session'].includes(pageKind)) { console.error('usage: --refuse keyroom|bridge|pillars --door 2|3 --page plain|session [--mbit 10] [--held 20] [--json path]'); process.exit(2); }
/** The bounds: for the first refused ask; for the walker's pushing before the lift; for ready after the lift; for passing after ready (ticks); for the whole run. */
const SET_UP_S = 300;
const PUSH_S = 15;
const READY_S = 480;
const PASS_TICKS = 600;
const END_S = 1500;

const config = loadConfig({ quiet: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const s1 = (ms) => (ms === null || ms === undefined || !Number.isFinite(ms) ? 'none' : (ms / 1000).toFixed(1));
const tag = `${refuseName} refused | door ${doorNo} | ${pageKind} page | ${mbit > 0 ? `${mbit} Mbit/s` : 'no link limit'}`;
const say = (s) => console.log(`${tag} | ${s}`);
let bad = 0;
const check = (label, ok, shown) => { console.log(`${ok ? 'ok  ' : 'FAIL'} | ${label} | ${shown}`); if (!ok) bad += 1; };

/** Put into the page before its own code: marks of the page's work, kept only once `on` is set at the lift. */
const HOOKS = `(() => {
  const L = { on: false, views: {}, tex: [], texMs: 0, buf: [], bufMs: 0, sub: 0, prog: [], progMs: 0, bitmaps: [], imgs: [], frames: [], tasks: [], ready: {} };
  const now = () => performance.timeOrigin + performance.now();
  L.now = now;
  window.__LW__ = L;
  const KIND = { texImage2D: 'tex', texSubImage2D: 'tex', texStorage2D: 'tex', texImage3D: 'tex', texSubImage3D: 'tex', texStorage3D: 'tex', compressedTexImage2D: 'tex', compressedTexSubImage2D: 'tex', generateMipmap: 'tex', bufferData: 'buf', compileShader: 'prog', linkProgram: 'prog' };
  for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) {
    const P = C && C.prototype;
    if (!P) continue;
    for (const [name, kind] of Object.entries(KIND)) {
      const f = P[name];
      if (typeof f !== 'function') continue;
      P[name] = function (...x) { if (!L.on) return f.apply(this, x); const t = now(); const r = f.apply(this, x); L[kind].push(t); L[kind + 'Ms'] += now() - t; return r; };
    }
    const view = P.viewport;
    if (typeof view === 'function') P.viewport = function (x, y, w, h) { if (L.on) { const k = w + 'x' + h; L.views[k] = (L.views[k] || 0) + 1; } return view.call(this, x, y, w, h); };
    const sub = P.bufferSubData;
    if (typeof sub === 'function') P.bufferSubData = function (...x) { if (L.on) L.sub += 1; return sub.apply(this, x); };
  }
  const cib = window.createImageBitmap;
  if (typeof cib === 'function') window.createImageBitmap = function (...x) { const p = cib.apply(this, x); if (L.on) { const t = now(); p.then(() => L.bitmaps.push([t, now()]), () => {}); } return p; };
  const d = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
  if (d && d.set) Object.defineProperty(HTMLImageElement.prototype, 'src', { ...d, set(v) { if (L.on) { const t = now(); this.addEventListener('load', () => L.imgs.push([t, now()]), { once: true }); } d.set.call(this, v); } });
  const raf = window.requestAnimationFrame;
  if (typeof raf === 'function') window.requestAnimationFrame = function (cb) { return raf.call(this, (time) => { if (!L.on) return cb(time); const t = now(); try { return cb(time); } finally { L.frames.push([t, now() - t]); } }); };
  try { new PerformanceObserver((list) => { if (L.on) for (const e of list.getEntries()) L.tasks.push([performance.timeOrigin + e.startTime, e.duration]); }).observe({ entryTypes: ['longtask'] }); } catch (err) { L.noTasks = String(err); }
  setInterval(() => {
    const D = window.__DTE__;
    if (!L.on || !D || typeof D.deferredLoadStatus !== 'function') return;
    try { for (const g of D.deferredLoadStatus()) if (g.ready && L.ready[g.id] === undefined) L.ready[g.id] = now(); } catch (err) { L.readyError = String(err); }
  }, 50);
})();`;

const gate = { refusing: true };
const refused = {}; // path -> times of the refused asks
const sent = new Map(); // request -> { path, at, end, bytes, failed }
let lifted = null;
let stage = 'opening the page';
const startedAt = Date.now();
const out = { tool: 'tools/lift-wait-measure.mjs', refuse: refuseName, door: doorNo, section: DOOR.section, page: pageKind, mbit, heldS, size: '320x180', loadAtStart: loadavg()[0] };
const endGuard = setTimeout(() => {
  console.log(`FAIL | the tool came to its end within ${END_S} s | after ${s1(Date.now() - startedAt)} s it stood at: ${stage}`);
  if (a.json) writeFileSync(String(a.json), JSON.stringify({ ...out, error: `end bound of ${END_S} s reached at: ${stage}` }, null, 1));
  process.exit(1);
}, END_S * 1000);

const e = await openEmulator({
  tier: 'rough',
  onPage: (page) => {
    void page.addInitScript({ content: HOOKS });
    for (const pattern of Object.values(FILES)) {
      void page.route(pattern, (route) => {
        if (gate.refusing) { (refused[new URL(route.request().url()).pathname] ??= []).push(Date.now()); void route.abort(); } else void route.continue();
      });
    }
    page.on('request', (r) => { if (lifted !== null) sent.set(r, { path: new URL(r.url()).pathname, at: Date.now(), end: null, bytes: null, failed: false }); });
    page.on('requestfinished', (r) => {
      const q = sent.get(r);
      if (!q) return;
      q.end = Date.now();
      void r.sizes().then((z) => { q.bytes = z.responseBodySize; }, () => {});
    });
    page.on('requestfailed', (r) => { const q = sent.get(r); if (q) { q.end = Date.now(); q.failed = true; } });
  },
});
out.distCode = e.code;
const call = (n, ...aa) => e.page.evaluate(([nn, x]) => window.__DTE__[nn](...x), [n, aa]);
const groups = () => call('deferredLoadStatus');
const line = (st) => st.map((g) => `${g.id}:${g.ready ? 'ready' : g.failed ? 'failed' : g.triggered ? 'loading' : 'idle'}`).join(' ');
const isReady = (st) => st.find((g) => g.id === DOOR.section)?.ready === true;
const drive = async (zs) => { for (const z of zs) await call('ensureDeferredForZ', z); };
const firstRefusedAt = () => { const t = Object.values(refused).map((v) => v[0]); return t.length ? Math.min(...t) : null; };
/** The door-hold cue's dust (tools/door-hold-dust-doors.mjs): drawn at the door while the walker pushes, not the section's. */
const CUE = (r) => r.resolvedPartId === 'pillars.door-hold-dust' || r.rawLabel === 'door_hold_lintel_dust';
/** For each unit of the section: its meshes and how many are counted as drawn. */
const drawn = async () => {
  const inv = (await call('meshInventory')).filter((r) => !CUE(r));
  return Object.fromEntries(DOOR.units.map((u) => { const rows = inv.filter((r) => r.unit === u); return [u, { meshes: rows.reduce((n, r) => n + (r.meshCount ?? 0), 0), drawn: rows.reduce((n, r) => n + (r.visibleCount ?? 0), 0) }]; }));
};
const light = () => e.page.evaluate(() => { const r = window.__DTE__.sessionReport(); return { z: r.walker ? r.walker.z : null, frames: r.frames, tick: r.tick }; });

try {
  // refused: the sections a walk down to the door sets off are asked for until a file has been refused
  stage = 'refused: waiting for the first refused ask';
  const driveZ = pageKind === 'plain' ? PLAIN_DRIVE_Z : DOOR.driveZ;
  const t0 = Date.now();
  let sectionReadyBeforeRefusal = false;
  for (;;) {
    await drive(driveZ);
    if (firstRefusedAt() !== null) break;
    if (isReady(await groups()) && doorNo === 2 && refuseName === 'keyroom' && Date.now() - t0 > 60000) { sectionReadyBeforeRefusal = true; break; }
    if (Date.now() - t0 > SET_UP_S * 1000) break;
    await sleep(500);
  }
  check(`a file is refused within ${SET_UP_S} s`, firstRefusedAt() !== null || sectionReadyBeforeRefusal, firstRefusedAt() !== null ? `first refused ask ${s1(firstRefusedAt() - t0)} s after the page was ready` : `none after ${s1(Date.now() - t0)} s | ${line(await groups())}`);
  const heldFrom = firstRefusedAt() ?? Date.now();

  let w = null;
  let holdBefore = null;
  if (pageKind === 'session') {
    stage = 'refused: the walker at the door';
    await e.enter();
    w = wearer(e, config);
    await e.mech(DOOR.mech);
    await e.place(DOOR.from[0], DOOR.from[1], 0);
    await w.look(0);
    await e.set({ left: { stick: [0, -1], click: false } });
    const pushFrom = Date.now();
    // the walker pushes at the door for the whole refusal: at least PUSH_S seconds, and until heldS seconds
    // after the first refused ask of the file asked last (the hold at the door sets a section off)
    const lastFirst = () => { const t = Object.values(refused).map((v) => v[0]); return t.length ? Math.max(...t) : heldFrom; };
    while (Date.now() - pushFrom < PUSH_S * 1000 || Date.now() - lastFirst() < heldS * 1000) {
      await e.step(4, 2);
      if (Date.now() - pushFrom > 240000) break;
    }
    const at = await light();
    holdBefore = (await call('doorHoldStats')).find((d) => d.id === DOOR.id) ?? null;
    out.beforeLift = { walkerZ: at.z, holdMs: holdBefore?.holdMs ?? null, holdTicks: holdBefore?.holdTicks ?? null, pushedS: (Date.now() - pushFrom) / 1000 };
  } else {
    stage = 'refused: the refusal held';
    while (Date.now() - heldFrom < heldS * 1000) { await drive(driveZ); await sleep(500); }
  }
  const st0 = await groups();
  const paths = Object.keys(refused);
  const longestGap = Math.max(0, ...paths.map((p) => Math.max(0, ...refused[p].slice(1).map((t, i) => t - refused[p][i]))));
  const d0 = await drawn();
  out.before = { sections: line(st0), sectionReady: isReady(st0), filesRefused: paths.length, asksRefused: paths.reduce((n, p) => n + refused[p].length, 0), longestGapS: longestGap / 1000, heldS: (Date.now() - heldFrom) / 1000, drawn: d0 };
  say(`before the lift | held ${s1(Date.now() - heldFrom)} s from the first refused ask | ${paths.length} files refused, ${out.before.asksRefused} asks, longest gap ${s1(longestGap)} s | ${out.before.sections} | drawn: ${DOOR.units.map((u) => `${u} ${d0[u].drawn} of ${d0[u].meshes}`).join(', ')}`);
  if (pageKind === 'session') check('refused: the walker is held at the door', out.before.sectionReady || (out.beforeLift.walkerZ > DOOR.heldZ && (out.beforeLift.holdTicks ?? 0) > 0), `walker at z ${out.beforeLift.walkerZ?.toFixed(2)}; hold counted ${out.beforeLift.holdTicks} ticks, ${Math.round(out.beforeLift.holdMs ?? 0)} ms; pushed ${out.beforeLift.pushedS.toFixed(1)} s`);

  if (mbit > 0) {
    const cdp = await e.page.context().newCDPSession(e.page);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', { offline: false, downloadThroughput: (mbit * 1e6) / 8, uploadThroughput: (mbit * 1e6) / 8, latency: 20 });
  }

  // the lift, with no reload
  stage = 'lifted: waiting for ready';
  const at0 = pageKind === 'session' ? await light() : null;
  const liftPage = await e.page.evaluate(() => { window.__LW__.on = true; return window.__LW__.now(); });
  gate.refusing = false;
  lifted = Date.now();
  const shownAt = {};
  let readySeen = null; // the driver's first look that read the section ready
  let readyTick = null;
  let readyFrames = null;
  let passedAt = null;
  let passedTick = null;
  let lastLook = 0;
  let at = at0;
  for (;;) {
    if (pageKind === 'session') { await e.step(2, 1); at = await light(); } else { await drive(driveZ); await sleep(200); }
    const t = Date.now();
    const pageReady = await e.page.evaluate((id) => window.__LW__.ready[id] ?? null, DOOR.section);
    if (pageReady !== null && readySeen === null) { readySeen = t; readyTick = at?.tick ?? null; readyFrames = at?.frames ?? null; }
    if (t - lastLook >= 1000 && Object.keys(shownAt).length < DOOR.units.length) {
      lastLook = t;
      const d = await drawn();
      for (const u of DOOR.units) if (d[u].drawn > 0 && shownAt[u] === undefined) shownAt[u] = Date.now();
    }
    if (pageKind === 'session' && readySeen !== null && at.z < DOOR.passedZ) { passedAt = Date.now(); passedTick = at.tick; break; }
    if (pageKind === 'plain' && readySeen !== null) break;
    if (readySeen === null && t - lifted > READY_S * 1000) break;
    if (readySeen !== null && pageKind === 'session' && at.tick - readyTick > PASS_TICKS) break;
  }
  const end = Date.now();
  if (pageKind === 'session') await e.set({ left: { stick: [0, 0], click: false } });
  stage = 'lifted: the marks read';
  // units not seen drawn in the loop are looked at once more
  const d1 = await drawn();
  for (const u of DOOR.units) if (d1[u].drawn > 0 && shownAt[u] === undefined) shownAt[u] = Date.now();
  await sleep(1500);
  const L = await e.page.evaluate(() => { const l = window.__LW__; return { tex: l.tex, texMs: l.texMs, buf: l.buf, bufMs: l.bufMs, sub: l.sub, prog: l.prog, progMs: l.progMs, bitmaps: l.bitmaps, imgs: l.imgs, frames: l.frames, tasks: l.tasks, ready: l.ready, views: l.views, noTasks: l.noTasks ?? null }; });
  const st1 = await groups();
  const holdAfter = pageKind === 'session' ? (await call('doorHoldStats')).find((d) => d.id === DOOR.id) ?? null : null;
  const readyPage = L.ready[DOOR.section] ?? null;
  const until = readyPage ?? liftPage + (end - lifted);
  const rel = (t) => (t === null || t === undefined ? null : t - liftPage); // page marks, from the lift on the page's clock
  const reln = (t) => (t === null || t === undefined ? null : t - lifted); // the driver's marks, from the lift on the driver's clock
  const within = (list, to) => list.filter((t) => t <= to);
  const span = (list) => (list.length ? { n: list.length, firstS: rel(list[0]) / 1000, lastS: rel(list[list.length - 1]) / 1000 } : { n: 0, firstS: null, lastS: null });
  const reqs = [...sent.values()].filter((q) => q.at <= lifted + (until - liftPage));
  const ended = reqs.filter((q) => q.end !== null && !q.failed);
  const decodes = [...L.bitmaps, ...L.imgs].filter((p) => p[0] <= until);
  const frames = L.frames.filter((f) => f[0] <= until);
  const tasks = L.tasks.filter((k) => k[0] <= until);
  out.afterLift = {
    readyS: readyPage === null ? null : rel(readyPage) / 1000,
    readySeenByDriverS: readySeen === null ? null : reln(readySeen) / 1000,
    readyOfEachSectionS: Object.fromEntries(Object.entries(L.ready).map(([k, v]) => [k, Math.max(0, rel(v)) / 1000])),
    files: { asked: reqs.length, ended: ended.length, failed: reqs.filter((q) => q.failed).length, bytes: ended.reduce((n, q) => n + (q.bytes ?? 0), 0), firstAskS: reqs.length ? reln(Math.min(...reqs.map((q) => q.at))) / 1000 : null, lastAskS: reqs.length ? reln(Math.max(...reqs.map((q) => q.at))) / 1000 : null, lastEndS: ended.length ? reln(Math.max(...ended.map((q) => q.end))) / 1000 : null },
    decodes: { n: decodes.length, firstStartS: decodes.length ? rel(Math.min(...decodes.map((p) => p[0]))) / 1000 : null, lastEndS: decodes.length ? rel(Math.max(...decodes.map((p) => p[1]))) / 1000 : null },
    textures: { ...span(within(L.tex, until)), insideCallsS: L.texMs / 1000 },
    buffers: { ...span(within(L.buf, until)), insideCallsS: L.bufMs / 1000 },
    programs: { ...span(within(L.prog, until)), insideCallsS: L.progMs / 1000 },
    frames: { n: frames.length, insideS: frames.reduce((n, f) => n + f[1], 0) / 1000, longestS: Math.max(0, ...frames.map((f) => f[1])) / 1000 },
    longTasks: { n: tasks.length, sumS: tasks.reduce((n, k) => n + k[1], 0) / 1000, note: L.noTasks },
    shownS: Object.fromEntries(DOOR.units.map((u) => [u, shownAt[u] === undefined ? null : reln(shownAt[u]) / 1000])),
    sectionsAtEnd: line(st1),
    viewports: L.views,
    loadAtEnd: loadavg()[0],
  };
  if (pageKind === 'session') {
    out.afterLift.session = {
      framesToReady: readyFrames === null ? null : readyFrames - at0.frames,
      ticksToReady: readyTick === null ? null : readyTick - at0.tick,
      passedS: passedAt === null ? null : reln(passedAt) / 1000,
      ticksReadyToPassed: passedTick === null ? null : passedTick - readyTick,
      holdTicksAfterLift: holdAfter && holdBefore ? holdAfter.holdTicks - holdBefore.holdTicks : null,
      walkerZAtEnd: at?.z ?? null,
    };
  }
  // every mark, for a split made later from the file
  out.marks = { liftPageMs: liftPage, tex: L.tex.map(rel), buf: L.buf.map(rel), prog: L.prog.map(rel), bitmaps: L.bitmaps.map((p) => [rel(p[0]), rel(p[1])]), imgs: L.imgs.map((p) => [rel(p[0]), rel(p[1])]), frames: L.frames.map((f) => [rel(f[0]), f[1]]), tasks: L.tasks.map((k) => [rel(k[0]), k[1]]), requests: [...sent.values()].map((q) => ({ path: q.path, atMs: reln(q.at), endMs: reln(q.end), bytes: q.bytes, failed: q.failed })) };
  const A = out.afterLift;
  const f1 = (v) => (v === null || v === undefined ? 'none' : v.toFixed(1));
  check('lifted: the section comes ready', A.readyS !== null, `${DOOR.section} ready ${f1(A.readyS)} s after the lift (the page's clock, looked at every 50 ms); the driver read it at ${f1(A.readySeenByDriverS)} s`);
  say(`files | first ask ${f1(A.files.firstAskS)} s, last ask ${f1(A.files.lastAskS)} s, last download ended ${f1(A.files.lastEndS)} s | ${A.files.asked} asked, ${A.files.ended} ended, ${A.files.failed} failed, ${A.files.bytes} B`);
  say(`pictures decoded | ${A.decodes.n}, first begun ${f1(A.decodes.firstStartS)} s, last ended ${f1(A.decodes.lastEndS)} s`);
  say(`graphics card | textures ${A.textures.n} calls from ${f1(A.textures.firstS)} to ${f1(A.textures.lastS)} s (${f1(A.textures.insideCallsS)} s inside the calls) | buffers ${A.buffers.n} from ${f1(A.buffers.firstS)} to ${f1(A.buffers.lastS)} s (${f1(A.buffers.insideCallsS)} s) | shaders and programs ${A.programs.n} from ${f1(A.programs.firstS)} to ${f1(A.programs.lastS)} s (${f1(A.programs.insideCallsS)} s)`);
  say(`frames to ready | ${A.frames.n} frame callbacks, ${f1(A.frames.insideS)} s inside them, longest ${f1(A.frames.longestS)} s | tasks above 50 ms: ${A.longTasks.n}, ${f1(A.longTasks.sumS)} s in all`);
  say(`drawn at (width x height: times set after the lift) | ${Object.entries(A.viewports).map(([k, n]) => `${k}: ${n}`).join(', ') || 'none read'} | this machine's load ${out.loadAtStart.toFixed(1)} at the start, ${A.loadAtEnd.toFixed(1)} at the end`);
  say(`first counted as drawn (looked at about once a second) | ${DOOR.units.map((u) => `${u} ${f1(A.shownS[u])} s`).join(', ')}`);
  say(`ready of each section after the lift (s) | ${Object.entries(A.readyOfEachSectionS).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ')} | at the end: ${A.sectionsAtEnd}`);
  if (pageKind === 'session') {
    const S = A.session;
    say(`session | ${S.framesToReady} frames and ${S.ticksToReady} ticks from the lift to ready | hold counted ${S.holdTicksAfterLift} ticks after the lift`);
    check('lifted: the walker passes the door', S.passedS !== null, S.passedS === null ? `not within ${PASS_TICKS} ticks of ready; walker at z ${S.walkerZAtEnd?.toFixed(2)}` : `passed ${f1(S.passedS)} s after the lift: ${S.ticksReadyToPassed} ticks and ${f1(S.passedS - A.readySeenByDriverS)} s after the driver read ready; walker at z ${S.walkerZAtEnd.toFixed(2)}`);
  }
} catch (err) {
  out.error = String(err?.message ?? err).slice(0, 400);
  check('the run came to its end', false, `at "${stage}": ${out.error}`);
} finally {
  clearTimeout(endGuard);
  gate.refusing = false;
  if (a.json) writeFileSync(String(a.json), JSON.stringify(out, null, 1));
  await Promise.race([e.close(), sleep(15000)]);
}
console.log(bad === 0 ? 'RESULT: every check holds' : `RESULT: ${bad} check(s) FAILED`);
process.exit(bad === 0 ? 0 : 1);
