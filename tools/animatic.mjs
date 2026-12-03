// Phase 1 rough cut builder: validates cut/cut-list.json against config/showcase.json
// and builds the silent preview animatic MP4 from approved reference pictures (read-only).
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT, loadConfig } from './lib/config.mjs';

export const DEFAULT_SERIF_FONTS = [
  '/usr/share/fonts/truetype/noto/NotoSerif-Regular.ttf',
  '/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf',
  '/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf',
  '/usr/share/fonts/truetype/freefont/FreeSerif.ttf',
];

export function resolveSerifFont(candidates = DEFAULT_SERIF_FONTS) {
  for (const fontPath of candidates) {
    if (existsSync(fontPath)) return fontPath;
  }
  throw new Error(
    `No plain serif TrueType font found. Checked: ${candidates.join(', ')}`,
  );
}

export function buildRoughCutFilename(config, nn = '01') {
  const padded = String(nn).padStart(2, '0');
  if (!/^\d{2}$/.test(padded)) {
    throw new Error(`Invalid preview number "${nn}": expected a two-digit number (01-99).`);
  }
  const template = config?.export?.files?.previewRoughCut;
  if (typeof template !== 'string' || !template.includes('<NN>')) {
    throw new Error('config.export.files.previewRoughCut is missing or lacks <NN>.');
  }
  return template.replace('<NN>', padded);
}

