// Deterministic procedural PBR textures (albedo, roughness, bump) for Area 4 (The hall of pillars).
// Uses hashInts / hashString / toUnit from src/core/random.ts only (zero Math.random, zero external URLs).
// Creates THREE.CanvasTexture in browser environments and THREE.DataTexture with identical RGBA bytes
// in headless Node/Vitest so visual output and unit tests are 100% deterministic.

import * as THREE from 'three';
import { hashInts, hashString, toUnit } from '../../core/random';
import { PILLARS_TIER_CONFIG, type PillarsTier } from './spec';

export interface PbrTextureSet {
  readonly map: THREE.Texture;
  readonly roughnessMap: THREE.Texture;
  readonly bumpMap: THREE.Texture;
  readonly byteSize: number;
}

export interface PillarsTextureAtlas {
  readonly sandstoneFloor: PbrTextureSet;
  readonly sandstoneWallRelief: PbrTextureSet;
  readonly carvedSandstone: PbrTextureSet;
  readonly ceilingStone: PbrTextureSet;
  readonly gildedColumn: PbrTextureSet;
  readonly hammeredGold: PbrTextureSet;
  readonly patinatedBronze: PbrTextureSet;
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
  const colorBuf = new Uint8Array(count * 4);
  const roughBuf = new Uint8Array(count * 4);
  const bumpBuf = new Uint8Array(count * 4);
  const rgb: [number, number, number] = [0, 0, 0];

  for (let y = 0; y < height; y++) {
    const v = (y + 0.5) / height;
    for (let x = 0; x < width; x++) {
      const u = (x + 0.5) / width;
      const idx = (y * width + x) * 4;
      const { roughness, height: h } = pixelFn(u, v, rgb);

      colorBuf[idx] = clampByte(rgb[0]);
      colorBuf[idx + 1] = clampByte(rgb[1]);
      colorBuf[idx + 2] = clampByte(rgb[2]);
      colorBuf[idx + 3] = 255;

      const rb = clampByte(roughness * 255);
      roughBuf[idx] = rb;
      roughBuf[idx + 1] = rb;
      roughBuf[idx + 2] = rb;
      roughBuf[idx + 3] = 255;

      const hb = clampByte(h * 255);
      bumpBuf[idx] = hb;
      bumpBuf[idx + 1] = hb;
      bumpBuf[idx + 2] = hb;
      bumpBuf[idx + 3] = 255;
    }
  }

  return {
    map: createTextureFromRgba(colorBuf, width, height, THREE.SRGBColorSpace, repeatX, repeatY),
    roughnessMap: createTextureFromRgba(roughBuf, width, height, THREE.NoColorSpace, repeatX, repeatY),
    bumpMap: createTextureFromRgba(bumpBuf, width, height, THREE.NoColorSpace, repeatX, repeatY),
    byteSize: count * 4 * 3,
  };
}

/** Evaluates a 5-point star mask centred at (0.5, 0.5) inside a cell. */
function isInsideStar(cx: number, cy: number, outerR: number, innerR: number): boolean {
  const dx = cx - 0.5;
  const dy = cy - 0.5;
  const dist = Math.hypot(dx, dy);
  if (dist > outerR) return false;
  if (dist < innerR) return true;
  const angle = Math.atan2(dy, dx) + Math.PI / 2;
  const sector = (Math.PI * 2) / 5;
  const local = ((((angle % sector) + sector) % sector) / sector) * 2;
  const t = local <= 1 ? local : 2 - local;
  const radiusAtAngle = outerR + (innerR - outerR) * t;
  return dist <= radiusAtAngle;
}

/**
 * Creates the deterministic procedural PBR texture atlas for Area 4 (The hall of pillars).
 * Texture sizes scale cleanly with tier while staying well under the 32 MB unit budget.
 */
