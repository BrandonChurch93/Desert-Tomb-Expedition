// Shared PBR material palette for the Gallery of Kings (kit/04-LOOK.md).
// All textures come from createGalleryTextureAtlas (procedural, deterministic, zero external URLs).

import * as THREE from 'three';
import type { InlayKind } from './spec';
import type { GalleryTextureAtlas } from './textures';

export interface GalleryMaterials {
  readonly floorSandstone: THREE.MeshStandardMaterial;
  readonly floorGoldRelief: THREE.MeshStandardMaterial;
  readonly starCeiling: THREE.MeshStandardMaterial;
  readonly paintedWall: THREE.MeshStandardMaterial;
  readonly carvedStone: THREE.MeshStandardMaterial;
  readonly plinthStone: THREE.MeshStandardMaterial;
  readonly sandDrift: THREE.MeshStandardMaterial;
  readonly pillarShaft: THREE.MeshStandardMaterial;
  readonly hammeredGold: THREE.MeshStandardMaterial;
  readonly dustGold: THREE.MeshStandardMaterial;
  readonly inlays: Record<InlayKind, THREE.MeshStandardMaterial>;
  readonly bronzeSconce: THREE.MeshStandardMaterial;
  readonly ironBracket: THREE.MeshStandardMaterial;
  readonly flameCore: THREE.MeshBasicMaterial;
  readonly flameOuter: THREE.MeshBasicMaterial;
  readonly scorpionChitin: THREE.MeshStandardMaterial;
  readonly dispose: () => void;
}

