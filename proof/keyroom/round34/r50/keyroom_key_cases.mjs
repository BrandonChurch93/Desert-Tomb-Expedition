#!/usr/bin/env node
/**
 * The Key Room played with tracked hands only, on the built page: live play, playable detail (rough), the emulated
 * Quest 3 session (iwer; never a headset). The lead's job of 6:06 PM Dec 22: the key let go, the ceiling's margin,
 * the fourth door. CASE=A (HOLD=1): the key let go in the Key Room three ways, the ceiling's set-back, the jam at a
 * slow pace, the fourth door's hold. CASE=B: the jam at a quick pace, the fourth door both ways, the key let go in
 * the Gallery, on the Blade Bridge and over its shaft.
 *
 * Tracked hands have no stick: every step is an arm swing (both hands moved opposite along the gaze), every turn
 * the head's, every take a pinch of the index finger. Set by the TEST (said in the output): where the walker stands at
 * the start of the room (the Bridge's far ledge) and after the camp.
 *
 * No picture is saved or opened. Nothing is drawn over a picture.
 *
 *   node out/work/keyroom_r50/keyroom_hands_play.mjs
 */
import { readFileSync } from 'node:fs';
import { openEmulator, wearer, ARM_M, BENT_HEAD_M } from '../../../tools/lib/emulator.mjs';
import { loadConfig } from '../../../tools/lib/config.mjs';
import { armSwinger } from '../../../tools/arm-swing.mjs'; // Dig Camp's shared arm-swing walk (538rh item 5), tracked in the tree since the 98th

const config = loadConfig({ quiet: true });
const layout = JSON.parse(readFileSync(new URL('../../../world/layout.json', import.meta.url), 'utf8'));
const areaOf = (id) => layout.areas.find((x) => String(x.id) === String(id));
const pathOf = (id) => areaOf(id).path.map((s) => s.p);
const HZ = config.clock.tickHz;
const FLOOR_Y = -3.5;
const KEY = [-0.6, -2.46, -68];
const GEARS = [-2.875, -2.1, -69];
const TORCH_RIGHT = [1.2, -1.34, -67.4];
const TORCH_FAR = [-1.49, -1.52, -69.82];
const LAMP_FLAME = [24.36, -0.2, 52.154];
const RIDE_UP = 0.9;
const STEPS = process.env.STEPS ? process.env.STEPS.split(',') : null;
const MODE = process.env.MODE === 'controller' ? 'controller' : 'hand'; // 'hand': tracked hands (pinch, arm swing); 'controller': two controllers (squeeze takes, trigger uses, left stick walks)
let handOff = (process.env.HAND_OFF ?? (MODE === 'controller' ? '0,0,0' : '0.13,0,0.015')).split(',').map(Number);
const p3 = (p) => `[${p.map((v) => Number(v).toFixed(2)).join(', ')}]`;

const t0 = Date.now();
const f2 = (v) => (v === null || v === undefined ? String(v) : Number(v).toFixed(2));
const f3 = (v) => (v === null || v === undefined ? String(v) : Number(v).toFixed(3));
const say = (label, shown) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0)}s] ${label} | ${shown}`);
const one = (actions) => (actions.length ? actions.map((x) => `${x.hand ?? '?'} ${x.kind ?? '?'}@${x.tick}:${x.action}(${x.detail ?? ''})`).join('; ') : 'none');

const heldRoutes = []; let holding = process.env.HOLD === '1';
const e = await openEmulator({ tier: 'rough', onPage: (page) => {
  page.on('response', (r) => { if (r.status() === 404) notFound.push(r.url().replace(/^https?:\/\/[^/]+/, '')); });
  // HOLD=1: the scorpion's files (the fourth door waits for them) are not answered, as on a slow link, until let go
  if (process.env.HOLD === '1') page.route(/\/assets\/creatures\//, (route) => { if (holding) { heldRoutes.push(route); return; } return route.continue(); });
  // the words as they are drawn: every text put on a 2D canvas is noted in the page (the prompts are not in report().messages)
  page.addInitScript(() => {
    const log = []; window.__WORDS_LOG__ = log;
    for (const C of [globalThis.CanvasRenderingContext2D, globalThis.OffscreenCanvasRenderingContext2D]) {
      if (!C) continue;
      const f = C.prototype.fillText;
      C.prototype.fillText = function (t, ...a) { try { log.push(String(t)); if (log.length > 6000) log.splice(0, 3000); } catch { /* the note only */ } return f.call(this, t, ...a); };
    }
  });
} });
const call = (n, ...aa) => e.page.evaluate(([nn, x]) => window.__DTE__[nn](...x), [n, aa]);
const w = wearer(e, config);
const SW = armSwinger(e, w, config, { roomM: 0, coastM: Number(process.env.COAST_M ?? 0.05) }); // no real steps: the reaches below take the head over the middle of the floor space
const state = () => call('state');

const MECH_RE = /keyRoom|keyTaken|keyroom/;
const mechOf = (r) => Object.fromEntries(Object.entries(r.mechanisms ?? {}).filter(([k]) => MECH_RE.test(k)));
const fullMech = async () => { const m = (await state()).mechanisms; return Object.fromEntries(Object.entries(m).filter(([k]) => MECH_RE.test(k))); };
const short = (v) => (typeof v === 'number' ? f3(v) : Array.isArray(v) ? `[${v.map((x) => (typeof x === 'number' ? f2(x) : String(x))).join(',')}]` : JSON.stringify(v));
const mechLine = (m) => Object.entries(m).map(([k, v]) => `${k}=${short(v)}`).join(' ');
const mechDiff = (a, b) => { const out = []; for (const k of Object.keys(b)) if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) out.push(`${k}: ${short(a[k])} -> ${short(b[k])}`); return out.length ? out.join('; ') : 'no change'; };
const msgsOnly = (r) => { const live = (r.messages ?? []).filter((m) => (m.opacity ?? 1) > 0.02); return live.length ? live.map((m) => `"${m.text}"(${m.thing}/${m.kind}, opacity ${f2(m.opacity)}, in view ${m.inEyes.some((v) => Math.abs(v[0]) <= 1 && Math.abs(v[1]) <= 1 && v[2] < 1)})`).join(' ') : 'no messages'; };
const spritesOf = (r) => { const vis = (r.words ?? []).filter((x) => x.visible && (x.opacity ?? 1) > 0.02); return vis.length ? vis.map((x) => `[${x.position.map((v) => Number(v).toFixed(2)).join(', ')}]`).join(' ') : 'none'; };
const msgs = (r) => `${msgsOnly(r)}; word sprites showing at ${spritesOf(r)}`;
const wordsShown = (r) => (r.words ?? []).filter((x) => x.visible && x.opacity > 0.02).length;
const toolsLine = (r) => ['torch', 'prybar', 'key'].map((id) => `${id}:${r.tools[id]?.location}${id === 'torch' ? (r.tools.torch.lit ? ',lit' : ',unlit') : ''}`).join(' ');
const where = (r) => `[${f2(r.walker.x)}, ${f2(r.walker.z)}] area ${r.areaId} tick ${r.tick}`;
let unitName = null;
const rows = async () => {
  const inv = await call('meshInventory');
  if (!unitName) {
    const units = {}; for (const r of inv) units[r.unit] = (units[r.unit] ?? 0) + 1;
    unitName = 'keyroom';
    say('units', `rows by unit: ${JSON.stringify(units)}; the Key Room's unit: ${unitName}`);
  }
  const mine = inv.filter((r) => r.unit === unitName);
  const sum = (k) => mine.reduce((n, r) => n + (r[k] ?? 0), 0);
  const by = {}; for (const r of mine) by[r.resolvedPartId ?? r.rawLabel] = (by[r.resolvedPartId ?? r.rawLabel] ?? 0) + (r.visibleCount ?? 0);
  return { drawn: sum('visibleCount'), flagged: sum('visibleStandInCount'), named: mine.filter((r) => (r.visibleStandInCount ?? 0) > 0).map((r) => r.resolvedPartId ?? r.rawLabel), by };
};
const rowsDiff = (a, b) => { const out = []; for (const k of new Set([...Object.keys(a.by), ...Object.keys(b.by)])) if ((a.by[k] ?? 0) !== (b.by[k] ?? 0)) out.push(`${k} ${a.by[k] ?? 0}->${b.by[k] ?? 0}`); return `drawn ${a.drawn}->${b.drawn}, flagged drawn ${b.flagged}${out.length ? `; rows: ${out.slice(0, 14).join(', ')}${out.length > 14 ? ` (+${out.length - 14})` : ''}` : '; no row changed'}`; };

