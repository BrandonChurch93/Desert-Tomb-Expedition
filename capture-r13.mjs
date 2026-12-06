import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createServer } from 'vite';
import { chromium } from 'playwright';

const WORKTREE = process.argv[2] || '/tmp/plinth-key-wt';
const OUT_DIR = process.argv[3] || '/home/user/workspace/repo/out/work/r11';
mkdirSync(OUT_DIR, { recursive: true });

const WIDTH = 960;
const HEIGHT = 540;
const FPS = 24;
const FRAME_MS = 1000 / FPS;

function encodeMp4(framesDir, outMp4) {
  return new Promise((resolve, reject) => {
    const ff = spawn(
      'ffmpeg',
      [
        '-y',
        '-framerate',
        String(FPS),
        '-i',
        join(framesDir, 'f_%04d.png'),
        '-c:v',
        'libx264',
        '-pix_fmt',
        'yuv420p',
        '-crf',
        '18',
        outMp4,
      ],
      { stdio: ['ignore', 'ignore', 'pipe'] },
    );
    let err = '';
    ff.stderr.on('data', (d) => (err += d.toString()));
    ff.on('exit', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg failed (${code}): ${err.slice(-300)}`));
    });
  });
}

const server = await createServer({
  root: WORKTREE,
  logLevel: 'silent',
  server: { port: 0, strictPort: false },
  plugins: [
    {
      name: 'r11-expose-engine',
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
const BASE_URL = `http://127.0.0.1:${addr.port}`;

const browser = await chromium.launch({
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});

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

async function openLivePage() {
  const ctx = await browser.newContext({ viewport: { width: WIDTH, height: HEIGHT } });
  const page = await ctx.newPage();
  await page.goto(`${BASE_URL}/?mode=live&tier=rough&seed=1922`, { waitUntil: 'domcontentloaded' });
  await waitAssets(page);
  return { ctx, page };
}

async function sampleState(page, frameIdx) {
  return page.evaluate((f) => {
    const eng = window.__DTE__._engine;
    const s = eng.walkSim.state;
    const cam = eng.camera;
    const hp = eng.blockout.handsPair;
    const tm = eng.blockout.toolMeshes;
    const torch = tm.get('torch');
    const prybar = tm.get('prybar');
    eng.scene.updateMatrixWorld(true);

    const wp = (obj) => {
      if (!obj) return null;
      const e = obj.matrixWorld.elements;
      return [Number(e[12].toFixed(4)), Number(e[13].toFixed(4)), Number(e[14].toFixed(4))];
    };
    const dist = (a, b) => {
      if (!a || !b) return null;
      return Number(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]).toFixed(4));
    };

    const torchPos = wp(torch);
    const prybarPos = wp(prybar);
    const leftMountPos = wp(hp.left.toolMount);
    const rightMountPos = wp(hp.right.toolMount);

    const graspPhase = (side) => {
      const g = eng.desktopGrasps?.[side];
      if (!g) return 'none';
      const t = s.elapsedSeconds;
      if (t < g.reachEndS) return 'reach';
      if (t < g.closeEndS) return 'close';
      if (t < g.liftEndS) return 'lift';
      return 'done';
    };

    return {
      frame: f,
      elapsedS: Number(s.elapsedSeconds.toFixed(3)),
      yawDeg: Number(((s.walker.yaw * 180) / Math.PI).toFixed(2)),
      pitchDeg: Number(((s.walker.pitch * 180) / Math.PI).toFixed(2)),
      camPos: wp(cam),
      handsRootVisible: hp.root.visible,
      leftHandVisible: hp.left.root.visible,
      rightHandVisible: hp.right.root.visible,
      leftGraspPhase: graspPhase('left'),
      rightGraspPhase: graspPhase('right'),
      torchLoc: s.tools.inventory.torch.location,
      torchParent: torch?.parent?.name ?? null,
      torchVisible: Boolean(torch?.visible),
      torchPos,
      leftMountToTorchM: dist(leftMountPos, torchPos),
      prybarLoc: s.tools.inventory.prybar.location,
      prybarParent: prybar?.parent?.name ?? null,
      prybarVisible: Boolean(prybar?.visible),
      prybarPos,
      rightMountToPrybarM: dist(rightMountPos, prybarPos),
    };
  }, frameIdx);
}

try {
  // ---------------------------------------------------------------------------
  // 1. Interacting live player eye: approach -> torch (reach/close/lift) ->
  //    prybar (reach/close/lift) -> carry -> Q drop -> E re-pickup
  // ---------------------------------------------------------------------------
  const liveDir = join(OUT_DIR, 'live_grasp_frames');
  mkdirSync(liveDir, { recursive: true });
  const { ctx: liveCtx, page: livePage } = await openLivePage();

  // Position player standing right at the open crate looking down naturally (same angle as R10 f59).
  await livePage.evaluate(() => {
    const eng = window.__DTE__._engine;
    const w = eng.walkSim.state.walker;
    w.x = 23.3269;
    w.y = -1.2;
    w.z = 55.1024;
    w.eyeY = 0.45;
    w.yaw = (52.62 * Math.PI) / 180;
    w.pitch = (-52.71 * Math.PI) / 180;
    eng.placeBlockoutCamera();
    eng.syncBlockoutVisuals();
  });

  const liveSamples = [];
  let torchPickupRes = null;
  let prybarPickupRes = null;
  let dropRes = null;
  let repickupRes = null;

  const TOTAL_LIVE_FRAMES = 108; // 4.5 s @ 24 fps
  for (let f = 0; f < TOTAL_LIVE_FRAMES; f++) {
    const prevT = Math.round(((f - 1) * 60) / FPS);
    const currT = Math.round((f * 60) / FPS);
    const dtTicks = f === 0 ? 1 : Math.max(1, currT - prevT);

    const stepRes = await livePage.evaluate(
      ({ f, dtTicks }) => {
        const eng = window.__DTE__._engine;
        const w = eng.walkSim.state.walker;
        let pitchDelta = 0;
        let yawDelta = 0;
        let forward = 0;
        let right = 0;
        if (f >= 32 && f < 36) {
          // Shift slightly left toward prybar end of crate so interactBlockout targets prybar
          w.x = 22.72;
          w.z = 54.92;
          const dx = 21.9998 - w.x;
          const dz = 54.4544 - w.z;
          yawDelta = Math.atan2(-dx, -dz) - w.yaw;
        } else if (f >= 68 && f < 78) {
          pitchDelta = ((-8 * Math.PI) / 180 - w.pitch) * 0.35;
        } else if (f >= 78 && f < 84) {
          pitchDelta = ((-45 * Math.PI) / 180 - w.pitch) * 0.45;
        }
        eng.stepBlockoutLive({ forward, right, turn: 0, run: false, yawDelta, pitchDelta }, dtTicks);
        let action = null;
        if (f === 8) action = { kind: 'torch', res: eng.interactBlockout() };
        else if (f === 36) action = { kind: 'prybar', res: eng.interactBlockout() };
        else if (f === 78) action = { kind: 'drop', res: eng.dropHeldBlockout() };
        else if (f === 84) action = { kind: 'repickup', res: eng.interactBlockout() };
        eng.drawLive(false);
        return action;
      },
      { f, dtTicks },
    );
    if (stepRes?.kind === 'torch') torchPickupRes = stepRes.res;
    if (stepRes?.kind === 'prybar') prybarPickupRes = stepRes.res;
    if (stepRes?.kind === 'drop') dropRes = stepRes.res;
    if (stepRes?.kind === 'repickup') repickupRes = stepRes.res;

    const sample = await sampleState(livePage, f);
    liveSamples.push(sample);
    await livePage.screenshot({ path: join(liveDir, `f_${String(f).padStart(4, '0')}.png`) });

    // Save key unmarked stills for visual inspection
    const stillMap = {
      7: '01_pre_pickup_crate.png',
      11: '02_torch_reach_open.png',
      16: '03_torch_close_contact.png',
      21: '04_torch_lift_mid.png',
      30: '05_torch_carried.png',
      39: '05b_prybar_reach_open.png',
      44: '06_prybar_close_contact.png',
      49: '06b_prybar_lift_mid.png',
      58: '07_both_carried_at_crate.png',
      74: '08_both_carried_horizon.png',
      80: '09_after_Q_drop.png',
      92: '10_repickup_ground_close.png',
      105: '11_repickup_carried.png',
    };
    if (stillMap[f]) {
      await livePage.screenshot({ path: join(OUT_DIR, stillMap[f]) });
    }
  }
  await encodeMp4(liveDir, join(OUT_DIR, 'r13_trial_live_grasp.mp4'));
  await liveCtx.close();

  // ---------------------------------------------------------------------------
  // 2. Explicit Look-Away Control (free look drags +75 deg right & pitches up
  //    to -5 deg during reach/close/lift — proves ZERO forced gaze!)
  // ---------------------------------------------------------------------------
  const awayDir = join(OUT_DIR, 'look_away_frames');
  mkdirSync(awayDir, { recursive: true });
  const { ctx: awayCtx, page: awayPage } = await openLivePage();

  await awayPage.evaluate(() => {
    const eng = window.__DTE__._engine;
    const w = eng.walkSim.state.walker;
    w.x = 23.3269;
    w.y = -1.2;
    w.z = 55.1024;
    w.eyeY = 0.45;
    w.yaw = (52.62 * Math.PI) / 180;
    w.pitch = (-52.71 * Math.PI) / 180;
    eng.placeBlockoutCamera();
    eng.syncBlockoutVisuals();
  });

  const awaySamples = [];
  let maxGazeDeviationDeg = 0;
  for (let f = 0; f < 48; f++) {
    const prevT = Math.round(((f - 1) * 60) / FPS);
    const currT = Math.round((f * 60) / FPS);
    const dtTicks = f === 0 ? 1 : Math.max(1, currT - prevT);
    const targetYawDeg = f < 6 ? 52.62 : Math.min(127.62, 52.62 + (f - 6) * 4.5);
    const targetPitchDeg = f < 6 ? -52.71 : Math.min(-5.0, -52.71 + (f - 6) * 3.0);
    await awayPage.evaluate(
      ({ f, yawDeg, pitchDeg, dtTicks }) => {
        const eng = window.__DTE__._engine;
        const w = eng.walkSim.state.walker;
        const yawDelta = (yawDeg * Math.PI) / 180 - w.yaw;
        const pitchDelta = (pitchDeg * Math.PI) / 180 - w.pitch;
        eng.stepBlockoutLive({ forward: 0, right: 0, turn: 0, run: false, yawDelta, pitchDelta }, dtTicks);
        if (f === 6) eng.interactBlockout();
        eng.drawLive(false);
      },
      { f, yawDeg: targetYawDeg, pitchDeg: targetPitchDeg, dtTicks },
    );

    const sample = await sampleState(awayPage, f);
    const dev = Math.max(Math.abs(sample.yawDeg - targetYawDeg), Math.abs(sample.pitchDeg - targetPitchDeg));
    if (dev > maxGazeDeviationDeg) maxGazeDeviationDeg = dev;
    awaySamples.push({ ...sample, targetYawDeg: Number(targetYawDeg.toFixed(2)), targetPitchDeg: Number(targetPitchDeg.toFixed(2)) });
    await awayPage.screenshot({ path: join(awayDir, `f_${String(f).padStart(4, '0')}.png`) });
    if (f === 14) await awayPage.screenshot({ path: join(OUT_DIR, 'look_away_01_turning.png') });
    if (f === 36) await awayPage.screenshot({ path: join(OUT_DIR, 'look_away_02_carried_away.png') });
  }
  await encodeMp4(awayDir, join(OUT_DIR, 'r13_look_away_control.mp4'));
  await awayCtx.close();

  // ---------------------------------------------------------------------------
  // 3. Film S01 wide camera shot + Capture isolation check
  // ---------------------------------------------------------------------------
  const { ctx: capCtx, page: capPage } = await browser.newContext({ viewport: { width: WIDTH, height: HEIGHT } }).then(async (ctx) => {
    const page = await ctx.newPage();
    await page.goto(`${BASE_URL}/?mode=capture&tier=rough&seed=1922`, { waitUntil: 'domcontentloaded' });
    await waitAssets(page);
    return { ctx, page };
  });

  const captureIsolation = await capPage.evaluate(() => {
    const eng = window.__DTE__._engine;
    eng.walkSim.state.tools.inventory.torch.location = 'other_hand';
    eng.syncBlockoutVisuals();
    return {
      captureModeHandsVisible: eng.blockout.handsPair.root.visible,
      captureModeTorchParent: eng.blockout.toolMeshes.get('torch')?.parent?.name ?? null,
    };
  });

  // Render exact FILM_SHOTS S01 camera (end pose looking toward camp crate & map table)
  await capPage.evaluate(() => {
    const eng = window.__DTE__._engine;
    eng.walkSim.state.tools.inventory.torch.location = 'camp_crate';
    eng.syncBlockoutVisuals();
    eng.camera.fov = 50.0;
    eng.camera.updateProjectionMatrix();
    eng.camera.position.set(23.8, 0.1, 55.2);
    eng.camera.lookAt(21.6, -1.05, 52.8);
    eng.renderer.render(eng.scene, eng.camera);
  });
  await capPage.screenshot({ path: join(OUT_DIR, 'film_S01_wide_camera.png') });
  await capCtx.close();

  // Compute exact reach/close/lift metrics for torch
  const prePos = liveSamples[7].torchPos;
  const reachCloseFrames = liveSamples.filter((s) => s.frame >= 8 && (s.leftGraspPhase === 'reach' || s.leftGraspPhase === 'close'));
  const maxTorchDriftDuringReachCloseM = reachCloseFrames.reduce((m, s) => {
    const d = Math.hypot(s.torchPos[0] - prePos[0], s.torchPos[1] - prePos[1], s.torchPos[2] - prePos[2]);
    return Math.max(m, d);
  }, 0);
  const firstLiftFrame = liveSamples.find((s) => s.frame >= 8 && s.leftGraspPhase === 'lift');
  const mountSnapM = firstLiftFrame
    ? Math.hypot(
        firstLiftFrame.torchPos[0] - prePos[0],
        firstLiftFrame.torchPos[1] - prePos[1],
        firstLiftFrame.torchPos[2] - prePos[2],
      )
    : null;
  const closeFrames = liveSamples.filter((s) => s.frame >= 8 && s.leftGraspPhase === 'close');
  const minLeftMountToTorchDuringCloseM = closeFrames.reduce(
    (m, s) => (s.leftMountToTorchM !== null ? Math.min(m, s.leftMountToTorchM) : m),
    Infinity,
  );

  // Prybar metrics
  const prePryPos = liveSamples[35].prybarPos;
  const pryReachClose = liveSamples.filter((s) => s.frame >= 36 && (s.rightGraspPhase === 'reach' || s.rightGraspPhase === 'close'));
  const maxPrybarDriftDuringReachCloseM = pryReachClose.reduce((m, s) => {
    const d = Math.hypot(s.prybarPos[0] - prePryPos[0], s.prybarPos[1] - prePryPos[1], s.prybarPos[2] - prePryPos[2]);
    return Math.max(m, d);
  }, 0);
  const pryClose = liveSamples.filter((s) => s.frame >= 36 && s.rightGraspPhase === 'close');
  const minRightMountToPrybarDuringCloseM = pryClose.reduce(
    (m, s) => (s.rightMountToPrybarM !== null ? Math.min(m, s.rightMountToPrybarM) : m),
    Infinity,
  );

  const summary = {
    worktree: WORKTREE,
    filmCameraTrace: {
      verdict: 'ROUTE_AND_FILM_CAMERA_GAP',
      plannedShotInCutList: 'm1-s2 (unit=hands, picture=T-A, bars=2, 4.0-8.0s): Performer steps to open crate and lifts torch into left hand',
      existingFilmRunnerInRepo: null,
      existingCampFilmShot: 'S01 (src/capture/filmShots.ts:103-117): wide establishing shot [24.5,0.15,56.118]->[23.8,0.1,55.2] looking at [21.6,-1.05,52.8], vfov=50deg — NOT m1-s2 first-person hand take',
      autopilotEye: 'WalkSimulation (src/walk/simulation.ts) locks walker.pitch = -0.10 rad (-5.73 deg); crate is outside frustum (0/120 frames)',
      diagnosticClipSeparated: 'camp-motion (src/perform/performer.ts:574) is a diagnostic motion clip, not the film runner or live player camera',
    },
    torchGrasp: {
      pickupResult: torchPickupRes,
      reachCloseFrameCount: reachCloseFrames.length,
      maxTorchDriftDuringReachCloseM: Number(maxTorchDriftDuringReachCloseM.toFixed(5)),
      minLeftMountToTorchDuringCloseM: Number(minLeftMountToTorchDuringCloseM.toFixed(4)),
      firstLiftFrame: firstLiftFrame?.frame ?? null,
      mountSnapM: mountSnapM !== null ? Number(mountSnapM.toFixed(4)) : null,
    },
    prybarGrasp: {
      pickupResult: prybarPickupRes,
      reachCloseFrameCount: pryReachClose.length,
      maxPrybarDriftDuringReachCloseM: Number(maxPrybarDriftDuringReachCloseM.toFixed(5)),
      minRightMountToPrybarDuringCloseM: Number(minRightMountToPrybarDuringCloseM.toFixed(4)),
    },
    dropAndRepickup: {
      dropResult: dropRes,
      repickupResult: repickupRes,
      afterDropSample: liveSamples[80],
      repickupCloseSample: liveSamples[92],
      repickupCarriedSample: liveSamples[105],
    },
    lookAwayControl: {
      maxGazeDeviationDeg: Number(maxGazeDeviationDeg.toFixed(4)),
      forcedGazeDetected: maxGazeDeviationDeg > 0.05,
      endSample: awaySamples[awaySamples.length - 1],
    },
    captureIsolation,
    keyFrames: {
      f7_pre: liveSamples[7],
      f11_torchReach: liveSamples[11],
      f16_torchClose: liveSamples[16],
      f21_torchLift: liveSamples[21],
      f30_torchCarried: liveSamples[30],
      f44_prybarClose: liveSamples[44],
      f58_bothCarried: liveSamples[58],
    },
  };

  writeFileSync(join(OUT_DIR, 'r13-summary.json'), JSON.stringify(summary, null, 2) + '\n');
  console.log(JSON.stringify(summary, null, 2));
} finally {
  await browser.close();
  await server.close();
}
