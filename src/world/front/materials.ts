// Shared PBR material palette for Area 2 (The canyon and the tomb front).
// Calibrated to config/look.json and kit/04-LOOK.md (bare carved sandstone, red layered cliff,
// dark water-worn canyon rock, rippled sunset sand, aged green-bronze seal seat, drifting sand wisps).

import * as THREE from 'three';
import type { FrontTextureAtlas } from './textures';

export interface FrontMaterials {
  readonly carvedSandstone: THREE.MeshStandardMaterial;
  readonly carvedReliefLight: THREE.MeshStandardMaterial;
  readonly weatheredStepStone: THREE.MeshStandardMaterial;
  readonly layeredRedCliff: THREE.MeshLambertMaterial;
  readonly canyonRock: THREE.MeshBasicMaterial;
  readonly looseBoulderRock: THREE.MeshStandardMaterial;
  readonly rippledSand: THREE.MeshLambertMaterial;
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
): void {
  const prevCacheKey = mat.customProgramCacheKey?.bind(mat);
  mat.customProgramCacheKey = () => `${prevCacheKey ? prevCacheKey() : mat.type}_front_canyon_shadow_v1`;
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

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vFrontWorldPos;`,
      )
      .replace(
        '#include <tonemapping_fragment>',
        `{
  float fgEdge = (3.45 - vFrontWorldPos.x * 0.52) - vFrontWorldPos.z;
  float fgSun = smoothstep(-0.42, 0.42, fgEdge);
  float upperDiag = (vFrontWorldPos.y - 1.25) + (vFrontWorldPos.x - 0.12) * 1.05;
  float facadeBand = smoothstep(0.18, -0.32, upperDiag)
                   * smoothstep(1.45, 0.72, vFrontWorldPos.z)
                   * smoothstep(-0.35, 0.48, vFrontWorldPos.y);
  float sunFactor = fgSun * (1.0 - facadeBand * 0.72);
  vec3 canyonTint = mix(vec3(0.24, 0.19, 0.18), vec3(1.14, 1.00, 0.85), sunFactor);
  gl_FragColor.rgb *= canyonTint;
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

  // Matte desert cliff & slot-canyon rock use MeshLambertMaterial (fast diffuse shading, zero specular glare)
  const layeredRedCliff = new THREE.MeshLambertMaterial({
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
  const rippledSand = new THREE.MeshLambertMaterial({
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
  applyFrontCanyonShadow(layeredRedCliff);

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
