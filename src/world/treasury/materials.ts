// Shared PBR material palette for Area 4a (The side room / treasury).
// Matches config/look.json recipes and kit/04-LOOK.md; all textures from createTreasuryTextureAtlas.

import * as THREE from 'three';
import { softenMoteMaterial } from '../shared/softMotes';
import { createTorchPlumeMaterials } from '../shared/softFlames';
import { createClayJarMaterials } from './clayJars';
import type { TreasuryTextureAtlas } from './textures';

export interface TreasuryMaterials {
  readonly limestoneFloor: THREE.MeshStandardMaterial;
  readonly carvedReliefWall: THREE.MeshStandardMaterial;
  readonly limestoneWall: THREE.MeshStandardMaterial;
  readonly roughRockCeiling: THREE.MeshStandardMaterial;
  readonly sandDrift: THREE.MeshStandardMaterial;
  readonly chestWood: THREE.MeshStandardMaterial;
  readonly heroChestWood: THREE.MeshStandardMaterial;
  readonly lidBronze: THREE.MeshStandardMaterial;
  readonly jewelGold: THREE.MeshStandardMaterial;
  readonly jewelLapis: THREE.MeshStandardMaterial;
  readonly patinatedBronze: THREE.MeshStandardMaterial;
  readonly forgedIron: THREE.MeshStandardMaterial;
  readonly hammeredGold: THREE.MeshStandardMaterial;
  readonly dustyGold: THREE.MeshStandardMaterial;
  readonly lapisInlay: THREE.MeshStandardMaterial;
  readonly clayAmphora: THREE.MeshStandardMaterial;
  readonly linenCloth: THREE.MeshStandardMaterial;
  readonly jarDustDrift: THREE.MeshStandardMaterial;
  readonly tornChestCloth: THREE.MeshStandardMaterial;
  readonly wallDustVeil: THREE.MeshStandardMaterial;
  readonly cobweb: THREE.MeshStandardMaterial;
  readonly dustMote: THREE.MeshBasicMaterial;
  readonly flameCore: THREE.ShaderMaterial;
  readonly flameOuter: THREE.ShaderMaterial;
  readonly smallScorpion: THREE.MeshStandardMaterial;
  readonly scarabChitin: THREE.MeshStandardMaterial;
  readonly dispose: () => void;
}

