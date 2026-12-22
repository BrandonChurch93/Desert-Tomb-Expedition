#!/usr/bin/env node
/**
 * Ruling 538mh item 3 and Ruling 538mi item 4: the stand-in rows of the Blade Bridge room, read from the built page.
 *
 * For each detail tier asked for (default: rough, preview, film; seed 7) it opens the built page in capture
 * mode, reads `meshInventory()` at the start (fires out) and in the staged view `bridge.test` (basin and far
 * bowls lit), and asks `standinsInView()` from the staged view and from four eyes in the room.
 *
 * With `--before-load` it also opens the page as a player has it (`mode=live`, rooms loaded on the way in),
 * walks the loading down to the Hall of Pillars, then holds back every file under /assets/bridge_keyroom/ that
 * the page asks for from there on (the hall itself asks for three of that folder's files earlier; those pass),
 * and reads the rows and the loading state while the Blender shell has NOT loaded; then lets the files through
 * and reads again. A second page does the same and then refuses the held files (a failed download), and reads
 * the rows once the loading has ended. That reading is printed and told apart in the last lines; it turns the
 * exit code only with `--count-refused`.
 *
 * No picture is saved or opened.
 *
 * With `--motes-refused` it opens one more page (capture mode, rough) on which the two files of the made dust
 * mote are refused (a failed download; every other file is served) and reads the rows with the fires out and lit.
 * That reading is printed and told apart; it does not turn the exit code.
 *
 * Exit 1 if, in any state read with the files served, a mesh of `bridge.shaft`, of
 * `bridge.ledges-at-the-two-ends-of-the-bridge` or of the dust motes (`bridge.dust-motes`, Ruling 538mi item 5;
 * `bridge_dust_motes` while the card made in code stands) is drawn with the stand-in flag on. Other rows with no
 * part row are printed, not judged here.
 *
 *   node tools/bridge-standin-rows.mjs [--tier rough,preview,film | --tier none] [--before-load] [--count-refused] [--motes-refused]
 */
import { args, openSession } from './lib/session.mjs';
import { launch } from './lib/browser.mjs';
import { serveDist, ensureBuiltAsync } from './lib/serve.mjs';
import { codeHash } from './lib/record.mjs';

const a = args();
const TIERS = String(a.tier || 'rough,preview,film').split(',').filter((t) => t && t !== 'none');
const PARTS = ['bridge.shaft', 'bridge.ledges-at-the-two-ends-of-the-bridge', 'bridge.dust-motes'];
// the motes carry their row id once the made card is on; until then they have no row and go by the mesh's name
const MOTES_BEFORE = 'bridge_dust_motes';
const MOTE_FILES = /\/assets\/bridge_keyroom\/bridge_dust_mote(_card\.glb|\.png)/;
const EYES = {
  'near ledge, looking to the far door': [[0, -1.85, -55], [0, -1.85, -64]],
  'far ledge, looking back': [[0, -1.85, -64], [0, -1.85, -55]],
  'mid bridge, looking down': [[0, -1.85, -59.75], [0.5, -12, -59.5]],
  'mid bridge, looking up': [[0, -1.85, -59.75], [0.5, 4, -59.5]],
};
let bad = 0;
let badRefused = 0;
let refusedState = false;
let notJudged = false;
const judgedRow = (r) => PARTS.includes(r.resolvedPartId) || (r.resolvedPartId === null && r.rawLabel === MOTES_BEFORE);

function printRows(label, all) {
  const mine = all.filter((r) => r.unit === 'bridge' && (PARTS.includes(r.resolvedPartId) || r.resolvedPartId === null));
  if (mine.length === 0) console.log(`${label} | no row of the unit "bridge" yet`);
  for (const r of mine) {
    console.log(`${label} | ${r.rawLabel} | meshes ${r.meshCount} | drawn ${r.visibleCount} | flagged ${r.standInCount} | flagged and drawn ${r.visibleStandInCount}`);
    if (!notJudged && judgedRow(r) && r.visibleStandInCount > 0) { if (refusedState) badRefused += 1; else bad += 1; }
  }
}

/** The rows with the fires out and lit, and what is flagged in view from the staged eye and four eyes in the room. */
async function readCapture(call, tier) {
  const inView = async (label) => {
    const v = await call('standinsInView');
    const mine = v.parts.filter((p) => p.unit === 'bridge');
    console.log(`${label} | flagged meshes of the unit "bridge" in view: ${mine.length === 0 ? 'none' : mine.map((p) => `${p.part} x${p.meshes}`).join(', ')}`);
    if (!notJudged) bad += mine.filter((p) => PARTS.includes(p.part) || p.part === MOTES_BEFORE).length;
  };
  printRows(`${tier} | start, fires out`, await call('meshInventory'));
  await call('still', 'bridge.test');
  printRows(`${tier} | bridge.test, fires lit`, await call('meshInventory'));
  await inView(`${tier} | bridge.test, its own eye`);
  for (const [name, [pos, look]] of Object.entries(EYES)) {
    await call('setCamera', pos, look, 60);
    await call('draw');
    await inView(`${tier} | bridge.test, ${name}`);
  }
}

for (const tier of TIERS) {
  const s = await openSession({ mode: 'capture', tier, seed: 7, width: 640, height: 360, quiet: true });
  try {
    await readCapture(s.call, tier);
  } finally {
    await s.close();
  }
}

