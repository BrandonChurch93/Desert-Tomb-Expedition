// Ruling 538pb item 1 / 538pw item 7, under 538py: does Door 4 hold while the scorpion's files (creatures/) or the
// burial's (burial/) are refused at the network? Walked by the hand paths on desktop (engine.stepBlockoutLive,
// engine.interactBlockout, called from the page with the clock held). No pictures are taken or opened.
// Usage: node door4_refused.mjs <url> <creatures|burial|none> [hold]   (hold: the files are not refused, only not
// answered, as on a slow link, until they are let go)
import { launch } from '../../../tools/lib/browser.mjs';
const url = process.argv[2] || 'http://127.0.0.1:5199/';
const what = process.argv[3] || 'keyroom';
const log = (...a) => console.log(...a);
const PAT = { creatures: /\/assets\/creatures\//, burial: /\/assets\/burial\//, none: /^$/ }[what];
let STUCK = { creatures: 'gallery_scorpion', burial: 'burial', none: '' }[what];
let refusing = true; const asked = new Map(); const refusedN = new Map();

const b = await launch({ width: 640, height: 360 });
const page = b.page;
let tLift = 0; const reqs = []; const lastRefusedAt = new Map();
const HOLD = process.argv[4] === 'hold'; const heldRoutes = [];
page.on('request', (r) => { const u = new URL(r.url()).pathname; if (/\/assets/.test(u)) reqs.push({ u, A: Date.now(), r }); });
const fin = (r, how) => { const e = reqs.find((x) => x.r === r); if (e) { e.F = Date.now(); e.how = how; } };
page.on('requestfinished', (r) => fin(r, 'ok')); page.on('requestfailed', (r) => fin(r, 'failed'));
await page.route('**/*', (route) => {
  const u = new URL(route.request().url()).pathname;
  if (PAT.test(u)) { asked.set(u, (asked.get(u) || 0) + 1); if (refusing) { if (HOLD) { heldRoutes.push(route); return; } refusedN.set(u, (refusedN.get(u) || 0) + 1); lastRefusedAt.set(u, Date.now()); return route.abort(); } }
  return route.continue();
});
for (let attempt = 0; attempt < 3; attempt++) {
  await page.goto(url);
  try { await page.waitForFunction(() => window.__DTE__ && window.__ENG__ && window.__DTE__.state && window.__DTE__.state(), undefined, { timeout: 90000 }); break; } catch (e) { log('retry load', String(e).slice(0, 80)); }
}
await page.waitForTimeout(3000);
await page.evaluate(() => {
  const eng = window.__ENG__; const r3 = (v) => Math.round(v * 1000) / 1000; const P = (window.__P = {});
  P.w = () => { const s = eng.walkSim.state; return { x: r3(s.walker.x), z: r3(s.walker.z), area: s.areaId, st: s.stateId, tick: s.tick, sb: s.danger.setBackCount }; };
  P.idle = (n) => { for (let i = 0; i < n; i++) eng.stepBlockoutLive({ forward: 0, right: 0, turn: 0, run: false, yawDelta: 0, pitchDelta: 0 }, 1); return P.w(); };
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
      eng.stepBlockoutLive({ forward: 1, right: 0, turn: 0, run: true, yawDelta: yaw - w.yaw, pitchDelta: 0 }, 1);
    }
    return { done: false, moved: r3(Math.hypot(w.x - x0, w.z - z0)), ...P.w() };
  };
  P.use = () => eng.interactBlockout();
  P.mech = () => JSON.parse(JSON.stringify(eng.walkSim.state.mechanisms));
  P.loads = () => window.__DTE__.deferredLoadStatus().map((s) => s.id + ':' + (s.ready ? 'ready' : s.failed ? 'failed' + (s.failedTries ?? '') : s.triggered ? 'loading' : '-')).join(' ');
  // flagged meshes by unit: how many, how many drawn (visible with every parent), which rows are drawn
  P.flags = () => {
    eng.drawDesktopLive(false);
    const rows = eng.meshInventory(); const by = {}; const drawnRows = [];
    for (const r of rows) {
      const u = (by[r.unit] ||= { meshes: 0, shown: 0, flagged: 0, flaggedDrawn: 0 });
      u.meshes += r.meshCount; u.shown += r.visibleCount; u.flagged += r.standInCount; u.flaggedDrawn += r.visibleStandInCount;
      if (r.visibleStandInCount > 0) drawnRows.push(r.unit + '|' + (r.resolvedPartId || r.rawLabel) + ' x' + r.visibleStandInCount);
    }
    const kr = eng.scene.getObjectByName('keyroom_unit') || null;
    return { by, drawnRows };
  };
  P.hold = () => eng.blockout.getDoorHoldStats ? eng.blockout.getDoorHoldStats() : null;
  P.krShown = () => { let g = null; eng.scene.traverse((o) => { if (!g && o.userData && o.userData.unit === 'keyroom' && o.isGroup) g = o; }); if (!g) return 'no key room group'; let shown = true; for (let p = g; p; p = p.parent) if (!p.visible) shown = false; return (g.name || 'group') + ' shown=' + shown; };
});
const ev = (fn, ...args) => page.evaluate(fn, ...args);
async function settle(maxLoops = 120) {
  await ev(() => { window.__ENG__.clock.release(); });
  try {
    for (let i = 0; i < maxLoops; i++) {
      const s = await ev((stuck) => window.__DTE__.deferredLoadStatus().filter((s) => s.triggered && !s.ready && s.id !== stuck).map((s) => s.id).join(','), STUCK);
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
    if (r.moved < 0.05 && !o.noSettle) { await settle(o.settleLoops ?? 120); await ev(() => window.__ENG__.drawDesktopLive(false)); }
  }
  const w = await ev(() => window.__P.w());
  if (!o.quiet) log(`  STALL walkTo(${tx}, ${tz}) at`, JSON.stringify(w));
  return { done: false, ...w };
}
const use = async (want) => { const r = await ev(() => window.__P.use()); log(`  E -> ${r.action}${want && r.action !== want ? '  (wanted ' + want + ')' : ''}`); return r; };
const idleUntil = async (pred, max, label) => { for (let i = 0; i < max; i += 30) { if (await ev(pred)) return true; await ev(() => window.__P.idle(30)); } log('  idleUntil timed out:', label); return false; };
const askedLine = () => { const v = [...asked.entries()]; const r = [...refusedN.values()]; return `files asked ${v.length}, askings ${v.reduce((a, [, n]) => a + n, 0)}, refused ${r.reduce((a, n) => a + n, 0)}, most-asked ${v.sort((a, b) => b[1] - a[1]).slice(0, 2).map(([u, n]) => u.split('/').pop() + ' x' + n).join(', ')}`; };
const flagsLine = async () => { const f = await ev(() => window.__P.flags()); const tot = Object.values(f.by).reduce((n, u) => n + u.flaggedDrawn, 0); return `flagged meshes drawn, all units: ${tot}; rows: ${f.drawnRows.join(', ') || 'none'}`; };

await ev(() => { window.__ENG__.clock.takeOver(); });
log('start', what, JSON.stringify(await ev(() => window.__P.w())));
await walkTo(22.3992, 54.3937 + 0.6);
for (let i = 0; i < 3; i++) await use('pickup');
await walkTo(23.6, 52.95, { tol: 0.3, chunks: 8, noSettle: true, quiet: true }); for (let i = 0; i < 4; i++) { const r = await use(); if (r.action === 'light_torch') break; }
log('camp', JSON.stringify(await ev(() => { const inv = window.__ENG__.walkSim.state.tools.inventory; const o = {}; for (const k of Object.keys(inv)) o[k] = inv[k].location + (inv[k].lit ? '*' : ''); return o; })));
for (const [x, z] of [[12, 38], [4.589, 28.553], [0, 22], [0, 10], [0, 2.2]]) await walkTo(x, z);
await use('door_open');
await idleUntil(() => window.__ENG__.walkSim.state.mechanisms.tombDoorOpenProgress >= 0.86, 900, 'tomb door');
await settle();
await walkTo(0, -2);
await walkTo(-0.9, -6.6, { tol: 0.25 });
for (let i = 0; i < 8; i++) { const r = await use(); if (r.action === 'press_dart_stone_prybar' || r.action === 'none') break; }
await walkTo(-1.3, -9.5); await walkTo(0, -13); await walkTo(0, -28); await walkTo(-1.5, -29.6);
await use('light_pillars_oil');
for (const [sx, sz] of [[0.7, -32.3], [-0.6, -38.0], [0.7, -38.4], [0.7, -45.0]]) { await walkTo(sx, sz, { tol: 0.3, chunks: 20 }); await use(); await ev(() => window.__P.idle(20)); }
log('mirrors', JSON.stringify(await ev(() => { const m = window.__P.mech(); return { aligned: m.mirrorsAligned, beam: m.sunBeamHitsSeal }; })));
await walkTo(0, -47.5); await walkTo(0, -51.5);
await idleUntil(() => window.__ENG__.walkSim.state.mechanisms.pillarsFarDoorOpenProgress >= 0.86, 900, 'far door');
log('at the far door', JSON.stringify(await ev(() => window.__P.w())), 'door open', await ev(() => window.__ENG__.walkSim.state.mechanisms.pillarsFarDoorOpenProgress));
log('LOADS at the Hall of Pillars far door', await ev(() => window.__P.loads()));
const letGo = () => { refusing = false; if (HOLD) { log('  held (not refused) requests let go:', heldRoutes.length); for (const r of heldRoutes) r.continue().catch(() => {}); heldRoutes.length = 0; } };
const STUCK0 = STUCK;
await settle(60);
log('LOADS before door 3 is tried', await ev(() => window.__P.loads()));
let d3 = await walkTo(0, -54.5, { chunks: 6, noSettle: true, quiet: true });
log('PUSH at door 3 (360 ticks):', d3.done ? 'PAST' : 'HELD', 'z', d3.z, 'holds', JSON.stringify((await ev(() => window.__P.hold()) || []).filter((s) => s.holdTicks > 0).map((s) => s.id + ' ' + s.holdTicks)));
let liftedAtDoor3 = false;
if (!d3.done && what !== 'none') {
  // door 3 is held although none of its own files is refused: the refusal is lifted here so the walk can go on
  liftedAtDoor3 = true; letGo(); const t0 = Date.now(); STUCK = '';
  const ok = await settle(120);
  log('REFUSAL LIFTED AT DOOR 3: every asked section ready', ok, 'after', ((Date.now() - t0) / 1000).toFixed(1), 's;', await ev(() => window.__P.loads()));
  d3 = await walkTo(0, -54.5, { chunks: 20 });
  log('PUSH at door 3 after the files came:', d3.done ? 'PAST' : 'HELD', 'z', d3.z);
}
await walkTo(-1.2, -55.2); await use('light_bridge_oil'); await walkTo(1.2, -55.4); await use('pull_bridge_chain');
await idleUntil(() => window.__ENG__.walkSim.state.mechanisms.bridgeSwingProgress >= 0.99, 600, 'bridge swing');
await walkTo(0, -55.2);
for (let a = 0; a < 14; a++) { const r = await walkTo(0, -64.5, { bladeWait: true, chunks: 12 }); if (r.z <= -64.0) break; await ev(() => window.__P.idle(25)); }
await walkTo(0, -67.5); await use('take_key'); await walkTo(-1.4, -68.8); await use('jam_gears');
const doors = await idleUntil(() => window.__ENG__.walkSim.state.mechanisms.keyRoomDoorsLockedOpen === true, 600, 'key room doors');
log('IN THE KEY ROOM', JSON.stringify(await ev(() => window.__P.w())), 'doors locked open', doors);
log('LOADS in the Key Room, before door 4 is tried', await ev(() => window.__P.loads()));
log('FLAGS in the Key Room, before door 4 is tried:', await flagsLine());
const d4 = async () => JSON.stringify((await ev(() => window.__P.hold()) || []).filter((s) => s.id === 'door4_gallery_south').map((s) => ({ holdTicks: s.holdTicks, holdMs: s.holdMs })));
await walkTo(0, -69.3, { tol: 0.2, chunks: 10, noSettle: true, quiet: true });
let push = await walkTo(0, -71.5, { chunks: 5, noSettle: true, quiet: true });
log('PUSH 1 at door 4 (300 ticks):', push.done ? 'PAST' : 'HELD', 'z', push.z, 'door 4 hold', await d4());
log('LOADS after push 1', await ev(() => window.__P.loads()));
log('FLAGS after push 1:', await flagsLine());
// the page's own loop runs (the walker stands at the door) until every section but the refused one is ready, at most 240 s
const settled = await settle(120);
log('WAITED for the sections the door asked for:', settled ? 'all ready but the refused one' : 'NOT all ready after 240 s', '|', await ev(() => window.__P.loads()));
log('ASKED', askedLine());
push = await walkTo(0, -71.5, { chunks: 5, noSettle: true, quiet: true });
log('PUSH 2 at door 4 (300 ticks):', push.done ? 'PAST' : 'HELD', 'z', push.z, 'door 4 hold', await d4());
log('FLAGS after push 2:', await flagsLine());
if (!push.done && what !== 'none' && !liftedAtDoor3) {
  // the refusal is lifted; nothing is reloaded; the game's own next asking must bring the section and open the door
  letGo(); const t0 = Date.now();
  await ev(() => { window.__ENG__.clock.release(); });
  let ok = false;
  for (let i = 0; i < 480; i++) { ok = await ev((stuck) => window.__DTE__.deferredLoadStatus().some((s) => s.id === stuck && s.ready), STUCK0); if (ok) break; await page.waitForTimeout(250); }
  await ev(() => { window.__ENG__.clock.takeOver(); });
  log(HOLD ? 'HELD REQUESTS LET GO:' : 'REFUSAL LIFTED:', STUCK0, 'ready', ok, 'after', ((Date.now() - t0) / 1000).toFixed(1), 's;', await ev(() => window.__P.loads()));
  push = await walkTo(0, -71.5, { chunks: 5, noSettle: true, quiet: true });
  log('PUSH 3 at door 4 after the files came:', push.done ? 'PAST' : 'HELD', 'z', push.z, 'door 4 hold', await d4());
  log('FLAGS after push 3:', await flagsLine());
}
if (push.done) {
  const hall = await walkTo(0, -76, { chunks: 10, noSettle: true, quiet: true });
  log('IN THE HALL', JSON.stringify(await ev(() => window.__P.w())), hall.done ? '' : '(stopped short)');
  log('LOADS in the hall', await ev(() => window.__P.loads()));
  log('FLAGS in the hall:', await flagsLine());
}
log('END', JSON.stringify(await ev(() => window.__P.w())));
log('ERRORS', b.consoleLines.filter((l) => /pageerror/.test(l)).slice(0, 4).join(' // '));
await b.browser?.close?.(); await b.close?.();
process.exit(0);
