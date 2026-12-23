/**
 * Job 494tn item 2 (lead, 12:46 AM MT Dec 23): the live rows for job 494tj under ruling 538sf, by DESKTOP KEYS on the
 * built page (dist/, ?mode=live&tier=rough), headless Chromium. No headset session at all.
 * Ruling 538sf as given by the lead: after the jam the bar stays wedged in the gears; the pull is allowed only once
 * the slabs are fully up; M35 plays once at the pull and never at the jam; the trap stays off and the doors stay open;
 * a walker who leaves without the bar can come back through Door 4 and pull it.
 * Every input is a key press or a mouse drag sent by the browser driver (Playwright keyboard / mouse): W walks, Shift
 * runs, a drag turns the view, E uses or picks up, K takes the key out of the satchel. The walker walks from the Dig
 * Camp to the Key Room; nothing is placed, stepped or set, but for this, SET BY THE TEST: the four sound packs (404
 * here, with Sound, ruling 538rn) are answered with silence so that the page's own starts of a sound can be counted
 * (see pull_lib.mjs).
 * Round 53, job 494ug (lead, 4:04 AM MT Dec 23): the same rows with the REAL sound packs (SILENT_PACK=1 for the old
 * silence), and row L: E pressed inside the lift, measured, not judged. Desktop has no choice of hand: E pulls with
 * hand 'main' (src/walk/live-step.ts, the desktop pull), so there is no left-hand pull by desktop keys to run.
 * PART=A: jam; bar drawn wedged; no pull offered during the lift; pull; bar in the pulling hand; M35 once; doors still open.
 * PART=B: jam; bar drawn wedged; no pull during the lift; leave without the bar through Door 4; come back; pull; hand; M35 once; doors.
 * No picture is taken or opened. No file of the game is edited.
 *
 *   PART=A node out/work/keyroom_r52/pull_rows_desktop.mjs
 */
