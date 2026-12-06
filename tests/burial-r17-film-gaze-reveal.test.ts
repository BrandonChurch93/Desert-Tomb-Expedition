// Burial R17: focused geometry check of the existing recorded film/autopilot gaze
// through burial lid slide, mask lift, and escape recovery. Zero renders, preserves R16.

import { describe, expect, it } from 'vitest';
import { sampleRecordedFilmGazeReveal } from '../src/world/burial/filmGazeRevealCheck';

describe('Burial R17: existing recorded film/autopilot gaze reveal geometry check', () => {
  it('samples the real applyAutopilotBurialGaze trajectory through mask lift and measures exact visibility', () => {
    const report = sampleRecordedFilmGazeReveal();

    console.log('R17_FILM_GAZE_REPORT', JSON.stringify(report));

    expect(report.liftTick).toBeGreaterThan(0);
    expect(report.totalWrapSamples).toBeGreaterThan(20);
    // Naturally derived torch state preserved: torch is not carried in hand at mask lift
    expect(report.torchStateAtLift.burialOilLit).toBe(true);
    expect(report.torchStateAtLift.torchLit).toBe(true);
    expect(report.torchStateAtLift.carriedTorchActive).toBe(false);
    // Report must deterministically classify whether the reveal appears and why it exits
    expect(typeof report.visiblePostLift).toBe('boolean');
    expect(report.postLiftExitReason.length).toBeGreaterThan(0);
  });
});
