import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import {
  applyLowPass,
  loadMixConfig,
  measureIntegratedLufs,
  mixEventsOffline,
  writeWav,
} from './mix.mjs';

function makeSine(sampleRate, durationS, freqHz, amp = 0.5) {
  const n = Math.floor(sampleRate * durationS);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    out[i] = Math.sin((2 * Math.PI * freqHz * i) / sampleRate) * amp;
  }
  return out;
}

describe('Order 495ap Item 2: tools/mix.mjs deterministic offline mixer (npm run mix)', () => {
  it('mixes deterministically to mix.programLufs (-18 LUFS) and <= mix.truePeakMaxDb (-1 dBTP) with 0 clipped runs', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dte-mix-test-'));
    try {
      const sr = 48000;
      const toneEvent = makeSine(sr, 0.5, 440, 0.6);
      const toneBed = makeSine(sr, 1.0, 220, 0.6);
      writeWav(path.join(tmpDir, 'F04.1.wav'), sr, toneEvent, toneEvent);
      writeWav(path.join(tmpDir, 'A01.1.wav'), sr, toneBed, toneBed);

      const events = [
        { timeS: 0, cue: 'A01', kind: 'loop', gain: 1.0 },
        { timeS: 0.2, cue: 'F04', kind: 'shot', gain: 1.0 },
        { timeS: 0.4, cue: 'A12', kind: 'loop', silent: true },
        { timeS: 0.5, cue: 'U01', kind: 'shot' },
        { timeS: 0.6, cue: 'H25', kind: 'shot' },
      ];

      const resA = mixEventsOffline({ events, durationS: 1.0, sampleRate: sr, sfxDir: tmpDir });
      const resB = mixEventsOffline({ events, durationS: 1.0, sampleRate: sr, sfxDir: tmpDir });

      expect(resA.left).toEqual(resB.left);
      expect(resA.right).toEqual(resB.right);
      expect(resA.report.mixedCount).toBe(2);
      expect(resA.report.silentSkippedCount).toBe(3);
      expect(resA.report.clippedRuns).toBe(0);
      expect(resA.report.measuredLufs).toBeCloseTo(-18, 1);
      expect(resA.report.measuredTruePeakDb).toBeLessThanOrEqual(-1.0 + 0.05);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('applies 800 Hz shut-door low-pass muffle (passes 200 Hz, strongly attenuates 4 kHz)', () => {
    const sr = 48000;
    const low = makeSine(sr, 0.25, 200, 0.5);
    const high = makeSine(sr, 0.25, 4000, 0.5);
    const lowFilt = applyLowPass(low, sr, 800);
    const highFilt = applyLowPass(high, sr, 800);

    const lowDropDb = measureIntegratedLufs(lowFilt, lowFilt) - measureIntegratedLufs(low, low);
    const highDropDb = measureIntegratedLufs(highFilt, highFilt) - measureIntegratedLufs(high, high);
    expect(lowDropDb).toBeGreaterThan(-1.5);
    expect(highDropDb).toBeLessThan(-24);
  });

  it('ducks world sound mix.soundUnderMusicDb (12 dB) under music and runs cleanly via CLI', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dte-mix-cli-'));
    try {
      const sr = 48000;
      const worldTone = makeSine(sr, 1.0, 500, 0.5);
      const musicTone = makeSine(sr, 1.0, 300, 0.5);
      writeWav(path.join(tmpDir, 'F04.1.wav'), sr, worldTone, worldTone);
      const musicPath = path.join(tmpDir, 'music.wav');
      writeWav(musicPath, sr, musicTone, musicTone);

      const eventsPath = path.join(tmpDir, 'events.json');
      const outWav = path.join(tmpDir, 'out.wav');
      fs.writeFileSync(
        eventsPath,
        JSON.stringify({
          durationS: 1.0,
          events: [{ timeS: 0, cue: 'F04', kind: 'shot', gain: 1.0, muffled: true }],
        }),
      );

      const stdout = execFileSync(
        process.execPath,
        [path.resolve('tools/mix.mjs'), '--events', eventsPath, '--sfx-dir', tmpDir, '--music', musicPath, '--out', outWav],
        { encoding: 'utf8' },
      );
      const report = JSON.parse(stdout);
      const cfg = loadMixConfig();
      expect(report.soundUnderMusicDb).toBe(cfg.soundUnderMusicDb);
      expect(report.shutDoorHz).toBe(800);
      expect(report.clippedRuns).toBe(0);
      expect(report.measuredTruePeakDb).toBeLessThanOrEqual(-1.0 + 0.05);
      expect(fs.existsSync(outWav)).toBe(true);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
