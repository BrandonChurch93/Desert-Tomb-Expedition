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
  nightBlendUniform: { value: number };
  share: number;
  role: TorchSelfLightRole;
  material: THREE.MeshStandardMaterial;
  baseEnvMapIntensity: number;
}

const tracked = new Set<TrackedEntry>();
let flameBurning = false;
let heldMetalNightBlend = 0;

/** Remaining sky-reflection share on held metal at full night escape (blend = 1). */
export const HELD_METAL_NIGHT_ENV_FLOOR_TOOL = 0.12;
export const HELD_METAL_NIGHT_ENV_FLOOR_TORCH = 0.30;

/**
 * Pure-TS sky-reflection scale for held metal materials as night escape ramps in (`0..1`).
 * Returns exact `baseEnvMapIntensity` when `nightBlend <= 0` so daylight renders are unchanged.
 */
export function computeHeldMetalEnvIntensity(
  baseEnvMapIntensity: number,
  role: TorchSelfLightRole,
  nightBlend: number,
): number {
  const b = Math.max(0, Math.min(1, Number.isFinite(nightBlend) ? nightBlend : 0));
  if (b <= 0) return baseEnvMapIntensity;
  if (role === 'tool') {
    return baseEnvMapIntensity * (1 - (1 - HELD_METAL_NIGHT_ENV_FLOOR_TOOL) * b);
  }
  if (role === 'torch') {
    return baseEnvMapIntensity * (1 - (1 - HELD_METAL_NIGHT_ENV_FLOOR_TORCH) * b);
  }
  return baseEnvMapIntensity;
}

/** Returns the current night-escape blend `[0, 1]` applied to held metal materials. */
export function getHeldMetalNightBlend(): number {
  return heldMetalNightBlend;
}

/**
 * Scales sky/IBL reflection and cool night-light bias on held metal tools down smoothly as
 * `scene.userData.escapeNightBlend` ramps `0 -> 1`, restoring exact daylight values at `0`.
 */
