// Free sound-test video and compilation packager (kit/12-SOUND.md §9–10,
// kit/addenda/002-this-chat-first-cap-compilation.md Part C).
// Zero paid calls, zero network calls, zero bpy imports.
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT, loadConfig } from './lib/config.mjs';
import {
  DEFAULT_CHECKS,
  decodeAudioFile,
  encodeWav16Buffer,
  probeAudioFile,
} from './lib/sound-checks.mjs';

export const DEFAULT_WIDTH = 1280;
export const DEFAULT_HEIGHT = 720;
export const DEFAULT_FPS = 24;
export const DEFAULT_SAMPLE_RATE = 48000;
export const DEFAULT_MP3_BITRATE = '320k';
export const DEFAULT_AAC_BITRATE = '192k';
export const DEFAULT_TAKE_GAP_SECONDS = 1.0;
export const DEFAULT_INTER_PART_SILENCE_SECONDS = 2.0;
export const DEFAULT_DURATION_TOLERANCE_SECONDS = 0.1;
export const DEFAULT_REVIEW_PEAK_DB = -3;

export const DEFAULT_FONT_CANDIDATES = [
  '/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf',
  '/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf',
  '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
  '/usr/share/fonts/truetype/noto/NotoSerif-Regular.ttf',
];

export const DEFAULT_BOLD_FONT_CANDIDATES = [
  '/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf',
  '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf',
  '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
  ...DEFAULT_FONT_CANDIDATES,
];

const MODEL_NAME_PATTERNS = [
  /eleven_text_to_sound/i,
  /eleven_v\d+/i,
  /\bsound_v[23]\b/i,
  /\bv[234]\b/i,
];

export function resolveFont(candidates = DEFAULT_FONT_CANDIDATES) {
  for (const fontPath of candidates) {
    if (existsSync(fontPath)) return fontPath;
  }
  throw new Error(`No TrueType font found for drawtext. Checked: ${candidates.join(', ')}`);
}

export function padNumber(nn) {
  const str = String(nn ?? '').trim();
  if (!/^\d{1,2}$/.test(str)) {
    throw new Error(`Invalid compilation/video number "${nn}": expected 01-99.`);
  }
  const num = Number(str);
  if (num < 1 || num > 99) {
    throw new Error(`Invalid compilation/video number "${nn}": expected 01-99.`);
  }
  return String(num).padStart(2, '0');
}

export function formatSampleRateTag(sampleRate = DEFAULT_SAMPLE_RATE) {
  if (!Number.isFinite(sampleRate) || sampleRate <= 0) {
    throw new Error(`Invalid sampleRate: ${sampleRate}`);
  }
  if (sampleRate % 1000 === 0) {
    return `${sampleRate / 1000}kHz`;
  }
  return `${(sampleRate / 1000).toFixed(1)}kHz`;
}

