#!/usr/bin/env node
/**
 * Blade Bridge: the quiet re-ask for the files of the fire bowls' flame picture and of the made dust mote
 * (Ruling 538mt), read from the built page in live play.
 *
 * The page is opened in live mode (rough, 640x360) with the flame picture and the mote's two files refused, as a
 * failed download. Once the bridge's section has loaded, the rows of the unit "bridge" that hold a flagged mesh
 * are read, each with the number flagged and, of those, the number drawn (the fires are out in this read; the
 * motes are drawn once a fire is lit). The rows of the shaft and the ledges are named too; they are not this
 * tool's and it does not judge them. Then the files are served again and the rows are read until neither the
 * motes nor the fire is flagged; the asks for each file and the time that took are printed. Nothing is saved
 * and no picture is opened.
 *
 *   node tools/bridge-quiet-reask.mjs
 */
import { launch } from './lib/browser.mjs';
import { serveDist, ensureBuiltAsync } from './lib/serve.mjs';
import { codeHash } from './lib/record.mjs';

const FILES = {
  'flame picture': /\/assets\/bridge_keyroom\/bridge_flame_plume\.webp/,
  'mote card': /\/assets\/bridge_keyroom\/bridge_dust_mote_card\.glb/,
  'mote map': /\/assets\/bridge_keyroom\/bridge_dust_mote\.png/,
};
let bad = 0;
const check = (label, ok, shown) => { console.log(`${ok ? 'ok  ' : 'FAIL'} | ${label} | ${shown}`); if (!ok) bad += 1; };

const code = codeHash();
await ensureBuiltAsync(code, { quiet: true });
const server = await serveDist({ ensureFresh: false, code });
const b = await launch({ width: 640, height: 360 });
let refusing = true;
const asks = Object.fromEntries(Object.keys(FILES).map((k) => [k, { refused: 0, served: 0 }]));
for (const [name, pattern] of Object.entries(FILES)) {
  await b.page.route(pattern, (route) => {
    if (refusing) { asks[name].refused += 1; void route.abort(); } else { asks[name].served += 1; void route.continue(); }
  });
}
const shown = () => Object.entries(asks).map(([k, v]) => `${k} ${v.refused} refused, ${v.served} served`).join('; ');
try {
  await b.page.goto(`${server.url}?mode=live&tier=rough&seed=7`);
  await b.page.evaluate(() => window.__DTE__.ready);
  const call = (name, ...aa) => b.page.evaluate(([n, x]) => window.__DTE__[n](...x), [name, aa]);
  const status = async () => Object.fromEntries((await call('deferredLoadStatus')).map((g) => [g.id, g]));
  // the loading a walk down to the bridge sets off, in its order
  const t = Date.now();
  for (;;) {
    for (const z of [40, 20, -20, -40, -52, -58]) await call('ensureDeferredForZ', z);
    const st = await status();
    if (st.bridge_keyroom?.ready === true) break;
    if (Date.now() - t > 240000) break;
    await b.page.waitForTimeout(500);
  }
  const st = await status();
  check('the bridge\'s section loaded with the three files refused', st.bridge_keyroom?.ready === true, `bridge_keyroom ready ${st.bridge_keyroom?.ready}, failed ${st.bridge_keyroom?.failed === true}`);
  const flagged = async () => (await call('meshInventory')).filter((r) => r.unit === 'bridge' && r.standInCount > 0);
  const name = (rows) => (rows.length === 0 ? 'none' : rows.map((r) => `${r.resolvedPartId ?? r.rawLabel} x${r.standInCount} (${r.visibleStandInCount} drawn)`).join(', '));
  const motes = (rows) => rows.some((r) => /dust.motes/.test(String(r.resolvedPartId ?? r.rawLabel)));
  const fire = (rows) => rows.some((r) => /braziers-and-fire-bowls|flame|fire_bowl/.test(String(r.resolvedPartId ?? r.rawLabel)));
  const f0 = await flagged();
  check('files refused: the motes and the fire are drawn by code, flagged', motes(f0) && fire(f0), `flagged rows of the bridge: ${name(f0)} | asks: ${shown()}`);
  const before = JSON.stringify(asks);
  await b.page.waitForTimeout(4000);
  const f1 = await flagged();
  check('4 s on, still refused', motes(f1) && fire(f1) && JSON.stringify(asks) !== before, `flagged rows of the bridge: ${name(f1)} | asks: ${shown()}`);
  refusing = false;
  const t0 = Date.now();
  let f2 = f1;
  while (Date.now() - t0 < 90000 && (motes(f2) || fire(f2))) { await b.page.waitForTimeout(500); f2 = await flagged(); }
  check('files served again', !motes(f2) && !fire(f2), `flagged rows of the bridge: ${name(f2)} after ${((Date.now() - t0) / 1000).toFixed(1)} s | asks: ${shown()}`);
  const settled = JSON.stringify(asks);
  await b.page.waitForTimeout(5000);
  check('5 s on, nothing more is asked', JSON.stringify(asks) === settled, `asks: ${shown()}`);
} finally {
  await b.browser.close();
  await server.close();
}
console.log(bad === 0 ? 'RESULT: every check holds' : `RESULT: ${bad} check(s) FAILED`);
process.exit(bad === 0 ? 0 : 1);
