import { writeFileSync, readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { launch } from './lib/browser.mjs';
import { serveDist } from './lib/serve.mjs';

const W = 320, H = 180;
const T0 = Date.now();
const secs = () => ((Date.now() - T0) / 1000).toFixed(1);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (a) => Math.atan2(Math.sin(a), Math.cos(a));

const srv = await serveDist({});
const url = `${srv.url ?? `http://127.0.0.1:${srv.port}/`}?mode=live&tier=rough`;
const b = await launch({ width: W, height: H });
const page = b.page;

await page.addInitScript(() => {
  const resetCur = () => ({ compileMs: 0, compileN: 0, linkMs: 0, linkN: 0, texMs: 0, texN: 0, bufMs: 0, bufN: 0, syncMs: 0, syncN: 0, resources: [], longTasks: [] });
  const stats = { phase: 'init', phases: {}, cur: resetCur(), totalFreezes: 0 };
  window.__PROF__ = stats;

  const ensurePhase = (name) => {
    if (!stats.phases[name]) stats.phases[name] = { frames: [], freezes: [], wallStartMs: Math.round(performance.now()) };
    return stats.phases[name];
  };

  const wrapProto = (proto) => {
    if (!proto || proto.__profWrapped) return;
    proto.__profWrapped = true;
    const wrap = (name, msKey, nKey) => {
      const orig = proto[name];
      if (typeof orig !== 'function') return;
      proto[name] = function (...args) {
        const t0 = performance.now();
        const r = orig.apply(this, args);
        stats.cur[msKey] += performance.now() - t0;
        stats.cur[nKey] += 1;
        return r;
      };
    };
    wrap('compileShader', 'compileMs', 'compileN');
    wrap('linkProgram', 'linkMs', 'linkN');
    wrap('texImage2D', 'texMs', 'texN');
    wrap('texSubImage2D', 'texMs', 'texN');
    wrap('bufferData', 'bufMs', 'bufN');
    wrap('finish', 'syncMs', 'syncN');
    wrap('flush', 'syncMs', 'syncN');
    wrap('readPixels', 'syncMs', 'syncN');
    wrap('getProgramParameter', 'linkMs', 'linkN');
    wrap('getShaderParameter', 'compileMs', 'compileN');
  };
  if (typeof WebGL2RenderingContext !== 'undefined') wrapProto(WebGL2RenderingContext.prototype);
  if (typeof WebGLRenderingContext !== 'undefined') wrapProto(WebGLRenderingContext.prototype);

  try {
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) {
        stats.cur.resources.push({ name: e.name.split('/').slice(-2).join('/'), durMs: Math.round(e.duration) });
      }
    }).observe({ entryTypes: ['resource'] });
  } catch {}
  try {
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) {
        if (e.duration >= 50) stats.cur.longTasks.push({ durMs: Math.round(e.duration), startMs: Math.round(e.startTime) });
      }
    }).observe({ entryTypes: ['longtask'] });
  } catch {}

  const origRaf = window.requestAnimationFrame.bind(window);
  let lastT = null, acc = 0, frameStart = 0, heapBefore = null;
  window.requestAnimationFrame = (cb) => origRaf((ts) => {
    const t0 = performance.now();
    if (ts !== lastT) {
      if (lastT !== null) {
        const gap = t0 - frameStart;
        const p = ensurePhase(stats.phase);
        const heapAfter = performance.memory ? performance.memory.usedJSHeapSize : null;
        const s = window.__DTE__?.state?.();
        p.frames.push({ workMs: Number(acc.toFixed(1)), gapMs: Number(gap.toFixed(1)) });
        if (gap >= 1000 || acc >= 1000) {
          stats.totalFreezes += 1;
          p.freezes.push({
            wallMs: Math.round(frameStart),
            tWallS: Number((frameStart / 1000).toFixed(1)),
            gapMs: Number(gap.toFixed(1)),
            workMs: Number(acc.toFixed(1)),
            tick: s?.tick ?? -1,
            area: s?.areaId ?? '?',
            x: s ? Number(s.walker.x.toFixed(2)) : 0,
            z: s ? Number(s.walker.z.toFixed(2)) : 0,
            litCount: s?.mechanisms?.galleryTorchesLit?.filter?.(Boolean)?.length ?? 0,
            scorpOut: Boolean(s?.mechanisms?.scorpionEmerged),
            heapBeforeMB: heapBefore !== null ? Number((heapBefore / 1048576).toFixed(1)) : null,
            heapAfterMB: heapAfter !== null ? Number((heapAfter / 1048576).toFixed(1)) : null,
            compileMs: Number(stats.cur.compileMs.toFixed(1)),
            compileN: stats.cur.compileN,
            linkMs: Number(stats.cur.linkMs.toFixed(1)),
            linkN: stats.cur.linkN,
            texMs: Number(stats.cur.texMs.toFixed(1)),
            texN: stats.cur.texN,
            bufMs: Number(stats.cur.bufMs.toFixed(1)),
            bufN: stats.cur.bufN,
            syncMs: Number(stats.cur.syncMs.toFixed(1)),
            syncN: stats.cur.syncN,
            resources: stats.cur.resources,
            longTasks: stats.cur.longTasks,
            deferredPending: (window.__DTE__?.deferredLoadStatus?.() ?? []).filter((d) => d.triggered && !d.ready).map((d) => d.id),
          });
        }
        stats.cur = resetCur();
      }
      lastT = ts;
      acc = 0;
      frameStart = t0;
      heapBefore = performance.memory ? performance.memory.usedJSHeapSize : null;
    }
    try { return cb(ts); } finally { acc += performance.now() - t0; }
  });
});

