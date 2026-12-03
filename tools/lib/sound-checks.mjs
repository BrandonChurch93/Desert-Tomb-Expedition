// Machine checks (kit/12-SOUND.md section 6) and spending/repo/approval guards
// (kit/12-SOUND.md section 5 & 10, addendum 001 Part B, addendum 002 Parts B & C).
import { readFileSync, writeFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, extname, dirname } from 'node:path';

export const DEFAULT_CHECKS = {
  lengthToleranceFraction: 0.1,
  peakMinDb: -30,
  levelWindowSeconds: 0.01,
  silenceBelowPeakDb: 40,
  oneSilenceMaxSeconds: 0.75,
  loopEndsLoudnessMaxDb: 1,
  loopJoinWindowSeconds: 0.05,
  loopJoinStepMaxRatio: 1.0,
  clipRunSamples: 3,
  truePeakMaxDb: -1.0,
};

export const LEDGER_HEADER =
  'time_mt,cue_id,file_num,model,seconds,loop,planned_credits,charged_credits,running_total,note';

// ---------------------------------------------------------------------------
// 1. WAV PCM parsing / encoding & ffmpeg fallback decoding
// ---------------------------------------------------------------------------

export function parseWavBuffer(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 44) {
    throw new Error('Invalid WAV buffer: too short');
  }
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') {
    throw new Error('Invalid WAV buffer: missing RIFF/WAVE header');
  }

  let audioFormat = null;
  let channels = null;
  let sampleRate = null;
  let bitsPerSample = null;
  let dataOffset = null;
  let dataLength = null;

  let offset = 12;
  while (offset + 8 <= buf.length) {
    const chunkId = buf.toString('ascii', offset, offset + 4);
    const chunkSize = buf.readUInt32LE(offset + 4);
    const chunkStart = offset + 8;
    if (chunkStart + chunkSize > buf.length && chunkId !== 'data') {
      throw new Error(`Invalid WAV chunk "${chunkId}": exceeds buffer length`);
    }
    if (chunkId === 'fmt ') {
      if (chunkSize < 16) throw new Error('Invalid WAV fmt chunk: too short');
      audioFormat = buf.readUInt16LE(chunkStart);
      channels = buf.readUInt16LE(chunkStart + 2);
      sampleRate = buf.readUInt32LE(chunkStart + 4);
      bitsPerSample = buf.readUInt16LE(chunkStart + 14);
    } else if (chunkId === 'data') {
      dataOffset = chunkStart;
      dataLength = Math.min(chunkSize, buf.length - chunkStart);
      break;
    }
    offset = chunkStart + chunkSize + (chunkSize % 2);
  }

  if (audioFormat === null || channels === null || sampleRate === null || bitsPerSample === null) {
    throw new Error('Invalid WAV buffer: missing fmt chunk');
  }
  if (dataOffset === null || dataLength === null) {
    throw new Error('Invalid WAV buffer: missing data chunk');
  }
  if (audioFormat !== 1 && audioFormat !== 3) {
    throw new Error(`Unsupported WAV audioFormat=${audioFormat} (expected 1=PCM or 3=IEEE float)`);
  }
  if (channels < 1 || sampleRate <= 0) {
    throw new Error(`Invalid WAV parameters: channels=${channels}, sampleRate=${sampleRate}`);
  }

  const bytesPerSample = bitsPerSample / 8;
  const frameStride = bytesPerSample * channels;
  if (!Number.isInteger(bytesPerSample) || frameStride <= 0) {
    throw new Error(`Unsupported WAV bitsPerSample=${bitsPerSample}`);
  }
  const frames = Math.floor(dataLength / frameStride);
  const channelData = Array.from({ length: channels }, () => new Float32Array(frames));

  for (let i = 0; i < frames; i++) {
    const frameBase = dataOffset + i * frameStride;
    for (let ch = 0; ch < channels; ch++) {
      const pos = frameBase + ch * bytesPerSample;
      let sample = 0;
      if (audioFormat === 1 && bitsPerSample === 16) {
        sample = buf.readInt16LE(pos) / 32768;
      } else if (audioFormat === 1 && bitsPerSample === 24) {
        let v = buf[pos] | (buf[pos + 1] << 8) | (buf[pos + 2] << 16);
        if (v & 0x800000) v |= 0xff000000;
        sample = v / 8388608;
      } else if (audioFormat === 1 && bitsPerSample === 32) {
        sample = buf.readInt32LE(pos) / 2147483648;
      } else if (audioFormat === 3 && bitsPerSample === 32) {
        sample = buf.readFloatLE(pos);
      } else {
        throw new Error(`Unsupported WAV format=${audioFormat} bits=${bitsPerSample}`);
      }
      channelData[ch][i] = sample;
    }
  }

  return {
    sampleRate,
    channels,
    bitsPerSample,
    audioFormat,
    frames,
    durationSeconds: frames / sampleRate,
    channelData,
  };
}

export function encodeWav16Buffer(channelData, sampleRate = 48000) {
  const channels = channelData.length;
  if (channels < 1) throw new Error('encodeWav16Buffer requires at least 1 channel');
  const frames = channelData[0].length;
  const bitsPerSample = 16;
  const bytesPerSample = 2;
  const blockAlign = channels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const dataSize = frames * blockAlign;
  const buf = Buffer.alloc(44 + dataSize);

  buf.write('RIFF', 0, 'ascii');
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8, 'ascii');
  buf.write('fmt ', 12, 'ascii');
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(channels, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(byteRate, 28);
  buf.writeUInt16LE(blockAlign, 32);
  buf.writeUInt16LE(bitsPerSample, 34);
  buf.write('data', 36, 'ascii');
  buf.writeUInt32LE(dataSize, 40);

  let pos = 44;
  for (let i = 0; i < frames; i++) {
    for (let ch = 0; ch < channels; ch++) {
      const clamped = Math.max(-1, Math.min(1, channelData[ch][i]));
      const int16 = clamped < 0 ? Math.round(clamped * 32768) : Math.round(clamped * 32767);
      buf.writeInt16LE(Math.max(-32768, Math.min(32767, int16)), pos);
      pos += 2;
    }
  }
  return buf;
}

