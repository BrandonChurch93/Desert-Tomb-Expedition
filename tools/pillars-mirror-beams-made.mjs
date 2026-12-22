#!/usr/bin/env node
/**
 * Ruling 538mv: the light beams between the hall's bronze mirrors as a made mesh and a baked map (mesh
 * `pillars_mirror_beams`, row `pillars.mirror-beams` of the unit "pillars"), read from the built page.
 *
 * 1. Rows. For each detail tier asked for (default rough, preview, film; seed 7) the built page in capture mode,
 *    staged view `vfx.pillars` (troughs lit, four mirrors turned, the beam on the seal): the row in
 *    `meshInventory()`, and `standinsInView()` from that view and from three eyes at eye height.
 * 2. Before and after (rough). Two pages: on "before" the beam's two files are refused (a failed download), so the
 *    legs made in code are drawn; on "after" they are served. On each, from the three eyes at eye height: what the
 *    graphics card was asked to draw for the beam (corners, and whether the baked map is on), the time of a frame
 *    (24 draws each, this machine's software drawing: not a number from a headset), draw calls and triangles, and an
 *    unmarked still saved under `--out`. The two stills of an eye are compared number for number, by code. The baked
 *    map as it sits on the graphics card is read back and compared with the file, row for row.
 * 3. The mechanic, in the emulated Quest 3 session (iwer; never a headset). The test puts the walker at each
 *    mirror's stand and sets the troughs lit (their lighting is not this candidate's); then each mirror is turned
 *    by the right controller's squeeze, or (`key`) by the function the desktop E key calls. After each turn: the
 *    legs of the beam the graphics card was asked to draw, the mirrors' state, whether the beam is on the seal.
 *    Then the far door's 3 s, the night of the escape (no leg drawn) and day again.
 *
 * No picture is opened; none is marked. Exit 1 if a check fails.
 *
 *   node tools/pillars-mirror-beams-made.mjs [--tier rough,preview,film | --tier none] [--no-stills] [--no-session]
 *        [--out out/work/king1/mirror-beams] [--size 960x540]
 */
import { readFileSync, mkdirSync } from 'node:fs';
import { join, resolve, relative } from 'node:path';
import { PNG } from 'pngjs';
import { args, openSession, parseSize, writePng } from './lib/session.mjs';
import { launch } from './lib/browser.mjs';
import { serveDist, ensureBuiltAsync } from './lib/serve.mjs';
import { codeHash, ROOT } from './lib/record.mjs';
import { openEmulator, wearer } from './lib/emulator.mjs';
import { loadConfig } from './lib/config.mjs';

const a = args();
const TIERS = String(a.tier || 'rough,preview,film').split(',').filter((t) => t && t !== 'none');
const SIZE = parseSize(a.size, { width: 960, height: 540 });
const OUT = resolve(String(a.out || 'out/work/king1/mirror-beams'));
if (!relative(ROOT, OUT).startsWith('out/work/')) throw new Error('--out must lie under out/work/');
const ROW = 'pillars.mirror-beams';
const FILES = /\/assets\/pillars_treasury\/hall_mirror_beam(s\.glb|_profile\.png)/;
const PROFILE_FILE = join(ROOT, 'public/assets/pillars_treasury/hall_mirror_beam_profile.png');
const CORNERS_PER_LEG = 72;
// floor of the hall y = -3.5 (world/layout.json area 4), eye 1.65 m over it; the beam's points are in src/world/pillars/spec.ts
const EYES = {
  'Eye 1 from the Entrance down the Aisle': [[0, -1.85, -29.0], [0, -2.0, -45.0]],
  'Eye 2 Mid Hall across the Second Leg': [[0.4, -1.85, -34.6], [0.0, -2.08, -38.2]],
  'Eye 3 before the Far Door onto the Seal': [[0, -1.85, -47.2], [0, -1.65, -52.92]],
};
// where a walker stands to turn each mirror (0.6 m to the aisle side of its centre), and the mirror's centre
const STANDS = [[1.4, -32.04], [-1.27, -37.7], [1.4, -38.08], [1.4, -44.69]];
const MIRRORS = [[2.0, -32.337], [-1.867, -37.996], [2.0, -38.382], [2.0, -44.993]];
const SEAL = [0, -1.65, -52.92];
let bad = 0;
const check = (label, ok, shown) => { console.log(`${ok ? 'ok  ' : 'FAIL'} | ${label} | ${shown}`); if (!ok) bad += 1; };

/**
 * Put into the page before its own code: notes what the graphics card is asked to draw with the beam's shader
 * (the shader with `uEndFlare` above 0 is a mirror beam; the sun shaft has 0), and can read the baked map back.
 * It changes nothing the page draws.
 */
