// Shared PBR material palette for Area 4 (The hall of pillars).
// Matches config/look.json recipes and kit/04-LOOK.md; all textures from createPillarsTextureAtlas.

import * as THREE from 'three';
import { softenMoteMaterial } from '../shared/softMotes';
import type { PillarsTextureAtlas } from './textures';
import { createPlumeMaterial, createShaftMaterial } from './softFx';

export interface PillarsMaterials {
  readonly sandstoneFloor: THREE.MeshStandardMaterial;
  readonly sandstoneWallRelief: THREE.MeshStandardMaterial;
  readonly carvedSandstone: THREE.MeshStandardMaterial;
  readonly ceilingStone: THREE.MeshStandardMaterial;
  readonly gildedColumn: THREE.MeshStandardMaterial;
  readonly sunSealGold: THREE.MeshStandardMaterial;
  readonly patinatedBronze: THREE.MeshStandardMaterial;
  readonly burnishedMirrorRim: THREE.MeshStandardMaterial;
  readonly polishedMirrorBronze: THREE.MeshStandardMaterial;
  readonly sealHitGlow: THREE.MeshBasicMaterial;
  readonly forgedIron: THREE.MeshStandardMaterial;
  readonly darkOilBed: THREE.MeshStandardMaterial;
  readonly sandDrift: THREE.MeshStandardMaterial;
  readonly cobweb: THREE.MeshStandardMaterial;
  readonly flameCore: THREE.ShaderMaterial;
  readonly flameOuter: THREE.ShaderMaterial;
  readonly sunShaft: THREE.ShaderMaterial;
  readonly mirrorBeam: THREE.ShaderMaterial;
  readonly dustMote: THREE.MeshBasicMaterial;
  readonly dispose: () => void;
}

