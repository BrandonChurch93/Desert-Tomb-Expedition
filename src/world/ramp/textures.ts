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
  readonly limestoneFloor: RampPbrTextureSet;
  readonly corbelCeiling: RampPbrTextureSet;
  readonly hieroglyphWall: RampPbrTextureSet;
  readonly sandDrift: RampPbrTextureSet;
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
  limestoneFloor: RampPbrTextureSet,
  corbelCeiling: RampPbrTextureSet,
  hieroglyphWall: RampPbrTextureSet,
  sandDrift: RampPbrTextureSet,
  terracottaClay: RampPbrTextureSet,
  hammeredGold: RampPbrTextureSet,
): RampTextureAtlas {
  const sets = [
    limestoneFloor,
    corbelCeiling,
    hieroglyphWall,
    sandDrift,
    terracottaClay,
    hammeredGold,
  ];
  const totalBytes = sets.reduce((acc, s) => acc + s.byteSize, 0);

  return {
    limestoneFloor,
    corbelCeiling,
    hieroglyphWall,
    sandDrift,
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

  // 1. Dressed limestone flagstones (1.5 x 1.0 m staggered courses) with drifted sand in mortar joints
  const floorHash = hashString('ramp.tex.floor');
  const limestoneFloor = makePbrSpec(size, size, 3, 14, (u, v, rgb) => {
    const rows = 4;
    const cols = 2;
    const rowIdx = Math.floor(v * rows);
    const uShift = (u + (rowIdx % 2) * 0.5) % 1;
    const cellU = (uShift * cols) % 1;
    const cellV = (v * rows) % 1;
    const tileId = rowIdx * 11 + Math.floor(uShift * cols);
    const tileVar = toUnit(hashInts(seed, floorHash, tileId)) * 0.14 - 0.07;
    const n = fbmTiled(seed, floorHash, u, v, 8);
    const fine = tiledNoise2D(seed, floorHash ^ 0x99, u, v, 32);

    const jointDist = Math.min(cellU, 1 - cellU, cellV * 0.55, (1 - cellV) * 0.55);
    const isJoint = jointDist < 0.03;
    const isBevel = !isJoint && jointDist < 0.065;

    if (isJoint) {
      // Pale drifted desert sand filling recessed joints
      const sand = 0.88 + fine * 0.14;
      rgb[0] = 202 * sand;
      rgb[1] = 172 * sand;
      rgb[2] = 126 * sand;
      return { roughness: 0.96, height: 0.16 + fine * 0.08 };
    }

    // Subtle grit and worn sandstone patina
    const bevelDarken = isBevel ? 0.92 : 1.0;
    const tone = (0.9 + tileVar + (n - 0.5) * 0.2 + (fine - 0.5) * 0.08) * bevelDarken;
    rgb[0] = 174 * tone;
    rgb[1] = 148 * tone;
    rgb[2] = 112 * tone;
    return {
      roughness: 0.86 + (1 - n) * 0.1,
      height: (isBevel ? 0.45 : 0.68) + n * 0.22 + fine * 0.06,
    };
  });

  // 2. Weathered dark limestone for stepped corbelled stone ceiling & lintel courses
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

  // 3. Painted corridor walls: top blue star band, upper sun/scorpion register,
  //    middle carved hieroglyph & standing figure frieze, lower red/gold/blue star dado, flaked plaster
  const wallHash = hashString('ramp.tex.wall');
  const hieroglyphWall = makePbrSpec(size, size, 8, 1, (u, v, rgb) => {
    const n = fbmTiled(seed, wallHash, u, v, 8);
    const flake = tiledNoise2D(seed, wallHash ^ 0x55, u, v, 18);
    const fine = tiledNoise2D(seed, wallHash ^ 0x71, u, v, 32);

    // Lower dado (v < 0.24): deep blue with gold stars topped by red and gold stripes
    if (v < 0.24) {
      const shade = 0.88 + n * 0.22;
      if (v > 0.205) {
        // Gold dividing stripe
        rgb[0] = 224 * shade;
        rgb[1] = 176 * shade;
        rgb[2] = 66 * shade;
        return { roughness: 0.4, height: 0.74 };
      }
      if (v > 0.155) {
        // Carnelian red band
        rgb[0] = 142 * shade;
        rgb[1] = 40 * shade;
        rgb[2] = 30 * shade;
        return { roughness: 0.82, height: 0.6 };
      }
      if (v > 0.135) {
        // Narrow gold trim
        rgb[0] = 216 * shade;
        rgb[1] = 168 * shade;
        rgb[2] = 64 * shade;
        return { roughness: 0.42, height: 0.7 };
      }
      // Deep blue star base band
      const sx = (u * 8) % 1 - 0.5;
      const sy = (v / 0.135) - 0.5;
      if (Math.hypot(sx, sy) < 0.11) {
        rgb[0] = 232 * shade;
        rgb[1] = 184 * shade;
        rgb[2] = 72 * shade;
        return { roughness: 0.36, height: 0.76 };
      }
      rgb[0] = 20 * shade;
      rgb[1] = 40 * shade;
      rgb[2] = 76 * shade;
      return { roughness: 0.84, height: 0.52 + n * 0.12 };
    }

    // Top blue star band (v > 0.90)
    if (v > 0.9) {
      const shade = 0.82 + n * 0.24;
      if (v < 0.918) {
        // Gold top border line
        rgb[0] = 218 * shade;
        rgb[1] = 170 * shade;
        rgb[2] = 64 * shade;
        return { roughness: 0.4, height: 0.72 };
      }
      const sx = (u * 10) % 1 - 0.5;
      const sy = ((v - 0.918) / 0.082) - 0.5;
      if (Math.hypot(sx, sy) < 0.13) {
        rgb[0] = 234 * shade;
        rgb[1] = 188 * shade;
        rgb[2] = 74 * shade;
        return { roughness: 0.34, height: 0.78 };
      }
      rgb[0] = 18 * shade;
      rgb[1] = 36 * shade;
      rgb[2] = 70 * shade;
      return { roughness: 0.84, height: 0.52 };
    }

    // Chipped/flaked plaster patches exposing pale limestone underneath
    if (flake > 0.91) {
      const stone = 0.9 + fine * 0.14;
      rgb[0] = 166 * stone;
      rgb[1] = 144 * stone;
      rgb[2] = 110 * stone;
      return { roughness: 0.92, height: 0.24 };
    }

    // Subtle soot darkening near upper-middle torch height
    const soot = v > 0.7 ? 1.0 - (v - 0.7) * 0.65 : 1.0;

    // Middle register (0.24 .. 0.72): painted standing figures & carved hieroglyph columns
    const figCellU = (u * 3) % 1;
    const figIdx = Math.floor(u * 3);
    if (v >= 0.28 && v <= 0.7) {
      const dx = Math.abs(figCellU - 0.5);
      const isRobe = v < 0.55 && dx < 0.14 + (0.55 - v) * 0.18;
      const isShoulders = v >= 0.55 && v < 0.61 && dx < 0.17;
      const isHead = v >= 0.61 && v < 0.665 && dx < 0.075;
      const isCrown = v >= 0.665 && v < 0.7 && dx < 0.09;

      if (isCrown) {
        rgb[0] = 228 * soot;
        rgb[1] = 180 * soot;
        rgb[2] = 68 * soot;
        return { roughness: 0.38, height: 0.8 };
      }
      if (isHead) {
        rgb[0] = 168 * soot;
        rgb[1] = 112 * soot;
        rgb[2] = 74 * soot;
        return { roughness: 0.78, height: 0.74 };
      }
      if (isRobe || isShoulders) {
        const shade = (0.86 + n * 0.22) * soot;
        if (figIdx === 0) {
          // Carnelian red robe
          rgb[0] = 148 * shade;
          rgb[1] = 42 * shade;
          rgb[2] = 32 * shade;
        } else if (figIdx === 1) {
          // Lapis blue robe
          rgb[0] = 32 * shade;
          rgb[1] = 64 * shade;
          rgb[2] = 122 * shade;
        } else {
          // Ochre-white linen robe with teal collar
          if (isShoulders) {
            rgb[0] = 34 * shade;
            rgb[1] = 108 * shade;
            rgb[2] = 96 * shade;
          } else {
            rgb[0] = 204 * shade;
            rgb[1] = 186 * shade;
            rgb[2] = 148 * shade;
          }
        }
        return { roughness: 0.78, height: 0.72 };
      }

      // Vertical incised hieroglyph marks between figures
      const glyphBand = figCellU < 0.16 || figCellU > 0.84;
      if (glyphBand) {
        const gx = Math.floor(u * 24);
        const gy = Math.floor(v * 18);
        const glyphBit = toUnit(hashInts(seed, wallHash ^ 0x33, gx, gy));
        const localX = (u * 24) % 1;
        const localY = (v * 18) % 1;
        const carved =
          glyphBit > 0.42 &&
          localX > 0.2 &&
          localX < 0.8 &&
          localY > 0.22 &&
          localY < 0.78;
        if (carved) {
          const gShade = (0.76 + fine * 0.16) * soot;
          rgb[0] = 96 * gShade;
          rgb[1] = 74 * gShade;
          rgb[2] = 48 * gShade;
          return { roughness: 0.9, height: 0.28 };
        }
      }
    }

    // Upper register (0.74 .. 0.88): dark-blue painted scorpion silhouettes
    if (v >= 0.74 && v <= 0.87) {
      const scU = (u * 2) % 1 - 0.5;
      const scV = (v - 0.805) * 6.5;
      const inBody = Math.abs(scU) < 0.14 && Math.abs(scV) < 0.18;
      const inTail = scU > 0.1 && scU < 0.24 && Math.abs(scV - 0.22) < 0.1;
      const inClaw = scU < -0.1 && scU > -0.24 && Math.abs(Math.abs(scV) - 0.16) < 0.08;
      if (inBody || inTail || inClaw) {
        rgb[0] = 28 * soot;
        rgb[1] = 46 * soot;
        rgb[2] = 84 * soot;
        return { roughness: 0.82, height: 0.64 };
      }
    }

    // Ochre plaster ground
    const tone = (0.86 + (n - 0.5) * 0.24 + (fine - 0.5) * 0.08) * soot;
    rgb[0] = 162 * tone;
    rgb[1] = 132 * tone;
    rgb[2] = 88 * tone;
    return {
      roughness: 0.84 + fine * 0.1,
      height: 0.54 + n * 0.16,
    };
  });

  // 4. Wind-rippled pale desert sand drifts
  const sandHash = hashString('ramp.tex.sand');
  const sandDrift = makePbrSpec(size, size, 2, 10, (u, v, rgb) => {
    const n = fbmTiled(seed, sandHash, u, v, 8);
    const sparkle = tiledNoise2D(seed, sandHash ^ 0x67, u, v, 32);
    const ripple = 0.5 + 0.5 * Math.sin((u * 14 + n * 1.4) * Math.PI * 2);
    const tone = 0.88 + ripple * 0.14 + (sparkle - 0.5) * 0.06;
    rgb[0] = 204 * tone;
    rgb[1] = 170 * tone;
    rgb[2] = 120 * tone;
    return {
      roughness: 0.94 + (1 - sparkle) * 0.05,
      height: 0.35 + ripple * 0.45 + n * 0.15,
    };
  });

  // 5. Weathered terracotta clay for broken jars & amphorae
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
    limestoneFloor,
    corbelCeiling,
    hieroglyphWall,
    sandDrift,
    terracottaClay,
    hammeredGold,
  };
}

