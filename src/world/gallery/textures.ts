// Deterministic procedural PBR textures (albedo, roughness, bump) for the Gallery of Kings.
// Uses SeededRandom / hashInts from src/core/random.ts only (zero Math.random, zero external URLs).
// Creates THREE.CanvasTexture in browser environments and THREE.DataTexture with identical RGBA bytes
// in headless Node/Vitest so visual output and tests are 100% deterministic.

import * as THREE from 'three';
import { hashInts, hashString, toUnit } from '../../core/random';
import { commitRgbaToTexture, fillRowsBudgeted } from '../../core/deferUpload';

export interface PbrTextureSet {
  readonly map: THREE.Texture;
  readonly roughnessMap: THREE.Texture;
  readonly bumpMap: THREE.Texture;
  readonly byteSize: number;
}

export interface GalleryTextureAtlas {
  readonly sandstoneFloor: PbrTextureSet;
  readonly starCeiling: PbrTextureSet;
  readonly paintedWall: PbrTextureSet;
  readonly hammeredGold: PbrTextureSet;
  readonly pillarChevron: PbrTextureSet;
  readonly carvedStone: PbrTextureSet;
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
): PbrTextureSet {
  const count = width * height;
  const albedo = new Uint8Array(count * 4);
  const rough = new Uint8Array(count * 4);
  const bump = new Uint8Array(count * 4);
  const rgb: [number, number, number] = [0, 0, 0];

  const map = createTextureFromRgba(albedo, width, height, THREE.SRGBColorSpace, repeatX, repeatY);
  const roughnessMap = createTextureFromRgba(rough, width, height, THREE.NoColorSpace, repeatX, repeatY);
  const bumpMap = createTextureFromRgba(bump, width, height, THREE.NoColorSpace, repeatX, repeatY);

  fillRowsBudgeted(
    height,
    (y) => {
      const v = y / height;
      for (let x = 0; x < width; x++) {
        const u = x / width;
        const { roughness, height: h } = pixelFn(u, v, rgb);
        const idx = (y * width + x) * 4;
        albedo[idx] = clampByte(rgb[0]);
        albedo[idx + 1] = clampByte(rgb[1]);
        albedo[idx + 2] = clampByte(rgb[2]);
        albedo[idx + 3] = 255;

        const rb = clampByte(roughness * 255);
        rough[idx] = rb;
        rough[idx + 1] = rb;
        rough[idx + 2] = rb;
        rough[idx + 3] = 255;

        const hb = clampByte(h * 255);
        bump[idx] = hb;
        bump[idx + 1] = hb;
        bump[idx + 2] = hb;
        bump[idx + 3] = 255;
      }
    },
    () => {
      commitRgbaToTexture(map, albedo, width, height);
      commitRgbaToTexture(roughnessMap, rough, width, height);
      commitRgbaToTexture(bumpMap, bump, width, height);
    },
  );

  return {
    map,
    roughnessMap,
    bumpMap,
    byteSize: count * 4 * 3,
  };
}

