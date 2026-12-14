// Phase 3 Review Stop 1 capture script: 4 stills, 2 unmarked side-by-side comparisons, and 2 motion clips.
// Zero bpy, zero markings/lines/text drawn on images. Serves dist/ locally on an ephemeral port with headless Chromium (SwiftShader WebGL2).
// - Stills beside an approved picture are rendered at that picture's exact pixel dimensions read from its PNG header on disk.
// - Clip duration is read from config/showcase.json (quality.clipSeconds = 8 s, film.fps = 24 -> 192 frames).
// - Human Motion Test 01 is driven by the performer's input list (src/perform/ + src/walk/) through real walking, grabbing, and tool code.
import { spawn } from 'node:child_process';
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, readSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { openSession, writePng, args, nowS } from './lib/session.mjs';
import { OUT, ROOT, baseRecord, writeJson } from './lib/record.mjs';

const CLIP_WIDTH = 1280;
const CLIP_HEIGHT = 720;
const PHASE3_OUT = join(OUT, 'phase3');

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/** Reads exact pixel { width, height } from a PNG file's IHDR header on disk. */
export function readPngDimensions(filePath) {
  if (!existsSync(filePath)) {
    throw new Error(`PNG file not found: ${filePath}`);
  }
  const fd = openSync(filePath, 'r');
  try {
    const header = Buffer.alloc(24);
    const bytesRead = readSync(fd, header, 0, 24, 0);
    if (bytesRead < 24 || !header.subarray(0, 8).equals(PNG_SIGNATURE)) {
      throw new Error(`Not a valid PNG file: ${filePath}`);
    }
    const chunkType = header.subarray(12, 16).toString('ascii');
    if (chunkType !== 'IHDR') {
      throw new Error(`PNG missing IHDR chunk (${chunkType}): ${filePath}`);
    }
    const width = header.readUInt32BE(16);
    const height = header.readUInt32BE(20);
    if (width <= 0 || height <= 0) {
      throw new Error(`Invalid PNG dimensions (${width}x${height}): ${filePath}`);
    }
    return { width, height };
  } finally {
    closeSync(fd);
  }
}

/** Reads clipSeconds (quality.clipSeconds) and fps (film.fps) from config/showcase.json. */
export function readCaptureSettings(config) {
  const cfg =
    config ??
    JSON.parse(readFileSync(join(ROOT, 'config/showcase.json'), 'utf8'));
  const clipSeconds = Number(cfg?.quality?.clipSeconds);
  if (!Number.isFinite(clipSeconds) || clipSeconds <= 0) {
    throw new Error(`config/showcase.json quality.clipSeconds must be a positive number (got ${cfg?.quality?.clipSeconds})`);
  }
  const fps = Number(cfg?.film?.fps ?? cfg?.formats?.preview?.fps ?? 24);
  if (!Number.isFinite(fps) || fps <= 0) {
    throw new Error(`config/showcase.json film.fps must be a positive number (got ${fps})`);
  }
  const tickHz = Number(cfg?.clock?.tickHz ?? 60);
  const clipFrames = Math.round(clipSeconds * fps);
  return { clipSeconds, fps, tickHz, clipFrames };
}

/**
 * Computes the exact integer fixed-clock tick delta to advance the performer/WalkSimulation
 * from video frame `frameIndex - 1` to `frameIndex` (e.g. 60 Hz clock @ 24 fps -> 2/3 tick cadence).
 */
export function computePerformerStepTicks(frameIndex, fps, tickHz) {
  if (frameIndex <= 0) return 0;
  const prevTick = Math.round(((frameIndex - 1) * tickHz) / fps);
  const nextTick = Math.round((frameIndex * tickHz) / fps);
  return Math.max(0, nextTick - prevTick);
}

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
  return new Promise((resolvePromise, reject) => {
    const proc = spawn('ffmpeg', ffmpegArgs, { stdio: ['ignore', 'ignore', 'pipe'] });
    let err = '';
    proc.stderr.on('data', (chunk) => { err += chunk.toString(); });
    proc.on('error', reject);
    proc.on('close', (code) => {
      if (code === 0) resolvePromise();
      else reject(new Error(`ffmpeg exited ${code}: ${err.slice(-600)}`));
    });
  });
}

/**
 * Creates an unmarked horizontal side-by-side PNG (left = render, right = approved reference)
 * at the exact pixel height and 2x pixel width of the reference PNG on disk (no downscaling).
 */
