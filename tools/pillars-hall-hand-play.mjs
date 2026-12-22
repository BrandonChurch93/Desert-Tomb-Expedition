#!/usr/bin/env node
/**
 * The Hall of Pillars played through by hand on the built page: live play, playable detail (rough), the emulated
 * Quest 3 session (iwer; never a headset). After the walker is put at the hall's entrance, nothing is set by the
 * test: every step is the left stick, every press the right controller's trigger or squeeze.
 *
 * Before the hall (the camp, by hand too): the torch is taken from the crate with the left hand and lit at the lamp
 * on the map table, since the troughs light only from a lit torch. Then the test puts the walker at the hall's
 * entrance, z -28.6 (the rooms between are not this tool's).
 *
 *   1. Walk to the trough's stand point, right hand toward the trough, trigger: the troughs light. Each half second
 *      for 6.5 s: how far the fire has run (the walk's state) and how many flame meshes of the hall are drawn. (The
 *      hall's flames are two meshes of many copies each; a flame the fire has not reached is a copy of no size. The
 *      page gives no reading of each copy, so this tool does not show the race flame by flame: fireRace.test.ts does,
 *      on the built unit.)
 *   2. Walk to each mirror's stand in turn, right hand toward the mirror, squeeze: the mirror turns. After each: the
 *      mirrors' state, the beam's row, whether the beam is on the seal.
 *   3. The far door's opening starts at the fourth turn and runs 3 s. Then walk through it to the near ledge of the
 *      Blade Bridge.
 *   4. The rows of the unit "pillars": flagged meshes drawn (must be 0 at every reading).
 *
 * No picture is saved or opened. Exit 1 if a check fails.
 *
 *   node tools/pillars-hall-hand-play.mjs
 */
import { readFileSync } from 'node:fs';
import { openEmulator, wearer, ARM_M, BENT_HEAD_M } from './lib/emulator.mjs';
import { loadConfig } from './lib/config.mjs';

const config = loadConfig({ quiet: true });
const layout = JSON.parse(readFileSync(new URL('../world/layout.json', import.meta.url), 'utf8'));
const pathOf = (id) => layout.areas.find((x) => String(x.id) === String(id)).path.map((s) => s.p);
const FLAMES = 'ramp.braziers-and-fire-bowls';
const BEAMS = 'pillars.mirror-beams';
const TROUGH_STAND = [-1.6, -29.6];
const TROUGH = [-1.9, -29.6];
// where a walker stands to turn each mirror (0.6 m to the aisle side of its centre), and the mirror's centre
const STANDS = [[1.4, -32.04], [-1.27, -37.7], [1.4, -38.08], [1.4, -44.69]];
const MIRRORS = [[2.0, -32.337], [-1.867, -37.996], [2.0, -38.382], [2.0, -44.993]];
let bad = 0;
const check = (label, ok, shown) => { console.log(`${ok ? 'ok  ' : 'FAIL'} | ${label} | ${shown}`); if (!ok) bad += 1; };
const note = (label, shown) => console.log(`     | ${label} | ${shown}`);
const f2 = (v) => Number(v).toFixed(2);
const one = (actions) => (actions.length ? actions.map((x) => x.action).join('+') : 'none');

const e = await openEmulator({ tier: 'rough' });
const call = (n, ...aa) => e.page.evaluate(([nn, x]) => window.__DTE__[nn](...x), [n, aa]);
const w = wearer(e, config);
const mech = async () => (await call('state')).mechanisms;
const hallRows = async () => {
  const inv = (await call('meshInventory')).filter((r) => r.unit === 'pillars');
  const sum = (rows, k) => rows.reduce((n, r) => n + (r[k] ?? 0), 0);
  const of = (id) => inv.filter((r) => r.resolvedPartId === id);
  return {
    drawn: sum(inv, 'visibleCount'), flaggedDrawn: sum(inv, 'visibleStandInCount'),
    flames: sum(of(FLAMES), 'visibleCount'), beams: sum(of(BEAMS), 'visibleCount'),
    named: inv.filter((r) => (r.visibleStandInCount ?? 0) > 0).map((r) => r.resolvedPartId ?? r.rawLabel),
  };
};
/**
 * Steps the session until the hall's section and the bridge's are ready and the hall's meshes are drawn. (Inside the
 * session the page's frames run only when the test steps them, so the page's own wait would never return.)
 */