/** Generates all deterministic PBR texture sets for the Gallery of Kings. */
export function createGalleryTextureAtlas(seed: number): GalleryTextureAtlas {
  const size = 256;

  // 1. Buff sandstone flagstones (1.6 x 0.8 m staggered courses) with pale sand in joints
  const floorHash = hashString('gallery.tex.floor');
  const sandstoneFloor = buildPbrSet(size, size, 4, 14, (u, v, rgb) => {
    const rows = 4;
    const cols = 2;
    const rowIdx = Math.floor(v * rows);
    const uShift = (u + (rowIdx % 2) * 0.5) % 1;
    const cellU = (uShift * cols) % 1;
    const cellV = (v * rows) % 1;
    const tileId = rowIdx * 7 + Math.floor(uShift * cols);
    const tileVar = toUnit(hashInts(seed, floorHash, tileId)) * 0.14 - 0.07;
    const n = fbmTiled(seed, floorHash, u, v, 8);
    const fine = tiledNoise2D(seed, floorHash ^ 0x99, u, v, 32);

    const jointDist = Math.min(cellU, 1 - cellU, cellV * 0.5, (1 - cellV) * 0.5);
    const isJoint = jointDist < 0.028;

    if (isJoint) {
      // Pale drifted sand filling recessed mortar joints
      const sand = 0.85 + fine * 0.15;
      rgb[0] = 192 * sand;
      rgb[1] = 166 * sand;
      rgb[2] = 124 * sand;
      return { roughness: 0.96, height: 0.15 + fine * 0.1 };
    }

    const tone = 0.88 + tileVar + (n - 0.5) * 0.22 + (fine - 0.5) * 0.08;
    rgb[0] = 172 * tone;
    rgb[1] = 144 * tone;
    rgb[2] = 104 * tone;
    return {
      roughness: 0.86 + (1 - n) * 0.1,
      height: 0.62 + n * 0.25 + fine * 0.08,
    };
  });

  // 2. Deep midnight-blue star ceiling plaster with glinting gold stars & subtle crack
  const ceilHash = hashString('gallery.tex.ceiling');
  const starCeiling = buildPbrSet(size, size, 2, 12, (u, v, rgb) => {
    const n = fbmTiled(seed, ceilHash, u, v, 6);
    const fine = tiledNoise2D(seed, ceilHash ^ 0x31, u, v, 24);

    // 8x8 star grid with deterministic jitter
    const grid = 8;
    const gx = Math.floor(u * grid);
    const gy = Math.floor(v * grid);
    const lx = (u * grid) - gx - 0.5;
    const ly = (v * grid) - gy - 0.5;
    const jx = (toUnit(hashInts(seed, ceilHash, gx, gy, 1)) - 0.5) * 0.34;
    const jy = (toUnit(hashInts(seed, ceilHash, gx, gy, 2)) - 0.5) * 0.34;
    const dx = lx - jx;
    const dy = ly - jy;
    const dist = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx);
    const starRadius = 0.11 + 0.055 * Math.cos(angle * 5);
    const isStar = dist < starRadius && toUnit(hashInts(seed, ceilHash, gx, gy, 3)) > 0.22;

    if (isStar) {
      const glint = 0.9 + fine * 0.15;
      rgb[0] = 236 * glint;
      rgb[1] = 188 * glint;
      rgb[2] = 74 * glint;
      return { roughness: 0.32, height: 0.82 };
    }

    // Hairline plaster crack near centre u ~ 0.5
    const crackOffset = (n - 0.5) * 0.06;
    const crackDist = Math.abs(u - 0.5 + crackOffset);
    if (crackDist < 0.008) {
      rgb[0] = 12;
      rgb[1] = 11;
      rgb[2] = 14;
      return { roughness: 0.98, height: 0.05 };
    }

    const base = 0.85 + n * 0.3;
    rgb[0] = 21 * base;
    rgb[1] = 36 * base;
    rgb[2] = 68 * base;
    return { roughness: 0.82 + fine * 0.12, height: 0.5 + n * 0.18 };
  });

  // 3. Painted side walls: deep blue star upper register, red/green/gold dado bands below, soot & flaking
  const wallHash = hashString('gallery.tex.wall');
  const paintedWall = buildPbrSet(size, size, 8, 1, (u, v, rgb) => {
    const n = fbmTiled(seed, wallHash, u, v, 8);
    const flake = tiledNoise2D(seed, wallHash ^ 0x55, u, v, 20);

    // Lower dado bands (v < 0.26)
    if (v < 0.26) {
      const band = Math.floor((v / 0.26) * 5);
      const stripeVar = 0.88 + n * 0.22;
      if (band === 0) {
        // Warm sandstone base plinth trim
        rgb[0] = 148 * stripeVar;
        rgb[1] = 124 * stripeVar;
        rgb[2] = 92 * stripeVar;
      } else if (band === 1 || band === 3) {
        // Carnelian red band
        rgb[0] = 142 * stripeVar;
        rgb[1] = 38 * stripeVar;
        rgb[2] = 30 * stripeVar;
      } else if (band === 2) {
        // Emerald green band
        rgb[0] = 34 * stripeVar;
        rgb[1] = 104 * stripeVar;
        rgb[2] = 68 * stripeVar;
      } else {
        // Gold border band
        rgb[0] = 212 * stripeVar;
        rgb[1] = 162 * stripeVar;
        rgb[2] = 62 * stripeVar;
        return { roughness: 0.42, height: 0.72 };
      }
      return { roughness: 0.84, height: 0.56 + n * 0.12 };
    }

    // Chipped plaster revealing buff stone beneath
    if (flake > 0.93) {
      rgb[0] = 146;
      rgb[1] = 126;
      rgb[2] = 96;
      return { roughness: 0.92, height: 0.28 };
    }

    // Upper register: deep blue with gold stars & subtle soot near top
    const soot = v > 0.72 ? 1 - (v - 0.72) * 1.4 : 1;
    const gridU = 6;
    const gridV = 8;
    const gx = Math.floor(u * gridU);
    const gy = Math.floor(v * gridV);
    const lx = u * gridU - gx - 0.5;
    const ly = v * gridV - gy - 0.5;
    const dist = Math.hypot(lx, ly);
    const isStar = v > 0.34 && dist < 0.085 && toUnit(hashInts(seed, wallHash, gx, gy)) > 0.45;

    if (isStar) {
      rgb[0] = 224 * soot;
      rgb[1] = 178 * soot;
      rgb[2] = 68 * soot;
      return { roughness: 0.36, height: 0.78 };
    }

    const base = (0.82 + n * 0.32) * Math.max(0.42, soot);
    rgb[0] = 22 * base;
    rgb[1] = 38 * base;
    rgb[2] = 72 * base;
    return { roughness: 0.84 + n * 0.1, height: 0.52 + n * 0.15 };
  });

  // 4. Hammered polished yellow gold with subtle dimples & micro-scratches
  const goldHash = hashString('gallery.tex.gold');
  const hammeredGold = buildPbrSet(size, size, 2, 2, (u, v, rgb) => {
    const dimple = fbmTiled(seed, goldHash, u, v, 14);
    const scratch = tiledNoise2D(seed, goldHash ^ 0x77, u * 4, v * 0.5, 16);
    const warm = 0.92 + dimple * 0.14 + (scratch - 0.5) * 0.06;
    rgb[0] = 232 * warm;
    rgb[1] = 178 * warm;
    rgb[2] = 64 * warm;
    return {
      roughness: 0.22 + dimple * 0.16 + scratch * 0.05,
      height: 0.48 + dimple * 0.38,
    };
  });

  // 5. Painted gilded pillar: fluted gold leaf shaft with red/blue/green/gold chevron bands at top & base
  const pillarHash = hashString('gallery.tex.pillar');
  const pillarChevron = buildPbrSet(size, size, 1, 1, (u, v, rgb) => {
    const n = fbmTiled(seed, pillarHash, u, v, 10);
    const flutes = 16;
    const fluteWave = 0.5 + 0.5 * Math.cos(u * Math.PI * 2 * flutes);
    const inBand = v < 0.18 || v > 0.82;

    if (inBand) {
      const zig = Math.abs(((u * 8) % 1) - 0.5) * 0.08;
      const bandPos = ((v + zig) * 28) % 4;
      const shade = 0.86 + n * 0.22;
      if (bandPos < 1) {
        // Carnelian red chevron
        rgb[0] = 152 * shade;
        rgb[1] = 36 * shade;
        rgb[2] = 28 * shade;
        return { roughness: 0.65, height: 0.62 };
      }
      if (bandPos < 2) {
        // Lapis blue chevron
        rgb[0] = 28 * shade;
        rgb[1] = 64 * shade;
        rgb[2] = 128 * shade;
        return { roughness: 0.62, height: 0.58 };
      }
      if (bandPos < 3) {
        // Emerald green chevron
        rgb[0] = 32 * shade;
        rgb[1] = 108 * shade;
        rgb[2] = 72 * shade;
        return { roughness: 0.64, height: 0.6 };
      }
      // Gold chevron accent
      rgb[0] = 234 * shade;
      rgb[1] = 182 * shade;
      rgb[2] = 66 * shade;
      return { roughness: 0.28, height: 0.78 };
    }

    // Gold-leaf fluted shaft
    const goldTone = 0.84 + fluteWave * 0.2 + (n - 0.5) * 0.1;
    rgb[0] = 224 * goldTone;
    rgb[1] = 172 * goldTone;
    rgb[2] = 60 * goldTone;
    return {
      roughness: 0.26 + (1 - fluteWave) * 0.16,
      height: 0.35 + fluteWave * 0.55,
    };
  });

  // 6. Carved grey-buff sandstone blocks (beams, plinths, jambs, lintels)
  const stoneHash = hashString('gallery.tex.stone');
  const carvedStone = buildPbrSet(size, size, 3, 2, (u, v, rgb) => {
    const n = fbmTiled(seed, stoneHash, u, v, 8);
    const fine = tiledNoise2D(seed, stoneHash ^ 0xab, u, v, 24);
    const blockU = (u * 3) % 1;
    const blockV = (v * 2) % 1;
    const isSeam = blockU < 0.025 || blockV < 0.03;
    const isFrieze = v > 0.44 && v < 0.56 && Math.floor(u * 24) % 2 === 0;

    if (isSeam) {
      rgb[0] = 78;
      rgb[1] = 68;
      rgb[2] = 56;
      return { roughness: 0.96, height: 0.18 };
    }

    const tone = (isFrieze ? 0.84 : 0.94) + (n - 0.5) * 0.2 + (fine - 0.5) * 0.08;
    rgb[0] = 148 * tone;
    rgb[1] = 132 * tone;
    rgb[2] = 108 * tone;
    return {
      roughness: 0.88 + fine * 0.08,
      height: (isFrieze ? 0.38 : 0.66) + n * 0.2,
    };
  });

  const sets = [
    sandstoneFloor,
    starCeiling,
    paintedWall,
    hammeredGold,
    pillarChevron,
    carvedStone,
  ];
  const totalBytes = sets.reduce((acc, s) => acc + s.byteSize, 0);

  return {
    sandstoneFloor,
    starCeiling,
    paintedWall,
    hammeredGold,
    pillarChevron,
    carvedStone,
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
