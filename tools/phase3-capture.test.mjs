// Unit tests for tools/phase3-capture.mjs (Point 4 capture fixes).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, readConfig } from './lib/checks.mjs';
import {
  computePerformerStepTicks,
  readCaptureSettings,
  readPngDimensions,
} from './phase3-capture.mjs';

const showcase = readConfig(ROOT);

describe('tools/phase3-capture.mjs (Point 4 fixes)', () => {
  it('reads exact pixel dimensions from approved reference PNG headers on disk (LOOK and S08 = 2720x1530)', () => {
    const lookPath = join(ROOT, showcase.keys.LOOK.file);
    const s08Path = join(ROOT, showcase.keys.S08.file);
    expect(readPngDimensions(lookPath)).toEqual({ width: 2720, height: 1530 });
    expect(readPngDimensions(s08Path)).toEqual({ width: 2720, height: 1530 });
  });

  it('rejects missing or non-PNG files in readPngDimensions()', () => {
    expect(() => readPngDimensions(join(ROOT, 'does-not-exist.png'))).toThrow();
    expect(() => readPngDimensions(join(ROOT, 'config/showcase.json'))).toThrow(/Not a valid PNG/);
  });

  it('reads clip duration and fps from config/showcase.json (quality.clipSeconds = 8 s)', () => {
    const settings = readCaptureSettings(showcase);
    expect(settings.clipSeconds).toBe(showcase.quality.clipSeconds);
    expect(settings.clipSeconds).toBe(8);
    expect(settings.fps).toBe(showcase.film.fps);
    expect(settings.clipFrames).toBe(Math.round(showcase.quality.clipSeconds * showcase.film.fps));
  });

  it('steps performer fixed-clock ticks cleanly across all clip frames (8 s @ 60 Hz)', () => {
    const { clipFrames, fps, tickHz } = readCaptureSettings(showcase);
    let totalTicks = 0;
    for (let i = 0; i < clipFrames; i++) {
      totalTicks += computePerformerStepTicks(i, fps, tickHz);
    }
    expect(totalTicks).toBe(Math.round(((clipFrames - 1) * tickHz) / fps));
    expect(totalTicks).toBeGreaterThanOrEqual(477);
    expect(totalTicks).toBeLessThanOrEqual(480);
  });

  it('uses performer/walk simulation instead of a synthetic camera formula for Human Motion Test 01', () => {
    const src = readFileSync(join(ROOT, 'tools/phase3-capture.mjs'), 'utf8');
    expect(src).not.toMatch(/CLIP_SECONDS\s*=\s*4/);
    expect(src).not.toMatch(/headBob|headSway|strideHz/);
    expect(src).toContain("startPerformerClip', 'human-motion'");
    expect(src).toContain("stepPerformerClip'");
  });
});
