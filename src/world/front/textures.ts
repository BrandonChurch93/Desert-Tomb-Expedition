// Deterministic procedural PBR textures (albedo, roughness, bump) for Area 2 (The canyon and the tomb front).
// Uses hashInts / hashString / toUnit from src/core/random.ts only (zero Math.random, zero external URLs).
// Creates THREE.CanvasTexture in browser environments and THREE.DataTexture with identical RGBA bytes
// in headless Node/Vitest so visual output and tests are 100% deterministic.

import * as THREE from 'three';
import { hashInts, hashString, toUnit } from '../../core/random';
import { FRONT_TIER_CONFIG, type FrontTier } from './spec';

export interface FrontPbrTextureSet {
  readonly map: THREE.Texture;
  readonly roughnessMap: THREE.Texture;
  readonly bumpMap: THREE.Texture;
  readonly byteSize: number;
}

export interface FrontTextureAtlas {
  readonly carvedSandstone: FrontPbrTextureSet;
  readonly layeredRedCliff: FrontPbrTextureSet;
  readonly canyonRock: FrontPbrTextureSet;
  readonly rippledSand: FrontPbrTextureSet;
  readonly agedBronze: FrontPbrTextureSet;
  /** Quality round 1: grain and pitting only, near white, for stone whose colour is laid by vertex. */
  readonly weatheredStone: FrontPbrTextureSet;
  /** Quality round 1: the same grain with thin, broken, unevenly spaced bedding lines; for the rock. */
  readonly beddedRock: FrontPbrTextureSet;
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

/** Smooth value noise tiled on the unit square with its own period along each axis (for stretched grain). */
function tiledNoiseUV(
  seed: number,
  streamHash: number,
  u: number,
  v: number,
  periodU: number,
  periodV: number,
): number {
  const x = u * periodU;
  const y = v * periodV;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const ix0 = ((x0 % periodU) + periodU) % periodU;
  const iy0 = ((y0 % periodV) + periodV) % periodV;
  const ix1 = (ix0 + 1) % periodU;
  const iy1 = (iy0 + 1) % periodV;
  const n00 = toUnit(hashInts(seed, streamHash, ix0, iy0));
  const n10 = toUnit(hashInts(seed, streamHash, ix1, iy0));
  const n01 = toUnit(hashInts(seed, streamHash, ix0, iy1));
  const n11 = toUnit(hashInts(seed, streamHash, ix1, iy1));
  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

/** 3-octave tiled fractal noise in [0, 1]. */
function fbmTiled(
  seed: number,
  streamHash: number,
  u: number,
  v: number,
  basePeriod: number,
): number {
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
): FrontPbrTextureSet {
  const count = width * height;
  const albedo = new Uint8Array(count * 4);
  const rough = new Uint8Array(count * 4);
  const bump = new Uint8Array(count * 4);
  const rgb: [number, number, number] = [0, 0, 0];

  for (let y = 0; y < height; y++) {
    const v = y / height;
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const res = pixelFn(u, v, rgb);
      const idx = (y * width + x) * 4;
      albedo[idx] = clampByte(rgb[0]);
      albedo[idx + 1] = clampByte(rgb[1]);
      albedo[idx + 2] = clampByte(rgb[2]);
      albedo[idx + 3] = 255;

      const rByte = clampByte(res.roughness * 255);
      rough[idx] = rByte;
      rough[idx + 1] = rByte;
      rough[idx + 2] = rByte;
      rough[idx + 3] = 255;

      const hByte = clampByte(res.height * 255);
      bump[idx] = hByte;
      bump[idx + 1] = hByte;
      bump[idx + 2] = hByte;
      bump[idx + 3] = 255;
    }
  }

  const map = createTextureFromRgba(albedo, width, height, THREE.SRGBColorSpace, repeatX, repeatY);
  const roughnessMap = createTextureFromRgba(rough, width, height, THREE.NoColorSpace, repeatX, repeatY);
  const bumpMap = createTextureFromRgba(bump, width, height, THREE.NoColorSpace, repeatX, repeatY);
  return {
    map,
    roughnessMap,
    bumpMap,
    byteSize: count * 4 * 3,
  };
}

/** Generates all deterministic PBR textures for Area 2 (front). */
export function createFrontTextureAtlas(seed: number, tier: FrontTier): FrontTextureAtlas {
  const size = FRONT_TIER_CONFIG[tier].textureSize;

  const hCarved = hashString('front.carvedSandstone');
  const hCliff = hashString('front.layeredRedCliff');
  const hCanyon = hashString('front.canyonRock');
  const hSand = hashString('front.rippledSand');
  const hBronze = hashString('front.agedBronze');

  // 1. Bare weathered carved sandstone (tomb pylon, star frieze, seated figures, door slab)
  const carvedSandstone = buildPbrSet(size, size, 2, 2, (u, v, out) => {
    const grain = fbmTiled(seed, hCarved, u, v, 8);
    const fine = tiledNoise2D(seed, hCarved ^ 0x1111, u, v, 24);
    const strata = Math.sin((v * 10 + grain * 0.65) * Math.PI * 2) * 0.5 + 0.5;
    // Subtle masonry course joints and chisel pitting
    const seamV = Math.abs(((v * 4) % 1) - 0.5);
    const isJoint = seamV > 0.485 ? 1 : 0;
    const pit = fine < 0.16 ? (0.16 - fine) * 2.2 : 0;

    const shade = 0.78 + grain * 0.24 + strata * 0.12 - isJoint * 0.24 - pit * 0.18;
    out[0] = 196 * shade;
    out[1] = 146 * shade;
    out[2] = 98 * shade;
    return {
      roughness: Math.min(0.96, 0.84 + pit * 0.1 + isJoint * 0.08 + (1 - grain) * 0.06),
      height: Math.max(0.05, Math.min(0.95, 0.52 + strata * 0.18 + grain * 0.2 - isJoint * 0.35 - pit * 0.3)),
    };
  });

  // 2. Red layered sandstone cliff (recess frame, upper cliff face, court rock walls)
  const layeredRedCliff = buildPbrSet(size, size, 3, 4, (u, v, out) => {
    const warp = fbmTiled(seed, hCliff, u, v, 6);
    const strata = Math.sin((v * 14 + warp * 1.1) * Math.PI * 2) * 0.5 + 0.5;
    const band = Math.sin((v * 5 + warp * 0.4) * Math.PI * 2) * 0.5 + 0.5;
    const crack = tiledNoise2D(seed, hCliff ^ 0x3333, u, v, 16);
    const fissure = crack < 0.09 ? (0.09 - crack) * 4.5 : 0;

    const shade = 0.65 + strata * 0.24 + band * 0.14 + warp * 0.12 - fissure * 0.35;
    out[0] = 162 * shade;
    out[1] = 86 * shade;
    out[2] = 56 * shade;
    return {
      roughness: Math.min(0.98, 0.88 + fissure * 0.08 + (1 - strata) * 0.06),
      height: Math.max(0.05, Math.min(0.95, 0.48 + strata * 0.28 + warp * 0.18 - fissure * 0.45)),
    };
  });

  // 3. Dark water-worn slot canyon rock (inner canyon walls, loose boulders)
  const canyonRock = buildPbrSet(size, size, 2, 3, (u, v, out) => {
    const flow = fbmTiled(seed, hCanyon, u, v, 5);
    const waterBand = Math.sin((v * 9 + flow * 1.6) * Math.PI * 2) * 0.5 + 0.5;
    const micro = tiledNoise2D(seed, hCanyon ^ 0x5555, u, v, 20);

    const shade = 0.48 + waterBand * 0.28 + flow * 0.18 + micro * 0.08;
    out[0] = 94 * shade;
    out[1] = 52 * shade;
    out[2] = 38 * shade;
    return {
      roughness: Math.min(0.94, 0.74 + (1 - waterBand) * 0.14 + micro * 0.06),
      height: Math.max(0.08, Math.min(0.94, 0.46 + waterBand * 0.34 + flow * 0.14)),
    };
  });

  // 4. Rippled desert sand (canyon floor, court, tilted drift, high right drift)
  const rippledSand = buildPbrSet(size, size, 6, 6, (u, v, out) => {
    const drift = fbmTiled(seed, hSand, u, v, 4);
    const ripplePhase = (v * 18 + u * 2.5 + drift * 1.4) * Math.PI * 2;
    // Asymmetric wind-ripple profile (steeper leeward slope)
    const ripple = Math.sin(ripplePhase) * 0.35 + Math.sin(ripplePhase * 2 + 0.6) * 0.12 + 0.5;
    const sparkle = tiledNoise2D(seed, hSand ^ 0x7777, u, v, 32);
    const pebble = sparkle > 0.94 ? 1 : 0;

    const shade = 0.8 + ripple * 0.18 + drift * 0.08 - pebble * 0.18;
    out[0] = 212 * shade;
    out[1] = 158 * shade;
    out[2] = 104 * shade;
    return {
      roughness: Math.min(0.96, 0.86 + (1 - ripple) * 0.08),
      height: Math.max(0.05, Math.min(0.95, 0.3 + ripple * 0.55 + pebble * 0.15)),
    };
  });

  // 5. Aged green-bronze with verdigris pockets (sun-disc seal socket inner seat)
  const agedBronze = buildPbrSet(size, size, 1, 1, (u, v, out) => {
    const dx = u - 0.5;
    const dy = v - 0.5;
    const r = Math.sqrt(dx * dx + dy * dy);
    const ring = Math.sin(r * 42) * 0.5 + 0.5;
    const patinaNoise = fbmTiled(seed, hBronze, u, v, 6);
    const patina = Math.max(0, Math.min(1, (patinaNoise - 0.42) * 2.2));

    // Blend warm aged bronze (#8e6e3c) with verdigris patina (#3e6b58)
    out[0] = 148 * (1 - patina) + 62 * patina + ring * 14;
    out[1] = 114 * (1 - patina) + 108 * patina + ring * 12;
    out[2] = 62 * (1 - patina) + 88 * patina + ring * 8;
    return {
      roughness: Math.min(0.88, 0.32 + patina * 0.42 + (1 - ring) * 0.08),
      height: Math.max(0.1, Math.min(0.95, 0.5 + ring * 0.25 - patina * 0.18)),
    };
  });

  // 6. Weathered stone grain (quality round 1): no courses, no ruled strata; faint uneven bedding, pits, grain.
  // Near white: the colour is laid by vertex.
  const hStone = hashString('front.weatheredStone');
  const weatheredStone = buildPbrSet(size, size, 1, 1, (u, v, out) => {
    const grain = fbmTiled(seed, hStone, u, v, 8);
    const broad = fbmTiled(seed, hStone ^ 0x2222, u, v, 3);
    const fine = tiledNoise2D(seed, hStone ^ 0x4444, u, v, 48);
    const bed = tiledNoiseUV(seed, hStone ^ 0x6666, u, v, 3, 14);
    const pit = fine < 0.14 ? (0.14 - fine) * 2.4 : 0;
    const shade = 0.82 + grain * 0.14 + broad * 0.08 + (bed - 0.5) * 0.1 - pit * 0.2;
    out[0] = 244 * shade;
    out[1] = 238 * shade;
    out[2] = 230 * shade;
    return {
      roughness: Math.min(0.97, 0.86 + pit * 0.1 + (1 - grain) * 0.06),
      height: Math.max(0.05, Math.min(0.95, 0.5 + grain * 0.22 + (bed - 0.5) * 0.25 - pit * 0.35)),
    };
  });

  // 7. Bedded rock (quality round 1): the same grain with thin level bedding lines of uneven spacing, each broken
  // along its length and each bed of its own tone, and a few upright hair cracks. Near white.
  const hBed = hashString('front.beddedRock');
  const BEDS = 7;
  const beddedRock = buildPbrSet(size, size, 1, 1, (u, v, out) => {
    const grain = fbmTiled(seed, hBed, u, v, 8);
    const broad = fbmTiled(seed, hBed ^ 0x2222, u, v, 3);
    const fine = tiledNoise2D(seed, hBed ^ 0x4444, u, v, 48);
    const warp = fbmTiled(seed, hBed ^ 0x1212, u, v, 4);
    const yy = v * BEDS + (warp - 0.5) * 1.1;
    const b0 = Math.floor(yy);
    const bf = yy - b0;
    const bk = ((b0 % BEDS) + BEDS) % BEDS;
    const bn = (bk + 1) % BEDS;
    // each bed line sits off the even spacing by its own amount, and comes and goes along its length
    const off0 = (toUnit(hashInts(seed, hBed ^ 0x77, bk, 1)) - 0.5) * 0.7;
    const off1 = (toUnit(hashInts(seed, hBed ^ 0x77, bn, 1)) - 0.5) * 0.7;
    const d0 = Math.abs(bf - off0 * 0.5 - 0.0);
    const d1 = Math.abs(bf - 1 - off1 * 0.5);
    const along0 = tiledNoiseUV(seed, hBed ^ (0x100 + bk), u, 0.5, 7, 1);
    const along1 = tiledNoiseUV(seed, hBed ^ (0x100 + bn), u, 0.5, 7, 1);
    const w = 0.022;
    const l0 = Math.max(0, 1 - d0 / w) * Math.max(0, Math.min(1, (along0 - 0.3) * 3));
    const l1 = Math.max(0, 1 - d1 / w) * Math.max(0, Math.min(1, (along1 - 0.3) * 3));
    const line = Math.max(l0, l1);
    const tone = toUnit(hashInts(seed, hBed ^ 0x99, bf > 0.5 + off1 * 0.25 ? bn : bk, 2)) - 0.5;
    // fine laminae inside a bed
    const lam = tiledNoiseUV(seed, hBed ^ 0x3131, u, v, 2, 64) - 0.5;
    const crackN = tiledNoiseUV(seed, hBed ^ 0x5151, u, v, 9, 2);
    const crack = Math.max(0, 1 - Math.abs(crackN - 0.5) / 0.006) * (broad > 0.5 ? 1 : 0);
    const pit = fine < 0.13 ? (0.13 - fine) * 2.4 : 0;
    const shade = 0.82 + grain * 0.13 + broad * 0.07 + tone * 0.08 + lam * 0.08 - line * 0.13 - crack * 0.14 - pit * 0.2;
    out[0] = 244 * shade;
    out[1] = 236 * shade;
    out[2] = 226 * shade;
    return {
      roughness: Math.min(0.97, 0.87 + pit * 0.08 + line * 0.06),
      height: Math.max(0.05, Math.min(0.95, 0.55 + grain * 0.16 + tone * 0.22 + lam * 0.12 - line * 0.5 - crack * 0.4 - pit * 0.3)),
    };
  });

  const sets = [carvedSandstone, layeredRedCliff, canyonRock, rippledSand, agedBronze, weatheredStone, beddedRock];
  const totalBytes = sets.reduce((sum, s) => sum + s.byteSize, 0);

  return {
    carvedSandstone,
    layeredRedCliff,
    canyonRock,
    rippledSand,
    agedBronze,
    weatheredStone,
    beddedRock,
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
