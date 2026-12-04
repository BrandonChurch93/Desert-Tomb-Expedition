import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  HANDS_UNDER_BASKET_SHARE,
  NEAR_LIGHT_KNEE_CEILING,
  applyNearLightKnee,
  nearLightKneeScale,
  setCarriedFlameBurning,
} from './nearLightKnee';

describe('near-light knee for hands and held tools', () => {
  it('never lets a channel reach the ceiling, however strong the light', () => {
    for (const m of [0.05, 0.5, 1, 4, 47, 1000]) {
      const out = m * nearLightKneeScale(m);
      expect(out).toBeLessThan(NEAR_LIGHT_KNEE_CEILING);
    }
    expect(NEAR_LIGHT_KNEE_CEILING).toBeLessThan(1);
  });

  it('rises smoothly: brighter in is always brighter out', () => {
    let prev = -1;
    for (let m = 0; m <= 60; m += 0.25) {
      const out = m * nearLightKneeScale(m);
      expect(out).toBeGreaterThan(prev);
      prev = out;
    }
  });

  it('leaves dim light close to what it was', () => {
    expect(nearLightKneeScale(0.02)).toBeGreaterThan(0.96);
    expect(nearLightKneeScale(0)).toBe(1);
  });

  it('patches the fragment shader once, before the opaque output, and adds no emissive', () => {
    const material = new THREE.MeshStandardMaterial();
    applyNearLightKnee(material);
    const shader = {
      uniforms: {} as Record<string, { value: unknown }>,
      fragmentShader: 'void main() {\n#include <opaque_fragment>\n}',
    };
    (material.onBeforeCompile as unknown as (s: typeof shader) => void)(shader);
    expect(shader.uniforms.uNearLightKnee.value).toBe(NEAR_LIGHT_KNEE_CEILING);
    expect(shader.uniforms.uNearLightShare.value).toBe(1);
    expect(shader.fragmentShader.indexOf('uNearLightShare;')).toBeGreaterThan(-1);
    expect(shader.fragmentShader.match(/uNearLightKnee;/g)?.length).toBe(1);
    expect(shader.fragmentShader.indexOf('kneeMax')).toBeLessThan(shader.fragmentShader.indexOf('#include <opaque_fragment>'));
    expect(material.emissive.getHex()).toBe(0);
    expect(material.customProgramCacheKey()).toBe('near_light_knee_v1');
  });

  it('takes the share only while the carried flame burns', () => {
    const material = new THREE.MeshStandardMaterial();
    applyNearLightKnee(material, NEAR_LIGHT_KNEE_CEILING, HANDS_UNDER_BASKET_SHARE);
    const shader = { uniforms: {} as Record<string, { value: unknown }>, fragmentShader: 'void main() {\n#include <opaque_fragment>\n}' };
    (material.onBeforeCompile as unknown as (s: typeof shader) => void)(shader);
    expect(shader.uniforms.uNearLightShare.value).toBe(1);
    setCarriedFlameBurning(true);
    expect(shader.uniforms.uNearLightShare.value).toBe(HANDS_UNDER_BASKET_SHARE);
    setCarriedFlameBurning(false);
    expect(shader.uniforms.uNearLightShare.value).toBe(1);
  });
});