export function probeAudioFile(filePath) {
  const out = execFileSync(
    'ffprobe',
    ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', filePath],
    { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 }
  );
  const parsed = JSON.parse(out);
  const audioStream = (parsed.streams || []).find((s) => s.codec_type === 'audio');
  if (!audioStream) throw new Error(`No audio stream found in ${filePath}`);
  return {
    sampleRate: Number(audioStream.sample_rate),
    channels: Number(audioStream.channels),
    codec: audioStream.codec_name || 'unknown',
    durationSeconds: Number(audioStream.duration || parsed.format?.duration || 0),
  };
}

export function decodeAudioFile(filePath) {
  if (!existsSync(filePath)) {
    throw new Error(`Audio file does not exist: ${filePath}`);
  }
  const st = statSync(filePath);
  if (!st.isFile() || st.size === 0) {
    throw new Error(`Audio file is empty or not a regular file: ${filePath}`);
  }

  const ext = extname(filePath).toLowerCase();
  if (ext === '.wav') {
    try {
      const buf = readFileSync(filePath);
      return parseWavBuffer(buf);
    } catch {
      // Fall through to ffmpeg decoding for non-PCM WAV variants
    }
  }

  const info = probeAudioFile(filePath);
  const raw = execFileSync(
    'ffmpeg',
    ['-v', 'error', '-i', filePath, '-f', 'f32le', '-acodec', 'pcm_f32le', 'pipe:1'],
    { maxBuffer: 256 * 1024 * 1024 }
  );
  const totalSamples = Math.floor(raw.length / 4);
  const frames = Math.floor(totalSamples / info.channels);
  const channelData = Array.from({ length: info.channels }, () => new Float32Array(frames));
  for (let i = 0; i < frames; i++) {
    for (let ch = 0; ch < info.channels; ch++) {
      channelData[ch][i] = raw.readFloatLE((i * info.channels + ch) * 4);
    }
  }
  return {
    sampleRate: info.sampleRate,
    channels: info.channels,
    bitsPerSample: 32,
    audioFormat: 3,
    frames,
    durationSeconds: frames / info.sampleRate,
    channelData,
  };
}

// ---------------------------------------------------------------------------
// 2. Machine checks (kit/12-SOUND.md section 6: "Checks that need no ears")
// ---------------------------------------------------------------------------

function ampToDb(amp) {
  if (!Number.isFinite(amp) || amp <= 0) return -Infinity;
  return 20 * Math.log10(amp);
}

