#!/usr/bin/env node
/**
 * The Blade Bridge's set-backs by hand on the built page: live play, playable detail (rough), the emulated Quest 3
 * session (iwer; never a headset). tools/bridge-hand-play.mjs crosses with no set-back; this tool takes each
 * set-back the room has, on purpose. After the walker is put on the near ledge, nothing is set by the test: every
 * step is the left stick, every press the right controller's trigger or squeeze.
 *
 * Before the room (the camp, by hand too): the torch is taken from the crate with the left hand and lit at the lamp
 * on the map table. Then the test puts the walker on the near ledge, [0, -55.0].
 *
 *   1. The basin is lit by the trigger (so that what stays lit can be read after each set-back).
 *   2. A fall with no bridge: the walker walks straight off the near ledge by the stick. Expected by the state table
 *      (sb_bridge_fall): back at [0, -3.5, -55.0], the lit basin stays lit, the torch stays in the hand.
 *   3. The chain is pulled by the squeeze; the bridge swings into place.
 *   4. A blade meets a walker who walks into it: from the layout's waiting point before blade 1, the walker walks on
 *      as the blade comes in. Expected (sb_bridge_blade): back at [0, -3.5, -55.0]; the bridge stays in place; the
 *      basin, the gutter's fire and the far bowls stay lit; the torch stays.
 *   5. A blade meets a walker who stands in its path: the walker waits at the waiting point until blade 1 is far
 *      out, walks into the blade's line and lets the stick go. The blade swings back through where he stands.
 *      Expected (kit/02-SUBJECT.md line 292, "A blade"; config/showcase.json walk.note: the body's shape "is what
 *      ... a blade ... touches"): set back as in 4, with no step taken.
 *   6. A fall from the bridge's side: from the span, the walker walks off its side. Expected as in 2, with the bridge
 *      in place.
 *   7. The rows of the unit "bridge": flagged meshes drawn (must be 0 at every reading).
 *
 * No picture is saved or opened. Exit 1 if a check fails.
 *
 *   node tools/bridge-setback-hand-play.mjs
 */
import { readFileSync } from 'node:fs';
import { openEmulator, wearer, ARM_M, BENT_HEAD_M } from './lib/emulator.mjs';
import { loadConfig } from './lib/config.mjs';

const config = loadConfig({ quiet: true });
const layout = JSON.parse(readFileSync(new URL('../world/layout.json', import.meta.url), 'utf8'));
const table = JSON.parse(readFileSync(new URL('../src/walk/state-table.json', import.meta.url), 'utf8'));
const setBackRow = (id) => {
  let row = null;
  const walk = (v) => { if (!v || typeof v !== 'object') return; if (v.id === id && Array.isArray(v.setBackPosition)) row = v; for (const k of Object.keys(v)) walk(v[k]); };
  walk(table);
  if (!row) throw new Error(`${id} is not in src/walk/state-table.json`);
  return row;
};
const SB_BLADE = setBackRow('sb_bridge_blade');
const SB_FALL = setBackRow('sb_bridge_fall');
const areaOf = (id) => layout.areas.find((x) => String(x.id) === String(id));
const pathOf = (id) => areaOf(id).path.map((s) => s.p);
const solid = (re) => areaOf(5).solids.find((s) => re.test(s.name));
const BASIN = solid(/^Small oil basin/).centre;
const CHAIN = solid(/^Pull chain/).centre;
const BLADE1 = solid(/^Bronze blade 1$/);
const DECK = solid(/^Stone bridge/);
const P5 = pathOf(5);
const BASIN_STAND = [P5[2][0], P5[2][2]];
const CHAIN_STAND = [P5[3][0], P5[3][2]];
const SPAN_START = [P5[4][0], P5[4][2]];
const WAIT1 = [P5[5][0], P5[5][2]];
const CHAIN_LEN_M = 7.45; // src/scenes/colliders.ts, BLADE_CHAIN_LENGTH_M
const BODY_HALF_M = config.walk?.bodyWidthM ? config.walk.bodyWidthM / 2 : 0.2;
const HIT_X_M = BLADE1.size[0] / 2 + BODY_HALF_M; // a blade strikes within this of the middle
const STEP_M = config.walk.walkSpeedMps / config.clock.tickHz;
let bad = 0;
const check = (label, ok, shown) => { console.log(`${ok ? 'ok  ' : 'FAIL'} | ${label} | ${shown}`); if (!ok) bad += 1; };
const note = (label, shown) => console.log(`     | ${label} | ${shown}`);
const f2 = (v) => Number(v).toFixed(2);
const one = (actions) => (actions.length ? actions.map((x) => x.action).join('+') : 'none');

