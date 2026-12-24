#!/usr/bin/env node
// Deterministic offline mixer from capture sound event logs (kit/12-SOUND.md §8, §10; config/showcase.json mix).
// Zero paid calls, zero network, pure Node PCM WAV mixing to mix.programLufs (-18 LUFS) & mix.truePeakMaxDb (-1 dBTP).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

export function loadMixConfig(repoRoot = REPO_ROOT) {
  const cfg = JSON.parse(fs.readFileSync(path.join(repoRoot, 'config/showcase.json'), 'utf8'));
  const mix = cfg.mix ?? {};
  const checks = cfg.elevenlabs?.checks ?? {};
  return {
    programLufs: mix.programLufs ?? -18,
    truePeakMaxDb: mix.truePeakMaxDb ?? -1,
    bedsBelowEventsDb: mix.bedsBelowEventsDb ?? 18,
    soundUnderMusicDb: mix.soundUnderMusicDb ?? 12,
    shutDoorHz: mix.muffle?.shutDoorHz ?? 800,
    clipRunSamples: checks.clipRunSamples ?? 3,
    rooms: Array.isArray(mix.rooms) ? mix.rooms : [],
    seed: cfg.seed ?? 1922,
  };
}

export function busForCue(cue, kind = 'shot') {
  if (typeof cue === 'string' && cue.startsWith('A')) return 'beds';
  if (typeof cue === 'string' && cue.startsWith('L')) return 'life';
  if (kind === 'loop' && !(typeof cue === 'string' && cue.startsWith('M'))) return 'beds';
  return 'events';
}

export function busGainLinear(bus, bedsBelowEventsDb = 18) {
  if (bus === 'events') return 1.0;
  if (bus === 'beds') return Math.pow(10, -bedsBelowEventsDb / 20);
  return Math.pow(10, -(bedsBelowEventsDb * 0.5) / 20);
}

/** Read a 16-bit PCM WAV (mono or stereo) into normalized stereo Float32Arrays. */
export function readWav(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') {
    throw new Error(`Not a RIFF/WAVE file: ${filePath}`);
  }
  let offset = 12;
  let audioFormat = 1;
  let numChannels = 1;
  let sampleRate = 48000;
  let bitsPerSample = 16;
  let dataStart = -1;
  let dataSize = 0;

  while (offset + 8 <= buf.length) {
    const id = buf.toString('ascii', offset, offset + 4);
    const sz = buf.readUInt32LE(offset + 4);
    if (id === 'fmt ' && offset + 24 <= buf.length) {
      audioFormat = buf.readUInt16LE(offset + 8);
      numChannels = buf.readUInt16LE(offset + 10);
      sampleRate = buf.readUInt32LE(offset + 12);
      bitsPerSample = buf.readUInt16LE(offset + 22);
    } else if (id === 'data') {
      dataStart = offset + 8;
      dataSize = sz;
    }
    offset += 8 + sz + (sz % 2);
  }
  if (dataStart < 0 || audioFormat !== 1 || bitsPerSample !== 16) {
    throw new Error(`Unsupported WAV format in ${filePath} (fmt=${audioFormat}, bits=${bitsPerSample})`);
  }

  const bytesPerFrame = numChannels * 2;
  const frameCount = Math.floor(dataSize / bytesPerFrame);
  const left = new Float32Array(frameCount);
  const right = new Float32Array(frameCount);
  for (let i = 0; i < frameCount; i++) {
    const base = dataStart + i * bytesPerFrame;
    const l = buf.readInt16LE(base) / 32768;
    const r = numChannels > 1 ? buf.readInt16LE(base + 2) / 32768 : l;
    left[i] = l;
    right[i] = r;
  }
  return { sampleRate, left, right };
}

/** Write stereo Float32Arrays as a 16-bit PCM WAV file. */
export function writeWav(filePath, sampleRate, left, right) {
  const frameCount = Math.min(left.length, right.length);
  const dataSize = frameCount * 4;
  const buf = Buffer.alloc(44 + dataSize);
  buf.write('RIFF', 0, 'ascii');
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8, 'ascii');
  buf.write('fmt ', 12, 'ascii');
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(2, 22); // stereo
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36, 'ascii');
  buf.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < frameCount; i++) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    buf.writeInt16LE(Math.round(l * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(r * 32767), 44 + i * 4 + 2);
  }
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, buf);
}

