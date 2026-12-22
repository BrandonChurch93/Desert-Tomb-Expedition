#!/usr/bin/env node
/**
 * The Blade Bridge played through by hand on the built page: live play, playable detail (rough), the emulated Quest 3
 * session (iwer; never a headset). After the walker is put on the near ledge, nothing is set by the test: every step
 * is the left stick, every press the right controller's trigger or squeeze.
 *
 * Before the room (the camp, by hand too): the torch is taken from the crate with the left hand and lit at the lamp
 * on the map table, since the oil basin lights only from a lit torch. Then the test puts the walker on the near
 * ledge, [0, -55.0], where tools/pillars-hall-hand-play.mjs ends (the rooms between are not this tool's).
 *
 *   1. Walk to the basin's stand point, right hand toward the basin, trigger: the basin lights. Each half second for
 *      4.5 s: how far the fire has run along the gutter (the walk's state), whether the far bowls are lit.
 *   2. Walk to the chain's stand point, right hand toward the chain, squeeze (trigger if the squeeze does nothing):
 *      the chain is pulled. Each half second for 6.5 s: how far the bridge has swung.
 *   3. Cross by the stick: the layout's four waiting points, 0.4 m before each blade. At each the walker stands with
 *      the stick let go until the blade ahead has swung clear and is still going out, read from the walk's state
 *      where a player would watch the blade, then walks on. To the far ledge's point, [0, -63.5], and half a metre on.
 *   4. No set-back in the whole run; the rows of the unit "bridge": flagged meshes drawn (must be 0 at every reading).
 *
 * No picture is saved or opened. Exit 1 if a check fails.
 *
 *   node tools/bridge-hand-play.mjs
 */
import { readFileSync } from 'node:fs';
import { openEmulator, wearer, ARM_M, BENT_HEAD_M } from './lib/emulator.mjs';
import { loadConfig } from './lib/config.mjs';

const config = loadConfig({ quiet: true });
const layout = JSON.parse(readFileSync(new URL('../world/layout.json', import.meta.url), 'utf8'));
const areaOf = (id) => layout.areas.find((x) => String(x.id) === String(id));
const pathOf = (id) => areaOf(id).path.map((s) => s.p);
const solid = (re) => areaOf(5).solids.find((s) => re.test(s.name));
const BASIN = solid(/^Small oil basin/).centre;
const CHAIN = solid(/^Pull chain/).centre;
const BLADES = [1, 2, 3, 4].map((n) => solid(new RegExp(`^Bronze blade ${n}$`)));
const P5 = pathOf(5);
const BASIN_STAND = [P5[2][0], P5[2][2]];
const CHAIN_STAND = [P5[3][0], P5[3][2]];
const SPAN_START = [P5[4][0], P5[4][2]];
const WAITS = [5, 6, 7, 8].map((i) => [P5[i][0], P5[i][2]]);
const FAR_LEDGE = [P5[9][0], P5[9][2]];
const CHAIN_LEN_M = 7.45; // src/scenes/colliders.ts, BLADE_CHAIN_LENGTH_M
const BODY_HALF_M = config.walk?.bodyWidthM ? config.walk.bodyWidthM / 2 : 0.2;
// a blade strikes where the walker's body overlaps it: half the blade's width and the body's half width
const HIT_X_M = BLADES[0].size[0] / 2 + BODY_HALF_M;
const CLEAR_X_M = HIT_X_M + 0.15;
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
/**
 * Steps the session until the bridge's section is ready and the room's meshes are drawn. (Inside the session the
 * page's frames run only when the test steps them, so the page's own wait would never return.)
 */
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
/** A hand 0.4 m toward a point of the floor plan, 1.0 m over the floor. Returns how far from the head. */
const handToward = async (side, x, z) => {
  const r = await e.report();
  const dx = x - r.walker.x; const dz = z - r.walker.z; const d = Math.hypot(dx, dz) || 1;
  return w.hand(side, [r.walker.x + (0.4 * dx) / d, r.walker.y + 1.0, r.walker.z + (0.4 * dz) / d]);
};
const tipX = (angle) => Math.sin(angle) * CHAIN_LEN_M;

