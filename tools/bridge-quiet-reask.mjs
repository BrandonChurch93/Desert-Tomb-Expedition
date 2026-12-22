#!/usr/bin/env node
/**
 * Blade Bridge: a made file refused in live play (Rulings 538pa, 538pf, 538ph; 538pa replaces 538mt where they
 * differ), read from the built page at playable detail (rough) in the emulated Quest 3 session (iwer; never a
 * headset).
 *
 * The flame picture of the fire bowls and the two files of the made dust mote are refused, as a failed download.
 * The far door of the Hall of Pillars is the door before the bridge; its mechanism is set open by the test, so
 * only the hold keeps it shut. The walker is put 0.6 m before it and walks at it by the stick.
 *
 *   refused: the bridge's section is set off by the hold at its door (before the door the page sets it off only
 *            when the two sections before it are ready, and they read the same flame picture) and is not
 *            ready; no mesh of the unit "bridge" is drawn, so nothing made in code stands in; the walker does
 *            not pass the door. For WATCH_S seconds the asks are timed where they
 *            leave the page: every file asked for is asked again, and no gap between two asks of one file is
 *            above MAX_GAP_S seconds (538pf). The door still holds at the end.
 *   lifted:  the files are served, with no reload of the page. The section must come ready; the seconds from
 *            the lift to ready are printed. The rows of the motes and of the fire hold no flagged mesh, each
 *            file was served, the walker passes the door, and 300 ticks on nothing more is asked.
 *
 * The hall reads the same flame picture; what its own section does is printed and not judged here
 * (tools/pillars-quiet-reask.mjs). No picture is saved or opened. Exit 1 if a check fails.
 *
 * No wait of this tool is without a bound (Ruling 538px). A wait that reaches its bound is a failed check that
 * prints how long it waited and which loads were still open; the tool then goes on to its other checks. Past
 * END_S seconds in all it prints where it stood and what it saw, and exits 1.
 *
 *   node tools/bridge-quiet-reask.mjs
 */
import { openEmulator, wearer } from './lib/emulator.mjs';
import { loadConfig } from './lib/config.mjs';

const config = loadConfig({ quiet: true });
const SECTION = 'bridge_keyroom';
const UNIT = 'bridge';
/** The hold of DOOR_HOLD_SPECS at the hall's far door: the walker leaves the hall at z -52.8. */
const DOOR = { id: 'door3_bridge_keyroom', leavesAtZ: -52.8, heldBeforeZ: -53.0, from: [0, -52.2], to: [0, -55], passedZ: -53.5 };
const MECHANISMS = { pillarsFarDoorOpenProgress: 1, sunBeamHitsSeal: true };
const FILES = {
  'flame picture': /\/assets\/bridge_keyroom\/bridge_flame_plume\.webp/,
  'mote card': /\/assets\/bridge_keyroom\/bridge_dust_mote_card\.glb/,
  'mote map': /\/assets\/bridge_keyroom\/bridge_dust_mote\.png/,
};
/** The rows this tool's files feed. */
const MOTES = /dust.motes/;
const FIRE = /braziers-and-fire-bowls|flame|fire_bowl/;
/** Ruling 538pf: the gap between two asks is never above 10 s. */
const MAX_GAP_S = 10;
/** How long the refusal is watched, from the first refused ask. Longer than four gaps of the limit. */
const WATCH_S = 45;
/** The least time of that watch spent in the session, the walker pushing at the door. */
const PUSH_S = 15;
/** Ruling 538px, the bounds: for the section set off and a file refused twice; for ready after the lift; for the whole run. */
const SET_OFF_S = 120;
const READY_S = 300;
const END_S = 900;

