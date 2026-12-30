// Shared PBR material palette for Area 2 (The canyon and the tomb front).
// Calibrated to config/look.json and kit/04-LOOK.md (bare carved sandstone, red layered cliff,
// dark water-worn canyon rock, rippled sunset sand, aged green-bronze seal seat, drifting sand wisps).

import * as THREE from 'three';
import type { FrontTextureAtlas } from './textures';

export interface FrontMaterials {
  readonly carvedSandstone: THREE.MeshStandardMaterial;
  readonly carvedReliefLight: THREE.MeshStandardMaterial;
  readonly weatheredStepStone: THREE.MeshStandardMaterial;
  readonly layeredRedCliff: THREE.MeshBasicMaterial;
  readonly canyonRock: THREE.MeshBasicMaterial;
  readonly looseBoulderRock: THREE.MeshStandardMaterial;
  readonly rippledSand: THREE.MeshBasicMaterial;
  readonly agedBronze: THREE.MeshStandardMaterial;
  readonly sandWisp: THREE.MeshLambertMaterial;
  readonly exitHaze: THREE.MeshBasicMaterial;
  readonly sandDriftsLambert: THREE.MeshLambertMaterial;
  readonly dispose: () => void;
}

/**
 * Reads Escape's live exterior night blend (`0` daylight .. `1` full night) published on
 * `scene.userData.escapeNightBlend` by `src/world/escape/nightSky.ts` (Ruling 538gg).
 */
export function readFrontEscapeNightBlend(root: THREE.Object3D | null | undefined): number {
  if (!root) return 0;
  let cur: THREE.Object3D = root;
  while (cur.parent) cur = cur.parent;
  const ud = (cur.userData as { escapeNightBlend?: unknown } | undefined)?.escapeNightBlend;
  if (typeof ud === 'number' && Number.isFinite(ud)) {
    return Math.min(1, Math.max(0, ud));
  }
  return 0;
}

const SAND_WISP_DAY_COLOR = new THREE.Color(0xf8e5c4);
const SAND_WISP_NIGHT_COLOR = new THREE.Color(0xa8bad4);
const SAND_WISP_DAY_EMISSIVE = new THREE.Color(0x362816);
const SAND_WISP_NIGHT_EMISSIVE = new THREE.Color(0x3e4b63);
const SAND_WISP_DAY_OPACITY = 0.34;
const SAND_WISP_NIGHT_OPACITY = 0.16;

/**
 * Syncs `uFrontNightBlend` on a material hooked with `applyFrontCanyonShadow(..., 'facade')`.
 */
export function setFrontMaterialNightBlend(mat: THREE.Material | null | undefined, blend: number): void {
  if (!mat) return;
  const uniform = mat.userData?.frontNightBlendUniform as { value: number } | undefined;
  if (uniform) {
    uniform.value = Math.min(1, Math.max(0, blend));
  }
}

/**
 * Grades the Tomb Front brow-cornice sand wisps (`front_sand_wisp`) from warm sunlit sand
 * (`blend = 0`, unchanged) to subtle cool moonlit silver-dust veils at Escape night (`blend = 1`)
 * so they never darken into soot-like vertical bars against the moonlit cornice (F9).
 */
export function setFrontSandWispNightBlend(
  mat: THREE.MeshLambertMaterial | null | undefined,
  blend: number,
): void {
  if (!mat) return;
  const b = Math.min(1, Math.max(0, blend));
  mat.color.lerpColors(SAND_WISP_DAY_COLOR, SAND_WISP_NIGHT_COLOR, b);
  mat.emissive.lerpColors(SAND_WISP_DAY_EMISSIVE, SAND_WISP_NIGHT_EMISSIVE, b);
  mat.opacity = SAND_WISP_DAY_OPACITY + (SAND_WISP_NIGHT_OPACITY - SAND_WISP_DAY_OPACITY) * b;
}

/**
 * Injects deterministic world-space S02 diagonal canyon shadow (cutting across the upper-left frieze,
 * left colossus torso, and lower sun-disc door) plus the foreground canyon-mouth floor shadow
 * with zero extra lights and zero extra draw calls.
 * When `nightGrade === 'facade'`, also fades out the daytime sun tint/shadow and applies Escape's
 * cool moonlit blue-grey rock grade as `scene.userData.escapeNightBlend` ramps `0 -> 1` (Ruling 538gg).
 */