const NEEDED = ['pillars_treasury', 'bridge_keyroom'];
const settle = async () => {
  let ticks = 0;
  for (;;) {
    const groups = await call('deferredLoadStatus');
    const open = groups.filter((g) => NEEDED.includes(g.id) && g.ready !== true).map((g) => g.id);
    if (open.length === 0 && (await hallRows()).drawn > 0) return ticks;
    if (ticks >= 1200) throw new Error(`not settled after ${ticks} ticks: ${open.join(', ') || 'no hall mesh drawn'}`);
    await e.step(8, 4); ticks += 8;
  }
};
let worstFlagged = 0;
const read = async () => { const r = await hallRows(); if (r.flaggedDrawn > worstFlagged) worstFlagged = r.flaggedDrawn; return r; };
/** The right hand 0.4 m toward a point of the floor plan, 1.0 m over the floor. Returns how far from the head. */
const handToward = async (side, x, z) => {
  const r = await e.report();
  const dx = x - r.walker.x; const dz = z - r.walker.z; const d = Math.hypot(dx, dz) || 1;
  return w.hand(side, [r.walker.x + (0.4 * dx) / d, r.walker.y + 1.0, r.walker.z + (0.4 * dz) / d]);
};

try {
  // the sections up to the bridge are asked for before the session is entered, and those the page has set off are
  // waited for. The page sets the later ones off itself, in its own order; settle() steps the session until the
  // hall's and the bridge's are ready. (The door holds are measured by tools/door-hold-dust-doors.mjs, not here.)
  for (const z of [40, 20, -20, -40, -52]) await call('ensureDeferredForZ', z);
  await call('waitForDeferredLoads');
  const r0 = await e.enter();
  await w.setHead([0, 1.6, 0], 0);
  await e.set({ left: { p: [-0.2, 1.1, -0.3] }, right: { p: [0.2, 1.1, -0.3] } });
  await e.step(1);

  // ---- before the hall: the torch, by hand ------------------------------------------------------------------------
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

  // ---- the hall ----------------------------------------------------------------------------------------------------
  await e.place(0, -28.6, 0);
  const waited = await settle();
  const h0 = await read(); const m0 = await mech(); const rep0 = await e.report();
  check('hall | entered, fires out', h0.drawn > 0 && h0.flames === 0 && h0.beams === 0 && m0.pillarsOilLit === false && rep0.tools.torch.lit === true, `the test put the walker at [0, -28.60]; the hall's and the bridge's sections ready and ${h0.drawn} meshes of the hall drawn after ${waited} tick(s) of the session; flame meshes drawn ${h0.flames}; beam meshes drawn ${h0.beams}; troughs lit ${m0.pillarsOilLit}; torch lit ${rep0.tools.torch.lit}, ${rep0.tools.torch.location}; flagged and drawn ${h0.flaggedDrawn}`);

  // 1. the troughs
  const toTrough = await w.walkTo(TROUGH_STAND, { stop: 0.05 });
  await w.lookAt([TROUGH[0], -2.5, TROUGH[1]]);
  const farT = await handToward('right', TROUGH[0], TROUGH[1]);
  const lit = await w.use('right');
  const m1 = await mech();
  check('hall | troughs lit by the right trigger', one(lit) === 'light_pillars_oil' && m1.pillarsOilLit === true && toTrough.left < 0.1 && farT <= ARM_M, `walked ${toTrough.ticks} ticks by the stick to [${f2(toTrough.walker.x)}, ${f2(toTrough.walker.z)}]; hand ${f2(farT)} m from the head; action ${one(lit)}; troughs lit ${m1.pillarsOilLit}`);
  const race = [];
  let ticks = 2; // the two ticks of the press
  let firstFlameS = null; let bothFlamesS = null; let fullS = null;
  while (ticks < 390) {
    const n = Math.min(30 - (ticks % 30 || 0), 30);
    await e.step(n, 4); ticks += n;
    const m = await mech(); const h = await read();
    const s = ticks / 60;
    if (firstFlameS === null && h.flames >= 1) firstFlameS = s;
    if (bothFlamesS === null && h.flames >= 2) bothFlamesS = s;
    if (fullS === null && m.pillarsOilFireProgress >= 1) fullS = s;
    race.push(`${s.toFixed(1)} s: fire ${f2(m.pillarsOilFireProgress)}, flames drawn ${h.flames}`);
  }
  note('hall | the fire\'s run, each half second after the press', race.join(' | '));
  const hLit = await read();
  check('hall | the fire has run round by 6.5 s', fullS !== null && fullS <= 6.5 && hLit.flames >= 2 && hLit.flaggedDrawn === 0, `fire all the way round at the reading of ${fullS === null ? 'never' : fullS.toFixed(1)} s; first flame mesh drawn at the reading of ${firstFlameS === null ? 'never' : firstFlameS.toFixed(1)} s, both at ${bothFlamesS === null ? 'never' : bothFlamesS.toFixed(1)} s; flame meshes drawn ${hLit.flames}; flagged and drawn ${hLit.flaggedDrawn}`);

  // 2. the four mirrors
  const acts = []; const beams = []; const seal = []; const walks = [];
  for (let i = 0; i < 4; i += 1) {
    if (i === 0 || i === 3) await w.walkTo([-0.4, STANDS[i][1]], { stop: 0.05 });
    const to = await w.walkTo(STANDS[i], { stop: 0.05 });
    await w.lookAt([MIRRORS[i][0], -2.0, MIRRORS[i][1]]);
    const far = await handToward('right', MIRRORS[i][0], MIRRORS[i][1]);
    const got = await w.grip('right', 1);
    await w.grip('right', 0);
    await e.step(2);
    const m = await mech(); const h = await read();
    acts.push(one(got)); beams.push(h.beams); seal.push(m.sunBeamHitsSeal === true); walks.push(to.left);
    note(`hall | mirror ${i + 1}`, `walked by the stick to [${f2(to.walker.x)}, ${f2(to.walker.z)}] (${f2(to.left)} m short); hand ${f2(far)} m from the head; action ${one(got)}; mirrors ${JSON.stringify(m.mirrorsAligned)}; beam meshes drawn ${h.beams}; beam on the seal ${m.sunBeamHitsSeal}; door's opening ${f2(m.pillarsFarDoorOpenProgress)}; flagged and drawn ${h.flaggedDrawn}`);
  }
  check('hall | each mirror\'s stand reached by the stick', walks.every((d) => d < 0.1), `short by ${walks.map(f2).join(', ')} m`);
  check('hall | each mirror turned by its own squeeze', acts.join() === 'align_mirror,align_mirror,align_mirror,align_four_mirrors', acts.join(', '));
  check('hall | the beam on the seal only after the fourth', seal.join() === 'false,false,false,true' && beams[3] > 0, `beam on the seal ${seal.join(', ')}; beam meshes drawn ${beams.join(', ')}`);

  // 3. the far door
  await e.step(184, 4);
  const md = await mech();
  check('hall | the far door\'s opening run to its end 3 s after the fourth turn', md.pillarsFarDoorOpenProgress === 1, `door's opening ${f2(md.pillarsFarDoorOpenProgress)} of 1 after 184 ticks more`);
  await settle();
  const section = (await call('deferredLoadStatus')).find((g) => g.id === 'bridge_keyroom');
  await w.walkTo([0, -44.69], { stop: 0.05 });
  const toDoor = await w.walkTo([0, -52.0], { stop: 0.05 });
  const through = await w.walkTo([0, -55.0], { stop: 0.05 });
  const rEnd = await e.report();
  const hold = (await call('doorHoldStats')).find((d) => d.id === 'door3_bridge_keyroom');
  check('hall | through the far door to the near ledge by the stick', through.left < 0.1 && String(rEnd.areaId) === '5', `walked ${toDoor.ticks + through.ticks} ticks from the aisle; walker at [${f2(rEnd.walker.x)}, ${f2(rEnd.walker.z)}], area ${rEnd.areaId}; section bridge_keyroom ready ${section?.ready}; the door's hold counted ${Math.round(hold?.holdMs ?? 0)} ms`);

  // 4. the rows
  const hEnd = await read();
  check('hall | no flagged mesh of the hall drawn at any reading', worstFlagged === 0, `greatest flagged and drawn at a reading ${worstFlagged}; at the end ${hEnd.flaggedDrawn}${hEnd.named.length ? ` (${hEnd.named.join(', ')})` : ''}; meshes of the hall drawn ${hEnd.drawn}`);
  const later = (await call('deferredLoadStatus')).filter((g) => !NEEDED.includes(g.id) && g.triggered === true).map((g) => `${g.id} ${g.ready === true ? 'ready' : 'not ready'}`);
  note('sections past the bridge asked for by the page itself, at the end', later.join(', ') || 'none');
  note('session', `presenting ${r0.presenting}, eyes ${r0.eyes}; ticks stepped ${rEnd.tick}`);
} finally {
  await e.close();
}
console.log(bad === 0 ? 'RESULT: every check holds' : `RESULT: ${bad} check(s) FAILED`);
process.exit(bad === 0 ? 0 : 1);