export function escapeDrawtextValue(value) {
  return String(value)
    .replace(/\\/g, '\\\\')
    .replace(/:/g, '\\:')
    .replace(/'/g, "\\'")
    .replace(/%/g, '\\%');
}

export function buildDrawtextFilter({ text, fontPath, startSeconds, endSeconds, height }) {
  const fontSize = Math.max(24, Math.round(height * 0.06));
  const escapedText = escapeDrawtextValue(text);
  const escapedFont = escapeDrawtextValue(fontPath);
  const start = Number(startSeconds).toFixed(3);
  const end = Number(endSeconds).toFixed(3);
  // Matches messages.look: "floating words, warm white, soft shadow, no panel"
  return (
    `drawtext=fontfile='${escapedFont}':text='${escapedText}'` +
    `:fontsize=${fontSize}:fontcolor=0xF7F1E3` +
    `:box=0:borderw=0` +
    `:shadowcolor=0x0C0906@0.78:shadowx=2:shadowy=3` +
    `:x=(w-text_w)/2:y=round(h*0.74)` +
    `:enable='between(t,${start},${end})'`
  );
}

export function validateCutList(cutList, config, { root = ROOT, checkDisk = true } = {}) {
  const errors = [];
  const bpm = config?.music?.grid?.bpm;
  const beatsPerBar = config?.music?.grid?.beatsPerBar;
  const fps = config?.film?.fps;
  const bodySeconds = config?.film?.bodySeconds;
  const maxSeconds = config?.film?.maxSeconds;
  const minShotSeconds = config?.film?.minShotSeconds ?? 0;
  const momentsCount = Array.isArray(config?.film?.moments) ? config.film.moments.length : 0;
  const expectedFirstTake = config?.messages?.items?.[0]?.take;

  if (!Number.isFinite(bpm) || bpm <= 0) errors.push('config.music.grid.bpm must be a positive number.');
  if (!Number.isFinite(beatsPerBar) || beatsPerBar <= 0) errors.push('config.music.grid.beatsPerBar must be a positive number.');
  if (!Number.isFinite(fps) || fps <= 0) errors.push('config.film.fps must be a positive number.');
  if (!Number.isFinite(bodySeconds) || bodySeconds <= 0) errors.push('config.film.bodySeconds must be a positive number.');
  if (!Number.isFinite(maxSeconds) || maxSeconds < bodySeconds) errors.push('config.film.maxSeconds must be >= config.film.bodySeconds.');
  if (momentsCount !== 9) errors.push(`config.film.moments must have 9 entries (found ${momentsCount}).`);
  if (typeof expectedFirstTake !== 'string' || !expectedFirstTake) errors.push('config.messages.items[0].take is missing.');

  if (!cutList || !Array.isArray(cutList.shots) || cutList.shots.length === 0) {
    errors.push('cut-list.json must contain a non-empty shots array.');
    return { ok: false, errors, summary: null, timeline: [] };
  }

  const secondsPerBar = (60 / bpm) * beatsPerBar;
  const framesPerBar = Math.round(secondsPerBar * fps);
  if (Math.abs(secondsPerBar * fps - framesPerBar) > 1e-6) {
    errors.push(`Grid bar duration (${secondsPerBar}s) does not align to whole frames at ${fps} fps.`);
  }

  const seenIds = new Set();
  const momentsSeen = new Set();
  const pickupShots = [];
  const timeline = [];
  let prevMoment = 0;
  let barCursor = 0;
  let frameCursor = 0;

  for (let i = 0; i < cutList.shots.length; i += 1) {
    const shot = cutList.shots[i];
    const label = shot?.id ? `shot ${shot.id}` : `shots[${i}]`;

    if (typeof shot?.id !== 'string' || !shot.id.trim()) {
      errors.push(`${label}: id must be a non-empty string.`);
    } else if (seenIds.has(shot.id)) {
      errors.push(`${label}: duplicate shot id.`);
    } else {
      seenIds.add(shot.id);
    }

    if (!Number.isInteger(shot?.moment) || shot.moment < 1 || shot.moment > momentsCount) {
      errors.push(`${label}: moment must be an integer between 1 and ${momentsCount}.`);
    } else {
      if (shot.moment < prevMoment) {
        errors.push(`${label}: moment ${shot.moment} appears after moment ${prevMoment} (moments must be in order).`);
      }
      prevMoment = shot.moment;
      momentsSeen.add(shot.moment);
    }

    if (typeof shot?.unit !== 'string' || !(shot.unit in (config.units ?? {}))) {
      errors.push(`${label}: unit "${shot?.unit}" is not in config.units.`);
    }

    let pictureFile = null;
    if (typeof shot?.picture !== 'string' || !(shot.picture in (config.keys ?? {}))) {
      errors.push(`${label}: picture "${shot?.picture}" is not a valid id in config.keys.`);
    } else {
      pictureFile = config.keys[shot.picture].file;
      if (typeof pictureFile !== 'string' || !pictureFile.startsWith('references/approved/')) {
        errors.push(`${label}: picture "${shot.picture}" file "${pictureFile}" is not under references/approved/.`);
      } else if (checkDisk && !existsSync(join(root, pictureFile))) {
        errors.push(`${label}: picture "${shot.picture}" file is missing on disk: ${pictureFile}`);
      }
    }

    if (typeof shot?.action !== 'string' || !shot.action.trim()) {
      errors.push(`${label}: action must be a non-empty string describing what the performer does.`);
    }

    if (!Number.isInteger(shot?.bars) || shot.bars < 1) {
      errors.push(`${label}: bars must be a positive whole integer (found ${JSON.stringify(shot?.bars)}).`);
    }

    const bars = Number.isInteger(shot?.bars) && shot.bars >= 1 ? shot.bars : 0;
    const durationSeconds = bars * secondsPerBar;
    const frames = bars * framesPerBar;

    if (bars >= 1 && durationSeconds < minShotSeconds) {
      errors.push(`${label}: duration ${durationSeconds}s is shorter than film.minShotSeconds (${minShotSeconds}s).`);
    }

    if (shot?.pickupMessage !== undefined) {
      pickupShots.push({ label, shot, durationSeconds });
    }

    timeline.push({
      index: i,
      id: shot?.id ?? `shot-${i + 1}`,
      moment: shot?.moment,
      timingId: shot?.timingId ?? null,
      unit: shot?.unit,
      picture: shot?.picture,
      pictureFile,
      bars,
      startBar: barCursor + 1,
      endBar: barCursor + bars,
      startSeconds: barCursor * secondsPerBar,
      endSeconds: (barCursor + bars) * secondsPerBar,
      durationSeconds,
      startFrame: frameCursor,
      endFrame: frameCursor + frames - 1,
      frames,
      hit: shot?.hit ?? null,
      pickupMessage: shot?.pickupMessage ?? null,
      action: shot?.action ?? '',
    });

    barCursor += bars;
    frameCursor += frames;
  }

  for (let m = 1; m <= momentsCount; m += 1) {
    if (!momentsSeen.has(m)) {
      errors.push(`Moment ${m} ("${config.film.moments[m - 1]}") is missing from the cut list.`);
    }
  }

  if (pickupShots.length !== 1) {
    errors.push(`First pick-up message must appear exactly once in moment 1 (found ${pickupShots.length} shots with pickupMessage).`);
  } else {
    const { label, shot, durationSeconds } = pickupShots[0];
    if (shot.moment !== 1) {
      errors.push(`${label}: pickupMessage must appear in moment 1 (found in moment ${shot.moment}).`);
    }
    if (shot.pickupMessage?.text !== expectedFirstTake) {
      errors.push(`${label}: pickupMessage.text must be "${expectedFirstTake}" (found ${JSON.stringify(shot.pickupMessage?.text)}).`);
    }
    const startOff = shot.pickupMessage?.startOffsetSeconds ?? 0;
    const endOff = shot.pickupMessage?.endOffsetSeconds ?? durationSeconds;
    if (!Number.isFinite(startOff) || !Number.isFinite(endOff) || startOff < 0 || endOff > durationSeconds || startOff >= endOff) {
      errors.push(`${label}: pickupMessage offset range [${startOff}, ${endOff}] must lie inside [0, ${durationSeconds}].`);
    }
  }

  const totalBars = barCursor;
  const totalSeconds = totalBars * secondsPerBar;
  const totalFrames = frameCursor;
  const maxPromptOpeningSeconds = maxSeconds - bodySeconds;
  const maxWithPromptSeconds = totalSeconds + maxPromptOpeningSeconds;

  if (totalSeconds > bodySeconds) {
    errors.push(`Cut list totals ${totalSeconds}s (${totalBars} bars), exceeding film.bodySeconds (${bodySeconds}s).`);
  }
  if (maxWithPromptSeconds > maxSeconds) {
    errors.push(`Cut list with max prompt opening totals ${maxWithPromptSeconds}s, exceeding film.maxSeconds (${maxSeconds}s).`);
  }

  return {
    ok: errors.length === 0,
    errors,
    summary: {
      shots: timeline.length,
      totalBars,
      secondsPerBar,
      framesPerBar,
      totalSeconds,
      totalFrames,
      bodySeconds,
      maxSeconds,
      maxPromptOpeningSeconds,
      maxWithPromptSeconds,
      fps,
    },
    timeline,
  };
}

export function getLabelBandHeight(height) {
  return Math.max(32, Math.round((height * 0.055) / 2) * 2);
}

export function formatShotLabel(shot) {
  const barRange =
    shot.startBar === shot.endBar ? `bar ${shot.startBar}` : `bars ${shot.startBar}-${shot.endBar}`;
  const secs = Number(shot.durationSeconds).toFixed(1);
  return `${shot.id} - M${shot.moment} - ${shot.unit} - ${shot.picture} - ${barRange} (${secs}s)`;
}

export function buildShotLabelFilter({ shot, fontPath, pictureHeight, bandHeight }) {
  const fontSize = Math.max(14, Math.round(bandHeight * 0.45));
  const escapedText = escapeDrawtextValue(formatShotLabel(shot));
  const escapedFont = escapeDrawtextValue(fontPath);
  // Placed strictly inside the dark band below the picture (y >= pictureHeight), never across the picture.
  return (
    `drawtext=fontfile='${escapedFont}':text='${escapedText}'` +
    `:fontsize=${fontSize}:fontcolor=0xD9D0BE` +
    `:box=0:borderw=0` +
    `:x=(w-text_w)/2:y=${pictureHeight}+round((${bandHeight}-text_h)/2)`
  );
}

export function buildFilterComplex(timeline, { width, height, fps, fontPath }) {
  const chains = [];
  const concatInputs = [];
  const bandHeight = getLabelBandHeight(height);
  const pictureHeight = height - bandHeight;

  for (let i = 0; i < timeline.length; i += 1) {
    const shot = timeline[i];
    const filters = [
      `scale=${width}:${pictureHeight}:force_original_aspect_ratio=decrease`,
      `pad=${width}:${height}:(ow-iw)/2:(${pictureHeight}-ih)/2:0x0C0906`,
      'setsar=1',
      `loop=loop=${shot.frames - 1}:size=1:start=0`,
      `setpts=N/(${fps}*TB)`,
      `fps=${fps}`,
      buildShotLabelFilter({ shot, fontPath, pictureHeight, bandHeight }),
    ];
    if (shot.pickupMessage) {
      const startSeconds = shot.pickupMessage.startOffsetSeconds ?? 0;
      const endSeconds = shot.pickupMessage.endOffsetSeconds ?? shot.durationSeconds;
      filters.push(
        buildDrawtextFilter({
          text: shot.pickupMessage.text,
          fontPath,
          startSeconds,
          endSeconds,
          height: pictureHeight,
        }),
      );
    }
    filters.push('format=yuv420p');
    chains.push(`[${i}:v]${filters.join(',')}[v${i}]`);
    concatInputs.push(`[v${i}]`);
  }

  chains.push(`${concatInputs.join('')}concat=n=${timeline.length}:v=1:a=0[vout]`);
  return chains.join(';\n');
}

export function probeVideo(videoPath, { ffprobeBin = 'ffprobe' } = {}) {
  const raw = execFileSync(
    ffprobeBin,
    [
      '-v', 'error',
      '-show_entries', 'format=duration,size:stream=codec_type,codec_name,width,height,r_frame_rate,avg_frame_rate,nb_frames',
      '-of', 'json',
      videoPath,
    ],
    { encoding: 'utf8' },
  );
  const parsed = JSON.parse(raw);
  const streams = Array.isArray(parsed.streams) ? parsed.streams : [];
  const videoStream = streams.find((s) => s.codec_type === 'video');
  const audioStreams = streams.filter((s) => s.codec_type === 'audio');
  if (!videoStream) throw new Error(`ffprobe found no video stream in ${videoPath}`);

  const parseRate = (rate) => {
    if (!rate || typeof rate !== 'string') return null;
    const [num, den] = rate.split('/').map(Number);
    if (!Number.isFinite(num) || !Number.isFinite(den) || den === 0) return null;
    return num / den;
  };

  return {
    durationSeconds: Number(parsed.format?.duration),
    bytes: statSync(videoPath).size,
    width: Number(videoStream.width),
    height: Number(videoStream.height),
    fps: parseRate(videoStream.avg_frame_rate) ?? parseRate(videoStream.r_frame_rate),
    rFrameRate: videoStream.r_frame_rate,
    nbFrames: Number(videoStream.nb_frames),
    codec: videoStream.codec_name,
    audioStreams: audioStreams.length,
  };
}

export function sha256File(filePath) {
  return createHash('sha256').update(readFileSync(filePath)).digest('hex');
}

export function buildAnimatic({
  root = ROOT,
  cutListPath = join(ROOT, 'cut', 'cut-list.json'),
  outDir = join(ROOT, 'out', 'work', 'animatic'),
  nn = '01',
  config = null,
  ffmpegBin = 'ffmpeg',
  ffprobeBin = 'ffprobe',
  fontPath = null,
} = {}) {
  const cfg = config ?? loadConfig({ root, quiet: true });
  if (!existsSync(cutListPath)) {
    throw new Error(`Cut list not found: ${cutListPath}`);
  }
  const cutList = JSON.parse(readFileSync(cutListPath, 'utf8'));
  const validation = validateCutList(cutList, cfg, { root, checkDisk: true });
  if (!validation.ok) {
    throw new Error(`Cut list validation failed:\n  - ${validation.errors.join('\n  - ')}`);
  }

  const width = cfg.formats.preview.width;
  const height = cfg.formats.preview.height;
  const fps = cfg.film.fps;
  const resolvedFont = fontPath ?? resolveSerifFont();
  const filename = buildRoughCutFilename(cfg, nn);

  mkdirSync(outDir, { recursive: true });
  const outputPath = join(outDir, filename);
  const filterGraph = buildFilterComplex(validation.timeline, {
    width,
    height,
    fps,
    fontPath: resolvedFont,
  });

  const args = ['-y', '-hide_banner', '-loglevel', 'error'];
  for (const shot of validation.timeline) {
    args.push('-i', join(root, shot.pictureFile));
  }
  args.push(
    '-filter_complex', filterGraph,
    '-map', '[vout]',
    '-an',
    '-r', String(fps),
    '-c:v', 'libx264',
    '-preset', 'fast',
    '-crf', '20',
    '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart',
    outputPath,
  );

  execFileSync(ffmpegBin, args, { stdio: 'inherit' });

  const probe = probeVideo(outputPath, { ffprobeBin });
  const sha256 = sha256File(outputPath);

  const report = {
    outputPath,
    filename,
    bytes: probe.bytes,
    durationSeconds: probe.durationSeconds,
    expectedDurationSeconds: validation.summary.totalSeconds,
    frames: probe.nbFrames,
    expectedFrames: validation.summary.totalFrames,
    resolution: `${probe.width}x${probe.height}`,
    width: probe.width,
    height: probe.height,
    fps: probe.fps,
    rFrameRate: probe.rFrameRate,
    codec: probe.codec,
    audioStreams: probe.audioStreams,
    silent: probe.audioStreams === 0,
    fontPath: resolvedFont,
    sha256,
    summary: validation.summary,
  };

  writeFileSync(join(outDir, 'animatic-report.json'), `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  return report;
}

function parseCliArgs(argv) {
  let nn = '01';
  let cutListPath = join(ROOT, 'cut', 'cut-list.json');
  let outDir = join(ROOT, 'out', 'work', 'animatic');
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--nn' && argv[i + 1]) {
      nn = argv[i + 1];
      i += 1;
    } else if (arg === '--cut' && argv[i + 1]) {
      cutListPath = resolve(argv[i + 1]);
      i += 1;
    } else if (arg === '--out-dir' && argv[i + 1]) {
      outDir = resolve(argv[i + 1]);
      i += 1;
    }
  }
  return { nn, cutListPath, outDir };
}

function main() {
  const opts = parseCliArgs(process.argv.slice(2));
  const report = buildAnimatic(opts);
  console.log('Animatic rough cut built:');
  console.log(`  path:       ${report.outputPath}`);
  console.log(`  bytes:      ${report.bytes}`);
  console.log(`  duration:   ${report.durationSeconds.toFixed(3)} s (expected ${report.expectedDurationSeconds.toFixed(3)} s, ${report.summary.totalBars} whole bars)`);
  console.log(`  frames:     ${report.frames} (expected ${report.expectedFrames})`);
  console.log(`  resolution: ${report.resolution}`);
  console.log(`  fps:        ${report.fps} (${report.rFrameRate})`);
  console.log(`  audio:      ${report.audioStreams} streams (${report.silent ? 'silent' : 'HAS AUDIO'})`);
  console.log(`  font:       ${report.fontPath}`);
  console.log(`  sha256:     ${report.sha256}`);
}

const isDirectRun =
  typeof process.argv[1] === 'string' &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  main();
}
