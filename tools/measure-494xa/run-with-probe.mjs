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
import { AsyncLocalStorage } from 'node:async_hooks';
import { PROBE_SCRIPT, summarise, causeTable, splitTable, longTaskProfiles, eachTraceEvent } from './probe.mjs';
import { frameProfiles, fpReader, fpCallScript, traceFeeder } from './fp324.mjs';
import { createGunzip } from 'node:zlib';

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
// DTE_LT=1 with DTE_CAUSE=1 (Lead order file 76): the trace also holds JS CPU samples and the browser's timeline events, and
// is kept around every long task of the page of 0.4 s or more (probe.mjs longTaskProfiles). Every page call of the drive
// script (and, marked 'probe.', of this wrapper) is logged with the job machine's clock at its start and its end, so
// that a task can be set against the call before it. The page's clock is tied to this one at every probe read (clock).
const LT = CAUSE && process.env.DTE_LT === '1'; meta.longTaskRun = LT; const pageCalls = []; const clock = []; const own = new AsyncLocalStorage(); let prof = [];
const nodeEpoch = () => performance.timeOrigin + performance.now();
// DTE_FP=1 with DTE_CAUSE=1 and DTE_LT=1 (Lead Order 324, Dec 29): a frame-profile run. The trace also holds the events of the
// GPU process (categories gpu and gpu.angle; DTE_FP_CATS=<a+b> adds more), every complete event of 0.2 ms or more of every
// thread is kept, and each presenting frame over DTE_FP_MIN_MS (100) gets its cause profile (fp324.mjs frameProfiles). The
// page gets the named pass-through functions of fp324.mjs before the probe, and the probe then counts uploads per frame.
const FP = LT && process.env.DTE_FP === '1'; meta.frameProfileRun = FP; const FP_CATS = ['v8', 'gpu', 'gpu.angle', ...(process.env.DTE_FP_CATS || '').split('+').filter(Boolean)]; if (FP) meta.fpCategories = FP_CATS;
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
// DTE_PROMPTS=1 (Lead order file 91, Dec 28 8:37 PM): the floating world messages that stand in the scene while the headset
// session presents are noted with their text (probe.mjs, readPrompts). It needs the scene hook, so that is put in too.
const PROMPTS = process.env.DTE_PROMPTS === '1'; meta.promptRun = PROMPTS;
// DTE_STILLWANT=camp+gallery+burial (Lead order file 92, Dec 28 9:01 PM): one unmarked still of the page (the window's own
// size) at each wanted moment of the headset session; the probe says when (probe.mjs, wantStill). Each still is listed
// in stillsWanted with the page clock at the call and the ms it took, so a long frame beside it can be told apart.
const STILLWANT = (process.env.DTE_STILLWANT || '').split(/[;+]/).filter(Boolean); if (STILLWANT.length) meta.stillsWanted = [];
// Lead order file 77 (Dec 28, 5:11 PM): when the address carries sessionReport=1, the game's own "Session report" (the
// link under the Enter VR card; off by default under webdriver) is read at the end: first as it stands with the session
// still on, then after the session is ended by the page's own button (as tools/lib/emulator.mjs exit() does), then
// opened by a press on the link. All of it happens after the last frame read of the walk, so no frame figure of the
// run comes from it. Two stills of the opened report: one at the run's own window size, one at a larger window.
// DTE_READY=<expression of the page> (Lead order file 78: a head with the loader fix says by a page flag when everything is
// downloaded and built): the drive's own wait for the Enter VR button (#xr-enter) first waits, up to DTE_READY_S seconds
// (300), until the expression is true, so that the session is entered only then, as a player would. The drive is not
// touched. Kept: how long the page took to say ready, and the flag's value when the button was pressed.
const READY = process.env.DTE_READY || ''; meta.readyExpr = READY || null;
const SREP = /(^|&)sessionReport=1(&|$)/.test(PAGE_QUERY); meta.sessionReportRead = SREP; let ending = false;
// DTE_FLAG_ONLY=1 (Lead order file 99): the run ends at the Enter VR flag (flag-only.mjs), no session is entered; the
// Session report read at the end is then left out, because its first step presses the Enter VR button.
const FLAG_ONLY = process.env.DTE_FLAG_ONLY === '1'; meta.flagOnly = FLAG_ONLY;
// Lead order file 79 (Dec 28, 5:30 PM): the Enter VR button can be inactive while the page prepares (it becomes active when
// prepare ends, or after 90 s as "Enter VR (still preparing)"). The drive's own wait for the button (#xr-enter) then also
// waits, up to DTE_ENTER_WAIT_S seconds (100 in a Session report or ready-flag run, else off), until the button is
// there and not disabled. Kept in enterWait: the seconds waited, the page's clock then, the button's and the card's
// text, the prepare line, and what the page's prepared flags said when the button was pressed. The drive is not touched.
const ENTER_WAIT = Number(process.env.DTE_ENTER_WAIT_S ?? ((SREP || READY) ? 100 : 0)); meta.enterWaitLimitS = ENTER_WAIT || null;
const CARD_OBS333 = "(() => { if (window.__card333) return; const L = window.__card333 = []; const g = (i) => document.getElementById(i); const rd = () => { try { const ps = g('xr-prepare-status'), b = g('xr-enter'); const t = ps ? ps.textContent : null; const al = window.__enterVrAllowed === true; const dis = b ? !!b.disabled : null; const last = L[L.length - 1]; if ((!last || last[1] !== t || last[2] !== al || last[3] !== dis) && L.length < 400) L.push([Math.round(performance.now()), t, al, dis]); } catch (e) { /* listening only */ } }; rd(); const mo = new MutationObserver(rd); const ps0 = g('xr-prepare-status'), b0 = g('xr-enter'), n0 = g('xr-needs'); if (ps0) mo.observe(ps0, { childList: true, characterData: true, subtree: true }); else if (n0) mo.observe(n0, { childList: true, characterData: true, subtree: true }); if (b0) mo.observe(b0, { attributes: true, childList: true, characterData: true, subtree: true }); window.__card333stop = () => { try { rd(); mo.disconnect(); } catch (e) { /* listening only */ } }; })()";
const ENTER_READ = "(() => { const g = (i) => document.getElementById(i); const b = g('xr-enter'), n = g('xr-needs'), ps = g('xr-prepare-status'); let d = null; try { d = window.__DTE__ ? window.__DTE__.prepared : undefined; } catch (e) { d = 'ERROR'; } return { pageMs: Math.round(performance.now()), button: b ? b.textContent : null, disabled: b ? !!b.disabled : null, prepareLine: ps ? ps.textContent : null, card: n ? n.textContent.slice(0, 400) : null, areasPrepared: String(window.__areasPrepared), dtePrepared: String(d) }; })()";
const SREP_READ = "(() => { const g = (i) => document.getElementById(i); const l = g('xr-session-report-link'), pn = g('xr-session-report-panel'), b = g('xr-session-report-body'); let stored = null; try { stored = localStorage.getItem('dte.xrSessionReport.v1'); } catch (e) { stored = 'UNREADABLE ' + e.message; } const rect = (el) => { if (!el) return null; const q = el.getBoundingClientRect(); return [Math.round(q.left), Math.round(q.top), Math.round(q.width), Math.round(q.height)]; }; let presenting = null; try { presenting = !!window.__DTE__.sessionReport().presenting; } catch (e) { presenting = 'UNREADABLE'; } return { link: !!l, linkShown: !!l && getComputedStyle(l).display !== 'none', linkText: l ? l.textContent : null, linkRect: rect(l), panel: !!pn, panelShown: !!pn && getComputedStyle(pn).display !== 'none', panelRect: rect(pn), body: b ? b.textContent : null, stored, presenting, enterText: g('xr-enter') ? g('xr-enter').textContent : null, needsRect: rect(g('xr-needs')), search: location.search, webdriver: navigator.webdriver, inner: [window.innerWidth, window.innerHeight] }; })()";
const sessionReportRead = async (p) => {
  const r = {}; const errs = []; const onErr = (e) => errs.push(String((e && e.message) || e).slice(0, 200)); p.on('pageerror', onErr);
  const msg = (e) => String((e && e.message) || e).split('\n')[0].slice(0, 200); const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
  try {
    r.inSession = await p.evaluate(SREP_READ);
    const t0 = Date.now();
    try { await p.evaluate(() => document.getElementById('xr-enter').click()); await p.waitForFunction(() => !window.__DTE__.sessionReport().presenting, null, { timeout: 30000 }); r.sessionEnded = true; } catch (e) { r.sessionEnded = false; r.endError = msg(e); }
    r.endMs = Date.now() - t0; await wait(500);
    r.afterEnd = await p.evaluate(SREP_READ);
    try { await p.click('#xr-session-report-link', { timeout: 5000 }); r.openedBy = 'pointer press on the link'; } catch (e) {
      r.pressError = msg(e);
      try { await p.evaluate(() => document.getElementById('xr-session-report-link').click()); r.openedBy = 'click sent through the document'; } catch (e2) { r.openError = msg(e2); }
    }
    await wait(300);
    r.opened = await p.evaluate(SREP_READ);
    try { await p.screenshot({ path: join(OUT, 'sr-small.png'), timeout: 15000 }); r.stillSmall = 'sr-small.png'; } catch (e) { r.stillSmallError = msg(e); }
    try {
      await p.setViewportSize({ width: 1000, height: 640 }); await wait(700);
      await p.evaluate(() => { const c = document.getElementById('xr-session-report-close'); if (c) c.click(); const l = document.getElementById('xr-session-report-link'); if (l) l.click(); }); await wait(300);
      r.openedLarge = await p.evaluate(SREP_READ);
      await p.screenshot({ path: join(OUT, 'sr-large.png'), timeout: 15000 }); r.stillLarge = 'sr-large.png';
    } catch (e) { r.stillLargeError = msg(e); }
  } catch (e) { r.error = msg(e); }
  p.off('pageerror', onErr); r.pageErrors = errs;
  return r;
};
const SCENE_HOOK = "(() => { const T = new EventTarget(); const S = window.__P494_SCENE__ = { scenes: [], renderers: [] }; T.addEventListener('observe', (ev) => { const d = ev.detail; if (d && d.isScene) S.scenes.push(d); else if (d && d.isWebGLRenderer) S.renderers.push(d); }); window.__THREE_DEVTOOLS__ = T; })();\n";
const SIZE_READ = "(() => ({ innerWidth: window.innerWidth, innerHeight: window.innerHeight, devicePixelRatio: window.devicePixelRatio, canvases: [...document.querySelectorAll('canvas')].map((c) => ({ width: c.width, height: c.height, clientWidth: c.clientWidth, clientHeight: c.clientHeight })) }))()";
// DTE_STILLS=<area>+<area> (Lead order file 83): one unmarked still of the page as it stands (the window's own size), taken
// at the second pull that finds the headset session in that area, for a drive that takes no stills itself.
const STILLS = (process.env.DTE_STILLS || '').split(/[;+]/).filter(Boolean); const stillSeen = {}; if (STILLS.length) meta.stills = [];
const pull = () => own.run('probe', pull1);
const pull1 = async () => {
  if (!page || pulling || closed || ending) return;
  pulling = true;
  try {
    const n0 = nodeEpoch(); const d = await page.evaluate(() => window.__P494__ ? window.__P494__.take() : null); const n1 = nodeEpoch();
    if (LT && d && d.origin && clock.length < 5000) clock.push([Math.round(n0 * 10) / 10, Math.round((d.origin + d.now) * 10) / 10, Math.round(n1 * 10) / 10]);
    if (!meta.gl && await page.evaluate(() => !!(window.__DTE__ && window.__DTE__.info))) {
      try { meta.engineGl = (await page.evaluate(() => window.__DTE__.info())).gl; meta.gl = await glProbe(page); } catch { /* next pull */ }
    }
    if (!meta.pageSizeStart) { try { meta.pageSizeStart = await page.evaluate(SIZE_READ); } catch { /* next pull */ } }
    if (d) {
      samples = d.samples; marks = d.marks; inv = d.inv || []; if (d.gpu && d.gpu.length) gpuAll.push(...d.gpu); if (d.split) meta.splitInfo = d.split; if (d.gcq) meta.gcq = d.gcq; if (d.origin) meta.pageTimeOrigin = d.origin; if (d.links && d.links.length) linkAll.push(...d.links); if (d.calls) meta.calls = d.calls; if (d.draws) meta.draws = d.draws;
      if (d.rows.length) { appendFileSync(framesPath, d.rows.map((r) => JSON.stringify(r)).join('\n') + '\n'); for (const r of d.rows) rowsAll.push(r); }
    }
    if (PROMPTS) { try { const pr = await page.evaluate(() => window.__P494__ ? window.__P494__.prompts() : null); if (pr) meta.prompts = pr; } catch { /* next pull */ } }
    if (STILLS.length && samples.length) {
      const q = samples[samples.length - 1]; const ar = String(q.a);
      if (q.p && STILLS.includes(ar) && stillSeen[ar] !== 'done') {
        stillSeen[ar] = (stillSeen[ar] || 0) + 1;
        if (stillSeen[ar] >= 2) {
          stillSeen[ar] = 'done'; const name = `still-area${ar}.png`; const t0 = Date.now();
          try { await page.screenshot({ path: join(OUT, name), timeout: 15000 }); meta.stills.push({ file: name, area: ar, state: q.s, tick: q.tick, tookMs: Date.now() - t0 }); } catch (e) { meta.stills.push({ area: ar, error: String(e.message || e).slice(0, 200) }); }
        }
      }
    }
  } catch { /* the page is busy or gone: the next pull has it */ }
  pulling = false;
};
// The trace of a frame-profile run is asked for straight from the browser (not through Playwright's startTracing), so that the
// trace store can be made large (DTE_FP_BUF_KB, 1,000,000 KB) and the text can come back packed and be read piece by piece.
// meta.fpDataLoss says whether the browser lost events because the store was full; meta.fpBufferUse is the fullest it was seen.
let fpCdp = null;
const fpStart = async (browser) => {
  fpCdp = await browser.newBrowserCDPSession(); meta.fpBufferUse = { reports: 0, maxPercentFull: 0, maxEvents: 0 };
  fpCdp.on('Tracing.bufferUsage', (u) => { const b = meta.fpBufferUse; b.reports++; if (u.percentFull > b.maxPercentFull) b.maxPercentFull = u.percentFull; if (u.eventCount > b.maxEvents) b.maxEvents = u.eventCount; });
  const cats = ['devtools.timeline', 'disabled-by-default-v8.cpu_profiler', 'blink.user_timing', ...FP_CATS];
  await fpCdp.send('Tracing.start', { transferMode: 'ReturnAsStream', streamFormat: 'json', streamCompression: 'gzip', bufferUsageReportingInterval: 2000, traceConfig: { recordMode: 'recordUntilFull', traceBufferSizeInKb: Number(process.env.DTE_FP_BUF_KB || 1000000), includedCategories: cats, excludedCategories: ['*'] } });
};
const fpStop = async () => {
  const tStop = Date.now(); const keep = []; const rd = fpReader(200); meta.fpTraceStats = rd.stats;
  const feed = traceFeeder((e) => { if (e.name === 'Profile' || e.name === 'ProfileChunk') prof.push(e); else { const k = rd.add(e); if (k) keep.push(k); } });
  const fin = await new Promise((ok, no) => { const t = setTimeout(() => no(new Error('no tracingComplete in 120 s')), 120000); fpCdp.once('Tracing.tracingComplete', (x) => { clearTimeout(t); ok(x); }); fpCdp.send('Tracing.end').catch(no); });
  meta.fpDataLoss = fin.dataLossOccurred; meta.traceEndMs = Date.now() - tStop;
  const gun = createGunzip(); gun.on('data', (c) => feed.push(c)); const ended = new Promise((ok, no) => { gun.on('end', ok); gun.on('error', no); });
  let packed = 0; const save = process.env.DTE_TRACE_SAVE; if (save) writeFileSync(save, '');
  for (;;) {
    const r = await fpCdp.send('IO.read', { handle: fin.stream, size: 4 << 20 }); const b = Buffer.from(r.data, r.base64Encoded ? 'base64' : 'utf8'); packed += b.length;
    if (save) appendFileSync(save, b);
    if (b.length && !gun.write(b)) await new Promise((ok) => gun.once('drain', ok));
    if (r.eof) break;
  }
  gun.end(); await ended; try { await fpCdp.send('IO.close', { handle: fin.stream }); } catch { /* the stream is already gone */ }
  meta.traceBytes = feed.stats.bytes; meta.tracePackedBytes = packed; meta.traceEventsAll = feed.stats.events; meta.traceBadEvents = feed.stats.bad; meta.traceListEnded = feed.stats.done; meta.traceStopMs = Date.now() - tStop;
  trace = keep; meta.traceKept = keep.length; meta.profEvents = prof.length;
};
const fpTable = () => { if (!trace) return { error: meta.traceError || 'no trace read yet' }; try { return frameProfiles(trace, prof, rowsAll, samples, { minMs: Number(process.env.DTE_FP_MIN_MS || 100), maxFrames: Number(process.env.DTE_FP_MAX || 400) }); } catch (e) { return { error: String((e && e.stack) || e).slice(0, 600) }; } };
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
    ...(FP ? { fp: fpTable() } : {}),
    ...(CAUSE ? { linkList: linkAll, causeTable: causeTable(rowsAll, samples, inv, trace), traceEvents: trace ? (meta.traceEventsAll || trace.length) : null, ...(LT ? { longTasks: longTaskTable() } : {}), traceError: meta.traceError || null, meshReadCostMs: inv.length ? inv.map((v) => v[2]).sort((x, y) => x - y)[Math.floor(inv.length / 2)] : null, meshReads: inv.length } : {}),
  };
  writeFileSync(join(OUT, 'summary.json'), JSON.stringify(s));
  return s;
};