export function applyFrontCanyonShadow(
  mat: THREE.MeshStandardMaterial | THREE.MeshLambertMaterial,
  mode: 'unified' | 'door' | 'canyonShadowOnly' | 'sandFloor' = 'door',
  nightGrade: 'none' | 'facade' = 'none',
): void {
  const isUnified = mode === 'unified';
  const isDoor = mode === 'door';
  const isSandFloor = mode === 'sandFloor';
  const hasFacadeNight = nightGrade === 'facade';
  const hasNightUniform = hasFacadeNight || isSandFloor;
  const nightBlendUniform = hasNightUniform ? { value: 0 } : null;
  if (nightBlendUniform) {
    mat.userData.frontNightBlendUniform = nightBlendUniform;
  }
  const prevCacheKey = mat.customProgramCacheKey?.bind(mat);
  const tag = hasFacadeNight ? `_front_canyon_${mode}_night_v6` : `_front_canyon_${mode}_v4`;
  mat.customProgramCacheKey = () => `${prevCacheKey ? prevCacheKey() : mat.type}${tag}`;
  const needsWorldNormal = isUnified || hasFacadeNight;
  mat.onBeforeCompile = (shader) => {
    if (nightBlendUniform) {
      shader.uniforms.uFrontNightBlend = nightBlendUniform;
    }
    const vertSandDriftHelper = isUnified
      ? `
float frontVertHash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float frontVertNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(frontVertHash(i), frontVertHash(i + vec2(1.0, 0.0)), u.x),
    mix(frontVertHash(i + vec2(0.0, 1.0)), frontVertHash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}`
      : '';
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vFrontWorldPos;${needsWorldNormal ? '\nvarying vec3 vFrontWorldNormal;' : ''}${isUnified ? `\nattribute float aFrontSand;\nvarying float vFrontSand;\nvarying vec4 vFrontSandDrift;${vertSandDriftHelper}` : ''}`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vFrontWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;${needsWorldNormal ? '\nvFrontWorldNormal = normalize(mat3(modelMatrix) * normal);' : ''}${isUnified ? '\nvFrontSand = aFrontSand;\nif (aFrontSand > 0.5) { float vDriftN = frontVertNoise(vec2(vFrontWorldPos.x * 0.85 + 3.1, vFrontWorldPos.z * 0.62 - 1.7)); vFrontSandDrift = vec4(vDriftN, 0.68 + 0.32 * sin(vFrontWorldPos.x * 1.9 - vFrontWorldPos.z * 1.4 + 0.7), 0.5 + 0.5 * sin(vFrontWorldPos.x * 1.45 + vFrontWorldPos.z * 0.92 + vDriftN * 3.1), (vDriftN - 0.5) * 4.2 + sin(vFrontWorldPos.x * 1.35 + vFrontWorldPos.z * 0.65) * 1.25); } else { vFrontSandDrift = vec4(0.5); }' : ''}`,
      );

    const surfaceDetailGlsl = isUnified
      ? `  float ripple = 0.0;
  if (vFrontSand > 1.5) {
    // Weathered laid sandstone flagstones: per-slab mineral tone, warm stone grain, hairline cracks,
    // crisp raking-sun chipped bevel catchlights, leeward riser shadow, and wind-blown sand skirt.
    vec3 fn = normalize(vFrontWorldNormal);
    vec2 fp = vec2(wx * 9.2, wz * 9.2);
    float nSlab = frontStoneNoise(fp);
    float nFine = 0.5 + 0.5 * frontFastSin(wx * 21.5 - wz * 17.3 + nSlab * 5.2);
    float slabTone = frontFastSin(floor(wx * 2.15 + 0.35) * 5.3 + floor(wz * 1.85) * 7.1) * 0.11;
    float hairCrack = clamp((abs(frontFastSin(wx * 11.5 + wz * 6.8 + nSlab * 3.1)) - 0.910) * 13.1579, 0.0, 1.0) * 0.28;
    float chipPit = clamp((0.23 - nFine) * 5.0, 0.0, 1.0) * 0.28;
    // Raking-sun bevel lighting (upper-left sun: sunward -X/+Y/-Z bevels catch warm light; leeward +X/+Z darken)
    float bevelMask = clamp((0.968 - fn.y) * 2.13675, 0.0, 1.0);
    float bevelSun = clamp(-fn.x * 0.72 - fn.z * 0.54 + fn.y * 0.38, -0.74, 0.78) * bevelMask;
    float jointCreviceAO = clamp((0.86 - fn.y) * 2.08333, 0.0, 1.0) * 0.28;
    // Wind-blown sand-dust streaks, bevel mortar fill & diagonal aeolian drift tongues sweeping across lower bevels and outer apron slabs
    float apronEdge = clamp((abs(wx) - 0.50) * 1.35 + max(0.0, wz - 2.85) * 0.78, 0.0, 1.0);
    float windStreak = 0.5 + 0.5 * frontFastSin(wz * 16.0 - wx * 6.2 + nSlab * 2.4);
    float windTongue = clamp((vFrontSandDrift.x * 0.56 + nSlab * 0.28 + windStreak * 0.16 - 0.40) * 2.17391, 0.0, 1.0) * (0.30 + apronEdge * 0.74);
    float sandDust = clamp(bevelMask * 0.64 + windTongue * 0.76, 0.0, 0.92);
    float slabShade = (0.95 + slabTone + (nSlab - 0.5) * 0.30 + (nFine - 0.5) * 0.18 + bevelSun * 0.76)
                    * (1.0 - hairCrack - chipPit - jointCreviceAO);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * vec3(1.22, 1.07, 0.85) + vec3(0.024, 0.017, 0.008), sandDust * 0.56);
    stoneMod *= mix(clamp(slabShade, 0.50, 1.42), 1.16, sandDust * 0.44);
  } else if (vFrontSand > 0.5) {
    // Authentic wind-blown desert sand ripples: bifurcating crests, asymmetric lee/windward profile, and wind-scoured smooth patches
    // Low-frequency macro drift hoisted to vertex shader (vFrontSandDrift) to eliminate 4 per-pixel hashes on every floor pixel
    float nDrift = vFrontSandDrift.x;
    float p1 = wz * 13.8 + wx * 2.35 + vFrontSandDrift.w;
    // Asymmetric aeolian ripple (sharper crest, broader trough via quadratic wave shaping)
    float s1 = frontFastSin(p1);
    float rMain = s1 + 0.24 * (s1 * s1 - 0.5);
    // Secondary cross-wind ripple set (parabolic crest wave, zero trig) creates natural Y-forks and broken crests
    float p2 = wz * 2.93 - wx * 0.50 + nDrift * 0.67;
    float t2 = abs(fract(p2) * 2.0 - 1.0);
    float rFork = 1.0 - 2.0 * t2 * t2;
    float patchFade = clamp(0.42 + nDrift * 0.78, 0.24, 1.15);
    ripple = (rMain * 0.68 + rFork * 0.32) * patchFade;
    if (wz > 3.2 && wz < 7.2) {
      // Grounding contact shadows on the court sand tightly hugging the visible foreground framing boulders
      vec2 b0 = (vec2(wx, wz) - vec2(-1.58, 3.88)) / vec2(0.42, 0.34);
      vec2 b1 = (vec2(wx, wz) - vec2(-1.11, 4.77)) / vec2(0.28, 0.22);
      vec2 b2 = (vec2(wx, wz) - vec2(-1.28, 6.40)) / vec2(0.32, 0.26);
      vec2 b3 = (vec2(wx, wz) - vec2(1.22, 6.25)) / vec2(0.32, 0.26);
      float d2 = min(min(dot(b0, b0), dot(b1, b1)), min(dot(b2, b2), dot(b3, b3)));
      stoneMod *= mix(0.42, 1.0, clamp((d2 - 0.38) * 1.2987, 0.0, 1.0));
    } else if (wz > 9.5 && wz < 12.6) {
      // Softly feathered grounding contact shadows on canyon sand hugging the reverse-view canyon-mouth pebbles (Rocks 5, 6, 7, 8)
      vec2 r5 = (vec2(wx, wz) - vec2(-0.90, 10.60)) / vec2(0.38, 0.32);
      vec2 r6 = (vec2(wx, wz) - vec2(-0.90, 11.20)) / vec2(0.74, 0.62);
      vec2 r7 = (vec2(wx, wz) - vec2(0.90, 10.80)) / vec2(0.44, 0.38);
      vec2 r8 = (vec2(wx, wz) - vec2(-1.00, 11.60)) / vec2(0.34, 0.28);
      float d2 = min(min(dot(r5, r5), dot(r6, r6)), min(dot(r7, r7), dot(r8, r8)));
      float coreAO = mix(0.58, 1.0, clamp((d2 - 0.14) * 1.04167, 0.0, 1.0));
      float penumbraAO = mix(0.84, 1.0, clamp((d2 - 0.35) * 0.38462, 0.0, 1.0));
      stoneMod *= coreAO * penumbraAO;
    }
  } else if (wz < 2.2) {
    float grainA = frontFastSin(wx * 11.7 + wy * 9.3) * frontFastSin(wx * 17.3 - wy * 13.1 + 1.5707963);
    stoneMod *= 1.0 + grainA * 0.055;
    float colDistX = abs(abs(wx) - 1.57);
    if (wz > 0.64 && wy < 2.55 && colDistX < 0.76) {
      float colMask = clamp((0.76 - colDistX) * 10.0, 0.0, 1.0)
                    * clamp((wz - 0.64) * 7.14286, 0.0, 1.0)
                    * clamp((2.55 - wy) * 5.88235, 0.0, 1.0);
      vec3 cn = vFrontWorldNormal;
      vec2 cp = vec2(wx * 16.0 + wz * 11.0, wy * 16.0);
      float nStone = frontStoneNoise(cp);
      float nMicro = frontStoneNoise(cp * 2.9 + vec2(wz * 27.0, wx * 19.0));
      float strataCrack = clamp((abs(frontFastSin(wy * 10.5 + nStone * 2.2 + wx * 0.8)) - 0.90) * 10.8696, 0.0, 1.0) * 0.20;
      float collarAO = max(0.0, 1.0 - abs(wy - 1.26) * 7.1) * clamp((0.34 - colDistX) * 5.5, 0.0, 1.0) * 0.24;
      float waistAO = max(0.0, 1.0 - abs(wy - 0.52) * 16.6) * clamp((0.44 - colDistX) * 8.3, 0.0, 1.0) * 0.28;
      float nemesMask = clamp((colDistX - 0.12) * 20.0, 0.0, 1.0) * clamp((0.38 - colDistX) * 14.2, 0.0, 1.0)
                      * clamp((wy - 1.16) * 12.5, 0.0, 1.0) * clamp((1.92 - wy) * 12.5, 0.0, 1.0)
                      * clamp((wz - 0.88) * 10.0, 0.0, 1.0);
      float nemesStripe = clamp((frontFastSin(wy * 54.0 + colDistX * 10.0) + 0.15) * 1.66, 0.0, 1.0) * 0.34 * nemesMask;
      float faceMask = clamp((0.18 - colDistX) * 18.0, 0.0, 1.0) * clamp((wy - 1.44) * 16.6, 0.0, 1.0)
                     * clamp((1.90 - wy) * 16.6, 0.0, 1.0) * clamp((wz - 0.94) * 10.0, 0.0, 1.0);
      float thronePanelAO = clamp((colDistX - 0.42) * 16.6, 0.0, 1.0) * clamp((0.56 - colDistX) * 16.6, 0.0, 1.0)
                          * clamp((0.14 - wy) * 10.0, 0.0, 1.0) * clamp((wz - 0.60) * 8.3, 0.0, 1.0) * clamp((1.44 - wz) * 8.3, 0.0, 1.0)
                          * clamp((0.55 - abs(cn.x)) * 2.5, 0.0, 1.0) * 0.34;
      float patinaMask = 1.0 - faceMask * 0.72;
      float microPit = clamp((0.28 - nMicro) * 3.8, 0.0, 1.0) * 0.28 * patinaMask;
      float chiselMark = clamp((abs(frontFastSin(wx * 22.0 + wy * 15.0 + nStone * 2.1)) - 0.72) * 3.6, 0.0, 1.0)
                       * clamp((0.54 - nMicro) * 2.6, 0.0, 1.0) * 0.14 * patinaMask;
      float speckLit = clamp((nMicro - 0.74) * 4.2, 0.0, 1.0) * 0.13 * patinaMask;
      float pitDark = clamp((0.24 - nStone) * 5.2, 0.0, 1.0) * 0.28 + microPit + chiselMark + strataCrack + collarAO + waistAO
                    + nemesStripe + thronePanelAO;
      float underAO = clamp((0.32 - cn.y) * 1.25, 0.0, 1.0) * 0.54;
      float sideAO = clamp((0.46 - cn.z) * 1.39, 0.0, 1.0) * 0.36;
      float rakingKing = clamp(-cn.x * 0.52 + cn.y * 0.44 + cn.z * 0.24, -0.34, 0.52) * 0.22;
      float planeLit = clamp(cn.y * 0.52 + cn.z * 0.36, 0.0, 1.0) * 0.14 + rakingKing + speckLit;
      float plinthBaseY = wx < 0.0 ? -0.41 : -0.16;
      float plinthDustBand = clamp((plinthBaseY + 0.10 - wy) * 3.5, 0.0, 1.0)
                           * clamp((wz - 0.55) * 2.8, 0.0, 1.0) * (0.50 + 0.50 * nStone);
      float upCatch = clamp((cn.y - 0.16) * 1.9, 0.0, 1.0);
      float creaseCatch = clamp(cn.y * 0.60 + cn.z * 0.55 + 0.25, 0.0, 1.0);
      float lapDust = max(0.0, 1.0 - abs(wy - 0.46) * 3.4) * clamp((0.56 - colDistX) * 2.5, 0.0, 1.0) * clamp((wz - 0.86) * 3.5, 0.0, 1.0);
      float elbowCrookDust = max(0.0, 1.0 - abs(wy - 0.72) * 4.4) * clamp((colDistX - 0.22) * 7.5, 0.0, 1.0)
                           * clamp((0.56 - colDistX) * 5.0, 0.0, 1.0) * clamp((wz - 0.82) * 4.2, 0.0, 1.0);
      float lapCreaseDust = max(0.0, 1.0 - abs(wy - 0.54) * 5.6) * clamp((0.46 - colDistX) * 3.2, 0.0, 1.0) * clamp((wz - 0.88) * 4.2, 0.0, 1.0);
      float torsoVeil = max(0.0, 1.0 - abs(wy - 0.92) * 2.4) * clamp((0.36 - colDistX) * 3.6, 0.0, 1.0)
                      * clamp((wz - 0.92) * 4.5, 0.0, 1.0) * clamp(nStone * 1.35 - 0.30, 0.0, 1.0) * (wx < 0.0 ? 0.34 : 0.10);
      float shoulderDust = max(0.0, 1.0 - abs(wy - 1.28) * 4.2) * clamp((colDistX - 0.10) * 6.0, 0.0, 1.0) * clamp((0.60 - colDistX) * 4.0, 0.0, 1.0);
      float crownDust = max(0.0, 1.0 - abs(wy - 1.98) * 4.2) * clamp((0.48 - colDistX) * 2.8, 0.0, 1.0);
      float throneShelfDust = max(0.0, 1.0 - abs(wy - 0.08) * 2.6) * clamp((colDistX - 0.20) * 4.5, 0.0, 1.0) * clamp((0.64 - colDistX) * 6.0, 0.0, 1.0);
      float lapCreviceAO = max(0.0, 1.0 - abs(wy - 0.48) * 12.0) * clamp((0.44 - colDistX) * 3.0, 0.0, 1.0) * 0.28;
      float shoulderCreviceAO = max(0.0, 1.0 - abs(wy - 1.24) * 16.0) * clamp((colDistX - 0.16) * 5.0, 0.0, 1.0) * clamp((0.54 - colDistX) * 7.0, 0.0, 1.0) * 0.22;
      float crownBaseAO = max(0.0, 1.0 - abs(wy - 1.88) * 18.0) * clamp((0.32 - colDistX) * 4.0, 0.0, 1.0) * 0.24;
      float leftShadeBoost = wx < 0.0 ? 1.0 : 0.45;
      float colDust = clamp(((lapDust * 0.68 + shoulderDust * 0.64 + crownDust * 0.58 + throneShelfDust * 0.54) * upCatch
                    + (elbowCrookDust * 0.50 + lapCreaseDust * 0.46 + torsoVeil) * creaseCatch * leftShadeBoost
                    + plinthDustBand * 0.44) * (0.62 + 0.38 * nStone), 0.0, 0.72) * colMask;
      float colRelief = (1.0 - underAO) * (1.0 - sideAO) * max(0.26, 1.0 - pitDark - lapCreviceAO - shoulderCreviceAO - crownBaseAO)
                      * (0.98 + (nStone - 0.5) * 0.20 + grainA * 0.09 + planeLit);
      colRelief = mix(colRelief, max(colRelief, 1.14), max(plinthDustBand * 0.60, colDust * 0.72));
      gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.98, 0.86, 0.64), colDust * 0.72);
      stoneMod *= mix(1.0, clamp(colRelief, 0.24, 1.30), colMask);
    } else if (abs(wx) > 2.00) {
      float ax = abs(wx);
      float pylonMask = clamp((ax - 2.00) * 5.555556, 0.0, 1.0);
      vec3 pn = vFrontWorldNormal;
      float pSide = wx >= 0.0 ? 1.7 : 0.0;
      float nPylonBed = frontStoneNoise(vec2(wx * 1.10 + wz * 1.50 + pSide, wy * 3.4));
      float nPylonFine = 0.5 + 0.5 * frontFastSin(wx * 9.6 + wz * 7.8 + wy * 28.5 + nPylonBed * 4.2 + pSide);
      float strataWarp = (nPylonBed - 0.5) * 0.16 + frontFastSin(wx * 0.85 + wz * 0.65 + pSide) * 0.08;
      float bedCoord = wy * 1.85 + frontFastSin(wy * 0.95 + pSide) * 0.24 + strataWarp;
      float bedId = floor(bedCoord);
      float bedPhase = fract(bedCoord) - 0.5;
      float blockCoord = (wx * 0.95 + wz * 1.15) * 0.82 + bedId * 0.417 + strataWarp * 0.35;
      float blockId = floor(blockCoord);
      float bedTone = (fract(bedId * 0.381966 + pSide * 0.19) - 0.5) * 0.24
                    + (fract(blockId * 0.618034 + bedId * 0.2718 + pSide * 0.31) - 0.5) * 0.18;
      float strataGroove = clamp((abs(bedPhase) - 0.415) * 14.5, 0.0, 1.0) * (0.46 + 0.22 * nPylonFine);
      float strataUndercut = clamp((bedPhase - 0.28) * 5.8, 0.0, 1.0) * (0.20 + 0.10 * nPylonFine);
      float strataLip = clamp((-bedPhase - 0.26) * 5.4, 0.0, 1.0) * (0.34 + 0.14 * nPylonBed);
      float vertJointPhase = abs(fract(blockCoord) - 0.5);
      float vertJoint = clamp((vertJointPhase - 0.455) * 24.0, 0.0, 1.0) * (0.28 + 0.16 * nPylonBed);
      float microLam = clamp((abs(fract(wy * 5.6 + strataWarp * 1.8) - 0.5) - 0.41) * 13.333333, 0.0, 1.0) * 0.19 * nPylonFine;
      float cleft = clamp((abs(frontFastSin(wx * 1.25 + wz * 0.95 - wy * 0.58 + nPylonBed * 2.6 + pSide)) - 0.940) * 20.408163, 0.0, 1.0)
                  * clamp((nPylonFine - 0.38) * 2.5, 0.0, 1.0) * 0.42;
      float bedCrack = clamp((0.18 - nPylonBed) * 7.142857, 0.0, 1.0) * 0.20 + strataGroove + strataUndercut + vertJoint + microLam + cleft;
      float innerCornerAO = clamp((2.62 - ax) * 1.666667, 0.0, 1.0) * clamp((1.22 - wz) * 0.961538, 0.0, 1.0) * 0.44;
      float outerWallAO = clamp((ax - 2.88) * 1.388889, 0.0, 1.0) * 0.40;
      float batterLit = clamp(pn.y * 0.46 - pn.x * 0.26 + pn.z * 0.28, -0.18, 0.85) * 0.26 + strataLip;
      float pylonRelief = max(0.26, 1.0 - bedCrack) * (1.0 - innerCornerAO) * (1.0 - outerWallAO)
                        * (0.96 + bedTone + (nPylonBed - 0.5) * 0.24 + (nPylonFine - 0.5) * 0.13 + grainA * 0.11 + batterLit);
      // Wind-packed golden sand collar & pale wind-scoured dust apron climbing the lowest pylon masonry course where the court drift meets both cheeks
      float pylonDriftH = 0.42 + 0.26 * clamp((wx + 0.6) * 0.45, 0.0, 1.0) + (nPylonBed - 0.5) * 0.16;
      float pylonSandCollar = clamp((pylonDriftH + 0.20 - wy) * 3.2, 0.0, 1.0) * pylonMask;
      float pylonSandApron = clamp((pylonDriftH + 0.62 - wy) * 1.4, 0.0, 1.0) * (0.52 + 0.48 * nPylonFine) * pylonMask;
      float pylonSandBlend = clamp(pylonSandCollar * 0.72 + pylonSandApron * 0.28, 0.0, 0.84);
      pylonRelief = mix(pylonRelief, max(pylonRelief, 1.04), pylonSandBlend * 0.58);
      gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * vec3(1.16, 1.06, 0.86) + vec3(0.055, 0.040, 0.020), pylonSandBlend * 0.64);
      stoneMod *= mix(1.0, clamp(pylonRelief, 0.28, 1.28), pylonMask);
    } else if (wz < 0.72 && wy < 3.16 && abs(wx) > 0.54) {
      // Recessed tomb-niche back wall behind both guardian colossi:
      // Raking upper-left sun casts a soft diagonal shadow from each colossus's sunburst crown, head & torso
      // down-and-right onto the sunlit carved wall, plus under-frieze soffit AO, pylon-niche corner AO & faint ashlar courses (SR2 02).
      float ax = abs(wx);
      float wallMask = clamp((0.72 - wz) * 5.0, 0.0, 1.0) * clamp((3.16 - wy) * 8.0, 0.0, 1.0) * clamp((ax - 0.54) * 10.0, 0.0, 1.0);
      float sx = wx >= 0.0 ? 1.57 : -1.57;
      vec2 dCrown = vec2((wx - (sx + 0.24)) * 2.0, (wy - 1.66) * 1.92);
      vec2 dTorso = vec2((wx - (sx + 0.22)) * 1.61, (wy - 0.82) * 1.22);
      float crownShadow = clamp((1.39 - dot(dCrown, dCrown)) * 0.78, 0.0, 1.0) * 0.42;
      float torsoShadow = clamp((1.35 - dot(dTorso, dTorso)) * 0.82, 0.0, 1.0) * 0.46;
      float friezeSoffitAO = clamp((wy - 2.82) * 3.12, 0.0, 1.0) * 0.38;
      float cornerAO = clamp((ax - 1.64) * 3.10, 0.0, 1.0) * 0.32 + clamp((0.76 - ax) * 5.80, 0.0, 1.0) * 0.28;
      float rowCoord = wy * 1.42;
      float rowId = floor(rowCoord);
      float rowPhase = fract(rowCoord) - 0.5;
      float hCourse = clamp((abs(rowPhase) - 0.442) * 28.0, 0.0, 1.0) * 0.36;
      float hLip = clamp((-rowPhase - 0.33) * 12.0, 0.0, 1.0) * 0.145;
      float colCoord = wx * 0.74 + mod(rowId, 2.0) * 0.5;
      float vCourse = clamp((abs(fract(colCoord) - 0.5) - 0.458) * 34.0, 0.0, 1.0) * 0.28;
      float jambGroove = clamp((0.026 - abs(ax - 0.725)) * 42.0, 0.0, 1.0) * clamp((3.04 - wy) * 6.0, 0.0, 1.0) * 0.38;
      float jambBevelLit = clamp((0.032 - abs(ax - 0.762)) * 34.0, 0.0, 1.0) * clamp((3.04 - wy) * 6.0, 0.0, 1.0) * (wx > 0.0 ? 0.24 : 0.14);
      float blockTone = frontFastSin(rowId * 3.1 + floor(colCoord) * 5.7) * 0.135;
      float dressGrain = frontFastSin(wy * 24.0 + wx * 2.2 + grainA * 1.5) * 0.075;
      float nicheStreak = clamp(frontFastSin(wx * 7.4 + grainA * 1.2) - 0.35, 0.0, 1.0) * clamp((wy - 1.65) * 0.85, 0.0, 1.0) * 0.13;
      float courseLipDust = clamp((-rowPhase - 0.34) * 11.0, 0.0, 1.0) * clamp((2.90 - wy) * 0.65, 0.0, 1.0) * (1.0 - max(crownShadow, torsoShadow) * 0.85);
      // Continuous upper-left canyon-rim diagonal cast shadow sweeping across left niche wall & tomb door (matching SR2 02)
      float nicheDiag = clamp((1.48 - wx * 0.86 - wy) * 3.2, 0.0, 1.0) * clamp((0.40 - wx) * 2.5, 0.0, 1.0);
      float wallShade = clamp(1.0 - max(crownShadow, torsoShadow) - friezeSoffitAO - cornerAO - hCourse - vCourse - jambGroove - nicheStreak - nicheDiag * 0.22 + hLip + jambBevelLit, 0.22, 1.16);
      gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * vec3(1.16, 1.05, 0.86) + vec3(0.028, 0.020, 0.010), courseLipDust * 0.38 * wallMask);
      stoneMod *= mix(1.0, wallShade * (0.98 + grainA * 0.09 + blockTone + dressGrain), wallMask);
    }
    if (wy > 3.12 && abs(wx) < 2.52) {
      if (wy < 4.35) {
        vec3 cnCrown = vFrontWorldNormal;
        float edgeWear = smoothstep(0.55, 0.95, abs(grainA)) * 0.16;
        if (wy < 3.79 && wz < 0.72 && abs(wx) < 2.24) {
          // Hieroglyph & star-frieze band above the door (y = 3.12..3.78):
          // Crisp, tight under-cornice shadow tucked above the stars, weathered cornice drip-streaks,
          // warm lower-torus dust shelf, and sun-raked star-facet patina so the 11 carved stars read crisp (SR2 02)
          float bandMask = smoothstep(3.12, 3.20, wy) * (1.0 - smoothstep(3.71, 3.79, wy)) * (1.0 - smoothstep(2.08, 2.24, abs(wx)));
          float underCorniceShadow = smoothstep(3.63, 3.77, wy) * 0.56;
          float regGroove = (1.0 - smoothstep(0.0, 0.022, abs(wy - 3.65))) * 0.48
                          + (1.0 - smoothstep(0.0, 0.022, abs(wy - 3.25))) * 0.46;
          // Cheap fract-based cartouche dividers, incised glyph rows, cord-lashing & ashlar seams
          float panelDiv = smoothstep(0.435, 0.495, abs(fract(wx * 2.78) - 0.5)) * 0.21
                         * smoothstep(3.26, 3.31, wy) * (1.0 - smoothstep(3.59, 3.64, wy));
          float glyphRow = ((1.0 - smoothstep(0.0, 0.028, abs(wy - 3.34))) * 0.18 + (1.0 - smoothstep(0.0, 0.024, abs(wy - 3.59))) * 0.16)
                         * smoothstep(0.18, 0.42, abs(fract(wx * 4.8 + grainA * 0.25) - 0.5));
          float torusBand = clamp((1.0 - smoothstep(0.01, 0.062, abs(wy - 3.21))) + (1.0 - smoothstep(0.01, 0.080, abs(wy - 3.73))), 0.0, 1.0);
          float cordLash = smoothstep(0.30, 0.48, abs(fract(wx * 5.4 + wy * 2.8) - 0.5)) * 0.32 * torusBand;
          float blockSeam = smoothstep(0.455, 0.498, abs(fract(wx * 0.69) - 0.5)) * 0.34 * bandMask;
          float blockTone = frontFastSin(floor(wx * 0.69) * 4.3 + 0.8) * 0.115 * bandMask;
          float chiselDress = frontFastSin(wy * 28.0 + wx * 3.1 + grainA * 1.4) * 0.068 * bandMask;
          float dripStreak = smoothstep(0.35, 0.92, frontFastSin(wx * 5.8 + grainA * 1.3))
                           * smoothstep(3.24, 3.74, wy) * 0.14 * bandMask;
          // Stronger upper-left raking bevel highlight vs lower-right cast shadow on the carved 3D star facets
          float starZone = smoothstep(3.27, 3.35, wy) * (1.0 - smoothstep(3.55, 3.63, wy)) * smoothstep(0.49, 0.57, wz);
          float rakingLit = clamp(cnCrown.y * 0.82 - cnCrown.x * 0.72 + cnCrown.z * 0.16, -0.78, 0.78) * (0.50 + starZone * 0.70);
          float starUndercut = (1.0 - smoothstep(-0.56, 0.12, cnCrown.y - cnCrown.x * 0.48)) * starZone * 0.40;
          float starSunFacet = clamp(rakingLit, 0.0, 1.0) * starZone;
          float beadLipCatch = ((1.0 - smoothstep(0.0, 0.036, abs(wy - 3.235))) * 0.21 + (1.0 - smoothstep(0.0, 0.030, abs(wy - 3.675))) * 0.17)
                             * smoothstep(0.20, 0.75, cnCrown.y + 0.35);
          float lowerShelfDust = (1.0 - smoothstep(0.0, 0.055, abs(wy - 3.24))) * clamp(cnCrown.y * 0.8 + 0.45, 0.0, 1.0) * bandMask;
          float friezeShade = (1.07 - underCorniceShadow - regGroove - panelDiv - glyphRow - cordLash - blockSeam - starUndercut - dripStreak - edgeWear * 0.95)
                            * (1.0 + rakingLit + beadLipCatch + blockTone + chiselDress + grainA * 0.11);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * vec3(1.16, 1.05, 0.86) + vec3(0.032, 0.024, 0.011), clamp(lowerShelfDust * 0.55 + starSunFacet * 0.36, 0.0, 0.65));
          stoneMod *= mix(1.0, clamp(friezeShade, 0.18, 1.48), clamp(bandMask + torusBand * 0.8, 0.0, 1.0));
        } else if (wy >= 3.75) {
          // Overhanging Egyptian cavetto cornice & weathered crown brow (y = 3.75..4.35)
          float corniceMask = smoothstep(3.75, 3.82, wy) * (1.0 - smoothstep(4.22, 4.35, wy)) * (1.0 - smoothstep(2.34, 2.52, abs(wx)));
          float soffitAO = (1.0 - smoothstep(-0.64, 0.14, cnCrown.y)) * 0.56;
          float fluteZone = smoothstep(3.84, 3.92, wy) * (1.0 - smoothstep(4.14, 4.22, wy)) * smoothstep(0.88, 1.15, wz);
          float fCell = fract(wx * 4.14 + grainA * 0.08) - 0.5;
          float fluteDark = smoothstep(0.16, 0.43, abs(fCell)) * 0.38 * fluteZone;
          float fluteLit = smoothstep(-0.06, 0.28, -fCell) * 0.34 * fluteZone;
          float lowerBead = (1.0 - smoothstep(0.01, 0.075, abs(wy - 3.81))) * smoothstep(0.95, 1.22, wz);
          float beadLash = smoothstep(0.30, 0.47, abs(fract(wx * 4.8 + wy * 2.5) - 0.5)) * 0.36 * lowerBead;
          float corniceJoint = smoothstep(0.465, 0.498, abs(fract(wx * 0.56 + 0.18 + grainA * 0.03) - 0.5)) * 0.36 * corniceMask;
          float corniceBlockTone = frontFastSin(floor(wx * 0.56 + 0.18) * 3.7 + 1.1) * 0.10 * corniceMask;
          float corniceStreak = smoothstep(0.38, 0.94, frontFastSin(wx * 6.4 + grainA * 1.4)) * smoothstep(3.82, 4.24, wy) * 0.15 * corniceMask;
          float corniceRim = smoothstep(4.14, 4.27, wy) * smoothstep(0.92, 1.24, wz) * 0.24;
          float crownDust = smoothstep(0.22, 0.72, cnCrown.y) * smoothstep(4.10, 4.28, wy) * corniceMask;
          float rakingCornice = clamp(cnCrown.y * 0.58 - cnCrown.x * 0.40, -0.44, 0.46) * 0.42;
          float corniceShade = (1.02 - soffitAO - fluteDark - beadLash - corniceJoint - corniceStreak - edgeWear * 1.20)
                             * (1.0 + fluteLit + corniceRim + rakingCornice + corniceBlockTone + grainA * 0.12);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * vec3(1.18, 1.07, 0.88) + vec3(0.038, 0.028, 0.014), crownDust * 0.52);
          stoneMod *= mix(1.0, clamp(corniceShade, 0.22, 1.38), corniceMask);
        }
      } else {
        // Raw, uncarved natural sandstone cliff bedrock above the carved cavetto cornice (y >= 4.35):
        // Clean sun-bleached horizontal sedimentary sandstone ledges, crisp thin horizontal bedding seams
        // with sunlit overhang rims, and sparse vertical geological fracture joints (matching SR2 02).
        float upperCliffMask = clamp((wy - 4.28) * 5.555556, 0.0, 1.0);
        float nCliffA = frontStoneNoise(vec2(wx * 0.85 + 3.7, wy * 1.45));
        float geoWarp = (nCliffA - 0.5) * 0.38 + frontFastSin(wx * 0.62 + 1.1) * 0.13;
        float strataY = wy * 1.48 + geoWarp + frontFastSin(wy * 2.15 + wx * 0.35) * 0.15;
        float bedIdx = floor(strataY);
        float bedFrac = fract(strataY);
        float bedTone = (frontFastSin(bedIdx * 2.7 + 0.9) * 0.5) * 0.16;
        float bedSeam = clamp((0.085 - bedFrac) * 14.0, 0.0, 1.0) * (0.44 + 0.20 * nCliffA);
        float bedUndercut = clamp((bedFrac - 0.83) * 6.0, 0.0, 1.0) * (0.20 + 0.10 * nCliffA);
        float bedLipLit = clamp((bedFrac - 0.07) * 8.5, 0.0, 1.0) * clamp((0.34 - bedFrac) * 4.6, 0.0, 1.0) * (0.38 + 0.16 * nCliffA);
        float fineLam = clamp((0.065 - fract(strataY * 3.0 + nCliffA * 0.4)) * 15.0, 0.0, 1.0) * 0.18 * nCliffA;
        float vertFract = clamp((abs(frontFastSin(wx * 1.55 + bedIdx * 2.15 + nCliffA * 1.6)) - 0.984) * 64.0, 0.0, 1.0)
                        * (0.36 + 0.16 * nCliffA);
        float diagCrack = clamp((abs(frontFastSin(wx * 2.4 - wy * 1.35 + bedIdx * 1.7 + nCliffA * 1.2)) - 0.988) * 82.0, 0.0, 1.0)
                        * (0.22 + 0.12 * nCliffA);
        float rainStreak = clamp(frontFastSin(wx * 4.2 + nCliffA * 1.8), 0.0, 1.0) * 0.10 * clamp((wy - 4.42) * 0.8, 0.0, 1.0);
        float crownRecess = clamp((4.60 - wy) * 3.2, 0.0, 1.0) * 0.44;
        float sunBleach = clamp((wy - 4.44) * 0.52, 0.0, 1.0) * 0.18;
        float cliffShade = max(0.32, 1.0 - bedSeam - bedUndercut - fineLam - vertFract - diagCrack - rainStreak - crownRecess)
                         * (0.97 + bedTone + (nCliffA - 0.5) * 0.20 + bedLipLit + sunBleach + grainA * 0.11);
        float cliffVarnish = clamp(vertFract * 0.75 + rainStreak * 1.6 + crownRecess * 0.65, 0.0, 0.85) * upperCliffMask;
        float cliffLedgeGold = clamp(bedLipLit * 0.85 + sunBleach * 0.65, 0.0, 0.72) * upperCliffMask;
        gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * vec3(0.86, 0.70, 0.54), cliffVarnish * 0.55);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * vec3(1.13, 1.03, 0.86) + vec3(0.024, 0.017, 0.008), cliffLedgeGold * 0.48);
        stoneMod *= mix(1.0, clamp(cliffShade, 0.32, 1.32), upperCliffMask);
      }
    }
  }`
      : isDoor
        ? `  if (wz < 0.65 && abs(wx) < 0.82) {
    vec2 sd = vec2(wx, wy - 0.96);
    float sunDist = length(sd);
    // Crisp chiseled inner hub ring & clean undercut outer rim groove of the carved sandstone solar wheel (SR2 02)
    float innerGroove = (1.0 - smoothstep(0.0, 0.036, abs(sunDist - 0.145)));
    float outerGroove = (1.0 - smoothstep(0.0, 0.042, abs(sunDist - 0.378)));
    // Soft directional lower-right bezel cast shadow onto the stone door slab (warm carved relief, not black outline)
    float castDist = length(sd - vec2(0.026, -0.032));
    float rimCastShadow = (1.0 - smoothstep(0.382, 0.418, castDist)) * smoothstep(0.358, 0.388, sunDist) * 0.26;
    float hubBowl = (1.0 - smoothstep(0.045, 0.14, sunDist)) * 0.28;
    // 16 carved triangular radial sun-rays recessed between inner & outer rings
    float rayBand = smoothstep(0.15, 0.19, sunDist) * (1.0 - smoothstep(0.34, 0.38, sunDist));
    float ang = atan(sd.y, sd.x);
    float cosRay = cos(ang * 16.0);
    float rayNotch = smoothstep(0.18, 0.86, cosRay) * rayBand;
    // Crisp sun-lit upper-left bevel catchlight vs warm lower-right carved undercut shadow
    float sunAlign = clamp((-sd.x * 0.65 + sd.y * 0.75) * 2.1, -1.0, 1.0);
    float bevelLit = sunAlign * 0.40 * (innerGroove + outerGroove * 1.18);
    float rimCrestLit = (1.0 - smoothstep(0.0, 0.036, abs(sunDist - 0.342))) * max(0.0, sunAlign) * 0.38;
    // Warm raking-sun highlight rim along the upper-right beveled ring + faint desert dust in lower spoke valleys
    float urBevel = clamp((sd.x * 0.72 + sd.y * 0.69) * 2.4, 0.0, 1.0) * (1.0 - smoothstep(0.0, 0.036, abs(sunDist - 0.348)));
    float lowerSpokeDust = rayNotch * (1.0 - smoothstep(-0.32, 0.06, sd.y));
    float sunRelief = innerGroove * 0.56 + outerGroove * 0.58 + rimCastShadow + rayNotch * (0.50 - 0.14 * lowerSpokeDust) + hubBowl;
    // Weathered ancient-gold inlay patina along the raised solar hub ring, central boss & raised sun-ray crests
    float hubBossGold = (1.0 - smoothstep(0.055, 0.115, sunDist));
    float ringCrestGold = (1.0 - smoothstep(0.0, 0.034, abs(sunDist - 0.335))) + (1.0 - smoothstep(0.0, 0.028, abs(sunDist - 0.182)));
    float rayCrestGold = (1.0 - smoothstep(-0.45, 0.35, cosRay)) * rayBand * 0.82;
    float goldInlay = clamp((hubBossGold * 0.88 + ringCrestGold * 0.84 + rayCrestGold) * (0.68 + 0.32 * max(0.0, sunAlign)), 0.0, 1.0);
    gl_FragColor.rgb *= mix(vec3(1.0), vec3(1.34, 1.05, 0.50), goldInlay * 0.70);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * vec3(1.16, 1.03, 0.82) + vec3(0.045, 0.034, 0.018), lowerSpokeDust * 0.42);
    gl_FragColor.rgb += vec3(0.22, 0.15, 0.05) * urBevel;
    // Carved sunken rectangular upper-door relief panel (breaks plain slab above medallion at walking distance)
    float pMaskX = (1.0 - smoothstep(0.35, 0.40, abs(wx)));
    float pMaskY = smoothstep(1.48, 1.53, wy) * (1.0 - smoothstep(2.15, 2.20, wy));
    float pTopShadow = smoothstep(2.05, 2.18, wy) * pMaskX * pMaskY * 0.42;
    float pLeftShadow = (1.0 - smoothstep(-0.37, -0.22, wx)) * pMaskX * pMaskY * 0.32;
    float pBotLit = (1.0 - smoothstep(1.51, 1.61, wy)) * pMaskX * pMaskY * 0.28;
    float pRightLit = smoothstep(0.24, 0.37, wx) * pMaskX * pMaskY * 0.23;
    float pBorder = ((1.0 - smoothstep(0.0, 0.028, abs(abs(wx) - 0.36))) * pMaskY + (1.0 - smoothstep(0.0, 0.028, abs(wy - 1.51))) * pMaskX + (1.0 - smoothstep(0.0, 0.028, abs(wy - 2.17))) * pMaskX) * 0.26;
    // Pale wind-blown sand dust settled on the horizontal lower step of the recessed upper panel
    float pSillDust = (1.0 - smoothstep(0.0, 0.038, abs(wy - 1.525))) * pMaskX;
    // Deep recessed portal shadows: vertical jamb seams + bold raking left-jamb shadow + deep under-lintel cast shadow
    // + central vertical door-slab joint with sun-raked right-leaf bevel catchlight + recessed threshold shadow slot
    float sideSeam = smoothstep(0.45, 0.65, abs(wx)) * 0.54;
    float leftJambCast = (1.0 - smoothstep(-0.58, -0.26, wx)) * 0.25;
    float topShadow = smoothstep(2.08, 2.46, wy) * 0.56;
    // Subtle vertical desert-rain drip stains descending from the shadowed door lintel onto the upper stone slab
    float dripWave = max(0.0, 0.5 + 0.5 * sin(wx * 23.0 + 0.9) * sin(wx * 9.5 - 0.4));
    float lintelDrip = smoothstep(1.68, 2.38, wy) * dripWave * dripWave * 0.13;
    float centerSeam = (1.0 - smoothstep(0.0, 0.024, abs(wx))) * smoothstep(0.38, 0.44, sunDist) * 0.38;
    float centerSeamLit = (1.0 - smoothstep(0.0, 0.026, abs(wx - 0.026))) * smoothstep(0.38, 0.45, sunDist) * 0.15;
    float thresholdSlot = (1.0 - smoothstep(0.015, 0.16, wy)) * 0.68;
    // Subtle warm golden-ochre wind-drifted sand wedge tucked low against both lower door jamb corners
    float cornerSand = (1.0 - smoothstep(0.01, 0.18, wy + (0.66 - abs(wx)) * 0.46)) * smoothstep(0.32, 0.64, abs(wx));
    // Continuous upper-left canyon-rim diagonal shadow across lower-left door & solar wheel vs sunlit upper-right slab (SR2 02)
    float doorDiagShadow = clamp((1.46 - wx * 0.86 - wy) * 3.4, 0.0, 1.0);
    float doorSunWedge = (1.0 - doorDiagShadow) * clamp((wy - 0.72) * 2.2, 0.0, 1.0);
    float slabGrain = sin(wy * 28.0 + sin(wx * 5.2) * 1.4) * 0.056 + sin(wx * 11.0 + wy * 9.0) * 0.042;
    float doorShade = clamp(1.0 - sunRelief - sideSeam - leftJambCast - topShadow - lintelDrip - centerSeam - thresholdSlot - pTopShadow - pLeftShadow - pBorder + bevelLit + rimCrestLit + pBotLit + pRightLit + centerSeamLit + slabGrain, 0.10, 1.24);
    doorShade *= (1.0 - doorDiagShadow * 0.24 + doorSunWedge * 0.10);
    gl_FragColor.rgb *= mix(vec3(1.03, 1.00, 0.94), vec3(0.97, 0.88, 0.78), doorDiagShadow);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * vec3(1.14, 1.04, 0.86) + vec3(0.032, 0.024, 0.012), pSillDust * 0.46);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * vec3(1.18, 0.96, 0.62), cornerSand * 0.65);
    stoneMod *= mix(doorShade, max(doorShade, 0.58), cornerSand * 0.55);
  } else if (wz > 0.62 && wy < 2.55 && abs(wx) > 0.68 && abs(wx) < 2.30) {
    // Sculpted sandstone patina, anatomical/throne contact AO, chisel grain, and wind-packed sand collar/shin dusting on guardian statues
    float sx = abs(wx) - 1.57;
    float driftH = 0.26 + 0.11 * smoothstep(-0.2, 0.8, wx) + sin(wx * 9.5 + wz * 7.2) * 0.045;
    float sandCollar = smoothstep(driftH + 0.14, driftH - 0.05, wy);
    float shinDust = smoothstep(0.84, driftH + 0.02, wy) * (0.55 + 0.45 * sin(wx * 13.0 - wy * 7.5 + wz * 5.0));
    float plinthAO = (1.0 - smoothstep(0.16, 0.48, wy)) * (1.0 - sandCollar * 0.78) * 0.22;
    float lapCrease = (1.0 - smoothstep(0.0, 0.11, abs(wy - 0.76))) * (1.0 - smoothstep(0.14, 0.50, abs(sx))) * 0.22;
    float underArmAO = (1.0 - smoothstep(0.0, 0.20, abs(wy - 1.08))) * smoothstep(0.10, 0.30, abs(sx)) * (1.0 - smoothstep(0.34, 0.48, abs(sx))) * 0.20;
    float chinShadow = (1.0 - smoothstep(0.0, 0.08, abs(wy - 1.68))) * (1.0 - smoothstep(0.06, 0.26, abs(sx))) * 0.24;
    float browAO = (1.0 - smoothstep(0.0, 0.048, abs(wy - 1.79))) * (1.0 - smoothstep(0.05, 0.17, abs(sx))) * 0.18;
    float collarAO = (1.0 - smoothstep(0.0, 0.065, abs(wy - 1.33))) * (1.0 - smoothstep(0.08, 0.32, abs(sx))) * 0.16;
    vec2 hVec = vec2(sx, wy - 1.86);
    float hDistSq = dot(hVec, hVec);
    float rayRootAO = smoothstep(0.055, 0.095, hDistSq) * (1.0 - smoothstep(0.095, 0.165, hDistSq)) * smoothstep(1.74, 1.92, wy) * 0.24;
    float rayTipGlow = smoothstep(0.18, 0.38, hDistSq) * smoothstep(1.78, 2.02, wy);
    float shoulderDust = (1.0 - smoothstep(0.0, 0.075, abs(wy - 1.54))) * smoothstep(0.10, 0.22, abs(sx)) * (1.0 - smoothstep(0.34, 0.48, abs(sx)));
    float lapDust = (1.0 - smoothstep(0.0, 0.065, abs(wy - 0.84))) * (1.0 - smoothstep(0.10, 0.38, abs(sx)));
    float ledgeDust = clamp(shoulderDust * 0.68 + lapDust * 0.56, 0.0, 0.80);
    float crownRim = smoothstep(1.92, 2.38, wy) * 0.14 + rayTipGlow * 0.11;
    float chiselGrain = sin(wy * 34.0 + sin(wx * 8.0 + wz * 6.0) * 1.3) * 0.045 + sin(wx * 19.0 - wy * 15.0 + wz * 11.0) * 0.032;
    float sunlitWarm = smoothstep(0.15, 0.65, wx);
    gl_FragColor.rgb *= mix(vec3(1.01, 0.98, 0.93), vec3(0.99, 0.92, 0.80), sunlitWarm * 0.75);
    vec3 sandCoat = gl_FragColor.rgb * vec3(1.24, 1.10, 0.84) + vec3(0.065, 0.046, 0.022) * (0.55 + 0.45 * sunlitWarm);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, sandCoat, clamp(sandCollar * 0.78 + shinDust * 0.30 + ledgeDust * 0.38, 0.0, 0.86));
    gl_FragColor.rgb += vec3(0.055, 0.038, 0.014) * crownRim * (0.55 + 0.45 * sunlitWarm) + vec3(0.042, 0.026, 0.008) * rayTipGlow * (0.60 + 0.40 * sunlitWarm);
    stoneMod *= clamp(0.97 - sunlitWarm * 0.07 - plinthAO - lapCrease - underArmAO - chinShadow - browAO - collarAO - rayRootAO + crownRim + chiselGrain + sandCollar * 0.16 + shinDust * 0.05 + ledgeDust * 0.06, 0.52, 1.24);
  }`
        : '';

    const sandRippleApply = isUnified
      ? `  if (vFrontSand > 0.5 && vFrontSand < 1.5) {
    float pContact = 0.0;
    if (wz > 0.45 && wz < 2.35 && abs(wx) > 0.65 && abs(wx) < 2.40) {
      float dxP = max(0.0, abs(abs(wx) - 1.57) - 0.57);
      float dzP = max(0.0, max(0.55 - wz, wz - 1.95));
      pContact = exp(-(dxP * dxP + dzP * dzP) / 0.032) * 0.16;
    }
    // Crisp asymmetric raking-sun aeolian sand ripples & warm golden-ochre leeward trough shading across the sunlit court dune (matching SR2 02)
    float sunCourt = fgSun * clamp((6.4 - wz) * 0.227273, 0.0, 1.0);
    float rawMicro = frontFastSin((wz * 20.5 - wx * 7.4) + frontFastSin(wx * 3.8 + wz * 2.7) * 1.45);
    float driftPatch = vFrontSandDrift.y;
    // Shadowed canyon-throat sand: wind-swept smooth blown sand-drift patches breaking up uniform ripples,
    // scattered wind-lag pebble flecks, canyon-wall contact cove AO & warm court/exit bounce glow
    float exitFade = 1.0 - clamp((wz - 13.8) * 0.714286, 0.0, 1.0);
    float shFg = (1.0 - fgSun) * clamp((wz - 2.6) * 0.384615, 0.0, 1.0) * exitFade;
    float driftWave = vFrontSandDrift.z;
    float blownPatch = clamp((vFrontSandDrift.x * 0.60 + driftWave * 0.40 - 0.46) * 3.125, 0.0, 1.0) * shFg;
    // Diagonal wind-drifted pebble/grit streaks cutting across shadowed canyon-throat ripples (Re-Judge 197 Gap 2)
    float streakBand = clamp((frontFastSin((wx * 1.65 - wz * 0.62 + driftWave * 1.45) * 2.15) - 0.54) * 2.35, 0.0, 1.0) * shFg;
    float shDrift = mix(driftPatch, clamp(0.18 + 0.82 * driftWave, 0.16, 1.0), shFg * 0.75);
    float microRip = (rawMicro + 0.40 * (rawMicro * rawMicro - 0.5)) * shDrift * (sunCourt + shFg * 0.58);
    float combRip = (ripple + microRip * 0.60) * clamp(1.0 - blownPatch * 0.72 - streakBand * 0.52, 0.18, 1.0);
    float rAmp = 0.34 - 0.04 * fgSun;
    float sunCrest = clamp(combRip * 0.88, 0.0, 1.0);
    sunCrest = sunCrest * sunCrest * sunCourt;
    float sunTrough = clamp(-combRip * 0.94, 0.0, 1.0) * sunCourt;
    float tWarm = clamp(-combRip * 0.92, 0.0, 1.0) * (0.38 + 0.42 * fgSun);
    gl_FragColor.rgb *= vec3(1.0 - 0.05 * tWarm + 0.07 * sunCrest, 1.0 - 0.27 * tWarm + 0.05 * sunCrest, 1.0 - 0.50 * tWarm + 0.01 * sunCrest);
    float ax = abs(wx);
    float wallCove = clamp((ax - 0.60) * 1.470588, 0.0, 1.0) * clamp((wz - 3.0) * 0.625, 0.0, 1.0) * exitFade;
    float courtBounce = (1.0 - fgSun) * clamp((10.6 - wz) * 0.131579, 0.0, 1.0) * (1.0 - wallCove * 0.65);
    float exitBounce = (1.0 - fgSun) * clamp((wz - 9.2) * 0.232558, 0.0, 1.0) * exitFade * (1.0 - wallCove * 0.60);
    float shBounce = max(courtBounce, exitBounce * 1.15);
    float shCrest = clamp(combRip * 0.94, 0.0, 1.0) * shFg;
    float shTrough = clamp(-combRip * 0.92, 0.0, 1.0) * shFg;
    float pebLit = 0.0;
    float pebDark = 0.0;
    if (shFg > 0.02) {
      vec2 gp = vec2(wx * 4.4, wz * 4.4);
      vec2 gi = floor(gp);
      float h0 = frontStoneHash(gi);
      float pebThresh = 0.80 - 0.10 * clamp((ax - 0.35) * 1.428571, 0.0, 1.0) - 0.26 * streakBand;
      if (h0 > pebThresh) {
        vec2 pebCenter = vec2(0.24 + 0.52 * fract(h0 * 17.3), 0.24 + 0.52 * fract(h0 * 43.7));
        vec2 pd = (fract(gp) - pebCenter) * vec2(1.0, 1.25);
        float pebR = 0.085 + 0.085 * fract(h0 * 91.1);
        float pebR2 = pebR * pebR;
        float invPebR2 = 1.0 / max(pebR2, 0.0001);
        float pebBody = clamp((1.0 - dot(pd, pd) * invPebR2) * 1.21418, 0.0, 1.0);
        vec2 pdSh = pd - vec2(0.035, 0.045);
        float pebShad = clamp((1.9044 - dot(pdSh, pdSh) * invPebR2) * 0.62426, 0.0, 1.0) * (1.0 - pebBody * 0.7);
        float pebRim = pebBody * clamp((-pd.x - pd.y) / max(pebR, 0.01), 0.0, 1.0);
        float pebMask = shFg * (1.0 - shCrest * 0.35);
        pebLit = pebRim * (0.95 + 0.35 * shBounce + 0.25 * streakBand) * pebMask;
        pebDark = (pebBody * 0.28 + pebShad * 0.40) * pebMask;
      }
    }
    float trailSpill = courtBounce * (1.0 - wallCove * 0.85) * clamp(1.15 - ax, 0.0, 1.0);
    gl_FragColor.rgb += (vec3(0.092, 0.059, 0.026) + vec3(0.072, 0.042, 0.015) * shBounce) * shCrest + vec3(0.007, 0.005, 0.004) * shTrough + vec3(0.036, 0.022, 0.009) * exitBounce + vec3(0.026, 0.016, 0.007) * (blownPatch + streakBand * 0.85) * (0.45 + 0.55 * shBounce) + vec3(0.024, 0.014, 0.005) * trailSpill + vec3(0.105, 0.070, 0.036) * pebLit;
    stoneMod *= (1.0 + combRip * rAmp + sunCrest * 0.14 - sunTrough * 0.22 + shCrest * (0.32 + 0.24 * shBounce) - shTrough * 0.26 + exitBounce * 0.18 + (blownPatch + streakBand * 0.65) * 0.08 + trailSpill * 0.07 - pebDark) * (1.0 - 0.11 * fgSun) * (1.0 - pContact) * (1.0 - wallCove * 0.44);
  }\n`
      : '';

    const fragNoiseHelpers = isUnified
      ? `
float frontStoneHash(vec2 p) {
  vec2 q = fract(p * vec2(0.1031, 0.11369));
  float d = q.x * (q.y + 19.19) + q.y * (q.x + 33.33);
  return fract((q.x + q.y) * d);
}
float frontStoneNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  vec2 qx = fract(vec2(i.x, i.x + 1.0) * 0.1031);
  vec2 qy = fract(vec2(i.y, i.y + 1.0) * 0.11369);
  vec4 vx = qx.xyxy;
  vec4 vy = qy.xxyy;
  vec4 d = vx * (vy + 19.19) + vy * (vx + 33.33);
  vec4 h = fract((vx + vy) * d);
  vec2 m = mix(h.xz, h.yw, u.x);
  return mix(m.x, m.y, u.y);
}
float frontFastSin(float x) {
  float t = fract(x * 0.15915494) * 2.0 - 1.0;
  return -4.0 * t * (1.0 - abs(t));
}`
      : '';

    const zFadeExpr = isUnified
      ? 'vFrontSand > 0.5 ? (1.0 - smoothstep(0.90, 1.90, wz)) : (1.0 - smoothstep(1.55, 2.55, wz))'
      : '(1.0 - smoothstep(1.55, 2.55, wz))';
    const bandWeightExpr = isUnified ? '(vFrontSand > 0.5 ? 0.58 : 0.84)' : '0.84';

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vFrontWorldPos;${hasNightUniform ? '\nuniform float uFrontNightBlend;' : ''}${needsWorldNormal ? '\nvarying vec3 vFrontWorldNormal;' : ''}${isUnified ? '\nvarying float vFrontSand;\nvarying vec4 vFrontSandDrift;' : ''}${fragNoiseHelpers}`,
      )
      .replace(
        '#include <tonemapping_fragment>',
        `{
  float wx = vFrontWorldPos.x;
  float wy = vFrontWorldPos.y;
  float wz = vFrontWorldPos.z;
  float stoneMod = 1.0;
${surfaceDetailGlsl}

  // Diagonal canyon shadow across left colossus + deep foreground shadow band (S02, Order 495fd)
  float fgEdge = (2.55 - wx * 0.36) - wz;
  float fgSun = clamp((fgEdge + 0.22) * 2.272727, 0.0, 1.0);
  float facadeBand = 0.0;
  if (wz < 2.75) {
    float upperDiag = (wy - 0.86) + (wx - 0.04) * 1.24;
    float zFade = ${zFadeExpr};
    facadeBand = (1.0 - smoothstep(-0.15, 0.15, upperDiag))
               * zFade
               * smoothstep(-2.65, -2.10, wx);
  }
  float sunFactor = fgSun * (1.0 - facadeBand * ${bandWeightExpr});
${sandRippleApply}  vec3 deepShadow = ${isUnified ? 'vFrontSand > 0.5 ? mix(vec3(0.098, 0.068, 0.104), vec3(0.056, 0.038, 0.062), clamp((wz - 3.8) * 0.25, 0.0, 1.0)) : vec3(0.16, 0.15, 0.195)' : hasFacadeNight ? 'vec3(0.16, 0.15, 0.195)' : 'vec3(0.098, 0.068, 0.104)'};
${isUnified ? `  if (vFrontSand > 0.5 && wz > 12.8) {
    // Warm backlit desert-exit bounce along the far canyon floor so it merges softly into the sunlit bend
    float exitSandT = clamp((wz - 12.8) * 0.22, 0.0, 1.0);
    deepShadow = mix(deepShadow, vec3(0.76, 0.44, 0.22), exitSandT * exitSandT);
  }\n` : `  if (wz > 15.8) {
    // Release canyonShadowOnly past the inner straight corridor so the sunlit canyon-mouth floor matches Dig Camp's daylight sand
    float exitMouthT = clamp((wz - 15.8) * 0.14, 0.0, 1.0);
    deepShadow = mix(deepShadow, vec3(0.76, 0.72, 0.68), exitMouthT);
  }\n`}  // Cooler crisp desert directional sun key (neutralizes flat orange wash, Order 495fd)
  vec3 sunKeyTint = vec3(1.04, 1.07, 1.12);
${hasFacadeNight ? `  vec3 wN = normalize(vFrontWorldNormal);
  vec3 sD = normalize(vec3(0.56, 0.68, 0.47));
  float ndl = dot(wN, sD);
  float dirKey = mix(0.64, 1.24, smoothstep(-0.22, 0.85, ndl));
  float keyWeight = mix(0.45, 1.0, sunFactor) * (1.0 - uFrontNightBlend);
  stoneMod *= mix(1.0, dirKey, keyWeight);
  vec3 coolTurn = mix(vec3(0.88, 0.91, 1.00), vec3(1.03, 1.01, 0.98), smoothstep(-0.20, 0.65, ndl));
  sunKeyTint *= mix(vec3(1.0), coolTurn, 1.0 - uFrontNightBlend);
  float dayOn=1.-uFrontNightBlend,ax=abs(wx);
  float df=dayOn*(1.0 - smoothstep(.52, .95,wz));
  if(df>.001){float r=length(vec2(wx,wy-.9)),jY=smoothstep(.1,.45,wy)*(1.0 - smoothstep(3.05, 3.35,wy)),lAO=smoothstep(2.75,3.16,wy)*(1.0 - smoothstep(.52, .76,ax))*.30+(1.0 - smoothstep(.02, .34,wy))*(1.0 - smoothstep(.48, .74,ax))*.26,rA=(r-.44)/.045,aA=(ax-.6)/.042,ao=(1.0 - smoothstep(.14, .3,r))*.28+exp(-(rA*rA))*.28+exp(-(aA*aA))*jY*.24+lAO;stoneMod*=1.-ao*df;float pat=.78+.22*sin(wx*31.+wy*27.)*sin(wx*13.-wy*19.),sp=pow(max(dot(wN,normalize(sD+normalize(cameraPosition-vFrontWorldPos))),0.),16.),uPan=(1.0 - smoothstep(.32, .46,ax))*smoothstep(1.42,1.62,wy)*(1.0 - smoothstep(2.60, 2.85,wy))*smoothstep(.35,.85,ndl)*.18,rG=(r-.34)/.11,aG=(ax-.72)/.11,gm=(exp(-(rG*rG))*(.34+.78*sp)+exp(-(aG*aG))*jY*(.16+.40*smoothstep(.25,.85,ndl))+uPan)*pat*df*mix(.42,1.,sunFactor);sunKeyTint*=mix(vec3(1.),vec3(1.30,1.12,.80),clamp(gm,0.,1.));}
  float colZ=dayOn*smoothstep(.58,.74,wz)*(1.0 - smoothstep(2.05, 2.35,wz))*smoothstep(.66,.86,ax)*(1.0 - smoothstep(2.05, 2.35,ax))*(1.0 - smoothstep(2.30, 2.65,wy));
  if(colZ>.001){float uAO=(1.0 - smoothstep(-.52, .16,wN.y))*.28+(1.0 - smoothstep(-.32, .24,ndl))*.18,cEdge=pow(max(ndl,0.),3.)*.22;stoneMod*=mix(1.,clamp(1.-uAO+cEdge,.58,1.22),colZ);sunKeyTint*=mix(vec3(1.),vec3(1.06,1.02,.94),cEdge*colZ);}
  float frZ=dayOn*smoothstep(3.05,3.20,wy)*(1.0 - smoothstep(4.18, 4.38,wy))*(1.0 - smoothstep(2.35, 2.58,ax));
  if(frZ>.001){float cAO=(smoothstep(3.60,3.82,wy)*(1.0 - smoothstep(3.82, 4.02,wy))*.34+(1.0 - smoothstep(-.52, .12,wN.y))*.26),sLit=smoothstep(.28,.86,ndl)*.20;stoneMod*=mix(1.,clamp(1.-cAO+sLit,.56,1.20),frZ);}\n` : ''}${isSandFloor ? `  float dayS=1.-uFrontNightBlend,axS=abs(wx);
  float ds=smoothstep(.55,1.15,wz)*(1.-smoothstep(2.65,3.85,wz))*(1.0 - smoothstep(1.55, 2.45,axS))*(1.-smoothstep(.18,.65,wy))*pow(.5+.5*sin(wx*2.4+wz*6.8+sin(wx*4.8-wz*1.9)*.75),2.2)*(.65+.35*sin(wx*9.5+wz*14.))*sunFactor*sunFactor*dayS;
  float wCove=smoothstep(1.48,2.32,axS)*smoothstep(1.15,2.65,wz)*(1.-smoothstep(11.5,14.5,wz))*.36*dayS;
  float fgEn=fgEdge/.48,eBank=exp(-(fgEn*fgEn))*(1.0 - smoothstep(1.1, 2.4,axS))*.14*dayS;
  stoneMod*=1.-wCove;
  sunKeyTint*=mix(vec3(1.),vec3(1.20,1.13,.98),clamp(ds*.62+eBank,0.,1.));\n` : ''}  vec3 canyonTint = mix(deepShadow, sunKeyTint, sunFactor);
${hasFacadeNight ? '  canyonTint = mix(canyonTint, vec3(1.0), uFrontNightBlend);\n' : ''}  gl_FragColor.rgb *= canyonTint * stoneMod;
}
#include <tonemapping_fragment>`,
      );
    if (hasFacadeNight) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <tonemapping_fragment>',
        `if (uFrontNightBlend > 0.001) {
  float facadeLuma = dot(gl_FragColor.rgb, vec3(0.32, 0.56, 0.12));
  float moonFacadeLuma = max(facadeLuma * 1.15 + 0.004, 0.006);
  vec3 moonFacade = moonFacadeLuma * vec3(0.60, 0.72, 1.02);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, moonFacade, uFrontNightBlend);
}
#include <tonemapping_fragment>`,
      );
    }
  };
  mat.needsUpdate = true;
}


