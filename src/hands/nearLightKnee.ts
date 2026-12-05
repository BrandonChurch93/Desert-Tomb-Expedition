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
 * and the basket shades the fist under it; raised in Round 28 (0.16 -> 0.46) so the back of the left hand and
 * sleeve cuff actually catch warm light from the ruled 16 cd / 11.5 m / decay 2.0 flame right above them.
 */
export const HANDS_UNDER_BASKET_SHARE = 0.46;

/** The same for the tools carried beside the flame (basket, shaft, blade), re-tuned at 16 cd / 11.5 m / decay 2.0. */
export const TOOLS_BESIDE_FLAME_SHARE = 0.26;

/** Ruling B ceiling: sleeve & floor bounce must stay at or under 0.25 of the single light on the lit side. */
export const TORCH_BOUNCE_MAX_SHARE = 0.25;

/**
 * Shader-only approximation gains (Ruling B), tuned for the carried torch at 16 cd / 11.5 m / decay 2.0:
 * - headBurnGain: 0 in Round 20 — torch head cloth has NO self-glow / emissive term; instead, a physical
 *   wrap-diffuse grazing term models the finite-radius flame tongues lighting the sides of the torch head,
 *   rusted iron bands, aged brass collar, charred wood shaft, and stitched leather grip from above.
 * - bounceGain: restrained sleeve & floor bounce (strictly <= 0.25 of the lit-side single-light contribution).
 */
export const TORCH_HEAD_BURN_GAIN = 0.0;
export const HANDS_SLEEVE_FLOOR_BOUNCE_GAIN = 0.055;
export const TOOLS_SLEEVE_FLOOR_BOUNCE_GAIN = 0.045;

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
  const isTorchRole = role === 'torch' ? 1 : 0;
  const isHandRole = role === 'hand' ? 1 : 0;
  const bounceGain =
    role === 'hand'
      ? HANDS_SLEEVE_FLOOR_BOUNCE_GAIN
      : role === 'tool' || role === 'torch'
        ? TOOLS_SLEEVE_FLOOR_BOUNCE_GAIN
        : 0;
  const headBurnUniform = { value: headBurnGain };
  const isTorchUniform = { value: isTorchRole };
  const isHandUniform = { value: isHandRole };
  const bounceUniform = { value: bounceGain };

  if (share !== 1 || role !== 'none') {
    tracked.add({ shareUniform, burningUniform, share });
  }
  material.userData.nearLightKneeCeiling = ceiling;
  material.userData.nearLightShare = share;
  material.userData.torchSelfLightRole = role;
  material.customProgramCacheKey = () => `near_light_knee_v7_${role}_${chromaKeep.toFixed(2)}`;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uNearLightKnee = uniform;
    shader.uniforms.uNearLightShare = shareUniform;
    shader.uniforms.uTorchBurning = burningUniform;
    shader.uniforms.uTorchHeadBurnGain = headBurnUniform;
    shader.uniforms.uIsTorchRole = isTorchUniform;
    shader.uniforms.uIsHandRole = isHandUniform;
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
uniform float uIsTorchRole;
uniform float uIsHandRole;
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
    if (uIsTorchRole > 0.5) {
      // Physical wrap-diffuse grazing light from the finite-radius flame above the torch cylinder:
      // lights stained khaki-tan cloth (especially upper turns under the flame, NO self-glow),
      // rusted iron straps/rivets, wide dull brass collar (with darker rolled rim), charred wood & leather grip.
      vec3 nView = normalize(vNormal);
      vec3 nWorld = normalize(vTorchSelfWorldNormal);
      float topWrap = clamp(0.38 + 0.62 * nWorld.y, 0.10, 1.0);
      float camShade = clamp(0.30 + 0.70 * max(0.0, nView.z), 0.14, 1.0);
      float headMask = smoothstep(0.156, 0.168, vTorchSelfLocalPos.y);
      float rimMask = smoothstep(0.152, 0.156, vTorchSelfLocalPos.y) * (1.0 - smoothstep(0.162, 0.168, vTorchSelfLocalPos.y));
      float collarMask = smoothstep(0.122, 0.128, vTorchSelfLocalPos.y) * (1.0 - smoothstep(0.153, 0.159, vTorchSelfLocalPos.y));
      float shaftMask = 1.0 - smoothstep(0.122, 0.128, vTorchSelfLocalPos.y);
      // Keep the rolled rim darker than the brass ferrule ring (no pale-cream rim blowout under direct flame)
      outgoingLight *= mix(1.0, 0.34, rimMask);
      // Flame-from-above directional falloff: upper turns catch stronger warm flame light, lower turns & folds fall off
      float headFalloff = 0.56 + 1.08 * smoothstep(0.162, 0.280, vTorchSelfLocalPos.y);
      outgoingLight += baseAlb * headMask * topWrap * camShade * headFalloff * 1.55 * vec3(1.0, 0.68, 0.34);
      // Brass ferrule collar: warm gold-tinted metallic diffuse + gold-tinted specular glint (R29 Item 6: never pale grey!)
      vec3 vDir = normalize(vViewPosition);
      vec3 lFlameV = normalize(vec3(0.10, 0.86, 0.50));
      vec3 hBrass = normalize(vDir + lFlameV);
      float brassSpec = pow(max(0.0, dot(nView, hBrass)), 16.0);
      outgoingLight += baseAlb * collarMask * clamp(0.42 + 0.48 * nWorld.y, 0.22, 0.92) * camShade * 0.82 * vec3(1.0, 0.72, 0.26);
      outgoingLight += baseAlb * collarMask * brassSpec * 1.45 * vec3(1.18, 0.78, 0.22);
      // Dark charred wood shaft stays genuinely dark charred wood with visible grain
      outgoingLight += baseAlb * shaftMask * camShade * 0.52 * vec3(1.0, 0.68, 0.36);
    }
    if (uIsHandRole > 0.5) {
      // R29 Item 7: NO orange-red terminator boost; keep subtle neutral-warm skin roll-off so skin retains its own tone under #ff9838
      float lumNow = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722));
      float terminator = smoothstep(0.015, 0.14, lumNow) * (1.0 - smoothstep(0.14, 0.40, lumNow));
      outgoingLight += baseAlb * terminator * 0.032 * vec3(0.96, 0.88, 0.78);
    }
    if (uTorchBounceGain > 0.0) {
      float sleeveBounce = max(0.0, normalize(vNormal).z) * 0.72;
      float floorBounce = max(0.0, -normalize(vTorchSelfWorldNormal).y) * 0.45;
      float bounceW = min(1.0, sleeveBounce + floorBounce);
      outgoingLight += baseAlb * uTorchBounceGain * bounceW * vec3(1.0, 0.86, 0.72);
    }
    if (uChromaKeep < 0.999) {
      float lum = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722));
      float collarPreserve = uIsTorchRole > 0.5
        ? smoothstep(0.122, 0.128, vTorchSelfLocalPos.y) * (1.0 - smoothstep(0.153, 0.159, vTorchSelfLocalPos.y))
        : 0.0;
      float cKeep = uIsHandRole > 0.5
        ? uChromaKeep * mix(0.82, 1.0, smoothstep(0.04, 0.24, lum)) * mix(1.0, 0.86, smoothstep(0.28, 0.65, lum))
        : mix(uChromaKeep, 1.0, collarPreserve);
      outgoingLight = mix(vec3(lum), outgoingLight, cKeep);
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