const HOOK = `(() => {
  const H = window.__BEAMS__ = { on: false, calls: [], wantProfile: false, profile: null, gl: null };
  const P = WebGL2RenderingContext.prototype;
  const info = new WeakMap(); let cur = null;
  const useProgram = P.useProgram;
  P.useProgram = function (p) { cur = p; return useProgram.call(this, p); };
  const see = (gl, kind, count) => {
    if (!H.gl) H.gl = gl;
    if (!H.on || !cur) return;
    let i = info.get(cur);
    if (i === undefined) {
      const f = gl.getUniformLocation(cur, 'uEndFlare');
      i = f ? { f, h: gl.getUniformLocation(cur, 'uHasProfileMap'), m: gl.getUniformLocation(cur, 'uProfileMap') } : null;
      info.set(cur, i);
    }
    if (!i || !(gl.getUniform(cur, i.f) > 0.001)) return;
    const has = i.h ? gl.getUniform(cur, i.h) : null;
    H.calls.push({ kind, count, has });
    if (H.wantProfile && has > 0.5 && i.m) {
      H.wantProfile = false;
      const unit = gl.getUniform(cur, i.m);
      const active = gl.getParameter(gl.ACTIVE_TEXTURE);
      gl.activeTexture(gl.TEXTURE0 + unit);
      const tex = gl.getParameter(gl.TEXTURE_BINDING_2D);
      gl.activeTexture(active);
      const before = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING);
      const fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      if (gl.checkFramebufferStatus(gl.READ_FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) {
        const px = new Uint8Array(4 * 256 * 4);
        gl.readPixels(0, 0, 4, 256, gl.RGBA, gl.UNSIGNED_BYTE, px);
        H.profile = Array.from(px);
      } else H.profile = 'not readable';
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, before);
      gl.deleteFramebuffer(fb);
    }
  };
  const da = P.drawArrays; P.drawArrays = function (m, f, c) { see(this, 'arrays', c); return da.call(this, m, f, c); };
  const de = P.drawElements; P.drawElements = function (m, c, t, o) { see(this, 'elements', c); return de.call(this, m, c, t, o); };
})();`;

/** What the page was asked to draw for the beam during `during()`: the corners of each call and whether the map is on. */
async function beamCalls(page, during, wantProfile = false) {
  await page.evaluate((w) => { const H = window.__BEAMS__; H.calls = []; H.on = true; H.wantProfile = w; }, wantProfile);
  await during();
  return page.evaluate(() => { const H = window.__BEAMS__; H.on = false; return { calls: H.calls, profile: H.profile }; });
}
const legsOf = (calls) => [...new Set(calls.map((c) => c.count / CORNERS_PER_LEG))];
const mapOf = (calls) => [...new Set(calls.map((c) => c.has))];

function printRow(label, all, judged, wantFlag = false) {
  const mine = all.filter((r) => r.unit === 'pillars' && r.resolvedPartId === ROW);
  if (mine.length !== 1) { check(`${label} | one row ${ROW}`, false, `${mine.length} rows`); return; }
  const r = mine[0];
  const shown = `${r.rawLabel} | meshes ${r.meshCount} | drawn ${r.visibleCount} | flagged ${r.standInCount} | flagged and drawn ${r.visibleStandInCount} | row flag ${r.isStandIn}`;
  if (judged) check(`${label} | row ${ROW}`, wantFlag ? r.visibleStandInCount === 1 && r.isStandIn === true : r.visibleCount === 1 && r.visibleStandInCount === 0 && r.isStandIn === false, shown);
  else console.log(`     | ${label} | row ${ROW} | ${shown}`);
}
async function inView(call, label, judged) {
  const v = await call('standinsInView');
  const mine = v.parts.filter((p) => p.unit === 'pillars');
  const shown = `flagged meshes of the unit "pillars" in view: ${mine.length === 0 ? 'none' : mine.map((p) => `${p.part} x${p.meshes}`).join(', ')}`;
  const named = mine.some((p) => p.part === ROW || /mirror_beams/.test(String(p.part)));
  if (judged) check(`${label} | the beam not named among the stand-ins in view`, !named, shown);
  else console.log(`     | ${label} | ${shown}`);
}

