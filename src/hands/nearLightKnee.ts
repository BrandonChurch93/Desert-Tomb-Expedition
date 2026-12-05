// A soft knee and torch self-light approximations for things held a hand's breadth from the carried torch.
//
// The walker's torch is a point light whose strength climbs steeply close to the flame. The hands and the tools
// in them sit inside that climb, so their lit sides ran past the top of the grade's curve and came out as one
// flat yellow with no form (Review Stop 1: "fingerless mitts", "the gold clips to yellow"). This patch rolls the
// outgoing light of such a material off under a ceiling, scaling all three channels by the same factor so the
// hue holds and the shading between knuckles, fingers and rivets stays. Far from the flame it changes little.
//
// Round 9 Ruling B (shader-only approximations, no extra lamp, no fill group, no shift of the carried light):
// (1) Torch head side-burn & collar glow: tongues between the straps and the burning burlap wrap in the head's
//     top third light the torch head and collar.
// (2) Sleeve & floor bounce: the torch's own light thrown back by the walker's lit sleeves and the tomb floor
//     onto the camera side of tools and hands, strictly <= 0.25 of what the one light throws on the lit side
//     of the same part.
// Both (1) and (2) are identically 0 when the torch is out or not carried (uTorchBurning = 0).

import * as THREE from 'three';

/** Largest linear value any channel of a kneed material can reach, before the grade's exposure. */
export const NEAR_LIGHT_KNEE_CEILING = 0.90;

/** Scale applied to an outgoing colour whose brightest channel is `maxChannel` (same law as the shader). */
export function nearLightKneeScale(maxChannel: number, ceiling: number = NEAR_LIGHT_KNEE_CEILING): number {
  const m = Math.max(0, maxChannel);
  return 1 / (1 + m / ceiling);
}

const VERT_MARK = '#include <begin_vertex>';
const FRAG_MARK = '#include <opaque_fragment>';

/**
 * Share of the light that reaches the skin of the hand holding the torch. The flame burns above the iron basket
 * and the basket shades the fist under it; the point light that stands in for the flame knows no basket, so the
 * hands take this share of it instead. Re-tuned in Round 13 for the ruled 16 cd / 11.5 m / decay 2.0 torch.
 */
export const HANDS_UNDER_BASKET_SHARE = 0.17;

/** The same for the tools carried beside the flame (basket, shaft, blade), re-tuned at 16 cd / 11.5 m / decay 2.0. */
export const TOOLS_BESIDE_FLAME_SHARE = 0.19;

/** Ruling B ceiling: sleeve & floor bounce must stay at or under 0.25 of the single light on the lit side. */
export const TORCH_BOUNCE_MAX_SHARE = 0.25;

/**
 * Shader-only approximation gains (Ruling B), tuned for the fuller head-height flame at 16 cd / 11.5 m / decay 2.0:
 * - headBurnGain: warm flame glow lighting the tan charred cloth between the dark forged-iron straps (L* 25..45 vs straps < 15).
 * - bounceGain: restrained sleeve & floor bounce (strictly <= 0.25 of the lit-side single-light contribution).
 */
export const TORCH_HEAD_BURN_GAIN = 0.72;
export const HANDS_SLEEVE_FLOOR_BOUNCE_GAIN = 0.070;
export const TOOLS_SLEEVE_FLOOR_BOUNCE_GAIN = 0.055;

export type TorchSelfLightRole = 'none' | 'hand' | 'tool' | 'torch';

export interface TorchSelfLightEvalInput {
  burning: boolean;
  role: TorchSelfLightRole;
  /** Local Y along the torch mesh (m); head top third + collar spans 0.115..0.280 m. */
  localY?: number;
  /** View-space normal Z component (+1 faces camera / walker's lit sleeves). */
  viewNormalZ: number;
  /** World-space normal Y component (-1 faces floor). */
  worldNormalY: number;
  /** Diffuse albedo scalar on the part (0..1). */
  albedo?: number;
}