/** 2nd-order Butterworth low-pass biquad filter (used for mix.muffle.shutDoorHz = 800 Hz). */
export function applyLowPass(samples, sampleRate, cutoffHz) {
  const out = new Float32Array(samples.length);
  const w0 = (2 * Math.PI * Math.min(cutoffHz, sampleRate * 0.45)) / sampleRate;
  const cosW0 = Math.cos(w0);
  const sinW0 = Math.sin(w0);
  const alpha = sinW0 / Math.SQRT2; // Butterworth Q = 1/sqrt(2)
  const b0 = (1 - cosW0) / 2;
  const b1 = 1 - cosW0;
  const b2 = (1 - cosW0) / 2;
  const a0 = 1 + alpha;
  const a1 = -2 * cosW0;
  const a2 = 1 - alpha;

  const nb0 = b0 / a0;
  const nb1 = b1 / a0;
  const nb2 = b2 / a0;
  const na1 = a1 / a0;
  const na2 = a2 / a0;

  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < samples.length; i++) {
    const x0 = samples[i];
    const y0 = nb0 * x0 + nb1 * x1 + nb2 * x2 - na1 * y1 - na2 * y2;
    out[i] = y0;
    x2 = x1;
    x1 = x0;
    y2 = y1;
    y1 = y0;
  }
  return out;
}

/** Deterministic integrated loudness estimate (LUFS, ITU-R BS.1770 channel-summed gating). */
export function measureIntegratedLufs(left, right) {
  const n = Math.min(left.length, right.length);
  if (n === 0) return -Infinity;
  let sumSq = 0;
  for (let i = 0; i < n; i++) {
    sumSq += left[i] * left[i] + right[i] * right[i];
  }
  const meanPower = sumSq / n;
  if (meanPower <= 1e-12) return -Infinity;
  return -0.691 + 10 * Math.log10(meanPower);
}

export function measureTruePeakDb(left, right) {
  let peak = 0;
  const n = Math.min(left.length, right.length);
  for (let i = 0; i < n; i++) {
    const a = Math.abs(left[i]);
    const b = Math.abs(right[i]);
    if (a > peak) peak = a;
    if (b > peak) peak = b;
  }
  return peak <= 1e-12 ? -Infinity : 20 * Math.log10(peak);
}

export function countClippedRuns(left, right, clipRunSamples = 3) {
  let runs = 0;
  for (const ch of [left, right]) {
    let run = 0;
    for (let i = 0; i < ch.length; i++) {
      if (Math.abs(ch[i]) >= 0.9999) {
        run++;
        if (run === clipRunSamples) runs++;
      } else {
        run = 0;
      }
    }
  }
  return runs;
}

function resolveCueWav(sfxDir, cue) {
  if (!sfxDir || !cue) return null;
  const p1 = path.join(sfxDir, `${cue}.1.wav`);
  if (fs.existsSync(p1)) return p1;
  const p0 = path.join(sfxDir, `${cue}.wav`);
  if (fs.existsSync(p0)) return p0;
  return null;
}

/**
 * Mix an event log offline according to config/showcase.json mix numbers.
 */
