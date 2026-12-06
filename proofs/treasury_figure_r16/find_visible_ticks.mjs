import { launch } from '../../../tools/lib/browser.mjs';
import { serveDist } from '../../../tools/lib/serve.mjs';
import { loadConfig } from '../../../tools/lib/config.mjs';
import { codeHash } from '../../../tools/lib/record.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const config = loadConfig({ quiet: true });
const code = codeHash();
const server = await serveDist({ ensureFresh: false, code });

const installedBuf = readFileSync('/tmp/r16_audit/installed_treasury_fallen_figure_rough.glb');
const r14Buf = readFileSync(resolve(root, 'out/work/treasury_figure_r14/trials/treasury_fallen_figure_r14_rough_13k.glb'));

async function getStates() {
  const b = await launch({ width: 320, height: 180 });
  try {
    await b.page.route('**/assets/pillars_treasury/treasury_fallen_figure_rough.glb', async (route) => {
      await route.fulfill({ status: 200, contentType: 'model/gltf-binary', body: installedBuf });
    });
    await b.page.goto(`${server.url}?mode=capture&tier=rough&scene=blockout&seed=${config.seed}`);
    await b.page.evaluate(() => window.__DTE__.ready);
    await b.page.evaluate(() => window.__DTE__.setFormat(320, 180));
    await b.page.evaluate(() => window.__DTE__.setHandsMounted(true));
    // Step to 9000
    await b.page.evaluate(() => window.__DTE__.step(9000));
    // Collect every tick 9000..10800
    return await b.page.evaluate(() => {
      const out = [];
      const pts = [
        [9.35, -3.45, -41.85], [9.95, -3.45, -41.85],
        [9.40, -2.60, -42.05], [9.85, -2.60, -42.05],
        [9.45, -2.25, -42.05], [9.70, -2.05, -42.10],
      ];
      function segPassesDoorway(cam, p) {
        if (cam[0] >= 5.55) return true;
        const tPlane = (5.6 - cam[0]) / (p[0] - cam[0]);
        if (tPlane <= 0 || tPlane >= 1) return false;
        const y = cam[1] + tPlane * (p[1] - cam[1]);
        const z = cam[2] + tPlane * (p[2] - cam[2]);
        return z >= -40.40 && z <= -39.10 && y >= -3.55 && y <= -1.45;
      }
      for (let t = 9000; t <= 10800; t++) {
        if (t > 9000) window.__DTE__.step(1);
        const st = window.__DTE__.state();
        const cam = [st.walker.x, st.walker.eyeY, st.walker.z];
        const pitch = st.walker.pitch, yaw = st.walker.yaw;
        const cp = Math.cos(pitch), sp = Math.sin(pitch);
        const cy = Math.cos(yaw), sy = Math.sin(yaw);
        const fwd = [-sy * cp, sp, -cy * cp];
        const right = [cy, 0, -sy];
        const up = [
          right[1]*fwd[2] - right[2]*fwd[1],
          right[2]*fwd[0] - right[0]*fwd[2],
          right[0]*fwd[1] - right[1]*fwd[0],
        ];
        const tanHalfY = Math.tan((55 * Math.PI / 180) / 2);
        const tanHalfX = tanHalfY * (16 / 9);
        let vis = 0;
        for (const p of pts) {
          if (!segPassesDoorway(cam, p)) continue;
          const d = [p[0]-cam[0], p[1]-cam[1], p[2]-cam[2]];
          const zc = d[0]*fwd[0] + d[1]*fwd[1] + d[2]*fwd[2];
          if (zc <= 0.1) continue;
          const xc = d[0]*right[0] + d[1]*right[1] + d[2]*right[2];
          const yc = d[0]*up[0] + d[1]*up[1] + d[2]*up[2];
          if (Math.abs(xc / zc) <= tanHalfX * 1.2 && Math.abs(yc / zc) <= tanHalfY * 1.2) vis++;
        }
        if (vis > 0) out.push({ tick: st.tick, vis, areaId: st.areaId, stateId: st.stateId, cam: cam.map(v => +v.toFixed(3)), pitch: +pitch.toFixed(3), yaw: +yaw.toFixed(3) });
      }
      return out;
    });
  } finally {
    await b.browser.close();
  }
}

