// Phase 3 Review Stop 1 capture script: 4 stills, 2 unmarked side-by-side comparisons, and 2 motion clips.
// Zero bpy, zero markings/lines/text drawn on images. Serves dist/ locally on an ephemeral port with headless Chromium (SwiftShader WebGL2).
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { openSession, writePng, args, nowS } from './lib/session.mjs';
import { OUT, ROOT } from './lib/record.mjs';

const WIDTH = 1280;
const HEIGHT = 720;
const FPS = 24;
const CLIP_SECONDS = 4;
const CLIP_FRAMES = FPS * CLIP_SECONDS; // 96 frames

const PHASE3_OUT = join(OUT, 'phase3');

function smoothstep(u) {
  const x = Math.max(0, Math.min(1, u));
  return x * x * (3 - 2 * x);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerp3(a, b, t) {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

/** Runs ffmpeg and rejects on non-zero exit. */
function runFfmpeg(ffmpegArgs) {
  return new Promise((resolve, reject) => {
    const proc = spawn('ffmpeg', ffmpegArgs, { stdio: ['ignore', 'ignore', 'pipe'] });
    let err = '';
    proc.stderr.on('data', (chunk) => { err += chunk.toString(); });
    proc.on('error', reject);
    proc.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited ${code}: ${err.slice(-600)}`));
    });
  });
}

/** Creates an unmarked 2560x720 horizontal side-by-side PNG (left = render, right = reference). */
async function buildBesidePng(leftPath, rightPath, outPath) {
  if (!existsSync(rightPath)) {
    throw new Error(`Reference picture missing: ${rightPath}`);
  }
  await runFfmpeg([
    '-y',
    '-i', leftPath,
    '-i', rightPath,
    '-filter_complex',
    `[0:v]scale=${WIDTH}:${HEIGHT}:flags=lanczos[l];[1:v]scale=${WIDTH}:${HEIGHT}:flags=lanczos[r];[l][r]hstack=inputs=2[out]`,
    '-map', '[out]',
    '-frames:v', '1',
    outPath,
  ]);
}

/** Opens an ffmpeg encoder accepting raw RGBA 1280x720 frames on stdin and writing an H.264 MP4. */
function openVideoEncoder(outPath) {
  const proc = spawn(
    'ffmpeg',
    [
      '-y',
      '-f', 'rawvideo',
      '-pixel_format', 'rgba',
      '-video_size', `${WIDTH}x${HEIGHT}`,
      '-framerate', String(FPS),
      '-i', 'pipe:0',
      '-c:v', 'libx264',
      '-preset', 'medium',
      '-crf', '18',
      '-pix_fmt', 'yuv420p',
      '-movflags', '+faststart',
      outPath,
    ],
    { stdio: ['pipe', 'ignore', 'pipe'] },
  );
  let err = '';
  proc.stderr.on('data', (chunk) => { err += chunk.toString(); });
  const done = new Promise((resolve, reject) => {
    proc.on('error', reject);
    proc.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg encode exited ${code}: ${err.slice(-600)}`));
    });
  });
  return {
    async writeFrame(buf) {
      if (!proc.stdin.write(buf)) {
        await new Promise((r) => proc.stdin.once('drain', r));
      }
    },
    async finish() {
      proc.stdin.end();
      await done;
    },
  };
}

