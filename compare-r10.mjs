#!/usr/bin/env node
// R10 matched comparison harness: real live desktop player eye (/?mode=live, real WASD/mouse/E/Q)
// and real full-expedition autopilot/film eye (/?mode=autopilot), plus capture-mode isolation check.
// Zero markings drawn on any image. Measures strictly from scene geometry & live projection.
import { spawn } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createServer } from 'vite';
import { chromium } from 'playwright';

const label = process.argv[2] || 'orig';
const worktree = resolve(process.argv[3] || '/tmp/plinth-key-wt');
const outDir = resolve('/home/user/workspace/repo/out/work/r10', label);
mkdirSync(outDir, { recursive: true });

function runFfmpeg(framesDir, outMp4, fps = 24) {
  return new Promise((res, rej) => {
    const p = spawn('ffmpeg', [
      '-y', '-framerate', String(fps),
      '-i', join(framesDir, 'f_%04d.png'),
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20',
      '-movflags', '+faststart', outMp4,
    ], { stdio: ['ignore', 'ignore', 'pipe'] });
    let err = '';
    p.stderr.on('data', (d) => { err += d.toString(); });
    p.on('close', (code) => (code === 0 ? res() : rej(new Error(`ffmpeg exit ${code}: ${err.slice(-300)}`))));
  });
}

async function waitAssets(page) {
  await page.waitForFunction(() => Boolean(window.__DTE__?.ready), null, { timeout: 30000 });
  await page.evaluate(async () => {
    const dte = window.__DTE__;
    await dte.ready;
    const eng = dte._engine;
    if (eng?.clock) eng.clock.takeOver();
    const b = eng?.blockout;
    if (b?.handsPair?.handsReady) await b.handsPair.handsReady;
    if (b?.heroToolsReady) await b.heroToolsReady;
    if (b?.campUnit?.assetsReady) await b.campUnit.assetsReady;
    if (b?.exteriorHorizonReady) await b.exteriorHorizonReady;
    if (b?.worldPropsReady) await b.worldPropsReady;
    if (eng?.setFormat) eng.setFormat(960, 540);
  });
}

async function sampleTelemetry(page, frameIdx) {
  return await page.evaluate((idx) => {
    const eng = window.__DTE__._engine;
    const b = eng.blockout;
    const cam = eng.camera;
    const s = eng.walkSim.state;
    const w = s.walker;
    eng.scene.updateMatrixWorld(true);
    cam.updateMatrixWorld(true);
    cam.updateProjectionMatrix();

    const projectPt = (v3) => {
      const p = v3.clone().project(cam);
      const inFront = p.z >= -1 && p.z <= 1;
      const inView = inFront && p.x >= -1 && p.x <= 1 && p.y >= -1 && p.y <= 1;
      return { ndc: [+p.x.toFixed(3), +p.y.toFixed(3), +p.z.toFixed(3)], inView };
    };

    const torchRoot = b.torchAsset.root;
    const torchPos = new eng.camera.position.constructor();
    const torchQuat = new eng.camera.quaternion.constructor();
    const torchScale = new eng.camera.position.constructor();
    torchRoot.matrixWorld.decompose(torchPos, torchQuat, torchScale);

    const crateCenter = new eng.camera.position.constructor(22.5, -0.935, 54.35);
    const crateProj = projectPt(crateCenter);
    const torchProj = projectPt(torchPos);

    const leftHandPos = new eng.camera.position.constructor();
    b.handsPair.left.toolMount.getWorldPosition(leftHandPos);
    const leftHandProj = projectPt(leftHandPos);

    const effectivelyVisible = (obj) => {
      let cur = obj;
      while (cur) {
        if (!cur.visible) return false;
        cur = cur.parent;
      }
      return true;
    };

    const torchEffVis = effectivelyVisible(torchRoot);
    const leftHandEffVis = effectivelyVisible(b.handsPair.left.root);
    const rightHandEffVis = effectivelyVisible(b.handsPair.right.root);

    return {
      frame: idx,
      tick: s.tick,
      areaId: s.areaId,
      stateId: s.stateId,
      walkerPos: [+w.x.toFixed(4), +w.y.toFixed(4), +w.z.toFixed(4)],
      walkerEyeY: +w.eyeY.toFixed(4),
      walkerYawDeg: +((w.yaw * 180) / Math.PI).toFixed(2),
      walkerPitchDeg: +((w.pitch * 180) / Math.PI).toFixed(2),
      crateInFrustum: crateProj.inView,
      crateNdc: crateProj.ndc,
      torchLocation: s.tools.inventory.torch.location,
      torchVisibleFlag: torchRoot.visible,
      torchEffectivelyVisible: torchEffVis,
      torchParent: torchRoot.parent?.name || null,
      torchWorldPos: [+torchPos.x.toFixed(4), +torchPos.y.toFixed(4), +torchPos.z.toFixed(4)],
      torchQuat: [+torchQuat.x.toFixed(5), +torchQuat.y.toFixed(5), +torchQuat.z.toFixed(5), +torchQuat.w.toFixed(5)],
      torchInFrustum: torchEffVis && torchProj.inView,
      torchNdc: torchProj.ndc,
      handsRootVisible: b.handsPair.root.visible,
      leftHandEffectivelyVisible: leftHandEffVis,
      rightHandEffectivelyVisible: rightHandEffVis,
      leftHandInFrustum: leftHandEffVis && leftHandProj.inView,
      leftHandNdc: leftHandProj.ndc,
    };
  }, frameIdx);
}