const e = await openEmulator({ tier: 'rough' });
const call = (n, ...aa) => e.page.evaluate(([nn, x]) => window.__DTE__[nn](...x), [n, aa]);
const w = wearer(e, config);
const state = () => call('state');
const mech = async () => (await state()).mechanisms;
const roomRows = async () => {
  const inv = (await call('meshInventory')).filter((r) => r.unit === 'bridge');
  const sum = (rows, k) => rows.reduce((n, r) => n + (r[k] ?? 0), 0);
  return {
    drawn: sum(inv, 'visibleCount'), flaggedDrawn: sum(inv, 'visibleStandInCount'),
    named: inv.filter((r) => (r.visibleStandInCount ?? 0) > 0).map((r) => r.resolvedPartId ?? r.rawLabel),
  };
};
const settle = async () => {
  let ticks = 0;
  for (;;) {
    const g = (await call('deferredLoadStatus')).find((x) => x.id === 'bridge_keyroom');
    if (g?.ready === true && (await roomRows()).drawn > 0) return ticks;
    if (ticks >= 2400) throw new Error(`not settled after ${ticks} ticks: bridge_keyroom ready ${g?.ready}`);
    await e.step(8, 4); ticks += 8;
  }
};
let worstFlagged = 0;
const read = async () => { const r = await roomRows(); if (r.flaggedDrawn > worstFlagged) worstFlagged = r.flaggedDrawn; return r; };
const handToward = async (side, x, z) => {
  const r = await e.report();
  const dx = x - r.walker.x; const dz = z - r.walker.z; const d = Math.hypot(dx, dz) || 1;
  return w.hand(side, [r.walker.x + (0.4 * dx) / d, r.walker.y + 1.0, r.walker.z + (0.4 * dz) / d]);
};
const tipX = (angle) => Math.sin(angle) * CHAIN_LEN_M;
const setBacks = async () => (await state()).danger.setBackCount;
/**
 * The stick held toward a point, one tick to a frame, until a set-back is counted, the point is reached, or `max`
 * ticks have gone. The stick is let go before the reading. Returns the ticks walked and whether a set-back came.
 */
const walkOn = async (point, max) => {
  const before = await setBacks(); let ticks = 0; let came = false; let left = Infinity;
  while (ticks < max) {
    const r = await e.report();
    left = Math.hypot(point[0] - r.walker.x, point[1] - r.walker.z);
    if (left <= STEP_M) break;
    await w.look(Math.atan2(-(point[0] - r.walker.x), -(point[1] - r.walker.z)));
    await e.set({ left: { stick: [0, -1], click: false } });
    await e.step(1); ticks += 1;
    if ((await setBacks()) !== before) { came = true; break; }
  }
  await e.set({ left: { stick: [0, 0], click: false } });
  return { ticks, came, left };
};
/** What is read after a set-back: where the walker is, what the walk's state says, what stayed. */
const after = async (count0) => {
  const s = await state(); const r = await e.report(); const h = await read();
  const last = s.danger.lastSetBack; const m = s.mechanisms;
  return {
    count: s.danger.setBackCount - count0, id: last ? (last.setBackId ?? last.id) : 'none', stateId: s.stateId,
    at: [r.walker.x, r.walker.y, r.walker.z], area: String(r.areaId), m, torch: r.tools.torch, h,
  };
};
const backAt = (a, row) => Math.hypot(a.at[0] - row.setBackPosition[0], a.at[2] - row.setBackPosition[2]) <= 0.05 && Math.abs(a.at[1] - row.setBackPosition[1]) <= 0.01;
const kept = (a) => `basin lit ${a.m.bridgeOilBasinLit}; gutter fire ${f2(a.m.bridgeGutterFireProgress)}; far bowls lit ${a.m.bridgeFarBowlsLit}; chain pulled ${a.m.bridgeChainPulled}; swing ${f2(a.m.bridgeSwingProgress)}; torch lit ${a.torch.lit}, ${a.torch.location}; flagged and drawn ${a.h.flaggedDrawn}`;
const where = (a) => `walker at [${f2(a.at[0])}, ${f2(a.at[1])}, ${f2(a.at[2])}], area ${a.area}, state ${a.stateId}`;

