// Deterministic procedural PBR textures (albedo, roughness, bump) for Area 4a (The side room / treasury).
// Uses hashInts / hashString / toUnit from src/core/random.ts only (zero Math.random, zero external URLs).
// Creates THREE.CanvasTexture in browser environments and THREE.DataTexture with identical RGBA bytes
// in headless Node/Vitest so visual output and unit tests are 100% deterministic.

import * as THREE from 'three';
import { hashInts, hashString, toUnit } from '../../core/random';
import { TREASURY_TIER_CONFIG, type TreasuryTier } from './spec';

export interface PbrTextureSet {
  readonly map: THREE.Texture;
  readonly roughnessMap: THREE.Texture;
  readonly bumpMap: THREE.Texture;
  readonly byteSize: number;
}

export interface TreasuryTextureAtlas {
  readonly limestoneFloor: PbrTextureSet;
  readonly carvedReliefWall: PbrTextureSet;
  readonly roughRockCeiling: PbrTextureSet;
  readonly chestWood: PbrTextureSet;
  readonly clayAmphora: PbrTextureSet;
  readonly hammeredGold: PbrTextureSet;
  readonly patinatedBronze: PbrTextureSet;
  readonly chestCloth: PbrTextureSet;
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
  channelSizes?: { readonly roughness?: number; readonly bump?: number },
): PbrTextureSet {
  const count = width * height;
  const albedo = new Uint8Array(count * 4);
  const roughW = channelSizes?.roughness ?? width;
  const roughH = channelSizes?.roughness ?? height;
  const bumpW = channelSizes?.bump ?? width;
  const bumpH = channelSizes?.bump ?? height;
  const rough = new Uint8Array(roughW * roughH * 4);
  const bump = new Uint8Array(bumpW * bumpH * 4);
  const rgb: [number, number, number] = [0, 0, 0];

  const sameRough = roughW === width && roughH === height;
  const sameBump = bumpW === width && bumpH === height;

  for (let y = 0; y < height; y++) {
    const v = y / height;
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const { roughness, height: h } = pixelFn(u, v, rgb);
      const idx = (y * width + x) * 4;
      albedo[idx] = clampByte(rgb[0]);
      albedo[idx + 1] = clampByte(rgb[1]);
      albedo[idx + 2] = clampByte(rgb[2]);
      albedo[idx + 3] = 255;

      if (sameRough) {
        const rb = clampByte(roughness * 255);
        rough[idx] = rb;
        rough[idx + 1] = rb;
        rough[idx + 2] = rb;
        rough[idx + 3] = 255;
      }

      if (sameBump) {
        const hb = clampByte(h * 255);
        bump[idx] = hb;
        bump[idx + 1] = hb;
        bump[idx + 2] = hb;
        bump[idx + 3] = 255;
      }
    }
  }

  if (!sameRough) {
    for (let y = 0; y < roughH; y++) {
      const v = y / roughH;
      for (let x = 0; x < roughW; x++) {
        const u = x / roughW;
        const { roughness } = pixelFn(u, v, rgb);
        const idx = (y * roughW + x) * 4;
        const rb = clampByte(roughness * 255);
        rough[idx] = rb;
        rough[idx + 1] = rb;
        rough[idx + 2] = rb;
        rough[idx + 3] = 255;
      }
    }
  }

  if (!sameBump) {
    for (let y = 0; y < bumpH; y++) {
      const v = y / bumpH;
      for (let x = 0; x < bumpW; x++) {
        const u = x / bumpW;
        const { height: h } = pixelFn(u, v, rgb);
        const idx = (y * bumpW + x) * 4;
        const hb = clampByte(h * 255);
        bump[idx] = hb;
        bump[idx + 1] = hb;
        bump[idx + 2] = hb;
        bump[idx + 3] = 255;
      }
    }
  }

  const map = createTextureFromRgba(albedo, width, height, THREE.SRGBColorSpace, repeatX, repeatY);
  const roughnessMap = createTextureFromRgba(rough, roughW, roughH, THREE.NoColorSpace, repeatX, repeatY);
  const bumpMap = createTextureFromRgba(bump, bumpW, bumpH, THREE.NoColorSpace, repeatX, repeatY);

  return {
    map,
    roughnessMap,
    bumpMap,
    byteSize: (count + roughW * roughH + bumpW * bumpH) * 4,
  };
}

