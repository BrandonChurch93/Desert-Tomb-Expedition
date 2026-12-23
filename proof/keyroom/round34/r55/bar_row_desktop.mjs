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
import { instrument, soundRead, soundLine, m35Verdict, wedgeRead, pullWords, GEARS, JAM_STAND, drainPullWords, inLiftWords, stampLine, packLoadLine, wallTorchPoints } from './pull_lib.mjs';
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
  await instrument(page);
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
  { // ---- row R (ruling 538to): desktop, the lit torch in one hand and the pry bar in the other at the key -----------
    const tl = (x) => `torch ${x.tools.torch.location}, ${x.tools.torch.lit ? 'lit' : 'UNLIT'}; pry bar ${x.tools.prybar.location}`;
    const reads = []; const t0k = Date.now();
    for (const sec of [1, 2]) { while (Date.now() - t0k < sec * 1000) await wait(50); reads.push({ sec, q: await rd() }); }
    const b0 = taken.before; const c0 = taken.after;
    const all = [b0, c0, ...reads.map((x) => x.q)];
    const loc0 = b0.tools.torch.location; const bar0 = b0.tools.prybar.location;
    const bothFull = /_hand$/.test(loc0) && /_hand$/.test(bar0) && loc0 !== bar0;
    const torchStays = all.every((x) => x.tools.torch.location === loc0 && x.tools.torch.lit === true);
    const barRides = [c0, ...reads.map((x) => x.q)].every((x) => x.tools.prybar.location === 'rides_at');
    const keyRides = [c0, ...reads.map((x) => x.q)].every((x) => x.tools.key.location === 'rides_at');
    result('R ruling 538to, the take: E at the key with the lit torch in one hand and the pry bar in the other', bothFull && torchStays && barRides && keyRides ? 'PASS' : 'FAIL',
      `before E (tick ${b0.tick}): ${heldBy(b0)}; ${tl(b0)}; ${keyLine(b0)} || ${taken.lines} || after E (tick ${c0.tick}): ${heldBy(c0)}; ${tl(c0)}; ${keyLine(c0)} || ${reads.map((x) => `+${x.sec} s real (tick ${x.q.tick}): ${heldBy(x.q)}; ${tl(x.q)}; key ${x.q.tools.key.location}; set-backs ${x.q.sb}; slab drop ${f3(x.q.m.keyRoomDoorDropProgress)}`).join(' || ')} || both hands full before: ${bothFull}; the torch in "${loc0}" and lit at all ${all.length} reads: ${torchStays}; the pry bar at "rides_at" (its riding place) at every read after E: ${barRides}; the key at "rides_at" (the satchel): ${keyRides}`);
    // the bar again: the desktop has no key that draws a riding thing (READ: src/ui/desktop-controls.ts binds E, Q, K, R and the click; src/walk/live-step.ts takes a riding thing only for a hand). Each desktop key that could answer is pressed once and read.
    const tries = [];
    tries.push('E NOT pressed here in this run: in run 1 (key1-bar log) E pressed at the pedestal jammed the gears from there with the riding bar (the desktop jam reaches 3.5 m, READ src/walk/live-step.ts line 1229), which shifted rows 1 to 6; here the walker goes to the gears first, as in the pull rows of job 494ug');
    tries.push('Q (the let-go key) NOT pressed: READ in src/walk/live-step.ts dropHeldLive: with the main hand empty Q lets go of what the other hand holds, that is the torch, which would spoil the torch reading');
    const q2 = await rd();
    result('R2 ruling 538to, no desktop key draws a riding thing into a hand', 'READ', `${tries.join(' || ')} || then (tick ${q2.tick}): ${heldBy(q2)}; ${tl(q2)}; the bar ${/_hand$/.test(q2.tools.prybar.location) ? 'IS in a hand' : 'is NOT in a hand'}; the rows below go on to the gears with it`);
  }
  rows0 = await rowsBy(); const sb0 = (await rd()).sb;
  // ---- row 1: the jam --------------------------------------------------------------------------------------------
  const tg = await walkTo(-1.4, -68.8, { run: false, tol: 0.25, maxRealS: 60 });
  const jl = []; let c = await rd(); const before = c; let preJ = c;
  await drain(); await drainPullWords(page);
  for (let i = 0; i < 3 && !c.m.keyRoomGearsJammed; i++) { const r = await E(); jl.push(`E ${i + 1}: ${r.d}`); preJ = r.a; c = r.c; if (!c.m.keyRoomGearsJammed) await wait(150); }
  if (!c.m.keyRoomGearsJammed) { const kk = await K(); jl.push(`K: ${kk.d}`); const r = await E(); jl.push(`E: ${r.d}`); preJ = r.a; c = r.c; }
  const jamTick = preJ.tick;
  // ---- inside the lift: two E presses, the bar read --------------------------------------------------------------
  const repL = c.m.keyRoomGearsJammed ? await rep() : null; const sndL0 = (await snd()).plays.length;
  const e1 = c.m.keyRoomGearsJammed ? await E() : null;
  const sndL1 = (await snd()).plays.slice(sndL0); const evL1 = await wallEvents();
  const w1 = await wedge(); const s1 = await rd();
  const e2 = c.m.keyRoomGearsJammed ? await E() : null;
  const wL = await wedge();
  const sJ = await snd();
  result('1 jam: the gears jammed by E', c.m.keyRoomGearsJammed ? 'PASS' : 'FAIL', `${walked(tg)}; ${toolsLine(before)}; words before: ${msgs(before)}; ${jl.join(' | ')}; jam between ticks ${preJ.tick} and ${c.tick}: at most ${((c.tick - taken.lo) / HZ).toFixed(2)} s after the key; at once: ${toolsLine(c)}; ${keyMech(c)}; set-backs ${c.sb} (were ${sb0}); ${soundLine(sJ, jamTick - 3)}`);
  must(c.m.keyRoomGearsJammed, 'the gears were not jammed by E');
  const up = await until((x) => x.m.keyRoomDoorDropProgress <= 0.0005, 40, 'the slabs fully up');
  must(up, 'the slabs did not come fully up in 40 s');
  const liftTexts = await drain(); const liftStamped = await drainPullWords(page); const sL = await snd();
  const w2 = await wedge();
  result('2 the bar drawn wedged in the gears', w1.wedged && w1.drawn && w2.wedged && w2.drawn ? 'PASS' : 'FAIL', `inside the lift (tick ${s1.tick}, slab drop ${f3(s1.m.keyRoomDoorDropProgress)}): ${w1.line}; ${toolsLine(s1)} || once the slabs were up (tick ${up.tick}, slab drop ${f3(up.m.keyRoomDoorDropProgress)}): ${w2.line}; ${toolsLine(up)}`);
  {
    const p1 = e1.c.m.keyRoomDoorDropProgress; const p2 = e2.c.m.keyRoomDoorDropProgress;
    const inLift = p1 > 0.0005;
    const took = (x) => !inHand(x.a) && inHand(x.c);
    const offered = inLiftWords(liftStamped).map((q) => q.t);
    const msgL = [...e1.c.msgs, ...e2.c.msgs, ...s1.msgs].filter((x) => /pull|free/i.test(x.text)).map((x) => x.text);
    const ok = !took(e1) && !(p2 > 0.0005 && took(e2)) && wL.wedged && offered.length === 0 && msgL.length === 0 && m35n(sL) === 0;
    result('3 no pull offered during the lift', !inLift ? 'NOT REACHED' : (ok ? 'PASS' : 'FAIL'), `E pressed at slab drop ${f3(e1.a.m.keyRoomDoorDropProgress)} (read after: ${f3(p1)}, ${inLift ? 'inside the lift' : 'the lift was OVER'}): ${e1.d}; E pressed again at slab drop ${f3(e2.a.m.keyRoomDoorDropProgress)} (read after: ${f3(p2)}${p2 > 0.0005 ? ', inside the lift' : ', the lift was over: not counted'}): ${e2.d}; after them ${wL.line}; texts drawn from the jam's E to the top of the lift (${((up.tick - jamTick) / HZ).toFixed(2)} s): ${uniq(liftTexts)}; texts with "pull" or "free", each stamped on the page with the tick and slab drop of its own frame: ${stampLine(liftStamped)}; of them drawn while the slab drop was above 0: ${uniq(offered)}; messages with "pull" or "free": ${uniq(msgL)}; M35 started so far: ${m35n(sL)}; ${soundLine(sL, jamTick - 3)}`);
  }
  {
    const far = WT.torch_far_wall; const right = WT.torch_right_wall; const a = e1.a; const c1 = e1.c;
    const inLift = c1.m.keyRoomDoorDropProgress > 0.0005;
    const lit = JSON.stringify(a.m.keyRoomWallTorchesLit) !== JSON.stringify(c1.m.keyRoomWallTorchesLit);
    const wk = [a.x, a.y, a.z]; const bar = a.tools.prybar.position;
    const tb = repL && repL.things && repL.things.torch && repL.things.torch.box ? [(repL.things.torch.box[0] + repL.things.torch.box[3]) / 2, (repL.things.torch.box[1] + repL.things.torch.box[4]) / 2, (repL.things.torch.box[2] + repL.things.torch.box[5]) / 2] : null;
    const aim = (pt) => { const dx = pt[0] - a.x; const dz = pt[2] - a.z; const yawTo2 = Math.atan2(-dx, -dz); return Math.abs(norm(yawTo2 - a.yaw)) * 180 / Math.PI; };
    result('L E pressed inside the lift (job 494ug item 3: measured, not judged)', !inLift ? 'NOT REACHED' : (lit ? 'MEASURED: the press LIT a wall torch' : 'MEASURED: the press lit NO wall torch'), far && right ? `E fell between tick ${a.tick} (slab drop ${f3(a.m.keyRoomDoorDropProgress)}) and tick ${c1.tick} (slab drop ${f3(c1.m.keyRoomDoorDropProgress)}); what changed: ${e1.d}; held before the press: ${heldBy(a)}; desktop keys have no hand point: the walker stood at [${f2(a.x)}, ${f2(a.z)}], view yaw ${f3(a.yaw)}; walker to the bar's point ${p3(bar)} (the page's own point for the pry bar, place "${a.tools.prybar.location}"): ${f2(flat(wk, bar))} m on the floor plan, ${aim(bar).toFixed(0)} degrees off the middle of the view; walker to the far wall torch's flame ${p3(far)}: ${f2(flat(wk, far))} m on the floor plan, ${aim(far).toFixed(0)} degrees off the view; to the right wall torch's flame ${p3(right)}: ${f2(flat(wk, right))} m (the press's reach to a wall torch is 2.0 m on the floor plan, KEYROOM_WALL_TORCH_REACH_M); ${f2(Math.hypot(JAM_STAND[0] - a.x, JAM_STAND[1] - a.z))} m from the jam's stand [${JAM_STAND.join(', ')}]; the held torch's own mesh ${tb ? `at ${p3(tb)}, ${f2(d3(tb, far))} m from the far wall torch's flame` : 'not read'}; keyRoomWallTorchesLit ${JSON.stringify(a.m.keyRoomWallTorchesLit)} before, ${JSON.stringify(c1.m.keyRoomWallTorchesLit)} after; every wall torch event so far: ${evL1.length ? evL1.join(' ; ') : 'none'}; sounds the page started with it: ${sndL1.filter((q) => !q.loop).map((q) => `${q.cue}@${q.tick}`).join(' ') || 'none'}; messages after: ${msgs(c1)}; the second E (slab drop ${f3(e2.a.m.keyRoomDoorDropProgress)}): ${e2.d}; texts with pull, free, slab, wait or lift, stamped: ${stampLine(liftStamped)}` : 'the wall torches\' flame points could not be read from src/world/keyroom/spec.ts');
  }
  await wait(500);
  { const x = await rd(); const tx = await drain(); say('slabs up', `0.5 s after the top of the lift: texts drawn: ${uniq(tx)}; with "pull" or "free": ${uniq(pullWords(tx))}; ${msgs(x)}; ${keyMech(x)}`); }
  const ceil0 = (await rd()).m.keyRoomCeilingDropM;

  let leftLine = '';
  if (PART === 'B') {
    // ---- row 8: leave without the bar through Door 4, come back ---------------------------------------------------
    const o0 = await walkTo(0, -69.3, { run: false, tol: 0.2, maxRealS: 40 });
    const o1 = await walkTo(0, -71.2, { run: false, tol: 0.25, maxRealS: 60 });
    await wait(500);
    let x = await rd(); const wG = await wedge(); const sG = await snd();
    result('8a left through Door 4 without the bar', x.area === '7' && x.z < -70.5 && wG.wedged && m35n(sG) === 0 ? 'PASS' : 'FAIL', `${walked(o0)}; ${walked(o1)}; ${where(x)}; ${toolsLine(x)}; ${wG.line} (from the Gallery the Key Room may not be drawn: the mesh is read, not asked for); ${keyMech(x)}; ${await door4()}; set-backs ${x.sb}; M35 started so far: ${m35n(sG)}`);
    const b0 = await walkTo(0, -69.3, { run: false, tol: 0.2, maxRealS: 60 });
    const b1 = await walkTo(-1.4, -68.8, { run: false, tol: 0.25, maxRealS: 60 });
    x = await rd(); const wK = await wedge();
    result('8b came back through Door 4 to the gears', x.area === '6' && x.z > -69.6 && wK.wedged && wK.drawn ? 'PASS' : 'FAIL', `${walked(b0)}; ${walked(b1)}; ${where(x)}; ${wK.line}; ${keyMech(x)}; ${await door4()}; set-backs ${x.sb}`);
    leftLine = ' after coming back';
  }

  // ---- rows 4 to 7: the pull, the hand, the sound, the doors ------------------------------------------------------
  await drain();
  const pl = { got: false, lines: [], lo: null, hi: null, hand: null };
  const tryE = async (what) => { const was = (await wedge()).wedged; const x = await E(); pl.lines.push(`${what}: the bar ${was ? 'wedged' : `NOT wedged ("${x.a.tools.prybar.location}")`} before; words before: ${msgs(x.a)}; E: ${x.d}`); if (was && !inHand(x.a) && inHand(x.c)) { pl.got = true; pl.lo = x.a.tick; pl.hi = x.c.tick; pl.hand = x.c.tools.prybar.location; } };
  await tryE('E where he stands');
  if (!pl.got) { const q = await rd(); await face(yawTo(q, GEARS), 0.06); await tryE("E looking at the gears' point"); }
  if (!pl.got) { const t = await walkTo(-2.1, -68.9, { run: false, tol: 0.25, maxRealS: 20, stopIfHeldS: 4 }); const q = await rd(); await face(yawTo(q, GEARS), 0.06); await tryE(`E nearer the gears (${walked(t)})`); }
  await wait(700);
  let x = await rd(); const sP = await snd(); const rP = await rep();
  result(`${PART === 'B' ? '8c' : '4'} pull${leftLine}: the bar pulled free of the gears by E`, pl.got ? 'PASS' : 'FAIL', `${pl.lines.join(' || ')}; ${pl.got ? `the pull fell between ticks ${pl.lo} and ${pl.hi}` : 'NO pull of a wedged bar happened'}; 0.7 s on: ${toolsLine(x)}; ${keyMech(x)}; texts drawn: ${uniq(await drain())}`);
  result('5 the bar in the pulling hand', pl.got && inHand(x) ? 'PASS' : 'FAIL', `${pl.got ? '' : 'NO pull of a wedged bar happened; '}desktop has no pulling hand of its own: the page's place for the pry bar is "${x.tools.prybar.location}"; ${wedgeRead(rP, null, null).line}`);
  const v35 = m35Verdict(sP, jamTick, pl.got ? pl.lo : null);
  result('6 M35 once, at the pull, never at the jam', pl.got ? v35.verdict : (v35.verdict === 'NOT REACHED' ? 'NOT REACHED' : 'FAIL'), `${v35.line}; ${pl.got ? '' : 'NO pull of a wedged bar happened; '}${soundLine(sP, jamTick - 3)}`);
  {
    const trace = []; let ok = true; const tick0 = x.tick; const n = PART === 'B' ? 5 : 10;
    for (let i = 1; i <= n; i++) {
      const q = await untilTick(tick0 + i * 60); if (!q) { ok = false; trace.push('no read'); break; }
      const good = q.m.keyRoomDoorDropProgress <= 0.0005 && q.m.keyRoomDoorsLockedOpen === true && q.m.keyRoomTrapActive === false && q.m.keyRoomCeilingDropM <= ceil0 + 1e-6 && q.sb === sb0;
      if (!good) ok = false;
      if (i % 2 === 0 || !good || i === n) trace.push(`+${((q.tick - tick0) / HZ).toFixed(1)}s slab drop ${f3(q.m.keyRoomDoorDropProgress)} locked open ${q.m.keyRoomDoorsLockedOpen} trap ${q.m.keyRoomTrapActive} ceiling ${f3(q.m.keyRoomCeilingDropM)} set-backs ${q.sb}`);
    }
    const o0 = await walkTo(0, -69.3, { run: false, tol: 0.2, maxRealS: 40 });
    const o1 = await walkTo(0, -71.2, { run: false, tol: 0.25, maxRealS: 60 });
    const g = await rd();
    const i0 = await walkTo(0, -68.6, { run: false, tol: 0.25, maxRealS: 60 });
    x = await rd(); const sE = await snd();
    const through = g.area === '7' && g.z < -70.5 && x.area === '6';
    const endOk = x.m.keyRoomDoorDropProgress <= 0.0005 && x.m.keyRoomDoorsLockedOpen === true && x.m.keyRoomTrapActive === false && x.sb === sb0;
    result('7 the doors still open, the trap still off', ok && through && endOk ? 'PASS' : 'FAIL', `${n} s after the pull: ${trace.join(' | ')}; then through Door 4 and back with the bar: ${walked(o0)}; ${walked(o1)}; ${where(g)}; ${walked(i0)}; ${where(x)}; ${toolsLine(x)}; ${keyMech(x)}; ${await door4()}; set-backs ${x.sb} (were ${sb0}); M35 started in the whole run: ${m35n(sE)}`);
  }
  { const q = await rd(); const tr = await page.evaluate(() => ({ t: window.__TORCH_TRAIL__, b: window.__BAR_TRAIL__ }));
    const tOk = tr.t.length === 1 && tr.t[0].v === 'other_hand,lit' && q.tools.torch.location === 'other_hand' && q.tools.torch.lit;
    result('R3 ruling 538to, to the end: the bar back in a hand and the torch hand unchanged', q.tools.prybar.location === 'main_hand' && tOk ? 'PASS' : 'FAIL', `at the end (tick ${q.tick}): ${heldBy(q)}; every place of the torch from the camp's lamp to here, sampled on the page every 40 ms of real time: ${tr.t.map((x) => `${x.v}@${x.tick}`).join(' -> ')}; every place of the pry bar: ${tr.b.map((x) => `${x.v}@${x.tick}`).join(' -> ')}`); }
  { const q = await rd(); const ev = await wallEvents(); result('L2 the wall torches at the end of the run (job 494ug item 3)', 'MEASURED', `keyRoomWallTorchesLit ${JSON.stringify(q.m.keyRoomWallTorchesLit)} at tick ${q.tick} ([far wall, right wall]); every event of a wall torch in the run: ${ev.length ? ev.join(' ; ') : 'none'}; ${heldBy(q)}`); }
  result('P the sound packs as the page got them', 'MEASURED', packLoadLine());
  say('sound', soundLine(await snd()));
  await readFlagged('end');
  reached = 'the end of the pull rows';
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
