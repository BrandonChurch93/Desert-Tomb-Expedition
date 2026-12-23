#!/usr/bin/env node
// The Entry Ramp's steps by desktop keys on the built page, live play, no session: real key events (W, Shift, E)
// and a mouse drag to look, the page's own clock (a machine that draws by software runs the game slower than
// real time; at most 4 ticks a drawn frame). Nothing is set by the run: the walker walks from the camp's start.
// Measure only: reads window.__DTE__.state(); no picture is saved or opened; no file of the repo is changed; the
// record goes to out/work/ramp-three/keys-<label>.json (git-ignored) and the rows to the console.
//
//   node tools/ramp-keys-page.mjs <label>
//   RAMP_NOFRESH=1  serve dist/ as built (work in src/ in the meantime does not change the page under test)
//   RAMP_WATCH=1    Ruling 538rp: also read the scene at every drawing for the ramp's code-made fallback meshes
//   RAMP_MBIT=5     hold the link to that many Mbit/s with the cache off (a cold link)
//
// Machine note: one browser-backed run at a time; read MemAvailable first (about 3,000 MB wanted).
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './lib/browser.mjs';
import { serveDist } from './lib/serve.mjs';

const label = process.argv[2] ?? 'run';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const f3 = (v) => Math.round(v * 1000) / 1000;
const out = { label, rows: [] };
const row = (step, ok, value) => { out.rows.push({ step, kind: 'desktop keys', ok, value }); console.log(`KEYS | ${step} | desktop keys | ${ok === null ? 'NOTE' : ok ? 'PASS' : 'FAIL'} | ${value}`); };

const STONE = { centre: [0.45, -0.914, -7.797], size: [1.4, 0.12, 0.9] };
const STONE_EDGE = [0.45, -6.549];
const TORCH_FIRE = [[-2.15, 0.819, -15.219], [2.15, 0.198, -20.18], [-2.15, -0.422, -25.142]];
const torchSpot = (i) => [TORCH_FIRE[i][0] > 0 ? TORCH_FIRE[i][0] - 0.7 : TORCH_FIRE[i][0] + 0.7, TORCH_FIRE[i][2]];
const dStone = (w) => Math.hypot(w.x - STONE.centre[0], w.z - STONE.centre[2]);

