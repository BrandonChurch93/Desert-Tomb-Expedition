// Shared PBR & volumetric material palette for Area 9 (The escape), derived from config/look.json and kit/04-LOOK.md.
// All textures come from createEscapeTextureAtlas (procedural, deterministic, zero external URLs).

import * as THREE from 'three';
import { softenMoteMaterial } from '../shared/softMotes';
import type { EscapeTextureAtlas } from './textures';

export interface EscapeMaterials {
  readonly desertSandFlood: THREE.MeshStandardMaterial;
  readonly desertSandCone: THREE.MeshStandardMaterial;
  readonly sandCurtain: THREE.MeshStandardMaterial;
  readonly crackedSandstone: THREE.MeshStandardMaterial;
  readonly brokenLintel: THREE.MeshStandardMaterial;
  readonly starCeilingChunk: THREE.MeshStandardMaterial;
  readonly gildedKing: THREE.MeshStandardMaterial;
  readonly kingHollowInterior: THREE.MeshStandardMaterial;
  readonly dustHazeSheet: THREE.MeshBasicMaterial;
  readonly debrisSpark: THREE.MeshBasicMaterial;
  readonly daylightShaftOuter: THREE.MeshBasicMaterial;
  readonly daylightShaftCore: THREE.MeshBasicMaterial;
  readonly dispose: () => void;
}

export function createEscapeMaterials(atlas: EscapeTextureAtlas): EscapeMaterials {
  const desertSandFlood = new THREE.MeshStandardMaterial({
    name: 'escape_desert_sand_flood',
    map: atlas.desertSand.map,
    roughnessMap: atlas.desertSand.roughnessMap,
    bumpMap: atlas.desertSand.bumpMap,
    bumpScale: 0.045,
    color: 0xd9ba8a,
    roughness: 0.92,
    metalness: 0.0,
  });

  const desertSandCone = new THREE.MeshStandardMaterial({
    name: 'escape_desert_sand_cone',
    map: atlas.desertSand.map,
    roughnessMap: atlas.desertSand.roughnessMap,
    bumpMap: atlas.desertSand.bumpMap,
    bumpScale: 0.038,
    color: 0xd1b07d,
    roughness: 0.94,
    metalness: 0.0,
  });

  const sandCurtain = new THREE.MeshStandardMaterial({
    name: 'escape_sand_curtain',
    map: atlas.sandCurtain,
    color: 0xe8cc9c,
    roughness: 0.9,
    metalness: 0.0,
    transparent: true,
    opacity: 0.68,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const crackedSandstone = new THREE.MeshStandardMaterial({
    name: 'escape_cracked_sandstone',
    map: atlas.crackedSandstone.map,
    roughnessMap: atlas.crackedSandstone.roughnessMap,
    bumpMap: atlas.crackedSandstone.bumpMap,
    bumpScale: 0.055,
    color: 0x9b8569,
    roughness: 0.9,
    metalness: 0.02,
  });

  const brokenLintel = new THREE.MeshStandardMaterial({
    name: 'escape_broken_lintel',
    map: atlas.crackedSandstone.map,
    roughnessMap: atlas.crackedSandstone.roughnessMap,
    bumpMap: atlas.crackedSandstone.bumpMap,
    bumpScale: 0.06,
    color: 0x89745a,
    roughness: 0.92,
    metalness: 0.03,
  });

  const starCeilingChunk = new THREE.MeshStandardMaterial({
    name: 'escape_star_ceiling_chunk',
    map: atlas.starCeilingChunk.map,
    roughnessMap: atlas.starCeilingChunk.roughnessMap,
    bumpMap: atlas.starCeilingChunk.bumpMap,
    bumpScale: 0.04,
    roughness: 0.82,
    metalness: 0.14,
  });

  const gildedKing = new THREE.MeshStandardMaterial({
    name: 'escape_gilded_king',
    map: atlas.gildedKing.map,
    roughnessMap: atlas.gildedKing.roughnessMap,
    bumpMap: atlas.gildedKing.bumpMap,
    bumpScale: 0.032,
    color: 0xf2c14e,
    roughness: 0.26,
    metalness: 0.9,
  });

  const kingHollowInterior = new THREE.MeshStandardMaterial({
    name: 'escape_king_hollow_interior',
    color: 0x16110e,
    roughness: 0.95,
    metalness: 0.05,
  });

  const dustHazeSheet = new THREE.MeshBasicMaterial({
    name: 'escape_dust_haze_sheet',
    map: atlas.dustHaze,
    color: 0xe6c893,
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const debrisSpark = softenMoteMaterial(
    new THREE.MeshBasicMaterial({
      name: 'escape_debris_spark',
      color: 0xffc66e,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    }),
  );

  const daylightShaftOuter = new THREE.MeshBasicMaterial({
    name: 'escape_daylight_shaft_outer',
    map: atlas.daylightShaft,
    color: 0xffdfa8,
    transparent: true,
    opacity: 0.32,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const daylightShaftCore = new THREE.MeshBasicMaterial({
    name: 'escape_daylight_shaft_core',
    map: atlas.daylightShaft,
    color: 0xfff6dc,
    transparent: true,
    opacity: 0.48,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const allMaterials: THREE.Material[] = [
    desertSandFlood,
    desertSandCone,
    sandCurtain,
    crackedSandstone,
    brokenLintel,
    starCeilingChunk,
    gildedKing,
    kingHollowInterior,
    dustHazeSheet,
    debrisSpark,
    daylightShaftOuter,
    daylightShaftCore,
  ];

  return {
    desertSandFlood,
    desertSandCone,
    sandCurtain,
    crackedSandstone,
    brokenLintel,
    starCeilingChunk,
    gildedKing,
    kingHollowInterior,
    dustHazeSheet,
    debrisSpark,
    daylightShaftOuter,
    daylightShaftCore,
    dispose: () => {
      for (const m of allMaterials) m.dispose();
    },
  };
}
