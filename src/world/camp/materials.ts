// Shared PBR material palette for Area 1 (The dig camp) matching kit/04-LOOK.md and config/look.json.
// All textures come from createCampTextureAtlas (procedural, deterministic, zero external URLs).

import * as THREE from 'three';
import type { CampTextureAtlas } from './textures';

export interface CampMaterials {
  readonly sandGround: THREE.MeshStandardMaterial;
  readonly pebbleStone: THREE.MeshStandardMaterial;
  readonly cliffRock: THREE.MeshStandardMaterial;
  readonly tentCanvas: THREE.MeshStandardMaterial;
  readonly tentInterior: THREE.MeshStandardMaterial;
  readonly woodPole: THREE.MeshStandardMaterial;
  readonly ropeGuyLine: THREE.MeshStandardMaterial;
  readonly crateWood: THREE.MeshStandardMaterial;
  readonly tableWood: THREE.MeshStandardMaterial;
  readonly strawBed: THREE.MeshStandardMaterial;
  readonly parchmentMap: THREE.MeshStandardMaterial;
  readonly journalLeather: THREE.MeshStandardMaterial;
  readonly journalPages: THREE.MeshStandardMaterial;
  readonly mapStone: THREE.MeshStandardMaterial;
  readonly metalCan: THREE.MeshStandardMaterial;
  readonly ironTool: THREE.MeshStandardMaterial;
  readonly brassLamp: THREE.MeshStandardMaterial;
  readonly bronzeDisc: THREE.MeshStandardMaterial;
  readonly goldBoss: THREE.MeshStandardMaterial;
  readonly lampGlass: THREE.MeshStandardMaterial;
  readonly flameCore: THREE.MeshBasicMaterial;
  readonly flameOuter: THREE.MeshBasicMaterial;
  readonly desertHaze: THREE.MeshBasicMaterial;
  readonly dustMotes: THREE.MeshBasicMaterial;
  readonly dispose: () => void;
}

