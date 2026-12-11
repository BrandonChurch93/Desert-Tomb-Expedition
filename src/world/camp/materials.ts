// Shared PBR material palette for Area 1 (The dig camp) matching kit/04-LOOK.md and config/look.json.
// All textures come from createCampTextureAtlas (procedural, deterministic, zero external URLs).

import * as THREE from 'three';
import type { CampTextureAtlas } from './textures';

export interface CampMaterials {
  readonly sandGround: THREE.MeshStandardMaterial;
  readonly groundShadow: THREE.MeshBasicMaterial;
  readonly sunsetSky: THREE.MeshBasicMaterial;
  readonly sunbeam: THREE.MeshBasicMaterial;
  readonly pebbleStone: THREE.MeshStandardMaterial;
  readonly cliffRock: THREE.MeshStandardMaterial;
  readonly tentCanvas: THREE.MeshStandardMaterial;
  readonly tentInterior: THREE.MeshStandardMaterial;
  readonly woodPole: THREE.MeshStandardMaterial;
  readonly ropeGuyLine: THREE.MeshStandardMaterial;
  readonly crateWood: THREE.MeshStandardMaterial;
  readonly tableWood: THREE.MeshStandardMaterial;
  readonly strawBed: THREE.MeshStandardMaterial;
  readonly parchmentMap: THREE.MeshStandardMaterial;
  readonly journalLeather: THREE.MeshStandardMaterial;
  readonly journalPages: THREE.MeshStandardMaterial;
  readonly mapStone: THREE.MeshStandardMaterial;
  readonly metalCan: THREE.MeshStandardMaterial;
  readonly ironTool: THREE.MeshStandardMaterial;
  readonly brassLamp: THREE.MeshStandardMaterial;
  readonly bronzeDisc: THREE.MeshStandardMaterial;
  readonly goldBoss: THREE.MeshStandardMaterial;
  readonly lampGlass: THREE.MeshStandardMaterial;
  readonly flameCore: THREE.MeshBasicMaterial;
  readonly flameOuter: THREE.MeshBasicMaterial;
  readonly desertHaze: THREE.MeshBasicMaterial;
  readonly dustMotes: THREE.MeshBasicMaterial;
  readonly dispose: () => void;
}

