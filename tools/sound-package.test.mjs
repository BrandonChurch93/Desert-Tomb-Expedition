import { execFile, execFileSync } from 'node:child_process';
import { promisify } from 'node:util';
const execFileAsync = promisify(execFile);
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { encodeWav16Buffer, probeAudioFile } from './lib/sound-checks.mjs';
import {
  buildCompilationMp3Filename,
  buildPartVideoFilename,
  buildTimeListFilename,
  formatGainDb,
  formatTimestamp,
  packageSoundTest,
  parseArgs,
  validateManifest,
} from './sound-package.mjs';

function makeSineWav(filePath, { durationSeconds = 1.0, freqHz = 440, amplitude = 0.25, sampleRate = 48000 } = {}) {
  const frames = Math.round(durationSeconds * sampleRate);
  const ch = new Float32Array(frames);
  for (let i = 0; i < frames; i++) {
    ch[i] = Math.sin((2 * Math.PI * freqHz * i) / sampleRate) * amplitude;
  }
  writeFileSync(filePath, encodeWav16Buffer([ch], sampleRate));
  return filePath;
}

function makeNoiseWav(filePath, { durationSeconds = 1.0, amplitude = 0.2, seed = 42, sampleRate = 48000 } = {}) {
  const frames = Math.round(durationSeconds * sampleRate);
  const ch = new Float32Array(frames);
  let state = seed >>> 0;
  let lp = 0;
  let maxAbs = 0;
  for (let i = 0; i < frames; i++) {
    state = (1664525 * state + 1013904223) >>> 0;
    const unit = (state / 0xffffffff) * 2 - 1;
    // Gently band-limit synthetic noise so MP3 encoder low-pass doesn't add >3 dB Gibbs ringing
    lp = 0.65 * lp + 0.35 * unit;
    ch[i] = lp;
    const abs = Math.abs(lp);
    if (abs > maxAbs) maxAbs = abs;
  }
  const scale = maxAbs > 0 ? amplitude / maxAbs : 0;
  for (let i = 0; i < frames; i++) {
    ch[i] *= scale;
  }
  writeFileSync(filePath, encodeWav16Buffer([ch], sampleRate));
  return filePath;
}

function makeSilentWav(filePath, { durationSeconds = 1.0, sampleRate = 48000 } = {}) {
  const frames = Math.round(durationSeconds * sampleRate);
  const ch = new Float32Array(frames);
  writeFileSync(filePath, encodeWav16Buffer([ch], sampleRate));
  return filePath;
}

function makeClippedWav(filePath, { durationSeconds = 1.0, sampleRate = 48000 } = {}) {
  const frames = Math.round(durationSeconds * sampleRate);
  const ch = new Float32Array(frames);
  for (let i = 0; i < frames; i++) {
    ch[i] = i % 20 < 10 ? 1.0 : -1.0;
  }
  writeFileSync(filePath, encodeWav16Buffer([ch], sampleRate));
  return filePath;
}

