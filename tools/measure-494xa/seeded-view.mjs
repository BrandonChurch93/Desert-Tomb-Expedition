#!/usr/bin/env node
// Job 494xa (measure only), Orders No. 3 job 4: the view from the Gallery's entry door, held still.
// A FRESH page in the software headset session (iwer, Quest 3, both eyes); the wearer is put just inside the door
// from the Key Room (layout.json: door centre [0, -2.5, -70.2]) by the page's own test call sessionPlace and looks
// level down the hall at the doorway to the Burial Chamber (z -104.5). Nothing is walked. The tool waits until the
// deferred loads are done, then holds the view for DTE_VIEW_S seconds (default 20) between the marks view_start and
// view_end; run-with-probe.mjs prints the split of the frames between those marks (summary.view).
// DTE_VIEW_TORCHES=1 also sets all 16 wall torches lit through sessionMechanisms before the hold.
// DTE_VIEW_AT="x,z" and DTE_VIEW_TO="x,z" put the wearer and the look point somewhere else.
// Usage: node tools/measure-494xa/run-with-probe.mjs <label> tools/measure-494xa/seeded-view.mjs <controller|hand>
// Prints "VIEW | ..." and "VIEW_JSON ...". Not a physical Quest.
import { readFileSync } from 'node:fs';
import { openEmulator, wearer } from '../lib/emulator.mjs';

const config = JSON.parse(readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8'));
const kind = process.argv[2] === 'hand' ? 'hand' : 'controller';
const [ax, az] = (process.env.DTE_VIEW_AT || '0,-71.0').split(/[,:]/).map(Number);   // "x,z" or "x:z" (the job's env list is split at commas)
const [tx, tz] = (process.env.DTE_VIEW_TO || '0,-104.5').split(/[,:]/).map(Number);
const holdS = Number(process.env.DTE_VIEW_S || 20);
const torches = process.env.DTE_VIEW_TORCHES === '1';
const out = { kind, at: [ax, az], to: [tx, tz], holdS, torchesAsked: torches };
const e = await openEmulator({ tier: 'rough' });
const w = wearer(e, config);
const page = e.page;
const now = () => page.evaluate(() => performance.now());
const mark = (l) => page.evaluate((x) => window.__P494__ && window.__P494__.mark(x), l);
const pending = () => page.evaluate(() => (window.__DTE__.deferredLoadStatus() || []).filter((d) => d.triggered && !d.ready).map((d) => d.id));
let failed = null;
try {
  let r = await e.enter();
  out.session = { presenting: r.presenting, eyes: r.eyes };
  await w.setHead([0, 1.6, 0], 0);
  await e.step(1);
  out.placed = await page.evaluate(([x, z]) => window.__DTE__.sessionPlace(x, z, 0), [ax, az]);
  if (torches) out.torchPatch = await page.evaluate(() => window.__DTE__.sessionMechanisms({ galleryTorchesLit: Array.from({ length: 16 }, () => true) }));
  await e.step(1);
  if (kind === 'hand') await w.setMode('hand', { left: true });
  await w.lookAt([tx, 0, tz]);
  await e.step(1);
  const t0 = await now();
  out.pendingAtPlace = await pending();
  // Until nothing is loading, and then five seconds more; at most 600 s.
  let quiet = null;
  while ((await now()) - t0 < 600000) {
    await e.step(60, 4);
    const p = await pending();
    if (p.length) { quiet = null; continue; }
    if (quiet === null) quiet = await now();
    if ((await now()) - quiet >= 5000) break;
  }
  out.loadWaitS = Math.round((await now()) - t0) / 1000;
  out.pendingAtHold = await pending();
  r = await e.report();
  const st = await page.evaluate(() => { const s = window.__DTE__.state(); const m = s.mechanisms || {}; return { area: String(s.areaId), state: s.stateId, torchesLit: Array.isArray(m.galleryTorchesLit) ? m.galleryTorchesLit.filter(Boolean).length : null, x: s.walker.x, z: s.walker.z, yaw: s.walker.yaw }; });
  out.atHold = { ...st, rigYaw: r.rig && r.rig.yaw, walkerY: r.walker && r.walker.y, headYaw: w.head.yaw };
  await mark('view_start');
  const h0 = await now();
  while ((await now()) - h0 < holdS * 1000) await e.step(120, 4);
  await mark('view_end');
  out.heldS = Math.round((await now()) - h0) / 1000;
} catch (err) {
  failed = err; out.error = String((err && err.message) || err).split('\n')[0];
} finally {
  console.log(`VIEW | ${kind} | at [${ax}, ${az}] looking to [${tx}, ${tz}] | area ${out.atHold && out.atHold.area} | torches lit ${out.atHold && out.atHold.torchesLit} | load wait ${out.loadWaitS} s | held ${out.heldS} s${out.error ? ' | ERROR ' + out.error : ''}`);
  console.log('VIEW_JSON ' + JSON.stringify(out));
  await e.close();
}
process.exit(failed ? 1 : 0);
