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
    bumpScale: 0.04,
    color: 0xa69072,
    roughness: 0.88,
    metalness: 0.03,
  });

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

  // Sun seal gold: rich hammered gold with beam-driven emissive modulation (starts 0 in dark state)
  const sunSealGold = new THREE.MeshStandardMaterial({
    name: 'pillars_sun_seal_gold',
    map: atlas.hammeredGold.map,
    roughnessMap: atlas.hammeredGold.roughnessMap,
    bumpMap: atlas.hammeredGold.bumpMap,
    bumpScale: 0.035,
    color: 0xf2c24e,
    roughness: 0.24,
    metalness: 0.88,
    emissive: new THREE.Color(0xffd27a),
    emissiveMap: atlas.hammeredGold.map,
    emissiveIntensity: 0.0,
  });

  // The reflected shaft is a visible volume, not another scene light. Approximate
  // its incident light on the struck relief only: the boss turns through the
  // highlight and the ray flanks remain darker than their crests.
  sunSealGold.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `
      #include <emissivemap_fragment>
      vec3 toMirror = normalize(mat3(viewMatrix) * vec3(2.0, -0.49, 7.93));
      vec3 halfway = normalize(toMirror + normalize(vViewPosition));
      float incidence = max(dot(normal, toMirror), 0.0);
      float glint = pow(max(dot(normal, halfway), 0.0), 16.0);
      totalEmissiveRadiance *= 0.14 + 0.52 * incidence + 1.45 * glint;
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
    color: 0xf4dca4,
    roughness: 0.16,
    metalness: 0.72,
    emissive: new THREE.Color(0xfff0c8),
    emissiveIntensity: 0.0,
  });
  // Soften reflected sunlight across the oval mirror plate: bright cream-gold center,
  // warm golden taper toward the grazed rim so the bezel stays crisp around the glare.
  polishedMirrorBronze.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `
      #include <emissivemap_fragment>
      float mirrorFace = abs(dot(normalize(normal), normalize(vViewPosition)));
      totalEmissiveRadiance *= 0.42 + 0.78 * pow(clamp(mirrorFace, 0.0, 1.0), 0.7);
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
