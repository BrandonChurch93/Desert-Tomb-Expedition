// Deterministic procedural PBR & volumetric alpha textures for Area 9 (The escape).
// Uses hashInts / hashString / toUnit from src/core/random.ts only (zero Math.random, zero external URLs).
// Creates THREE.CanvasTexture in browser environments and THREE.DataTexture with identical RGBA bytes
// in headless Node/Vitest so visual output and tests are 100% deterministic.

import * as THREE from 'three';
import { hashInts, hashString, toUnit } from '../../core/random';
import { commitRgbaToTexture, fillRowsBudgeted } from '../../core/deferUpload';
import { getEscapeTierConfig, type EscapeTier } from './spec';

export interface EscapePbrTextureSet {
  readonly map: THREE.Texture;
  readonly roughnessMap: THREE.Texture;
  readonly bumpMap: THREE.Texture;
  readonly byteSize: number;
}

export interface EscapeTextureAtlas {
  readonly desertSand: EscapePbrTextureSet;
  readonly crackedSandstone: EscapePbrTextureSet;
  readonly starCeilingChunk: EscapePbrTextureSet;
  readonly gildedKing: EscapePbrTextureSet;
  readonly sandCurtain: THREE.Texture;
  readonly dustHaze: THREE.Texture;
  readonly daylightShaft: THREE.Texture;
  readonly totalBytes: number;
  readonly dispose: () => void;
}

function clampByte(v: number): number {
  return v <= 0 ? 0 : v >= 255 ? 255 : Math.round(v);
}

/** Smooth 2D value noise tiled on [0, periodX) x [0, periodY) using stateless integer hashing. */
function tiledNoise2DAniso(
  seed: number,
  streamHash: number,
  u: number,
  v: number,
  periodX: number,
  periodY: number,
): number {
  const x = u * periodX;
  const y = v * periodY;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);

  const ix0 = ((x0 % periodX) + periodX) % periodX;
  const iy0 = ((y0 % periodY) + periodY) % periodY;
  const ix1 = (ix0 + 1) % periodX;
  const iy1 = (iy0 + 1) % periodY;

  const n00 = toUnit(hashInts(seed, streamHash, ix0, iy0));
  const n10 = toUnit(hashInts(seed, streamHash, ix1, iy0));
  const n01 = toUnit(hashInts(seed, streamHash, ix0, iy1));
  const n11 = toUnit(hashInts(seed, streamHash, ix1, iy1));

  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

