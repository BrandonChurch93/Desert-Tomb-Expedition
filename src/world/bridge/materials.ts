// Shared PBR material palette for Area 5 (The blade bridge), derived from config/look.json and kit/04-LOOK.md.
// All textures come from createBridgeTextureAtlas (procedural, deterministic, zero external URLs).

import * as THREE from 'three';
import { threadCobwebMaterial } from '../shared/softWebs';
import { softenMoteMaterial } from '../shared/softMotes';
import { createTorchPlumeMaterials } from '../shared/softFlames';
import type { BridgeTextureAtlas } from './textures';

export interface BridgeMaterials {
  readonly chasmWall: THREE.MeshStandardMaterial;
  readonly abutmentMasonry: THREE.MeshStandardMaterial;
  readonly chasmArch: THREE.MeshStandardMaterial;
  readonly ceilingStone: THREE.MeshStandardMaterial;
  readonly shaftVoid: THREE.MeshStandardMaterial;
  readonly ledgeStone: THREE.MeshStandardMaterial;
  readonly bridgeDeck: THREE.MeshStandardMaterial;
  readonly farWallStone: THREE.MeshStandardMaterial;
  readonly hammeredGold: THREE.MeshStandardMaterial;
  readonly paintedPillar: THREE.MeshStandardMaterial;
  readonly oilGutterStone: THREE.MeshStandardMaterial;
  readonly bladeBronze: THREE.MeshStandardMaterial;
  readonly fireBowlBronze: THREE.MeshStandardMaterial;
  readonly forgedIron: THREE.MeshStandardMaterial;
  readonly emberBed: THREE.MeshStandardMaterial;
  readonly flameCore: THREE.ShaderMaterial;
  readonly flameOuter: THREE.ShaderMaterial;
  readonly dustMote: THREE.MeshBasicMaterial;
  readonly cobweb: THREE.MeshBasicMaterial;
  readonly envMap: THREE.Texture | null;
  readonly setFireEnvScale: (fireFactor01: number) => void;
  readonly dispose: () => void;
}

