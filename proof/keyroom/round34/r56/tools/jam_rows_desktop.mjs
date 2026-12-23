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

  { // ======== job 494vs part A (lead, 10:48 AM MT Dec 23), desktop keys: E at spots, far to near, until the gears jam ========
    const JAMP = [-1.9, -68.8];
    const SPOT = { corner: [1.3, -66.1], '3.6': [0.78, -66.4], '3.4': [0.51, -66.4], '3.0': [-0.1, -66.4], '2.5': [-1.2, -66.4], '2.0': [-1.9, -66.8], '1.5': [-1.9, -67.3], '1.0': [-1.9, -67.8], '0.5': [-1.9, -68.3], ped: null };
    const SPOTS = (process.env.SPOTS ?? 'corner,3.6,3.4').split(',');
    const FACE = process.env.FACE ?? 'as walked';
    const dJ = (q) => Math.hypot(q.x - JAMP[0], q.z - JAMP[1]);
    const dG = (q) => Math.hypot(q.x - GEARS[0], q.z - GEARS[2]);
    const trap = (q) => `trap ${q.m.keyRoomTrapActive}, jammed ${q.m.keyRoomGearsJammed}, slab drop ${f3(q.m.keyRoomDoorDropProgress)}, ceiling down ${f3(q.m.keyRoomCeilingDropM)} m, set-backs ${q.sb}`;
    say('part A', `spots ${SPOTS.join(', ')}; facing ${FACE}; the jam point of the code [${JAMP}] (floor plan), its reach 3.5 m (src/walk/live-step.ts:1229); after the key: ${trap(taken.after)}; ${toolsLine(taken.after)}`);
    const sb0 = taken.after.sb; let jam = null;
    for (const name of SPOTS) {
      let wkLine = 'no step taken (the spot where the key was taken)';
      if (SPOT[name]) {
        const q0 = await rd(); const p = SPOT[name]; const legs = [];
        if (p[0] <= -1.5 && q0.x > -1.5) legs.push(await walkTo(-1.9, -67.0, { run: false, tol: 0.15, stopIfHeldS: 4, maxRealS: 40 }));
        legs.push(await walkTo(p[0], p[1], { run: false, tol: 0.06, stopIfHeldS: 4, maxRealS: 40 }));
        wkLine = legs.map(walked).join('; ');
      }
      let q = await rd();
      if (FACE === 'gears') await face(yawTo(q, GEARS), 0.05);
      if (FACE === 'away') await face(norm(yawTo(q, GEARS) + Math.PI), 0.05);
      q = await rd();
      if (q.sb !== sb0) { result(`A desktop ${name}`, 'SET BACK', `a set-back came before the press: ${JSON.stringify(q.lastSb).slice(0, 300)}; ${where(q)}; ${trap(q)}; ${toolsLine(q)}`); break; }
      const r = await E();
      const c = r.c; const fired = c.m.keyRoomGearsJammed === true && r.a.m.keyRoomGearsJammed !== true;
      const turned = norm(q.yaw - yawTo(q, GEARS));
      result(`A desktop ${name}`, fired ? 'JAM' : 'NO JAM', `${wkLine}; the walker at [${f3(q.x)}, ${f3(q.z)}] area ${q.area}, ${f3(dJ(q))} m from the jam point and ${f3(dG(q))} m from the gears' point on the floor plan, turned ${f2((turned * 180) / Math.PI)} deg off the gears; before the press: ${toolsLine(q)}; ${trap(q)}; words: ${msgs(q)}; ONE press of the E key: ${r.d}; it fell between the read at tick ${r.a.tick} and the read at tick ${c.tick}, ${c.tick - taken.tick} ticks after the key; after: ${toolsLine(c)}; ${trap(c)}; pry bar at ${p3(c.tools.prybar.position)}; words: ${msgs(c)}`);
      if (c.sb !== sb0) break;
      if (fired) { jam = { name, tick: c.tick }; break; }
      await wait(150);
    }
    if (jam) {
      const up = await until((x) => x.m.keyRoomDoorDropProgress <= 0.0005, 120, 'the slabs up');
      const q = await rd(); const tr = await page.evaluate(() => ({ t: window.__TORCH_TRAIL__, b: window.__BAR_TRAIL__ }));
      result('A desktop after the jam', 'MEASURED', `${up ? `slabs up at tick ${up.tick} (${up.tick - jam.tick} ticks after the jam)` : 'the slabs were NOT up in 120 s of real time'}; ${where(q)}; ${trap(q)}; doors locked open ${q.m.keyRoomDoorsLockedOpen}; ${toolsLine(q)}; every place of the pry bar from the camp to here (sampled every 40 ms): ${tr.b.map((x) => `${x.v}@${x.tick}`).join(' -> ')}; of the torch: ${tr.t.map((x) => `${x.v}@${x.tick}`).join(' -> ')}`);
    } else {
      // no jam: let the trap run on and read what comes (the ceiling)
      const t0w = Date.now(); let q = await rd(); const seen = [];
      while (Date.now() - t0w < 90000 && q.sb === sb0) { await wait(1000); q = await rd(); seen.push(`${q.tick}:${f3(q.m.keyRoomCeilingDropM)}`); }
      result('A desktop no jam: what the trap does next', 'MEASURED', `${q.sb !== sb0 ? `a set-back at about tick ${q.tick}, ${q.tick - taken.tick} ticks after the key: ${JSON.stringify(q.lastSb).slice(0, 300)}` : 'no set-back in 90 s of real time'}; ${where(q)}; ${trap(q)}; ${toolsLine(q)}; ${keyLine(q)}; ceiling by tick: ${seen.filter((_, i) => i % 5 === 0).join(' ')}`);
    }
  }
  reached = 'the end of part A';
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

