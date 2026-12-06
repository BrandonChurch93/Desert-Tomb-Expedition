import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { launch } from '../../../tools/lib/browser.mjs';
import { serveDist } from '../../../tools/lib/serve.mjs';
import { writePng } from '../../../tools/lib/session.mjs';

const args = process.argv.slice(2);
const distDir = resolve(args[0]);
const outDir = resolve(args[1]);
const label = args[2] || 'run';
const phase2Only = args.includes('--phase2-only');
mkdirSync(outDir, { recursive: true });

const WIDTH = 1280;
const HEIGHT = 720;

// Initialized-camera poses for deterministic A/B comparison & silhouette checks
// (explicitly distinguished from Phase 1 ordinary-play keyboard walk).
const MATCHED_CAMERA_POSES = [
  {
    id: 'matched_right1_approach',
    pos: [0.95, -1.83, -72.8],
    lookAt: [3.10, -2.55, -75.4],
    vfovDeg: 58,
  },
  {
    id: 'matched_right1_beside',
    pos: [1.15, -1.83, -74.55],
    lookAt: [3.20, -2.65, -75.45],
    vfovDeg: 58,
  },
  {
    id: 'matched_right1_passing',
    pos: [1.15, -1.83, -75.85],
    lookAt: [3.15, -2.75, -75.15],
    vfovDeg: 58,
  },
  {
    id: 'matched_right1_silhouette',
    pos: [0.55, -1.83, -72.2],
    lookAt: [3.35, -1.45, -75.4],
    vfovDeg: 62,
  },
  {
    id: 'matched_right1_lookback',
    pos: [0.90, -1.83, -77.3],
    lookAt: [2.95, -2.55, -74.9],
    vfovDeg: 58,
  },
  {
    id: 'matched_left1_opposite',
    pos: [-1.15, -1.83, -74.55],
    lookAt: [-3.20, -2.65, -75.45],
    vfovDeg: 58,
  },
  {
    id: 'matched_left1_silhouette',
    pos: [-0.55, -1.83, -72.2],
    lookAt: [-3.35, -1.45, -75.4],
    vfovDeg: 62,
  },
];

function summarize(arr) {
  if (!arr.length) return { n: 0, min: 0, median: 0, p95: 0, mean: 0, max: 0 };
  const s = [...arr].sort((a, b) => a - b);
  const sum = s.reduce((a, b) => a + b, 0);
  return {
    n: s.length,
    min: Number(s[0].toFixed(2)),
    median: Number(s[Math.floor(s.length * 0.5)].toFixed(2)),
    p95: Number(s[Math.min(s.length - 1, Math.floor(s.length * 0.95))].toFixed(2)),
    mean: Number((sum / s.length).toFixed(2)),
    max: Number(s[s.length - 1].toFixed(2)),
  };
}

const server = await serveDist({ dir: distDir, ensureFresh: false });
const b = await launch({ width: WIDTH, height: HEIGHT });
const page = b.page;
const errors = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error') errors.push(`console.error: ${m.text()}`); });

