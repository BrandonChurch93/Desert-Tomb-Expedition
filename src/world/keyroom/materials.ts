// Shared PBR material palette for Area 6 (The key room / Spiked Ceiling).
// Matches config/look.json recipes and kit/04-LOOK.md; all textures from createKeyroomTextureAtlas.

import * as THREE from 'three';
import { softenDustSheetMaterial, threadCobwebMaterial } from '../shared/softWebs';
import { softenMoteMaterial } from '../shared/softMotes';
import { createTorchPlumeMaterials } from '../shared/softFlames';
import type { KeyroomTextureAtlas } from './textures';

export interface KeyroomMaterials {
  readonly sandstoneFloor: THREE.MeshStandardMaterial;
  readonly sandstoneWall: THREE.MeshStandardMaterial;
  readonly sandstoneSlab: THREE.MeshStandardMaterial;
  readonly sandstonePedestal: THREE.MeshLambertMaterial;
  readonly recessStone: THREE.MeshStandardMaterial;
  readonly fixedCeiling: THREE.MeshStandardMaterial;
  readonly ceilingCavity: THREE.MeshLambertMaterial;
  readonly dropDoor: THREE.MeshStandardMaterial;
  readonly verdigrisBronze: THREE.MeshStandardMaterial;
  readonly spikeBronze: THREE.MeshStandardMaterial;
  readonly keyBronze: THREE.MeshStandardMaterial;
  readonly forgedIron: THREE.MeshStandardMaterial;
  readonly blackGrease: THREE.MeshStandardMaterial;
  readonly torchWood: THREE.MeshLambertMaterial;
  readonly rubbleAndSand: THREE.MeshLambertMaterial;
  readonly sandMound: THREE.MeshLambertMaterial;
  readonly cobweb: THREE.MeshLambertMaterial;
  readonly dustSheet: THREE.MeshBasicMaterial;
  readonly sandCurtain: THREE.MeshLambertMaterial;
  readonly exitHaze: THREE.MeshBasicMaterial;
  readonly dustMote: THREE.MeshBasicMaterial;
  readonly keyContactShadow: THREE.MeshBasicMaterial;
  readonly torchSootPlume: THREE.MeshBasicMaterial;
  readonly flameCore: THREE.ShaderMaterial;
  readonly flameOuter: THREE.ShaderMaterial;
  readonly dispose: () => void;
}