try {
  // the sections up to the bridge are asked for before the session is entered, and those the page has set off are
  // waited for. The page sets the later ones off itself, in its own order; settle() steps the session until the
  // bridge's is ready. (The door holds are measured by tools/door-hold-dust-doors.mjs, not here.)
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
    const table = pathOf(1)[3];
    const toTable = await w.walkTo([table[0], table[2]], { stop: 0.1 });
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
  const m0 = s0.mechanisms;
  check('bridge | on the near ledge, dark, the bridge swung away', h0.drawn > 0 && m0.bridgeOilBasinLit === false && m0.bridgeChainPulled === false && m0.bridgeSwingProgress === 0 && String(rep0.areaId) === '5' && rep0.tools.torch.lit === true, `the test put the walker at [0, -55.00], area ${rep0.areaId}; the bridge's section ready and ${h0.drawn} meshes of the room drawn after ${waited} tick(s) of the session; basin lit ${m0.bridgeOilBasinLit}; chain pulled ${m0.bridgeChainPulled}; swing ${f2(m0.bridgeSwingProgress)}; torch lit ${rep0.tools.torch.lit}, ${rep0.tools.torch.location}; flagged and drawn ${h0.flaggedDrawn}`);
  const setBacks0 = s0.danger.setBackCount;

  // 1. the basin
  const toBasin = await w.walkTo(BASIN_STAND, { stop: 0.05 });
  await w.lookAt([BASIN[0], BASIN[1], BASIN[2]]);
  const farB = await handToward('right', BASIN[0], BASIN[2]);
  const lit = await w.use('right');
  const m1 = await mech();
  check('bridge | basin lit by the right trigger', one(lit) === 'light_bridge_oil' && m1.bridgeOilBasinLit === true && toBasin.left < 0.1 && farB <= ARM_M, `walked ${toBasin.ticks} ticks by the stick to [${f2(toBasin.walker.x)}, ${f2(toBasin.walker.z)}] (${f2(toBasin.left)} m short); hand ${f2(farB)} m from the head; action ${one(lit)}; basin lit ${m1.bridgeOilBasinLit}; chain pulled ${m1.bridgeChainPulled}`);
  {
    const run = []; let ticks = 2; let fullS = null; let bowlsS = null;
    while (ticks < 270) {
      const n = Math.min(30 - (ticks % 30 || 0), 30);
      await e.step(n, 4); ticks += n;
      const m = await mech(); await read();
      const s = ticks / 60;
      if (fullS === null && m.bridgeGutterFireProgress >= 1) fullS = s;
      if (bowlsS === null && m.bridgeFarBowlsLit === true) bowlsS = s;
      run.push(`${s.toFixed(1)} s: fire ${f2(m.bridgeGutterFireProgress)}, far bowls lit ${m.bridgeFarBowlsLit}`);
    }
    note('bridge | the gutter fire\'s run, each half second after the press', run.join(' | '));
    const h = await read();
    check('bridge | the fire at the far bowls by 4.5 s', fullS !== null && fullS <= 4.5 && bowlsS !== null && bowlsS <= 4.5 && h.flaggedDrawn === 0, `fire at the gutter's end at the reading of ${fullS === null ? 'never' : fullS.toFixed(1)} s; far bowls lit at the reading of ${bowlsS === null ? 'never' : bowlsS.toFixed(1)} s; meshes of the room drawn ${h.drawn} (dark: ${h0.drawn}); flagged and drawn ${h.flaggedDrawn}`);
  }

  // 2. the chain
  const toChain = await w.walkTo(CHAIN_STAND, { stop: 0.05 });
  await w.lookAt([CHAIN[0], CHAIN[1], CHAIN[2]]);
  const farC = await handToward('right', CHAIN[0], CHAIN[2]);
  let pull = await w.grip('right', 1); let by = 'squeeze'; let pressTicks = 1;
  await w.grip('right', 0); pressTicks += 1;
  if (one(pull) === 'none') { pull = await w.use('right'); by = 'trigger (the squeeze did nothing)'; pressTicks += 2; }
  const m2 = await mech();
  check('bridge | chain pulled by the right hand', one(pull) === 'pull_bridge_chain' && m2.bridgeChainPulled === true && toChain.left < 0.1 && farC <= ARM_M, `walked ${toChain.ticks} ticks by the stick to [${f2(toChain.walker.x)}, ${f2(toChain.walker.z)}] (${f2(toChain.left)} m short); hand ${f2(farC)} m from the head; by the ${by}; action ${one(pull)}; chain pulled ${m2.bridgeChainPulled}`);
  {
    const run = []; let ticks = pressTicks; let fullS = null;
    while (ticks < 390) {
      const n = Math.min(30 - (ticks % 30 || 0), 30);
      await e.step(n, 4); ticks += n;
      const m = await mech(); await read();
      const s = ticks / 60;
      if (fullS === null && m.bridgeSwingProgress >= 1) fullS = s;
      run.push(`${s.toFixed(1)} s: swing ${f2(m.bridgeSwingProgress)}`);
    }
    note('bridge | the bridge\'s swing, each half second after the pull', run.join(' | '));
    const h = await read();
    check('bridge | the bridge in place by 6.5 s', fullS !== null && fullS <= 6.5 && h.flaggedDrawn === 0, `swing 1 at the reading of ${fullS === null ? 'never' : fullS.toFixed(1)} s; meshes of the room drawn ${h.drawn}; flagged and drawn ${h.flaggedDrawn}`);
  }

  // 3. the crossing
  const toStart = await w.walkTo(SPAN_START, { stop: 0.05 });
  const legs = []; let reached = toStart.left < 0.1;
  for (let i = 0; i < 4; i += 1) {
    const to = await w.walkTo(WAITS[i], { stop: 0.05 });
    await w.lookAt([0, -2.95, BLADES[i].centre[2]]);
    // stand, stick let go, until the blade ahead is clear of the body's width and still swinging out
    let stood = 0; let before = Math.abs(tipX((await mech()).bladeAnglesRad[i])); let x = before;
    for (;;) {
      await e.step(2, 2); stood += 2;
      x = Math.abs(tipX((await mech()).bladeAnglesRad[i]));
      if ((x >= CLEAR_X_M && x > before) || stood >= 600) break;
      before = x;
    }
    const st = await state();
    legs.push(`blade ${i + 1}: waited at [${f2(to.walker.x)}, ${f2(to.walker.z)}] (${f2(to.left)} m short) ${stood} ticks, went with the blade ${f2(x)} m off the middle and going out; set-backs so far ${st.danger.setBackCount - setBacks0}`);
    if (!(to.left < 0.1) || stood >= 600) reached = false;
  }
  const toFar = await w.walkTo(FAR_LEDGE, { stop: 0.05 });
  const onLedge = await w.walkTo([FAR_LEDGE[0], FAR_LEDGE[1] - 0.5], { stop: 0.05 }); // half a metre onto the far ledge
  const sEnd = await state(); const rEnd = await e.report(); await read();
  for (const l of legs) note('bridge | crossing', l);
  const setBacks = sEnd.danger.setBackCount - setBacks0;
  check('bridge | across to the far ledge by the stick, no set-back', reached && toFar.left < 0.1 && onLedge.left < 0.1 && setBacks === 0 && String(rEnd.areaId) === '5' && sEnd.stateId === 'bridge_far_ledge', `walker at [${f2(rEnd.walker.x)}, ${f2(rEnd.walker.z)}], half a metre past the far ledge's point (${f2(onLedge.left)} m short), area ${rEnd.areaId}, state ${sEnd.stateId}; set-backs in the whole run ${setBacks}${sEnd.danger.lastSetBack ? ` (last: ${sEnd.danger.lastSetBack.setBackId ?? sEnd.danger.lastSetBack.id})` : ''}; a blade strikes within ${f2(HIT_X_M)} m of the middle`);

  // 4. the rows
  const hEnd = await read();
  check('bridge | no flagged mesh of the room drawn at any reading', worstFlagged === 0, `greatest flagged and drawn at a reading ${worstFlagged}; at the end ${hEnd.flaggedDrawn}${hEnd.named.length ? ` (${hEnd.named.join(', ')})` : ''}; meshes of the room drawn ${hEnd.drawn}`);
  note('session', `presenting ${r0.presenting}, eyes ${r0.eyes}; ticks stepped ${rEnd.tick}`);
} finally {
  await e.close();
}
console.log(bad === 0 ? 'RESULT: every check holds' : `RESULT: ${bad} check(s) FAILED`);
process.exit(bad === 0 ? 0 : 1);
