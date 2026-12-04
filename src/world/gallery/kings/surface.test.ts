// Unit tests for the kings-only surface calibration (src/world/gallery/kings/surface.ts).
import { describe, expect, it } from 'vitest';
import { GALLERY_LIGHTING_CONFIG } from '../lighting';
import * as THREE from 'three';
import { KING_NORMAL_SCALE, KING_NORMAL_SCALE_MULTIPLIER, KING_SATIN, applyKingSatinGold } from './surface';

describe('src/world/gallery/kings/surface (kings-only relief scale)', () => {
  it('multiplies the shared gold relief scale and leaves the shared number alone', () => {
    expect(KING_NORMAL_SCALE).toBeCloseTo(
      GALLERY_LIGHTING_CONFIG.goldNormalScale * KING_NORMAL_SCALE_MULTIPLIER,
      6,
    );
  });

  it('gives the kings crisper relief than the smooth pillar gold, without overshoot', () => {
    expect(KING_NORMAL_SCALE).toBeGreaterThan(GALLERY_LIGHTING_CONFIG.goldNormalScale);
    expect(KING_NORMAL_SCALE).toBeLessThanOrEqual(1.25);
  });
});

describe('src/world/gallery/kings/surface (satin antique gold)', () => {
  it('keeps the satin numbers inside the range the gallery-8 fault asks for', () => {
    expect(KING_SATIN.roughnessFloor).toBeGreaterThanOrEqual(0.3);
    expect(KING_SATIN.roughnessFloor).toBeLessThanOrEqual(0.4);
    expect(KING_SATIN.metalness).toBeGreaterThan(0.5);
    expect(KING_SATIN.metalness).toBeLessThan(1);
    expect(KING_SATIN.kneeCeiling).toBeLessThan(1);
    expect(KING_SATIN.kneeStart).toBeLessThan(KING_SATIN.kneeCeiling);
  });

  it('chains onto the fire light patch, adds no emissive and no constant light', () => {
    const material = new THREE.MeshStandardMaterial();
    let prevCalled = 0;
    material.onBeforeCompile = () => {
      prevCalled += 1;
    };
    material.customProgramCacheKey = () => 'fire';
    applyKingSatinGold(material);
    const shader = {
      uniforms: {},
      fragmentShader:
        '#include <roughnessmap_fragment>\n#include <metalnessmap_fragment>\n#include <lights_fragment_end>\n#include <opaque_fragment>',
    };
    (material.onBeforeCompile as unknown as (s: typeof shader, r: unknown) => void)(shader, null);
    expect(prevCalled).toBe(1);
    expect(material.customProgramCacheKey()).toBe('fire_king_satin_v2');
    expect(shader.fragmentShader).toContain('metalnessFactor *= 0.680');
    expect(shader.fragmentShader).toContain('roughnessFactor = max( roughnessFactor, 0.360 )');
    // the mirror fill and the knee are scaled by the baked fire sheets or by the light already there
    expect(shader.fragmentShader).toContain('galleryLight * uGalleryGain');
    expect(shader.fragmentShader.indexOf('kingMax')).toBeLessThan(shader.fragmentShader.indexOf('#include <opaque_fragment>'));
    expect(shader.fragmentShader).not.toContain('totalEmissiveRadiance +=');
    expect(material.emissive.getHex()).toBe(0);
  });
});
