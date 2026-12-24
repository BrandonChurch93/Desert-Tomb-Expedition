#!/usr/bin/env node
// Portfolio looping video exporter (npm run loop) — Order 495bg Part B (Ruling 538zg).
// Specs: kit/01-BRIEF.md (The card), kit/03-METHOD.md:298, kit/08-BUILD-ORDER.md:265, kit/09-QA-GAUNTLET.md:101, config/showcase.json.
// CPU + ffmpeg/ffprobe only. No film render, no GPU job, no audio generation, no paid calls.

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { PNG } from 'pngjs';

const MB_DECIMAL = 1_000_000;
const FRAME_EXTS = new Set(['.png', '.jpg', '.jpeg']);

/** Loads config/showcase.json from repo root. */
export function loadShowcaseConfig(root = process.cwd()) {
  return JSON.parse(readFileSync(join(root, 'config', 'showcase.json'), 'utf8'));
}

/** Validates loop duration against config.film.loop.minSeconds .. maxSeconds. */
export function validateLoopDuration(durationSec, config) {
  const minS = Number(config?.film?.loop?.minSeconds ?? 6);
  const maxS = Number(config?.film?.loop?.maxSeconds ?? 9);
  if (!Number.isFinite(durationSec) || durationSec < minS || durationSec > maxS) {
    return {
      ok: false,
      minS,
      maxS,
      error: `Loop duration ${durationSec} s must be between ${minS} s and ${maxS} s (config.film.loop)`,
    };
  }
  return { ok: true, minS, maxS };
}

/** Computes even-pixel centred ffmpeg crop parameters for aspect strings like "4:3" or "1:1". */
export function computeAspectCrop(width, height, aspect) {
  const m = String(aspect).trim().match(/^(\d+(?:\.\d+)?):(\d+(?:\.\d+)?)$/);
  if (!m) throw new Error(`Invalid crop aspect ratio "${aspect}" (expected W:H, e.g. 4:3 or 1:1)`);
  const aw = Number(m[1]);
  const ah = Number(m[2]);
  const targetRatio = aw / ah;
  const srcRatio = width / height;

  let cw;
  let ch;
  if (srcRatio >= targetRatio) {
    ch = height;
    cw = Math.floor(height * targetRatio);
  } else {
    cw = width;
    ch = Math.floor(width / targetRatio);
  }
  // Ensure even dimensions for yuv420p H.264
  cw = Math.max(2, cw - (cw % 2));
  ch = Math.max(2, ch - (ch % 2));
  const x = Math.floor((width - cw) / 2);
  const y = Math.floor((height - ch) / 2);
  const tag = `${m[1]}x${m[2]}`;
  return { width: cw, height: ch, x, y, tag, filter: `crop=${cw}:${ch}:${x}:${y}` };
}

/** Resolves exact output filenames from config.export.files. */
export function resolveLoopOutputNames(config, resLabel = '3840x2160') {
  const files = config?.export?.files ?? {};
  const loopTpl = files.portfolioLoop || 'Desert Tomb Expedition - Portfolio Looping Video - <Res>.mp4';
  const shotTpl = files.portfolioScreenshot || 'Desert Tomb Expedition - Portfolio Screenshot - <Res>.png';
  const crops = Array.isArray(config?.film?.loop?.crops) ? config.film.loop.crops : ['4:3', '1:1'];

  return {
    masterLoop: loopTpl.replace(/<Res>/g, resLabel),
    screenshot: shotTpl.replace(/<Res>/g, resLabel),
    webCopy720: loopTpl.replace(/<Res>/g, '1280x720'),
    crops: crops.map((c) => ({
      aspect: c,
      name: `Desert Tomb Expedition - Portfolio Looping Video - Crop ${c.replace(':', 'x')}.mp4`,
    })),
  };
}

/** Probes media file via ffprobe JSON. */
export function probeMedia(filePath) {
  const raw = execFileSync(
    'ffprobe',
    ['-v', 'error', '-print_format', 'json', '-show_streams', '-show_format', filePath],
    { encoding: 'utf8' },
  );
  return JSON.parse(raw);
}

