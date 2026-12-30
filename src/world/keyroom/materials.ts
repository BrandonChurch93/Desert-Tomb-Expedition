// Shared PBR material palette for Area 6 (The key room / Spiked Ceiling).
// Matches config/look.json recipes and kit/04-LOOK.md; all textures from createKeyroomTextureAtlas.

import * as THREE from 'three';
import { softenDustSheetMaterial, threadCobwebMaterial } from '../shared/softWebs';
import { softenMoteMaterial } from '../shared/softMotes';
import { createTorchPlumeMaterials } from '../shared/softFlames';
import { gateBridgeSpill } from './bridgeSpillGate';
import type { KeyroomTextureAtlas } from './textures';

export interface KeyroomMaterials {
  readonly sandstoneFloor: THREE.MeshStandardMaterial;
  readonly sandstoneWall: THREE.MeshStandardMaterial;
  readonly sandstoneSlab: THREE.MeshLambertMaterial;
  readonly sandstonePedestal: THREE.MeshLambertMaterial;
  readonly recessStone: THREE.MeshLambertMaterial;
  readonly fixedCeiling: THREE.MeshLambertMaterial;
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
  readonly sunbeam: THREE.MeshBasicMaterial;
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

  // Matte sandstone (roughness 0.94-0.98, metalness 0) uses MeshLambertMaterial, reusing the
  // existing Lambert+normalMap/bumpMap shaders (0 new shaders) to avoid PBR/PMREM cost per pixel.
  const sandstoneSlab = new THREE.MeshLambertMaterial({
    name: 'keyroom_sandstone_slab',
    map: atlas.monolithStoneMap,
    normalMap: atlas.monolithStoneNormal,
    normalScale: new THREE.Vector2(2.1, 2.1),
    color: 0xeae2d4,
    vertexColors: true,
  });

  const sandstonePedestal = new THREE.MeshLambertMaterial({
    name: 'keyroom_sandstone_pedestal',
    map: atlas.monolithStoneMap,
    normalMap: atlas.monolithStoneNormal,
    normalScale: new THREE.Vector2(1.35, 1.35),
    color: 0xede8e0,
    vertexColors: true,
  });

  const recessStone = new THREE.MeshLambertMaterial({
    name: 'keyroom_recess_stone',
    map: atlas.monolithStoneMap,
    normalMap: atlas.monolithStoneNormal,
    normalScale: new THREE.Vector2(0.48, 0.48),
    color: 0xd8d3c9,
    vertexColors: true,
  });

  const fixedCeiling = new THREE.MeshLambertMaterial({
    name: 'keyroom_fixed_ceiling',
    map: atlas.sandstoneBlock.map,
    bumpMap: atlas.sandstoneBlock.bumpMap,
    bumpScale: 0.05,
    color: 0x45382b,
  });

  const ceilingCavity = new THREE.MeshLambertMaterial({
    name: 'keyroom_ceiling_cavity',
    map: atlas.monolithStoneMap,
    color: 0x362c22,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0.0,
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
    color: 0x241d17,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    roughness: 0.42,
    metalness: 0.0,
    envMapIntensity: 0.25,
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
    color: 0xf4eee0,
    emissive: new THREE.Color(0x8e8678),
    emissiveIntensity: 0.16,
    vertexColors: true,
    transparent: true,
    opacity: 0.44,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  sandCurtain.onBeforeCompile = (shader): void => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <tonemapping_fragment>',
      /* glsl */ `
      float camDist = length(vViewPosition);
      float vertFade = smoothstep(0.0, 0.28, vMapUv.y) * (1.0 - smoothstep(0.88, 1.0, vMapUv.y));
      gl_FragColor.a *= smoothstep(1.15, 1.88, camDist) * vertFade;
      #include <tonemapping_fragment>
      `,
    );
  };
  sandCurtain.customProgramCacheKey = (): string => 'keyroom_sand_curtain_nearfade_v1';

  // Soft volumetric dusty haze veiling the far exit doorway (S07) — cool-dusty mist so the doorway reads with depth
  const exitHaze = new THREE.MeshBasicMaterial({
    name: 'keyroom_exit_haze',
    map: atlas.exitHaze,
    color: 0xe0dad0,
    transparent: true,
    opacity: 0.14,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // Discrete feathered diagonal warm-ivory light shafts fanning from the right-wall torch across the exit doorway
  const sunbeam = new THREE.MeshBasicMaterial({
    name: 'keyroom_sunbeam',
    color: 0xfaf0dc,
    vertexColors: true,
    transparent: true,
    opacity: 0.12,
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
    sunbeam,
    dustMote,
    keyContactShadow,
    torchSootPlume,
    flameCore,
    flameOuter,
  ];
  // The entry wall holds back the Bridge's fire light on every lit Key Room material (Order 495ei).
  for (const m of all) gateBridgeSpill(m);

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
    sunbeam,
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