export function createCampMaterials(atlas: CampTextureAtlas): CampMaterials {
  const sandGround = new THREE.MeshStandardMaterial({
    name: 'camp_sand_ground',
    map: atlas.sandGround.map,
    normalMap: atlas.sandGround.normalMap ?? null,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.91,
    metalness: 0.0,
    vertexColors: true,
  });

  const groundShadow = new THREE.MeshBasicMaterial({
    name: 'camp_ground_shadow',
    map: atlas.groundShadowMap,
    transparent: true,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.DstColorFactor,
    blendDst: THREE.ZeroFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
    toneMapped: false,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  // Procedural golden sunset sky backdrop (DataTexture flipY=false: v=0 bottom, v=1 top)
  const skyW = 128;
  const skyH = 64;
  const skyRgba = new Uint8Array(skyW * skyH * 4);
  for (let y = 0; y < skyH; y++) {
    const v = y / (skyH - 1); // 0 = bottom (-8m), 1 = top (+44m); canyon gap sees v ~ 0.25..0.55
    for (let x = 0; x < skyW; x++) {
      const u = x / (skyW - 1);
      // Warm sunset peach-gold near horizon (v ~ 0.30) transitioning smoothly into rich dusty apricot-amber above
      const horizon = Math.exp(-Math.pow((v - 0.28) / 0.24, 2));
      const upperSky = Math.max(0, Math.min(1, (v - 0.35) / 0.55));
      // Sun glow centered toward the upper-right notch of the camp view (S01 radiant sunset bloom)
      const dx = (u - 0.60) * 1.85;
      const dy = (v - 0.34) * 1.55;
      const d = Math.hypot(dx, dy);
      const sunCore = Math.exp(-d * d * 12.0);
      const sunHalo = Math.exp(-d * 2.1) * 0.85;
      const r = Math.min(255, Math.round(190 - upperSky * 22 + horizon * 46 + sunHalo * 62 + sunCore * 80));
      const g = Math.min(255, Math.round(130 - upperSky * 24 + horizon * 50 + sunHalo * 68 + sunCore * 102));
      const b = Math.min(255, Math.round(86 - upperSky * 16 + horizon * 36 + sunHalo * 54 + sunCore * 118));
      const idx = (y * skyW + x) * 4;
      skyRgba[idx] = r;
      skyRgba[idx + 1] = g;
      skyRgba[idx + 2] = b;
      skyRgba[idx + 3] = 255;
    }
  }
  const skyTex = new THREE.DataTexture(skyRgba, skyW, skyH, THREE.RGBAFormat);
  skyTex.colorSpace = THREE.SRGBColorSpace;
  skyTex.magFilter = THREE.LinearFilter;
  skyTex.minFilter = THREE.LinearFilter;
  skyTex.generateMipmaps = false;
  skyTex.needsUpdate = true;

  const sunsetSky = new THREE.MeshBasicMaterial({
    name: 'camp_sunset_sky',
    map: skyTex,
    side: THREE.DoubleSide,
    depthWrite: false,
    fog: false,
  });

  // Combined sunset bloom (u in [0..0.48]) + feathered crepuscular shafts (u in [0.52..1.0]) in one compact texture (0 extra draw calls)
  const beamW = 128;
  const beamH = 64;
  const beamRgba = new Uint8Array(beamW * beamH * 4);
  for (let y = 0; y < beamH; y++) {
    const v = y / (beamH - 1); // 0 = far tip / bottom, 1 = sun origin / top
    const tipFade = Math.pow(v, 1.18);
    const topCap = v > 0.90 ? Math.max(0, (1 - v) / 0.10) : 1.0;
    const lenFade = tipFade * (0.35 + 0.65 * topCap);
    for (let x = 0; x < beamW; x++) {
      const u = x / (beamW - 1);
      const idx = (y * beamW + x) * 4;
      if (u < 0.48) {
        // Left half: radiant circular upper-right sunset bloom / solar flare (S01)
        const bx = (u / 0.48) * 2 - 1;
        const by = v * 2 - 1;
        const r = Math.hypot(bx, by);
        const edgeFade = Math.max(0, 1 - r * r);
        const core = Math.exp(-r * r * 11.0);
        const corona = Math.exp(-r * 2.6) * 0.78;
        const a = Math.min(1, (core * 1.15 + corona) * edgeFade);
        // Hot creamy-white solar core transitioning into warm sunlit apricot-gold corona
        beamRgba[idx] = 255;
        beamRgba[idx + 1] = Math.round(Math.min(255, 210 + core * 45));
        beamRgba[idx + 2] = Math.round(Math.min(255, 134 + core * 112));
        beamRgba[idx + 3] = Math.round(a * 255);
      } else if (u > 0.52) {
        // Right half: sweeping diagonal golden-hour crepuscular shafts (S01)
        const nx = ((u - 0.52) / 0.48) * 2 - 1;
        const envelope = Math.exp(-nx * nx * 2.8) * Math.max(0, 1 - nx * nx);
        // Soft internal ray striations so shafts read as distinct volumetric sunbeams, never flat fog or hard stripes
        const rayMod =
          0.70 +
          0.20 * Math.cos(nx * Math.PI * 2.4) +
          0.10 * Math.sin(nx * Math.PI * 4.8 + 0.6);
        const a = envelope * rayMod * lenFade;
        // Creamy sunlit gold near origin, warm amber-gold sweeping down across table & sand
        beamRgba[idx] = 255;
        beamRgba[idx + 1] = Math.round(206 + v * 38);
        beamRgba[idx + 2] = Math.round(128 + v * 68);
        beamRgba[idx + 3] = Math.round(Math.min(1, a) * 255);
      } else {
        // Guard gutter between bloom and shaft halves
        beamRgba[idx] = 255;
        beamRgba[idx + 1] = 220;
        beamRgba[idx + 2] = 150;
        beamRgba[idx + 3] = 0;
      }
    }
  }
  const beamTex = new THREE.DataTexture(beamRgba, beamW, beamH, THREE.RGBAFormat);
  beamTex.colorSpace = THREE.SRGBColorSpace;
  beamTex.magFilter = THREE.LinearFilter;
  beamTex.minFilter = THREE.LinearFilter;
  beamTex.generateMipmaps = false;
  beamTex.needsUpdate = true;

  const sunbeam = new THREE.MeshBasicMaterial({
    name: 'camp_sunset_sunbeam',
    map: beamTex,
    transparent: true,
    opacity: 0.40,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
  });

  const pebbleStone = new THREE.MeshStandardMaterial({
    name: 'camp_pebble_stone',
    color: 0xffffff,
    roughness: 0.93,
    metalness: 0.02,
    vertexColors: true,
  });

  const cliffRock = new THREE.MeshStandardMaterial({
    name: 'camp_cliff_sandstone',
    map: atlas.cliffSandstone.map,
    normalMap: atlas.cliffSandstone.normalMap ?? null,
    normalScale: new THREE.Vector2(0.72, 0.72),
    roughness: 0.92,
    metalness: 0.02,
    vertexColors: true,
  });
  cliffRock.customProgramCacheKey = () => 'camp_cliff_sandstone_rear_strata_v2';
  cliffRock.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vCampWorldPos;
varying vec3 vCampWorldNormal;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vec4 campWp = modelMatrix * vec4(transformed, 1.0);
vCampWorldPos = campWp.xyz;
vCampWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vCampWorldPos;
varying vec3 vCampWorldNormal;

float campHash31(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

float campNoise3(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float n000 = campHash31(i + vec3(0.0, 0.0, 0.0));
  float n100 = campHash31(i + vec3(1.0, 0.0, 0.0));
  float n010 = campHash31(i + vec3(0.0, 1.0, 0.0));
  float n110 = campHash31(i + vec3(1.0, 1.0, 0.0));
  float n001 = campHash31(i + vec3(0.0, 0.0, 1.0));
  float n101 = campHash31(i + vec3(1.0, 0.0, 1.0));
  float n011 = campHash31(i + vec3(0.0, 1.0, 1.0));
  float n111 = campHash31(i + vec3(1.0, 1.0, 1.0));
  float nx00 = mix(n000, n100, f.x);
  float nx10 = mix(n010, n110, f.x);
  float nx01 = mix(n001, n101, f.x);
  float nx11 = mix(n011, n111, f.x);
  float nxy0 = mix(nx00, nx10, f.y);
  float nxy1 = mix(nx01, nx11, f.y);
  return mix(nxy0, nxy1, f.z);
}`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
float rearMask =
  smoothstep(32.5, 27.0, vCampWorldPos.z) *
  smoothstep(-5.5, -1.5, vCampWorldPos.x) *
  smoothstep(8.5, 4.5, vCampWorldPos.x) *
  smoothstep(-0.05, -0.50, vCampWorldNormal.z);
if (rearMask > 0.001) {
  vec3 wp = vCampWorldPos;
  // Multi-scale anisotropic world-space sedimentary sandstone bedding (matches Front warm-brown canyon walls, zero grid lines)
  float macroWarp = (campNoise3(wp * vec3(0.16, 0.12, 0.16)) - 0.5) * 1.4
                  + (campNoise3(wp * vec3(0.42, 0.30, 0.42)) - 0.5) * 0.42;
  float yBed = wp.y + macroWarp + wp.x * 0.06;

  // Anisotropic stretched horizontal rock layers (broad strata + mid ledges + fine sedimentary laminae)
  float broadLayer = campNoise3(vec3(wp.x * 0.14, yBed * 1.15, wp.z * 0.14));
  float midLayer = campNoise3(vec3(wp.x * 0.34, yBed * 3.4, wp.z * 0.34));
  float fineLam = campNoise3(vec3(wp.x * 0.85, yBed * 9.5, wp.z * 0.85));
  float strataMix = clamp(broadLayer * 0.48 + midLayer * 0.34 + fineLam * 0.18, 0.0, 1.0);

  // Rich warm-brown desert sandstone palette (linear RGB, matched to Front canyon-mouth sandstone)
  vec3 strataDark = vec3(0.26, 0.17, 0.12);
  vec3 strataMid  = vec3(0.46, 0.33, 0.24);
  vec3 strataWarm = vec3(0.64, 0.49, 0.37);
  vec3 rockCol = strataMix < 0.5
    ? mix(strataDark, strataMid, strataMix * 2.0)
    : mix(strataMid, strataWarm, (strataMix - 0.5) * 2.0);

  // Organic discontinuous bedding recesses & rocky weathering pockets (no thin uniform grid lines)
  float ledgeMask = smoothstep(0.32, 0.12, midLayer) * smoothstep(0.28, 0.68, broadLayer);
  float pocketNoise = campNoise3(vec3(wp.x * 1.4, yBed * 4.8, wp.z * 1.4));
  float microGrit = (campNoise3(wp * 5.5) - 0.5) * 0.18 + (campNoise3(wp * 13.0) - 0.5) * 0.10;
  float creviceShade = 1.0 - ledgeMask * 0.44 - smoothstep(0.28, 0.08, pocketNoise) * 0.28;
  float baseOcclusion = smoothstep(-1.4, 2.6, wp.y);

  rockCol *= (0.72 + 0.28 * baseOcclusion) * creviceShade * (1.0 + microGrit);
  diffuseColor.rgb = mix(diffuseColor.rgb, rockCol, rearMask);
}`,
      );
  };

  const tentCanvas = new THREE.MeshStandardMaterial({
    name: 'camp_tent_canvas',
    map: atlas.tentCanvas.map,
    normalMap: atlas.tentCanvas.normalMap ?? null,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughnessMap: atlas.tentCanvas.roughnessMap,
    roughness: 0.90,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const tentInterior = new THREE.MeshStandardMaterial({
    name: 'camp_tent_interior',
    color: 0x1c140d,
    roughness: 0.96,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const woodPole = new THREE.MeshStandardMaterial({
    name: 'camp_wood_pole',
    map: atlas.weatheredWood.map,
    roughnessMap: atlas.weatheredWood.roughnessMap,
    color: 0x8f7556,
    roughness: 0.84,
    metalness: 0.02,
  });

  const ropeGuyLine = new THREE.MeshStandardMaterial({
    name: 'camp_rope_guy_line',
    color: 0xc2a376,
    roughness: 0.94,
    metalness: 0.0,
    vertexColors: true,
  });

  const crateWood = new THREE.MeshStandardMaterial({
    name: 'camp_crate_wood',
    map: atlas.weatheredWood.map,
    normalMap: atlas.weatheredWood.normalMap ?? null,
    normalScale: new THREE.Vector2(1.35, 1.35),
    roughnessMap: atlas.weatheredWood.roughnessMap,
    roughness: 0.88,
    metalness: 0.02,
    vertexColors: true,
  });

  const tableWood = new THREE.MeshStandardMaterial({
    name: 'camp_table_wood',
    map: atlas.weatheredWood.map,
    normalMap: atlas.weatheredWood.normalMap ?? null,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: atlas.weatheredWood.roughnessMap,
    color: 0xd8c6aa,
    roughness: 0.84,
    metalness: 0.02,
    vertexColors: true,
  });

  const strawBed = new THREE.MeshStandardMaterial({
    name: 'camp_straw_bed',
    map: atlas.strawBed.map,
    normalMap: atlas.strawBed.normalMap ?? null,
    normalScale: new THREE.Vector2(1.05, 1.05),
    roughnessMap: atlas.strawBed.roughnessMap,
    roughness: 0.9,
    metalness: 0.0,
    vertexColors: true,
  });

  const parchmentMap = new THREE.MeshStandardMaterial({
    name: 'camp_parchment_map',
    map: atlas.parchmentMap.map,
    roughnessMap: atlas.parchmentMap.roughnessMap,
    bumpMap: atlas.parchmentMap.bumpMap,
    bumpScale: 0.016,
    roughness: 0.89,
    metalness: 0.0,
    side: THREE.DoubleSide,
    vertexColors: true,
  });

  const journalLeather = new THREE.MeshStandardMaterial({
    name: 'camp_journal_leather',
    color: 0x4e311e,
    roughness: 0.72,
    metalness: 0.04,
  });

  const journalPages = new THREE.MeshStandardMaterial({
    name: 'camp_journal_pages',
    color: 0xe6d7b4,
    roughness: 0.9,
    metalness: 0.0,
  });

  const mapStone = new THREE.MeshStandardMaterial({
    name: 'camp_map_stone',
    color: 0x7b756c,
    roughness: 0.85,
    metalness: 0.02,
  });

  const metalCan = new THREE.MeshStandardMaterial({
    name: 'camp_metal_can',
    color: 0x989a94,
    roughness: 0.66,
    metalness: 0.34,
    vertexColors: true,
  });

  const ironTool = new THREE.MeshStandardMaterial({
    name: 'camp_iron_tool',
    color: 0x5c5854,
    roughness: 0.48,
    metalness: 0.35,
    vertexColors: true,
  });

  const brassLamp = new THREE.MeshStandardMaterial({
    name: 'camp_brass_lamp',
    color: 0xd9ac56,
    roughness: 0.32,
    metalness: 0.42,
  });

  const bronzeDisc = new THREE.MeshStandardMaterial({
    name: 'camp_bronze_disc',
    color: 0x62826c,
    roughness: 0.4,
    metalness: 0.38,
  });

  const goldBoss = new THREE.MeshStandardMaterial({
    name: 'camp_gold_boss',
    color: 0xf5c85a,
    roughness: 0.28,
    metalness: 0.48,
  });

  const lampGlass = new THREE.MeshStandardMaterial({
    name: 'camp_lamp_glass',
    color: 0xd89038,
    emissive: 0xc45e0a,
    emissiveIntensity: 0.58,
    roughness: 0.08,
    metalness: 0.14,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
    side: THREE.FrontSide,
  });

  const flameCore = new THREE.MeshBasicMaterial({
    name: 'camp_flame_core',
    color: 0xfffef2,
  });

  const flameOuter = new THREE.MeshBasicMaterial({
    name: 'camp_flame_outer',
    color: 0xff9a28,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  // Wide, wind-streaked golden desert sand-drift veil texture (fades smoothly to zero at all edges — never a round smoke puff)
  const hazeW = 64;
  const hazeH = 32;
  const hazeRgba = new Uint8Array(hazeW * hazeH * 4);
  for (let y = 0; y < hazeH; y++) {
    const v = y / (hazeH - 1); // 0 = bottom (dune crest), 1 = top (sky)
    const ny = v * 2 - 1;
    // Soft bottom-weighted mist profile that peaks gently near lower-mid height and vanishes cleanly at top & bottom
    const edgeV = Math.pow(Math.max(0, 1 - ny * ny), 1.75) * (1.18 - 0.58 * v);
    for (let x = 0; x < hazeW; x++) {
      const u = x / (hazeW - 1);
      const nx = u * 2 - 1;
      const edgeU = Math.pow(Math.max(0, 1 - nx * nx), 1.85);
      // Gentle wind-blown horizontal dust wisps
      const streak =
        0.74 +
        0.16 * Math.sin(v * Math.PI * 5.0 + u * Math.PI * 2.0) +
        0.10 * Math.sin(v * Math.PI * 9.0 - u * Math.PI * 3.0);
      const alpha = Math.min(1, Math.max(0, edgeU * edgeV * streak));
      const idx = (y * hazeW + x) * 4;
      hazeRgba[idx] = 248;
      hazeRgba[idx + 1] = 204;
      hazeRgba[idx + 2] = 138;
      hazeRgba[idx + 3] = Math.round(alpha * 255);
    }
  }
  const hazeTex = new THREE.DataTexture(hazeRgba, hazeW, hazeH, THREE.RGBAFormat);
  hazeTex.colorSpace = THREE.SRGBColorSpace;
  hazeTex.magFilter = THREE.LinearFilter;
  hazeTex.minFilter = THREE.LinearFilter;
  hazeTex.generateMipmaps = false;
  hazeTex.needsUpdate = true;

  const desertHaze = new THREE.MeshBasicMaterial({
    name: 'camp_desert_haze',
    map: hazeTex,
    transparent: true,
    opacity: 0.13,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const dustMotes = new THREE.MeshBasicMaterial({
    name: 'camp_dust_motes',
    color: 0xf6dca8,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });

  const all: THREE.Material[] = [
    sandGround,
    groundShadow,
    sunsetSky,
    sunbeam,
    pebbleStone,
    cliffRock,
    tentCanvas,
    tentInterior,
    woodPole,
    ropeGuyLine,
    crateWood,
    tableWood,
    strawBed,
    parchmentMap,
    journalLeather,
    journalPages,
    mapStone,
    metalCan,
    ironTool,
    brassLamp,
    bronzeDisc,
    goldBoss,
    lampGlass,
    flameCore,
    flameOuter,
    desertHaze,
    dustMotes,
  ];

  return {
    sandGround,
    groundShadow,
    sunsetSky,
    sunbeam,
    pebbleStone,
    cliffRock,
    tentCanvas,
    tentInterior,
    woodPole,
    ropeGuyLine,
    crateWood,
    tableWood,
    strawBed,
    parchmentMap,
    journalLeather,
    journalPages,
    mapStone,
    metalCan,
    ironTool,
    brassLamp,
    bronzeDisc,
    goldBoss,
    lampGlass,
    flameCore,
    flameOuter,
    desertHaze,
    dustMotes,
    dispose: () => {
      hazeTex.dispose();
      skyTex.dispose();
      beamTex.dispose();
      for (const m of all) m.dispose();
    },
  };
}