function summarizeFrames(frames) {
  let firstCrateInFrustum = null;
  let crateVisibleFrames = 0;
  let firstHeldFrame = null;
  let firstVisibleHandFrame = null;
  let firstVisibleHeldTorchFrame = null;
  let lostTorchFrames = [];
  let maxTorchJumpM = 0;
  let maxTorchJumpFrame = null;
  let pickupTransitionJumpM = null;
  let minPitchDeg = Infinity;
  let maxPitchDeg = -Infinity;

  for (let i = 0; i < frames.length; i++) {
    const f = frames[i];
    if (f.walkerPitchDeg < minPitchDeg) minPitchDeg = f.walkerPitchDeg;
    if (f.walkerPitchDeg > maxPitchDeg) maxPitchDeg = f.walkerPitchDeg;
    if (f.crateInFrustum) {
      crateVisibleFrames++;
      if (firstCrateInFrustum === null) firstCrateInFrustum = f.frame;
    }
    const isHeld = f.torchLocation === 'other_hand' || f.torchLocation === 'main_hand';
    if (isHeld && firstHeldFrame === null) firstHeldFrame = f.frame;
    if (f.leftHandInFrustum && firstVisibleHandFrame === null) firstVisibleHandFrame = f.frame;
    if (isHeld && f.torchInFrustum && firstVisibleHeldTorchFrame === null) firstVisibleHeldTorchFrame = f.frame;
    if (!f.torchEffectivelyVisible) lostTorchFrames.push(f.frame);

    if (i > 0) {
      const p0 = frames[i - 1].torchWorldPos;
      const p1 = f.torchWorldPos;
      const d = Math.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]);
      if (d > maxTorchJumpM) {
        maxTorchJumpM = +d.toFixed(4);
        maxTorchJumpFrame = f.frame;
      }
      const prevHeld = frames[i - 1].torchLocation === 'other_hand' || frames[i - 1].torchLocation === 'main_hand';
      if (!prevHeld && isHeld) {
        pickupTransitionJumpM = +d.toFixed(4);
      }
    }
  }

  return {
    totalFrames: frames.length,
    minPitchDeg: +minPitchDeg.toFixed(2),
    maxPitchDeg: +maxPitchDeg.toFixed(2),
    everLooksAtCrate: crateVisibleFrames > 0,
    crateVisibleFrames,
    firstCrateInFrustum,
    firstHeldFrame,
    firstVisibleHandFrame,
    firstVisibleHeldTorchFrame,
    lostTorchFrameCount: lostTorchFrames.length,
    firstLostTorchFrame: lostTorchFrames[0] ?? null,
    maxTorchJumpM,
    maxTorchJumpFrame,
    pickupTransitionJumpM,
  };
}

const server = await createServer({
  root: worktree,
  logLevel: 'silent',
  server: { port: 0, strictPort: false },
  plugins: [
    {
      name: 'r10-expose-engine',
      transform(code, id) {
        if (id.endsWith('/src/capture/interface.ts')) {
          return code.replace('return {', 'return { _engine: engine,');
        }
        return null;
      },
    },
  ],
});
await server.listen();
const addr = server.httpServer.address();
const baseUrl = `http://127.0.0.1:${addr.port}`;

const browser = await chromium.launch({
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});