export function createGalleryMaterials(atlas: GalleryTextureAtlas): GalleryMaterials {
  const floorSandstone = new THREE.MeshStandardMaterial({
    name: 'gallery_floor_sandstone',
    map: atlas.sandstoneFloor.map,
    roughnessMap: atlas.sandstoneFloor.roughnessMap,
    bumpMap: atlas.sandstoneFloor.bumpMap,
    bumpScale: 0.04,
    roughness: 0.92,
    metalness: 0.04,
  });

  const floorGoldRelief = new THREE.MeshStandardMaterial({
    name: 'gallery_floor_gold_relief',
    map: atlas.hammeredGold.map,
    roughnessMap: atlas.hammeredGold.roughnessMap,
    bumpMap: atlas.hammeredGold.bumpMap,
    bumpScale: 0.025,
    color: 0xd9a844,
    roughness: 0.42,
    metalness: 0.78,
  });

  const starCeiling = new THREE.MeshStandardMaterial({
    name: 'gallery_star_ceiling',
    map: atlas.starCeiling.map,
    roughnessMap: atlas.starCeiling.roughnessMap,
    bumpMap: atlas.starCeiling.bumpMap,
    bumpScale: 0.02,
    roughness: 0.85,
    metalness: 0.14,
  });

  const paintedWall = new THREE.MeshStandardMaterial({
    name: 'gallery_painted_wall',
    map: atlas.paintedWall.map,
    roughnessMap: atlas.paintedWall.roughnessMap,
    bumpMap: atlas.paintedWall.bumpMap,
    bumpScale: 0.03,
    roughness: 0.86,
    metalness: 0.1,
  });

  const carvedStone = new THREE.MeshStandardMaterial({
    name: 'gallery_carved_stone',
    map: atlas.carvedStone.map,
    roughnessMap: atlas.carvedStone.roughnessMap,
    bumpMap: atlas.carvedStone.bumpMap,
    bumpScale: 0.045,
    roughness: 0.9,
    metalness: 0.05,
  });

  const plinthStone = new THREE.MeshStandardMaterial({
    name: 'gallery_plinth_stone',
    map: atlas.carvedStone.map,
    roughnessMap: atlas.carvedStone.roughnessMap,
    bumpMap: atlas.carvedStone.bumpMap,
    bumpScale: 0.05,
    color: 0xcabca4,
    roughness: 0.92,
    metalness: 0.04,
  });

  const sandDrift = new THREE.MeshStandardMaterial({
    name: 'gallery_sand_drift',
    color: 0xc9ae82,
    roughness: 0.97,
    metalness: 0.0,
  });

  const pillarShaft = new THREE.MeshStandardMaterial({
    name: 'gallery_pillar_shaft',
    map: atlas.pillarChevron.map,
    roughnessMap: atlas.pillarChevron.roughnessMap,
    bumpMap: atlas.pillarChevron.bumpMap,
    bumpScale: 0.055,
    roughness: 0.46,
    metalness: 0.68,
  });

  const hammeredGold = new THREE.MeshStandardMaterial({
    name: 'gallery_hammered_gold',
    map: atlas.hammeredGold.map,
    roughnessMap: atlas.hammeredGold.roughnessMap,
    bumpMap: atlas.hammeredGold.bumpMap,
    bumpScale: 0.03,
    color: 0xf4c758,
    roughness: 0.28,
    metalness: 0.9,
  });

  // Pale dust settled on upward-facing crowns, shoulders, and plinth ledges (kit/04-LOOK.md)
  const dustGold = new THREE.MeshStandardMaterial({
    name: 'gallery_dust_gold',
    map: atlas.hammeredGold.map,
    color: 0xd9c28e,
    roughness: 0.72,
    metalness: 0.42,
  });

  const inlays: Record<InlayKind, THREE.MeshStandardMaterial> = {
    lapis: new THREE.MeshStandardMaterial({
      name: 'gallery_inlay_lapis',
      color: 0x1b3f7c,
      roughness: 0.34,
      metalness: 0.12,
    }),
    carnelian: new THREE.MeshStandardMaterial({
      name: 'gallery_inlay_carnelian',
      color: 0x91261e,
      roughness: 0.32,
      metalness: 0.1,
    }),
    turquoise: new THREE.MeshStandardMaterial({
      name: 'gallery_inlay_turquoise',
      color: 0x1e7d75,
      roughness: 0.36,
      metalness: 0.12,
    }),
    obsidian: new THREE.MeshStandardMaterial({
      name: 'gallery_inlay_obsidian',
      color: 0x16171c,
      roughness: 0.2,
      metalness: 0.25,
    }),
  };

  const bronzeSconce = new THREE.MeshStandardMaterial({
    name: 'gallery_bronze_sconce',
    color: 0x6c5739,
    roughness: 0.44,
    metalness: 0.74,
  });

  const ironBracket = new THREE.MeshStandardMaterial({
    name: 'gallery_iron_bracket',
    color: 0x262422,
    roughness: 0.62,
    metalness: 0.82,
  });

  const flameCore = new THREE.MeshBasicMaterial({
    name: 'gallery_flame_core',
    color: 0xfff0b2,
  });

  const flameOuter = new THREE.MeshBasicMaterial({
    name: 'gallery_flame_outer',
    color: 0xff7a1f,
    transparent: true,
    opacity: 0.86,
  });

  const scorpionChitin = new THREE.MeshStandardMaterial({
    name: 'gallery_scorpion_chitin',
    color: 0x3b2c20,
    roughness: 0.48,
    metalness: 0.22,
  });

  const allMaterials: THREE.Material[] = [
    floorSandstone,
    floorGoldRelief,
    starCeiling,
    paintedWall,
    carvedStone,
    plinthStone,
    sandDrift,
    pillarShaft,
    hammeredGold,
    dustGold,
    inlays.lapis,
    inlays.carnelian,
    inlays.turquoise,
    inlays.obsidian,
    bronzeSconce,
    ironBracket,
    flameCore,
    flameOuter,
    scorpionChitin,
  ];

  return {
    floorSandstone,
    floorGoldRelief,
    starCeiling,
    paintedWall,
    carvedStone,
    plinthStone,
    sandDrift,
    pillarShaft,
    hammeredGold,
    dustGold,
    inlays,
    bronzeSconce,
    ironBracket,
    flameCore,
    flameOuter,
    scorpionChitin,
    dispose: () => {
      for (const m of allMaterials) m.dispose();
    },
  };
}