try {
  // Expose internal engine reference in-memory ONLY for live telemetry & scene verification;
  // zero files in src/ or dist/ are touched.
  await page.route('**/assets/index-*.js', async (route) => {
    const resp = await route.fetch();
    const body = await resp.text();
    const patched = body.replace(
      /meshInventory:\(\)=>([a-zA-Z_$][\w$]*)\.meshInventory\(\)/,
      '_engine:()=>$1,meshInventory:()=>$1.meshInventory()'
    );
    await route.fulfill({ response: resp, body: patched });
  });

  const tLoad0 = performance.now();
  await page.goto(`${server.url}?mode=live&tier=rough`);
  await page.evaluate(() => window.__DTE__.ready);

  // Wait for all playable room assets to finish streaming so steady-state gameplay is measured
  await page.evaluate(async () => {
    const eng = window.__DTE__._engine();
    const b0 = eng.blockout;
    const waits = [
      b0?.keyroomUnit?.blenderReady,
      b0?.galleryUnit?.bay1Ready,
      b0?.burialUnit?.chamberReady,
      b0?.burialUnit?.mummyReady,
      b0?.burialUnit?.maskReady,
      b0?.bridgeUnit?.blenderReady,
      b0?.pillarsUnit?.blenderReady,
      b0?.treasuryUnit?.blenderReady,
      b0?.rampUnit?.bakedReady,
      b0?.mechanismsReady,
      b0?.corridorsReady,
      b0?.worldPropsReady,
      b0?.heroToolsReady,
      b0?.handsPair?.handsReady,
      b0?.scorpionRig?.heroReady,
    ].filter(Boolean);
    await Promise.allSettled(waits);
    if (b0?.galleryUnit?.preloadAllLightLayers) {
      await b0.galleryUnit.preloadAllLightLayers();
    }
  });
  const loadMs = Number((performance.now() - tLoad0).toFixed(1));

  // Place walker in neighbouring Key Room (Area 6) with doors open & ordinary live rAF clock running freely
  const startState = await page.evaluate(() => {
    const eng = window.__DTE__._engine();
    const s = eng.walkSim.state;
    s.mechanisms.tombDoorOpenProgress = 1;
    s.mechanisms.pillarsFarDoorOpenProgress = 1;
    s.mechanisms.keyRoomDoorDropProgress = 0;
    s.mechanisms.galleryTorchesLit = [true, true, true, true, true, true, false, false, false, false, false, false, false, false, false, false];
    s.walker.x = 0.0;
    s.walker.y = -3.5;
    s.walker.z = -68.8;
    s.walker.eyeY = -3.5 + eng.config.walk.eyeHeightM;
    s.walker.yaw = 0.0;
    s.walker.pitch = -0.05;
    s.areaId = '6';
    eng.customCamera = null;
    eng.clock.release();
    eng.syncBlockoutVisuals();

    window.__R65B_REC__ = { active: false, leg: 'warmup', lastRafMs: null, frames: [] };
    const origDrawLive = eng.drawLive.bind(eng);
    eng.drawLive = (read = false) => {
      const ri = eng.renderer.info.render;
      const tBefore = ri.triangles;
      const cBefore = ri.calls;
      const t0 = performance.now();
      const res = origDrawLive(read);
      const drawLiveMs = performance.now() - t0;
      const frameTris = ri.triangles >= tBefore ? ri.triangles - tBefore : ri.triangles;
      const frameCalls = ri.calls >= cBefore ? ri.calls - cBefore : ri.calls;
      const rec = window.__R65B_REC__;
      if (rec.active && !read) {
        const now = performance.now();
        const rafDeltaMs = rec.lastRafMs === null ? null : now - rec.lastRafMs;
        rec.lastRafMs = now;
        const w = eng.walkSim.state.walker;
        rec.frames.push({
          leg: rec.leg,
          rafDeltaMs: rafDeltaMs === null ? null : Number(rafDeltaMs.toFixed(2)),
          drawLiveMs: Number(drawLiveMs.toFixed(2)),
          triangles: frameTris,
          calls: frameCalls,
          x: Number(w.x.toFixed(3)),
          z: Number(w.z.toFixed(3)),
          yaw: Number(w.yaw.toFixed(4)),
          areaId: eng.walkSim.state.areaId,
          tick: eng.walkSim.state.tick,
        });
      }
      return res;
    };
    return {
      mode: eng.mode,
      tier: eng.tier,
      clockStepped: eng.clock.stepped,
      customCameraActive: eng.customCamera !== null,
      format: eng.format,
      roomCullingEnabled: eng.roomCullingEnabled,
      walker: { x: s.walker.x, y: s.walker.y, eyeY: s.walker.eyeY, z: s.walker.z, yaw: s.walker.yaw, pitch: s.walker.pitch, areaId: s.areaId },
    };
  });

  // Dismiss any HUD note with a click or first key, let 4 warmup rAF frames settle
  await page.evaluate(() => new Promise((r) => {
    let n = 0;
    const step = () => { if (++n >= 4) r(); else requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }));

  const setLeg = (leg) => page.evaluate((l) => { window.__R65B_REC__.leg = l; }, leg);
  const getPose = () => page.evaluate(() => {
    const eng = window.__DTE__._engine();
    const w = eng.walkSim.state.walker;
    const rec = window.__R65B_REC__;
    const last = rec.frames[rec.frames.length - 1] || null;
    return {
      x: +w.x.toFixed(3),
      eyeY: +w.eyeY.toFixed(3),
      z: +w.z.toFixed(3),
      yaw: +w.yaw.toFixed(4),
      pitch: +w.pitch.toFixed(4),
      areaId: eng.walkSim.state.areaId,
      tick: eng.walkSim.state.tick,
      triangles: last?.triangles ?? null,
      calls: last?.calls ?? null,
    };
  });

  const walkSnapshots = [];
  const snapLive = async (name) => {
    const p = await getPose();
    await page.screenshot({ path: join(outDir, `${name}.png`) });
    walkSnapshots.push({ name, ...p });
    console.error(`[${label} snap ${name}]`, JSON.stringify(p));
  };

  const waitUntil = async (fn, labelLeg, timeoutMs = 120000) => {
    const t0 = performance.now();
    let lastLog = t0;
    while (true) {
      const done = await page.evaluate(fn);
      if (done) return;
      const now = performance.now();
      if (now - lastLog >= 5000) {
        const st = await getPose();
        console.error(`[${label} ${labelLeg} +${((now - t0) / 1000).toFixed(1)}s]`, JSON.stringify(st));
        lastLog = now;
      }
      if (now - t0 > timeoutMs) throw new Error(`Timeout in ${labelLeg}`);
      await new Promise((r) => setTimeout(r, 90));
    }
  };
  const holdKeysUntil = async (keys, fn, labelLeg, timeoutMs = 120000) => {
    for (const k of keys) await page.keyboard.down(k);
    try {
      await waitUntil(fn, labelLeg, timeoutMs);
    } finally {
      for (const k of keys) await page.keyboard.up(k);
    }
  };

  // =========================================================================
  // PHASE 1: ACTUAL KEYBOARD WALK IN ORDINARY PLAY (customCamera = null)
  // Start in Key Room -> pass Left 1 & Right 1 -> turn back to doorway
  // =========================================================================
  let rawFrames = [];
  let liveWalkMetrics = { distanceWalkedM: 0 };
  if (!phase2Only) {
  await page.evaluate(() => {
    window.__R65B_REC__.active = true;
    window.__R65B_REC__.lastRafMs = null;
  });
  const walkWallT0 = performance.now();

  await snapLive('walk_01_keyroom_start');

  // Leg 1: Walk from Key Room through doorway into Gallery entry
  await setLeg('leg1_keyroom_to_gallery');
  await holdKeysUntil(['KeyW'], () => window.__DTE__._engine().walkSim.state.walker.z <= -71.8, 'leg1');
  await snapLive('walk_02_doorway_enter');

  // Leg 2: Pass Left 1 opposite base
  await setLeg('leg2_pass_left1_base');
  await holdKeysUntil(['KeyW', 'KeyA'], () => {
    const w = window.__DTE__._engine().walkSim.state.walker;
    return w.x <= -0.95 || w.z <= -74.2;
  }, 'leg2a');
  await snapLive('walk_03_pass_left1');

  // Leg 3: Cross aisle & angle right to pass Right 1 base while facing it slightly
  await setLeg('leg3_pass_right1_base');
  await holdKeysUntil(['KeyD'], () => window.__DTE__._engine().walkSim.state.walker.x >= 0.75, 'leg3_strafe');
  await holdKeysUntil(['ArrowRight'], () => window.__DTE__._engine().walkSim.state.walker.yaw <= -0.35, 'leg3_look_right1');
  await snapLive('walk_04_right1_approach_walk');
  await holdKeysUntil(['KeyW', 'KeyA'], () => window.__DTE__._engine().walkSim.state.walker.z <= -75.2, 'leg3_beside_right1');
  await snapLive('walk_05_right1_beside_walk');
  await holdKeysUntil(['KeyW', 'KeyA'], () => window.__DTE__._engine().walkSim.state.walker.z <= -77.2, 'leg3_clear_right1');
  await snapLive('walk_06_right1_cleared_walk');

  // Leg 4: Turn 180° back toward the bright Key Room doorway
  await setLeg('leg4_turn_to_doorway');
  await holdKeysUntil(['ArrowRight'], () => {
    const y = window.__DTE__._engine().walkSim.state.walker.yaw;
    let d = (y - Math.PI) % (2 * Math.PI);
    if (d > Math.PI) d -= 2 * Math.PI;
    if (d < -Math.PI) d += 2 * Math.PI;
    return Math.abs(d) <= 0.14;
  }, 'leg4_turn');
  await snapLive('walk_07_turnback_both_bases');

  // Leg 5: Walk back past both near bases toward the Key Room doorway
  await setLeg('leg5_return_to_doorway');
  await holdKeysUntil(['KeyW'], () => window.__DTE__._engine().walkSim.state.walker.z >= -72.8, 'leg5_return');
  await snapLive('walk_08_doorway_return');

  const walkWallMs = Number((performance.now() - walkWallT0).toFixed(1));
  rawFrames = await page.evaluate(() => {
    window.__R65B_REC__.active = false;
    return window.__R65B_REC__.frames;
  });

  let distM = 0;
  for (let i = 1; i < rawFrames.length; i++) {
    distM += Math.hypot(rawFrames[i].x - rawFrames[i - 1].x, rawFrames[i].z - rawFrames[i - 1].z);
  }
  const byLeg = {};
  for (const f of rawFrames) (byLeg[f.leg] ||= []).push(f);
  const legStats = {};
  for (const [leg, fs] of Object.entries(byLeg)) {
    const rafs = fs.map((f) => f.rafDeltaMs).filter((v) => v !== null);
    legStats[leg] = {
      frames: fs.length,
      softwareRafDeltaMs: summarize(rafs),
      softwareDrawLiveMs: summarize(fs.map((f) => f.drawLiveMs)),
      triangles: summarize(fs.map((f) => f.triangles)),
      calls: summarize(fs.map((f) => f.calls)),
      startPose: fs[0] ? { x: fs[0].x, z: fs[0].z, yaw: fs[0].yaw, areaId: fs[0].areaId } : null,
      endPose: fs[fs.length - 1] ? { x: fs[fs.length - 1].x, z: fs[fs.length - 1].z, yaw: fs[fs.length - 1].yaw, areaId: fs[fs.length - 1].areaId } : null,
    };
  }
  const allRafs = rawFrames.map((f) => f.rafDeltaMs).filter((v) => v !== null);
  liveWalkMetrics = {
    label,
    environmentNote: 'Headless Chromium SwiftShader software WebGL (software times, NOT hardware GPU performance)',
    ordinaryPlayNote: 'Phase 1 uses mode=live, customCamera=null, clock.stepped=false, real DOM keyboard events (KeyW/KeyA/KeyD/ArrowRight)',
    loadMs,
    startState,
    walkWallMs,
    totalFrames: rawFrames.length,
    distanceWalkedM: Number(distM.toFixed(2)),
    ticksStepped: rawFrames.length ? rawFrames[rawFrames.length - 1].tick - rawFrames[0].tick : 0,
    walkSnapshots,
    overall: {
      softwareRafDeltaMs: summarize(allRafs),
      softwareDrawLiveMs: summarize(rawFrames.map((f) => f.drawLiveMs)),
      triangles: summarize(rawFrames.map((f) => f.triangles)),
      calls: summarize(rawFrames.map((f) => f.calls)),
    },
    legs: legStats,
  };
  writeFileSync(join(outDir, 'live_walk_metrics.json'), JSON.stringify(liveWalkMetrics, null, 2) + '\n');
  }

  // =========================================================================
  // PHASE 2: INITIALIZED-CAMERA MATCHED CONTROLS & SILHOUETTE CHECKS
  // (Clearly distinguished from Phase 1 ordinary play!)
  // =========================================================================
  await page.evaluate(() => {
    const eng = window.__DTE__._engine();
    eng.clock.takeOver();
    eng.setDiagnostic('gallery.look');
  });

  const capturePixels = async (filename) => {
    const r = await page.evaluate(() => {
      const f = window.__DTE__.draw();
      const px = window.__DTE__.pixels();
      return { f, px };
    });
    const rgba = Buffer.from(r.px.base64, 'base64');
    await writePng(join(outDir, filename), { width: r.px.width, height: r.px.height, data: rgba });
    return {
      file: filename,
      triangles: r.f.trianglesASample,
      calls: r.f.drawCallsASample,
      sha256: r.f.sha256,
    };
  };

  const matchedManifest = [];
  // Standing LOOK rough & film controls (using official still('gallery.look') so galleryUnit.setTier is applied!)
  await page.evaluate(() => {
    window.__DTE__.setTier('rough');
    window.__DTE__.still('gallery.look');
  });
  matchedManifest.push(await capturePixels('matched_standing_look_rough.png'));

  await page.evaluate(() => {
    window.__DTE__.setTier('film');
    window.__DTE__.still('gallery.look');
  });
  matchedManifest.push(await capturePixels('matched_standing_look_film.png'));

  // Return to rough for matched Right 1 / Left 1 eye-height & silhouette checks
  await page.evaluate(() => {
    window.__DTE__.setTier('rough');
    window.__DTE__.still('gallery.look');
  });
  for (const pose of MATCHED_CAMERA_POSES) {
    await page.evaluate((p) => {
      window.__DTE__.setCamera(p.pos, p.lookAt, p.vfovDeg);
    }, pose);
    matchedManifest.push(await capturePixels(`${pose.id}.png`));
  }

  // Silent eye-height passing clip past Right 1 (36 frames @ 18 fps, 960x540, 0 audio streams)
  const clipFramesDir = join(outDir, '_clip_frames');
  mkdirSync(clipFramesDir, { recursive: true });
  await page.evaluate(() => window.__DTE__.setFormat(960, 540, 18));
  const N_FRAMES = 36;
  for (let i = 0; i < N_FRAMES; i++) {
    const t = i / (N_FRAMES - 1);
    const z = -72.6 + (-76.6 - -72.6) * t;
    const x = 1.05 + 0.15 * Math.sin(t * Math.PI);
    const lookZ = -75.4 + 0.35 * (t - 0.5);
    await page.evaluate(({ x, z, lookZ }) => {
      window.__DTE__.setCamera([x, -1.83, z], [3.15, -2.55, lookZ], 58);
      window.__DTE__.draw();
    }, { x, z, lookZ });
    const px = await page.evaluate(() => window.__DTE__.pixels());
    await writePng(join(clipFramesDir, `f_${String(i).padStart(3, '0')}.png`), { width: px.width, height: px.height, data: Buffer.from(px.base64, 'base64') });
  }
  execFileSync('ffmpeg', [
    '-y', '-framerate', '18',
    '-i', join(clipFramesDir, 'f_%03d.png'),
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-an',
    join(outDir, 'right1_pass_clip.mp4'),
  ], { stdio: 'ignore' });
  execFileSync('rm', ['-rf', clipFramesDir]);

  writeFileSync(join(outDir, 'matched_manifest.json'), JSON.stringify({
    label,
    note: 'Phase 2 uses initialized camera (setDiagnostic/setCamera) for deterministic A/B pixel & silhouette comparison; explicitly distinct from Phase 1 ordinary-play keyboard walk.',
    matchedManifest,
    errors,
  }, null, 2) + '\n');

  console.log(JSON.stringify({ label, ok: errors.length === 0, errorsCount: errors.length, walkFrames: rawFrames.length, distM: liveWalkMetrics.distanceWalkedM }, null, 2));
} finally {
  await b.browser.close();
  server.close();
}
