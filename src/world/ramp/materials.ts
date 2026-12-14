// Shared PBR material palette for Area 3 (The entry ramp), derived from config/look.json and kit/04-LOOK.md.
// All textures come from createRampTextureAtlas (procedural, deterministic, zero external URLs).

import * as THREE from 'three';
import { softenDustSheetMaterial, threadCobwebMaterial } from '../shared/softWebs';
import { softenMoteMaterial } from '../shared/softMotes';
import { createTorchPlumeMaterials } from '../shared/softFlames';
import type { RampTextureAtlas } from './textures';

export interface RampMaterials {
  readonly limestoneFloor: THREE.MeshStandardMaterial;
  readonly trapStone: THREE.MeshStandardMaterial;
  readonly corbelCeiling: THREE.MeshStandardMaterial;
  readonly hieroglyphWall: THREE.MeshStandardMaterial;
  readonly friezeStone: THREE.MeshStandardMaterial;
  readonly footWallStone: THREE.MeshStandardMaterial;
  readonly sandDrift: THREE.MeshStandardMaterial;
  readonly hammeredGold: THREE.MeshStandardMaterial;
  readonly dartHoleVoid: THREE.MeshStandardMaterial;
  readonly bronzeHardware: THREE.MeshStandardMaterial;
  readonly ironHardware: THREE.MeshStandardMaterial;
  readonly terracottaClay: THREE.MeshStandardMaterial;
  readonly limestoneRubble: THREE.MeshStandardMaterial;
  readonly emberBed: THREE.MeshStandardMaterial;
  readonly flameCore: THREE.ShaderMaterial;
  readonly flameOuter: THREE.ShaderMaterial;
  readonly cobweb: THREE.MeshBasicMaterial;
  readonly daylightShaft: THREE.MeshBasicMaterial;
  readonly dustMote: THREE.MeshBasicMaterial;
  readonly dispose: () => void;
}

