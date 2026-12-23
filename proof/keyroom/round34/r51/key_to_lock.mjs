#!/usr/bin/env node
/**
 * Job 494sv (lead, 9:55 PM MT Dec 22): the tomb key carried from the Key Room's pedestal to the sarcophagus lock in
 * the Burial Chamber, on the built page, in the emulated Quest 3 session (iwer; never a headset).
 * MODE=hand: tracked hands (pinch, Dig Camp's shared arm swing). MODE=controller: squeeze takes, trigger uses, left stick walks.
 * Set by the TEST (said in the output, SEEDED): after the camp's tools are taken by hand the walker is put on the
 * Bridge's far ledge [0, -63.5], BEFORE the Key Room. From the pedestal to the lock nothing is set.
 * No picture is saved or opened. Nothing is drawn over a picture.
 *
 *   MODE=hand node out/work/keyroom_r51/key_to_lock.mjs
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
let BRISK = false; // hand mode: after the SEEDED place the arms swing briskly (the shared script's run, 2.4 m/s each hand) while more than 1.5 m from the point
const swingTo = async (point, { stop = 0.15 } = {}) => {
  const r0 = await e.report();
  const from = [r0.walker.x, r0.walker.z];
  const t = MODE === 'controller' ? await stickTo(point, { stop }) : await SW.swingTo(point, { stop, run: BRISK });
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

  // ---- the start (SEEDED): the walker put on the Bridge's far ledge by the test, before the Key Room ------------
  await e.place(0, -63.5, 0);
  BRISK = MODE === 'hand' && process.env.RUN !== '0';
  say('swing', BRISK ? 'tracked hands from here on: a BRISK swing (the shared script\'s run: each hand 2.4 m/s, 0.3 m either side) while more than 1.5 m from a point, a walking swing (1.0 m/s) nearer' : MODE === 'hand' ? 'tracked hands: a walking swing (each hand 1.0 m/s) all the way' : 'controllers: the left stick pushed forward, no run');
  await w.setHead([0, 1.6, 0], 0); await handsAt();
  {
    let ticks = 0;
    for (;;) {
      const st = await call('deferredLoadStatus');
      const need = st.filter((x) => /bridge_keyroom|gallery/.test(x.id));
      if (need.every((x) => x.ready) && (await rows()).drawn > 0) break;
      if (ticks >= 2400) { say('settle', `NOT settled after ${ticks} ticks: ${need.map((x) => `${x.id}:${x.ready}`).join(' ')}`); break; }
      await e.step(8, 4); ticks += 8;
    }
    const r = await e.report(); const s = await state(); const st = await call('deferredLoadStatus');
    say('start', `SEEDED: the test put the walker at ${where(r)} after ${ticks} tick(s) of settling; state id ${s.stateId}; set-backs ${s.danger.setBackCount}; ${toolsLine(r)}; sections ${st.map((x) => `${x.id}:${x.ready ? 'ready' : 'not'}`).join(' ')}`);
  }
  const T_START = Date.now(); const BUDGET_S = Number(process.env.BUDGET_S ?? 4200);
  const at3 = (p) => `[${p.map(f2).join(', ')}]`;
  const dist3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const keySlot = (r) => { const c = Math.cos(r.walker.yaw), s = Math.sin(r.walker.yaw); return [r.walker.x + c * -0.16 - s * 0.08, r.walker.y + RIDE_UP, r.walker.z - s * -0.16 - c * 0.08]; };
  const ridePoint = (r) => [r.walker.x, r.walker.y + RIDE_UP, r.walker.z];
  const handTo = async (side, p) => w.hand(side, [p[0] - handOff[0], p[1] - handOff[1], p[2] - handOff[2]]);
  const keyLine = (r) => `key ${r.tools.key.location} at ${at3(r.tools.key.position)}`;
  const holds = async () => { const h = await call('doorHoldStats'); return h.map((x) => `${x.id}: ${x.holdTicks} hold ticks, ${Number(x.holdMs).toFixed(0)} ms`).join('; ') || 'no door record'; };
  const sections = async () => (await call('deferredLoadStatus')).map((x) => `${x.id}:${x.ready ? 'ready' : 'not'}`).join(' ');
  const gal = (m) => `scorpion emerged ${m.scorpionEmerged}, defeated ${m.scorpionDefeated}, hits ${m.scorpionHitsTaken}/${m.scorpionHitsRequired}, at ${at3(m.scorpionPosition)}; gallery torches lit ${m.galleryTorchesLit.filter(Boolean).length}/16; burial oil ${m.burialOilLit}; sarcophagus unlocked ${m.sarcophagusUnlocked}`;
  const legs = [];
  let legT = null; let legSb = 0;
  const legStart = async () => { const s = await state(); legT = s.tick; legSb = s.danger.setBackCount; };
  const legEnd = async (name, ok, shown) => {
    const s = await state(); const r = await e.report();
    const line = `${((s.tick - legT) / HZ).toFixed(2)} s, ${s.tick - legT} ticks; set-backs in the leg ${s.danger.setBackCount - legSb} (all ${s.danger.setBackCount}); ended at ${where(r)}; state id ${s.stateId}; ${toolsLine(r)}; ${shown}`;
    legs.push({ name, ok, s: (s.tick - legT) / HZ, ticks: s.tick - legT, sb: s.danger.setBackCount - legSb });
    await resultW(name, ok ? 'PASS' : 'STOPS', line);
    legT = s.tick; legSb = s.danger.setBackCount;
    return ok;
  };
  /** Walks the points in turn; a point not reached is tried three times more, 1 s of standing between (files may be coming). */
  const go = async (points, stop = 0.2) => {
    const lines = [];
    for (const p of points) {
      let t = await swingTo(p, { stop }); lines.push(walked(t));
      for (let i = 0; i < 3 && t.left > stop + 0.25; i++) { await e.step(60, 10); t = await swingTo(p, { stop }); lines.push(`again: ${walked(t)}`); }
      if (t.left > stop + 0.25) return { ok: false, lines, p, t };
      if ((Date.now() - T_START) / 1000 > BUDGET_S) return { ok: false, lines, p, t, time: true };
    }
    return { ok: true, lines };
  };

  section0: {
    // ---- leg 0 (not a leg of the table): into the room, the key taken by the right pinch --------------------------
    let wk = await swingTo([0, -66.4], { stop: 0.2 });
    say('room', `${walked(wk)}; ${await holds()}`);
    wk = await swingTo([-1.3, -68.0], { stop: 0.15 });
    let far = await reachTo('right', [KEY[0], KEY[1] + 0.03, KEY[2]]);
    await e.step(10, 2);
    const before = await e.report();
    let a = await pinch('right', 1);
    let r = await e.report(); let s = await state();
    const rel = await pinch('right', 0);
    const took = a.some((x) => x.action === 'take_key');
    await resultW('0 key taken from the pedestal (the clock of leg 1 starts here)', took ? 'PASS' : 'STOPS', `${walked(wk)}; ${keyLine(before)} before; right hand at the key, ${f2(far)} m from the head; pinch: ${one(a)}; state id ${s.stateId}; the pinch let go: ${one(rel)}; ${toolsLine(await e.report())}; tick ${r.tick}`);
    if (!took) break section0;
    legT = (a.find((x) => x.action === 'take_key') ?? {}).tick ?? r.tick; legSb = s.danger.setBackCount;
    await w.setHead([0, 1.6, 0]); await handsAt(); await e.step(1);

    // ---- leg 1: Key Room exit: the gears jammed with the pry bar, the slabs lift, the fourth door -----------------
    wk = await swingTo([-1.9, -68.8], { stop: 0.15 });
    r = await e.report();
    const n0 = r.actions.length;
    await w.lookAt(GEARS);
    await w.hand('right', ridePoint(r)); await e.step(2, 2);
    const g = await pinch('right', 1);
    r = await e.report(); const heldLine = toolsLine(r);
    const head = [r.walker.x, r.walker.y + 1.6, r.walker.z];
    const v = [GEARS[0] - head[0], GEARS[1] - head[1], GEARS[2] - head[2]]; const len = Math.hypot(...v);
    const armP = [head[0] + (v[0] * 0.75) / len, head[1] + (v[1] * 0.75) / len, head[2] + (v[2] * 0.75) / len];
    await w.hand('right', armP);
    let m = (await state()).mechanisms; let how = 'the held bar touched to the gears';
    for (let i = 0; i < 8 && !m.keyRoomGearsJammed; i++) { await e.step(2, 2); m = (await state()).mechanisms; }
    if (!m.keyRoomGearsJammed) { await w.hand('right', GEARS); for (let i = 0; i < 8 && !m.keyRoomGearsJammed; i++) { await e.step(2, 2); m = (await state()).mechanisms; } }
    if (!m.keyRoomGearsJammed && MODE === 'controller') { await w.use('right'); m = (await state()).mechanisms; how += ', then the right TRIGGER'; }
    r = await e.report();
    const jam = r.actions.slice(n0).find((x) => x.action === 'jam_gears');
    // the bar back on the belt: the hand carried to the belt's ride point and opened there (both modes alike)
    await w.setHead([0, 1.6, 0]); await e.step(1);
    await handTo('right', ridePoint(r)); await e.step(2, 2);
    const relB = await pinch('right', 0);
    r = await e.report();
    let barLine = `bar from the belt: ${one(g)}; ${heldLine}; ${how}: ${jam ? one([jam]) : 'NO jam'}; hand opened at the belt: ${one(relB)}; ${toolsLine(r)}`;
    if (r.tools.prybar.location === 'ground') {
      const bp = r.tools.prybar.position;
      if (Math.hypot(bp[0] - r.walker.x, bp[2] - r.walker.z) > 0.62) await swingTo([bp[0], bp[2]], { stop: 0.45 });
      await reachTo('right', [bp[0], bp[1] + 0.03, bp[2]], true);
      const g2 = await pinch('right', 1);
      await w.setHead([0, 1.6, 0]); await e.step(1);
      await handTo('right', ridePoint(await e.report())); await e.step(2, 2);
      const rel2 = await pinch('right', 0);
      r = await e.report();
      barLine += `; the bar lay on the floor at ${at3(bp)}: taken ${one(g2)}, belted ${one(rel2)}; ${toolsLine(r)}`;
    }
    await handsAt(); await e.step(2, 2);
    if (!jam) { await legEnd('1 Key Room exit', false, `${walked(wk)}; ${barLine}; the gears were NOT jammed`); break section0; }
    const jamS = (jam.tick - legT) / HZ;
    // the fourth door: walked at, and walked at again while it holds (the files of the rooms beyond)
    let d = await go([[0, -69.3]]);
    let through = false; const doorLines = [...d.lines]; let tries = 0;
    for (; tries < 40 && !through; tries++) {
      const t = await swingTo([0, -71.0], { stop: 0.15 });
      r = await e.report();
      if (String(r.areaId) === '7' && r.walker.z < -70.5) { through = true; doorLines.push(walked(t)); break; }
      if (tries === 0 || tries % 10 === 9) doorLines.push(`${walked(t)}; ${await holds()}; ${await sections()}`);
      await e.page.waitForTimeout(1500); await e.step(30, 10);
    }
    m = (await state()).mechanisms;
    if (!(await legEnd('1 Key Room exit', through, `${walked(wk)}; ${barLine}; jam ${jamS.toFixed(2)} s after the key, ceiling stopped ${f3(m.keyRoomCeilingDropM)} m down; the fourth door: ${doorLines.join(' | ')}; tries at the door ${tries + 1}; ${await holds()}; ${keyLine(r)}${through ? '' : `; STOPS at ${where(r)}; ${await sections()}`}`))) break section0;

    // ---- leg 2: the Gallery: to the scorpion, the fight, to the Burial doorway ----------------------------------
    d = await go([[0, -72.5], [0, -81.0], [-1.8, -84.5], [-1.8, -89.5], [0, -93.0]]);
    if (!d.ok) { r = await e.report(); await legEnd('2 Gallery', false, `${d.lines.join(' | ')}; STOPS on the way to [${d.p}] at ${where(r)}${d.time ? " (the run's time used up)" : ''}; ${gal((await state()).mechanisms)}; ${await holds()}; ${await sections()}`); break section0; }
    const fight = [];
    let t = await swingTo([0, -95.4], { stop: 0.15 });
    fight.push(walked(t));
    s = await state(); m = s.mechanisms;
    for (let i = 0; i < 6 && !m.scorpionEmerged; i++) { t = await swingTo([0, -95.4 - 0.2 * (i + 1)], { stop: 0.1 }); fight.push(`nearer: ${walked(t)}`); await e.step(20, 10); m = (await state()).mechanisms; }
    fight.push(`before the first blow: ${gal(m)}; state id ${(await state()).stateId}`);
    let blows = 0; const blowLines = [];
    for (; blows < 24 && m.scorpionEmerged && !m.scorpionDefeated; blows++) {
      r = await e.report();
      const sx = m.scorpionPosition[0], sz = m.scorpionPosition[2];
      const dd = Math.hypot(sx - r.walker.x, sz - r.walker.z);
      if (dd > 3.9) { t = await swingTo([sx, sz], { stop: 3.4 }); r = await e.report(); blowLines.push(`stepped nearer: ${walked(t)}`); }
      await w.lookAt([sx, r.walker.y + 1.0, sz]);
      const ux = (sx - r.walker.x) / Math.max(dd, 0.01), uz = (sz - r.walker.z) / Math.max(dd, 0.01);
      const hp = [r.walker.x + ux * 0.45, r.walker.y + 1.3, r.walker.z + uz * 0.45];
      await w.hand('right', hp); await e.step(2, 2);
      a = MODE === 'controller' ? await w.use('right') : await pinch('right', 1);
      if (MODE !== 'controller') await pinch('right', 0);
      await e.step(12, 4);
      s = await state(); m = s.mechanisms;
      blowLines.push(`${blows + 1}: ${f2(dd)} m from it, ${MODE === 'controller' ? 'right trigger' : 'right pinch'} ${one(a)}; hits ${m.scorpionHitsTaken}/${m.scorpionHitsRequired}; set-backs ${s.danger.setBackCount}`);
      if (s.danger.setBackCount > legSb && String((await e.report()).areaId) !== '7') break;
    }
    await handsAt(); await e.step(2, 2);
    s = await state(); m = s.mechanisms;
    if (!m.scorpionDefeated) { r = await e.report(); await legEnd('2 Gallery', false, `${d.lines.join(' | ')}; ${fight.join(' | ')}; ${blowLines.join(' | ')}; STOPS: the scorpion NOT defeated; ${gal(m)}; at ${where(r)}`); break section0; }
    const d2 = await go([[0, -103.2]]);
    r = await e.report();
    if (!(await legEnd('2 Gallery', d2.ok, `${d.lines.join(' | ')}; ${fight.join(' | ')}; blows ${blows}: ${blowLines.join(' | ')}; ${d2.lines.join(' | ')}; ${gal(m)}; visited gallery_scorpion_defeated ${(s.visitedStates ?? []).includes('gallery_scorpion_defeated')}; ${keyLine(r)}${d2.ok ? '' : `; STOPS at ${where(r)}; ${await holds()}; ${await sections()}`}`))) break section0;

    // ---- leg 3: the Burial doorway -----------------------------------------------------------------------------
    let inBurial = false; const bLines = []; tries = 0;
    for (; tries < 40 && !inBurial; tries++) {
      t = await swingTo([0, -105.4], { stop: 0.15 });
      r = await e.report();
      if (String(r.areaId) === '8') { inBurial = true; bLines.push(walked(t)); break; }
      if (tries === 0 || tries % 10 === 9) bLines.push(`${walked(t)}; ${await holds()}; ${await sections()}`);
      await e.page.waitForTimeout(1500); await e.step(30, 10);
    }
    s = await state();
    if (!(await legEnd('3 Burial doorway', inBurial, `${bLines.join(' | ')}; tries ${tries + 1}; ${await holds()}; ${keyLine(r)}${inBurial ? '' : `; STOPS at ${where(r)}; ${await sections()}`}`))) break section0;

    // ---- leg 4: the oil lit, the dais, the key from the satchel to the lock ----------------------------------------
    t = await swingTo([-0.25, -105.4], { stop: 0.15 });
    r = await e.report();
    await w.lookAt([-0.25, r.walker.y + 0.6, -106.4]);
    await w.hand('right', [r.walker.x, r.walker.y + 1.3, r.walker.z - 0.45]); await e.step(2, 2);
    m = (await state()).mechanisms;
    let oil = 'the oil was already lit (the held torch near a trough)';
    if (!m.burialOilLit) { a = MODE === 'controller' ? await w.use('right') : await pinch('right', 1); if (MODE !== 'controller') await pinch('right', 0); oil = `${MODE === 'controller' ? 'right trigger' : 'right pinch, empty hand'}: ${one(a)}`; }
    await e.step(6, 2);
    s = await state(); m = s.mechanisms; r = await e.report();
    const oilLine = `${walked(t)}; ${oil}; burial oil lit ${m.burialOilLit}; state id ${s.stateId}; actions since: ${one(r.actions.slice(-3))}`;
    await handsAt(); await e.step(2, 2);
    if (!m.burialOilLit) { await legEnd('4 lock turned', false, `${oilLine}; STOPS: the oil is not lit, the lock does not answer in the dark (src/walk/live-step.ts:1161)`); break section0; }
    d = await go([[0, -107.75], [0, -108.35]], 0.12);
    r = await e.report();
    await w.setHead([0, 1.6, 0]); await e.step(1);
    const slot = keySlot(r);
    await handTo('right', slot); await e.step(2, 2);
    const gk = await pinch('right', 1);
    r = await e.report();
    const heldKey = r.tools.key.location;
    const LOCK = [0.0, -2.562, -108.85];
    const farL = await reachTo('right', LOCK, true);
    let unlocked = false; let uTick = null;
    for (let i = 0; i < 10 && !unlocked; i++) { await e.step(2, 2); s = await state(); unlocked = s.mechanisms.sarcophagusUnlocked; }
    r = await e.report();
    const un = r.actions.filter((x) => x.action === 'unlock_sarcophagus').pop();
    if (!unlocked && MODE === 'controller') { const u = await w.use('right'); s = await state(); unlocked = s.mechanisms.sarcophagusUnlocked; r = await e.report(); }
    const relK = await pinch('right', 0);
    await w.setHead([0, 1.6, 0]); await handsAt(); await e.step(2, 2);
    r = await e.report(); s = await state();
    await legEnd('4 lock turned', unlocked, `${oilLine}; ${d.lines.join(' | ')}; right pinch at the satchel's place ${at3(slot)}: ${one(gk)}; key ${heldKey}; head bent, the held key carried to the lock ${at3(LOCK)}, ${f2(farL)} m from the head, ${f2(dist3([r.walker.x, r.walker.y, r.walker.z], LOCK))} m from the walker's feet; ${un ? one([un]) : 'NO unlock action'}; sarcophagus unlocked ${s.mechanisms.sarcophagusUnlocked}; the hand opened: ${one(relK)}; ${keyLine(r)}; visited ${(s.visitedStates ?? []).slice(-4).join(', ')}`);
  }
  {
    const r = await e.report(); const s = await state();
    const tot = legs.reduce((n, l) => n + l.ticks, 0);
    result('5 whole way, pedestal to lock', s.mechanisms.sarcophagusUnlocked ? 'PASS' : 'STOPS', `${legs.map((l) => `${l.name}: ${l.s.toFixed(2)} s, ${l.ticks} ticks, set-backs ${l.sb}`).join(' ; ')}; sum ${(tot / HZ).toFixed(2)} s, ${tot} ticks; set-backs in all ${s.danger.setBackCount}; ${where(r)}; state id ${s.stateId}; ${toolsLine(r)}; ${await holds()}; ${await sections()}; machine clock since the start ${((Date.now() - T_START) / 1000).toFixed(0)} s`);
    const h = await rows();
    say('rows', `unit keyroom rows drawn ${h.drawn}, flagged stand-in rows drawn ${h.flagged}`);
  }
  say('not found', `${notFound.length} request(s) answered 404: ${notFound.join(' , ') || 'none'}`);
  const errs = e.consoleLines.filter((l) => /error|exception|uncaught/i.test(typeof l === 'string' ? l : JSON.stringify(l)));
  result('6 console', errs.length === 0 ? 'clean' : 'errors', `${e.consoleLines.length} console line(s), ${errs.length} with error words${errs.length ? `: ${errs.slice(0, 6).map((l) => (typeof l === 'string' ? l : JSON.stringify(l)).slice(0, 160)).join(' || ')}` : ''}`);
} catch (err) {
  say('STOPPED', String(err && err.stack ? err.stack : err).slice(0, 1200));
  process.exitCode = 1;
} finally {
  console.log('\n==== RESULTS ====');
  for (const l of out) console.log(l);
  await e.close();
}
