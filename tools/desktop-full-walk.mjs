#!/usr/bin/env node
// Order 495iu (Ruling 128): a whole play with DESKTOP KEYS on the live page, unseeded, from Dig Camp through
// Areas 1..9 and back out to the canyon mouth: W / Shift to walk and run, mouse drag to turn, E to act.
// Moved here from the measurer's branch (job 494xa, tools/measure-494xa/desktop-full-walk.mjs); the route and
// every press are unchanged. Areas 1 to 5 are this repository's own runAreas1To5Desktop
// (tools/pillars-three-way-walk.mjs, unchanged); Areas 5 to 8 and the escape follow the stand points and the
// route of the headset drive (tools/emulator-full-playthrough-494tc.mjs), pressed with E instead of a hand.
// It exists because the repository had no desktop-keys drive past the Hall of Pillars' far door.
//   - NO place(), NO state patches, NO test clock: the page runs on its own clock, as for a visitor at a desktop
//   - it changes nothing in the game and draws nothing on any picture
//
// Usage:
//   node tools/desktop-full-walk.mjs                 page 320x180 (the size of the repository's emulator runs)
//   node tools/desktop-full-walk.mjs --size=1280x720 another page size (or DTE_W and DTE_H)
//   DTE_GALLERY_TORCHES=1 node tools/desktop-full-walk.mjs   also lights the 16 Gallery wall torches
// The page is opened with ?mode=live&tier=rough, as every drive of this repository does. The drawing path is the one
// tools/lib/browser.mjs gives (software drawing unless its flag list is changed by the caller).
// Prints one line per step (PASS or STOP), then SUMMARY and RESULT; writes out/work/495iu/run-desktop.json.
// The SUMMARY names what was READ BACK from the page itself, never the switch: window (innerWidth x innerHeight), the
// game's canvas (drawing size and size on the page), tier, renderer; then the game ticks and the route time (ticks /
// tick rate). The renderer is read twice: from the page's own info() where it gives one, and after the walk from a
// canvas that is never put on the page (its context is given back at once), so nothing of the game is touched.
// Exit 0 only when the canyon mouth was reached with 0 page errors.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadConfig } from './lib/config.mjs';
import { launch } from './lib/browser.mjs';
import { serveDist } from './lib/serve.mjs';
import { runAreas1To5Desktop } from './pillars-three-way-walk.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = join(ROOT, 'out', 'work', '495iu');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const f3 = (v) => Math.round(v * 1000) / 1000;
const config = loadConfig({ quiet: true });
const HZ = config.clock.tickHz;
const layout = JSON.parse(readFileSync(join(ROOT, 'world', 'layout.json'), 'utf8'));
const areaOf = (id) => layout.areas.find((x) => String(x.id) === String(id));
const solidOf = (areaId, re) => areaOf(areaId).solids.find((s) => re.test(s.name));
const P5 = areaOf(5).path.map((s) => s.p);
const BASIN = solidOf(5, /^Small oil basin/).centre;
const CHAIN = solidOf(5, /^Pull chain/).centre;
const BLADES = [1, 2, 3, 4].map((n) => solidOf(5, new RegExp(`^Bronze blade ${n}$`)));
const BASIN_STAND = [P5[2][0], P5[2][2]];
const CHAIN_STAND = [P5[3][0], P5[3][2]];
const SPAN_START = [P5[4][0], P5[4][2]];
const WAITS = [5, 6, 7, 8].map((i) => [P5[i][0], P5[i][2]]);
const FAR_LEDGE = [P5[9][0], P5[9][2]];
const CHAIN_LEN_M = 7.45;
const CLEAR_X_M = BLADES[0].size[0] / 2 + (config.walk?.bodyWidthM ? config.walk.bodyWidthM / 2 : 0.2) + 0.15;
const ESCAPE_WAYPOINTS = [
  [0, -103.5], [0, -102.5], [-1.8, -102.0], [-1.8, -99.5], [1.0, -97.0], [1.0, -93.5], [-1.2, -88.0], [-1.2, -83.0],
  [0, -72.0], [0, -69.5], [0, -64.5], [0, -55.0], [0, -52.0], [0, -27.5], [0, 2.5], [0, 9.0], [0, 22.0], [4.589, 29.0],
];

