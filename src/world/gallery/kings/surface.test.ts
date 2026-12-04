// Unit tests for the kings-only surface calibration (src/world/gallery/kings/surface.ts).
import { describe, expect, it } from 'vitest';
import { GALLERY_LIGHTING_CONFIG } from '../lighting';
import * as THREE from 'three';
import {
  KING_NORMAL_SCALE,
  KING_NORMAL_SCALE_MULTIPLIER,
  KING_SATIN,
  KING_TUNE_DEFAULT,
  applyKingSatinGold,
  kingTuneForSlot,
} from './surface';
import { KING3_DRAMATIC_LEAN, KING3_RUBBLE, king3LeanOffVerticalDeg, king3RubbleBlocks } from './spec';
import { IN_WORK_KINGS, buildKing3Rubble } from './loader';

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

describe('src/world/gallery/kings/surface (burnished antique gold)', () => {
  it('keeps the shared numbers inside the range the gallery-8-r4 fault asks for', () => {
    expect(KING_SATIN.metalness).toBeGreaterThanOrEqual(0.82);
    expect(KING_SATIN.metalness).toBeLessThanOrEqual(0.88);
    expect(KING_SATIN.roughnessFloor).toBeGreaterThanOrEqual(0.24);
    expect(KING_SATIN.roughnessFloor).toBeLessThanOrEqual(0.28);
    expect(KING_SATIN.mirrorFill).toBeLessThanOrEqual(0.25);
    expect(KING_SATIN.kneeStart).toBeLessThan(KING_SATIN.kneeCeiling);
    expect(KING_SATIN.kneeCeiling).toBeLessThan(1);
  });

  it('balances the king beside the Bay 2 torch down and deepens the blue robe, by place in the hall', () => {
    expect(kingTuneForSlot('left_2').exposure).toBeLessThan(1);
    expect(kingTuneForSlot('right_3').enamelGain).toBeLessThan(KING_TUNE_DEFAULT.enamelGain);
    expect(kingTuneForSlot('right_3').enamelSaturation).toBeGreaterThan(KING_TUNE_DEFAULT.enamelSaturation);
    expect(kingTuneForSlot('right_3').enamelRoughnessCap).toBeLessThan(KING_TUNE_DEFAULT.enamelRoughnessCap);
    expect(kingTuneForSlot('left_1')).toBe(KING_TUNE_DEFAULT);
    expect(kingTuneForSlot(undefined)).toBe(KING_TUNE_DEFAULT);
  });

  it('chains onto the fire light patch, adds no emissive and no constant light', () => {
    const material = new THREE.MeshStandardMaterial();
    let prevCalled = 0;
    material.onBeforeCompile = () => {
      prevCalled += 1;
    };
    material.customProgramCacheKey = () => 'fire';
    applyKingSatinGold(material, kingTuneForSlot('left_2'));
    const shader = {
      uniforms: {},
      fragmentShader:
        '#include <roughnessmap_fragment>\n#include <metalnessmap_fragment>\n#include <lights_fragment_end>\n#include <opaque_fragment>',
    };
    (material.onBeforeCompile as unknown as (s: typeof shader, r: unknown) => void)(shader, null);
    expect(prevCalled).toBe(1);
    expect(material.customProgramCacheKey()).toContain('fire_king_gold_v3_0.44_');
    expect(shader.fragmentShader).toContain('metalnessFactor *= 0.860');
    expect(shader.fragmentShader).toContain('roughnessFactor = max( roughnessFactor, 0.260 )');
    expect(shader.fragmentShader).toContain('outgoingLight *= 0.440');
    // the mirror fill is scaled by the baked fire sheets; the knee and the balance scale light already there
    expect(shader.fragmentShader).toContain('galleryLight * uGalleryGain');
    expect(shader.fragmentShader.indexOf('kingMax')).toBeLessThan(shader.fragmentShader.indexOf('#include <opaque_fragment>'));
    expect(shader.fragmentShader).not.toContain('totalEmissiveRadiance +=');
    expect(material.emissive.getHex()).toBe(0);
  });
});

describe('src/world/gallery/kings/spec (King 3, round 4 lean)', () => {
  it('leans about 20 degrees off the vertical, inward and forward, and steps inward on its plinth', () => {
    expect(king3LeanOffVerticalDeg()).toBeGreaterThan(18);
    expect(king3LeanOffVerticalDeg()).toBeLessThan(23);
    expect(KING3_DRAMATIC_LEAN.inwardDeg).toBeGreaterThan(0);
    expect(KING3_DRAMATIC_LEAN.forwardDeg).toBeGreaterThan(0);
    expect(KING3_DRAMATIC_LEAN.offsetM[0]).toBeGreaterThan(0);
    // the soles stay over the plinth's top (plinth 1.6 m wide, centred 0.4 m inward of the king's slot)
    expect(KING3_DRAMATIC_LEAN.offsetM[0]).toBeLessThanOrEqual(0.8);
  });

  it('is the placement the loader gives King 3 at left 3', () => {
    const king3 = IN_WORK_KINGS.find((k) => k.slot === 'left_3')!;
    expect(king3.localOriginPlacement!.tiltZDeg).toBe(KING3_DRAMATIC_LEAN.forwardDeg);
    expect(king3.localOriginPlacement!.tiltXDeg).toBe(KING3_DRAMATIC_LEAN.inwardDeg);
    expect(king3.localOriginPlacement!.offsetM).toEqual(KING3_DRAMATIC_LEAN.offsetM);
  });

  it('lays a substantial, seeded cluster of broken stone at the leaning base, on the floor and the plinth top', () => {
    const a = king3RubbleBlocks();
    expect(a).toEqual(king3RubbleBlocks());
    expect(a.length).toBe(KING3_RUBBLE.floorCount + KING3_RUBBLE.wedges.length);
    expect(Math.max(...a.map((b) => Math.max(...b.halfSize)))).toBeGreaterThan(0.2);
    for (const b of a) {
      expect(b.position[1] - b.halfSize[1]).toBeGreaterThanOrEqual(KING3_RUBBLE.floorY - 0.05);
      // inside the hall's aisle side of the left plinths, clear of the walker's line down the middle
      expect(b.position[0]).toBeGreaterThan(-4.3);
      expect(b.position[0] + b.halfSize[0]).toBeLessThan(-1.2);
    }
    const mesh = buildKing3Rubble();
    expect(mesh.userData.blocks).toBe(a.length);
    expect(mesh.geometry.getAttribute('position').count).toBe(a.length * 36 * 3);
    // unlit facets shaded by code toward the pillar-3 fire point: never brighter than the stone colour
    const col = mesh.geometry.getAttribute('color');
    let top = 0;
    for (let i = 0; i < col.count; i++) top = Math.max(top, col.getX(i));
    expect(top).toBeLessThanOrEqual(1);
    expect(top).toBeGreaterThan(0.2);
    expect(mesh.userData.standin).toBe(false);
  });
});
