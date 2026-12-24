#!/usr/bin/env node
// Job 494xa (measure only), ruling 538xi item 3: a short check that DTE_PAGE_QUERY reaches the page's address and the game.
// Opens the software headset session at the Dig Camp, draws for a few seconds, prints the address the page stands at.
// The light count the game's shading programs are written for is in the run's summary (links), read by light_count.py.
// Usage: [DTE_PAGE_QUERY=fixedLights=0] node tools/measure-494xa/run-with-probe.mjs <label> tools/measure-494xa/query-check.mjs
import { openEmulator } from '../lib/emulator.mjs';
const e = await openEmulator({ tier: 'rough' });
let failed = null;
try {
  const r = await e.enter();
  const t0 = Date.now();
  while (Date.now() - t0 < Number(process.env.DTE_CHECK_S || 20) * 1000) await e.step(30, 4);
  const s = await e.page.evaluate(() => window.location.search);
  console.log(`QUERY CHECK | presenting ${r.presenting} | address ${s}`);
} catch (err) { failed = err; console.log('QUERY CHECK | ERROR ' + String((err && err.message) || err).split('\n')[0]); } finally { await e.close(); }
process.exit(failed ? 1 : 0);
