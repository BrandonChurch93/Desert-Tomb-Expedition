// Shared PBR material palette for Area 8 (The burial chamber).
// Matches config/look.json recipes and kit/04-LOOK.md; zero self-lit surfaces except fire.

import * as THREE from 'three';
import { softenMoteMaterial } from '../shared/softMotes';
import type { BurialTextureAtlas } from './textures';

export interface BurialMaterials {
  readonly goldWall: THREE.MeshStandardMaterial;
  readonly sunDiscGold: THREE.MeshStandardMaterial;
  readonly maskGold: THREE.MeshStandardMaterial;
  readonly lapisInlay: THREE.MeshStandardMaterial;
  readonly turquoiseInlay: THREE.MeshStandardMaterial;
  readonly carnelianInlay: THREE.MeshStandardMaterial;
  readonly obsidianInlay: THREE.MeshStandardMaterial;
  readonly graniteSarcophagus: THREE.MeshStandardMaterial;
  readonly graniteLid: THREE.MeshStandardMaterial;
  readonly starCeiling: THREE.MeshStandardMaterial;
  readonly sandstoneFloor: THREE.MeshStandardMaterial;
  readonly daisStone: THREE.MeshStandardMaterial;
  readonly hieroglyphStone: THREE.MeshStandardMaterial;
  readonly darkDoorJamb: THREE.MeshStandardMaterial;
  readonly canopicAlabaster: THREE.MeshStandardMaterial;
  readonly chestWood: THREE.MeshStandardMaterial;
  readonly patinatedBronze: THREE.MeshStandardMaterial;
  readonly forgedIron: THREE.MeshStandardMaterial;
  readonly agedLinen: THREE.MeshStandardMaterial;
  readonly driedGarland: THREE.MeshStandardMaterial;
  readonly coinHeap: THREE.MeshStandardMaterial;
  readonly oilBasin: THREE.MeshStandardMaterial;
  readonly sandVentTrickle: THREE.MeshStandardMaterial;
  readonly cobweb: THREE.MeshStandardMaterial;
  readonly ceilingSmoke: THREE.MeshBasicMaterial;
  readonly flameCore: THREE.MeshBasicMaterial;
  readonly flameOuter: THREE.MeshBasicMaterial;
  readonly dustMote: THREE.MeshBasicMaterial;
  readonly dispose: () => void;
}

