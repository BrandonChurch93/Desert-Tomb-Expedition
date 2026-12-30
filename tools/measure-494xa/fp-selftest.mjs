#!/usr/bin/env node
// Job 494xa (measure only), Lead Order 324 (Dec 29): TOOL SELF-TEST ONLY, no figure of it is a result. The page is opened
// as the walk opens it, the software headset session is entered, the wearer stands still for DTE_SELFTEST_S seconds (20) and
// the page is closed, so run-with-probe.mjs reads its trace and writes the frame profiles of DTE_FP=1 in a short run.
// Usage: DTE_CAUSE=1 DTE_LT=1 DTE_FP=1 node tools/measure-494xa/run-with-probe.mjs <label> tools/measure-494xa/fp-selftest.mjs
import { openEmulator } from '../lib/emulator.mjs';
const e = await openEmulator({ tier: 'rough' });
let failed = null;
try { await e.enter(); await new Promise((ok) => setTimeout(ok, Number(process.env.DTE_SELFTEST_S || 20) * 1000)); console.log('FP SELFTEST | stood still, closing'); }
catch (err) { failed = err; console.log('FP SELFTEST | ERROR ' + String((err && err.message) || err).split('\n')[0]); } finally { await e.close(); }
process.exit(failed ? 1 : 0);