// ---- the arm swing ---------------------------------------------------------------------------------------------
const AMP = 0.24;
const COAST_M = Number(process.env.COAST_M ?? 0.42);
const NEAR_MPS = Number(process.env.NEAR_MPS ?? 0.4);
const notFound = []; // the walk holds 0.35 s after the last swing: about 0.45 m at walking speed
const speed = {};
let phase = 0; let dir = 1;
const handsAt = async () => { await e.set({ left: { p: SW.posed('left') }, right: { p: SW.posed('right') } }); };
/** Controllers: the left stick pushed forward, the head turned toward the point (the wearer's own walkTo). */
const stickTo = async (point, { stop = 0.15, run = false } = {}) => {
  const t = await w.walkTo(point, { stop, run, perFrame: 2 });
  return { ticks: t.ticks, held: t.left > stop + 0.1, reached: t.left <= stop + 0.1, left: t.left };
};
/** Walks by Dig Camp's shared arm swing to within `stop` m of [x, z]. */
const swingTo = async (point, { stop = 0.15 } = {}) => {
  const r0 = await e.report();
  const from = [r0.walker.x, r0.walker.z];
  const t = MODE === 'controller' ? await stickTo(point, { stop }) : await SW.swingTo(point, { stop });
  const r = await e.report();
  return { ticks: r.tick - r0.tick, held: t.held, reached: t.reached, from, walker: r.walker, left: Math.hypot(point[0] - r.walker.x, point[1] - r.walker.z), areaId: r.areaId };
};
const walked = (x) => `${x.ticks} ticks of the shared arm swing from [${f2(x.from[0])}, ${f2(x.from[1])}] to [${f2(x.walker.x)}, ${f2(x.walker.z)}] (${f2(x.left)} m from the point${x.held ? ', HELD: no nearer for 1.5 s of swinging' : ''})`;
const pinch = async (side, v) => w.grip(side, v);
const reachTo = async (side, point, bend = false) => {
  const r = await e.report();
  await w.lookAt(point);
  await w.setHead([0, bend ? BENT_HEAD_M : 1.6, 0]);
  await e.step(1);
  const far = await w.hand(side, point);
  await e.step(2, 2);
  return far;
};
let wordsSeen = 0;
const resultW = async (step, verdict, shown) => {
  let extra = '';
  try {
    const r = await e.report();
    const drawn = await e.page.evaluate(() => (window.__WORDS_LOG__ ?? []).splice(0));
    wordsSeen += drawn.length;
    const vis = (r.words ?? []).filter((x) => x.visible && (x.opacity ?? 1) > 0.02).map((x) => `[${x.position.map((v) => Number(v).toFixed(2)).join(', ')}] ${Number(x.size[0]).toFixed(2)}x${Number(x.size[1]).toFixed(2)} m opacity ${Number(x.opacity).toFixed(2)}`);
    extra = `; WORDS: texts drawn since the last step: ${drawn.length ? [...new Set(drawn)].map((t) => JSON.stringify(t)).join(' ') : 'none'}; word sprites showing now: ${vis.length ? vis.join(' ; ') : 'none'}`;
  } catch (err) { extra = `; WORDS: not read (${String(err).slice(0, 120)})`; }
  result(step, verdict, shown + extra);
};
const want = (name) => !STEPS || STEPS.includes(name);
const out = [];
const result = (step, verdict, shown) => { out.push(`${step} | ${verdict} | ${shown}`); say(`RESULT ${step}`, `${verdict} | ${shown}`); };

