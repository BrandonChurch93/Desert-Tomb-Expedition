// Shared PBR material palette for Area 4 (The hall of pillars).
// Matches config/look.json recipes and kit/04-LOOK.md; all textures from createPillarsTextureAtlas.

import * as THREE from 'three';
import { softenMoteMaterial } from '../shared/softMotes';
import type { PillarsTextureAtlas } from './textures';
import { createPlumeMaterial, createShaftMaterial } from './softFx';

export interface PillarsMaterials {
  readonly sandstoneFloor: THREE.MeshStandardMaterial;
  readonly sandstoneWallRelief: THREE.MeshStandardMaterial;
  readonly carvedSandstone: THREE.MeshStandardMaterial;
  readonly farDoorSurround: THREE.MeshStandardMaterial;
  readonly ceilingStone: THREE.MeshStandardMaterial;
  readonly gildedColumn: THREE.MeshStandardMaterial;
  readonly sunSealGold: THREE.MeshStandardMaterial;
  readonly patinatedBronze: THREE.MeshStandardMaterial;
  readonly polishedMirrorBronze: THREE.MeshStandardMaterial;
  readonly forgedIron: THREE.MeshStandardMaterial;
  readonly darkOilBed: THREE.MeshStandardMaterial;
  readonly sandDrift: THREE.MeshStandardMaterial;
  readonly cobweb: THREE.MeshStandardMaterial;
  readonly flameCore: THREE.ShaderMaterial;
  readonly flameOuter: THREE.ShaderMaterial;
  readonly sunShaft: THREE.ShaderMaterial;
  readonly mirrorBeam: THREE.ShaderMaterial;
  readonly dustMote: THREE.MeshBasicMaterial;
  readonly dispose: () => void;
}

