#!/usr/bin/env node
// Job 494xa (measure only), Lead order file 99 (Dec 28, 10:22 PM): the page is loaded as the walk loads it (the same
// openEmulator of tools/lib/emulator.mjs, the same window, the same address) up to the Enter VR flag and NO further:
// no session is entered and no step is walked. The wait for the Enter VR button is the same call the drive's enter()
// makes first, so run-with-probe.mjs waits there for the page's ready flag (DTE_READY) and keeps the page clock at
// the flag (readyWait.pageMsAtReady) exactly as in a walk. After the flag, a few figures of the page are read.
// Usage: DTE_READY="window.__areasPrepared === true" DTE_FLAG_ONLY=1 node tools/measure-494xa/run-with-probe.mjs <label> tools/measure-494xa/flag-only.mjs
import { openEmulator } from '../lib/emulator.mjs';
const t0 = Date.now();
const e = await openEmulator({ tier: 'rough' });
const openMs = Date.now() - t0;
let failed = null;
try {
  await e.page.waitForSelector('#xr-enter', { timeout: 20000 });
  const at = await e.page.evaluate(() => {
    const n = performance.getEntriesByType('navigation')[0];
    const res = performance.getEntriesByType('resource');
    const named = (t) => performance.getEntriesByType(t).slice(0, 300).map((m) => [m.name, Math.round(m.startTime), Math.round(m.duration || 0)]);
    let prepared = null; try { prepared = window.__DTE__ ? JSON.parse(JSON.stringify(window.__DTE__.prepared ?? null)) : null; } catch (err) { prepared = 'UNREADABLE ' + err.message; }
    return {
      pageMs: Math.round(performance.now()), areasPrepared: String(window.__areasPrepared), prepared,
      nav: n ? { responseEnd: Math.round(n.responseEnd), domContentLoaded: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd) } : null,
      resourceEntries: res.length, lastResourceEndMs: res.length ? Math.round(Math.max(...res.map((r) => r.responseEnd))) : null,
      marks: named('mark'), measures: named('measure'),
      presenting: (() => { try { return !!window.__DTE__.sessionReport().presenting; } catch (err) { return 'UNREADABLE'; } })(),
    };
  });
  console.log('FLAG ONLY | ' + JSON.stringify({ openEmulatorMs: openMs, waitedInAllMs: Date.now() - t0, ...at }));
} catch (err) { failed = err; console.log('FLAG ONLY | ERROR ' + String((err && err.message) || err).split('\n')[0]); } finally { await e.close(); }
process.exit(failed ? 1 : 0);
