#!/usr/bin/env node
/**
 * Hall of Pillars: the quiet re-ask for a made part's files (Ruling 538mt), read from the built page in live play.
 *
 * The page is opened in live mode (rough, 640x360) with the flame picture and the mirror beam's two files refused,
 * as a failed download. Once the hall's section has loaded, the two rows are read: the parts are flagged (drawn by
 * code). Then the files are served again and the rows are read until the flags are off; the asks for each file
 * and the time that took are printed, and whether the page's notice of a failed picture is up. Nothing is saved
 * and no picture is opened.
 *
 *   node tools/pillars-quiet-reask.mjs
 */
import { launch } from './lib/browser.mjs';
import { serveDist, ensureBuiltAsync } from './lib/serve.mjs';
import { codeHash } from './lib/record.mjs';

const FILES = {
  'flame picture': /\/assets\/bridge_keyroom\/bridge_flame_plume\.webp/,
  'beam model': /\/assets\/pillars_treasury\/hall_mirror_beams\.glb/,
  'beam map': /\/assets\/pillars_treasury\/hall_mirror_beam_profile\.png/,
};
const ROWS = { flames: 'ramp.braziers-and-fire-bowls', beam: 'pillars.mirror-beams' };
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
  await call('ensureDeferredForZ', -40);
  await call('waitForDeferredLoads');
  const flagged = async () => {
    const all = (await call('meshInventory')).filter((r) => r.unit === 'pillars');
    const of = (id) => all.find((r) => r.resolvedPartId === id);
    return { flames: of(ROWS.flames)?.standInCount ?? null, beam: of(ROWS.beam)?.standInCount ?? null, hall: all.reduce((n, r) => n + (r.meshCount ?? 0), 0) };
  };
  // the page's own notice of a picture that failed to load (src/core/imageFetchRetry.ts): up while refused, gone once loaded
  const notice = () => b.page.evaluate(() => document.getElementById('dte-image-load-error')?.textContent ?? null);
  const f0 = await flagged();
  check('files refused, the hall\'s section loaded', f0.flames === 2 && f0.beam === 1, `flagged meshes: flames ${f0.flames}, beam ${f0.beam} (of ${f0.hall} meshes of the hall) | asks: ${shown()}`);
  // held refused a little longer: the re-asks go on and fail, and the parts stay drawn by code
  const before = JSON.stringify(asks);
  await b.page.waitForTimeout(4000);
  const f1 = await flagged();
  check('4 s on, still refused', f1.flames === 2 && f1.beam === 1 && JSON.stringify(asks) !== before, `flagged meshes: flames ${f1.flames}, beam ${f1.beam} | asks: ${shown()}`);
  const nRefused = await notice();
  refusing = false;
  const t0 = Date.now();
  let f2 = f1;
  while (Date.now() - t0 < 90000 && (f2.flames !== 0 || f2.beam !== 0)) { await b.page.waitForTimeout(500); f2 = await flagged(); }
  check('files served again', f2.flames === 0 && f2.beam === 0, `flagged meshes: flames ${f2.flames}, beam ${f2.beam} after ${((Date.now() - t0) / 1000).toFixed(1)} s | asks: ${shown()}`);
  const n1 = await notice();
  check('the page\'s notice of a failed picture', nRefused !== null && n1 === null, `while refused: ${nRefused === null ? 'none' : JSON.stringify(nRefused.slice(0, 90))}; once loaded: ${n1 === null ? 'none' : JSON.stringify(n1.slice(0, 90))}`);
  const settled = JSON.stringify(asks);
  await b.page.waitForTimeout(5000);
  check('5 s on, nothing more is asked', JSON.stringify(asks) === settled, `asks: ${shown()}`);
} finally {
  await b.browser.close();
  await server.close();
}
console.log(bad === 0 ? 'RESULT: every check holds' : `RESULT: ${bad} check(s) FAILED`);
process.exit(bad === 0 ? 0 : 1);