export function createPillarsMaterials(atlas: PillarsTextureAtlas): PillarsMaterials {
  const sandstoneFloor = new THREE.MeshStandardMaterial({
    name: 'pillars_sandstone_floor',
    map: atlas.sandstoneFloor.map,
    roughnessMap: atlas.sandstoneFloor.roughnessMap,
    bumpMap: atlas.sandstoneFloor.bumpMap,
    bumpScale: 0.045,
    roughness: 0.88,
    metalness: 0.03,
  });

  const sandstoneWallRelief = new THREE.MeshStandardMaterial({
    name: 'pillars_sandstone_wall_relief',
    map: atlas.sandstoneWallRelief.map,
    roughnessMap: atlas.sandstoneWallRelief.roughnessMap,
    bumpMap: atlas.sandstoneWallRelief.bumpMap,
    bumpScale: 0.06,
    roughness: 0.9,
    metalness: 0.02,
  });

  const carvedSandstone = new THREE.MeshStandardMaterial({
    name: 'pillars_carved_sandstone',
    map: atlas.sandstoneFloor.map,
    roughnessMap: atlas.sandstoneFloor.roughnessMap,
    bumpMap: atlas.sandstoneFloor.bumpMap,
    bumpScale: 0.055,
    color: 0xd8c19a,
    roughness: 0.85,
    metalness: 0.03,
  });
  // World-space dressed sandstone masonry variation & realistic oil-fire soot above the oil line
  // on the twin aisle trough walls, so they read as carved pale desert stone rather than flat dark boxes.
  carvedSandstone.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vStoneWorldPos;
        varying vec3 vStoneWorldNormal;`,
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vStoneWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vStoneWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vStoneWorldPos;
        varying vec3 vStoneWorldNormal;
        float stHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float stNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(stHash(i), stHash(i + vec2(1.0, 0.0)), u.x),
            mix(stHash(i + vec2(0.0, 1.0)), stHash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        // Oil trough stonework zone (x around +-2.55, y in [-3.52, -2.76])
        float inTroughX = smoothstep(1.95, 2.15, abs(vStoneWorldPos.x)) * (1.0 - smoothstep(2.92, 3.08, abs(vStoneWorldPos.x)));
        float inTroughY = (1.0 - smoothstep(-2.78, -2.65, vStoneWorldPos.y)) * smoothstep(-3.55, -3.48, vStoneWorldPos.y);
        float troughMask = inTroughX * inTroughY;
        if (troughMask > 0.01) {
          // Per-block warm pale sandstone tone shift + horizontal sedimentary strata
          float blockId = floor((vStoneWorldPos.z + 52.0) / 1.15);
          float blockTone = 0.90 + 0.20 * stHash(vec2(blockId, step(0.0, vStoneWorldPos.x) * 7.3));
          float strata = 0.94 + 0.12 * stNoise(vec2(vStoneWorldPos.z * 2.4, vStoneWorldPos.y * 16.0));
          // Carved pale sandstone base tint
          vec3 paleStone = vec3(0.95, 0.84, 0.65) * blockTone * strata;
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb * 1.18, paleStone, 0.45), troughMask);
          // Subtle horizontal carved recess seam mid-wall
          float midGroove = exp(-pow((vStoneWorldPos.y + 3.16) * 55.0, 2.0));
          diffuseColor.rgb *= 1.0 - 0.28 * midGroove * troughMask;
          // Heavy black charcoal/oil soot scorching above the oil line (y > -3.02)
          float sootNoise = stNoise(vec2(vStoneWorldPos.z * 2.8, vStoneWorldPos.y * 5.0)) * 0.65
            + stNoise(vec2(vStoneWorldPos.z * 7.5, vStoneWorldPos.y * 11.0)) * 0.35;
          float sootBand = smoothstep(-3.04 - sootNoise * 0.10, -2.84, vStoneWorldPos.y);
          float topLipScorch = smoothstep(-2.90, -2.80, vStoneWorldPos.y) * (0.45 + 0.55 * sootNoise);
          float soot = clamp((sootBand * 0.62 + topLipScorch * 0.38) * (0.72 + 0.45 * sootNoise), 0.0, 0.86);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.055, 0.045, 0.038), soot * troughMask);
          // Subtle golden sand dusting along the base plinth meeting the floor
          float baseSand = smoothstep(-3.36, -3.49, vStoneWorldPos.y) * (0.5 + 0.5 * stNoise(vec2(vStoneWorldPos.z * 3.1, 1.7)));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.84, 0.68, 0.44), baseSand * 0.35 * troughMask);
        }`,
      );
  };

  // Dedicated pale carved limestone for the monumental far door surround (zero emissive; catches existing fire & torch light)
  const farDoorSurround = new THREE.MeshStandardMaterial({
    name: 'pillars_far_door_surround_mat',
    map: atlas.sandstoneFloor.map,
    roughnessMap: atlas.sandstoneFloor.roughnessMap,
    bumpMap: atlas.sandstoneFloor.bumpMap,
    bumpScale: 0.055,
    color: 0xe8cfa2,
    roughness: 0.76,
    metalness: 0.04,
  });

  const ceilingStone = new THREE.MeshStandardMaterial({
    name: 'pillars_ceiling_stone',
    map: atlas.ceilingStone.map,
    roughnessMap: atlas.ceilingStone.roughnessMap,
    bumpMap: atlas.ceilingStone.bumpMap,
    bumpScale: 0.055,
    roughness: 0.92,
    metalness: 0.02,
  });

  const gildedColumn = new THREE.MeshStandardMaterial({
    name: 'pillars_gilded_column',
    map: atlas.gildedColumn.map,
    roughnessMap: atlas.gildedColumn.roughnessMap,
    bumpMap: atlas.gildedColumn.bumpMap,
    bumpScale: 0.05,
    roughness: 0.42,
    metalness: 0.72,
  });

  // Sun seal gold: rich hammered gold with beam-driven solar flare modulation (starts 0 in dark state)
  const sunSealGold = new THREE.MeshStandardMaterial({
    name: 'pillars_sun_seal_gold',
    map: atlas.hammeredGold.map,
    roughnessMap: atlas.hammeredGold.roughnessMap,
    bumpMap: atlas.hammeredGold.bumpMap,
    bumpScale: 0.035,
    color: 0xf7cc5c,
    roughness: 0.22,
    metalness: 0.88,
    emissive: new THREE.Color(0xffde85),
    emissiveMap: atlas.hammeredGold.map,
    emissiveIntensity: 0.0,
  });

  // The reflected shaft is a visible volume, not another scene light. Approximate
  // its incident light on the struck relief only: the central boss blazes warm gold
  // while the sculpted ray crests gleam brighter than their flanks.
  sunSealGold.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `
      #include <emissivemap_fragment>
      vec3 toMirror = normalize(mat3(viewMatrix) * vec3(2.0, -0.49, 7.93));
      vec3 halfway = normalize(toMirror + normalize(vViewPosition));
      float incidence = max(dot(normal, toMirror), 0.0);
      float glint = pow(max(dot(normal, halfway), 0.0), 12.0);
      totalEmissiveRadiance *= 0.42 + 0.95 * incidence + 2.35 * glint;
    `);
  };

  const patinatedBronze = new THREE.MeshStandardMaterial({
    name: 'pillars_patinated_bronze',
    map: atlas.patinatedBronze.map,
    roughnessMap: atlas.patinatedBronze.roughnessMap,
    bumpMap: atlas.patinatedBronze.bumpMap,
    bumpScale: 0.032,
    roughness: 0.56,
    metalness: 0.32,
  });

  const polishedMirrorBronze = new THREE.MeshStandardMaterial({
    name: 'pillars_polished_mirror_bronze',
    map: atlas.hammeredGold.map,
    roughnessMap: atlas.hammeredGold.roughnessMap,
    color: 0xc99248,
    roughness: 0.22,
    metalness: 0.86,
    emissive: new THREE.Color(0xffc966),
    emissiveIntensity: 0.0,
  });
  // Polished antique bronze mirror plate reflecting warm sunlight:
  // radial sunlit hotspot slightly off-center, falling off into rich burnished bronze at the bezel rim
  // with subtle hammered-metal micro-variation so mirrors never read as flat white ovals.
  polishedMirrorBronze.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `
      #include <emissivemap_fragment>
      #ifdef USE_MAP
        vec2 mPos = (vMapUv - vec2(0.5)) * 2.0;
        float mRad = clamp(length(mPos), 0.0, 1.0);
        // Slightly off-center reflected beam core for natural directional light catch
        float mCoreDist = length((mPos - vec2(0.05, 0.08)) * vec2(1.02, 0.95));
        float mHotspot = exp(-mCoreDist * mCoreDist * 1.45);
        float mRimShadow = smoothstep(1.0, 0.44, mRad);
        // Subtle burnished bronze texture variation from the hammered map
        float mGrain = 0.90 + 0.20 * dot(diffuseColor.rgb, vec3(0.333));
        float mView = 0.68 + 0.32 * pow(clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), 0.55);
        // Warm golden-cream hotspot shifting into burnished amber-bronze toward the rim
        vec3 mTint = mix(vec3(0.86, 0.56, 0.22), vec3(1.08, 0.94, 0.68), mHotspot);
        float mFalloff = (0.26 + 0.74 * mHotspot) * (0.38 + 0.62 * mRimShadow) * mGrain * mView;
        totalEmissiveRadiance *= mTint * mFalloff;
      #else
        float mirrorFace = abs(dot(normalize(normal), normalize(vViewPosition)));
        totalEmissiveRadiance *= 0.35 + 0.65 * pow(clamp(mirrorFace, 0.0, 1.0), 0.8);
      #endif
    `);
  };

  const forgedIron = new THREE.MeshStandardMaterial({
    name: 'pillars_forged_iron',
    color: 0x262422,
    roughness: 0.56,
    metalness: 0.84,
  });

  const darkOilBed = new THREE.MeshStandardMaterial({
    name: 'pillars_dark_oil_bed',
    color: 0x16110c,
    roughness: 0.18,
    metalness: 0.12,
  });

  const sandDrift = new THREE.MeshStandardMaterial({
    name: 'pillars_sand_drift',
    color: 0xc9a675,
    roughness: 0.94,
    metalness: 0.0,
  });

  const cobweb = new THREE.MeshStandardMaterial({
    name: 'pillars_cobweb',
    color: 0xcdc4b4,
    roughness: 0.95,
    metalness: 0.0,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // Soft fire plumes (no cone): a hot pale core inside a wider amber body, both drawn by the plume shader
  const flameCore = createPlumeMaterial({
    name: 'pillars_flame_core',
    core: 0xfff0c4,
    mid: 0xffb040,
    tip: 0xff6a12,
    opacity: 0.5,
    tongues: 2.2,
  });

  const flameOuter = createPlumeMaterial({
    name: 'pillars_flame_outer',
    core: 0xffa032,
    mid: 0xf2590c,
    tip: 0x8a1c02,
    opacity: 0.5,
    tongues: 3.0,
  });

  // Light in dusty air: soft feathered rim, natural falloff along length, subtle god-ray striations
  const sunShaft = createShaftMaterial({
    name: 'pillars_sun_shaft',
    color: 0xffe4b8,
    opacity: 0.22,
    rimPower: 2.8,
    fadeLowY: -3.2,
    fadeHighY: 5.3,
    lowLevel: 0.24,
    lengthFalloff: 0.35,
    endFeather: 0.06,
    streakStrength: 0.18,
  });

  const mirrorBeam = createShaftMaterial({
    name: 'pillars_mirror_beam',
    color: 0xffcd78,
    opacity: 0.095,
    rimPower: 3.5,
    fadeLowY: -10,
    fadeHighY: -9,
    lowLevel: 1.0,
    lengthFalloff: 0.32,
    endFeather: 0.06,
    streakStrength: 0.10,
  });

  const dustMote = softenMoteMaterial(
    new THREE.MeshBasicMaterial({
      name: 'pillars_dust_mote',
      color: 0xffe4b0,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );

  const all: THREE.Material[] = [
    sandstoneFloor,
    sandstoneWallRelief,
    carvedSandstone,
    farDoorSurround,
    ceilingStone,
    gildedColumn,
    sunSealGold,
    patinatedBronze,
    polishedMirrorBronze,
    forgedIron,
    darkOilBed,
    sandDrift,
    cobweb,
    flameCore,
    flameOuter,
    sunShaft,
    mirrorBeam,
    dustMote,
  ];

  return {
    sandstoneFloor,
    sandstoneWallRelief,
    carvedSandstone,
    farDoorSurround,
    ceilingStone,
    gildedColumn,
    sunSealGold,
    patinatedBronze,
    polishedMirrorBronze,
    forgedIron,
    darkOilBed,
    sandDrift,
    cobweb,
    flameCore,
    flameOuter,
    sunShaft,
    mirrorBeam,
    dustMote,
    dispose: () => {
      for (const m of all) m.dispose();
    },
  };
}