export function createPillarsTextureAtlas(
  seed: number,
  tier: PillarsTier = 'rough',
): PillarsTextureAtlas {
  const size = PILLARS_TIER_CONFIG[tier].textureSize;

  const hFloor = hashString('pillars.sandstoneFloor');
  const hWall = hashString('pillars.sandstoneWallRelief');
  const hCarved = hashString('pillars.carvedSandstone');
  const hCeil = hashString('pillars.ceilingStone');
  const hCol = hashString('pillars.gildedColumn');
  const hGold = hashString('pillars.hammeredGold');
  const hBronze = hashString('pillars.patinatedBronze');

  // 1. Pale buff sandstone flagstones with sand-filled recessed joints and grit
  const sandstoneFloor = buildPbrSet(size, size, 6, 14, (u, v, out) => {
    const cols = 4;
    const rows = 6;
    const rowIdx = Math.floor(v * rows);
    const stagger = (rowIdx % 2) * 0.5;
    const fu = (u * cols + stagger) % 1;
    const fv = (v * rows) % 1;

    const jointW = 0.036;
    const jointH = 0.044;
    const inJoint = fu < jointW || fu > 1 - jointW || fv < jointH || fv > 1 - jointH;

    const n = fbmTiled(seed, hFloor, u, v, 8);
    const grit = tiledNoise2D(seed, hFloor ^ 0x9931, u, v, 32);
    const tileHash = toUnit(hashInts(seed, hFloor, Math.floor(u * cols + stagger), rowIdx));

    if (inJoint) {
      // Drifted pale sand settled into flagstone joints
      out[0] = 176 + n * 28;
      out[1] = 148 + n * 24;
      out[2] = 104 + n * 18;
      return { roughness: 0.96, height: 0.22 + grit * 0.1 };
    }

    const tint = 0.88 + tileHash * 0.22;
    const sandPatch = Math.max(0, n - 0.58) * 1.4;
    out[0] = (146 + n * 24 + sandPatch * 42) * tint;
    out[1] = (124 + n * 20 + sandPatch * 34) * tint;
    out[2] = (92 + n * 16 + sandPatch * 22) * tint;
    return { roughness: 0.84 + grit * 0.12, height: 0.62 + n * 0.24 + grit * 0.08 };
  });

  // 2. Carved sandstone ashlar wall with hieroglyphic relief registers & rising vertical soot plumes behind flames
  const sandstoneWallRelief = buildPbrSet(size, size, 5, 1, (u, v, out) => {
    const cols = 6;
    const rows = 16;
    const rowIdx = Math.floor(v * rows);
    const stagger = (rowIdx % 2) * 0.5;
    const fu = (u * cols + stagger) % 1;
    const fv = (v * rows) % 1;

    const n = fbmTiled(seed, hWall, u, v, 8);
    const fine = tiledNoise2D(seed, hWall ^ 0x451d, u, v, 24);
    const blockTint = 0.86 + toUnit(hashInts(seed, hWall, Math.floor(u * cols + stagger), rowIdx)) * 0.24;
    const inJoint = fu < 0.028 || fu > 0.972 || fv < 0.036 || fv > 0.964;

    // Horizontal carved hieroglyphic frieze registers (invented geometric marks)
    const vBand = (v * 2) % 1;
    const inReliefBand = (vBand > 0.26 && vBand < 0.44) || (vBand > 0.58 && vBand < 0.74);
    let glyphDepth = 0;
    if (inReliefBand && !inJoint) {
      const gx = (u * 18) % 1;
      const gy = (v * 20) % 1;
      const cellIdx = Math.floor(u * 18) + Math.floor(v * 20) * 31;
      const kind = hashInts(seed, hWall ^ 0x7711, cellIdx, 0) % 4;
      if (kind === 0) {
        // Stylized sun disc + bar
        const d = Math.hypot(gx - 0.5, gy - 0.45);
        if ((d > 0.12 && d < 0.22) || (gy > 0.72 && gy < 0.82 && gx > 0.2 && gx < 0.8)) glyphDepth = 1;
      } else if (kind === 1) {
        // Chevron wave mark
        const wave = Math.abs(gy - (0.5 + 0.18 * Math.sin(gx * Math.PI * 2)));
        if (wave < 0.075 && gx > 0.15 && gx < 0.85) glyphDepth = 1;
      } else if (kind === 2) {
        // Vertical reed bars
        if ((Math.abs(gx - 0.34) < 0.06 || Math.abs(gx - 0.66) < 0.06) && gy > 0.18 && gy < 0.82) glyphDepth = 1;
      } else {
        // Diamond lozenge
        if (Math.abs(gx - 0.5) + Math.abs(gy - 0.5) < 0.28 && Math.abs(gx - 0.5) + Math.abs(gy - 0.5) > 0.16) {
          glyphDepth = 1;
        }
      }
    }

    // Rising vertical charcoal soot plumes from oil-trough flames (CanvasTexture flipY=true: v=1 is floor, v=0 is ceiling)
    const rise = Math.max(0, Math.min(1, (v - 0.14) / 0.84)); // 0 near upper wall/ceiling, 1 at floor/flame line
    // Distinct billowing vertical smoke tongues along U so dark soot plumes alternate with firelit stone masonry (matching S04)
    const tongueA = tiledNoise2D(seed, hWall ^ 0x2201, u, v * 0.14, 3);
    const tongueB = tiledNoise2D(seed, hWall ^ 0x61a9, u, v * 0.24, 7);
    const wisp = fbmTiled(seed, hWall ^ 0x3b47, u, v * 0.45, 6);
    const tongueMask = Math.max(0, Math.min(1, (tongueA * 0.65 + tongueB * 0.35 - 0.18) / 0.68));
    const plumeHeight = 0.34 + 0.66 * Math.pow(tongueMask, 1.35);
    const heightEnvelope = Math.max(0, Math.min(1, (rise - (1.0 - plumeHeight) * 0.72) / (0.28 + 0.44 * plumeHeight)));
    const baseChar = Math.pow(rise, 2.8) * 0.68; // continuous char right along the oil-flame line
    const plumeChar = Math.pow(heightEnvelope, 1.25) * (0.48 + 0.52 * tongueMask) * (0.76 + 0.32 * wisp);
    const sootIntensity = Math.max(0, Math.min(0.92, Math.max(baseChar, plumeChar)));
    const sootMul = 1.0 - sootIntensity;

    let r = (128 + n * 24) * blockTint;
    let g = (104 + n * 20) * blockTint;
    let b = (76 + n * 15) * blockTint;
    let height = 0.66 + n * 0.18 + fine * 0.06;
    let roughness = Math.min(0.98, 0.88 + fine * 0.08 + sootIntensity * 0.09);

    if (inJoint) {
      r *= 0.48;
      g *= 0.46;
      b *= 0.44;
      height = 0.2;
      roughness = 0.96;
    } else if (glyphDepth > 0) {
      r *= 0.72;
      g *= 0.7;
      b *= 0.66;
      height = 0.36;
      roughness = 0.92;
    }

    // Blend toward warm charcoal soot (slightly cooler/darker than stone so soot reads as burnt carbon, not brown mud)
    out[0] = r * sootMul + 18 * sootIntensity;
    out[1] = g * sootMul + 15 * sootIntensity;
    out[2] = b * sootMul + 12 * sootIntensity;
    return { roughness, height };
  });

  // 2b. Chiseled weathered desert limestone for oil-trough curbs, column plinths, and carved stonework (1:1 world-scaled UV)
  const carvedSandstone = buildPbrSet(size, size, 1, 1, (u, v, out) => {
    const n = fbmTiled(seed, hCarved, u, v, 6);
    const fine = tiledNoise2D(seed, hCarved ^ 0x3a71, u, v, 24);
    const pits = tiledNoise2D(seed, hCarved ^ 0x7c19, u, v, 32);
    // Horizontal sedimentary strata + fine mason chisel tooling striations
    const strata = tiledNoise2D(seed, hCarved ^ 0x1e55, u * 0.5, v * 3.0, 6);
    const chisel = tiledNoise2D(seed, hCarved ^ 0x92b3, u * 2.0, v * 8.0, 8);

    // 2 dressed limestone blocks per U repeat (~0.58 m per slab along oil troughs) with hand-chiseled joint wobble
    const blockCols = 2;
    const wobble = (tiledNoise2D(seed, hCarved ^ 0x5521, u, v, 12) - 0.5) * 0.018;
    const uShifted = (((u * blockCols + wobble) % 1) + 1) % 1;
    const blockIdx = Math.floor((((u * blockCols + wobble) % blockCols) + blockCols) % blockCols);
    const blockTone = 0.91 + toUnit(hashInts(seed, hCarved, blockIdx, 3)) * 0.16;

    // Distance to nearest vertical mortar seam
    const seamDist = Math.min(uShifted, 1 - uShifted);
    const jointHalfW = 0.022;
    const bevelW = 0.056;
    const inJoint = seamDist < jointHalfW;
    const inBevel = !inJoint && seamDist < bevelW;

    // Subtle weathered horizontal hairline bedding crack across some blocks
    const crackWave = Math.abs(v - (0.52 + 0.08 * (n - 0.5)));
    const inCrack = !inJoint && crackWave < 0.010 && fine > 0.48;

    // Pale weathered desert limestone base (balanced creamy-buff with cool mineral grain so firelight doesn't turn it terracotta)
    let r = (206 + n * 24 + (strata - 0.5) * 16 + (chisel - 0.5) * 10) * blockTone;
    let g = (196 + n * 22 + (strata - 0.5) * 14 + (chisel - 0.5) * 9) * blockTone;
    let b = (176 + n * 18 + (strata - 0.5) * 12 + (chisel - 0.5) * 8) * blockTone;
    let height = 0.64 + n * 0.16 + (chisel - 0.5) * 0.14;
    let roughness = 0.84 + fine * 0.10;

    // Limestone micro-pitting
    if (pits < 0.24) {
      const pitAmt = (0.24 - pits) / 0.24;
      const pitDark = 1.0 - pitAmt * 0.28;
      r *= pitDark;
      g *= pitDark;
      b *= pitDark;
      height -= pitAmt * 0.28;
      roughness = Math.min(0.98, roughness + pitAmt * 0.10);
    }

    if (inJoint) {
      // Deep recessed chiseled mortar seam
      const depth = 1.0 - seamDist / jointHalfW;
      const mul = 0.32 + (1 - depth) * 0.22;
      r *= mul;
      g *= mul;
      b *= mul;
      height = 0.08 + (1 - depth) * 0.14;
      roughness = 0.98;
    } else if (inBevel) {
      // Slightly chipped/worn pale stone shoulder catching grazing firelight beside the joint
      const t = (seamDist - jointHalfW) / (bevelW - jointHalfW);
      const chip = fine > 0.65 ? -0.14 : 0.09 * (1 - t);
      r *= 1.0 + chip;
      g *= 1.0 + chip;
      b *= 1.0 + chip;
      height = Math.max(0.28, height + (chip > 0 ? 0.16 * (1 - t) : -0.18));
      roughness = chip > 0 ? 0.74 : 0.94;
    } else if (inCrack) {
      r *= 0.68;
      g *= 0.66;
      b *= 0.64;
      height *= 0.52;
      roughness = 0.96;
    }

    out[0] = r;
    out[1] = g;
    out[2] = b;
    return { roughness, height: Math.max(0.05, Math.min(1.0, height)) };
  });

  // 3. Warm dusty desert sandstone ceiling slabs with weathered coffer seams and chipped stone grain
  const ceilingStone = buildPbrSet(size, size, 4, 8, (u, v, out) => {
    const n = fbmTiled(seed, hCeil, u, v, 8);
    const fine = tiledNoise2D(seed, hCeil ^ 0x51a7, u, v, 32);
    const colIdx = Math.floor(u * 3);
    const rowIdx = Math.floor(v * 5);
    const blockHash = ((colIdx * 73 + rowIdx * 199 + 17) % 29) / 29;
    const fu = (u * 3) % 1;
    const fv = (v * 5) % 1;
    const seam = fu < 0.042 || fu > 0.958 || fv < 0.042 || fv > 0.958;
    const bevel = !seam && (fu < 0.08 || fu > 0.92 || fv < 0.08 || fv > 0.92);
    const mul = seam ? 0.46 : bevel ? 0.86 : 1.0;
    const tone = 0.88 + blockHash * 0.22;

    out[0] = (118 + n * 28 + fine * 12) * tone * mul;
    out[1] = (96 + n * 23 + fine * 10) * tone * mul;
    out[2] = (72 + n * 18 + fine * 8) * tone * mul;
    return {
      roughness: seam ? 0.97 : 0.88 + fine * 0.06,
      height: seam ? 0.2 : bevel ? 0.52 : 0.66 + n * 0.22 + fine * 0.08,
    };
  });

  // 4. Monumental gilded & painted column wrap (matching S04 bands from base to capital)
  const gildedColumn = buildPbrSet(size, size, 1, 1, (u, v, out) => {
    const n = fbmTiled(seed, hCol, u, v, 10);
    const scratch = tiledNoise2D(seed, hCol ^ 0x8831, u, v, 36);
    const flake = fbmTiled(seed, hCol ^ 0x1197, u, v, 16);
    const goldR = 236 + n * 18;
    const goldG = 186 + n * 16;
    const goldB = 68 + n * 14;

    // Subtle vertical fluting / ribbing around circumference (20 flutes)
    const fluteWave = Math.cos(u * Math.PI * 2 * 20);
    const fluteHeight = 0.55 + fluteWave * 0.14;

    // Base lotus chevron leaves (v ∈ [0.0, 0.16])
    if (v < 0.16) {
      const localV = v / 0.16;
      const petalU = (u * 10) % 1;
      const distFromMid = Math.abs(petalU - 0.5) * 2;
      const chevronEdge = 1.0 - localV;
      const bandVal = Math.abs(distFromMid - chevronEdge);
      if (bandVal < 0.08) {
        // Gold outline rib
        out[0] = goldR * 0.92;
        out[1] = goldG * 0.92;
        out[2] = goldB * 0.92;
        return { roughness: 0.34, height: 0.85 };
      }
      const stripeIdx = Math.floor((distFromMid + localV * 1.6) * 3) % 3;
      if (stripeIdx === 0) {
        // Carnelian red
        out[0] = 132 + n * 20;
        out[1] = 36 + n * 12;
        out[2] = 28 + n * 10;
      } else if (stripeIdx === 1) {
        // Lapis blue
        out[0] = 22 + n * 12;
        out[1] = 48 + n * 16;
        out[2] = 92 + n * 20;
      } else {
        // Malachite green
        out[0] = 30 + n * 14;
        out[1] = 82 + n * 18;
        out[2] = 60 + n * 14;
      }
      return { roughness: 0.72 + scratch * 0.12, height: 0.56 + n * 0.15 };
    }

    // Gold overlapping scale register (v ∈ [0.16, 0.25])
    if (v < 0.25) {
      const row = Math.floor(((v - 0.16) / 0.09) * 4);
      const su = (u * 14 + (row % 2) * 0.5) % 1;
      const sv = (((v - 0.16) / 0.09) * 4) % 1;
      const d = Math.hypot(su - 0.5, sv - 0.15);
      const isRim = Math.abs(d - 0.46) < 0.07;
      const mul = isRim ? 0.42 : 0.86 + n * 0.14;
      out[0] = goldR * mul;
      out[1] = goldG * mul;
      out[2] = goldB * mul;
      return { roughness: isRim ? 0.75 : 0.32 + scratch * 0.08, height: isRim ? 0.3 : 0.76 };
    }

    // Lower & upper deep lapis blue star bands (v ∈ [0.25, 0.31] and [0.78, 0.84])
    if ((v >= 0.25 && v < 0.31) || (v >= 0.78 && v < 0.84)) {
      const bandStart = v < 0.5 ? 0.25 : 0.78;
      const bv = (v - bandStart) / 0.06;
      const isBorder = bv < 0.11 || bv > 0.89;
      if (isBorder) {
        out[0] = goldR;
        out[1] = goldG;
        out[2] = goldB;
        return { roughness: 0.28, height: 0.86 };
      }
      const starU = (u * 10) % 1;
      if (isInsideStar(starU, bv, 0.34, 0.14)) {
        out[0] = goldR;
        out[1] = goldG;
        out[2] = goldB;
        return { roughness: 0.24, height: 0.88 };
      }
      // Deep lapis blue field
      out[0] = 20 + n * 14;
      out[1] = 44 + n * 18;
      out[2] = 88 + n * 24;
      return { roughness: 0.76 + scratch * 0.1, height: 0.46 + n * 0.1 };
    }

    // Upper painted collar & capital panels (v >= 0.84)
    if (v >= 0.84) {
      const panelIdx = Math.floor(u * 16) % 3;
      const pu = (u * 16) % 1;
      const isRib = pu < 0.12 || pu > 0.88 || v > 0.975 || v < 0.855;
      if (isRib) {
        out[0] = goldR * 0.94;
        out[1] = goldG * 0.94;
        out[2] = goldB * 0.94;
        return { roughness: 0.3, height: 0.86 };
      }
      if (panelIdx === 0) {
        out[0] = 24 + n * 12;
        out[1] = 52 + n * 16;
        out[2] = 96 + n * 20;
      } else if (panelIdx === 1) {
        out[0] = 136 + n * 18;
        out[1] = 38 + n * 10;
        out[2] = 30 + n * 10;
      } else {
        out[0] = 34 + n * 12;
        out[1] = 86 + n * 16;
        out[2] = 64 + n * 14;
      }
      return { roughness: 0.7 + scratch * 0.1, height: 0.58 + n * 0.12 };
    }

    // Main hammered gold shaft (v ∈ [0.31, 0.78]) with weathered plaster/stone cracks
    const isChipped = flake > 0.77;
    if (isChipped) {
      // Exposed dark sandstone under cracked gold leaf
      out[0] = 98 + n * 20;
      out[1] = 80 + n * 16;
      out[2] = 56 + n * 12;
      return { roughness: 0.88, height: 0.34 };
    }

    const shimmer = 0.9 + scratch * 0.14;
    out[0] = goldR * shimmer;
    out[1] = goldG * shimmer;
    out[2] = goldB * shimmer;
    return { roughness: 0.22 + scratch * 0.14, height: fluteHeight + n * 0.14 };
  });

  // 5. Hammered polished gold (sun seal and decorative trim)
  const hammeredGold = buildPbrSet(size, size, 2, 2, (u, v, out) => {
    const n = fbmTiled(seed, hGold, u, v, 12);
    const fine = tiledNoise2D(seed, hGold ^ 0x3371, u, v, 32);
    out[0] = 240 + n * 15;
    out[1] = 192 + n * 18;
    out[2] = 74 + n * 14;
    return { roughness: 0.18 + fine * 0.14, height: 0.56 + n * 0.28 };
  });

  // 6. Weathered antique bronze with oxidized verdigris-green patina (mirror stands, frames, backs, braziers, sconces)
  const patinatedBronze = buildPbrSet(size, size, 2, 2, (u, v, out) => {
    const n = fbmTiled(seed, hBronze, u, v, 8);
    const fine = fbmTiled(seed, hBronze ^ 0x51a3, u * 3.0, v * 3.0, 5);
    const pits = fbmTiled(seed, hBronze ^ 0x9b4d, u * 6.0, v * 6.0, 4);
    // Rich oxidized verdigris patina across recessed surfaces & vertical streaks, leaving rubbed bronze on crests
    const patRaw = Math.max(0, Math.min(1, (n - 0.32) / 0.34));
    const patina = patRaw * patRaw * (3 - 2 * patRaw) * 0.86;
    const chalk = Math.max(0, Math.min(1, (n - 0.56) / 0.28)) * 0.48;
    // Deep dark-bronze tarnish in hammered pits and streaks
    const tarnish = Math.max(0, Math.min(1, (0.44 - fine) * 2.2)) * 0.42;
    const pitDark = pits < 0.28 ? (0.28 - pits) * 1.1 : 0;
    // Warm burnished antique bronze (#a88048 -> #4e3a22) blended with oxidized verdigris-green (#3aba9e -> chalky #60dac4)
    const bronzeR = 168 * (1 - tarnish) + 78 * tarnish;
    const bronzeG = 128 * (1 - tarnish) + 58 * tarnish;
    const bronzeB = 72 * (1 - tarnish) + 34 * tarnish;
    const verdR = 58 * (1 - chalk) + 96 * chalk;
    const verdG = 186 * (1 - chalk) + 218 * chalk;
    const verdB = 162 * (1 - chalk) + 196 * chalk;
    const shade = 0.92 + fine * 0.16 - pitDark * 0.24;
    out[0] = (bronzeR * (1 - patina) + verdR * patina) * shade;
    out[1] = (bronzeG * (1 - patina) + verdG * patina) * shade;
    out[2] = (bronzeB * (1 - patina) + verdB * patina) * shade;
    return {
      roughness: Math.min(0.95, 0.26 + patina * 0.58 + tarnish * 0.14 + pitDark * 0.16),
      height: Math.max(0.08, 0.52 + fine * 0.22 - pitDark * 0.34 + patina * 0.10),
    };
  });

  const allSets = [
    sandstoneFloor,
    sandstoneWallRelief,
    carvedSandstone,
    ceilingStone,
    gildedColumn,
    hammeredGold,
    patinatedBronze,
  ];
  const totalBytes = allSets.reduce((sum, s) => sum + s.byteSize, 0);

  return {
    sandstoneFloor,
    sandstoneWallRelief,
    carvedSandstone,
    ceilingStone,
    gildedColumn,
    hammeredGold,
    patinatedBronze,
    totalBytes,
    dispose: () => {
      for (const s of allSets) {
        s.map.dispose();
        s.roughnessMap.dispose();
        s.bumpMap.dispose();
      }
    },
  };
}
