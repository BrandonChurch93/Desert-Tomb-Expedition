#!/usr/bin/env node
// Job 494xa (measure only): runs one of the repository's own, unchanged drive scripts with
//   (1) the drawing path of this machine (DTE_DRAW = software | gl-egl | vulkan), by setting the flag list
//       that tools/lib/browser.mjs exports (the file itself is not edited),
//   (2) the page size of the run (DTE_SIZE = WxH; default 320x180, the size the repository's emulator runs use),
//   (3) the frame probe of ./probe.mjs put into the page before its own code,
//   (4) optionally a throttled link with the cache off (DTE_LINK_MBPS, DTE_LINK_LATENCY_MS), set before the first request.
// Usage: node tools/measure-494xa/run-with-probe.mjs <label> <tool.mjs> [tool args...]
// Writes out/work/494xa/<label>/{frames.ndjson, summary.json, tool.log}. Draws nothing on any picture.
import { mkdirSync, writeFileSync, appendFileSync, readFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { CHROMIUM_FLAGS } from '../lib/browser.mjs';
import { RUN_SIZE } from '../lib/emulator.mjs';
import { DRAW_FLAGS, glProbe } from './launch.mjs';
import { PROBE_SCRIPT, summarise, causeTable, splitTable } from './probe.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const [label, tool, ...toolArgs] = process.argv.slice(2);
if (!label || !tool) { console.error('Usage: run-with-probe.mjs <label> <tool.mjs> [args]'); process.exit(2); }
const OUT = join(process.env.DTE_OUT || join(ROOT, 'out', 'work', '494xa'), label);
mkdirSync(OUT, { recursive: true });
const draw = process.env.DTE_DRAW || 'software';
const [sw, sh] = (process.env.DTE_SIZE || `${RUN_SIZE.width}x${RUN_SIZE.height}`).split('x').map(Number);
const mbps = Number(process.env.DTE_LINK_MBPS || 0);
const latency = Number(process.env.DTE_LINK_LATENCY_MS || 20);

// (1) the flags, in place: the repository's launch() reads this same list.
// DTE_HEAP=1 (Lead order file 74): the page's own heap figure (performance.memory) is exact and fresh, not rounded and held for minutes.
CHROMIUM_FLAGS.splice(0, CHROMIUM_FLAGS.length, ...DRAW_FLAGS[draw], ...(process.env.DTE_UNCAPPED ? ['--disable-frame-rate-limit'] : []), ...(process.env.DTE_HEAP === '1' ? ['--enable-precise-memory-info'] : []));
// (2) the size the repository's emulator runs open at.
RUN_SIZE.width = sw; RUN_SIZE.height = sh;

const meta = { job: '494xa', label, tool, toolArgs, draw, flags: [...CHROMIUM_FLAGS], size: { width: sw, height: sh }, link: mbps ? { mbps, latencyMs: latency, cache: 'off' } : { throttled: false, cache: 'no-store from the local server' }, startedIso: new Date().toISOString() };
const framesPath = join(OUT, 'frames.ndjson');
writeFileSync(framesPath, '');
let page = null; let samples = []; let marks = []; let rowsAll = []; let pulling = false; let closed = false;
// A cause run (DTE_CAUSE=1) also counts GPU objects and draw calls in the probe and records the browser's own trace of
// garbage collection and script compile (categories v8 only). It is slower than a plain run: its frame times are not rows.
const CAUSE = !!process.env.DTE_CAUSE; const linkAll = []; let inv = []; let trace = null; let tracing = false; meta.causeRun = CAUSE;
// A split run (DTE_SPLIT=query or finish) also asks the GPU for its own time per frame (see probe.mjs).
const SPLIT = process.env.DTE_SPLIT || ''; let gpuAll = []; meta.splitRun = SPLIT || null;
// DTE_NO_FRAME_CLEAR=1: the emulator's own clear at the start of every headset frame is turned off (its documented
// switch XRDevice.frameClearEnabled). That clear reads three values back from the GPU side and so waits for it;
// a real headset browser has no such step. The game is not touched. Only for the job 5 split, never for rows.
const NOCLEAR = process.env.DTE_NO_FRAME_CLEAR === '1'; meta.emulatorFrameClear = !NOCLEAR;
// DTE_SCENE_HOOK=1 (ruling 538xg item 5; off in every other run): the page gets the listener that the three.js library
// itself reports its scenes and its renderer to (its own developer-tools event "observe"), so that a measuring tool
// can read the scene by code (sweep-view.mjs). Listening only; no file of the game is touched.
const HOOK = process.env.DTE_SCENE_HOOK === '1'; meta.sceneHook = HOOK;
// DTE_PAGE_QUERY=<k=v[&k=v]> (ruling 538xi item 3: the second state of a build, e.g. fixedLights=0): added to the
// address the tool opens the page at. The tool itself and the game are not touched; the address the page ended at is
// written to the summary (pageSearch), so that each result says which state it measured.
const PAGE_QUERY = process.env.DTE_PAGE_QUERY || ''; meta.pageQuery = PAGE_QUERY || null;
const SCENE_HOOK = "(() => { const T = new EventTarget(); const S = window.__P494_SCENE__ = { scenes: [], renderers: [] }; T.addEventListener('observe', (ev) => { const d = ev.detail; if (d && d.isScene) S.scenes.push(d); else if (d && d.isWebGLRenderer) S.renderers.push(d); }); window.__THREE_DEVTOOLS__ = T; })();\n";
const SIZE_READ = "(() => ({ innerWidth: window.innerWidth, innerHeight: window.innerHeight, devicePixelRatio: window.devicePixelRatio, canvases: [...document.querySelectorAll('canvas')].map((c) => ({ width: c.width, height: c.height, clientWidth: c.clientWidth, clientHeight: c.clientHeight })) }))()";
const pull = async () => {
  if (!page || pulling || closed) return;
  pulling = true;
  try {
    const d = await page.evaluate(() => window.__P494__ ? window.__P494__.take() : null);
    if (!meta.gl && await page.evaluate(() => !!(window.__DTE__ && window.__DTE__.info))) {
      try { meta.engineGl = (await page.evaluate(() => window.__DTE__.info())).gl; meta.gl = await glProbe(page); } catch { /* next pull */ }
    }
    if (!meta.pageSizeStart) { try { meta.pageSizeStart = await page.evaluate(SIZE_READ); } catch { /* next pull */ } }
    if (d) {
      samples = d.samples; marks = d.marks; inv = d.inv || []; if (d.gpu && d.gpu.length) gpuAll.push(...d.gpu); if (d.split) meta.splitInfo = d.split; if (d.gcq) meta.gcq = d.gcq; if (d.origin) meta.pageTimeOrigin = d.origin; if (d.links && d.links.length) linkAll.push(...d.links); if (d.calls) meta.calls = d.calls; if (d.draws) meta.draws = d.draws;
      if (d.rows.length) { appendFileSync(framesPath, d.rows.map((r) => JSON.stringify(r)).join('\n') + '\n'); for (const r of d.rows) rowsAll.push(r); }
    }
  } catch { /* the page is busy or gone: the next pull has it */ }
  pulling = false;
};
const writeSummary = (final) => {
  const s = {
    ...meta, final, endedIso: new Date().toISOString(), wallS: Math.round((Date.now() - Date.parse(meta.startedIso)) / 100) / 10,
    presenting: summarise(rowsAll, samples, { onlyPresenting: true }),
    notPresenting: summarise(rowsAll, samples, { onlyPresenting: false }),
    samples, marks,
    // A held view (seeded-view.mjs): the same split, only for the frames between the marks view_start and view_end.
    ...(SPLIT && marks.some((m) => m.label === 'view_start') ? { view: (() => { const t0 = marks.find((m) => m.label === 'view_start').t; const e1 = marks.find((m) => m.label === 'view_end'); const t1 = e1 ? e1.t : Infinity; return splitTable(rowsAll.filter((r) => r[0] >= t0 && r[0] <= t1), samples, gpuAll, { onlyPresenting: true }); })() } : {}),
    // Holds of a drive (make-torch-drive.mjs, DTE_DRIVE_HOLDS): the same split per hold, between the marks hold_start:<name> and hold_end:<name>.
    ...(SPLIT && marks.some((x) => String(x.label).startsWith('hold_start:')) ? { holds: Object.fromEntries(marks.filter((x) => String(x.label).startsWith('hold_start:')).map((x) => { const n = String(x.label).slice(11); const e1 = marks.find((y) => y.label === 'hold_end:' + n); const t1 = e1 ? e1.t : Infinity; return [n, splitTable(rowsAll.filter((r) => r[0] >= x.t && r[0] <= t1), samples, gpuAll, { onlyPresenting: true })]; })) } : {}),
    ...(SPLIT ? { split: { presenting: splitTable(rowsAll, samples, gpuAll, { onlyPresenting: true }), notPresenting: splitTable(rowsAll, samples, gpuAll, { onlyPresenting: false }) }, gpuAnswers: gpuAll.length } : {}),
    ...(CAUSE ? { linkList: linkAll, causeTable: causeTable(rowsAll, samples, inv, trace), traceEvents: trace ? trace.length : null, traceError: meta.traceError || null, meshReadCostMs: inv.length ? inv.map((v) => v[2]).sort((x, y) => x - y)[Math.floor(inv.length / 2)] : null, meshReads: inv.length } : {}),
  };
  writeFileSync(join(OUT, 'summary.json'), JSON.stringify(s));
  return s;
};

// (3) and (4): every page of the launched browser gets the probe (and the link) before its first request.
const launch0 = chromium.launch.bind(chromium);
chromium.launch = async (opts) => {
  const browser = await launch0(opts);
  meta.browserVersion = browser.version();
  const newContext0 = browser.newContext.bind(browser);
  browser.newContext = async (o) => {
    const context = await newContext0(o);
    const newPage0 = context.newPage.bind(context);
    context.newPage = async () => {
      const p = await newPage0();
      if (PAGE_QUERY) { const goto0 = p.goto.bind(p); p.goto = (url, o) => goto0(String(url) + (String(url).includes('?') ? '&' : '?') + PAGE_QUERY, o); }
      await p.addInitScript({ content: (HOOK ? SCENE_HOOK : '') + (CAUSE ? 'window.__P494_CAUSE__ = true;\n' : '') + (SPLIT ? `window.__P494_SPLIT__ = ${JSON.stringify(SPLIT)};\n` : '') + (NOCLEAR ? "(() => { const t = setInterval(() => { if (window.__EMU__) { window.__EMU__.frameClearEnabled = false; window.__P494_NOCLEAR_SET__ = true; clearInterval(t); } }, 5); })();\n" : '') + PROBE_SCRIPT });
      if (CAUSE && !tracing) { try { await browser.startTracing(p, { categories: ['-*', 'v8', 'disabled-by-default-v8.gc', 'disabled-by-default-v8.compile', 'blink.user_timing'] }); tracing = true; } catch (e) { meta.traceError = String(e.message || e).slice(0, 200); } }
      const cdp = await context.newCDPSession(p);
      await cdp.send('Network.enable');
      await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
      // What the page fetched, by folder of the site, with the time each folder's last file was complete (listening only).
      const urls = new Map(); const t0net = Date.now(); meta.net = { totalBytes: 0, files: 0, byFolder: {} };
      cdp.on('Network.requestWillBeSent', (ev) => urls.set(ev.requestId, ev.request.url));
      cdp.on('Network.loadingFinished', (ev) => {
        const u = urls.get(ev.requestId) || ''; let folder = 'other';
        try { const parts = new URL(u).pathname.split('/').filter(Boolean); folder = parts.length > 2 ? parts.slice(0, 2).join('/') : (parts[0] || 'index'); } catch { /* keep other */ }
        const f = (meta.net.byFolder[folder] ||= { bytes: 0, files: 0, firstDoneS: null, lastDoneS: null });
        const at = Math.round((Date.now() - t0net) / 100) / 10;
        f.bytes += ev.encodedDataLength; f.files++; if (f.firstDoneS === null) f.firstDoneS = at; f.lastDoneS = at;
        meta.net.totalBytes += ev.encodedDataLength; meta.net.files++; meta.net.lastDoneS = at;
      });
      if (mbps) p.setDefaultNavigationTimeout(0); // a slow link may need longer than the 30 s default to open the page
      if (mbps) await cdp.send('Network.emulateNetworkConditions', { offline: false, latency, downloadThroughput: (mbps * 1e6) / 8, uploadThroughput: (mbps * 1e6) / 8 });
      page = p;
      return p;
    };
    return context;
  };
  const close0 = browser.close.bind(browser);
  browser.close = async () => {
    await pull();
    if (!meta.gl) { try { meta.engineGl = (await page.evaluate(() => window.__DTE__.info())).gl; meta.gl = await glProbe(page); } catch (e) { meta.glError = String(e.message || e).slice(0, 200); } }
    try { meta.pageSearch = await page.evaluate(() => window.location.search); } catch (e) { meta.pageSearch = 'UNREADABLE'; }
    // Lead order of Dec 28 1:22 PM (orders file 60): the window size is read back from the page, not taken from the setting; one still at the end.
    try { meta.pageSizeEnd = await page.evaluate(SIZE_READ); } catch (e) { meta.pageSizeError = String(e.message || e).slice(0, 200); }
    try { await page.screenshot({ path: join(OUT, 'end-1.png'), timeout: 15000 }); meta.endStill = 'end-1.png'; } catch (e) { meta.endStillError = String(e.message || e).slice(0, 200); }
    if (CAUSE) { try { meta.progUse = await page.evaluate(() => window.__P494__.uses()); } catch (e) { meta.progUseError = String(e.message || e).slice(0, 200); } }
    try { meta.harnessCost = await page.evaluate(() => window.__P494__.harnessCost()); } catch (e) { meta.harnessCostError = String(e.message || e).slice(0, 200); }
    if (tracing) { try { const buf = await browser.stopTracing(); const j = JSON.parse(buf.toString('utf8')); trace = Array.isArray(j) ? j : (j.traceEvents || []); } catch (e) { meta.traceError = String(e.message || e).slice(0, 200); } }
    closed = true;
    const s = writeSummary(true);
    console.log(`494XA | ${label} | draw ${draw} | renderer ${meta.gl?.unmaskedRenderer} | presenting frames ${s.presenting.all.frames} median ${s.presenting.all.medianMs} p95 ${s.presenting.all.p95Ms} worst ${s.presenting.all.worstMs} | wall ${s.wallS} s`);
    return close0();
  };
  return browser;
};
const timer = setInterval(async () => { await pull(); if (!closed) writeSummary(false); }, Number(process.env.DTE_PULL_MS || 5000));
timer.unref();

process.argv = [process.argv[0], resolve(ROOT, tool), ...toolArgs];
await import(pathToFileURL(resolve(ROOT, tool)).href);