export function analyzePcmSamples(decoded, spec = {}, thresholds = {}) {
  const cfg = { ...DEFAULT_CHECKS, ...thresholds };
  const { sampleRate, channels, frames, channelData } = decoded;
  const durationSeconds = sampleRate > 0 ? frames / sampleRate : 0;

  const failures = [];
  const checks = {};

  const decodesOk = Number.isFinite(sampleRate) && sampleRate > 0 && channels >= 1 && frames > 0;
  checks.decodes = { ok: decodesOk, sampleRate, channels, frames };
  if (!decodesOk) {
    failures.push('Audio did not decode to non-empty PCM samples');
    return {
      ok: false,
      sampleRate,
      channels,
      frames,
      durationSeconds,
      peakAmplitude: 0,
      peakDb: -Infinity,
      rmsAmplitude: 0,
      rmsDb: -Infinity,
      maxClipRunSamples: 0,
      needsTurnDown: false,
      maxInternalSilenceSeconds: null,
      loopJoinStepRatio: null,
      loopEndsLoudnessDiffDb: null,
      checks,
      failures,
    };
  }

  // Sample rate check
  if (typeof spec.expectedSampleRate === 'number' && spec.expectedSampleRate > 0) {
    const srOk = sampleRate === spec.expectedSampleRate;
    checks.sampleRate = { ok: srOk, measured: sampleRate, expected: spec.expectedSampleRate };
    if (!srOk) failures.push(`Sample rate ${sampleRate} Hz does not match expected ${spec.expectedSampleRate} Hz`);
  } else {
    checks.sampleRate = { ok: sampleRate > 0, measured: sampleRate };
  }

  // Duration check
  if (typeof spec.seconds === 'number' && spec.seconds > 0) {
    const diff = Math.abs(durationSeconds - spec.seconds);
    const maxDiff = spec.seconds * cfg.lengthToleranceFraction;
    const durOk = diff <= maxDiff + 1e-9;
    checks.duration = {
      ok: durOk,
      measuredSeconds: Number(durationSeconds.toFixed(4)),
      expectedSeconds: spec.seconds,
      toleranceFraction: cfg.lengthToleranceFraction,
    };
    if (!durOk) {
      failures.push(
        `Duration ${durationSeconds.toFixed(3)}s differs from expected ${spec.seconds}s by more than ${(cfg.lengthToleranceFraction * 100).toFixed(0)}%`
      );
    }
  }

  // Peak, RMS, and clipping run
  const clipThreshold = 0.9999; // catches 16-bit full-scale (+/-32767/32768 = 0.99997) and float >= 1.0
  let peakAmplitude = 0;
  let sumSq = 0;
  let maxClipRunSamples = 0;

  for (let ch = 0; ch < channels; ch++) {
    const data = channelData[ch];
    let run = 0;
    for (let i = 0; i < frames; i++) {
      const s = data[i];
      const abs = Math.abs(s);
      if (abs > peakAmplitude) peakAmplitude = abs;
      sumSq += s * s;
      if (abs >= clipThreshold) {
        run += 1;
        if (run > maxClipRunSamples) maxClipRunSamples = run;
      } else {
        run = 0;
      }
    }
  }

  const rmsAmplitude = Math.sqrt(sumSq / (frames * channels));
  const peakDb = ampToDb(peakAmplitude);
  const rmsDb = ampToDb(rmsAmplitude);

  const notSilentOk = peakDb > cfg.peakMinDb;
  checks.notSilent = {
    ok: notSilentOk,
    peakDb: Number.isFinite(peakDb) ? Number(peakDb.toFixed(2)) : -Infinity,
    peakMinDb: cfg.peakMinDb,
  };
  if (!notSilentOk) {
    failures.push(`Peak ${Number.isFinite(peakDb) ? peakDb.toFixed(2) : '-Inf'} dBFS is at or below silence floor ${cfg.peakMinDb} dBFS`);
  }

  const noClippingOk = maxClipRunSamples < cfg.clipRunSamples;
  checks.noClipping = {
    ok: noClippingOk,
    maxClipRunSamples,
    clipRunLimit: cfg.clipRunSamples,
  };
  if (!noClippingOk) {
    failures.push(`Clipping detected: ${maxClipRunSamples} consecutive full-scale samples (limit < ${cfg.clipRunSamples})`);
  }

  // Advisory: not clipped but over mix.truePeakMaxDb -> turn down for free, not a failure
  const needsTurnDown = noClippingOk && peakDb > cfg.truePeakMaxDb;
  checks.truePeakAdvisory = {
    ok: true,
    peakDb: Number.isFinite(peakDb) ? Number(peakDb.toFixed(2)) : -Infinity,
    truePeakMaxDb: cfg.truePeakMaxDb,
    needsTurnDown,
  };

  // Shot internal silence check
  let maxInternalSilenceSeconds = null;
  if (spec.type === 'shot') {
    const winFrames = Math.max(1, Math.round(sampleRate * cfg.levelWindowSeconds));
    const numWindows = Math.floor(frames / winFrames);
    const silenceCutoffDb = peakDb - cfg.silenceBelowPeakDb;
    const isSilent = new Array(numWindows);
    let firstSounding = -1;
    let lastSounding = -1;

    for (let w = 0; w < numWindows; w++) {
      const start = w * winFrames;
      let wSumSq = 0;
      for (let ch = 0; ch < channels; ch++) {
        const data = channelData[ch];
        for (let i = start; i < start + winFrames; i++) {
          const v = data[i];
          wSumSq += v * v;
        }
      }
      const wDb = ampToDb(Math.sqrt(wSumSq / (winFrames * channels)));
      const silent = !Number.isFinite(wDb) || wDb < silenceCutoffDb;
      isSilent[w] = silent;
      if (!silent) {
        if (firstSounding === -1) firstSounding = w;
        lastSounding = w;
      }
    }

    let maxSilentRun = 0;
    if (firstSounding !== -1 && lastSounding > firstSounding) {
      let cur = 0;
      for (let w = firstSounding; w <= lastSounding; w++) {
        if (isSilent[w]) {
          cur += 1;
          if (cur > maxSilentRun) maxSilentRun = cur;
        } else {
          cur = 0;
        }
      }
    }
    maxInternalSilenceSeconds = Number((maxSilentRun * cfg.levelWindowSeconds).toFixed(4));
    const silenceOk = maxInternalSilenceSeconds <= cfg.oneSilenceMaxSeconds + 1e-9;
    checks.shotInternalSilence = {
      ok: silenceOk,
      maxInternalSilenceSeconds,
      oneSilenceMaxSeconds: cfg.oneSilenceMaxSeconds,
    };
    if (!silenceOk) {
      failures.push(
        `Shot has ${maxInternalSilenceSeconds.toFixed(3)}s internal silence between sounding parts (max ${cfg.oneSilenceMaxSeconds}s)`
      );
    }
  }

  // Loop join step & ends loudness checks
  let loopJoinStepRatio = null;
  let loopEndsLoudnessDiffDb = null;
  if (spec.type === 'loop') {
    const winSamples = Math.min(frames - 1, Math.max(1, Math.round(sampleRate * cfg.loopJoinWindowSeconds)));
    let worstRatio = 0;
    for (let ch = 0; ch < channels; ch++) {
      const data = channelData[ch];
      const joinStep = Math.abs(data[0] - data[frames - 1]);
      let maxNeighborStep = 0;
      for (let i = 0; i < winSamples; i++) {
        const d1 = Math.abs(data[i + 1] - data[i]);
        if (d1 > maxNeighborStep) maxNeighborStep = d1;
        const j = frames - 1 - i;
        const d2 = Math.abs(data[j] - data[j - 1]);
        if (d2 > maxNeighborStep) maxNeighborStep = d2;
      }
      const ratio = maxNeighborStep > 0 ? joinStep / maxNeighborStep : joinStep === 0 ? 0 : Infinity;
      if (ratio > worstRatio) worstRatio = ratio;
    }
    loopJoinStepRatio = Number.isFinite(worstRatio) ? Number(worstRatio.toFixed(4)) : Infinity;
    const joinOk = loopJoinStepRatio <= cfg.loopJoinStepMaxRatio + 1e-9;
    checks.loopJoinStep = {
      ok: joinOk,
      ratio: loopJoinStepRatio,
      maxRatio: cfg.loopJoinStepMaxRatio,
    };
    if (!joinOk) {
      failures.push(`Loop join step ratio ${loopJoinStepRatio} exceeds max ${cfg.loopJoinStepMaxRatio}`);
    }

    const endFrames = Math.min(Math.floor(frames / 2), Math.max(1, Math.round(sampleRate * 1.0)));
    let firstSumSq = 0;
    let lastSumSq = 0;
    for (let ch = 0; ch < channels; ch++) {
      const data = channelData[ch];
      for (let i = 0; i < endFrames; i++) {
        firstSumSq += data[i] * data[i];
        const v2 = data[frames - endFrames + i];
        lastSumSq += v2 * v2;
      }
    }
    const firstDb = ampToDb(Math.sqrt(firstSumSq / (endFrames * channels)));
    const lastDb = ampToDb(Math.sqrt(lastSumSq / (endFrames * channels)));
    loopEndsLoudnessDiffDb =
      Number.isFinite(firstDb) && Number.isFinite(lastDb)
        ? Number(Math.abs(firstDb - lastDb).toFixed(3))
        : Infinity;
    const endsOk = loopEndsLoudnessDiffDb <= cfg.loopEndsLoudnessMaxDb + 1e-9;
    checks.loopEndsLoudness = {
      ok: endsOk,
      diffDb: loopEndsLoudnessDiffDb,
      maxDiffDb: cfg.loopEndsLoudnessMaxDb,
    };
    if (!endsOk) {
      failures.push(`Loop first/last second loudness differs by ${loopEndsLoudnessDiffDb} dB (max ${cfg.loopEndsLoudnessMaxDb} dB)`);
    }
  }

  return {
    ok: failures.length === 0,
    sampleRate,
    channels,
    frames,
    durationSeconds: Number(durationSeconds.toFixed(4)),
    peakAmplitude: Number(peakAmplitude.toFixed(6)),
    peakDb: Number.isFinite(peakDb) ? Number(peakDb.toFixed(2)) : -Infinity,
    rmsAmplitude: Number(rmsAmplitude.toFixed(6)),
    rmsDb: Number.isFinite(rmsDb) ? Number(rmsDb.toFixed(2)) : -Infinity,
    maxClipRunSamples,
    needsTurnDown,
    maxInternalSilenceSeconds,
    loopJoinStepRatio,
    loopEndsLoudnessDiffDb,
    checks,
    failures,
  };
}

