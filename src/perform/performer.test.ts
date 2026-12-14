import { describe, it, expect } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import {
  buildCampMotionClip,
  buildHumanMotionClip,
  buildWholeTakeFallback,
  buildWholeTakeFirstPass,
  MIN_PLAY_SECONDS,
  runWholeTakeWithFallback,
} from './performer';
import { WalkSimulation, WALK_STATE_TABLE } from '../walk/simulation';

describe('human-motion performer (Phase 2, step 6)', () => {
  it('generates camp_motion_clip (~12-18 s), takes torch/prybar/disc, and passes all motion checks', () => {
    const clip = buildCampMotionClip(showcaseConfig.seed);

    expect(clip.durationSeconds).toBeGreaterThanOrEqual(12);
    expect(clip.durationSeconds).toBeLessThanOrEqual(18);
    expect(clip.frames.length).toBe(clip.totalTicks);

    // WalkSimulation executed camp pickup sequence cleanly
    expect(clip.walkSummary.endStateId).toBe('camp_tools_taken');
    expect(clip.walkSummary.setBacks.length).toBe(0);

    // All human-motion machine checks pass
    expect(clip.checks.headLeadsBodyPassed).toBe(true);
    expect(clip.checks.smoothRatesPassed).toBe(true);
    expect(clip.checks.clearancePassed).toBe(true);
    expect(clip.checks.noFrozenPausesPassed).toBe(true);
    expect(clip.checks.handsAsymmetricPassed).toBe(true);
    expect(clip.checks.passed).toBe(true);
  });

  it('produces bit-identical camp_motion_clip frames for the same seed', () => {
    const a = buildCampMotionClip(showcaseConfig.seed);
    const b = buildCampMotionClip(showcaseConfig.seed);

    expect(a.frames.length).toBe(b.frames.length);
    for (let i = 0; i < a.frames.length; i++) {
      const fa = a.frames[i];
      const fb = b.frames[i];
      expect(Object.is(fa.bodyYawRad, fb.bodyYawRad)).toBe(true);
      expect(Object.is(fa.headYawRad, fb.headYawRad)).toBe(true);
      expect(Object.is(fa.headPitchRad, fb.headPitchRad)).toBe(true);
      expect(Object.is(fa.speedMps, fb.speedMps)).toBe(true);
      for (let k = 0; k < 3; k++) {
        expect(Object.is(fa.position[k], fb.position[k])).toBe(true);
        expect(Object.is(fa.eyePosition[k], fb.eyePosition[k])).toBe(true);
        expect(Object.is(fa.leftHandWorld[k], fb.leftHandWorld[k])).toBe(true);
        expect(Object.is(fa.rightHandWorld[k], fb.rightHandWorld[k])).toBe(true);
      }
    }
  });

  it('runs whole_take through WalkSimulation across Areas 1..9 (including 4a), applies named fallback when short of 600 s, and never slows walkSpeedMps', () => {
    const firstCmds = buildWholeTakeFirstPass();
    const fallbackCmds = buildWholeTakeFallback();

    // Neither pass ever slows walkSpeedMps
    for (const cmd of [...firstCmds, ...fallbackCmds]) {
      if (cmd.kind === 'move_to') {
        expect(cmd.speedScale === undefined || cmd.speedScale === 1).toBe(true);
      }
    }

    const report = runWholeTakeWithFallback(showcaseConfig.seed);
    const expectedAreas = ['1', '2', '3', '4', '4a', '5', '6', '7', '8', '9'];

    // First pass finishes the whole route cleanly
    expect(report.firstPass.summary.finished).toBe(true);
    expect(report.firstPass.summary.endStateId).toBe(WALK_STATE_TABLE.endStateId);
    expect(report.firstPass.summary.setBacks.length).toBe(0);
    for (const areaId of expectedAreas) {
      expect(report.firstPass.summary.visitedAreas).toContain(areaId);
    }

    // Because first pass runs short of 600 s (matching walk.measuredNote), named fallback is applied
    expect(report.firstPass.summary.durationSeconds).toBeLessThan(MIN_PLAY_SECONDS);
    expect(report.fallbackApplied).toBe(true);
    expect(report.fallback).not.toBeNull();

    // Fallback finishes the whole route cleanly and meets walk.minPlayMinutes (>= 600 s)
    expect(report.fallback!.summary.finished).toBe(true);
    expect(report.fallback!.summary.endStateId).toBe(WALK_STATE_TABLE.endStateId);
    expect(report.fallback!.summary.setBacks.length).toBe(0);
    expect(report.fallback!.summary.durationSeconds).toBeGreaterThanOrEqual(MIN_PLAY_SECONDS);
    expect(report.fallback!.meetsMinPlay).toBe(true);
    for (const areaId of expectedAreas) {
      expect(report.fallback!.summary.visitedAreas).toContain(areaId);
    }

    // Verify fallback lights all 16 gallery wall torches (the 8 planned + 8 off-path)
    const sim = new WalkSimulation(showcaseConfig.seed);
    sim.runScript(fallbackCmds);
    expect(sim.state.mechanisms.galleryTorchesLit.filter(Boolean).length).toBe(16);

    // Determinism check
    const report2 = runWholeTakeWithFallback(showcaseConfig.seed);
    expect(report2.firstPass.summary.totalTicks).toBe(report.firstPass.summary.totalTicks);
    expect(report2.fallback!.summary.totalTicks).toBe(report.fallback!.summary.totalTicks);
  });

  it('builds the 8 s Review Stop 1 human-motion clip driven through WalkSimulation and passing all motion checks', () => {
    const clip = buildHumanMotionClip(showcaseConfig.seed, showcaseConfig.quality.clipSeconds);
    expect(clip.durationSeconds).toBe(showcaseConfig.quality.clipSeconds);
    expect(clip.totalTicks).toBe(Math.round(showcaseConfig.quality.clipSeconds * showcaseConfig.clock.tickHz));
    expect(clip.startPos[2]).toBeLessThanOrEqual(-70.2);
    expect(clip.startPos[2]).toBeGreaterThan(-94.85);
    expect(clip.frames.every((f) => f.position[2] > -94.85)).toBe(true);
    expect(clip.walkCommands.some((c) => c.kind === 'move_to')).toBe(true);
    expect(clip.walkCommands.some((c) => c.kind === 'action' && c.action === 'take_torch_holder')).toBe(true);
    expect(clip.walkSummary.setBacks.length).toBe(0);
    expect(clip.checks.passed).toBe(true);
  });
});