import { instrument, soundRead, soundLine, m35Verdict, wedgeRead, pullWords, GEARS, JAM_STAND, drainPullWords, inLiftWords, stampLine, packLoadLine, wallTorchPoints } from '../keyroom_r55/pull_lib.mjs';
const WT = wallTorchPoints();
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
const MECH_RE = /keyRoom|keyTaken|prybar|pryBar|wedg/i;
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
      if (Math.abs(err) > 0.45) { await up(); await face(Math.atan2(-dx, -dz), 0.05); lastMoveMs = Date.now(); continue; }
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
  await instrument(page);
  // Job 494vs part B: two things set before any of the page's code runs (Gallery Hall's way, read from its tool): the
  // scene is kept for READING by code, and a timer is put round every frame call. Neither changes what is drawn or stepped.
  await page.addInitScript({ content: `window.__scenes = []; window.__THREE_DEVTOOLS__ = new EventTarget();
window.__THREE_DEVTOOLS__.addEventListener('observe', (e) => { if (e.detail && e.detail.isScene) window.__scenes.push(e.detail); });
(() => { const o = window.requestAnimationFrame.bind(window); const F = (window.__ft = { on: false, t: null, acc: 0, start: 0, work: [], gap: [], long: [] });
window.requestAnimationFrame = (cb) => o((t) => { const a0 = performance.now(); if (t !== F.t) { if (F.t !== null && F.on) { F.work.push(F.acc); F.gap.push(a0 - F.start); if (F.acc > 500 || a0 - F.start > 1000) { try { const q = window.__DTE__.state(); F.long.push([Math.round(F.acc), Math.round(a0 - F.start), q.tick, +q.walker.x.toFixed(2), +q.walker.z.toFixed(2)]); } catch (e) { F.long.push([Math.round(F.acc), Math.round(a0 - F.start), -1, 0, 0]); } } } F.t = t; F.acc = 0; F.start = a0; } try { return cb(t); } finally { F.acc += performance.now() - a0; } }); })();` });
  await page.goto(url);
  await page.waitForFunction(() => window.__DTE__ && typeof window.__DTE__.state === 'function' && window.__DTE__.state(), undefined, { timeout: 180000 });
  await page.waitForFunction(() => !document.getElementById('loading') || !document.getElementById('loading').parentNode, undefined, { timeout: 240000 }).catch(() => say('page', 'the loading screen did not go in 240 s'));
  let s = await rd();
  say('page', `${url}; picture ${W}x${H}; ${b.chromiumInfo.browserVersion}; in session ${s.inSession}, presenting ${s.presenting} (desktop keys: no headset session); start ${where(s)} yaw ${f3(s.yaw)}; ${toolsLine(s)}; state id ${s.st}`);
  // the game's own clock against real time
  { const a = await rd(); const t = Date.now(); await wait(3000); const c = await rd(); say('clock', `${c.tick - a.tick} ticks in ${((Date.now() - t) / 1000).toFixed(2)} s of real time = ${f2((c.tick - a.tick) / HZ / ((Date.now() - t) / 1000))} of real speed (the page steps at most 4 ticks a drawn picture)`); }

  // ---- Dig Camp ------------------------------------------------------------------------------------------------
  reached = 'the Dig Camp';
  // Ruling 538to row: stand nearer the sun disc than the pry bar, so that the presses take the disc, the torch, then the
  // pry bar: the bar stays in the main hand, the disc rides (crate points READ in src/hands/tools.ts INITIAL_TOOL_POSITIONS).
  let t = await walkTo(22.9, 53.6, { tol: 0.2, run: false, stopIfHeldS: 6, maxRealS: 60 });
  say('camp', walked(t));
  for (let i = 0; i < 6; i++) { const r = await E(`crate press ${i + 1}`); if (['torch', 'prybar', 'disc'].every((id) => r.c.tools[id].location !== 'camp_crate')) break; await wait(250); }
  t = await walkTo(23.6, 53.0, { tol: 0.2, run: false, stopIfHeldS: 6, maxRealS: 60 });
  for (let i = 0; i < 5; i++) { const r = await E('lamp press'); if (r.c.tools.torch.lit) break; await wait(250); }
  s = await rd();
  say('camp', `${walked(t)}; ${toolsLine(s)}; state id ${s.st}`);
  must(s.tools.torch.lit && s.tools.prybar.location !== 'camp_crate' && s.tools.disc.location !== 'camp_crate', `the camp's tools by keys: ${toolsLine(s)}`);
  must(s.tools.prybar.location === 'main_hand' && s.tools.torch.location === 'other_hand', `the 538to row needs the pry bar in the main hand and the torch in the other after the camp: ${toolsLine(s)}`);
  await page.evaluate(() => { window.__TORCH_TRAIL__ = []; window.__BAR_TRAIL__ = []; setInterval(() => { try { const r = window.__DTE__.sessionReport(); const tk = window.__DTE__.state().tick; const a = `${r.tools.torch.location},${r.tools.torch.lit ? 'lit' : 'unlit'}`; const T = window.__TORCH_TRAIL__; if (!T.length || T[T.length - 1].v !== a) T.push({ v: a, tick: tk }); const b = r.tools.prybar.location; const B = window.__BAR_TRAIL__; if (!B.length || B[B.length - 1].v !== b) B.push({ v: b, tick: tk }); } catch { /* page busy */ } }, 40); });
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
    return { ok, lo: pre.tick, tick: c.tick, before, after: c, lines: lines.join(' | ') };
  };

  // ================= job 494tn item 2: the pull rows for job 494tj, ruling 538sf ====================================
  const PART = process.env.PART === 'B' ? 'B' : 'A';
  let rows0 = null;
  const rep = () => page.evaluate(() => { const r = window.__DTE__.sessionReport(); return { tools: r.tools, things: r.things }; });
  const rowsBy = async () => { const inv = await page.evaluate(() => window.__DTE__.meshInventory()); const by = {}; for (const r of inv.filter((x) => x.unit === 'keyroom')) { const k = r.resolvedPartId ?? r.rawLabel; by[k] = (by[k] ?? 0) + (r.visibleCount ?? 0); } return { by }; };
  const drain = () => page.evaluate(() => (window.__WORDS_ALL__ ?? []).splice(0));
  const snd = () => soundRead(page);
  const uniq = (texts) => { const u = [...new Set(texts)]; return u.length ? u.map((x) => JSON.stringify(x)).join(' ') : 'none'; };
  const wedge = async () => { const r = await rep(); let x = wedgeRead(r, null, null); if (x.wedged && !x.drawn) x = wedgeRead(r, rows0, await rowsBy()); return x; };
  const inHand = (x) => /_hand$/.test(x.tools.prybar.location);
  const m35n = (q) => q.plays.filter((p) => p.cue === 'M35').length;
  const yawTo = (q, p) => Math.atan2(-(p[0] - q.x), -(p[2] - q.z));
  say('part', `PART ${PART}; desktop keys; ${soundLine(await snd())}`);
  say('packs', packLoadLine());
  const flat = (a, b2) => Math.hypot(a[0] - b2[0], a[2] - b2[2]);
  const d3 = (a, b2) => Math.hypot(a[0] - b2[0], a[1] - b2[1], a[2] - b2[2]);
  const heldBy = (x) => { const of = (loc) => ['torch', 'prybar', 'key', 'disc', 'mask'].filter((id) => x.tools[id] && x.tools[id].location === loc).map((id) => (id === 'torch' ? `torch (${x.tools.torch.lit ? 'lit' : 'unlit'})` : id)).join(' and ') || 'nothing'; return `the page's "main_hand": ${of('main_hand')}; "other_hand": ${of('other_hand')}`; };
  const wallEvents = () => page.evaluate(() => window.__DTE__.state().events.filter((x) => /wall torch/i.test(x.detail ?? '')).map((x) => `${x.type}@${x.tick} ${x.detail}`));

  const taken = await takeKey('p0 key taken from the pedestal by E (the trap starts)');
  must(taken.ok, 'the key was not taken by E');

  // ======== job 494vs part B (lead, 10:48 AM MT Dec 23): the desktop-keys way of the 16 Gallery wall torches (Gallery Hall's 494vq) ========
  const { writeFileSync } = await import('node:fs');
  const JAMP = [-1.9, -68.8];
  const dJ = (q) => Math.hypot(q.x - JAMP[0], q.z - JAMP[1]);
  const trap = (q) => `trap ${q.m.keyRoomTrapActive}, jammed ${q.m.keyRoomGearsJammed}, slab drop ${f3(q.m.keyRoomDoorDropProgress)}, ceiling down ${f3(q.m.keyRoomCeilingDropM)} m, set-backs ${q.sb}`;
  const pageErrs = () => b.consoleLines.filter((l) => /^\[(error|pageerror)\]/.test(l)).length;
  const waitTicks = async (n) => { const a = await rd(); await until((x) => x.tick - a.tick >= n, 120, null); };
  const hold4 = async () => (await page.evaluate(() => window.__DTE__.doorHoldStats())).find((x) => x.id === 'door4_gallery_south') ?? null;
  // ---- the jam at the far door (also a row of part A: about 2.0 m from the jam point), then the fourth-door hold ------
  reached = 'the jam at the far door';
  for (const [x, z] of [[0.5, -67.3], [0.5, -68.7], [0, -69.5]]) { t = await walkTo(x, z, { run: false, tol: 0.12, stopIfHeldS: 5, maxRealS: 40 }); }
  await face(Math.PI, 0.06); // toward -z: the far door
  await page.evaluate(() => { window.__D4__ = []; window.__D4T__ = setInterval(() => { try { const s = window.__DTE__.state(); const h = window.__DTE__.doorHoldStats().find((x) => x.id === 'door4_gallery_south'); const r = window.__DTE__.sessionReport(); window.__D4__.push({ tick: s.tick, z: s.walker.z, x: s.walker.x, area: String(s.areaId), drop: s.mechanisms.keyRoomDoorDropProgress, hold: h ? h.holdTicks : null, ms: h ? h.holdMs : null, words: r.messages.filter((m) => (m.opacity ?? 1) > 0.02).map((m) => m.text) }); } catch (e) { /* closing */ } }, 16); });
  const h0 = await hold4();
  let q = await rd();
  const jr = await E();
  const jamOk = jr.c.m.keyRoomGearsJammed === true;
  result('A desktop door (about 2.0 m)', jamOk ? 'JAM' : 'NO JAM', `${walked(t)}; the walker at [${f3(q.x)}, ${f3(q.z)}] area ${q.area}, ${f3(dJ(q))} m from the jam point on the floor plan, facing the far door; before: ${toolsLine(q)}; ${trap(q)}; ONE press of the E key: ${jr.d}; between the read at tick ${jr.a.tick} and the read at tick ${jr.c.tick}, ${jr.c.tick - taken.tick} ticks after the key; after: ${toolsLine(jr.c)}; ${trap(jr.c)}`);
  must(jamOk, 'the gears were not jammed by E at the far door');
  // W held into the far door from the jam on
  reached = 'the fourth door';
  const tw = await walkTo(0, -72.6, { run: false, tol: 0.3, stopIfHeldS: 60, maxRealS: 120 });
  await page.evaluate(() => clearInterval(window.__D4T__));
  {
    const tr = await page.evaluate(() => window.__D4__); const h1 = await hold4(); q = await rd();
    const jamS = tr.find((x) => x.drop < 1 && x.tick >= jr.a.tick) ?? tr[0];
    const first = tr.find((x) => x.tick >= jr.a.tick && x.z <= -69.6);
    let stop = null; for (let i = 1; i < tr.length; i++) { if (tr[i].tick > jr.c.tick && tr[i].tick > tr[i - 1].tick && Math.abs(tr[i].z - tr[i - 1].z) < 0.0005 && tr[i].z > -70.4) { stop = tr[i - 1]; break; } }
    let go = null; if (stop) for (let i = 1; i < tr.length; i++) { if (tr[i].tick > stop.tick && tr[i].z < stop.z - 0.01) { go = tr[i]; break; } }
    const thr = tr.find((x) => x.z <= -70.3); const a7 = tr.find((x) => x.area === '7');
    const heldWords = [...new Set(tr.filter((x) => stop && x.tick >= stop.tick && (!go || x.tick <= go.tick)).flatMap((x) => x.words))];
    const allWords = [...new Set(tr.flatMap((x) => x.words))];
    const lift = (x) => (x ? f3(1 - x.drop) : 'UNKNOWN');
    result('H the fourth-door hold on desktop keys', thr ? 'MEASURED' : 'NOT THROUGH', `jam_gears by ONE press of E between ticks ${jr.a.tick} and ${jr.c.tick} at [${f2(jr.a.x)}, ${f2(jr.a.z)}]; then W held toward [0, -72.6]: ${walked(tw)}; ${stop ? `the walker stood still against the slab from tick ${stop.tick} at z ${f3(stop.z)} (slab lifted ${lift(stop)} of its way, drop ${f3(stop.drop)})${go ? ` and moved on at tick ${go.tick} (slab lifted ${lift(go)}, drop ${f3(go.drop)}): held ${go.tick - stop.tick} ticks` : ' and did NOT move on in the samples'}` : 'the walker was NEVER stopped by the slab in the samples (every 16 ms of real time)'}; past the slab's line (z <= -70.3) at tick ${thr ? thr.tick : 'never'}${thr ? `: slab lifted ${lift(thr)} (drop ${f3(thr.drop)}) after ${thr.tick - jr.c.tick} ticks from the read after the jam (${thr.tick - jr.a.tick} from the read before it)` : ''}; area 7 from tick ${a7 ? a7.tick : 'never'}; the page's own door 4 hold record (door4_gallery_south): before ${h0 ? `${h0.holdTicks} ticks, ${h0.holdMs} ms` : 'no record'}, after ${h1 ? `${h1.holdTicks} ticks, ${h1.holdMs} ms` : 'no record'}; words while he stood: ${heldWords.length ? heldWords.map((x) => JSON.stringify(x)).join(' ') : 'none'}; every word from the jam to the Gallery: ${allWords.length ? allWords.map((x) => JSON.stringify(x)).join(' ') : 'none'}; now ${where(q)}; ${trap(q)}; ${toolsLine(q)}; samples ${tr.length}`);
    must(thr, 'the walker did not pass the fourth door');
  }
  // ---- back for the pry bar (so that the three ways start the Gallery alike), then the Gallery -------------------
  reached = 'the pull of the pry bar';
  await until((x) => x.m.keyRoomDoorDropProgress <= 0.0005, 120, 'the slabs up');
  t = await walkTo(-0.6, -69.2, { run: false, tol: 0.2, stopIfHeldS: 6, maxRealS: 60 });
  const t3 = await walkTo(-1.9, -68.8, { run: false, tol: 0.2, stopIfHeldS: 6, maxRealS: 60 });
  { const lines = []; let c = await rd();
    for (let i = 0; i < 4 && c.tools.prybar.location === 'gear_recess'; i++) { const r = await E(); lines.push(`E ${i + 1}: ${r.d}`); c = r.c; await wait(200); }
    result('P the pry bar pulled from the gears by E', /_hand$/.test(c.tools.prybar.location) ? 'PASS' : 'FAIL', `${walked(t)}; ${walked(t3)}; ${lines.join(' | ')}; ${toolsLine(c)}; ${trap(c)}`); }
  reached = 'the Gallery';
  await waitLoads('before the Gallery');
  const m = async () => (await rd()).m;
  const Zp = (pillar) => -77.35 - 3.5 * (pillar - 2);
  const NAME = (i) => `${i < 8 ? 'left' : 'right'} ${2 + (i % 8)}`;
  const per = Array.from({ length: 16 }, (_, i) => ({ torch: NAME(i) }));
  const fans = () => page.evaluate(() => {
    const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
    const out = Array.from({ length: 16 }, () => ({ cards: 0, cardsShown: 0, fan: false, light: null, intensity: null }));
    const ix = (side, pillar) => (side === 'left' ? 0 : 8) + (Number(pillar) - 2);
    for (const sc of window.__scenes) sc.traverse((o) => {
      if (o.isLight) { const k = /^gallery_torch_light_(left|right)_(\d)$/.exec(o.name || ''); if (k) { const r = out[ix(k[1], k[2])]; r.light = shown(o) && o.intensity > 0; r.intensity = o.intensity; } return; }
      if (!o.isMesh) return;
      for (let p = o; p; p = p.parent) { const k = /^gallery_air_fan_(left|right)_(\d)$/.exec(p.name || ''); if (k) { const r = out[ix(k[1], k[2])]; r.cards += 1; if (shown(o)) r.cardsShown += 1; break; } }
    });
    for (const r of out) r.fan = r.cards > 0 && r.cardsShown === r.cards;
    return { scenes: window.__scenes.length, out };
  });
  const ftStart = () => page.evaluate(() => { const F = window.__ft; F.work = []; F.gap = []; F.long = []; F.t = null; F.on = true; });
  const ftRead = () => page.evaluate(() => { const F = window.__ft; F.on = false; const st = (x) => { if (!x.length) return null; const y = x.slice().sort((p, q2) => p - q2); return { n: y.length, max: +y[y.length - 1].toFixed(1), p95: +y[Math.floor(y.length * 0.95)].toFixed(1), med: +y[y.length >> 1].toFixed(1), over1s: y.filter((v) => v > 1000).length }; }; return { work: st(F.work), gap: st(F.gap), long: F.long.slice(0, 60) }; });
  const fsLine = (x) => (x ? `slowest ${x.max} ms, 95 in 100 under ${x.p95} ms, middle ${x.med} ms, ${x.n} frames, ${x.over1s} over 1,000 ms` : 'UNKNOWN (no frame seen by the timer)');
  const longLine = (ft) => (ft.long.length ? ft.long.map((l) => `${l[0]}/${l[1]} ms at tick ${l[2]} [${l[3]}, ${l[4]}]`).join('; ') : 'none');
  const go = async (run, ...points) => { let g = null; for (const p of points) { g = await walkTo(p[0], p[1], { run, tol: 0.3, stopIfHeldS: 30, maxRealS: 150 }); if (!g.done) { await wait(1000); g = await walkTo(p[0], p[1], { run, tol: 0.3, stopIfHeldS: 30, maxRealS: 150 }); } if (!g.done) { say('  NOT REACHED', `[${p}]: ${walked(g)}`); return g; } } return g; };
  {
    const a = await rd();
    const g = await go(false, [0, -71.0], [0, -72.6]);
    q = await rd();
    const ent = q.ev.concat(await page.evaluate(() => window.__DTE__.state().events.filter((x) => x.type === 'state' && /gallery_entry/.test(x.detail ?? '')))).find((x) => /gallery_entry/.test(x.detail ?? ''));
    result('R1 the doorway from the Key Room', q.area === '7' && g.done ? 'PASS' : 'FAIL', `${walked(g)}; ${where(q)}; state id ${q.st}; gallery_entry ${ent ? `at tick ${ent.tick}` : 'not in the events'}; ${toolsLine(q)}; set-backs ${q.sb}`);
    must(q.area === '7', 'not in the Gallery');
  }
  { const f = await fans(); say('scene', `scenes kept for reading ${f.scenes}; before any torch: fans with cards ${f.out.filter((x) => x.cards > 0).length} of 16, fans shown ${f.out.filter((x) => x.fan).length}, wall lights on ${f.out.filter((x) => x.light === true).length}; lit flags ${JSON.stringify((await m()).galleryTorchesLit)}`); }
  const s2 = await rd(); const tG = s2.tick; const sb2 = s2.sb;
  const lightOne = async (side, pillar, standZ) => {
    const idx = (side === 'left' ? 0 : 8) + (pillar - 2); const sx = side === 'left' ? -1 : 1; const tz = Zp(pillar);
    let c = await rd(); const was = c.m.galleryTorchesLit[idx] === true; let lit = was; let tries = 0; const met = []; let litTick = null; let stood = null; let pressLine = '';
    while (!lit && tries < 2) {
      const g = await go(false, [sx * (pillar >= 8 || tries === 1 ? 2.3 : 1.2), tries === 1 ? tz : (standZ ?? tz)]);
      const a0 = await rd();
      await face(Math.atan2(-(sx * 3.4 - a0.x), -(tz - a0.z)), 0.05);
      const r = await E(); tries += 1; c = r.c;
      lit = c.m.galleryTorchesLit[idx] === true;
      stood = `[${f2(r.a.x)}, ${f2(r.a.z)}], ${f2(Math.hypot(sx * 3.4 - r.a.x, tz - r.a.z))} m from its fire point on the floor plan`;
      pressLine = r.d;
      if (lit) litTick = c.tick;
      else { const line = `try ${tries}: stood ${stood}, facing it${g.done ? '' : ' (the stand was NOT reached)'}; what ONE press of E changed: ${r.d}; creature out ${r.a.m.scorpionEmerged} -> ${c.m.scorpionEmerged}, its hits ${r.a.m.scorpionHitsTaken} -> ${c.m.scorpionHitsTaken}, set-backs ${r.a.sb} -> ${c.sb}; ${toolsLine(c)}; words: ${msgs(c)}`; met.push(line); say('  torch', `${NAME(idx)} NOT lit, ${line}`); await waitTicks(30); }
    }
    await waitTicks(30);
    const f = (await fans()).out[idx]; const c2 = await rd();
    per[idx] = { ...per[idx], lit, alreadyLit: was, tries, litTick, stood, press: pressLine, fanAfterTouch: f.fan, cardsAfterTouch: `${f.cardsShown} of ${f.cards}`, lightAfterTouch: f.light, met, creatureOut: c2.m.scorpionEmerged, sb: c2.sb };
    say('  torch', `${NAME(idx)}: ${lit ? `lit on touch ${tries}${was ? ' (was lit already)' : ''} at tick ${litTick}` : 'NOT LIT'}; stood ${stood}; E: ${pressLine}; 30 ticks on: fan ${f.fan ? 'shown' : 'NOT shown'} (${f.cardsShown} of ${f.cards} cards), wall light ${f.light}; creature out ${c2.m.scorpionEmerged}; set-backs ${c2.sb}`);
    return lit;
  };
  reached = 'the 16 wall torches';
  await ftStart(); const wV1 = Date.now();
  for (const pillar of [2, 3, 4, 5, 6]) { await lightOne('left', pillar); await lightOne('right', pillar); }
  await lightOne('right', 7, -94.4);
  await lightOne('left', 7, -94.4);
  for (const pillar of [8, 9]) { await lightOne('left', pillar); await lightOne('right', pillar); }
  await waitTicks(60);
  {
    const c = await rd(); const f = (await fans()).out; const flags = c.m.galleryTorchesLit;
    for (let i = 0; i < 16; i++) per[i] = { ...per[i], lit16: flags[i] === true, fan16: f[i].fan, cards: `${f[i].cardsShown} of ${f[i].cards}`, light16: f[i].light, intensity16: f[i].intensity };
    const n = flags.filter(Boolean).length; const nf = f.filter((x) => x.fan).length;
    const ft1 = await ftRead();
    say('frames V1', `while the 16 were being lit (wall time ${f2((Date.now() - wV1) / 1000)} s; this machine, software drawing, rough tier ${W}x${H}: NOT a GPU figure and NOT a Quest 3 figure): the page's work in a frame: ${fsLine(ft1.work)}; frame to frame: ${fsLine(ft1.gap)}; long frames (work/gap ms, tick, where): ${longLine(ft1)}`);
    result('V1 all 16 wall torches lit, each fan shown', n === 16 && nf === 16 ? 'PASS' : 'FAIL', `${c.tick - tG} ticks from tick ${tG}; lit ${n} of 16${n < 16 ? ` (not lit: ${flags.map((v, i) => (v ? null : NAME(i))).filter(Boolean).join(', ')})` : ''}; light fan shown ${nf} of 16${nf < 16 ? ` (not shown: ${f.map((x, i) => (x.fan ? null : NAME(i))).filter(Boolean).join(', ')})` : ''}; second tries: ${per.filter((p) => p.tries === 2).map((p) => p.torch).join(', ') || 'none'}; wall lights on ${f.filter((x) => x.light === true).length} of 16; set-backs during it ${c.sb - sb2}; creature out ${c.m.scorpionEmerged}, hits ${c.m.scorpionHitsTaken}; ${toolsLine(c)}; ${where(c)}`);
  }
  // ---- V2: one set-back by the creature: the torch stood in the iron holder by Q, then he walks to the creature -------
  reached = 'the set-back';
  {
    const HOLDER = [-3.3, -73.0]; const dH = (x) => Math.hypot(x.x - HOLDER[0], x.z - HOLDER[1]);
    await go(true, [-1.2, -90.0], [-1.2, -78.0]);
    for (let i = 0; i < 4; i++) { const g = await go(false, [-2.2, -73.0]); if (g && g.done) break; }
    let qa = await rd(); let qr = { a: qa, c: qa, d: `NOT PRESSED: the walker is ${f2(dH(qa))} m from the iron holder, farther than the 1.8 m of config/showcase.json reach.ironHolderDesktopM` };
    if (dH(qa) <= 1.75) qr = await Q();
    say('  Q', `the torch into the iron holder, the walker ${f2(dH(qa))} m from it at ${where(qr.a)}: ${qr.d}; ${toolsLine(qr.c)}`);
    const s0 = await rd(); const t0 = s0.tick;
    await go(true, [-1.2, -78.0], [-1.2, -88.0]);
    let c = await rd(); let got = c.sb > s0.sb; let dStood = null;
    for (let lap = 0; lap < 6 && !got; lap++) {
      c = await rd(); const sp = c.m.scorpionPosition; const dx = c.x - sp[0]; const dz = c.z - sp[2]; const dl = Math.hypot(dx, dz) || 1;
      await walkTo(sp[0] + (dx / dl) * 2.2, sp[2] + (dz / dl) * 2.2, { run: false, tol: 0.2, stopIfHeldS: 5, maxRealS: 40 });
      c = await rd(); dStood = Math.hypot(c.x - c.m.scorpionPosition[0], c.z - c.m.scorpionPosition[2]);
      const u = await until((x) => x.sb > s0.sb, 25, null); if (u) { got = true; }
    }
    c = await rd();
    result('V2 one set-back by the creature', got ? 'PASS' : 'FAIL', `${c.tick - t0} ticks from the torch's let-go; torch ${s0.tools.torch.location}${s0.tools.torch.lit ? ', lit' : ''} (Q stood it in the iron holder: ${qr.d}); stood ${dStood === null ? '-' : f2(dStood)} m from the creature; set-backs ${s0.sb} -> ${c.sb}; the set-back: ${JSON.stringify(c.lastSb).slice(0, 260)}; the walker is put at ${where(c)}, state id ${c.st}; creature out ${c.m.scorpionEmerged}; ${toolsLine(c)}`);
    await waitTicks(60);
    const c1 = await rd(); const f = (await fans()).out; const flags = c1.m.galleryTorchesLit;
    if (got) for (let i = 0; i < 16; i++) per[i] = { ...per[i], litAfterSetBack: flags[i] === true, fanAfterSetBack: f[i].fan, lightAfterSetBack: f[i].light };
    const n1 = flags.filter(Boolean).length; const nf = f.filter((x) => x.fan).length;
    result('V3 the 16 still lit and fans shown 60 ticks after the set-back', got && n1 === 16 && nf === 16 ? 'PASS' : 'FAIL', `${got ? '' : 'NO SET-BACK TAKEN; '}lit ${n1} of 16${n1 < 16 ? ` (out: ${flags.map((v, i) => (v ? null : NAME(i))).filter(Boolean).join(', ')})` : ''}; light fan shown ${nf} of 16${nf < 16 ? ` (not shown: ${f.map((x, i) => (x.fan ? null : NAME(i))).filter(Boolean).join(', ')})` : ''}; wall lights on ${f.filter((x) => x.light === true).length}; read at tick ${c1.tick}`);
  }
  // ---- V4: the walk through the Gallery with all that is lit ------------------------------------------------------
  reached = 'the walk with the torches lit';
  {
    for (let i = 0; i < 4; i++) { const g = await go(false, [-2.2, -73.0]); if (g && g.done) break; }
    await face(Math.PI / 2, 0.08); // toward -x: the iron holder
    let c = await rd(); const lines = [];
    for (let i = 0; i < 3 && !/_hand$/.test(c.tools.torch.location); i++) { const r = await E(); lines.push(`E ${i + 1}: ${r.d}`); c = r.c; await wait(200); }
    say('  E', `the torch out of the iron holder at ${where(c)}: ${lines.join(' | ') || 'no press needed'}; ${toolsLine(c)}`);
    const a = await rd(); const e0 = pageErrs(); const legs = [];
    await ftStart();
    const w0 = Date.now();
    for (const p of [[-1.2, -76.0], [-1.2, -90.0], [-2.3, -98.8], [-2.3, -101.5], [-2.3, -98.8], [-1.2, -90.0], [0, -74.0]]) { const g = await walkTo(p[0], p[1], { run: false, tol: 0.35, stopIfHeldS: 30, maxRealS: 200 }); legs.push(`[${f2(g.to.x)}, ${f2(g.to.z)}]${g.done ? '' : ' HELD'}`); }
    const wall = (Date.now() - w0) / 1000;
    const ft = await ftRead();
    c = await rd(); const f = (await fans()).out; const flags = c.m.galleryTorchesLit;
    const fs = fsLine;
    result('V4 the walk through the Gallery with the wall torches lit', 'READ', `${c.tick - a.tick} ticks; lit ${flags.filter(Boolean).length} of 16, fans shown ${f.filter((x) => x.fan).length}; legs ${legs.join(' -> ')}; page errors in the walk ${pageErrs() - e0}; the page's work in a frame (this machine, software drawing, rough tier ${W}x${H}, the page's own loop: NOT a GPU figure and NOT a Quest 3 figure): ${fs(ft.work)}; frame to frame: ${fs(ft.gap)}; long frames (work/gap ms, tick, where): ${longLine(ft)}; wall time ${f2(wall)} s; set-backs ${a.sb} -> ${c.sb}; creature out ${c.m.scorpionEmerged}; ${toolsLine(c)}; ${where(c)}`);
  }
  for (const p of per) say('TORCH', `${p.torch} | ${p.lit16 ? `lit, touch ${p.tries}` : 'NOT LIT'} | fan ${p.fan16 ? 'shown' : 'NOT SHOWN'}, ${p.cards} cards | wall light ${p.light16 === true ? 'on' : p.light16 === false ? 'OFF' : 'no light found'} | after the set-back ${p.litAfterSetBack === undefined ? 'not reached' : p.litAfterSetBack ? 'still lit' : 'OUT'} | fan after ${p.fanAfterSetBack === undefined ? 'not reached' : p.fanAfterSetBack ? 'shown' : 'NOT SHOWN'} | ${p.met && p.met.length ? p.met.join(' ;; ') : (p.lit16 ? `stood ${p.stood}` : '-')}`);
  writeFileSync(new URL(`./partB-desktop-${process.env.TAG ?? 'run'}.json`, import.meta.url), JSON.stringify({ way: 'desktop keys', per, results }, null, 1));
  reached = 'the end of part B';
} catch (err) {
  if (err && err.keyDone) { /* the key row ends the run */ }
  else if (err instanceof NotReached) result('NOT REACHED', 'NOT RUN', `the run stopped at ${reached}: ${err.message}`);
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


