// Round 39 motion capture harness — uncut freely turned player route (customCamera === null)
// watching origin/main's ScorpionRig move through emerge -> hiss -> back_away (retreat)
// at native 60 Hz (20 fps capture = 3 ticks/frame, 7.5 s = 150 frames):
//   - ordinary approach + oblique left-flank turn during emerge
//   - look away & back during hiss
//   - head-on close hiss (distinguishing near-claw torch glare from untouched obsidian head)
//   - oblique right-flank turn during back_away (retreat)
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execSync } from 'node:child_process';
import { chromium } from 'playwright';

const REPO = '/home/user/workspace/repo';
const LABEL = process.argv[2] || 'main_orig';
const OUT_DIR = path.join(REPO, 'out/work/scorpion_r39', LABEL);
const FRAMES_DIR = path.join(OUT_DIR, 'frames');
fs.mkdirSync(FRAMES_DIR, { recursive: true });

const PORT = 4189;
const URL = `http://127.0.0.1:${PORT}/?mode=capture&scene=blockout`;

function startVite() {
  return new Promise((resolve, reject) => {
    const proc = spawn('npx', ['vite', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], {
      cwd: REPO,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let done = false;
    const onData = (buf) => {
      const s = buf.toString();
      if (!done && (s.includes(`:${PORT}`) || s.includes('ready in'))) { done = true; resolve(proc); }
    };
    proc.stdout.on('data', onData);
    proc.stderr.on('data', onData);
    proc.on('exit', (code) => { if (!done) reject(new Error(`vite exited early with ${code}`)); });
    setTimeout(() => { if (!done) { done = true; resolve(proc); } }, 8000);
  });
}

// Key stills to save as lossless 1280x720 PNGs
const KEY_FRAMES = new Map([
  [20,  'emerge_approach_headon'],
  [52,  'emerge_oblique_left_flank'],
  [78,  'hiss_look_away'],
  [98,  'hiss_headon_claw_glare'],
  [128, 'retreat_oblique_right_flank'],
  [145, 'retreat_end_oblique_right'],
]);

const TOTAL_FRAMES = 150; // 7.5 s at 20 fps (native speed: 3 x 60Hz ticks per frame)

const vite = await startVite();
const browser = await chromium.launch({
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});

const consoleErrors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));

  await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => Boolean(window.__DTE__ && typeof window.__DTE__.setFormat === 'function'), { timeout: 90000 });

  const initInfo = await page.evaluate(() => {
    const dte = window.__DTE__;
    const eng = window.__R39_ENGINE__;
    dte.setFormat(1280, 720, 24);
    const inv = dte.meshInventory().filter((m) => JSON.stringify(m).toLowerCase().includes('scorpion'));

    // Set ordinary 6-torch Gallery state (left 2, right 3, left 4, right 5, left 6, right 7)
    const ws = eng.walkSim.state;
    const sixTorches = Array.from({ length: 16 }, (_, i) => [0, 2, 4, 9, 11, 13].includes(i));
    ws.mechanisms.galleryTorchesLit = sixTorches;
    ws.mechanisms.scorpionEmerged = true;
    ws.mechanisms.scorpionDefeated = false;
    eng.blockout.galleryUnit.setLitTorches(sixTorches, 0);

    // Place real free player on gallery aisle (customCamera === null!)
    eng.customCamera = null;
    eng.readingTestCamera = null;
    ws.areaId = '7';
    ws.walker.x = 0.0;
    ws.walker.y = -3.5;
    ws.walker.eyeY = -1.85;
    ws.walker.z = -90.5;
    ws.walker.yaw = 0.0;
    ws.walker.pitch = -0.08;

    eng.setHandsMounted(true, 0);
    // Start ScorpionRig at rest in end bay, then trigger emerge to fight position [0, -98.8]
    const rig = eng.blockout.scorpionRig;
    rig.resetToRest();
    rig.setAction({ action: 'emerge', targetXZ: [0.0, -98.8] });
    // Pre-step 60 ticks (1.0 s) so it is already emerging from the dark bay into torchlight
    for (let i = 0; i < 60; i++) rig.step();

    return { scorpInv: inv, stats: dte.info().stats };
  });
  console.log('INIT:', JSON.stringify(initInfo));

  const frameLogs = [];

  for (let f = 0; f < TOTAL_FRAMES; f++) {
    const snap = await page.evaluate((frameIdx) => {
      const eng = window.__R39_ENGINE__;
      const ws = eng.walkSim.state;
      const w = ws.walker;
      const rig = eng.blockout.scorpionRig;

      // Trigger scorpion phase transitions at exact native ticks:
      // f=0..59 (3.0 s): emerge into fight spot
      // f=60..104 (2.25 s): hiss & claw threat
      // f=105..149 (2.25 s): back_away (retreat toward dark end bay)
      if (frameIdx === 60) {
        rig.setAction({ action: 'hiss' });
      } else if (frameIdx === 105) {
        rig.setAction({ action: 'back_away', targetXZ: [0.0, -101.6] });
      }

      // Advance ScorpionRig 3 ticks at 60 Hz (native 20 fps)
      let tel = null;
      for (let t = 0; t < 3; t++) tel = rig.step();

      // Uncut freely turned player route (customCamera === null -> placeBlockoutCamera reads walker):
      // f=0..30: walk forward down aisle (z: -90.5 -> -93.6), facing straight
      // f=30..58: ordinary oblique move & turn to LEFT flank (x: 0 -> -2.25, z: -93.6 -> -94.8, yaw -> -0.52)
      // f=58..78: return toward center while looking AWAY right toward king/torch (yaw -> -0.35 right)
      // f=78..92: look BACK to scorpion center-headon (x -> 0, z -> -93.9, yaw -> 0.0)
      // f=92..108: hold head-on close hiss (dist ~4.9 m, watching near-claw torch glare vs head)
      // f=108..149: ordinary oblique move & turn to RIGHT flank (x: 0 -> +2.25, z: -93.9 -> -95.2, yaw -> +0.46)
      const smooth = (a, b, u) => {
        const c = Math.max(0, Math.min(1, u));
        const s = c * c * (3 - 2 * c);
        return a + (b - a) * s;
      };
      if (frameIdx <= 30) {
        const u = frameIdx / 30;
        w.x = 0.0;
        w.z = smooth(-90.5, -93.6, u);
        w.yaw = 0.0;
        w.pitch = smooth(-0.07, -0.11, u);
      } else if (frameIdx <= 58) {
        const u = (frameIdx - 30) / 28;
        w.x = smooth(0.0, -2.25, u);
        w.z = smooth(-93.6, -94.8, u);
        w.yaw = smooth(0.0, -0.50, u);
        w.pitch = -0.12;
      } else if (frameIdx <= 78) {
        const u = (frameIdx - 58) / 20;
        w.x = smooth(-2.25, -0.4, u);
        w.z = smooth(-94.8, -93.9, u);
        w.yaw = smooth(-0.50, -0.42, u); // looking away to the right wall/king
        w.pitch = smooth(-0.12, -0.03, u);
      } else if (frameIdx <= 92) {
        const u = (frameIdx - 78) / 14;
        w.x = smooth(-0.4, 0.0, u);
        w.z = -93.9;
        w.yaw = smooth(-0.42, 0.0, u); // look back onto scorpion
        w.pitch = smooth(-0.03, -0.12, u);
      } else if (frameIdx <= 108) {
        w.x = 0.0;
        w.z = -93.9;
        w.yaw = 0.0;
        w.pitch = -0.12;
      } else {
        const u = (frameIdx - 108) / 30;
        w.x = smooth(0.0, 2.25, u);
        w.z = smooth(-93.9, -95.2, u);
        w.yaw = smooth(0.0, 0.44, u);
        w.pitch = -0.12;
      }
      w.y = -3.5;
      w.eyeY = -1.85;

      // Sync camera & hands (do NOT overwrite scorpionRig.bodyGroup.position!)
      eng.placeBlockoutCamera();
      eng.setHandsMotion(frameIdx / 20);
      eng.blockout.galleryUnit.setLitTorches(ws.mechanisms.galleryTorchesLit, frameIdx / 20);
      eng.drawLive(false);

      const feetY = tel.legs.map((l) => ({ id: l.id, stance: l.stance, y: +l.actualFootWorld[1].toFixed(4), pastDeg: +l.jointPastLimitDeg.toFixed(1) }));
      return {
        f: frameIdx,
        action: tel.action,
        bodyWorld: tel.bodyWorld.map((v) => +v.toFixed(3)),
        bodyRollDeg: +(rig.bodyGroup.rotation.z * 180 / Math.PI).toFixed(2),
        bodyPitchDeg: +(rig.bodyGroup.rotation.x * 180 / Math.PI).toFixed(2),
        walker: { x: +w.x.toFixed(2), z: +w.z.toFixed(2), yaw: +w.yaw.toFixed(3) },
        feetY,
      };
    }, f);

    frameLogs.push(snap);
    const jpgPath = path.join(FRAMES_DIR, `f_${String(f).padStart(4, '0')}.jpg`);
    await page.screenshot({ path: jpgPath, type: 'jpeg', quality: 92 });

    if (KEY_FRAMES.has(f)) {
      const kname = KEY_FRAMES.get(f);
      await page.screenshot({ path: path.join(OUT_DIR, `still_${kname}.png`) });
      console.log(`KEY f=${f} (${kname}) action=${snap.action} body=${JSON.stringify(snap.bodyWorld)} roll=${snap.bodyRollDeg}deg`);
    }
  }

  // Encode native-speed 20 fps silent H.264 clip (1280x720)
  const mp4Path = path.join(OUT_DIR, `r39_${LABEL}_7p5s.mp4`);
  execSync(
    `ffmpeg -y -framerate 20 -i "${FRAMES_DIR}/f_%04d.jpg" -c:v libx264 -pix_fmt yuv420p -crf 23 -an -movflags +faststart "${mp4Path}"`,
    { stdio: 'pipe' },
  );
  // Remove temp JPEGs to keep disk clean
  fs.rmSync(FRAMES_DIR, { recursive: true, force: true });

  fs.writeFileSync(
    path.join(OUT_DIR, 'telemetry.json'),
    JSON.stringify({ label: LABEL, consoleErrors, frameCount: TOTAL_FRAMES, initInfo, frameLogs }, null, 2),
  );
  console.log(`DONE ${LABEL}: ${TOTAL_FRAMES} frames -> ${mp4Path}, consoleErrors=${consoleErrors.length}`);
} finally {
  await browser.close();
  vite.kill('SIGTERM');
}
