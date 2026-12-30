#!/usr/bin/env node
// Order 344 (CPU walk drive). Rewrites, for ONE run, the generated headset drive
// tools/emulator-full-playthrough-494tc-touch-walltorches.generated.mjs (made by tools/measure-494xa/make-torch-drive.mjs
// and then tools/measure-494xa/make-places-296.mjs main301, both from agent/gpu-headset-measure-494xa). Adds only:
//   1. Before the drive presses Enter VR: waits (up to DTE_READY_S s, default 300) for the page's own flag
//      window.__enterVrAllowed, and records the page clock (performance.now) when it became true: out.enterVr344.
//   2. At the end of the escape (canyon mouth or wherever the walk stopped): one still, still-296-end-344.png.
//   3. Before the result is written: the game's own sessionReport() is kept as out.sessionReport344.
// Every marker must be found exactly once, or this stops. Nothing in the game is patched; the walker is not placed.
// Usage: node tools/measure-494xa/make-torch-drive.mjs && node tools/measure-494xa/make-places-296.mjs main301 \
//        && node tools/walk-344/make-walk-344.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const F = join(dirname(fileURLToPath(import.meta.url)), '..', 'emulator-full-playthrough-494tc-touch-walltorches.generated.mjs');
let t = readFileSync(F, 'utf8');
const put = (find, add, before) => {
  const n = t.split(find).length - 1;
  if (n !== 1) throw new Error(`marker found ${n} times: ${find}`);
  t = t.replace(find, before ? add + find : find + add);
};
put('  await e.enter();\n', `  {
    const lim344 = Number(process.env.DTE_READY_S || 300) * 1000; const w0 = Date.now();
    let ok344 = false;
    while (Date.now() - w0 < lim344) {
      ok344 = await e.page.evaluate(() => window.__enterVrAllowed === true).catch(() => false);
      if (ok344) break;
      await sleep(250);
    }
    const pageMs = await e.page.evaluate(() => performance.now()).catch(() => null);
    out.enterVr344 = { allowed: ok344, pageMsAtSeen: pageMs, waitedS: f3((Date.now() - w0) / 1000), sinceDriveStartS: f3((Date.now() - wallStartMs) / 1000) };
    console.log('344 | Enter VR allowed=' + ok344 + ' page clock ' + (pageMs === null ? '?' : (pageMs / 1000).toFixed(1)) + ' s');
  }
`, true);
put('    out.completed = ok;\n', `    await still296('end-344');\n`, true);
put('  writeOut();\n  await Promise.race', `  try { out.sessionReport344 = await e.report(); } catch (x) { out.sessionReport344 = { error: String(x?.message ?? x).slice(0, 200) }; }
`, true);
writeFileSync(F, t);
console.log('344 | Order 344 additions written into ' + F);
