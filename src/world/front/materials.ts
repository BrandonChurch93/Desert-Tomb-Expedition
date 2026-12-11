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
  isSand = false,
): void {
  const prevCacheKey = mat.customProgramCacheKey?.bind(mat);
  const tag = isSand ? '_front_canyon_sand_v3' : '_front_canyon_shadow_v2';
  mat.customProgramCacheKey = () => `${prevCacheKey ? prevCacheKey() : mat.type}${tag}`;
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vFrontWorldPos;${isSand ? '' : '\nvarying vec3 vFrontWorldNormal;'}`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vFrontWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;${isSand ? '' : '\nvFrontWorldNormal = normalize(mat3(modelMatrix) * normal);'}`,
      );

    const surfaceDetailGlsl = isSand
      ? `  // Crisp transverse wind-rippled desert sand relief (S02) across both sunlit and shadowed dunes
  float wavePhase = wz * 15.5 + wx * 2.1 + sin(wx * 1.65 + wz * 0.85) * 1.65 + sin(wx * 3.8 - wz * 1.9) * 0.45;
  float ripple = sin(wavePhase) * 0.72 + sin(wavePhase * 2.0 + 0.7) * 0.28;
  float fineGrain = sin(wx * 23.0 + wz * 19.0) * cos(wx * 31.0 - wz * 27.0) * 0.035;`
      : `  if (wz < 2.2) {
    float grainA = sin(wx * 11.7 + wy * 9.3) * cos(wx * 17.3 - wy * 13.1);
    stoneMod *= 1.0 + grainA * 0.055;
    float colDistX = abs(abs(wx) - 1.40);
    if (wz > 0.64 && wy < 2.55 && colDistX < 0.76) {
      // Fast 2-tap chiseled Egyptian sandstone grain, pitting, kilt waist & anatomical crevice AO (zero extra registers)
      float colMask = smoothstep(0.76, 0.66, colDistX)
                    * smoothstep(0.64, 0.78, wz)
                    * smoothstep(2.55, 2.38, wy);
      vec3 cn = vFrontWorldNormal;
      vec2 cp = vec2(wx * 4.8 + wz * 2.8, wy * 5.6);
      float nStone = frontStoneNoise(cp * 1.7);
      float nPit = frontStoneNoise(cp * 7.2 + vec2(3.7, 1.9));
      float pitDark = smoothstep(0.30, 0.08, nPit) * 0.25 + smoothstep(0.24, 0.06, nStone) * 0.22
                    + smoothstep(0.055, 0.0, abs(wy - 0.52)) * smoothstep(0.44, 0.32, colDistX) * 0.22;
      float underAO = smoothstep(0.24, -0.58, cn.y) * 0.42;
      float sideAO = smoothstep(0.40, -0.32, cn.z) * 0.26;
      float planeLit = clamp(cn.y * 0.52 + cn.z * 0.44, 0.0, 1.0) * 0.14;
      float colRelief = (1.0 - underAO) * (1.0 - sideAO) * max(0.35, 1.0 - pitDark)
                      * (0.98 + (nStone - 0.5) * 0.26 + (nPit - 0.5) * 0.18 + planeLit);
      stoneMod *= mix(1.0, clamp(colRelief, 0.36, 1.22), colMask);
    } else if (abs(wx) > 2.00) {
      // Fast 1-tap weathered sandstone strata, grain & inner-reveal AO on flanking pylon buttresses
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
    if (wz < 0.55 && abs(wx) < 0.65) {
      float sunDist = length(vec2(wx, wy - 0.96));
      float sunGroove = smoothstep(0.06, 0.0, abs(sunDist - 0.16)) + smoothstep(0.07, 0.0, abs(sunDist - 0.36));
      stoneMod *= 1.0 - sunGroove * 0.26;
    }
  } else if (wz > 4.5) {
    // Fast 3-tap stratified desert sandstone bedding, sharp fracture lines & mineral grit on foreground boulders
    vec3 bn = vFrontWorldNormal;
    vec2 bp = vec2(wx * 8.5 + wz * 7.5, wy * 15.0);
    float nWarp = frontStoneNoise(bp * 0.45);
    float nStrata = frontStoneNoise(vec2(bp.x * 0.65 + nWarp * 1.1, bp.y * 1.35 + nWarp * 1.6));
    float nGrit = frontStoneNoise(bp * 2.8 + vec2(2.3, 4.1));
    float ledgeCrack = smoothstep(0.34, 0.08, nStrata) * 0.48;
    float pitSpeck = smoothstep(0.28, 0.06, nGrit) * 0.26;
    float underRock = smoothstep(0.22, -0.50, bn.y) * 0.42;
    float crownRim = clamp(bn.y * 0.72 - bn.z * 0.28, 0.0, 1.0) * 0.30;
    float shelfLight = smoothstep(0.62, 0.90, nStrata) * 0.22;
    stoneMod *= clamp(
      (1.0 - ledgeCrack) * (1.0 - pitSpeck) * (1.0 - underRock)
        * (0.94 + (nStrata - 0.5) * 0.34 + (nGrit - 0.5) * 0.28 + crownRim + shelfLight),
      0.28,
      1.32
    );
  }`;

    const sandRippleApply = isSand
      ? `  stoneMod *= 1.0 + ripple * mix(0.18, 0.12, fgSun) + fineGrain;\n`
      : '';

    const fragNoiseHelpers = isSand
      ? ''
      : `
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
}`;

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vFrontWorldPos;${isSand ? '' : '\nvarying vec3 vFrontWorldNormal;'}${fragNoiseHelpers}`,
      )
      .replace(
        '#include <tonemapping_fragment>',
        `{
  float wx = vFrontWorldPos.x;
  float wy = vFrontWorldPos.y;
  float wz = vFrontWorldPos.z;
  float stoneMod = 1.0;
${surfaceDetailGlsl}

  // Diagonal canyon shadow + foreground canyon-mouth shadow (S02)
  float fgEdge = (3.48 - wx * 0.54) - wz;
  float fgSun = smoothstep(-0.40, 0.40, fgEdge);
  float facadeBand = 0.0;
  if (wz < 2.65) {
    float upperDiag = (wy - 1.52) + (wx - 0.14) * 1.08;
    float zFade = ${isSand ? 'smoothstep(1.75, 0.90, wz)' : 'smoothstep(2.45, 1.55, wz)'};
    facadeBand = smoothstep(0.18, -0.22, upperDiag)
               * zFade
               * smoothstep(-2.32, -1.88, wx);
  }
  float sunFactor = fgSun * (1.0 - facadeBand * ${isSand ? '0.50' : '0.72'});
${sandRippleApply}  vec3 canyonTint = mix(vec3(0.23, 0.18, 0.17), vec3(1.14, 1.00, 0.85), sunFactor);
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

    const outerContrastGlsl = isOuterCanyon
      ? `  // S02 slot-canyon contrast: deep silhouetted dark-brown framing walls with crisp sunlit sandstone rim at court mouth
  float courtProx = smoothstep(13.2, 4.6, wz);
  float rimAngle = clamp(-nrm.z * 0.85 + nrm.y * 0.34 + (1.0 - abs(nrm.x)) * 0.25, 0.0, 1.0);
  float mouthRim = smoothstep(10.8, 6.2, wz) * smoothstep(3.2, 5.4, wz) * clamp(-nrm.z * 0.92 + 0.22, 0.0, 1.0);
  float rimLight = clamp(courtProx * (0.08 + rimAngle * 0.78) + mouthRim * 0.45, 0.0, 1.0);
  float lipCatch = clamp(shelfLip * (0.28 + courtProx * 0.72) + max(0.0, bumpSlope) * 0.48, 0.0, 1.0);
  vec3 shadowTone = vec3(0.15, 0.12, 0.11);
  vec3 bounceTone = vec3(0.56, 0.45, 0.38);
  vec3 rimHighlight = vec3(1.18, 0.94, 0.70) * (rimLight * rimLight) * (0.25 + lipCatch * 0.75);
  vec3 rockShade = mix(shadowTone, bounceTone, rimLight) + rimHighlight * 0.48;
  gl_FragColor.rgb = gl_FragColor.rgb * strataHue * rockShade * detailMod;`
      : `  // Sunlit stratified desert sandstone court cliffs darkening naturally toward the shadowed canyon mouth
  float cliffRim = clamp(max(0.0, nrm.y) * 0.55 + shelfLip * 0.45, 0.0, 1.0);
  float mouthShade = smoothstep(6.2, 2.2, wz);
  vec3 cliffShadow = mix(vec3(0.24, 0.19, 0.17), vec3(0.60, 0.50, 0.43), mouthShade);
  vec3 cliffSun = mix(vec3(0.52, 0.42, 0.35), vec3(0.98, 0.84, 0.68), mouthShade);
  vec3 cliffLight = mix(cliffShadow, cliffSun, cliffRim);
  gl_FragColor.rgb = gl_FragColor.rgb * strataHue * cliffLight * detailMod;`;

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
  vec3 nrm = normalize(vRockWorldNormal);

  // Seamless world-space wall coordinates (4 fast sine-free noise taps total, zero contour loops)
  vec2 rp = vec2(wz + wx * 0.72, wy);
  float nMacro = frontRockNoise(rp * vec2(0.32, 0.50));

  // Irregular fractured sedimentary bedding (organic geological warp, zero brick lines or loops)
  float bedY = wy + wz * 0.06 + wx * 0.035 + (nMacro - 0.5) * 0.72;
  float nBeds = frontRockNoise(vec2(rp.x * 0.48 + nMacro * 0.85, bedY * 3.4));
  float nLedge = frontRockNoise(vec2(rp.x * 1.85 - nMacro * 0.55, bedY * 7.8 + 4.2));
  float nGrit = frontRockNoise(vec2(rp.x * 14.0, bedY * 24.0) + 5.1);

  // Crisp stepped sandstone shelves with uneven thickness, deep undercuts, and fine horizontal laminae
  float shelfA = smoothstep(0.30, 0.56, nBeds);
  float shelfB = smoothstep(0.34, 0.62, nLedge);
  float undercut = smoothstep(0.36, 0.14, nBeds) * 0.68 + smoothstep(0.30, 0.10, nLedge) * 0.32;
  float shelfLip = smoothstep(0.46, 0.60, nBeds) * (1.0 - smoothstep(0.60, 0.76, nBeds))
                 + smoothstep(0.48, 0.64, nLedge) * (1.0 - smoothstep(0.64, 0.80, nLedge)) * 0.55;

  // Composite rock height for razor-sharp screen-space chiseled relief (dFdx/dFdy)
  float rockH = shelfA * 0.46 + shelfB * 0.30 + nGrit * 0.24 - undercut * 0.24;
  float bumpSlope = clamp((dFdy(rockH) * 24.0 - dFdx(rockH) * sign(wx + 0.001) * 16.0), -0.90, 0.98);

  // Natural desaturated desert sandstone palette (dark umber-brown, muted tan-sandstone, dusty ochre ledges — SR2 02)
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
    color: 0xf9dda8,
    transparent: true,
    opacity: 0.38,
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