/** Computes RGB pixel difference metrics between two PNG files (same dimensions). */
export function comparePngFrames(firstPngPath, lastPngPath) {
  const a = PNG.sync.read(readFileSync(firstPngPath));
  const b = PNG.sync.read(readFileSync(lastPngPath));
  if (a.width !== b.width || a.height !== b.height) {
    throw new Error(`Frame dimension mismatch: ${a.width}x${a.height} vs ${b.width}x${b.height}`);
  }
  const pixels = a.width * a.height;
  let sumAbs = 0;
  let sumSq = 0;
  let maxDiff = 0;
  for (let i = 0; i < a.data.length; i += 4) {
    for (let c = 0; c < 3; c += 1) {
      const d = Math.abs(a.data[i + c] - b.data[i + c]);
      sumAbs += d;
      sumSq += d * d;
      if (d > maxDiff) maxDiff = d;
    }
  }
  const channels = pixels * 3;
  const mae = channels > 0 ? sumAbs / channels : 0;
  const rmse = channels > 0 ? Math.sqrt(sumSq / channels) : 0;
  return { width: a.width, height: a.height, pixels, mae, rmse, maxDiff };
}

function listSortedFrames(dirPath) {
  const entries = readdirSync(dirPath, { withFileTypes: true })
    .filter((e) => e.isFile() && FRAME_EXTS.has(extname(e.name).toLowerCase()))
    .map((e) => e.name)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
  return entries.map((name) => join(dirPath, name));
}

function runFfmpeg(args) {
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: 'pipe' });
}

/**
 * Exports the portfolio looping video, frame-0 screenshot, 4:3 & 1:1 crops, <=10 MB 720p web copy,
 * and measures last-frame vs first-frame loop closure.
 */