export function createTreasuryMaterials(atlas: TreasuryTextureAtlas): TreasuryMaterials {
  const limestoneFloor = new THREE.MeshStandardMaterial({
    name: 'treasury_limestone_floor',
    map: atlas.limestoneFloor.map,
    roughnessMap: atlas.limestoneFloor.roughnessMap,
    bumpMap: atlas.limestoneFloor.bumpMap,
    bumpScale: 0.04,
    roughness: 0.9,
    metalness: 0.04,
  });

  const carvedReliefWall = new THREE.MeshStandardMaterial({
    name: 'treasury_carved_relief_wall',
    map: atlas.carvedReliefWall.map,
    roughnessMap: atlas.carvedReliefWall.roughnessMap,
    bumpMap: atlas.carvedReliefWall.bumpMap,
    bumpScale: 0.06,
    roughness: 0.86,
    metalness: 0.08,
  });

  const limestoneWall = new THREE.MeshStandardMaterial({
    name: 'treasury_limestone_wall',
    map: atlas.limestoneFloor.map,
    roughnessMap: atlas.limestoneFloor.roughnessMap,
    bumpMap: atlas.limestoneFloor.bumpMap,
    bumpScale: 0.045,
    color: 0xa6947c,
    roughness: 0.9,
    metalness: 0.03,
  });

  const roughRockCeiling = new THREE.MeshStandardMaterial({
    name: 'treasury_rough_rock_ceiling',
    map: atlas.roughRockCeiling.map,
    roughnessMap: atlas.roughRockCeiling.roughnessMap,
    bumpMap: atlas.roughRockCeiling.bumpMap,
    bumpScale: 0.08,
    roughness: 0.95,
    metalness: 0.02,
  });

  const sandDrift = new THREE.MeshStandardMaterial({
    name: 'treasury_sand_drift',
    color: 0xc9a675,
    roughness: 0.95,
    metalness: 0.0,
  });

  const chestWood = new THREE.MeshStandardMaterial({
    name: 'treasury_chest_wood',
    map: atlas.chestWood.map,
    roughnessMap: atlas.chestWood.roughnessMap,
    bumpMap: atlas.chestWood.bumpMap,
    bumpScale: 0.035,
    roughness: 0.88,
    metalness: 0.04,
  });

  const patinatedBronze = new THREE.MeshStandardMaterial({
    name: 'treasury_patinated_bronze',
    map: atlas.patinatedBronze.map,
    roughnessMap: atlas.patinatedBronze.roughnessMap,
    bumpMap: atlas.patinatedBronze.bumpMap,
    bumpScale: 0.028,
    roughness: 0.42,
    metalness: 0.78,
  });

  const forgedIron = new THREE.MeshStandardMaterial({
    name: 'treasury_forged_iron',
    color: 0x262422,
    roughness: 0.58,
    metalness: 0.84,
  });

  const hammeredGold = new THREE.MeshStandardMaterial({
    name: 'treasury_hammered_gold',
    map: atlas.hammeredGold.map,
    roughnessMap: atlas.hammeredGold.roughnessMap,
    bumpMap: atlas.hammeredGold.bumpMap,
    bumpScale: 0.025,
    color: 0xf2c14e,
    roughness: 0.24,
    metalness: 0.94,
  });

  const dustyGold = new THREE.MeshStandardMaterial({
    name: 'treasury_dusty_gold',
    map: atlas.hammeredGold.map,
    roughnessMap: atlas.hammeredGold.roughnessMap,
    bumpMap: atlas.hammeredGold.bumpMap,
    bumpScale: 0.03,
    color: 0xcfb274,
    roughness: 0.6,
    metalness: 0.58,
  });

  const lapisInlay = new THREE.MeshStandardMaterial({
    name: 'treasury_lapis_inlay',
    color: 0x1a3b7a,
    roughness: 0.34,
    metalness: 0.14,
  });

  const jarMats = createClayJarMaterials({
    clay: atlas.clayAmphora,
    linen: atlas.jarLinen,
  });
  const clayAmphora = jarMats.clayMaterial;
  const linenCloth = jarMats.clothMaterial;
  const jarDustDrift = jarMats.contactShadowMaterial;

  const tornChestCloth = new THREE.MeshStandardMaterial({
    name: 'treasury_torn_chest_cloth',
    color: 0xffffff,
    map: atlas.chestCloth.map,
    roughnessMap: atlas.chestCloth.roughnessMap,
    bumpMap: atlas.chestCloth.bumpMap,
    bumpScale: 0.034,
    vertexColors: true,
    roughness: 0.95,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const wallDustVeil = new THREE.MeshStandardMaterial({
    name: 'treasury_wall_dust_veil',
    color: 0x6b665f,
    roughness: 0.96,
    metalness: 0.0,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });

  // Delicate wispy gossamer cobwebs (never cartoon radial stickers), fading softly before every edge
  const cobweb = new THREE.MeshStandardMaterial({
    name: 'treasury_cobweb',
    color: 0xa6a4a0,
    roughness: 0.96,
    metalness: 0.0,
    transparent: true,
    opacity: 0.18,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  cobweb.userData.softWeb = true;
  cobweb.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vGossUv;\nvarying vec3 vGossWorldPos;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvGossUv = uv;\nvGossWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vGossUv;\nvarying vec3 vGossWorldPos;')
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        vec2 gP = vGossUv * 2.0 - 1.0;
        float gR = length(gP);
        float gAng = atan(gP.y, gP.x);
        // Soft wispy layered gossamer silk threads (irregular catenary drapes, no cartoon spokes)
        float w1 = sin(gP.x * 19.0 + sin(gP.y * 11.0) * 1.4) * 0.5 + 0.5;
        float w2 = sin(gP.y * 23.0 + sin(gP.x * 13.0) * 1.6) * 0.5 + 0.5;
        float w3 = sin((gP.x * 0.7 + gP.y * 0.7) * 31.0 + gAng * 3.0) * 0.5 + 0.5;
        float silk = pow(w1, 9.0) * 0.55 + pow(w2, 11.0) * 0.45 + pow(w3, 14.0) * 0.35;
        float veil = 0.09 * (0.5 + 0.5 * sin(gP.x * 5.0 - gP.y * 4.0));
        float edgeFade = (1.0 - smoothstep(0.45, 0.96, gR)) * smoothstep(0.05, 0.25, gR);
        // Attenuate into rear black recess so gossamer never glows in pitch dark
        float rearDim = 1.0 - 0.78 * smoothstep(9.1, 11.3, vGossWorldPos.x);
        diffuseColor.a *= clamp((silk + veil) * edgeFade * rearDim, 0.0, 1.0);`,
      );
  };
  cobweb.customProgramCacheKey = () => 'treasury-gossamer-web-v1';

  const dustMote = softenMoteMaterial(
    new THREE.MeshBasicMaterial({
      name: 'treasury_dust_mote',
      color: 0xf2d6a2,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    }),
  );

  // Soft fire plumes (no cone): a hot pale core inside a wider amber body (shared/softFlames.ts)
  const { flameCore, flameOuter } = createTorchPlumeMaterials('treasury');

  const smallScorpion = new THREE.MeshStandardMaterial({
    name: 'treasury_small_scorpion',
    color: 0x3d2b1f,
    roughness: 0.72,
    metalness: 0.06,
  });

  const scarabChitin = new THREE.MeshStandardMaterial({
    name: 'treasury_scarab_chitin',
    color: 0x0e0c0b,
    roughness: 0.19,
    metalness: 0.22,
  });

  const heroChestWood = new THREE.MeshStandardMaterial({
    name: 'treasury_hero_chest_wood',
    color: 0xe6c8a2,
    map: atlas.chestWood.map,
    roughnessMap: atlas.chestWood.roughnessMap,
    bumpMap: atlas.chestWood.bumpMap,
    bumpScale: 0.042,
    roughness: 0.80,
    metalness: 0.04,
  });

  const lidBronze = new THREE.MeshStandardMaterial({
    name: 'treasury_lid_bronze',
    map: atlas.patinatedBronze.map,
    roughnessMap: atlas.patinatedBronze.roughnessMap,
    bumpMap: atlas.patinatedBronze.bumpMap,
    bumpScale: 0.028,
    color: 0xdcb782,
    roughness: 0.38,
    metalness: 0.44,
  });

  const jewelGold = new THREE.MeshStandardMaterial({
    name: 'treasury_jewel_gold',
    map: atlas.hammeredGold.map,
    roughnessMap: atlas.hammeredGold.roughnessMap,
    bumpMap: atlas.hammeredGold.bumpMap,
    bumpScale: 0.018,
    color: 0xffe896,
    emissive: 0x9a6b18,
    emissiveIntensity: 0.78,
    vertexColors: true,
    roughness: 0.16,
    metalness: 0.62,
  });

  const jewelLapis = new THREE.MeshStandardMaterial({
    name: 'treasury_jewel_lapis',
    color: 0xffffff,
    emissive: 0x163878,
    emissiveIntensity: 0.55,
    vertexColors: true,
    roughness: 0.36,
    metalness: 0.08,
  });

  const allMaterials: THREE.Material[] = [
    limestoneFloor,
    carvedReliefWall,
    limestoneWall,
    roughRockCeiling,
    sandDrift,
    chestWood,
    heroChestWood,
    lidBronze,
    jewelGold,
    jewelLapis,
    patinatedBronze,
    forgedIron,
    hammeredGold,
    dustyGold,
    lapisInlay,
    clayAmphora,
    linenCloth,
    jarDustDrift,
    tornChestCloth,
    wallDustVeil,
    cobweb,
    dustMote,
    flameCore,
    flameOuter,
    smallScorpion,
    scarabChitin,
  ];

  return {
    limestoneFloor,
    carvedReliefWall,
    limestoneWall,
    roughRockCeiling,
    sandDrift,
    chestWood,
    heroChestWood,
    lidBronze,
    jewelGold,
    jewelLapis,
    patinatedBronze,
    forgedIron,
    hammeredGold,
    dustyGold,
    lapisInlay,
    clayAmphora,
    linenCloth,
    jarDustDrift,
    tornChestCloth,
    wallDustVeil,
    cobweb,
    dustMote,
    flameCore,
    flameOuter,
    smallScorpion,
    scarabChitin,
    dispose: () => {
      for (const m of allMaterials) m.dispose();
    },
  };
}
