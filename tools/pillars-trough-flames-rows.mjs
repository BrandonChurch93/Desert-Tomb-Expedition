#!/usr/bin/env node
/**
 * Ruling 538mj item 3: the flames of the hall's two oil troughs (`pillars_flames_core`, `pillars_flames_outer`,
 * row `ramp.braziers-and-fire-bowls` of the unit "pillars"), read from the built page.
 *
 * For each detail tier asked for (default: rough, preview, film; seed 7) it opens the built page in capture mode,
 * reads `meshInventory()` in the staged view `pillars.test` (troughs out) and in `vfx.pillars` (troughs lit, the
 * fire all the way round), and asks `standinsInView()` from that view and from three eyes in the hall.
 *
 * With `--refused` it opens one more page (rough) on which the flame picture is refused (a failed download) and
 * reads the same row with the troughs lit. That reading is printed and told apart; it does not turn the exit code.
 *
 * No picture is saved or opened.
 *
 * Exit 1 if, with the files served, a mesh of the row is drawn with the stand-in flag on, or the row is named by
 * `standinsInView()`.
 *
 *   node tools/pillars-trough-flames-rows.mjs [--tier rough,preview,film | --tier none] [--refused]
 */
import { args, openSession } from './lib/session.mjs';
import { launch } from './lib/browser.mjs';
import { serveDist, ensureBuiltAsync } from './lib/serve.mjs';
import { codeHash } from './lib/record.mjs';

const a = args();
const TIERS = String(a.tier || 'rough,preview,film').split(',').filter((t) => t && t !== 'none');
const ROW = 'ramp.braziers-and-fire-bowls';
const PLUME = /\/assets\/bridge_keyroom\/bridge_flame_plume\.webp/;
// floor of the hall y = -3.5 (world/layout.json area 4); troughs along x = -2.55 and x = +2.55
const EYES = {
  'near end, looking down the left trough': [[0, -1.85, -30], [-2.55, -3.2, -40]],
  'far end, looking back up the right trough': [[0, -1.85, -51], [2.55, -3.2, -40]],
  'mid hall, close on the left trough': [[-1.2, -1.85, -40], [-2.55, -3.3, -41]],
};
let bad = 0;

function printRow(label, all, judged) {
  const mine = all.filter((r) => r.unit === 'pillars' && r.resolvedPartId === ROW);
  if (mine.length === 0) console.log(`${label} | no row ${ROW} of the unit "pillars"`);
  for (const r of mine) {
    console.log(`${label} | ${r.rawLabel} | meshes ${r.meshCount} | drawn ${r.visibleCount} | flagged ${r.standInCount} | flagged and drawn ${r.visibleStandInCount} | row flag ${r.isStandIn}`);
    if (judged && r.visibleStandInCount > 0) bad += 1;
  }
}
async function inView(call, label, judged) {
  const v = await call('standinsInView');
  const mine = v.parts.filter((p) => p.unit === 'pillars');
  console.log(`${label} | flagged meshes of the unit "pillars" in view: ${mine.length === 0 ? 'none' : mine.map((p) => `${p.part} x${p.meshes}`).join(', ')}`);
  if (judged) bad += mine.filter((p) => p.part === ROW).length;
}
async function read(call, tier, judged) {
  // `pillars.test`: the hall from its own staged eye, troughs out. `vfx.pillars`: the same room with its fires lit.
  await call('still', 'pillars.test');
  let st = await call('state');
  console.log(`${tier} | pillars.test | troughs lit ${st?.mechanisms?.pillarsOilLit === true}, fire progress ${st?.mechanisms?.pillarsOilFireProgress}`);
  printRow(`${tier} | pillars.test, troughs out`, await call('meshInventory'), judged);
  await call('still', 'vfx.pillars');
  st = await call('state');
  const lit = st?.mechanisms?.pillarsOilLit === true && st?.mechanisms?.pillarsOilFireProgress === 1;
  console.log(`${tier} | vfx.pillars | troughs lit ${st?.mechanisms?.pillarsOilLit === true}, fire progress ${st?.mechanisms?.pillarsOilFireProgress}`);
  if (!lit) { console.log(`${tier} | the troughs did not read lit: the rows below are not the lit state`); bad += 1; }
  printRow(`${tier} | vfx.pillars, troughs lit`, await call('meshInventory'), judged);
  await inView(call, `${tier} | vfx.pillars, its own eye`, judged);
  for (const [name, [pos, look]] of Object.entries(EYES)) {
    await call('setCamera', pos, look, 60);
    await call('draw');
    await inView(call, `${tier} | vfx.pillars, ${name}`, judged);
  }
}

for (const tier of TIERS) {
  const s = await openSession({ mode: 'capture', tier, seed: 7, width: 640, height: 360, quiet: true });
  try {
    await read(s.call, tier, true);
  } finally {
    await s.close();
  }
}

if (a.refused) {
  const code = codeHash();
  await ensureBuiltAsync(code, { quiet: true });
  const server = await serveDist({ ensureFresh: false, code });
  const b = await launch({ width: 640, height: 360 });
  let refused = 0;
  await b.page.route(PLUME, (route) => { refused += 1; route.abort(); });
  try {
    await b.page.goto(`${server.url}?mode=capture&tier=rough&seed=7`);
    await b.page.evaluate(() => window.__DTE__.ready);
    await b.page.evaluate(() => window.__DTE__.setFormat(640, 360));
    const call = (name, ...aa) => b.page.evaluate(([n, x]) => window.__DTE__[n](...x), [name, aa]);
    console.log(`picture refused | asks for the flame picture refused: ${refused}`);
    await read(call, 'picture refused, rough', false);
  } finally {
    await b.browser.close();
    await server.close();
  }
}

console.log(bad === 0 ? 'RESULT: no mesh of the row is drawn with the stand-in flag on, and the row is not named in view' : `RESULT: ${bad} finding(s): a mesh of the row is drawn with the stand-in flag on, or the row is named in view`);
process.exit(bad === 0 ? 0 : 1);