export function checkAudioFile(filePath, spec = {}, thresholds = {}) {
  try {
    const decoded = decodeAudioFile(filePath);
    const result = analyzePcmSamples(decoded, spec, thresholds);
    return { file: filePath, ...result };
  } catch (err) {
    return {
      file: filePath,
      ok: false,
      sampleRate: 0,
      channels: 0,
      frames: 0,
      durationSeconds: 0,
      peakAmplitude: 0,
      peakDb: -Infinity,
      rmsAmplitude: 0,
      rmsDb: -Infinity,
      maxClipRunSamples: 0,
      needsTurnDown: false,
      maxInternalSilenceSeconds: null,
      loopJoinStepRatio: null,
      loopEndsLoudnessDiffDb: null,
      checks: { decodes: { ok: false, error: err.message } },
      failures: [err.message],
    };
  }
}

// ---------------------------------------------------------------------------
// 3. Guards (budget, opener hold, private repo, row approval, ledger)
// ---------------------------------------------------------------------------

export function checkBudgetConfig(elevenlabs) {
  const errors = [];
  if (!elevenlabs || typeof elevenlabs !== 'object') {
    return { ok: false, errors: ['Missing elevenlabs config section'], cap: null, heldForNotes: null, limit: null };
  }
  if (typeof elevenlabs.cap !== 'number' || !Number.isFinite(elevenlabs.cap) || elevenlabs.cap <= 0) {
    errors.push('elevenlabs.cap must be a finite positive number (no paid call allowed without a numeric cap)');
  }
  if (
    typeof elevenlabs.heldForNotes !== 'number' ||
    !Number.isFinite(elevenlabs.heldForNotes) ||
    elevenlabs.heldForNotes < 0
  ) {
    errors.push('elevenlabs.heldForNotes must be a finite non-negative number');
  }
  if (errors.length === 0 && elevenlabs.heldForNotes >= elevenlabs.cap) {
    errors.push(`elevenlabs.heldForNotes (${elevenlabs.heldForNotes}) must be less than elevenlabs.cap (${elevenlabs.cap})`);
  }
  const limit = errors.length === 0 ? elevenlabs.cap - elevenlabs.heldForNotes : null;
  return {
    ok: errors.length === 0,
    cap: typeof elevenlabs.cap === 'number' ? elevenlabs.cap : null,
    heldForNotes: typeof elevenlabs.heldForNotes === 'number' ? elevenlabs.heldForNotes : null,
    limit,
    errors,
  };
}

export function checkOpenerHold(progressTextOrPath) {
  let text = progressTextOrPath;
  if (typeof progressTextOrPath === 'string' && !progressTextOrPath.includes('\n') && existsSync(progressTextOrPath)) {
    text = readFileSync(progressTextOrPath, 'utf8');
  }
  if (typeof text !== 'string') {
    return { ok: false, value: null, error: 'kit/PROGRESS.md could not be read' };
  }
  const match = text.match(/^[ \t]*-[ \t]*Opener hold:[ \t]*(.+)$/m);
  if (!match) {
    return { ok: false, value: null, error: 'kit/PROGRESS.md is missing "- Opener hold:" line under Status' };
  }
  const value = match[1].trim();
  if (value !== 'none') {
    return {
      ok: false,
      value,
      error: `kit/PROGRESS.md Opener hold reads "${value}" (must read "none" before any paid call)`,
    };
  }
  return { ok: true, value, error: null };
}