export function exportPortfolioLoop({
  input,
  start = 0,
  duration,
  fps,
  outDir = 'out/work/loop',
  res,
  keepRes = false,
  maxClosureMae = 12,
  config = loadShowcaseConfig(),
}) {
  if (!input || !existsSync(input)) {
    throw new Error(`Input not found: ${input}`);
  }
  const targetFps = Number(fps ?? config?.film?.fps ?? 30);
  const startSec = Number(start ?? 0);
  if (!Number.isFinite(startSec) || startSec < 0) {
    throw new Error(`Invalid --start "${start}" (must be >= 0)`);
  }

  const stat = statSync(input);
  const isDir = stat.isDirectory();
  let durationSec = Number(duration);

  let selectedFrames = [];
  if (isDir) {
    const allFrames = listSortedFrames(input);
    if (allFrames.length === 0) throw new Error(`No image frames (.png/.jpg) found in ${input}`);
    const startIdx = Math.round(startSec * targetFps);
    if (!Number.isFinite(durationSec)) {
      durationSec = (allFrames.length - startIdx) / targetFps;
    }
    const durCheck = validateLoopDuration(durationSec, config);
    if (!durCheck.ok) throw new Error(durCheck.error);
    const needed = Math.round(durationSec * targetFps);
    selectedFrames = allFrames.slice(startIdx, startIdx + needed);
    if (selectedFrames.length < needed) {
      throw new Error(`Frame folder has ${selectedFrames.length} frames from offset ${startIdx}, need ${needed} (${durationSec} s @ ${targetFps} fps)`);
    }
  } else {
    const probe = probeMedia(input);
    const vStream = (probe.streams ?? []).find((s) => s.codec_type === 'video');
    if (!vStream) throw new Error(`Input file has no video stream: ${input}`);
    const srcDur = Number(vStream.duration ?? probe.format?.duration ?? 0);
    if (!Number.isFinite(durationSec)) {
      durationSec = Math.max(0, srcDur - startSec);
    }
    const durCheck = validateLoopDuration(durationSec, config);
    if (!durCheck.ok) throw new Error(durCheck.error);
    if (srcDur > 0 && startSec + durationSec > srcDur + 0.05) {
      throw new Error(`Requested window [${startSec}s, ${(startSec + durationSec).toFixed(2)}s] exceeds source duration ${srcDur.toFixed(2)}s`);
    }
  }

  mkdirSync(outDir, { recursive: true });

  // Determine target resolution label & scale filter
  let targetW = null;
  let targetH = null;
  let resLabel = res || '3840x2160';
  if (keepRes) {
    const samplePath = isDir ? selectedFrames[0] : input;
    const p = probeMedia(samplePath);
    const vs = (p.streams ?? []).find((s) => s.codec_type === 'video');
    targetW = Number(vs.width);
    targetH = Number(vs.height);
    resLabel = `${targetW}x${targetH}`;
  } else {
    const rm = String(resLabel).match(/^(\d+)x(\d+)$/i);
    if (!rm) throw new Error(`Invalid --res "${resLabel}" (expected WxH, e.g. 3840x2160)`);
    targetW = Number(rm[1]);
    targetH = Number(rm[2]);
  }

  const names = resolveLoopOutputNames(config, resLabel);
  const masterPath = join(outDir, names.masterLoop);
  const shotPath = join(outDir, names.screenshot);
  const webPath = join(outDir, names.webCopy720);

  // Build master silent loop
  const scaleFilter = `scale=${targetW}:${targetH}:flags=lanczos,fps=${targetFps},format=yuv420p`;
  if (isDir) {
    const concatPath = join(outDir, '.loop-frames.ffconcat');
    const frameDur = (1 / targetFps).toFixed(6);
    const lines = ['ffconcat version 1.0'];
    for (const f of selectedFrames) {
      lines.push(`file '${resolve(f).replace(/'/g, "'\\''")}'`);
      lines.push(`duration ${frameDur}`);
    }
    // Repeat last frame path per ffmpeg ffconcat spec so last duration is honored
    lines.push(`file '${resolve(selectedFrames[selectedFrames.length - 1]).replace(/'/g, "'\\''")}'`);
    writeFileSync(concatPath, `${lines.join('\n')}\n`, 'utf8');
    runFfmpeg([
      '-f', 'concat', '-safe', '0', '-i', concatPath,
      '-an', '-vf', scaleFilter,
      '-c:v', 'libx264', '-crf', '18', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
      masterPath,
    ]);
  } else {
    runFfmpeg([
      '-ss', String(startSec), '-t', String(durationSec), '-i', input,
      '-an', '-vf', scaleFilter,
      '-c:v', 'libx264', '-crf', '18', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
      masterPath,
    ]);
  }

  // Probe master loop
  const masterProbe = probeMedia(masterPath);
  const masterVideo = (masterProbe.streams ?? []).find((s) => s.codec_type === 'video');
  const masterAudioStreams = (masterProbe.streams ?? []).filter((s) => s.codec_type === 'audio').length;
  const masterBytes = statSync(masterPath).size;
  const masterW = Number(masterVideo.width);
  const masterH = Number(masterVideo.height);
  const masterFrames = Number(masterVideo.nb_frames ?? Math.round(durationSec * targetFps));
  const masterDur = Number(masterVideo.duration ?? masterProbe.format?.duration ?? durationSec);

  // Extract frame 0 (portfolio screenshot) and last frame for loop-closure check
  runFfmpeg(['-i', masterPath, '-vf', 'select=eq(n\\,0)', '-vframes', '1', shotPath]);
  const lastFramePath = join(outDir, '.loop-last-frame.png');
  const lastIdx = Math.max(0, masterFrames - 1);
  runFfmpeg(['-i', masterPath, '-vf', `select=eq(n\\,${lastIdx})`, '-vframes', '1', lastFramePath]);
  const closureMetrics = comparePngFrames(shotPath, lastFramePath);
  const closure = {
    ...closureMetrics,
    maxClosureMae,
    ok: closureMetrics.mae <= maxClosureMae,
  };

  // Export aspect-ratio crops (4:3, 1:1)
  const cropResults = [];
  for (const c of names.crops) {
    const spec = computeAspectCrop(masterW, masterH, c.aspect);
    const cropPath = join(outDir, c.name);
    runFfmpeg([
      '-i', masterPath,
      '-an', '-vf', `${spec.filter},format=yuv420p`,
      '-c:v', 'libx264', '-crf', '20', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
      cropPath,
    ]);
    const cp = probeMedia(cropPath);
    const cv = (cp.streams ?? []).find((s) => s.codec_type === 'video');
    cropResults.push({
      aspect: c.aspect,
      path: cropPath,
      width: Number(cv.width),
      height: Number(cv.height),
      bytes: statSync(cropPath).size,
      audioStreams: (cp.streams ?? []).filter((s) => s.codec_type === 'audio').length,
    });
  }

  // Export 1280x720 web copy capped at config.repo.hostedFileMaxMb (10 MB decimal)
  const webMaxMb = Number(config?.repo?.hostedFileMaxMb ?? 10);
  const webMaxBytes = Math.floor(webMaxMb * MB_DECIMAL);
  let webCrf = 23;
  let webBytes = 0;
  for (const crf of [23, 28, 32, 36]) {
    webCrf = crf;
    runFfmpeg([
      '-i', masterPath,
      '-an', '-vf', 'scale=1280:720:flags=lanczos,format=yuv420p',
      '-c:v', 'libx264', '-crf', String(crf), '-preset', 'medium', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
      webPath,
    ]);
    webBytes = statSync(webPath).size;
    if (webBytes <= webMaxBytes) break;
  }
  const webProbe = probeMedia(webPath);
  const webVideo = (webProbe.streams ?? []).find((s) => s.codec_type === 'video');
  const webCopy = {
    path: webPath,
    width: Number(webVideo.width),
    height: Number(webVideo.height),
    bytes: webBytes,
    mbDecimal: Number((webBytes / MB_DECIMAL).toFixed(3)),
    maxMbDecimal: webMaxMb,
    crf: webCrf,
    audioStreams: (webProbe.streams ?? []).filter((s) => s.codec_type === 'audio').length,
    ok: webBytes <= webMaxBytes,
  };

  const report = {
    ok: masterAudioStreams === 0 && webCopy.ok && closure.ok,
    input: { path: input, kind: isDir ? 'frames' : 'mp4', startSec, durationSec, fps: targetFps },
    master: {
      path: masterPath,
      width: masterW,
      height: masterH,
      durationSec: masterDur,
      frames: masterFrames,
      bytes: masterBytes,
      audioStreams: masterAudioStreams,
    },
    screenshot: { path: shotPath, bytes: statSync(shotPath).size },
    webCopy720: webCopy,
    crops: cropResults,
    closure,
  };

  writeFileSync(join(outDir, 'loop-report.json'), `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  return report;
}

function parseCliArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--keep-res') args.keepRes = true;
    else if (a === '--help' || a === '-h') args.help = true;
    else if (a.startsWith('--')) {
      const key = a.slice(2);
      const val = argv[i + 1];
      if (val === undefined || val.startsWith('--')) throw new Error(`Missing value for --${key}`);
      args[key] = val;
      i += 1;
    }
  }
  return args;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = parseCliArgs(process.argv.slice(2));
  if (args.help || !args.input) {
    console.log(
      [
        'Usage: npm run loop -- --input <mp4-or-frame-dir> [--start <sec>] [--duration <6..9>] [--fps 30] [--res 3840x2160 | --keep-res] [--out out/work/loop] [--max-closure-mae 12]',
        'Outputs: master silent loop MP4, frame-0 screenshot PNG, 1280x720 web copy (<= 10 MB), 4:3 & 1:1 crop MP4s, and loop-report.json.',
      ].join('\n'),
    );
    process.exit(args.help ? 0 : 1);
  }
  const report = exportPortfolioLoop({
    input: args.input,
    start: args.start !== undefined ? Number(args.start) : 0,
    duration: args.duration !== undefined ? Number(args.duration) : (args.length !== undefined ? Number(args.length) : undefined),
    fps: args.fps !== undefined ? Number(args.fps) : undefined,
    outDir: args.out || 'out/work/loop',
    res: args.res,
    keepRes: Boolean(args.keepRes),
    maxClosureMae: args['max-closure-mae'] !== undefined ? Number(args['max-closure-mae']) : 12,
  });
  console.log(JSON.stringify(report, null, 2));
  if (!report.ok) process.exit(1);
}
