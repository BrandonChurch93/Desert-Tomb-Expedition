#!/usr/bin/env node
// Record Preview 03: Unified 9-Area Tomb World Walk-Through Clip (1280x720, 30 fps, h264, yuv420p, silent).
// Uses verified camera paths from src/capture/filmShots.ts across all 9 unified areas in narrative order.
// Usage: node tools/preview03-capture.mjs [--tier rough|preview] [--seconds-per-shot 3] [--out path]

import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { openSession, writePng, args, nowS } from './lib/session.mjs';

const sha256File = (p) => createHash('sha256').update(readFileSync(p)).digest('hex');

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const a = args();
const TIER = a.tier || 'rough';
const WIDTH = 1280;
const HEIGHT = 720;
const FPS = 30;
const SECONDS_PER_SHOT = Number(a['seconds-per-shot'] || 3);
const FRAMES_PER_SHOT = Math.round(SECONDS_PER_SHOT * FPS);
const OUT_DIR = join(ROOT, 'out', 'work', 'preview03');
const FRAMES_DIR = join(OUT_DIR, 'frames');
const OUT_MP4 = a.out ? resolve(ROOT, a.out) : join(OUT_DIR, 'preview03_unified_world_1280x720.mp4');

// Exact 11-shot narrative sequence across all 9 unified areas
const SHOT_SEQUENCE = [
  { id: 'S01', primeViews: ['exterior.camp'] },
  { id: 'S02', primeViews: ['exterior.front'] },
  { id: 'S03', primeViews: ['ramp.s03'] },
  { id: 'S04', primeViews: ['pillars.s04'] },
  { id: 'S05', primeViews: ['treasury.s05'] },
  { id: 'S06', primeViews: ['bridge.test'] },
  { id: 'S07', primeViews: ['keyroom.test'] },
  { id: 'S08', primeViews: ['gallery.look'] },
  { id: 'S09', primeViews: ['scorpion.test'] },
  { id: 'S10', primeViews: ['burial.walker'] },
  { id: 'S12', primeViews: ['gallery.look', 'escape.s12'] },
];

mkdirSync(OUT_DIR, { recursive: true });
mkdirSync(FRAMES_DIR, { recursive: true });

// Load verified shot definitions directly from src/capture/filmShots.ts
const vite = await createServer({
  root: ROOT,
  logLevel: 'silent',
  server: { middlewareMode: true },
  appType: 'custom',
});
let getFilmShotById;
let sampleFilmShotCamera;
try {
  const mod = await vite.ssrLoadModule('/src/capture/filmShots.ts');
  getFilmShotById = mod.getFilmShotById;
  sampleFilmShotCamera = mod.sampleFilmShotCamera;
} finally {
  await vite.close();
}

const shots = SHOT_SEQUENCE.map((entry) => ({
  ...entry,
  spec: getFilmShotById(entry.id),
}));

const totalFrames = shots.length * FRAMES_PER_SHOT;
console.log(
  `[preview03] starting capture: ${shots.length} shots x ${FRAMES_PER_SHOT} frames = ${totalFrames} frames (${(totalFrames / FPS).toFixed(2)} s) at ${WIDTH}x${HEIGHT} ${FPS} fps, tier=${TIER}`,
);

const session = await openSession({ tier: TIER, scene: 'blockout', quiet: true });
const tStart = nowS();

const ffmpeg = spawn(
  'ffmpeg',
  [
    '-y',
    '-f', 'rawvideo',
    '-pix_fmt', 'rgba',
    '-s', `${WIDTH}x${HEIGHT}`,
    '-r', String(FPS),
    '-i', 'pipe:0',
    '-an',
    '-c:v', 'libx264',
    '-pix_fmt', 'yuv420p',
    '-preset', 'medium',
    '-crf', '18',
    '-movflags', '+faststart',
    OUT_MP4,
  ],
  { stdio: ['pipe', 'inherit', 'pipe'] },
);

let ffmpegStderr = '';
ffmpeg.stderr.on('data', (chunk) => {
  ffmpegStderr += chunk.toString();
});

const writeFrameToFfmpeg = (rgbaBuf) =>
  new Promise((resolveWrite, rejectWrite) => {
    const ok = ffmpeg.stdin.write(rgbaBuf, (err) => {
      if (err) rejectWrite(err);
    });
    if (ok) resolveWrite();
    else ffmpeg.stdin.once('drain', resolveWrite);
  });

try {
  await session.call('setFormat', WIDTH, HEIGHT, FPS);

  let frameCounter = 0;
  for (let sIdx = 0; sIdx < shots.length; sIdx++) {
    const { id, primeViews, spec } = shots[sIdx];
    const shotT0 = nowS();
    for (const v of primeViews) {
      await session.call('still', v);
    }

    const midFrame = Math.floor(FRAMES_PER_SHOT / 2);
    for (let f = 0; f < FRAMES_PER_SHOT; f++) {
      const t = FRAMES_PER_SHOT > 1 ? f / (FRAMES_PER_SHOT - 1) : 0;
      const cam = sampleFilmShotCamera(spec, t);
      await session.call('setCamera', cam.pos, cam.lookAt, cam.vfovDeg);
      await session.call('draw');
      const px = await session.pixels();
      await writeFrameToFfmpeg(px.data);
      if (f === midFrame) {
        writePng(join(FRAMES_DIR, `${String(sIdx + 1).padStart(2, '0')}_${id}_mid.png`), px);
      }
      frameCounter++;
    }
    const shotDt = nowS() - shotT0;
    console.log(
      `[preview03] ${String(sIdx + 1).padStart(2, '0')}/${shots.length} ${id} (${spec.title}) — ${FRAMES_PER_SHOT} frames in ${shotDt.toFixed(1)} s (total ${frameCounter}/${totalFrames})`,
    );
  }

  ffmpeg.stdin.end();
  const exitCode = await new Promise((resolveExit) => ffmpeg.on('close', resolveExit));
  if (exitCode !== 0) {
    throw new Error(`ffmpeg exited with code ${exitCode}:\n${ffmpegStderr}`);
  }

  const totalDt = nowS() - tStart;
  const st = statSync(OUT_MP4);
  const hash = sha256File(OUT_MP4);
  console.log(`[preview03] DONE in ${totalDt.toFixed(1)} s`);
  console.log(`[preview03] file: ${OUT_MP4}`);
  console.log(`[preview03] bytes: ${st.size}`);
  console.log(`[preview03] sha256: ${hash}`);
} finally {
  await session.close();
}
