#!/usr/bin/env node
/**
 * The Blade Bridge played with tracked hands only, on the built page: live play, playable detail (rough), the emulated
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

const notFound = [];
const e = await openEmulator({ tier: 'rough', onPage: (page) => page.on('response', (r) => { if (r.status() === 404) notFound.push(r.url().replace(/^https?:\/\/[^/]+/, '')); }) });
const call = (n, ...aa) => e.page.evaluate(([nn, x]) => window.__DTE__[nn](...x), [n, aa]);
const w = wearer(e, config);
const state = () => call('state');

const MECH_RE = /^bridge(OilBasinLit|ChainPulled|SwingProgress|GutterFireProgress|FarBowlsLit)$/;
const mechOf = (r) => Object.fromEntries(Object.entries(r.mechanisms ?? {}).filter(([k]) => MECH_RE.test(k)));
const fullMech = async () => { const m = (await state()).mechanisms; return Object.fromEntries(Object.entries(m).filter(([k]) => MECH_RE.test(k))); };
const short = (v) => (typeof v === 'number' ? f3(v) : Array.isArray(v) ? `[${v.map((x) => (typeof x === 'number' ? f2(x) : String(x))).join(',')}]` : JSON.stringify(v));
const mechLine = (m) => Object.entries(m).map(([k, v]) => `${k}=${short(v)}`).join(' ');
const mechDiff = (a, b) => { const out = []; for (const k of Object.keys(b)) if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) out.push(`${k}: ${short(a[k])} -> ${short(b[k])}`); return out.length ? out.join('; ') : 'no change'; };
const msgs = (r) => { const live = (r.messages ?? []).filter((m) => (m.opacity ?? 1) > 0.02); return live.length ? live.map((m) => `"${m.text}"(${m.thing}/${m.kind}, opacity ${f2(m.opacity)}, in view ${m.inEyes.some((v) => Math.abs(v[0]) <= 1 && Math.abs(v[1]) <= 1 && v[2] < 1)})`).join(' ') : 'no words'; };
const wordsShown = (r) => (r.words ?? []).filter((x) => x.visible && x.opacity > 0.02).length;
const toolsLine = (r) => ['torch', 'prybar', 'key'].map((id) => `${id}:${r.tools[id]?.location}${id === 'torch' ? (r.tools.torch.lit ? ',lit' : ',unlit') : ''}`).join(' ');
const where = (r) => `[${f2(r.walker.x)}, ${f2(r.walker.z)}] area ${r.areaId} tick ${r.tick}`;
let unitName = null;
const rows = async () => {
  const inv = await call('meshInventory');
  if (!unitName) {
    const units = {}; for (const r of inv) units[r.unit] = (units[r.unit] ?? 0) + 1;
    unitName = 'bridge';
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
const COAST_M = 0.42; // the walk holds 0.35 s after the last swing: about 0.45 m at walking speed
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
    const mps = d > 1.4 ? 1.2 : 0.4; const n = d > 1.4 ? 4 : 2;
    await swingFrame(mps, n);
    const r2 = await e.report();
    if (i > 2) { const k = String(mps); speed[k] = speed[k] ?? { m: 0, ticks: 0 }; speed[k].m += Math.hypot(r2.walker.x - r.walker.x, r2.walker.z - r.walker.z); speed[k].ticks += r2.tick - r.tick; }
    frames += 1;
  }
  await e.step(24, 4); // the hands still: the swing's coast runs out
  r = await e.report();
  return { ticks: r.tick - tick0, frames, held, from, walker: r.walker, left: Math.hypot(point[0] - r.walker.x, point[1] - r.walker.z), areaId: r.areaId };
};
const walked = (x) => `${x.ticks} ticks of arm swing from [${f2(x.from[0])}, ${f2(x.from[1])}] to [${f2(x.walker.x)}, ${f2(x.walker.z)}] (${f2(x.left)} m short${x.held ? ', HELD: no nearer for 15 frames' : ''})`;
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
    result('0 camp set-up by tracked hands', r.tools.torch.lit && r.tools.torch.location === 'other_hand' && r.tools.prybar.location === 'rides_at' ? 'works' : 'does not work', `${toolsLine(r)} at tick ${r.tick}`);
  }

  // ---- the bridge ------------------------------------------------------------------------------------------------
  const solid = (re) => areaOf(5).solids.find((x) => re.test(x.name));
  const BASIN = solid(/^Small oil basin/).centre; const CHAIN = solid(/^Pull chain/).centre;
  const BLADES = [1, 2, 3, 4].map((n) => solid(new RegExp(`^Bronze blade ${n}$`)));
  const P5 = pathOf(5);
  const BASIN_STAND = [P5[2][0], P5[2][2]]; const CHAIN_STAND = [P5[3][0], P5[3][2]]; const SPAN_START = [P5[4][0], P5[4][2]];
  const WAITS = [5, 6, 7, 8].map((i) => [P5[i][0], P5[i][2]]); const FAR_LEDGE = [P5[9][0], P5[9][2]];
  const CHAIN_LEN_M = 4.2; const BODY_HALF_M = config.walk?.bodyWidthM ? config.walk.bodyWidthM / 2 : 0.2;
  const HIT_X_M = BLADES[0].size[0] / 2 + BODY_HALF_M; const CLEAR_X_M = HIT_X_M + 0.15;
  const tipX = (angle) => Math.sin(angle) * CHAIN_LEN_M;
  const blades = async () => (await state()).mechanisms.bladeAnglesRad;
  say('layout', `basin stand [${BASIN_STAND.map(f2)}], chain stand [${CHAIN_STAND.map(f2)}], span start [${SPAN_START.map(f2)}], waits ${WAITS.map((p) => `[${p.map(f2)}]`).join(' ')}, blades at z ${BLADES.map((b) => f2(b.centre[2])).join(', ')}, far ledge [${FAR_LEDGE.map(f2)}]; a blade strikes within ${f2(HIT_X_M)} m of the middle`);
  await e.place(0, -55.0, 0);
  await w.setHead([0, 1.6, 0], 0); await handsAt(0);
  {
    let ticks = 0;
    for (;;) {
      const st = await call('deferredLoadStatus');
      if (st.find((x) => x.id === 'bridge_keyroom')?.ready && (await rows()).drawn > 0) break;
      if (ticks >= 2400) { say('settle', `NOT settled after ${ticks} ticks`); break; }
      await e.step(8, 4); ticks += 8;
    }
    const r = await e.report(); const s = await state(); const h = await rows();
    say('room start', `the test put the walker at ${where(r)} after ${ticks} tick(s) of settling; state id ${s.stateId}; set-backs ${s.danger.setBackCount}; ${toolsLine(r)}; ${h.drawn} meshes of ${unitName} drawn, flagged drawn ${h.flagged}; ${mechLine(await fullMech())}`);
  }
  let flaggedWorst = 0;
  const read = async () => { const h = await rows(); if (h.flagged > flaggedWorst) flaggedWorst = h.flagged; return h; };
  const handToward = async (side, x, z, up = 1.0) => { const r = await e.report(); const dx = x - r.walker.x; const dz = z - r.walker.z; const d = Math.hypot(dx, dz) || 1; return w.hand(side, [r.walker.x + (0.4 * dx) / d, r.walker.y + up, r.walker.z + (0.4 * dz) / d]); };
  const s0 = await state();

  // 1. the basin, by the empty right hand's pinch
  {
    const m0 = await fullMech(); const h0 = await read();
    const wk = await swingTo(BASIN_STAND, { stop: 0.1 });
    await w.lookAt(BASIN);
    const far = await handToward('right', BASIN[0], BASIN[2], Number(process.env.BASIN_HAND_UP ?? 1.3)); await e.step(20, 2);
    const before = await e.report();
    const a = await pinch('right', 1); const rel = await pinch('right', 0);
    const m1 = await fullMech(); const r = await e.report();
    const run = []; let fullS = null; let bowlsS = null;
    for (let i = 1; i <= 9; i++) { await e.step(30, 30); const m = await fullMech(); if (fullS === null && m.bridgeGutterFireProgress >= 1) fullS = i / 2; if (bowlsS === null && m.bridgeFarBowlsLit === true) bowlsS = i / 2; run.push(`${(i / 2).toFixed(1)}s fire ${f2(m.bridgeGutterFireProgress)} bowls ${m.bridgeFarBowlsLit}`); }
    const h1 = await read();
    say('1 fire', run.join(' | '));
    result('1 oil basin lit by the empty right pinch', a.some((x) => x.action === 'light_bridge_oil') ? 'works' : 'does not work', `${walked(wk)}; right hand ${f2(far)} m from the head; words before: ${msgs(before)}; pinch: ${one(a)}; let go: ${one(rel)}; ${mechDiff(m0, m1)}; fire at the gutter's end by ${fullS} s, far bowls lit by ${bowlsS} s; ${rowsDiff(h0, h1)}; words: ${msgs(r)}; ${toolsLine(r)}`);
  }
  // 2. the chain, by the empty right hand's pinch
  {
    const m0 = await fullMech(); const h0 = await read();
    const wk = await swingTo(CHAIN_STAND, { stop: 0.1 });
    await w.lookAt(CHAIN);
    const far = await handToward('right', CHAIN[0], CHAIN[2], 1.3); await e.step(20, 2);
    const before = await e.report();
    let a = await pinch('right', 1); let rel = await pinch('right', 0); let pinches = 1;
    if (!a.some((x) => x.action === 'pull_bridge_chain')) { await e.step(10, 2); const a2 = await pinch('right', 1); const rel2 = await pinch('right', 0); a = a.concat(a2); rel = rel.concat(rel2); pinches = 2; }
    say('2 pinches', String(pinches));
    const m1 = await fullMech(); const r = await e.report();
    const run = []; let fullS = null;
    for (let i = 1; i <= 13; i++) { await e.step(30, 30); const m = await fullMech(); if (fullS === null && m.bridgeSwingProgress >= 1) fullS = i / 2; run.push(`${(i / 2).toFixed(1)}s ${f2(m.bridgeSwingProgress)}`); }
    const h1 = await read();
    say('2 swing', run.join(' | '));
    result('2 chain pulled by the empty right pinch', a.some((x) => x.action === 'pull_bridge_chain') ? 'works' : 'does not work', `${walked(wk)}; right hand ${f2(far)} m from the head; words before: ${msgs(before)}; pinch: ${one(a)}; let go: ${one(rel)}; ${mechDiff(m0, m1)}; bridge in place by ${fullS} s; ${rowsDiff(h0, h1)}; words: ${msgs(r)}; ${toolsLine(r)}`);
  }
  // 3. the crossing by arm swing: stand before each blade until it is clear and going out, then swing on
  {
    await handsAt(0); await e.step(2, 2);
    let done = false; const tries = [];
    const maxTries = (await fullMech()).bridgeSwingProgress >= 1 ? 3 : 1;
    for (let attempt = 1; attempt <= maxTries && !done; attempt++) {
      const sb0 = (await state()).danger.setBackCount; const legs = []; let caught = false;
      const toStart = await swingTo(SPAN_START, { stop: 0.1 });
      legs.push(`to the span's start: ${walked(toStart)}`);
      for (let i = 0; i < 4 && !caught; i++) {
        const to = await swingTo(WAITS[i], { stop: 0.08 });
        if ((await state()).danger.setBackCount > sb0) { caught = true; legs.push(`blade ${i + 1}: SET BACK on the way to its waiting point, ${walked(to)}`); break; }
        await w.lookAt([0, -2.95, BLADES[i].centre[2]]);
        let stood = 0; let before = Math.abs(tipX((await blades())[i])); let x = before;
        for (;;) { await e.step(2, 2); stood += 2; x = Math.abs(tipX((await blades())[i])); if ((x >= CLEAR_X_M && x > before) || stood >= 600) break; before = x; }
        legs.push(`blade ${i + 1} (z ${f2(BLADES[i].centre[2])}): ${walked(to)}; stood ${stood} ticks; went at tick ${(await e.report()).tick} with the blade ${f2(x)} m off the middle, going out`);
      }
      if (!caught) {
        const toFar = await swingTo(FAR_LEDGE, { stop: 0.1 });
        const st = await state();
        if (st.danger.setBackCount > sb0) { caught = true; legs.push(`SET BACK on the way to the far ledge, ${walked(toFar)}`); } else {
          const on = await swingTo([FAR_LEDGE[0], FAR_LEDGE[1] - 0.5], { stop: 0.1 });
          const st2 = await state(); const r = await e.report();
          legs.push(`far ledge: ${walked(toFar)}; ${walked(on)}; ${where(r)}; state id ${st2.stateId}`);
          if (st2.danger.setBackCount > sb0) caught = true; else done = String(r.areaId) === '5' && r.walker.z < FAR_LEDGE[1] + 0.3;
        }
      }
      for (const l of legs) say(`3 try ${attempt}`, l);
      const st = await state(); const r = await e.report();
      tries.push(`try ${attempt}: ${caught ? `set back (${st.danger.setBackCount - sb0}), now ${where(r)}` : done ? `across, no set-back, at ${where(r)}` : `not across, at ${where(r)}`}`);
    }
    const sEnd = await state(); const r = await e.report(); await read();
    result('3 crossing by arm swing past the four blades', done ? 'works' : 'does not work', `${tries.join('; ')}; set-backs in the whole run ${sEnd.danger.setBackCount - s0.danger.setBackCount}; state id ${sEnd.stateId}; ${toolsLine(r)}; ${msgs(r)}`);
  }
  say('walking speed', Object.entries(speed).map(([k, v]) => `hands swung at ${k} m/s: walker ${f2(v.m)} m in ${v.ticks} ticks = ${f2((v.m / v.ticks) * HZ)} m/s`).join('; '));
  const errs = e.consoleLines.filter((l) => /error|exception|uncaught/i.test(typeof l === 'string' ? l : JSON.stringify(l)));
  result('4 console', errs.length === 0 ? 'clean' : 'errors', `${e.consoleLines.length} console line(s), ${errs.length} with error words${errs.length ? `: ${errs.slice(0, 6).map((l) => (typeof l === 'string' ? l : JSON.stringify(l)).slice(0, 300)).join(' || ')}` : ''}; worst flagged drawn in ${unitName} at any reading: ${flaggedWorst}; answered 404: ${JSON.stringify(notFound)}`);
} catch (err) {
  say('STOPPED', String(err && err.stack ? err.stack : err).slice(0, 1200));
  process.exitCode = 1;
} finally {
  console.log('\n==== RESULTS ====');
  for (const l of out) console.log(l);
  await e.close();
}
