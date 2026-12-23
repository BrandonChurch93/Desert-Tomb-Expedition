/**
 * Key Room checks by DESKTOP KEYS on the built page (dist/, ?mode=live&tier=rough), headless Chromium.
 * Every input is a real key press or a real mouse drag sent by the browser driver (Playwright keyboard / mouse):
 *   W walks, Shift runs, a mouse drag on the picture turns the view (ArrowLeft / ArrowRight if a drag does nothing),
 *   E uses or picks up, K takes the key out of the satchel, Q lets the held thing go.
 * The page is only READ besides that (window.__DTE__.state(), sessionReport(), deferredLoadStatus(), doorHoldStats(),
 * meshInventory()); nothing is placed, stepped or set by the test. The walker walks from the Dig Camp to the Key Room.
 * HOLD=1: the requests under /assets/creatures/ are left unanswered (as on a slow link) until the door-4 hold is read.
 * No picture is taken or opened.
 */
import { launch } from '../../../tools/lib/browser.mjs';
import { serveDist } from '../../../tools/lib/serve.mjs';

const T0 = Date.now();
const secs = () => Math.round((Date.now() - T0) / 1000);
const say = (tag, text) => console.log(`[${secs()}s] ${tag} | ${text}`);
const results = [];
const result = (name, verdict, text) => { results.push({ name, verdict, text }); say(`RESULT ${verdict}`, `${name} :: ${text}`); };
const f2 = (v) => (v === null || v === undefined ? String(v) : Number(v).toFixed(2));
const f3 = (v) => (v === null || v === undefined ? String(v) : Number(v).toFixed(3));
const p3 = (p) => (p ? `[${p.map(f2).join(', ')}]` : 'none');
const HZ = 60;
const HOLD = process.env.HOLD === '1';
const BUDGET_S = Number(process.env.BUDGET_S ?? 2900);
const W = 320, H = 180, CY = 96;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (a) => Math.atan2(Math.sin(a), Math.cos(a));

