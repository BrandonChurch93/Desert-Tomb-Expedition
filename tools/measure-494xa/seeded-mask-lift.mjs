#!/usr/bin/env node
// Job 494xa (measure only), row 4 as a seeded test: a FRESH page in the software headset session (iwer, Quest 3), the
// wearer put at the open sarcophagus at once (the page's own test calls sessionPlace and sessionMechanisms; nothing
// is walked), and the mask gripped at once and again every quarter second until the game accepts it. Measures the
// wait between the first press and the mask in the hand, and what was still loading at the first press.
// Usage (through the probe wrapper, which sets drawing, size, link and cache):
//   node tools/measure-494xa/run-with-probe.mjs <label> tools/measure-494xa/seeded-mask-lift.mjs <controller|hand>
// Prints one line "SEEDED | ..." and a JSON line "SEEDED_JSON ...". Not a physical Quest.
import { readFileSync } from 'node:fs';
import { openEmulator, wearer, BENT_HEAD_M } from '../lib/emulator.mjs';

const config = JSON.parse(readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8'));
const kind = process.argv[2] === 'hand' ? 'hand' : 'controller';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const out = { kind, presses: 0, refused: 0 };
const e = await openEmulator({ tier: 'rough' });
const w = wearer(e, config);
const page = e.page;
const now = () => page.evaluate(() => performance.now());
const mark = (l) => page.evaluate((x) => window.__P494__ && window.__P494__.mark(x), l);
const pending = () => page.evaluate(() => (window.__DTE__.deferredLoadStatus() || []).filter((d) => d.triggered && !d.ready).map((d) => d.id));
async function reach(side, point) {
  const r = await e.report();
  await w.lookAt(point);
  await w.setHead([0, point[1] - r.walker.y < 0.7 ? BENT_HEAD_M : 1.6, 0]);
  await e.step(1);
  const far = await w.hand(side, point);
  await e.step(1);
  return far;
}
let failed = null;
try {
  let r = await e.enter();
  out.session = { presenting: r.presenting, eyes: r.eyes };
  out.sessionAtPageS = Math.round(await now()) / 1000;
  await w.setHead([0, 1.6, 0], 0);
  await e.step(1);
  out.placed = await page.evaluate(() => window.__DTE__.sessionPlace(-1.312, -110.6, 0));
  out.patched = await page.evaluate(() => window.__DTE__.sessionMechanisms({ burialOilLit: true, sarcophagusUnlocked: true, sarcophagusLidOpenProgress: 1 }));
  await e.step(1);
  if (kind === 'hand') await w.setMode('hand', { left: true });
  r = await e.report();
  out.areaAtSeed = String(r.areaId); out.maskAt = r.tools.mask.position; out.maskLocationAtSeed = r.tools.mask.location;
  let first = null; let accepted = null; let lastActs = [];
  for (let i = 0; i < 4000 && accepted === null; i++) {
    await reach('right', (await e.report()).tools.mask.position);
    if (first === null) { first = await now(); out.pendingAtFirstPress = await pending(); await mark('seeded_first_press'); }
    const acts = await w.grip('right', 1);
    out.presses++;
    lastActs = acts.map((a) => a.action);
    if (i === 0) out.firstPressActions = lastActs;
    const st = await page.evaluate(() => { const s = window.__DTE__.state(); return { esc: !!s.mechanisms.escapeActive, loc: s.tools.inventory.mask.location }; });
    if (lastActs.includes('lift_mask') || st.esc || st.loc === 'main_hand') { accepted = await now(); out.acceptState = st; break; }
    out.refused++;
    await w.grip('right', 0);
    await sleep(250);
    await e.step(4, 4);
    if ((await now()) - first > Number(process.env.DTE_SEEDED_MAX_S || 1500) * 1000) break;
  }
  out.lastActions = lastActs;
  out.firstPressPageS = first === null ? null : Math.round(first) / 1000;
  out.acceptedPageS = accepted === null ? null : Math.round(accepted) / 1000;
  out.waitS = accepted === null || first === null ? null : Math.round(accepted - first) / 1000;
  out.pendingAtAccept = await pending();
  await e.step(240, 4); // two seconds of the game after the lift, so the frames right after it are on the record
  out.afterLiftPageS = Math.round(await now()) / 1000;
} catch (err) {
  failed = err; out.error = String((err && err.message) || err).split('\n')[0];
} finally {
  console.log(`SEEDED | ${kind} | presses ${out.presses} | refused ${out.refused} | first press at page ${out.firstPressPageS} s | accepted at ${out.acceptedPageS} s | wait ${out.waitS} s | pending at first press ${JSON.stringify(out.pendingAtFirstPress)}`);
  console.log('SEEDED_JSON ' + JSON.stringify(out));
  await e.close();
}
process.exit(failed ? 1 : 0);
