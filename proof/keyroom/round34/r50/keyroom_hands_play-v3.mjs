#!/usr/bin/env node
/**
 * The Key Room played with tracked hands only, on the built page: live play, playable detail (rough), the emulated
 * Quest 3 session (iwer; never a headset). Roll call 538ra item 2.
 *
 * Tracked hands have no stick: every step is an arm swing (both hands moved opposite along the gaze), every turn
 * the head's, every take a pinch of the index finger. Nothing is set by the test but where the walker stands at
 * the start of the room (the Bridge's far ledge) and after the camp.
 *
 * No picture is saved or opened. Nothing is drawn over a picture.
 *
 *   node out/work/keyroom_r50/keyroom_hands_play.mjs
 */
import { readFileSync } from 'node:fs';
import { openEmulator, wearer, ARM_M, BENT_HEAD_M } from '../../../tools/lib/emulator.mjs';
import { loadConfig } from '../../../tools/lib/config.mjs';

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

const t0 = Date.now();
const f2 = (v) => (v === null || v === undefined ? String(v) : Number(v).toFixed(2));
const f3 = (v) => (v === null || v === undefined ? String(v) : Number(v).toFixed(3));
const say = (label, shown) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0)}s] ${label} | ${shown}`);
const one = (actions) => (actions.length ? actions.map((x) => `${x.hand ?? '?'} ${x.kind ?? '?'}@${x.tick}:${x.action}(${x.detail ?? ''})`).join('; ') : 'none');

const e = await openEmulator({ tier: 'rough', onPage: (page) => {
  page.on('response', (r) => { if (r.status() === 404) notFound.push(r.url().replace(/^https?:\/\/[^/]+/, '')); });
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
const handsAt = async (ph) => {
  const yaw = w.head.yaw; const fx = -Math.sin(yaw); const fz = -Math.cos(yaw); const rx = Math.cos(yaw); const rz = -Math.sin(yaw);
  const hp = w.head.p;
  await e.set({
    left: { p: [hp[0] - rx * 0.2 + fx * (0.15 + ph), 1.0, hp[2] - rz * 0.2 + fz * (0.15 + ph)] },
    right: { p: [hp[0] + rx * 0.2 + fx * (0.15 - ph), 1.0, hp[2] + rz * 0.2 + fz * (0.15 - ph)] },
  });
};
const swingFrame = async (mps, ticks = 4) => {
  const d = (mps * ticks) / HZ;
  let next = phase + dir * d;
  if (Math.abs(next) > AMP + 1e-9) { dir = -dir; next = phase + dir * d; }
  phase = next;
  await handsAt(phase);
  await e.step(ticks, ticks);
};
/** Walks by arm swing to within `stop` m of [x, z]: the head looks there, both hands swing opposite along the gaze. */
const swingTo = async (point, { stop = 0.15, max = 500 } = {}) => {
  let r = await e.report();
  const from = [r.walker.x, r.walker.z]; const tick0 = r.tick;
  let best = Infinity; let stall = 0; let frames = 0; let held = false;
  // the hands come to the swing's own places first, a tick standing (so the reach before it is not read as a swing)
  await w.look(Math.atan2(-(point[0] - r.walker.x), -(point[1] - r.walker.z)));
  await handsAt(phase); await e.step(2, 2);
  for (let i = 0; i < max; i++) {
    r = await e.report();
    const dx = point[0] - r.walker.x; const dz = point[1] - r.walker.z; const d = Math.hypot(dx, dz);
    if (d <= stop + COAST_M) break;
    if (d < best - 0.004) { best = d; stall = 0; } else if (++stall > 14) { held = true; break; }
    await w.look(Math.atan2(-dx, -dz));
    const mps = d > 1.4 ? 1.2 : NEAR_MPS; const n = d > 1.4 ? 8 : 2;
    await swingFrame(mps, n);
    const r2 = await e.report();
    if (i > 2) { const k = String(mps); speed[k] = speed[k] ?? { m: 0, ticks: 0 }; speed[k].m += Math.hypot(r2.walker.x - r.walker.x, r2.walker.z - r.walker.z); speed[k].ticks += r2.tick - r.tick; }
    frames += 1;
  }
  const c0 = await e.report();
  await e.step(24, 4); // the hands still: the swing's coast runs out
  r = await e.report();
  return { coast: Math.hypot(r.walker.x - c0.walker.x, r.walker.z - c0.walker.z), ticks: r.tick - tick0, frames, held, from, walker: r.walker, left: Math.hypot(point[0] - r.walker.x, point[1] - r.walker.z), areaId: r.areaId };
};
const walked = (x) => `${x.ticks} ticks of arm swing from [${f2(x.from[0])}, ${f2(x.from[1])}] to [${f2(x.walker.x)}, ${f2(x.walker.z)}] (${f2(x.left)} m short, ${f2(x.coast)} m of it walked after the hands stopped${x.held ? ', HELD: no nearer for 15 frames' : ''})`;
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
  await w.setMode('hand');
  await handsAt(0); await e.step(2, 2);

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
    far = await w.hand('right', [r.walker.x, r.walker.y + RIDE_UP, r.walker.z]); await e.step(2, 2);
    a = await pinch('right', 0);
    r = await e.report();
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
    say('camp lamp', `${walked(wk)}; left hand at the flame, ${f2(far)} m from the head; actions: ${one(r.actions.slice(n0))}; ${toolsLine(r)}`);
    await resultW('0 camp set-up by tracked hands', r.tools.torch.lit && r.tools.torch.location === 'other_hand' && r.tools.prybar.location === 'rides_at' ? 'works' : 'does not work', `${toolsLine(r)} at tick ${r.tick}`);
  }

  // ---- the room ---------------------------------------------------------------------------------------------------
  await e.place(0, -63.5, 0);
  await w.setHead([0, 1.6, 0], 0); await handsAt(0);
  {
    let ticks = 0;
    for (;;) {
      const st = await call('deferredLoadStatus');
      const need = st.filter((x) => /bridge_keyroom|gallery/.test(x.id));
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

  // 1. walk in by arm swing
  if (want('1')) {
    const m0 = await fullMech(); const h0 = await read();
    const a = await swingTo([0, -65.0], { stop: 0.15 });
    const b = await swingTo([0, -66.0], { stop: 0.15 });
    const r = await e.report(); const m1 = await fullMech(); const h1 = await read();
    const ok = String(r.areaId) === '6' && b.left < 0.3;
    await resultW('1 walk in by arm swing', ok ? 'works' : 'does not work', `${walked(a)}; ${walked(b)}; ${where(r)}; mechanisms: ${mechDiff(m0, m1)}; ${rowsDiff(h0, h1)}; ${msgs(r)}; ${toolsLine(r)}`);
  }

  // 1b. turns on the spot (measure only): the body turned with the hands held at it, then the head alone
  if (want('1b')) {
    const yaw0 = w.head.yaw;
    const turn = async (ticks, withHands, back) => {
      const a0 = await e.report();
      for (let i = 1; i <= ticks; i++) { const f = back ? 1 - i / ticks : i / ticks; w.head.yaw = yaw0 + (f * Math.PI) / 2; await w.setHead(w.head.p, w.head.yaw); if (withHands) await handsAt(0); await e.step(1); }
      await e.step(24, 4);
      const a1 = await e.report();
      return `${f3(Math.hypot(a1.walker.x - a0.walker.x, a1.walker.z - a0.walker.z))} m (ticks ${a0.tick} to ${a1.tick})`;
    };
    const slowOut = await turn(60, true, false); const slowBack = await turn(60, true, true);
    const headOut = await turn(30, false, false); const headBack = await turn(30, false, true);
    await handsAt(0); await e.step(24, 4);
    const rb = await e.report();
    await resultW('1b turns on the spot, no swing meant', 'measure', `body and hands turned 90 degrees in 1.0 s (hands 0.25 m from the head's upright): walker moved ${slowOut}, and back: ${slowBack}; head alone turned 90 degrees in 0.5 s, hands still: ${headOut}, and back: ${headBack}; now ${where(rb)}`);
  }

  // 1c. the thumb-to-middle turn (measure only): the emulator's own hand shape 'pinch-middle' on the right hand, held still in view
  if (want('1c')) {
    const shape = async (side, id) => e.page.evaluate(([s, i]) => { const h = window.__EMU__.hands[s]; const ids = h.poseIds ?? []; h.poseId = i; return { now: h.poseId, has: Array.isArray(ids) ? ids.includes(i) : String(ids) }; }, [side, id]);
    const yawOf = async () => (await e.report()).rig.yaw;
    const yaw = w.head.yaw; const fx = -Math.sin(yaw); const fz = -Math.cos(yaw); const rx = Math.cos(yaw); const rz = -Math.sin(yaw); const hp = w.head.p;
    const a0 = await e.report(); const n0 = a0.actions.length;
    await e.set({ right: { p: [hp[0] + rx * 0.15 + fx * 0.4, hp[1] - 0.3, hp[2] + rz * 0.15 + fz * 0.4] } });
    await e.step(60, 2);
    const y0 = await yawOf();
    const set = await shape('right', 'pinch-middle');
    const trace = [];
    for (let i = 1; i <= 6; i++) { await e.step(12, 2); trace.push(`${(i * 12 / HZ).toFixed(1)}s ${f2(((await yawOf()) - y0) * 180 / Math.PI)}`); }
    const back = await shape('right', 'default');
    await e.step(12, 2);
    const a1 = await e.report();
    const turned = ((await yawOf()) - y0) * 180 / Math.PI;
    await resultW('1c thumb-to-middle turn, right hand', Math.abs(turned) > 1 ? 'works' : 'does not work', `right hand open and still for 60 ticks, 0.4 m ahead of the head, 0.3 m below it, 0.15 m to the right; then the emulator's hand shape set to ${JSON.stringify(set)} for 72 ticks; the walker's own turn, degrees: ${trace.join(' | ')}; after the shape went back (${JSON.stringify(back)}): ${f2(turned)} degrees in all; walker moved ${f3(Math.hypot(a1.walker.x - a0.walker.x, a1.walker.z - a0.walker.z))} m; actions: ${one(a1.actions.slice(n0))}; ${toolsLine(a1)}`);
    await handsAt(0); await e.step(24, 4);
  }

  // 2. the right wall torch, by touch
  const touch = async (label, stand, flame) => {
    const m0 = await fullMech(); const h0 = await read();
    if (stand[0] > 0 && (await e.report()).walker.x < -0.3) await swingTo([-0.4, -66.9], { stop: 0.2 });
    const wk = await swingTo(stand, { stop: 0.15 });
    let r = await e.report();
    const mWalk = await fullMech();
    const n0 = r.actions.length;
    // the hand a third of the way from the head's place to the flame, at most 0.8 m from the head
    const head = [r.walker.x, r.walker.y + 1.6, r.walker.z];
    const v = [flame[0] - head[0], flame[1] - head[1], flame[2] - head[2]]; const len = Math.hypot(...v);
    const out2 = Math.min(0.8, len - 0.2);
    const hp = [head[0] + (v[0] * out2) / len, head[1] + (v[1] * out2) / len, head[2] + (v[2] * out2) / len];
    await w.lookAt(flame);
    const before = await e.report();
    const far = await w.hand('left', hp);
    await e.step(2, 2);
    r = await e.report();
    const at = await e.report();
    await e.step(30, 2);
    r = await e.report();
    const m1 = await fullMech(); const h1 = await read();
    const lit = mechDiff(mWalk, m1);
    const ok = /keyRoomWallTorchesLit/.test(mechDiff(m0, m1));
    await resultW(label, ok ? 'works' : 'does not work', `${walked(wk)}; on the walk: ${mechDiff(m0, mWalk)}; words before the reach: ${msgs(before)}; left hand (lit torch) put ${f2(far)} m from the head, ${f2(len - out2)} m from the flame (touch lights within 0.85 m); at the touch: ${lit}; actions: ${one(at.actions.slice(n0))}; ${rowsDiff(h0, h1)}; words after: ${msgs(r)}; ${toolsLine(r)}`);
    await handsAt(0); await e.step(2, 2);
  };
  if (want('2')) await touch('2 right wall torch lit by the touch of the held torch', [0.7, -67.4], TORCH_RIGHT);
  if (want('3')) {
    const via = await swingTo([0.45, -69.0], { stop: 0.2 });
    say('route', `round the pedestal: ${walked(via)}`);
    await touch('3 far wall torch lit by the touch of the held torch', [-1.3, -69.2], TORCH_FAR);
  }

  // 4. the key, by the right pinch
  const takeKey = async (label) => {
    const m0 = await fullMech(); const h0 = await read();
    const wk = await swingTo([-1.3, -68.0], { stop: 0.15 });
    const far = await reachTo('right', [KEY[0], KEY[1] + 0.03, KEY[2]]);
    await e.step(20, 2);
    const before = await e.report();
    const a = await pinch('right', 1);
    const r = await e.report(); const m1 = await fullMech(); const s = await state();
    await e.step(30, 2);
    const r2 = await e.report(); const m2 = await fullMech(); const h2 = await read();
    const rel = await pinch('right', 0);
    const r3 = await e.report();
    const ok = a.some((x) => x.action === 'take_key');
    await resultW(label, ok ? 'works' : 'does not work', `${walked(wk)}; right hand at the key, ${f2(far)} m from the head; words before the pinch: ${msgs(before)}; pinch: ${one(a)}; at once: ${mechDiff(m0, m1)}; state id ${s.stateId}; half a second on: ${mechDiff(m1, m2)}; ${rowsDiff(h0, h2)}; words: ${msgs(r2)}; ${toolsLine(r)}; the pinch let go: ${one(rel)}; ${toolsLine(r3)}`);
    return { tick: r.tick, ok };
  };
  let taken = null;
  if (want('4')) taken = await takeKey('4 key taken by the right pinch');

  // 5. no jam: push at the far slab, then stand until the ceiling sets the walker back
  if (want('5') && taken?.ok) {
    const s0 = await state();
    const push = await swingTo([0, -69.4], { stop: 0.15 });
    const push2 = await swingTo([0, -71.0], { stop: 0.15, max: 60 });
    let r = await e.report();
    say('5 push', `${walked(push)}; ${walked(push2)}; ${where(r)}; ${mechLine(await fullMech())}; ${msgs(r)}`);
    await handsAt(0); await e.step(2, 2);
    let setBackTick = null; const trace = [];
    for (let i = 0; i < 80; i++) {
      await e.step(30, 30);
      r = await e.report();
      const s = await state();
      if (i % 4 === 3) { const m = await fullMech(); trace.push(`+${((r.tick - taken.tick) / HZ).toFixed(1)}s ${Object.entries(m).filter(([k]) => /Ceiling|Drop|Progress/i.test(k)).map(([k, v]) => `${k.replace('keyRoom', '')}=${short(v)}`).join(' ')}`); }
      if (s.danger.setBackCount > s0.danger.setBackCount) { setBackTick = r.tick; break; }
    }
    say('5 trace', trace.join(' | '));
    await e.step(90, 30);
    r = await e.report(); const s1 = await state(); const m1 = await fullMech(); const h1 = await read();
    const ok = setBackTick !== null;
    await resultW('5 no jam: slab holds, ceiling set-back, room reset', ok ? 'works' : 'does not work', `far slab held the walker at z ${f2(push2.walker.z)} (${push2.held ? 'held' : 'not held'}); set-back ${ok ? `${((setBackTick - taken.tick) / HZ).toFixed(1)} s after the key was taken (read each half second)` : 'did not come in 40 s'}; set-backs ${s0.danger.setBackCount} -> ${s1.danger.setBackCount}; after 1.5 s: ${where(r)}; state id ${s1.stateId}; ${mechLine(m1)}; ${toolsLine(r)}; ${h1.drawn} drawn, flagged ${h1.flagged}; ${msgs(r)}`);
  }

  // 6. take the key again, then jam the gears by the right pinch
  if (want('6')) {
    const again = await takeKey('6a key taken again by the right pinch');
    if (again.ok) {
      const m0 = await fullMech(); const h0 = await read();
      const wk = await swingTo([-1.9, -68.8], { stop: 0.15 });
      if (process.env.TOUCH === '1') {
        // 6t. the pry bar held in the right hand, brought to the gears with no pinch made there (measure only)
        let r0 = await e.report(); const n0 = r0.actions.length; const t0 = r0.tick;
        await w.lookAt(GEARS);
        await w.hand('right', [r0.walker.x, r0.walker.y + RIDE_UP, r0.walker.z]); await e.step(4, 2);
        const g = await pinch('right', 1);
        r0 = await e.report(); const heldLine = toolsLine(r0);
        const head = [r0.walker.x, r0.walker.y + 1.6, r0.walker.z];
        const v = [GEARS[0] - head[0], GEARS[1] - head[1], GEARS[2] - head[2]]; const len = Math.hypot(...v);
        const armP = [head[0] + (v[0] * 0.75) / len, head[1] + (v[1] * 0.75) / len, head[2] + (v[2] * 0.75) / len];
        const farA = await w.hand('right', armP); await e.step(30, 2);
        const jamA = (await fullMech()).keyRoomGearsJammed;
        const farB = await w.hand('right', GEARS); await e.step(30, 2);
        const jamB = (await fullMech()).keyRoomGearsJammed;
        for (let k = 0; k < 6; k++) { await w.hand('right', [GEARS[0] + (k % 2 ? 0 : 0.4), GEARS[1], GEARS[2]]); await e.step(8, 2); }
        await w.hand('right', GEARS); await e.step(10, 2);
        const rT = await e.report(); const mT = await fullMech(); const sT = await state();
        await resultW('6t gears jammed by touch of the pry bar held in the right hand (no pinch at the gears)', mT.keyRoomGearsJammed ? 'works' : 'does not work', `stood at ${where(rT)}, ${f2(Math.hypot(GEARS[0] - rT.walker.x, GEARS[2] - rT.walker.z))} m from the gears on the floor; bar taken from the belt: ${one(g)}; ${heldLine}; hand held 0.5 s at ${f2(farA)} m from the head toward the gears (${f2(len - 0.75)} m from the gears): jammed ${jamA}; hand held 0.5 s at the gears' own point (${f2(farB)} m from the head): jammed ${jamB}; then six 0.4 m strokes through that point, 8 ticks each: jammed ${mT.keyRoomGearsJammed}; actions in those ${rT.tick - t0} ticks: ${one(rT.actions.slice(n0))}; state id ${sT.stateId}; ${msgs(rT)}`);
        if (mT.keyRoomGearsJammed) {
          // after the jam by touch: the hand comes back to an arm's length and opens there, away from the belt
          const farO = await w.hand('right', armP); await e.step(10, 2);
          const heldAfter = toolsLine(await e.report());
          const relT = await pinch('right', 0);
          say('6t after', `after the jam by touch: ${heldAfter}; hand opened ${f2(farO)} m from the head, ${f2(Math.hypot(armP[0] - rT.walker.x, armP[1] - (rT.walker.y + RIDE_UP), armP[2] - rT.walker.z))} m from the belt's ride point: ${one(relT)}; ${toolsLine(await e.report())}; ${mechLine(await fullMech())}`);
        } else {
          await w.hand('right', [rT.walker.x, rT.walker.y + RIDE_UP, rT.walker.z]); await e.step(4, 2);
          const relT = await pinch('right', 0);
          say('6t after', `hand opened at the belt: ${one(relT)}; ${toolsLine(await e.report())}; ${mechLine(await fullMech())}`);
        }
      }
      let r = await e.report();
      const d = Math.hypot(GEARS[0] - r.walker.x, GEARS[2] - r.walker.z);
      const hp = [r.walker.x + ((GEARS[0] - r.walker.x) * 0.6) / d, FLOOR_Y + 1.4, r.walker.z + ((GEARS[2] - r.walker.z) * 0.6) / d];
      await w.lookAt(GEARS);
      const far = await w.hand('right', hp);
      await e.step(20, 2);
      const before = await e.report();
      const ride = [before.walker.x, before.walker.y + RIDE_UP, before.walker.z];
      const already = (await fullMech()).keyRoomGearsJammed === true;
      const a = await pinch('right', 1);
      r = await e.report(); const m1 = await fullMech(); const s = await state();
      const ok = a.some((x) => x.action === 'jam_gears');
      await resultW(already ? '6b empty right pinch toward the gears AFTER the jam (measure only)' : '6b gears jammed by the right pinch (empty hand toward the gears)', already ? 'measure' : ok ? 'works' : 'does not work', `${walked(wk)}; ${((r.tick - again.tick) / HZ).toFixed(1)} s after the key; right hand ${f2(far)} m from the head, ${f2(Math.hypot(hp[0] - ride[0], hp[1] - ride[1], hp[2] - ride[2]))} m from the belt's ride point, ${f2(Math.hypot(hp[0] - GEARS[0], hp[1] - GEARS[1], hp[2] - GEARS[2]))} m from the gears; words before the pinch: ${msgs(before)}; pinch: ${one(a)}; ${mechDiff(m0, m1)}; state id ${s.stateId}; ${toolsLine(r)}; ${msgs(r)}`);
      if (!ok && !already) {
        // what else a player could try: let go, then pinch again at the gears themselves, as near as an arm reaches
        const rel = await pinch('right', 0);
        r = await e.report();
        say('6b second try', `let go: ${one(rel)}; ${toolsLine(r)}`);
        const hp2 = [r.walker.x + ((GEARS[0] - r.walker.x) * 0.85) / d, FLOOR_Y + 1.4, r.walker.z + ((GEARS[2] - r.walker.z) * 0.85) / d];
        const far2 = await w.hand('right', hp2); await e.step(4, 2);
        const a2 = await pinch('right', 1);
        r = await e.report();
        await resultW('6c second pinch, arm stretched toward the gears', a2.some((x) => x.action === 'jam_gears') ? 'works' : 'does not work', `right hand ${f2(far2)} m from the head; pinch: ${one(a2)}; ${mechLine(await fullMech())}; ${toolsLine(r)}; ${msgs(r)}`);
      }
      // 7. the far door lifts; walk through
      const trace = [];
      for (let i = 0; i < 12; i++) { await e.step(30, 30); const m = await fullMech(); const rr = await e.report(); trace.push(`+${((i + 1) / 2).toFixed(1)}s ${Object.entries(m).filter(([k]) => /Ceiling|Drop|Progress|Lift|Open/i.test(k)).map(([k, v]) => `${k.replace('keyRoom', '')}=${short(v)}`).join(' ')}${i === 11 ? ` ${msgs(rr)}` : ''}`); }
      say('7 trace', trace.join(' | '));
      const h1 = await read();
      const rel = await pinch('right', 0);
      r = await e.report();
      say('7 pry bar', `right pinch let go where the hand was: ${one(rel)}; ${toolsLine(r)}; ${rowsDiff(h0, h1)}`);
      await handsAt(0); await e.step(2, 2);
      const a1 = await swingTo([0, -69.5], { stop: 0.15 });
      const a2 = await swingTo([0, -71.0], { stop: 0.15 });
      await e.step(60, 30);
      r = await e.report(); const s2 = await state();
      const holds = await call('doorHoldStats');
      const ok7 = String(r.areaId) === '7' && r.walker.z < -70.5;
      await resultW('7 far door lifts, walk through to the Gallery by arm swing', ok7 ? 'works' : 'does not work', `${walked(a1)}; ${walked(a2)}; ${where(r)}; state id ${s2.stateId}; set-backs ${s2.danger.setBackCount}; ${mechLine(await fullMech())}; ${toolsLine(r)}; door holds: ${JSON.stringify(holds).slice(0, 600)}`);
    }
  }
  say('walking speed', Object.entries(speed).map(([k, v]) => `hands swung at ${k} m/s: walker ${f2(v.m)} m in ${v.ticks} ticks = ${f2((v.m / v.ticks) * HZ)} m/s`).join('; '));
  say('not found', `${notFound.length} request(s) answered 404: ${notFound.join(' , ') || 'none'}`);
  const errs = e.consoleLines.filter((l) => /error|exception|uncaught/i.test(typeof l === 'string' ? l : JSON.stringify(l)));
  await resultW('8 console', errs.length === 0 ? 'clean' : 'errors', `${e.consoleLines.length} console line(s), ${errs.length} with error words${errs.length ? `: ${errs.slice(0, 4).map((l) => (typeof l === 'string' ? l : JSON.stringify(l)).slice(0, 200)).join(' || ')}` : ''}; worst flagged drawn in ${unitName} at any reading: ${flaggedWorst}`);
} catch (err) {
  say('STOPPED', String(err && err.stack ? err.stack : err).slice(0, 1200));
  process.exitCode = 1;
} finally {
  console.log('\n==== RESULTS ====');
  for (const l of out) console.log(l);
  await e.close();
}
