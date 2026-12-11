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
  readonly sandWisp: THREE.MeshBasicMaterial;
  readonly dispose: () => void;
}

/**
 * Injects deterministic world-space S02 diagonal canyon shadow (cutting across the upper-left frieze,
 * left colossus torso, and lower sun-disc door) plus the foreground canyon-mouth floor shadow
 * with zero extra lights and zero extra draw calls.
 */
export function applyFrontCanyonShadow(
  mat: THREE.MeshStandardMaterial | THREE.MeshLambertMaterial,
  mode: 'unified' | 'door' = 'door',
): void {
  const isUnified = mode === 'unified';
  const prevCacheKey = mat.customProgramCacheKey?.bind(mat);
  const tag = `_front_canyon_${mode}_v2`;
  mat.customProgramCacheKey = () => `${prevCacheKey ? prevCacheKey() : mat.type}${tag}`;
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vFrontWorldPos;${isUnified ? '\nvarying vec3 vFrontWorldNormal;\nattribute float aFrontSand;\nvarying float vFrontSand;' : ''}`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vFrontWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;${isUnified ? '\nvFrontWorldNormal = normalize(mat3(modelMatrix) * normal);\nvFrontSand = aFrontSand;' : ''}`,
      );

    const surfaceDetailGlsl = isUnified
      ? `  float ripple = 0.0;
  float fineGrain = 0.0;
  if (vFrontSand > 0.5) {
    float wavePhase = wz * 15.5 + wx * 2.1 + sin(wx * 1.65 + wz * 0.85) * 1.65 + sin(wx * 3.8 - wz * 1.9) * 0.45;
    ripple = sin(wavePhase) * 0.76 + sin(wavePhase * 2.0 + 0.7) * 0.24;
  } else if (wz < 2.2) {
    float grainA = sin(wx * 11.7 + wy * 9.3) * cos(wx * 17.3 - wy * 13.1);
    stoneMod *= 1.0 + grainA * 0.055;
    float colDistX = abs(abs(wx) - 1.40);
    if (wz > 0.64 && wy < 2.55 && colDistX < 0.76) {
      float colMask = smoothstep(0.76, 0.66, colDistX)
                    * smoothstep(0.64, 0.78, wz)
                    * smoothstep(2.55, 2.38, wy);
      vec3 cn = vFrontWorldNormal;
      // Subtle monolithic sandstone pitting, sparse sedimentary fissures & carved collar/facial relief (single noise tap)
      vec2 cp = vec2(wx * 16.0 + wz * 11.0, wy * 16.0);
      float nStone = frontStoneNoise(cp);
      float strataCrack = smoothstep(0.92, 0.995, abs(sin(wy * 10.5 + nStone * 2.2 + wx * 0.8))) * 0.14;
      float collarAO = smoothstep(0.14, 0.0, abs(wy - 1.26)) * smoothstep(0.34, 0.16, colDistX) * 0.22;
      float waistAO = smoothstep(0.06, 0.0, abs(wy - 0.52)) * smoothstep(0.44, 0.32, colDistX) * 0.26;
      float pitDark = smoothstep(0.20, 0.03, nStone) * 0.24 + strataCrack + collarAO + waistAO;
      float underAO = smoothstep(0.32, -0.48, cn.y) * 0.54;
      float sideAO = smoothstep(0.46, -0.26, cn.z) * 0.36;
      float planeLit = clamp(cn.y * 0.58 + cn.z * 0.42, 0.0, 1.0) * 0.16;
      float colRelief = (1.0 - underAO) * (1.0 - sideAO) * max(0.36, 1.0 - pitDark)
                      * (0.98 + (nStone - 0.5) * 0.20 + grainA * 0.09 + planeLit);
      stoneMod *= mix(1.0, clamp(colRelief, 0.32, 1.22), colMask);
    } else if (abs(wx) > 2.00) {
      float pylonMask = smoothstep(2.00, 2.22, abs(wx));
      vec3 pn = vFrontWorldNormal;
      vec2 pp = vec2(wx * 1.9 + wz * 2.2, wy * 5.1);
      float nPylonBed = frontStoneNoise(pp);
      float bedCrack = smoothstep(0.26, 0.06, nPylonBed) * 0.28;
      float innerCornerAO = smoothstep(2.55, 2.05, abs(wx)) * smoothstep(0.95, 0.25, wz) * 0.20;
      float batterLit = clamp(pn.y * 0.35 + pn.z * 0.30, 0.0, 1.0) * 0.10;
      float pylonRelief = (1.0 - bedCrack) * (1.0 - innerCornerAO)
                        * (0.96 + (nPylonBed - 0.5) * 0.28 + grainA * 0.09 + batterLit);
      stoneMod *= mix(1.0, clamp(pylonRelief, 0.44, 1.16), pylonMask);
    }
    if (wy > 3.55) {
      float upperCliffMask = smoothstep(3.55, 3.90, wy);
      float strataCrack = smoothstep(0.80, 0.98, abs(sin(wy * 3.8 + wx * 0.45)));
      stoneMod *= 1.0 - upperCliffMask * strataCrack * 0.22;
    } else if (wy > 2.55) {
      float lintelMask = smoothstep(2.55, 2.85, wy) * smoothstep(3.55, 3.35, wy);
      stoneMod *= 1.0 - lintelMask * (0.05 + 0.06 * clamp(grainA * 0.5 + 0.5, 0.0, 1.0));
    }
  }`
      : `  if (wz < 0.65 && abs(wx) < 0.82) {
    vec2 sd = vec2(wx, wy - 0.96);
    float sunDist = length(sd);
    // Deep recessed inner hub ring & outer rim channel of the carved solar wheel (SR2 02)
    float innerGroove = smoothstep(0.055, 0.0, abs(sunDist - 0.145));
    float outerGroove = smoothstep(0.062, 0.0, abs(sunDist - 0.375));
    float hubBowl = smoothstep(0.14, 0.05, sunDist) * 0.24;
    // 16 carved triangular radial sun-rays recessed between inner & outer rings
    float rayBand = smoothstep(0.15, 0.19, sunDist) * smoothstep(0.38, 0.34, sunDist);
    float ang = atan(sd.y, sd.x);
    float rayNotch = smoothstep(0.20, 0.88, cos(ang * 16.0)) * rayBand;
    // Subtle sun-lit upper-left bevel catchlight vs deep lower-right carved shadow
    float bevelLit = clamp((-sd.x * 0.65 + sd.y * 0.75) * 1.4, -0.18, 0.18) * (innerGroove + outerGroove);
    float sunRelief = innerGroove * 0.52 + outerGroove * 0.56 + rayNotch * 0.44 + hubBowl;
    // Deep vertical door-seam recess shadows flanking the sealed slab + under-lintel shadow
    float sideSeam = smoothstep(0.46, 0.66, abs(wx)) * 0.48;
    float topShadow = smoothstep(2.18, 2.48, wy) * 0.34;
    float slabGrain = sin(wx * 13.0 + wy * 11.0) * cos(wx * 19.0 - wy * 15.0) * 0.045;
    stoneMod *= clamp(1.0 - sunRelief - sideSeam - topShadow + bevelLit + slabGrain, 0.26, 1.12);
  }`;

    const sandRippleApply = isUnified
      ? `  if (vFrontSand > 0.5) { stoneMod *= 1.0 + ripple * mix(0.18, 0.12, fgSun) + fineGrain; }\n`
      : '';

    const fragNoiseHelpers = isUnified
      ? `
float frontStoneHash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float frontStoneNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(frontStoneHash(i), frontStoneHash(i + vec2(1.0, 0.0)), u.x),
    mix(frontStoneHash(i + vec2(0.0, 1.0)), frontStoneHash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}`
      : '';

    const zFadeExpr = isUnified
      ? 'vFrontSand > 0.5 ? smoothstep(1.90, 0.90, wz) : smoothstep(2.55, 1.55, wz)'
      : 'smoothstep(2.55, 1.55, wz)';
    const bandWeightExpr = isUnified ? '(vFrontSand > 0.5 ? 0.58 : 0.84)' : '0.84';

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vFrontWorldPos;${isUnified ? '\nvarying vec3 vFrontWorldNormal;\nvarying float vFrontSand;' : ''}${fragNoiseHelpers}`,
      )
      .replace(
        '#include <tonemapping_fragment>',
        `{
  float wx = vFrontWorldPos.x;
  float wy = vFrontWorldPos.y;
  float wz = vFrontWorldPos.z;
  float stoneMod = 1.0;
${surfaceDetailGlsl}

  // Steeper diagonal canyon shadow across left colossus + deep foreground shadow band (S02)
  float fgEdge = (3.15 - wx * 0.46) - wz;
  float fgSun = smoothstep(-0.22, 0.22, fgEdge);
  float facadeBand = 0.0;
  if (wz < 2.75) {
    float upperDiag = (wy - 0.86) + (wx - 0.04) * 1.24;
    float zFade = ${zFadeExpr};
    facadeBand = smoothstep(0.15, -0.15, upperDiag)
               * zFade
               * smoothstep(-2.65, -2.10, wx);
  }
  float sunFactor = fgSun * (1.0 - facadeBand * ${bandWeightExpr});
${sandRippleApply}  vec3 deepShadow = ${isUnified ? 'vFrontSand > 0.5 ? mix(vec3(0.095, 0.068, 0.062), vec3(0.05, 0.036, 0.034), smoothstep(3.8, 7.8, wz)) : vec3(0.24, 0.18, 0.17)' : 'vec3(0.24, 0.18, 0.17)'};
  vec3 canyonTint = mix(deepShadow, vec3(1.22, 1.05, 0.87), sunFactor);
  gl_FragColor.rgb *= canyonTint * stoneMod;
}
#include <tonemapping_fragment>`,
      );
  };
  mat.needsUpdate = true;
}