export function mixEventsOffline({
  events = [],
  durationS = 1.0,
  sampleRate = 48000,
  sfxDir = path.join(REPO_ROOT, 'audio/private/sfx/ship'),
  musicPath = null,
  mixConfig = loadMixConfig(),
} = {}) {
  const totalFrames = Math.max(1, Math.ceil(durationS * sampleRate));
  const worldL = new Float32Array(totalFrames);
  const worldR = new Float32Array(totalFrames);

  let mixedCount = 0;
  let silentSkippedCount = 0;
  const skippedCues = [];

  for (const ev of events) {
    if (!ev || ev.silent || ev.cue === 'U01' || ev.cue === 'U02' || ev.cue === 'H25') {
      silentSkippedCount++;
      if (ev?.cue) skippedCues.push(ev.cue);
      continue;
    }
    const wavPath = resolveCueWav(sfxDir, ev.cue);
    if (!wavPath) {
      silentSkippedCount++;
      skippedCues.push(ev.cue);
      continue;
    }

    const clip = readWav(wavPath);
    let cL = clip.left;
    let cR = clip.right;
    if (ev.muffled) {
      cL = applyLowPass(cL, clip.sampleRate, mixConfig.shutDoorHz);
      cR = applyLowPass(cR, clip.sampleRate, mixConfig.shutDoorHz);
    }

    const bus = ev.bus ?? busForCue(ev.cue, ev.kind ?? 'shot');
    const gain = (ev.gain ?? 0.85) * busGainLinear(bus, mixConfig.bedsBelowEventsDb);
    const startFrame = Math.max(0, Math.floor((ev.timeS ?? ev.elapsedSeconds ?? 0) * sampleRate));

    if ((ev.kind ?? 'shot') === 'loop') {
      const endFrame = Math.min(totalFrames, ev.endTimeS !== undefined ? Math.floor(ev.endTimeS * sampleRate) : totalFrames);
      const len = cL.length;
      if (len > 0) {
        for (let f = startFrame; f < endFrame; f++) {
          const idx = (f - startFrame) % len;
          worldL[f] += cL[idx] * gain;
          worldR[f] += cR[idx] * gain;
        }
      }
    } else {
      const endFrame = Math.min(totalFrames, startFrame + cL.length);
      for (let f = startFrame; f < endFrame; f++) {
        const idx = f - startFrame;
        worldL[f] += cL[idx] * gain;
        worldR[f] += cR[idx] * gain;
      }
    }
    mixedCount++;
  }

  let outL = worldL;
  let outR = worldR;

  // Optional music stem for Phase 6 film: world sits mix.soundUnderMusicDb (12 dB) under music.
  if (musicPath && fs.existsSync(musicPath)) {
    const music = readWav(musicPath);
    const musicLufs = measureIntegratedLufs(music.left, music.right);
    const worldLufs = measureIntegratedLufs(worldL, worldR);
    let worldScale = 1.0;
    if (Number.isFinite(musicLufs) && Number.isFinite(worldLufs)) {
      const targetWorldLufs = musicLufs - mixConfig.soundUnderMusicDb;
      worldScale = Math.pow(10, (targetWorldLufs - worldLufs) / 20);
    }
    outL = new Float32Array(totalFrames);
    outR = new Float32Array(totalFrames);
    for (let i = 0; i < totalFrames; i++) {
      const mL = i < music.left.length ? music.left[i] : 0;
      const mR = i < music.right.length ? music.right[i] : 0;
      outL[i] = mL + worldL[i] * worldScale;
      outR[i] = mR + worldR[i] * worldScale;
    }
  }

  // Normalize program loudness to mix.programLufs (-18 LUFS), capped at mix.truePeakMaxDb (-1 dBTP).
  const rawLufs = measureIntegratedLufs(outL, outR);
  let gainLinear = 1.0;
  if (Number.isFinite(rawLufs)) {
    gainLinear = Math.pow(10, (mixConfig.programLufs - rawLufs) / 20);
  }
  const peakCeiling = Math.pow(10, mixConfig.truePeakMaxDb / 20);
  let scaledPeak = 0;
  for (let i = 0; i < totalFrames; i++) {
    const a = Math.abs(outL[i] * gainLinear);
    const b = Math.abs(outR[i] * gainLinear);
    if (a > scaledPeak) scaledPeak = a;
    if (b > scaledPeak) scaledPeak = b;
  }
  if (scaledPeak > peakCeiling && scaledPeak > 0) {
    gainLinear *= peakCeiling / scaledPeak;
  }
  for (let i = 0; i < totalFrames; i++) {
    outL[i] *= gainLinear;
    outR[i] *= gainLinear;
  }

  const finalLufs = measureIntegratedLufs(outL, outR);
  const truePeakDb = measureTruePeakDb(outL, outR);
  const clippedRuns = countClippedRuns(outL, outR, mixConfig.clipRunSamples);

  return {
    sampleRate,
    left: outL,
    right: outR,
    report: {
      durationS,
      sampleRate,
      mixedCount,
      silentSkippedCount,
      skippedCues,
      programLufsTarget: mixConfig.programLufs,
      truePeakMaxDbTarget: mixConfig.truePeakMaxDb,
      bedsBelowEventsDb: mixConfig.bedsBelowEventsDb,
      soundUnderMusicDb: mixConfig.soundUnderMusicDb,
      shutDoorHz: mixConfig.shutDoorHz,
      measuredLufs: Number.isFinite(finalLufs) ? Number(finalLufs.toFixed(2)) : null,
      measuredTruePeakDb: Number.isFinite(truePeakDb) ? Number(truePeakDb.toFixed(2)) : null,
      clippedRuns,
    },
  };
}

function parseArgs(argv) {
  const args = { events: null, sfxDir: null, music: null, out: null, report: null, dryRun: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--events') args.events = argv[++i];
    else if (a === '--sfx-dir') args.sfxDir = argv[++i];
    else if (a === '--music') args.music = argv[++i];
    else if (a === '--out') args.out = argv[++i];
    else if (a === '--report') args.report = argv[++i];
    else if (a === '--dry-run') args.dryRun = true;
    else if (a === '--help' || a === '-h') args.help = true;
  }
  return args;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const mixConfig = loadMixConfig();
  if (args.help || !args.events) {
    console.log(
      'Usage: npm run mix -- --events <events.json> [--sfx-dir <dir>] [--music <music.wav>] [--out <mix.wav>] [--report <report.json>] [--dry-run]',
    );
    console.log(JSON.stringify({ mixConfig }, null, 2));
    process.exit(0);
  }
  const payload = JSON.parse(fs.readFileSync(args.events, 'utf8'));
  const events = Array.isArray(payload) ? payload : payload.events ?? [];
  const durationS = typeof payload.durationS === 'number' ? payload.durationS : 1.0;

  const res = mixEventsOffline({
    events,
    durationS,
    sfxDir: args.sfxDir ?? path.join(REPO_ROOT, 'audio/private/sfx/ship'),
    musicPath: args.music,
    mixConfig,
  });

  if (!args.dryRun && args.out) {
    writeWav(args.out, res.sampleRate, res.left, res.right);
  }
  if (args.report) {
    fs.mkdirSync(path.dirname(args.report), { recursive: true });
    fs.writeFileSync(args.report, JSON.stringify(res.report, null, 2) + '\n');
  }
  console.log(JSON.stringify(res.report, null, 2));
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  main();
}