try {
  for (const z of [40, 20, -20, -40, -52]) await call('ensureDeferredForZ', z);
  await call('waitForDeferredLoads');
  const r0 = await e.enter();
  await w.setHead([0, 1.6, 0], 0);
  await e.set({ left: { p: [-0.2, 1.1, -0.3] }, right: { p: [0.2, 1.1, -0.3] } });
  await e.step(1);

  // ---- before the room: the torch, by hand ------------------------------------------------------------------------
  {
    let r = await e.report();
    const p = r.tools.torch.position; const point = [p[0], p[1] + 0.03, p[2]];
    if (Math.hypot(point[0] - r.walker.x, point[2] - r.walker.z) > 0.55) await w.walkTo([point[0], point[2]], { stop: 0.4, perFrame: 2 });
    r = await e.report();
    await w.lookAt(point);
    await w.setHead([0, point[1] - r.walker.y < 0.7 ? BENT_HEAD_M : 1.6, 0]);
    await e.step(1);
    const far = await w.hand('left', point);
    await e.step(1);
    const took = await w.grip('left', 1);
    r = await e.report();
    check('camp | the torch taken with the left hand', far <= ARM_M && r.tools.torch.location === 'other_hand', `hand ${f2(far)} m from the head; ${one(took)}; the torch is ${r.tools.torch.location}`);
    await w.setHead([0, 1.6, 0]);
    const tablePoint = pathOf(1)[3];
    const toTable = await w.walkTo([tablePoint[0], tablePoint[2]], { stop: 0.1 });
    await w.hand('left', [24.36, -0.33 + 0.2, 52.154]);
    await e.step(1);
    const litBy = await w.use('left');
    r = await e.report();
    check('camp | the torch lit at the lamp by the left trigger', r.tools.torch.lit === true, `walked ${toTable.ticks} ticks to the map table; ${one(litBy)}; the torch is lit: ${r.tools.torch.lit}, ${r.tools.torch.location}`);
  }

  // ---- the room ----------------------------------------------------------------------------------------------------
  await e.place(0, -55.0, 0);
  const waited = await settle();
  const h0 = await read(); const s0 = await state(); const rep0 = await e.report();
  const m0 = s0.mechanisms; const count0 = s0.danger.setBackCount;
  check('bridge | on the near ledge, dark, the bridge swung away', h0.drawn > 0 && m0.bridgeOilBasinLit === false && m0.bridgeChainPulled === false && m0.bridgeSwingProgress === 0 && String(rep0.areaId) === '5' && rep0.tools.torch.lit === true, `the test put the walker at [0, -55.00], area ${rep0.areaId}; the bridge's section ready and ${h0.drawn} meshes of the room drawn after ${waited} tick(s) of the session; basin lit ${m0.bridgeOilBasinLit}; chain pulled ${m0.bridgeChainPulled}; swing ${f2(m0.bridgeSwingProgress)}; torch lit ${rep0.tools.torch.lit}, ${rep0.tools.torch.location}; set-backs so far ${count0}`);

  // 1. the basin
  const toBasin = await w.walkTo(BASIN_STAND, { stop: 0.05 });
  await w.lookAt([BASIN[0], BASIN[1], BASIN[2]]);
  const farB = await handToward('right', BASIN[0], BASIN[2]);
  const lit = await w.use('right');
  await e.step(270, 6); // the fire's run to the far bowls (4.5 s)
  const m1 = await mech(); await read();
  check('bridge | basin lit by the right trigger, the fire at the far bowls', one(lit) === 'light_bridge_oil' && m1.bridgeOilBasinLit === true && m1.bridgeFarBowlsLit === true && toBasin.left < 0.1 && farB <= ARM_M, `walked ${toBasin.ticks} ticks by the stick to [${f2(toBasin.walker.x)}, ${f2(toBasin.walker.z)}]; hand ${f2(farB)} m from the head; action ${one(lit)}; basin lit ${m1.bridgeOilBasinLit}; after 4.5 s gutter fire ${f2(m1.bridgeGutterFireProgress)}, far bowls lit ${m1.bridgeFarBowlsLit}`);

  // 2. a fall with no bridge
  {
    await w.walkTo([0, -55.0], { stop: 0.05 });
    const went = await walkOn([0, -57.0], 150);
    const a = await after(count0);
    check('bridge | no bridge: a walk off the near ledge is a fall, set back to the near ledge', went.came && a.count === 1 && a.id === 'sb_bridge_fall' && backAt(a, SB_FALL) && a.area === '5' && a.m.bridgeOilBasinLit === true && a.m.bridgeFarBowlsLit === true && a.m.bridgeChainPulled === false && a.torch.lit === true && a.torch.location === 'other_hand', `stick held toward [0, -57.00] for ${went.ticks} tick(s); set-back came ${went.came}: ${a.id}; set-backs in the room ${a.count}; ${where(a)} (the table: [${SB_FALL.setBackPosition.join(', ')}]); ${kept(a)}`);
  }

  // 3. the chain
  const toChain = await w.walkTo(CHAIN_STAND, { stop: 0.05 });
  await w.lookAt([CHAIN[0], CHAIN[1], CHAIN[2]]);
  const farC = await handToward('right', CHAIN[0], CHAIN[2]);
  let pull = await w.grip('right', 1); let by = 'squeeze';
  await w.grip('right', 0);
  if (one(pull) === 'none') { pull = await w.use('right'); by = 'trigger (the squeeze did nothing)'; }
  await e.step(390, 6); // the swing (6.5 s)
  const m2 = await mech(); await read();
  check('bridge | chain pulled by the right hand, the bridge in place', one(pull) === 'pull_bridge_chain' && m2.bridgeChainPulled === true && m2.bridgeSwingProgress >= 1 && toChain.left < 0.1 && farC <= ARM_M, `walked ${toChain.ticks} ticks by the stick to [${f2(toChain.walker.x)}, ${f2(toChain.walker.z)}]; hand ${f2(farC)} m from the head; by the ${by}; action ${one(pull)}; after 6.5 s swing ${f2(m2.bridgeSwingProgress)}`);

  /** To the waiting point before blade 1, then stands, stick let go, until `when(x, before)` holds for the blade's tip. */
  const toWait1 = async (when) => {
    await w.walkTo(SPAN_START, { stop: 0.05 });
    const to = await w.walkTo(WAIT1, { stop: 0.05 });
    await w.lookAt([0, -2.95, BLADE1.centre[2]]);
    let stood = 0; let before = Math.abs(tipX((await mech()).bladeAnglesRad[0])); let x = before;
    for (;;) {
      await e.step(1); stood += 1;
      x = Math.abs(tipX((await mech()).bladeAnglesRad[0]));
      if (when(x, before) || stood >= 600) break;
      before = x;
    }
    return { to, stood, x };
  };

  // 4. a blade meets a walker who walks into it
  {
    const c = (await after(count0)).count;
    // the blade is coming in and is 1.0 to 1.5 m off the middle: it is over the walk's line when he reaches it
    // (Ruling 538qd: the blades swing 1.75 m; with the 3.16 m swing this was 1.0 to 1.7 m)
    const at = await toWait1((x, before) => x < before && x <= 1.5 && x >= 1.0);
    const went = await walkOn([0, BLADE1.centre[2] - 0.6], 60);
    const a = await after(count0);
    check('bridge | a blade meets a walker who walks into it: set back to the near ledge, the bridge and the fires stay', at.to.left < 0.1 && went.came && a.count === c + 1 && a.id === 'sb_bridge_blade' && backAt(a, SB_BLADE) && a.m.bridgeSwingProgress >= 1 && a.m.bridgeChainPulled === true && a.m.bridgeOilBasinLit === true && a.m.bridgeFarBowlsLit === true && a.torch.lit === true && a.torch.location === 'other_hand', `stood ${at.stood} tick(s) at [${f2(at.to.walker.x)}, ${f2(at.to.walker.z)}] until blade 1 came in to ${f2(at.x)} m off the middle; stick held on for ${went.ticks} tick(s); set-back came ${went.came}: ${a.id}; set-backs in the room ${a.count}; ${where(a)} (the table: [${SB_BLADE.setBackPosition.join(', ')}]); ${kept(a)}`);
  }

  // 5. a blade meets a walker who stands in its path
  {
    const c = (await after(count0)).count;
    // the blade is far out and still going out: the walker has the time to walk into its line and stand
    const at = await toWait1((x, before) => x > before && x >= 1.44); // 0.82 of the 1.75 m swing, as 2.6 m was of 3.16 m (Ruling 538qd)
    const went = await walkOn([0, BLADE1.centre[2]], 40);
    const rIn = await e.report(); const xIn = Math.abs(tipX((await mech()).bladeAnglesRad[0]));
    let stood = 0; let passes = 0; let was = xIn; let came = false; let xAt = null;
    while (stood < 420) { // a blade's swing out and back is under 5 s
      await e.step(1); stood += 1;
      const s = await state(); const x = Math.abs(tipX(s.mechanisms.bladeAnglesRad[0]));
      if (was > HIT_X_M && x <= HIT_X_M) passes += 1;
      was = x;
      if (s.danger.setBackCount - count0 !== c) { came = true; xAt = x; break; }
    }
    const a = await after(count0);
    check('bridge | a blade meets a walker who stands in its path: set back to the near ledge, with no step taken', !went.came && came && passes === 1 && a.count === c + 1 && a.id === 'sb_bridge_blade' && backAt(a, SB_BLADE) && a.m.bridgeSwingProgress >= 1 && a.m.bridgeOilBasinLit === true && a.m.bridgeFarBowlsLit === true && a.torch.lit === true, `stood ${at.stood} tick(s) at the waiting point until blade 1 was ${f2(at.x)} m out and going out; walked ${went.ticks} tick(s) into its line, to [${f2(rIn.walker.x)}, ${f2(rIn.walker.z)}] (blade 1 at z ${f2(BLADE1.centre[2])}, then ${f2(xIn)} m off the middle; set-back on the way in: ${went.came}); stood there, stick let go, ${stood} tick(s); the blade came within ${f2(HIT_X_M)} m of the middle ${passes} time(s); set-back came ${came}${xAt === null ? '' : ` with the blade ${f2(xAt)} m off the middle`}: last ${a.id}; set-backs in the room ${a.count}; ${where(a)}; ${kept(a)}`);
    if (!came) { // off the bridge by the stick, the way he came, for the next reading
      await w.walkTo(WAIT1, { stop: 0.05 });
      await w.walkTo(SPAN_START, { stop: 0.05 });
      note('bridge | after the stand', `walked back by the stick; set-backs in the room ${(await after(count0)).count}`);
    }
  }

  // 6. a fall from the bridge's side
  {
    const c = (await after(count0)).count;
    await w.walkTo(SPAN_START, { stop: 0.05 });
    const on = await w.walkTo([0, SPAN_START[1] - 0.5], { stop: 0.05 });
    const went = await walkOn([DECK.size[0] / 2 + 0.6, SPAN_START[1] - 0.5], 120);
    const a = await after(count0);
    check('bridge | bridge in place: a walk off its side is a fall, set back to the near ledge, the bridge and the fires stay', on.left < 0.1 && went.came && a.count === c + 1 && a.id === 'sb_bridge_fall' && backAt(a, SB_FALL) && a.m.bridgeSwingProgress >= 1 && a.m.bridgeChainPulled === true && a.m.bridgeOilBasinLit === true && a.m.bridgeFarBowlsLit === true && a.torch.lit === true && a.torch.location === 'other_hand', `on the span at [${f2(on.walker.x)}, ${f2(on.walker.z)}] (the deck is ${f2(DECK.size[0])} m wide); stick held toward the side for ${went.ticks} tick(s); set-back came ${went.came}: ${a.id}; set-backs in the room ${a.count}; ${where(a)} (the table: [${SB_FALL.setBackPosition.join(', ')}]); ${kept(a)}`);
  }

  // 7. the rows
  const hEnd = await read(); const rEnd = await e.report();
  check('bridge | no flagged mesh of the room drawn at any reading', worstFlagged === 0, `greatest flagged and drawn at a reading ${worstFlagged}; at the end ${hEnd.flaggedDrawn}${hEnd.named.length ? ` (${hEnd.named.join(', ')})` : ''}; meshes of the room drawn ${hEnd.drawn}`);
  note('session', `presenting ${r0.presenting}, eyes ${r0.eyes}; ticks stepped ${rEnd.tick}`);
} finally {
  await e.close();
}
console.log(bad === 0 ? 'RESULT: every check holds' : `RESULT: ${bad} check(s) FAILED`);
process.exit(bad === 0 ? 0 : 1);
