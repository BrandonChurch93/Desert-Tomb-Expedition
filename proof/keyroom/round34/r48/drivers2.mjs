// Ruling 538py item 2, measure (a) and the walker's-eye part of (b): the two driver meshes drawn under unit `world`.
// The whole game by the live step and interact paths called from the page (engine.stepBlockoutLive,
// engine.interactBlockout), the clock held; one frame is drawn every D walk ticks (the page's own loop draws when the
// clock is let go for loading). No pictures are taken or opened. Usage: node drivers.mjs <url> [D]
import { launch } from '../../../tools/lib/browser.mjs';
const url = process.argv[2] || 'http://127.0.0.1:5199/';
const D = Number(process.argv[3] || 6);
const log = (...a) => console.log(...a);
const b = await launch({ width: 640, height: 360 });
const page = b.page;
for (let attempt = 0; attempt < 3; attempt++) {
  await page.goto(url);
  try { await page.waitForFunction(() => window.__DTE__ && window.__ENG__ && window.__DTE__.state && window.__DTE__.state(), undefined, { timeout: 90000 }); break; } catch (e) { log('retry load', String(e).slice(0, 80)); }
}
await page.evaluate((D) => {
  const eng = window.__ENG__; const r3 = (v) => Math.round(v * 1000) / 1000; const P = (window.__P = {});
  const NAMES = { warm: 'escape_shader_warmup_driver', staged: 'escape_staged_map_upload_driver' };
  P.D = D; P.since = 0; P.frames = 0; P.trace = []; P.lastKey = ''; P.known = {}; P.compiles = 0; P.t0 = performance.now();
  P.hook = { warm: { calls: 0, work: 0, firstWork: null, lastWork: null, firstCall: null, lastCall: null }, staged: { calls: 0, work: 0, firstWork: null, lastWork: null, firstCall: null, lastCall: null } };
  P.byArea = {}; P.adopted = []; P.compByState = {}; P.progByState = {}; P.lastProg = 0; P.allCompiles = 0;
  { const rr = eng.renderer; const c0 = rr.compile.bind(rr); rr.compile = (...a) => { P.allCompiles++; const st = eng.walkSim.state.stateId; P.compByState[st] = (P.compByState[st] || 0) + 1; return c0(...a); }; rr.__cw = 1; }
  P.progs = () => (eng.renderer.info.programs ? eng.renderer.info.programs.length : -1);
  P.w = () => { const s = eng.walkSim.state; return { x: r3(s.walker.x), z: r3(s.walker.z), area: s.areaId, st: s.stateId, tick: s.tick, sb: s.danger.setBackCount }; };
  P.pending = () => { const u = eng.blockout && eng.blockout.escapeUnit; return u ? u.getMapUploadPendingCount() : -1; };
  P.adopt = (k, o) => {
    if (P.known[k] === o) return; P.known[k] = o; const h = P.hook[k]; const orig = o.onBeforeRender;
    P.adopted.push({ k, frame: P.frames, tick: eng.walkSim.state.tick, ms: Math.round(performance.now() - P.t0), z: r3(eng.walkSim.state.walker.z), st: eng.walkSim.state.stateId, parent: o.parent ? (o.parent.name || o.parent.type) : null });
    o.onBeforeRender = function (renderer, ...rest) {
      const before = k === 'staged' ? P.pending() : P.allCompiles;
      const r = orig.call(this, renderer, ...rest);
      const after = k === 'staged' ? P.pending() : P.allCompiles;
      h.calls++; if (h.firstCall === null) h.firstCall = P.frames + 1; h.lastCall = P.frames + 1;
      if (after !== before) { h.work++; if (h.firstWork === null) h.firstWork = { frame: P.frames + 1, tick: eng.walkSim.state.tick, ms: Math.round(performance.now() - P.t0), z: r3(eng.walkSim.state.walker.z), st: eng.walkSim.state.stateId }; h.lastWork = { frame: P.frames + 1, tick: eng.walkSim.state.tick, ms: Math.round(performance.now() - P.t0), z: r3(eng.walkSim.state.walker.z), st: eng.walkSim.state.stateId }; }
      return r;
    };
  };
  P.status = (k) => {
    let o = P.known[k]; if (!o) { o = eng.scene.getObjectByName(NAMES[k]); if (o) P.adopt(k, o); }
    if (!o) return 'none';
    let inScene = false, shown = true; for (let p = o; p; p = p.parent) { if (!p.visible) shown = false; if (p === eng.scene) inScene = true; }
    return !inScene ? 'detached' : shown ? 'DRAWN' : 'hidden';
  };
  // the host the drivers are added to: seen at the moment they are added
  const root = eng.blockout && eng.blockout.root;
  if (root) { const add = root.add.bind(root); root.add = (...os) => { const r = add(...os); for (const o of os) { if (o && o.name === NAMES.warm) P.adopt('warm', o); if (o && o.name === NAMES.staged) P.adopt('staged', o); } return r; }; }
  P.esc = () => { const s = window.__DTE__.deferredLoadStatus().find((s) => s.id === 'escape'); return !s ? '?' : s.ready ? 'ready' : s.failed ? 'failed' : s.triggered ? 'loading' : '-'; };
  P.afterDraw = () => {
    P.frames++;
    { const n = P.progs(); if (n !== P.lastProg) { const st = eng.walkSim.state.stateId; const e = (P.progByState[st] ||= { framesWithNew: 0, added: 0 }); e.framesWithNew++; e.added += n - P.lastProg; P.lastProg = n; } }
    const s = eng.walkSim.state; const wS = P.status('warm'), sS = P.status('staged'); const pend = P.pending();
    const a = (P.byArea[s.areaId] ||= { frames: 0, warm: {}, staged: {} }); a.frames++; a.warm[wS] = (a.warm[wS] || 0) + 1; a.staged[sS] = (a.staged[sS] || 0) + 1;
    const key = `warm ${wS} | staged ${sS} | maps waiting ${pend > 0 ? '>0' : pend} | escape ${P.esc()}`;
    if (key !== P.lastKey) { P.lastKey = key; P.trace.push({ frame: P.frames, tick: s.tick, ms: Math.round(performance.now() - P.t0), z: r3(s.walker.z), area: s.areaId, st: s.stateId, pend, key }); }
  };
  const draw0 = eng.drawDesktopLive.bind(eng);
  eng.drawDesktopLive = (read) => { const r = draw0(read); P.afterDraw(); return r; };
  P.step = (input) => { eng.stepBlockoutLive(input, 1); if (++P.since >= P.D) { P.since = 0; eng.drawDesktopLive(false); } };
  P.idle = (n) => { for (let i = 0; i < n; i++) P.step({ forward: 0, right: 0, turn: 0, run: false, yawDelta: 0, pitchDelta: 0 }); return P.w(); };
  P.walk = (tx, tz, n, tol, bladeWait) => {
    const s = eng.walkSim.state, w = s.walker; const x0 = w.x, z0 = w.z;
    for (let i = 0; i < n; i++) {
      const dx = tx - w.x, dz = tz - w.z; if (Math.hypot(dx, dz) <= tol) return { done: true, ...P.w() };
      const m = s.mechanisms;
      if (bladeWait && !m.escapeActive && w.z <= -55.0 && w.z >= -64.0) {
        const blocked = [-57.0, -58.667, -60.333, -62.0].some((bz, idx) => { if (m.bladeFallen[idx]) return false; const a = w.z - bz; return a > 0.15 && a < 0.75 && Math.abs(m.bladeAnglesRad[idx]) < 0.55; });
        if (blocked) { P.idle(1); continue; }
      }
      const yaw = Math.atan2(-dx, -dz);
      P.step({ forward: 1, right: 0, turn: 0, run: true, yawDelta: yaw - w.yaw, pitchDelta: 0 });
    }
    return { done: false, moved: r3(Math.hypot(w.x - x0, w.z - z0)), ...P.w() };
  };
  P.face = (yaw) => { const w = eng.walkSim.state.walker; eng.stepBlockoutLive({ forward: 0, right: 0, turn: 0, run: false, yawDelta: yaw - w.yaw, pitchDelta: 0 }, 1); };
  P.use = () => eng.interactBlockout();
  P.mech = () => JSON.parse(JSON.stringify(eng.walkSim.state.mechanisms));
  P.loads = () => window.__DTE__.deferredLoadStatus().map((s) => s.id + ':' + (s.ready ? 'ready' : s.failed ? 'failed' : s.triggered ? 'loading' : '-')).join(' ');
  // what the driver mesh is made of, read from the scene
  P.made = (k) => { const o = P.known[k]; if (!o) return null; const a = o.geometry.getAttribute('position'); let mx = 0; for (let i = 0; i < a.array.length; i++) mx = Math.max(mx, Math.abs(a.array[i])); const m = o.material; return { vertices: a.count, largestCoordinate: mx, colorWrite: m.colorWrite, depthWrite: m.depthWrite, depthTest: m.depthTest, opacity: m.opacity, transparent: m.transparent, renderOrder: o.renderOrder, frustumCulled: o.frustumCulled, parent: o.parent ? (o.parent.name || o.parent.type) : null, unitTag: o.userData.unit ?? null, partTag: o.userData.partId ?? null, flagged: o.userData.isStandIn === true }; };
  // a labelled check point: one drawn frame, the inventory rows of the two drivers, the ID-buffer pixel count at the walker's eye
  P.check = () => {
    eng.drawDesktopLive(false);
    const rows = eng.meshInventory(); let drawnFlaggedRows = 0, worldDrawn = [];
    const mine = rows.filter((r) => /escape_(shader_warmup|staged_map_upload)_driver/.test(r.rawLabel)).map((r) => `${r.unit}|${r.rawLabel} meshes ${r.meshCount} shown ${r.visibleCount} flagged ${r.standInCount} flagged-drawn ${r.visibleStandInCount}`);
    for (const r of rows) if (r.visibleStandInCount > 0) { drawnFlaggedRows++; if (r.unit === 'world') worldDrawn.push((r.resolvedPartId || r.rawLabel) + ' x' + r.visibleStandInCount); }
    const px = window.__DTE__.standinsPixelBreakdown();
    const mp = px.parts.filter((p) => /driver/.test(p.part)).map((p) => `${p.unit}|${p.part} ${p.pixels} px`);
    const wp = px.parts.filter((p) => p.unit === 'world').map((p) => `${p.part} ${p.pixels} px`);
    eng.drawDesktopLive(false);
    return { programs: P.progs(), compileCalls: P.allCompiles, w: P.w(), warm: P.status('warm'), staged: P.status('staged'), pending: P.pending(), escape: P.esc(), rowsOfTheDrivers: mine, flaggedRowsDrawnAllUnits: drawnFlaggedRows, worldRowsDrawn: worldDrawn, frame: `${px.width}x${px.height}`, totalPixels: px.totalPixels, flaggedPixelsAllUnits: px.flaggedPixels, partsInIdBuffer: px.parts.length, driverPixels: mp, worldPixels: wp };
  };
}, D);
const ev = (fn, ...args) => page.evaluate(fn, ...args);
async function settle(maxLoops = 150) {
  await ev(() => { window.__ENG__.clock.release(); });
  try {
    for (let i = 0; i < maxLoops; i++) {
      const s = await ev(() => window.__DTE__.deferredLoadStatus().filter((s) => s.triggered && !s.ready).map((s) => s.id).join(','));
      if (!s) return true; if (i % 15 === 0) log('  loading', s); await page.waitForTimeout(2000);
    }
    return false;
  } finally { await ev(() => { window.__ENG__.clock.takeOver(); }); }
}
async function walkTo(tx, tz, o = {}) {
  const tol = o.tol ?? 0.35;
  for (let c = 0; c < (o.chunks ?? 60); c++) {
    const r = await ev(([tx, tz, tol, bw]) => window.__P.walk(tx, tz, 60, tol, bw), [tx, tz, tol, !!o.bladeWait]);
    if (r.done) return r;
    if (r.moved < 0.05 && !o.noSettle) { await settle(); }
  }
  const w = await ev(() => window.__P.w());
  if (!o.quiet) log(`  STALL walkTo(${tx}, ${tz}) at`, JSON.stringify(w));
  return { done: false, ...w };
}
const use = async (want) => { const r = await ev(() => window.__P.use()); log(`  E -> ${r.action}${want && r.action !== want ? '  (wanted ' + want + ')' : ''}`); return r; };
const idleUntil = async (pred, max, label) => { for (let i = 0; i < max; i += 30) { if (await ev(pred)) return true; await ev(() => window.__P.idle(30)); } log('  idleUntil timed out:', label); return false; };
const check = async (label) => { const c = await ev(() => window.__P.check()); log(`CHECK ${label}:`, JSON.stringify(c)); return c; };
const T0 = Date.now();
await page.waitForTimeout(3000);
await ev(() => { window.__ENG__.clock.takeOver(); });
log('start', JSON.stringify(await ev(() => window.__P.w())), 'D', D, 'LOADS', await ev(() => window.__P.loads()));
await check('Dig Camp, the start');
await walkTo(22.3992, 54.3937 + 0.6);
for (let i = 0; i < 3; i++) await use('pickup');
await walkTo(23.6, 52.95, { tol: 0.3, chunks: 8, noSettle: true, quiet: true }); for (let i = 0; i < 4; i++) { const r = await use(); if (r.action === 'light_torch') break; }
await check('Dig Camp, torch lit');
for (const [x, z] of [[12, 38], [4.589, 28.553], [0, 22], [0, 10], [0, 2.2]]) await walkTo(x, z);
await check('Tomb Front, at the door');
await use('door_open');
await idleUntil(() => window.__ENG__.walkSim.state.mechanisms.tombDoorOpenProgress >= 0.86, 900, 'tomb door');
await settle();
await walkTo(0, -2);
await walkTo(-0.9, -6.6, { tol: 0.25 });
for (let i = 0; i < 8; i++) { const r = await use(); if (r.action === 'press_dart_stone_prybar' || r.action === 'none') break; }
await check('Entry Ramp, beside the stone');
await walkTo(-1.3, -9.5); await walkTo(0, -13); await walkTo(0, -28); await walkTo(-1.5, -29.6);
await use('light_pillars_oil');
await check('Hall of Pillars, oil lit');
for (const [sx, sz] of [[0.7, -32.3], [-0.6, -38.0], [0.7, -38.4], [0.7, -45.0]]) { await walkTo(sx, sz, { tol: 0.3, chunks: 20 }); await use(); await ev(() => window.__P.idle(20)); }
await walkTo(0, -47.5); await walkTo(0, -51.5);
await idleUntil(() => window.__ENG__.walkSim.state.mechanisms.pillarsFarDoorOpenProgress >= 0.86, 900, 'far door');
await settle();
await walkTo(0, -52.8, { chunks: 6, noSettle: true, quiet: true });
await ev(() => window.__P.face(0));
log('LOADS', await ev(() => window.__P.loads()));
await check('DOOR 3, the walker looks through it (north)');
log('MADE OF warm', JSON.stringify(await ev(() => window.__P.made('warm'))));
log('MADE OF staged', JSON.stringify(await ev(() => window.__P.made('staged'))));
await walkTo(0, -54.5); await walkTo(-1.2, -55.2); await use('light_bridge_oil'); await walkTo(1.2, -55.4); await use('pull_bridge_chain');
await idleUntil(() => window.__ENG__.walkSim.state.mechanisms.bridgeSwingProgress >= 0.99, 600, 'bridge swing');
await walkTo(0, -55.2);
await check('Bridge, at the south end');
for (let a = 0; a < 14; a++) { const r = await walkTo(0, -64.5, { bladeWait: true, chunks: 12 }); if (r.z <= -64.0) break; await ev(() => window.__P.idle(25)); }
await walkTo(0, -67.5); await use('take_key'); await walkTo(-1.4, -68.8); await use('jam_gears');
await idleUntil(() => window.__ENG__.walkSim.state.mechanisms.keyRoomDoorsLockedOpen === true, 600, 'key room doors');
await settle();
await check('Key Room, gears jammed');
await walkTo(0, -72); await walkTo(-1.2, -85);
await check('Gallery, mid hall');
await walkTo(0, -95.2);
for (let i = 0; i < 60; i++) {
  const m = await ev(() => window.__P.mech()); if (m.scorpionDefeated) break;
  if (!m.scorpionEmerged) { await ev(() => window.__P.idle(30)); continue; }
  await walkTo(0, -95.3, { tol: 0.3, chunks: 6 });
  if (Math.hypot(m.scorpionPosition[0] - 0, m.scorpionPosition[2] + 95.3) >= 4.1) { await ev(() => window.__P.idle(20)); continue; }
  const r = await ev(() => window.__P.use()); log('  strike', r.action, r.detail || '');
  await ev(() => window.__P.idle(45));
}
log('scorpion', JSON.stringify(await ev(() => { const m = window.__P.mech(); return [m.scorpionEmerged, m.scorpionDefeated]; })));
await settle();
await check('Gallery, the scorpion beaten (z about -95.3)');
await walkTo(0, -100.5);
await check('Gallery far end to Burial (z -100.5)');
await walkTo(0, -105.4);
await use('light_burial_oil');
await check('Burial, oil lit (z -105.4)');
await walkTo(-0.4, -108.8);
await use('unlock_sarcophagus');
await check('Burial, sarcophagus unlocked (z -108.8)');
await walkTo(-1.3, -110.25);
await check('Burial, at the lid (z -110.25), before the push');
await use('push_sarcophagus_lid');
await idleUntil(() => window.__ENG__.walkSim.state.mechanisms.sarcophagusLidOpenProgress >= 0.99, 900, 'lid');
await settle();
await check('Burial, lid open');
await ev(() => { const e = window.__ENG__; e.blockout.ensureEscapeLoading(e.walkSim.state.walker.z); e.clock.release(); });
for (let i = 0; i < 150; i++) {
  const ok = await ev(() => { const e = window.__ENG__; e.blockout.ensureEscapeLoading(e.walkSim.state.walker.z); return e.blockout.isEscapeReady(); });
  if (ok) break; if (i % 15 === 0) log('  way out loading', await ev(() => window.__P.loads())); await page.waitForTimeout(2000);
}
await ev(() => { window.__ENG__.clock.takeOver(); });
for (let i = 0; i < 5; i++) { const r = await use('lift_mask'); if (r.action === 'lift_mask') break; await ev(() => window.__P.idle(30)); }
await check('Burial, mask lifted (the way out begins)');
let n = 0;
for (const [x, z] of [[0, -103.5], [0, -102.5], [-1.8, -102], [-1.8, -99.5], [1, -97], [1, -93.5], [-1.2, -88], [-1.2, -83], [0, -72], [0, -69.5], [0, -64.5], [0, -55], [0, -52], [0, -27.5], [0, 2.5], [0, 9], [0, 22], [4.589, 29]]) {
  const r = await walkTo(x, z, { chunks: 40 });
  if (!r.done) log('  leg not done', x, z, JSON.stringify(r));
  if ([-83, -55, -27.5, 2.5].includes(z)) await check(`Way out, leg end z ${z}`);
}
await check('END (canyon mouth)');
const end = await ev(() => window.__P.w());
log('END', JSON.stringify(end), 'probe wall seconds', ((Date.now() - T0) / 1000).toFixed(0));
const R = await ev(() => ({ compByState: window.__P.compByState, progByState: window.__P.progByState, programs: window.__P.progs(), allCompiles: window.__P.allCompiles, frames: window.__P.frames, hook: window.__P.hook, adopted: window.__P.adopted, byArea: window.__P.byArea, trace: window.__P.trace, ms: Math.round(performance.now() - window.__P.t0), tick: window.__ENG__.walkSim.state.tick, warm: window.__P.status('warm'), staged: window.__P.status('staged') }));
log('FRAMES DRAWN', R.frames, 'ticks', R.tick, 'page ms', R.ms, 'END STATUS warm', R.warm, 'staged', R.staged);
log('SHADER PROGRAMS at the end', R.programs, 'compile() calls', R.allCompiles);
log('COMPILE CALLS BY WALK STATE', JSON.stringify(R.compByState));
log('NEW PROGRAMS BY WALK STATE (frames in which the count grew, programs added)', JSON.stringify(R.progByState));
log('ADDED TO THE SCENE', JSON.stringify(R.adopted));
log('HOOK CALLS', JSON.stringify(R.hook));
for (const [a, v] of Object.entries(R.byArea)) log('BY AREA', a, JSON.stringify(v));
for (const t of R.trace) log('CHANGE', JSON.stringify(t));
log('ERRORS', b.consoleLines.filter((l) => /pageerror|\[error\]/.test(l)).slice(0, 6).join(' // '));
await b.browser?.close?.(); await b.close?.();
process.exit(0);