export function createKeyroomMaterials(atlas: KeyroomTextureAtlas): KeyroomMaterials {
  const sandstoneFloor = new THREE.MeshStandardMaterial({
    name: 'keyroom_sandstone_floor',
    map: atlas.flagstoneFloor.map,
    roughnessMap: atlas.flagstoneFloor.roughnessMap,
    bumpMap: atlas.flagstoneFloor.bumpMap,
    bumpScale: 0.04,
    roughness: 0.9,
    metalness: 0.02,
  });

  const sandstoneWall = new THREE.MeshStandardMaterial({
    name: 'keyroom_sandstone_wall',
    map: atlas.sandstoneBlock.map,
    roughnessMap: atlas.sandstoneBlock.roughnessMap,
    bumpMap: atlas.sandstoneBlock.bumpMap,
    bumpScale: 0.055,
    roughness: 0.88,
    metalness: 0.02,
  });

  const sandstoneSlab = new THREE.MeshStandardMaterial({
    name: 'keyroom_sandstone_slab',
    map: atlas.monolithStoneMap,
    normalMap: atlas.monolithStoneNormal,
    normalScale: new THREE.Vector2(0.58, 0.58),
    color: 0x60584d,
    roughness: 0.98,
    metalness: 0.0,
    envMapIntensity: 0.45,
    vertexColors: true,
  });

  const sandstonePedestal = new THREE.MeshLambertMaterial({
    name: 'keyroom_sandstone_pedestal',
    map: atlas.monolithStoneMap,
    normalMap: atlas.monolithStoneNormal,
    normalScale: new THREE.Vector2(1.48, 1.48),
    color: 0xdad3c6,
    vertexColors: true,
  });

  const recessStone = new THREE.MeshStandardMaterial({
    name: 'keyroom_recess_stone',
    map: atlas.monolithStoneMap,
    normalMap: atlas.monolithStoneNormal,
    normalScale: new THREE.Vector2(0.75, 0.75),
    color: 0x9e9486,
    roughness: 0.94,
    metalness: 0.0,
    vertexColors: true,
  });

  const fixedCeiling = new THREE.MeshStandardMaterial({
    name: 'keyroom_fixed_ceiling',
    map: atlas.sandstoneBlock.map,
    roughnessMap: atlas.sandstoneBlock.roughnessMap,
    bumpMap: atlas.sandstoneBlock.bumpMap,
    bumpScale: 0.05,
    color: 0x5c4c3a,
    roughness: 0.95,
    metalness: 0.02,
  });

  const ceilingCavity = new THREE.MeshLambertMaterial({
    name: 'keyroom_ceiling_cavity',
    map: atlas.monolithStoneMap,
    color: 0x7c6850,
    emissive: new THREE.Color(0x261c11),
    emissiveIntensity: 0.34,
    vertexColors: true,
  });

  const dropDoor = new THREE.MeshStandardMaterial({
    name: 'keyroom_drop_door',
    map: atlas.sandstoneBlock.map,
    roughnessMap: atlas.sandstoneBlock.roughnessMap,
    bumpMap: atlas.sandstoneBlock.bumpMap,
    bumpScale: 0.065,
    color: 0xc2ab8d,
    roughness: 0.9,
    metalness: 0.03,
  });

  const verdigrisBronze = new THREE.MeshStandardMaterial({
    name: 'keyroom_verdigris_bronze',
    map: atlas.verdigrisBronze.map,
    roughnessMap: atlas.verdigrisBronze.roughnessMap,
    bumpMap: atlas.verdigrisBronze.bumpMap,
    bumpScale: 0.028,
    color: 0xeae4cc,
    roughness: 0.44,
    metalness: 0.32,
  });

  const spikeBronze = new THREE.MeshStandardMaterial({
    name: 'keyroom_spike_bronze',
    map: atlas.verdigrisBronze.map,
    roughnessMap: atlas.verdigrisBronze.roughnessMap,
    color: 0x94866e,
    roughness: 0.88,
    metalness: 0.24,
    envMapIntensity: 0.50,
    vertexColors: true,
  });

  const keyBronze = new THREE.MeshStandardMaterial({
    name: 'keyroom_key_bronze',
    map: atlas.verdigrisBronze.map,
    roughnessMap: atlas.verdigrisBronze.roughnessMap,
    bumpMap: atlas.verdigrisBronze.bumpMap,
    bumpScale: 0.025,
    color: 0xa4dfb8,
    roughness: 0.32,
    metalness: 0.42,
    envMapIntensity: 1.8,
  });

  const forgedIron = new THREE.MeshStandardMaterial({
    name: 'keyroom_forged_iron',
    map: atlas.forgedIron.map,
    roughnessMap: atlas.forgedIron.roughnessMap,
    bumpMap: atlas.forgedIron.bumpMap,
    bumpScale: 0.056,
    color: 0x544d46,
    roughness: 0.72,
    metalness: 0.62,
    envMapIntensity: 0.72,
  });

  const blackGrease = new THREE.MeshStandardMaterial({
    name: 'keyroom_black_grease',
    map: atlas.oilStain,
    bumpMap: atlas.oilStain,
    bumpScale: 0.012,
    color: 0xffffff,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    roughness: 0.07,
    metalness: 0.16,
    envMapIntensity: 2.8,
  });

  const torchWood = new THREE.MeshLambertMaterial({
    name: 'keyroom_torch_wood',
    map: atlas.torchWood.map,
    bumpMap: atlas.torchWood.bumpMap,
    bumpScale: 0.042,
    color: 0x948272,
  });

  const rubbleAndSand = new THREE.MeshLambertMaterial({
    name: 'keyroom_rubble_and_sand',
    map: atlas.monolithStoneMap,
    color: 0xb6a895,
  });

  // Fine sifted pale desert limestone sand mound beneath the right falling sand curtain
  const sandMound = new THREE.MeshLambertMaterial({
    name: 'keyroom_sand_mound',
    color: 0xe6ddd0,
    map: atlas.sandMoundMap,
    transparent: true,
    depthWrite: false,
  });

  // Threads only, fading out before the sheet's edge (shared/softWebs.ts): no see-through rectangle
  const cobweb = threadCobwebMaterial(
    new THREE.MeshLambertMaterial({
      name: 'keyroom_cobweb',
      color: 0xa89578,
      transparent: true,
      opacity: 0.11,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );

  // Soft falling streaks that fade out before the sheet's edge (shared/softWebs.ts): no see-through slab
  const dustSheet = softenDustSheetMaterial(
    new THREE.MeshBasicMaterial({
      name: 'keyroom_dust_sheet',
      color: 0xd9ba8c,
      transparent: true,
      opacity: 0.19,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );

  // Lit falling pale limestone sand & dust curtains pouring off both edges of the heavy spiked slab (S07)
  // Includes a gentle near-camera distance fade so close reverse/walking angles never show harsh foreground streaks
  const sandCurtain = new THREE.MeshLambertMaterial({
    name: 'keyroom_sand_curtain',
    map: atlas.sandCurtain,
    color: 0xe6dbc8,
    emissive: new THREE.Color(0x857865),
    emissiveIntensity: 0.20,
    transparent: true,
    opacity: 0.50,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  sandCurtain.onBeforeCompile = (shader): void => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <dithering_fragment>',
      /* glsl */ `
      float camDist = length(vViewPosition);
      float vertFade = smoothstep(0.0, 0.28, vMapUv.y) * smoothstep(1.0, 0.88, vMapUv.y);
      gl_FragColor.a *= smoothstep(1.15, 1.88, camDist) * vertFade;
      #include <dithering_fragment>
      `,
    );
  };
  sandCurtain.customProgramCacheKey = (): string => 'keyroom_sand_curtain_nearfade_v1';

  // Soft volumetric dusty haze & diagonal golden torchlight shafts veiling the far exit doorway (S07)
  const exitHaze = new THREE.MeshBasicMaterial({
    name: 'keyroom_exit_haze',
    map: atlas.exitHaze,
    color: 0xebd2a4,
    transparent: true,
    opacity: 0.40,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const dustMote = softenMoteMaterial(
    new THREE.MeshBasicMaterial({
      name: 'keyroom_dust_mote',
      color: 0xc49a62,
      transparent: true,
      opacity: 0.21,
      depthWrite: false,
    }),
  );

  const keyContactShadow = new THREE.MeshBasicMaterial({
    name: 'keyroom_key_contact_shadow',
    color: 0xffffff,
    map: atlas.keyShadowMap,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  // Soft fire plumes (no cone): a hot pale core inside a wider amber body (shared/softFlames.ts)
  const torchSootPlume = new THREE.MeshBasicMaterial({
    name: 'keyroom_torch_soot_plume',
    map: atlas.sootPlumeMap,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const { flameCore, flameOuter } = createTorchPlumeMaterials('keyroom');

  const all: THREE.Material[] = [
    sandstoneFloor,
    sandstoneWall,
    sandstoneSlab,
    sandstonePedestal,
    recessStone,
    fixedCeiling,
    ceilingCavity,
    dropDoor,
    verdigrisBronze,
    spikeBronze,
    keyBronze,
    forgedIron,
    blackGrease,
    torchWood,
    rubbleAndSand,
    sandMound,
    cobweb,
    dustSheet,
    sandCurtain,
    exitHaze,
    dustMote,
    keyContactShadow,
    torchSootPlume,
    flameCore,
    flameOuter,
  ];

  return {
    sandstoneFloor,
    sandstoneWall,
    sandstoneSlab,
    sandstonePedestal,
    recessStone,
    fixedCeiling,
    ceilingCavity,
    dropDoor,
    verdigrisBronze,
    spikeBronze,
    keyBronze,
    forgedIron,
    blackGrease,
    torchWood,
    rubbleAndSand,
    sandMound,
    cobweb,
    dustSheet,
    sandCurtain,
    exitHaze,
    dustMote,
    keyContactShadow,
    torchSootPlume,
    flameCore,
    flameOuter,
    dispose: () => {
      for (const m of all) m.dispose();
    },
  };
}
