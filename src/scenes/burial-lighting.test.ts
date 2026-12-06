import { describe, expect, it } from 'vitest';
import {
  PERFORMER_HELD_TORCH_DISTANCE_M,
  PERFORMER_HELD_TORCH_INTENSITY_SCALE,
} from '../core/engine';
import { BURIAL_FIRE_LIGHTS, BURIAL_SARCOPHAGUS } from '../world/burial/spec';

describe('Burial R5 Cause 1 — near-field carried torch pre-ignition pool', () => {
  it('keeps the carried torch pool short enough that sarcophagus and far wall remain dark before ignition', () => {
    const leftTroughFrontZ = -105.6;
    const sarcophagusFrontZ = BURIAL_SARCOPHAGUS.boxCentre[2] + BURIAL_SARCOPHAGUS.boxSize[2] / 2;
    const distToSarcophagus = Math.abs(leftTroughFrontZ - sarcophagusFrontZ);
    expect(PERFORMER_HELD_TORCH_DISTANCE_M).toBeGreaterThan(2.0);
    expect(PERFORMER_HELD_TORCH_DISTANCE_M).toBeLessThan(distToSarcophagus);
    expect(PERFORMER_HELD_TORCH_INTENSITY_SCALE).toBeGreaterThan(0.05);
    expect(PERFORMER_HELD_TORCH_INTENSITY_SCALE).toBeLessThan(0.35);
  });

  it('preserves all four burial fire light positions unchanged', () => {
    expect(BURIAL_FIRE_LIGHTS.map((l) => l.pos)).toEqual([
      [-1.55, -2.78, -112.0],
      [1.55, -2.78, -112.0],
      [-0.812, -2.86, -106.5],
      [0.812, -2.86, -106.5],
    ]);
  });
});