export function createRampMaterials(atlas: RampTextureAtlas): RampMaterials {
  const limestoneFloor = new THREE.MeshStandardMaterial({
    name: 'ramp_limestone_floor',
    map: atlas.limestoneFloor.map,
    roughnessMap: atlas.limestoneFloor.roughnessMap,
    bumpMap: atlas.limestoneFloor.bumpMap,
    bumpScale: 0.04,
    roughness: 0.9,
    metalness: 0.04,
  });

  const trapStone = new THREE.MeshStandardMaterial({
    name: 'ramp_trap_stone',
    map: atlas.limestoneFloor.map,
    roughnessMap: atlas.limestoneFloor.roughnessMap,
    bumpMap: atlas.limestoneFloor.bumpMap,
    bumpScale: 0.035,
    color: 0xd8c4a0,
    roughness: 0.86,
    metalness: 0.04,
  });

  const corbelCeiling = new THREE.MeshStandardMaterial({
    name: 'ramp_corbel_ceiling',
    map: atlas.corbelCeiling.map,
    roughnessMap: atlas.corbelCeiling.roughnessMap,
    bumpMap: atlas.corbelCeiling.bumpMap,
    bumpScale: 0.05,
    roughness: 0.92,
    metalness: 0.03,
  });

  const hieroglyphWall = new THREE.MeshStandardMaterial({
    name: 'ramp_hieroglyph_wall',
    map: atlas.hieroglyphWall.map,
    roughnessMap: atlas.hieroglyphWall.roughnessMap,
    bumpMap: atlas.hieroglyphWall.bumpMap,
    bumpScale: 0.038,
    roughness: 0.84,
    metalness: 0.08,
  });

  const friezeStone = new THREE.MeshStandardMaterial({
    name: 'ramp_frieze_stone',
    map: atlas.corbelCeiling.map,
    roughnessMap: atlas.corbelCeiling.roughnessMap,
    bumpMap: atlas.corbelCeiling.bumpMap,
    bumpScale: 0.045,
    color: 0xc8b28d,
    roughness: 0.88,
    metalness: 0.05,
  });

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

  const sandDrift = new THREE.MeshStandardMaterial({
    name: 'ramp_sand_drift',
    map: atlas.sandDrift.map,
    roughnessMap: atlas.sandDrift.roughnessMap,
    bumpMap: atlas.sandDrift.bumpMap,
    bumpScale: 0.03,
    roughness: 0.95,
    metalness: 0.0,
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

  const dartHoleVoid = new THREE.MeshStandardMaterial({
    name: 'ramp_dart_hole_void',
    color: 0x0b0a09,
    roughness: 0.98,
    metalness: 0.0,
  });

  const bronzeHardware = new THREE.MeshStandardMaterial({
    name: 'ramp_bronze_hardware',
    color: 0x6a5337,
    roughness: 0.42,
    metalness: 0.76,
  });

  const ironHardware = new THREE.MeshStandardMaterial({
    name: 'ramp_iron_hardware',
    color: 0x262422,
    roughness: 0.6,
    metalness: 0.82,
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

  const limestoneRubble = new THREE.MeshStandardMaterial({
    name: 'ramp_limestone_rubble',
    map: atlas.limestoneFloor.map,
    roughnessMap: atlas.limestoneFloor.roughnessMap,
    bumpMap: atlas.limestoneFloor.bumpMap,
    bumpScale: 0.04,
    color: 0xb6a07e,
    roughness: 0.93,
    metalness: 0.03,
  });

  // Procedural charred-charcoal & incandescent ember-crack emissive map (0 added draw calls)
  const emN = 64;
  const emData = new Uint8Array(emN * emN * 4);
  for (let y = 0; y < emN; y++) {
    const v = y / (emN - 1);
    for (let x = 0; x < emN; x++) {
      const u = x / (emN - 1);
      // Multi-frequency cellular-like crack pattern: dark charred charcoal lumps separated by hot glowing fissures
      const a = Math.sin(u * Math.PI * 6.0 + Math.cos(v * Math.PI * 4.0) * 1.15);
      const b = Math.cos(v * Math.PI * 6.0 - Math.sin(u * Math.PI * 4.0) * 1.05);
      const c = Math.sin((u + v) * Math.PI * 10.0) * 0.5 + 0.5;
      const d = Math.cos((u - v) * Math.PI * 14.0 + 0.8) * 0.5 + 0.5;
      const crack = Math.pow(Math.max(0, 1.0 - Math.abs(a * b) * 2.15), 2.5);
      const fineVein = Math.pow(Math.max(0, 1.0 - Math.abs(a + b) * 1.45), 3.0) * 0.42;
      const hotSpot = Math.pow(Math.max(0, (crack + fineVein) * (0.62 + 0.38 * c)), 1.25);
      // Radial heat boost toward center of the coal bed with deep charred crust at outer rim
      const rad = Math.hypot((u - 0.5) * 2, (v - 0.5) * 2);
      const centerHeat = Math.max(0.22, 1.0 - rad * 0.62);
      const glow = Math.min(1, (0.015 + 0.985 * hotSpot) * centerHeat);
      const hotCore = Math.pow(glow, 2.4) * (0.65 + 0.35 * d);
      const idx = (y * emN + x) * 4;
      emData[idx] = Math.round(255 * Math.min(1, glow * 1.18 + hotCore * 0.25));
      emData[idx + 1] = Math.round(255 * Math.min(1, Math.pow(glow, 1.75) * 0.58 + hotCore * 0.42));
      emData[idx + 2] = Math.round(255 * Math.min(1, Math.pow(glow, 2.8) * 0.16 + hotCore * 0.28));
      emData[idx + 3] = 255;
    }
  }
  const emberEmissiveMap = new THREE.DataTexture(emData, emN, emN, THREE.RGBAFormat);
  emberEmissiveMap.colorSpace = THREE.SRGBColorSpace;
  emberEmissiveMap.wrapS = THREE.RepeatWrapping;
  emberEmissiveMap.wrapT = THREE.RepeatWrapping;
  emberEmissiveMap.needsUpdate = true;

  const emberBed = new THREE.MeshStandardMaterial({
    name: 'ramp_ember_bed',
    color: 0x0e0906,
    emissive: new THREE.Color(0xff5e14),
    emissiveMap: emberEmissiveMap,
    emissiveIntensity: 1.56,
    roughness: 0.96,
    metalness: 0.04,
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
    limestoneFloor,
    trapStone,
    corbelCeiling,
    hieroglyphWall,
    friezeStone,
    footWallStone,
    sandDrift,
    hammeredGold,
    dartHoleVoid,
    bronzeHardware,
    ironHardware,
    terracottaClay,
    limestoneRubble,
    emberBed,
    flameCore,
    flameOuter,
    cobweb,
    daylightShaft,
    dustMote,
  ];

  return {
    limestoneFloor,
    trapStone,
    corbelCeiling,
    hieroglyphWall,
    friezeStone,
    footWallStone,
    sandDrift,
    hammeredGold,
    dartHoleVoid,
    bronzeHardware,
    ironHardware,
    terracottaClay,
    limestoneRubble,
    emberBed,
    flameCore,
    flameOuter,
    cobweb,
    daylightShaft,
    dustMote,
    dispose: () => {
      emberEmissiveMap.dispose();
      for (const m of allMaterials) m.dispose();
    },
  };
}