export function formatTimestamp(seconds) {
  const clamped = Math.max(0, Math.round(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function sanitizeFilenameSegment(value) {
  return String(value ?? '')
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildPartVideoFilename(part, number, config = null) {
  const nn = padNumber(number);
  const files = config?.export?.files || {};
  if (part.kind === 'model_test') {
    const tpl =
      files.soundModelTest || 'Desert Tomb Expedition - Sound Model Test <NN> - 1280x720.mp4';
    return tpl.replace('<NN>', nn);
  }
  if (part.kind === 'bracket_test') {
    const tpl =
      files.soundBracketTest || 'Desert Tomb Expedition - Sound Bracket Test <NN> - 1280x720.mp4';
    return tpl.replace('<NN>', nn);
  }
  const tpl =
    files.soundTestSampler || 'Desert Tomb Expedition - Sound Test <NN> - <Group> - 1280x720.mp4';
  const groupSeg = sanitizeFilenameSegment(
    part.groupLabel || part.groupName || part.group || part.title || 'Sampler'
  );
  if (!groupSeg) {
    throw new Error('Sampler part requires a non-empty group or title for its filename.');
  }
  return tpl.replace('<NN>', nn).replace('<Group>', groupSeg);
}

export function buildCompilationMp3Filename(number, sampleRate = DEFAULT_SAMPLE_RATE) {
  const nn = padNumber(number);
  const rateTag = formatSampleRateTag(sampleRate);
  return `Desert Tomb Expedition - Sound Test Compilation ${nn} - ${rateTag}.mp3`;
}

export function buildTimeListFilename(number) {
  const nn = padNumber(number);
  return `Desert Tomb Expedition - Sound Test Compilation ${nn} - Time List.md`;
}

export function containsModelName(text) {
  const value = String(text ?? '');
  return MODEL_NAME_PATTERNS.some((re) => re.test(value));
}

export function sanitizeDrawtextLine(text) {
  return String(text ?? '')
    .replace(/[\r\n]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function formatGainDb(gainDb) {
  if (typeof gainDb !== 'number' || !Number.isFinite(gainDb)) return '';
  if (Math.abs(gainDb) < 0.05) return '+0.0 dB';
  return `${gainDb >= 0 ? '+' : ''}${gainDb.toFixed(1)} dB`;
}

export function resolveTakeWavPath(rawWavPath, { repoRoot = ROOT, baseDir = process.cwd() } = {}) {
  const trimmed = String(rawWavPath ?? '').trim();
  if (!trimmed) return '';
  if (isAbsolute(trimmed)) return trimmed;
  const fromRoot = resolve(repoRoot, trimmed);
  if (existsSync(fromRoot)) return fromRoot;
  const fromBase = resolve(baseDir, trimmed);
  if (existsSync(fromBase)) return fromBase;
  return fromRoot;
}

function defaultPartHeading(part) {
  if (part.title && String(part.title).trim()) return String(part.title).trim();
  if (part.kind === 'model_test') return 'Model Test';
  if (part.kind === 'bracket_test') return 'Bracket Test';
  if (part.kind === 'prompt_test') return 'Prompt Test';
  const grp = part.groupName || part.groupLabel || part.group || 'Sampler';
  return grp;
}

export function validateManifest(
  manifest,
  { baseDir = process.cwd(), repoRoot = ROOT, checkFiles = true } = {}
) {
  const errors = [];
  if (!manifest || typeof manifest !== 'object') {
    return { ok: false, errors: ['Manifest must be a JSON object.'], parts: [] };
  }
  if (!Array.isArray(manifest.parts) || manifest.parts.length === 0) {
    return { ok: false, errors: ['Manifest must contain a non-empty parts array.'], parts: [] };
  }

  const normalizedParts = [];
  let includedCount = 0;

  for (let pIdx = 0; pIdx < manifest.parts.length; pIdx++) {
    const rawPart = manifest.parts[pIdx];
    const pLabel = `parts[${pIdx}]`;
    if (!rawPart || typeof rawPart !== 'object') {
      errors.push(`${pLabel}: must be an object.`);
      continue;
    }

    const kind = String(rawPart.kind || '').trim();
    if (!['model_test', 'bracket_test', 'prompt_test', 'sampler', 'sampler_group'].includes(kind)) {
      errors.push(
        `${pLabel}: unsupported kind "${kind}" (expected model_test, bracket_test, prompt_test, or sampler).`
      );
      continue;
    }

    const canonicalKind = kind === 'sampler_group' ? 'sampler' : kind;
    const heading = defaultPartHeading({ ...rawPart, kind: canonicalKind });
    const subtitle =
      typeof rawPart.subtitle === 'string' && rawPart.subtitle.trim()
        ? sanitizeDrawtextLine(rawPart.subtitle)
        : null;

    const rawTakes = Array.isArray(rawPart.takes) ? rawPart.takes : [];
    const omitted = Boolean(rawPart.omitted) || rawTakes.length === 0;
    const omittedReason =
      typeof rawPart.omittedReason === 'string' && rawPart.omittedReason.trim()
        ? rawPart.omittedReason.trim()
        : 'Not made';

    const forbidModelNames =
      !omitted && ['model_test', 'bracket_test', 'prompt_test'].includes(canonicalKind);
    if (forbidModelNames && (containsModelName(heading) || (subtitle && containsModelName(subtitle)))) {
      errors.push(`${pLabel}: ${canonicalKind} heading must never contain a model name ("${heading}").`);
    }

    const takes = [];
    if (!omitted) {
      includedCount += 1;
      for (let tIdx = 0; tIdx < rawTakes.length; tIdx++) {
        const rawTake = rawTakes[tIdx];
        const tLabel = `${pLabel}.takes[${tIdx}]`;
        if (!rawTake || typeof rawTake !== 'object') {
          errors.push(`${tLabel}: must be an object.`);
          continue;
        }
        const cueId = String(rawTake.cueId ?? '').trim();
        const name = String(rawTake.name ?? '').trim();
        const label = String(rawTake.label ?? '').trim();
        const sublabel = String(rawTake.sublabel ?? '').trim();
        const description = String(rawTake.description ?? '').trim();
        const rawWavPath = String(rawTake.wavPath ?? '').trim();

        if (!cueId) errors.push(`${tLabel}: cueId is required.`);
        if (!name) errors.push(`${tLabel}: name is required.`);
        if (canonicalKind !== 'sampler' && !label) {
          errors.push(`${tLabel}: label is required.`);
        }
        if (!rawWavPath) errors.push(`${tLabel}: wavPath is required.`);

        if (canonicalKind === 'model_test' || canonicalKind === 'prompt_test') {
          if (!/^[AB]$/.test(label)) {
            errors.push(
              `${tLabel}: ${canonicalKind} take label must be "A" or "B" (never a model name); got "${label}".`
            );
          }
        }

        if (forbidModelNames) {
          if (
            containsModelName(name) ||
            containsModelName(cueId) ||
            containsModelName(label) ||
            containsModelName(sublabel) ||
            containsModelName(description)
          ) {
            errors.push(
              `${tLabel}: ${canonicalKind} take must never contain a model name (cueId="${cueId}", name="${name}", label="${label}").`
            );
          }
        }

        const resolvedWavPath = resolveTakeWavPath(rawWavPath, { repoRoot, baseDir });

        if (checkFiles && resolvedWavPath && !existsSync(resolvedWavPath)) {
          errors.push(`${tLabel}: wavPath does not exist: ${resolvedWavPath}`);
        }

        takes.push({
          cueId,
          name,
          label,
          sublabel,
          description,
          wavPath: resolvedWavPath,
          remade: Boolean(rawTake.remade),
        });
      }
    }

    normalizedParts.push({
      kind: canonicalKind,
      title: heading,
      subtitle,
      group: rawPart.group ? String(rawPart.group).trim() : null,
      groupName: rawPart.groupName ? String(rawPart.groupName).trim() : null,
      groupLabel: rawPart.groupLabel ? String(rawPart.groupLabel).trim() : null,
      gapSeconds:
        typeof rawPart.gapSeconds === 'number' && Number.isFinite(rawPart.gapSeconds) && rawPart.gapSeconds >= 0
          ? rawPart.gapSeconds
          : null,
      omitted,
      omittedReason,
      takes,
    });
  }

  if (includedCount === 0) {
    errors.push('Manifest has no included parts with takes to package.');
  }

  return {
    ok: errors.length === 0,
    errors,
    parts: normalizedParts,
  };
}

function decodeTakeToSampleRate(wavPath, targetSampleRate) {
  const decoded = decodeAudioFile(wavPath);
  if (decoded.sampleRate === targetSampleRate) {
    return decoded;
  }
  const raw = execFileSync(
    'ffmpeg',
    [
      '-v',
      'error',
      '-i',
      wavPath,
      '-ar',
      String(targetSampleRate),
      '-ac',
      String(decoded.channels),
      '-f',
      'f32le',
      '-acodec',
      'pcm_f32le',
      'pipe:1',
    ],
    { maxBuffer: 256 * 1024 * 1024 }
  );
  const totalSamples = Math.floor(raw.length / 4);
  const frames = Math.floor(totalSamples / decoded.channels);
  const channelData = Array.from({ length: decoded.channels }, () => new Float32Array(frames));
  for (let i = 0; i < frames; i++) {
    for (let ch = 0; ch < decoded.channels; ch++) {
      channelData[ch][i] = raw.readFloatLE((i * decoded.channels + ch) * 4);
    }
  }
  return {
    sampleRate: targetSampleRate,
    channels: decoded.channels,
    bitsPerSample: 32,
    audioFormat: 3,
    frames,
    durationSeconds: frames / targetSampleRate,
    channelData,
  };
}

function normalizeChannelData(channelData, targetChannels) {
  if (channelData.length === targetChannels) return channelData;
  const frames = channelData[0].length;
  if (channelData.length === 1 && targetChannels === 2) {
    const ch0 = channelData[0];
    return [new Float32Array(ch0), new Float32Array(ch0)];
  }
  const out = Array.from({ length: targetChannels }, () => new Float32Array(frames));
  for (let ch = 0; ch < targetChannels; ch++) {
    out[ch].set(channelData[ch % channelData.length]);
  }
  return out;
}

function assemblePartPcm(decodedTakes, { sampleRate, channels, gapSeconds }) {
  const gapFrames = Math.round(gapSeconds * sampleRate);
  let totalFrames = 0;
  for (let i = 0; i < decodedTakes.length; i++) {
    totalFrames += decodedTakes[i].frames;
    if (i < decodedTakes.length - 1) totalFrames += gapFrames;
  }

  const channelData = Array.from({ length: channels }, () => new Float32Array(totalFrames));
  const takeOffsets = [];
  let cursor = 0;

  for (let i = 0; i < decodedTakes.length; i++) {
    const takePcm = normalizeChannelData(decodedTakes[i].channelData, channels);
    const frames = decodedTakes[i].frames;
    const startSeconds = cursor / sampleRate;
    const durationSeconds = frames / sampleRate;
    for (let ch = 0; ch < channels; ch++) {
      channelData[ch].set(takePcm[ch], cursor);
    }
    takeOffsets.push({
      startFrame: cursor,
      frames,
      startSeconds,
      endSeconds: startSeconds + durationSeconds,
      durationSeconds,
    });
    cursor += frames;
    if (i < decodedTakes.length - 1) {
      cursor += gapFrames;
    }
  }

  return {
    sampleRate,
    channels,
    frames: totalFrames,
    durationSeconds: totalFrames / sampleRate,
    channelData,
    takeOffsets,
  };
}

function assembleCompilationPcm(partPcms, { sampleRate, channels, interPartSilenceSeconds }) {
  const silenceFrames = Math.round(interPartSilenceSeconds * sampleRate);
  let totalFrames = 0;
  for (let i = 0; i < partPcms.length; i++) {
    totalFrames += partPcms[i].frames;
    if (i < partPcms.length - 1) totalFrames += silenceFrames;
  }

  const channelData = Array.from({ length: channels }, () => new Float32Array(totalFrames));
  const partStarts = [];
  let cursor = 0;

  for (let i = 0; i < partPcms.length; i++) {
    const pcm = partPcms[i];
    partStarts.push({
      startFrame: cursor,
      frames: pcm.frames,
      startSeconds: cursor / sampleRate,
      endSeconds: (cursor + pcm.frames) / sampleRate,
      durationSeconds: pcm.frames / sampleRate,
    });
    for (let ch = 0; ch < channels; ch++) {
      channelData[ch].set(pcm.channelData[ch], cursor);
    }
    cursor += pcm.frames;
    if (i < partPcms.length - 1) {
      cursor += silenceFrames;
    }
  }

  return {
    sampleRate,
    channels,
    frames: totalFrames,
    durationSeconds: totalFrames / sampleRate,
    channelData,
    partStarts,
  };
}

export function wrapTextLines(text, maxChars = 54, maxLines = 4) {
  const clean = sanitizeDrawtextLine(text);
  const words = clean ? clean.split(' ').filter(Boolean) : [];
  if (words.length === 0) return [];
  const lines = [];
  let current = '';
  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines.map((line) => sanitizeDrawtextLine(line)).filter(Boolean);
}

function measureDecodedPeak(decoded) {
  let peak = 0;
  for (let ch = 0; ch < decoded.channels; ch++) {
    const data = decoded.channelData[ch];
    for (let i = 0; i < data.length; i++) {
      const abs = Math.abs(data[i]);
      if (abs > peak) peak = abs;
    }
  }
  return peak;
}

export function peakNormalizeDecodedTake(decoded, targetPeakDb) {
  const sourcePeakAmp = measureDecodedPeak(decoded);
  const sourcePeakDb = ampToDb(sourcePeakAmp);
  if (targetPeakDb === null || targetPeakDb === undefined || !Number.isFinite(targetPeakDb)) {
    return {
      decoded,
      sourcePeakAmp,
      sourcePeakDb,
      gainDb: null,
      linearGain: 1,
    };
  }
  if (sourcePeakAmp <= 1e-9) {
    return {
      decoded,
      sourcePeakAmp,
      sourcePeakDb: -Infinity,
      gainDb: 0,
      linearGain: 1,
    };
  }
  const gainDb = targetPeakDb - sourcePeakDb;
  const linearGain = Math.pow(10, gainDb / 20);
  const scaledChannels = decoded.channelData.map((ch) => {
    const out = new Float32Array(ch.length);
    for (let i = 0; i < ch.length; i++) {
      out[i] = ch[i] * linearGain;
    }
    return out;
  });
  return {
    decoded: {
      ...decoded,
      channelData: scaledChannels,
    },
    sourcePeakAmp,
    sourcePeakDb,
    gainDb,
    linearGain,
  };
}

function escapeFilterPath(filePath) {
  return String(filePath).replace(/\\/g, '\\\\').replace(/:/g, '\\:').replace(/'/g, "\\'");
}

function renderPartVideo({
  part,
  partWavPath,
  outVideoPath,
  durationSeconds,
  sampleRate,
  workDir,
  partIndex,
  regularFont,
  boldFont,
  width = DEFAULT_WIDTH,
  height = DEFAULT_HEIGHT,
  fps = DEFAULT_FPS,
}) {
  const filters = [
    `color=c=0x111216:s=${width}x${height}:r=${fps}:d=${durationSeconds.toFixed(4)}`,
  ];
  const drawtextFiles = [];

  function addDrawtext({ filename, text, font, fontsize, fontcolor, x, y, enable = null }) {
    const clean = sanitizeDrawtextLine(text);
    if (!clean) return;
    const filePath = join(workDir, filename);
    writeFileSync(filePath, clean, 'utf8');
    drawtextFiles.push({ filename, text: clean, fontsize, y });
    const enableClause = enable ? `:enable='${enable}'` : '';
    filters.push(
      `drawtext=fontfile='${escapeFilterPath(font)}':textfile='${escapeFilterPath(filePath)}':fontsize=${fontsize}:fontcolor=${fontcolor}:x=${x}:y=${y}${enableClause}`
    );
  }

  // Heading lines drawn as separate drawtext filters (no \n inside any textfile)
  addDrawtext({
    filename: `p${partIndex}_heading_1.txt`,
    text: 'Desert Tomb Expedition',
    font: boldFont,
    fontsize: 28,
    fontcolor: '0xA89F91',
    x: '72',
    y: '52',
  });
  addDrawtext({
    filename: `p${partIndex}_heading_2.txt`,
    text: part.title,
    font: boldFont,
    fontsize: 30,
    fontcolor: '0xD8C9B0',
    x: '72',
    y: '88',
  });
  if (part.subtitle) {
    const subLines = wrapTextLines(part.subtitle, 64, 2);
    for (let sIdx = 0; sIdx < subLines.length; sIdx++) {
      addDrawtext({
        filename: `p${partIndex}_heading_sub_${sIdx}.txt`,
        text: subLines[sIdx],
        font: regularFont,
        fontsize: 24,
        fontcolor: '0xA89F91',
        x: '72',
        y: String(128 + sIdx * 32),
      });
    }
  }

  for (let tIdx = 0; tIdx < part.takes.length; tIdx++) {
    const take = part.takes[tIdx];
    const start = take.partStartSeconds.toFixed(4);
    const end = take.partEndSeconds.toFixed(4);
    const enable = `between(t,${start},${end})`;

    const cueLine = `${take.cueId} — ${take.name}`;
    addDrawtext({
      filename: `p${partIndex}_t${tIdx}_title.txt`,
      text: cueLine,
      font: boldFont,
      fontsize: 42,
      fontcolor: '0xF5EFE6',
      x: '(w-text_w)/2',
      y: '265',
      enable,
    });

    if (part.kind === 'model_test' || part.kind === 'prompt_test') {
      addDrawtext({
        filename: `p${partIndex}_t${tIdx}_label.txt`,
        text: `Clip ${take.label}`,
        font: regularFont,
        fontsize: 58,
        fontcolor: '0xD8C9B0',
        x: '(w-text_w)/2',
        y: '350',
        enable,
      });
    } else if (part.kind === 'bracket_test') {
      addDrawtext({
        filename: `p${partIndex}_t${tIdx}_label.txt`,
        text: take.label,
        font: regularFont,
        fontsize: 34,
        fontcolor: '0xD8C9B0',
        x: '(w-text_w)/2',
        y: '345',
        enable,
      });
      const subText = sanitizeDrawtextLine(take.sublabel || take.description || '');
      if (subText) {
        const subLines = wrapTextLines(subText, 58, 3);
        for (let lIdx = 0; lIdx < subLines.length; lIdx++) {
          addDrawtext({
            filename: `p${partIndex}_t${tIdx}_sub_${lIdx}.txt`,
            text: subLines[lIdx],
            font: regularFont,
            fontsize: 26,
            fontcolor: '0xA89F91',
            x: '(w-text_w)/2',
            y: String(405 + lIdx * 36),
            enable,
          });
        }
      }
    } else {
      const descText = sanitizeDrawtextLine(take.description || take.label || '');
      const isDuplicateTitle =
        descText === sanitizeDrawtextLine(`${take.cueId} - ${take.name}`) ||
        descText === sanitizeDrawtextLine(`${take.cueId} — ${take.name}`);
      if (descText && !isDuplicateTitle) {
        const descLines = wrapTextLines(descText, 54, 4);
        for (let lIdx = 0; lIdx < descLines.length; lIdx++) {
          addDrawtext({
            filename: `p${partIndex}_t${tIdx}_desc_${lIdx}.txt`,
            text: descLines[lIdx],
            font: regularFont,
            fontsize: 30,
            fontcolor: '0xD8C9B0',
            x: '(w-text_w)/2',
            y: String(355 + lIdx * 42),
            enable,
          });
        }
      }
    }
  }

  const filterScriptPath = join(workDir, `p${partIndex}_vf.txt`);
  writeFileSync(filterScriptPath, `${filters.join(',\n')}[vout]`, 'utf8');

  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-v',
      'error',
      '-i',
      partWavPath,
      '-filter_complex_script',
      filterScriptPath,
      '-map',
      '[vout]',
      '-map',
      '0:a',
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '23',
      '-pix_fmt',
      'yuv420p',
      '-c:a',
      'aac',
      '-b:a',
      DEFAULT_AAC_BITRATE,
      '-ar',
      String(sampleRate),
      '-shortest',
      '-movflags',
      '+faststart',
      outVideoPath,
    ],
    { stdio: 'pipe', maxBuffer: 16 * 1024 * 1024 }
  );

  return drawtextFiles;
}

export function buildTimeListMarkdown(timeline, { number, creditsSpent, cap }) {
  const nn = padNumber(number);
  const lines = [
    `# Desert Tomb Expedition - Sound Test Compilation ${nn} - Time List`,
    '',
    `Total length: ${formatTimestamp(timeline.totalDurationSeconds)} (${timeline.totalDurationSeconds.toFixed(2)} s)`,
    `Credits spent: ${creditsSpent} of ${cap} credits`,
    '',
  ];

  for (const part of timeline.parts) {
    if (part.omitted) {
      lines.push(`## ${part.title}`);
      lines.push('');
      lines.push(`Omitted (${part.omittedReason}).`);
      lines.push('');
      continue;
    }

    lines.push(`## ${part.title} (starts at ${formatTimestamp(part.compilationStartSeconds)})`);
    lines.push('');
    if (part.subtitle) {
      lines.push(part.subtitle);
      lines.push('');
    }
    for (const take of part.takes) {
      const ts = formatTimestamp(take.compilationStartSeconds);
      const gainText =
        typeof take.gainDb === 'number' && Number.isFinite(take.gainDb)
          ? formatGainDb(take.gainDb)
          : '';
      const remadeTag = take.remade ? '[remade]' : '';

      let detail = '';
      if (part.kind === 'model_test' || part.kind === 'prompt_test') {
        const core = [take.label, gainText].filter(Boolean).join(', ');
        detail = [core, remadeTag].filter(Boolean).join(' ');
      } else if (part.kind === 'bracket_test') {
        const bracketDesc = sanitizeDrawtextLine(take.sublabel || take.description || '');
        const labelWithSub = bracketDesc ? `${take.label} — ${bracketDesc}` : take.label;
        const core = [labelWithSub, gainText].filter(Boolean).join(', ');
        detail = [core, remadeTag].filter(Boolean).join(' ');
      } else {
        detail = [gainText, remadeTag].filter(Boolean).join(' ');
      }

      if (detail) {
        lines.push(`- ${ts} | ${take.cueId} | ${take.name} | ${detail}`);
      } else {
        lines.push(`- ${ts} | ${take.cueId} | ${take.name}`);
      }
    }
    lines.push('');
  }

  return lines.join('\n');
}

function slicePeakAmplitude(decoded, startSeconds, endSeconds) {
  const startFrame = Math.max(0, Math.floor(startSeconds * decoded.sampleRate));
  const endFrame = Math.min(decoded.frames, Math.ceil(endSeconds * decoded.sampleRate));
  let peak = 0;
  for (let ch = 0; ch < decoded.channels; ch++) {
    const data = decoded.channelData[ch];
    for (let i = startFrame; i < endFrame; i++) {
      const abs = Math.abs(data[i]);
      if (abs > peak) peak = abs;
    }
  }
  return peak;
}

function ampToDb(amp) {
  if (!Number.isFinite(amp) || amp <= 0) return -Infinity;
  return 20 * Math.log10(amp);
}

export function checkCompilationAudio(
  mp3Path,
  timeline,
  {
    timeListText = null,
    durationToleranceSeconds = DEFAULT_DURATION_TOLERANCE_SECONDS,
    peakMinDb = DEFAULT_CHECKS.peakMinDb,
    silenceMaxDb = -40,
  } = {}
) {
  const failures = [];
  const probe = probeAudioFile(mp3Path);
  const decoded = decodeAudioFile(mp3Path);

  const expectedDuration = timeline.totalDurationSeconds;
  const measuredDuration = decoded.durationSeconds;
  const durationDiff = Math.abs(measuredDuration - expectedDuration);
  const durationOk = durationDiff <= durationToleranceSeconds;
  if (!durationOk) {
    failures.push(
      `Compilation duration mismatch: measured ${measuredDuration.toFixed(3)}s vs expected ${expectedDuration.toFixed(3)}s (diff ${durationDiff.toFixed(3)}s > ${durationToleranceSeconds}s).`
    );
  }

  const wholePeakAmp = slicePeakAmplitude(decoded, 0, decoded.durationSeconds);
  const wholePeakDb = ampToDb(wholePeakAmp);
  const noClippingOk = wholePeakDb < 0.0;
  if (!noClippingOk) {
    failures.push(
      `Compilation audio is clipped: peak ${wholePeakDb.toFixed(2)} dBFS (must be < 0.0 dBFS).`
    );
  }

  const partChecks = [];
  const includedParts = timeline.parts.filter((p) => !p.omitted);

  for (let i = 0; i < includedParts.length; i++) {
    const part = includedParts[i];
    const partPeakAmp = slicePeakAmplitude(
      decoded,
      part.compilationStartSeconds,
      part.compilationEndSeconds
    );
    const partPeakDb = ampToDb(partPeakAmp);
    const notSilentOk = partPeakDb > peakMinDb;
    if (!notSilentOk) {
      failures.push(
        `Part "${part.title}" is silent: peak ${partPeakDb.toFixed(2)} dBFS <= ${peakMinDb} dBFS.`
      );
    }

    // Check first take is sounding where the part starts
    const firstTake = part.takes[0];
    const firstTakePeakDb = ampToDb(
      slicePeakAmplitude(
        decoded,
        firstTake.compilationStartSeconds,
        firstTake.compilationEndSeconds
      )
    );
    const startSoundingOk = firstTakePeakDb > peakMinDb;
    if (!startSoundingOk) {
      failures.push(
        `Part "${part.title}" does not start with audio at ${formatTimestamp(part.compilationStartSeconds)}: first take peak ${firstTakePeakDb.toFixed(2)} dBFS.`
      );
    }

    // Check inter-part silence immediately preceding this part (for i > 0)
    let precedingSilenceOk = true;
    let precedingSilencePeakDb = null;
    if (i > 0 && timeline.interPartSilenceSeconds >= 0.3) {
      const margin = Math.min(0.08, timeline.interPartSilenceSeconds * 0.1);
      const silStart = part.compilationStartSeconds - timeline.interPartSilenceSeconds + margin;
      const silEnd = part.compilationStartSeconds - margin;
      precedingSilencePeakDb = ampToDb(slicePeakAmplitude(decoded, silStart, silEnd));
      precedingSilenceOk = precedingSilencePeakDb <= silenceMaxDb;
      if (!precedingSilenceOk) {
        failures.push(
          `Expected ${timeline.interPartSilenceSeconds}s silence before part "${part.title}" at ${formatTimestamp(part.compilationStartSeconds)}, but measured peak ${precedingSilencePeakDb.toFixed(2)} dBFS.`
        );
      }
    }

    // Verify Time List lists this part at the exact expected MM:SS timestamp
    let timeListStartOk = true;
    if (typeof timeListText === 'string') {
      const expectedTs = formatTimestamp(part.compilationStartSeconds);
      const expectedTakeLinePrefix = `- ${expectedTs} | ${firstTake.cueId} |`;
      if (!timeListText.includes(expectedTakeLinePrefix)) {
        timeListStartOk = false;
        failures.push(
          `Time List does not list part "${part.title}" starting at ${expectedTs} (${expectedTakeLinePrefix}).`
        );
      }
    }

    partChecks.push({
      title: part.title,
      kind: part.kind,
      startSeconds: part.compilationStartSeconds,
      endSeconds: part.compilationEndSeconds,
      peakDb: partPeakDb,
      notSilentOk,
      startSoundingOk,
      precedingSilenceOk,
      precedingSilencePeakDb,
      timeListStartOk,
    });
  }

  return {
    ok: failures.length === 0,
    probe,
    expectedDurationSeconds: expectedDuration,
    measuredDurationSeconds: measuredDuration,
    durationDiffSeconds: durationDiff,
    durationOk,
    peakAmplitude: wholePeakAmp,
    peakDb: wholePeakDb,
    noClippingOk,
    partChecks,
    failures,
  };
}

function probeVideoFile(videoPath) {
  const out = execFileSync(
    'ffprobe',
    ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', videoPath],
    { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 }
  );
  const parsed = JSON.parse(out);
  const videoStream = (parsed.streams || []).find((s) => s.codec_type === 'video');
  const audioStream = (parsed.streams || []).find((s) => s.codec_type === 'audio');
  return {
    width: videoStream ? Number(videoStream.width) : 0,
    height: videoStream ? Number(videoStream.height) : 0,
    videoCodec: videoStream?.codec_name || null,
    audioCodec: audioStream?.codec_name || null,
    sampleRate: audioStream ? Number(audioStream.sample_rate) : 0,
    durationSeconds: Number(parsed.format?.duration || 0),
  };
}

export function packageSoundTest({
  manifestPath = null,
  manifest = null,
  outDir,
  number = '01',
  creditsSpent = null,
  cap = null,
  takeGapSeconds = null,
  interPartSilenceSeconds = null,
  reviewPeakDb = undefined,
  config = null,
  throwOnCheckFailure = true,
} = {}) {
  if (!outDir) {
    throw new Error('outDir is required.');
  }
  const nn = padNumber(number);
  const loadedConfig = config || loadConfig();

  let manifestObj = manifest;
  let baseDir = process.cwd();
  if (!manifestObj) {
    if (!manifestPath) {
      throw new Error('Either manifestPath or manifest object is required.');
    }
    const resolvedManifestPath = resolve(manifestPath);
    if (!existsSync(resolvedManifestPath)) {
      throw new Error(`Manifest file not found: ${resolvedManifestPath}`);
    }
    manifestObj = JSON.parse(readFileSync(resolvedManifestPath, 'utf8'));
    baseDir = dirname(resolvedManifestPath);
  }

  const validation = validateManifest(manifestObj, { baseDir, repoRoot: ROOT, checkFiles: true });
  if (!validation.ok) {
    throw new Error(`Manifest validation failed:\n- ${validation.errors.join('\n- ')}`);
  }

  const sampleRate =
    typeof manifestObj.sampleRate === 'number' && manifestObj.sampleRate > 0
      ? manifestObj.sampleRate
      : DEFAULT_SAMPLE_RATE;
  const defaultGap =
    typeof takeGapSeconds === 'number' && Number.isFinite(takeGapSeconds) && takeGapSeconds >= 0
      ? takeGapSeconds
      : typeof manifestObj.takeGapSeconds === 'number' &&
          Number.isFinite(manifestObj.takeGapSeconds) &&
          manifestObj.takeGapSeconds >= 0
        ? manifestObj.takeGapSeconds
        : DEFAULT_TAKE_GAP_SECONDS;
  const interPartSilence =
    typeof interPartSilenceSeconds === 'number' &&
    Number.isFinite(interPartSilenceSeconds) &&
    interPartSilenceSeconds >= 0
      ? interPartSilenceSeconds
      : typeof manifestObj.interPartSilenceSeconds === 'number' &&
          Number.isFinite(manifestObj.interPartSilenceSeconds) &&
          manifestObj.interPartSilenceSeconds >= 0
        ? manifestObj.interPartSilenceSeconds
        : DEFAULT_INTER_PART_SILENCE_SECONDS;

  const resolvedReviewPeakDb =
    reviewPeakDb === null
      ? null
      : typeof reviewPeakDb === 'number' && Number.isFinite(reviewPeakDb)
        ? reviewPeakDb
        : manifestObj.reviewPeakDb === null
          ? null
          : typeof manifestObj.reviewPeakDb === 'number' && Number.isFinite(manifestObj.reviewPeakDb)
            ? manifestObj.reviewPeakDb
            : typeof loadedConfig?.elevenlabs?.soundTest?.reviewPeakDb === 'number' &&
                Number.isFinite(loadedConfig.elevenlabs.soundTest.reviewPeakDb)
              ? loadedConfig.elevenlabs.soundTest.reviewPeakDb
              : DEFAULT_REVIEW_PEAK_DB;

  const resolvedCreditsSpent =
    creditsSpent !== null && creditsSpent !== undefined
      ? Number(creditsSpent)
      : Number(manifestObj.creditsSpent ?? 0);
  const resolvedCap =
    cap !== null && cap !== undefined
      ? Number(cap)
      : Number(manifestObj.cap ?? loadedConfig?.elevenlabs?.cap ?? 3000);

  if (!Number.isFinite(resolvedCreditsSpent) || resolvedCreditsSpent < 0) {
    throw new Error(`Invalid creditsSpent: ${resolvedCreditsSpent}`);
  }
  if (!Number.isFinite(resolvedCap) || resolvedCap <= 0) {
    throw new Error(`Invalid cap: ${resolvedCap}`);
  }

  const resolvedOutDir = resolve(outDir);
  mkdirSync(resolvedOutDir, { recursive: true });

  const regularFont = resolveFont(DEFAULT_FONT_CANDIDATES);
  const boldFont = resolveFont(DEFAULT_BOLD_FONT_CANDIDATES);

  // 1. Decode all source WAVs at target sample rate and apply review-only peak normalization
  let maxChannels = 1;
  const decodedByPart = new Map();
  const levelStatsByPart = new Map();
  for (let pIdx = 0; pIdx < validation.parts.length; pIdx++) {
    const part = validation.parts[pIdx];
    if (part.omitted) continue;
    const decodedTakes = [];
    const levelStats = [];
    for (const take of part.takes) {
      const dec = decodeTakeToSampleRate(take.wavPath, sampleRate);
      if (dec.channels > maxChannels) maxChannels = dec.channels;
      const leveled = peakNormalizeDecodedTake(dec, resolvedReviewPeakDb);
      decodedTakes.push(leveled.decoded);
      levelStats.push({
        sourcePeakDb: leveled.sourcePeakDb,
        gainDb: leveled.gainDb,
        reviewPeakDb: resolvedReviewPeakDb,
      });
    }
    decodedByPart.set(pIdx, decodedTakes);
    levelStatsByPart.set(pIdx, levelStats);
  }

  // 2. Assemble per-part PCM directly from leveled in-memory takes (source WAVs untouched)
  const includedPartPcms = [];
  const includedPartIndices = [];
  const timelineParts = [];

  for (let pIdx = 0; pIdx < validation.parts.length; pIdx++) {
    const part = validation.parts[pIdx];
    if (part.omitted) {
      timelineParts.push({
        ...part,
        durationSeconds: 0,
        compilationStartSeconds: null,
        compilationEndSeconds: null,
        videoPath: null,
        takes: [],
      });
      continue;
    }
    const gapSeconds = part.gapSeconds !== null ? part.gapSeconds : defaultGap;
    const pcm = assemblePartPcm(decodedByPart.get(pIdx), {
      sampleRate,
      channels: maxChannels,
      gapSeconds,
    });
    const partLevelStats = levelStatsByPart.get(pIdx);
    includedPartPcms.push(pcm);
    includedPartIndices.push(timelineParts.length);

    timelineParts.push({
      ...part,
      gapSeconds,
      durationSeconds: pcm.durationSeconds,
      compilationStartSeconds: 0,
      compilationEndSeconds: pcm.durationSeconds,
      videoPath: join(resolvedOutDir, buildPartVideoFilename(part, nn, loadedConfig)),
      takes: part.takes.map((take, tIdx) => ({
        ...take,
        sourcePeakDb: partLevelStats[tIdx].sourcePeakDb,
        gainDb: partLevelStats[tIdx].gainDb,
        reviewPeakDb: partLevelStats[tIdx].reviewPeakDb,
        partStartSeconds: pcm.takeOffsets[tIdx].startSeconds,
        partEndSeconds: pcm.takeOffsets[tIdx].endSeconds,
        durationSeconds: pcm.takeOffsets[tIdx].durationSeconds,
        compilationStartSeconds: 0,
        compilationEndSeconds: 0,
      })),
    });
  }

  // 3. Assemble compilation PCM directly from the exact same per-part PCMs + exact 2.0s silences
  const compilationPcm = assembleCompilationPcm(includedPartPcms, {
    sampleRate,
    channels: maxChannels,
    interPartSilenceSeconds: interPartSilence,
  });

  for (let i = 0; i < includedPartIndices.length; i++) {
    const partTimeline = timelineParts[includedPartIndices[i]];
    const startInfo = compilationPcm.partStarts[i];
    partTimeline.compilationStartSeconds = startInfo.startSeconds;
    partTimeline.compilationEndSeconds = startInfo.endSeconds;
    for (const take of partTimeline.takes) {
      take.compilationStartSeconds = startInfo.startSeconds + take.partStartSeconds;
      take.compilationEndSeconds = startInfo.startSeconds + take.partEndSeconds;
    }
  }

  const timeline = {
    number: nn,
    sampleRate,
    channels: maxChannels,
    reviewPeakDb: resolvedReviewPeakDb,
    takeGapSeconds: defaultGap,
    interPartSilenceSeconds: interPartSilence,
    totalDurationSeconds: compilationPcm.durationSeconds,
    parts: timelineParts,
  };

  const compilationMp3Path = join(
    resolvedOutDir,
    buildCompilationMp3Filename(nn, sampleRate)
  );
  const timeListPath = join(resolvedOutDir, buildTimeListFilename(nn));

  const workDir = mkdtempSync(join(tmpdir(), 'dte-sound-pkg-'));
  const videoResults = [];

  try {
    // 4. Generate one 1280x720 MP4 video per included part
    for (let i = 0; i < includedPartIndices.length; i++) {
      const partTimeline = timelineParts[includedPartIndices[i]];
      const partPcm = includedPartPcms[i];
      const partWavPath = join(workDir, `part_${i}.wav`);
      writeFileSync(partWavPath, encodeWav16Buffer(partPcm.channelData, sampleRate));

      const drawtextFiles = renderPartVideo({
        part: partTimeline,
        partWavPath,
        outVideoPath: partTimeline.videoPath,
        durationSeconds: partPcm.durationSeconds,
        sampleRate,
        workDir,
        partIndex: i,
        regularFont,
        boldFont,
      });

      const vProbe = probeVideoFile(partTimeline.videoPath);
      videoResults.push({
        title: partTimeline.title,
        kind: partTimeline.kind,
        videoPath: partTimeline.videoPath,
        probe: vProbe,
        bytes: statSync(partTimeline.videoPath).size,
        drawtextFiles,
      });
    }

    // 5. Encode the ONE compilation MP3 directly from the assembled WAV (NOT from videos)
    const compilationWavPath = join(workDir, 'compilation.wav');
    writeFileSync(compilationWavPath, encodeWav16Buffer(compilationPcm.channelData, sampleRate));

    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-v',
        'error',
        '-i',
        compilationWavPath,
        '-c:a',
        'libmp3lame',
        '-b:a',
        DEFAULT_MP3_BITRATE,
        '-ar',
        String(sampleRate),
        compilationMp3Path,
      ],
      { stdio: 'pipe', maxBuffer: 16 * 1024 * 1024 }
    );
  } finally {
    rmSync(workDir, { recursive: true, force: true });
  }

  // 6. Write the matching Time List markdown
  const timeListText = buildTimeListMarkdown(timeline, {
    number: nn,
    creditsSpent: resolvedCreditsSpent,
    cap: resolvedCap,
  });
  writeFileSync(timeListPath, timeListText, 'utf8');

  // 7. Run machine checks
  const audioChecks = checkCompilationAudio(compilationMp3Path, timeline, { timeListText });

  const videoFailures = [];
  for (const vr of videoResults) {
    if (vr.probe.width !== DEFAULT_WIDTH || vr.probe.height !== DEFAULT_HEIGHT) {
      videoFailures.push(
        `Video "${vr.videoPath}" has size ${vr.probe.width}x${vr.probe.height} (expected ${DEFAULT_WIDTH}x${DEFAULT_HEIGHT}).`
      );
    }
    if (vr.probe.audioCodec !== 'aac') {
      videoFailures.push(
        `Video "${vr.videoPath}" has audio codec "${vr.probe.audioCodec}" (expected aac).`
      );
    }
    if (vr.probe.sampleRate !== sampleRate) {
      videoFailures.push(
        `Video "${vr.videoPath}" has audio sampleRate ${vr.probe.sampleRate} (expected ${sampleRate}).`
      );
    }
  }

  const allFailures = [...audioChecks.failures, ...videoFailures];
  const result = {
    ok: allFailures.length === 0,
    number: nn,
    outDir: resolvedOutDir,
    compilationMp3Path,
    timeListPath,
    videos: videoResults,
    timeline,
    checks: {
      audio: audioChecks,
      videoFailures,
    },
    failures: allFailures,
  };

  if (throwOnCheckFailure && !result.ok) {
    throw new Error(`Sound package machine checks failed:\n- ${allFailures.join('\n- ')}`);
  }

  return result;
}

export function parseArgs(argv) {
  const opts = {
    manifestPath: null,
    outDir: null,
    number: '01',
    creditsSpent: null,
    cap: null,
    takeGapSeconds: null,
    interPartSilenceSeconds: null,
    help: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      opts.help = true;
    } else if (arg === '--manifest' && i + 1 < argv.length) {
      opts.manifestPath = argv[++i];
    } else if (arg === '--out-dir' && i + 1 < argv.length) {
      opts.outDir = argv[++i];
    } else if (arg === '--number' && i + 1 < argv.length) {
      opts.number = argv[++i];
    } else if (arg === '--credits-spent' && i + 1 < argv.length) {
      opts.creditsSpent = Number(argv[++i]);
    } else if (arg === '--cap' && i + 1 < argv.length) {
      opts.cap = Number(argv[++i]);
    } else if (arg === '--gap-seconds' && i + 1 < argv.length) {
      opts.takeGapSeconds = Number(argv[++i]);
    } else if (arg === '--inter-part-silence' && i + 1 < argv.length) {
      opts.interPartSilenceSeconds = Number(argv[++i]);
    } else {
      throw new Error(`Unknown or incomplete argument: ${arg}`);
    }
  }

  return opts;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log(
      'Usage: node tools/sound-package.mjs --manifest <path> --out-dir <path> --number <NN> [--credits-spent <N>] [--cap <N>] [--gap-seconds <S>] [--inter-part-silence <S>]'
    );
    return;
  }
  if (!opts.manifestPath || !opts.outDir) {
    throw new Error('Both --manifest <path> and --out-dir <path> are required.');
  }

  const result = packageSoundTest(opts);
  console.log(
    JSON.stringify(
      {
        ok: result.ok,
        number: result.number,
        compilationMp3Path: result.compilationMp3Path,
        timeListPath: result.timeListPath,
        videoCount: result.videos.length,
        videos: result.videos.map((v) => ({
          title: v.title,
          path: v.videoPath,
          width: v.probe.width,
          height: v.probe.height,
          sampleRate: v.probe.sampleRate,
          durationSeconds: Number(v.probe.durationSeconds.toFixed(3)),
        })),
        totalDurationSeconds: Number(result.timeline.totalDurationSeconds.toFixed(3)),
        measuredDurationSeconds: Number(result.checks.audio.measuredDurationSeconds.toFixed(3)),
        peakDb: Number(result.checks.audio.peakDb.toFixed(2)),
      },
      null,
      2
    )
  );
}

const isMain =
  process.argv[1] && resolve(fileURLToPath(import.meta.url)) === resolve(process.argv[1]);
if (isMain) {
  try {
    main();
  } catch (err) {
    console.error(`sound-package error: ${err?.message || err}`);
    process.exit(1);
  }
}
