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
  readonly forgedIron: THREE.MeshStandardMaterial;
  readonly darkOilBed: THREE.MeshStandardMaterial;
  readonly sandDrift: THREE.MeshStandardMaterial;
  readonly cobweb: THREE.MeshStandardMaterial;
  readonly roofSkyOpening: THREE.MeshBasicMaterial;
  readonly daylightFloorPool: THREE.MeshBasicMaterial;
  readonly sealHitGlow: THREE.MeshBasicMaterial;
  readonly flameCore: THREE.ShaderMaterial;
  readonly flameOuter: THREE.ShaderMaterial;
  readonly sunShaft: THREE.ShaderMaterial;
  readonly mirrorBeam: THREE.ShaderMaterial;
  readonly dustMote: THREE.MeshBasicMaterial;
  readonly dispose: () => void;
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
    bumpScale: 0.048,
    color: 0xf2eadc,
    roughness: 0.90,
    metalness: 0.02,
  });

  const ceilingStone = new THREE.MeshStandardMaterial({
    name: 'pillars_ceiling_stone',
    map: atlas.ceilingStone.map,
    roughnessMap: atlas.ceilingStone.roughnessMap,
    bumpMap: atlas.ceilingStone.bumpMap,
    bumpScale: 0.055,
    color: 0xb69c78,
    roughness: 0.9,
    metalness: 0.02,
  });

  const gildedColumn = new THREE.MeshStandardMaterial({
    name: 'pillars_gilded_column',
    map: atlas.gildedColumn.map,
    roughnessMap: atlas.gildedColumn.roughnessMap,
    bumpMap: atlas.gildedColumn.bumpMap,
    bumpScale: 0.05,
    roughness: 0.36,
    metalness: 0.54,
  });

  // Sun seal gold: sculpted hammered antique gold with subtle beam-driven highlight (fog:false so far seal reads cleanly through hall haze like S04)
  const sunSealGold = new THREE.MeshStandardMaterial({
    name: 'pillars_sun_seal_gold',
    map: atlas.hammeredGold.map,
    roughnessMap: atlas.hammeredGold.roughnessMap,
    bumpMap: atlas.hammeredGold.bumpMap,
    bumpScale: 0.04,
    color: 0xe8b94e,
    roughness: 0.28,
    metalness: 0.74,
    emissive: new THREE.Color(0xb8761c),
    emissiveIntensity: 0.0,
    fog: false,
  });

  const patinatedBronze = new THREE.MeshStandardMaterial({
    name: 'pillars_patinated_bronze',
    map: atlas.patinatedBronze.map,
    roughnessMap: atlas.patinatedBronze.roughnessMap,
    bumpMap: atlas.patinatedBronze.bumpMap,
    bumpScale: 0.03,
    color: 0xdce8dc,
    roughness: 0.5,
    metalness: 0.22,
    emissive: new THREE.Color(0x1b2c21),
    emissiveIntensity: 0.24,
  });

  // Warm burnished bronze-gold oval mirror frame catching shaft & firelight (matching S04 rims)
  const burnishedMirrorRim = new THREE.MeshStandardMaterial({
    name: 'pillars_burnished_mirror_rim',
    map: atlas.hammeredGold.map,
    roughnessMap: atlas.hammeredGold.roughnessMap,
    color: 0xe6be72,
    roughness: 0.28,
    metalness: 0.36,
    emissive: new THREE.Color(0x4a3416),
    emissiveIntensity: 0.34,
  });

  // Soft radial specular sheen for reflective mirror glass/bronze faces
  const makeMirrorFaceTex = (): THREE.DataTexture => {
    const sz = 64;
    const data = new Uint8Array(sz * sz * 4);
    const cCore = new THREE.Color('#fff9e8');
    const cEdge = new THREE.Color('#c8a468');
    for (let y = 0; y < sz; y++) {
      for (let x = 0; x < sz; x++) {
        const dx = ((x + 0.5) / sz) * 2 - 1;
        const dy = ((y + 0.5) / sz) * 2 - 1;
        const r = Math.min(1, Math.hypot(dx, dy));
        const t = Math.pow(1 - r, 0.72);
        const col = cEdge.clone().lerp(cCore, t);
        const o = (y * sz + x) * 4;
        data[o] = Math.round(col.r * 255);
        data[o + 1] = Math.round(col.g * 255);
        data[o + 2] = Math.round(col.b * 255);
        data[o + 3] = 255;
      }
    }
    const tex = new THREE.DataTexture(data, sz, sz, THREE.RGBAFormat);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  };
  const mirrorFaceTex = makeMirrorFaceTex();

  const polishedMirrorBronze = new THREE.MeshStandardMaterial({
    name: 'pillars_polished_mirror_bronze',
    map: mirrorFaceTex,
    roughnessMap: atlas.hammeredGold.roughnessMap,
    color: 0xfff0cc,
    roughness: 0.14,
    metalness: 0.32,
    emissive: new THREE.Color(0xffe9b5),
    emissiveMap: mirrorFaceTex,
    emissiveIntensity: 0.0,
  });

  const forgedIron = new THREE.MeshStandardMaterial({
    name: 'pillars_forged_iron',
    color: 0x36322d,
    roughness: 0.54,
    metalness: 0.72,
  });

  const darkOilBed = new THREE.MeshStandardMaterial({
    name: 'pillars_dark_oil_bed',
    color: 0x16110c,
    roughness: 0.18,
    metalness: 0.12,
  });

  const sandDrift = new THREE.MeshStandardMaterial({
    name: 'pillars_sand_drift',
    color: 0xa4947a,
    roughness: 0.96,
    metalness: 0.0,
  });

  const cobweb = new THREE.MeshStandardMaterial({
    name: 'pillars_cobweb',
    color: 0xd6cebf,
    roughness: 0.95,
    metalness: 0.0,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    forceSinglePass: true,
    depthWrite: false,
  });

  // Sunlit desert sky opening visible straight up through the ragged roof hole (switches to night sky in escape)
  const roofSkyOpening = new THREE.MeshBasicMaterial({
    name: 'pillars_roof_sky_opening',
    color: 0xfff8e6,
    side: THREE.DoubleSide,
  });

  // Soft radial daylight pool on the flagstones under the roof hole sun shaft
  const makeRadialGlowTex = (inner: string, mid: string): THREE.DataTexture => {
    const sz = 64;
    const data = new Uint8Array(sz * sz * 4);
    const cIn = new THREE.Color(inner);
    const cMid = new THREE.Color(mid);
    for (let y = 0; y < sz; y++) {
      for (let x = 0; x < sz; x++) {
        const dx = (x + 0.5) / sz * 2 - 1;
        const dy = (y + 0.5) / sz * 2 - 1;
        const r = Math.min(1, Math.hypot(dx, dy));
        const a = Math.pow(1 - r, 2.2);
        const col = cMid.clone().lerp(cIn, Math.pow(1 - r, 1.5));
        const o = (y * sz + x) * 4;
        data[o] = Math.round(col.r * 255);
        data[o + 1] = Math.round(col.g * 255);
        data[o + 2] = Math.round(col.b * 255);
        data[o + 3] = Math.round(a * 255);
      }
    }
    const tex = new THREE.DataTexture(data, sz, sz, THREE.RGBAFormat);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  };
  const floorPoolTex = makeRadialGlowTex('#fff6dc', '#e8c488');
  const sealGlowTex = makeRadialGlowTex('#fff4cf', '#ffbd48');

  const daylightFloorPool = new THREE.MeshBasicMaterial({
    name: 'pillars_daylight_floor_pool',
    map: floorPoolTex,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
  });

  const sealHitGlow = new THREE.MeshBasicMaterial({
    name: 'pillars_seal_hit_glow',
    map: sealGlowTex,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
    fog: false,
  });

  // Soft fire plumes (no cone): luminous pale-gold cores with compact amber tips & dark pauses (less unbroken orange)
  const flameCore = createPlumeMaterial({
    name: 'pillars_flame_core',
    core: 0xfffef2,
    mid: 0xffe08a,
    tip: 0xd97d22,
    opacity: 0.72,
    tongues: 3.4,
  });

  const flameOuter = createPlumeMaterial({
    name: 'pillars_flame_outer',
    core: 0xffd874,
    mid: 0xc86416,
    tip: 0x3e1504,
    opacity: 0.22,
    tongues: 4.2,
  });

  // Light in dusty air: fades to nothing at the rim, so no tube edge is drawn
  const sunShaft = createShaftMaterial({
    name: 'pillars_sun_shaft',
    color: 0xfff0d4,
    opacity: 0.25,
    rimPower: 2.1,
    fadeLowY: -3.45,
    fadeHighY: 5.35,
    lowLevel: 0.38,
  });

  const mirrorBeam = createShaftMaterial({
    name: 'pillars_mirror_beam',
    color: 0xffefc8,
    opacity: 0.21,
    rimPower: 2.3,
    fadeLowY: -10,
    fadeHighY: -9,
    lowLevel: 1.0,
  });

  const dustMote = softenMoteMaterial(
    new THREE.MeshBasicMaterial({
      name: 'pillars_dust_mote',
      color: 0xf7dca6,
      transparent: true,
      opacity: 0.36,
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
    forgedIron,
    darkOilBed,
    sandDrift,
    cobweb,
    roofSkyOpening,
    daylightFloorPool,
    sealHitGlow,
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
    forgedIron,
    darkOilBed,
    sandDrift,
    cobweb,
    roofSkyOpening,
    daylightFloorPool,
    sealHitGlow,
    flameCore,
    flameOuter,
    sunShaft,
    mirrorBeam,
    dustMote,
    dispose: () => {
      floorPoolTex.dispose();
      sealGlowTex.dispose();
      mirrorFaceTex.dispose();
      for (const m of all) m.dispose();
    },
  };
}