try {
  if (process.env.HOLD === '1') {
    // the scorpion's files are held: the sections are asked for and read by their status, never awaited
    for (const z of [40, 20, -20, -40, -52, -60, -66, -72]) await call('ensureDeferredForZ', z);
    let st = [];
    for (let i = 0; i < 150; i++) {
      st = await call('deferredLoadStatus');
      if (st.filter((x) => !/gallery_scorpion|burial|escape/.test(x.id)).every((x) => x.ready)) break;
      await e.page.waitForTimeout(2000);
      if (i % 10 === 9) for (const z of [40, 20, -20, -40, -52, -60, -66, -72]) await call('ensureDeferredForZ', z);
    }
    say('sections', `HOLD: ${st.map((x) => `${x.id}:${x.ready ? 'ready' : 'not'}`).join(' ')}; requests held unanswered: ${heldRoutes.length} (${[...new Set(heldRoutes.map((r) => new URL(r.request().url()).pathname))].slice(0, 6).join(' , ')})`);
  } else for (let round = 0; round < 6; round++) {
    for (const z of [40, 20, -20, -40, -52, -60, -66, -72]) await call('ensureDeferredForZ', z);
    await call('waitForDeferredLoads');
    const st = await call('deferredLoadStatus');
    if (round === 0 || round === 5) say('sections', st.map((x) => `${x.id}:${x.ready ? 'ready' : 'not'}`).join(' '));
    if (st.every((x) => x.ready)) break;
  }
  const r0 = await e.enter();
  say('session', `presenting ${r0.presenting}, ${r0.eyes} eye views, tick ${r0.tick}; emulator iwer ${e.version}; walker ${where(r0)}`);
  await w.setHead([0, 1.6, 0], 0);
  await w.setMode(MODE);
  say('mode', MODE === 'controller' ? 'CONTROLLERS: in every line below "pinch" is the SQUEEZE of that controller, "the shared arm swing" is the LEFT STICK pushed forward (the head turned toward the point), a use is the TRIGGER or the held thing touched to its place' : 'TRACKED HANDS: pinch of the index finger, the shared arm swing');
  await handsAt(); await e.step(2, 2);

  // ---- the camp, by tracked hands -------------------------------------------------------------------------------
  {
    let r = await e.report();
    say('camp', `start ${where(r)}; ${toolsLine(r)}; pry bar at [${r.tools.prybar.position.map(f2).join(', ')}], torch at [${r.tools.torch.position.map(f2).join(', ')}]`);
    // the pry bar: right pinch, then let go at the place where it rides
    let p = r.tools.prybar.position; let point = [p[0], p[1] + 0.03, p[2]];
    let wk = await swingTo([point[0], point[2]], { stop: 0.45 });
    let far = await reachTo('right', point, point[1] - (await e.report()).walker.y < 0.7);
    let a = await pinch('right', 1);
    r = await e.report();
    say('camp pry bar', `${walked(wk)}; right hand ${f2(far)} m from the head (arm ${ARM_M}); pinch: ${one(a)}; ${toolsLine(r)}`);
    await w.setHead([0, 1.6, 0]); await e.step(1);
    const rideCmd = [r.walker.x, r.walker.y + RIDE_UP, r.walker.z];
    far = await w.hand('right', rideCmd); await e.step(2, 2);
    a = await pinch('right', 0);
    r = await e.report();
    if (a.length && a[0].at) {
      const off = [a[0].at[0] - rideCmd[0], a[0].at[1] - rideCmd[1], a[0].at[2] - rideCmd[2]];
      say('hand point', `the game's own hand point at this let-go ${p3(a[0].at)}; the place given to the emulator ${p3(rideCmd)}; apart [${off.map(f3).join(', ')}] m (rig yaw ${f2(r.rig.yaw)}); the tool ${MODE === 'controller' && !process.env.HAND_OFF ? 'takes this as its hand offset from here on' : `keeps its offset [${handOff.join(', ')}]`}`);
      if (MODE === 'controller' && !process.env.HAND_OFF) handOff = off;
    }
    say('camp pry bar', `let go at the ride point (${f2(far)} m from the head): ${one(a)}; ${toolsLine(r)}`);
    // the torch: left pinch, kept shut from here on
    p = r.tools.torch.position; point = [p[0], p[1] + 0.03, p[2]];
    wk = await swingTo([point[0], point[2]], { stop: 0.45 });
    far = await reachTo('left', point, point[1] - (await e.report()).walker.y < 0.7);
    a = await pinch('left', 1);
    r = await e.report();
    say('camp torch', `${walked(wk)}; left hand ${f2(far)} m from the head; pinch: ${one(a)}; ${toolsLine(r)}`);
    await w.setHead([0, 1.6, 0]); await e.step(1);
    // the lamp: the held torch touched to the flame
    const table = pathOf(1)[3];
    wk = await swingTo([table[0], table[2]], { stop: 0.15 });
    const n0 = (await e.report()).actions.length;
    far = await reachTo('left', [LAMP_FLAME[0], LAMP_FLAME[1] + 0.07, LAMP_FLAME[2]]);
    await e.step(6, 2);
    r = await e.report();
    if (!r.tools.torch.lit && MODE === 'controller') { const u = await w.use('left'); r = await e.report(); say('camp lamp', `the touch did not light it; left trigger: ${one(u)}`); }
    say('camp lamp', `${walked(wk)}; left hand at the flame, ${f2(far)} m from the head; actions: ${one(r.actions.slice(n0))}; ${toolsLine(r)}`);
    await resultW('0 camp set-up by tracked hands', r.tools.torch.lit && r.tools.torch.location === 'other_hand' && r.tools.prybar.location === 'rides_at' ? 'works' : 'does not work', `${toolsLine(r)} at tick ${r.tick}`);
  }

  // ---- the room ---------------------------------------------------------------------------------------------------
  await e.place(0, -63.5, 0);
  await w.setHead([0, 1.6, 0], 0); await handsAt();
  {
    let ticks = 0;
    for (;;) {
      const st = await call('deferredLoadStatus');
      const need = st.filter((x) => (process.env.HOLD === '1' ? /bridge_keyroom|gallery_hall|gallery_kings/ : /bridge_keyroom|gallery/).test(x.id));
      if (need.every((x) => x.ready) && (await rows()).drawn > 0) break;
      if (ticks >= 2400) { say('settle', `NOT settled after ${ticks} ticks: ${need.map((x) => `${x.id}:${x.ready}`).join(' ')}`); break; }
      await e.step(8, 4); ticks += 8;
    }
    const r = await e.report(); const s = await state(); const h = await rows();
    say('room start', `the test put the walker at ${where(r)} after ${ticks} tick(s) of settling; state id ${s.stateId}; set-backs ${s.danger.setBackCount}; ${toolsLine(r)}; ${h.drawn} meshes of ${unitName} drawn, flagged drawn ${h.flagged} ${JSON.stringify(h.named)}`);
    say('room start', `mechanisms: ${mechLine(await fullMech())}`);
  }
  let flaggedWorst = 0;
  const read = async () => { const h = await rows(); if (h.flagged > flaggedWorst) flaggedWorst = h.flagged; return h; };

  // ================= the lead's job of 6:06 PM, Dec 22 =============================================================
  const CASE = process.env.CASE || 'A';
  const BUDGET_ENV = process.env.BUDGET_S ? Number(process.env.BUDGET_S) : null;
  const SW_SLOW = MODE === 'controller' ? { swingTo: (pt, o) => stickTo(pt, { ...o, run: false }) } : armSwinger(e, w, config, { roomM: 0, coastM: 0.05, walkMps: 0.5, slowMps: 0.5 });
  const SW_QUICK = MODE === 'controller' ? { swingTo: (pt, o) => stickTo(pt, { ...o, run: true }) } : armSwinger(e, w, config, { roomM: 0, coastM: 0.05, walkMps: 2.4, slowMps: 2.4, slowWithinM: 0 });
  const at3 = (p) => `[${p.map(f2).join(', ')}]`;
  const dist3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const keySlot = (r) => { const c = Math.cos(r.walker.yaw), s = Math.sin(r.walker.yaw); return [r.walker.x + c * -0.16 - s * 0.08, r.walker.y + RIDE_UP, r.walker.z - s * -0.16 - c * 0.08]; };
  const ridePoint = (r) => [r.walker.x, r.walker.y + RIDE_UP, r.walker.z];
  // The game takes a tracked hand's place from the emulator's hand, which is not the place the tool gives it: read from
  // the actions' own `at` (run A: a1 and a4, both +0.13 m in x, +0.01..0.02 m in z, the rig not turned). The tool
  // subtracts it, so that the hand's own point comes to the place meant; each action's `at` is printed.
  const handTo = async (side, p) => { const far = await w.hand(side, [p[0] - handOff[0], p[1] - handOff[1], p[2] - handOff[2]]); return far; };
  const atOf = (actions) => (actions.length && actions[0].at ? at3(actions[0].at) : 'none given');
  const keyLine = (r) => `key ${r.tools.key.location} at ${at3(r.tools.key.position)}`;
  const setBacks = async () => (await state()).danger.setBackCount;
  const door4 = async () => { const h = (await call('doorHoldStats')).find((x) => x.id === 'door4_gallery_south'); return h ? `door 4 hold ticks ${h.holdTicks}, ${h.holdMs} ms` : 'door 4: no record'; };
  const section = async (name, fn) => {
    try { await fn(); } catch (err) {
      result(name, 'NOT RUN', `broke off: ${String(err && err.stack ? err.stack : err).slice(0, 500)}`);
      try { await w.setHead([0, 1.6, 0]); await e.set({ left: { pinch: 1, squeeze: 1, stick: [0, 0], click: false }, right: { pinch: 0, squeeze: 0, trigger: 0 } }); await handsAt(); await e.step(2, 2); } catch { /* the next section says */ }
    }
  };

  const takeKey = async (label) => {
    const m0 = await fullMech();
    const wk = await swingTo([-1.3, -68.0], { stop: 0.15 });
    const far = await reachTo('right', [KEY[0], KEY[1] + 0.03, KEY[2]]);
    await e.step(10, 2);
    const before = await e.report();
    const a = await pinch('right', 1);
    const r = await e.report(); const m1 = await fullMech(); const s = await state();
    const rel = await pinch('right', 0);
    const r3 = await e.report();
    const ok = a.some((x) => x.action === 'take_key');
    await resultW(label, ok ? 'PASS' : 'FAIL', `${walked(wk)}; ${keyLine(before)} before; right hand at the key, ${f2(far)} m from the head; words before the pinch: ${msgs(before)}; pinch: ${one(a)}; at once: ${mechDiff(m0, m1)}; state id ${s.stateId}; the pinch let go: ${one(rel)}; ${toolsLine(r3)}; ${keyLine(r3)}`);
    return { tick: r.tick, ok };
  };

  /** The key taken out of the satchel by the right pinch, carried to `pointOf(report)`, the hand opened there. */
  const letKeyGo = async (pointOf) => {
    await w.setHead([0, 1.6, 0]); await e.step(1);
    let r = await e.report();
    const slot = keySlot(r);
    const before = keyLine(r);
    const farS = await handTo('right', slot); await e.step(2, 2);
    const g = await pinch('right', 1);
    r = await e.report();
    const held = r.tools.key.location;
    const gAt = g.length && g[0].at ? g[0].at : null;
    const gLine = gAt ? `the hand's own point at the pinch ${at3(gAt)}: ${f2(dist3(gAt, keySlot(r)))} m from the satchel's place, ${f2(dist3(gAt, ridePoint(r)))} m from the belt's ride point; rig yaw ${f2(r.rig.yaw)}, walker yaw ${f2(r.walker.yaw)}` : `no place given with the pinch; rig yaw ${f2(r.rig.yaw)}, walker yaw ${f2(r.walker.yaw)}`;
    if (!/_hand$/.test(held)) {
      // not the key: whatever came into the hand goes back where it rides
      await w.hand('right', ridePoint(r)); await e.step(2, 2);
      const back = await pinch('right', 0);
      r = await e.report();
      return { ok: false, r, tick: r.tick, line: `before: ${before}; right pinch at the satchel's place ${at3(slot)} (${f2(farS)} m from the head): ${one(g)}; ${gLine}; the key is ${held}, NOT in the hand; hand opened at the belt: ${one(back)}; ${toolsLine(r)}` };
    }
    const p = pointOf(r);
    const far = await handTo('right', p); await e.step(2, 2);
    const rel = await pinch('right', 0);
    const walker = r.walker;
    r = await e.report();
    await handsAt(); await e.step(1);
    return { ok: true, r, tick: r.tick, rel, p, line: `before: ${before}; walker [${f2(walker.x)}, ${f2(walker.z)}]; right pinch at the satchel's place ${at3(slot)}: ${one(g)}; ${gLine}; key ${held}; hand carried to ${at3(p)}, its own point at the let-go ${atOf(rel)} (${f2(far)} m from the head, ${f2(dist3(p, ridePoint({ walker })))} m from the belt's ride point, ${f2(dist3(p, slot))} m from the satchel's) and opened: ${one(rel)}; ${keyLine(r)}; ${toolsLine(r)}` };
  };

  /** The key lying on the ground taken by the right pinch, carried to the satchel's place, the hand opened there. */
  const pickKeyUp = async () => {
    let r = await e.report();
    const p = r.tools.key.position;
    const lay = keyLine(r);
    let wk = null;
    if (Math.hypot(p[0] - r.walker.x, p[2] - r.walker.z) > 0.62) wk = await swingTo([p[0], p[2]], { stop: 0.45 });
    const t0k = (await e.report()).tick;
    const far = await reachTo('right', [p[0], p[1] + 0.03, p[2]], true);
    const before = await e.report();
    const a = await pinch('right', 1);
    r = await e.report();
    const inHand = r.tools.key.location;
    await w.setHead([0, 1.6, 0]); await e.step(1);
    r = await e.report();
    await handTo('right', keySlot(r)); await e.step(2, 2);
    const rel = await pinch('right', 0);
    r = await e.report();
    await handsAt(); await e.step(2, 2);
    const ok = /_hand$/.test(inHand) && r.tools.key.location === 'rides_at';
    return { ok, r, line: `${lay}; ${wk ? walked(wk) : 'no step needed'}; head bent to ${BENT_HEAD_M} m, right hand at the key ${f2(far)} m from the head; words before the pinch: ${msgs(before)}; pinch: ${one(a)}; key ${inHand}; hand carried to the satchel's place and opened: ${one(rel)}; ${keyLine(r)}; ${r.tick - t0k} ticks (${((r.tick - t0k) / HZ).toFixed(1)} s) from the bend to the satchel` };
  };

  /** Stands until the ceiling sets the walker back (read every 0.5 s), at most `maxS` s. */
  const waitSetBack = async (takenTick, n0, maxS = 32) => {
    const trace = [];
    for (let i = 0; i < maxS * 2; i++) {
      const s = await state(); const r = await e.report();
      if (i % 4 === 0) trace.push(`+${((r.tick - takenTick) / HZ).toFixed(1)}s ceiling ${f3(s.mechanisms.keyRoomCeilingDropM)} m, ${keyLine(r)}`);
      if (s.danger.setBackCount > n0) return { came: true, s, r, trace, at: s.danger.lastSetBack };
      await e.step(30, 30);
    }
    return { came: false, s: await state(), r: await e.report(), trace, at: null };
  };
  const setBackLine = (sb, takenTick) => {
    const rec = sb.at ? JSON.stringify(sb.at).slice(0, 260) : 'none';
    const tick = sb.at && typeof sb.at.tick === 'number' ? sb.at.tick : null;
    const s = tick !== null ? `${((tick - takenTick) / HZ).toFixed(2)} s after the key was taken (the set-back's own tick ${tick})` : `between ${((sb.r.tick - 30 - takenTick) / HZ).toFixed(1)} and ${((sb.r.tick - takenTick) / HZ).toFixed(1)} s after the key was taken (read each half second)`;
    return { s: tick !== null ? (tick - takenTick) / HZ : (sb.r.tick - takenTick) / HZ, line: sb.came ? `set-back ${s}; record ${rec}` : 'NO set-back came' };
  };

  /** From where he stands to the gears at a pace, the pry bar taken from the belt by the right pinch, held to the gears. */
  const jamWithBar = async (label, swinger, pace, taken, budgetS) => {
    const r0 = await e.report();
    const t = await swinger.swingTo([-1.9, -68.8], { stop: 0.15 });
    let r = await e.report();
    const legS = (r.tick - r0.tick) / HZ; const legM = Math.hypot(r.walker.x - r0.walker.x, r.walker.z - r0.walker.z);
    const n0 = r.actions.length;
    await w.lookAt(GEARS);
    await w.hand('right', ridePoint(r)); await e.step(2, 2);
    const g = await pinch('right', 1);
    r = await e.report(); const heldLine = toolsLine(r);
    const head = [r.walker.x, r.walker.y + 1.6, r.walker.z];
    const v = [GEARS[0] - head[0], GEARS[1] - head[1], GEARS[2] - head[2]]; const len = Math.hypot(...v);
    const armP = [head[0] + (v[0] * 0.75) / len, head[1] + (v[1] * 0.75) / len, head[2] + (v[2] * 0.75) / len];
    const before = await e.report();
    let far = await w.hand('right', armP);
    let m = await fullMech(); let where2 = `${f2(len - 0.75)} m short of the gears' point`;
    for (let i = 0; i < 8 && !m.keyRoomGearsJammed; i++) { await e.step(2, 2); m = await fullMech(); }
    if (!m.keyRoomGearsJammed) { far = await w.hand('right', GEARS); where2 = "at the gears' own point"; for (let i = 0; i < 8 && !m.keyRoomGearsJammed; i++) { await e.step(2, 2); m = await fullMech(); } }
    if (!m.keyRoomGearsJammed && MODE === 'controller') { await w.use('right'); m = await fullMech(); where2 += ', then the right TRIGGER pulled'; }
    r = await e.report(); const s = await state();
    const acts = r.actions.slice(n0);
    const jam = acts.find((x) => x.action === 'jam_gears');
    const jamTick = jam ? jam.tick : null;
    const elapsed = jamTick !== null ? (jamTick - taken.tick) / HZ : null;
    const margin = elapsed !== null && budgetS !== null ? budgetS - elapsed : null;
    await resultW(label, m.keyRoomGearsJammed && jam ? 'PASS' : 'FAIL', `pace ${pace}: ${t.ticks} ticks from [${f2(r0.walker.x)}, ${f2(r0.walker.z)}] to [${f2(r.walker.x)}, ${f2(r.walker.z)}], ${f2(legM)} m in ${legS.toFixed(2)} s = ${f2(legM / legS)} m/s over the leg (${t.held ? 'HELD' : 'not held'}, ${f2(t.left)} m from the stand); bar taken from the belt by the right pinch: ${one(g)}; ${heldLine}; words before the touch: ${msgs(before)}; hand held ${f2(far)} m from the head, ${where2}; actions: ${one(acts)}; jam ${jamTick !== null ? `at tick ${jamTick}, ${elapsed.toFixed(2)} s after the key (tick ${taken.tick})` : 'DID NOT COME'}; ceiling stopped ${f3(m.keyRoomCeilingDropM)} m down (spike tips ${f3(2.4 - m.keyRoomCeilingDropM)} m above the floor); budget ${budgetS === null ? 'UNKNOWN in this run' : `${budgetS.toFixed(2)} s`}; MARGIN ${margin === null ? 'not worked out here' : `${margin.toFixed(2)} s`}; state id ${s.stateId}; ${mechLine(m)}; ${toolsLine(r)}; ${msgs(r)}`);
    // the hand opens where it is, away from the belt
    const farO = await w.hand('right', armP); await e.step(4, 2);
    const rel = await pinch('right', 0);
    r = await e.report();
    await resultW(`${label}: the hand opened after the jam`, r.tools.prybar.location === 'rides_at' ? 'PASS' : 'FAIL', `hand opened ${f2(farO)} m from the head, ${f2(dist3(armP, ridePoint(r)))} m from the belt's ride point: ${one(rel)}; ${toolsLine(r)}; ${msgs(r)}`);
    if (r.tools.prybar.location === 'ground') {
      // the bar lies on the floor (the let-go away from the belt): the words 3.5 s on, then taken back and put on the belt
      const bp = r.tools.prybar.position;
      await handsAt(); await e.step(210, 30);
      const r35 = await e.report();
      let wk = null;
      if (Math.hypot(bp[0] - r35.walker.x, bp[2] - r35.walker.z) > 0.62) wk = await swingTo([bp[0], bp[2]], { stop: 0.45 });
      const farB = await reachTo('right', [bp[0], bp[1] + 0.03, bp[2]], true);
      const g2 = await pinch('right', 1);
      await w.setHead([0, 1.6, 0]); await e.step(1);
      let r2 = await e.report();
      await handTo('right', ridePoint(r2)); await e.step(2, 2);
      const rel2 = await pinch('right', 0);
      r2 = await e.report();
      await resultW(`${label}: the bar taken back from the floor and put on the belt`, r2.tools.prybar.location === 'rides_at' ? 'PASS' : 'FAIL', `the bar lay at ${at3(bp)}; 3.5 s after the let-go: ${msgs(r35)}; ${wk ? walked(wk) : 'no step needed'}; head bent, right hand at the bar ${f2(farB)} m from the head; closed: ${one(g2)}; hand carried to the belt's ride point and opened: ${one(rel2)}; ${toolsLine(r2)}`);
    }
    await handsAt(); await e.step(2, 2);
    return { ok: Boolean(jam), jamTick, elapsed, margin };
  };
  /** The key in the satchel, the pry bar on the belt, the right hand empty: the hand closed at six places on the line from the bar to the key. */
  const whichOne = async () => {
    await w.setHead([0, 1.6, 0]); await e.step(1);
    const out = []; let allOk = true;
    for (const f of [0, 0.25, 0.45, 0.55, 0.75, 1]) {
      let r = await e.report();
      if (r.tools.key.location !== 'rides_at' || r.tools.prybar.location !== 'rides_at') { out.push(`part ${f}: not tried (${toolsLine(r)})`); allOk = false; break; }
      const bp = ridePoint(r); const kp = keySlot(r); const barAt = r.tools.prybar.position;
      const p = [0, 1, 2].map((i) => bp[i] + (kp[i] - bp[i]) * f);
      await handTo('right', p); await e.step(2, 2);
      const g = await pinch('right', 1);
      r = await e.report();
      const at = g.length && g[0].at ? g[0].at : p;
      const got = /_hand$/.test(r.tools.key.location) ? 'key' : /_hand$/.test(r.tools.prybar.location) ? 'prybar' : 'nothing';
      const dk = dist3(at, kp); const db = dist3(at, bp);
      if (got !== (dk < db ? 'key' : 'prybar')) allOk = false;
      const rel = await pinch('right', 0);
      r = await e.report();
      out.push(`part ${f} of the way from the bar to the key, hand point ${at3(at)}${g.length && g[0].at ? '' : ' (as placed; no place given with the action)'}: ${f3(db)} m from the belt's ride point (the bar's own place in the state ${at3(barAt)}), ${f3(dk)} m from the key's satchel place -> took ${got} (${one(g)}); opened there: ${one(rel)}; ${toolsLine(r)}`);
    }
    await handsAt(); await e.step(2, 2);
    await resultW(`w which thing the closing ${MODE === 'controller' ? 'controller (squeeze)' : 'tracked hand (pinch)'} takes with the key and the pry bar both within 0.35 m: the nearer one each time`, allOk ? 'PASS' : 'FAIL', out.join(' | '));
  };
  const slabTrace = async (halfSeconds) => {
    const trace = [];
    for (let i = 0; i < halfSeconds; i++) { await e.step(30, 30); const m = await fullMech(); trace.push(`+${((i + 1) / 2).toFixed(1)}s door drop ${f3(m.keyRoomDoorDropProgress)} locked open ${m.keyRoomDoorsLockedOpen}`); }
    return trace.join(' | ');
  };
  const walkIn = async () => {
    const a = await swingTo([0, -65.0], { stop: 0.15 });
    const b = await swingTo([0, -66.6], { stop: 0.15 });
    const r = await e.report();
    say('walk in', `${walked(a)}; ${walked(b)}; ${where(r)}; ${toolsLine(r)}; ${keyLine(r)}; ${mechLine(await fullMech())}`);
    return String(r.areaId) === '6';
  };

  let budget = BUDGET_ENV;

  if (CASE === 'A') {
    // ---- trap 1: the key let go on the floor and taken back; then let go inside the shut far slab ------------------
    await section('A trap 1', async () => {
      await walkIn();
      const n0 = await setBacks();
      const t1 = await takeKey('A1 key taken from the pedestal by the right pinch (trap 1)');
      if (!t1.ok) return;
      const d = await letKeyGo((r) => [r.walker.x, r.walker.y + 1.0, r.walker.z + 0.55]);
      await resultW('a1 key let go in the Key Room over open floor, the trap running', d.ok && d.r.tools.key.location === 'ground' ? 'PASS' : 'FAIL', `${d.line}; ${((d.tick - t1.tick) / HZ).toFixed(1)} s after the key was taken`);
      if (d.ok && d.r.tools.key.location === 'ground') {
        const pk = await pickKeyUp();
        await resultW('a1 key taken back from the Key Room floor by pinch', pk.ok ? 'PASS' : 'FAIL', pk.line);
      }
      const v1 = await swingTo([-1.3, -68.9], { stop: 0.15 });
      const v2 = await swingTo([0, -69.45], { stop: 0.1 });
      let r = await e.report();
      say('to the far slab', `${walked(v1)}; ${walked(v2)}; ${where(r)}; ${((r.tick - t1.tick) / HZ).toFixed(1)} s after the key; ${mechLine(await fullMech())}; set-backs ${await setBacks()} (were ${n0})`);
      if ((await setBacks()) === n0) {
        const d2 = await letKeyGo(() => [0, FLOOR_Y + 1.0, -70.15]);
        let back = null; let words = 0; let sbIn = false;
        if (d2.ok && d2.r.tools.key.location === 'unreachable') {
          for (let i = 0; i < 60; i++) {
            await e.step(12, 12);
            r = await e.report();
            words += (r.messages ?? []).filter((x) => x.thing === 'key').length;
            if ((await setBacks()) > n0) { sbIn = true; break; }
            if (r.tools.key.location !== 'unreachable') { back = r.tick; break; }
          }
        }
        r = await e.report();
        await resultW('a4 key let go inside the shut far slab (cannot be reached)', d2.ok && d2.r.tools.key.location === 'unreachable' && back !== null && r.tools.key.location === 'rides_at' ? 'PASS' : 'FAIL', `${d2.line}; ${((d2.tick - t1.tick) / HZ).toFixed(1)} s after the key was taken; ${back !== null ? `the key was ${r.tools.key.location} again ${((back - d2.tick) / HZ).toFixed(1)} s after the hand opened (read each 0.2 s)` : sbIn ? 'the ceiling set the walker back before the key came back' : 'the key did not come back in 12 s'}; key words in those readings: ${words}; now ${keyLine(r)}`);
      }
      const sb = await waitSetBack(t1.tick, n0);
      say('trap 1 trace', sb.trace.join(' | '));
      const sl = setBackLine(sb, t1.tick);
      if (sb.came) budget = sl.s;
      await e.step(60, 30);
      r = await e.report();
      await resultW('b0 no jam (trap 1): the ceiling sets the walker back', sb.came ? 'PASS' : 'FAIL', `${sl.line}; after 1 s: ${where(r)}; state id ${(await state()).stateId}; ${mechLine(await fullMech())}; ${toolsLine(r)}; ${keyLine(r)}`);
    });

    // ---- trap 2: the key left lying on the floor until the ceiling sets the walker back ------------------------------
    await section('A trap 2', async () => {
      await walkIn();
      const n0 = await setBacks();
      const t2 = await takeKey('A2 key taken again (trap 2)');
      if (!t2.ok) return;
      const d = await letKeyGo((r) => [r.walker.x, r.walker.y + 1.0, r.walker.z + 0.55]);
      await e.step(210, 30);
      let r = await e.report();
      await resultW('a1 words over the key left on the Key Room floor, 3.5 s on', d.ok && (r.messages ?? []).some((x) => x.thing === 'key') ? 'PASS' : 'FAIL', `${d.line}; 3.5 s later: ${msgs(r)}; ${keyLine(r)}`);
      const sb = await waitSetBack(t2.tick, n0);
      say('trap 2 trace', sb.trace.join(' | '));
      const sl = setBackLine(sb, t2.tick);
      await e.step(60, 30);
      r = await e.report();
      const loc = r.tools.key.location;
      await resultW('a5 key lying on the Key Room floor when the ceiling sets the walker back', sb.came && (loc === 'pedestal' || loc === 'rides_at') ? 'PASS' : 'FAIL', `${sl.line}; after 1 s: ${where(r)}; ${keyLine(r)}; ${mechLine(await fullMech())}; ${msgs(r)}`);
      if (sb.came && loc === 'ground') {
        await walkIn();
        const pk = await pickKeyUp();
        await resultW('a5 key taken back from the floor after the set-back', pk.ok ? 'PASS' : 'FAIL', `${pk.line}; ${mechLine(await fullMech())}`);
      }
    });

    // ---- trap 3: the jam at a slow pace; then the fourth door's hold ------------------------------------------------
    await section('A trap 3', async () => {
      const r0 = await e.report();
      if (r0.walker.z > -66) await walkIn();
      const k0 = await e.report();
      let t3 = null;
      if (k0.tools.key.location === 'pedestal') t3 = await takeKey('A3 key taken again (trap 3)');
      if (!t3 || !t3.ok) { result('b1 jam at a slow pace', 'NOT RUN', `the key was ${k0.tools.key.location}, the trap could not be started again`); return; }
      const j = await jamWithBar(MODE === 'controller' ? 'b1 gears jammed by the pry bar held by squeeze, walking pace (left stick, no run)' : 'b1 gears jammed by the pry bar held by pinch, slow pace (hands 0.5 m/s)', SW_SLOW, MODE === 'controller' ? 'the left stick full forward, no run' : 'slow, each hand 0.5 m/s', t3, budget);
      if (!j.ok) return;
      say('far slab', `${await slabTrace(8)}; ${await door4()}`);
      const p0 = await swingTo([0, -69.3], { stop: 0.15 });
      const p1 = await swingTo([0, -71.0], { stop: 0.15 });
      await e.step(30, 10);
      let r = await e.report();
      const st = await call('deferredLoadStatus');
      const notReady = st.filter((x) => !x.ready).map((x) => x.id).join(', ') || 'none';
      const heldHere = String(r.areaId) === '6' && Math.abs(r.walker.z + 69.6) < 0.06;
      await resultW("c3 the fourth door's hold spot (the scorpion's files not yet come)", process.env.HOLD === '1' ? (heldHere ? 'PASS' : 'FAIL') : 'measure', `${walked(p0)}; ${walked(p1)}; ${where(r)} z ${f3(r.walker.z)}; ${await door4()}; sections not ready: ${notReady}; requests held unanswered: ${heldRoutes.length}; ${mechLine(await fullMech())}; ${msgs(r)}; set-backs ${await setBacks()}`);
      if (process.env.HOLD === '1') {
        holding = false; const nHeld = heldRoutes.length;
        for (const rt of heldRoutes) rt.continue().catch(() => {});
        heldRoutes.length = 0;
        const tick0 = r.tick; const wall0 = Date.now(); let came = false;
        for (let i = 0; i < 120; i++) {
          const s2 = await call('deferredLoadStatus');
          if (s2.find((x) => x.id === 'gallery_scorpion')?.ready) { came = true; break; }
          await e.page.waitForTimeout(1500);
          await e.step(6, 6);
        }
        r = await e.report();
        say('let go', `${nHeld} held request(s) answered; gallery_scorpion ${came ? 'ready' : 'NOT ready'} after ${((Date.now() - wall0) / 1000).toFixed(0)} s of the machine's clock and ${r.tick - tick0} ticks of standing; ${await door4()}`);
        say('far slab', `${await slabTrace(8)}; ${await door4()}`);
        const p2 = await swingTo([0, -71.0], { stop: 0.15 });
        await e.step(30, 10);
        r = await e.report();
        await resultW('c1 the fourth door by tracked hands, Key Room to Gallery, once the files came', String(r.areaId) === '7' && r.walker.z < -70.5 ? 'PASS' : 'FAIL', `${walked(p2)}; ${where(r)}; ${await door4()}; ${mechLine(await fullMech())}; ${toolsLine(r)}; ${keyLine(r)}; set-backs ${await setBacks()}; state id ${(await state()).stateId}`);
        if (String(r.areaId) === '7') {
          // the 97th's order: the key let go in the Gallery and taken back, then the fourth door the other way
          const d = await letKeyGo((rr) => [rr.walker.x, rr.walker.y + 1.0, rr.walker.z - 0.55]);
          await e.step(210, 30);
          r = await e.report();
          await resultW('a2 key let go in the Gallery over open floor', d.ok && r.tools.key.location === 'ground' ? 'PASS' : 'FAIL', `${d.line}; 3.5 s later: ${msgs(r)}; ${keyLine(r)}`);
          if (r.tools.key.location === 'ground') {
            const pk = await pickKeyUp();
            await resultW('a2 key taken back from the Gallery floor by pinch', pk.ok ? 'PASS' : 'FAIL', pk.line);
          }
          await section('w which thing the hand takes', whichOne);
          const b0 = await swingTo([0, -70.0], { stop: 0.15 });
          const b1 = await swingTo([0, -69.2], { stop: 0.15 });
          await e.step(30, 10);
          r = await e.report();
          await resultW('c2 the fourth door by tracked hands, Gallery back to Key Room', String(r.areaId) === '6' && r.walker.z > -69.6 ? 'PASS' : 'FAIL', `${walked(b0)}; ${walked(b1)}; ${where(r)}; ${await door4()}; ${toolsLine(r)}; ${keyLine(r)}; set-backs ${await setBacks()}`);
        }
      }
    });
  }

  if (CASE === 'B') {
    // the bridge as play leaves it: set by the TEST (the walker was put past it by the test)
    const bridge = { bridgeOilBasinLit: true, bridgeGutterFireProgress: 1, bridgeFarBowlsLit: true, bridgeChainPulled: true, bridgeSwingProgress: 1 };
    const setBridge = async () => {
      const s0 = await state();
      const okB = await call('sessionMechanisms', bridge);
      const s1 = await state();
      say('bridge', `set by the TEST (accepted ${okB}): ${Object.keys(bridge).map((k) => `${k} ${short(s0.mechanisms[k])} -> ${short(s1.mechanisms[k])}`).join(', ')}`);
      await e.step(4, 2);
    };
    const BRIDGE_LATE = process.env.BRIDGE_LATE === '1', SKIP_BRIDGE = process.env.SKIP_BRIDGE === '1';
    if (!BRIDGE_LATE && !SKIP_BRIDGE) await setBridge();
    await handsAt(); await e.step(4, 2);
    let jammed = false;
    await section('B jam', async () => {
      await walkIn();
      const t1 = await takeKey('B1 key taken from the pedestal by the right pinch');
      if (!t1.ok) return;
      const j = await jamWithBar(MODE === 'controller' ? 'b2 gears jammed by the pry bar held by squeeze, running (left stick pressed in)' : 'b2 gears jammed by the pry bar held by pinch, quick pace (hands 2.4 m/s)', SW_QUICK, MODE === 'controller' ? 'the left stick full forward and pressed in (run)' : 'quick, each hand 2.4 m/s', t1, budget);
      jammed = j.ok;
      if (j.ok) say('far slab', `${await slabTrace(7)}; ${await door4()}`);
    });
    if (jammed) {
      await section('B door 4 and the Gallery', async () => {
        const p0 = await swingTo([0, -69.3], { stop: 0.15 });
        const p1 = await swingTo([0, -71.0], { stop: 0.15 });
        await e.step(30, 10);
        let r = await e.report();
        await resultW('c1 the fourth door by tracked hands, Key Room to Gallery', String(r.areaId) === '7' && r.walker.z < -70.5 ? 'PASS' : 'FAIL', `${walked(p0)}; ${walked(p1)}; ${where(r)}; ${await door4()}; ${mechLine(await fullMech())}; ${toolsLine(r)}; set-backs ${await setBacks()}; state id ${(await state()).stateId}`);
        if (String(r.areaId) === '7') {
          const d = await letKeyGo((rr) => [rr.walker.x, rr.walker.y + 1.0, rr.walker.z - 0.55]);
          await e.step(210, 30);
          r = await e.report();
          await resultW('a2 key let go in the Gallery over open floor', d.ok && r.tools.key.location === 'ground' ? 'PASS' : 'FAIL', `${d.line}; 3.5 s later: ${msgs(r)}; ${keyLine(r)}`);
          if (r.tools.key.location === 'ground') {
            const pk = await pickKeyUp();
            await resultW('a2 key taken back from the Gallery floor by pinch', pk.ok ? 'PASS' : 'FAIL', pk.line);
          }
        }
        const b0 = await swingTo([0, -70.0], { stop: 0.15 });
        const b1 = await swingTo([0, -69.2], { stop: 0.15 });
        await e.step(30, 10);
        r = await e.report();
        await resultW('c2 the fourth door by tracked hands, Gallery back to Key Room', String(r.areaId) === '6' && r.walker.z > -69.6 ? 'PASS' : 'FAIL', `${walked(b0)}; ${walked(b1)}; ${where(r)}; ${await door4()}; ${mechLine(await fullMech())}; ${toolsLine(r)}; ${keyLine(r)}; set-backs ${await setBacks()}`);
      });
      if (!SKIP_BRIDGE) await section('B the Blade Bridge', async () => {
        if (BRIDGE_LATE) await setBridge();
        const n0 = await setBacks();
        const legs = [];
        for (const pt of [[0.45, -67.0], [0, -66.4], [0, -65.0], [-0.45, -64.2], [-0.45, -62.9]]) {
          const leg = await swingTo(pt, { stop: 0.12 });
          legs.push(walked(leg));
          if (leg.held) break;
        }
        let r = await e.report(); const s = await state();
        const onDeck = r.walker.z > -63.5 && r.walker.z < -62.5 && Math.abs(r.walker.x) < 0.8;
        say('to the bridge', `${legs.join('; ')}; ${where(r)}; walker y ${f2(r.walker.y)}; set-backs ${s.danger.setBackCount} (were ${n0}); bridgeSwingProgress ${short(s.mechanisms.bridgeSwingProgress)}; ${toolsLine(r)}; ${keyLine(r)}`);
        if (!onDeck || s.danger.setBackCount !== n0) { result('a3 key let go on the Blade Bridge', 'NOT RUN', `the walker did not come to stand on the deck: ${where(r)}, set-backs ${s.danger.setBackCount} (were ${n0})`); return; }
        const d = await letKeyGo((rr) => [rr.walker.x, rr.walker.y + 1.0, rr.walker.z + 0.55]);
        await e.step(210, 30);
        r = await e.report();
        await resultW('a3 key let go on the Blade Bridge, over the deck', d.ok && r.tools.key.location === 'ground' ? 'PASS' : 'FAIL', `${d.line}; 3.5 s later: ${msgs(r)}; ${keyLine(r)}; ${where(r)}; set-backs ${await setBacks()}`);
        if (r.tools.key.location === 'ground') {
          const pk = await pickKeyUp();
          await resultW('a3 key taken back from the deck by pinch', pk.ok ? 'PASS' : 'FAIL', `${pk.line}; ${where(pk.r)}; set-backs ${await setBacks()}`);
        }
        r = await e.report();
        if (r.tools.key.location !== 'rides_at') { result('a4 key let go over the shaft', 'NOT RUN', `the key is ${r.tools.key.location}`); return; }
        const d2 = await letKeyGo((rr) => [rr.walker.x - 0.55, rr.walker.y + 1.1, rr.walker.z]);
        let back = null; let words = 0;
        if (d2.ok && d2.r.tools.key.location === 'unreachable') {
          for (let i = 0; i < 60; i++) {
            await e.step(12, 12);
            r = await e.report();
            words += (r.messages ?? []).filter((x) => x.thing === 'key').length;
            if (r.tools.key.location !== 'unreachable') { back = r.tick; break; }
          }
        }
        r = await e.report();
        await resultW('a4 key let go over the shaft beside the deck (the pit: cannot be reached)', d2.ok && d2.r.tools.key.location === 'unreachable' && back !== null && r.tools.key.location === 'rides_at' ? 'PASS' : 'FAIL', `${d2.line}; ${back !== null ? `the key was ${r.tools.key.location} again ${((back - d2.tick) / HZ).toFixed(1)} s after the hand opened (read each 0.2 s)` : 'the key did not come back in 12 s'}; key words in those readings: ${words}; now ${keyLine(r)}; ${where(r)}; set-backs ${await setBacks()} (were ${n0})`);
      });
    }
  }

  {
    const r = await e.report(); const s = await state();
    await resultW('9 at the end', r.tools.key.location === 'rides_at' ? 'PASS' : 'FAIL', `${where(r)}; ${toolsLine(r)}; ${keyLine(r)}; state id ${s.stateId}; set-backs ${s.danger.setBackCount}; ${mechLine(await fullMech())}; the lock at the sarcophagus was NOT reached in this run`);
  }
  say('not found', `${notFound.length} request(s) answered 404: ${notFound.join(' , ') || 'none'}`);
  const errs = e.consoleLines.filter((l) => /error|exception|uncaught/i.test(typeof l === 'string' ? l : JSON.stringify(l)));
  result('10 console', errs.length === 0 ? 'clean' : 'errors', `${e.consoleLines.length} console line(s), ${errs.length} with error words${errs.length ? `: ${errs.slice(0, 4).map((l) => (typeof l === 'string' ? l : JSON.stringify(l)).slice(0, 200)).join(' || ')}` : ''}; worst flagged drawn in ${unitName} at any reading: ${flaggedWorst}`);
} catch (err) {
  say('STOPPED', String(err && err.stack ? err.stack : err).slice(0, 1200));
  process.exitCode = 1;
} finally {
  console.log('\n==== RESULTS ====');
  for (const l of out) console.log(l);
  try { for (const rt of heldRoutes) rt.continue().catch(() => {}); } catch { /* closing */ }
  await e.close();
}