// 1 Hz host sampler
const hostSamples = [];
let prevCpu = null;
function sampleHost() {
  try {
    const statLine = readFileSync('/proc/stat', 'utf8').split('\n')[0].trim().split(/\s+/).slice(1).map(Number);
    const idle = statLine[3] + statLine[4];
    const total = statLine.reduce((a, c) => a + c, 0);
    let cpuPct = null;
    if (prevCpu) {
      const dt = total - prevCpu.total;
      const di = idle - prevCpu.idle;
      cpuPct = dt > 0 ? Number((((dt - di) / dt) * 100).toFixed(1)) : 0;
    }
    prevCpu = { idle, total };
    const load = readFileSync('/proc/loadavg', 'utf8').trim().split(/\s+/).slice(0, 3).join(',');
    const memAvailKB = Number(readFileSync('/proc/meminfo', 'utf8').match(/MemAvailable:\s+(\d+)/)?.[1] ?? 0);
    const chrom = Number(execSync("pgrep -fc '[c]hrom' || true", { encoding: 'utf8' }).trim() || 0);
    hostSamples.push({ tWallS: Number(secs()), cpuPct, load, memAvailMB: Math.round(memAvailKB / 1024), chrom });
  } catch {}
}
const hostTimer = setInterval(sampleHost, 1000);
sampleHost();

const cdp = await page.context().newCDPSession(page);

await page.goto(url);
await page.waitForFunction(() => window.__DTE__ && typeof window.__DTE__.state === 'function' && window.__DTE__.state(), undefined, { timeout: 180000 });
await page.waitForFunction(() => !document.getElementById('loading') || !document.getElementById('loading').parentNode, undefined, { timeout: 240000 }).catch(() => {});
console.error(`[${secs()}s] Page ready`);