export async function buildBesidePng(leftPath, rightPath, outPath) {
  if (!existsSync(leftPath)) {
    throw new Error(`Render picture missing: ${leftPath}`);
  }
  if (!existsSync(rightPath)) {
    throw new Error(`Reference picture missing: ${rightPath}`);
  }
  const leftDims = readPngDimensions(leftPath);
  const rightDims = readPngDimensions(rightPath);
  if (leftDims.width !== rightDims.width || leftDims.height !== rightDims.height) {
    throw new Error(
      `Render dimensions (${leftDims.width}x${leftDims.height}) do not match approved reference (${rightDims.width}x${rightDims.height})`,
    );
  }
  await runFfmpeg([
    '-y',
    '-i', leftPath,
    '-i', rightPath,
    '-filter_complex', '[0:v][1:v]hstack=inputs=2[out]',
    '-map', '[out]',
    '-frames:v', '1',
    outPath,
  ]);
  return { width: rightDims.width * 2, height: rightDims.height };
}

/** Opens an ffmpeg encoder accepting raw RGBA frames on stdin and writing an H.264 MP4. */
function openVideoEncoder(outPath, width, height, fps) {
  const proc = spawn(
    'ffmpeg',
    [
      '-y',
      '-f', 'rawvideo',
      '-pixel_format', 'rgba',
      '-video_size', `${width}x${height}`,
      '-framerate', String(fps),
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
  const done = new Promise((resolvePromise, reject) => {
    proc.on('error', reject);
    proc.on('close', (code) => {
      if (code === 0) resolvePromise();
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

export async function main() {
  const a = args();
  const tier = a.tier || 'rough';
  const seed = a.seed !== undefined ? Number(a.seed) : null;
  const clipsOnly = Boolean(a['clips-only'] || a.clipsOnly);
  mkdirSync(PHASE3_OUT, { recursive: true });

  const showcaseConfig = JSON.parse(readFileSync(join(ROOT, 'config/showcase.json'), 'utf8'));
  const baseSettings = readCaptureSettings(showcaseConfig);
  const clipSeconds = baseSettings.clipSeconds;
  const fps = a.fps !== undefined && Number.isFinite(Number(a.fps)) && Number(a.fps) > 0 ? Number(a.fps) : baseSettings.fps;
  const tickHz = baseSettings.tickHz;
  const clipFrames = Math.round(clipSeconds * fps);

  const lookRefPath = join(
    ROOT,
    showcaseConfig?.keys?.LOOK?.file || 'references/approved/Desert Tomb Expedition - R2 1B - 2720x1530.png',
  );
  const s08RefPath = join(
    ROOT,
    showcaseConfig?.keys?.S08?.file || 'references/approved/Desert Tomb Expedition - SR3 08 Gallery of Kings C - 2720x1530.png',
  );
  const lookDims = readPngDimensions(lookRefPath);
  const s08Dims = readPngDimensions(s08RefPath);

  const tStart = nowS();
  const session = await openSession({
    mode: 'capture',
    tier,
    seed,
    scene: 'blockout',
    width: CLIP_WIDTH,
    height: CLIP_HEIGHT,
    quiet: false,
  });

  const outputs = [];
  try {
    // 1..2: Stills beside approved pictures rendered at each reference PNG's exact pixel dimensions on disk
    const besideStills = clipsOnly ? [] : [
      {
        view: 'gallery.look',
        dims: lookDims,
        refPath: lookRefPath,
        file: `gallery-look-${lookDims.width}x${lookDims.height}.png`,
        besideFile: `Desert Tomb Expedition - Gallery Look Beside Its Picture - ${lookDims.width * 2}x${lookDims.height}.png`,
      },
      {
        view: 'gallery.test',
        dims: s08Dims,
        refPath: s08RefPath,
        file: `gallery-test-${s08Dims.width}x${s08Dims.height}.png`,
        besideFile: `Desert Tomb Expedition - Gallery Test Beside Its Picture - ${s08Dims.width * 2}x${s08Dims.height}.png`,
      },
    ];

    for (const st of besideStills) {
      const t0 = nowS();
      await session.call('setFormat', st.dims.width, st.dims.height, fps);
      await session.call('still', st.view);
      const px = await session.pixels();
      const outPath = join(PHASE3_OUT, st.file);
      const res = writePng(outPath, px);
      outputs.push(outPath);
      console.log(`[still] ${st.view} (${st.dims.width}x${st.dims.height}) -> ${outPath} (${res.bytes} bytes, ${(nowS() - t0).toFixed(2)} s)`);

      const besidePath = join(PHASE3_OUT, st.besideFile);
      const bDims = await buildBesidePng(outPath, st.refPath, besidePath);
      outputs.push(besidePath);
      console.log(`[beside] ${besidePath} (${bDims.width}x${bDims.height}, ${statSync(besidePath).size} bytes)`);
    }

    // 3..4: Non-beside Phase 3 stills at clip format
    await session.call('setFormat', CLIP_WIDTH, CLIP_HEIGHT, fps);
    const otherStills = [
      { view: 'hands.test', file: `hands-test-${CLIP_WIDTH}x${CLIP_HEIGHT}.png` },
      { view: 'scorpion.test', file: `scorpion-test-${CLIP_WIDTH}x${CLIP_HEIGHT}.png` },
    ];
    for (const st of clipsOnly ? [] : otherStills) {
      const t0 = nowS();
      await session.call('still', st.view);
      const px = await session.pixels();
      const outPath = join(PHASE3_OUT, st.file);
      const res = writePng(outPath, px);
      outputs.push(outPath);
      console.log(`[still] ${st.view} -> ${outPath} (${res.bytes} bytes, ${(nowS() - t0).toFixed(2)} s)`);
    }

    // 5: Gallery Motion Clip (quality.clipSeconds = 8 s @ 24 fps = 192 frames)
    const galleryClipPath = join(
      PHASE3_OUT,
      `Desert Tomb Expedition - Gallery Motion Clip - ${CLIP_WIDTH}x${CLIP_HEIGHT}.mp4`,
    );
    {
      const t0 = nowS();
      await session.call('still', 'gallery.look');
      const enc = openVideoEncoder(galleryClipPath, CLIP_WIDTH, CLIP_HEIGHT, fps);
      const p0 = [0.0, -2.014, -71.277];
      const p1 = [0.0, -1.85, -83.5];
      const l0 = [0.0, -0.918, -81.217];
      const l1 = [0.0, -1.65, -96.0];
      for (let i = 0; i < clipFrames; i++) {
        const t = smoothstep(i / Math.max(1, clipFrames - 1));
        const pos = lerp3(p0, p1, t);
        const lookAt = lerp3(l0, l1, t);
        await session.call('setCamera', pos, lookAt, 61.84);
        await session.call('draw');
        const px = await session.pixels();
        await enc.writeFrame(px.data);
      }
      await enc.finish();
      outputs.push(galleryClipPath);
      console.log(`[clip] ${galleryClipPath} (${clipSeconds}s / ${clipFrames} frames, ${statSync(galleryClipPath).size} bytes, ${(nowS() - t0).toFixed(2)} s)`);
    }

    // 6: Human Motion Test 01 (quality.clipSeconds = 8 s @ 24 fps = 192 frames)
    // Driven by the performer's input list (src/perform/performer.ts) through real walking, grabbing, and tool code (src/walk/simulation.ts).
    const humanClipPath = join(
      PHASE3_OUT,
      `Desert Tomb Expedition - Human Motion Test 01 - ${CLIP_WIDTH}x${CLIP_HEIGHT}.mp4`,
    );
    {
      const t0 = nowS();
      const clipInfo = await session.call('startPerformerClip', 'human-motion', seed, clipSeconds);
      const enc = openVideoEncoder(humanClipPath, CLIP_WIDTH, CLIP_HEIGHT, fps);
      for (let i = 0; i < clipFrames; i++) {
        const dticks = computePerformerStepTicks(i, fps, clipInfo.tickHz ?? tickHz);
        if (dticks > 0) {
          await session.call('stepPerformerClip', dticks);
        }
        await session.call('draw');
        const px = await session.pixels();
        await enc.writeFrame(px.data);
      }
      await enc.finish();
      outputs.push(humanClipPath);
      console.log(
        `[clip] ${humanClipPath} (${clipSeconds}s / ${clipFrames} frames, performer commands=${clipInfo.walkCommandsCount}, ${statSync(humanClipPath).size} bytes, ${(nowS() - t0).toFixed(2)} s)`,
      );
    }

    // Verify all 8 outputs exist with non-zero size
    for (const p of outputs) {
      const sz = statSync(p).size;
      if (sz <= 0) throw new Error(`Output file is empty: ${p}`);
    }
    const captureRecord = baseRecord({
      what: 'tools/phase3-capture.mjs',
      codeHash: session.code,
      tier,
      seed,
      outputs: outputs.map((p) => p.slice(OUT.length - 8)),
      elapsedSeconds: Math.round((nowS() - tStart) * 100) / 100,
    });
    writeJson(join(PHASE3_OUT, 'capture-record.json'), captureRecord);
    console.log(`Phase 3 capture complete: ${outputs.length} files in ${(nowS() - tStart).toFixed(2)} s (code ${session.code})`);
  } finally {
    await session.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await main();
}
