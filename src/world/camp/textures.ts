// Deterministic procedural PBR textures (albedo, roughness, bump) for Area 1 (The dig camp).
// Uses hashInts/hashString/toUnit from src/core/random.ts only (zero Math.random, zero external URLs).
// Produces THREE.CanvasTexture in browser environments and THREE.DataTexture with identical RGBA bytes
// in headless Node/Vitest so visual output and tests are 100% deterministic.

import * as THREE from 'three';
import { hashInts, hashString, toUnit } from '../../core/random';
import { CAMP_TIER_CONFIG, type CampTier } from './spec';

export interface CampPbrTextureSet {
  readonly map: THREE.Texture;
  readonly roughnessMap: THREE.Texture;
  readonly bumpMap: THREE.Texture;
  readonly byteSize: number;
}

export interface CampTextureAtlas {
  readonly sandGround: CampPbrTextureSet;
  readonly cliffSandstone: CampPbrTextureSet;
  readonly tentCanvas: CampPbrTextureSet;
  readonly weatheredWood: CampPbrTextureSet;
  readonly strawBed: CampPbrTextureSet;
  readonly parchmentMap: CampPbrTextureSet;
  readonly totalBytes: number;
  readonly dispose: () => void;
}

function clampByte(v: number): number {
  return v <= 0 ? 0 : v >= 255 ? 255 : Math.round(v);
}

/** Smooth 2D tiled value noise on [0, period) using stateless integer hashing. */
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

/** Wraps an RGBA pixel buffer in CanvasTexture (browser) or DataTexture (headless Node). */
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
): CampPbrTextureSet {
  const count = width * height;
  const albedoData = new Uint8Array(count * 4);
  const roughData = new Uint8Array(count * 4);
  const bumpData = new Uint8Array(count * 4);
  const rgb: [number, number, number] = [0, 0, 0];

  for (let y = 0; y < height; y++) {
    const v = y / height;
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const { roughness, height: h } = pixelFn(u, v, rgb);
      const idx = (y * width + x) * 4;

      albedoData[idx] = clampByte(rgb[0]);
      albedoData[idx + 1] = clampByte(rgb[1]);
      albedoData[idx + 2] = clampByte(rgb[2]);
      albedoData[idx + 3] = 255;

      const rByte = clampByte(roughness * 255);
      roughData[idx] = rByte;
      roughData[idx + 1] = rByte;
      roughData[idx + 2] = rByte;
      roughData[idx + 3] = 255;

      const hByte = clampByte(h * 255);
      bumpData[idx] = hByte;
      bumpData[idx + 1] = hByte;
      bumpData[idx + 2] = hByte;
      bumpData[idx + 3] = 255;
    }
  }

  const map = createTextureFromRgba(albedoData, width, height, THREE.SRGBColorSpace, repeatX, repeatY);
  const roughnessMap = createTextureFromRgba(roughData, width, height, THREE.NoColorSpace, repeatX, repeatY);
  const bumpMap = createTextureFromRgba(bumpData, width, height, THREE.NoColorSpace, repeatX, repeatY);

  return {
    map,
    roughnessMap,
    bumpMap,
    byteSize: albedoData.byteLength + roughData.byteLength + bumpData.byteLength,
  };
}

/**
 * Generates all deterministic procedural PBR textures for Area 1 (The dig camp).
 * Texture size scales cleanly by tier while preserving identical pattern frequency and palette.
 */