const rd = () => page.evaluate(() => {
  const s = window.__DTE__.state();
  const r = window.__DTE__.sessionReport();
  return { tick: s.tick, x: s.walker.x, y: s.walker.y, z: s.walker.z, yaw: s.walker.yaw, area: String(s.areaId), st: s.stateId, sb: s.danger.setBackCount, m: s.mechanisms, tools: r.tools };
});
const setPhase = (name) => page.evaluate((n) => { window.__PROF__.phase = n; }, name);
const drag = async (dx) => {
  const x0 = 160, y0 = 96;
  await page.mouse.move(x0, y0);
  await page.mouse.down();
  await page.mouse.move(x0 + Math.max(-140, Math.min(140, dx)), y0, { steps: 3 });
  await page.mouse.up();
};
const face = async (targetYaw, tol = 0.06) => {
  for (let i = 0; i < 18; i++) {
    const s = await rd();
    const err = norm(targetYaw - s.yaw);
    if (Math.abs(err) <= tol) break;
    await drag(-err / 0.0025);
    await wait(25);
  }
};
const E = async () => { await page.keyboard.press('KeyE'); await wait(140); return rd(); };
const BLADE_Z = [-57.4, -58.9, -60.4, -61.9];
const bladePrev = [null, null, null, null];
let bladeGo = -1;
const bladeBlocked = (s) => {
  const m = s.m;
  if (m.escapeActive || s.z > -55.0 || s.z < -64.0) return false;
  let blocked = false;
  BLADE_Z.forEach((bz, idx) => {
    if (m.bladeFallen && m.bladeFallen[idx]) return;
    const a = s.z - bz;
    const off = Math.abs(Math.sin(m.bladeAnglesRad[idx]) * 7.45 - s.x);
    const prev = bladePrev[idx];
    bladePrev[idx] = off;
    if (bladeGo === idx && (a < -0.3 || a > 0.6)) bladeGo = -1;
    if (a > 0.3 && a < 0.55 && bladeGo !== idx) {
      if (prev !== null && off > prev && off > 1.0 && off < 1.45) bladeGo = idx;
      else blocked = true;
    }
  });
  return blocked;
};
const walkTo = async (x, z, o = {}) => {
  const tol = o.tol ?? 0.35, run = o.run ?? true, maxMs = (o.maxRealS ?? 150) * 1000;
  const t0 = Date.now();
  let wDown = false, shDown = false;
  const up = async () => {
    if (wDown) { await page.keyboard.up('KeyW'); wDown = false; }
    if (shDown) { await page.keyboard.up('ShiftLeft'); shDown = false; }
  };
  try {
    for (;;) {
      const s = await rd();
      const dx = x - s.x, dz = z - s.z, d = Math.hypot(dx, dz);
      if (d <= tol) return { done: true, to: s };
      if (Date.now() - t0 > maxMs) return { done: false, to: s };
      if (o.bladeWait && bladeBlocked(s)) { await up(); await wait(15); continue; }
      const err = norm(Math.atan2(-dx, -dz) - s.yaw);
      if (Math.abs(err) > 0.45) { await up(); await face(Math.atan2(-dx, -dz), 0.05); continue; }
      if (Math.abs(err) > 0.035) await drag(-err / 0.0025);
      const wantRun = run && d > 1.6;
      if (wantRun && !shDown) { await page.keyboard.down('ShiftLeft'); shDown = true; }
      if (!wantRun && shDown) { await page.keyboard.up('ShiftLeft'); shDown = false; }
      if (!wDown) { await page.keyboard.down('KeyW'); wDown = true; }
      await wait(o.pollMs ?? 22);
    }
  } finally { await up(); }
};
const until = async (pred, maxS = 180) => {
  const t0 = Date.now();
  while ((Date.now() - t0) / 1000 < maxS) {
    const s = await rd();
    if (pred(s)) return s;
    await wait(150);
  }
  return rd();
};
const waitLoads = async () => {
  const t0 = Date.now();
  while ((Date.now() - t0) / 1000 < 180) {
    const st = await page.evaluate(() => window.__DTE__.deferredLoadStatus().filter((x) => x.triggered && !x.ready));
    if (!st.length) return;
    await wait(500);
  }
};

// Phase 0: Camp -> Gallery
await setPhase('cold_to_gallery');
await walkTo(22.9, 53.6, { tol: 0.25, run: false });
for (let i = 0; i < 6; i++) { const c = await E(); if (['torch', 'prybar', 'disc'].every((id) => c.tools[id].location !== 'camp_crate')) break; await wait(200); }
await walkTo(23.6, 53.0, { tol: 0.25, run: false });
for (let i = 0; i < 5; i++) { const c = await E(); if (c.tools.torch.lit) break; await wait(200); }
console.error(`[${secs()}s] Camp done`);

for (const [x, z] of [[12, 38], [4.589, 28.553], [0, 22], [0, 10], [0, 2.2]]) await walkTo(x, z);
for (let i = 0; i < 4; i++) { const c = await E(); if (c.m.doorSunDiscTurned || c.m.tombDoorOpenProgress > 0) break; await wait(250); }
await until((q) => q.m.tombDoorOpenProgress >= 0.86);
await waitLoads();
console.error(`[${secs()}s] Tomb door open`);

await walkTo(0, -2);
await walkTo(-0.9, -6.6, { tol: 0.25, run: false });
for (let i = 0; i < 8; i++) { const c = await E(); if (c.m.dartStonePressed) break; await wait(250); }
for (const [x, z] of [[-1.3, -9.5], [0, -13], [0, -28]]) await walkTo(x, z);
console.error(`[${secs()}s] Ramp done`);

await walkTo(-1.5, -29.6, { run: false });
for (let i = 0; i < 3; i++) { const c = await E(); if (c.m.pillarsOilLit) break; await wait(250); }
for (const [sx, sz] of [[0.7, -32.3], [-0.6, -38.0], [0.7, -38.4], [0.7, -45.0]]) {
  await walkTo(sx, sz, { tol: 0.3, run: false });
  await E();
  await wait(300);
}
await walkTo(0, -47.5);
await walkTo(0, -51.5);
await until((q) => q.m.pillarsFarDoorOpenProgress >= 0.86);
await waitLoads();
console.error(`[${secs()}s] Pillars done`);

