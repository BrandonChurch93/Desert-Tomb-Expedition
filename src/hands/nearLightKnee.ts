// A soft knee for things held a hand's breadth from the carried torch.
//
// The walker's torch is a point light whose strength climbs steeply close to the flame. The hands and the tools
// in them sit inside that climb, so their lit sides ran past the top of the grade's curve and came out as one
// flat yellow with no form (Review Stop 1: "fingerless mitts", "the gold clips to yellow"). This patch rolls the
// outgoing light of such a material off under a ceiling, scaling all three channels by the same factor so the
// hue holds and the shading between knuckles, fingers and rivets stays. Far from the flame it changes little.
// It adds no light and no emissive.

import * as THREE from 'three';

/** Largest linear value any channel of a kneed material can reach, before the grade's exposure. */
export const NEAR_LIGHT_KNEE_CEILING = 0.62;

/** Scale applied to an outgoing colour whose brightest channel is `maxChannel` (same law as the shader). */
export function nearLightKneeScale(maxChannel: number, ceiling: number = NEAR_LIGHT_KNEE_CEILING): number {
  const m = Math.max(0, maxChannel);
  return 1 / (1 + m / ceiling);
}

const MARK = '#include <opaque_fragment>';

/**
 * Share of the light that reaches the skin of the hand holding the torch. The flame burns above the iron basket
 * and the basket shades the fist under it; the point light that stands in for the flame knows no basket, so the
 * hands take this share of it instead. Without it every part of the hand sat at the ceiling and had no form.
 */
export const HANDS_UNDER_BASKET_SHARE = 0.22;

/**
 * Patches a standard/physical material so its outgoing light, first scaled by `share`, rolls off smoothly
 * under `ceiling`.
 */
export function applyNearLightKnee(
  material: THREE.MeshStandardMaterial,
  ceiling: number = NEAR_LIGHT_KNEE_CEILING,
  share = 1,
): void {
  const uniform = { value: ceiling };
  const shareUniform = { value: share };
  material.userData.nearLightKneeCeiling = ceiling;
  material.userData.nearLightShare = share;
  material.customProgramCacheKey = () => 'near_light_knee_v1';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uNearLightKnee = uniform;
    shader.uniforms.uNearLightShare = shareUniform;
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'uniform float uNearLightKnee;\nuniform float uNearLightShare;\nvoid main() {')
      .replace(
        MARK,
        `{
  outgoingLight *= uNearLightShare;
  float kneeMax = max(max(outgoingLight.r, outgoingLight.g), outgoingLight.b);
  outgoingLight *= 1.0 / (1.0 + kneeMax / uNearLightKnee);
}
${MARK}`,
      );
  };
  material.needsUpdate = true;
}