let bad = 0;
const check = (label, ok, shown) => { console.log(`${ok ? 'ok  ' : 'FAIL'} | ${label} | ${shown}`); if (!ok) bad += 1; };
const note = (label, shown) => console.log(`note | ${label} | ${shown}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const s1 = (ms) => (ms / 1000).toFixed(1);

const gate = { refusing: true, navigations: 0 };
/** For each file, the time each ask left the page, by whether it was refused or served. */
const asks = Object.fromEntries(Object.keys(FILES).map((k) => [k, { refused: [], served: [] }]));
const counts = () => Object.entries(asks).map(([k, v]) => `${k} ${v.refused.length} refused, ${v.served.length} served`).join('; ');
/** Where the tool stands, for the report of a bound reached. */
let stage = 'opening the page';
let page = null;
const startedAt = Date.now();
/** The loads set off and not ready, as the page tells them; the page is given 5 s to answer. */
const openLoads = async () => {
  if (page === null) return 'the page had not opened';
  const rows = await Promise.race([
    page.evaluate(() => window.__DTE__.deferredLoadStatus()).catch((err) => String(err?.message ?? err).slice(0, 80)),
    sleep(5000).then(() => 'the page did not answer in 5 s'),
  ]);
  if (!Array.isArray(rows)) return String(rows);
  const open = rows.filter((g) => g.triggered === true && g.ready !== true);
  return open.length === 0 ? 'none' : open.map((g) => `${g.id} (ready ${g.ready}, failed ${g.failed === true}, ${g.failedTries ?? 0} failed tries)`).join(', ');
};
const endGuard = setTimeout(() => {
  void openLoads().then((loads) => {
    console.log(`FAIL | the tool came to its end within ${END_S} s | after ${s1(Date.now() - startedAt)} s it stood at: ${stage} | loads set off and still open: ${loads} | asks: ${counts()}`);
    console.log(`RESULT: ${bad + 1} check(s) FAILED`);
    process.exit(1);
  });
}, END_S * 1000);
const e = await openEmulator({
  tier: 'rough',
  onPage: (opened) => {
    page = opened;
    page.on('framenavigated', (frame) => { if (frame === page.mainFrame()) gate.navigations += 1; });
    for (const [name, pattern] of Object.entries(FILES)) {
      void page.route(pattern, (route) => {
        if (gate.refusing) { asks[name].refused.push(Date.now()); void route.abort(); } else { asks[name].served.push(Date.now()); void route.continue(); }
      });
    }
  },
});
const call = (n, ...aa) => e.page.evaluate(([nn, x]) => window.__DTE__[nn](...x), [n, aa]);
const groups = async () => Object.fromEntries((await call('deferredLoadStatus')).map((g) => [g.id, g]));
const section = async () => (await groups())[SECTION];
const total = () => Object.values(asks).reduce((n, v) => n + v.refused.length + v.served.length, 0);
/** The first refused ask of the file asked last; `or` if no file was asked. */
const lastFirstRefused = (or) => { const firsts = Object.values(asks).flatMap((v) => v.refused.slice(0, 1)); return firsts.length > 0 ? Math.max(...firsts) : or; };
const waitFor = async (what, test, seconds) => {
  const t0 = Date.now();
  stage = `waiting for ${what}`;
  for (;;) {
    if (await test()) return (Date.now() - t0) / 1000;
    if (Date.now() - t0 > seconds * 1000) {
      check(`${what} within ${seconds} s`, false, `not after ${s1(Date.now() - t0)} s | loads set off and still open: ${await openLoads()} | asks: ${counts()}`);
      return null;
    }
    await sleep(500);
  }
};
/** The rows of the unit, summed; `mine` are the rows of the motes and the fire that hold a flagged mesh. */
const unit = async () => {
  const inv = await call('meshInventory');
  const rows = inv.filter((r) => r.unit === UNIT);
  const sum = (list, key) => list.reduce((n, r) => n + (r[key] ?? 0), 0);
  const id = (r) => String(r.resolvedPartId ?? r.rawLabel);
  const mine = rows.filter((r) => (MOTES.test(id(r)) || FIRE.test(id(r))));
  const flaggedMine = mine.filter((r) => (r.standInCount ?? 0) > 0);
  const cell = (list) => (list.length === 0 ? 'none' : list.map((r) => `${id(r)} x${r.meshCount} (${r.visibleCount} drawn, ${r.standInCount} flagged)`).join(', '));
  const u = { meshes: sum(rows, 'meshCount'), drawn: sum(rows, 'visibleCount'), flagged: sum(rows, 'standInCount'), flaggedDrawn: sum(rows, 'visibleStandInCount'), mine, flaggedMine };
  u.shown = `unit ${UNIT}: ${rows.length} rows, ${u.meshes} meshes, ${u.drawn} drawn, ${u.flagged} flagged, ${u.flaggedDrawn} flagged and drawn | rows of the motes and the fire: ${cell(mine)} | flagged and drawn in every unit: ${sum(inv, 'visibleStandInCount')}`;
  return u;
};
/** The timing of the refused asks up to `until`: per file the count, the longest gap and the time since the last. */
const timing = (until) => Object.entries(asks).map(([name, v]) => {
  const t = v.refused;
  let gap = 0;
  for (let i = 1; i < t.length; i++) gap = Math.max(gap, t[i] - t[i - 1]);
  return { name, n: t.length, gapS: gap / 1000, sinceS: t.length === 0 ? null : (until - t[t.length - 1]) / 1000 };
});

try {
  const mark = `reask-${Date.now()}`;
  await e.page.evaluate((m) => { window.__reaskMark = m; }, mark);
  const navigationsAtStart = gate.navigations;
  // the loading a walk down to the bridge sets off, in its order. The page sets the bridge's section off before
  // its door only when the two sections before it are ready (src/scenes/blockoutCore.ts, WALK_PREFETCH_ORDER).
  // They read the same flame picture, so while it is refused the section is set off where the game does it:
  // by the hold at its own door, which is checked below.
  await waitFor('a file refused twice', async () => {
    for (const z of [40, 20, -20, -40, -52]) await call('ensureDeferredForZ', z);
    return Object.values(asks).some((v) => v.refused.length >= 2);
  }, SET_OFF_S);
  const before = await groups();
  note('before the door', `${SECTION} set off ${before[SECTION]?.triggered === true}; the sections before it: ${['ramp_corridors', 'pillars_treasury'].map((id) => `${id} ready ${before[id]?.ready}, failed ${before[id]?.failed === true}`).join('; ')} | asks: ${counts()}`);
  stage = 'refused: the walker at the door';
  await e.enter();
  const w = wearer(e, config);
  const okMech = await e.mech(MECHANISMS);
  if (!okMech) note('mechanisms', 'the mechanisms\' patch was refused');
  await e.place(DOOR.from[0], DOOR.from[1], 0);
  const held = await w.walkTo(DOOR.to, { run: true });
  await e.step(40, 4);
  const hold = (await call('doorHoldStats')).find((d) => d.id === DOOR.id);
  const setOff = await waitFor(`${SECTION} set off by the hold at its door`, async () => { await e.step(4, 2); return (await section())?.triggered === true; }, SET_OFF_S);
  if (setOff !== null) check('refused: the section is set off by the hold at its door', true, `${SECTION} set off ${s1(setOff * 1000)} s after the walker stood at the door | asks: ${counts()}`);
  const g0 = await groups();
  check('refused: the section is not ready', g0[SECTION]?.ready === false, `${SECTION} ready ${g0[SECTION]?.ready}, failed ${g0[SECTION]?.failed === true} | asks: ${counts()}`);
  check('refused: the door before it is shut and solid', held.walker.z > DOOR.heldBeforeZ && (hold?.holdMs ?? 0) >= 300, `walker walked at the door from z ${DOOR.from[1]} and stands at z ${held.walker.z.toFixed(2)} (leaves at ${DOOR.leavesAtZ}); hold counted ${Math.round(hold?.holdMs ?? 0)} ms`);
  const u0 = await unit();
  check('refused: the section is hidden, nothing made in code is drawn', u0.drawn === 0 && u0.flaggedDrawn === 0, u0.shown);
  note('the hall, which reads the same flame picture', `pillars_treasury ready ${g0.pillars_treasury?.ready}, failed ${g0.pillars_treasury?.failed === true}`);

  stage = 'refused: the asks timed';
  // the refusal goes on: the walker pushes at the door while the asks are timed
  const pushFrom = Date.now();
  await e.set({ left: { stick: [0, -1], click: false } });
  // every file is watched for WATCH_S seconds: the watch runs from the first refused ask of the file asked last
  // (the motes' files are first asked when the hold sets the section off); gaps are read over all asks
  while (Date.now() - lastFirstRefused(pushFrom) < WATCH_S * 1000 || Date.now() - pushFrom < PUSH_S * 1000) await e.step(30, 4);
  const watchFrom = lastFirstRefused(pushFrom); // no ask at all: the checks below say so
  await e.set({ left: { stick: [0, 0], click: false } });
  const lift = Date.now();
  const tm = timing(lift);
  const asked = tm.filter((f) => f.n > 0);
  const timingShown = `watched ${s1(lift - watchFrom)} s from the first refused ask of the file asked last | ${tm.map((f) => (f.n === 0 ? `${f.name}: not asked` : `${f.name}: ${f.n} asks, longest gap ${f.gapS.toFixed(1)} s, last ${f.sinceS.toFixed(1)} s before the lift`)).join('; ')}`;
  check('refused: every file asked for is asked again', asked.length > 0 && asked.every((f) => f.n >= 3), timingShown);
  check(`refused: no gap between asks above ${MAX_GAP_S} s`, asked.length > 0 && asked.every((f) => f.gapS <= MAX_GAP_S && f.sinceS <= MAX_GAP_S), timingShown);
  const at1 = (await e.report()).walker;
  const g1 = await section();
  const u1 = await unit();
  check(`refused, ${s1(lift - pushFrom)} s of pushing on: still hidden, the door still holds`, g1?.ready === false && at1.z > DOOR.heldBeforeZ && u1.drawn === 0 && u1.flaggedDrawn === 0, `${SECTION} ready ${g1?.ready}; walker at z ${at1.z.toFixed(2)} | ${u1.shown}`);

  // the refusal is lifted; the page is not loaded again
  const tickAtLift = (await e.report()).tick;
  gate.refusing = false;
  const liftedAt = Date.now();
  const t = await waitFor(`${SECTION} ready`, async () => { await e.step(4, 2); return (await section())?.ready === true; }, READY_S);
  stage = 'lifted: the checks after ready';
  const ready = Date.now();
  // the session's frames run only as this tool steps them (2 frames to each look at the page), so the ticks
  // stepped are printed beside the seconds of the wall clock, and when each file was served
  const ticksToReady = (await e.report()).tick - tickAtLift;
  const servedShown = Object.entries(asks).map(([k, v]) => `${k} ${v.served.length === 0 ? 'not served' : `served ${s1(v.served[0] - liftedAt)} s after the lift`}`).join('; ');
  check('lifted: the section comes ready', t !== null, `${SECTION} ready ${t === null ? 'never' : `${s1(ready - liftedAt)} s after the lift by the wall clock, ${ticksToReady} ticks of the session (${(ticksToReady / config.clock.tickHz).toFixed(1)} s of play) stepped in that time`} | ${servedShown} | asks: ${counts()}`);
  await e.step(30, 4);
  const u2 = await unit();
  const served = Object.values(asks).every((v) => v.served.length >= 1);
  check('lifted: the section is shown with the made picture', u2.drawn > 0 && u2.flaggedMine.length === 0 && served, `${u2.shown} | asks: ${counts()}`);
  const through = await w.walkTo(DOOR.to, { run: true });
  check('lifted: the walker passes the door', through.walker.z < DOOR.passedZ, `walker at z ${through.walker.z.toFixed(2)}`);
  const stillMarked = await e.page.evaluate(() => window.__reaskMark ?? null);
  check('lifted without a reload', stillMarked === mark && gate.navigations === navigationsAtStart, `the page's mark ${stillMarked === mark ? 'kept' : 'lost'}; navigations since the page opened: ${gate.navigations - navigationsAtStart}`);
  const settled = total();
  await e.step(300, 4);
  check('300 ticks on, nothing more is asked', total() === settled, `asks: ${counts()}`);
} finally {
  clearTimeout(endGuard);
  gate.refusing = false;
  await e.close();
}
console.log(bad === 0 ? 'RESULT: every check holds' : `RESULT: ${bad} check(s) FAILED`);
process.exit(bad === 0 ? 0 : 1);