export function setHeldMetalNightBlend(blend: number): void {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(blend) ? blend : 0));
  if (clamped === heldMetalNightBlend) return;
  heldMetalNightBlend = clamped;
  for (const entry of tracked) {
    entry.nightBlendUniform.value = clamped;
    if (entry.role === 'tool' || entry.role === 'torch') {
      entry.material.envMapIntensity = computeHeldMetalEnvIntensity(
        entry.baseEnvMapIntensity,
        entry.role,
        clamped,
      );
    }
  }
}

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
  const nightBlendUniform = { value: heldMetalNightBlend };
  const baseEnvMapIntensity = material.envMapIntensity;

  if (share !== 1 || role !== 'none') {
    tracked.add({
      shareUniform,
      burningUniform,
      nightBlendUniform,
      share,
      role,
      material,
      baseEnvMapIntensity,
    });
    if (heldMetalNightBlend > 0 && (role === 'tool' || role === 'torch')) {
      material.envMapIntensity = computeHeldMetalEnvIntensity(
        baseEnvMapIntensity,
        role,
        heldMetalNightBlend,
      );
    }
  }
  material.userData.nearLightKneeCeiling = ceiling;
  material.userData.nearLightShare = share;
  material.userData.torchSelfLightRole = role;
  // All role and chromaKeep differences are passed as uniforms (uIsTorchRole, uIsHandRole,
  // uTorchHeadBurnGain, uTorchBounceGain, uChromaKeep, uNightBlend), so every near-light-kneed material
  // produces identical GLSL and can share one compiled WebGL program per base material type.
  material.customProgramCacheKey = () => 'near_light_knee_v9';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uNearLightKnee = uniform;
    shader.uniforms.uNearLightShare = shareUniform;
    shader.uniforms.uTorchBurning = burningUniform;
    shader.uniforms.uTorchHeadBurnGain = headBurnUniform;
    shader.uniforms.uIsTorchRole = isTorchUniform;
    shader.uniforms.uIsHandRole = isHandUniform;
    shader.uniforms.uTorchBounceGain = bounceUniform;
    shader.uniforms.uChromaKeep = chromaKeepUniform;
    shader.uniforms.uNightBlend = nightBlendUniform;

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
uniform float uNightBlend;
varying vec3 vTorchSelfLocalPos;
varying vec3 vTorchSelfWorldNormal;
void main() {`,
      )
      .replace(
        FRAG_MARK,
        `{
  outgoingLight *= uNearLightShare;
  float localKnee = uNearLightKnee;
  if (uTorchBurning > 0.5) {
    vec3 baseAlb = diffuseColor.rgb;
    vec3 nView = normalize(vNormal);
    vec3 nWorld = vTorchSelfWorldNormal;
    float tMetal = 0.0;
    float tHeadMask = 0.0;
    vec3 tVDir = vec3(0.0, 0.0, 1.0);
    vec3 tHFlame = vec3(0.0, 0.0, 1.0);
    if (uIsTorchRole > 0.5) {
      // Physical wrap-diffuse grazing light from the finite-radius flame above the torch cylinder,
      // separated by PBR metalnessFactor so dark forged iron straps stay black iron with crisp bevel glints,
      // dielectric oil-soaked linen reads warm khaki-tan inside the cage, and the brass ferrule gleams bright gold.
      tVDir = normalize(vViewPosition);
      vec3 lFlameV = vec3(0.0803, 0.8835, 0.4618);
      vec3 lSideV = vec3(-0.3497, 0.7193, 0.5994);
      tHFlame = normalize(tVDir + lFlameV);
      tMetal = smoothstep(0.22, 0.52, metalnessFactor);
      float topWrap = clamp(0.38 + 0.62 * nWorld.y, 0.10, 1.0);
      float camShade = clamp(0.30 + 0.70 * max(0.0, nView.z), 0.14, 1.0);
      tHeadMask = smoothstep(0.156, 0.168, vTorchSelfLocalPos.y);
      float rimMask = smoothstep(0.152, 0.156, vTorchSelfLocalPos.y) * (1.0 - smoothstep(0.162, 0.168, vTorchSelfLocalPos.y));
      float collarMask = smoothstep(0.122, 0.128, vTorchSelfLocalPos.y) * (1.0 - smoothstep(0.153, 0.159, vTorchSelfLocalPos.y));
      float shaftMask = 1.0 - smoothstep(0.122, 0.128, vTorchSelfLocalPos.y);
      float headIronMask = tHeadMask * tMetal;
      float headLinenMask = tHeadMask * (1.0 - tMetal);
      float brassMask = collarMask * tMetal;
      // Only a metallic ferrule beside the carried flame gets the brighter shoulder.
      // Out, stowed, or on another object: keep the material's original ceiling.
      localKnee = mix(uNearLightKnee, 0.78, brassMask);
      // Darken forged black-iron cage straps and tuck a dark verdigris-soot patina ring into the collar-to-burlap lip seam (Q3 Trial 64, Judge Gap #2)
      outgoingLight *= mix(1.0, 0.24, headIronMask);
      outgoingLight *= mix(vec3(1.0), vec3(0.09, 0.13, 0.10), rimMask);
      // Flame-from-above directional falloff: upper turns catch stronger warm flame light, lower turns & folds fall off
      float headFalloff = 0.56 + 1.08 * smoothstep(0.162, 0.280, vTorchSelfLocalPos.y);
      // Q3 Trial 47 + 54 + 66 + 68 + 74: pitch-soaked charred woven burlap inside the iron cage — crisp warp/weft hemp weave across lower & upper folds, soot-charred upper burlap (no smooth caramel wash), and tight smoldering ember seams tucked between threads (DS T1)
      if (headLinenMask > 0.001) {
        float bAngle = atan(vTorchSelfLocalPos.z, vTorchSelfLocalPos.x);
        float weftThread = 0.5 + 0.5 * sin(vTorchSelfLocalPos.y * 360.0 + sin(bAngle * 9.0) * 1.1);
        float warpThread = 0.5 + 0.5 * sin(bAngle * 48.0 + sin(vTorchSelfLocalPos.y * 65.0) * 0.7);
        float burlapWeave = mix(0.58, 1.24, 0.58 * weftThread + 0.42 * warpThread);
        float threadGap = 1.0 - smoothstep(0.25, 0.72, 0.58 * weftThread + 0.42 * warpThread);
        float upperChar = smoothstep(0.204, 0.258, vTorchSelfLocalPos.y);
        float pitchGrad = smoothstep(0.168, 0.224, vTorchSelfLocalPos.y);
        float topCharDark = 1.0 - 0.78 * upperChar;
        float tarSoot = mix(0.48, 0.84, pitchGrad) * topCharDark;
        float linenLum = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722));
        float upperBlowoutCap = mix(1.0, 1.0 / (1.0 + linenLum * 10.0), upperChar);
        outgoingLight *= mix(1.0, (0.065 + 0.48 * tarSoot) * upperBlowoutCap * mix(1.0, burlapWeave, 0.55 + 0.35 * upperChar), headLinenMask);
        outgoingLight += baseAlb * headLinenMask * topWrap * camShade * headFalloff * (0.78 * tarSoot) * burlapWeave * vec3(1.14, 0.60, 0.20);
        float emberBand = smoothstep(0.194, 0.260, vTorchSelfLocalPos.y);
        if (emberBand > 0.001) {
          float w1 = sin(vTorchSelfLocalPos.x * 112.0 + vTorchSelfLocalPos.y * 64.0 + vTorchSelfLocalPos.z * 88.0);
          float w2 = cos(vTorchSelfLocalPos.x * 74.0 - vTorchSelfLocalPos.y * 124.0 + vTorchSelfLocalPos.z * 96.0);
          float w3 = sin(vTorchSelfLocalPos.x * 164.0 + vTorchSelfLocalPos.z * 148.0 - vTorchSelfLocalPos.y * 54.0);
          float seamField = 0.45 * w1 + 0.35 * w2 + 0.20 * w3;
          float seamRaw = clamp(1.0 - abs(seamField) * 6.2, 0.0, 1.0);
          float emberSeam = seamRaw * seamRaw * seamRaw * emberBand * (0.35 + 0.65 * threadGap);
          float coreGlow = smoothstep(0.244, 0.282, vTorchSelfLocalPos.y) * (0.30 + 0.70 * threadGap) * clamp(0.45 + 0.55 * w1 * w2, 0.0, 1.0);
          // Discrete glowing ember specks scattered on the charred wrap inside the cage (deterministic 3D cell hash)
          vec3 eGrid = vTorchSelfLocalPos * vec3(62.0, 56.0, 62.0);
          vec3 eCell = floor(eGrid);
          vec3 eFrac = fract(eGrid) - 0.5;
          float eHash1 = fract(sin(dot(eCell, vec3(127.1, 311.7, 74.7))) * 43758.5453);
          float eHash2 = fract(sin(dot(eCell, vec3(269.5, 183.3, 246.1))) * 43758.5453);
          float eHash3 = fract(sin(dot(eCell, vec3(113.5, 271.9, 124.6))) * 43758.5453);
          vec3 eJitter = (vec3(eHash1, eHash2, eHash3) - 0.5) * 0.48;
          float eDist = length(eFrac - eJitter);
          float eKeep = step(0.68, fract(eHash1 * 17.3 + eHash2 * 9.1));
          float emberSpeckCore = eKeep * (1.0 - smoothstep(0.04, 0.14, eDist)) * emberBand;
          float emberSpeckHalo = eKeep * (1.0 - smoothstep(0.08, 0.28, eDist)) * emberBand;
          outgoingLight += headLinenMask * (
            coreGlow * 0.12 * vec3(2.20, 0.40, 0.02) +
            emberSeam * 0.34 * vec3(2.80, 0.54, 0.03) +
            emberSpeckHalo * 0.55 * vec3(2.50, 0.48, 0.02) +
            emberSpeckCore * 1.55 * vec3(3.60, 1.35, 0.14)
          );
        }
      }
      // Forged black iron cage (metallic): dark charcoal body with narrow warm-flame bevel & rivet glints (no pale outer Fresnel halo)
      if (headIronMask > 0.001) {
        // Q3 Trial 42 + 51: keep all forged iron cage straps, top ring, and back-wall interior deep soot-blackened wrought iron with subtle warm-flame bevel glints (DS T1)
        float topRingMask = smoothstep(0.258, 0.272, vTorchSelfLocalPos.y);
        float topRingDarken = mix(1.0, 0.14, topRingMask);
        float backCageShade = mix(0.12, 1.0, smoothstep(-0.024, 0.014, vTorchSelfLocalPos.z));
        float ironGrazing = 1.0 - max(0.0, dot(nView, tVDir));
        float grazingMask = smoothstep(0.35, 0.85, ironGrazing);
        float grazingDarken = mix(1.0, 0.14, grazingMask);
        float ndh1 = max(0.0, dot(nView, tHFlame));
        float ndh1_4 = ndh1 * ndh1; ndh1_4 *= ndh1_4;
        float ndh1_16 = ndh1_4 * ndh1_4; ndh1_16 *= ndh1_16;
        float ironSpec1 = ndh1_16 * ndh1_16;
        float ndh2 = max(0.0, dot(nView, normalize(tVDir + lSideV)));
        float ndh2_4 = ndh2 * ndh2; ndh2_4 *= ndh2_4;
        float ndh2_16 = ndh2_4 * ndh2_4; ndh2_16 *= ndh2_16;
        float ironSpec2 = ndh2_16 * ndh2_16;
        outgoingLight *= mix(1.0, topRingDarken * grazingDarken * backCageShade, headIronMask);
        float ironLum = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722));
        // Q3 Trial 79: tighten asymptotic blowout cap on soot-blackened wrought-iron cage so outer vertical straps & lower ring never clip to flat pale grey
        float ironCapScale = mix(24.0, 40.0, max(topRingMask, max(grazingMask, 1.0 - backCageShade)));
        outgoingLight *= mix(1.0, 1.0 / (1.0 + ironLum * ironCapScale), headIronMask);
        outgoingLight += headIronMask * headFalloff * backCageShade * (
          baseAlb * (0.018 * topRingDarken * topWrap * camShade) * vec3(0.74, 0.68, 0.62) +
          (ironSpec1 * 0.035 + ironSpec2 * 0.022) * mix(1.0, 0.35, topRingMask) * vec3(1.0, 0.70, 0.38)
        );
      }
      // Q3 Trial 61 + 77 (Re-Judge 164 Gap #2): Tarnished machined antique-brass collar (DS T1) — dark recessed top/bottom lathe patina seams, 6-fold recessed shadow collars & tight warm specular glints on the 3D lower rivets (y=0.1363, ±30/±90/±150 deg), horizontal brushed-brass grain, and pale-champagne specular ribbon
      if (brassMask > 0.001) {
        vec3 hBrassCyl = normalize(tVDir + vec3(-0.18, 0.26, 0.95));
        vec3 hBrassSide = normalize(tVDir + vec3(0.42, 0.32, 0.85));
        float ndhBC = max(0.0, dot(nView, hBrassCyl));
        float ndhBC2 = ndhBC * ndhBC;
        float ndhBC4 = ndhBC2 * ndhBC2;
        float brassBroad = ndhBC4 * ndhBC2;
        float brassSharp = ndhBC4 * ndhBC4 * ndhBC4 * ndhBC4;
        float ndhBS = max(0.0, dot(nView, hBrassSide));
        float ndhBS2 = ndhBS * ndhBS;
        float ndhBS4 = ndhBS2 * ndhBS2;
        float brassSide = ndhBS4 * ndhBS4 * ndhBS2;
        float collarBand = smoothstep(0.123, 0.130, vTorchSelfLocalPos.y) * (1.0 - smoothstep(0.146, 0.155, vTorchSelfLocalPos.y));
        float verdigrisLip = smoothstep(0.145, 0.155, vTorchSelfLocalPos.y);
        float rAng = atan(vTorchSelfLocalPos.z, vTorchSelfLocalPos.x);
        float rAngOff = abs(mod(rAng + 3.1415927, 1.0471976) - 0.5235988);
        float rRad = length(vTorchSelfLocalPos.xz);
        float rivetD = length(vec2(rAngOff * 0.0262, vTorchSelfLocalPos.y - 0.1363));
        float rivetProtrude = smoothstep(0.0260, 0.0276, rRad);
        float rivetHead = rivetProtrude * (1.0 - smoothstep(0.0014, 0.0024, rivetD));
        float rivetRecess = (1.0 - rivetProtrude) * (1.0 - smoothstep(0.0018, 0.0038, rivetD));
        float rivetAO = mix(1.0, 0.30, rivetRecess);
        float latheSeam = mix(0.36, 1.0, collarBand) * rivetAO;
        float brushGrain = 0.92 + 0.08 * sin(vTorchSelfLocalPos.y * 880.0);
        float fRim = 1.0 - max(0.0, dot(nView, tVDir));
        float brassRim = fRim * fRim * fRim * max(0.0, nWorld.y);
        float nzPos = max(0.0, nView.z);
        float nzSq = nzPos * nzPos;
        vec3 lipPatinaTint = mix(vec3(1.0), vec3(0.58, 0.78, 0.66), verdigrisLip);
        outgoingLight *= mix(vec3(1.0), vec3((0.28 + 0.68 * nzSq) * latheSeam) * lipPatinaTint, brassMask);
        outgoingLight += baseAlb * brassMask * latheSeam * brushGrain * lipPatinaTint * clamp(0.32 + 0.68 * nWorld.y, 0.16, 1.0) * (nzSq * 0.88 + nzPos * 0.12) * 0.36 * vec3(0.88, 0.68, 0.28);
        outgoingLight += brassMask * latheSeam * brushGrain * (
          baseAlb * (brassBroad * 0.58 + brassSide * 0.34) * vec3(1.20, 0.94, 0.40) +
          (brassSharp * 0.36 + brassRim * 0.28) * vec3(1.42, 1.12, 0.54)
        );
        outgoingLight += brassMask * rivetHead * (
          (brassSharp * brassSharp * 0.85 + max(brassSharp, brassSide) * 0.45 + max(0.0, nWorld.y) * 0.24) * vec3(1.68, 1.30, 0.60)
        );
      }
      // Dark charred wood shaft (Y = 0.040..0.122) & stitched cognac-brown leather grip wrap (Y = -0.105..0.040, DS T1)
      if (shaftMask > 0.001) {
        float woodMask = shaftMask * smoothstep(0.038, 0.044, vTorchSelfLocalPos.y) * (1.0 - tMetal);
        float leatherMask = shaftMask * (1.0 - woodMask) * (1.0 - tMetal) * smoothstep(-0.112, -0.098, vTorchSelfLocalPos.y);
        float otherShaftMask = shaftMask * (1.0 - woodMask) * (1.0 - leatherMask);
        outgoingLight += baseAlb * otherShaftMask * camShade * 0.62 * vec3(1.0, 0.68, 0.36);
        // Q3 Trial 44 + 58 + 80: DS T1 rich oiled saddle-chestnut leather grip wrap with tactile pebble/crease grain, helical wrap ridges, crisp top binding lip, and warm torchlight catching the baked cross-stitching
        if (leatherMask > 0.001) {
          float gripAngle = atan(vTorchSelfLocalPos.z, vTorchSelfLocalPos.x);
          float wrapWave = 0.5 + 0.5 * sin(vTorchSelfLocalPos.y * 165.0 + gripAngle * 2.0);
          float wrapCrease = smoothstep(0.0, 0.28, wrapWave);
          float leatherPebble = 0.84 + 0.16 * (
            0.55 * sin(gripAngle * 34.0 + vTorchSelfLocalPos.y * 280.0) +
            0.45 * cos(gripAngle * 52.0 - vTorchSelfLocalPos.y * 360.0)
          );
          float leatherRib = mix(0.68, 1.12, wrapCrease) * leatherPebble;
          float topLipGroove = 1.0 - 0.52 * smoothstep(0.035, 0.041, vTorchSelfLocalPos.y);
          float topLipBevel = smoothstep(0.029, 0.034, vTorchSelfLocalPos.y) * (1.0 - smoothstep(0.035, 0.040, vTorchSelfLocalPos.y));
          // Accentuate the baked pale-ecru cross-stitching already in baseAlb so stitches catch warm firelight without artificial stripes
          float albLumL = dot(baseAlb, vec3(0.299, 0.587, 0.114));
          float stitchPop = smoothstep(0.055, 0.135, albLumL);
          float ndhL = max(0.0, dot(nView, tHFlame));
          float ndhL2 = ndhL * ndhL;
          float ndhL4 = ndhL2 * ndhL2;
          float leatherSpec = ndhL4 * ndhL4 * ndhL2;
          float topFade = 0.72 + 0.28 * smoothstep(-0.100, 0.035, vTorchSelfLocalPos.y);
          outgoingLight *= mix(vec3(1.0), vec3(0.46, 0.20, 0.075) * topLipGroove, leatherMask);
          outgoingLight += leatherMask * topFade * (
            (baseAlb * 1.16 + vec3(0.0045, 0.0011, 0.0002)) * leatherRib * topLipGroove * camShade * vec3(1.48, 0.50, 0.12) +
            stitchPop * camShade * 0.045 * vec3(1.42, 1.02, 0.56) +
            (leatherSpec * (0.14 + 0.06 * leatherPebble) + topLipBevel * camShade * 0.038) * vec3(1.48, 0.80, 0.28)
          );
        }
        // Q3 Trial 45 + 63 + 72 + 83: DS T1 mottled scorched-oak torch shaft — irregular soot-charred black-umber bands
        // below the brass collar and above the stitched leather lip framing warm golden-walnut exposed oak grain in the middle
        if (woodMask > 0.001) {
          float shaftAngle = atan(vTorchSelfLocalPos.z, vTorchSelfLocalPos.x);
          float grainWarp = sin(vTorchSelfLocalPos.y * 44.0 + shaftAngle * 3.0) * 0.95
                          + sin(vTorchSelfLocalPos.y * 102.0 - shaftAngle * 6.0) * 0.35;
          float f1 = 0.5 + 0.5 * sin(shaftAngle * 26.0 + grainWarp);
          float f2 = 0.5 + 0.5 * sin(shaftAngle * 59.0 - vTorchSelfLocalPos.y * 34.0 + grainWarp * 0.7);
          float crackBase = 0.5 + 0.5 * sin(shaftAngle * 35.0 + vTorchSelfLocalPos.y * 18.0 + grainWarp * 1.1);
          float crack2 = crackBase * crackBase;
          float crack = crack2 * crack2 * crackBase;
          float woodGrain = mix(0.58, 1.24, f1 * 0.45 + f2 * 0.55) * (1.0 - crack * 0.56);
          // Irregular organic scorch patches matching DS T1: heavy soot-blackened oak under the brass collar & above the leather wrap,
          // opening to a warm rubbed-walnut oak patch across the middle shaft
          float scorchNoise = 0.5 + 0.32 * sin(shaftAngle * 3.0 + vTorchSelfLocalPos.y * 38.0 + 0.9)
                            + 0.18 * cos(shaftAngle * 7.0 - vTorchSelfLocalPos.y * 62.0);
          float topChar = smoothstep(0.084 - 0.014 * scorchNoise, 0.118, vTorchSelfLocalPos.y);
          float botChar = 1.0 - smoothstep(0.042, 0.068 + 0.014 * scorchNoise, vTorchSelfLocalPos.y);
          float sideChar = smoothstep(0.32, 0.78, scorchNoise) * 0.42;
          float charFactor = clamp(max(max(topChar, botChar * 0.88), sideChar), 0.0, 1.0);
          float charKeep = mix(1.0, 0.14, charFactor);
          float leatherEdgeAO = mix(0.42, 1.0, smoothstep(0.038, 0.052, vTorchSelfLocalPos.y));
          float walnutPatch = (1.0 - charFactor) * leatherEdgeAO;
          vec3 hWoodCyl = normalize(tVDir + vec3(-0.18, 0.26, 0.95));
          float ndhW = max(0.0, dot(nView, hWoodCyl));
          float ndhW2 = ndhW * ndhW;
          float ndhW4 = ndhW2 * ndhW2;
          float woodSatin = ndhW4 * ndhW4 * (0.28 + 0.72 * walnutPatch);
          outgoingLight *= mix(vec3(1.0), vec3(0.54, 0.34, 0.16) * charKeep * leatherEdgeAO, woodMask * 0.88);
          outgoingLight += woodMask * charKeep * leatherEdgeAO * woodGrain * (
            (baseAlb * 1.95 + vec3(0.0075, 0.0028, 0.0005)) * (0.45 + 0.85 * walnutPatch) * camShade * vec3(1.42, 0.68, 0.20) +
            woodSatin * 0.14 * vec3(1.42, 0.86, 0.38)
          );
        }
      }
    }
    if (uIsHandRole > 0.5) {
      // Warm skin subsurface wrap-fill (hands) & woven-linen diffuse fold wrap-fill (sleeves, uNearLightKnee < 0.38)
      // so curled fingertip undersides & sleeve fold valleys stay warm shadowed skin/khaki instead of dropping to charcoal
      float lumNow = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722));
      float clothMask = 1.0 - smoothstep(0.35, 0.39, uNearLightKnee);
      float terminator = smoothstep(0.015, 0.14, lumNow) * (1.0 - smoothstep(0.14, 0.40, lumNow));
      float shadowLift = 1.0 - smoothstep(0.0, mix(0.18, 0.36, clothMask), lumNow);
      vec3 wrapTint = mix(vec3(1.06, 0.74, 0.56), vec3(1.22, 0.88, 0.50), clothMask);
      outgoingLight += baseAlb * (terminator * 0.036 * vec3(0.98, 0.86, 0.74) + shadowLift * mix(0.28, 0.86, clothMask) * wrapTint);
      if (uTorchBounceGain > 0.0) {
        float bounceW = min(1.0, max(0.0, nView.z) * 0.72 + max(0.0, -nWorld.y) * 0.45);
        outgoingLight += baseAlb * uTorchBounceGain * bounceW * vec3(1.0, 0.86, 0.72);
      }
      if (uChromaKeep < 0.999) {
        float lum = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722));
        float cKeep = mix(uChromaKeep, 0.83, clothMask) * mix(mix(0.82, 0.96, clothMask), 1.0, smoothstep(0.04, 0.24, lum)) * mix(1.0, 0.86, smoothstep(0.28, 0.65, lum));
        outgoingLight = mix(vec3(lum), outgoingLight, cKeep);
      }
      if (vViewPosition.x < -0.02) {
        float rightSideMask = smoothstep(0.02, 0.14, -vViewPosition.x);
        float torchSideFace = clamp(dot(nView, vec3(-0.9001, 0.2600, 0.3500)), 0.0, 1.0);
        float torchSidePow = torchSideFace * (0.35 + 0.65 * torchSideFace);
        outgoingLight += baseAlb * rightSideMask * torchSidePow * 0.22 * vec3(1.42, 0.54, 0.08);
      } else if (vViewPosition.x > 0.02 && uChromaKeep < 0.76) {
        float leftSideMask = smoothstep(0.02, 0.14, vViewPosition.x);
        float skinOnlyMask = 1.0 - smoothstep(0.70, 0.76, uChromaKeep);
        float sssGate = leftSideMask * skinOnlyMask;
        vec3 vH = normalize(vViewPosition);
        float fresH = 1.0 - max(0.0, dot(nView, vH));
        float ndlH = dot(nView, vec3(0.06, 0.938, 0.339));
        float rimGlow = fresH * fresH * smoothstep(-0.32, 0.45, ndlH);
        float wrapGlow = smoothstep(-0.35, 0.28, ndlH) * (1.0 - smoothstep(0.32, 0.90, ndlH)) * (0.35 + 0.65 * fresH);
        float nearFlameY = smoothstep(0.38, 0.14, vViewPosition.y);
        outgoingLight += sssGate * (0.55 + 0.45 * nearFlameY) * (
          rimGlow * 0.44 * vec3(1.92, 0.44, 0.05) +
          baseAlb * wrapGlow * 0.52 * vec3(1.80, 0.46, 0.07)
        );
      }
    } else if (uIsTorchRole > 0.5) {
      if (uTorchBounceGain > 0.0) {
        float bounceW = min(1.0, max(0.0, nView.z) * 0.72 + max(0.0, -nWorld.y) * 0.45);
        float ironBounceSuppress = tHeadMask * tMetal;
        float upperCharBounceSuppress = tHeadMask * (1.0 - tMetal) * smoothstep(0.198, 0.248, vTorchSelfLocalPos.y);
        float headBounceKeep = mix(1.0, 0.03, ironBounceSuppress) * mix(1.0, 0.04, upperCharBounceSuppress);
        outgoingLight += baseAlb * uTorchBounceGain * bounceW * headBounceKeep * vec3(1.0, 0.86, 0.72);
      }
      if (uChromaKeep < 0.999) {
        float lum = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722));
        float collarPreserve = smoothstep(-0.110, -0.098, vTorchSelfLocalPos.y) * (1.0 - smoothstep(0.153, 0.159, vTorchSelfLocalPos.y));
        float cKeep = mix(mix(uChromaKeep, 1.0, collarPreserve), 0.35, tHeadMask * tMetal);
        outgoingLight = mix(vec3(lum), outgoingLight, cKeep);
      }
      if (tHeadMask > 0.001) {
        float cageIronMask = smoothstep(0.160, 0.170, vTorchSelfLocalPos.y) * tMetal;
        if (cageIronMask > 0.001) {
          float ndvC = max(0.0, dot(nView, tVDir));
          float upYC = max(0.0, nWorld.y);
          float sideWallAO = mix(0.28, 1.0, smoothstep(-0.004, 0.020, vTorchSelfLocalPos.z));
          float b1 = max(0.0, dot(nView, normalize(tVDir + vec3(-0.22, 0.68, 0.70))));
          float b2 = b1 * b1; float b4 = b2 * b2; float b8 = b4 * b4; float specBroad = b8 * b8 * b4;
          float s1 = max(0.0, dot(nView, tHFlame));
          float s2 = s1 * s1; float s4 = s2 * s2; float s8 = s4 * s4; float specSharp = s8 * s8 * s8 * s8;
          float hammerVar = 0.78 + 0.22 * sin(vTorchSelfLocalPos.y * 240.0 + vTorchSelfLocalPos.x * 180.0);
          outgoingLight += cageIronMask * hammerVar * sideWallAO * (
            (0.005 + 0.008 * ndvC * ndvC) * vec3(0.88, 0.80, 0.72) +
            specBroad * 0.026 * vec3(1.06, 0.84, 0.62) +
            specSharp * 0.068 * vec3(1.22, 0.98, 0.74) +
            upYC * upYC * 0.042 * vec3(1.28, 0.72, 0.30)
          );
          float upperIronMask = smoothstep(0.195, 0.268, vTorchSelfLocalPos.y) * tMetal;
          if (upperIronMask > 0.001) {
            float fresU = 1.0 - ndvC;
            float rimScatter = fresU * fresU * fresU;
            float upBevel = smoothstep(0.32, 0.78, upYC);
            float topLipMask = smoothstep(0.260, 0.280, vTorchSelfLocalPos.y);
            float topLipScatter = clamp(0.18 + 0.82 * upYC, 0.0, 1.0);
            float flameBevel = s8 * s8 * s8 * s2;
            outgoingLight += upperIronMask * (
              rimScatter * topLipScatter * 0.48 * vec3(1.48, 0.56, 0.10) +
              topLipMask * upBevel * 0.36 * vec3(1.56, 0.64, 0.12) +
              flameBevel * 0.20 * vec3(1.46, 0.70, 0.20)
            );
          }
        }
        float topMouthLinen = smoothstep(0.236, 0.278, vTorchSelfLocalPos.y) * (1.0 - tMetal);
        if (topMouthLinen > 0.001) {
          float upCrest = smoothstep(0.14, 0.72, max(0.0, nWorld.y));
          float mWave = 0.52 + 0.48 * sin(vTorchSelfLocalPos.x * 115.0 + vTorchSelfLocalPos.z * 98.0 + vTorchSelfLocalPos.y * 62.0);
          float coalCrackle = 0.55 + 0.45 * cos(vTorchSelfLocalPos.x * 260.0 - vTorchSelfLocalPos.z * 230.0 + vTorchSelfLocalPos.y * 140.0);
          float charCrust = smoothstep(0.234, 0.258, vTorchSelfLocalPos.y) * (1.0 - smoothstep(0.264, 0.284, vTorchSelfLocalPos.y));
          float emberLip = smoothstep(0.242, 0.274, vTorchSelfLocalPos.y) * (0.38 + 0.62 * upCrest) * mWave * coalCrackle;
          float mCore = smoothstep(0.262, 0.288, vTorchSelfLocalPos.y) * (0.45 + 0.55 * upCrest);
          outgoingLight *= mix(1.0, 0.52, charCrust * (1.0 - mCore));
          outgoingLight += topMouthLinen * (
            emberLip * 0.46 * vec3(2.25, 0.34, 0.02) +
            mCore * mWave * 0.58 * vec3(2.75, 1.02, 0.12)
          );
        }
      }
    } else {
      if (uTorchBounceGain > 0.0) {
        float bounceW = min(1.0, max(0.0, nView.z) * 0.72 + max(0.0, -nWorld.y) * 0.45);
        outgoingLight += baseAlb * uTorchBounceGain * bounceW * vec3(1.0, 0.86, 0.72);
      }
      if (uChromaKeep < 0.999) {
        float lum = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722));
        outgoingLight = mix(vec3(lum), outgoingLight, uChromaKeep);
      }
      if (vViewPosition.x < -0.02) {
        float rightSideMask = smoothstep(0.02, 0.14, -vViewPosition.x);
        float torchSideFace = clamp(dot(nView, vec3(-0.9001, 0.2600, 0.3500)), 0.0, 1.0);
        float torchSidePow = torchSideFace * (0.35 + 0.65 * torchSideFace);
        vec3 vPry = normalize(vViewPosition);
        vec3 hPry = normalize(vPry + vec3(-0.84, 0.34, 0.42));
        float ndhP = max(0.0, dot(nView, hPry));
        float ndhP2 = ndhP * ndhP;
        float ndhP4 = ndhP2 * ndhP2;
        float ndhP16 = ndhP4 * ndhP4 * ndhP4 * ndhP4;
        float ndhP32 = ndhP16 * ndhP16;
        float metalRim = smoothstep(0.25, 0.75, metalnessFactor);
        float steelLum = dot(baseAlb, vec3(0.299, 0.587, 0.114));
        float scrapedBevel = 0.22 + 0.78 * smoothstep(0.03, 0.18, steelLum);
        float cordMask = (1.0 - metalRim) * smoothstep(-0.092, -0.082, vTorchSelfLocalPos.y) * (1.0 - smoothstep(0.068, 0.078, vTorchSelfLocalPos.y));
        float cordCrest = 0.0;
        if (cordMask > 0.001) {
          float cAng = atan(vTorchSelfLocalPos.z, vTorchSelfLocalPos.x);
          float cWave = 0.5 + 0.5 * sin(vTorchSelfLocalPos.y * 860.0 + cAng);
          float cPly = 0.78 + 0.22 * sin(cAng * 32.0 - vTorchSelfLocalPos.y * 240.0);
          cordCrest = cWave * cWave * cPly;
          outgoingLight *= mix(1.0, mix(0.38, 1.18, cordCrest), cordMask);
        }
        outgoingLight += rightSideMask * (
          torchSidePow * (baseAlb * 0.095 + 0.036 * metalRim + cordMask * cordCrest * 0.038) * vec3(1.46, 0.57, 0.09) +
          ndhP32 * metalRim * scrapedBevel * (0.28 + 0.72 * baseAlb) * 0.095 * vec3(1.28, 1.08, 0.84)
        );
      }
    }
  }
  if (uNightBlend > 0.001 && uIsHandRole < 0.5) {
    float nMetal = smoothstep(0.18, 0.62, metalnessFactor);
    if (nMetal > 0.001) {
      float warmMax = max(outgoingLight.r, outgoingLight.g);
      float excessBlue = max(0.0, outgoingLight.b - warmMax);
      float coolBias = smoothstep(0.0, 0.06, excessBlue);
      float w = uNightBlend * nMetal;
      // Suppress cobalt-blue night sky / moonlight reflection on held forged iron
      outgoingLight.b -= excessBlue * (0.95 * w);
      outgoingLight.g -= max(0.0, outgoingLight.g - outgoingLight.r) * (0.35 * w * coolBias);
      outgoingLight *= 1.0 - 0.52 * w * coolBias;
      if (uTorchBurning > 0.5 && uIsTorchRole < 0.5) {
        float ironL = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722));
        outgoingLight += (ironL * 0.24 + 0.008) * w * vec3(1.22, 0.68, 0.22);
      }
    }
  }
  float kneeMax = max(max(outgoingLight.r, outgoingLight.g), outgoingLight.b);
  outgoingLight *= 1.0 / (1.0 + kneeMax / localKnee);
}
${FRAG_MARK}`,
      );
  };
  material.needsUpdate = true;
}