export function createFrontMaterials(atlas: FrontTextureAtlas): FrontMaterials {
  const carvedSandstone = new THREE.MeshStandardMaterial({
    name: 'front_carved_sandstone',
    map: atlas.carvedSandstone.map,
    roughnessMap: atlas.carvedSandstone.roughnessMap,
    bumpMap: atlas.carvedSandstone.bumpMap,
    bumpScale: 0.045,
    color: 0xd9a878,
    roughness: 0.88,
    metalness: 0.02,
  });

  // Slightly warmer dust-kissed sandstone for high-relief star frieze, winged solar lintel, and guardian figures
  const carvedReliefLight = new THREE.MeshStandardMaterial({
    name: 'front_carved_relief_light',
    map: atlas.carvedSandstone.map,
    roughnessMap: atlas.carvedSandstone.roughnessMap,
    bumpMap: atlas.carvedSandstone.bumpMap,
    bumpScale: 0.05,
    color: 0xe2b484,
    roughness: 0.86,
    metalness: 0.02,
  });

  const weatheredStepStone = new THREE.MeshStandardMaterial({
    name: 'front_weathered_step_stone',
    map: atlas.carvedSandstone.map,
    roughnessMap: atlas.carvedSandstone.roughnessMap,
    bumpMap: atlas.carvedSandstone.bumpMap,
    bumpScale: 0.055,
    color: 0xb98d62,
    roughness: 0.92,
    metalness: 0.02,
  });

  // Matte desert cliff & slot-canyon rock bake directional & canyon-mouth light into vertexColors
  // and render pixel-sharp world-space sedimentary bedding strata (no blurry 128x128 wall maps)
  const layeredRedCliff = new THREE.MeshBasicMaterial({
    name: 'front_layered_red_cliff',
    color: 0xc8b29c,
    vertexColors: true,
  });

  // 1x1 dummy textures so front_canyon_rock and front_sand_drifts_lambert lock their
  // final shader #defines at Frame 0 and swap in loaded GLB maps with zero re-link.
  const dummyWhiteSrgbTex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  dummyWhiteSrgbTex.colorSpace = THREE.SRGBColorSpace;
  dummyWhiteSrgbTex.needsUpdate = true;
  const dummyWhiteLinearTex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  dummyWhiteLinearTex.colorSpace = THREE.NoColorSpace;
  dummyWhiteLinearTex.needsUpdate = true;
  const dummyFlatNormalTex = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1);
  dummyFlatNormalTex.colorSpace = THREE.NoColorSpace;
  dummyFlatNormalTex.needsUpdate = true;

  // Deep shadowed slot-canyon walls use vertexColors + baked PBR maps (swapped in-place with zero re-link)
  const canyonRock = new THREE.MeshBasicMaterial({
    name: 'front_canyon_rock',
    color: 0x766760,
    map: dummyWhiteSrgbTex,
    aoMap: dummyWhiteLinearTex,
    aoMapIntensity: 0.45,
    vertexColors: true,
  });
  const canyonNightBlendUniform = { value: 0 };
  canyonRock.userData.frontNightBlendUniform = canyonNightBlendUniform;
  canyonRock.customProgramCacheKey = () => 'MeshBasicMaterial_front_canyon_micrograin_v3';
  canyonRock.onBeforeCompile = (shader) => {
    shader.uniforms.uFrontNightBlend = canyonNightBlendUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCgPos;\nvarying vec3 vCgNormal;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvCgPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvCgNormal = mat3(modelMatrix) * normal;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vCgPos;
varying vec3 vCgNormal;
uniform float uFrontNightBlend;
float cgH(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float cgN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(cgH(i),cgH(i+vec3(1,0,0)),f.x),mix(cgH(i+vec3(0,1,0)),cgH(i+vec3(1,1,0)),f.x),f.y),mix(mix(cgH(i+vec3(0,0,1)),cgH(i+vec3(1,0,1)),f.x),mix(cgH(i+vec3(0,1,1)),cgH(i+vec3(1,1,1)),f.x),f.y),f.z);}`,
      )
      .replace(
        '#include <tonemapping_fragment>',
        `{
  float d = length(cameraPosition - vCgPos);
  float wM = 1.0 - smoothstep(5.5, 11.5, d);
  if (wM > 0.001) {
    float nM = cgN(vCgPos * vec3(10.0, 24.0, 10.0)) - 0.5;
    float wF = 1.0 - smoothstep(1.8, 4.8, d);
    float nF = wF > 0.001 ? (cgN(vCgPos * vec3(34.0, 58.0, 34.0)) - 0.5) : 0.0;
    gl_FragColor.rgb *= (1.0 + nM * 0.24 * wM + nF * 0.20 * wF);
  }
  // Soften flanking foreground slot-canyon wall shadow transition with multiplicative warm sandstone court bounce (S02, Merge 173 polish),
  // releasing cleanly past z > 12.5 and whenever viewed from Dig Camp (cameraPosition.z > 20) or at Escape night (uFrontNightBlend -> 1).
  float canyonActive = (1.0 - smoothstep(20.0, 28.0, cameraPosition.z)) * (1.0 - uFrontNightBlend);
  float wallShadow = smoothstep(3.4, 8.8, vCgPos.z)
    * (1.0 - smoothstep(12.5, 16.5, vCgPos.z))
    * canyonActive;
  vec3 frameGrade = mix(vec3(1.0), vec3(0.24, 0.16, 0.11), wallShadow);
  float courtBounce = smoothstep(2.8, 4.6, vCgPos.z)
    * (1.0 - smoothstep(5.4, 8.2, vCgPos.z))
    * smoothstep(0.35, 1.15, vCgPos.y)
    * (1.0 - smoothstep(2.6, 4.8, vCgPos.y))
    * canyonActive;
  frameGrade *= mix(vec3(1.0), vec3(1.65, 1.28, 0.90), courtBounce);
  gl_FragColor.rgb *= frameGrade;
  // Order 212: day-only shadow lift on shadowed slot-canyon walls (shadow floor, sky/sun wrap, warm sand-floor bounce, softer rim).
  // Strictly bypassed at Escape night (uFrontNightBlend >= 0.999) so Order 205 night look stays byte-identical, and gated by shadowMask so sunlit walls stay unchanged.
  if (uFrontNightBlend < 0.999) {
    float dayW = 1.0 - uFrontNightBlend;
    float dayLuma = dot(gl_FragColor.rgb, vec3(0.30, 0.58, 0.12));
    float shadowMask = 1.0 - smoothstep(0.03, 0.22, dayLuma);
    if (shadowMask > 0.001) {
      float nLen = length(vCgNormal);
      vec3 nrm = nLen > 0.0001 ? vCgNormal / nLen : vec3(0.0, 1.0, 0.0);
      vec3 toEye = normalize(cameraPosition - vCgPos);
      float sunWrap = max(dot(nrm, normalize(vec3(-0.62, 0.56, 0.55))) * 0.5 + 0.5, 0.0);
      float skyBounce = max(nrm.y * 0.5 + 0.5, 0.0);
      float sandBounce = 1.0 - smoothstep(-1.4, 2.8, vCgPos.y);
      float softRim = pow(1.0 - abs(dot(nrm, toEye)), 2.5);
      float rockGrain = 0.78 + 0.44 * cgN(vCgPos * vec3(1.8, 4.6, 1.8));
      vec3 warmLift = vec3(0.82, 0.46, 0.24) * (0.018 + 0.034 * sunWrap + 0.042 * sandBounce + 0.048 * softRim);
      vec3 skyLift = vec3(0.56, 0.48, 0.42) * (0.014 * skyBounce);
      gl_FragColor.rgb += (warmLift + skyLift) * rockGrain * shadowMask * dayW;
    }
  }
}
#include <tonemapping_fragment>`,
      );
  };

  const looseBoulderRock = new THREE.MeshStandardMaterial({
    name: 'front_loose_boulder_rock',
    map: atlas.canyonRock.map,
    roughnessMap: atlas.canyonRock.roughnessMap,
    bumpMap: atlas.canyonRock.bumpMap,
    bumpScale: 0.085,
    color: 0x7c4835,
    roughness: 0.88,
    metalness: 0.02,
  });
  looseBoulderRock.customProgramCacheKey = () => 'MeshStandardMaterial_front_boulder_strata_v1';
  looseBoulderRock.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vBldPos;\nvarying vec3 vBldNorm;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvBldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvBldNorm = normalize(mat3(modelMatrix) * objectNormal);',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vBldPos;\nvarying vec3 vBldNorm;')
      .replace(
        '#include <tonemapping_fragment>',
        `{
  // Stratified desert sandstone ledges, fine mineral pitting, and golden wind-blown sand dust on boulder tops
  float bStrata = 0.5 + 0.5 * sin(vBldPos.y * 26.0 + sin(vBldPos.x * 5.2 + vBldPos.z * 4.7) * 1.4);
  float bSeam = (1.0 - smoothstep(0.04, 0.24, bStrata)) * 0.34;
  float bPit = 0.5 + 0.5 * sin(vBldPos.x * 19.0 - vBldPos.z * 17.0 + vBldPos.y * 34.0);
  float bUpDust = smoothstep(0.42, 0.88, vBldNorm.y) * (0.45 + 0.55 * bPit);
  float bUnderAO = (1.0 - smoothstep(-0.45, 0.10, vBldNorm.y)) * 0.42;
  gl_FragColor.rgb *= (1.0 - bSeam - bUnderAO) * (0.90 + 0.22 * bStrata + (bPit - 0.5) * 0.14);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * vec3(1.38, 1.24, 0.94), bUpDust * 0.44);
}
#include <tonemapping_fragment>`,
      );
  };

  // Matte golden-tan wind-rippled desert sand with baked canyon-shadow vertex colors
  const rippledSand = new THREE.MeshBasicMaterial({
    name: 'front_rippled_sand',
    map: atlas.rippledSand.map,
    color: 0xffffff,
    vertexColors: true,
  });

  const agedBronze = new THREE.MeshStandardMaterial({
    name: 'front_aged_bronze_seal',
    map: atlas.agedBronze.map,
    roughnessMap: atlas.agedBronze.roughnessMap,
    bumpMap: atlas.agedBronze.bumpMap,
    bumpScale: 0.03,
    color: 0x9aa48c,
    roughness: 0.42,
    metalness: 0.78,
  });

  const sandWisp = new THREE.MeshLambertMaterial({
    name: 'front_sand_wisp',
    map: atlas.sandPlumeMap,
    color: 0xf8e5c4,
    transparent: true,
    opacity: SAND_WISP_DAY_OPACITY,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  sandWisp.customProgramCacheKey = () => 'MeshLambertMaterial_front_sand_wisp_plume_v2';
  sandWisp.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWispWorldPos;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvWispWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWispWorldPos;')
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
// Break uniform 7-vane cornice comb into asymmetric wind-swept sunlit dust plumes (SR2 02 Tomb Front)
float wxW = vWispWorldPos.x;
float wyW = vWispWorldPos.y;
float diagX = wxW + (wyW - 3.85) * 0.28;
float lCrD = (diagX - 0.55) / 0.85;
float lUlD = (diagX + 1.15) / 0.72;
float lMrD = (diagX - 1.55) / 0.55;
float lobeCenterRight = exp(-(lCrD * lCrD));
float lobeUpperLeft = exp(-(lUlD * lUlD)) * smoothstep(3.15, 4.15, wyW);
float lobeMidRight = exp(-(lMrD * lMrD)) * 0.45;
float organicVeil = clamp(0.16 + 0.88 * lobeCenterRight + 0.62 * lobeUpperLeft + lobeMidRight, 0.0, 1.0);
float topFeather = (1.0 - smoothstep(4.05, 5.05, wyW));
float botFeather = smoothstep(2.05, 3.35, wyW);
float windRipple = 0.78 + 0.22 * sin(diagX * 3.7 + wyW * 2.1);
diffuseColor.a *= organicVeil * topFeather * botFeather * windRipple;`,
      );
  };

  // Sunlit canyon-mouth desert haze veil for reverse view (03-front-back-rough):
  // FrontSide planes rotated to face -Z so they are 100% backface-culled on forward views (front.test / front-fwd-rough).
  const exitHaze = new THREE.MeshBasicMaterial({
    name: 'front_canyon_exit_haze_mat',
    color: 0xffd79e,
    transparent: true,
    opacity: 1.0,
    depthWrite: false,
    // Its only mesh is the zero-triangle handle `front_canyon_exit_haze` (geometry.ts): nothing is drawn with it.
    colorWrite: false,
    side: THREE.FrontSide,
  });
  exitHaze.customProgramCacheKey = () => 'MeshBasicMaterial_front_exit_haze_v20';
  exitHaze.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vHazeWorldPos;\nvarying float vHazeCamFade;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vec3 hazeWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
vHazeWorldPos = hazeWorldPos;
// Camera-distance fade: 0 before camera is within 2.5 m (cutoff 2.65 m), smooth ramp over 2.70 m (2.65..5.35 m).
// Full 1.0 at front-back (z = 4.6, d = 6.05 m) and ramp look-back (z = -2.6, d = 13.25 m) -> 0 px changed.
vHazeCamFade = smoothstep(2.65, 5.35, abs(cameraPosition.z - hazeWorldPos.z));`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vHazeWorldPos;
varying float vHazeCamFade;
float hazeFastSin(float x) {
  float t = fract(x * 0.15915494) * 2.0 - 1.0;
  return -4.0 * t * (1.0 - abs(t));
}`,
      )
      .replace(
        '#include <tonemapping_fragment>',
        `{
  float hx = vHazeWorldPos.x;
  float hy = vHazeWorldPos.y;
  float hz = vHazeWorldPos.z;
  float hNorm = clamp((hy + 1.15) / 2.75, 0.0, 1.0);
  // Late-afternoon desert sky & horizon gradient at the canyon mouth:
  // warm backlit amber ground dust -> glowing apricot-gold horizon -> crisp dusty-cerulean desert zenith
  vec3 lowMist = vec3(0.82, 0.44, 0.17);
  vec3 midHaze = vec3(0.97, 0.61, 0.27);
  vec3 horizonGlow = vec3(1.00, 0.81, 0.49);
  vec3 zenithSky = vec3(0.13, 0.34, 0.66);
  vec3 col = mix(lowMist, midHaze, smoothstep(0.03, 0.24, hNorm));
  col = mix(col, horizonGlow, smoothstep(0.20, 0.50, hNorm));
  col = mix(col, zenithSky, smoothstep(0.44, 0.96, hNorm) * 0.96);
  // Subtle deep-cerulean desert zenith richness at the top of the canyon aperture
  col = mix(col, vec3(0.08, 0.24, 0.56), smoothstep(1.35, 2.85, hy) * 0.42);
  // Directional late-afternoon solar-scatter aureole from the upper-left desert sun vs deeper cobalt-blue right zenith
  float skySunAureole = (1.0 - smoothstep(-0.75, 0.55, hx)) * smoothstep(-0.10, 0.95, hy) * (1.0 - smoothstep(1.65, 3.10, hy));
  col = mix(col, vec3(1.00, 0.88, 0.64), skySunAureole * 0.20);
  float rightCobalt = smoothstep(-0.20, 0.72, hx) * smoothstep(0.95, 2.60, hy);
  col = mix(col, vec3(0.07, 0.21, 0.52), rightCobalt * 0.22);
  // Delicate wind-swept high-altitude desert cirrus wisps with organic feathered break-up & warm sunlit undersides
  float cirrusBand = smoothstep(0.76, 1.48, hy) * (1.0 - smoothstep(2.55, 3.40, hy));
  float cWarp = hazeFastSin(hx * 2.1 - hy * 1.4 + 0.8) * 0.48 + hazeFastSin(hx * 4.8 + hy * 2.9) * 0.20;
  float cirrusA = smoothstep(0.62, 0.97, hazeFastSin(hy * 13.5 + hx * 1.6 + cWarp) * 0.5 + 0.5);
  float cirrusB = smoothstep(0.46, 0.93, hazeFastSin(hy * 24.0 - hx * 2.8 + cWarp * 1.4) * 0.5 + 0.5);
  float cirrusBreak = smoothstep(0.24, 0.88, hazeFastSin(hx * 3.7 + hy * 4.1 + cWarp * 0.85) * 0.5 + 0.5);
  float cirrusMask = cirrusBand * cirrusA * (0.36 + 0.64 * cirrusB) * (0.35 + 0.65 * cirrusBreak);
  vec3 cirrusTint = mix(vec3(1.00, 0.84, 0.58), vec3(1.00, 0.97, 0.92), smoothstep(0.95, 2.25, hy));
  cirrusTint = mix(cirrusTint, vec3(1.00, 0.90, 0.66), (1.0 - smoothstep(-0.55, 0.30, hx)) * 0.35);
  col = mix(col, cirrusTint, cirrusMask * 0.24);
  // Distant asymmetric tabular desert escarpment & lone butte with crisp sandstone caprock ledges and aerial perspective haze
  float farRidgeY = 0.26 + 0.24 * (1.0 - smoothstep(-0.34, 0.14, hx))
                  + 0.16 * smoothstep(0.34, 0.62, hx)
                  + hazeFastSin(hx * 6.8 - 0.9) * 0.018 + hazeFastSin(hx * 14.5 + 1.3) * 0.007;
  float farRidgeMask = smoothstep(farRidgeY + 0.011, farRidgeY - 0.005, hy) * smoothstep(-0.84, -0.22, hy);
  float farDepth = max(farRidgeY - hy, 0.0);
  float farSunRim = (1.0 - smoothstep(0.0, 0.034, farDepth)) * farRidgeMask;
  float farBackGlow = (1.0 - smoothstep(0.0, 0.12, max(hy - farRidgeY, 0.0))) * (1.0 - farRidgeMask) * smoothstep(-0.35, 0.12, hy);
  float farUndercut = smoothstep(0.018, 0.052, farDepth) * (1.0 - smoothstep(0.095, 0.170, farDepth)) * farRidgeMask;
  float farStrata = smoothstep(0.16, 0.86, 0.5 + 0.5 * hazeFastSin(hy * 42.0 + hazeFastSin(hy * 16.0) * 1.1 + hx * 0.9));
  // Upper-left sun grazes the left-facing escarpment facets while leeward flanks fall into hazy mauve-terracotta aerial shadow
  float farSunFace = clamp((1.0 - smoothstep(-0.26, 0.28, hx)) * 0.82 + (1.0 - smoothstep(0.36, 0.68, hx)) * smoothstep(0.22, 0.44, hx) * 0.72, 0.0, 1.0);
  float farBaseMist = smoothstep(0.16, 0.56, farDepth) * farRidgeMask;
  vec3 farShadow = mix(vec3(0.46, 0.30, 0.27), vec3(0.68, 0.48, 0.36), farStrata * 0.65);
  vec3 farLit = mix(vec3(0.78, 0.54, 0.36), vec3(0.97, 0.78, 0.52), farStrata * 0.60);
  vec3 farCol = mix(farShadow, farLit, farSunFace * 0.80);
  farCol *= (1.0 - farUndercut * 0.35);
  farCol = mix(farCol, vec3(1.00, 0.91, 0.65), clamp(farSunRim * (0.68 + farSunFace * 0.28), 0.0, 0.94));
  farCol = mix(farCol, vec3(0.95, 0.82, 0.62), farBaseMist * 0.52);
  col = mix(col, vec3(1.00, 0.90, 0.64), farBackGlow * 0.22);
  col = mix(col, farCol, farRidgeMask * 0.80);
  float mesaY = -0.03 + 0.28 * smoothstep(-0.16, -0.04, hx) * (1.0 - smoothstep(0.22, 0.36, hx))
              + 0.15 * smoothstep(0.18, 0.28, hx) * (1.0 - smoothstep(0.46, 0.62, hx))
              + 0.13 * (1.0 - smoothstep(-0.60, -0.32, hx))
              + hazeFastSin(hx * 9.2 + 0.7) * 0.014 + hazeFastSin(hx * 19.0 - 0.5) * 0.006;
  float mesaMask = smoothstep(mesaY + 0.005, mesaY - 0.004, hy) * smoothstep(-0.88, -0.34, hy);
  float mesaBackGlow = (1.0 - smoothstep(0.0, 0.22, max(hy - mesaY, 0.0))) * (1.0 - mesaMask) * smoothstep(-0.60, 0.08, hy);
  float mesaDepth = max(mesaY - hy, 0.0);
  // Stratified sandstone caprock rim, shadowed cliff undercut, crisp horizontal sedimentary beds, vertical erosional flutes, and fluted talus scree fans
  float capRim = (1.0 - smoothstep(0.0, 0.026, mesaDepth)) * mesaMask;
  float cliffUndercut = smoothstep(0.014, 0.040, mesaDepth) * (1.0 - smoothstep(0.072, 0.130, mesaDepth)) * mesaMask;
  float mesaBedA = 0.5 + 0.5 * hazeFastSin(hy * 46.0 + hazeFastSin(hy * 16.0 + hx * 0.8) * 1.1 + hx * 0.9);
  float mesaBedB = 0.5 + 0.5 * hazeFastSin(hy * 96.0 - hx * 1.8);
  float mesaBand = smoothstep(0.16, 0.86, mesaBedA * 0.66 + mesaBedB * 0.34);
  // Crisp stepped horizontal sandstone bench ledge in world-Y (geological bedding, not silhouette offset)
  float midBenchY = -0.055 + 0.008 * hazeFastSin(hx * 3.8 + 0.4);
  float midBenchDrop = midBenchY - hy;
  float midBenchGate = mesaMask * smoothstep(0.032, 0.075, mesaDepth);
  float midBenchRim = (1.0 - smoothstep(0.0, 0.014, abs(midBenchDrop))) * midBenchGate;
  float midBenchUnder = smoothstep(0.006, 0.024, midBenchDrop) * (1.0 - smoothstep(0.038, 0.068, midBenchDrop)) * midBenchGate;
  // Irregular multi-scale sandstone buttress flutes (breaking uniform vertical striping)
  float mesaFlute = 0.5 + 0.5 * hazeFastSin(hx * 15.5 + hazeFastSin(hx * 5.8 - hy * 2.8) * 1.95 + hazeFastSin(hx * 29.0 + hy * 9.0) * 0.38);
  float fluteEnvelope = smoothstep(0.014, 0.055, mesaDepth) * (1.0 - smoothstep(0.16, 0.28, mesaDepth)) * mesaMask * (0.40 + 0.60 * smoothstep(0.18, 0.82, hazeFastSin(hx * 6.8 + 1.4) * 0.5 + 0.5));
  float fluteCrevice = (1.0 - smoothstep(0.05, 0.32, mesaFlute)) * fluteEnvelope;
  float fluteRib = smoothstep(0.64, 0.94, mesaFlute) * fluteEnvelope;
  float talusApron = smoothstep(0.14, 0.35, mesaDepth) * mesaMask;
  float talusGully = 0.5 + 0.5 * hazeFastSin(hx * 24.0 + hy * 9.0 + hazeFastSin(hx * 7.8) * 1.25);
  float talusRidge = smoothstep(0.55, 0.92, talusGully) * talusApron;
  float talusShadow = (1.0 - smoothstep(0.08, 0.42, talusGully)) * talusApron;
  // Sunward left-facing buttresses (including secondary right-shoulder front face) vs leeward desert cliff shadow
  float mesaSunFace = clamp((1.0 - smoothstep(-0.08, 0.16, hx)) * smoothstep(-0.34, -0.02, hx)
                          + (1.0 - smoothstep(0.18, 0.34, hx)) * smoothstep(0.10, 0.22, hx) * 0.72
                          + (1.0 - smoothstep(-0.58, -0.26, hx)) * 0.74, 0.0, 1.0);
  // Crisp leeward escarpment shadow & cool atmospheric desert-violet cliff bounce on shaded mesa facets
  float mesaLeeCliff = clamp(smoothstep(0.02, 0.18, hx) * (1.0 - smoothstep(0.20, 0.32, hx))
                           + smoothstep(0.36, 0.54, hx) * 0.75, 0.0, 1.0) * smoothstep(0.008, 0.085, mesaDepth);
  vec3 mesaShadow = mix(vec3(0.22, 0.12, 0.14), vec3(0.50, 0.28, 0.20), mesaBand * 0.80);
  vec3 mesaLit = mix(vec3(0.82, 0.46, 0.22), vec3(1.00, 0.82, 0.45), mesaBand * 0.80);
  vec3 mesaCol = mix(mesaShadow, mesaLit, mesaSunFace * 0.94);
  mesaCol *= (1.0 - cliffUndercut * 0.58 - midBenchUnder * 0.36 - fluteCrevice * 0.34 - talusShadow * 0.22 - mesaLeeCliff * 0.30);
  mesaCol = mix(mesaCol, vec3(1.00, 0.82, 0.46), fluteRib * (0.14 + mesaSunFace * 0.30) + midBenchRim * (0.28 + mesaSunFace * 0.42));
  mesaCol = mix(mesaCol, vec3(0.82, 0.51, 0.27), talusApron * 0.28 + talusRidge * (0.18 + mesaSunFace * 0.18));
  mesaCol = mix(mesaCol, vec3(1.00, 0.94, 0.66), clamp(capRim * (0.84 + mesaSunFace * 0.20), 0.0, 0.97));
  col = mix(col, vec3(1.00, 0.90, 0.60), mesaBackGlow * 0.28);
  col = mix(col, mesaCol, mesaMask * 0.98);
  // Layered sunlit desert dune ridges with crisp asymmetric crests, sunlit windward slopes, and shaded terracotta slip faces
  float duneFarY = -0.34 + 0.068 * hazeFastSin(hx * 1.85 - 0.4) + 0.024 * hazeFastSin(hx * 4.3 + 1.1);
  float duneFarMask = smoothstep(duneFarY + 0.008, duneFarY - 0.004, hy) * smoothstep(-1.08, -0.58, hy);
  // Subtle warm atmospheric dust haze drifting along the far dune horizon base / mesa valley floor (Re-Judge 169 Gap 3)
  float horizonDrift = 0.78 + 0.22 * hazeFastSin(hx * 3.1 - hy * 4.5 + 0.6);
  float horizonBaseHaze = (1.0 - smoothstep(0.0, 0.26, max(hy - duneFarY, 0.0))) * (1.0 - duneFarMask) * smoothstep(-0.68, -0.24, hy);
  col = mix(col, vec3(0.98, 0.85, 0.62), horizonBaseHaze * horizonDrift * 0.26);
  float duneFarDrop = max(duneFarY - hy, 0.0);
  float duneFarSx = hx - duneFarDrop * 1.45;
  float duneFarSlope = 0.125 * hazeFastSin(duneFarSx * 1.85 + 1.1708) + 0.075 * hazeFastSin(duneFarSx * 4.3 + 2.6708);
  float duneFarCrest = (1.0 - smoothstep(0.0, 0.019, duneFarDrop)) * duneFarMask;
  float duneFarLee = smoothstep(0.004, 0.090, duneFarDrop) * clamp((1.0 - smoothstep(-0.18, 0.14, duneFarSlope)) * 0.62 + smoothstep(-0.30, 0.30, hx) * 0.48, 0.0, 1.0);
  float duneFarWave = hazeFastSin(hy * 68.0 - hx * 5.4 + hazeFastSin(hx * 3.4 + hy * 8.0) * 0.95);
  float duneFarRipCrest = max(duneFarWave, 0.0);
  duneFarRipCrest = duneFarRipCrest * duneFarRipCrest;
  float duneFarRipTrough = max(-duneFarWave, 0.0);
  float duneFarShoulder = (1.0 - smoothstep(0.015, 0.20, duneFarDrop)) * (1.0 - duneFarLee * 0.65);
  vec3 duneFarCol = mix(vec3(0.84, 0.51, 0.21), vec3(0.24, 0.10, 0.065), duneFarLee * 0.88);
  duneFarCol *= (0.89 + 0.26 * duneFarRipCrest - 0.22 * duneFarRipTrough * (0.55 + 0.45 * duneFarShoulder));
  duneFarCol = mix(duneFarCol, vec3(1.00, 0.92, 0.60), duneFarCrest * (0.80 + 0.20 * duneFarRipCrest));
  // Soft distance veil on the far dune itself so foreground dune crest pops forward with desert depth
  float duneFarVeil = (1.0 - smoothstep(0.0, 0.18, duneFarDrop)) * 0.16 + smoothstep(-0.64, -0.34, hy) * 0.10;
  duneFarCol = mix(duneFarCol, vec3(0.96, 0.83, 0.60), clamp(duneFarVeil, 0.0, 0.24));
  col = mix(col, duneFarCol, duneFarMask * 0.95);
  float duneNearY = -0.58 + 0.058 * hazeFastSin(hx * 2.1 + 1.35) + 0.020 * hazeFastSin(hx * 5.2 - 0.6);
  float duneNearMask = smoothstep(duneNearY + 0.007, duneNearY - 0.004, hy) * smoothstep(-1.18, -0.78, hy);
  float duneNearDrop = max(duneNearY - hy, 0.0);
  float duneNearSx = hx - duneNearDrop * 1.65;
  float duneNearSlope = 0.122 * hazeFastSin(duneNearSx * 2.1 + 2.9208) + 0.072 * hazeFastSin(duneNearSx * 5.2 + 0.9708);
  float duneNearCrest = (1.0 - smoothstep(0.0, 0.018, duneNearDrop)) * duneNearMask;
  // Upper-left sun casts a sweeping slanted terracotta-umber leeward slip-face shadow beneath the near dune crest
  float duneNearLee = smoothstep(0.003, 0.068, duneNearDrop) * clamp((1.0 - smoothstep(-0.18, 0.16, duneNearSlope)) * 0.65 + smoothstep(-0.32, 0.24, hx) * 0.45, 0.0, 1.0);
  float duneNearPhase = hy * 62.0 + hx * 5.8 + hazeFastSin(hx * 3.6 - hy * 6.5) * 1.15;
  float duneNearWaveA = hazeFastSin(duneNearPhase);
  float duneNearWaveB = hazeFastSin(duneNearPhase * 2.05 - 0.7 + hazeFastSin(hx * 7.2) * 0.55);
  float duneNearComb = duneNearWaveA * 0.70 + duneNearWaveB * 0.30;
  float duneNearRipCrest = max(duneNearComb, 0.0);
  duneNearRipCrest = duneNearRipCrest * duneNearRipCrest;
  float duneNearRipTrough = max(-duneNearComb, 0.0);
  float duneNearDrift = 0.62 + 0.38 * hazeFastSin(hx * 4.8 + hy * 9.0 + 0.8);
  float duneNearShoulder = (1.0 - smoothstep(0.012, 0.28, duneNearDrop)) * (1.0 - duneNearLee * 0.58) * duneNearDrift;
  vec3 duneNearCol = mix(vec3(0.83, 0.48, 0.17), vec3(0.16, 0.065, 0.04), duneNearLee * 0.96);
  duneNearCol *= (0.84 + 0.42 * duneNearRipCrest * (0.45 + 0.55 * duneNearShoulder) - 0.34 * duneNearRipTrough * (0.40 + 0.60 * duneNearShoulder));
  duneNearCol = mix(duneNearCol, vec3(1.00, 0.95, 0.66), clamp(duneNearCrest * (0.86 + 0.14 * duneNearRipCrest) + duneNearRipCrest * duneNearShoulder * 0.30, 0.0, 0.96));
  // Subtle sunlit desert valley haze directly behind the near dune ridge separating near & far dunes
  float duneValleyMist = (1.0 - smoothstep(0.0, 0.15, max(hy - duneNearY, 0.0))) * (1.0 - duneNearMask) * smoothstep(-0.72, -0.44, hy);
  col = mix(col, vec3(1.00, 0.88, 0.62), duneValleyMist * 0.24);
  col = mix(col, duneNearCol, duneNearMask * 0.97);
  // Wind-sheared golden sand streamer blowing gently off the sunlit near dune crest
  float crestStreamerBand = (1.0 - smoothstep(0.002, 0.052, max(hy - duneNearY, 0.0))) * (1.0 - duneNearMask) * smoothstep(-0.55, 0.35, hx);
  float crestStreamerWisp = smoothstep(0.30, 0.92, hazeFastSin(hx * 9.5 - hy * 22.0 + 0.5) * 0.5 + 0.5);
  col = mix(col, vec3(1.00, 0.89, 0.60), crestStreamerBand * crestStreamerWisp * 0.34);
  // Sunlit drifting desert dust veil skimming low across the canyon exit floor (attenuated over shaded dune lee)
  float dustWaveA = hazeFastSin(hx * 2.4 + hy * 1.6 + hz * 0.8) * 0.5 + 0.5;
  float dustWaveB = hazeFastSin(hx * 5.2 - hy * 3.0 + 1.4) * 0.5 + 0.5;
  float dustPlume = smoothstep(0.42, 0.92, dustWaveA * 0.62 + dustWaveB * 0.38)
                  * smoothstep(-1.14, -0.76, hy) * (1.0 - smoothstep(0.08, 0.38, hNorm));
  float mouthSunPool = (1.0 - smoothstep(-0.98, -0.62, hy)) * (1.0 - smoothstep(0.08, 1.02, abs(hx))) * (1.0 - duneNearLee * 0.45);
  col = mix(col, vec3(1.00, 0.80, 0.44), clamp(dustPlume * 0.18 + mouthSunPool * 0.14, 0.0, 0.28));
  // Delicate sun-ward upper-left atmospheric scatter (softened over foreground mesa silhouette so rock mass reads solid)
  float sunScatter = smoothstep(-0.95, 0.95, -hx * 0.55 + hy * 0.32) * smoothstep(0.24, 0.92, hNorm);
  float shaftCoord = hx * 0.95 + hy * 0.50 - hz * 0.12;
  float shaftSoft = smoothstep(0.30, 0.92, hazeFastSin(shaftCoord * 2.2 + 0.7) * 0.5 + 0.5)
                  * smoothstep(0.10, 0.68, hNorm) * (1.0 - smoothstep(0.62, 0.96, hNorm) * 0.75)
                  * (1.0 - mesaMask * 0.55);
  col = mix(col, vec3(1.00, 0.90, 0.66), clamp(sunScatter * 0.13 + shaftSoft * 0.13, 0.0, 0.24));
  // Tuck lateral fade behind the opaque ragged canyon walls so no flat-tan border strip shows,
  // and keep floorFade crisp so the sunlit exit dunes meet the shadowed canyon floor cleanly
  float edgeRipple = hazeFastSin(hy * 2.6 + (hx >= 0.0 ? 1.2 : -1.2)) * 0.035;
  float xFade = smoothstep(1.28 + edgeRipple, 0.96 + edgeRipple, abs(hx));
  float mistFloorY = -1.16 + hx * hx * 0.08 + hazeFastSin(hx * 3.8) * 0.035;
  float floorFade = smoothstep(mistFloorY, mistFloorY + 0.44, hy);
  float groundMist = smoothstep(mistFloorY, mistFloorY + 0.34, hy) * (1.0 - smoothstep(-0.84, -0.18, hy)) * 0.24;
  float topFade = (1.0 - smoothstep(10.8, 12.3, hy));
  float baseAlpha = 0.74 + hNorm * 0.22 + shaftSoft * 0.06 + dustPlume * 0.14 + groundMist;
  if (vHazeCamFade <= 0.001) discard;
  float alpha = clamp(baseAlpha * xFade * floorFade * topFade, 0.0, 0.96) * opacity * vHazeCamFade;
  gl_FragColor = vec4(col, alpha);
}
#include <tonemapping_fragment>`,
      );
  };
  exitHaze.needsUpdate = true;

  const sandDriftsLambert = new THREE.MeshLambertMaterial({
    name: 'front_sand_drifts_lambert',
    color: 0xffffff,
    map: dummyWhiteSrgbTex,
    normalMap: dummyFlatNormalTex,
    normalScale: new THREE.Vector2(0.95, 0.95),
    aoMap: dummyWhiteLinearTex,
    aoMapIntensity: 0.42,
    vertexColors: true,
  });
  applyFrontCanyonShadow(sandDriftsLambert, 'sandFloor');
  applyFrontCanyonShadow(carvedSandstone, 'door', 'facade');
  applyFrontCanyonShadow(carvedReliefLight, 'door', 'facade');

  const allMaterials: THREE.Material[] = [
    carvedSandstone,
    carvedReliefLight,
    weatheredStepStone,
    layeredRedCliff,
    canyonRock,
    looseBoulderRock,
    rippledSand,
    agedBronze,
    sandWisp,
    exitHaze,
    sandDriftsLambert,
  ];

  return {
    carvedSandstone,
    carvedReliefLight,
    weatheredStepStone,
    layeredRedCliff,
    canyonRock,
    looseBoulderRock,
    rippledSand,
    agedBronze,
    sandWisp,
    exitHaze,
    sandDriftsLambert,
    dispose: () => {
      dummyWhiteSrgbTex.dispose();
      dummyWhiteLinearTex.dispose();
      dummyFlatNormalTex.dispose();
      for (const m of allMaterials) m.dispose();
    },
  };
}