async function main() {
  const a = args();
  const tier = a.tier || 'rough';
  const seed = a.seed !== undefined ? Number(a.seed) : null;
  mkdirSync(PHASE3_OUT, { recursive: true });

  const tStart = nowS();
  const session = await openSession({
    mode: 'capture',
    tier,
    seed,
    scene: 'blockout',
    width: WIDTH,
    height: HEIGHT,
    quiet: false,
  });

  const outputs = [];
  try {
    await session.call('setFormat', WIDTH, HEIGHT, FPS);

    // 1..4: Capture the 4 Phase 3 stills
    const stills = [
      { view: 'gallery.look', file: 'gallery-look-1280x720.png' },
      { view: 'gallery.test', file: 'gallery-test-1280x720.png' },
      { view: 'hands.test', file: 'hands-test-1280x720.png' },
      { view: 'scorpion.test', file: 'scorpion-test-1280x720.png' },
    ];

    for (const st of stills) {
      const t0 = nowS();
      await session.call('still', st.view);
      const px = await session.pixels();
      const outPath = join(PHASE3_OUT, st.file);
      const res = writePng(outPath, px);
      outputs.push(outPath);
      console.log(`[still] ${st.view} -> ${outPath} (${res.bytes} bytes, ${(nowS() - t0).toFixed(2)} s)`);
    }

    // 5..6: Unmarked horizontal side-by-side comparisons (2560x720)
    const lookRefPath = join(
      ROOT,
      session.config?.keys?.LOOK?.file || 'references/approved/Desert Tomb Expedition - R2 1B - 2720x1530.png',
    );
    const s08RefPath = join(
      ROOT,
      session.config?.keys?.S08?.file || 'references/approved/Desert Tomb Expedition - SR3 08 Gallery of Kings C - 2720x1530.png',
    );

    const lookBesidePath = join(
      PHASE3_OUT,
      'Desert Tomb Expedition - Gallery Look Beside Its Picture - 2560x720.png',
    );
    await buildBesidePng(join(PHASE3_OUT, 'gallery-look-1280x720.png'), lookRefPath, lookBesidePath);
    outputs.push(lookBesidePath);
    console.log(`[beside] ${lookBesidePath} (${statSync(lookBesidePath).size} bytes)`);

    const testBesidePath = join(
      PHASE3_OUT,
      'Desert Tomb Expedition - Gallery Test Beside Its Picture - 2560x720.png',
    );
    await buildBesidePng(join(PHASE3_OUT, 'gallery-test-1280x720.png'), s08RefPath, testBesidePath);
    outputs.push(testBesidePath);
    console.log(`[beside] ${testBesidePath} (${statSync(testBesidePath).size} bytes)`);

    // 7: Gallery Motion Clip (4 s / 96 frames @ 24 fps smooth push-in down the Gallery of Kings)
    const galleryClipPath = join(
      PHASE3_OUT,
      'Desert Tomb Expedition - Gallery Motion Clip - 1280x720.mp4',
    );
    {
      const t0 = nowS();
      await session.call('still', 'gallery.look');
      const enc = openVideoEncoder(galleryClipPath);
      const p0 = [0.047, -1.911, -70.048];
      const p1 = [0.0, -1.85, -83.5];
      const l0 = [-0.011, -1.001, -80.006];
      const l1 = [0.0, -1.65, -96.0];
      for (let i = 0; i < CLIP_FRAMES; i++) {
        const t = smoothstep(i / (CLIP_FRAMES - 1));
        const pos = lerp3(p0, p1, t);
        const lookAt = lerp3(l0, l1, t);
        await session.call('setCamera', pos, lookAt, 56.35);
        await session.call('draw');
        const px = await session.pixels();
        await enc.writeFrame(px.data);
      }
      await enc.finish();
      outputs.push(galleryClipPath);
      console.log(`[clip] ${galleryClipPath} (${statSync(galleryClipPath).size} bytes, ${(nowS() - t0).toFixed(2)} s)`);
    }

    // 8: Human Motion Test 01 (4 s / 96 frames @ 24 fps walking through gallery with articulated hands, lit torch & pry bar)
    const humanClipPath = join(
      PHASE3_OUT,
      'Desert Tomb Expedition - Human Motion Test 01 - 1280x720.mp4',
    );
    {
      const t0 = nowS();
      await session.call('still', 'hands.test');
      const enc = openVideoEncoder(humanClipPath);
      const zStart = -73.8;
      const zEnd = -79.4;
      const strideHz = 1.85;
      for (let i = 0; i < CLIP_FRAMES; i++) {
        const u = i / (CLIP_FRAMES - 1);
        const phaseS = i / FPS;
        const w = phaseS * Math.PI * 2 * strideHz;
        const z = lerp(zStart, zEnd, u);
        const headBob = Math.abs(Math.sin(w * 0.5)) * 0.024;
        const headSway = Math.sin(w * 0.5) * 0.018;
        const pos = [headSway, -1.85 + headBob, z];
        const lookAt = [headSway * 0.4, -2.02 + headBob * 0.5, z - 10.0];
        await session.call('setHandsMotion', phaseS);
        await session.call('setCamera', pos, lookAt);
        await session.call('draw');
        const px = await session.pixels();
        await enc.writeFrame(px.data);
      }
      await enc.finish();
      outputs.push(humanClipPath);
      console.log(`[clip] ${humanClipPath} (${statSync(humanClipPath).size} bytes, ${(nowS() - t0).toFixed(2)} s)`);
    }

    // Verify all 8 outputs exist with non-zero size
    for (const p of outputs) {
      const sz = statSync(p).size;
      if (sz <= 0) throw new Error(`Output file is empty: ${p}`);
    }
    console.log(`Phase 3 capture complete: ${outputs.length} files in ${(nowS() - tStart).toFixed(2)} s`);
  } finally {
    await session.close();
  }
}

await main();