const out = { mode: 'desktop', steps: [], firstStop: null, completed: false, setBacks: 0 };
const t0 = Date.now();
const logStep = (area, step, ok, detail) => {
  out.steps.push({ area, step, ok, detail, wallS: Math.round((Date.now() - t0) / 100) / 10 });
  console.log(`494XA-DESKTOP | area ${area} | ${step} | ${ok ? 'PASS' : 'STOP'} | ${detail}`);
  if (!ok && !out.firstStop) out.firstStop = { area, step, detail };
};

const server = await serveDist();
const sizeArg = (process.argv.slice(2).find((a) => a.startsWith('--size=')) || '').slice('--size='.length);
const [askW, askH] = sizeArg ? sizeArg.split('x').map(Number) : [Number(process.env.DTE_W || 320), Number(process.env.DTE_H || 180)];
if (!(askW > 0 && askH > 0)) { console.error('Usage: node tools/desktop-full-walk.mjs [--size=WxH]'); process.exit(2); }
out.pageAsked = { width: askW, height: askH };
const b = await launch({ width: askW, height: askH });
const page = b.page;
const st = async () => {
  const s = await page.evaluate(() => { const s = window.__DTE__.state(); return { m: s.mechanisms, d: s.danger, stateId: s.stateId, areaId: String(s.areaId), walker: s.walker, inv: s.tools.inventory, tick: s.tick, msgs: (s.tools.doorSealMessages || []).map((x) => x.text) }; });
  return s;
};
const at = (s) => `pos=[${f3(s.walker.x)}, ${f3(s.walker.z)}] area=${s.areaId} state=${s.stateId}`;

async function turnTo(targetYaw) {
  const s = await page.evaluate(() => window.__DTE__.state().walker.yaw);
  let diff = targetYaw - s;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  const dx = -diff / 0.0025;
  if (Math.abs(dx) < 1) return;
  await page.evaluate((deltaX) => {
    const canvas = document.querySelector('canvas');
    canvas.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0, clientX: 160, clientY: 90 }));
    const steps = Math.max(1, Math.min(20, Math.ceil(Math.abs(deltaX) / 80)));
    for (let i = 0; i < steps; i++) window.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, movementX: deltaX / steps, movementY: 0 }));
    window.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, button: 0 }));
  }, dx);
  await sleep(40);
}
const face = async (x, z) => { const s = await st(); await turnTo(Math.atan2(-(x - s.walker.x), -(z - s.walker.z))); };
/** Walks (or runs) to [x, z] with W held, turning by mouse toward the point; `pollMs` is how often it looks. */
async function walkTo([tx, tz], { run = false, stop = 0.35, maxMs = 45_000, pollMs = 100, until = null } = {}) {
  const t = Date.now();
  let stuck = 0; let prevD = Infinity; let p = null;
  if (run) await page.keyboard.down('ShiftLeft');
  await page.keyboard.down('KeyW');
  try {
    for (;;) {
      p = await page.evaluate(() => { const s = window.__DTE__.state(); return { x: s.walker.x, z: s.walker.z, yaw: s.walker.yaw, areaId: String(s.areaId), stateId: s.stateId }; });
      const dx = tx - p.x; const dz = tz - p.z; const d = Math.hypot(dx, dz);
      if (d <= stop || (until && until(p))) break;
      if (Math.abs(prevD - d) < 0.004) { stuck++; if (stuck * pollMs >= 2500) break; } else stuck = 0;
      prevD = d;
      if (Date.now() - t > maxMs) break;
      await turnTo(Math.atan2(-dx, -dz));
      await sleep(pollMs);
    }
  } finally {
    await page.keyboard.up('KeyW');
    if (run) await page.keyboard.up('ShiftLeft');
    await sleep(50);
  }
  return { ...p, left: Math.hypot(tx - p.x, tz - p.z) };
}
/** Through a doorway that may be held shut while the next section loads: walks at it until through. */
async function throughDoor(point, { stop = 0.35, run = false, loops = 120 } = {}) {
  let g = null;
  for (let i = 0; i < loops; i++) {
    g = await walkTo(point, { stop, run, maxMs: 20_000 });
    if (g.left <= stop + 0.15) return g;
    await sleep(500);
  }
  return g;
}
/** Presses E until `done(state)` holds, at most `tries` times. Returns the last state. */
async function pressE(done, { tries = 12, gapMs = 300 } = {}) {
  let s = await st();
  for (let i = 0; i < tries && !done(s); i++) {
    await page.keyboard.press('KeyE');
    await sleep(gapMs);
    s = await st();
  }
  return s;
}
const waitFor = async (done, maxMs, gapMs = 200) => { const t = Date.now(); let s = await st(); while (!done(s) && Date.now() - t < maxMs) { await sleep(gapMs); s = await st(); } return s; };

