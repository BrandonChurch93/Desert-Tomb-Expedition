// Shared PBR material palette for Area 3 (The entry ramp), derived from config/look.json and kit/04-LOOK.md.
// All textures come from createRampTextureAtlas (procedural, deterministic, zero external URLs).

import * as THREE from 'three';
import { softenDustSheetMaterial, threadCobwebMaterial } from '../shared/softWebs';
import { softenMoteMaterial } from '../shared/softMotes';
import { createTorchPlumeMaterials } from '../shared/softFlames';
import type { RampTextureAtlas } from './textures';

export interface RampMaterials {
  readonly footWallStone: THREE.MeshStandardMaterial;
  readonly hammeredGold: THREE.MeshStandardMaterial;
  readonly terracottaClay: THREE.MeshStandardMaterial;
  readonly flameCore: THREE.ShaderMaterial;
  readonly flameOuter: THREE.ShaderMaterial;
  readonly cobweb: THREE.MeshBasicMaterial;
  readonly daylightShaft: THREE.MeshBasicMaterial;
  readonly dustMote: THREE.MeshBasicMaterial;
  readonly dispose: () => void;
}

/**
 * The materials of what the unit still makes in code. The floor, wall, ceiling, frieze, sand, trap-stone, dart-hole,
 * bronze, iron, rubble and ember materials went with their meshes (Ruling 538rp, 494rz): the made ramp brings its own.
 */
export function createRampMaterials(atlas: RampTextureAtlas): RampMaterials {
  const footWallStone = new THREE.MeshStandardMaterial({
    name: 'ramp_foot_wall_stone',
    map: atlas.corbelCeiling.map,
    roughnessMap: atlas.corbelCeiling.roughnessMap,
    bumpMap: atlas.corbelCeiling.bumpMap,
    bumpScale: 0.04,
    color: 0x9c886c,
    roughness: 0.91,
    metalness: 0.04,
  });

  const hammeredGold = new THREE.MeshStandardMaterial({
    name: 'ramp_hammered_gold',
    map: atlas.hammeredGold.map,
    roughnessMap: atlas.hammeredGold.roughnessMap,
    bumpMap: atlas.hammeredGold.bumpMap,
    bumpScale: 0.03,
    color: 0xf2c14e,
    roughness: 0.26,
    metalness: 0.9,
  });

  const terracottaClay = new THREE.MeshStandardMaterial({
    name: 'ramp_terracotta_clay',
    map: atlas.terracottaClay.map,
    roughnessMap: atlas.terracottaClay.roughnessMap,
    bumpMap: atlas.terracottaClay.bumpMap,
    bumpScale: 0.03,
    roughness: 0.88,
    metalness: 0.02,
  });

  // Soft fire plumes (no cone): a hot pale core inside a wider amber body (shared/softFlames.ts)
  const { flameCore, flameOuter } = createTorchPlumeMaterials('ramp');

  // Threads only, fading out before the sheet's edge (shared/softWebs.ts): no see-through rectangle
  const cobweb = threadCobwebMaterial(
    new THREE.MeshBasicMaterial({
      name: 'ramp_cobweb',
      color: 0xd9d2c5,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );

  // Light in dusty air that fades out before the sheet's edge (shared/softWebs.ts): no hard-edged slab
  const daylightShaft = softenDustSheetMaterial(
    new THREE.MeshBasicMaterial({
      name: 'ramp_daylight_shaft',
      color: 0xffe8c8,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
    { streak: 0.12 },
  );

  const dustMote = softenMoteMaterial(
    new THREE.MeshBasicMaterial({
      name: 'ramp_dust_mote',
      color: 0xe4b668,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    }),
  );

  const allMaterials: THREE.Material[] = [
    footWallStone,
    hammeredGold,
    terracottaClay,
    flameCore,
    flameOuter,
    cobweb,
    daylightShaft,
    dustMote,
  ];

  return {
    footWallStone,
    hammeredGold,
    terracottaClay,
    flameCore,
    flameOuter,
    cobweb,
    daylightShaft,
    dustMote,
    dispose: () => {
      for (const m of allMaterials) m.dispose();
    },
  };
}
