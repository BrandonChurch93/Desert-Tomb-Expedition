// Deterministic procedural PBR textures (albedo, roughness, bump) for Area 6 (The key room).
// Uses hashInts / hashString / toUnit from src/core/random.ts only (zero Math.random, zero external URLs).
// Creates THREE.CanvasTexture in browser environments and THREE.DataTexture with identical RGBA bytes
// in headless Node/Vitest so visual output and unit tests are 100% deterministic.

import * as THREE from 'three';
import { hashInts, hashString, toUnit } from '../../core/random';
import { KEYROOM_TIER_CONFIG, type KeyroomTier } from './spec';

export interface PbrTextureSet {
  readonly map: THREE.Texture;
  readonly roughnessMap: THREE.Texture;
  readonly bumpMap: THREE.Texture;
  readonly byteSize: number;
}

export interface KeyroomTextureAtlas {
  readonly sandstoneBlock: PbrTextureSet;
  readonly roughMonolith: PbrTextureSet;
  readonly flagstoneFloor: PbrTextureSet;
  readonly verdigrisBronze: PbrTextureSet;
  readonly forgedIron: PbrTextureSet;
  readonly torchWood: PbrTextureSet;
  readonly sandCurtain: THREE.Texture;
  readonly exitHaze: THREE.Texture;
  readonly oilStain: THREE.Texture;
  readonly totalBytes: number;
  readonly dispose: () => void;
}

function clampByte(v: number): number {
  return v <= 0 ? 0 : v >= 255 ? 255 : Math.round(v);
}

/** Smooth 2D value noise tiled on [0, period) using stateless integer hashing. */
function tiledNoise2D(
  seed: number,
  streamHash: number,
  u: number,
  v: number,
  period: number,
): number {
  const x = u * period;
  const y = v * period;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);

  const ix0 = ((x0 % period) + period) % period;
  const iy0 = ((y0 % period) + period) % period;
  const ix1 = (ix0 + 1) % period;
  const iy1 = (iy0 + 1) % period;

  const n00 = toUnit(hashInts(seed, streamHash, ix0, iy0));
  const n10 = toUnit(hashInts(seed, streamHash, ix1, iy0));
  const n01 = toUnit(hashInts(seed, streamHash, ix0, iy1));
  const n11 = toUnit(hashInts(seed, streamHash, ix1, iy1));

  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

/** 3-octave tiled fractal noise in [0, 1]. */
function fbmTiled(seed: number, streamHash: number, u: number, v: number, basePeriod: number): number {
  const n1 = tiledNoise2D(seed, streamHash, u, v, basePeriod);
  const n2 = tiledNoise2D(seed, streamHash ^ 0x2f6e2b1, u, v, basePeriod * 2);
  const n3 = tiledNoise2D(seed, streamHash ^ 0x517cc1b, u, v, basePeriod * 4);
  return n1 * 0.58 + n2 * 0.28 + n3 * 0.14;
}