export function createBurialMaterials(atlas: BurialTextureAtlas): BurialMaterials {
  const goldWall = new THREE.MeshStandardMaterial({
    name: 'burial_gold_wall',
    map: atlas.goldWall.map,
    roughnessMap: atlas.goldWall.roughnessMap,
    bumpMap: atlas.goldWall.bumpMap,
    bumpScale: 0.035,
    color: 0xf4c654,
    roughness: 0.28,
    metalness: 0.94,
  });

  const sunDiscGold = new THREE.MeshStandardMaterial({
    name: 'burial_sun_disc_gold',
    map: atlas.maskGold.map,
    roughnessMap: atlas.maskGold.roughnessMap,
    bumpMap: atlas.maskGold.bumpMap,
    bumpScale: 0.024,
    color: 0xf6c954,
    roughness: 0.22,
    metalness: 0.96,
  });

  const maskGold = new THREE.MeshStandardMaterial({
    name: 'burial_mask_gold',
    map: atlas.maskGold.map,
    roughnessMap: atlas.maskGold.roughnessMap,
    bumpMap: atlas.maskGold.bumpMap,
    bumpScale: 0.018,
    color: 0xf7ca56,
    roughness: 0.18,
    metalness: 0.96,
  });

  const lapisInlay = new THREE.MeshStandardMaterial({
    name: 'burial_lapis_inlay',
    color: 0x1a3b7a,
    roughness: 0.32,
    metalness: 0.12,
  });

  const turquoiseInlay = new THREE.MeshStandardMaterial({
    name: 'burial_turquoise_inlay',
    color: 0x2d8a84,
    roughness: 0.3,
    metalness: 0.1,
  });

  const carnelianInlay = new THREE.MeshStandardMaterial({
    name: 'burial_carnelian_inlay',
    color: 0x8f241c,
    roughness: 0.3,
    metalness: 0.1,
  });

  const obsidianInlay = new THREE.MeshStandardMaterial({
    name: 'burial_obsidian_inlay',
    color: 0x0d0f14,
    roughness: 0.16,
    metalness: 0.18,
  });

  const graniteSarcophagus = new THREE.MeshStandardMaterial({
    name: 'burial_granite_sarcophagus',
    map: atlas.graniteSarcophagus.map,
    roughnessMap: atlas.graniteSarcophagus.roughnessMap,
    bumpMap: atlas.graniteSarcophagus.bumpMap,
    bumpScale: 0.025,
    roughness: 0.42,
    metalness: 0.08,
  });

  const graniteLid = new THREE.MeshStandardMaterial({
    name: 'burial_granite_lid',
    map: atlas.graniteLid.map,
    roughnessMap: atlas.graniteLid.roughnessMap,
    bumpMap: atlas.graniteLid.bumpMap,
    bumpScale: 0.028,
    roughness: 0.44,
    metalness: 0.08,
  });

  const starCeiling = new THREE.MeshStandardMaterial({
    name: 'burial_star_ceiling',
    map: atlas.starCeiling.map,
    roughnessMap: atlas.starCeiling.roughnessMap,
    bumpMap: atlas.starCeiling.bumpMap,
    bumpScale: 0.018,
    roughness: 0.72,
    metalness: 0.14,
  });

  const sandstoneFloor = new THREE.MeshStandardMaterial({
    name: 'burial_sandstone_floor',
    map: atlas.sandstoneFloor.map,
    roughnessMap: atlas.sandstoneFloor.roughnessMap,
    bumpMap: atlas.sandstoneFloor.bumpMap,
    bumpScale: 0.045,
    roughness: 0.88,
    metalness: 0.03,
  });

  const daisStone = new THREE.MeshStandardMaterial({
    name: 'burial_dais_stone',
    map: atlas.sandstoneFloor.map,
    roughnessMap: atlas.sandstoneFloor.roughnessMap,
    bumpMap: atlas.sandstoneFloor.bumpMap,
    bumpScale: 0.038,
    color: 0xbda888,
    roughness: 0.84,
    metalness: 0.03,
  });

  const hieroglyphStone = new THREE.MeshStandardMaterial({
    name: 'burial_hieroglyph_stone',
    map: atlas.hieroglyphStone.map,
    roughnessMap: atlas.hieroglyphStone.roughnessMap,
    bumpMap: atlas.hieroglyphStone.bumpMap,
    bumpScale: 0.055,
    roughness: 0.84,
    metalness: 0.05,
  });

  const darkDoorJamb = new THREE.MeshStandardMaterial({
    name: 'burial_dark_door_jamb',
    map: atlas.hieroglyphStone.map,
    roughnessMap: atlas.hieroglyphStone.roughnessMap,
    bumpMap: atlas.hieroglyphStone.bumpMap,
    bumpScale: 0.05,
    color: 0x4a4035,
    roughness: 0.9,
    metalness: 0.04,
  });

  const canopicAlabaster = new THREE.MeshStandardMaterial({
    name: 'burial_canopic_alabaster',
    map: atlas.hieroglyphStone.map,
    roughnessMap: atlas.hieroglyphStone.roughnessMap,
    bumpMap: atlas.hieroglyphStone.bumpMap,
    bumpScale: 0.055,
    color: 0x8e7959,
    roughness: 0.78,
    metalness: 0.04,
  });

  const chestWood = new THREE.MeshStandardMaterial({
    name: 'burial_chest_wood',
    map: atlas.agedWood.map,
    roughnessMap: atlas.agedWood.roughnessMap,
    bumpMap: atlas.agedWood.bumpMap,
    bumpScale: 0.03,
    color: 0x866546,
    roughness: 0.74,
    metalness: 0.06,
  });

  const patinatedBronze = new THREE.MeshStandardMaterial({
    name: 'burial_patinated_bronze',
    map: atlas.goldWall.map,
    bumpMap: atlas.goldWall.bumpMap,
    bumpScale: 0.018,
    roughnessMap: atlas.goldWall.roughnessMap,
    color: 0xddb678,
    roughness: 0.42,
    metalness: 0.66,
  });

  const forgedIron = new THREE.MeshStandardMaterial({
    name: 'burial_forged_iron',
    map: atlas.goldWall.map,
    bumpMap: atlas.goldWall.bumpMap,
    bumpScale: 0.025,
    color: 0x7c6244,
    roughness: 0.50,
    metalness: 0.48,
  });

  const agedLinen = new THREE.MeshStandardMaterial({
    name: 'burial_aged_linen',
    map: atlas.agedWood.map,
    bumpMap: atlas.agedWood.bumpMap,
    bumpScale: 0.025,
    color: 0xa68964,
    roughness: 0.94,
    metalness: 0.0,
  });

  const driedGarland = new THREE.MeshStandardMaterial({
    name: 'burial_dried_garland',
    color: 0x7a5c3c,
    roughness: 0.92,
    metalness: 0.02,
  });

  const coinHeap = new THREE.MeshStandardMaterial({
    name: 'burial_coin_heap',
    map: atlas.goldWall.map,
    bumpMap: atlas.goldWall.bumpMap,
    bumpScale: 0.04,
    color: 0x7a5b28,
    roughness: 0.46,
    metalness: 0.72,
  });

  const oilBasin = new THREE.MeshStandardMaterial({
    name: 'burial_oil_basin',
    color: 0x120e0c,
    roughness: 0.25,
    metalness: 0.12,
  });

  const sandVentTrickle = new THREE.MeshStandardMaterial({
    name: 'burial_sand_vent_trickle',
    color: 0xc9a675,
    roughness: 0.94,
    metalness: 0.0,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
  });

  const cobweb = new THREE.MeshStandardMaterial({
    name: 'burial_cobweb',
    color: 0xcfc6b6,
    roughness: 0.95,
    metalness: 0.0,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const ceilingSmoke = new THREE.MeshBasicMaterial({
    name: 'burial_ceiling_smoke',
    color: 0xc8925a,
    transparent: true,
    opacity: 0.14,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const flameCore = new THREE.MeshBasicMaterial({
    name: 'burial_flame_core',
    color: 0xfff4d6,
    transparent: true,
    opacity: 0.94,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const flameOuter = new THREE.MeshBasicMaterial({
    name: 'burial_flame_outer',
    color: 0xff8c28,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const dustMote = softenMoteMaterial(
    new THREE.MeshBasicMaterial({
      name: 'burial_dust_mote',
      color: 0xe8be78,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );

  const allMaterials: THREE.Material[] = [
    goldWall,
    sunDiscGold,
    maskGold,
    lapisInlay,
    turquoiseInlay,
    carnelianInlay,
    obsidianInlay,
    graniteSarcophagus,
    graniteLid,
    starCeiling,
    sandstoneFloor,
    daisStone,
    hieroglyphStone,
    darkDoorJamb,
    canopicAlabaster,
    chestWood,
    patinatedBronze,
    forgedIron,
    agedLinen,
    driedGarland,
    coinHeap,
    oilBasin,
    sandVentTrickle,
    cobweb,
    ceilingSmoke,
    flameCore,
    flameOuter,
    dustMote,
  ];

  return {
    goldWall,
    sunDiscGold,
    maskGold,
    lapisInlay,
    turquoiseInlay,
    carnelianInlay,
    obsidianInlay,
    graniteSarcophagus,
    graniteLid,
    starCeiling,
    sandstoneFloor,
    daisStone,
    hieroglyphStone,
    darkDoorJamb,
    canopicAlabaster,
    chestWood,
    patinatedBronze,
    forgedIron,
    agedLinen,
    driedGarland,
    coinHeap,
    oilBasin,
    sandVentTrickle,
    cobweb,
    ceilingSmoke,
    flameCore,
    flameOuter,
    dustMote,
    dispose: () => {
      for (const m of allMaterials) m.dispose();
    },
  };
}
