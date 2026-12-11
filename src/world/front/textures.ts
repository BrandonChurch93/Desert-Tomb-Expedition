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
  readonly sandPlumeMap: THREE.Texture;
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
  // Natural fractured desert sandstone with subtle bedding & dark vertical cleavage (no zebra striping).
  const layeredRedCliff = buildPbrSet(size, size, 1, 1, (u, v, out) => {
    const warp = fbmTiled(seed, hCliff, u, v, 5);
    const med = fbmTiled(seed, hCliff ^ 0x2222, u, v, 12);
    const fine = tiledNoise2D(seed, hCliff ^ 0x4444, u, v, 28);
    // Subtle irregular horizontal bedding + stronger rocky fracture blocks
    const strata = Math.sin((v * 5 + warp * 1.4) * Math.PI * 2) * 0.5 + 0.5;
    const crackV = tiledNoise2D(seed, hCliff ^ 0x3333, u * 1.6, v * 0.5, 10);
    const fissure = crackV < 0.14 ? (0.14 - crackV) * 4.4 : 0;
    const ledge = Math.abs(((v * 3 + warp * 0.45) % 1) - 0.5);
    const seamDark = ledge > 0.46 ? (ledge - 0.46) * 7.5 : 0;

    const shade = 0.56 + med * 0.28 + strata * 0.12 + fine * 0.1 - fissure * 0.36 - seamDark * 0.26;
    out[0] = 178 * shade;
    out[1] = 114 * shade;
    out[2] = 78 * shade;
    return {
      roughness: Math.min(0.98, 0.88 + fissure * 0.08 + seamDark * 0.05),
      height: Math.max(0.04, Math.min(0.96, 0.5 + med * 0.25 + strata * 0.15 - fissure * 0.4 - seamDark * 0.3)),
    };
  });

  // 3. Stratified fractured warm-sandstone slot canyon rock (framing canyon walls, inner rock ledges)
  // Natural broad uneven sedimentary beds, angular blocky fracture planes, and crisp sandstone grit
  // (no zebra striping; vertexColors supply moody canyon shadow + warm court bounce light).
  const canyonRock = buildPbrSet(size, size, 1, 1, (u, v, out) => {
    const warp = fbmTiled(seed, hCanyon, u, v, 3);
    const block = fbmTiled(seed, hCanyon ^ 0x1919, u * 1.1, v * 0.9, 6);
    const med = fbmTiled(seed, hCanyon ^ 0x2a2a, u * 1.6, v * 1.3, 12);
    const micro = tiledNoise2D(seed, hCanyon ^ 0x5555, u, v, 32);

    // Broad, irregular sedimentary rock beds (non-periodic feel via dual-frequency warp, no zebra stripes)
    const bedA = Math.sin((v * 3.0 + warp * 0.95) * Math.PI * 2) * 0.5 + 0.5;
    const bedB = Math.sin((v * 7.0 - warp * 0.65 + block * 0.4) * Math.PI * 2) * 0.5 + 0.5;
    const strata = bedA * 0.62 + bedB * 0.38;
    // Occasional sharp horizontal overhang fracture seam (not every band)
    const seamNoise = tiledNoise2D(seed, hCanyon ^ 0x3b3b, u * 0.6, v * 3.5 + warp * 0.35, 6);
    const bedSeam = seamNoise < 0.13 ? (0.13 - seamNoise) * 3.2 : 0;

    // Angular blocky vertical & diagonal cleavage cracks breaking the rock into fractured sandstone faces
    const fracA = tiledNoise2D(seed, hCanyon ^ 0x6666, u * 1.9 + v * 0.22, v * 0.65, 9);
    const fracB = tiledNoise2D(seed, hCanyon ^ 0x7777, u * 2.5 - v * 0.28, v * 1.0, 12);
    const fissure =
      (fracA < 0.15 ? (0.15 - fracA) * 4.4 : 0) +
      (fracB < 0.12 ? (0.12 - fracB) * 3.4 : 0);

    const shade = Math.max(
      0.28,
      0.56 + block * 0.24 + med * 0.16 + strata * 0.14 + (micro - 0.5) * 0.16 - bedSeam * 0.28 - fissure * 0.38,
    );
    out[0] = (186 + strata * 22) * shade;
    out[1] = (114 + strata * 20) * shade;
    out[2] = (78 + strata * 14) * shade;
    return {
      roughness: Math.min(0.97, 0.85 + fissure * 0.09 + bedSeam * 0.07),
      height: Math.max(
        0.04,
        Math.min(0.96, 0.46 + block * 0.26 + strata * 0.16 - bedSeam * 0.3 - fissure * 0.4),
      ),
    };
  });

  // 4. Rippled desert sand (canyon floor, court, tilted drift, high right drift)
  // Warm golden-ochre desert sand with crisp transverse wind-ripples matching S02.
  const rippledSand = buildPbrSet(size, size, 1, 1, (u, v, out) => {
    const drift = fbmTiled(seed, hSand, u, v, 4);
    const ripplePhase = (v * 16 + u * 2.0 + drift * 1.4) * Math.PI * 2;
    const ripple = Math.sin(ripplePhase) * 0.36 + Math.sin(ripplePhase * 2 + 0.7) * 0.14 + 0.5;
    const grain = tiledNoise2D(seed, hSand ^ 0x7777, u, v, 32);
    const pebble = grain > 0.94 ? 1 : 0;

    const shade = 0.78 + ripple * 0.24 + drift * 0.08 - pebble * 0.16;
    out[0] = 216 * shade;
    out[1] = 186 * shade;
    out[2] = 138 * shade;
    return {
      roughness: Math.min(0.96, 0.88 + (1 - ripple) * 0.07),
      height: Math.max(0.05, Math.min(0.95, 0.25 + ripple * 0.6 + pebble * 0.15)),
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

  // 6. Feathered sunlit falling sand-plume veil texture (128x256, soft organic wisps, zero stripes)
  const pw = 128;
  const ph = 256;
  const plumeBytes = new Uint8Array(pw * ph * 4);
  const hPlume = hashString('front.sand_plume');
  for (let y = 0; y < ph; y++) {
    const v = y / (ph - 1);
    // Soft taper at top (cliff spill) and feathery dissipation downward
    const edgeV = Math.sin(v * Math.PI);
    const vMask = Math.pow(edgeV, 1.15) * (0.35 + 0.65 * Math.pow(v, 0.85));
    for (let x = 0; x < pw; x++) {
      const u = x / (pw - 1);
      // Wide Gaussian-like bell fade to zero well before left/right edges
      const dx = (u - 0.5) * 2;
      const edgeU = Math.max(0, 1 - dx * dx);
      const uMask = Math.pow(edgeU, 2.35);
      // Pure organic drifting vertical sand veil wisps (no rigid sine stripes)
      const driftU = u + (fbmTiled(seed, hPlume, u * 0.75, v * 0.40, 3) - 0.5) * 0.22;
      const veilBroad = Math.pow(fbmTiled(seed, hPlume ^ 0x3131, driftU * 1.85, v * 0.38, 4), 1.35);
      const veilFine = Math.pow(fbmTiled(seed, hPlume ^ 0x6767, driftU * 4.2, v * 0.85, 3), 1.6);
      const grain = 0.88 + 0.12 * tiledNoise2D(seed, hPlume ^ 0x5252, u, v, 18);
      const alpha = Math.max(0, Math.min(1, uMask * vMask * (0.68 * veilBroad + 0.32 * veilFine) * grain * 1.32));
      const idx = (y * pw + x) * 4;
      plumeBytes[idx] = 255;
      plumeBytes[idx + 1] = 232;
      plumeBytes[idx + 2] = 186;
      plumeBytes[idx + 3] = clampByte(alpha * 255);
    }
  }
  const sandPlumeMap = new THREE.DataTexture(plumeBytes, pw, ph, THREE.RGBAFormat);
  sandPlumeMap.colorSpace = THREE.SRGBColorSpace;
  sandPlumeMap.wrapS = THREE.ClampToEdgeWrapping;
  sandPlumeMap.wrapT = THREE.ClampToEdgeWrapping;
  sandPlumeMap.magFilter = THREE.LinearFilter;
  sandPlumeMap.minFilter = THREE.LinearFilter;
  sandPlumeMap.needsUpdate = true;

  const sets = [carvedSandstone, layeredRedCliff, canyonRock, rippledSand, agedBronze];
  const totalBytes = sets.reduce((sum, s) => sum + s.byteSize, 0) + plumeBytes.byteLength;

  return {
    carvedSandstone,
    layeredRedCliff,
    canyonRock,
    rippledSand,
    agedBronze,
    sandPlumeMap,
    totalBytes,
    dispose: () => {
      for (const s of sets) {
        s.map.dispose();
        s.roughnessMap.dispose();
        s.bumpMap.dispose();
      }
      sandPlumeMap.dispose();
    },
  };
}