export function createCampTextureAtlas(seed: number, tier: CampTier = 'rough'): CampTextureAtlas {
  const size = CAMP_TIER_CONFIG[tier].textureSize;

  const hSand = hashString('camp-sand-ground');
  const hCliff = hashString('camp-cliff-sandstone');
  const hCanvas = hashString('camp-tent-canvas');
  const hWood = hashString('camp-weathered-wood');
  const hStraw = hashString('camp-straw-bed');
  const hMap = hashString('camp-parchment-map');

  // 1. Wind-rippled pale orange desert sand with micro-grain and pebble flecks
  const sandGround = buildPbrSet(size, size, 16, 14, (u, v, out) => {
    const warp = fbmTiled(seed, hSand, u, v, 4) * 0.22;
    const ripple = Math.sin((v * 14 + u * 2 + warp * 8) * Math.PI * 2) * 0.5 + 0.5;
    const ridge = Math.pow(ripple, 1.35);
    const grain = tiledNoise2D(seed, hSand ^ 0x913a, u, v, 32);
    const tone = 0.88 + ridge * 0.14 + (grain - 0.5) * 0.08;
    out[0] = 212 * tone;
    out[1] = 172 * tone;
    out[2] = 118 * tone;
    return {
      roughness: 0.88 + (1 - ridge) * 0.07,
      height: 0.3 + ridge * 0.55 + (grain - 0.5) * 0.12,
    };
  });

  // 2. Stratified red-gold layered desert sandstone cliffs with vertical cracks
  const cliffSandstone = buildPbrSet(size, size, 4, 4, (u, v, out) => {
    const warp = fbmTiled(seed, hCliff, u, v, 4) * 0.08;
    const strataFreq = v * 12 + warp * 5;
    const band = Math.sin(strataFreq * Math.PI * 2) * 0.5 + 0.5;
    const fineLayer = Math.sin((v * 34 + warp * 9) * Math.PI * 2) * 0.5 + 0.5;
    const fissureNoise = tiledNoise2D(seed, hCliff ^ 0x441b, u * 2, v * 0.5, 16);
    const crack = fissureNoise < 0.14 ? (0.14 - fissureNoise) / 0.14 : 0;
    const grit = fbmTiled(seed, hCliff ^ 0x772c, u, v, 8);

    const shade = (0.72 + band * 0.28 + fineLayer * 0.12 + (grit - 0.5) * 0.18) * (1 - crack * 0.52);
    out[0] = (148 + band * 24) * shade;
    out[1] = (74 + band * 16) * shade;
    out[2] = (46 + band * 10) * shade;

    return {
      roughness: 0.89 + (1 - band) * 0.07,
      height: Math.max(0.05, 0.35 + band * 0.4 + fineLayer * 0.15 - crack * 0.45),
    };
  });

  // 3. Weathered cream expedition tent canvas with linen weave and dust-stained lower hem
  const tentCanvas = buildPbrSet(size, size, 3, 3, (u, v, out) => {
    const weaveU = Math.sin(u * 64 * Math.PI * 2) * 0.5 + 0.5;
    const weaveV = Math.sin(v * 64 * Math.PI * 2) * 0.5 + 0.5;
    const weave = (weaveU + weaveV) * 0.5;
    const dirt = fbmTiled(seed, hCanvas, u, v, 6);
    // (camp round 6) plain cloth: the hem's dust and the seam were drawn into every tile and showed on the roof as
    // repeated bands and lines; the cloth's own dust and seams are in its geometry (forms.ts)
    const hemDust = 0;
    const seam = 0;
    const stain = (dirt - 0.5) * 0.16 + hemDust + seam;

    out[0] = 222 * (1 - stain * 0.55);
    out[1] = 206 * (1 - stain * 0.62);
    out[2] = 176 * (1 - stain * 0.75);

    return {
      roughness: 0.84 + hemDust * 0.1 + weave * 0.05,
      height: 0.45 + weave * 0.22 + seam * 0.25 + (dirt - 0.5) * 0.1,
    };
  });

  // 4. Sun-dried grey-brown crate & trestle table wood planks
  const weatheredWood = buildPbrSet(size, size, 2, 2, (u, v, out) => {
    // (camp round 4) broad weathered boards: uneven gaps, grain that runs along the board and bends round a knot,
    // hair cracks, silvered patches, nail heads with a rust stain near the boards' ends
    const plankCount = 3;
    const plankPos = (v * plankCount) % 1;
    const plankId = Math.floor(v * plankCount);
    const hp = hWood ^ (plankId * 31);
    const gapW = 0.028 + 0.03 * tiledNoise2D(seed, hp ^ 0x51, u, 0.37, 12);
    const seam = Math.min(plankPos, 1 - plankPos) < gapW ? 1 : 0;
    const plankShift = toUnit(hashInts(seed, hWood, plankId, 7)) * 0.26 - 0.13;
    const knotU = toUnit(hashInts(seed, hWood, plankId, 11));
    const knotV = 0.3 + 0.4 * toUnit(hashInts(seed, hWood, plankId, 13));
    let du = Math.abs(u - knotU);
    du = Math.min(du, 1 - du);
    const dv = (plankPos - knotV) / plankCount;
    const knotD = Math.sqrt(du * du * 0.35 + dv * dv) / 0.022;
    const knot = Math.exp(-knotD * knotD);
    const bend = fbmTiled(seed, hp, u, v * 2, 4) - 0.5 + 0.9 * Math.exp(-knotD * knotD * 0.12) * Math.sign(dv || 1);
    // round 7: long fibres (short ones drew as speckle on the boards)
    // round 9: long grain: the fibres run the board's whole length (4 changes to a tile drew as short streaks laid
    // like tiles); only a faint part changes along the board
    const grain = 0.8 * tiledNoise2D(seed, hp ^ 0x77, u * 0.0078125, v + bend * 0.014, 128) + 0.2 * tiledNoise2D(seed, hp ^ 0x77, u * 0.015625, v + bend * 0.014, 128);
    const grain2 = 0.8 * tiledNoise2D(seed, hp ^ 0x3d, u * 0.0078125, v * 2 + bend * 0.02, 128) + 0.2 * tiledNoise2D(seed, hp ^ 0x3d, u * 0.015625, v * 2 + bend * 0.02, 128);
    const crack = grain < 0.13 && tiledNoise2D(seed, hp ^ 0x19, u, v, 6) > 0.52 ? 1 : 0;
    const silver = fbmTiled(seed, hWood ^ 0x99, u, v, 4);
    // nail heads: two near each end of the board
    const nu = Math.min(u, 1 - u) - 0.035;
    const nv1 = (plankPos - 0.27) / plankCount;
    const nv2 = (plankPos - 0.73) / plankCount;
    const nailD = Math.sqrt(nu * nu + Math.min(nv1 * nv1, nv2 * nv2)) / 0.011;
    // round 7: the nails' heads are built (small studs on the boards); none is drawn here any more
    void nailD;
    const nail = 0;
    const rust = 0;

    const shade =
      (0.86 + plankShift * 0.6 + (grain - 0.5) * 0.32 + (grain2 - 0.5) * 0.2) * (1 - seam * 0.45) * (1 - knot * 0.22) * (1 - crack * 0.22) * (1 - rust * 0.28);
    // round 7: evenly silvered boards (strong patches drew as blotches on the crates)
    const grey = 0.45 + 0.3 * Math.max(0, Math.min(1, (silver - 0.28) * 2.2));
    out[0] = (118 + (126 - 118) * grey) * shade * (1 - nail * 0.7);
    out[1] = (94 + (116 - 94) * grey) * shade * (1 - nail * 0.72) * (1 - rust * 0.12);
    out[2] = (68 + (102 - 68) * grey) * shade * (1 - nail * 0.72) * (1 - rust * 0.2);

    return {
      roughness: 0.82 + (1 - grain) * 0.12 - nail * 0.3,
      height: seam ? 0.08 : nail ? 0.8 : 0.45 + (grain - 0.5) * 0.5 - crack * 0.3 - knot * 0.15,
    };
  });

  // 5. Golden fibrous straw bedding inside the open tool crate
  const strawBed = buildPbrSet(size, size, 2, 2, (u, v, out) => {
    const s1 = tiledNoise2D(seed, hStraw, u * 4, v * 0.8, 16);
    const s2 = tiledNoise2D(seed, hStraw ^ 0x3b1d, (u + v) * 2.5, (u - v) * 0.8, 16);
    const s3 = tiledNoise2D(seed, hStraw ^ 0x6f29, u * 0.9, v * 4, 16);
    const blade = Math.max(s1, Math.max(s2, s3));
    const shade = 0.58 + blade * 0.52;

    // (camp round 6) pale dry straw (it was 216, 176, 86: a strong yellow)
    // (camp round 7) golden straw, as S01 has it (round 6's pale straw read as white hairs)
    // (camp round 8) pale dry tan
    out[0] = 214 * shade;
    out[1] = 186 * shade;
    out[2] = 136 * shade;

    return {
      roughness: 0.9 + (1 - blade) * 0.08,
      height: 0.18 + blade * 0.78,
    };
  });

  // 6. Aged parchment survey map with sepia contour lines and canyon track
  const parchmentMap = buildPbrSet(size, size, 1, 1, (u, v, out) => {
    const paper = fbmTiled(seed, hMap, u, v, 6);
    const edgeDist = Math.min(Math.min(u, 1 - u), Math.min(v, 1 - v));
    const edgeAge = edgeDist < 0.1 ? (0.1 - edgeDist) / 0.1 : 0;

    // Topographic contour rings & canyon route line
    const contourField = fbmTiled(seed, hMap ^ 0x55a1, u * 1.4, v * 1.4, 4);
    const contourPhase = (contourField * 8) % 1;
    const contourLine = contourPhase < 0.06 ? 1 : 0;

    // Compass rose crosshairs near corner (0.8, 0.24)
    const dx = u - 0.8;
    const dy = v - 0.24;
    const distCompass = Math.sqrt(dx * dx + dy * dy);
    const compassRing = Math.abs(distCompass - 0.085) < 0.009 ? 1 : 0;
    const compassAxis =
      distCompass < 0.095 && (Math.abs(dx) < 0.008 || Math.abs(dy) < 0.008) ? 1 : 0;

    // Border frame
    const border =
      edgeDist > 0.045 && edgeDist < 0.056 ? 1 : 0;

    const ink = Math.max(contourLine * 0.55, Math.max(compassRing, Math.max(compassAxis, border * 0.7)));
    const paperShade = (0.92 + (paper - 0.5) * 0.14) * (1 - edgeAge * 0.22);

    out[0] = 230 * paperShade * (1 - ink * 0.52);
    out[1] = 212 * paperShade * (1 - ink * 0.64);
    out[2] = 172 * paperShade * (1 - ink * 0.74);

    return {
      roughness: 0.86 + edgeAge * 0.08,
      height: 0.5 + (paper - 0.5) * 0.22 - ink * 0.06,
    };
  });

  const sets = [
    sandGround,
    cliffSandstone,
    tentCanvas,
    weatheredWood,
    strawBed,
    parchmentMap,
  ];
  const totalBytes = sets.reduce((sum, s) => sum + s.byteSize, 0);

  return {
    sandGround,
    cliffSandstone,
    tentCanvas,
    weatheredWood,
    strawBed,
    parchmentMap,
    totalBytes,
    dispose: () => {
      for (const s of sets) {
        s.map.dispose();
        s.roughnessMap.dispose();
        s.bumpMap.dispose();
      }
    },
  };
}