// ---- 1. rows, by tier ---------------------------------------------------------------------------------------------
for (const tier of TIERS) {
  const s = await openSession({ mode: 'capture', tier, seed: 7, width: 640, height: 360, quiet: true });
  try {
    await s.call('still', 'vfx.pillars');
    const st = await s.call('state');
    const m = st?.mechanisms;
    check(`${tier} | vfx.pillars | the staged state`, m?.mirrorsAligned?.every(Boolean) && m?.sunBeamHitsSeal === true, `mirrors turned ${JSON.stringify(m?.mirrorsAligned)}, beam on the seal ${m?.sunBeamHitsSeal}`);
    printRow(`${tier} | vfx.pillars`, await s.call('meshInventory'), true);
    await inView(s.call, `${tier} | vfx.pillars, its own eye`, true);
    for (const [name, [pos, look]] of Object.entries(EYES)) {
      await s.call('setCamera', pos, look, 60);
      await s.call('draw');
      await inView(s.call, `${tier} | ${name}`, true);
    }
  } finally {
    await s.close();
  }
}

// ---- 2. before and after ------------------------------------------------------------------------------------------
async function arm(name, refuse) {
  const code = codeHash();
  await ensureBuiltAsync(code, { quiet: true });
  const server = await serveDist({ ensureFresh: false, code });
  const b = await launch({ width: SIZE.width, height: SIZE.height });
  let refused = 0;
  await b.page.addInitScript({ content: HOOK });
  if (refuse) await b.page.route(FILES, (route) => { refused += 1; void route.abort(); });
  const out = { eyes: {} };
  try {
    await b.page.goto(`${server.url}?mode=capture&tier=rough&seed=7`);
    await b.page.evaluate(() => window.__DTE__.ready);
    await b.page.evaluate(([w, h]) => window.__DTE__.setFormat(w, h), [SIZE.width, SIZE.height]);
    const call = (n, ...aa) => b.page.evaluate(([nn, x]) => window.__DTE__[nn](...x), [n, aa]);
    console.log(`     | ${name} | asks for the beam's two files refused: ${refused}`);
    await call('still', 'vfx.pillars');
    printRow(`${name} | vfx.pillars`, await call('meshInventory'), true, refuse);
    await inView(call, `${name} | vfx.pillars, its own eye`, false);
    for (const [eye, [pos, look]] of Object.entries(EYES)) {
      await call('setCamera', pos, look, 60);
      const seen = await beamCalls(b.page, async () => { await call('draw'); }, !refuse);
      const legs = legsOf(seen.calls); const map = mapOf(seen.calls);
      check(`${name} | ${eye} | the beam as the graphics card is asked to draw it`, seen.calls.length >= 1 && legs.length === 1 && legs[0] === 4 && map.length === 1 && map[0] === (refuse ? 0 : 1),
        `${seen.calls.length} call(s), ${seen.calls.map((c) => c.count).join('/')} corners (${legs.join('/')} legs), baked map ${map.map((h) => (h > 0.5 ? 'on' : 'off')).join('/')}`);
      if (!refuse && seen.profile && !out.profile) out.profile = seen.profile;
      // the time of a frame: 3 draws to settle, then 24, each with the card made to end its work before the clock is read
      const t = await b.page.evaluate(() => {
        const api = window.__DTE__; const gl = window.__BEAMS__.gl; const one = new Uint8Array(4);
        const ms = []; let last = null;
        for (let k = 0; k < 27; k += 1) {
          const t0 = performance.now();
          last = api.draw(); gl.finish(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one);
          if (k >= 3) ms.push(performance.now() - t0);
        }
        ms.sort((x, y) => x - y);
        return { median: (ms[11] + ms[12]) / 2, low: ms[0], high: ms[23], drawCalls: last.drawCallsASample ?? last.drawCalls, triangles: last.trianglesASample ?? null, samples: last.samples ?? null };
      });
      console.log(`     | ${name} | ${eye} | frame ${t.median.toFixed(2)} ms median, ${t.low.toFixed(2)} ms least, ${t.high.toFixed(2)} ms most of 24 (software drawing, ${SIZE.width}x${SIZE.height}, rough, ${t.samples} sample(s) a frame, the frame read back) | draw calls a sample ${t.drawCalls} | triangles a sample ${t.triangles}`);
      await call('draw');
      const r = await b.page.evaluate(() => window.__DTE__.pixels());
      const data = Buffer.from(r.base64, 'base64');
      let file = null;
      if (!a['no-stills']) {
        mkdirSync(OUT, { recursive: true });
        file = writePng(join(OUT, `Desert Tomb Expedition - Hall of Pillars - Mirror Beams ${name === 'before' ? 'Before (made in code)' : 'After (made mesh and baked map)'} - ${eye} - ${r.width}x${r.height}.png`), { width: r.width, height: r.height, data });
      }
      out.eyes[eye] = { t, data, width: r.width, height: r.height, file };
    }
  } finally {
    await b.browser.close();
    await server.close();
  }
  return out;
}

