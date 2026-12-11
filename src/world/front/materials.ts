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

  // Deep shadowed slot-canyon walls bake their crevice & canyon-mouth light into vertexColors for zero-cost shading
  const canyonRock = new THREE.MeshBasicMaterial({
    name: 'front_canyon_rock',
    map: atlas.canyonRock.map,
    color: 0xffffff,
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
