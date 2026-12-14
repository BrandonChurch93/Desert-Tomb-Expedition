// Shared PBR material palette for Area 1 (The dig camp) matching kit/04-LOOK.md and config/look.json.
// All textures come from createCampTextureAtlas (procedural, deterministic, zero external URLs).

import * as THREE from 'three';
import type { CampTextureAtlas } from './textures';

export interface CampMaterials {
  readonly groundShadow: THREE.MeshBasicMaterial;
  readonly sunsetSky: THREE.MeshBasicMaterial;
  readonly sunbeam: THREE.MeshBasicMaterial;
  readonly pebbleStone: THREE.MeshStandardMaterial;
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
  readonly ironTool: THREE.MeshStandardMaterial;
  readonly brassLamp: THREE.MeshStandardMaterial;
  readonly lampGlass: THREE.MeshStandardMaterial;
  readonly flameCore: THREE.MeshBasicMaterial;
  readonly flameOuter: THREE.MeshBasicMaterial;
  readonly desertHaze: THREE.MeshBasicMaterial;
  readonly dustMotes: THREE.MeshBasicMaterial;
  readonly dispose: () => void;
}

export function createCampMaterials(atlas: CampTextureAtlas): CampMaterials {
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

  // Procedural golden-dusk sky backdrop with thin high cirrus cloud wisps (DataTexture flipY=false: v=0 bottom, v=1 top)
  const skyW = 256;
  const skyH = 128;
  const skyRgba = new Uint8Array(skyW * skyH * 4);
  const hash2 = (ix: number, iy: number): number => {
    const h = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
    return h - Math.floor(h);
  };
  const vnoise2 = (x: number, y: number): number => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = hash2(ix, iy);
    const b = hash2(ix + 1, iy);
    const c = hash2(ix, iy + 1);
    const d = hash2(ix + 1, iy + 1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  };
  const fbmSky = (x: number, y: number): number =>
    vnoise2(x, y) * 0.54 + vnoise2(x * 2.07 + 13.4, y * 2.03 + 7.1) * 0.30 + vnoise2(x * 4.31 + 5.2, y * 4.19 + 19.8) * 0.16;

  for (let y = 0; y < skyH; y++) {
    const v = y / (skyH - 1); // 0 = bottom (-8m), 1 = top (+44m); canyon gap & cliff crest see v ~ 0.25..0.68
    for (let x = 0; x < skyW; x++) {
      const u = x / (skyW - 1);
      // Natural 4-stop desert dusk gradient (no magenta cast):
      // horizon apricot-gold -> low peach-coral -> mid dusty rose-taupe -> upper twilight slate-blue
      const smoothstep = (e0: number, e1: number, t: number): number => {
        const c = Math.max(0, Math.min(1, (t - e0) / (e1 - e0)));
        return c * c * (3 - 2 * c);
      };
      const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

      const tLow = smoothstep(0.24, 0.38, v);
      const tMid = smoothstep(0.36, 0.52, v);
      const tHigh = smoothstep(0.50, 0.74, v);

      let r = lerp(240, 218, tLow);
      let g = lerp(182, 156, tLow);
      let b = lerp(128, 128, tLow);

      r = lerp(r, 156, tMid);
      g = lerp(g, 132, tMid);
      b = lerp(b, 148, tMid);

      r = lerp(r, 108, tHigh);
      g = lerp(g, 114, tHigh);
      b = lerp(b, 148, tHigh);

      // Warm golden sunset bloom centered low in the upper-right notch (keeps upper sky gradient & wisps unclipped)
      const dx = (u - 0.61) * 1.95;
      const dy = (v - 0.29) * 2.15;
      const d = Math.hypot(dx, dy);
      const sunCore = Math.exp(-d * d * 15.0);
      const sunHalo = Math.exp(-d * 2.65) * 0.64;
      r += sunHalo * 52 + sunCore * 70;
      g += sunHalo * 44 + sunCore * 82;
      b += sunHalo * 22 + sunCore * 76;

      // Thin high-altitude cirrus cloud wisps sweeping above the cliff crest & canyon gap (v ~ 0.33..0.86)
      const cloudBand = smoothstep(0.30, 0.36, v) * (1 - smoothstep(0.82, 0.94, v));
      if (cloudBand > 0.001) {
        // Gently tilted wind-sheared cirrus coordinates stretched ~7:1 horizontally
        const tiltV = v + (u - 0.55) * 0.095;
        const warp = (vnoise2(u * 4.5 + 2.1, v * 10.0 + 1.3) - 0.5) * 0.030;
        const tv = tiltV + warp;

        // Four delicate high cirrus ribbons at staggered elevations above the cliff crest & canyon gap
        const band1 = Math.exp(-Math.pow((tv - 0.395) / 0.018, 2));
        const band2 = Math.exp(-Math.pow((tv - 0.465) / 0.021, 2));
        const band3 = Math.exp(-Math.pow((tv - 0.555) / 0.024, 2));
        const band4 = Math.exp(-Math.pow((tv - 0.675) / 0.028, 2));
        const band5 = Math.exp(-Math.pow((tv - 0.775) / 0.026, 2));
        const ribbon = Math.min(1, band1 * 0.92 + band2 * 1.0 + band3 * 0.90 + band4 * 0.95 + band5 * 0.85);

        // Organic wispy breakup + fine wind-streaked filaments along each ribbon
        const fbmA = fbmSky(u * 6.8 + tv * 3.2, tv * 34.0 + 4.1);
        const fbmB = fbmSky(u * 13.5 - tv * 2.4 + 9.2, tv * 56.0 + 1.7);
        const breakup = smoothstep(0.32, 0.64, fbmA * 0.68 + fbmB * 0.32);
        const filament = smoothstep(0.42, 0.76, 1.0 - Math.abs(fbmB - 0.52) * 3.8);
        const wispDensity = cloudBand * ribbon * (breakup * 0.82 + breakup * filament * 0.40) * (1 - sunCore * 0.85);

        if (wispDensity > 0.004) {
          // Sunlit golden-peach undersides & warm apricot-rose wisps contrasting softly against dusk slate-blue
          const sunLit = Math.exp(-d * 1.65);
          const underGlow = smoothstep(0.76, 0.36, v);
          const wr = 234 + sunLit * 21 + underGlow * 12;
          const wg = 176 + sunLit * 38 + underGlow * 14;
          const wb = 152 + sunLit * 26 - underGlow * 10;
          const alpha = Math.min(0.78, wispDensity * 0.82);
          r = r * (1 - alpha) + wr * alpha;
          g = g * (1 - alpha) + wg * alpha;
          b = b * (1 - alpha) + wb * alpha;
        }
      }

      // Soft far-horizon layered mesa silhouettes in cool dusty rose-lavender mist (visible through canyon gap)
      const farRidgeH =
        0.275 +
        0.032 * Math.sin(u * Math.PI * 3.4 + 0.7) +
        0.016 * Math.sin(u * Math.PI * 8.2 - 0.4) +
        0.008 * Math.cos(u * Math.PI * 15.0);
      const ridgeMask = Math.max(0, Math.min(1, (farRidgeH - v) / 0.022)) * (1 - sunCore * 0.92) * (1 - sunHalo * 0.45);
      if (ridgeMask > 0.001) {
        const ridgeWeight = ridgeMask * 0.28;
        r = r * (1 - ridgeWeight) + 162 * ridgeWeight;
        g = g * (1 - ridgeWeight) + 126 * ridgeWeight;
        b = b * (1 - ridgeWeight) + 118 * ridgeWeight;
      }

      // Feather horizontal and top edges smoothly over wide margins so the sunset sky arc dissolves seamlessly into the sky without a visible curved rim or side cutoff
      const edgeU = Math.max(0, Math.min(1, Math.min(u / 0.28, (1 - u) / 0.28)));
      const edgeUSmooth = Math.pow(edgeU * edgeU * (3 - 2 * edgeU), 1.25);
      const edgeTop = Math.max(0, Math.min(1, (0.98 - v) / 0.34));
      const edgeTopSmooth = Math.pow(edgeTop * edgeTop * (3 - 2 * edgeTop), 1.35);
      const skyAlpha = edgeUSmooth * edgeTopSmooth;

      const idx = (y * skyW + x) * 4;
      skyRgba[idx] = Math.max(0, Math.min(255, Math.round(r)));
      skyRgba[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
      skyRgba[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
      skyRgba[idx + 3] = Math.round(skyAlpha * 255);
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
    transparent: true,
    depthWrite: false,
    fog: false,
  });

  // Combined sunset bloom (u in [0..0.48]) + feathered crepuscular shafts (u in [0.52..1.0]) in one compact texture (0 extra draw calls)
  const beamW = 128;
  const beamH = 64;
  const beamRgba = new Uint8Array(beamW * beamH * 4);
  for (let y = 0; y < beamH; y++) {
    const v = y / (beamH - 1); // 0 = far tip / bottom, 1 = sun origin / top
    const tipFade = Math.pow(v, 1.42);
    // Gentle root rolloff where multiple rays converge over the bloom so additive stacking stays warm gold instead of clipping white
    const topCap = v > 0.70 ? Math.pow(Math.max(0, (1 - v) / 0.30), 0.75) : 1.0;
    const lenFade = tipFade * (0.18 + 0.82 * topCap);
    for (let x = 0; x < beamW; x++) {
      const u = x / (beamW - 1);
      const idx = (y * beamW + x) * 4;
      if (u < 0.48) {
        // Left half: warm golden-apricot upper-right sunset bloom (capped below white clip)
        const bx = (u / 0.48) * 2 - 1;
        const by = v * 2 - 1;
        const r = Math.hypot(bx, by);
        const edgeFade = Math.pow(Math.max(0, 1 - r * r), 1.65);
        const core = Math.exp(-r * r * 8.0);
        const corona = Math.exp(-r * 2.3) * 0.66;
        const a = Math.min(1, (core * 0.60 + corona) * edgeFade);
        // Warm golden solar glow transitioning into rich apricot-amber corona (never bleaching to plain white)
        beamRgba[idx] = 255;
        beamRgba[idx + 1] = Math.round(Math.min(232, 182 + core * 36));
        beamRgba[idx + 2] = Math.round(Math.min(168, 86 + core * 58));
        beamRgba[idx + 3] = Math.round(a * 255);
      } else if (u > 0.52) {
        // Right half: ultra-feathered diagonal golden-hour crepuscular shafts (S01)
        const nx = ((u - 0.52) / 0.48) * 2 - 1;
        const edgeFeather = Math.pow(Math.max(0, 1 - nx * nx), 2.4);
        const envelope = Math.exp(-nx * nx * 2.1) * edgeFeather;
        // Silky, low-contrast internal atmospheric drift so adjacent shafts blend seamlessly without hard stripe edges
        const rayMod =
          0.86 +
          0.10 * Math.cos(nx * Math.PI * 1.35) +
          0.04 * Math.sin(nx * Math.PI * 2.6 + 0.6);
        const a = envelope * rayMod * lenFade;
        // Warm golden-apricot shafts sweeping down across cliffs, table & sand without white washout
        beamRgba[idx] = 255;
        beamRgba[idx + 1] = Math.round(180 + v * 28);
        beamRgba[idx + 2] = Math.round(86 + v * 42);
        beamRgba[idx + 3] = Math.round(Math.min(1, a) * 255);
      } else {
        // Guard gutter between bloom and shaft halves
        beamRgba[idx] = 255;
        beamRgba[idx + 1] = 200;
        beamRgba[idx + 2] = 115;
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
    opacity: 0.25,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.FrontSide,
    fog: false,
  });

  const pebbleStone = new THREE.MeshStandardMaterial({
    name: 'camp_pebble_stone',
    color: 0xffffff,
    roughness: 0.93,
    metalness: 0.02,
    vertexColors: true,
  });

  const tentCanvas = new THREE.MeshStandardMaterial({
    name: 'camp_tent_canvas',
    map: atlas.tentCanvas.map,
    normalMap: atlas.tentCanvas.normalMap ?? null,
    normalScale: new THREE.Vector2(1.88, 1.88),
    roughness: 0.93,
    metalness: 0.0,
    vertexColors: true,
    side: THREE.DoubleSide,
  });
  tentCanvas.customProgramCacheKey = () => 'camp_tent_canvas_translucency_v6';
  tentCanvas.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vTentAdd;
varying vec3 vTentHem;
varying vec3 vTentInner;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vec3 tentWp = (modelMatrix * vec4(transformed, 1.0)).xyz;
vec3 tentWn = normalize(mat3(modelMatrix) * objectNormal);
vec3 tentSunDir = vec3(0.6601, 0.3401, -0.6701);
float tentHeight = smoothstep(-1.18, 0.75, tentWp.y);
float hemAmt = smoothstep(-0.18, -1.18, tentWp.y);
float ridgePatina = smoothstep(0.55, 1.22, tentWp.y) * 0.11;
// Warm windblown ochre desert-sand dust accumulation along lower hem & subtle ridge weathering
vTentHem = mix(vec3(1.0 - ridgePatina * 0.7, 1.0 - ridgePatina * 0.9, 1.0 - ridgePatina * 1.3), vec3(0.72, 0.56, 0.39), hemAmt * 0.84);
float tentBack = clamp(-dot(tentWn, tentSunDir) * 0.65 + 0.35, 0.0, 1.0);
float tentSide = clamp(dot(tentWn, tentSunDir) * 0.5 + 0.5, 0.0, 1.0);
vec3 tentWarm = vec3(0.162, 0.096, 0.042) * (0.30 + 0.70 * tentBack) * (0.45 + 0.55 * tentHeight);
vec3 tentBounce = vec3(0.042, 0.026, 0.014) * (1.0 - tentSide) * (1.0 - tentHeight * 0.45);
vTentAdd = tentWarm + tentBounce;
float tentDeep = 0.20 + 0.14 * tentHeight;
vTentInner = vec3(tentDeep * 1.06, tentDeep * 0.88, tentDeep * 0.76);`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vTentAdd;
varying vec3 vTentHem;
varying vec3 vTentInner;`,
      )
      .replace(
        '#include <tonemapping_fragment>',
        `vec3 innerCol = gl_FragColor.rgb * vTentInner;
gl_FragColor.rgb = gl_FrontFacing ? (gl_FragColor.rgb + vTentAdd) * vTentHem : innerCol / (vec3(1.0) + innerCol * 1.25);
#include <tonemapping_fragment>`,
      );
  };

  const tentInterior = new THREE.MeshStandardMaterial({
    name: 'camp_tent_interior',
    map: atlas.tentCanvas.map,
    color: 0xffffff,
    roughness: 0.96,
    metalness: 0.0,
    vertexColors: true,
    side: THREE.DoubleSide,
  });

  const woodPole = new THREE.MeshStandardMaterial({
    name: 'camp_wood_pole',
    map: atlas.weatheredWood.map,
    normalMap: atlas.weatheredWood.normalMap ?? null,
    normalScale: new THREE.Vector2(1.08, 1.08),
    color: 0x8a6946,
    roughness: 0.78,
    metalness: 0.02,
    vertexColors: true,
  });

  const ropeGuyLine = new THREE.MeshStandardMaterial({
    name: 'camp_rope_guy_line',
    color: 0xc29e68,
    roughness: 0.92,
    metalness: 0.0,
    vertexColors: true,
  });

  const crateWood = new THREE.MeshStandardMaterial({
    name: 'camp_crate_wood',
    map: atlas.weatheredWood.map,
    normalMap: atlas.weatheredWood.normalMap ?? null,
    normalScale: new THREE.Vector2(1.04, 1.04),
    color: 0xf4e5cc,
    roughness: 0.85,
    metalness: 0.02,
    vertexColors: true,
  });

  const tableWood = new THREE.MeshStandardMaterial({
    name: 'camp_table_wood',
    map: atlas.weatheredWood.map,
    normalMap: atlas.weatheredWood.normalMap ?? null,
    normalScale: new THREE.Vector2(1.24, 1.24),
    color: 0xf0e1c6,
    roughness: 0.78,
    metalness: 0.02,
    vertexColors: true,
  });

  const strawBed = new THREE.MeshStandardMaterial({
    name: 'camp_straw_bed',
    color: 0xf7d88e,
    map: atlas.strawBed.map,
    normalMap: atlas.strawBed.normalMap ?? null,
    normalScale: new THREE.Vector2(1.24, 1.24),
    roughness: 0.68,
    metalness: 0.0,
    vertexColors: true,
  });
  strawBed.customProgramCacheKey = () => 'camp_straw_warm_rim_v5';
  strawBed.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vStrawRim;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vec3 strawWp = (modelMatrix * vec4(transformed, 1.0)).xyz;
vec3 strawWn = normalize(mat3(modelMatrix) * objectNormal);
float tipMask = smoothstep(-1.055, -0.960, strawWp.y);
float rimDot = clamp(dot(strawWn, vec3(0.6601, 0.54, -0.52)), 0.0, 1.0);
vStrawRim = vec3(0.245, 0.168, 0.048) * tipMask * (0.28 + 0.72 * rimDot);`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vStrawRim;`,
      )
      .replace(
        '#include <tonemapping_fragment>',
        `gl_FragColor.rgb += vStrawRim;
#include <tonemapping_fragment>`,
      );
  };

  const parchmentMap = new THREE.MeshStandardMaterial({
    name: 'camp_parchment_map',
    color: 0x8e7d62,
    map: atlas.parchmentMap.map,
    roughnessMap: atlas.parchmentMap.roughnessMap,
    bumpMap: atlas.parchmentMap.bumpMap,
    bumpScale: 0.044,
    roughness: 0.86,
    metalness: 0.0,
    side: THREE.DoubleSide,
    vertexColors: true,
  });

  const journalLeather = new THREE.MeshStandardMaterial({
    name: 'camp_journal_leather',
    color: 0x6b3d20,
    roughness: 0.44,
    metalness: 0.06,
    envMapIntensity: 1.15,
    vertexColors: true,
  });

  const journalPages = new THREE.MeshStandardMaterial({
    name: 'camp_journal_pages',
    color: 0xf7ebd2,
    map: atlas.parchmentMap.map,
    roughness: 0.88,
    metalness: 0.0,
    vertexColors: true,
  });

  const ironTool = new THREE.MeshStandardMaterial({
    name: 'camp_iron_tool',
    color: 0x767a7e,
    roughness: 0.30,
    metalness: 0.68,
    envMapIntensity: 1.22,
    vertexColors: true,
  });

  const brassLamp = new THREE.MeshStandardMaterial({
    name: 'camp_brass_lamp',
    color: 0xe6b450,
    emissive: 0x3a2106,
    emissiveIntensity: 0.22,
    roughness: 0.20,
    metalness: 0.66,
    envMapIntensity: 1.45,
    vertexColors: true,
  });

  const lampGlass = new THREE.MeshStandardMaterial({
    name: 'camp_lamp_glass',
    color: 0xffe4a8,
    emissive: 0xf29024,
    emissiveIntensity: 0.72,
    roughness: 0.05,
    metalness: 0.16,
    envMapIntensity: 1.35,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
    side: THREE.FrontSide,
    vertexColors: true,
  });

  const flameCore = new THREE.MeshBasicMaterial({
    name: 'camp_flame_core',
    color: 0xfffef4,
  });

  const flameOuter = new THREE.MeshBasicMaterial({
    name: 'camp_flame_outer',
    color: 0xffa42c,
    transparent: true,
    opacity: 0.66,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  // Wide, wind-streaked golden desert sand-drift veil texture (feathered top edge + broken wind-gust wisps along length)
  const hazeW = 64;
  const hazeH = 32;
  const hazeRgba = new Uint8Array(hazeW * hazeH * 4);
  for (let y = 0; y < hazeH; y++) {
    const v = y / (hazeH - 1); // 0 = bottom (dune crest), 1 = top (sky)
    // Soft bottom entry + long, deeply feathered top rolloff so the veil dissolves cleanly instead of forming a strip
    const bottomFade = Math.pow(Math.min(1, v / 0.28), 1.45);
    const topFade = Math.pow(Math.max(0, 1 - v), 2.45);
    const edgeV = bottomFade * topFade * 2.15;
    for (let x = 0; x < hazeW; x++) {
      const u = x / (hazeW - 1);
      const nx = u * 2 - 1;
      const edgeU = Math.pow(Math.max(0, 1 - nx * nx), 2.1);
      // Organic wind-gust pockets along length so the dust breaks up into drifting wisps rather than an even band
      const gustA = 0.5 + 0.5 * Math.sin(u * Math.PI * 3.2 + 0.4 + v * 1.4);
      const gustB = 0.5 + 0.5 * Math.sin(u * Math.PI * 6.8 - v * Math.PI * 2.6 + 1.1);
      const fineWisp = 0.5 + 0.5 * Math.sin(v * Math.PI * 7.0 + u * Math.PI * 4.0);
      const streak = (0.28 + 0.44 * gustA + 0.28 * gustB) * (0.72 + 0.28 * fineWisp);
      const alpha = Math.min(1, Math.max(0, edgeU * edgeV * streak));
      const idx = (y * hazeW + x) * 4;
      hazeRgba[idx] = 238;
      hazeRgba[idx + 1] = 184;
      hazeRgba[idx + 2] = 114;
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
    opacity: 0.095,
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
    groundShadow,
    sunsetSky,
    sunbeam,
    pebbleStone,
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
    ironTool,
    brassLamp,
    lampGlass,
    flameCore,
    flameOuter,
    desertHaze,
    dustMotes,
  ];

  return {
    groundShadow,
    sunsetSky,
    sunbeam,
    pebbleStone,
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
    ironTool,
    brassLamp,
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