/**
 * Injects pixel-sharp world-space stratified sandstone ledges, angular fracture crevices,
 * mineral grit, and faceted court bounce-light relief onto MeshBasicMaterial canyon/cliff walls
 * (zero blur at close range, zero extra lights, zero extra draw calls).
 */
export function applyCanyonRockDetail(
  mat: THREE.MeshBasicMaterial,
  isOuterCanyon: boolean,
): void {
  const prevCacheKey = mat.customProgramCacheKey?.bind(mat);
  const tag = isOuterCanyon ? '_front_canyon_rock_v2' : '_front_cliff_rock_v2';
  mat.customProgramCacheKey = () => `${prevCacheKey ? prevCacheKey() : mat.type}${tag}`;
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vRockWorldPos;
varying vec3 vRockWorldNormal;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vRockWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
vRockWorldNormal = normalize(mat3(modelMatrix) * normal);`,
      );

    const outerContrastGlsl = `  // Unified S02 sandstone cliffs (z < 4.5) + dark silhouetted slot-canyon walls & boulders (z >= 4.5) in 1 draw call
  if (wz < 4.5) {
    float cliffRim = clamp(max(0.0, nrm.y) * 0.55 + shelfLip * 0.45, 0.0, 1.0);
    float mouthShade = smoothstep(4.5, 1.9, wz);
    vec3 cliffShadow = mix(vec3(0.24, 0.18, 0.16), vec3(0.64, 0.53, 0.45), mouthShade);
    vec3 cliffSun = mix(vec3(0.58, 0.46, 0.38), vec3(1.04, 0.88, 0.70), mouthShade);
    vec3 cliffLight = mix(cliffShadow, cliffSun, cliffRim);
    gl_FragColor.rgb = gl_FragColor.rgb * strataHue * cliffLight * detailMod;
  } else {
    float courtProx = smoothstep(9.2, 4.4, wz);
    float courtFace = max(0.0, -nrm.z);
    float rimAngle = clamp(courtFace * 0.92 + max(0.0, nrm.y) * 0.18, 0.0, 1.0);
    float mouthRim = smoothstep(7.8, 4.5, wz) * clamp(courtFace * 0.95 + 0.12, 0.0, 1.0);
    float rimLight = clamp(courtProx * (0.06 + rimAngle * 0.72) + mouthRim * 0.36, 0.0, 1.0);
    float lipCatch = clamp(shelfLip * (0.24 + courtProx * 0.68) + max(0.0, bumpSlope) * 0.42, 0.0, 1.0);
    vec3 shadowTone = vec3(0.075, 0.055, 0.048);
    vec3 bounceTone = vec3(0.36, 0.27, 0.22);
    vec3 rimHighlight = vec3(1.18, 0.90, 0.64) * (rimLight * rimLight) * (0.22 + lipCatch * 0.72);
    vec3 rockShade = mix(shadowTone, bounceTone, rimLight) + rimHighlight * 0.48;
    gl_FragColor.rgb = gl_FragColor.rgb * strataHue * rockShade * detailMod;
  }`;

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vRockWorldPos;
varying vec3 vRockWorldNormal;
float frontRockHash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float frontRockNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(frontRockHash(i), frontRockHash(i + vec2(1.0, 0.0)), u.x),
    mix(frontRockHash(i + vec2(0.0, 1.0)), frontRockHash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}`,
      )
      .replace(
        '#include <tonemapping_fragment>',
        `{
  float wx = vRockWorldPos.x;
  float wy = vRockWorldPos.y;
  float wz = vRockWorldPos.z;
  vec3 nrm = vRockWorldNormal;

  // Seamless world-space wall coordinates (3 sine-free noise taps + screen-space chiseled shelf relief, zero striping)
  vec2 rp = vec2(wz + wx * 0.72, wy);
  float bedY = wy + wz * 0.06 + wx * 0.035;
  float nBeds = frontRockNoise(vec2(rp.x * 0.48, bedY * 3.4));
  float nLedge = frontRockNoise(vec2(rp.x * 1.85 - nBeds * 0.55, (bedY + (nBeds - 0.5) * 0.45) * 7.8 + 4.2));
  float nGrit = frontRockNoise(vec2(rp.x * 14.0, bedY * 24.0) + 5.1);

  float shelfA = smoothstep(0.30, 0.56, nBeds);
  float shelfB = smoothstep(0.34, 0.62, nLedge);
  float undercut = smoothstep(0.36, 0.14, nBeds) * 0.68 + smoothstep(0.30, 0.10, nLedge) * 0.32;
  float shelfLip = smoothstep(0.46, 0.60, nBeds) * (1.0 - smoothstep(0.60, 0.76, nBeds))
                 + smoothstep(0.48, 0.64, nLedge) * (1.0 - smoothstep(0.64, 0.80, nLedge)) * 0.55;

  float rockH = shelfA * 0.46 + shelfB * 0.30 + nGrit * 0.24 - undercut * 0.24;
  float bumpSlope = clamp((dFdy(rockH) * 24.0 - dFdx(rockH) * sign(wx + 0.001) * 16.0), -0.90, 0.98);

  vec3 umberBed = vec3(0.46, 0.39, 0.36);
  vec3 sandstoneBed = vec3(0.76, 0.63, 0.52);
  vec3 ochreBed = vec3(0.98, 0.84, 0.68);
  vec3 strataHue = mix(umberBed, sandstoneBed, shelfA);
  strataHue = mix(strataHue, ochreBed, shelfB * (0.42 + shelfA * 0.58));

  float creviceAO = 1.0 - undercut * 0.54;
  float ledgeLight = clamp(0.44 + nrm.y * 0.40 - nrm.z * 0.26 + bumpSlope * 0.92 + shelfLip * 0.52, 0.06, 1.65);
  float gritMod = 0.84 + (nGrit - 0.5) * 0.38;
  float detailMod = clamp((0.34 + ledgeLight * 0.72) * creviceAO * gritMod, 0.10, 1.78);

${outerContrastGlsl}
}
#include <tonemapping_fragment>`,
      );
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

  // Deep shadowed slot-canyon walls use vertexColors + pixel-sharp world-space rock relief (no blurry map)
  const canyonRock = new THREE.MeshBasicMaterial({
    name: 'front_canyon_rock',
    color: 0xb49c88,
    vertexColors: true,
  });

  const looseBoulderRock = new THREE.MeshStandardMaterial({
    name: 'front_loose_boulder_rock',
    map: atlas.canyonRock.map,
    roughnessMap: atlas.canyonRock.roughnessMap,
    bumpMap: atlas.canyonRock.bumpMap,
    bumpScale: 0.065,
    color: 0x7a4634,
    roughness: 0.85,
    metalness: 0.03,
  });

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

  const sandWisp = new THREE.MeshBasicMaterial({
    name: 'front_sand_wisp',
    map: atlas.sandPlumeMap,
    color: 0xffe8be,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  applyFrontCanyonShadow(carvedSandstone);
  applyFrontCanyonShadow(carvedReliefLight);
  applyCanyonRockDetail(canyonRock, true);
  applyCanyonRockDetail(layeredRedCliff, false);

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
    dispose: () => {
      for (const m of allMaterials) m.dispose();
    },
  };
}