function createTextureFromRgba(
  rgba: Uint8Array,
  width: number,
  height: number,
  colorSpace: THREE.ColorSpace,
  repeatX = 1,
  repeatY = 1,
): THREE.Texture {
  let tex: THREE.Texture;
  const hasDomCanvas =
    typeof document !== 'undefined' && typeof document.createElement === 'function';

  if (hasDomCanvas) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const imgData = ctx.createImageData(width, height);
      imgData.data.set(rgba);
      ctx.putImageData(imgData, 0, 0);
      tex = new THREE.CanvasTexture(canvas);
    } else {
      tex = new THREE.DataTexture(rgba, width, height, THREE.RGBAFormat);
    }
  } else {
    tex = new THREE.DataTexture(rgba, width, height, THREE.RGBAFormat);
  }

  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = colorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildPbrSet(
  width: number,
  height: number,
  repeatX: number,
  repeatY: number,
  pixelFn: (
    u: number,
    v: number,
    outColor: [number, number, number],
  ) => { roughness: number; height: number },
): PbrTextureSet {
  const pixelCount = width * height;
  const albedoBytes = new Uint8Array(pixelCount * 4);
  const roughBytes = new Uint8Array(pixelCount * 4);
  const bumpBytes = new Uint8Array(pixelCount * 4);
  const color: [number, number, number] = [0, 0, 0];

  for (let y = 0; y < height; y++) {
    const v = y / height;
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const idx = (y * width + x) * 4;
      const res = pixelFn(u, v, color);

      albedoBytes[idx] = clampByte(color[0]);
      albedoBytes[idx + 1] = clampByte(color[1]);
      albedoBytes[idx + 2] = clampByte(color[2]);
      albedoBytes[idx + 3] = 255;

      const rByte = clampByte(res.roughness * 255);
      roughBytes[idx] = rByte;
      roughBytes[idx + 1] = rByte;
      roughBytes[idx + 2] = rByte;
      roughBytes[idx + 3] = 255;

      const hByte = clampByte(res.height * 255);
      bumpBytes[idx] = hByte;
      bumpBytes[idx + 1] = hByte;
      bumpBytes[idx + 2] = hByte;
      bumpBytes[idx + 3] = 255;
    }
  }

  const map = createTextureFromRgba(albedoBytes, width, height, THREE.SRGBColorSpace, repeatX, repeatY);
  const roughnessMap = createTextureFromRgba(roughBytes, width, height, THREE.NoColorSpace, repeatX, repeatY);
  const bumpMap = createTextureFromRgba(bumpBytes, width, height, THREE.NoColorSpace, repeatX, repeatY);

  return {
    map,
    roughnessMap,
    bumpMap,
    byteSize: albedoBytes.byteLength + roughBytes.byteLength + bumpBytes.byteLength,
  };
}

/**
 * Generates all deterministic PBR texture sets for Area 6 (The key room).
 * Sizes scale with tier (256 for rough/preview, 512 for film) while staying well under 32 MB.
 */