// The 16 Gallery wall torches (world/layout.json: "Wall torch on pillar, left|right N"). With DTE_GALLERY_TORCHES=1
// the walker lights each with the carried torch (E within reach), which is what a careful visitor may do and what
// the 494tc route never does. Index as in src/world/gallery/spec.ts: left 0..7, right 8..15, by pillar.
const WALL_TORCHES = ['left', 'right'].flatMap((side, k) => areaOf(7).solids
  .filter((s) => new RegExp(`^Wall torch on pillar, ${side} \\d+$`).test(s.name))
  .sort((a, b) => b.centre[2] - a.centre[2])
  .map((s, i) => ({ index: k * 8 + i, side, x: s.centre[0], z: s.centre[2] })))
  .sort((a, b) => b.z - a.z || a.x - b.x);
const LIGHT_TORCHES = process.env.DTE_GALLERY_TORCHES === '1';
const torchLog = [];
async function lightWallTorches() {
  for (const t of WALL_TORCHES) {
    let s = await st();
    if (s.m.scorpionEmerged && !s.m.scorpionDefeated) return false; // the fight first; the rest after it
    if (s.m.galleryTorchesLit[t.index]) continue;
    await walkTo([Math.sign(t.x) * 1.6, t.z], { stop: 0.3, maxMs: 15_000 });
    s = await st();
    if (s.m.scorpionEmerged && !s.m.scorpionDefeated) return false;
    await face(t.x, t.z);
    const tPage = await page.evaluate(() => performance.now());
    await page.keyboard.press('KeyE');
    await sleep(700); // long enough for the frames after the new light to be drawn and timed
    s = await st();
    torchLog.push({ index: t.index, side: t.side, z: t.z, lit: s.m.galleryTorchesLit[t.index] === true, pageMs: Math.round(tPage), litCount: s.m.galleryTorchesLit.filter(Boolean).length });
  }
  return true;
}

// What the page itself says about its size, tier and renderer. `probe` also asks a canvas that is never put on the page.
async function readPage(probe) {
  return page.evaluate((withProbe) => {
    const c = document.querySelector('canvas');
    let info = null;
    try { info = typeof window.__DTE__?.info === 'function' ? window.__DTE__.info() : null; } catch { /* no info() in this mode */ }
    let probed = null;
    if (withProbe) {
      try {
        const g = document.createElement('canvas').getContext('webgl2');
        const x = g.getExtension('WEBGL_debug_renderer_info');
        probed = String(x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER));
        g.getExtension('WEBGL_lose_context')?.loseContext();
      } catch (e) { probed = `not read: ${e?.message ?? e}`; }
    }
    return {
      width: window.innerWidth, height: window.innerHeight, devicePixelRatio: window.devicePixelRatio,
      canvas: c ? { width: c.width, height: c.height, onPageWidth: c.clientWidth, onPageHeight: c.clientHeight } : null,
      tierInAddress: new URLSearchParams(location.search).get('tier'),
      tier: info?.tier ?? null, format: info?.format ?? null, code: info?.hashes?.code ?? null,
      renderer: info?.gl?.renderer ?? info?.renderer ?? info?.caps?.unmaskedRenderer ?? null,
      rendererProbed: probed,
    };
  }, probe);
}