const srv = await serveDist({});
const url = `${srv.url ?? `http://127.0.0.1:${srv.port ?? srv.server.address().port}/`}?mode=live&tier=rough`;
const b = await launch({ width: W, height: H });
const page = b.page;
const heldRoutes = []; let holding = HOLD;
if (HOLD) await page.route(/\/assets\/creatures\//, (route) => { if (holding) { heldRoutes.push(route); return; } return route.continue(); });
const notFound = [];
page.on('response', (r) => { if (r.status() >= 400) notFound.push(`${r.status()} ${new URL(r.url()).pathname}`); });

const rd = () => page.evaluate(() => {
  const D = window.__DTE__; const s = D.state(); const r = D.sessionReport();
  return {
    tick: s.tick, x: s.walker.x, y: s.walker.y, z: s.walker.z, yaw: s.walker.yaw, area: String(s.areaId), st: s.stateId,
    sb: s.danger.setBackCount, lastSb: s.danger.lastSetBack, m: s.mechanisms, tools: r.tools, inSession: r.inSession, presenting: r.presenting,
    msgs: r.messages.map((m) => ({ thing: m.thing, kind: m.kind, text: m.text, opacity: m.opacity })),
    sprites: r.words.filter((x) => x.visible && x.opacity > 0.02).length,
    nEv: s.events.length, ev: s.events.slice(-10),
  };
});
const loads = () => page.evaluate(() => window.__DTE__.deferredLoadStatus().map((s) => ({ id: s.id, ready: !!s.ready, triggered: !!s.triggered })));
const door4 = async () => { const h = (await page.evaluate(() => window.__DTE__.doorHoldStats())).find((x) => x.id === 'door4_gallery_south'); return h ? `door 4 hold record: ${JSON.stringify(h).slice(0, 420)}` : 'door 4: no record'; };
const flagged = async () => {
  const inv = await page.evaluate(() => window.__DTE__.meshInventory());
  const mine = inv.filter((r) => r.unit === 'keyroom');
  const sum = (k) => mine.reduce((n, r) => n + (r[k] ?? 0), 0);
  return { drawn: sum('visibleCount'), flagged: sum('visibleStandInCount'), named: mine.filter((r) => (r.visibleStandInCount ?? 0) > 0).map((r) => r.resolvedPartId ?? r.rawLabel) };
};
let worstFlagged = 0; const flaggedNames = new Set();
const readFlagged = async (label) => { const f = await flagged(); worstFlagged = Math.max(worstFlagged, f.flagged); f.named.forEach((n) => flaggedNames.add(n)); say('rows', `${label}: unit keyroom rows drawn ${f.drawn}, flagged stand-in rows drawn ${f.flagged}${f.named.length ? ` (${f.named.join(', ')})` : ''}`); return f; };

const where = (s) => `[${f2(s.x)}, ${f2(s.z)}] area ${s.area} tick ${s.tick}`;
const toolsLine = (s) => ['torch', 'prybar', 'disc', 'key'].map((id) => `${id}:${s.tools[id]?.location}${id === 'torch' ? (s.tools.torch.lit ? ',lit' : ',unlit') : ''}`).join(' ');
const keyLine = (s) => `key ${s.tools.key.location} at ${p3(s.tools.key.position)}`;
const msgs = (s) => { const live = s.msgs.filter((m) => (m.opacity ?? 1) > 0.02); return `${live.length ? live.map((m) => `"${m.text}"(${m.thing}/${m.kind}, opacity ${f2(m.opacity)})`).join(' ') : 'no messages'}; word sprites showing: ${s.sprites}`; };
const MECH_RE = /keyRoom|keyTaken/;
const short = (v) => (typeof v === 'number' ? f3(v) : Array.isArray(v) ? `[${v.map((x) => (typeof x === 'number' ? f2(x) : String(x))).join(',')}]` : JSON.stringify(v));
const keyMech = (s) => Object.entries(s.m).filter(([k]) => MECH_RE.test(k)).map(([k, v]) => `${k}=${short(v)}`).join(' ');
const diff = (a, c) => {
  const out = [];
  for (const id of Object.keys(c.tools)) if (a.tools[id]?.location !== c.tools[id].location || a.tools[id]?.lit !== c.tools[id].lit) out.push(`${id}: ${a.tools[id]?.location}${a.tools[id]?.lit ? ',lit' : ''} -> ${c.tools[id].location}${c.tools[id].lit ? ',lit' : ''}`);
  if (a.st !== c.st) out.push(`state id ${a.st} -> ${c.st}`);
  for (const k of Object.keys(c.m)) {
    const x = a.m[k], y = c.m[k];
    const plain = typeof y === 'boolean' || (Array.isArray(y) && y.every((v) => typeof v === 'boolean')) || MECH_RE.test(k);
    if (plain && JSON.stringify(x) !== JSON.stringify(y)) out.push(`${k}: ${short(x)} -> ${short(y)}`);
  }
  if (c.nEv > a.nEv) out.push(`events: ${c.ev.slice(-(Math.min(c.nEv - a.nEv, 10))).map((e) => `${e.type}${e.cue ? `/${e.cue}` : ''}@${e.tick} ${e.detail}`).join(' ; ').slice(0, 400)}`);
  if (c.sb !== a.sb) out.push(`set-backs ${a.sb} -> ${c.sb}`);
  return out.length ? out.join('; ') : 'no change';
};

// ---- real inputs -------------------------------------------------------------------------------------------------
let dragWorks = null; // null: not yet known
let drags = 0, arrowTurns = 0; const keyCounts = {};
const press = async (code) => { keyCounts[code] = (keyCounts[code] ?? 0) + 1; await page.keyboard.press(code); };
/** One or more mouse drags on the picture, `px` to the right in all (each at least 8 px, so its click is the drag's and not a use). */
const drag = async (px) => {
  let left = Math.round(px);
  while (left !== 0) {
    let d = Math.max(-280, Math.min(280, left));
    if (Math.abs(left - d) > 0 && Math.abs(left - d) < 8) d -= Math.sign(d) * 8;
    if (Math.abs(d) < 8) return;
    const x0 = d > 0 ? 20 : 300;
    await page.mouse.move(x0, CY); await page.mouse.down(); await page.mouse.move(x0 + d / 2, CY); await page.mouse.move(x0 + d, CY); await page.mouse.up();
    drags++; left -= d;
  }
};
/** Turns the walker's look to `yaw` (the game's own: forward is [-sin, -cos]) by mouse drags; by the arrow keys if a drag does nothing. */
const face = async (yaw, tol = 0.03) => {
  for (let i = 0; i < 10; i++) {
    const s = await rd(); const err = norm(yaw - s.yaw);
    if (Math.abs(err) <= tol) return Math.abs(err);
    if (dragWorks !== false) {
      await drag(-err / 0.0025); await wait(90);
      const s2 = await rd();
      if (Math.abs(norm(s2.yaw - s.yaw)) > 0.005) { if (dragWorks === null) { dragWorks = true; say('look', `a mouse drag turns the view: yaw ${f3(s.yaw)} -> ${f3(s2.yaw)} for ${Math.round(-err / 0.0025)} px`); } continue; }
      if (dragWorks === null) { await wait(250); const s3 = await rd(); if (Math.abs(norm(s3.yaw - s.yaw)) > 0.005) { dragWorks = true; continue; } dragWorks = false; say('look', 'a mouse drag did not turn the view: the arrow keys turn from here on'); }
    }
    if (dragWorks === false) {
      // ArrowRight turns right (yaw falls), ArrowLeft left (yaw rises): held until the look is there
      let code = err > 0 ? 'ArrowLeft' : 'ArrowRight';
      arrowTurns++;
      await page.keyboard.down(code);
      let prev = Math.abs(err);
      for (let k = 0; k < 400; k++) {
        await wait(20);
        const e2 = norm(yaw - (await rd()).yaw);
        if (Math.abs(e2) <= Math.max(tol, 0.05)) break;
        if (Math.abs(e2) > prev + 0.2) { await page.keyboard.up(code); code = code === 'ArrowLeft' ? 'ArrowRight' : 'ArrowLeft'; await page.keyboard.down(code); }
        prev = Math.abs(e2);
      }
      await page.keyboard.up(code);
    }
  }
  return Math.abs(norm(yaw - (await rd()).yaw));
};
const BLADE_Z = [-57.4, -58.9, -60.4, -61.9]; // src/scenes/mechanisms.ts:137
const bladePrev = [null, null, null, null]; let bladeGo = -1;
/** True while the next blade ahead is not swinging clear: its middle sin(angle)*7.45 m off the deck's line (colliders.ts:333), 1.5 m wide. */
const bladeBlocked = (s) => {
  const m = s.m;
  if (m.escapeActive || s.z > -55.0 || s.z < -64.0) return false;
  let blocked = false;
  BLADE_Z.forEach((bz, idx) => {
    if (m.bladeFallen && m.bladeFallen[idx]) return;
    const a = s.z - bz; const off = Math.abs(Math.sin(m.bladeAnglesRad[idx]) * 7.45 - s.x); const prev = bladePrev[idx]; bladePrev[idx] = off;
    if (bladeGo === idx && (a < -0.3 || a > 0.6)) bladeGo = -1;
    if (a > 0.3 && a < 0.55 && bladeGo !== idx) { if (prev !== null && off > prev && off > 1.0 && off < 1.45) bladeGo = idx; else blocked = true; }
  });
  return blocked;
};
/** W held (Shift with it when far), the look kept on the point by mouse drags, until within `tol` m of [x, z]. */
const walkTo = async (x, z, o = {}) => {
  const tol = o.tol ?? 0.3; const maxMs = (o.maxRealS ?? 150) * 1000; const run = o.run ?? true;
  let wDown = false, shDown = false; const t0 = Date.now(); let lastAt = null, lastMoveMs = Date.now(), said = false;
  const s0 = await rd(); let s = s0;
  const up = async () => { if (wDown) { await page.keyboard.up('KeyW'); wDown = false; } if (shDown) { await page.keyboard.up('ShiftLeft'); shDown = false; } };
  let done = false, why = '';
  try {
    for (;;) {
      s = await rd();
      const dx = x - s.x, dz = z - s.z, d = Math.hypot(dx, dz);
      if (d <= tol) { done = true; break; }
      if (Date.now() - t0 > maxMs) { why = `not there after ${Math.round(maxMs / 1000)} s of real time`; break; }
      if (Date.now() - T0 > BUDGET_S * 1000) { why = 'the run\'s whole time is used up'; break; }
      if (!lastAt || Math.hypot(s.x - lastAt[0], s.z - lastAt[1]) > 0.02) { lastAt = [s.x, s.z]; lastMoveMs = Date.now(); }
      else if (Date.now() - lastMoveMs > 12000 && !said) { said = true; say('  stands', `W held, no step for 12 s at ${where(s)} on the way to [${x}, ${z}] (a door's hold, a solid, or files coming); waiting on`); }
      if (o.stopIfHeldS && wDown && Date.now() - lastMoveMs > o.stopIfHeldS * 1000) { why = `held: no step for ${o.stopIfHeldS} s of real time with W down`; break; }
      if (o.bladeWait && bladeBlocked(s)) { await up(); await wait(15); lastMoveMs = Date.now(); continue; }
      const err = norm(Math.atan2(-dx, -dz) - s.yaw);
      if (Math.abs(err) > 0.45) { await up(); await face(Math.atan2(-dx, -dz), 0.05); continue; }
      if (Math.abs(err) > 0.035) await drag(-err / 0.0025);
      const wantRun = run && d > 1.6;
      if (wantRun && !shDown) { await page.keyboard.down('ShiftLeft'); shDown = true; }
      if (!wantRun && shDown) { await page.keyboard.up('ShiftLeft'); shDown = false; }
      if (!wDown) { await page.keyboard.down('KeyW'); wDown = true; keyCounts.KeyW = (keyCounts.KeyW ?? 0) + 1; }
      await wait(o.pollMs ?? 22);
    }
  } finally { await up(); }
  await wait(60);
  const s1 = await rd();
  const left = Math.hypot(x - s1.x, z - s1.z);
  if (!done) say('  STALL', `walk to [${x}, ${z}]: ${why}; at ${where(s1)}, ${f2(left)} m short`);
  return { done, why, from: s0, to: s1, left, ticks: s1.tick - s0.tick, realS: (Date.now() - t0) / 1000 };
};
const walked = (t) => `W held from [${f2(t.from.x)}, ${f2(t.from.z)}] to [${f2(t.to.x)}, ${f2(t.to.z)}] (${t.ticks} ticks, ${t.realS.toFixed(1)} s real${t.done ? '' : `, NOT there: ${t.why}, ${f2(t.left)} m short`})`;
const E = async (label) => { const a = await rd(); await press('KeyE'); await wait(140); const c = await rd(); const d = diff(a, c); if (label) say('  E', `${label}: ${d}`); return { a, c, d }; };
const K = async () => { const a = await rd(); await press('KeyK'); await wait(140); const c = await rd(); return { a, c, d: diff(a, c) }; };
const Q = async () => { const a = await rd(); await press('KeyQ'); await wait(140); const c = await rd(); return { a, c, d: diff(a, c) }; };
const until = async (pred, maxRealS, label) => { const t = Date.now(); for (;;) { const s = await rd(); if (pred(s)) return s; if (Date.now() - t > maxRealS * 1000 || Date.now() - T0 > BUDGET_S * 1000) { say('  timed out', `${label} after ${Math.round((Date.now() - t) / 1000)} s real at ${where(s)}`); return null; } await wait(150); } };
const untilTick = async (tick, maxRealS = 240) => until((s) => s.tick >= tick, maxRealS, `tick ${tick}`);
const waitLoads = async (label, skip = /scorpion|burial|escape/) => {
  const t = Date.now();
  for (;;) {
    const st = await loads(); const open = st.filter((x) => x.triggered && !x.ready && !(HOLD && holding && skip.test(x.id)));
    if (!open.length) { say('  files', `${label}: none awaited (${Math.round((Date.now() - t) / 1000)} s real); ${st.map((x) => `${x.id}:${x.ready ? 'ready' : x.triggered ? 'coming' : '-'}`).join(' ')}`); return true; }
    if (Date.now() - t > 300000) { say('  files', `${label}: still awaited after 300 s: ${open.map((x) => x.id).join(',')}`); return false; }
    await wait(1500);
  }
};
class NotReached extends Error {}
const must = (ok, what) => { if (!ok) throw new NotReached(what); };

let reached = 'the page';
try {
  await page.goto(url);
  await page.waitForFunction(() => window.__DTE__ && typeof window.__DTE__.state === 'function' && window.__DTE__.state(), undefined, { timeout: 180000 });
  await page.waitForFunction(() => !document.getElementById('loading') || !document.getElementById('loading').parentNode, undefined, { timeout: 240000 }).catch(() => say('page', 'the loading screen did not go in 240 s'));
  let s = await rd();
  say('page', `${url}; picture ${W}x${H}; ${b.chromiumInfo.browserVersion}; in session ${s.inSession}, presenting ${s.presenting} (desktop keys: no headset session); start ${where(s)} yaw ${f3(s.yaw)}; ${toolsLine(s)}; state id ${s.st}`);
  // the game's own clock against real time
  { const a = await rd(); const t = Date.now(); await wait(3000); const c = await rd(); say('clock', `${c.tick - a.tick} ticks in ${((Date.now() - t) / 1000).toFixed(2)} s of real time = ${f2((c.tick - a.tick) / HZ / ((Date.now() - t) / 1000))} of real speed (the page steps at most 4 ticks a drawn picture)`); }

  // ---- Dig Camp ------------------------------------------------------------------------------------------------
  reached = 'the Dig Camp';
  let t = await walkTo(22.3992, 54.9937, { tol: 0.3 });
  say('camp', walked(t));
  for (let i = 0; i < 6; i++) { const r = await E(`crate press ${i + 1}`); if (['torch', 'prybar', 'disc'].every((id) => r.c.tools[id].location !== 'camp_crate')) break; await wait(250); }
  t = await walkTo(23.6, 53.0, { tol: 0.2, run: false, stopIfHeldS: 6, maxRealS: 60 });
  for (let i = 0; i < 5; i++) { const r = await E('lamp press'); if (r.c.tools.torch.lit) break; await wait(250); }
  s = await rd();
  say('camp', `${walked(t)}; ${toolsLine(s)}; state id ${s.st}`);
  must(s.tools.torch.lit && s.tools.prybar.location !== 'camp_crate' && s.tools.disc.location !== 'camp_crate', `the camp's tools by keys: ${toolsLine(s)}`);
  for (const [x, z] of [[12, 38], [4.589, 28.553], [0, 22], [0, 10], [0, 2.2]]) { t = await walkTo(x, z); must(t.done, `the walk to the tomb door, leg [${x}, ${z}]: ${walked(t)}`); }
  for (let i = 0; i < 4; i++) { const r = await E('tomb door press'); if (r.c.m.doorSunDiscTurned || r.c.m.tombDoorOpenProgress > 0) break; await wait(300); }
  s = await until((q) => q.m.tombDoorOpenProgress >= 0.86, 240, 'tomb door');
  must(s, 'the tomb door did not open');
  say('tomb door', `open ${f2(s.m.tombDoorOpenProgress)} at ${where(s)}; ${toolsLine(s)}`);
  await waitLoads('past the tomb door');

  // ---- Entry Ramp ----------------------------------------------------------------------------------------------
  reached = 'the Entry Ramp';
  t = await walkTo(0, -2); must(t.done, `ramp top: ${walked(t)}`);
  t = await walkTo(-0.9, -6.6, { tol: 0.25, run: false }); must(t.done, `beside the dart stone: ${walked(t)}`);
  for (let i = 0; i < 8; i++) { const r = await E('dart stone press'); if (r.c.m.dartStonePressed) break; await wait(300); }
  s = await rd(); say('ramp', `beside the stone ${where(s)}; dart stone pressed ${s.m.dartStonePressed}; set-backs ${s.sb}`);
  for (const [x, z] of [[-1.3, -9.5], [0, -13], [0, -28]]) { t = await walkTo(x, z); must(t.done, `ramp leg [${x}, ${z}]: ${walked(t)}`); }

  // ---- Hall of Pillars -----------------------------------------------------------------------------------------
  reached = 'the Hall of Pillars';
  t = await walkTo(-1.5, -29.6, { run: false }); must(t.done, `the oil trough: ${walked(t)}`);
  for (let i = 0; i < 3; i++) { const r = await E('pillars oil press'); if (r.c.m.pillarsOilLit) break; await wait(300); }
  for (const [sx, sz] of [[0.7, -32.3], [-0.6, -38.0], [0.7, -38.4], [0.7, -45.0]]) {
    t = await walkTo(sx, sz, { tol: 0.3, run: false });
    const r = await E(`mirror stand [${sx}, ${sz}] at [${f2(t.to.x)}, ${f2(t.to.z)}]`);
    await wait(400);
  }
  s = await rd(); say('pillars', `oil lit ${s.m.pillarsOilLit}; mirrors ${JSON.stringify(s.m.mirrorsAligned)}; beam on the seal ${s.m.sunBeamHitsSeal}; ${where(s)}; set-backs ${s.sb}`);
  must(s.m.mirrorsAligned.every(Boolean), `the four mirrors by keys: ${JSON.stringify(s.m.mirrorsAligned)}`);
  t = await walkTo(0, -47.5); t = await walkTo(0, -51.5, { stopIfHeldS: 25 });
  s = await until((q) => q.m.pillarsFarDoorOpenProgress >= 0.86, 300, 'the far door of the hall');
  must(s, 'the far door of the Hall of Pillars did not open');
  await waitLoads('past the hall');

  // ---- Blade Bridge --------------------------------------------------------------------------------------------
  reached = 'the Blade Bridge';
  t = await walkTo(0, -54.5); must(t.done, `the bridge's near ledge: ${walked(t)}`);
  t = await walkTo(-1.2, -55.2, { run: false });
  for (let i = 0; i < 3; i++) { const r = await E('bridge oil press'); if (r.c.m.bridgeOilBasinLit) break; await wait(300); }
  t = await walkTo(1.2, -55.4, { run: false });
  for (let i = 0; i < 3; i++) { const r = await E('bridge chain press'); if (r.c.m.bridgeChainPulled) break; await wait(300); }
  s = await until((q) => q.m.bridgeSwingProgress >= 0.99, 300, 'the bridge swinging level');
  must(s, 'the bridge did not swing level');
  say('bridge', `oil lit ${s.m.bridgeOilBasinLit}, chain pulled ${s.m.bridgeChainPulled}, swing ${f2(s.m.bridgeSwingProgress)}; ${where(s)}; set-backs ${s.sb}`);
  t = await walkTo(0, -55.2, { run: false, tol: 0.2 });
  const sbBridge0 = (await rd()).sb;
  for (let a = 0; a < 16; a++) {
    t = await walkTo(0, -64.5, { bladeWait: true, run: false, pollMs: 8, maxRealS: 150, tol: 0.3 });
    if (t.to.z <= -64.0) break;
    await wait(500);
  }
  s = await rd();
  say('bridge', `past the blades: ${where(s)}; set-backs on the bridge ${s.sb - sbBridge0} (all so far ${s.sb}); ${toolsLine(s)}`);
  must(s.z <= -64.0, `the far ledge of the bridge: ${where(s)}`);

  // ---- Key Room ------------------------------------------------------------------------------------------------
  reached = 'the Key Room';
  await waitLoads('at the Key Room');
  t = await walkTo(0, -65.0, { run: false }); const t2 = await walkTo(0, -66.6, { run: false });
  s = await rd();
  say('room start', `the walker WALKED here by keys from the camp: ${where(s)}; state id ${s.st}; set-backs ${s.sb}; ${toolsLine(s)}; ${keyLine(s)}; words: ${msgs(s)}`);
  say('room start', `mechanisms: ${keyMech(s)}`);
  await readFlagged('room start');
  const KEY = s.tools.key.position;

  const takeKey = async (label) => {
    const tk = await walkTo(-0.6, -67.0, { run: false, tol: 0.25 });
    await face(Math.atan2(-(KEY[0] - (await rd()).x), -(KEY[2] - (await rd()).z)), 0.08);
    const before = await rd(); const lines = []; let c = before; let pre = before;
    for (let i = 0; i < 4 && c.tools.key.location === 'pedestal'; i++) { const r = await E(); lines.push(`E ${i + 1}: ${r.d}`); pre = r.a; c = r.c; if (c.tools.key.location === 'pedestal') await wait(120); }
    const ok = c.tools.key.location !== 'pedestal' && c.m.keyTaken;
    result(label, ok ? 'PASS' : 'FAIL', `${walked(tk)}; ${keyLine(before)}, the walker ${f2(Math.hypot(KEY[0] - before.x, KEY[2] - before.z))} m from it on the floor plan; words before: ${msgs(before)}; ${lines.join(' | ')}; after: ${keyLine(c)}; ${toolsLine(c)}; state id ${c.st}; the taking fell between the read before the E (tick ${pre.tick}) and the read after it (tick ${c.tick})`);
    return { ok, lo: pre.tick, tick: c.tick };
  };

  // -- cycle 1: the key taken, taken out of the satchel (K), let go (Q) before the shut far slab; words; the ceiling's set-back
  let taken = await takeKey('A1 key taken from the pedestal by E');
  must(taken.ok, 'the key was not taken by E');
  {
    const k = await K();
    const tw = await walkTo(0, -69.2, { run: false, tol: 0.2, stopIfHeldS: 6, maxRealS: 40 });
    await face(0, 0.05);
    const q = await Q();
    const dropTick = q.c.tick;
    const slabZ = -70.15;
    const kz = q.c.tools.key.position[2];
    result('a4 key let go by Q facing the shut far slab', q.c.tools.key.location === 'ground' && kz > slabZ ? 'PASS' : 'FAIL', `K: ${k.d}; ${walked(tw)}; looking at yaw ${f3(q.a.yaw)} (0 is toward the slab); far slab drop progress ${f3(q.a.m.keyRoomDoorDropProgress)}; Q: ${q.d}; ${keyLine(q.c)}: ${f2(Math.hypot(q.c.tools.key.position[0] - q.c.x, kz - q.c.z))} m from the walker, ${f2(kz - slabZ)} m short of the slab's middle plane z ${slabZ}`);
    const s35 = await untilTick(dropTick + 210);
    if (s35) result('a1 words for the key lying on the Key Room floor (desktop)', s35.msgs.some((m) => /key/i.test(m.text)) ? 'PASS' : 'FAIL', `${((s35.tick - dropTick) / HZ).toFixed(2)} s after the Q: ${msgs(s35)}; ${keyLine(s35)}; ceiling ${f3(s35.m.keyRoomCeilingDropM)} m down`);
    const n0 = q.c.sb; const trace = [];
    const sbS = await until((x) => { if (trace.length === 0 || x.tick - trace[trace.length - 1][0] >= 120) trace.push([x.tick, x.m.keyRoomCeilingDropM]); return x.sb > n0; }, 300, 'the ceiling\'s set-back');
    if (sbS) {
      const tick = sbS.lastSb && typeof sbS.lastSb.tick === 'number' ? sbS.lastSb.tick : sbS.tick;
      const sec = (tick - taken.tick) / HZ; const secHi = (tick - taken.lo) / HZ;
      result('b0 the ceiling sets the walker back (nothing done)', 'PASS', `set-back between ${sec.toFixed(2)} and ${secHi.toFixed(2)} s after the key was taken (the taking between ticks ${taken.lo} and ${taken.tick}; the set-back's ${sbS.lastSb && typeof sbS.lastSb.tick === 'number' ? 'own tick' : 'first read'} ${tick}); record ${JSON.stringify(sbS.lastSb).slice(0, 260)}; ceiling trace ${trace.map(([tk, d]) => `+${((tk - taken.tick) / HZ).toFixed(1)}s ${f3(d)}`).join(' ')}; after: ${where(sbS)}; ${keyMech(sbS)}`);
      result('a5 key lying on the floor at the set-back', sbS.tools.key.location === 'pedestal' ? 'PASS' : 'FAIL', `${keyLine(sbS)}; ${toolsLine(sbS)}; words: ${msgs(sbS)}`);
    } else result('b0 the ceiling sets the walker back (nothing done)', 'FAIL', `no set-back in 300 s of real time; ${keyMech(await rd())}`);
  }
  await readFlagged('after the set-back');

  // -- cycle 2: the key taken, out of the satchel (K), let go (Q), taken back (E), the gears jammed (E), the slabs
  await wait(400);
  s = await rd();
  if (s.z > -65.9) { await walkTo(0, -65.0, { run: false }); await walkTo(0, -66.6, { run: false }); }
  taken = await takeKey('A2 key taken again after the set-back');
  must(taken.ok, 'the key was not taken the second time');
  {
    const k = await K();
    { // within 1.8 m of the Key Room's iron holder [1.25, -66.8] (src/hands/tools.ts) with the torch in a hand: the code's own rule for Q
      const q0 = await Q(); const dH = Math.hypot(1.25 - q0.c.x, -66.8 - q0.c.z); const e0 = await E();
      result('a6 desktop Q with the key in the main hand, the torch in the other, by the iron holder', q0.c.tools.torch.location === 'rides_at' && q0.c.tools.key.location === 'main_hand' ? 'PASS' : 'FAIL', `walker ${f2(dH)} m from the holder at [1.25, -66.8] (reach 1.8 m); Q: ${q0.d}; ${keyLine(q0.c)}; E: ${e0.d}; ${toolsLine(e0.c)}`);
    }
    const wAway = await walkTo(-1.0, -67.6, { run: false, tol: 0.2, maxRealS: 40 });
    const q = await Q(); let e = await E(); const eLines = [`${walked(wAway)}; E: ${e.d}`];
    for (let i = 0; i < 2 && e.c.tools.key.location === 'ground'; i++) { await wait(150); e = await E(); eLines.push(`E: ${e.d}`); }
    result('a1 key let go on the Key Room floor by Q and taken back by E', q.c.tools.key.location === 'ground' && e.c.tools.key.location !== 'ground' ? 'PASS' : 'FAIL', `K: ${k.d}; Q: ${q.d}; ${keyLine(q.c)} (${f2(Math.hypot(q.c.tools.key.position[0] - q.c.x, q.c.tools.key.position[2] - q.c.z))} m from the walker); ${eLines.join(' | ')}; ${keyLine(e.c)}; ${toolsLine(e.c)}`);
    const tg = await walkTo(-1.4, -68.8, { run: false, tol: 0.25, maxRealS: 60 });
    const lines = []; let c = await rd(); const before = c; let preJ = c;
    for (let i = 0; i < 3 && !c.m.keyRoomGearsJammed; i++) { const r = await E(); lines.push(`E ${i + 1}: ${r.d}`); preJ = r.a; c = r.c; if (!c.m.keyRoomGearsJammed) await wait(150); }
    if (!c.m.keyRoomGearsJammed) { const kk = await K(); lines.push(`K: ${kk.d}`); const r = await E(); lines.push(`E: ${r.d}`); preJ = r.a; c = r.c; }
    const jamTick = c.tick; const sec = (jamTick - taken.lo) / HZ;
    result('b1 gears jammed by E at walking pace (W, no Shift)', c.m.keyRoomGearsJammed ? 'PASS' : 'FAIL', `${walked(tg)}; ${toolsLine(before)}; words before: ${msgs(before)}; ${lines.join(' | ')}; jam between ticks ${preJ.tick} and ${jamTick}: at most ${sec.toFixed(2)} s after the key (taken between ticks ${taken.lo} and ${taken.tick}); ceiling stopped ${f3(c.m.keyRoomCeilingDropM)} m down; MARGIN against the 20.00 s budget: at least ${(20 - sec).toFixed(2)} s (this leg had the K, Q and E of the row above in it); ${toolsLine(c)}; words after: ${msgs(c)}`);
    const trace = [];
    for (let i = 1; i <= 8; i++) { const x = await untilTick(jamTick + i * 30); if (!x) break; trace.push(`+${((x.tick - jamTick) / HZ).toFixed(1)}s door drop ${f3(x.m.keyRoomDoorDropProgress)} locked open ${x.m.keyRoomDoorsLockedOpen}`); }
    s = await rd();
    result('b3 the slabs lift after the jam', s.m.keyRoomDoorsLockedOpen ? 'PASS' : 'FAIL', `${trace.join(' | ')}; ${toolsLine(s)}; ${keyLine(s)}`);
  }
  await readFlagged('after the jam');

  // -- the fourth door
  {
    const st = await loads();
    const p0 = await walkTo(0, -69.0, { run: false, tol: 0.2 });
    const p1 = await walkTo(0, -70.9, { run: false, tol: 0.2, stopIfHeldS: 8, maxRealS: 40 });
    s = await rd();
    const heldHere = !p1.done && s.z > -69.75;
    result("c3 the fourth door's hold spot (the scorpion's files not yet come)", HOLD ? (heldHere ? 'PASS' : 'FAIL') : 'measure', `${walked(p0)}; ${walked(p1)}; ${where(s)} z ${f3(s.z)}; ${await door4()}; sections not ready: ${st.filter((x) => !x.ready).map((x) => x.id).join(',') || 'none'}; requests held unanswered ${heldRoutes.length}; words: ${msgs(s)}`);
    if (HOLD) { holding = false; const n = heldRoutes.length; for (const r of heldRoutes.splice(0)) await r.continue().catch(() => {}); say('files', `the ${n} held requests are let go`); }
    await waitLoads('the Gallery\'s files', /burial|escape/);
    const p2 = await walkTo(0, -70.9, { run: false, tol: 0.2, maxRealS: 120 });
    s = await rd();
    result('c1 the fourth door by keys, Key Room to Gallery, once the files came', s.area === '7' && s.z < -70.5 ? 'PASS' : 'FAIL', `${walked(p2)}; ${where(s)}; ${await door4()}; ${toolsLine(s)}; set-backs ${s.sb}`);
    if (s.area === '7') {
      await face(0, 0.05);
      const k = await K(); const q = await Q(); const dropTick = q.c.tick;
      const s35 = await untilTick(dropTick + 210);
      result('a2 key let go in the Gallery by Q', q.c.tools.key.location === 'ground' ? 'PASS' : 'FAIL', `K: ${k.d}; Q: ${q.d}; ${keyLine(q.c)} (${f2(Math.hypot(q.c.tools.key.position[0] - q.c.x, q.c.tools.key.position[2] - q.c.z))} m from the walker); ${s35 ? `${((s35.tick - dropTick) / HZ).toFixed(2)} s later: ${msgs(s35)}` : 'no later read'}`);
      const e = await E();
      result('a2 key taken back from the Gallery floor by E', e.c.tools.key.location !== 'ground' && e.a.tools.key.location === 'ground' ? 'PASS' : 'FAIL', `E: ${e.d}; ${keyLine(e.c)}; ${toolsLine(e.c)}; words: ${msgs(e.c)}`);
      // which thing a press takes with the key in the satchel and the bar on the belt: E (nothing rides within E's reach), K (the key)
      const e2 = await E(); const k2 = await K(); const k3 = await K();
      result('w desktop: which thing a press takes with the key in the satchel and the pry bar on the belt', /key/.test(k2.d) && e2.c.tools.prybar.location === e2.a.tools.prybar.location ? 'PASS' : 'FAIL', `before: ${toolsLine(e2.a)}; E: ${e2.d}; K: ${k2.d}; K again: ${k3.d}; after: ${toolsLine(k3.c)}`);
    }
    const b0 = await walkTo(0, -70.0, { run: false, tol: 0.2 }); const b1 = await walkTo(0, -69.0, { run: false, tol: 0.2, maxRealS: 60 });
    s = await rd();
    result('c2 the fourth door by keys, Gallery back to Key Room', s.area === '6' && s.z > -69.6 ? 'PASS' : 'FAIL', `${walked(b0)}; ${walked(b1)}; ${where(s)}; ${await door4()}; ${toolsLine(s)}; ${keyLine(s)}; set-backs ${s.sb}`);
  }
  await readFlagged('back from the Gallery');

  // -- the key let go over the shaft from the Key Room's ledge (Q lands the thing 0.75 m ahead)
  {
    const l0 = await walkTo(0, -66.6, { run: false }); const l1 = await walkTo(0, -64.7, { run: false, tol: 0.2 }); const l2 = await walkTo(1.7, -64.25, { run: false, tol: 0.15, stopIfHeldS: 6, maxRealS: 60 });
    await face(Math.PI, 0.05);
    s = await rd();
    if (s.tools.key.location === 'rides_at') await K();
    const q = await Q(); const dropTick = q.c.tick;
    const unreach = /unreach/i.test(q.c.tools.key.location) || /unreach/i.test(q.d);
    const back = await until((x) => x.tools.key.location === 'rides_at' || x.tick > dropTick + 660, 200, 'the key coming back');
    result('a3 key let go by Q over the shaft from the Key Room ledge', q.c.tools.key.location !== q.a.tools.key.location ? 'measure' : 'FAIL', `${walked(l1)}; ${walked(l2)}; looking at yaw ${f3(q.a.yaw)} (pi is toward the bridge); bridge swing ${f2(q.a.m.bridgeSwingProgress)}; Q: ${q.d}; ${keyLine(q.c)} (${f2(Math.hypot(q.c.tools.key.position[0] - q.c.x, q.c.tools.key.position[2] - q.c.z))} m from the walker; the shaft is x within 2.75, z -63.5 to -56.0, the deck x within 0.8); out of reach by the state: ${unreach}; ${back ? `${((back.tick - dropTick) / HZ).toFixed(2)} s later: ${keyLine(back)}; words: ${msgs(back)}` : 'no later read'}`);
    if (back && back.tools.key.location === 'ground') { const e = await E(); say('  E', `the key taken back from the ledge: ${e.d}`); }
  }
  await readFlagged('end');
  reached = 'the end of the Key Room rows';
} catch (err) {
  if (err instanceof NotReached) result('NOT REACHED', 'NOT RUN', `the run stopped at ${reached}: ${err.message}`);
  else result('BROKE OFF', 'NOT RUN', `at ${reached}: ${String(err && err.stack ? err.stack : err).slice(0, 600)}`);
} finally {
  try {
    const s = await rd();
    say('end', `${where(s)}; state id ${s.st}; set-backs ${s.sb}; ${toolsLine(s)}; ${keyLine(s)}; reached: ${reached}; worst flagged stand-in rows drawn in unit keyroom at any reading: ${worstFlagged}${flaggedNames.size ? ` (${[...flaggedNames].join(', ')})` : ''}`);
    say('inputs', `real key presses by code: ${JSON.stringify(keyCounts)} (KeyW counts holds); mouse drags ${drags} (${dragWorks === false ? 'did not turn the view' : 'turned the view'}); arrow-key turns ${arrowTurns}`);
  } catch (e2) { say('end', `no last read: ${String(e2).slice(0, 200)}`); }
  const errs = b.consoleLines.filter((l) => /^\[(error|pageerror)\]/.test(l));
  say('console', `${errs.length} error line(s)${errs.length ? `: ${[...new Set(errs)].slice(0, 8).join(' || ').slice(0, 900)}` : ''}; answers of 400 or more: ${notFound.length ? [...new Set(notFound)].join(', ') : 'none'}`);
  console.log('==== RESULTS ====');
  for (const r of results) console.log(`${r.verdict} | ${r.name} | ${r.text}`);
  console.log(`==== END (${secs()} s) ====`);
  await b.browser.close().catch(() => {});
  await srv.close().catch(() => {});
}