export function createBridgeMaterials(
  atlas: BridgeTextureAtlas,
  envMap: THREE.Texture | null = null,
): BridgeMaterials {
  // Weathered grey-buff limestone/sandstone (cool in shadow, warm only where the fires reach — matching S06)
  const chasmWall = new THREE.MeshStandardMaterial({
    name: 'bridge_chasm_wall',
    map: atlas.chasmWall.map,
    roughnessMap: atlas.chasmWall.roughnessMap,
    bumpMap: atlas.chasmWall.bumpMap,
    bumpScale: 0.055,
    color: 0x9e9a94,
    roughness: 0.92,
    metalness: 0.02,
    envMap,
    envMapIntensity: 0,
  });

  // Carved ashlar masonry for the near/far chasm abutments & lower side-wall drop (vertex-color depth fade)
  const abutmentMasonry = new THREE.MeshStandardMaterial({
    name: 'bridge_abutment_masonry',
    map: atlas.chasmWall.map,
    roughnessMap: atlas.chasmWall.roughnessMap,
    bumpMap: atlas.chasmWall.bumpMap,
    bumpScale: 0.055,
    color: 0xb2aa9e,
    roughness: 0.90,
    metalness: 0.02,
    vertexColors: true,
    envMap,
    envMapIntensity: 0,
  });

  const chasmArch = new THREE.MeshStandardMaterial({
    name: 'bridge_chasm_arch',
    map: atlas.chasmWall.map,
    roughnessMap: atlas.chasmWall.roughnessMap,
    bumpMap: atlas.chasmWall.bumpMap,
    bumpScale: 0.055,
    color: 0x928e88,
    roughness: 0.91,
    metalness: 0.02,
    envMap,
    envMapIntensity: 0,
  });

  const ceilingStone = new THREE.MeshStandardMaterial({
    name: 'bridge_ceiling_stone',
    map: atlas.chasmWall.map,
    roughnessMap: atlas.chasmWall.roughnessMap,
    bumpMap: atlas.chasmWall.bumpMap,
    bumpScale: 0.045,
    color: 0x524e48,
    roughness: 0.95,
    metalness: 0.02,
    envMap,
    envMapIntensity: 0,
  });

  const shaftVoid = new THREE.MeshStandardMaterial({
    name: 'bridge_shaft_void',
    color: 0x040404,
    roughness: 0.99,
    metalness: 0.0,
  });

  const ledgeStone = new THREE.MeshStandardMaterial({
    name: 'bridge_ledge_stone',
    map: atlas.bridgeDeck.map,
    roughnessMap: atlas.bridgeDeck.roughnessMap,
    bumpMap: atlas.bridgeDeck.bumpMap,
    bumpScale: 0.052,
    color: 0x9a958e,
    roughness: 0.90,
    metalness: 0.03,
    envMap,
    envMapIntensity: 0,
  });

  const bridgeDeck = new THREE.MeshStandardMaterial({
    name: 'bridge_deck_stone',
    map: atlas.bridgeDeck.map,
    roughnessMap: atlas.bridgeDeck.roughnessMap,
    bumpMap: atlas.bridgeDeck.bumpMap,
    bumpScale: 0.056,
    color: 0xd0c8ba,
    roughness: 0.86,
    metalness: 0.02,
    envMap,
    envMapIntensity: 0,
  });

  const farWallStone = new THREE.MeshStandardMaterial({
    name: 'bridge_far_wall_stone',
    map: atlas.chasmWall.map,
    roughnessMap: atlas.chasmWall.roughnessMap,
    bumpMap: atlas.chasmWall.bumpMap,
    bumpScale: 0.050,
    color: 0x948f88,
    roughness: 0.92,
    metalness: 0.02,
    envMap,
    envMapIntensity: 0,
  });

  // Gallery hammered gold recipe (high metalness so highlights blaze from fires and shadows drop to deep bronze-gold):
  const hammeredGold = new THREE.MeshStandardMaterial({
    name: 'bridge_hammered_gold',
    map: atlas.hammeredGold.map,
    roughnessMap: atlas.hammeredGold.roughnessMap,
    bumpMap: atlas.hammeredGold.bumpMap,
    bumpScale: 0.052,
    color: 0xb28e3c,
    roughness: 0.36,
    metalness: 0.90,
    envMap,
    envMapIntensity: 0,
  });

  // Gallery painted stone recipe (cobalt blue, carnelian red, emerald green, and gold registers):
  const paintedPillar = new THREE.MeshStandardMaterial({
    name: 'bridge_painted_pillar',
    map: atlas.paintedPillar.map,
    roughnessMap: atlas.paintedPillar.roughnessMap,
    bumpMap: atlas.paintedPillar.bumpMap,
    bumpScale: 0.038,
    color: 0xc8c0b4,
    roughness: 0.78,
    metalness: 0.14,
    envMap,
    envMapIntensity: 0,
  });

  const oilGutterStone = new THREE.MeshStandardMaterial({
    name: 'bridge_oil_gutter_stone',
    map: atlas.chasmWall.map,
    roughnessMap: atlas.chasmWall.roughnessMap,
    bumpMap: atlas.chasmWall.bumpMap,
    bumpScale: 0.042,
    color: 0x6f6a64,
    roughness: 0.90,
    metalness: 0.03,
    envMap,
    envMapIntensity: 0,
  });

  // Aged patinated bronze pendulum blades (dark olive-bronze body, burnished gold-bronze rays, bright worn edge — never red-orange)
  const bladeBronze = new THREE.MeshStandardMaterial({
    name: 'bridge_blade_bronze',
    map: atlas.bladeBronze.map,
    roughnessMap: atlas.bladeBronze.roughnessMap,
    bumpMap: atlas.bladeBronze.bumpMap,
    bumpScale: 0.048,
    color: 0xc4b8a4,
    roughness: 0.36,
    metalness: 0.86,
    envMap,
    envMapIntensity: 0,
  });

  const fireBowlBronze = new THREE.MeshStandardMaterial({
    name: 'bridge_fire_bowl_bronze',
    map: atlas.bladeBronze.map,
    roughnessMap: atlas.bladeBronze.roughnessMap,
    bumpMap: atlas.bladeBronze.bumpMap,
    bumpScale: 0.035,
    color: 0x6b563c,
    roughness: 0.40,
    metalness: 0.82,
    envMap,
    envMapIntensity: 0,
  });

  const forgedIron = new THREE.MeshStandardMaterial({
    name: 'bridge_forged_iron',
    map: atlas.forgedIron.map,
    roughnessMap: atlas.forgedIron.roughnessMap,
    bumpMap: atlas.forgedIron.bumpMap,
    bumpScale: 0.035,
    color: 0x544b42,
    roughness: 0.44,
    metalness: 0.82,
    envMap,
    envMapIntensity: 0,
  });

  const emberBed = new THREE.MeshStandardMaterial({
    name: 'bridge_ember_bed',
    color: 0x3b1808,
    emissive: new THREE.Color(0xff6b1a),
    emissiveIntensity: 1.8,
    roughness: 0.88,
    metalness: 0.05,
  });

  // Soft fire plumes (no cone): a hot pale core inside a wider amber body (shared/softFlames.ts)
  const { flameCore, flameOuter } = createTorchPlumeMaterials('bridge');

  const dustMote = softenMoteMaterial(
    new THREE.MeshBasicMaterial({
      name: 'bridge_dust_mote',
      color: 0xffd592,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    }),
  );

  // Threads only, fading out before the sheet's edge (shared/softWebs.ts): no see-through rectangle
  const cobweb = threadCobwebMaterial(
    new THREE.MeshBasicMaterial({
      name: 'bridge_cobweb',
      color: 0xcbbba2,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );

  const setFireEnvScale = (fireFactor01: number): void => {
    const f = fireFactor01 <= 0 ? 0 : fireFactor01;
    chasmWall.envMapIntensity = 0.04 * f;
    abutmentMasonry.envMapIntensity = 0.36 * f;
    chasmArch.envMapIntensity = 0.04 * f;
    ceilingStone.envMapIntensity = 0.03 * f;
    ledgeStone.envMapIntensity = 0.08 * f;
    bridgeDeck.envMapIntensity = 0.28 * f;
    farWallStone.envMapIntensity = 0.05 * f;
    oilGutterStone.envMapIntensity = 0.04 * f;
    paintedPillar.envMapIntensity = 0.24 * f;
    hammeredGold.envMapIntensity = 1.45 * f;
    bladeBronze.envMapIntensity = 2.25 * f;
    fireBowlBronze.envMapIntensity = 1.45 * f;
    forgedIron.envMapIntensity = 1.20 * f;
    dustMote.opacity = 0.40 * Math.min(1, f);
    cobweb.opacity = 0.36 * Math.min(1, f);
  };

  const allMaterials: THREE.Material[] = [
    chasmWall,
    abutmentMasonry,
    chasmArch,
    ceilingStone,
    shaftVoid,
    ledgeStone,
    bridgeDeck,
    farWallStone,
    hammeredGold,
    paintedPillar,
    oilGutterStone,
    bladeBronze,
    fireBowlBronze,
    forgedIron,
    emberBed,
    flameCore,
    flameOuter,
    dustMote,
    cobweb,
  ];

  return {
    chasmWall,
    abutmentMasonry,
    chasmArch,
    ceilingStone,
    shaftVoid,
    ledgeStone,
    bridgeDeck,
    farWallStone,
    hammeredGold,
    paintedPillar,
    oilGutterStone,
    bladeBronze,
    fireBowlBronze,
    forgedIron,
    emberBed,
    flameCore,
    flameOuter,
    dustMote,
    cobweb,
    envMap,
    setFireEnvScale,
    dispose: () => {
      for (const m of allMaterials) m.dispose();
    },
  };
}