try {
  await page.goto(`${server.url}?mode=live&tier=rough`, { timeout: 0 }); // no limit: a throttled link may need minutes
  await page.evaluate(() => window.__DTE__.ready);
  out.pageRead = await readPage(false);
  console.log(`494XA-DESKTOP | PAGE_READ | ${JSON.stringify(out.pageRead)}`);
  const legs = await runAreas1To5Desktop(page, { checkRelease: true, log: (...a) => console.log(`494XA-DESKTOP | ${a.join(' | ').slice(0, 260)}`) });
  let s = await st();
  logStep('4', 'areas_1_to_5', legs.farDoorOpened?.passedThroughOk === true, `${at(s)} torch=${s.inv.torch.location} lit=${s.inv.torch.lit} prybar=${s.inv.prybar.location}`);
  if (!legs.farDoorOpened?.passedThroughOk) throw new Error('STOP at Area 4 far door');

  // ---- Area 5: Blade Bridge ----
  await walkTo(BASIN_STAND, { stop: 0.25 });
  await face(BASIN[0], BASIN[2]);
  s = await pressE((x) => x.m.bridgeOilBasinLit);
  s = await waitFor((x) => x.m.bridgeGutterFireProgress >= 1, 12_000);
  logStep('5', 'bridge_basin_lit', s.m.bridgeOilBasinLit === true, `lit=${s.m.bridgeOilBasinLit} fire=${f3(s.m.bridgeGutterFireProgress)} ${at(s)}`);
  if (!s.m.bridgeOilBasinLit) throw new Error('STOP at Area 5 bridge_basin_lit');
  await walkTo(CHAIN_STAND, { stop: 0.25 });
  await face(CHAIN[0], CHAIN[2]);
  s = await pressE((x) => x.m.bridgeChainPulled);
  s = await waitFor((x) => x.m.bridgeSwingProgress >= 1, 15_000);
  logStep('5', 'bridge_chain_pulled', s.m.bridgeChainPulled === true && s.m.bridgeSwingProgress >= 1, `pulled=${s.m.bridgeChainPulled} swing=${f3(s.m.bridgeSwingProgress)}`);
  if (!(s.m.bridgeChainPulled && s.m.bridgeSwingProgress >= 1)) throw new Error('STOP at Area 5 bridge_chain_pulled');
  {
    const sb0 = s.d.setBackCount;
    const tCross = Date.now();
    while (Date.now() - tCross < 180_000) {
      s = await st();
      if (s.walker.z <= FAR_LEDGE[1] + 0.3) break;
      // the next blade ahead of the walker: wait before it until it has swung clear and is still swinging away
      const i = WAITS.findIndex((wp, k) => s.walker.z > BLADES[k].centre[2] + 0.05);
      if (i < 0) { await walkTo(FAR_LEDGE, { stop: 0.15, pollMs: 30 }); continue; }
      if (s.walker.z > SPAN_START[1] + 0.3) await walkTo(SPAN_START, { stop: 0.15, pollMs: 30 });
      await walkTo(WAITS[i], { stop: 0.1, pollMs: 30 });
      await face(0, BLADES[i].centre[2]);
      const blade = async () => Math.abs(Math.sin((await page.evaluate((k) => window.__DTE__.state().mechanisms.bladeAnglesRad[k], i))) * CHAIN_LEN_M);
      let before = await blade(); const tw = Date.now();
      while (Date.now() - tw < 12_000) {
        await sleep(30);
        const x = await blade();
        if (x >= CLEAR_X_M && x > before) break;
        before = x;
      }
      await walkTo(i < 3 ? WAITS[i + 1] : FAR_LEDGE, { stop: 0.1, pollMs: 30 });
    }
    await walkTo([0, -64.0], { stop: 0.25 });
    await throughDoor([0, -65.5], { stop: 0.3 });
    s = await st();
    const ok = s.areaId === '6' || s.walker.z <= -64.5;
    logStep('5', 'bridge_crossed', ok, `${at(s)} bridgeSetBacks=${s.d.setBackCount - sb0}`);
    if (!ok) throw new Error('STOP at Area 5 bridge_crossed');
  }

  // ---- Area 6: Key Room ----
  await walkTo([0, -67.5], { stop: 0.25 });
  await face(-0.5, -67.2);
  s = await pressE((x) => x.m.keyRoomTrapActive === true, { tries: 16 });
  logStep('6', 'take_key', s.m.keyRoomTrapActive === true, `trap=${s.m.keyRoomTrapActive} keyLoc=${s.inv.key.location} ${at(s)}`);
  if (!s.m.keyRoomTrapActive) throw new Error('STOP at Area 6 take_key');
  await walkTo([-1.4, -68.8], { stop: 0.25 });
  await face(-1.9, -68.8);
  s = await pressE((x) => x.m.keyRoomGearsJammed === true);
  logStep('6', 'jam_gears', s.m.keyRoomGearsJammed === true, `jammed=${s.m.keyRoomGearsJammed} prybar=${s.inv.prybar.location}`);
  if (!s.m.keyRoomGearsJammed) throw new Error('STOP at Area 6 jam_gears');
  s = await waitFor((x) => x.m.keyRoomDoorDropProgress <= 0, 12_000);
  s = await pressE((x) => x.inv.prybar.location !== 'gear_recess', { tries: 16, gapMs: 400 });
  logStep('6', 'pull_prybar_from_gears', s.inv.prybar.location !== 'gear_recess', `prybar=${s.inv.prybar.location} drop=${f3(s.m.keyRoomDoorDropProgress)}`);
  if (s.inv.prybar.location === 'gear_recess') throw new Error('STOP at Area 6 pull_prybar_from_gears');
  await walkTo([0, -69.2], { stop: 0.25 });
  await throughDoor([0, -72.0], { stop: 0.3 });
  s = await st();
  logStep('6', 'exit_keyroom', s.areaId === '7', at(s));
  if (s.areaId !== '7') throw new Error('STOP at Area 6 exit_keyroom');

  // ---- Area 7: Gallery of Kings and the scorpion ----
  {
    const sb0 = s.d.setBackCount;
    if (LIGHT_TORCHES) await lightWallTorches();
    else await walkTo([-1.2, -85.0], { stop: 0.4, run: true });
    await walkTo([0, -95.2], { stop: 0.4, run: true });
    let strikes = 0; let loops = 0; let lastHits = 0;
    s = await st();
    const tFight = Date.now();
    while (!s.m.scorpionDefeated && Date.now() - tFight < 240_000) {
      loops++;
      if (!s.m.scorpionEmerged) { await walkTo([0, -95.2], { stop: 0.4, run: true, maxMs: 8000 }); await sleep(350); s = await st(); continue; }
      const sp = s.m.scorpionPosition ?? [0, -3.5, -96.0];
      await walkTo([sp[0], Math.min(-72.5, sp[2] + 1.5)], { stop: 0.4, run: true, maxMs: 8000 });
      s = await st();
      const sp2 = s.m.scorpionPosition ?? sp;
      await face(sp2[0], sp2[2]);
      await page.keyboard.press('KeyE');
      await sleep(250);
      s = await st();
      if ((s.m.scorpionHitsTaken ?? 0) > lastHits) { strikes += s.m.scorpionHitsTaken - lastHits; lastHits = s.m.scorpionHitsTaken; }
    }
    logStep('7', 'scorpion_defeated', s.m.scorpionDefeated === true, `defeated=${s.m.scorpionDefeated} strikes=${strikes} loops=${loops} fightSetBacks=${s.d.setBackCount - sb0} ${at(s)}`);
    if (!s.m.scorpionDefeated) throw new Error('STOP at Area 7 scorpion_defeated');
    if (LIGHT_TORCHES) {
      await lightWallTorches();
      s = await st();
      out.wallTorches = { lit: s.m.galleryTorchesLit.filter(Boolean).length, of: s.m.galleryTorchesLit.length, presses: torchLog };
      logStep('7', 'wall_torches', true, `lit=${out.wallTorches.lit} of ${out.wallTorches.of} presses=${torchLog.length}`);
    }
    await throughDoor([0, -104.5], { stop: 0.3, run: true });
    await throughDoor([-0.25, -105.4], { stop: 0.25 });
    s = await st();
    logStep('7', 'enter_burial', s.areaId === '8', at(s));
    if (s.areaId !== '8') throw new Error('STOP at Area 7 enter_burial');
  }

  // ---- Area 8: Burial Chamber ----
  await face(-0.25, -106.4);
  s = await pressE((x) => x.m.burialOilLit === true);
  logStep('8', 'light_burial_oil', s.m.burialOilLit === true, `burialOilLit=${s.m.burialOilLit} state=${s.stateId}`);
  if (!s.m.burialOilLit) throw new Error('STOP at Area 8 light_burial_oil');
  await walkTo([0, -108.5], { stop: 0.2 });
  await face(0, -109.2);
  s = await pressE((x) => x.m.sarcophagusUnlocked === true);
  logStep('8', 'unlock_sarcophagus', s.m.sarcophagusUnlocked === true, `unlocked=${s.m.sarcophagusUnlocked} key=${s.inv.key.location}`);
  if (!s.m.sarcophagusUnlocked) throw new Error('STOP at Area 8 unlock_sarcophagus');
  await walkTo([-1.312, -110.25], { stop: 0.2 });
  await face(-0.75, -110.25);
  s = await pressE((x) => x.m.sarcophagusLidOpenProgress > 0);
  s = await waitFor((x) => x.m.sarcophagusLidOpenProgress >= 0.99, 15_000);
  logStep('8', 'push_sarcophagus_lid', s.m.sarcophagusLidOpenProgress >= 0.99, `lidOpen=${f3(s.m.sarcophagusLidOpenProgress)}`);
  if (s.m.sarcophagusLidOpenProgress < 0.99) throw new Error('STOP at Area 8 push_sarcophagus_lid');
  await walkTo([-1.312, -111.0], { stop: 0.2 });
  await face(-0.6, -111.0);
  {
    // The mask pickup: every press is timed on the page's own clock, so the wait is first press -> mask in the hand.
    const presses = []; let refused = 0;
    const tMask = Date.now();
    s = await st();
    while (!s.m.escapeActive && Date.now() - tMask < 300_000) {
      const tPage = await page.evaluate(() => performance.now());
      await page.keyboard.press('KeyE');
      await sleep(120);
      s = await st();
      presses.push(Math.round(tPage));
      if (!s.m.escapeActive) { if (s.msgs.some((t) => /hold a moment/.test(t))) refused++; await sleep(380); }
    }
    const tIn = await page.evaluate(() => performance.now());
    out.mask = { presses: presses.length, refusedPresses: refused, firstPressPageMs: presses[0], acceptedPressPageMs: presses[presses.length - 1], seenInHandPageMs: Math.round(tIn), maskLoc: s.inv.mask.location };
    logStep('8', 'lift_mask', s.m.escapeActive === true, `escapeActive=${s.m.escapeActive} maskLoc=${s.inv.mask.location} presses=${presses.length} refused=${refused} firstPressToAcceptedMs=${presses[presses.length - 1] - presses[0]}`);
    if (!s.m.escapeActive) throw new Error('STOP at Area 8 lift_mask');
  }

  // ---- The escape, run back out to the canyon mouth ----
  {
    const sb0 = s.d.setBackCount;
    for (let pass = 0; pass < 3 && s.stateId !== 'escape_canyon_mouth'; pass++) {
      for (const pt of ESCAPE_WAYPOINTS) {
        s = await st();
        if (s.stateId === 'escape_canyon_mouth') break;
        if (pass > 0 && s.walker.z > pt[1] + 0.5) continue; // already past this point (after a set-back: start from where the walker stands)
        await walkTo(pt, { stop: 0.45, run: true, maxMs: 45_000, until: (p) => p.stateId === 'escape_canyon_mouth' });
      }
      s = await st();
    }
    const ok = s.stateId === 'escape_canyon_mouth';
    logStep('9', 'escape_canyon_mouth', ok, `${at(s)} escapeSetBacks=${s.d.setBackCount - sb0}`);
    out.completed = ok;
    await sleep(3000);
  }
  s = await st();
  out.setBacks = s.d.setBackCount; out.gameTicks = s.tick;
  out.gameSeconds = f3((s.tick ?? 0) / HZ);
} catch (err) {
  out.error = String(err?.message ?? err).slice(0, 400);
  try { const s = await st(); out.last = at(s); out.setBacks = s.d.setBackCount; out.gameTicks = s.tick; out.gameSeconds = f3((s.tick ?? 0) / HZ); } catch { /* page gone */ }
  console.log(`494XA-DESKTOP | ERROR | ${out.error} | ${out.last}`);
} finally {
  out.wallSeconds = Math.round((Date.now() - t0) / 100) / 10;
  try { out.pageReadAtEnd = await Promise.race([readPage(true), sleep(15000).then(() => null)]); } catch { /* page gone */ }
  out.pageErrors = b.consoleLines ? b.consoleLines.filter((l) => l.startsWith('[pageerror]')).length : null;
  console.log(`494XA-DESKTOP | SUMMARY | completed=${out.completed} | setBacks=${out.setBacks} | ticks=${out.gameTicks ?? null} | gameS=${out.gameSeconds ?? null} | wallS=${out.wallSeconds} | pageErrors=${out.pageErrors} | page=${out.pageRead ? `${out.pageRead.width}x${out.pageRead.height}` : 'not read'} | canvas=${out.pageRead?.canvas ? `${out.pageRead.canvas.width}x${out.pageRead.canvas.height}` : 'not read'} | tier=${out.pageRead?.tier ?? `${out.pageRead?.tierInAddress ?? 'not read'} (address)`} | renderer=${out.pageReadAtEnd?.renderer ?? out.pageReadAtEnd?.rendererProbed ?? 'not read'} | pageAtEnd=${out.pageReadAtEnd ? `${out.pageReadAtEnd.width}x${out.pageReadAtEnd.height}` : 'not read'} | mask=${JSON.stringify(out.mask || null)}`);
  console.log(`494XA-DESKTOP | RESULT | ${JSON.stringify(out).slice(0, 6000)}`);
  try { mkdirSync(OUT_DIR, { recursive: true }); writeFileSync(join(OUT_DIR, 'run-desktop.json'), JSON.stringify(out, null, 2)); } catch (e) { console.log(`494XA-DESKTOP | result file not written | ${e?.message ?? e}`); }
  await Promise.race([b.browser.close(), sleep(15000)]);
  await server.close();
}
process.exit(out.completed && out.pageErrors === 0 ? 0 : 1);