await walkTo(0, -54.5);
await walkTo(-1.2, -55.2, { run: false });
for (let i = 0; i < 3; i++) { const c = await E(); if (c.m.bridgeOilBasinLit) break; await wait(250); }
await walkTo(1.2, -55.4, { run: false });
for (let i = 0; i < 3; i++) { const c = await E(); if (c.m.bridgeChainPulled) break; await wait(250); }
let s = await until((q) => q.m.bridgeSwingProgress >= 0.99);
console.error(`[${secs()}s] Bridge swung=${s.m.bridgeSwingProgress.toFixed(2)}`);
await walkTo(0, -55.2, { run: false, tol: 0.25 });
for (let a = 0; a < 16; a++) {
  const t = await walkTo(0, -64.5, { bladeWait: true, run: false, pollMs: 8, maxRealS: 150, tol: 0.3 });
  console.error(`[${secs()}s] Bridge attempt ${a + 1}: z=${t.to.z.toFixed(2)} sb=${t.to.sb}`);
  if (t.to.z <= -64.0) break;
  await wait(500);
}
await waitLoads();
console.error(`[${secs()}s] Bridge done`);

await walkTo(0, -65.0, { run: false });
await walkTo(-0.6, -67.0, { run: false, tol: 0.25 });
s = await rd();
await face(Math.atan2(-(s.tools.key.position[0] - s.x), -(s.tools.key.position[2] - s.z)), 0.08);
for (let i = 0; i < 4; i++) { const c = await E(); if (c.m.keyTaken) break; await wait(150); }
await walkTo(0.05, -69.4, { run: false, tol: 0.3 });
await face(0, 0.1);
for (let i = 0; i < 4; i++) { const c = await E(); if (c.m.keyRoomGearsJammed) break; await wait(150); }
await until((q) => q.m.keyRoomDoorDropProgress <= 0.02);
await walkTo(-1.74, -68.86, { run: false, tol: 0.35 });
await E();
await walkTo(0, -72.5, { run: false });
await waitLoads();
console.error(`[${secs()}s] Entered Gallery`);

// Phase 1: V1 light all 16 torches
await setPhase('V1_light_16_torches');
const Zp = (p) => -77.35 - (p - 2) * 3.5;
const lightOne = async (side, pillar, standZ) => {
  const idx = (side === 'left' ? 0 : 8) + (pillar - 2);
  const sx = side === 'left' ? -1 : 1;
  const tz = Zp(pillar);
  for (let tries = 0; tries < 2; tries++) {
    let c = await rd();
    if (c.m.galleryTorchesLit[idx]) break;
    await walkTo(sx * (pillar >= 8 || tries === 1 ? 2.3 : 1.2), tries === 1 ? tz : (standZ ?? tz), { run: false, tol: 0.35 });
    const a0 = await rd();
    await face(Math.atan2(-(sx * 3.4 - a0.x), -(tz - a0.z)), 0.06);
    c = await E();
    if (c.m.galleryTorchesLit[idx]) break;
    await wait(250);
  }
};
for (const pillar of [2, 3, 4, 5, 6]) { await lightOne('left', pillar); await lightOne('right', pillar); }
await lightOne('right', 7, -94.4);
await lightOne('left', 7, -94.4);
for (const pillar of [8, 9]) { await lightOne('left', pillar); await lightOne('right', pillar); }
s = await rd();
console.error(`[${secs()}s] V1 done: lit=${s.m.galleryTorchesLit.filter(Boolean).length}/16, scorpOut=${s.m.scorpionEmerged}`);

// Start CDP Tracing BEFORE walking south & V4
const traceEvents = [];
cdp.on('Tracing.dataCollected', (ev) => {
  for (const e of ev.value) {
    if (e.dur && e.dur >= 50000) {
      traceEvents.push({ name: e.name, cat: e.cat, durMs: Number((e.dur / 1000).toFixed(1)), ts: e.ts });
    }
  }
});
await cdp.send('Tracing.start', {
  categories: 'devtools.timeline,v8.gc,blink.user_timing,gpu',
  transferMode: 'ReportEvents',
});

// Phase 2: Return south from pillar 9 to [-1.2, -76.0] (with 16 torches lit!)
await setPhase('return_after_V1');
await walkTo(-1.2, -76.0, { run: false, tol: 0.4, maxRealS: 240 });
console.error(`[${secs()}s] Returned to [-1.2, -76.0]`);

