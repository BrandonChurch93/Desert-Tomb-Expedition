#!/usr/bin/env node
/**
 * Job 494tn item 2 (lead, 12:46 AM MT Dec 23): the live rows for job 494tj under ruling 538sf, on the built page in the
 * emulated Quest 3 session (iwer; a software headset, NOT a real Quest 3).
 * Ruling 538sf as given by the lead: after the jam the bar stays wedged in the gears; the pull is allowed only once
 * the slabs are fully up; M35 plays once at the pull and never at the jam; the trap stays off and the doors stay open;
 * a walker who leaves without the bar can come back through Door 4 and pull it.
 * Round 53, job 494ug (lead, 4:04 AM MT Dec 23): the same rows with the REAL sound packs (SILENT_PACK=1 for the old
 * silence), HAND=left for the left-hand pull, and row L: the press at the bar inside the lift, measured, not judged.
 * MODE=hand: tracked hands (pinch, Dig Camp's shared arm swing). MODE=controller: squeeze takes, trigger uses, left stick walks.
 * PART=A: jam; bar drawn wedged; no pull offered during the lift; pull; bar in the pulling hand; M35 once; doors still open.
 * PART=B: jam; bar drawn wedged; no pull during the lift; leave without the bar through Door 4; come back; pull; hand; M35 once; doors.
 * Set by the TEST (said in the output, SEEDED): after the camp's tools are taken by hand the walker is put on the
 * Bridge's far ledge [0, -63.5]; the four sound packs (404 here, with Sound, ruling 538rn) are answered with silence
 * so that the page's own starts of a sound can be counted (see pull_lib.mjs). Nothing else is set.
 * No picture is saved or opened. Nothing is drawn over a picture. No file of the game is edited.
 * Round 54, job 494vh item 1 (lead, 7:38 AM MT Dec 23), ruling 538tl: "take_key gives the key to the hand that took it; the
 * other hand keeps what it holds." This copy STOPS after the key: row K reads what each hand held before the close, at
 * once after it, after the let-go, and 1, 3 and 5 s on. HAND=left: the LEFT takes the key, the RIGHT holds the lit torch.
 * HAND=right: the RIGHT takes the key, the LEFT holds the lit torch.
 *
 *   MODE=controller PART=A node out/work/keyroom_r52/pull_rows.mjs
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
import { instrument, soundRead, soundLine, m35Verdict, wedgeRead, pullWords, JAM_STAND, drainPullWords, inLiftWords, stampLine, packLoadLine, wallTorchPoints, SILENT } from '../keyroom_r55/pull_lib.mjs';
// Round 53 (job 494ug): HAND=left runs the whole thing mirrored: the pry bar, the key, the jam and the pull by the LEFT
// hand (the page's "other" hand), the lit torch kept shut in the RIGHT (the page's "main" hand).
const PULL = process.env.HAND === 'left' ? 'left' : 'right';
const HOLD_SIDE = PULL === 'left' ? 'right' : 'left';
const PULL_LOC = PULL === 'left' ? 'other_hand' : 'main_hand';
const HOLD_LOC = PULL === 'left' ? 'main_hand' : 'other_hand';
const WT = wallTorchPoints();

const heldRoutes = []; const notFound = [];
const e = await openEmulator({ tier: 'rough', onPage: (page) => {
  page.on('response', (r) => { if (r.status() === 404) notFound.push(r.url().replace(/^https?:\/\/[^/]+/, '')); });
  instrument(page).catch((err) => console.log(`instrument failed: ${err}`));
} });
const call = (n, ...aa) => e.page.evaluate(([nn, x]) => window.__DTE__[nn](...x), [n, aa]);
const w = wearer(e, config);
const SW = armSwinger(e, w, config, { roomM: 0, coastM: Number(process.env.COAST_M ?? 0.05) }); // no real steps: the reaches below take the head over the middle of the floor space
const state = () => call('state');

const MECH_RE = /keyRoom|keyTaken|keyroom|prybar|pryBar|wedg/i;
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
/* notFound: declared before the page is opened */ // the walk holds 0.35 s after the last swing: about 0.45 m at walking speed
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
  for (let round = 0; round < 6; round++) {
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
    // the pry bar: the pulling hand's pinch, then let go at the place where it rides
    let p = r.tools.prybar.position; let point = [p[0], p[1] + 0.03, p[2]];
    let wk = await swingTo([point[0], point[2]], { stop: 0.45 });
    let far = await reachTo(PULL, point, point[1] - (await e.report()).walker.y < 0.7);
    let a = await pinch(PULL, 1);
    r = await e.report();
    say('camp pry bar', `${walked(wk)}; ${PULL} hand ${f2(far)} m from the head (arm ${ARM_M}); pinch: ${one(a)}; ${toolsLine(r)}`);
    await w.setHead([0, 1.6, 0]); await e.step(1);
    const rideCmd = [r.walker.x, r.walker.y + RIDE_UP, r.walker.z];
    far = await w.hand(PULL, rideCmd); await e.step(2, 2);
    a = await pinch(PULL, 0);
    r = await e.report();
    if (a.length && a[0].at) {
      const off = [a[0].at[0] - rideCmd[0], a[0].at[1] - rideCmd[1], a[0].at[2] - rideCmd[2]];
      say('hand point', `the game's own hand point at this let-go ${p3(a[0].at)}; the place given to the emulator ${p3(rideCmd)}; apart [${off.map(f3).join(', ')}] m (rig yaw ${f2(r.rig.yaw)}); the tool ${(MODE === 'controller' || PULL === 'left') && !process.env.HAND_OFF ? 'takes this as its hand offset from here on' : `keeps its offset [${handOff.join(', ')}]`}`);
      if ((MODE === 'controller' || PULL === 'left') && !process.env.HAND_OFF) handOff = off;
    }
    say('camp pry bar', `let go at the ride point (${f2(far)} m from the head): ${one(a)}; ${toolsLine(r)}`);
    // the torch: the other hand's pinch, kept shut from here on
    p = r.tools.torch.position; point = [p[0], p[1] + 0.03, p[2]];
    wk = await swingTo([point[0], point[2]], { stop: 0.45 });
    far = await reachTo(HOLD_SIDE, point, point[1] - (await e.report()).walker.y < 0.7);
    a = await pinch(HOLD_SIDE, 1);
    r = await e.report();
    say('camp torch', `${walked(wk)}; ${HOLD_SIDE} hand ${f2(far)} m from the head; pinch: ${one(a)}; ${toolsLine(r)}`);
    await w.setHead([0, 1.6, 0]); await e.step(1);
    // the lamp: the held torch touched to the flame
    const table = pathOf(1)[3];
    wk = await swingTo([table[0], table[2]], { stop: 0.15 });
    const n0 = (await e.report()).actions.length;
    far = await reachTo(HOLD_SIDE, [LAMP_FLAME[0], LAMP_FLAME[1] + 0.07, LAMP_FLAME[2]]);
    await e.step(6, 2);
    r = await e.report();
    if (!r.tools.torch.lit && MODE === 'controller') { const u = await w.use(HOLD_SIDE); r = await e.report(); say('camp lamp', `the touch did not light it; ${HOLD_SIDE} trigger: ${one(u)}`); }
    say('camp lamp', `${walked(wk)}; ${HOLD_SIDE} hand at the flame, ${f2(far)} m from the head; actions: ${one(r.actions.slice(n0))}; ${toolsLine(r)}`);
    await resultW('0 camp set-up by tracked hands', r.tools.torch.lit && r.tools.torch.location === HOLD_LOC && r.tools.prybar.location === 'rides_at' ? 'works' : 'does not work', `the pulling hand of this run is the ${PULL.toUpperCase()} (the page's place for it: "${PULL_LOC}"), the torch is kept in the ${HOLD_SIDE} ("${HOLD_LOC}"); ${toolsLine(r)} at tick ${r.tick}`);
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
      try { await w.setHead([0, 1.6, 0]); { const o = { left: { stick: [0, 0], click: false }, right: {} }; Object.assign(o[HOLD_SIDE], { pinch: 1, squeeze: 1 }); Object.assign(o[PULL], { pinch: 0, squeeze: 0, trigger: 0 }); await e.set(o); } await handsAt(); await e.step(2, 2); } catch { /* the next section says */ }
    }
  };

  const takeKey = async (label) => {
    const m0 = await fullMech();
    const wk = await swingTo([-1.3, -68.0], { stop: 0.15 });
    const far = await reachTo(PULL, [KEY[0], KEY[1] + 0.03, KEY[2]]);
    await e.step(10, 2);
    const before = await e.report();
    const a = await pinch(PULL, 1);
    const r = await e.report(); const m1 = await fullMech(); const s = await state();
    const rel = await pinch(PULL, 0);
    const r3 = await e.report();
    const ok = a.some((x) => x.action === 'take_key');
    await resultW(label, ok ? 'PASS' : 'FAIL', `${walked(wk)}; ${keyLine(before)} before; ${PULL} hand at the key, ${f2(far)} m from the head; words before the pinch: ${msgs(before)}; pinch: ${one(a)}; at once: ${mechDiff(m0, m1)}; held at once after it, before the let-go: ${toolsLine(r)}; state id ${s.stateId}; the pinch let go: ${one(rel)}; ${toolsLine(r3)}; ${keyLine(r3)}`);
    return { tick: r.tick, ok, before, a, r, rel, r3, m1 };
  };
  const walkIn = async () => {
    const a = await swingTo([0, -65.0], { stop: 0.15 });
    const b = await swingTo([0, -66.6], { stop: 0.15 });
    const r = await e.report();
    say('walk in', `${walked(a)}; ${walked(b)}; ${where(r)}; ${toolsLine(r)}; ${keyLine(r)}; ${mechLine(await fullMech())}`);
    return String(r.areaId) === '6';
  };

  // ================= job 494tn item 2: the pull rows for job 494tj, ruling 538sf ====================================
  const PART = process.env.PART === 'B' ? 'B' : 'A';
  const SIDE = PULL; const SIDE_LOC = PULL_LOC;
  const CLOSE = MODE === 'controller' ? 'squeeze' : 'pinch';
  const drain = () => e.page.evaluate(() => (window.__WORDS_ALL__ ?? []).splice(0));
  const snd = () => soundRead(e.page);
  const liftNow = async () => (await fullMech()).keyRoomDoorDropProgress;
  const uniq = (texts) => { const u = [...new Set(texts)]; return u.length ? u.map((t) => JSON.stringify(t)).join(' ') : 'none'; };
  const boxMid = (th) => [(th.box[0] + th.box[3]) / 2, (th.box[1] + th.box[4]) / 2, (th.box[2] + th.box[5]) / 2];
  /** Where the hand is sent for the pull: the pry bar's own mesh if it is drawn by the gears, else the page's point for it, else the gears' point. */
  const barPoint = (r) => {
    const th = r.things ? r.things.prybar : null;
    if (th && th.visible && th.box && dist3(boxMid(th), GEARS) <= 1.5) return { p: boxMid(th), what: "the middle of the pry bar's own mesh" };
    const p = r.tools.prybar.position; const loc = r.tools.prybar.location;
    if (p && dist3(p, GEARS) <= 1.5 && !/_hand$/.test(loc) && loc !== 'rides_at' && loc !== 'ground') return { p, what: "the page's point for the pry bar" };
    return { p: GEARS, what: "the gears' own point" };
  };
  /** The wedge read; the Key Room's mesh rows are asked for only when the page says wedged and the bar's own mesh is not drawn at the gears. */
  let rows0 = null;
  const wedge = async (r) => { let x = wedgeRead(r, null, null); if (x.wedged && !x.drawn) x = wedgeRead(r, rows0, await rows()); return x; };
  /** The empty right hand put at the bar (no farther than the arm reaches) and closed; a controller's trigger after it if the close took nothing. */
  const closeAtBar = async (target) => {
    let r = await e.report();
    const t = target ?? barPoint(r);
    const o0 = await pinch(SIDE, 0);
    await w.lookAt(t.p); await w.setHead([0, 1.6, 0]); await e.step(1);
    r = await e.report();
    const head = [r.walker.x, r.walker.y + 1.6, r.walker.z];
    const len = dist3(head, t.p); const k = Math.min(1, (ARM_M - 0.03) / len);
    const hp = [0, 1, 2].map((i) => head[i] + (t.p[i] - head[i]) * k);
    const far = await handTo(SIDE, hp); await e.step(2, 2);
    const before = await e.report(); const n0 = before.actions.length; const p0 = await liftNow();
    const mB = await fullMech(); const evB = (await state()).events.length; const sndB = (await snd()).plays.length;
    const g = await pinch(SIDE, 1); const rG = await e.report(); const mG = await fullMech(); await e.step(2, 2);
    let r2 = await e.report(); let trig = '';
    if (!/_hand$/.test(r2.tools.prybar.location) && MODE === 'controller') { const u = await w.use(SIDE); r2 = await e.report(); trig = `; then the ${PULL} TRIGGER pulled: ${one(u)}`; }
    const acts = r2.actions.slice(n0); const p1 = await liftNow();
    const got = /_hand$/.test(r2.tools.prybar.location);
    const first = acts.find((x) => x.kind !== 'release') ?? acts[0];
    const mA = await fullMech(); const evNew = (await state()).events.slice(evB); const sndNew = (await snd()).plays.slice(sndB);
    return { got, r: r2, acts, tick: first ? first.tick : r2.tick, hp, p0, p1, before, g, rG, mB, mG, mA, evNew, sndNew, target: t, trig,
      line: `${o0.length ? `hand opened first: ${one(o0)}; ` : ''}the ${PULL} hand sent to ${t.what} ${at3(t.p)} (${f2(len)} m from the head; the hand put ${f2(far)} m from the head at ${at3(hp)}, ${f2(dist3(hp, t.p))} m from it); words before the ${CLOSE}: ${msgs(before)}; slab drop ${f3(p0)} before; ${CLOSE}: ${one(g)}${g.length && g[0].at ? ` at ${at3(g[0].at)}` : ''}${trig}; slab drop ${f3(p1)} after; ${toolsLine(r2)}` };
  };
  /** The pull: from where he stands; nearer if the arm does not reach; at the gears' own point if the bar's point took nothing. */
  const pull = async () => {
    const lines = [];
    let r = await e.report(); let t = barPoint(r);
    const was = (await wedge(r)).wedged; lines.push(`before the pull the bar was ${was ? 'wedged' : `NOT wedged (the page's place for it: "${r.tools.prybar.location}")`}`);
    if (Math.hypot(t.p[0] - r.walker.x, t.p[2] - r.walker.z) > 0.75) { const wk = await swingTo([t.p[0], t.p[2]], { stop: 0.6 }); lines.push(walked(wk)); }
    let c = await closeAtBar(); lines.push(`try 1: ${c.line}`);
    if (!c.got) { await pinch(SIDE, 0); c = await closeAtBar({ p: GEARS, what: "the gears' own point" }); lines.push(`try 2: ${c.line}`); }
    if (!c.got) { await pinch(SIDE, 0); const wk = await swingTo(JAM_STAND, { stop: 0.15 }); c = await closeAtBar(); lines.push(`try 3 from the jam's stand: ${walked(wk)}; ${c.line}`); }
    return { ...c, was, ok: was && c.got, line: lines.join(' || ') };
  };
  /** Row L (job 494ug item 3): the press at the bar inside the lift, MEASURED and not judged. `c` is what closeAtBar gave. */
  const heldBy = (r) => { const of = (loc) => ['torch', 'prybar', 'key', 'disc', 'mask'].filter((id) => r.tools[id] && r.tools[id].location === loc).map((id) => (id === 'torch' ? `torch (${r.tools.torch.lit ? 'lit' : 'unlit'})` : id)).join(' and ') || 'nothing'; return `RIGHT hand (the page's "main_hand"): ${of('main_hand')}; LEFT hand ("other_hand"): ${of('other_hand')}`; };
  const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
  const liftPressLine = (c) => {
    const far = WT.torch_far_wall; const right = WT.torch_right_wall;
    if (!far || !right) return 'the wall torches\' flame points could not be read from src/world/keyroom/spec.ts';
    const act = c.g.find((x) => x.kind !== 'release') ?? c.g[0] ?? null;
    const hand = act && act.at ? act.at : null;
    const hPt = hand ?? c.hp; const hWhat = hand ? "the game's own hand point of that action" : 'no action gave a hand point: the place the tool sent the hand to';
    const bar = c.before.tools.prybar.position; const wk = [c.before.walker.x, c.before.walker.y, c.before.walker.z];
    const tb = c.before.things && c.before.things.torch && c.before.things.torch.box ? boxMid(c.before.things.torch) : null;
    const litB = JSON.stringify(c.mB.keyRoomWallTorchesLit); const litG = JSON.stringify(c.mG.keyRoomWallTorchesLit); const litA = JSON.stringify(c.mA.keyRoomWallTorchesLit);
    const ev = c.evNew.filter((x) => /wall torch/i.test(x.detail ?? ''));
    return `the ${PULL} ${CLOSE} at the bar: tick of the press ${act ? act.tick : `${c.rG.tick} (no action came of it)`}, slab drop ${f3(c.p0)} before it and ${f3(c.mG.keyRoomDoorDropProgress)} at once after; the page's answer: ${one(c.g)}${c.trig}; held before the press: ${heldBy(c.before)}; the pressing hand at ${at3(hPt)} (${hWhat}); hand to the bar's point ${at3(bar)} (the page's own point for the pry bar, place "${c.before.tools.prybar.location}"): ${f2(dist3(hPt, bar))} m (the pull's reach is 0.35 m); hand to the far wall torch's flame ${at3(far)}: ${f2(dist3(hPt, far))} m; hand to the right wall torch's flame ${at3(right)}: ${f2(dist3(hPt, right))} m; the walker at [${f2(wk[0])}, ${f2(wk[2])}]: ${f2(flat(wk, far))} m on the floor plan from the far wall torch, ${f2(flat(wk, right))} m from the right wall torch (the press's reach to a wall torch is 2.0 m on the floor plan, KEYROOM_WALL_TORCH_REACH_M), ${f2(Math.hypot(JAM_STAND[0] - wk[0], JAM_STAND[1] - wk[2]))} m from the jam's stand [${JAM_STAND.join(', ')}]; the held torch's own mesh ${tb ? `at ${at3(tb)}, ${f2(dist3(tb, far))} m from the far wall torch's flame (the touch that lights without a press reaches 0.85 m, KEYROOM_WALL_TORCH_TOUCH_M)` : 'not read'}; keyRoomWallTorchesLit ${litB} before, ${litG} one tick after the press, ${litA} after the read; events of it: ${ev.length ? ev.map((x) => `${x.type}@${x.tick} ${x.detail}`).join(' ; ') : 'none'}; sounds the page started with it: ${c.sndNew.filter((p) => !p.loop).map((p) => `${p.cue}@${p.tick}`).join(' ') || 'none'}; messages at once after: ${msgsOnly(c.rG)}`;
  };
  const doorsTrace = async (halfSeconds, sb0, ceil0) => {
    const trace = []; let ok = true;
    for (let i = 0; i < halfSeconds; i++) {
      await e.step(60, 30);
      const m = await fullMech(); const sb = await setBacks();
      const good = m.keyRoomDoorDropProgress <= 0.0005 && m.keyRoomDoorsLockedOpen === true && m.keyRoomTrapActive === false && m.keyRoomCeilingDropM <= ceil0 + 1e-6 && sb === sb0;
      if (!good) ok = false;
      if (i % 2 === 1 || !good) trace.push(`+${i + 1}.0s slab drop ${f3(m.keyRoomDoorDropProgress)} locked open ${m.keyRoomDoorsLockedOpen} trap ${m.keyRoomTrapActive} ceiling ${f3(m.keyRoomCeilingDropM)} set-backs ${sb}`);
    }
    return { ok, line: trace.join(' | ') };
  };

  await section(`pull rows, part ${PART}`, async () => {
    say('part', `PART ${PART}; ${MODE === 'controller' ? 'controllers' : 'tracked hands'}; pulling hand ${PULL.toUpperCase()}; ${soundLine(await snd())}`);
    say('packs', packLoadLine());
    await walkIn();
    const taken = await takeKey(`p0 key taken from the pedestal by the ${PULL} ${CLOSE} (the trap starts)`);
    if (!taken.ok) return;
    { // ======== job 494vs part A (lead, 10:48 AM MT Dec 23), headset ways: presses / touches at spots, far to near, until the gears jam ========
      const ACT = process.env.ACT ?? 'press'; // press: the bar rides, the empty hand closes | touch: the bar drawn from the belt, the closed hand carried toward the gears, no new press
      const SPOTS = (process.env.SPOTS ?? 'corner,3.6,3.4').split(',');
      const JAMP = [-1.9, -68.8]; const LG = [-2.9, -2.02, -69.18]; const SG = [-2.82, -2.14, -68.74];
      const SPOT = { corner: [1.3, -66.1], '3.6': [0.78, -66.4], '3.4': [0.51, -66.4], '3.0': [-0.1, -66.4], '2.5': [-1.2, -66.4], '2.0': [-1.9, -66.8], '1.5': [-1.9, -67.3], '1.0': [-1.9, -67.8], '0.5': [-1.9, -68.3], ped: null };
      const dJ = (r) => Math.hypot(r.walker.x - JAMP[0], r.walker.z - JAMP[1]);
      const trapL = async () => { const m = await fullMech(); return `trap ${m.keyRoomTrapActive}, jammed ${m.keyRoomGearsJammed}, slab drop ${f3(m.keyRoomDoorDropProgress)}, ceiling down ${f3(m.keyRoomCeilingDropM)} m, set-backs ${await setBacks()}`; };
      const jammed = async () => (await fullMech()).keyRoomGearsJammed === true;
      const sb0 = await setBacks();
      const go = async (pt, stop) => {
        const r0 = await e.report();
        const t = MODE === 'controller' ? await stickTo(pt, { stop }) : await SW_QUICK.swingTo(pt, { stop });
        const r = await e.report();
        return `${r.tick - r0.tick} ticks from [${f2(r0.walker.x)}, ${f2(r0.walker.z)}] to [${f2(r.walker.x)}, ${f2(r.walker.z)}]`;
      };
      const gearsOf = (p) => `${f2(dist3(p, LG))} m from the large gear's centre (touch limit 0.86), ${f2(dist3(p, SG))} m from the small gear's (limit 0.71)`;
      say('part A', `ACT ${ACT}; spots ${SPOTS.join(', ')}; ${MODE === 'controller' ? 'controllers' : 'tracked hands'}; the ${PULL} hand acts, the ${HOLD_SIDE} keeps the lit torch; the jam point of the code [${JAMP}] (floor plan), reach 3.5 m (src/walk/live-step.ts:1229); after the key: ${await trapL()}; ${toolsLine(taken.r3)}`);
      let jam = null; let barInHand = false; const handAts = [];
      if (ACT === 'touch') {
        // the bar drawn from the belt where he stands, by a close of the hand at the bar's riding point
        let r = await e.report();
        await w.setHead([0, 1.6, 0]); await w.hand(PULL, ridePoint(r)); await e.step(2, 2);
        const g = await pinch(PULL, 1);
        r = await e.report(); barInHand = r.tools.prybar.location === PULL_LOC;
        await resultW('A draw: the pry bar taken from the belt', barInHand ? 'MEASURED: in the hand' : 'MEASURED: NOT in the hand', `the walker at [${f3(r.walker.x)}, ${f3(r.walker.z)}], ${f3(dJ(r))} m from the jam point; the ${PULL} hand put at the bar's riding point ${at3(ridePoint(r))} and closed (${CLOSE}): ${one(g)}; the hand's own point by the action ${atOf(g)}; ${toolsLine(r)}; ${await trapL()}`);
        if (await jammed()) jam = { name: 'the draw', tick: r.tick, how: `the ${CLOSE} at the belt` };
      }
      for (const name of jam ? [] : SPOTS) {
        let wkLine = 'no step taken (the spot where the key was taken)';
        if (SPOT[name]) {
          const q0 = await e.report(); const p = SPOT[name]; const legs = [];
          if (p[0] > -1.5 && q0.walker.x <= -1.1 && q0.walker.z < -67.2) legs.push(await go([-1.6, -66.9], 0.2));
          if (p[0] <= -1.5 && q0.walker.x > -1.5) legs.push(await go([-1.9, -67.0], 0.15));
          legs.push(await go(p, 0.06));
          wkLine = legs.join('; ');
        }
        if (await jammed()) { const r = await e.report(); jam = { name, tick: r.tick, how: 'ON THE WALK, before any press or reach at the spot' }; await resultW(`A ${MODE} ${ACT} ${name}`, 'JAM ON THE WALK', `${wkLine}; ${where(r)}; actions in the last 40: ${one(r.actions.slice(-6))}; ${toolsLine(r)}; ${await trapL()}`); break; }
        if ((await setBacks()) !== sb0) { const r = await e.report(); const s = await state(); await resultW(`A ${MODE} ${ACT} ${name}`, 'SET BACK', `a set-back came before the press: ${JSON.stringify(s.danger.lastSetBack).slice(0, 300)}; ${wkLine}; ${where(r)}; ${toolsLine(r)}; ${keyLine(r)}; ${await trapL()}`); break; }
        await w.lookAt(GEARS); await w.setHead([0, 1.6, 0]); await e.step(1);
        let r = await e.report();
        const head = [r.walker.x, r.walker.y + 1.6, r.walker.z];
        const n0 = r.actions.length; const trials = [];
        if (ACT === 'press') {
          // the empty hand held in front of the chest, clear of the belt, then closed; a controller's trigger first
          const yaw = Math.atan2(-(GEARS[0] - r.walker.x), -(GEARS[2] - r.walker.z));
          const fwd = [-Math.sin(yaw), -Math.cos(yaw)]; const rgt = [Math.cos(yaw), -Math.sin(yaw)]; const sgn = PULL === 'right' ? 1 : -1;
          const hp = [r.walker.x + fwd[0] * 0.38 + rgt[0] * 0.25 * sgn, r.walker.y + 1.2, r.walker.z + fwd[1] * 0.38 + rgt[1] * 0.25 * sgn];
          const far = await handTo(PULL, hp); await e.step(2, 2);
          r = await e.report();
          const clear = `the empty ${PULL} hand held in front of the chest at ${at3(hp)} (${f2(far)} m from the head; ${f2(dist3(hp, ridePoint(r)))} m from the bar's riding point ${at3(ridePoint(r))}, ${f2(dist3(hp, keySlot(r)))} m from the key's; ${gearsOf(hp)})`;
          const before = `${toolsLine(r)}; ${await trapL()}; words: ${msgs(r)}`;
          if (MODE === 'controller' && process.env.NO_TRIGGER !== '1') {
            const u = await w.use(PULL); const rr = await e.report();
            trials.push({ what: `the ${PULL} TRIGGER pulled and let go`, a: u, jam: await jammed(), tick: rr.tick, tools: toolsLine(rr) });
          }
          if (!(await jammed())) {
            const a = await pinch(PULL, 1); const rr = await e.report(); const j = await jammed();
            const rel = await pinch(PULL, 0);
            trials.push({ what: `the ${PULL} ${CLOSE} closed`, a, jam: j, tick: rr.tick, tools: toolsLine(rr), rel });
          }
          r = await e.report();
          const fired = trials.find((x) => x.jam);
          await resultW(`A ${MODE} press ${name}`, fired ? 'JAM' : 'NO JAM', `${wkLine}; the walker at [${f3(r.walker.x)}, ${f3(r.walker.z)}] area ${r.areaId}, ${f3(dJ(r))} m from the jam point on the floor plan, the head ${f2(dist3(head, LG))} m from the large gear's centre; ${clear}; before: ${before} || ${trials.map((x) => `${x.what}: ${one(x.a)}; the hand's own point by the action ${atOf(x.a)}; jammed ${x.jam} at tick ${x.tick} (${x.tick - taken.tick} ticks after the key); ${x.tools}${x.rel ? `; the hand opened: ${one(x.rel)}` : ''}`).join(' || ')} || after: ${toolsLine(r)}; pry bar at ${at3(r.tools.prybar.position)}; ${await trapL()}; words: ${msgs(r)}`);
          if (fired) { jam = { name, tick: fired.tick, how: fired.what }; break; }
        } else {
          // touch: the closed hand, bar in it, carried to arm's length toward each gear in turn; no new press
          const lines = []; let fired = null;
          for (const [gn, gp] of [['the small gear', SG], ['the large gear', LG], ["the gears' own point", GEARS]]) {
            const len = dist3(head, gp); const k = Math.min(1, 0.95 / len);
            const hp = [head[0] + (gp[0] - head[0]) * k, head[1] + (gp[1] - head[1]) * k, head[2] + (gp[2] - head[2]) * k];
            const far = await handTo(PULL, hp);
            let j = false; for (let i = 0; i < 4 && !j; i++) { await e.step(2, 2); j = await jammed(); }
            const rr = await e.report();
            const bp = rr.tools.prybar.position;
            lines.push(`hand toward ${gn}: put at ${at3(hp)}, ${f2(far)} m from the head, ${gearsOf(hp)}; the bar's point by the page ${at3(bp)}; actions: ${one(rr.actions.slice(n0))}; jammed ${j} at tick ${rr.tick}`);
            if (j) { const ja = rr.actions.slice(n0).find((x) => /jam/i.test(x.action)); fired = { tick: ja ? ja.tick : rr.tick, what: `the closed ${PULL} hand with the bar carried toward ${gn}, no new press${ja && ja.at ? `; the action's own point ${at3(ja.at)}, ${gearsOf(ja.at)}` : ''}` }; break; }
          }
          let trig = '';
          if (!fired && MODE === 'controller' && process.env.TRIGGER_HELD === name) {
            const u = await w.use(PULL); const j = await jammed(); const rr = await e.report();
            trig = ` || then the ${PULL} TRIGGER pulled with the bar in that hand: ${one(u)}; jammed ${j} at tick ${rr.tick}`;
            if (j) fired = { tick: rr.tick, what: `the ${PULL} trigger with the bar held, the hand not at the gears` };
          }
          r = await e.report();
          await resultW(`A ${MODE} touch ${name}`, fired ? 'JAM' : 'NO JAM', `${wkLine}; the walker at [${f3(r.walker.x)}, ${f3(r.walker.z)}] area ${r.areaId}, ${f3(dJ(r))} m from the jam point on the floor plan, the head ${f2(dist3(head, LG))} m from the large gear's centre and ${f2(dist3(head, SG))} m from the small gear's || ${lines.join(' || ')}${trig} || ${fired ? `fired: ${fired.what}, tick ${fired.tick} (${fired.tick - taken.tick} ticks after the key)` : 'no jam here'}; ${toolsLine(r)}; ${await trapL()}; words: ${msgs(r)}`);
          await handsAt(); await e.step(1);
          if (fired) { jam = { name, tick: fired.tick, how: fired.what }; break; }
        }
        if ((await setBacks()) !== sb0) break;
      }
      if (jam) {
        // after the jam: the hand opened, the slabs up, then out through Door 4 with the bar left where it is
        if (ACT === 'touch') { const rel = await pinch(PULL, 0); const r = await e.report(); say('part A', `after the jam the ${PULL} hand opened: ${one(rel)}; ${toolsLine(r)}`); }
        let ticks = 0; let m = await fullMech();
        while (m.keyRoomDoorDropProgress > 0.0005 && ticks < 2400) { await e.step(20, 4); ticks += 20; m = await fullMech(); }
        let r = await e.report();
        const upLine = `${m.keyRoomDoorDropProgress <= 0.0005 ? `slabs up ${ticks} ticks after the jam's read (tick ${r.tick})` : `the slabs NOT up after ${ticks} ticks`}; doors locked open ${m.keyRoomDoorsLockedOpen}; ${toolsLine(r)}`;
        const o0 = await go([0, -68.6], 0.15); const o1 = await go([0, -71.6], 0.2);
        r = await e.report();
        const through = String(r.areaId) === '7' || r.walker.z < -70.5;
        await resultW(`A ${MODE} ${ACT}: after the jam, out by Door 4`, through ? 'PASSED THE TRAP' : 'NOT THROUGH', `jam at spot ${jam.name} by ${jam.how}; ${upLine}; then ${o0}; ${o1}; ${where(r)}; ${toolsLine(r)}; ${await trapL()}; ${await door4()}; ${ACT === 'press' ? 'in this run the pry bar was never in a hand after the camp: it went from the belt to the gears by the press alone' : 'the bar was carried in the hand'}`);
      } else {
        let ticks = 0; const seen = [];
        while ((await setBacks()) === sb0 && ticks < 2400) { await e.step(60, 4); ticks += 60; const m = await fullMech(); seen.push(`${(await e.report()).tick}:${f3(m.keyRoomCeilingDropM)}`); }
        const r = await e.report(); const s = await state();
        await resultW(`A ${MODE} ${ACT}: no jam, what the trap does next`, 'MEASURED', `${(await setBacks()) !== sb0 ? `a set-back by about tick ${r.tick} (${r.tick - taken.tick} ticks after the key): ${JSON.stringify(s.danger.lastSetBack).slice(0, 300)}` : `no set-back in ${ticks} more ticks`}; ${where(r)}; ${toolsLine(r)}; ${keyLine(r)}; ${await trapL()}; ceiling by tick: ${seen.filter((_, i) => i % 3 === 0).join(' ')}`);
      }
      return;
    }
    // ---- row 1: the jam ------------------------------------------------------------------------------------------
    rows0 = await rows(); const sb0 = await setBacks();
    const r0 = await e.report();
    const t = await SW_QUICK.swingTo(JAM_STAND, { stop: 0.15 });
    let r = await e.report();
    await w.lookAt(GEARS);
    await w.hand(SIDE, ridePoint(r)); await e.step(2, 2);
    const g = await pinch(SIDE, 1);
    r = await e.report(); const heldLine = toolsLine(r); const n0 = r.actions.length;
    const head = [r.walker.x, r.walker.y + 1.6, r.walker.z];
    const v = [GEARS[0] - head[0], GEARS[1] - head[1], GEARS[2] - head[2]]; const len = Math.hypot(...v);
    const armP = [head[0] + (v[0] * 0.75) / len, head[1] + (v[1] * 0.75) / len, head[2] + (v[2] * 0.75) / len];
    const before = await e.report();
    await drain(); await drainPullWords(e.page);
    let far = await w.hand(SIDE, armP);
    let m = await fullMech(); let where2 = `${f2(len - 0.75)} m short of the gears' point`;
    for (let i = 0; i < 8 && !m.keyRoomGearsJammed; i++) { await e.step(2, 2); m = await fullMech(); }
    if (!m.keyRoomGearsJammed) { far = await w.hand(SIDE, GEARS); where2 = "at the gears' own point"; for (let i = 0; i < 8 && !m.keyRoomGearsJammed; i++) { await e.step(2, 2); m = await fullMech(); } }
    if (!m.keyRoomGearsJammed && MODE === 'controller') { await w.use(SIDE); m = await fullMech(); where2 += `, then the ${PULL} TRIGGER pulled`; }
    r = await e.report();
    const jamAct = r.actions.slice(n0).find((x) => /jam/i.test(x.action) && !/blocked/i.test(x.action));
    const jamTick = jamAct ? jamAct.tick : r.tick;
    const sJ = await snd();
    await resultW(`1 jam: the gears jammed by the pry bar held by ${CLOSE}`, m.keyRoomGearsJammed && jamAct ? 'PASS' : 'FAIL', `${t.ticks} ticks from [${f2(r0.walker.x)}, ${f2(r0.walker.z)}] to [${f2(r.walker.x)}, ${f2(r.walker.z)}]; bar taken from the belt by the ${PULL} ${CLOSE}: ${one(g)}; ${heldLine}; words before the touch: ${msgs(before)}; hand held ${f2(far)} m from the head, ${where2}; actions: ${one(r.actions.slice(n0))}; jam at tick ${jamTick}, ${((jamTick - taken.tick) / HZ).toFixed(2)} s after the key; at once: ${toolsLine(r)}; ${mechLine(m)}; set-backs ${await setBacks()} (were ${sb0}); ${soundLine(sJ, jamTick - 3)}`);
    if (!m.keyRoomGearsJammed) return;

    // ---- rows 2 and 3, inside the lift: the hand opened, the bar read, one pull tried ------------------------------
    const pA = await liftNow();
    const rel = await pinch(SIDE, 0);
    r = await e.report(); const pB = await liftNow();
    const w1 = await wedge(r);
    const tryL = await closeAtBar();
    const wL = await wedge(tryL.r);
    const relL = await pinch(SIDE, 0);
    let rr = await e.report(); const pC = await liftNow();
    // the slabs to the top
    let up = 0; let pNow = pC;
    while (pNow > 0.0005 && up < 600) { await e.step(6, 6); up += 6; pNow = await liftNow(); }
    const liftTexts = await drain(); const liftStamped = await drainPullWords(e.page);
    rr = await e.report(); const upTick = rr.tick; const sL = await snd();
    const w2 = await wedge(rr);
    await resultW('2 the bar drawn wedged in the gears', w1.wedged && w1.drawn && w2.wedged && w2.drawn ? 'PASS' : 'FAIL', `slab drop ${f3(pA)} at the read after the jam; the ${PULL} hand opened where it was: ${one(rel)} (slab drop ${f3(pB)}); THEN ${w1.line}; ${toolsLine(r)} || once the slabs were up (tick ${upTick}, slab drop ${f3(pNow)}): ${w2.line}; ${toolsLine(rr)}`);
    const offeredL = inLiftWords(liftStamped).map((q) => q.t); const msgL = (tryL.r.messages ?? []).filter((x) => /pull|free/i.test(x.text)).map((x) => x.text);
    const m35L = sL.plays.filter((p) => p.cue === 'M35').length;
    const inLift = tryL.p1 > 0.0005;
    await resultW('3 no pull offered during the lift', !inLift ? 'NOT REACHED' : (!tryL.got && wL.wedged && offeredL.length === 0 && msgL.length === 0 && m35L === 0 ? 'PASS' : 'FAIL'), `${inLift ? 'the try fell inside the lift' : 'the lift was OVER before the try ended'}: ${tryL.line}; after it ${wL.line}; the hand opened again: ${one(relL)} (slab drop ${f3(pC)}); texts drawn from the touch to the top of the lift (${((upTick - jamTick) / HZ).toFixed(2)} s): ${uniq(liftTexts)}; texts with "pull" or "free", each stamped on the page with the tick and slab drop of its own frame: ${stampLine(liftStamped)}; of them drawn while the slab drop was above 0: ${offeredL.length ? uniq(offeredL) : 'none'}; messages with "pull" or "free": ${msgL.length ? uniq(msgL) : 'none'}; M35 started so far: ${m35L}; ${soundLine(sL, jamTick - 3)}`);
    const litPress = JSON.stringify(tryL.mB.keyRoomWallTorchesLit) !== JSON.stringify(tryL.mG.keyRoomWallTorchesLit) || tryL.g.some((x) => /torch/i.test(x.action));
    await resultW('L the press at the bar inside the lift (job 494ug item 3: measured, not judged)', !inLift ? 'NOT REACHED' : (litPress ? 'MEASURED: the press LIT a wall torch' : 'MEASURED: the press lit NO wall torch'), `${inLift ? '' : 'the lift was OVER before the press ended; '}${liftPressLine(tryL)}; texts with pull, free, slab, wait or lift, stamped: ${stampLine(liftStamped)}`);
    await handsAt(); await e.step(30, 10);
    const upTexts = await drain(); rr = await e.report();
    say('slabs up', `0.5 s after the top of the lift: texts drawn: ${uniq(upTexts)}; with "pull" or "free": ${uniq(pullWords(upTexts))}; ${msgs(rr)}; ${mechLine(await fullMech())}`);
    const ceil0 = (await fullMech()).keyRoomCeilingDropM;

    let leftLine = '';
    if (PART === 'B') {
      // ---- row 8: leave without the bar through Door 4, come back -------------------------------------------------
      const p0 = await swingTo([0, -69.3], { stop: 0.15 });
      const p1 = await swingTo([0, -71.0], { stop: 0.15 });
      await e.step(30, 10);
      r = await e.report(); const wG = await wedge(r); const sG = await snd(); const mG = await fullMech();
      const outOk = String(r.areaId) === '7' && r.walker.z < -70.5 && wG.wedged && sG.plays.filter((p) => p.cue === 'M35').length === 0;
      await resultW('8a left through Door 4 without the bar', outOk ? 'PASS' : 'FAIL', `${walked(p0)}; ${walked(p1)}; ${where(r)}; ${toolsLine(r)}; ${wG.line} (from the Gallery the Key Room may not be drawn: the mesh is read, not asked for); ${mechLine(mG)}; ${await door4()}; set-backs ${await setBacks()}; M35 started so far: ${sG.plays.filter((p) => p.cue === 'M35').length}`);
      const b0 = await swingTo([0, -69.3], { stop: 0.15 });
      const b1 = await swingTo(JAM_STAND, { stop: 0.15 });
      r = await e.report(); const wK = await wedge(r);
      await resultW('8b came back through Door 4 to the gears', String(r.areaId) === '6' && r.walker.z > -69.6 && wK.wedged && wK.drawn ? 'PASS' : 'FAIL', `${walked(b0)}; ${walked(b1)}; ${where(r)}; ${wK.line}; ${mechLine(await fullMech())}; ${await door4()}; set-backs ${await setBacks()}`);
      leftLine = ' after coming back';
    }

    // ---- rows 4 to 7: the pull, the hand, the sound, the doors ----------------------------------------------------
    await drain();
    const pl = await pull();
    await e.step(40, 10);
    r = await e.report(); const sP = await snd(); const mP = await fullMech();
    await resultW(`${PART === 'B' ? '8c' : '4'} pull${leftLine}: the bar pulled free of the gears by the ${PULL} ${CLOSE}`, pl.ok ? 'PASS' : 'FAIL', `${pl.line}; actions of the last try: ${one(pl.acts)}; then 40 ticks on: ${toolsLine(r)}; ${mechLine(mP)}; texts drawn: ${uniq(await drain())}`);
    const th = r.things ? r.things.prybar : null;
    const handFar = th && th.box ? dist3(boxMid(th), pl.hp) : null;
    await resultW('5 the bar in the pulling hand', pl.ok && r.tools.prybar.location === SIDE_LOC ? 'PASS' : 'FAIL', `${pl.ok ? '' : 'NO pull of a wedged bar happened; '}the pulling hand was the ${PULL.toUpperCase()} (the page's "${PULL === 'left' ? 'other' : 'main'}" hand; the page's place wanted: "${SIDE_LOC}"); the page's place for the pry bar: "${r.tools.prybar.location}"; its own mesh ${th ? `${th.visible ? 'drawn' : 'NOT drawn'}, the middle of its box ${at3(boxMid(th))}, ${f2(handFar)} m from where the hand was put ${at3(pl.hp)}` : 'no record'}`);
    const v35 = m35Verdict(sP, jamTick, pl.ok ? pl.tick : null);
    await resultW('6 M35 once, at the pull, never at the jam', pl.ok ? v35.verdict : (v35.verdict === 'NOT REACHED' ? 'NOT REACHED' : 'FAIL'), `${v35.line}; ${pl.ok ? '' : 'NO pull of a wedged bar happened; '}${soundLine(sP, jamTick - 3)}`);
    const dt = await doorsTrace(PART === 'B' ? 5 : 10, sb0, ceil0);
    const o0 = await swingTo([0, -69.3], { stop: 0.15 });
    const o1 = await swingTo([0, -71.0], { stop: 0.15 });
    await e.step(30, 10);
    const rG = await e.report();
    const i0 = await swingTo([0, -68.6], { stop: 0.15 });
    r = await e.report(); const sE = await snd(); const mE = await fullMech();
    const through = String(rG.areaId) === '7' && rG.walker.z < -70.5 && String(r.areaId) === '6';
    const endOk = mE.keyRoomDoorDropProgress <= 0.0005 && mE.keyRoomDoorsLockedOpen === true && mE.keyRoomTrapActive === false && (await setBacks()) === sb0;
    await resultW('7 the doors still open, the trap still off', dt.ok && through && endOk ? 'PASS' : 'FAIL', `${PART === 'B' ? 5 : 10} s after the pull: ${dt.line}; then through Door 4 and back with the bar: ${walked(o0)}; ${walked(o1)}; ${where(rG)}; ${walked(i0)}; ${where(r)}; ${toolsLine(r)}; ${mechLine(mE)}; ${await door4()}; set-backs ${await setBacks()} (were ${sb0}); M35 started in the whole run: ${sE.plays.filter((p) => p.cue === 'M35').length}`);
  });

  {
    const r = await e.report(); const s = await state();
    const mEnd = await fullMech(); const evW = (s.events ?? []).filter((x) => /wall torch/i.test(x.detail ?? ''));
    await resultW('L2 the wall torches at the end of the run (job 494ug item 3)', 'MEASURED', `keyRoomWallTorchesLit ${JSON.stringify(mEnd.keyRoomWallTorchesLit)} at tick ${r.tick} ([far wall, right wall]); every event of a wall torch in the run: ${evW.length ? evW.map((x) => `${x.type}@${x.tick} ${x.detail}`).join(' ; ') : 'none'}; ${heldBy(r)}`);
    await resultW('P the sound packs as the page got them', 'MEASURED', packLoadLine());
    await resultW('9 at the end', 'read', `${where(r)}; ${toolsLine(r)}; ${keyLine(r)}; state id ${s.stateId}; set-backs ${s.danger.setBackCount}; ${mechLine(mEnd)}; ${soundLine(await snd())}`);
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

