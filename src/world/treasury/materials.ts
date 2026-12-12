// Shared PBR material palette for Area 4a (The side room / treasury).
// Matches config/look.json recipes and kit/04-LOOK.md; all textures from createTreasuryTextureAtlas.

import * as THREE from 'three';
import { softenMoteMaterial } from '../shared/softMotes';
import { createTorchPlumeMaterials } from '../shared/softFlames';
import { createClayJarMaterials } from './clayJars';
import type { TreasuryTier } from './spec';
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
  readonly wallDustVeil: THREE.MeshStandardMaterial | THREE.MeshLambertMaterial;
  readonly cobweb: THREE.MeshBasicMaterial;
  readonly dustMote: THREE.MeshBasicMaterial;
  readonly flameCore: THREE.ShaderMaterial;
  readonly flameOuter: THREE.ShaderMaterial;
  readonly smallScorpion: THREE.MeshStandardMaterial;
  readonly scarabChitin: THREE.MeshStandardMaterial;
  readonly dispose: () => void;
}

export function createTreasuryMaterials(
  atlas: TreasuryTextureAtlas,
  tier: TreasuryTier = 'film',
): TreasuryMaterials {
  const isRough = tier === 'rough';
  const limestoneFloor = new THREE.MeshStandardMaterial({
    name: 'treasury_limestone_floor',
    map: atlas.limestoneFloor.map,
    roughnessMap: isRough ? null : atlas.limestoneFloor.roughnessMap,
    bumpMap: isRough ? null : atlas.limestoneFloor.bumpMap,
    bumpScale: 0.04,
    roughness: 0.9,
    metalness: 0.04,
  });

  const carvedReliefWall = new THREE.MeshStandardMaterial({
    name: 'treasury_carved_relief_wall',
    map: atlas.carvedReliefWall.map,
    roughnessMap: isRough ? null : atlas.carvedReliefWall.roughnessMap,
    bumpMap: isRough ? null : atlas.carvedReliefWall.bumpMap,
    bumpScale: 0.06,
    roughness: 0.86,
    metalness: 0.08,
  });

  const limestoneWall = new THREE.MeshStandardMaterial({
    name: 'treasury_limestone_wall',
    map: atlas.limestoneFloor.map,
    roughnessMap: isRough ? null : atlas.limestoneFloor.roughnessMap,
    bumpMap: isRough ? null : atlas.limestoneFloor.bumpMap,
    bumpScale: 0.045,
    color: 0xa6947c,
    roughness: 0.9,
    metalness: 0.03,
  });

  const roughRockCeiling = new THREE.MeshStandardMaterial({
    name: 'treasury_rough_rock_ceiling',
    map: atlas.roughRockCeiling.map,
    roughnessMap: isRough ? null : atlas.roughRockCeiling.roughnessMap,
    bumpMap: isRough ? null : atlas.roughRockCeiling.bumpMap,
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
    roughnessMap: isRough ? null : atlas.chestWood.roughnessMap,
    bumpMap: isRough ? null : atlas.chestWood.bumpMap,
    bumpScale: 0.035,
    roughness: 0.88,
    metalness: 0.04,
  });

  const patinatedBronze = new THREE.MeshStandardMaterial({
    name: 'treasury_patinated_bronze',
    color: 0xdccaa0,
    map: atlas.patinatedBronze.map,
    roughnessMap: isRough ? null : atlas.patinatedBronze.roughnessMap,
    bumpMap: isRough ? null : atlas.patinatedBronze.bumpMap,
    bumpScale: 0.036,
    roughness: 0.30,
    metalness: 0.38,
  });

  const forgedIron = new THREE.MeshStandardMaterial({
    name: 'treasury_forged_iron',
    color: 0x332b24,
    roughness: 0.72,
    metalness: 0.52,
  });

  const hammeredGold = new THREE.MeshStandardMaterial({
    name: 'treasury_hammered_gold',
    map: atlas.hammeredGold.map,
    roughnessMap: isRough ? null : atlas.hammeredGold.roughnessMap,
    bumpMap: isRough ? null : atlas.hammeredGold.bumpMap,
    bumpScale: 0.025,
    color: 0xf2c14e,
    roughness: 0.24,
    metalness: 0.94,
  });

  const dustyGold = new THREE.MeshStandardMaterial({
    name: 'treasury_dusty_gold',
    map: atlas.hammeredGold.map,
    roughnessMap: isRough ? null : atlas.hammeredGold.roughnessMap,
    bumpMap: isRough ? null : atlas.hammeredGold.bumpMap,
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
  if (isRough) {
    // Matte rough-tier clay & linen keep all cracks/weave in albedo while skipping screen-space bump derivatives
    clayAmphora.bumpMap = null;
    clayAmphora.roughnessMap = null;
    linenCloth.bumpMap = null;
    linenCloth.roughnessMap = null;
  }

  const tornChestCloth = new THREE.MeshStandardMaterial({
    name: 'treasury_torn_chest_cloth',
    color: 0x8d9aa4,
    map: atlas.chestCloth.map,
    roughnessMap: isRough ? null : atlas.chestCloth.roughnessMap,
    bumpMap: isRough ? null : atlas.chestCloth.bumpMap,
    bumpScale: 0.034,
    vertexColors: true,
    roughness: 0.95,
    metalness: 0.0,
    side: isRough ? THREE.FrontSide : THREE.DoubleSide,
  });

  const wallDustVeil = isRough
    ? new THREE.MeshLambertMaterial({
        name: 'treasury_wall_dust_veil',
        color: 0x6b665f,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      })
    : new THREE.MeshStandardMaterial({
        name: 'treasury_wall_dust_veil',
        color: 0x6b665f,
        roughness: 0.96,
        metalness: 0.0,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      });

  // Delicate wispy gossamer cobwebs (lean MeshBasicMaterial with vertex torch falloff, never cartoon radial stickers or uniform grids)
  const cobweb = new THREE.MeshBasicMaterial({
    name: 'treasury_cobweb',
    color: 0x7c828a,
    transparent: true,
    opacity: 0.52,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  cobweb.userData.softWeb = true;
  cobweb.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vGossUv;\nvarying vec3 vGossTint;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vGossUv = uv;
        vec3 _gw = (modelMatrix * vec4(transformed, 1.0)).xyz;
        float _nearSconce = clamp(1.0 - (_gw.x - 6.0) * 0.22, 0.0, 1.0);
        float _farDim = 1.0 - 0.35 * clamp((_gw.x - 10.2) * 0.7, 0.0, 1.0);
        vGossTint = mix(vec3(0.88, 0.90, 0.94), vec3(1.18, 1.06, 0.90), _nearSconce * 0.65) * _farDim;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vGossUv;\nvarying vec3 vGossTint;')
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        vec2 gP = vGossUv * 2.0 - 1.0;
        float gR2 = dot(gP, gP);
        if (gR2 > 0.88) discard;
        // Domain-warped organic gossamer filaments + soft dusty gauze (power-free squaring for lean software WebGL)
        vec2 wP = gP + vec2(sin(gP.y * 4.7 + gP.x * 2.3), cos(gP.x * 5.3 - gP.y * 3.1)) * 0.24;
        float patchMask = clamp(0.35 + 0.65 * sin(wP.x * 3.6 - wP.y * 2.8 + sin(wP.y * 5.1)), 0.0, 1.0);
        float f1 = 1.0 - abs(sin(wP.y * 10.5 + wP.x * 4.2 + sin(wP.x * 6.8) * 1.15));
        float f2 = 1.0 - abs(sin(wP.x * 13.5 - wP.y * 8.8 + cos(wP.y * 6.1) * 1.25));
        f1 *= f1; f1 *= f1; f1 *= f1;
        f2 *= f2; f2 *= f2; f2 *= f2;
        float silk = (f1 * 0.44 + f2 * 0.36) * patchMask;
        float gauze = 0.20 * patchMask * (0.52 + 0.48 * sin(wP.x * 5.8 + wP.y * 6.4));
        float edgeFade = (1.0 - clamp((gR2 - 0.08) * 1.25, 0.0, 1.0)) * clamp(gR2 * 18.0, 0.0, 1.0);
        diffuseColor.rgb *= vGossTint;
        diffuseColor.a *= clamp((silk + gauze) * edgeFade, 0.0, 1.0);`,
      );
  };
  cobweb.customProgramCacheKey = () => 'treasury-gossamer-web-v6';

  const dustMote = softenMoteMaterial(
    new THREE.MeshBasicMaterial({
      name: 'treasury_dust_mote',
      color: 0xd4a45e,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    }),
  );

  // Soft fire plumes (no cone): a hot pale core inside a wider amber body (shared/softFlames.ts)
  const { flameCore, flameOuter } = createTorchPlumeMaterials('treasury');

  const smallScorpion = new THREE.MeshStandardMaterial({
    name: 'treasury_small_scorpion',
    color: 0x624328,
    roughness: 0.28,
    metalness: 0.22,
  });

  const scarabChitin = new THREE.MeshStandardMaterial({
    name: 'treasury_scarab_chitin',
    color: 0x0e0c0b,
    roughness: 0.19,
    metalness: 0.22,
  });

  const heroChestWood = new THREE.MeshStandardMaterial({
    name: 'treasury_hero_chest_wood',
    color: 0x7d8080,
    map: atlas.chestWood.map,
    roughnessMap: isRough ? null : atlas.chestWood.roughnessMap,
    bumpMap: isRough ? null : atlas.chestWood.bumpMap,
    bumpScale: 0.044,
    roughness: 0.90,
    metalness: 0.03,
  });

  const lidBronze = new THREE.MeshStandardMaterial({
    name: 'treasury_lid_bronze',
    map: atlas.patinatedBronze.map,
    roughnessMap: isRough ? null : atlas.patinatedBronze.roughnessMap,
    bumpMap: isRough ? null : atlas.patinatedBronze.bumpMap,
    bumpScale: 0.032,
    color: 0x524536,
    roughness: 0.34,
    metalness: 0.72,
  });

  const jewelGold = new THREE.MeshStandardMaterial({
    name: 'treasury_jewel_gold',
    map: atlas.hammeredGold.map,
    roughnessMap: isRough ? null : atlas.hammeredGold.roughnessMap,
    bumpMap: isRough ? null : atlas.hammeredGold.bumpMap,
    bumpScale: 0.026,
    color: 0xffe07a,
    emissive: 0x9c7220,
    emissiveIntensity: 0.58,
    vertexColors: true,
    roughness: 0.16,
    metalness: 0.62,
  });

  const jewelLapis = new THREE.MeshStandardMaterial({
    name: 'treasury_jewel_lapis',
    color: 0xffffff,
    emissive: 0x2054b8,
    emissiveIntensity: 0.62,
    vertexColors: true,
    roughness: 0.16,
    metalness: 0.10,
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