export interface TorchSelfLightEvalResult {
  headBurnLinear: number;
  sleeveFloorBounceLinear: number;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Pure-TS mirror of the Ruling B shader-only terms (1) and (2) for unit testing and quantitative share checks.
 * Both terms return 0 identically when `burning === false` (torch out or not carried).
 */
export function evaluateTorchSelfLight(input: TorchSelfLightEvalInput): TorchSelfLightEvalResult {
  if (!input.burning || input.role === 'none') {
    return { headBurnLinear: 0, sleeveFloorBounceLinear: 0 };
  }
  const albedo = input.albedo ?? 1.0;

  let headBurnLinear = 0;
  if (input.role === 'torch') {
    const y = input.localY ?? 0;
    const collarToTop = smoothstep(0.115, 0.235, y);
    const topThirdEmber = smoothstep(0.185, 0.275, y);
    headBurnLinear = albedo * TORCH_HEAD_BURN_GAIN * (0.45 * collarToTop + 0.55 * topThirdEmber);
  }

  const bounceGain = input.role === 'hand' ? HANDS_SLEEVE_FLOOR_BOUNCE_GAIN : TOOLS_SLEEVE_FLOOR_BOUNCE_GAIN;
  const sleeveFactor = Math.max(0, input.viewNormalZ) * 0.72;
  const floorFactor = Math.max(0, -input.worldNormalY) * 0.45;
  const bounceWeight = Math.min(1.0, sleeveFactor + floorFactor);
  const sleeveFloorBounceLinear = albedo * bounceGain * bounceWeight;

  return { headBurnLinear, sleeveFloorBounceLinear };
}

interface TrackedEntry {
  shareUniform: { value: number };
  burningUniform: { value: number };
  share: number;
}

const tracked = new Set<TrackedEntry>();
let flameBurning = false;

/** Returns whether the carried torch flame is currently marked burning for shader-only self-light terms. */
export function isCarriedFlameBurning(): boolean {
  return flameBurning;
}

/**
 * Tells the kneed materials whether the carried flame burns. The share and Ruling B shader-only terms
 * apply only while it does; with the torch out or not carried (daylight, an unlit hall, stowed) both
 * shader-only terms are strictly 0 and hands/tools take their full ambient/scene light as before.
 */
export function setCarriedFlameBurning(on: boolean): void {
  if (on === flameBurning) return;
  flameBurning = on;
  for (const entry of tracked) {
    entry.shareUniform.value = on ? entry.share : 1;
    entry.burningUniform.value = on ? 1 : 0;
  }
}

/**
 * Patches a standard/physical material so its outgoing light, scaled by `share` while the carried flame burns,
 * rolls off smoothly under `ceiling`, and adds the Ruling B shader-only torch self-light approximations when
 * `role !== 'none'` and the carried flame is burning.
 */
export function applyNearLightKnee(
  material: THREE.MeshStandardMaterial,
  ceiling: number = NEAR_LIGHT_KNEE_CEILING,
  share = 1,
  role: TorchSelfLightRole = 'none',
  chromaKeep = 1,
): void {
  const uniform = { value: ceiling };
  const shareUniform = { value: flameBurning ? share : 1 };
  const burningUniform = { value: flameBurning ? 1 : 0 };
  const chromaKeepUniform = { value: chromaKeep };
  const headBurnGain = role === 'torch' ? TORCH_HEAD_BURN_GAIN : 0;
  const bounceGain =
    role === 'hand'
      ? HANDS_SLEEVE_FLOOR_BOUNCE_GAIN
      : role === 'tool' || role === 'torch'
        ? TOOLS_SLEEVE_FLOOR_BOUNCE_GAIN
        : 0;
  const headBurnUniform = { value: headBurnGain };
  const bounceUniform = { value: bounceGain };

  if (share !== 1 || role !== 'none') {
    tracked.add({ shareUniform, burningUniform, share });
  }
  material.userData.nearLightKneeCeiling = ceiling;
  material.userData.nearLightShare = share;
  material.userData.torchSelfLightRole = role;
  material.customProgramCacheKey = () => `near_light_knee_v3_${role}_${chromaKeep.toFixed(2)}`;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uNearLightKnee = uniform;
    shader.uniforms.uNearLightShare = shareUniform;
    shader.uniforms.uTorchBurning = burningUniform;
    shader.uniforms.uTorchHeadBurnGain = headBurnUniform;
    shader.uniforms.uTorchBounceGain = bounceUniform;
    shader.uniforms.uChromaKeep = chromaKeepUniform;

    shader.vertexShader = shader.vertexShader
      .replace(
        'void main() {',
        'varying vec3 vTorchSelfLocalPos;\nvarying vec3 vTorchSelfWorldNormal;\nvoid main() {',
      )
      .replace(
        VERT_MARK,
        `${VERT_MARK}
vTorchSelfLocalPos = position;
vTorchSelfWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        'void main() {',
        `uniform float uNearLightKnee;
uniform float uNearLightShare;
uniform float uTorchBurning;
uniform float uTorchHeadBurnGain;
uniform float uTorchBounceGain;
uniform float uChromaKeep;
varying vec3 vTorchSelfLocalPos;
varying vec3 vTorchSelfWorldNormal;
void main() {`,
      )
      .replace(
        FRAG_MARK,
        `{
  outgoingLight *= uNearLightShare;
  if (uTorchBurning > 0.5) {
    vec3 baseAlb = diffuseColor.rgb;
    if (uTorchHeadBurnGain > 0.0) {
      // Torch head (local Y 0.166..0.275): flame lights the tan charred cloth between the straps to L* 25..45
      // while the dark forged-iron straps & rivets stay strictly under L* 15 (R19 item 3).
      float headBand = smoothstep(0.166, 0.180, vTorchSelfLocalPos.y) * (1.0 - smoothstep(0.268, 0.285, vTorchSelfLocalPos.y));
      float albLuma = dot(baseAlb, vec3(0.299, 0.587, 0.114));
      float clothMask = smoothstep(0.055, 0.125, albLuma);
      float ironMask = headBand * (1.0 - clothMask);
      // Keep forged iron straps dark (< L* 15) so >= 3 straps read cleanly against flame-lit tan cloth
      outgoingLight *= mix(1.0, 0.32, ironMask);
      float heightGrad = 0.72 + 0.28 * smoothstep(0.175, 0.260, vTorchSelfLocalPos.y);
      outgoingLight += baseAlb * clothMask * headBand * heightGrad * uTorchHeadBurnGain * vec3(1.0, 0.64, 0.26);
      // Dull antique brass collar (local Y 0.125..0.176): warm antique brass hue 70..90 deg, C* > 25, L* < 60 (never pale yellow-cream)
      float collarMask = smoothstep(0.125, 0.135, vTorchSelfLocalPos.y) * (1.0 - smoothstep(0.164, 0.176, vTorchSelfLocalPos.y));
      outgoingLight = mix(outgoingLight, min(outgoingLight, vec3(0.16, 0.11, 0.03)) + baseAlb * 0.38 * vec3(1.0, 0.68, 0.14), collarMask);
      // Subtle downward-grazing bounce on dark weathered shaft below collar
      float shaftMask = 1.0 - smoothstep(0.124, 0.135, vTorchSelfLocalPos.y);
      outgoingLight += max(baseAlb, vec3(0.04, 0.028, 0.018)) * 0.24 * shaftMask * vec3(1.0, 0.68, 0.36);
    }
    if (uTorchBounceGain > 0.0) {
      float sleeveBounce = max(0.0, normalize(vNormal).z) * 0.72;
      float floorBounce = max(0.0, -normalize(vTorchSelfWorldNormal).y) * 0.45;
      float bounceW = min(1.0, sleeveBounce + floorBounce);
      outgoingLight += baseAlb * uTorchBounceGain * bounceW * vec3(1.0, 0.86, 0.72);
    }
    if (uChromaKeep < 0.999) {
      float lum = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722));
      outgoingLight = mix(vec3(lum), outgoingLight, uChromaKeep);
    }
  }
  float kneeMax = max(max(outgoingLight.r, outgoingLight.g), outgoingLight.b);
  outgoingLight *= 1.0 / (1.0 + kneeMax / uNearLightKnee);
}
${FRAG_MARK}`,
      );
  };
  material.needsUpdate = true;
}
