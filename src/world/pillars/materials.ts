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

  // Sun seal gold: sculpted hammered antique gold with beam-driven highlight (fog:false so far seal reads cleanly through hall haze like S04)
  const sunSealGold = new THREE.MeshStandardMaterial({
    name: 'pillars_sun_seal_gold',
    map: atlas.hammeredGold.map,
    roughnessMap: atlas.hammeredGold.roughnessMap,
    bumpMap: atlas.hammeredGold.bumpMap,
    bumpScale: 0.045,
    color: 0xf2c558,
    roughness: 0.24,
    metalness: 0.76,
    emissive: new THREE.Color(0xdc9828),
    emissiveIntensity: 0.0,
    fog: false,
  });

  // Aged verdigris-patinated bronze stands & pedestals (matching S04's green-patina mirror bases)
  const patinatedBronze = new THREE.MeshStandardMaterial({
    name: 'pillars_patinated_bronze',
    map: atlas.patinatedBronze.map,
    roughnessMap: atlas.patinatedBronze.roughnessMap,
    bumpMap: atlas.patinatedBronze.bumpMap,
    bumpScale: 0.032,
    color: 0xacc4ae,
    roughness: 0.48,
    metalness: 0.30,
    emissive: new THREE.Color(0x162a1f),
    emissiveIntensity: 0.22,
  });

  // Refined pale antique bronze-gold oval mirror frame catching shaft & firelight (matching S04 rims)
  const burnishedMirrorRim = new THREE.MeshStandardMaterial({
    name: 'pillars_burnished_mirror_rim',
    map: atlas.hammeredGold.map,
    roughnessMap: atlas.hammeredGold.roughnessMap,
    color: 0xf2e2be,
    roughness: 0.28,
    metalness: 0.34,
    emissive: new THREE.Color(0x524022),
    emissiveIntensity: 0.0,
  });

  // Broad luminous radial sheen for sun-struck reflective mirror faces (incandescent cream-white center -> warm gold rim)
  const makeMirrorFaceTex = (): THREE.DataTexture => {
    const sz = 64;
    const data = new Uint8Array(sz * sz * 4);
    const cCore = new THREE.Color('#ffffff');
    const cEdge = new THREE.Color('#e2c68e');
    for (let y = 0; y < sz; y++) {
      for (let x = 0; x < sz; x++) {
        const dx = ((x + 0.5) / sz) * 2 - 1;
        const dy = ((y + 0.5) / sz) * 2 - 1;
        const r = Math.min(1, Math.hypot(dx, dy));
        const t = Math.pow(1 - r, 0.42);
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
    color: 0xfff8e6,
    roughness: 0.10,
    metalness: 0.22,
    emissive: new THREE.Color(0xfff6dc),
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
    roughness: 0.22,
    metalness: 0.12,
    emissive: new THREE.Color(0x8c2a04),
    emissiveIntensity: 0.0,
  });

  const sandDrift = new THREE.MeshStandardMaterial({
    name: 'pillars_sand_drift',
    color: 0xaa926e,
    roughness: 0.97,
    metalness: 0.0,
  });

  // Delicate radial-strand gossamer cobweb texture for lower column plinths, curb corners & mirror bases
  const makeCobwebTex = (): THREE.DataTexture => {
    const sz = 64;
    const data = new Uint8Array(sz * sz * 4);
    for (let y = 0; y < sz; y++) {
      for (let x = 0; x < sz; x++) {
        const u = (x + 0.5) / sz;
        const v = (y + 0.5) / sz;
        // Anchor web in bottom-left corner (0, 0) fanning out into the bay corner
        const r = Math.hypot(u, v);
        const angle = Math.atan2(v, u);
        const spokes = Math.pow(Math.max(0, Math.cos(angle * 12)), 14);
        const rings = Math.pow(Math.max(0, Math.sin(r * Math.PI * 9)), 12);
        const veil = Math.max(0, 1 - r * 1.12) * 0.24;
        const edgeFade = Math.max(0, 1 - Math.pow(r / 0.98, 2.2)) * Math.min(1, u * 6) * Math.min(1, v * 6);
        const alpha = Math.min(1, (veil + (spokes * 0.62 + rings * 0.52) * 0.78) * edgeFade);
        const o = (y * sz + x) * 4;
        data[o] = 228;
        data[o + 1] = 219;
        data[o + 2] = 202;
        data[o + 3] = Math.round(alpha * 255);
      }
    }
    const tex = new THREE.DataTexture(data, sz, sz, THREE.RGBAFormat);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  };
  const cobwebTex = makeCobwebTex();

  const cobweb = new THREE.MeshStandardMaterial({
    name: 'pillars_cobweb',
    map: cobwebTex,
    color: 0xe6dcc8,
    roughness: 0.94,
    metalness: 0.0,
    transparent: true,
    opacity: 0.58,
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
  const floorPoolTex = makeRadialGlowTex('#fffcf2', '#f0cf96');
  const sealGlowTex = makeRadialGlowTex('#fff8de', '#ffc454');

  const daylightFloorPool = new THREE.MeshBasicMaterial({
    name: 'pillars_daylight_floor_pool',
    map: floorPoolTex,
    transparent: true,
    opacity: 0.94,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
  });

  const sealHitGlow = new THREE.MeshBasicMaterial({
    name: 'pillars_seal_hit_glow',
    map: sealGlowTex,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
    fog: false,
  });

  // Roaring warm trough fire masses: bright incandescent golden cores + rich amber-orange licking tongues
  const flameCore = createPlumeMaterial({
    name: 'pillars_flame_core',
    core: 0xfff8dc,
    mid: 0xffd060,
    tip: 0xe66e14,
    opacity: 0.90,
    tongues: 3.6,
  });

  const flameOuter = createPlumeMaterial({
    name: 'pillars_flame_outer',
    core: 0xffc852,
    mid: 0xe4620e,
    tip: 0x7c2404,
    opacity: 0.68,
    tongues: 4.4,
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
      cobwebTex.dispose();
      for (const m of all) m.dispose();
    },
  };
}