// RAMP_NOFRESH=1: serve dist/ as built (its recorded code hash is printed), so that work in src/ in the meantime
// does not change the page under test.
const server = await serveDist(process.env.RAMP_NOFRESH === '1' ? { ensureFresh: false } : {});
out.code = server.code;
console.log(`KEYS | dist/ code ${server.code}${server.rebuilt ? ' (rebuilt)' : ''}`);
const b = await launch({ width: 320, height: 180 });
const page = b.page;
// ---- Ruling 538rp: can a code-made fallback mesh of the ramp be drawn in play? RAMP_WATCH=1 reads the scene at
// every drawing; RAMP_MBIT=<n> holds the link to n Mbit/s with the cache off (a cold link).
const WATCH = process.env.RAMP_WATCH === '1';
const MBIT = process.env.RAMP_MBIT ? Number(process.env.RAMP_MBIT) : null;
out.watch = WATCH; out.mbit = MBIT;
if (MBIT) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Network.emulateNetworkConditions', { offline: false, downloadThroughput: (MBIT * 1e6) / 8, uploadThroughput: (MBIT * 1e6) / 8, latency: 20 });
}
if (WATCH) {
  // The page's own mesh list names rows by part id, not by mesh name, so it cannot tell a mesh made in code from
  // the made one beside it (found 21:31 on Dec 22: the first cut of this watcher read that list and saw nothing).
  // This one reads the scene itself: three.js tells `__THREE_DEVTOOLS__` of every Scene it makes, and the scene's
  // renderer's render call is read at every drawing. A mesh is drawn if it and every parent up to the scene
  // being drawn are visible. Nothing of the page is changed by this.
  await page.addInitScript(() => {
    const NAMES = ['ramp_floor_limestone', 'ramp_sand_drifts', 'ramp_edge_rubble', 'ramp_ceiling_corbelled', 'ramp_walls_painted', 'ramp_foot_wall', 'ramp_hieroglyph_friezes', 'ramp_trap_stone', 'ramp_dart_holes', 'ramp_brazier_embers', 'ramp_hardware_bronze', 'ramp_hardware_iron', 'ramp_flames_core', 'ramp_flames_outer', 'ramp_cobwebs'];
    const rec = { frames: 0, loadingFrames: 0, scenes: 0, renderers: 0, framesDrew: 0, framesShown: 0, rafSamples: 0, rafSamplesShown: 0, sameNameMade: {}, draws: 0, drawsRampInScene: 0, drawsRampShown: 0, drawsFallbackInScene: 0, maxFallbacksInScene: 0, namesSeenInScene: {}, drawsFallbackOwnVisible: 0, ownVisibleByName: {}, drawsShown: 0, shownByName: {}, firstShown: null, loadingGoneAtS: null, rampFirstInSceneAtS: null, rampFirstShownAtS: null, groupReadyAtS: null, error: null };
    window.__RAMP_REC__ = rec;
    const scenes = [];
    const hub = new EventTarget();
    // three.js tells of every Scene and of the renderer as each is made. The drawing itself is read at the
    // renderer's own render call (the page sets the scene's onBeforeRender itself, src/core/engine.ts:593, so a
    // hook there is lost).
    const renderers = [];
    hub.addEventListener('observe', (e) => {
      const o = e.detail;
      if (o && o.isScene) { scenes.push(o); rec.scenes = scenes.length; }
      if (o && o.isWebGLRenderer) { renderers.push(o); rec.renderers = renderers.length; }
    });
    const hookRenderers = () => {
      for (const r of renderers) {
        const cur = r.render;
        if (typeof cur !== 'function' || cur.__k7 === true) continue;
        const wrapped = function (scene, camera) { if (scene && scene.isScene) sample(scene, true); return cur.call(this, scene, camera); };
        wrapped.__k7 = true;
        r.render = wrapped;
      }
    };
    window.__THREE_DEVTOOLS__ = hub;
    let ramp = null;
    let frameShown = false; let frameDrew = false;
    const sample = (scene, atDraw) => {
      try {
        const t = performance.now() / 1000;
        let top = ramp; while (top && top.parent) top = top.parent;
        if (!ramp || top !== scene) { const g = scene.getObjectByName('area_3_ramp'); if (g) ramp = g; else if (top !== scene) return; }
        if (!ramp) return;
        top = ramp; while (top.parent) top = top.parent;
        if (top !== scene) return;
        if (!atDraw) rec.rafSamples += 1; else { rec.draws += 1; frameDrew = true; }
        rec.drawsRampInScene += 1;
        if (rec.rampFirstInSceneAtS === null) rec.rampFirstInSceneAtS = t;
        let rampShown = true; for (let p = ramp; p; p = p.parent) if (!p.visible) { rampShown = false; break; }
        if (rampShown) { rec.drawsRampShown += 1; if (rec.rampFirstShownAtS === null) rec.rampFirstShownAtS = t; }
        const d = window.__DTE__;
        if (rec.groupReadyAtS === null && d && d.deferredLoadStatus) { const g = d.deferredLoadStatus().find((x) => x.id === 'ramp_corridors'); if (g && g.ready) rec.groupReadyAtS = t; }
        let inScene = 0; let own = 0; const shown = [];
        ramp.traverse((o) => {
          // made in code by the unit's own tagMesh (src/world/ramp/geometry.ts): the made stone has the same name
          if (!NAMES.includes(o.name) || !(o.isMesh || o.isPoints || o.isSprite)) return;
          if (!o.userData || o.userData.solidName !== o.name) { rec.sameNameMade[o.name] = (rec.sameNameMade[o.name] || 0) + 1; return; }
          inScene += 1; rec.namesSeenInScene[o.name] = (rec.namesSeenInScene[o.name] || 0) + 1;
          if (o.visible) { own += 1; rec.ownVisibleByName[o.name] = (rec.ownVisibleByName[o.name] || 0) + 1; }
          let drawn = true; for (let p = o; p; p = p.parent) if (!p.visible) { drawn = false; break; }
          if (drawn) shown.push(o.name);
        });
        if (inScene) rec.drawsFallbackInScene += 1;
        if (inScene > rec.maxFallbacksInScene) rec.maxFallbacksInScene = inScene;
        if (own) rec.drawsFallbackOwnVisible += 1;
        if (shown.length) {
          rec.drawsShown += 1; if (atDraw) frameShown = true; else rec.rafSamplesShown += 1;
          for (const n of shown) rec.shownByName[n] = (rec.shownByName[n] || 0) + 1;
          if (rec.firstShown === null) { const s = d && d.state ? d.state() : null; rec.firstShown = { atS: t, loading: !!document.getElementById('loading'), names: shown, areaId: s ? s.areaId : null, z: s ? s.walker.z : null }; }
        }
      } catch (err) { rec.error = String(err && err.message ? err.message : err).slice(0, 200); }
    };
    const loop = () => {
      rec.frames += 1;
      if (document.getElementById('loading')) rec.loadingFrames += 1; else if (rec.loadingGoneAtS === null) rec.loadingGoneAtS = performance.now() / 1000;
      if (frameDrew) rec.framesDrew += 1;
      if (frameShown) rec.framesShown += 1;
      frameDrew = false; frameShown = false;
      // a second reading, between drawings, in case a hook of the page ever drops the one above
      for (const scene of scenes) sample(scene, false);
      hookRenderers();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  });
}
const watchRow = async (where) => {
  if (!WATCH) return;
  const r = await page.evaluate(() => window.__RAMP_REC__);
  out.watchAt = out.watchAt ?? {}; out.watchAt[where] = r;
  const names = Object.keys(r.shownByName);
  const seen = Object.keys(r.namesSeenInScene).length;
  const f1 = (v) => (v === null || v === undefined ? 'never' : `${Math.round(v * 10) / 10} s`);
  const made = Object.keys(r.sameNameMade);
  if (!(r.drawsShown === 0 && !r.error && r.draws > 0)) out.watchFailed = true;
  console.log(`KEYS | fallback meshes drawn, ${where}${MBIT ? `, cold link ${MBIT} Mbit/s` : ', warm'} | desktop keys | ${r.drawsShown === 0 && !r.error && r.draws > 0 ? 'PASS' : 'FAIL'} | scenes found ${r.scenes}, renderers ${r.renderers}; page frames ${r.frames} (loading screen up in ${r.loadingFrames}), ${r.framesDrew} of them with a drawing of the scene with the ramp's group in it; drawings read ${r.draws}, readings between drawings ${r.rafSamples}; readings with the ramp's group shown ${r.drawsRampShown}; with a fallback mesh made in code in the scene ${r.drawsFallbackInScene} (${seen} of the 15 names seen, at most ${r.maxFallbacksInScene} at once${made.length ? `; a made mesh of the same name, not counted: ${made.join(', ')}` : ''}); with a fallback's own visible flag on ${r.drawsFallbackOwnVisible}${Object.keys(r.ownVisibleByName).length ? ` (${Object.keys(r.ownVisibleByName).map((n) => `${n} ${r.ownVisibleByName[n]}`).join(', ')})` : ''}; readings with any of the 15 drawn ${r.drawsShown} (page frames ${r.framesShown}; between drawings ${r.rafSamplesShown})${names.length ? ` (${names.map((n) => `${n} ${r.shownByName[n]}`).join(', ')}; first ${JSON.stringify(r.firstShown)})` : ''}; loading screen gone at ${f1(r.loadingGoneAtS)}, ramp's group first in the scene at ${f1(r.rampFirstInSceneAtS)}, load group ready at ${f1(r.groupReadyAtS)}, ramp's group first shown at ${f1(r.rampFirstShownAtS)}${r.error ? `; watcher error ${r.error}` : ''}`);
};
const state = () => page.evaluate(() => {
  const s = window.__DTE__.state();
  const m = s.mechanisms;
  return {
    tick: s.tick, stateId: s.stateId, areaId: s.areaId, walker: { x: s.walker.x, y: s.walker.y, z: s.walker.z, yaw: s.walker.yaw },
    setBacks: s.danger.setBackCount, lastSetBack: s.danger.lastSetBack ? s.danger.lastSetBack.id : null,
    m: { door: m.tombDoorOpenProgress, stone: m.dartStonePressed, darts: m.dartsFired, firedAt: m.rampDartsFiredAtS, rearmAt: m.rampTrapRearmAtS, brazier: m.rampBrazierLit, torches: m.rampWallTorchesLit },
    torch: { location: s.tools.inventory.torch.location, lit: s.tools.inventory.torch.lit }, prybar: s.tools.inventory.prybar.location, disc: s.tools.inventory.disc ? s.tools.inventory.disc.location : null,
  };
});
const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
let dragSign = -1; // yaw change for a drag to the right: found at the start
const drag = async (px) => {
  let left = Math.round(px);
  while (left !== 0) {
    const step = Math.max(-140, Math.min(140, left));
    const x0 = step > 0 ? 20 : 300;
    await page.mouse.move(x0, 90);
    await page.mouse.down();
    await page.mouse.move(x0 + step, 90, { steps: 2 });
    await page.mouse.up();
    left -= step;
  }
};
/** Turns the view to `yaw` by mouse drags; returns the yaw reached. */
const lookTo = async (yaw) => {
  for (let i = 0; i < 6; i++) {
    const s = await state();
    const err = wrap(yaw - s.walker.yaw);
    if (Math.abs(err) < 0.012) return s.walker.yaw;
    await drag((err / 0.0025) * dragSign);
    await sleep(120);
  }
  return (await state()).walker.yaw;
};
const held = new Set();
const key = async (code, down) => { if (down && !held.has(code)) { await page.keyboard.down(code); held.add(code); } else if (!down && held.has(code)) { await page.keyboard.up(code); held.delete(code); } };
const stopKeys = async () => { await key('KeyW', false); await key('ShiftLeft', false); };
/** Walks by W (Shift to run) to within `stop` metres of [x, z], steering by mouse drags. */
const goTo = async (x, z, { run = false, stop = 0.2, until = null, maxTicks = 6000 } = {}) => {
  const s0 = await state();
  let best = Infinity; let bestTick = s0.tick; let s = s0;
  for (;;) {
    s = await state();
    const dx = x - s.walker.x; const dz = z - s.walker.z; const d = Math.hypot(dx, dz);
    if (d <= stop) break;
    if (until && until(s)) break;
    if (s.setBacks !== s0.setBacks) break;
    if (d < best - 0.01) { best = d; bestTick = s.tick; }
    if (s.tick - bestTick > 240 || s.tick - s0.tick > maxTicks) break; // held by a solid, or lost
    const err = wrap(Math.atan2(-dx, -dz) - s.walker.yaw);
    if (Math.abs(err) > 0.03) { if (Math.abs(err) > 0.25) await key('KeyW', false); await drag((err / 0.0025) * dragSign); }
    if (Math.abs(err) <= 0.25) { await key('KeyW', true); await key('ShiftLeft', run && d > 1.2); }
    await sleep(40);
  }
  await stopKeys();
  await sleep(250);
  const s1 = await state();
  return { ticks: s1.tick - s0.tick, left: Math.hypot(x - s1.walker.x, z - s1.walker.z), setBack: s1.setBacks !== s0.setBacks, s: s1 };
};
const pressE = async () => { await page.keyboard.press('KeyE'); await sleep(250); return state(); };
const waitTicks = async (n) => { const t0 = (await state()).tick; while ((await state()).tick - t0 < n) await sleep(100); };

try {
  await page.goto(`${server.url}?mode=live&tier=rough`);
  await page.evaluate(() => window.__DTE__.ready);
  while (await page.evaluate(() => !!document.getElementById('loading'))) await sleep(500);
  await sleep(1000);
  // the game's pace on this machine
  { const a = await state(); const t0 = Date.now(); await sleep(5000); const c = await state(); out.ticksPerSecond = f3((c.tick - a.tick) / ((Date.now() - t0) / 1000)); console.log(`KEYS | pace | ${out.ticksPerSecond} ticks a second of wall time (60 is real time)`); }
  // which way a drag turns
  { const a = await state(); await drag(40); await sleep(300); const c = await state(); const dy = wrap(c.walker.yaw - a.walker.yaw); dragSign = dy >= 0 ? 1 : -1; console.log(`KEYS | a 40 px drag to the right turns the view ${f3(dy)} rad`); }

  // ---- the camp and the canyon, by keys -----------------------------------------------------------------------------
  let g = await goTo(22.987, 54.946, { run: true });
  const picks = [];
  for (let i = 0; i < 3; i++) { const s = await pressE(); picks.push(`${s.torch.location}/${s.prybar}/${s.disc}`); }
  g = await goTo(24.795, 52.949, { run: true });
  let s = await pressE();
  row('camp: tools taken and the torch lit by the E key', s.torch.lit === true && s.prybar !== 'crate', `after each press torch/pry bar/disc: ${picks.join(' ; ')}; torch lit ${s.torch.lit}`);
  for (const [x, z] of [[4.589, 28.553], [0, 22], [0, 10], [0, 7], [0, 1.1]]) g = await goTo(x, z, { run: true });
  row('walk to the tomb door', g.left < 0.4 && g.s.setBacks === 0, `at [${f3(g.s.walker.x)}, ${f3(g.s.walker.z)}], area ${g.s.areaId}, set-backs ${g.s.setBacks}`);

  // ---- upper doorway ------------------------------------------------------------------------------------------------
  await lookTo(0);
  await key('KeyW', true); await key('ShiftLeft', true);
  await waitTicks(180);
  await stopKeys();
  s = await state();
  row('upper doorway, door shut: held', s.walker.z > 0.3 && s.areaId === '2' && s.m.door < 0.85, `W + Shift held 180 ticks at the slab: z ${f3(s.walker.z)} (slab face z 0.30), door ${f3(s.m.door)}`);
  const tE = (await state()).tick;
  s = await pressE();
  let waited = 0; let presses = 1;
  while (s.m.door < 0.85 && waited < 900) { await sleep(1000); waited += 1; s = await state(); if (s.m.door <= 0 && waited % 3 === 0) { s = await pressE(); presses += 1; } }
  await watchRow('to the door open');
  const doorTicks = s.tick - tE;
  g = await goTo(0, -2.4);
  row('upper doorway, door open: in', g.s.areaId === '3' && g.left < 0.4, `E at the seal (${presses} press${presses > 1 ? 'es' : ''}); slab down ${doorTicks} ticks later (door ${f3(s.m.door)}); walked in to z ${f3(g.s.walker.z)}, area ${g.s.areaId}`);

  // ---- the stone by foot, the darts ---------------------------------------------------------------------------------
  g = await goTo(STONE_EDGE[0], STONE_EDGE[1]);
  const before = g.s.setBacks;
  g = await goTo(STONE.centre[0], STONE.centre[2], { stop: 0.05 });
  s = g.s;
  row('pressure stone by foot', s.setBacks === before + 1 && s.lastSetBack === 'sb_ramp_dart' && Math.hypot(s.walker.x, s.walker.z) < 1.0 && s.areaId !== '4', `set-back ${s.lastSetBack}; walker a quarter second after the keys were let go [${f3(s.walker.x)}, ${f3(s.walker.y)}, ${f3(s.walker.z)}], state ${s.stateId}`);
  const fired = s.m.darts || s.m.firedAt !== null;
  await waitTicks(135);
  s = await state();
  row('darts', fired && !s.m.stone && !s.m.darts && s.m.rearmAt === null, `fired with the set-back: ${fired}; ready again 135 ticks later: ${!s.m.stone && !s.m.darts}`);

  // ---- the reach of the E key: brazier, then the stone --------------------------------------------------------------
  g = await goTo(STONE.centre[0], STONE.centre[2], { stop: 0.05, until: (q) => dStone(q.walker) < 2.45 });
  s = await pressE();
  const dBrazier = Math.hypot(s.walker.x - 1.85, s.walker.z + 5.396);
  row('brazier (extra) by the E key', s.m.brazier === true, `E at ${f3(dBrazier)} m from the brazier on the floor plan: lit ${s.m.brazier}, state ${s.stateId}`);
  const far = dStone(s.walker);
  s = await pressE();
  const farPressed = s.m.stone;
  let near = far; let nearPressed = farPressed;
  if (!farPressed) {
    g = await goTo(STONE.centre[0], STONE.centre[2], { stop: 0.05, until: (q) => dStone(q.walker) < 1.97 });
    near = dStone(g.s.walker);
    s = await pressE();
    nearPressed = s.m.stone;
  }
  row('reach: pry bar on the stone by the E key (walked up, nothing set)', far > 2.0 && !farPressed && near < 2.0 && nearPressed && s.setBacks === before + 1, `E at ${f3(far)} m from the stone's centre: ${farPressed ? 'pressed' : 'nothing'}; E at ${f3(near)} m: ${nearPressed ? 'pressed' : 'nothing'}; darts spent ${s.m.darts}`);
  g = await goTo(STONE.centre[0], STONE.centre[2], { stop: 0.2 });
  await waitTicks(60);
  s = await state();
  row('pressure stone by pry bar: then stood on it', Math.abs(s.walker.z - STONE.centre[2]) <= 0.45 && s.setBacks === before + 1, `stood on the stone 60 ticks at [${f3(s.walker.x)}, ${f3(s.walker.z)}]: no new set-back (set-backs ${s.setBacks}, the 1 is the foot's)`);

  // ---- the wall torches, the descent, the lower doorway, the climb --------------------------------------------------
  const yTop = s.walker.y; const tDown = s.tick;
  g = await goTo(0.45, -9.2);
  const lit = [];
  for (let i = 0; i < 3; i++) { g = await goTo(...torchSpot(i)); s = await pressE(); lit.push(s.m.torches.map((v) => (v ? 1 : 0)).join('')); }
  row('three wall torches', s.m.torches.every(Boolean), `E 0.7 m from each wall; lit after each press: ${lit.join(' ')}`);
  g = await goTo(0, -27.6);
  row('descent to the foot', g.left < 0.4 && g.s.areaId === '3' && g.s.setBacks === before + 1, `at [${f3(g.s.walker.x)}, ${f3(g.s.walker.y)}, ${f3(g.s.walker.z)}], ${f3(yTop - g.s.walker.y)} m lower than the stone, ${g.s.tick - tDown} ticks with the three stops; set-backs on the way down 0`);
  const a = await goTo(0, -28.9);
  const c = await goTo(0, -27.6);
  row('lower doorway: into the hall and back', a.s.areaId === '4' && c.s.areaId === '3', `to z ${f3(a.s.walker.z)} (area ${a.s.areaId}); back to z ${f3(c.s.walker.z)} (area ${c.s.areaId})`);
  const tUp = c.s.tick;
  for (const [x, z] of [[-0.9, -9.2], [-0.9, -6.5], [0, -2.4]]) g = await goTo(x, z, { run: true });
  row('climb (run)', Math.abs(g.s.walker.z + 2.4) < 0.4 && g.s.setBacks === before + 1, `W + Shift: ${g.s.tick - tUp} ticks (${f3((g.s.tick - tUp) / 60)} s of the game) to [${f3(g.s.walker.x)}, ${f3(g.s.walker.y)}, ${f3(g.s.walker.z)}]; set-backs on the climb 0`);
  await watchRow('whole run, camp to the ramp\'s foot and back up');
  out.pageErrors = b.consoleLines.filter((l) => l.startsWith('[pageerror]')).length;
  console.log(`KEYS | page errors | - | ${out.pageErrors === 0 ? 'PASS' : 'FAIL'} | ${out.pageErrors}`);
} catch (err) {
  out.error = String(err?.message ?? err).slice(0, 400);
  console.log(`KEYS | ERROR | - | FAIL | ${out.error}`);
} finally {
  const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'out', 'work', 'ramp-three');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `keys-${label}.json`), JSON.stringify(out, null, 1));
  await Promise.race([(async () => { await b.browser.close(); await server.close(); })(), sleep(15000)]);
}
process.exit(out.error || out.pageErrors || out.watchFailed || out.rows.some((r) => r.ok === false) ? 1 : 0);
