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
  readonly jarLinen: PbrTextureSet;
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
  const count = width * height;
  const albedo = new Uint8Array(count * 4);
  const rough = new Uint8Array(count * 4);
  const bump = new Uint8Array(count * 4);
  const rgb: [number, number, number] = [0, 0, 0];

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

/**
 * Generates the complete deterministic PBR texture atlas for Area 4a (treasury).
 * Texture dimensions scale cleanly by tier (`rough`, `preview`, `film`).
 */
export function createTreasuryTextureAtlas(
  seed: number,
  tier: TreasuryTier = 'rough',
): TreasuryTextureAtlas {
  const size = TREASURY_TIER_CONFIG[tier].textureSize;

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
  const chestWood = buildPbrSet(size, size, 2, 2, (u, v, out) => {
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

  // 5. Hand-made weathered ochre/terracotta clay amphorae with bold branching cracks, kiln mottling & gritty rings (S05)
  const clayAmphora = buildPbrSet(size, size, 1, 1, (u, v, out) => {
    const nBroad = fbmTiled(seed, hClay, u, v, 4);
    const nMed = fbmTiled(seed, hClay ^ 0x1234, u, v, 10);
    const nFine = tiledNoise2D(seed, hClay ^ 0x2468, u, v, 28);
    // Pronounced hand-thrown potter's wheel horizontal striations + gritty clay inclusions
    const wheelRing = Math.sin(v * Math.PI * 42 + nBroad * 3.0) * 0.5 + 0.5;
    // Rich kiln-fired warm burnt-ochre / terracotta blush + dark mineral/soot patches matching S05 foreground jars
    const kilnBlush = Math.max(0, Math.min(1, (nBroad - 0.36) * 2.4)) * (1 - Math.abs(v - 0.46) * 1.25);
    const sootPatch = Math.max(0, (fbmTiled(seed, hClay ^ 0x6789, u, v, 4) - 0.52) * 2.5);
    const baseGrime = Math.max(0, (0.24 - v) * 3.2) * (0.55 + nMed * 0.45);
    // Powdery pale sandstone/limestone dust settled on upper shoulders and pitted crevices
    const shoulderDust = Math.max(0, (v - 0.58) * 2.2) * (0.45 + nMed * 0.55);

    // Natural branching weathered crack network across belly & lower body (softened to avoid pixel aliasing, S05)
    const crackMask = Math.max(0, (fbmTiled(seed, hClay ^ 0x9999, u, v, 3) - 0.38) * 2.5);
    const warpU = u + (nMed - 0.5) * 0.055;
    const warpV = v + (nBroad - 0.5) * 0.055;
    const c1 = Math.abs(fbmTiled(seed, hClay ^ 0x5555, warpU, warpV, 6) - 0.5);
    const c2 = Math.abs(fbmTiled(seed, hClay ^ 0x55aa, warpU + 0.37, warpV + 0.19, 10) - 0.5);
    const crackLine = Math.min(c1, c2 * 1.15);
    const crackCore = crackMask > 0.05 ? Math.max(0, 1 - crackLine / 0.0095) * Math.min(1, crackMask) : 0;
    const crackHalo = crackMask > 0.05 ? Math.max(0, 1 - crackLine / 0.024) * Math.min(1, crackMask) * 0.32 : 0;

    // Dusty weathered sandstone-ochre desert clay base (muted natural warmth matching S05)
    let r = 138 + nBroad * 28 + nMed * 16 + (wheelRing - 0.5) * 12 + kilnBlush * 22 - sootPatch * 34 - baseGrime * 30;
    let g = 116 + nBroad * 22 + nMed * 13 + (wheelRing - 0.5) * 10 + kilnBlush * 9 - sootPatch * 30 - baseGrime * 26;
    let b = 88 + nBroad * 16 + nMed * 10 + (wheelRing - 0.5) * 7 - kilnBlush * 2 - sootPatch * 22 - baseGrime * 20;

    // Powdery mineral dust mottling across upper shoulders & weathered crevices
    const dustMix = Math.min(0.55, shoulderDust * 0.52 + (1 - kilnBlush) * 0.12);
    r = r * (1 - dustMix) + 162 * dustMix;
    g = g * (1 - dustMix) + 146 * dustMix;
    b = b * (1 - dustMix) + 122 * dustMix;

    // Darken chipped crack halo and weathered umber crack fissure
    if (crackHalo > 0.01) {
      r *= 1 - crackHalo * 0.32;
      g *= 1 - crackHalo * 0.34;
      b *= 1 - crackHalo * 0.36;
    }
    if (crackCore > 0.01) {
      const cm = Math.min(0.76, crackCore);
      r = r * (1 - cm) + 50 * cm;
      g = g * (1 - cm) + 39 * cm;
      b = b * (1 - cm) + 29 * cm;
    }

    out[0] = r;
    out[1] = g;
    out[2] = b;
    const height =
      0.52 +
      nMed * 0.22 +
      (nFine - 0.5) * 0.14 +
      (wheelRing - 0.5) * 0.16 -
      crackHalo * 0.18 -
      crackCore * 0.48;
    const roughness = Math.min(0.99, 0.88 + nMed * 0.08 + dustMix * 0.05 + crackCore * 0.06);
    return { roughness, height };
  });

  // 6. Hammered polished yellow gold (config/look.json gold recipe)
  const hammeredGold = buildPbrSet(size, size, 2, 2, (u, v, out) => {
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
  const patinatedBronze = buildPbrSet(size, size, 2, 2, (u, v, out) => {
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

  // 8. Coarse aged burlap/linen lining cloth for hero chest interior (dark olive-umber weave so gold-lapis jewel pops, S05)
  const hCloth = hashString('chestCloth');
  const chestCloth = buildPbrSet(size, size, 2, 2, (u, v, out) => {
    const warp = Math.sin(u * Math.PI * 56) * 0.5 + 0.5;
    const weft = Math.sin(v * Math.PI * 56) * 0.5 + 0.5;
    const weave = (warp * 0.52 + weft * 0.48) * 0.24 + (warp * weft) * 0.14;
    const mottle = fbmTiled(seed, hCloth, u, v, 5);
    const fine = fbmTiled(seed, hCloth ^ 0x51a3, u, v, 14);
    const stain = Math.max(0, mottle - 0.56) * 1.4;
    // Aged olive-taupe/umber burlap (#5c5140..#7e7058) matching S05 shadowed chest lining
    const base = 0.70 + mottle * 0.24 + weave * 0.20 + fine * 0.08 - stain * 0.26;
    out[0] = 114 * base;
    out[1] = 101 * base;
    out[2] = 79 * base;
    return {
      roughness: Math.min(0.99, 0.90 + (1 - weave) * 0.06 + stain * 0.04),
      height: 0.35 + weave * 0.42 + fine * 0.18 - stain * 0.12,
    };
  });

  // 9. Weathered dusty taupe-grey woven linen for amphora covers (S05)
  const jarLinen = buildPbrSet(size, size, 1, 1, (u, v, out) => {
    const warp = Math.sin(u * Math.PI * 52) * 0.5 + 0.5;
    const weft = Math.sin(v * Math.PI * 52) * 0.5 + 0.5;
    const weave = (warp * 0.55 + weft * 0.45) * 0.72 + (warp * weft) * 0.28;
    const stain = fbmTiled(seed, hCloth ^ 0x3377, u, v, 4);
    const fine = tiledNoise2D(seed, hCloth ^ 0x55aa, u, v, 28);
    // Medium-warm dusty weathered taupe-buff linen (RGB ~145..175) so pleats & dark hemp cord read clearly
    const dust = Math.max(0, (stain - 0.48) * 1.8);
    const grime = Math.max(0, (0.45 - stain) * 1.9);
    out[0] = 152 + weave * 20 + (fine - 0.5) * 14 + dust * 20 - grime * 34;
    out[1] = 138 + weave * 18 + (fine - 0.5) * 12 + dust * 18 - grime * 32;
    out[2] = 114 + weave * 14 + (fine - 0.5) * 10 + dust * 15 - grime * 26;
    return {
      roughness: Math.min(0.99, 0.90 + fine * 0.06 + grime * 0.04),
      height: 0.40 + weave * 0.40 + fine * 0.14 - grime * 0.10,
    };
  });

  const sets = [
    limestoneFloor,
    carvedReliefWall,
    roughRockCeiling,
    chestWood,
    clayAmphora,
    hammeredGold,
    patinatedBronze,
    chestCloth,
    jarLinen,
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
    jarLinen,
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
