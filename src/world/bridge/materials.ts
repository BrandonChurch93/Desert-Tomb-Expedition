// Shared PBR material palette for Area 5 (The blade bridge), derived from config/look.json and kit/04-LOOK.md.
// All textures come from createBridgeTextureAtlas (procedural, deterministic, zero external URLs).

import * as THREE from 'three';
import { threadCobwebMaterial } from '../shared/softWebs';
import { softenMoteMaterial } from '../shared/softMotes';
import { createPlumeMaterial } from '../shared/softFlames';
import type { BridgeTextureAtlas } from './textures';

export interface BridgeMaterials {
  readonly chasmWall: THREE.MeshStandardMaterial;
  readonly chasmArch: THREE.MeshStandardMaterial;
  readonly ceilingStone: THREE.MeshStandardMaterial;
  readonly shaftVoid: THREE.MeshStandardMaterial;
  readonly ledgeStone: THREE.MeshStandardMaterial;
  readonly bridgeDeck: THREE.MeshStandardMaterial;
  readonly entryBrink: THREE.MeshStandardMaterial;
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
    map: atlas.deckPaving.map,
    roughnessMap: atlas.deckPaving.roughnessMap,
    bumpMap: atlas.deckPaving.bumpMap,
    bumpScale: 0.15,
    color: 0xd0c8ba,
    roughness: 0.86,
    metalness: 0.02,
    envMap,
    envMapIntensity: 0,
  });
  // Foreground entry brink slabs: same pale cracked limestone albedo/roughness without per-pixel bump/noise cost
  const entryBrink = new THREE.MeshStandardMaterial({
    name: 'bridge_entry_brink_mat',
    map: atlas.deckPaving.map,
    roughnessMap: atlas.deckPaving.roughnessMap,
    color: 0xd0c8ba,
    roughness: 0.86,
    metalness: 0.02,
    envMap,
    envMapIntensity: 0,
  });
  // World-space chipped broken-stone shoulder edges, dusty limestone grit & spalled chasm lip (zero extra draw calls)
  bridgeDeck.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vBridgeDeckWorldPos;')
      .replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\nvBridgeDeckWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vBridgeDeckWorldPos;
