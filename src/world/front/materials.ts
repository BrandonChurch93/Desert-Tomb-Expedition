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
varying vec3 vFrontWorldPos;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vFrontWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
      );

    const surfaceDetailGlsl = isSand
      ? `  // Crisp transverse wind-rippled desert sand relief (S02) across both sunlit and shadowed dunes
  float wavePhase = wz * 15.5 + wx * 2.1 + sin(wx * 1.65 + wz * 0.85) * 1.65 + sin(wx * 3.8 - wz * 1.9) * 0.45;
  float ripple = sin(wavePhase) * 0.72 + sin(wavePhase * 2.0 + 0.7) * 0.28;
  float fineGrain = sin(wx * 23.0 + wz * 19.0) * cos(wx * 31.0 - wz * 27.0) * 0.035;`
      : `  if (wz < 2.2) {
    float grainA = sin(wx * 11.7 + wy * 9.3) * cos(wx * 17.3 - wy * 13.1);
    stoneMod *= 1.0 + grainA * 0.055;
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
  }`;

    const sandRippleApply = isSand
      ? `  stoneMod *= 1.0 + ripple * mix(0.18, 0.12, fgSun) + fineGrain;\n`
      : '';

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vFrontWorldPos;`,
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
  float upperDiag = (wy - 1.38) + (wx - 0.18) * 1.08;
  float facadeBand = smoothstep(0.20, -0.30, upperDiag)
                   * smoothstep(1.85, 0.72, wz)
                   * smoothstep(-0.35, 0.45, wy);
  float sunFactor = fgSun * (1.0 - facadeBand * 0.74);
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
  const tag = isOuterCanyon ? '_front_canyon_rock_v1' : '_front_cliff_rock_v1';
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
      ? `  // S02 dramatic slot-canyon contrast: deep dark-umber shadowed foreground walls with warm golden court-edge bounce
  float courtProx = smoothstep(14.5, 6.5, wz);
  float courtFace = max(0.0, -nrm.z) * 0.65 + max(0.0, nrm.y) * 0.35;
  float edgeGlow = courtProx * (0.24 + courtFace * 0.85) * (0.58 + ledgeLight * 0.65);
  vec3 shadowTone = vec3(0.32, 0.24, 0.21);
  vec3 bounceTone = vec3(1.24, 0.90, 0.62);
  vec3 rockShade = mix(shadowTone, bounceTone, clamp(edgeGlow, 0.0, 1.0));
  gl_FragColor.rgb = gl_FragColor.rgb * rockShade * detailMod;`
      : `  // Sunlit stratified court & back cliffs with crisp fracture shadows
  gl_FragColor.rgb *= detailMod;`;

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vRockWorldPos;
varying vec3 vRockWorldNormal;
float frontRockHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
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

  // Project onto dominant wall plane (wz + wx*0.65, wy) for seamless organic 3D sandstone relief
  vec2 rp = vec2(wz + wx * 0.65, wy);
  vec2 warp = vec2(sin(rp.y * 0.85 + rp.x * 0.42), cos(rp.x * 0.68 - rp.y * 0.52)) * 0.38;

  // 4-octave hash value-noise rock relief (zero periodic stripes, zero contour loops, SwiftShader-fast)
  float strata = frontRockNoise(vec2(rp.x * 0.55 + warp.x * 0.8, rp.y * 3.1 + warp.y * 0.65));
  float nFaceA = frontRockNoise(rp * vec2(1.55, 1.35) + warp * 0.85);
  float nFaceB = frontRockNoise(rp * vec2(4.4, 5.2) - warp * 0.6 + 13.7);
  float nFine = frontRockNoise(rp * vec2(15.5, 18.0) + 5.1);

  // Sharp stepped ledge relief & angular cliff facets via screen-space height derivative (dFdx/dFdy)
  float shelf = smoothstep(0.30, 0.70, strata);
  float rockH = shelf * 0.46 + nFaceA * 0.28 + nFaceB * 0.17 + nFine * 0.09;
  float bumpSlope = clamp((dFdy(rockH) * 16.0 - dFdx(rockH) * sign(wx) * 11.0), -0.68, 0.78);
  float creviceAO = smoothstep(0.18, 0.58, rockH);

  float ledgeLight = clamp(0.40 + nrm.y * 0.40 - nrm.z * 0.30 + bumpSlope * 0.95, 0.0, 1.35);
  float detailMod = (0.44 + strata * 0.28 + ledgeLight * 0.48 + (nFine - 0.5) * 0.28)
                  * (0.58 + 0.42 * creviceAO);
  detailMod = clamp(detailMod, 0.16, 1.60);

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

  // Matte desert cliff & slot-canyon rock bake directional & canyon-mouth light into vertexColors (zero-cost shading)
  const layeredRedCliff = new THREE.MeshBasicMaterial({
    name: 'front_layered_red_cliff',
    map: atlas.layeredRedCliff.map,
    color: 0xffffff,
    vertexColors: true,
  });

  // Deep shadowed slot-canyon walls use vertexColors + pixel-sharp world-space rock relief (no blurry map)
  const canyonRock = new THREE.MeshBasicMaterial({
    name: 'front_canyon_rock',
    color: 0xb07c58,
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