// Long-task run: the profile of each long task, with the page calls near it. Times of calls are ms after the task began
// (negative = before), on the job machine's clock; the page's clock is taken as the same one (see clockLagMs: the
// page's clock read at a probe read lies between that read's start and end on this clock by these margins).
const longTaskTable = () => {
  if (!trace) return null;
  // Also every gap between frames of 0.4 s or more whose own callback took under half of it and that no long-task entry
  // covers (a page call of the drive script that runs long gives no long-task entry in this browser: local test, order 76).
  const q = meta.gcq || {}; const lt0 = q.longT || [];
  const gaps = (q.longF || []).filter((f) => f[1] - f[3] >= 400 && !lt0.some((e) => Math.min(e[0] + e[1], f[0]) - Math.max(e[0], f[0] - f[1]) >= 0.5 * f[1])).map((f) => [f[0] - f[1], f[1], 'frame gap without a long-task entry', '']);
  // Order file 78: the span of the headset session on the page's clock (first to last frame of a sample that presents), every
  // long task of 50 ms or more split by kind, and the full profile of the eight worst outside the emulator kind in the span.
  let p0 = null; let p1 = null; for (const r of rowsAll) { const sm = samples[r[2]]; if (sm && sm.p) { if (p0 === null) p0 = r[0] - r[1]; p1 = r[0]; } }
  const span = p0 === null ? null : [Math.round(p0), Math.round(p1)];
  let lt; try { lt = longTaskProfiles(trace, prof, [...lt0, ...gaps].sort((x, y) => x[0] - y[0]), { all: q.longA || [], span, extra: 8 }); } catch (e) { return { error: String(e.message || e).slice(0, 300) }; }
  lt.presentingSpanMs = span;
  // where the walker stood when each task ended: the sample of the first frame that ended after the task
  { let i = 0; for (const t of lt.all || []) { while (i < rowsAll.length && rowsAll[i][0] < t.startMs + t.ms) i++; const sm = samples[(rowsAll[Math.min(i, rowsAll.length - 1)] || [])[2]] || {}; t.area = sm.a ?? null; t.state = sm.s ?? null; t.tick = sm.tick ?? null; t.presenting = !!span && t.startMs >= span[0] && t.startMs <= span[1]; } }
  const o = meta.pageTimeOrigin || 0;
  for (const t of lt.tasks) {
    const s0 = o + t.startMs; const s1 = s0 + t.ms; const rel = (c) => [c[0], Math.round((c[1] - s0) * 10) / 10, c[2] === null ? null : Math.round((c[2] - c[1]) * 10) / 10, c[3]];
    t.callsInFlight = pageCalls.filter((c) => c[1] < s0 && (c[2] === null || c[2] > s0)).map(rel);
    t.callsBefore = pageCalls.filter((c) => c[1] >= s0 - 2000 && c[1] < s0).slice(-12).map(rel);
    t.callsInside = pageCalls.filter((c) => c[1] >= s0 && c[1] < s1).slice(0, 12).map(rel);
    t.callsEndedInside = pageCalls.filter((c) => c[2] !== null && c[2] >= s0 - 50 && c[2] < s1 + 50).slice(0, 12).map(rel);
  }
  lt.pageCalls = pageCalls.length; lt.clockReads = clock.length;
  if (clock.length) lt.clockLagMs = { pageAfterReadStart: Math.round(Math.min(...clock.map((c) => c[1] - c[0])) * 10) / 10, readEndAfterPage: Math.round(Math.min(...clock.map((c) => c[2] - c[1])) * 10) / 10 };
  return lt;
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
      if (READY || ENTER_WAIT) {
        const wfs0 = p.waitForSelector.bind(p); const click0 = p.click.bind(p);
        p.waitForSelector = async (sel, o) => {
          if (READY && sel === '#xr-enter' && !meta.readyWait) await own.run('probe', async () => {
            const t0 = Date.now(); const rw = meta.readyWait = { expr: READY, ok: false };
            try { rw.atStart = await p.evaluate(`(() => { try { return String(${READY}); } catch (e) { return 'ERROR ' + e.message; } })()`); } catch (e) { rw.atStart = 'UNREADABLE'; }
            // Order 329 (DTE_CARD_WATCH=1): what the page shows during this wait. Once a second the card's line is read; at 6, 14
            // and 22 s of the wait one still of the page is taken (before any headset session; nothing is pressed).
            let watching = process.env.DTE_CARD_WATCH === '1'; const shots = [6, 14, 22];
            if (watching) { rw.cardLog = []; rw.cardStills = []; }
            // Order 333 (DTE_CARD_LAST=1, with the card watch): (1) the page itself notes every change of the card's line
            // (a listener on the line and on the button; page clock, the line, the page's own "allowed" flag, the button's
            // disabled property), so no value between two reads is missed; (2) from 95% on, each once-a-second read is
            // followed by a still of the page written over the last one (card-wait-last.png), so the still that remains is
            // the last one taken before Enter VR was allowed. Listening only; the listener is taken off when the wait ends.
            const LAST333 = watching && process.env.DTE_CARD_LAST === '1'; let lastShots = 0;
            if (LAST333) { try { await p.evaluate(CARD_OBS333); } catch (e) { rw.cardObsError = String((e && e.message) || e).slice(0, 160); } }
            const watch = watching ? (async () => {
              while (watching) {
                await new Promise((ok) => setTimeout(ok, 1000)); if (!watching) break;
                const sec = Math.round((Date.now() - t0) / 100) / 10;
                let pct333 = -1;
                try { const c = await p.evaluate(ENTER_READ); if (rw.cardLog.length < 200) rw.cardLog.push([sec, c.pageMs, c.prepareLine, c.disabled]); const mm = /(\d+)%/.exec(String(c.prepareLine || '')); if (mm) pct333 = Number(mm[1]); } catch (e) { /* listening only */ }
                if (LAST333 && watching && pct333 >= 95 && lastShots < 15) {
                  lastShots++;
                  try { await p.screenshot({ path: join(OUT, 'card-wait-last.png'), timeout: 15000 }); const c = await p.evaluate(ENTER_READ); const al = await p.evaluate(() => window.__enterVrAllowed === true); rw.cardLast = { file: 'card-wait-last.png', shots: lastShots, lineBefore: pct333, atWaitS: Math.round((Date.now() - t0) / 100) / 10, pageMs: c.pageMs, prepareLine: c.prepareLine, disabled: c.disabled, allowedRightAfter: al }; } catch (e) { rw.cardLastError = String((e && e.message) || e).slice(0, 160); }
                }
                if (watching && shots.length && sec >= shots[0]) {
                  const n = shots.shift(); const file = 'card-wait-' + String(n).padStart(2, '0') + 's.png';
                  try { await p.screenshot({ path: join(OUT, file), timeout: 15000 }); const c = await p.evaluate(ENTER_READ); rw.cardStills.push({ file, atWaitS: Math.round((Date.now() - t0) / 100) / 10, pageMs: c.pageMs, prepareLine: c.prepareLine, disabled: c.disabled }); } catch (e) { rw.cardStills.push({ file, error: String((e && e.message) || e).slice(0, 160) }); }
                }
              }
            })() : null;
            try { await p.waitForFunction(`(() => { try { return !!(${READY}); } catch (e) { return false; } })()`, null, { timeout: Number(process.env.DTE_READY_S || 300) * 1000, polling: 100 }); rw.ok = true; } catch (e) { rw.error = String((e && e.message) || e).split('\n')[0].slice(0, 200); }
            watching = false; if (watch) { try { await watch; } catch (e) { /* listening only */ } }
            rw.waitMs = Date.now() - t0;
            if (LAST333) { try { rw.cardChanges = await p.evaluate(() => { const L = window.__card333 || null; try { if (window.__card333stop) window.__card333stop(); } catch (e) { /* listening only */ } return L; }); } catch (e) { rw.cardObsError = String((e && e.message) || e).slice(0, 160); } }
            try { rw.pageMsAtReady = await p.evaluate(() => Math.round(performance.now())); rw.card = await p.evaluate(() => { const n = document.getElementById('xr-needs'); const b = document.getElementById('xr-enter'); return { card: n ? n.textContent.slice(0, 300) : null, button: b ? b.textContent : null, disabled: b ? !!b.disabled : null }; }); } catch (e) { /* kept as far as read */ }
          });
          if (ENTER_WAIT && sel === '#xr-enter' && !meta.enterWait) await own.run('probe', async () => {
            const t0 = Date.now(); const ew = meta.enterWait = { limitS: ENTER_WAIT, active: false };
            try { ew.atStart = await p.evaluate(ENTER_READ); } catch (e) { ew.atStart = 'UNREADABLE'; }
            try { await p.waitForFunction(() => { const b = document.getElementById('xr-enter'); return !!b && !b.disabled; }, null, { timeout: ENTER_WAIT * 1000, polling: 100 }); ew.active = true; } catch (e) { ew.error = String((e && e.message) || e).split('\n')[0].slice(0, 200); }
            ew.waitedS = Math.round((Date.now() - t0) / 100) / 10;
            try { ew.whenActive = await p.evaluate(ENTER_READ); } catch (e) { ew.whenActive = 'UNREADABLE'; }
          });
          return wfs0(sel, o);
        };
        p.click = async (sel, o) => {
          if (sel === '#xr-enter' && meta.enterWait && meta.enterWait.atPress === undefined) { try { meta.enterWait.atPress = await own.run('probe', () => p.evaluate(ENTER_READ)); } catch (e) { meta.enterWait.atPress = 'UNREADABLE'; } }
          if (sel === '#xr-enter' && meta.readyWait && meta.readyWait.atPress === undefined) { try { meta.readyWait.atPress = await own.run('probe', () => p.evaluate(`(() => { try { return String(${READY}); } catch (e) { return 'ERROR ' + e.message; } })()`)); } catch (e) { meta.readyWait.atPress = 'UNREADABLE'; } }
          return click0(sel, o);
        };
      }
      if (PAGE_QUERY) { const goto0 = p.goto.bind(p); p.goto = (url, o) => goto0(String(url) + (String(url).includes('?') ? '&' : '?') + PAGE_QUERY, o); }
      if (STILLWANT.length) { try { await p.exposeFunction('__p494still', (name, t) => { own.run('probe', async () => { const t0 = Date.now(); const file = `still-${String(name).replace(/[^a-z0-9]/gi, '')}.png`; try { await p.screenshot({ path: join(OUT, file), timeout: 15000 }); meta.stillsWanted.push({ file, name, pageMs: t, tookMs: Date.now() - t0 }); } catch (e) { meta.stillsWanted.push({ name, pageMs: t, error: String(e.message || e).slice(0, 200) }); } }); }); } catch (e) { meta.stillWantError = String(e.message || e).slice(0, 200); } }
      await p.addInitScript({ content: (STILLWANT.length ? `window.__P494_STILLWANT__ = ${JSON.stringify(STILLWANT)};\n` : '') + ((HOOK || PROMPTS) ? SCENE_HOOK : '') + (PROMPTS ? 'window.__P494_PROMPTS__ = true;\n' : '') + (CAUSE ? 'window.__P494_CAUSE__ = true;\n' : '') + (FP ? fpCallScript() : '') + (SPLIT ? `window.__P494_SPLIT__ = ${JSON.stringify(SPLIT)};\n` : '') + (NOCLEAR ? "(() => { const t = setInterval(() => { if (window.__EMU__) { window.__EMU__.frameClearEnabled = false; window.__P494_NOCLEAR_SET__ = true; clearInterval(t); } }, 5); })();\n" : '') + PROBE_SCRIPT });
      if (CAUSE && !tracing) { try { let viaPw = !FP; if (FP) { try { await fpStart(browser); meta.fpDirect = true; } catch (e) { meta.fpDirect = false; meta.fpStartError = String(e.message || e).slice(0, 200); viaPw = true; } } if (viaPw) await browser.startTracing(p, { categories: LT ? ['-*', 'devtools.timeline', 'disabled-by-default-v8.cpu_profiler', 'blink.user_timing', ...(FP ? FP_CATS : [])] : ['-*', 'v8', 'disabled-by-default-v8.gc', 'disabled-by-default-v8.compile', 'blink.user_timing'] }); tracing = true; } catch (e) { meta.traceError = String(e.message || e).slice(0, 200); } }
      if (LT) {
        const wrap = (obj, name, tag) => { const f0 = obj && obj[name]; if (typeof f0 !== 'function') return; obj[name] = function (...a) {
          const rec = [(own.getStore() ? 'probe.' : '') + tag, nodeEpoch(), null, String(a[0] === undefined ? '' : a[0]).replace(/\s+/g, ' ').slice(0, 100)]; if (pageCalls.length < 300000) pageCalls.push(rec);
          const done = () => { rec[2] = nodeEpoch(); }; let r; try { r = f0.apply(this, a); } catch (e) { done(); throw e; }
          if (r && typeof r.then === 'function') r.then(done, done); else done(); return r; }; };
        for (const n of ['evaluate', 'evaluateHandle', 'waitForFunction', 'waitForSelector', 'click', 'goto', 'screenshot', '$eval', '$$eval', 'reload', 'setViewportSize', 'focus', 'dispatchEvent', 'bringToFront']) wrap(p, n, n);
        for (const n of ['press', 'down', 'up', 'type', 'insertText']) wrap(p.keyboard, n, 'keyboard.' + n);
        for (const n of ['move', 'down', 'up', 'click', 'wheel']) wrap(p.mouse, n, 'mouse.' + n);
      }
      // Order 242 item 3 (listening only): every console line of the page of type warning or error, and any line that names GL, each distinct text once with its count and the second it was first seen.
      { const t0c = Date.now(); const seen = new Map(); meta.console = { byType: {}, lines: [] };
        p.on('console', (m) => { try { const ty = m.type(); const tx = String(m.text()).slice(0, 400); meta.console.byType[ty] = (meta.console.byType[ty] || 0) + 1; if (ty !== 'warning' && ty !== 'error' && !/GL_|WebGL|glGenerate|mipmap/i.test(tx)) return; const k = ty + '|' + tx.replace(/0x[0-9a-f]+/gi, '0x').replace(/\d+/g, 'N'); let e = seen.get(k); if (!e) { if (seen.size >= 200) return; e = { type: ty, text: tx, n: 0, firstS: Math.round((Date.now() - t0c) / 100) / 10 }; seen.set(k, e); meta.console.lines.push(e); } e.n++; e.lastS = Math.round((Date.now() - t0c) / 100) / 10; } catch { /* listening only */ } }); }
      const cdp = await context.newCDPSession(p);
      await cdp.send('Network.enable');
      await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
      // What the page fetched, by folder of the site, with the time each folder's last file was complete (listening only).
      const urls = new Map(); const t0net = Date.now(); meta.net = { totalBytes: 0, files: 0, byFolder: {} };
      cdp.on('Network.requestWillBeSent', (ev) => urls.set(ev.requestId, ev.request.url));
      // Order 329: requests that failed, and answers with an HTTP status of 400 or more (listening only).
      meta.net.failed = []; meta.net.httpErrors = [];
      const tail329 = (u) => String(u).split('?')[0].split('/').slice(-2).join('/').slice(0, 90);
      cdp.on('Network.loadingFailed', (ev) => { if (meta.net.failed.length < 60) meta.net.failed.push({ url: tail329(urls.get(ev.requestId) || ''), error: String(ev.errorText || '').slice(0, 80), canceled: !!ev.canceled, atS: Math.round((Date.now() - t0net) / 100) / 10 }); });
      cdp.on('Network.responseReceived', (ev) => { const st = ev.response && ev.response.status; if (st >= 400 && meta.net.httpErrors.length < 60) meta.net.httpErrors.push({ url: tail329(ev.response.url), status: st, atS: Math.round((Date.now() - t0net) / 100) / 10 }); });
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
  // The drive closes the browser with a 15 s limit and then ends the process. The read of a large trace takes longer
  // than that (it was cut off in the run gpu-fx-hand-stepb, Dec 28: no trace kept). The end of the process is therefore
  // held until this close has written its summary, at most DTE_CLOSE_HOLD_S seconds (300).
  let closing = null; let closeDone = false;
  const exit0 = process.exit.bind(process);
  process.exit = (code) => {
    if (!closing || closeDone) return exit0(code);
    meta.exitHeld = true; const t = setTimeout(() => exit0(code), Number(process.env.DTE_CLOSE_HOLD_S || 300) * 1000);
    const go = () => { clearTimeout(t); exit0(code); }; closing.then(go, go);
  };
  browser.close = () => { if (!closing) closing = own.run('probe', close1).finally(() => { closeDone = true; }); return closing; };
  const close1 = async () => {
    await pull1();
    if (!meta.gl) { try { meta.engineGl = (await page.evaluate(() => window.__DTE__.info())).gl; meta.gl = await glProbe(page); } catch (e) { meta.glError = String(e.message || e).slice(0, 200); } }
    try { meta.pageSearch = await page.evaluate(() => window.location.search); } catch (e) { meta.pageSearch = 'UNREADABLE'; }
    // Lead order of Dec 28 1:22 PM (orders file 60): the window size is read back from the page, not taken from the setting; one still at the end.
    try { meta.pageSizeEnd = await page.evaluate(SIZE_READ); } catch (e) { meta.pageSizeError = String(e.message || e).slice(0, 200); }
    try { await page.screenshot({ path: join(OUT, 'end-1.png'), timeout: 15000 }); meta.endStill = 'end-1.png'; } catch (e) { meta.endStillError = String(e.message || e).slice(0, 200); }
    if (CAUSE) { try { meta.progUse = await page.evaluate(() => window.__P494__.uses()); } catch (e) { meta.progUseError = String(e.message || e).slice(0, 200); } }
    try { meta.viewportScale = await page.evaluate(() => (window.__P494__.vps ? window.__P494__.vps() : null)); } catch (e) { meta.viewportScaleError = String(e.message || e).slice(0, 200); }
    try { meta.harnessCost = await page.evaluate(() => window.__P494__.harnessCost()); } catch (e) { meta.harnessCostError = String(e.message || e).slice(0, 200); }
    if (CAUSE) { try { meta.texBytes = await page.evaluate(() => (window.__P494__.tex ? window.__P494__.tex() : null)); meta.resources = await page.evaluate(() => (window.__P494__.res ? window.__P494__.res() : null)); meta.getParameter = await page.evaluate(() => (window.__P494__.gp ? window.__P494__.gp() : null)); } catch (e) { meta.texBytesError = String(e.message || e).slice(0, 200); } }
    // Read only (Camp owner's mail of Dec 28, 5:56 PM): the game's own figures of its background-build slices while presenting, and its prepared flags.
    try { meta.liveSchedulerStats = await page.evaluate(() => { try { return window.__liveSchedulerStats === undefined ? null : JSON.parse(JSON.stringify(window.__liveSchedulerStats)); } catch (e) { return 'UNREADABLE ' + e.message; } }); meta.preparedAtEnd = await page.evaluate(() => ({ areasPrepared: String(window.__areasPrepared), dtePrepared: String(window.__DTE__ ? window.__DTE__.prepared : undefined) })); } catch (e) { meta.liveSchedulerStatsError = String(e.message || e).slice(0, 200); }
    if (SREP && !FLAG_ONLY) { for (let i = 0; i < 100 && pulling; i++) await new Promise((ok) => setTimeout(ok, 100)); await pull1(); ending = true; meta.sessionReport = await sessionReportRead(page); }
    if (tracing && LT) {
      // The trace of a long-task run can be larger than one string may be: it is read event by event, and only the sync
      // mark, the complete events of 1 ms or more, the garbage-collection events and the CPU profile are kept.
      if (FP && meta.fpDirect) { try { await fpStop(); } catch (e) { meta.traceError = String((e && e.stack) || e).slice(0, 400); } } else try { const tStop = Date.now(); const buf = await browser.stopTracing(); meta.traceBytes = buf.length; meta.traceStopMs = Date.now() - tStop; if (process.env.DTE_TRACE_SAVE) { try { writeFileSync(process.env.DTE_TRACE_SAVE, buf); } catch (e) { meta.traceSaveError = String(e.message || e).slice(0, 160); } } const keep = []; const rd = FP ? fpReader(200) : null; if (rd) meta.fpTraceStats = rd.stats; meta.traceEventsAll = eachTraceEvent(buf, (e) => { if (e.name === 'Profile' || e.name === 'ProfileChunk') prof.push(e); else if (rd) { const k = rd.add(e); if (k) keep.push(k); } else if ((e.ph === 'X' && e.dur >= 1000) || e.name === 'MajorGC' || e.name === 'MinorGC' || (typeof e.name === 'string' && e.name.startsWith('p494sync:'))) keep.push(e); }); trace = keep; meta.traceKept = keep.length; meta.profEvents = prof.length; } catch (e) { meta.traceError = String(e.message || e).slice(0, 200); }
    } else if (tracing) { try { const buf = await browser.stopTracing(); const j = JSON.parse(buf.toString('utf8')); trace = Array.isArray(j) ? j : (j.traceEvents || []); } catch (e) { meta.traceError = String(e.message || e).slice(0, 200); } }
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