/** Procedural soft radial texture for polished mirror face and beam-hit seal halo. */
function makeRadialGlowTexture(
  size: number,
  innerRgb: readonly [number, number, number],
  outerRgb: readonly [number, number, number],
  power: number,
  alphaFade: boolean,
): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  const half = (size - 1) * 0.5;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x - half) / half;
      const dy = (y - half) / half;
      const d = Math.min(1, Math.hypot(dx, dy));
      const t = Math.pow(1 - d, power);
      const r = Math.round(outerRgb[0] + (innerRgb[0] - outerRgb[0]) * t);
      const g = Math.round(outerRgb[1] + (innerRgb[1] - outerRgb[1]) * t);
      const b = Math.round(outerRgb[2] + (innerRgb[2] - outerRgb[2]) * t);
      const a = alphaFade ? Math.round(255 * Math.pow(1 - d, power)) : 255;
      const idx = (y * size + x) * 4;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = a;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function createPillarsMaterials(atlas: PillarsTextureAtlas): PillarsMaterials {
  const sandstoneFloor = new THREE.MeshStandardMaterial({
    name: 'pillars_sandstone_floor',
    map: atlas.sandstoneFloor.map,
    roughnessMap: atlas.sandstoneFloor.roughnessMap,
    bumpMap: atlas.sandstoneFloor.bumpMap,
    bumpScale: 0.045,
    roughness: 0.88,
    metalness: 0.03,
  });

  const sandstoneWallRelief = new THREE.MeshStandardMaterial({
    name: 'pillars_sandstone_wall_relief',
    map: atlas.sandstoneWallRelief.map,
    roughnessMap: atlas.sandstoneWallRelief.roughnessMap,
    bumpMap: atlas.sandstoneWallRelief.bumpMap,
    bumpScale: 0.06,
    roughness: 0.9,
    metalness: 0.02,
  });

  const carvedSandstone = new THREE.MeshStandardMaterial({
    name: 'pillars_carved_sandstone',
    map: atlas.sandstoneFloor.map,
    roughnessMap: atlas.sandstoneFloor.roughnessMap,
    bumpMap: atlas.sandstoneFloor.bumpMap,
    bumpScale: 0.04,
    color: 0xa69072,
    roughness: 0.88,
    metalness: 0.03,
  });

  const ceilingStone = new THREE.MeshStandardMaterial({
    name: 'pillars_ceiling_stone',
    map: atlas.ceilingStone.map,
    roughnessMap: atlas.ceilingStone.roughnessMap,
    bumpMap: atlas.ceilingStone.bumpMap,
    bumpScale: 0.055,
    roughness: 0.92,
    metalness: 0.02,
  });

  const gildedColumn = new THREE.MeshStandardMaterial({
    name: 'pillars_gilded_column',
    map: atlas.gildedColumn.map,
    roughnessMap: atlas.gildedColumn.roughnessMap,
    bumpMap: atlas.gildedColumn.bumpMap,
    bumpScale: 0.05,
    roughness: 0.42,
    metalness: 0.72,
  });

  // Sun seal gold: sculpted hammered gold reflecting the room + torch, with restrained beam warmth (0 emissive in dark state)
  const sunSealGold = new THREE.MeshStandardMaterial({
    name: 'pillars_sun_seal_gold',
    map: atlas.hammeredGold.map,
    roughnessMap: atlas.hammeredGold.roughnessMap,
    bumpMap: atlas.hammeredGold.bumpMap,
    bumpScale: 0.045,
    color: 0xf4c450,
    roughness: 0.2,
    metalness: 0.94,
    envMapIntensity: 1.75,
    emissive: new THREE.Color(0xe8a428),
    emissiveIntensity: 0.0,
  });

  const patinatedBronze = new THREE.MeshStandardMaterial({
    name: 'pillars_patinated_bronze',
    map: atlas.patinatedBronze.map,
    roughnessMap: atlas.patinatedBronze.roughnessMap,
    bumpMap: atlas.patinatedBronze.bumpMap,
    bumpScale: 0.028,
    roughness: 0.42,
    metalness: 0.74,
  });

  // Burnished antique bronze oval mirror rim (physical metallic response under torch & room reflection; zero self-glow)
  const burnishedMirrorRim = new THREE.MeshStandardMaterial({
    name: 'pillars_burnished_mirror_rim',
    map: atlas.hammeredGold.map,
    roughnessMap: atlas.hammeredGold.roughnessMap,
    bumpMap: atlas.hammeredGold.bumpMap,
    bumpScale: 0.024,
    color: 0xb08b4f,
    roughness: 0.28,
    metalness: 0.86,
    envMapIntensity: 1.5,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0.0,
  });

  // Polished speculum bronze mirror face (genuine metallic bronze + live room envMap reflection, not a self-lit white lamp)
  const polishedMirrorBronze = new THREE.MeshStandardMaterial({
    name: 'pillars_polished_mirror_bronze',
    map: atlas.hammeredGold.map,
    roughnessMap: atlas.hammeredGold.roughnessMap,
    bumpMap: atlas.hammeredGold.bumpMap,
    bumpScale: 0.004,
    color: 0xe6be72,
    roughness: 0.08,
    metalness: 0.95,
    envMapIntensity: 2.35,
    emissive: new THREE.Color(0xffe0a0),
    emissiveIntensity: 0.0,
  });

  // Soft golden radial halo on the far solar seal when struck by the aligned sun beam (hidden in dark state)
  const sealGlowTex = makeRadialGlowTexture(64, [255, 244, 200], [244, 178, 62], 2.1, true);
  const sealHitGlow = new THREE.MeshBasicMaterial({
    name: 'pillars_seal_hit_glow',
    map: sealGlowTex,
    color: 0xffe49c,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
  });

  const forgedIron = new THREE.MeshStandardMaterial({
    name: 'pillars_forged_iron',
    color: 0x262422,
    roughness: 0.56,
    metalness: 0.84,
  });

  const darkOilBed = new THREE.MeshStandardMaterial({
    name: 'pillars_dark_oil_bed',
    color: 0x16110c,
    roughness: 0.18,
    metalness: 0.12,
  });

  const sandDrift = new THREE.MeshStandardMaterial({
    name: 'pillars_sand_drift',
    color: 0xc9a675,
    roughness: 0.94,
    metalness: 0.0,
  });

  const cobweb = new THREE.MeshStandardMaterial({
    name: 'pillars_cobweb',
    color: 0xcdc4b4,
    roughness: 0.95,
    metalness: 0.0,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // Soft fire plumes (no cone): a hot pale core inside a wider amber body, both drawn by the plume shader
  const flameCore = createPlumeMaterial({
    name: 'pillars_flame_core',
    core: 0xfff0c4,
    mid: 0xffb040,
    tip: 0xff6a12,
    opacity: 0.5,
    tongues: 2.2,
  });

  const flameOuter = createPlumeMaterial({
    name: 'pillars_flame_outer',
    core: 0xffa032,
    mid: 0xf2590c,
    tip: 0x8a1c02,
    opacity: 0.5,
    tongues: 3.0,
  });

  // Light in dusty air: fades to nothing at the rim, so no tube edge is drawn
  const sunShaft = createShaftMaterial({
    name: 'pillars_sun_shaft',
    color: 0xffe8c8,
    opacity: 0.17,
    rimPower: 2.6,
    fadeLowY: -3.4,
    fadeHighY: 5.2,
    lowLevel: 0.3,
  });

  const mirrorBeam = createShaftMaterial({
    name: 'pillars_mirror_beam',
    color: 0xf8df9c,
    opacity: 0.16,
    rimPower: 3.0,
    fadeLowY: -10,
    fadeHighY: -9,
    lowLevel: 1.0,
  });

  const dustMote = softenMoteMaterial(
    new THREE.MeshBasicMaterial({
      name: 'pillars_dust_mote',
      color: 0xf5d69e,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );

  const all: THREE.Material[] = [
    sandstoneFloor,
    sandstoneWallRelief,
    carvedSandstone,
    ceilingStone,
    gildedColumn,
    sunSealGold,
    patinatedBronze,
    burnishedMirrorRim,
    polishedMirrorBronze,
    sealHitGlow,
    forgedIron,
    darkOilBed,
    sandDrift,
    cobweb,
    flameCore,
    flameOuter,
    sunShaft,
    mirrorBeam,
    dustMote,
  ];

  return {
    sandstoneFloor,
    sandstoneWallRelief,
    carvedSandstone,
    ceilingStone,
    gildedColumn,
    sunSealGold,
    patinatedBronze,
    burnishedMirrorRim,
    polishedMirrorBronze,
    sealHitGlow,
    forgedIron,
    darkOilBed,
    sandDrift,
    cobweb,
    flameCore,
    flameOuter,
    sunShaft,
    mirrorBeam,
    dustMote,
    dispose: () => {
      sealGlowTex.dispose();
      for (const m of all) m.dispose();
    },
  };
}
