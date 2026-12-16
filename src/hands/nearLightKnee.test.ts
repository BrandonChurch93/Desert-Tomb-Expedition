import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  HANDS_UNDER_BASKET_SHARE,
  NEAR_LIGHT_KNEE_CEILING,
  TOOLS_BESIDE_FLAME_SHARE,
  TORCH_BOUNCE_MAX_SHARE,
  TORCH_HEAD_BURN_GAIN,
  HANDS_SLEEVE_FLOOR_BOUNCE_GAIN,
  TOOLS_SLEEVE_FLOOR_BOUNCE_GAIN,
  HELD_METAL_NIGHT_ENV_FLOOR_TOOL,
  HELD_METAL_NIGHT_ENV_FLOOR_TORCH,
  applyNearLightKnee,
  computeHeldMetalEnvIntensity,
  evaluateTorchSelfLight,
  getHeldMetalNightBlend,
  isCarriedFlameBurning,
  nearLightKneeScale,
  setCarriedFlameBurning,
  setHeldMetalNightBlend,
} from './nearLightKnee';
import { buildExplorerHandsPair } from './models';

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
    setCarriedFlameBurning(false);
    const material = new THREE.MeshStandardMaterial();
    applyNearLightKnee(material);
    const shader = {
      uniforms: {} as Record<string, { value: unknown }>,
      vertexShader: 'void main() {\n#include <begin_vertex>\n}',
      fragmentShader: 'void main() {\n#include <opaque_fragment>\n}',
    };
    (material.onBeforeCompile as unknown as (s: typeof shader) => void)(shader);
    expect(shader.uniforms.uNearLightKnee.value).toBe(NEAR_LIGHT_KNEE_CEILING);
    expect(shader.uniforms.uNearLightShare.value).toBe(1);
    expect(shader.uniforms.uTorchBurning.value).toBe(0);
    expect(shader.fragmentShader.indexOf('uNearLightShare;')).toBeGreaterThan(-1);
    expect(shader.fragmentShader.match(/uniform float uNearLightKnee;/g)?.length).toBe(1);
    expect(shader.fragmentShader.indexOf('kneeMax')).toBeLessThan(shader.fragmentShader.indexOf('#include <opaque_fragment>'));
    expect(material.emissive.getHex()).toBe(0);
    expect(material.customProgramCacheKey()).toBe('near_light_knee_v9');
  });

  it('shares one program cache key across torch and tool roles while keeping independent uniforms', () => {
    setCarriedFlameBurning(true);
    const torchMat = new THREE.MeshPhysicalMaterial();
    const prybarMat = new THREE.MeshPhysicalMaterial();
    applyNearLightKnee(torchMat, 0.50, 0.26, 'torch', 0.78);
    applyNearLightKnee(prybarMat, 0.82, 0.26, 'tool', 0.65);
    expect(torchMat.customProgramCacheKey()).toBe(prybarMat.customProgramCacheKey());

    const mkShader = () => ({
      uniforms: {} as Record<string, { value: unknown }>,
      vertexShader: 'void main() {\n#include <begin_vertex>\n}',
      fragmentShader: 'void main() {\n#include <opaque_fragment>\n}',
    });
    const torchShader = mkShader();
    const prybarShader = mkShader();
    (torchMat.onBeforeCompile as unknown as (s: typeof torchShader) => void)(torchShader);
    (prybarMat.onBeforeCompile as unknown as (s: typeof prybarShader) => void)(prybarShader);
    expect(torchShader.vertexShader).toBe(prybarShader.vertexShader);
    expect(torchShader.fragmentShader).toBe(prybarShader.fragmentShader);
    expect(torchShader.uniforms.uIsTorchRole.value).toBe(1);
    expect(prybarShader.uniforms.uIsTorchRole.value).toBe(0);
    expect(torchShader.uniforms.uChromaKeep.value).toBe(0.78);
    expect(prybarShader.uniforms.uChromaKeep.value).toBe(0.65);
    setCarriedFlameBurning(false);
  });

  it('takes the share only while the carried flame burns', () => {
    setCarriedFlameBurning(false);
    const material = new THREE.MeshStandardMaterial();
    applyNearLightKnee(material, NEAR_LIGHT_KNEE_CEILING, HANDS_UNDER_BASKET_SHARE, 'hand');
    const shader = {
      uniforms: {} as Record<string, { value: unknown }>,
      vertexShader: 'void main() {\n#include <begin_vertex>\n}',
      fragmentShader: 'void main() {\n#include <opaque_fragment>\n}',
    };
    (material.onBeforeCompile as unknown as (s: typeof shader) => void)(shader);
    expect(shader.uniforms.uNearLightShare.value).toBe(1);
    expect(shader.uniforms.uTorchBurning.value).toBe(0);
    setCarriedFlameBurning(true);
    expect(isCarriedFlameBurning()).toBe(true);
    expect(shader.uniforms.uNearLightShare.value).toBe(HANDS_UNDER_BASKET_SHARE);
    expect(shader.uniforms.uTorchBurning.value).toBe(1);
    setCarriedFlameBurning(false);
    expect(isCarriedFlameBurning()).toBe(false);
    expect(shader.uniforms.uNearLightShare.value).toBe(1);
    expect(shader.uniforms.uTorchBurning.value).toBe(0);
  });

  it('Ruling B: both shader-only torch self-light terms are identically 0 when torch is out or not carried', () => {
    setCarriedFlameBurning(false);
    // Pure evaluator: zero across every role, normal, and height when burning=false
    for (const role of ['torch', 'tool', 'hand', 'none'] as const) {
      const res = evaluateTorchSelfLight({
        burning: false,
        role,
        localY: 0.25,
        viewNormalZ: 1.0,
        worldNormalY: -1.0,
        albedo: 0.8,
      });
      expect(res.headBurnLinear).toBe(0);
      expect(res.sleeveFloorBounceLinear).toBe(0);
    }

    // Live shader uniforms: torch, tool, and hand all drop uTorchBurning to 0 when unlit/stowed
    const torchMat = new THREE.MeshStandardMaterial();
    const prybarMat = new THREE.MeshStandardMaterial();
    const handMat = new THREE.MeshStandardMaterial();
    applyNearLightKnee(torchMat, NEAR_LIGHT_KNEE_CEILING, TOOLS_BESIDE_FLAME_SHARE, 'torch');
    applyNearLightKnee(prybarMat, NEAR_LIGHT_KNEE_CEILING, TOOLS_BESIDE_FLAME_SHARE, 'tool');
    applyNearLightKnee(handMat, NEAR_LIGHT_KNEE_CEILING, HANDS_UNDER_BASKET_SHARE, 'hand');

    const compile = (m: THREE.MeshStandardMaterial) => {
      const s = {
        uniforms: {} as Record<string, { value: unknown }>,
        vertexShader: 'void main() {\n#include <begin_vertex>\n}',
        fragmentShader: 'void main() {\n#include <opaque_fragment>\n}',
      };
      (m.onBeforeCompile as unknown as (sh: typeof s) => void)(s);
      return s;
    };
    const sTorch = compile(torchMat);
    const sPrybar = compile(prybarMat);
    const sHand = compile(handMat);

    // Head burn gain applies ONLY to the torch mesh, never hands or pry bar
    expect(sTorch.uniforms.uTorchHeadBurnGain.value).toBe(TORCH_HEAD_BURN_GAIN);
    expect(sPrybar.uniforms.uTorchHeadBurnGain.value).toBe(0);
    expect(sHand.uniforms.uTorchHeadBurnGain.value).toBe(0);
    expect(sHand.uniforms.uTorchBounceGain.value).toBe(HANDS_SLEEVE_FLOOR_BOUNCE_GAIN);
    expect(sPrybar.uniforms.uTorchBounceGain.value).toBe(TOOLS_SLEEVE_FLOOR_BOUNCE_GAIN);

    // Off when unlit or not carried
    expect(sTorch.uniforms.uTorchBurning.value).toBe(0);
    expect(sPrybar.uniforms.uTorchBurning.value).toBe(0);
    expect(sHand.uniforms.uTorchBurning.value).toBe(0);

    // Active when carried and lit
    setCarriedFlameBurning(true);
    expect(sTorch.uniforms.uTorchBurning.value).toBe(1);
    expect(sPrybar.uniforms.uTorchBurning.value).toBe(1);
    expect(sHand.uniforms.uTorchBurning.value).toBe(1);

    // Zero again immediately when extinguished or set in holder
    setCarriedFlameBurning(false);
    expect(sTorch.uniforms.uTorchBurning.value).toBe(0);
    expect(sPrybar.uniforms.uTorchBurning.value).toBe(0);
    expect(sHand.uniforms.uTorchBurning.value).toBe(0);
  });

  it('Ruling B: sleeve & floor bounce stays at or under 0.25 of the single light on the lit side across 18/28/40', () => {
    // Representative flame-to-part distances (m) in hands.test:
    // torch collar/shaft ~0.22 m, left hand ~0.34 m, prybar gooseneck ~0.58 m, right hand ~0.62 m.
    const parts: Array<{ name: string; role: 'torch' | 'tool' | 'hand'; share: number; distM: number }> = [
      { name: 'torch_shaft', role: 'torch', share: TOOLS_BESIDE_FLAME_SHARE, distM: 0.22 },
      { name: 'left_hand', role: 'hand', share: HANDS_UNDER_BASKET_SHARE, distM: 0.34 },
      { name: 'prybar_gooseneck', role: 'tool', share: TOOLS_BESIDE_FLAME_SHARE, distM: 0.58 },
      { name: 'right_hand', role: 'hand', share: HANDS_UNDER_BASKET_SHARE, distM: 0.62 },
    ];
    const regimes = [
      { intensity: 2.4, distance: 6.5, decay: 2.0 },
      { intensity: 16, distance: 11.5, decay: 2.0 },
      { intensity: 18, distance: 22, decay: 1.45 },
      { intensity: 28, distance: 22, decay: 1.45 },
      { intensity: 40, distance: 22, decay: 1.45 },
    ];
    for (const { intensity, distance, decay } of regimes) {
      for (const part of parts) {
        // Three.js physically-correct point light attenuation: (1 / d^decay) * clamp(1 - (d/distance)^4, 0, 1)^2
        const rangeWindow = Math.pow(Math.max(0, 1 - Math.pow(part.distM / distance, 4)), 2);
        const rawIrradiance = (intensity * rangeWindow) / Math.pow(part.distM, decay);
        // Lambertian diffuse (1/PI) on the lit side scaled by the near-light share
        const litSideDiffuse = (rawIrradiance / Math.PI) * part.share;
        const { sleeveFloorBounceLinear } = evaluateTorchSelfLight({
          burning: true,
          role: part.role,
          viewNormalZ: 1.0,
          worldNormalY: -0.5,
          albedo: 1.0,
        });
        const shareOfLitSide = sleeveFloorBounceLinear / litSideDiffuse;
        expect(shareOfLitSide).toBeLessThanOrEqual(TORCH_BOUNCE_MAX_SHARE);
      }
    }
  });

  it('scales held metal envMapIntensity down smoothly in night escape and restores exact daylight values at blend 0', () => {
    expect(computeHeldMetalEnvIntensity(1.05, 'tool', 0)).toBe(1.05);
    expect(computeHeldMetalEnvIntensity(1.05, 'tool', 1)).toBeCloseTo(1.05 * HELD_METAL_NIGHT_ENV_FLOOR_TOOL, 6);
    expect(computeHeldMetalEnvIntensity(0.82, 'torch', 0)).toBe(0.82);
    expect(computeHeldMetalEnvIntensity(0.82, 'torch', 1)).toBeCloseTo(0.82 * HELD_METAL_NIGHT_ENV_FLOOR_TORCH, 6);
    expect(computeHeldMetalEnvIntensity(0.28, 'hand', 1)).toBe(0.28);

    const pryMat = new THREE.MeshStandardMaterial({ envMapIntensity: 1.05 });
    const handMat = new THREE.MeshStandardMaterial({ envMapIntensity: 0.28 });
    applyNearLightKnee(pryMat, 0.82, TOOLS_BESIDE_FLAME_SHARE, 'tool', 0.65);
    applyNearLightKnee(handMat, NEAR_LIGHT_KNEE_CEILING, HANDS_UNDER_BASKET_SHARE, 'hand');

    const scene = new THREE.Scene();
    const pair = buildExplorerHandsPair({ deferMpfbLoad: true });
    pair.root.visible = true;
    pair.root.position.set(0, 1.65, 10);
    scene.add(pair.root);

    try {
      scene.userData.escapeNightBlend = 1;
      pair.root.updateMatrixWorld(true);
      expect(getHeldMetalNightBlend()).toBe(1);
      expect(pryMat.envMapIntensity).toBeCloseTo(1.05 * HELD_METAL_NIGHT_ENV_FLOOR_TOOL, 6);
      expect(handMat.envMapIntensity).toBe(0.28);

      scene.userData.escapeNightBlend = 0;
      pair.root.updateMatrixWorld(true);
      expect(getHeldMetalNightBlend()).toBe(0);
      expect(pryMat.envMapIntensity).toBe(1.05);
      expect(handMat.envMapIntensity).toBe(0.28);
    } finally {
      setHeldMetalNightBlend(0);
      pair.dispose();
      pryMat.dispose();
      handMat.dispose();
    }
  });
});
