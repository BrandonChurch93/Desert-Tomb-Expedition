// Burial R18: comparative test of unchanged film-only reveal timing (0.00 s) vs narrow
// post-lift gaze hold candidates (0.45 s, 0.50 s) inside the existing 1.00 s wait.
// Preserves R17 untouched; zero playable-branch edits, zero renders.

import { describe, expect, it } from 'vitest';
import {
  evaluateFilmGazeHoldCandidate,
  verifyDesktopAndXrIsolation,
} from '../src/world/burial/filmGazeHoldComparison';

describe('Burial R18: film-only post-lift gaze hold comparison (0.00 s vs 0.45 s vs 0.50 s)', () => {
  it('compares unchanged timing against 0.45 s and 0.50 s post-lift holds on the recorded camera', () => {
    const base = evaluateFilmGazeHoldCandidate(0.0);
    const hold45 = evaluateFilmGazeHoldCandidate(0.45);
    const hold50 = evaluateFilmGazeHoldCandidate(0.5);

    console.log('R18_HOLD_COMPARISON', JSON.stringify({ base, hold45, hold50 }));

    // Torso stands still throughout the existing 1.00 s post-lift wait in all cases
    expect(base.waitDurationS).toBeCloseTo(1.0, 2);
    expect(base.torsoDisplacementDuringWaitM).toBe(0);
    expect(hold45.torsoDisplacementDuringWaitM).toBe(0);
    expect(hold50.torsoDisplacementDuringWaitM).toBe(0);

    // Narrow holds strictly extend unobstructed visibility and full-view duration without snapping
    expect(hold45.visibleDurationS).toBeGreaterThan(base.visibleDurationS + 0.4);
    expect(hold50.visibleDurationS).toBeGreaterThan(hold45.visibleDurationS);
    expect(hold45.fullViewDurationS).toBeGreaterThan(base.fullViewDurationS + 0.4);
    expect(hold45.maxYawStepDegPerTick).toBeLessThanOrEqual(95 / 60 + 0.05);
    expect(hold50.maxYawStepDegPerTick).toBeLessThanOrEqual(95 / 60 + 0.05);

    // Peak unobstructed extent matches the recorded lift camera in all cases
    expect(hold45.peakUnobstructedCount).toBe(base.peakUnobstructedCount);
    expect(hold50.peakUnobstructedCount).toBe(base.peakUnobstructedCount);
  });

  it('confirms zero effect on ordinary desktop live mode and XR session paths in src/core/engine.ts', () => {
    const iso = verifyDesktopAndXrIsolation();
    expect(iso.ok).toBe(true);
    expect(iso.liveCallsBurialGaze).toBe(false);
    expect(iso.xrSessionCallsBurialGaze).toBe(false);
    expect(iso.autopilotCallsBurialGaze).toBe(true);
  });
});