try {
  // ---- 0. Capture mode isolation check (/?mode=capture) ----
  const capPage = await browser.newPage({ viewport: { width: 960, height: 540 } });
  await capPage.goto(`${baseUrl}/?mode=capture&tier=rough&seed=1922`, { waitUntil: 'domcontentloaded' });
  await waitAssets(capPage);
  const captureIsolation = await capPage.evaluate(() => {
    const eng = window.__DTE__._engine;
    eng.walkSim.state.tools.inventory.torch.location = 'other_hand';
    eng.syncBlockoutVisuals();
    eng.drawBlockoutFrame(false);
    return {
      captureModeHandsVisible: eng.blockout.handsPair.root.visible,
      captureModeTorchParent: eng.blockout.torchAsset.root.parent?.name || null,
    };
  });
  await capPage.close();

  // ---- 1. EYE A: Real Live Desktop Player (/?mode=live, real WASD + mouse pitch/yaw + E + Q) ----
  const livePage = await browser.newPage({ viewport: { width: 960, height: 540 } });
  await livePage.goto(`${baseUrl}/?mode=live&tier=rough&seed=1922`, { waitUntil: 'domcontentloaded' });
  await waitAssets(livePage);

  const liveFramesDir = join(outDir, 'live_frames');
  rmSync(liveFramesDir, { recursive: true, force: true });
  mkdirSync(liveFramesDir, { recursive: true });

  const liveFrames = [];
  const LIVE_TOTAL = 132; // 5.5 s @ 24 fps
  const LIVE_PICKUP_FRAME = 60; // press real E after approaching & looking directly down at the crate
  const liveKeyFrames = new Map([
    [0, 'live_01_cold_start.png'],
    [35, 'live_02_approach_looking_down.png'],
    [59, 'live_03_pre_pickup_at_crate.png'],
    [60, 'live_04_pickup_frame_E.png'],
    [72, 'live_05_post_pickup_at_crate.png'],
    [115, 'live_06_first_carry_walk.png'],
  ]);

  let pickupResult = null;
  for (let fi = 0; fi < LIVE_TOTAL; fi++) {
    const stepRes = await livePage.evaluate(({ fi, pickupFrame }) => {
      const eng = window.__DTE__._engine;
      const w = eng.walkSim.state.walker;
      let action = null;

      if (fi === 0) {
        eng.syncBlockoutVisuals();
        eng.drawLive(false);
        return action;
      }

      // Compute real live steering toward standing spot [22.35, 55.15] in front of torch [22.399, 54.394]
      const targetStandX = 22.35;
      const targetStandZ = 55.15;
      const torchX = 22.3992;
      const torchZ = 54.3937;

      let forward = 0;
      let yawDelta = 0;
      let pitchDelta = 0;

      if (fi < 42) {
        // Walk toward the torch side of the crate using real WASD + mouse look
        const dx = targetStandX - w.x;
        const dz = targetStandZ - w.z;
        const dist = Math.hypot(dx, dz);
        const desiredYaw = Math.atan2(-dx, -dz);
        let dYaw = desiredYaw - w.yaw;
        while (dYaw > Math.PI) dYaw -= Math.PI * 2;
        while (dYaw < -Math.PI) dYaw += Math.PI * 2;
        yawDelta = Math.max(-0.14, Math.min(0.14, dYaw * 0.45));
        forward = dist > 0.14 ? 1 : 0;
        const targetPitch = fi > 18 ? -0.82 : -0.18;
        pitchDelta = (targetPitch - w.pitch) * 0.22;
      } else if (fi < 76) {
        // Stand at crate, aim directly at the resting torch in straw (-52 deg pitch)
        const dx = torchX - w.x;
        const dz = torchZ - w.z;
        const desiredYaw = Math.atan2(-dx, -dz);
        let dYaw = desiredYaw - w.yaw;
        while (dYaw > Math.PI) dYaw -= Math.PI * 2;
        while (dYaw < -Math.PI) dYaw += Math.PI * 2;
        yawDelta = Math.max(-0.14, Math.min(0.14, dYaw * 0.5));
        const targetPitch = -0.92;
        pitchDelta = (targetPitch - w.pitch) * 0.35;
      } else {
        // Pitch smoothly back to level and take real carry steps toward canyon
        const targetPitch = -0.05;
        pitchDelta = (targetPitch - w.pitch) * 0.16;
        forward = fi >= 90 ? 1 : 0;
      }

      // 60 Hz sim @ 24 fps -> 2/3 tick cadence
      const prevT = Math.round(((fi - 1) * 60) / 24);
      const currT = Math.round((fi * 60) / 24);
      const dtTicks = Math.max(1, currT - prevT);
      eng.stepBlockoutLive({ forward, right: 0, turn: 0, run: false, yawDelta, pitchDelta }, dtTicks);

      if (fi === pickupFrame) {
        action = eng.interactBlockout();
      }
      eng.drawLive(false);
      return action;
    }, { fi, pickupFrame: LIVE_PICKUP_FRAME });

    if (stepRes) pickupResult = stepRes;
    const tel = await sampleTelemetry(livePage, fi);
    liveFrames.push(tel);
    const framePath = join(liveFramesDir, `f_${String(fi).padStart(4, '0')}.png`);
    await livePage.screenshot({ path: framePath });
    if (liveKeyFrames.has(fi)) {
      await livePage.screenshot({ path: join(outDir, liveKeyFrames.get(fi)) });
    }
  }

  // Test real Q drop (dropHeldBlockout) after carry
  const liveDropCheck = await livePage.evaluate(() => {
    const eng = window.__DTE__._engine;
    const res = eng.dropHeldBlockout();
    eng.drawLive(false);
    return {
      dropResult: res,
      torchLocAfterDrop: eng.walkSim.state.tools.inventory.torch.location,
      torchParentAfterDrop: eng.blockout.torchAsset.root.parent?.name || null,
      torchVisibleAfterDrop: eng.blockout.torchAsset.root.visible,
      handsVisibleAfterDrop: eng.blockout.handsPair.root.visible,
    };
  });
  await livePage.screenshot({ path: join(outDir, 'live_07_after_Q_drop.png') });
  await livePage.close();

  await runFfmpeg(liveFramesDir, join(outDir, `${label}_live_eye.mp4`), 24);
  rmSync(liveFramesDir, { recursive: true, force: true });

  // ---- 2. EYE B: Real Full-Expedition Autopilot / Film Eye (/?mode=autopilot) ----
  const autoPage = await browser.newPage({ viewport: { width: 960, height: 540 } });
  await autoPage.goto(`${baseUrl}/?mode=autopilot&tier=rough&seed=1922`, { waitUntil: 'domcontentloaded' });
  await waitAssets(autoPage);

  // Advance to tick 540 (just as autopilot finishes reading map and walks toward camp crate)
  await autoPage.evaluate(() => {
    const eng = window.__DTE__._engine;
    eng.stepBlockoutAutopilot(540);
    eng.drawLive(false);
  });

  const autoFramesDir = join(outDir, 'auto_frames');
  rmSync(autoFramesDir, { recursive: true, force: true });
  mkdirSync(autoFramesDir, { recursive: true });

  const autoFrames = [];
  const AUTO_TOTAL = 120; // 5.0 s @ 24 fps -> ticks 540..840 (covers crate approach, torch take, prybar take, first carry)
  const autoKeyFrames = new Map([
    [0, 'auto_01_leaving_map_table.png'],
    [32, 'auto_02_pre_pickup_at_crate.png'],
    [40, 'auto_03_after_torch_take.png'],
    [95, 'auto_04_carry_after_crate.png'],
  ]);

  for (let fi = 0; fi < AUTO_TOTAL; fi++) {
    await autoPage.evaluate((fi) => {
      const eng = window.__DTE__._engine;
      if (fi > 0) {
        const prevT = Math.round(((fi - 1) * 60) / 24);
        const currT = Math.round((fi * 60) / 24);
        eng.stepBlockoutAutopilot(Math.max(1, currT - prevT));
      }
      eng.drawLive(false);
    }, fi);

    const tel = await sampleTelemetry(autoPage, fi);
    autoFrames.push(tel);
    const framePath = join(autoFramesDir, `f_${String(fi).padStart(4, '0')}.png`);
    await autoPage.screenshot({ path: framePath });
    if (autoKeyFrames.has(fi)) {
      await autoPage.screenshot({ path: join(outDir, autoKeyFrames.get(fi)) });
    }
  }
  await autoPage.close();

  await runFfmpeg(autoFramesDir, join(outDir, `${label}_autopilot_eye.mp4`), 24);
  rmSync(autoFramesDir, { recursive: true, force: true });

  const report = {
    label,
    worktree,
    captureIsolation,
    liveEye: {
      pickupFrame: LIVE_PICKUP_FRAME,
      pickupResult,
      dropCheck: liveDropCheck,
      summary: summarizeFrames(liveFrames),
      keySamples: {
        f0_coldStart: liveFrames[0],
        f35_approach: liveFrames[35],
        f59_prePickup: liveFrames[59],
        f60_pickupE: liveFrames[60],
        f61_postPickup1: liveFrames[61],
        f72_postPickup12: liveFrames[72],
        f115_carryWalk: liveFrames[115],
      },
    },
    autopilotEye: {
      startTick: 540,
      summary: summarizeFrames(autoFrames),
      keySamples: {
        f0_leaveMap: autoFrames[0],
        f32_prePickup: autoFrames[32],
        f40_afterTorchTake: autoFrames[40],
        f95_carryWalk: autoFrames[95],
      },
    },
  };

  writeFileSync(join(outDir, 'summary.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report, null, 2));
} finally {
  await browser.close();
  await server.close();
}
