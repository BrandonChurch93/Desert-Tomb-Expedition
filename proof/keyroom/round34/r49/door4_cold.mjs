#!/usr/bin/env node
// Ruling 538pb item 1 (d), under 538py: the door 4 wait on a cold link. After Entry Ramp's draft (door4_cold.mjs),
// which stuck at its first request (its route handler and the link hold); this one holds the link as
// tools/first-download.mjs does: cache off, <mbit> Mbit/s both ways, 20 ms latency, set before the page is opened.
// Nothing is driven: the page's own walk-order loading runs in live mode. Read: when the loading screen leaves and
// when each section is asked for and ready; door 4 can open once every section it requires is ready.
// Measure only; no picture is saved or opened.   node out/work/keyroom_r49/door4_cold.mjs <mbit> <label>
import { writeFileSync } from 'node:fs';
import { launch } from '../../../tools/lib/browser.mjs';
import { serveDist } from '../../../tools/lib/serve.mjs';

const mbit = Number(process.argv[2]);
const label = process.argv[3] ?? 'run';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const server = await serveDist();
console.log(`dist/ code ${server.code}${server.rebuilt ? ' (rebuilt)' : ''}`);
const b = await launch({ width: 320, height: 180 });
const page = b.page;
page.setDefaultNavigationTimeout(900000); page.setDefaultTimeout(900000);
const cdp = await b.context.newCDPSession(page);
await cdp.send('Network.enable');
await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
await cdp.send('Network.emulateNetworkConditions', { offline: false, downloadThroughput: (mbit * 1e6) / 8, uploadThroughput: (mbit * 1e6) / 8, latency: 20 });
let bytes = 0, asked = 0, come = 0, failed = 0;
cdp.on('Network.requestWillBeSent', () => { asked++; });
cdp.on('Network.loadingFinished', (e) => { come++; bytes += e.encodedDataLength || 0; });
cdp.on('Network.loadingFailed', () => { failed++; });
const t0 = Date.now();
const out = { mbit, label, head: process.env.K7_HEAD ?? null, distCode: server.code };
try {
  await page.goto(`${server.url}?mode=live&tier=rough`, { waitUntil: 'domcontentloaded' });
  const seen = {}; let loadingGone = null; let lastLine = 0; let res = null;
  for (;;) {
    // In the page's own clock: seconds since the page was opened.
    const r = await page.evaluate(() => ({ s: performance.now() / 1000, loading: !!document.getElementById('loading'), st: window.__DTE__ && window.__DTE__.deferredLoadStatus ? window.__DTE__.deferredLoadStatus() : null }));
    if (loadingGone === null && !r.loading && r.st) { loadingGone = r.s; out.firstDownloadMB = Math.round(bytes / 1e4) / 100; }
    for (const g of r.st ?? []) {
      if (g.triggered && !seen[g.id]) seen[g.id] = { asked: r.s, ready: null };
      if (g.ready && seen[g.id] && seen[g.id].ready === null) seen[g.id].ready = r.s;
    }
    if (Date.now() - lastLine > 15000) { lastLine = Date.now(); console.log(`  ${Math.round((Date.now() - t0) / 1000)} s: asked ${asked}, come ${come}, failed ${failed}, ${(bytes / 1e6).toFixed(1)} MB, loading screen ${r.loading ? 'up' : 'gone'}, ready ${(r.st ?? []).filter((g) => g.ready).map((g) => g.id).join(' ')}`); }
    if (r.st && r.st.length > 0 && r.st.every((g) => g.ready)) { res = { loadingGone, seen }; break; }
    if (r.s > 900) { res = { loadingGone, seen }; out.timedOut = true; break; }
    await sleep(100);
  }
  out.loadingGoneS = res.loadingGone; out.groups = res.seen; out.totalMB = Math.round(bytes / 1e4) / 100; out.requests = { asked, come, failed };
  const rd = (id) => res.seen[id]?.ready ?? null;
  const since = (t) => (t === null || t === undefined ? null : Math.round((t - res.loadingGone) * 10) / 10);
  const max = (ids) => (ids.some((id) => rd(id) === null) ? null : Math.max(...ids.map(rd)));
  out.door4OldRuleS = since(max(['gallery_hall', 'gallery_kings_near', 'gallery_kings_far']));
  out.door4WithScorpionS = since(max(['gallery_hall', 'gallery_kings_near', 'gallery_kings_far', 'gallery_scorpion']));
  out.door3S = since(max(['bridge_keyroom']));
  out.door5S = since(max(['gallery_scorpion', 'burial']));
  console.log(`${label} ${mbit} Mbit/s cold | loading screen gone at ${res.loadingGone?.toFixed(1)} s (${out.firstDownloadMB} MB by then) | after that: door 3 at ${out.door3S} s; door 4 can open at ${out.door4OldRuleS} s by (hall, near kings, far kings), ${out.door4WithScorpionS} s with the scorpion too; door 5 at ${out.door5S} s | all ${out.totalMB} MB${out.timedOut ? ' | TIMED OUT at 900 s' : ''}`);
  console.log(`${label} ${mbit} Mbit/s cold | asked/ready after the loading screen left (s): ${Object.entries(res.seen).map(([id, v]) => `${id} ${since(v.asked)}/${since(v.ready)}`).join(', ')}`);
  out.consoleErrors = b.consoleLines.filter((l) => l.startsWith('[error]') || l.startsWith('[pageerror]')).length;
  console.log(`console errors ${out.consoleErrors}`);
} catch (err) {
  out.error = String(err?.message ?? err).slice(0, 300);
  console.log(`${label} ${mbit} | ERROR ${out.error}`);
} finally {
  writeFileSync(new URL(`./door4-cold-${label}-${mbit}.json`, import.meta.url), JSON.stringify(out, null, 1));
  await Promise.race([b.browser.close(), sleep(15000)]);
  await server.close?.();
}
process.exit(0);