export function createKeyroomTextureAtlas(seed: number, tier: KeyroomTier = 'rough'): KeyroomTextureAtlas {
  const size = KEYROOM_TIER_CONFIG[tier].textureSize;

  const hSandstone = hashString('keyroom.tex.sandstone');
  const hMonolith = hashString('keyroom.tex.monolith');
  const hFlagstone = hashString('keyroom.tex.flagstone');
  const hBronze = hashString('keyroom.tex.verdigris_bronze');
  const hIron = hashString('keyroom.tex.forged_iron');
  const hWood = hashString('keyroom.tex.torch_wood');
  const hCurtain = hashString('keyroom.tex.sand_curtain');
  const hHaze = hashString('keyroom.tex.exit_haze');

  // 1. Carved pale ashlar sandstone blocks (walls, pedestal, spiked slab, drop doors)
  const sandstoneBlock = buildPbrSet(size, size, 2, 2, (u, v, out) => {
    const rows = 5;
    const cols = 3;
    const rowIdx = Math.floor(v * rows);
    const vInRow = (v * rows) - rowIdx;
    const uShift = (rowIdx % 2) * 0.5;
    const uScaled = (u * cols + uShift) % cols;
    const colIdx = Math.floor(uScaled);
    const uInCol = uScaled - colIdx;

    const blockTone = toUnit(hashInts(seed, hSandstone, colIdx, rowIdx)) * 0.14 - 0.07;
    const grain = fbmTiled(seed, hSandstone, u, v, 8);
    const fineGrit = tiledNoise2D(seed, hSandstone ^ 0x41a7, u, v, 32);
    const crack = Math.abs(tiledNoise2D(seed, hSandstone ^ 0x99d1, u * 1.5, v * 1.5, 10) - 0.5);

    const mortarH = vInRow < 0.045 || vInRow > 0.955;
    const mortarV = uInCol < 0.032 || uInCol > 0.968;
    const isMortar = mortarH || mortarV;
    const nearEdge =
      vInRow < 0.09 || vInRow > 0.91 || uInCol < 0.065 || uInCol > 0.935;

    // Warm ochre-buff sandstone matching S07
    let r = 166 + (grain - 0.5) * 34 + (fineGrit - 0.5) * 16 + blockTone * 110;
    let g = 134 + (grain - 0.5) * 28 + (fineGrit - 0.5) * 13 + blockTone * 92;
    let b = 96 + (grain - 0.5) * 22 + (fineGrit - 0.5) * 10 + blockTone * 70;
    let height = 0.62 + (grain - 0.5) * 0.24 + (fineGrit - 0.5) * 0.1;
    let roughness = 0.85 + (fineGrit - 0.5) * 0.08;

    if (crack < 0.018) {
      r *= 0.68;
      g *= 0.66;
      b *= 0.64;
      height -= 0.22;
      roughness = 0.95;
    }

    if (isMortar) {
      // Dark recessed mortar with slight trapped dust
      r = 78 + grain * 24;
      g = 62 + grain * 18;
      b = 44 + grain * 14;
      height = 0.18 + fineGrit * 0.08;
      roughness = 0.96;
    } else if (nearEdge) {
      r *= 0.92;
      g *= 0.92;
      b *= 0.91;
      height -= 0.08;
    }

    out[0] = r;
    out[1] = g;
    out[2] = b;
    return { roughness: Math.min(0.98, Math.max(0.72, roughness)), height: Math.min(1, Math.max(0, height)) };
  });

  // 1b. Rough-hewn pale chiseled sandstone (spiked ceiling slab & pedestal monolith, S07)
  // Fine granular desert limestone with subtle horizontal bedding and pinpoint pits — no contour swirls.
  const roughMonolith = buildPbrSet(size, size, 2, 2, (u, v, out) => {
    const cloud = fbmTiled(seed, hMonolith, u, v, 3);
    const strata = fbmTiled(seed, hMonolith ^ 0x3c11, u * 0.85, v * 2.4, 6);
    const fineSand = tiledNoise2D(seed, hMonolith ^ 0x7a49, u, v, 32);
    const microGrit = tiledNoise2D(seed, hMonolith ^ 0x91e5, u, v, 64);
    const pitNoise = tiledNoise2D(seed, hMonolith ^ 0x55d3, u, v, 24);

    const pitDip = pitNoise < 0.14 ? (0.14 - pitNoise) * 2.1 : 0;
    const dustVeil = Math.max(0, cloud - 0.56) * 0.45;

    const r = 198 + (cloud - 0.5) * 28 + (strata - 0.5) * 18 + (fineSand - 0.5) * 14 + (microGrit - 0.5) * 10 - pitDip * 44 + dustVeil * 22;
    const g = 178 + (cloud - 0.5) * 25 + (strata - 0.5) * 16 + (fineSand - 0.5) * 12 + (microGrit - 0.5) * 9 - pitDip * 39 + dustVeil * 20;
    const b = 146 + (cloud - 0.5) * 20 + (strata - 0.5) * 13 + (fineSand - 0.5) * 10 + (microGrit - 0.5) * 7 - pitDip * 32 + dustVeil * 16;
    const height = 0.58 + (cloud - 0.5) * 0.20 + (strata - 0.5) * 0.14 + (fineSand - 0.5) * 0.10 - pitDip * 0.38;
    const roughness = 0.89 + pitDip * 0.09 + (fineSand - 0.5) * 0.07;

    out[0] = r;
    out[1] = g;
    out[2] = b;
    return { roughness: Math.min(0.99, Math.max(0.78, roughness)), height: Math.min(1, Math.max(0, height)) };
  });

  // 2. Worn sandstone flagstone floor with pale drifted sand in joints
  const flagstoneFloor = buildPbrSet(size, size, 3, 3, (u, v, out) => {
    const grid = 4;
    const gx = Math.floor(u * grid);
    const gy = Math.floor(v * grid);
    const fu = (u * grid) - gx;
    const fv = (v * grid) - gy;

    const tileVar = toUnit(hashInts(seed, hFlagstone, gx, gy)) * 0.14 - 0.07;
    const n = fbmTiled(seed, hFlagstone, u, v, 8);
    const grit = tiledNoise2D(seed, hFlagstone ^ 0x77b3, u, v, 28);

    const isJoint = fu < 0.04 || fu > 0.96 || fv < 0.04 || fv > 0.96;

    let r = 148 + (n - 0.5) * 30 + (grit - 0.5) * 14 + tileVar * 95;
    let g = 119 + (n - 0.5) * 24 + (grit - 0.5) * 12 + tileVar * 78;
    let b = 85 + (n - 0.5) * 18 + (grit - 0.5) * 10 + tileVar * 58;
    let height = 0.6 + (n - 0.5) * 0.22;
    let roughness = 0.86 + (grit - 0.5) * 0.09;

    if (isJoint) {
      // Pale drifted sand packed into flagstone cracks
      r = 168 + grit * 24;
      g = 138 + grit * 20;
      b = 98 + grit * 14;
      height = 0.24 + grit * 0.1;
      roughness = 0.95;
    }

    out[0] = r;
    out[1] = g;
    out[2] = b;
    return { roughness: Math.min(0.98, Math.max(0.74, roughness)), height: Math.min(1, Math.max(0, height)) };
  });

  // 3. Aged dark cast bronze with verdigris patina (spikes, gears, sun-ray key — matches S07)
  const verdigrisBronze = buildPbrSet(size, size, 1, 1, (u, v, out) => {
    const patina = fbmTiled(seed, hBronze, u, v, 6);
    const streaks = tiledNoise2D(seed, hBronze ^ 0x3b21, u * 3, v, 12);
    const pitting = tiledNoise2D(seed, hBronze ^ 0x8e47, u, v, 28);

    // Warm antique bronze body with distinct teal-green verdigris oxidation streaks (like S07)
    const ox = Math.max(0, Math.min(0.75, (patina * 0.58 + streaks * 0.42 - 0.32) * 1.65));
    const bronzeR = 136 + pitting * 26;
    const bronzeG = 112 + pitting * 22;
    const bronzeB = 68 + pitting * 14;

    const verdR = 54 + pitting * 18;
    const verdG = 114 + pitting * 24;
    const verdB = 88 + pitting * 18;

    out[0] = bronzeR * (1 - ox) + verdR * ox;
    out[1] = bronzeG * (1 - ox) + verdG * ox;
    out[2] = bronzeB * (1 - ox) + verdB * ox;

    const roughness = 0.36 + ox * 0.30 + (pitting - 0.5) * 0.08;
    const height = 0.58 - ox * 0.12 + (pitting - 0.5) * 0.18;
    return {
      roughness: Math.min(0.84, Math.max(0.28, roughness)),
      height: Math.min(1, Math.max(0, height)),
    };
  });

  // 4. Forged dark iron (chains, counterweights, pulleys, torch brackets)
  const forgedIron = buildPbrSet(size, size, 1, 1, (u, v, out) => {
    const scale = fbmTiled(seed, hIron, u, v, 8);
    const hammer = tiledNoise2D(seed, hIron ^ 0x5c91, u, v, 24);
    const rustHint = Math.max(0, scale - 0.62) * 1.4;

    out[0] = 38 + scale * 20 + rustHint * 36;
    out[1] = 35 + scale * 18 + rustHint * 16;
    out[2] = 33 + scale * 16 + rustHint * 6;

    const roughness = 0.48 + (1 - hammer) * 0.18 + rustHint * 0.2;
    const height = 0.5 + (hammer - 0.5) * 0.28 + (scale - 0.5) * 0.14;
    return {
      roughness: Math.min(0.88, Math.max(0.36, roughness)),
      height: Math.min(1, Math.max(0, height)),
    };
  });

  // 5. Charred dark torch wood
  const torchWood = buildPbrSet(size, size, 1, 1, (u, v, out) => {
    const grain = tiledNoise2D(seed, hWood, u * 4, v * 0.5, 10);
    const fine = fbmTiled(seed, hWood ^ 0x1a7f, u, v, 12);

    out[0] = 74 + grain * 28 + (fine - 0.5) * 16;
    out[1] = 52 + grain * 20 + (fine - 0.5) * 12;
    out[2] = 34 + grain * 14 + (fine - 0.5) * 8;

    return {
      roughness: Math.min(0.95, Math.max(0.75, 0.85 + (fine - 0.5) * 0.1)),
      height: Math.min(1, Math.max(0, 0.52 + (grain - 0.5) * 0.3)),
    };
  });

  // 6. Fine granular falling sand streams RGBA texture (narrow filaments + 1px crisp falling sand grains, zero flat veil)
  const curtainBytes = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const v = y / size; // 0 = top (slab lip), 1 = bottom (floor)
    const fadeTop = Math.min(1, v / 0.08);
    const fadeBot = Math.pow(Math.max(0, 1 - Math.max(0, v - 0.10) / 0.90), 1.45);
    const envY = fadeTop * fadeBot;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const dx = Math.abs(u - 0.5) * 2;
      const envX = Math.pow(Math.max(0, 1 - dx), 1.45);

      // Multiple razor-thin vertical pouring sand filaments (no broad solid sheet)
      const streamNarrow = tiledNoise2D(seed, hCurtain, u, v * 0.08, 22);
      const streamMicro = tiledNoise2D(seed, hCurtain ^ 0x2a71, u, v * 0.14, 58);
      const wisp = fbmTiled(seed, hCurtain ^ 0x6b19, u, v * 0.35, 6);
      const filament = Math.pow(Math.max(0, streamNarrow * 0.52 + streamMicro * 0.48 - 0.24) / 0.76, 1.85);

      // Pixel-sharp individual falling sand grains (deterministic integer hash per texel, never blocky)
      const grainRand = toUnit(hashInts(seed, hCurtain ^ 0x9f33, x, y));
      const grainBand = envX * envY * (0.28 + 0.72 * filament);
      const isBrightGrain = grainRand > 0.968 && grainBand > 0.10;
      const isDarkGrain = grainRand < 0.016 && grainBand > 0.14 && v < 0.68;

      const baseAlpha = envX * envY * (0.08 * wisp + 0.72 * filament);
      const alpha = Math.min(0.95, Math.max(0, baseAlpha + (isBrightGrain ? 0.52 : 0) + (isDarkGrain ? 0.34 : 0)));

      const idx = (y * size + x) * 4;
      if (isDarkGrain) {
        curtainBytes[idx] = 96;
        curtainBytes[idx + 1] = 76;
        curtainBytes[idx + 2] = 54;
      } else if (isBrightGrain) {
        curtainBytes[idx] = 242;
        curtainBytes[idx + 1] = 220;
        curtainBytes[idx + 2] = 178;
      } else {
        curtainBytes[idx] = clampByte(218 + (wisp - 0.5) * 24);
        curtainBytes[idx + 1] = clampByte(192 + (wisp - 0.5) * 20);
        curtainBytes[idx + 2] = clampByte(148 + (wisp - 0.5) * 16);
      }
      curtainBytes[idx + 3] = clampByte(alpha * 255);
    }
  }
  const sandCurtain = createTextureFromRgba(curtainBytes, size, size, THREE.SRGBColorSpace, 1, 1);
  sandCurtain.wrapS = THREE.ClampToEdgeWrapping;
  sandCurtain.wrapT = THREE.ClampToEdgeWrapping;

  // 7. Atmospheric far-door dust haze & crisp diagonal golden torchlight shafts slanting top-right -> bottom-left (S07)
  const hazeBytes = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const v = 1 - y / size; // 0 = bottom, 1 = top (createTextureFromRgba flips Y)
    const envY = Math.min(1, v / 0.10) * Math.min(1, (1 - v) / 0.12);
    // Low billowing mist pooling near the doorway threshold (v in 0..0.45)
    const floorMist = Math.exp(-Math.pow((v - 0.20) / 0.26, 2));
    for (let x = 0; x < size; x++) {
      const u = x / size; // 0 = left, 1 = right
      const envX = Math.min(1, u / 0.10) * Math.min(1, (1 - u) / 0.08);

      // Diagonal shafts slanting down-left from the right-wall torch (u=1, v=0.85 -> u=0, v=0.15)
      const diag = u * 0.56 - v * 0.82;
      const beam1 = Math.exp(-Math.pow((diag - 0.08) / 0.065, 2));
      const beam2 = Math.exp(-Math.pow((diag + 0.14) / 0.075, 2));
      const beam3 = Math.exp(-Math.pow((diag + 0.36) / 0.06, 2));
      const shafts = (beam1 * 0.95 + beam2 * 0.88 + beam3 * 0.62) * (0.35 + 0.65 * u);
      const cloud = fbmTiled(seed, hHaze, u, v, 4);
      const mist = Math.max(
        0,
        envX * envY * (0.58 * shafts * (0.68 + 0.32 * cloud) + 0.18 * floorMist * (0.5 + 0.5 * cloud)),
      );

      const idx = (y * size + x) * 4;
      hazeBytes[idx] = clampByte(234 + cloud * 18);
      hazeBytes[idx + 1] = clampByte(204 + cloud * 16);
      hazeBytes[idx + 2] = clampByte(158 + cloud * 14);
      hazeBytes[idx + 3] = clampByte(Math.min(0.92, mist) * 255);
    }
  }
  const exitHaze = createTextureFromRgba(hazeBytes, size, size, THREE.SRGBColorSpace, 1, 1);
  exitHaze.wrapS = THREE.ClampToEdgeWrapping;
  exitHaze.wrapT = THREE.ClampToEdgeWrapping;

  // 8. Feathered smeared oil & grease stain decal for the gear-recess stone sill (S07 — no sharp black oval)
  const oilSize = 128;
  const oilBytes = new Uint8Array(oilSize * oilSize * 4);
  const hOil = hashString('keyroom.oilStain');
  for (let y = 0; y < oilSize; y++) {
    const v = y / oilSize;
    for (let x = 0; x < oilSize; x++) {
      const u = x / oilSize;
      const dx = (u - 0.5) * 2;
      const dy = (v - 0.5) * 2;
      const n1 = fbmTiled(seed, hOil, u, v, 5);
      const n2 = fbmTiled(seed, hOil ^ 0x5c3a, u, v, 11);
      // Irregular radial distance warped by noise so edges feather organically into stone pores
      const dist = Math.hypot(dx * 1.08, dy * 1.02) + (n1 - 0.5) * 0.58 + (n2 - 0.5) * 0.24;
      const body = Math.max(0, Math.min(1, (0.86 - dist) / 0.42));
      const splatter = Math.max(0, (n2 - 0.66) * 2.4) * Math.max(0, 1 - Math.hypot(dx, dy) * 0.92);
      const alpha = Math.min(0.88, Math.pow(body, 1.35) * 0.84 + splatter * 0.45);
      const idx = (y * oilSize + x) * 4;
      oilBytes[idx] = clampByte(24 + n2 * 18);
      oilBytes[idx + 1] = clampByte(19 + n2 * 14);
      oilBytes[idx + 2] = clampByte(15 + n2 * 10);
      oilBytes[idx + 3] = clampByte(alpha * 255);
    }
  }
  const oilStain = createTextureFromRgba(oilBytes, oilSize, oilSize, THREE.SRGBColorSpace, 1, 1);
  oilStain.wrapS = THREE.ClampToEdgeWrapping;
  oilStain.wrapT = THREE.ClampToEdgeWrapping;

  const sets: PbrTextureSet[] = [
    sandstoneBlock,
    roughMonolith,
    flagstoneFloor,
    verdigrisBronze,
    forgedIron,
    torchWood,
  ];
  const totalBytes =
    sets.reduce((sum, s) => sum + s.byteSize, 0) +
    curtainBytes.byteLength +
    hazeBytes.byteLength +
    oilBytes.byteLength;

  return {
    sandstoneBlock,
    roughMonolith,
    flagstoneFloor,
    verdigrisBronze,
    forgedIron,
    torchWood,
    sandCurtain,
    exitHaze,
    oilStain,
    totalBytes,
    dispose: () => {
      for (const s of sets) {
        s.map.dispose();
        s.roughnessMap.dispose();
        s.bumpMap.dispose();
      }
      sandCurtain.dispose();
      exitHaze.dispose();
      oilStain.dispose();
    },
  };
}