if (!a['no-before-after']) {
  const before = await arm('before', true);
  const after = await arm('after', false);
  // the baked map on the graphics card against the file: row j of the file (from the top) at the place v = (j + 0.5) / 256
  const png = PNG.sync.read(readFileSync(PROFILE_FILE));
  if (Array.isArray(after.profile)) {
    let differ = 0;
    for (let j = 0; j < 256; j += 1) for (let i = 0; i < 4; i += 1) for (let c = 0; c < 3; c += 1) if (after.profile[(j * 4 + i) * 4 + c] !== png.data[(j * 4 + i) * 4 + c]) differ += 1;
    check('after | the baked map on the graphics card is the file, row for row from v = 0', differ === 0, `${png.width}x${png.height}, ${differ} of ${256 * 4 * 3} numbers differ`);
  } else check('after | the baked map on the graphics card could be read back', false, String(after.profile));
  for (const eye of Object.keys(EYES)) {
    const x = before.eyes[eye]; const y = after.eyes[eye];
    let sum = 0; let worst = 0; let over2 = 0; let any = 0; const px = x.width * x.height;
    for (let p = 0; p < px; p += 1) {
      let d = 0;
      for (let c = 0; c < 3; c += 1) { const e = Math.abs(x.data[p * 4 + c] - y.data[p * 4 + c]); sum += e; if (e > d) d = e; }
      if (d > worst) worst = d; if (d > 2) over2 += 1; if (d > 0) any += 1;
    }
    console.log(`     | before against after | ${eye} | of ${px} points: ${any} differ at all, ${over2} by more than 2 of 255; greatest difference ${worst} of 255; mean ${(sum / (px * 3)).toFixed(4)} of 255`);
    console.log(`     | before against after | ${eye} | frame median ${x.t.median.toFixed(2)} ms before, ${y.t.median.toFixed(2)} ms after; draw calls ${x.t.drawCalls} and ${y.t.drawCalls}; triangles ${x.t.triangles} and ${y.t.triangles}`);
    check(`before against after | ${eye} | draw calls and triangles`, x.t.drawCalls === y.t.drawCalls && x.t.triangles === y.t.triangles, `${x.t.drawCalls} and ${y.t.drawCalls}; ${x.t.triangles} and ${y.t.triangles}`);
    if (x.file && y.file) console.log(`     | stills, unmarked, not opened | ${eye} | before sha256 ${x.file.sha256?.slice(0, 16) ?? x.file.fileSha256?.slice(0, 16)} | after sha256 ${y.file.sha256?.slice(0, 16) ?? y.file.fileSha256?.slice(0, 16)}`);
  }
}