export function createCampMaterials(atlas: CampTextureAtlas): CampMaterials {
  const sandGround = new THREE.MeshStandardMaterial({
    name: 'camp_sand_ground',
    map: atlas.sandGround.map,
    roughnessMap: atlas.sandGround.roughnessMap,
    bumpMap: atlas.sandGround.bumpMap,
    bumpScale: 0.06,
    roughness: 0.9,
    metalness: 0.0,
  });

  const pebbleStone = new THREE.MeshStandardMaterial({
    name: 'camp_pebble_stone',
    color: 0x8a6d52,
    roughness: 0.92,
    metalness: 0.02,
  });

  const cliffRock = new THREE.MeshStandardMaterial({
    name: 'camp_cliff_sandstone',
    map: atlas.cliffSandstone.map,
    roughnessMap: atlas.cliffSandstone.roughnessMap,
    bumpMap: atlas.cliffSandstone.bumpMap,
    bumpScale: 0.14,
    roughness: 0.93,
    metalness: 0.02,
  });

  const tentCanvas = new THREE.MeshStandardMaterial({
    name: 'camp_tent_canvas',
    map: atlas.tentCanvas.map,
    roughnessMap: atlas.tentCanvas.roughnessMap,
    bumpMap: atlas.tentCanvas.bumpMap,
    bumpScale: 0.025,
    roughness: 0.87,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const tentInterior = new THREE.MeshStandardMaterial({
    name: 'camp_tent_interior',
    color: 0x261d14,
    roughness: 0.95,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const woodPole = new THREE.MeshStandardMaterial({
    name: 'camp_wood_pole',
    map: atlas.weatheredWood.map,
    roughnessMap: atlas.weatheredWood.roughnessMap,
    color: 0x8f7556,
    roughness: 0.84,
    metalness: 0.02,
  });

  const ropeGuyLine = new THREE.MeshStandardMaterial({
    name: 'camp_rope_guy_line',
    color: 0xb99d72,
    roughness: 0.92,
    metalness: 0.0,
  });

  const crateWood = new THREE.MeshStandardMaterial({
    name: 'camp_crate_wood',
    map: atlas.weatheredWood.map,
    roughnessMap: atlas.weatheredWood.roughnessMap,
    bumpMap: atlas.weatheredWood.bumpMap,
    bumpScale: 0.035,
    roughness: 0.86,
    metalness: 0.02,
  });

  const tableWood = new THREE.MeshStandardMaterial({
    name: 'camp_table_wood',
    map: atlas.weatheredWood.map,
    roughnessMap: atlas.weatheredWood.roughnessMap,
    bumpMap: atlas.weatheredWood.bumpMap,
    bumpScale: 0.028,
    color: 0xd4be9c,
    roughness: 0.82,
    metalness: 0.03,
  });

  const strawBed = new THREE.MeshStandardMaterial({
    name: 'camp_straw_bed',
    map: atlas.strawBed.map,
    roughnessMap: atlas.strawBed.roughnessMap,
    bumpMap: atlas.strawBed.bumpMap,
    bumpScale: 0.045,
    roughness: 0.94,
    metalness: 0.0,
  });

  const parchmentMap = new THREE.MeshStandardMaterial({
    name: 'camp_parchment_map',
    map: atlas.parchmentMap.map,
    roughnessMap: atlas.parchmentMap.roughnessMap,
    bumpMap: atlas.parchmentMap.bumpMap,
    bumpScale: 0.012,
    roughness: 0.88,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const journalLeather = new THREE.MeshStandardMaterial({
    name: 'camp_journal_leather',
    color: 0x4e311e,
    roughness: 0.72,
    metalness: 0.04,
  });

  const journalPages = new THREE.MeshStandardMaterial({
    name: 'camp_journal_pages',
    color: 0xe6d7b4,
    roughness: 0.9,
    metalness: 0.0,
  });

  const mapStone = new THREE.MeshStandardMaterial({
    name: 'camp_map_stone',
    color: 0x7b756c,
    roughness: 0.85,
    metalness: 0.02,
  });

  const metalCan = new THREE.MeshStandardMaterial({
    name: 'camp_metal_can',
    color: 0x7e8286,
    roughness: 0.48,
    metalness: 0.72,
  });

  const ironTool = new THREE.MeshStandardMaterial({
    name: 'camp_iron_tool',
    color: 0x353330,
    roughness: 0.56,
    metalness: 0.82,
  });

  const brassLamp = new THREE.MeshStandardMaterial({
    name: 'camp_brass_lamp',
    color: 0xc99a44,
    roughness: 0.3,
    metalness: 0.88,
  });

  const bronzeDisc = new THREE.MeshStandardMaterial({
    name: 'camp_bronze_disc',
    color: 0x4e6c58,
    roughness: 0.42,
    metalness: 0.68,
  });

  const goldBoss = new THREE.MeshStandardMaterial({
    name: 'camp_gold_boss',
    color: 0xf2c14e,
    roughness: 0.24,
    metalness: 0.94,
  });

  const lampGlass = new THREE.MeshStandardMaterial({
    name: 'camp_lamp_glass',
    color: 0xffefd0,
    roughness: 0.12,
    metalness: 0.05,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });

  const flameCore = new THREE.MeshBasicMaterial({
    name: 'camp_flame_core',
    color: 0xfff4d6,
  });

  const flameOuter = new THREE.MeshBasicMaterial({
    name: 'camp_flame_outer',
    color: 0xff9f45,
    transparent: true,
    opacity: 0.86,
  });

  const desertHaze = new THREE.MeshBasicMaterial({
    name: 'camp_desert_haze',
    color: 0xf2d6a2,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const dustMotes = new THREE.MeshBasicMaterial({
    name: 'camp_dust_motes',
    color: 0xf6dca8,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });

  const all: THREE.Material[] = [
    sandGround,
    pebbleStone,
    cliffRock,
    tentCanvas,
    tentInterior,
    woodPole,
    ropeGuyLine,
    crateWood,
    tableWood,
    strawBed,
    parchmentMap,
    journalLeather,
    journalPages,
    mapStone,
    metalCan,
    ironTool,
    brassLamp,
    bronzeDisc,
    goldBoss,
    lampGlass,
    flameCore,
    flameOuter,
    desertHaze,
    dustMotes,
  ];

  return {
    sandGround,
    pebbleStone,
    cliffRock,
    tentCanvas,
    tentInterior,
    woodPole,
    ropeGuyLine,
    crateWood,
    tableWood,
    strawBed,
    parchmentMap,
    journalLeather,
    journalPages,
    mapStone,
    metalCan,
    ironTool,
    brassLamp,
    bronzeDisc,
    goldBoss,
    lampGlass,
    flameCore,
    flameOuter,
    desertHaze,
    dustMotes,
    dispose: () => {
      for (const m of all) m.dispose();
    },
  };
}