/** 3-octave anisotropically tiled fractal noise in [0, 1] (seamless on [0, 1] in both u and v). */
function fbmTiledAniso(
  seed: number,
  streamHash: number,
  u: number,
  v: number,
  periodX: number,
  periodY: number,
): number {
  const n1 = tiledNoise2DAniso(seed, streamHash, u, v, periodX, periodY);
  const n2 = tiledNoise2DAniso(seed, streamHash ^ 0x2f6e2b1, u, v, periodX * 2, periodY * 2);
  const n3 = tiledNoise2DAniso(seed, streamHash ^ 0x517cc1b, u, v, periodX * 4, periodY * 4);
  return n1 * 0.58 + n2 * 0.28 + n3 * 0.14;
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
  wrapS: THREE.Wrapping = THREE.RepeatWrapping,
  wrapT: THREE.Wrapping = THREE.RepeatWrapping,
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

  tex.wrapS = wrapS;
  tex.wrapT = wrapT;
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
  fillPixel: (
    u: number,
    v: number,
    outAlbedo: [number, number, number],
  ) => { roughness: number; height: number },
): EscapePbrTextureSet {
  const pixelCount = width * height;
  const albedoBytes = new Uint8Array(pixelCount * 4);
  const roughBytes = new Uint8Array(pixelCount * 4);
  const bumpBytes = new Uint8Array(pixelCount * 4);
  const rgb: [number, number, number] = [0, 0, 0];

  const map = createTextureFromRgba(albedoBytes, width, height, THREE.SRGBColorSpace, repeatX, repeatY);
  const roughnessMap = createTextureFromRgba(roughBytes, width, height, THREE.NoColorSpace, repeatX, repeatY);
  const bumpMap = createTextureFromRgba(bumpBytes, width, height, THREE.NoColorSpace, repeatX, repeatY);

  fillRowsBudgeted(
    height,
    (y) => {
      const v = y / height;
      for (let x = 0; x < width; x++) {
        const u = x / width;
        const { roughness, height: h } = fillPixel(u, v, rgb);
        const i = (y * width + x) * 4;

        albedoBytes[i] = clampByte(rgb[0]);
        albedoBytes[i + 1] = clampByte(rgb[1]);
        albedoBytes[i + 2] = clampByte(rgb[2]);
        albedoBytes[i + 3] = 255;

        const rByte = clampByte(roughness * 255);
        roughBytes[i] = rByte;
        roughBytes[i + 1] = rByte;
        roughBytes[i + 2] = rByte;
        roughBytes[i + 3] = 255;

        const hByte = clampByte(h * 255);
        bumpBytes[i] = hByte;
        bumpBytes[i + 1] = hByte;
        bumpBytes[i + 2] = hByte;
        bumpBytes[i + 3] = 255;
      }
    },
    () => {
      commitRgbaToTexture(map, albedoBytes, width, height);
      commitRgbaToTexture(roughnessMap, roughBytes, width, height);
      commitRgbaToTexture(bumpMap, bumpBytes, width, height);
    },
  );

  return {
    map,
    roughnessMap,
    bumpMap,
    byteSize: pixelCount * 4 * 3,
  };
}

function buildRgbaTexture(
  width: number,
  height: number,
  repeatX: number,
  repeatY: number,
  wrapS: THREE.Wrapping,
  wrapT: THREE.Wrapping,
  fillPixel: (u: number, v: number, outRgba: [number, number, number, number]) => void,
): { texture: THREE.Texture; byteSize: number } {
  const pixelCount = width * height;
  const bytes = new Uint8Array(pixelCount * 4);
  const rgba: [number, number, number, number] = [0, 0, 0, 0];
  const texture = createTextureFromRgba(bytes, width, height, THREE.SRGBColorSpace, repeatX, repeatY, wrapS, wrapT);

  fillRowsBudgeted(
    height,
    (y) => {
      const v = y / height;
      for (let x = 0; x < width; x++) {
        const u = x / width;
        fillPixel(u, v, rgba);
        const i = (y * width + x) * 4;
        bytes[i] = clampByte(rgba[0]);
        bytes[i + 1] = clampByte(rgba[1]);
        bytes[i + 2] = clampByte(rgba[2]);
        bytes[i + 3] = clampByte(rgba[3]);
      }
    },
    () => {
      commitRgbaToTexture(texture, bytes, width, height);
    },
  );

  return {
    texture,
    byteSize: pixelCount * 4,
  };
}

