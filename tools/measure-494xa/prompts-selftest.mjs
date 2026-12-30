#!/usr/bin/env node
// Job 494xa (measure only), Lead Order 325 (Dec 29): TOOL SELF-TEST ONLY, no figure of it is a result. The page is opened
// as the walk opens it, the software headset session is entered, the wearer stands still for DTE_SELFTEST_S seconds (15),
// and what the probe's promptsNow() and prompts() return is printed (DTE_PROMPTS=1), so the word reader of main325 is
// known to work before the one cloud call. Usage: DTE_PROMPTS=1 node tools/measure-494xa/run-with-probe.mjs <label> tools/measure-494xa/prompts-selftest.mjs
import { openEmulator } from '../lib/emulator.mjs';
const e = await openEmulator({ tier: 'rough' });
let failed = null;
try {
  await e.enter();
  await new Promise((ok) => setTimeout(ok, Number(process.env.DTE_SELFTEST_S || 15) * 1000));
  const now = await e.page.evaluate(() => (window.__P494__ && window.__P494__.promptsNow ? window.__P494__.promptsNow() : 'no promptsNow'));
  const all = await e.page.evaluate(() => (window.__P494__ ? window.__P494__.prompts() : null));
  console.log('PROMPTS SELFTEST | now ' + JSON.stringify(now));
  console.log('PROMPTS SELFTEST | all ' + JSON.stringify(all).slice(0, 1500));
} catch (err) { failed = err; console.log('PROMPTS SELFTEST | ERROR ' + String((err && err.message) || err).split('\n')[0]); } finally { await e.close(); }
process.exit(failed ? 1 : 0);