/** Generates all deterministic PBR texture sets for Area 3 (The entry ramp). */
export function createRampTextureAtlas(seed: number, tier: RampTier): RampTextureAtlas {
  const specs = makeRampTextureSpecs(seed, tier);
  return assembleRampTextureAtlas(
    buildPbrSetFromSpec(specs.limestoneFloor),
    buildPbrSetFromSpec(specs.corbelCeiling),
    buildPbrSetFromSpec(specs.hieroglyphWall),
    buildPbrSetFromSpec(specs.sandDrift),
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
  const limestoneFloor = await buildPbrSetFromSpecAsync(specs.limestoneFloor, yieldFrame);
  await yieldFrame();
  const corbelCeiling = await buildPbrSetFromSpecAsync(specs.corbelCeiling, yieldFrame);
  await yieldFrame();
  const hieroglyphWall = await buildPbrSetFromSpecAsync(specs.hieroglyphWall, yieldFrame);
  await yieldFrame();
  const sandDrift = await buildPbrSetFromSpecAsync(specs.sandDrift, yieldFrame);
  await yieldFrame();
  const terracottaClay = await buildPbrSetFromSpecAsync(specs.terracottaClay, yieldFrame);
  await yieldFrame();
  const hammeredGold = await buildPbrSetFromSpecAsync(specs.hammeredGold, yieldFrame);
  return assembleRampTextureAtlas(
    limestoneFloor,
    corbelCeiling,
    hieroglyphWall,
    sandDrift,
    terracottaClay,
    hammeredGold,
  );
}