/**
 * Generates the complete deterministic PBR texture atlas for Area 4a (treasury).
 * Texture dimensions scale cleanly by tier (`rough`, `preview`, `film`).
 */
export function createTreasuryTextureAtlas(
  seed: number,
  tier: TreasuryTier = 'rough',
): TreasuryTextureAtlas {
  const size = TREASURY_TIER_CONFIG[tier].textureSize;
  const compactPropSize = tier === 'rough' ? Math.min(size, 128) : size;
  const roughOnlySize = tier === 'rough' ? Math.min(size, 128) : size;

  const hFloor = hashString('treasury.tex.floor');
  const hRelief = hashString('treasury.tex.relief');
  const hCeiling = hashString('treasury.tex.ceiling');
  const hWood = hashString('treasury.tex.wood');
  const hClay = hashString('treasury.tex.clay');
  const hGold = hashString('treasury.tex.gold');
  const hBronze = hashString('treasury.tex.bronze');

  // 1. Worn buff limestone flagstone floor with drifted sand in mortar joints
  const limestoneFloor = buildPbrSet(size, size, 4, 3, (u, v, out) => {
    const row = Math.floor(v * 4);
    const uShift = (u + (row % 2) * 0.25) % 1;
    const fu = (uShift * 4) % 1;
    const fv = (v * 4) % 1;
    const joint = fu < 0.035 || fu > 0.965 || fv < 0.04 || fv > 0.96;

    const grain = fbmTiled(seed, hFloor, u, v, 8);
    const grit = tiledNoise2D(seed, hFloor ^ 0x1234, u, v, 24);
    const slabTone = toUnit(hashInts(seed, hFloor, Math.floor(uShift * 4), row)) * 22 - 11;

    if (joint) {
      // Pale drifted sand filling recessed slab seams
      out[0] = 192 + grain * 18;
      out[1] = 166 + grain * 15;
      out[2] = 124 + grain * 12;
      return { roughness: 0.96, height: 0.18 + grit * 0.08 };
    }

    out[0] = 138 + slabTone + grain * 26 + grit * 8;
    out[1] = 119 + slabTone * 0.9 + grain * 22 + grit * 6;
    out[2] = 94 + slabTone * 0.75 + grain * 16 + grit * 5;
    return { roughness: 0.84 + grain * 0.1, height: 0.58 + grain * 0.28 - grit * 0.06 };
  });

  // 2. Carved 6-panel north relief wall: stars, sun disc, carved scorpions + blue/gold painted scorpion
  const carvedReliefWall = buildPbrSet(size, size, 1, 1, (u, v, out) => {
    const grain = fbmTiled(seed, hRelief, u, v, 10);
    const crack = Math.abs(fbmTiled(seed, hRelief ^ 0x9e37, u, v, 6) - 0.5);
    const isCrack = crack < 0.012;

    // 6 panels horizontally across u ∈ [0.06, 0.94], v ∈ [0.12, 0.88]
    const inField = u >= 0.06 && u <= 0.94 && v >= 0.12 && v <= 0.88;
    const pu = (u - 0.06) / 0.88;
    const pv = (v - 0.12) / 0.76;
    const panelIdx = Math.min(5, Math.max(0, Math.floor(pu * 6)));
    const lu = pu * 6 - panelIdx;
    const lv = pv;

    // Base grey-brown carved limestone
    let r = 116 + grain * 24;
    let g = 101 + grain * 20;
    let b = 83 + grain * 16;
    let roughness = 0.86 + grain * 0.08;
    let height = 0.52 + grain * 0.18;

    if (inField) {
      const border = lu < 0.07 || lu > 0.93 || lv < 0.06 || lv > 0.94;
      if (border) {
        r -= 18;
        g -= 16;
        b -= 14;
        height = 0.34;
      } else {
        const dx = lu - 0.5;
        const dy = lv - 0.5;
        const dist = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);

        if (panelIdx === 1) {
          // Carved rayed sun disc
          const rays = Math.cos(angle * 12) * 0.08;
          if (dist < 0.18 || (dist < 0.36 + rays && Math.cos(angle * 12) > 0.45)) {
            r += 22;
            g += 18;
            b += 10;
            height = 0.78;
          }
        } else if (panelIdx === 3) {
          // Highlighted scorpion picked out in deep lapis blue and gold paint
          const body = Math.abs(dx) < 0.12 && Math.abs(dy + 0.05) < 0.22;
          const tail = Math.abs(dx - 0.14 * Math.sin((lv - 0.5) * 6)) < 0.05 && lv > 0.52 && lv < 0.84;
          const claws = Math.abs(Math.abs(dx) - 0.22) < 0.06 && lv > 0.18 && lv < 0.4;
          if (body || tail || claws) {
            const goldEdge = Math.abs(dx) > 0.08 || tail;
            if (goldEdge) {
              r = 224 + grain * 18;
              g = 178 + grain * 14;
              b = 68 + grain * 10;
              roughness = 0.36;
            } else {
              r = 26 + grain * 16;
              g = 58 + grain * 20;
              b = 122 + grain * 24;
              roughness = 0.54;
            }
            height = 0.84;
          }
        } else if (panelIdx === 2 || panelIdx === 4) {
          // Unpainted carved scorpion silhouette
          const body = Math.abs(dx) < 0.11 && Math.abs(dy) < 0.2;
          const claws = Math.abs(Math.abs(dx) - 0.2) < 0.05 && lv > 0.2 && lv < 0.42;
          if (body || claws) {
            r += 14;
            g += 12;
            b += 9;
            height = 0.74;
          }
        } else {
          // Carved star field panels (panels 0 and 5)
          const su = (lu * 3) % 1 - 0.5;
          const sv = (lv * 4) % 1 - 0.5;
          const star = Math.abs(su) + Math.abs(sv) < 0.14;
          if (star) {
            r += 24;
            g += 20;
            b += 12;
            height = 0.76;
          }
        }
      }
    }

    if (isCrack) {
      r *= 0.62;
      g *= 0.62;
      b *= 0.62;
      height = 0.14;
      roughness = 0.95;
    }

    out[0] = r;
    out[1] = g;
    out[2] = b;
    return { roughness, height };
  });

  // 3. Dark rough hewn rock ceiling
  const roughRockCeiling = buildPbrSet(size, size, 3, 2, (u, v, out) => {
    const n1 = fbmTiled(seed, hCeiling, u, v, 6);
    const n2 = fbmTiled(seed, hCeiling ^ 0x7777, u, v, 14);
    const ridge = Math.abs(n1 - 0.5) * 2;
    out[0] = 44 + ridge * 32 + n2 * 14;
    out[1] = 38 + ridge * 27 + n2 * 12;
    out[2] = 33 + ridge * 22 + n2 * 10;
    return { roughness: 0.93 + n2 * 0.06, height: 0.2 + ridge * 0.65 + n2 * 0.15 };
  });

  // 4. Dry aged grey-brown chest wood with plank seams and settled dust
  const chestWood = buildPbrSet(compactPropSize, compactPropSize, 2, 2, (u, v, out) => {
    const plank = (v * 5) % 1;
    const seam = plank < 0.05 || plank > 0.95;
    const grain = fbmTiled(seed, hWood, u * 0.5, v * 4, 8);
    const dust = tiledNoise2D(seed, hWood ^ 0x3333, u, v, 6);
    if (seam) {
      out[0] = 36;
      out[1] = 30;
      out[2] = 24;
      return { roughness: 0.95, height: 0.15 };
    }
    out[0] = 74 + grain * 28 + dust * 16;
    out[1] = 61 + grain * 22 + dust * 14;
    out[2] = 47 + grain * 16 + dust * 12;
    return { roughness: 0.84 + dust * 0.1, height: 0.45 + grain * 0.35 };
  });

  // 5. Cracked orange-brown clay amphorae
  const clayAmphora = buildPbrSet(size, size, 2, 1, (u, v, out) => {
    const n = fbmTiled(seed, hClay, u, v, 8);
    const band = Math.sin(v * Math.PI * 10) * 6;
    const crack = Math.abs(fbmTiled(seed, hClay ^ 0x5555, u, v, 5) - 0.5) < 0.011;
    const topDust = v > 0.65 ? (v - 0.65) * 90 : 0;
    if (crack) {
      out[0] = 62;
      out[1] = 36;
      out[2] = 24;
      return { roughness: 0.96, height: 0.12 };
    }
    out[0] = 148 + n * 28 + band + topDust * 0.6;
    out[1] = 84 + n * 20 + band * 0.6 + topDust * 0.55;
    out[2] = 52 + n * 14 + topDust * 0.45;
    return { roughness: 0.84 + n * 0.1, height: 0.5 + n * 0.3 };
  }, { roughness: roughOnlySize, bump: roughOnlySize });

  // 6. Hammered polished yellow gold (config/look.json gold recipe)
  const hammeredGold = buildPbrSet(compactPropSize, compactPropSize, 2, 2, (u, v, out) => {
    const dimple = fbmTiled(seed, hGold, u, v, 12);
    const scratch = tiledNoise2D(seed, hGold ^ 0x4444, u * 3, v, 16);
    out[0] = 228 + dimple * 22;
    out[1] = 180 + dimple * 22;
    out[2] = 66 + dimple * 16;
    return {
      roughness: 0.18 + dimple * 0.12 + scratch * 0.06,
      height: 0.48 + dimple * 0.34 - scratch * 0.06,
    };
  });

  // 7. Patinated bronze (chest bands, sun disc, spoked wheel, wall sconce)
  const patinatedBronze = buildPbrSet(compactPropSize, compactPropSize, 2, 2, (u, v, out) => {
    const n = fbmTiled(seed, hBronze, u, v, 8);
    const patina = fbmTiled(seed, hBronze ^ 0x8888, u, v, 6);
    const verdigris = patina > 0.68 ? (patina - 0.68) * 2.4 : 0;
    out[0] = 114 + n * 26 - verdigris * 48;
    out[1] = 88 + n * 20 + verdigris * 24;
    out[2] = 52 + n * 14 + verdigris * 32;
    return {
      roughness: 0.36 + n * 0.14 + verdigris * 0.32,
      height: 0.46 + n * 0.32,
    };
  });

  // 8. Fine woven ancient linen lining cloth for hero chest interior (scaled ~1.8 mm thread pitch, S05)
  const hCloth = hashString('chestCloth');
  const chestCloth = buildPbrSet(size, size, 8, 16, (u, v, out) => {
    const warpPhase = u * Math.PI * 16;
    const weftPhase = v * Math.PI * 16;
    const warp = Math.sin(warpPhase) * 0.5 + 0.5;
    const weft = Math.sin(weftPhase) * 0.5 + 0.5;
    const slubU = tiledNoise2D(seed, hCloth ^ 0x1357, u * 0.5, v * 4, 8);
    const slubV = tiledNoise2D(seed, hCloth ^ 0x2468, u * 4, v * 0.5, 8);
    const overUnder = Math.sin(warpPhase) * Math.sin(weftPhase) * 0.14;
    const weave = (warp * 0.48 + weft * 0.52) * 0.22 + overUnder + (slubU + slubV - 1.0) * 0.06;
    const mottle = fbmTiled(seed, hCloth, u, v, 4);
    const stain = Math.max(0, mottle - 0.54) * 1.3;
    // Aged muted olive-umber linen (#5a4f3f..#7d6f59) matching S05 shadowed chest lining
    const base = 0.72 + mottle * 0.22 + weave * 0.24 - stain * 0.24;
    out[0] = 112 * base;
    out[1] = 99 * base;
    out[2] = 78 * base;
    return {
      roughness: Math.min(0.99, 0.91 + (1 - weave) * 0.05 + stain * 0.04),
      height: 0.40 + weave * 0.46 - stain * 0.08,
    };
  }, { roughness: roughOnlySize });

  const sets = [
    limestoneFloor,
    carvedReliefWall,
    roughRockCeiling,
    chestWood,
    clayAmphora,
    hammeredGold,
    patinatedBronze,
    chestCloth,
  ];
  const totalBytes = sets.reduce((sum, s) => sum + s.byteSize, 0);

  return {
    limestoneFloor,
    carvedReliefWall,
    roughRockCeiling,
    chestWood,
    clayAmphora,
    hammeredGold,
    patinatedBronze,
    chestCloth,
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
