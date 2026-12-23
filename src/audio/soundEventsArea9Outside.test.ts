import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { WalkSimulation } from '../walk/simulation';
import { SoundEventRouter, footstepCueForState } from './soundEvents';

describe('494so: area 9 outside exit treated like area 1', () => {
  it('keeps escape beds while underground in area 9, then stops A06/A18/A19/A20/A21 and starts A22 once outside (z >= 0)', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const router = new SoundEventRouter({ onlyPackCues: false });

    const escapeRamp = structuredClone(sim.snapshot());
    escapeRamp.areaId = '9';
    escapeRamp.walker.z = -12;
    escapeRamp.mechanisms.escapeActive = true;
    const rampRes = router.step(null, escapeRamp);
    const rampCues = new Set(rampRes.loops.map((l) => l.cue));
    expect(rampCues.has('A06')).toBe(true);
    expect(rampCues.has('A18')).toBe(true);
    expect(rampCues.has('A19')).toBe(true);
    expect(rampCues.has('A20')).toBe(true);
    expect(rampCues.has('A21')).toBe(true);
    expect(rampCues.has('A22')).toBe(false);
    expect(footstepCueForState(escapeRamp)).toBe('F10');

    const outside = structuredClone(escapeRamp);
    outside.areaId = '9';
    outside.walker.z = 5;
    outside.tick = escapeRamp.tick + 1;
    outside.elapsedSeconds = escapeRamp.elapsedSeconds + 1 / 60;
    const outsideRes = router.step(escapeRamp, outside);
    const outsideCues = new Set(outsideRes.loops.map((l) => l.cue));

    expect(outsideCues.has('A06')).toBe(false);
    expect(outsideCues.has('A18')).toBe(false);
    expect(outsideCues.has('A19')).toBe(false);
    expect(outsideCues.has('A20')).toBe(false);
    expect(outsideCues.has('A21')).toBe(false);
    expect(outsideCues.has('A22')).toBe(true);
    expect(footstepCueForState(outside)).toBe('F01');
  });
});