export function createEscapeTextureAtlas(seed: number, tier: EscapeTier): EscapeTextureAtlas {
  const { textureSize } = getEscapeTierConfig(tier);
  const s = textureSize;

  const hSand = hashString('escape.tex.desertSand');
  const hStone = hashString('escape.tex.crackedSandstone');
  const hCeiling = hashString('escape.tex.starCeilingChunk');
  const hGold = hashString('escape.tex.gildedKing');
  const hCurtain = hashString('escape.tex.sandCurtain');
  const hDust = hashString('escape.tex.dustHaze');
  const hShaft = hashString('escape.tex.daylightShaft');

  // 1. Sculpted wind-rippled desert sand & limestone dust (warm weathered ochre,
  //    less saturated so torchlit Area 7 floor reads as dusty tomb sand instead of flat orange)
  const desertSand = buildPbrSet(s, s, 5, 10, (u, v, out) => {
    const warp = fbmTiled(seed, hSand, u, v, 4) * 0.16;
    const ripple = 0.5 + 0.5 * Math.sin((v * 14 + warp * 8) * Math.PI * 2);
    const grain = tiledNoise2D(seed, hSand ^ 0x91e10da, u, v, 32);
    const fine = fbmTiled(seed, hSand ^ 0x3c6ef35, u, v, 8);
    const tone = 0.72 + ripple * 0.22 + (grain - 0.5) * 0.12 + (fine - 0.5) * 0.14;
    out[0] = 176 * tone;
    out[1] = 154 * tone;
    out[2] = 124 * tone;
    return {
      roughness: 0.90 + (1 - ripple) * 0.07 + grain * 0.03,
      height: 0.20 + ripple * 0.60 + grain * 0.2,
    };
  });

  // 2. Cracked weathered sandstone rubble & boulders (#877259 with deep dark fissures)
  const crackedSandstone = buildPbrSet(s, s, 2, 2, (u, v, out) => {
    const strata = 0.5 + 0.5 * Math.sin((v * 6 + fbmTiled(seed, hStone, u, v, 4) * 0.9) * Math.PI * 2);
    const baseN = fbmTiled(seed, hStone ^ 0x1b87359, u, v, 6);
    const crackField = Math.abs(fbmTiled(seed, hStone ^ 0x5f35649, u, v, 8) - 0.5);
    const crackMask = crackField < 0.028 ? 1 - crackField / 0.028 : 0;
    const chalk = crackField > 0.028 && crackField < 0.055 ? 0.12 : 0;

    const shade = (0.76 + strata * 0.16 + baseN * 0.14 + chalk) * (1 - crackMask * 0.62);
    out[0] = 148 * shade;
    out[1] = 124 * shade;
    out[2] = 96 * shade;
    return {
      roughness: 0.86 + crackMask * 0.12 + (1 - baseN) * 0.06,
      height: Math.max(0.05, 0.58 + strata * 0.18 + baseN * 0.18 - crackMask * 0.55),
    };
  });

  // 3. Painted ceiling chunk: rich Egyptian lapis-indigo + crisp gold 5-pt stars + pale limestone fractures
  const starCeilingChunk = buildPbrSet(s, s, 1, 1, (u, v, out) => {
    const edgeDist = Math.min(u, 1 - u, v, 1 - v);
    const chipNoise = fbmTiled(seed, hCeiling ^ 0x22a4e11, u, v, 6);
    const isPlaster = edgeDist < 0.14 + chipNoise * 0.16;

    if (isPlaster) {
      const pTone = 0.85 + chipNoise * 0.22;
      out[0] = 222 * pTone;
      out[1] = 206 * pTone;
      out[2] = 178 * pTone;
      return { roughness: 0.92, height: 0.35 + chipNoise * 0.2 };
    }

    // 4x4 grid of bold gold 5-pointed stars on rich lapis indigo
    const gx = (u * 4) % 1 - 0.5;
    const gy = (v * 4) % 1 - 0.5;
    const r = Math.hypot(gx, gy);
    const ang = Math.atan2(gy, gx);
    const starRadius = 0.17 + 0.08 * Math.cos(ang * 5);
    const isStar = r < starRadius;

    if (isStar) {
      out[0] = 252;
      out[1] = 206;
      out[2] = 86;
      return { roughness: 0.28, height: 0.82 };
    }

    const blueTone = 0.84 + chipNoise * 0.24;
    out[0] = 38 * blueTone;
    out[1] = 68 * blueTone;
    out[2] = 136 * blueTone;
    return { roughness: 0.78, height: 0.55 + chipNoise * 0.12 };
  });

  // 4. Hammered gold with lapis / carnelian / turquoise scale inlay for toppled kings
  const gildedKing = buildPbrSet(s, s, 2, 3, (u, v, out) => {
    const band = Math.floor(v * 10);
    const scratch = fbmTiled(seed, hGold, u, v, 12);
    const scaleX = ((u * 8 + (band % 2) * 0.5) % 1) - 0.5;
    const scaleY = (v * 10) % 1;
    const inScale = scaleX * scaleX * 2.2 + (scaleY - 0.35) * (scaleY - 0.35) < 0.22;

    if (inScale && band % 3 === 1) {
      // Lapis blue inlay
      out[0] = 28;
      out[1] = 64;
      out[2] = 132;
      return { roughness: 0.42, height: 0.48 };
    }
    if (inScale && band % 3 === 2) {
      // Carnelian red inlay
      out[0] = 148;
      out[1] = 38;
      out[2] = 28;
      return { roughness: 0.44, height: 0.48 };
    }

    // Rich hammered yellow gold (#F2C14E)
    const gTone = 0.88 + scratch * 0.18;
    out[0] = 242 * gTone;
    out[1] = 193 * gTone;
    out[2] = 78 * gTone;
    return { roughness: 0.2 + scratch * 0.16, height: 0.65 + scratch * 0.25 };
  });

  // 5. Pouring sand curtain: volumetric cascading sand filaments with feathered Gaussian dust edges
  const sandCurtainRes = buildRgbaTexture(
    s,
    s,
    1,
    2,
    THREE.ClampToEdgeWrapping,
    THREE.RepeatWrapping,
    (u, v, out) => {
      const du = Math.abs(Math.min(1, Math.max(0, u)) - 0.5) * 2;
      // Wide feathered outer dust halo reaching strict 0 well before quad edge (zero ribbon seam)
      const outerFade = du >= 0.94 ? 0 : Math.pow(1 - Math.pow(du / 0.94, 2.2), 1.35);
      const dustEnvelope = Math.exp(-du * du * 2.5) * outerFade;
      // Fuller multi-strand inner cascade core for silky sunlit volume (SR3 12)
      const coreEnvelope = Math.exp(-du * du * 6.8) * outerFade;

      const warpU = (fbmTiledAniso(seed, hCurtain ^ 0x31a9, u, v, 8, 2) - 0.5) * 0.11;
      const streaks = fbmTiledAniso(seed, hCurtain, u + warpU, v, 43, 4);
      const fineFall = tiledNoise2DAniso(seed, hCurtain ^ 0x6b22c1, u, v, 134, 45);
      const grainFall = tiledNoise2DAniso(seed, hCurtain ^ 0x4e7a, u + warpU * 0.5, v, 640, 240);
      const wispBreakup = fbmTiledAniso(seed, hCurtain ^ 0x94d3, u, v, 19, 7);
      // Multi-frequency braided vertical sand filaments catching desert sunlight down the cascade
      const braidWide = 0.5 + 0.5 * Math.sin(((u + warpU * 0.9) * 7.0 + streaks * 0.85) * Math.PI * 2);
      const braidFine = 0.5 + 0.5 * Math.sin(((u - warpU * 0.7) * 16.0 + fineFall * 0.95) * Math.PI * 2);
      const braidMix = braidWide * 0.64 + braidFine * 0.36;
      const filamentBoost = 0.40 + braidMix * 0.60;

      const coreFilaments =
        coreEnvelope * filamentBoost * (0.44 + streaks * 0.42 + fineFall * 0.22 + grainFall * 0.18);
      const outerDustVeil =
        dustEnvelope * (0.20 + wispBreakup * 0.46 + fineFall * 0.16 + grainFall * 0.10);
      const density = Math.min(1, coreFilaments * 0.88 + outerDustVeil * 0.58);

      // Sunlit ivory-gold sand threads contrasting over warm golden-ochre shadow troughs (SR3 12)
      const coreLit = Math.min(
        1,
        Math.pow(
          Math.max(0, coreEnvelope * (0.34 + braidMix * 0.44 + streaks * 0.28 + grainFall * 0.18)),
          1.15,
        ),
      );
      out[0] = Math.round(186 + coreLit * 68);
      out[1] = Math.round(138 + coreLit * 100);
      out[2] = Math.round(78 + coreLit * 120);
      out[3] = Math.min(255, Math.round(density * 244));
    },
  );

  // 6. Billowing collapse dust/haze sheet alpha (turbulent golden-ochre plumes, soft radial falloff)
  const dustHazeRes = buildRgbaTexture(
    s,
    s,
    1,
    1,
    THREE.ClampToEdgeWrapping,
    THREE.ClampToEdgeWrapping,
    (u, v, out) => {
      const dx = (u - 0.5) * 2;
      const dy = (v - 0.52) * 2;
      const radial = Math.max(0, 1 - Math.hypot(dx * 0.96, dy * 1.04));
      // Domain-warped multi-octave billowing cloud puffs
      const warpX = (fbmTiled(seed, hDust ^ 0x19, u, v, 3) - 0.5) * 0.24;
      const warpY = (fbmTiled(seed, hDust ^ 0x37, u, v, 3) - 0.5) * 0.24;
      const billow = fbmTiled(seed, hDust, u + warpX, v + warpY, 5);
      const puff = Math.max(0, Math.min(1, (billow - 0.18) * 1.45));
      const edgeMask = Math.pow(radial, 1.35);
      const alpha = edgeMask * (0.30 + puff * 0.85);
      // Luminous torchlit cream-sand crests over warm ochre troughs (SR3 12)
      const lit = Math.min(1, puff * 0.78 + (1 - v) * 0.22);
      out[0] = Math.round(196 + lit * 59);
      out[1] = Math.round(156 + lit * 78);
      out[2] = Math.round(104 + lit * 82);
      out[3] = Math.min(255, Math.round(alpha * 255));
    },
  );

  // 7. Blinding warm canyon-mouth daylight rescue shaft gradient
  const daylightShaftRes = buildRgbaTexture(
    s,
    s,
    1,
    1,
    THREE.ClampToEdgeWrapping,
    THREE.ClampToEdgeWrapping,
    (u, v, out) => {
      const sideFade = Math.sin(Math.min(1, Math.max(0, u)) * Math.PI);
      // Brightest near top/source (v ~ 1), fading softly toward floor (v ~ 0)
      const verticalFade = Math.pow(Math.min(1, Math.max(0, v)), 0.72) * Math.min(1, (1 - v) * 6);
      const rays = 0.78 + 0.22 * fbmTiled(seed, hShaft, u * 2, v * 0.4, 6);
      const alpha = Math.pow(sideFade, 1.35) * verticalFade * rays;
      out[0] = 255;
      out[1] = 232;
      out[2] = 182;
      out[3] = Math.min(255, alpha * 245);
    },
  );

  const totalBytes =
    desertSand.byteSize +
    crackedSandstone.byteSize +
    starCeilingChunk.byteSize +
    gildedKing.byteSize +
    sandCurtainRes.byteSize +
    dustHazeRes.byteSize +
    daylightShaftRes.byteSize;

  return {
    desertSand,
    crackedSandstone,
    starCeilingChunk,
    gildedKing,
    sandCurtain: sandCurtainRes.texture,
    dustHaze: dustHazeRes.texture,
    daylightShaft: daylightShaftRes.texture,
    totalBytes,
    dispose: () => {
      desertSand.map.dispose();
      desertSand.roughnessMap.dispose();
      desertSand.bumpMap.dispose();
      crackedSandstone.map.dispose();
      crackedSandstone.roughnessMap.dispose();
      crackedSandstone.bumpMap.dispose();
      starCeilingChunk.map.dispose();
      starCeilingChunk.roughnessMap.dispose();
      starCeilingChunk.bumpMap.dispose();
      gildedKing.map.dispose();
      gildedKing.roughnessMap.dispose();
      gildedKing.bumpMap.dispose();
      sandCurtainRes.texture.dispose();
      dustHazeRes.texture.dispose();
      daylightShaftRes.texture.dispose();
    },
  };
}