float bDeckHash(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 34.5);
  return fract(p.x * p.y);
}
float bDeckNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(bDeckHash(i), bDeckHash(i + vec2(1.0, 0.0)), f.x),
    mix(bDeckHash(i + vec2(0.0, 1.0)), bDeckHash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
  float bDeckAbsX = abs(vBridgeDeckWorldPos.x);
  float bDeckChipN = bDeckNoise(vBridgeDeckWorldPos.xz * 5.2) * 0.6 + bDeckNoise(vBridgeDeckWorldPos.xz * 14.5) * 0.4;
  float bDeckGrit = bDeckNoise(vBridgeDeckWorldPos.xz * 19.0 + vec2(4.1, 2.7));
  // Irregular chipped-edge spalling along outer bridge chasm edges (|x| in [0.52, 0.80])
  float bDeckEdgeBand = smoothstep(0.50, 0.78, bDeckAbsX + (bDeckChipN - 0.5) * 0.16);
  float bDeckSpall = smoothstep(0.54, 0.80, bDeckChipN) * bDeckEdgeBand;
  float bDeckDarkLip = smoothstep(0.66, 0.80, bDeckAbsX + (bDeckChipN - 0.5) * 0.11);
  // Subtle dusty pale limestone grit near chipped shoulders + dark broken-edge falloff into chasm
  vec3 bDeckDustCol = vec3(0.68, 0.62, 0.52);
  diffuseColor.rgb = mix(diffuseColor.rgb, bDeckDustCol, bDeckEdgeBand * bDeckGrit * 0.26);
  diffuseColor.rgb *= (1.0 - bDeckSpall * 0.40) * (1.0 - bDeckDarkLip * 0.46);`,
      );
  };
  bridgeDeck.customProgramCacheKey = () => 'bridge_deck_chipped_v1';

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

  // Distressed antique Egyptian gold leaf recipe: warm burnished gold with dusty wear & bronze tarnish (S06):
  const hammeredGold = new THREE.MeshStandardMaterial({
    name: 'bridge_hammered_gold',
    map: atlas.hammeredGold.map,
    roughnessMap: atlas.hammeredGold.roughnessMap,
    bumpMap: atlas.hammeredGold.bumpMap,
    bumpScale: 0.092,
    color: 0xc8a964,
    roughness: 0.44,
    metalness: 0.84,
    envMap,
    envMapIntensity: 0,
  });
  // World-space antique gold-leaf distressing, dusty wear & collar/plinth crevice tarnish (zero extra draw calls)
  hammeredGold.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vBridgeGoldWorldPos;')
      .replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\nvBridgeGoldWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vBridgeGoldWorldPos;
float bGoldHash(vec3 p) {
  p = fract(p * 0.3183099 + vec3(0.11, 0.17, 0.23));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float bGoldNoise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(bGoldHash(i + vec3(0,0,0)), bGoldHash(i + vec3(1,0,0)), f.x),
        mix(bGoldHash(i + vec3(0,1,0)), bGoldHash(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(bGoldHash(i + vec3(0,0,1)), bGoldHash(i + vec3(1,0,1)), f.x),
        mix(bGoldHash(i + vec3(0,1,1)), bGoldHash(i + vec3(1,1,1)), f.x), f.y),
    f.z
  );
}`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
  float bGoldMacro = bGoldNoise(vBridgeGoldWorldPos * 2.35);
  float bGoldFine = bGoldNoise(vBridgeGoldWorldPos * 7.2);
  float bGoldWear = smoothstep(0.44, 0.80, bGoldMacro * 0.58 + bGoldFine * 0.42);
  // Crevice tarnish near painted column collars (y ~ -0.45..0.55 and -2.9..-1.85) & dusty plinth base (y < -3.0)
  float bGoldUpperCollar = 1.0 - smoothstep(0.0, 0.55, abs(vBridgeGoldWorldPos.y - 0.15));
  float bGoldLowerCollar = 1.0 - smoothstep(0.0, 0.45, abs(vBridgeGoldWorldPos.y + 1.85));
  float bGoldBaseDust = 1.0 - smoothstep(-3.45, -2.85, vBridgeGoldWorldPos.y);
  float bGoldIsPillar = smoothstep(1.35, 1.75, abs(vBridgeGoldWorldPos.x));
  float bGoldCrevice = clamp((bGoldUpperCollar * 0.55 + bGoldLowerCollar * 0.45 + bGoldBaseDust * 0.65) * bGoldIsPillar, 0.0, 1.0);
  // Distressed antique bronze-ochre mottling + subtle tomb dust glaze
  vec3 bGoldDustCol = vec3(0.46, 0.36, 0.22);
  diffuseColor.rgb = mix(diffuseColor.rgb, bGoldDustCol, bGoldWear * 0.30 + bGoldBaseDust * 0.22 * bGoldIsPillar);
  diffuseColor.rgb *= (0.82 + 0.24 * bGoldMacro) * (1.0 - bGoldCrevice * 0.34);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
  float bGoldR = bGoldNoise(vBridgeGoldWorldPos * 2.1 + vec3(3.1, 1.7, 4.3));
  roughnessFactor = clamp(roughnessFactor + smoothstep(0.38, 0.78, bGoldR) * 0.34 + (1.0 - smoothstep(-3.45, -2.85, vBridgeGoldWorldPos.y)) * 0.22, 0.22, 0.96);`,
      );
  };
  hammeredGold.customProgramCacheKey = () => 'bridge_hammered_gold_v2';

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

  // Aged smoked antique bronze pendulum blades (deep dark bronze body, gleaming gold-bronze rays, honed steel bevel)
  const bladeBronze = new THREE.MeshStandardMaterial({
    name: 'bridge_blade_bronze',
    map: atlas.bladeBronze.map,
    roughnessMap: atlas.bladeBronze.roughnessMap,
    bumpMap: atlas.bladeBronze.bumpMap,
    bumpScale: 0.055,
    color: 0xa48c6a,
    roughness: 0.38,
    metalness: 0.89,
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
    color: 0x2e2924,
    roughness: 0.58,
    metalness: 0.78,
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

  // Crisp roaring multi-tongued fire plumes (no cone): incandescent white-gold core + vivid orange-amber tongues matching S06
  const flameCore = createPlumeMaterial({
    name: 'bridge_flame_core',
    core: 0xfffde8,
    mid: 0xffb830,
    tip: 0xff6208,
    opacity: 1.0,
    tongues: 3.2,
  });
  const flameOuter = createPlumeMaterial({
    name: 'bridge_flame_outer',
    core: 0xffa824,
    mid: 0xff5208,
    tip: 0xa41800,
    opacity: 0.94,
    tongues: 4.4,
  });

  const dustMote = softenMoteMaterial(
    new THREE.MeshBasicMaterial({
      name: 'bridge_dust_mote',
      color: 0xffd592,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    }),
  );

  // Threads only, fading out before the sheet's edge (shared/softWebs.ts): delicate dusty gossamer in foreground corners
  const cobweb = threadCobwebMaterial(
    new THREE.MeshBasicMaterial({
      name: 'bridge_cobweb',
      color: 0xa4927a,
      transparent: true,
      opacity: 0.15,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );

  const setFireEnvScale = (fireFactor01: number): void => {
    const f = fireFactor01 <= 0 ? 0 : fireFactor01;
    chasmWall.envMapIntensity = 0.04 * f;
    chasmArch.envMapIntensity = 0.04 * f;
    ceilingStone.envMapIntensity = 0.03 * f;
    ledgeStone.envMapIntensity = 0.08 * f;
    bridgeDeck.envMapIntensity = 0.28 * f;
    farWallStone.envMapIntensity = 0.05 * f;
    oilGutterStone.envMapIntensity = 0.04 * f;
    paintedPillar.envMapIntensity = 0.24 * f;
    hammeredGold.envMapIntensity = 0.82 * f;
    bladeBronze.envMapIntensity = 1.15 * f;
    fireBowlBronze.envMapIntensity = 1.25 * f;
    forgedIron.envMapIntensity = 0.42 * f;
    dustMote.opacity = 0.36 * Math.min(1, f);
    cobweb.opacity = 0.15 * Math.min(1, f);
  };

  const allMaterials: THREE.Material[] = [
    chasmWall,
    chasmArch,
    ceilingStone,
    shaftVoid,
    ledgeStone,
    bridgeDeck,
    entryBrink,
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
    chasmArch,
    ceilingStone,
    shaftVoid,
    ledgeStone,
    bridgeDeck,
    entryBrink,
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