async function renderTicks(buf, ticks) {
  const b = await launch({ width: 320, height: 180 });
  const frames = {};
  try {
    await b.page.route('**/assets/pillars_treasury/treasury_fallen_figure_rough.glb', async (route) => {
      await route.fulfill({ status: 200, contentType: 'model/gltf-binary', body: buf });
    });
    await b.page.goto(`${server.url}?mode=capture&tier=rough&scene=blockout&seed=${config.seed}`);
    await b.page.evaluate(() => window.__DTE__.ready);
    await b.page.evaluate(() => window.__DTE__.setFormat(320, 180));
    await b.page.evaluate(() => window.__DTE__.setHandsMounted(true));
    let cur = 0;
    for (const tk of ticks) {
      if (tk > cur) cur = await b.page.evaluate((n) => window.__DTE__.step(n), tk - cur);
      await b.page.evaluate(() => window.__DTE__.draw());
      const r = await b.page.evaluate(() => window.__DTE__.pixels(0, 6 * 1024 * 1024));
      frames[tk] = Buffer.from(r.base64, 'base64');
    }
  } finally {
    await b.browser.close();
  }
  return frames;
}

try {
  const hits = await getStates();
  const ranges = [];
  for (const h of hits) {
    if (!ranges.length || h.tick > ranges[ranges.length - 1].end + 1) ranges.push({ start: h.tick, end: h.tick, count: 1 });
    else { ranges[ranges.length - 1].end = h.tick; ranges[ranges.length - 1].count++; }
  }
  console.log('Analytical frustum ranges:', JSON.stringify(ranges));

  // Verify exact pixel-visible ticks around the candidate range(s) with 1-tick precision at boundaries and 5-tick stride inside
  const candSet = new Set();
  for (const r of ranges) {
    for (let t = Math.max(9150, r.start - 15); t <= Math.min(r.start + 35, r.end + 15); t++) candSet.add(t);
    for (let t = Math.max(9150, r.end - 35); t <= Math.min(10800, r.end + 15); t++) candSet.add(t);
    for (let t = r.start; t <= r.end; t += 10) candSet.add(t);
  }
  const testTicks = [...candSet].sort((a, b) => a - b);
  console.log(`Testing ${testTicks.length} ticks by actual rendered pixel diff (320x180)...`);
  const fInst = await renderTicks(installedBuf, testTicks);
  const fR14  = await renderTicks(r14Buf, testTicks);

  const visTicks = [];
  for (const tk of testTicks) {
    const a = fInst[tk], b = fR14[tk];
    let diffPx = 0, maxD = 0;
    for (let i = 0; i < a.length; i += 4) {
      const d = Math.max(Math.abs(a[i]-b[i]), Math.abs(a[i+1]-b[i+1]), Math.abs(a[i+2]-b[i+2]));
      if (d > maxD) maxD = d;
      if (d > 5) diffPx++;
    }
    if (diffPx > 0) visTicks.push({ tick: tk, diffPx, maxD });
  }
  const firstVis = visTicks[0] || null;
  const lastVis = visTicks[visTicks.length - 1] || null;
  console.log('FIRST PIXEL-VISIBLE TICK:', firstVis);
  console.log('LAST  PIXEL-VISIBLE TICK:', lastVis);
  console.log('Total pixel-visible tested ticks:', visTicks.length);
  writeFileSync('out/work/treasury_figure_r16/visible_ticks_sweep.json', JSON.stringify({ ranges, firstVis, lastVis, visTicks }, null, 2) + '\n');
} finally {
  await server.close();
}