/** One page as a player has it. `end` is 'load' (the held files are let through) or 'fail' (they are refused). */
async function beforeLoad(server, end) {
  const b = await launch({ width: 640, height: 360 });
  const held = [];
  const early = [];
  let holding = false;
  let refusing = false;
  await b.page.route(/\/assets\/bridge_keyroom\//, (route) => {
    if (refusing) route.abort();
    else if (holding) held.push(route);
    else { early.push(route.request().url().split('/').pop()); route.continue(); }
  });
  try {
    await b.page.goto(`${server.url}?mode=live&tier=rough&seed=7`);
    await b.page.evaluate(() => window.__DTE__.ready);
    const call = (name, ...aa) => b.page.evaluate(([n, x]) => window.__DTE__[n](...x), [name, aa]);
    const status = async () => Object.fromEntries((await call('deferredLoadStatus')).map((g) => [g.id, g]));
    const waitFor = async (what, test, seconds) => {
      const t0 = Date.now();
      for (;;) {
        const st = await status();
        if (test(st)) return true;
        if (Date.now() - t0 > seconds * 1000) { console.log(`before load | gave up after ${seconds} s waiting for ${what}`); return false; }
        await new Promise((r) => setTimeout(r, 500));
      }
    };
    // the loading a walk down to the far door of the hall sets off, in its order
    for (const [z, group] of [[40, 'ramp_corridors'], [20, 'pillars_treasury']]) {
      await waitFor(`${group} ready`, (st) => { void call('ensureDeferredForZ', z); return st[group]?.ready === true; }, 240);
    }
    console.log(`before load | files of /assets/bridge_keyroom/ the page asked for before the hall was ready (let through): ${early.length === 0 ? 'none' : early.join(', ')}`);
    holding = true;
    await call('ensureDeferredForZ', -20);
    await call('ensureDeferredForZ', -52);
    await waitFor('bridge_keyroom set off and its files asked for', (st) => st.bridge_keyroom?.triggered === true && held.length > 0, 120);
    await new Promise((r) => setTimeout(r, 3000));
    const st1 = await status();
    console.log(`before load | files of /assets/bridge_keyroom/ held back: ${held.length} (${held.map((r) => r.request().url().split('/').pop()).join(', ')}) | group bridge_keyroom: set off ${st1.bridge_keyroom?.triggered}, ready ${st1.bridge_keyroom?.ready}, failed ${st1.bridge_keyroom?.failed === true}`);
    printRows('before load | shell held back', await call('meshInventory'));
    if (end === 'fail') {
      refusing = true;
      for (const r of held) await r.abort();
      await waitFor('bridge_keyroom ready or failed', (st) => st.bridge_keyroom?.ready === true || st.bridge_keyroom?.failed === true, 240);
      const st3 = await status();
      console.log(`shell refused | group bridge_keyroom: ready ${st3.bridge_keyroom?.ready}, failed ${st3.bridge_keyroom?.failed === true}`);
      refusedState = true;
      printRows('shell refused | live mode', await call('meshInventory'));
      refusedState = false;
      return;
    }
    holding = false;
    for (const r of held) await r.continue();
    const ok = await waitFor('bridge_keyroom ready', (st) => st.bridge_keyroom?.ready === true, 240);
    const st2 = await status();
    console.log(`after load | group bridge_keyroom: ready ${st2.bridge_keyroom?.ready}, failed ${st2.bridge_keyroom?.failed === true}${ok ? '' : ' (NOT READY: the rows below are not the loaded state)'}`);
    printRows('after load | live mode', await call('meshInventory'));
  } finally {
    await b.browser.close();
  }
}

if (a['before-load']) {
  const code = codeHash();
  await ensureBuiltAsync(code, { quiet: true });
  const server = await serveDist({ ensureFresh: false, code });
  try {
    await beforeLoad(server, 'load');
    await beforeLoad(server, 'fail');
  } finally {
    await server.close();
  }
}

if (a['motes-refused']) {
  const code = codeHash();
  await ensureBuiltAsync(code, { quiet: true });
  const server = await serveDist({ ensureFresh: false, code });
  const b = await launch({ width: 640, height: 360 });
  let refused = 0;
  await b.page.route(MOTE_FILES, (route) => { refused += 1; route.abort(); });
  try {
    await b.page.goto(`${server.url}?mode=capture&tier=rough&seed=7`);
    await b.page.evaluate(() => window.__DTE__.ready);
    await b.page.evaluate(() => window.__DTE__.setFormat(640, 360));
    const call = (name, ...aa) => b.page.evaluate(([n, x]) => window.__DTE__[n](...x), [name, aa]);
    console.log(`mote files refused | asks for the two mote files refused: ${refused}`);
    notJudged = true;
    await readCapture(call, 'mote files refused, rough');
    notJudged = false;
  } finally {
    await b.browser.close();
    await server.close();
  }
}

console.log(bad === 0 ? 'RESULT: no mesh of the shaft, of the ledges or of the dust motes is drawn with the stand-in flag on' : `RESULT: ${bad} finding(s): a mesh of the shaft, of the ledges or of the dust motes is drawn with the stand-in flag on`);
if (a['before-load']) console.log(`RESULT, shell refused: ${badRefused} row(s) of the shaft and the ledges with a flagged mesh drawn (since 494ma a refused download is not ready: the room stays hidden and the download is asked for again, so 0 is expected)`);
process.exit(bad === 0 && (!a['count-refused'] || badRefused === 0) ? 0 : 1);
