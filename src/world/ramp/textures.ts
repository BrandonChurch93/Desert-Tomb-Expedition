// Deterministic procedural PBR textures (albedo, roughness, bump) for Area 3 (The entry ramp).
// Uses hashInts / hashString / toUnit from src/core/random.ts only (zero Math.random, zero external URLs).
// Creates THREE.CanvasTexture in browser environments and THREE.DataTexture with identical RGBA bytes
// in headless Node/Vitest so visual output and tests are 100% deterministic.

import * as THREE from 'three';
import { hashInts, hashString, toUnit } from '../../core/random';
import { getRampTierConfig, type RampTier } from './spec';

export interface RampPbrTextureSet {
  readonly map: THREE.Texture;
  readonly roughnessMap: THREE.Texture;
  readonly bumpMap: THREE.Texture;
  readonly byteSize: number;
}

export interface RampTextureAtlas {
  readonly corbelCeiling: RampPbrTextureSet;
  readonly terracottaClay: RampPbrTextureSet;
  readonly hammeredGold: RampPbrTextureSet;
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

type PbrPixelFn = (
  u: number,
  v: number,
  outColor: [number, number, number],
) => { roughness: number; height: number };

interface PbrSetSpec {
  readonly width: number;
  readonly height: number;
  readonly repeatX: number;
  readonly repeatY: number;
  readonly pixelFn: PbrPixelFn;
}

function fillPbrRows(
  spec: PbrSetSpec,
  yStart: number,
  yEnd: number,
  albedo: Uint8Array,
  rough: Uint8Array,
  bump: Uint8Array,
  rgb: [number, number, number],
): void {
  const { width, height, pixelFn } = spec;
  for (let y = yStart; y < yEnd; y++) {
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
  }
}

function finalizePbrSet(
  spec: PbrSetSpec,
  albedo: Uint8Array,
  rough: Uint8Array,
  bump: Uint8Array,
): RampPbrTextureSet {
  const { width, height, repeatX, repeatY } = spec;
  const map = createTextureFromRgba(albedo, width, height, THREE.SRGBColorSpace, repeatX, repeatY);
  const roughnessMap = createTextureFromRgba(rough, width, height, THREE.NoColorSpace, repeatX, repeatY);
  const bumpMap = createTextureFromRgba(bump, width, height, THREE.NoColorSpace, repeatX, repeatY);
  return {
    map,
    roughnessMap,
    bumpMap,
    byteSize: width * height * 4 * 3,
  };
}

function buildPbrSetFromSpec(spec: PbrSetSpec): RampPbrTextureSet {
  const count = spec.width * spec.height;
  const albedo = new Uint8Array(count * 4);
  const rough = new Uint8Array(count * 4);
  const bump = new Uint8Array(count * 4);
  const rgb: [number, number, number] = [0, 0, 0];
  fillPbrRows(spec, 0, spec.height, albedo, rough, bump, rgb);
  return finalizePbrSet(spec, albedo, rough, bump);
}

async function buildPbrSetFromSpecAsync(
  spec: PbrSetSpec,
  yieldFrame: () => Promise<void>,
  rowsPerSlice = 64,
): Promise<RampPbrTextureSet> {
  const count = spec.width * spec.height;
  const albedo = new Uint8Array(count * 4);
  const rough = new Uint8Array(count * 4);
  const bump = new Uint8Array(count * 4);
  const rgb: [number, number, number] = [0, 0, 0];
  for (let y = 0; y < spec.height; y += rowsPerSlice) {
    if (y > 0) await yieldFrame();
    fillPbrRows(spec, y, Math.min(spec.height, y + rowsPerSlice), albedo, rough, bump, rgb);
  }
  return finalizePbrSet(spec, albedo, rough, bump);
}

function makePbrSpec(
  width: number,
  height: number,
  repeatX: number,
  repeatY: number,
  pixelFn: PbrPixelFn,
): PbrSetSpec {
  return { width, height, repeatX, repeatY, pixelFn };
}

function assembleRampTextureAtlas(
  corbelCeiling: RampPbrTextureSet,
  terracottaClay: RampPbrTextureSet,
  hammeredGold: RampPbrTextureSet,
): RampTextureAtlas {
  const sets = [
    corbelCeiling,
    terracottaClay,
    hammeredGold,
  ];
  const totalBytes = sets.reduce((acc, s) => acc + s.byteSize, 0);

  return {
    corbelCeiling,
    terracottaClay,
    hammeredGold,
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

function makeRampTextureSpecs(seed: number, tier: RampTier) {
  const { textureSize: size } = getRampTierConfig(tier);

  // Ruling 538rp (494rz): the floor, painted-wall and sand sets went with the meshes they dressed; the made ramp
  // brings its own maps (public/assets/ramp/maps).

  // 1. Weathered dark limestone (the wall at the ramp's foot)
  const ceilHash = hashString('ramp.tex.ceiling');
  const corbelCeiling = makePbrSpec(size, size, 3, 12, (u, v, rgb) => {
    const n = fbmTiled(seed, ceilHash, u, v, 8);
    const fine = tiledNoise2D(seed, ceilHash ^ 0x3b, u, v, 24);
    const blockU = (u * 3) % 1;
    const blockV = (v * 4) % 1;
    const isSeam = blockU < 0.028 || blockV < 0.032;

    if (isSeam) {
      rgb[0] = 52;
      rgb[1] = 45;
      rgb[2] = 38;
      return { roughness: 0.98, height: 0.12 };
    }

    const tone = 0.84 + (n - 0.5) * 0.24 + (fine - 0.5) * 0.1;
    rgb[0] = 112 * tone;
    rgb[1] = 96 * tone;
    rgb[2] = 76 * tone;
    return {
      roughness: 0.9 + fine * 0.08,
      height: 0.58 + n * 0.26,
    };
  });

  // 2. Weathered terracotta clay for broken jars & amphorae
  const clayHash = hashString('ramp.tex.clay');
  const terracottaClay = makePbrSpec(size, size, 2, 2, (u, v, rgb) => {
    const n = fbmTiled(seed, clayHash, u, v, 8);
    const rib = 0.5 + 0.5 * Math.sin(v * Math.PI * 2 * 18);
    const dust = n > 0.66 ? (n - 0.66) * 1.6 : 0;
    const tone = 0.86 + rib * 0.12 + (n - 0.5) * 0.16;
    rgb[0] = (158 * tone) * (1 - dust) + 194 * dust;
    rgb[1] = (88 * tone) * (1 - dust) + 166 * dust;
    rgb[2] = (56 * tone) * (1 - dust) + 124 * dust;
    return {
      roughness: 0.86 + dust * 0.1,
      height: 0.42 + rib * 0.34 + n * 0.18,
    };
  });

  // 6. Hammered polished yellow gold for wall rayed sun discs & relief accents
  const goldHash = hashString('ramp.tex.gold');
  const hammeredGold = makePbrSpec(size, size, 2, 2, (u, v, rgb) => {
    const dimple = fbmTiled(seed, goldHash, u, v, 14);
    const scratch = tiledNoise2D(seed, goldHash ^ 0x77, u * 4, v * 0.5, 16);
    const warm = 0.92 + dimple * 0.14 + (scratch - 0.5) * 0.06;
    rgb[0] = 236 * warm;
    rgb[1] = 182 * warm;
    rgb[2] = 66 * warm;
    return {
      roughness: 0.22 + dimple * 0.16 + scratch * 0.05,
      height: 0.48 + dimple * 0.38,
    };
  });

  return {
    corbelCeiling,
    terracottaClay,
    hammeredGold,
  };
}

/** Generates all deterministic PBR texture sets for Area 3 (The entry ramp). */
export function createRampTextureAtlas(seed: number, tier: RampTier): RampTextureAtlas {
  const specs = makeRampTextureSpecs(seed, tier);
  return assembleRampTextureAtlas(
    buildPbrSetFromSpec(specs.corbelCeiling),
    buildPbrSetFromSpec(specs.terracottaClay),
    buildPbrSetFromSpec(specs.hammeredGold),
  );
}

/**
 * Time-sliced counterpart to `createRampTextureAtlas` (Ruling 538az Item 3):
 * yields every 64 rows inside each procedural PBR texture set and between sets
 * so building Entry Ramp in the background never blocks a single playable frame.
 * Produces bit-for-bit identical textures.
 */
export async function createRampTextureAtlasAsync(
  seed: number,
  tier: RampTier,
  yieldFrame: () => Promise<void>,
): Promise<RampTextureAtlas> {
  const specs = makeRampTextureSpecs(seed, tier);
  const corbelCeiling = await buildPbrSetFromSpecAsync(specs.corbelCeiling, yieldFrame);
  await yieldFrame();
  const terracottaClay = await buildPbrSetFromSpecAsync(specs.terracottaClay, yieldFrame);
  await yieldFrame();
  const hammeredGold = await buildPbrSetFromSpecAsync(specs.hammeredGold, yieldFrame);
  return assembleRampTextureAtlas(
    corbelCeiling,
    terracottaClay,
    hammeredGold,
  );
}
