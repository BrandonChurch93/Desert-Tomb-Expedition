import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import lookConfig from '../../config/look.json';
import showcaseConfig from '../../config/showcase.json';
import { floorHeightAt } from '../scenes/colliders';
import {
  CARRIED_TORCH_BASE_INTENSITY,
  CARRIED_TORCH_CAMERA_OFFSET,
  CARRIED_TORCH_COLOR,
  CARRIED_TORCH_DECAY,
  CARRIED_TORCH_DISTANCE,
  LOOK_TORCH_TO_ENGINE_INTENSITY_SCALE,
  WALKER_EYE_HEIGHT_M,
  computeStandInTorchPosition,
  evaluateCarriedTorchIntensity,
  resolveLookTorchConfig,
} from './carriedTorchByPlace';

describe('Task 62 carriedTorchByPlace', () => {
  it('reads carried torch strength (16 cd), rangeM (11.5 m), decay (2.0), and color from config/look.json', () => {
    expect(LOOK_TORCH_TO_ENGINE_INTENSITY_SCALE).toBe(1.0);
    expect(lookConfig.lightGroups.torch.strength).toBe(16.0);
    expect(lookConfig.lightGroups.torch.rangeM).toBe(11.5);
    expect(lookConfig.lightGroups.torch.decay).toBe(2.0);
    expect(lookConfig.lightGroups.torch.color).toMatch(/^#[0-9a-fA-F]{6}$/);
    expect(CARRIED_TORCH_BASE_INTENSITY).toBe(16.0);
    expect(CARRIED_TORCH_DISTANCE).toBe(11.5);
    expect(CARRIED_TORCH_DECAY).toBe(2.0);
    expect(CARRIED_TORCH_COLOR).toBe(Number.parseInt(lookConfig.lightGroups.torch.color.slice(1), 16));
    expect(WALKER_EYE_HEIGHT_M).toBe(showcaseConfig.walk.eyeHeightM);
  });

  it('falls back and logs once per missing or invalid field in resolveLookTorchConfig', () => {
    const warned = new Set<string>();
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const a = resolveLookTorchConfig({}, warned);
      expect(a).toEqual({ strength: 6.5, rangeM: 6.5, decay: 2.0, color: '#ff9838' });
      expect(warnSpy).toHaveBeenCalledTimes(4);
      const b = resolveLookTorchConfig({}, warned);
      expect(b).toEqual(a);
      expect(warnSpy).toHaveBeenCalledTimes(4);
    } finally {
      warnSpy.mockRestore();
    }
  });

  it('evaluates deterministic flicker around 16 cd', () => {
    const a = evaluateCarriedTorchIntensity(2.0);
    const b = evaluateCarriedTorchIntensity(2.0);
    expect(a).toBe(b);
    expect(a).toBeGreaterThan(16.0 * (1 - 0.13));
    expect(a).toBeLessThan(16.0 * (1 + 0.13));
  });

  it('computes stand-in torch y from floorHeightAt + walk.eyeHeightM + hand offset regardless of camera y', () => {
    const camA = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 100);
    camA.position.set(0, -1.85, -75);
    camA.lookAt(0, -1.85, -85);
    const camB = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 100);
    camB.position.set(0, -0.5, -75);
    camB.lookAt(0, -0.5, -85);

    const posA = computeStandInTorchPosition(camA);
    const posB = computeStandInTorchPosition(camB);
    expect(posA.y).toBeCloseTo(posB.y, 5);
    expect(posA.y).toBeCloseTo(
      floorHeightAt(posA.x, posA.z) + WALKER_EYE_HEIGHT_M + CARRIED_TORCH_CAMERA_OFFSET[1],
      5,
    );
  });
});