describe('sound-package', () => {
  let workDir;

  beforeEach(() => {
    workDir = mkdtempSync(join(tmpdir(), 'dte-sound-pkg-test-'));
  });

  afterEach(() => {
    if (workDir && existsSync(workDir)) {
      rmSync(workDir, { recursive: true, force: true });
    }
  });

  it('formats filenames and timestamps per config/showcase.json and Addendum 002 Part C', () => {
    expect(buildCompilationMp3Filename('1', 48000)).toBe(
      'Desert Tomb Expedition - Sound Test Compilation 01 - 48kHz.mp3'
    );
    expect(buildCompilationMp3Filename('02', 44100)).toBe(
      'Desert Tomb Expedition - Sound Test Compilation 02 - 44.1kHz.mp3'
    );
    expect(buildTimeListFilename('03')).toBe(
      'Desert Tomb Expedition - Sound Test Compilation 03 - Time List.md'
    );
    expect(buildPartVideoFilename({ kind: 'model_test' }, '01')).toBe(
      'Desert Tomb Expedition - Sound Model Test 01 - 1280x720.mp4'
    );
    expect(buildPartVideoFilename({ kind: 'bracket_test' }, '01')).toBe(
      'Desert Tomb Expedition - Sound Bracket Test 01 - 1280x720.mp4'
    );
    expect(buildPartVideoFilename({ kind: 'sampler', groupName: 'A - Beds' }, '01')).toBe(
      'Desert Tomb Expedition - Sound Test 01 - A - Beds - 1280x720.mp4'
    );
    expect(formatTimestamp(0)).toBe('00:00');
    expect(formatTimestamp(65)).toBe('01:05');
    expect(formatTimestamp(125.4)).toBe('02:05');
  });

  it('rejects model names in model_test labels or titles', () => {
    const wavPath = makeSineWav(join(workDir, 'a.wav'));
    const badManifest = {
      parts: [
        {
          kind: 'model_test',
          title: 'Model Test',
          takes: [
            { cueId: 'A07', name: 'Torch flame', label: 'eleven_text_to_sound_v3', wavPath },
            { cueId: 'A07', name: 'Torch flame', label: 'v2', wavPath },
          ],
        },
      ],
    };

    const res = validateManifest(badManifest, { baseDir: workDir, checkFiles: true });
    expect(res.ok).toBe(false);
    expect(res.errors.some((e) => e.includes('must be "A" or "B"'))).toBe(true);

    const badTitleManifest = {
      parts: [
        {
          kind: 'model_test',
          title: 'Model Test eleven_text_to_sound_v3 vs v2',
          takes: [{ cueId: 'A07', name: 'Torch flame', label: 'A', wavPath }],
        },
      ],
    };
    const titleRes = validateManifest(badTitleManifest, { baseDir: workDir, checkFiles: true });
    expect(titleRes.ok).toBe(false);
    expect(titleRes.errors.some((e) => e.includes('must never contain a model name'))).toBe(true);
  });

  it('generates 1280x720 AAC 48kHz part videos, peak-normalizes review audio to -3 dBFS without touching source WAVs, writes zero-newline drawtext files, and writes a clean Time List', () => {
    const outDir = join(workDir, 'out');
    const manifestPath = join(workDir, 'manifest.json');

    // Mix quiet (~ -26 dBFS), mid (~ -12 dBFS), and loud (~ -0.9 dBFS) takes
    const wA07a = makeSineWav(join(workDir, 'a07_a.wav'), { durationSeconds: 1.5, freqHz: 330, amplitude: 0.05 });
    const wA07b = makeNoiseWav(join(workDir, 'a07_b.wav'), { durationSeconds: 1.5, amplitude: 0.2, seed: 7 });
    const wBrk1 = makeSineWav(join(workDir, 'brk_1.wav'), { durationSeconds: 1.0, freqHz: 520, amplitude: 0.9 });
    const wBrk2 = makeNoiseWav(join(workDir, 'brk_2.wav'), { durationSeconds: 1.0, amplitude: 0.22, seed: 13 });
    const wPromptA = makeSineWav(join(workDir, 'prompt_a.wav'), { durationSeconds: 1.0, freqHz: 400, amplitude: 0.25 });
    const wPromptB = makeNoiseWav(join(workDir, 'prompt_b.wav'), { durationSeconds: 1.0, amplitude: 0.25, seed: 19 });
    const wH18 = makeNoiseWav(join(workDir, 'h18.wav'), { durationSeconds: 2.0, amplitude: 0.18, seed: 99 });
    const wL05 = makeSineWav(join(workDir, 'l05.wav'), { durationSeconds: 1.0, freqHz: 660, amplitude: 0.28 });

    const beforeBytesA07a = readFileSync(wA07a);
    const beforeBytesBrk1 = readFileSync(wBrk1);

    const manifest = {
      sampleRate: 48000,
      takeGapSeconds: 1.0,
      interPartSilenceSeconds: 2.0,
      parts: [
        {
          kind: 'model_test',
          title: 'Model Test',
          takes: [
            { cueId: 'A07', name: 'Torch flame', label: 'A', wavPath: wA07a },
            { cueId: 'A07', name: 'Torch flame', label: 'B', wavPath: wA07b },
          ],
        },
        {
          kind: 'bracket_test',
          title: 'Bracket Test',
          takes: [
            {
              cueId: 'A07',
              name: 'Torch flame',
              label: 'Speech model, from a bracket tag',
              sublabel: '[crackling pitch torch flame burning steadily] ...',
              wavPath: wBrk1,
            },
            { cueId: 'A07', name: 'Torch flame', label: 'Sound-effects model', wavPath: wBrk2 },
          ],
        },
        {
          kind: 'prompt_test',
          title: 'Prompt Test',
          groupName: 'Prompt Test',
          subtitle: 'The same sound, asked for in two ways.',
          takes: [
            { cueId: 'F04', name: 'Dusty stone floor', label: 'A', wavPath: wPromptA },
            { cueId: 'F04', name: 'Dusty stone floor', label: 'B', wavPath: wPromptB },
          ],
        },
        {
          kind: 'sampler',
          group: 'H',
          groupName: 'Pry bar, torch and brush',
          title: 'Pry bar, torch and brush',
          takes: [
            {
              cueId: 'H18',
              name: 'Brazier lit',
              description:
                'A wide low whoomp of oil and pitch igniting across a bronze bowl inside the stone hall.',
              wavPath: wH18,
              remade: true,
            },
          ],
        },
        {
          kind: 'sampler',
          group: 'L',
          groupName: 'Life and small movement',
          title: 'Life and small movement',
          takes: [
            {
              cueId: 'L05',
              name: 'Pebbles and sand run down the canyon wall',
              description: '',
              wavPath: wL05,
            },
          ],
        },
      ],
    };

    writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');

    const result = packageSoundTest({
      manifestPath,
      outDir,
      number: '02',
      creditsSpent: 2072,
      cap: 3000,
    });

    expect(result.ok).toBe(true);
    expect(result.failures).toEqual([]);
    expect(result.videos).toHaveLength(5);

    // Source WAV files must NEVER be modified
    expect(readFileSync(wA07a).equals(beforeBytesA07a)).toBe(true);
    expect(readFileSync(wBrk1).equals(beforeBytesBrk1)).toBe(true);

    // Verify each part video is 1280x720 with AAC 48 kHz audio AND zero newlines in any drawtext file
    for (const v of result.videos) {
      expect(existsSync(v.videoPath)).toBe(true);
      expect(v.probe.width).toBe(1280);
      expect(v.probe.height).toBe(720);
      expect(v.probe.audioCodec).toBe('aac');
      expect(v.probe.sampleRate).toBe(48000);
      expect(v.drawtextFiles.length).toBeGreaterThanOrEqual(2);
      // Heading line 1 and line 2 are separate drawtext files
      expect(v.drawtextFiles[0].text).toBe('Desert Tomb Expedition');
      expect(v.drawtextFiles[1].text).toBe(v.title);
      for (const df of v.drawtextFiles) {
        expect(df.text).not.toMatch(/[\r\n]/);
      }
    }

    // Sampler filenames use exact section_name
    expect(result.videos[3].videoPath).toContain(
      'Desert Tomb Expedition - Sound Test 02 - Pry bar, torch and brush - 1280x720.mp4'
    );
    expect(result.videos[4].videoPath).toContain(
      'Desert Tomb Expedition - Sound Test 02 - Life and small movement - 1280x720.mp4'
    );

    // Sampler description wrapped into multiple single-line drawtext files at one consistent font size
    const hDescFiles = result.videos[3].drawtextFiles.filter((f) => f.filename.includes('_desc_'));
    expect(hDescFiles.length).toBeGreaterThanOrEqual(2);
    expect(new Set(hDescFiles.map((f) => f.fontsize)).size).toBe(1);
    // Empty description on L05 produces zero duplicate desc lines
    const lDescFiles = result.videos[4].drawtextFiles.filter((f) => f.filename.includes('_desc_'));
    expect(lDescFiles).toHaveLength(0);

    // Expected durations:
    // Part 0 (model_test): 1.5 + 1.0 + 1.5 = 4.0s -> starts 0.0s (00:00)
    // silence: 2.0s
    // Part 1 (bracket_test): 1.0 + 1.0 + 1.0 = 3.0s -> starts 6.0s (00:06)
    // silence: 2.0s
    // Part 2 (prompt_test): 1.0 + 1.0 + 1.0 = 3.0s -> starts 11.0s (00:11)
    // silence: 2.0s
    // Part 3 (sampler H): 2.0s -> starts 16.0s (00:16)
    // silence: 2.0s
    // Part 4 (sampler L): 1.0s -> starts 20.0s (00:20)
    // Total = 4 + 2 + 3 + 2 + 3 + 2 + 2 + 2 + 1 = 21.0s
    expect(result.timeline.totalDurationSeconds).toBeCloseTo(21.0, 3);
    expect(existsSync(result.compilationMp3Path)).toBe(true);
    expect(result.compilationMp3Path).toContain(
      'Desert Tomb Expedition - Sound Test Compilation 02 - 48kHz.mp3'
    );

    const mp3Probe = probeAudioFile(result.compilationMp3Path);
    expect(mp3Probe.codec).toBe('mp3');
    expect(mp3Probe.sampleRate).toBe(48000);

    // Verify 320 kbit/s bitrate directly via ffprobe
    const rawProbe = JSON.parse(
      execFileSync(
        'ffprobe',
        ['-v', 'error', '-print_format', 'json', '-show_streams', result.compilationMp3Path],
        { encoding: 'utf8' }
      )
    );
    expect(Number(rawProbe.streams[0].bit_rate)).toBe(320000);

    // Verify peak normalization to -3 dBFS (allow small MP3 MDCT overshoot)
    expect(result.checks.audio.peakDb).toBeGreaterThan(-4.5);
    expect(result.checks.audio.peakDb).toBeLessThan(-1.0);
    // Quiet take (~ -26.0 dBFS) turned up by ~ +23.0 dB; loud take (~ -0.9 dBFS) turned down by ~ -2.1 dB
    const a07aGain = result.timeline.parts[0].takes[0].gainDb;
    const brk1Gain = result.timeline.parts[1].takes[0].gainDb;
    expect(a07aGain).toBeGreaterThan(22.0);
    expect(a07aGain).toBeLessThan(24.0);
    expect(brk1Gain).toBeLessThan(-1.5);
    expect(brk1Gain).toBeGreaterThan(-3.0);

    // Machine checks
    expect(result.checks.audio.durationOk).toBe(true);
    expect(Math.abs(result.checks.audio.measuredDurationSeconds - 21.0)).toBeLessThanOrEqual(0.1);
    expect(result.checks.audio.noClippingOk).toBe(true);
    expect(result.checks.audio.peakDb).toBeLessThan(0.0);
    expect(result.checks.audio.partChecks).toHaveLength(5);
    for (const pc of result.checks.audio.partChecks) {
      expect(pc.notSilentOk).toBe(true);
      expect(pc.startSoundingOk).toBe(true);
      expect(pc.precedingSilenceOk).toBe(true);
      expect(pc.timeListStartOk).toBe(true);
    }

    // Time List checks
    expect(existsSync(result.timeListPath)).toBe(true);
    const timeList = readFileSync(result.timeListPath, 'utf8');
    expect(timeList).toContain('Total length: 00:21 (21.00 s)');
    expect(timeList).toContain('Credits spent: 2072 of 3000 credits');
    expect(timeList).toContain(`- 00:00 | A07 | Torch flame | A, ${formatGainDb(a07aGain)}`);
    expect(timeList).toContain(
      `- 00:06 | A07 | Torch flame | Speech model, from a bracket tag — [crackling pitch torch flame burning steadily] ..., ${formatGainDb(brk1Gain)}`
    );
    expect(timeList).toContain('- 00:08 | A07 | Torch flame | Sound-effects model,');
    // Prompt Test subtitle appears ONCE directly under ## Prompt Test, not on take lines
    const subtitleMatches = timeList.match(/The same sound, asked for in two ways\./g) || [];
    expect(subtitleMatches).toHaveLength(1);
    expect(timeList).toContain('## Prompt Test (starts at 00:11)\n\nThe same sound, asked for in two ways.\n\n- 00:11 | F04 | Dusty stone floor | A,');
    // Sampler group headings use exact section_name, H18 shows [remade], gain reported
    expect(timeList).toContain('## Pry bar, torch and brush (starts at 00:16)');
    expect(timeList).toMatch(/- 00:16 \| H18 \| Brazier lit \| [+-]\d+\.\d dB \[remade\]/);
    expect(timeList).toContain('## Life and small movement (starts at 00:20)');
    expect(timeList).toMatch(/- 00:20 \| L05 \| Pebbles and sand run down the canyon wall \| [+-]\d+\.\d dB/);

    // Absence of model version names anywhere in the Time List
    expect(timeList).not.toMatch(/eleven_text_to_sound/i);
    expect(timeList).not.toMatch(/eleven_v\d/i);
    expect(timeList).not.toMatch(/\bv[234]\b/i);
  });

  it('skips omitted parts without adding silence and notes them in the Time List', () => {
    const outDir = join(workDir, 'out-omitted');
    const wA = makeSineWav(join(workDir, 'a.wav'), { durationSeconds: 1.0, freqHz: 300, amplitude: 0.25 });
    const wB = makeNoiseWav(join(workDir, 'b.wav'), { durationSeconds: 1.0, amplitude: 0.2, seed: 5 });
    const wS = makeSineWav(join(workDir, 's.wav'), { durationSeconds: 1.5, freqHz: 500, amplitude: 0.25 });

    const result = packageSoundTest({
      manifest: {
        sampleRate: 48000,
        takeGapSeconds: 1.0,
        interPartSilenceSeconds: 2.0,
        parts: [
          {
            kind: 'model_test',
            title: 'Model Test',
            takes: [
              { cueId: 'A07', name: 'Torch flame', label: 'A', wavPath: wA },
              { cueId: 'A07', name: 'Torch flame', label: 'B', wavPath: wB },
            ],
          },
          {
            kind: 'bracket_test',
            title: 'Bracket Test',
            omitted: true,
            omittedReason: 'Account refused speech model',
            takes: [],
          },
          {
            kind: 'sampler',
            group: 'L',
            groupName: 'Life and small movement',
            title: 'Life and small movement',
            takes: [
              { cueId: 'L01', name: 'Wind gust', description: 'Outside.', wavPath: wS },
            ],
          },
        ],
      },
      outDir,
      number: '02',
      creditsSpent: 1898,
      cap: 3000,
    });

    expect(result.ok).toBe(true);
    expect(result.videos).toHaveLength(2);
    expect(result.timeline.totalDurationSeconds).toBeCloseTo(6.5, 3);
    expect(Math.abs(result.checks.audio.measuredDurationSeconds - 6.5)).toBeLessThanOrEqual(0.1);

    const timeList = readFileSync(result.timeListPath, 'utf8');
    expect(timeList).toContain('## Bracket Test\n\nOmitted (Account refused speech model).');
    expect(timeList).toContain('## Life and small movement (starts at 00:05)');
    expect(timeList).toMatch(/- 00:05 \| L01 \| Wind gust \| [+-]\d+\.\d dB/);
  });

  it('validates the committed sound-test-02.json manifest structure', () => {
    const manifest = JSON.parse(readFileSync('audio/manifests/sound-test-02.json', 'utf8'));
    const res = validateManifest(manifest, { checkFiles: false });
    expect(res.ok).toBe(true);
    expect(res.errors).toEqual([]);
    expect(res.parts[0].kind).toBe('model_test');
    expect(res.parts[1].kind).toBe('bracket_test');
    expect(res.parts[2].kind).toBe('prompt_test');
    expect(res.parts[2].subtitle).toBe('The same sound, asked for in two ways.');

    const samplerParts = res.parts.filter((p) => p.kind === 'sampler');
    expect(samplerParts.map((p) => p.title)).toEqual([
      'Beds',
      'Life and small movement',
      'Creatures',
      'Feet and body',
      'Pry bar, torch and brush',
      'Things you pick up',
      'Doors, traps and mechanisms',
      'The escape',
      'Messages and set-backs',
    ]);
    const samplerTakes = samplerParts.flatMap((p) => p.takes);
    expect(samplerTakes).toHaveLength(62);
    const ids = new Set(samplerTakes.map((t) => t.cueId));
    for (const excluded of ['A04', 'F01', 'H26', 'P25', 'M33']) {
      expect(ids.has(excluded)).toBe(false);
    }
    const h18 = samplerTakes.find((t) => t.cueId === 'H18');
    expect(h18?.remade).toBe(true);
    expect(h18?.wavPath).toContain('stage1_H18.wav');
  });

  it('fails machine checks when a part is silent or audio is clipped', () => {
    const outDirSilent = join(workDir, 'out-silent');
    const silentWav = makeSilentWav(join(workDir, 'silent.wav'), { durationSeconds: 1.0 });

    const silentResult = packageSoundTest({
      manifest: {
        parts: [
          {
            kind: 'sampler',
            group: 'A',
            title: 'Beds',
            takes: [{ cueId: 'A04', name: 'Silent test', description: 'Silent wave', wavPath: silentWav }],
          },
        ],
      },
      outDir: outDirSilent,
      number: '04',
      creditsSpent: 0,
      cap: 3000,
      throwOnCheckFailure: false,
    });
    expect(silentResult.ok).toBe(false);
    expect(silentResult.failures.some((f) => f.includes('is silent'))).toBe(true);

    const outDirClipped = join(workDir, 'out-clipped');
    const clippedWav = makeClippedWav(join(workDir, 'clipped.wav'), { durationSeconds: 1.0 });

    const clippedResult = packageSoundTest({
      manifest: {
        parts: [
          {
            kind: 'sampler',
            group: 'A',
            title: 'Beds',
            takes: [{ cueId: 'A04', name: 'Clipped test', description: 'Full scale square', wavPath: clippedWav }],
          },
        ],
      },
      outDir: outDirClipped,
      number: '05',
      creditsSpent: 0,
      cap: 3000,
      reviewPeakDb: null,
      throwOnCheckFailure: false,
    });
    expect(clippedResult.ok).toBe(false);
    expect(clippedResult.failures.some((f) => f.includes('is clipped'))).toBe(true);
  });

  it('parses CLI arguments and runs end-to-end via CLI', async () => {
    const parsed = parseArgs([
      '--manifest',
      'm.json',
      '--out-dir',
      'out',
      '--number',
      '07',
      '--credits-spent',
      '1234',
      '--cap',
      '3000',
    ]);
    expect(parsed).toMatchObject({
      manifestPath: 'm.json',
      outDir: 'out',
      number: '07',
      creditsSpent: 1234,
      cap: 3000,
    });

    makeSineWav(join(workDir, 'cli.wav'), { durationSeconds: 1.0, freqHz: 440, amplitude: 0.25 });
    const manifestPath = join(workDir, 'cli-manifest.json');
    const outDir = join(workDir, 'cli-out');
    writeFileSync(
      manifestPath,
      JSON.stringify({
        parts: [
          {
            kind: 'model_test',
            title: 'Model Test',
            takes: [{ cueId: 'C07', name: 'Scorpion hiss', label: 'A', wavPath: 'cli.wav' }],
          },
        ],
      }),
      'utf8'
    );

    const { stdout } = await execFileAsync(
      'node',
      [
        'tools/sound-package.mjs',
        '--manifest',
        manifestPath,
        '--out-dir',
        outDir,
        '--number',
        '07',
        '--credits-spent',
        '288',
        '--cap',
        '3000',
      ],
      { encoding: 'utf8' }
    );
    const summary = JSON.parse(stdout);
    expect(summary.ok).toBe(true);
    expect(summary.number).toBe('07');
    expect(summary.videoCount).toBe(1);
    expect(existsSync(summary.compilationMp3Path)).toBe(true);
    expect(existsSync(summary.timeListPath)).toBe(true);
  });
});