// ---- 3. the mechanic in the emulated Quest 3 session ----------------------------------------------------------------
async function session(name, by, refuse) {
  const config = loadConfig({ quiet: true });
  const e = await openEmulator({
    tier: 'rough',
    onPage: (page) => {
      void page.addInitScript({ content: HOOK });
      if (refuse) void page.route(FILES, (route) => { void route.abort(); });
    },
  });
  const call = (n, ...aa) => e.page.evaluate(([nn, x]) => window.__DTE__[nn](...x), [n, aa]);
  const label = `session, ${name}, ${by}`;
  try {
    await call('ensureDeferredForZ', -40);
    await call('waitForDeferredLoads');
    await e.enter();
    const w = wearer(e, config);
    // the test's own setting: the troughs lit and the fire all the way round (their lighting by hand is 494mc's proof)
    await e.mech({ pillarsOilLit: true, pillarsOilFireProgress: 1 });
    const drawn = async () => {
      await w.lookAt(SEAL);
      const seen = await beamCalls(e.page, async () => { await e.step(2); });
      return { legs: seen.calls.length === 0 ? [0] : legsOf(seen.calls), map: mapOf(seen.calls), calls: seen.calls.length };
    };
    const mech = async () => (await call('state')).mechanisms;
    // The test puts the walker at the first mirror. The hall is drawn only once its section is ready and shown, so the
    // session's own frames are stepped until meshes of the hall are drawn; the ticks that took are printed.
    await e.place(STANDS[0][0], STANDS[0][1]);
    const hallDrawn = async () => (await call('meshInventory')).filter((x) => x.unit === 'pillars').reduce((n, x) => n + (x.visibleCount ?? 0), 0);
    let waited = 0;
    while ((await hallDrawn()) === 0 && waited < 600) { await e.step(8, 4); waited += 8; }
    const hallMeshes = await hallDrawn();
    check(`${label} | the hall is drawn before the first turn`, hallMeshes > 0, `${hallMeshes} meshes of the hall drawn after ${waited} tick(s) in the session`);
    const d0 = await drawn();
    const r0 = await e.report(); const m0 = await mech();
    check(`${label} | before any turn`, r0.presenting === true && d0.legs.join() === '0' && m0.sunBeamHitsSeal === false, `presenting ${r0.presenting}, eyes ${r0.eyes}; legs drawn ${d0.legs.join('/')}; beam on the seal ${m0.sunBeamHitsSeal}`);
    const legs = []; const seal = []; const acts = []; const maps = new Set();
    for (let i = 0; i < 4; i += 1) {
      await e.place(STANDS[i][0], STANDS[i][1]);
      await w.lookAt([MIRRORS[i][0], -2.0, MIRRORS[i][1]]);
      let action;
      if (by === 'key') {
        action = (await call('interact')).action;
      } else {
        const r = await e.report();
        const dx = MIRRORS[i][0] - r.walker.x; const dz = MIRRORS[i][1] - r.walker.z; const d = Math.hypot(dx, dz) || 1;
        await w.hand('right', [r.walker.x + (0.4 * dx) / d, r.walker.y + 1.0, r.walker.z + (0.4 * dz) / d]);
        const got = await w.grip('right', 1);
        action = got.map((g) => g.action).join('+') || 'none';
        await w.grip('right', 0);
      }
      const d = await drawn();
      const m = await mech();
      acts.push(action); legs.push(d.legs.join('/')); seal.push(m.sunBeamHitsSeal === true); d.map.forEach((h) => maps.add(h));
      console.log(`     | ${label} | mirror ${i + 1} | ${action} | mirrors ${JSON.stringify(m.mirrorsAligned)} | legs drawn ${d.legs.join('/')} in ${d.calls} call(s) | beam on the seal ${m.sunBeamHitsSeal}`);
    }
    check(`${label} | each turn its own action`, acts.join() === 'align_mirror,align_mirror,align_mirror,align_four_mirrors', acts.join(', '));
    check(`${label} | the beam runs one mirror on at each turn`, legs.join() === '1,2,3,4', `legs drawn ${legs.join(', ')}`);
    check(`${label} | the seal lights only when the path is whole`, seal.join() === 'false,false,false,true', `beam on the seal ${seal.join(', ')}`);
    check(`${label} | the beam is drawn ${refuse ? 'from the legs made in code' : 'with the baked map'}`, maps.size === 1 && [...maps][0] === (refuse ? 0 : 1), `baked map ${[...maps].map((h) => (h > 0.5 ? 'on' : 'off')).join('/')}`);
    printRow(`${label} | after the fourth turn`, await call('meshInventory'), true, refuse);
    await e.step(184, 4);
    const md = await mech(); const dd = await drawn();
    check(`${label} | the far door 3 s after the fourth turn`, md.pillarsFarDoorOpenProgress === 1 && dd.legs.join() === '4', `door asked open ${md.pillarsFarDoorOpenProgress}; legs drawn ${dd.legs.join('/')}`);
    await e.mech({ escapeActive: true });
    const dn = await drawn();
    const night = (await call('meshInventory')).find((x) => x.unit === 'pillars' && x.resolvedPartId === ROW);
    check(`${label} | the night of the escape`, dn.legs.join() === '0' && night?.visibleCount === 0, `legs drawn ${dn.legs.join('/')}; row drawn ${night?.visibleCount}, flagged and drawn ${night?.visibleStandInCount}`);
    await e.mech({ escapeActive: false });
    const dday = await drawn();
    check(`${label} | day again`, dday.legs.join() === '4', `legs drawn ${dday.legs.join('/')}`);
    // the time of a session frame with the four legs drawn: 30 frames, one tick each, by this machine's clock
    await w.lookAt(SEAL);
    await e.step(4, 1);
    const t0 = Date.now();
    await e.step(30, 1);
    console.log(`     | ${label} | session frame ${((Date.now() - t0) / 30).toFixed(1)} ms mean of 30 with 4 legs drawn (software drawing, two eyes, emulator: not a number from a headset)`);
  } finally {
    await e.close();
  }
}
if (!a['no-session']) {
  await session('files served', 'controller squeeze', false);
  await session('files served', 'key', false);
  await session('files refused', 'controller squeeze', true);
}

console.log(bad === 0 ? 'RESULT: every check holds' : `RESULT: ${bad} check(s) FAILED`);
process.exit(bad === 0 ? 0 : 1);
