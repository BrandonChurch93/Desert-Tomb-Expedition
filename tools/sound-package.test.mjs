import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { encodeWav16Buffer, probeAudioFile } from './lib/sound-checks.mjs';
import {
  buildCompilationMp3Filename,
  buildPartVideoFilename,
  buildTimeListFilename,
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
  for (let i = 0; i < frames; i++) {
    state = (1664525 * state + 1013904223) >>> 0;
    const unit = (state / 0xffffffff) * 2 - 1;
    ch[i] = unit * amplitude;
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

  it('generates 1280x720 AAC 48kHz part videos, 320kbps 48kHz compilation MP3, and exact Time List', () => {
    const outDir = join(workDir, 'out');
    const manifestPath = join(workDir, 'manifest.json');

    const wA07a = makeSineWav(join(workDir, 'a07_a.wav'), { durationSeconds: 1.5, freqHz: 330, amplitude: 0.25 });
    const wA07b = makeNoiseWav(join(workDir, 'a07_b.wav'), { durationSeconds: 1.5, amplitude: 0.2, seed: 7 });
    const wBrk1 = makeSineWav(join(workDir, 'brk_1.wav'), { durationSeconds: 1.0, freqHz: 520, amplitude: 0.22 });
    const wBrk2 = makeNoiseWav(join(workDir, 'brk_2.wav'), { durationSeconds: 1.0, amplitude: 0.22, seed: 13 });
    const wA04 = makeNoiseWav(join(workDir, 'a04.wav'), { durationSeconds: 2.0, amplitude: 0.18, seed: 99 });
    const wP01 = makeSineWav(join(workDir, 'p01.wav'), { durationSeconds: 1.0, freqHz: 660, amplitude: 0.28 });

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
            { cueId: 'A07', name: 'Torch flame', label: 'Speech model with bracket tags', wavPath: wBrk1 },
            { cueId: 'A07', name: 'Torch flame', label: 'Sound-effects model', wavPath: wBrk2 },
          ],
        },
        {
          kind: 'sampler',
          group: 'A',
          groupName: 'A - Beds',
          title: 'Group A - Beds',
          takes: [
            { cueId: 'A04', name: 'Blowing sand', label: 'Fine sand hissing across rock.', wavPath: wA04, remade: true },
          ],
        },
        {
          kind: 'sampler',
          group: 'P',
          groupName: 'P - Things you pick up',
          title: 'Group P - Things you pick up',
          takes: [
            { cueId: 'P01', name: 'Map unroll', label: 'Dry parchment unrolling.', wavPath: wP01 },
          ],
        },
      ],
    };

    writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');

    const result = packageSoundTest({
      manifestPath,
      outDir,
      number: '01',
      creditsSpent: 1979,
      cap: 3000,
    });

    expect(result.ok).toBe(true);
    expect(result.failures).toEqual([]);
    expect(result.videos).toHaveLength(4);

    // Verify each part video is 1280x720 with AAC 48 kHz audio
    for (const v of result.videos) {
      expect(existsSync(v.videoPath)).toBe(true);
      expect(v.probe.width).toBe(1280);
      expect(v.probe.height).toBe(720);
      expect(v.probe.audioCodec).toBe('aac');
      expect(v.probe.sampleRate).toBe(48000);
    }

    // Expected durations:
    // Part 0 (model_test): 1.5 + 1.0 + 1.5 = 4.0s -> starts 0.0s (00:00)
    // silence: 2.0s
    // Part 1 (bracket_test): 1.0 + 1.0 + 1.0 = 3.0s -> starts 6.0s (00:06)
    // silence: 2.0s
    // Part 2 (sampler A): 2.0s -> starts 11.0s (00:11)
    // silence: 2.0s
    // Part 3 (sampler P): 1.0s -> starts 15.0s (00:15)
    // Total = 4.0 + 2.0 + 3.0 + 2.0 + 2.0 + 2.0 + 1.0 = 16.0s
    expect(result.timeline.totalDurationSeconds).toBeCloseTo(16.0, 3);
    expect(existsSync(result.compilationMp3Path)).toBe(true);
    expect(result.compilationMp3Path).toContain(
      'Desert Tomb Expedition - Sound Test Compilation 01 - 48kHz.mp3'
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

    // Verify NOT re-levelled: max source amplitude was 0.28 (~ -11.06 dBFS; allow MP3 MDCT overshoot)
    expect(result.checks.audio.peakDb).toBeGreaterThan(-12.5);
    expect(result.checks.audio.peakDb).toBeLessThan(-8.0);

    // Machine checks: duration within 0.1s, no clipping, no silent part, inter-part silences verified
    expect(result.checks.audio.durationOk).toBe(true);
    expect(Math.abs(result.checks.audio.measuredDurationSeconds - 16.0)).toBeLessThanOrEqual(0.1);
    expect(result.checks.audio.noClippingOk).toBe(true);
    expect(result.checks.audio.peakDb).toBeLessThan(0.0);
    expect(result.checks.audio.partChecks).toHaveLength(4);
    for (const pc of result.checks.audio.partChecks) {
      expect(pc.notSilentOk).toBe(true);
      expect(pc.startSoundingOk).toBe(true);
      expect(pc.precedingSilenceOk).toBe(true);
      expect(pc.timeListStartOk).toBe(true);
    }

    // Time List checks
    expect(existsSync(result.timeListPath)).toBe(true);
    const timeList = readFileSync(result.timeListPath, 'utf8');
    expect(timeList).toContain('Total length: 00:16 (16.00 s)');
    expect(timeList).toContain('Credits spent: 1979 of 3000 credits');
    expect(timeList).toContain('- 00:00 | A07 | Torch flame | A');
    expect(timeList).toContain('- 00:03 | A07 | Torch flame | B');
    expect(timeList).toContain('- 00:06 | A07 | Torch flame | Speech model with bracket tags');
    expect(timeList).toContain('- 00:08 | A07 | Torch flame | Sound-effects model');
    expect(timeList).toContain('- 00:11 | A04 | Blowing sand | Fine sand hissing across rock. [remade]');
    expect(timeList).toContain('- 00:15 | P01 | Map unroll | Dry parchment unrolling.');

    // Absence of model names in model test section
    const modelSection = timeList.split('## Bracket Test')[0];
    expect(modelSection).not.toMatch(/eleven_text_to_sound/i);
    expect(modelSection).not.toMatch(/eleven_v\d/i);
    expect(modelSection).not.toMatch(/\bv[234]\b/i);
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
            omittedReason: 'Account refused eleven_v4',
            takes: [],
          },
          {
            kind: 'sampler',
            group: 'L',
            groupName: 'L - Life',
            title: 'Group L - Life',
            takes: [
              { cueId: 'L01', name: 'Loose pebble', label: 'Small stone tumbling down rock.', wavPath: wS },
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
    // Only 2 videos generated (model_test + sampler L), not bracket_test
    expect(result.videos).toHaveLength(2);
    // Duration = (1.0 + 1.0 + 1.0) + 2.0 + 1.5 = 6.5s (only one 2.0s inter-part silence)
    expect(result.timeline.totalDurationSeconds).toBeCloseTo(6.5, 3);
    expect(Math.abs(result.checks.audio.measuredDurationSeconds - 6.5)).toBeLessThanOrEqual(0.1);

    const timeList = readFileSync(result.timeListPath, 'utf8');
    expect(timeList).toContain('## Bracket Test\n\nOmitted (Account refused eleven_v4).');
    expect(timeList).toContain('## Group L - Life (starts at 00:05)');
    expect(timeList).toContain('- 00:05 | L01 | Loose pebble | Small stone tumbling down rock.');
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
            title: 'Group A - Silent',
            takes: [{ cueId: 'A04', name: 'Silent test', label: 'Silent wave', wavPath: silentWav }],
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
            title: 'Group A - Clipped',
            takes: [{ cueId: 'A04', name: 'Clipped test', label: 'Full scale square', wavPath: clippedWav }],
          },
        ],
      },
      outDir: outDirClipped,
      number: '05',
      creditsSpent: 0,
      cap: 3000,
      throwOnCheckFailure: false,
    });
    expect(clippedResult.ok).toBe(false);
    expect(clippedResult.failures.some((f) => f.includes('is clipped'))).toBe(true);
  });

  it('parses CLI arguments and runs end-to-end via CLI', () => {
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

    const stdout = execFileSync(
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