function defaultRunGit(cwd, args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

export function checkPrivateSoundRepo(repoDir, { publicRoot = null, runGit = defaultRunGit } = {}) {
  const errors = [];

  if (publicRoot) {
    const gitignorePath = join(publicRoot, '.gitignore');
    if (existsSync(gitignorePath)) {
      const gi = readFileSync(gitignorePath, 'utf8');
      if (!gi.includes('audio/private/')) errors.push('.gitignore does not ignore audio/private/');
      if (!gi.includes('public/audio/')) errors.push('.gitignore does not ignore public/audio/');
    } else {
      errors.push('Public repo .gitignore is missing');
    }
  }

  if (!existsSync(repoDir)) {
    errors.push(`Private sound repo does not exist at ${repoDir}`);
    return { ok: false, exists: false, unpushedCount: null, errors };
  }
  if (!existsSync(join(repoDir, '.git'))) {
    errors.push(`${repoDir} exists but is not a git repository`);
    return { ok: false, exists: true, unpushedCount: null, errors };
  }

  let unpushedCount = 0;
  try {
    const remotes = runGit(repoDir, ['remote']);
    if (!remotes) {
      errors.push(`Private sound repo at ${repoDir} has no git remote configured`);
    } else {
      // Check unpushed commits on current branch / all branches not on remotes
      let revList = '';
      try {
        revList = runGit(repoDir, ['rev-list', '@{u}..HEAD']);
      } catch {
        // No upstream tracking branch set yet -> check commits not on any remote
        revList = runGit(repoDir, ['log', '--branches', '--not', '--remotes', '--oneline']);
      }
      const lines = revList ? revList.split('\n').filter(Boolean) : [];
      unpushedCount = lines.length;
      if (unpushedCount > 0) {
        errors.push(
          `Private sound repo at ${repoDir} has ${unpushedCount} unpushed commit(s) (addendum 001 Part B: no paid call while newest push has not gone through)`
        );
      }
    }
  } catch (err) {
    errors.push(`Failed to inspect private sound repo at ${repoDir}: ${err.message}`);
  }

  return {
    ok: errors.length === 0,
    exists: true,
    unpushedCount,
    errors,
  };
}

export function checkRowApproval(row, elevenlabs) {
  const rowNum = Number(row);
  if (!Number.isInteger(rowNum) || rowNum < 1 || rowNum > 7) {
    return { ok: false, row: rowNum, error: `Invalid spending order row: ${row} (expected 1..7)` };
  }
  if (rowNum >= 2 && rowNum <= 5) {
    const approvedWords = elevenlabs?.soundTest?.approvedWords;
    if (typeof approvedWords !== 'string' || approvedWords.trim().length === 0) {
      return {
        ok: false,
        row: rowNum,
        error: `Row ${rowNum} is blocked: elevenlabs.soundTest.approvedWords is empty`,
      };
    }
    if (approvedWords.trim().startsWith('Not approved yet.')) {
      return {
        ok: false,
        row: rowNum,
        error: `Row ${rowNum} is blocked until Review stop 2: elevenlabs.soundTest.approvedWords does not yet hold Brandon's approval`,
      };
    }
  }
  return { ok: true, row: rowNum, error: null };
}

// ---------------------------------------------------------------------------
// 4. Ledger (audio/LEDGER.csv) and budget enforcement
// ---------------------------------------------------------------------------

function parseCsvLine(line) {
  const fields = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      fields.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  fields.push(cur);
  return fields;
}

function escapeCsvField(val) {
  const s = val === null || val === undefined ? '' : String(val);
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function readLedger(ledgerPath) {
  if (!existsSync(ledgerPath)) {
    return { exists: false, rows: [], spent: 0, unclosedRow: null };
  }
  const text = readFileSync(ledgerPath, 'utf8').trim();
  if (!text) {
    return { exists: true, rows: [], spent: 0, unclosedRow: null };
  }
  const lines = text.split(/\r?\n/).filter(Boolean);
  const dataLines = lines[0].startsWith('time_mt,') ? lines.slice(1) : lines;
  const rows = [];
  let spent = 0;
  let unclosedRow = null;

  for (let idx = 0; idx < dataLines.length; idx++) {
    const f = parseCsvLine(dataLines[idx]);
    const planned = f[6] === '' || f[6] === undefined ? null : Number(f[6]);
    const charged = f[7] === '' || f[7] === undefined ? null : Number(f[7]);
    const runningTotal = f[8] === '' || f[8] === undefined ? null : Number(f[8]);
    const row = {
      lineNumber: idx + 2,
      time_mt: f[0] || '',
      cue_id: f[1] || '',
      file_num: f[2] || '',
      model: f[3] || '',
      seconds: f[4] === '' || f[4] === undefined ? null : Number(f[4]),
      loop: f[5] || '',
      planned_credits: planned,
      charged_credits: charged,
      running_total: runningTotal,
      note: f[9] || '',
    };
    rows.push(row);
    if (planned !== null && charged === null) {
      unclosedRow = row;
    } else if (charged !== null && Number.isFinite(charged)) {
      spent += charged;
    }
  }

  return { exists: true, rows, spent, unclosedRow };
}

export function appendLedgerRow(ledgerPath, row) {
  mkdirSync(dirname(ledgerPath), { recursive: true });
  const needsHeader = !existsSync(ledgerPath) || readFileSync(ledgerPath, 'utf8').trim().length === 0;
  const line = [
    row.time_mt ?? '',
    row.cue_id ?? '',
    row.file_num ?? '',
    row.model ?? '',
    row.seconds ?? '',
    row.loop ?? '',
    row.planned_credits ?? '',
    row.charged_credits ?? '',
    row.running_total ?? '',
    row.note ?? '',
  ]
    .map(escapeCsvField)
    .join(',');
  const prefix = needsHeader ? `${LEDGER_HEADER}\n` : '';
  const existing = existsSync(ledgerPath) ? readFileSync(ledgerPath, 'utf8') : '';
  const sep = existing.length > 0 && !existing.endsWith('\n') ? '\n' : '';
  writeFileSync(ledgerPath, `${existing}${sep}${prefix}${line}\n`, 'utf8');
}

export function checkLedgerIntegrity(ledger, elevenlabs) {
  const errors = [];
  if (ledger.unclosedRow) {
    errors.push(
      `Ledger has an unclosed call at line ${ledger.unclosedRow.lineNumber} (${ledger.unclosedRow.cue_id}): planned_credits=${ledger.unclosedRow.planned_credits} with no charged_credits. Close by failed-call rule before buying.`
    );
  }
  let sum = 0;
  for (const r of ledger.rows) {
    if (r.charged_credits !== null && Number.isFinite(r.charged_credits)) {
      sum += r.charged_credits;
      if (r.running_total !== null && Math.abs(r.running_total - sum) > 1e-6) {
        errors.push(`Ledger running_total mismatch at line ${r.lineNumber}: recorded ${r.running_total}, expected ${sum}`);
      }
    }
  }
  if (typeof elevenlabs?.cap === 'number' && sum > elevenlabs.cap) {
    errors.push(`Ledger total ${sum} exceeds elevenlabs.cap (${elevenlabs.cap})`);
  }
  return { ok: errors.length === 0, spent: sum, errors };
}

export function checkCallBudget({ spent, plannedCredits, elevenlabs, row = 1 }) {
  const budget = checkBudgetConfig(elevenlabs);
  if (!budget.ok) {
    return { ok: false, spent, plannedCredits, limit: null, remaining: null, error: budget.errors.join('; ') };
  }
  const limit = Number(row) === 7 ? budget.cap : budget.cap - budget.heldForNotes;
  const projected = spent + plannedCredits;
  if (projected > limit) {
    return {
      ok: false,
      spent,
      plannedCredits,
      limit,
      remaining: limit - spent,
      error: `Refusing call: spent (${spent}) + planned (${plannedCredits}) = ${projected} exceeds row ${row} limit (${limit})`,
    };
  }
  return {
    ok: true,
    spent,
    plannedCredits,
    limit,
    remaining: limit - projected,
    error: null,
  };
}

// ---------------------------------------------------------------------------
// 5. Whole-list totals & Row 1 prompt validation
// ---------------------------------------------------------------------------

export function verifyWholeListTotals(cuesData) {
  const errors = [];
  let cues = 0;
  let files = 0;
  let seconds = 0;
  let firstPassCredits = 0;

  for (const c of cuesData.cues || []) {
    cues += 1;
    files += c.files;
    seconds += c.seconds * c.files;
    firstPassCredits += c.credits_total;
  }
  seconds = Number(seconds.toFixed(1));

  const t = cuesData.totals || {};
  if (cues !== t.cues) errors.push(`Whole-list cue count ${cues} != totals.cues ${t.cues}`);
  if (files !== t.files) errors.push(`Whole-list file count ${files} != totals.files ${t.files}`);
  if (Math.abs(seconds - t.seconds) > 0.05) errors.push(`Whole-list seconds ${seconds} != totals.seconds ${t.seconds}`);
  if (firstPassCredits !== t.first_pass_credits) {
    errors.push(`Whole-list credits ${firstPassCredits} != totals.first_pass_credits ${t.first_pass_credits}`);
  }

  return {
    ok: errors.length === 0,
    measured: { cues, files, seconds, firstPassCredits },
    expected: t,
    errors,
  };
}

// Cues of sound/cues.json that are never bought: U01 and U02 (kit/07-QUALITY-BAR.md, line 111),
// and H25, which is held as they are (kit/addenda/006-a-status-and-its-turn-cue-list.md, rule 10).
// M33 is not in this list: its one take was bought with the sound test, and it gets no other.
export const NOT_BOUGHT_CUE_IDS = Object.freeze(['U01', 'U02', 'H25']);

export function validateRow1Prompts(promptsDoc, cuesData, elevenlabs) {
  const errors = [];
  const byId = new Map((cuesData.cues || []).map((c) => [c.id, c]));
  const ending = elevenlabs.promptEnding;
  const maxChars = elevenlabs.promptMaxCharacters;

  // Price test
  if (!promptsDoc?.priceTest) {
    errors.push('Missing priceTest section');
  } else {
    if (promptsDoc.priceTest.cue !== elevenlabs.priceTest.sound) {
      errors.push(`priceTest.cue (${promptsDoc.priceTest.cue}) != config (${elevenlabs.priceTest.sound})`);
    }
    if (promptsDoc.priceTest.model !== elevenlabs.priceTest.model) {
      errors.push(`priceTest.model (${promptsDoc.priceTest.model}) != config (${elevenlabs.priceTest.model})`);
    }
    if (promptsDoc.priceTest.seconds !== elevenlabs.priceTest.seconds) {
      errors.push(`priceTest.seconds (${promptsDoc.priceTest.seconds}) != config (${elevenlabs.priceTest.seconds})`);
    }
  }

  // Model test
  const mtSounds = promptsDoc?.modelTest?.sounds || [];
  const cfgMtSounds = elevenlabs.modelTest?.sounds || [];
  if (mtSounds.length !== cfgMtSounds.length) {
    errors.push(`modelTest has ${mtSounds.length} sounds, expected ${cfgMtSounds.length}`);
  }
  for (let i = 0; i < cfgMtSounds.length; i++) {
    const exp = cfgMtSounds[i];
    const got = mtSounds[i];
    const cue = byId.get(exp.cue);
    if (!got) continue;
    if (got.id !== exp.cue) errors.push(`modelTest[${i}].id (${got.id}) != ${exp.cue}`);
    if (got.seconds !== exp.seconds) errors.push(`modelTest ${exp.cue} seconds (${got.seconds}) != ${exp.seconds}`);
    if (cue && got.type !== cue.type) errors.push(`modelTest ${exp.cue} type (${got.type}) != ${cue.type}`);
    if (typeof got.prompt !== 'string' || !got.prompt.endsWith(ending)) {
      errors.push(`modelTest ${exp.cue} prompt must end with elevenlabs.promptEnding`);
    }
    if (typeof got.prompt === 'string' && got.prompt.length > maxChars) {
      errors.push(`modelTest ${exp.cue} prompt exceeds ${maxChars} chars (${got.prompt.length})`);
    }
  }

  // Bracket test
  const btSounds = promptsDoc?.bracketTest?.sounds || [];
  const cfgBtSounds = elevenlabs.bracketTest?.sounds || [];
  const btMax = elevenlabs.bracketTest?.textMaxCharacters ?? 60;
  if (btSounds.length !== cfgBtSounds.length) {
    errors.push(`bracketTest has ${btSounds.length} sounds, expected ${cfgBtSounds.length}`);
  }
  for (let i = 0; i < cfgBtSounds.length; i++) {
    const expId = cfgBtSounds[i];
    const got = btSounds[i];
    if (!got) continue;
    if (got.id !== expId) errors.push(`bracketTest[${i}].id (${got.id}) != ${expId}`);
    if (got.model !== elevenlabs.bracketTest.model) {
      errors.push(`bracketTest ${expId} model (${got.model}) != ${elevenlabs.bracketTest.model}`);
    }
    if (typeof got.text !== 'string' || got.text.length === 0) {
      errors.push(`bracketTest ${expId} missing text`);
    } else {
      if (got.text.length > btMax) {
        errors.push(`bracketTest ${expId} text length ${got.text.length} exceeds ${btMax}`);
      }
      const outsideBrackets = got.text.replace(/\[[^\]]+\]/g, '').trim();
      if (outsideBrackets.length > 0) {
        errors.push(`bracketTest ${expId} has spoken words outside brackets: "${outsideBrackets}"`);
      }
    }
  }

  // Sound test list (67 cues)
  const stCues = promptsDoc?.soundTest?.cues || [];
  const cfgStCues = elevenlabs.soundTest?.cues || [];
  if (stCues.length !== cfgStCues.length) {
    errors.push(`soundTest has ${stCues.length} cues, expected ${cfgStCues.length}`);
  }
  let sumSeconds = 0;
  let sumCredits = 0;
  for (let i = 0; i < cfgStCues.length; i++) {
    const expId = cfgStCues[i];
    const got = stCues[i];
    const cue = byId.get(expId);
    if (!got || !cue) {
      errors.push(`Missing soundTest entry or cue spec for ${expId}`);
      continue;
    }
    if (got.id !== expId) errors.push(`soundTest[${i}].id (${got.id}) != ${expId}`);
    if (NOT_BOUGHT_CUE_IDS.includes(got.id)) errors.push(`soundTest must not include unbought cue ${got.id}`);
    if (got.seconds !== cue.seconds) errors.push(`soundTest ${expId} seconds (${got.seconds}) != ${cue.seconds}`);
    if (got.type !== cue.type) errors.push(`soundTest ${expId} type (${got.type}) != ${cue.type}`);
    if (got.credits !== cue.credits_each) errors.push(`soundTest ${expId} credits (${got.credits}) != ${cue.credits_each}`);
    if (typeof got.prompt !== 'string' || !got.prompt.endsWith(ending)) {
      errors.push(`soundTest ${expId} prompt must end with elevenlabs.promptEnding`);
    }
    if (typeof got.prompt === 'string' && got.prompt.length > maxChars) {
      errors.push(`soundTest ${expId} prompt exceeds ${maxChars} chars (${got.prompt.length})`);
    }
    sumSeconds += got.seconds;
    sumCredits += got.credits;
  }
  sumSeconds = Number(sumSeconds.toFixed(1));
  if (Math.abs(sumSeconds - elevenlabs.soundTest.seconds) > 0.05) {
    errors.push(`soundTest total seconds ${sumSeconds} != config ${elevenlabs.soundTest.seconds}`);
  }
  if (sumCredits !== elevenlabs.soundTest.credits.list) {
    errors.push(`soundTest total credits ${sumCredits} != config ${elevenlabs.soundTest.credits.list}`);
  }

  return {
    ok: errors.length === 0,
    counts: {
      modelTestCalls: mtSounds.length * (elevenlabs.modelTest?.models?.length || 0),
      bracketTestCalls: btSounds.length,
      soundTestCalls: stCues.length,
      totalCalls: mtSounds.length * (elevenlabs.modelTest?.models?.length || 0) + btSounds.length + stCues.length,
    },
    credits: {
      modelTest: elevenlabs.modelTest.totalCredits,
      bracketTest: elevenlabs.bracketTest.plannedCredits,
      soundTestList: sumCredits,
      totalPlanned: elevenlabs.modelTest.totalCredits + elevenlabs.bracketTest.plannedCredits + sumCredits,
    },
    errors,
  };
}

export function buildRow1CallPlan(promptsDoc, elevenlabs) {
  const calls = [];
  const primaryModel = elevenlabs.soundModel;
  const secondaryModel = elevenlabs.modelTest.models.find((m) => m !== primaryModel) || elevenlabs.modelTest.models[1];
  const mtById = new Map(promptsDoc.modelTest.sounds.map((s) => [s.id, s]));

  // 1. Price test = first paid call (P09 on primaryModel), counts as modelTest clip 1 of 6
  const ptSound = mtById.get(elevenlabs.priceTest.sound);
  calls.push({
    step: 'price_test+model_test',
    cueId: ptSound.id,
    file: 1,
    model: primaryModel,
    kind: 'sfx',
    type: ptSound.type,
    loop: ptSound.loop,
    seconds: ptSound.seconds,
    plannedCredits: ptSound.creditsPerModel,
    prompt: ptSound.prompt,
    priceCheck: true,
  });

  // 2. Remaining model test clips on primaryModel, then secondaryModel (starting with shortest for price check)
  for (const s of promptsDoc.modelTest.sounds) {
    if (s.id === ptSound.id) continue;
    calls.push({
      step: 'model_test',
      cueId: s.id,
      file: 1,
      model: primaryModel,
      kind: 'sfx',
      type: s.type,
      loop: s.loop,
      seconds: s.seconds,
      plannedCredits: s.creditsPerModel,
      prompt: s.prompt,
      priceCheck: false,
    });
  }

  // First call on secondaryModel is also shortest (P09) for price check
  calls.push({
    step: 'model_test_price_check',
    cueId: ptSound.id,
    file: 1,
    model: secondaryModel,
    kind: 'sfx',
    type: ptSound.type,
    loop: ptSound.loop,
    seconds: ptSound.seconds,
    plannedCredits: ptSound.creditsPerModel,
    prompt: ptSound.prompt,
    priceCheck: true,
  });

  for (const s of promptsDoc.modelTest.sounds) {
    if (s.id === ptSound.id) continue;
    calls.push({
      step: 'model_test',
      cueId: s.id,
      file: 1,
      model: secondaryModel,
      kind: 'sfx',
      type: s.type,
      loop: s.loop,
      seconds: s.seconds,
      plannedCredits: s.creditsPerModel,
      prompt: s.prompt,
      priceCheck: false,
    });
  }

  // 3. Bracket test (3 calls on eleven_v4)
  const perBracketPlanned = Math.round(
    elevenlabs.bracketTest.textMaxCharacters * elevenlabs.bracketTest.creditsPerCharacter
  );
  for (let i = 0; i < promptsDoc.bracketTest.sounds.length; i++) {
    const s = promptsDoc.bracketTest.sounds[i];
    calls.push({
      step: 'bracket_test',
      cueId: s.id,
      file: 1,
      model: s.model,
      kind: 'tts_bracket',
      type: 'shot',
      loop: false,
      seconds: null,
      plannedCredits: perBracketPlanned,
      text: s.text,
      stopIfOverCredits: i === 0 ? elevenlabs.bracketTest.stopIfFirstCallOverCredits : null,
    });
  }

  // 4. Sound test list (67 cues, file 1 each on primaryModel)
  for (const c of promptsDoc.soundTest.cues) {
    calls.push({
      step: 'sound_test_list',
      cueId: c.id,
      file: 1,
      model: primaryModel,
      kind: 'sfx',
      type: c.type,
      loop: c.loop,
      seconds: c.seconds,
      plannedCredits: c.credits,
      prompt: c.prompt,
      priceCheck: false,
    });
  }

  const totalPlannedCredits = calls.reduce((a, c) => a + c.plannedCredits, 0);
  return {
    row: 1,
    totalCalls: calls.length,
    totalPlannedCredits,
    limit: elevenlabs.cap - elevenlabs.heldForNotes,
    remakeHeadroom: elevenlabs.cap - elevenlabs.heldForNotes - totalPlannedCredits,
    calls,
  };
}

export function runAllGuards({
  root,
  row = 1,
  nextCallCredits = 0,
  requirePrivateRepo = true,
  config = null,
  cuesData = null,
  promptsDoc = null,
  progressText = null,
  ledgerPath = null,
  runGit = defaultRunGit,
}) {
  const cfg = config || JSON.parse(readFileSync(join(root, 'config/showcase.json'), 'utf8'));
  const elevenlabs = cfg.elevenlabs;
  const cues = cuesData || JSON.parse(readFileSync(join(root, 'sound/cues.json'), 'utf8'));
  const prompts =
    promptsDoc ||
    (existsSync(join(root, 'audio/prompts/row1-prompts.json'))
      ? JSON.parse(readFileSync(join(root, 'audio/prompts/row1-prompts.json'), 'utf8'))
      : null);
  const progress = progressText ?? readFileSync(join(root, 'kit/PROGRESS.md'), 'utf8');
  const lPath = ledgerPath || join(root, 'audio/LEDGER.csv');
  const privateRepoDir = join(root, elevenlabs?.sourceRepo?.path || 'audio/private');

  const budget = checkBudgetConfig(elevenlabs);
  const opener = checkOpenerHold(progress);
  const privateRepo = checkPrivateSoundRepo(privateRepoDir, { publicRoot: root, runGit });
  const rowApproval = checkRowApproval(row, elevenlabs);
  const ledger = readLedger(lPath);
  const ledgerIntegrity = checkLedgerIntegrity(ledger, elevenlabs);
  const callBudget = checkCallBudget({
    spent: ledger.spent,
    plannedCredits: nextCallCredits,
    elevenlabs,
    row,
  });
  const wholeListTotals = verifyWholeListTotals(cues);
  const row1Prompts = prompts
    ? validateRow1Prompts(prompts, cues, elevenlabs)
    : { ok: false, errors: ['audio/prompts/row1-prompts.json is missing'] };

  const errors = [];
  const warnings = [];
  if (!budget.ok) errors.push(...budget.errors);
  if (!opener.ok) errors.push(opener.error);
  if (!privateRepo.ok) {
    if (requirePrivateRepo) errors.push(...privateRepo.errors);
    else warnings.push(...privateRepo.errors);
  }
  if (!rowApproval.ok) errors.push(rowApproval.error);
  if (!ledgerIntegrity.ok) errors.push(...ledgerIntegrity.errors);
  if (!callBudget.ok) errors.push(callBudget.error);
  if (!wholeListTotals.ok) errors.push(...wholeListTotals.errors);
  if (!row1Prompts.ok) errors.push(...row1Prompts.errors);

  return {
    ok: errors.length === 0,
    liveExecutionReady: errors.length === 0 && privateRepo.ok,
    checks: {
      budget,
      opener,
      privateRepo,
      rowApproval,
      ledgerIntegrity,
      callBudget,
      wholeListTotals,
      row1Prompts,
    },
    errors,
    warnings,
  };
}