// Phase 3: V4 exact 7-leg walk
await setPhase('V4_gallery_walk');
const v4Start = Date.now();
const v4Legs = [[-1.2, -76.0], [-1.2, -90.0], [-2.3, -98.8], [-2.3, -101.5], [-2.3, -98.8], [-1.2, -90.0], [0, -74.0]];
for (const [tx, tz] of v4Legs) {
  const g = await walkTo(tx, tz, { run: false, tol: 0.35, maxRealS: 240 });
  const fc = await page.evaluate(() => window.__PROF__.phases.V4_gallery_walk?.freezes?.length ?? 0);
  console.error(`[${secs()}s] V4 leg [${tx}, ${tz}] done=${g.done} at [${g.to.x.toFixed(2)}, ${g.to.z.toFixed(2)}] tick=${g.to.tick} v4Freezes=${fc}`);
}
const v4WallS = Number(((Date.now() - v4Start) / 1000).toFixed(2));

await setPhase('done');
const traceDone = new Promise((r) => cdp.once('Tracing.tracingComplete', r));
await cdp.send('Tracing.end');
await traceDone;
clearInterval(hostTimer);

const raw = await page.evaluate(() => window.__PROF__.phases);
const summarizePhase = (p) => {
  if (!p) return null;
  const works = p.frames.map((f) => f.workMs).sort((a, c) => a - c);
  const gaps = p.frames.map((f) => f.gapMs).sort((a, c) => a - c);
  const pct = (arr, q) => (arr.length ? arr[Math.min(arr.length - 1, Math.floor(arr.length * q))] : 0);
  return {
    frameCount: p.frames.length,
    workMs: { p50: pct(works, 0.5), p95: pct(works, 0.95), max: works[works.length - 1] ?? 0, over1000: works.filter((x) => x >= 1000).length },
    gapMs: { p50: pct(gaps, 0.5), p95: pct(gaps, 0.95), max: gaps[gaps.length - 1] ?? 0, over1000: gaps.filter((x) => x >= 1000).length },
    freezesOver1sCount: p.freezes.length,
    freezes: p.freezes,
  };
};

const byName = {};
for (const e of traceEvents) {
  if (!byName[e.name]) byName[e.name] = { count: 0, maxMs: 0, totalMs: 0 };
  byName[e.name].count += 1;
  byName[e.name].maxMs = Math.max(byName[e.name].maxMs, e.durMs);
  byName[e.name].totalMs = Number((byName[e.name].totalMs + e.durMs).toFixed(1));
}

const out = {
  totalWallS: Number(secs()),
  v4WallS,
  cold_to_gallery: summarizePhase(raw.cold_to_gallery),
  V1_light_16_torches: summarizePhase(raw.V1_light_16_torches),
  return_after_V1: summarizePhase(raw.return_after_V1),
  V4_gallery_walk: summarizePhase(raw.V4_gallery_walk),
  cdpEventsOver50ms: byName,
  cdpTopEventsOver500ms: traceEvents.filter((e) => e.durMs >= 500).slice(0, 60),
  hostCpuSummary: {
    samples: hostSamples.length,
    maxCpuPct: Math.max(...hostSamples.map((x) => x.cpuPct ?? 0)),
    maxLoad: hostSamples.reduce((a, x) => (parseFloat(x.load) > parseFloat(a) ? x.load : a), '0'),
    minMemAvailMB: Math.min(...hostSamples.map((x) => x.memAvailMB)),
    maxChrom: Math.max(...hostSamples.map((x) => x.chrom)),
  },
  hostSamples,
};

writeFileSync('out/work/results_494wh_cold.json', JSON.stringify(out, null, 2));
console.log('DONE_494WH:', JSON.stringify({
  totalWallS: out.totalWallS,
  v4WallS: out.v4WallS,
  coldFreezes: out.cold_to_gallery?.freezesOver1sCount,
  v1Freezes: out.V1_light_16_torches?.freezesOver1sCount,
  returnFreezes: out.return_after_V1?.freezesOver1sCount,
  v4Freezes: out.V4_gallery_walk?.freezesOver1sCount,
  v4Work: out.V4_gallery_walk?.workMs,
  v4Gap: out.V4_gallery_walk?.gapMs,
  cdpEventsOver50ms: out.cdpEventsOver50ms,
  hostCpuSummary: out.hostCpuSummary,
}, null, 2));

await b.browser.close().catch(() => {});
await srv.close().catch(() => {});
