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
  readonly ceilingStone: PbrTextureSet;
  readonly gildedColumn: PbrTextureSet;
  readonly hammeredGold: PbrTextureSet;
  readonly patinatedBronze: PbrTextureSet;
  readonly mirrorEnvLit: THREE.CubeTexture;
  readonly mirrorEnvDark: THREE.CubeTexture;
  readonly mirrorEnvEscape: THREE.CubeTexture;
  readonly totalBytes: number;
  readonly dispose: () => void;
}

/**
 * Deterministic procedural 64x64x6 Hall of Pillars CubeTexture for bronze mirror reflections.
 * Zero GPU capture passes, zero frame hitches, zero recursion risk.
 */
function buildHallMirrorEnvCube(seed: number, lit: boolean, escapeNight: boolean): THREE.CubeTexture {
  const faceSize = 64;
  const hEnv = hashString(`pillars.mirrorEnv.${lit ? 'lit' : 'dark'}.${escapeNight ? 'night' : 'day'}`);
  // CubeTexture face order: [+X, -X, +Y, -Y, +Z, -Z]
  const faces: THREE.DataTexture[] = [];

  for (let face = 0; face < 6; face++) {
    const data = new Uint8Array(faceSize * faceSize * 4);
    for (let py = 0; py < faceSize; py++) {
      const v = (py + 0.5) / faceSize; // 0 = top, 1 = bottom
      for (let px = 0; px < faceSize; px++) {
        const u = (px + 0.5) / faceSize;
        const n = tiledNoise2D(seed, hEnv + face * 31, u, v, 8);
        let r = 14;
        let g = 10;
        let b = 7;

        if (face === 0 || face === 1) {
          // +X / -X: high-contrast dark vaulted wall + 4 gilded/painted column silhouettes + glowing fire trough strip
          const colWave = Math.sin(u * Math.PI * 8);
          const colMask = Math.max(0, Math.min(1, (colWave - 0.1) * 3.5));
          const fireFactor = lit ? Math.exp(-Math.pow((v - 0.74) / 0.1, 2)) : 0;
          const warmAmbient = lit ? 0.92 : escapeNight ? 0.16 : 0.42;
          // Deep tomb wall shadow between columns
          const wallR = (22 + n * 12) * warmAmbient;
          const wallG = (13 + n * 8) * warmAmbient;
          const wallB = (7 + n * 5) * warmAmbient;
          // High-contrast gilded & painted column shafts
          let colR = (185 + n * 38) * warmAmbient;
          let colG = (118 + n * 24) * warmAmbient;
          let colB = (40 + n * 14) * warmAmbient;
          if (v > 0.64) {
            const band = Math.floor(u * 20) % 2;
            colR = (band === 0 ? 150 : 28) * warmAmbient;
            colG = (band === 0 ? 36 : 74) * warmAmbient;
            colB = (band === 0 ? 18 : 34) * warmAmbient;
          } else if (v < 0.22) {
            // Dark shadowy ceiling transition at top of columns
            colR *= 0.35;
            colG *= 0.35;
            colB *= 0.35;
          }
          r = wallR * (1 - colMask) + colR * colMask;
          g = wallG * (1 - colMask) + colG * colMask;
          b = wallB * (1 - colMask) + colB * colMask;
          // Crisp fiery amber oil-trough band along lower nave
          r += fireFactor * (235 + n * 20);
          g += fireFactor * (112 + n * 28);
          b += fireFactor * (18 + n * 12);
          // Warm wall sconce pinpoints between columns
          if (lit) {
            for (const su of [0.25, 0.75]) {
              const sd = Math.hypot((u - su) * 2.6, (v - 0.44) * 3.4);
              const sconce = Math.exp(-sd * sd * 18);
              r += sconce * 205;
              g += sconce * 102;
              b += sconce * 24;
            }
          }
        } else if (face === 2) {
          // +Y: pitch-dark tomb ceiling with crisp sunlit roof-shaft opening
          const d = Math.hypot((u - 0.5) * 2.8, (v - 0.46) * 2.8);
          const hole = Math.exp(-d * d * 7.5);
          if (escapeNight) {
            r = 6 + hole * 115;
            g = 8 + hole * 138;
            b = 14 + hole * 180;
          } else {
            r = (lit ? 14 : 8) + hole * 245;
            g = (lit ? 9 : 6) + hole * 218;
            b = (lit ? 6 : 4) + hole * 172;
          }
        } else if (face === 3) {
          // -Y: warm sandstone nave floor with crisp firelit side edges
          const sideGlow = lit ? Math.exp(-Math.pow((Math.abs(u - 0.5) - 0.38) / 0.11, 2)) : 0;
          const base = lit ? 0.85 : escapeNight ? 0.16 : 0.36;
          r = (92 + n * 20) * base + sideGlow * 155;
          g = (52 + n * 14) * base + sideGlow * 72;
          b = (24 + n * 8) * base + sideGlow * 16;
        } else {
          // +Z / -Z: deep dark vaulted nave ends with subtle portal frame & far seal glint
          const centerDist = Math.hypot((u - 0.5) * 2.2, (v - 0.55) * 2.2);
          const base = lit ? 0.65 : escapeNight ? 0.14 : 0.32;
          r = (36 + n * 14) * base * Math.max(0.18, 1 - centerDist * 0.65);
          g = (22 + n * 9) * base * Math.max(0.18, 1 - centerDist * 0.65);
          b = (11 + n * 6) * base * Math.max(0.18, 1 - centerDist * 0.65);
          if (face === 5 && lit) {
            // Far sun-seal glint & flanking braziers at -Z
            const sealD = Math.hypot((u - 0.5) * 6.0, (v - 0.56) * 6.0);
            const seal = Math.exp(-sealD * sealD * 4.5);
            r += seal * 215;
            g += seal * 155;
            b += seal * 48;
          }
        }

        const idx = (py * faceSize + px) * 4;
        data[idx] = clampByte(r);
        data[idx + 1] = clampByte(g);
        data[idx + 2] = clampByte(b);
        data[idx + 3] = 255;
      }
    }
    const dt = new THREE.DataTexture(data, faceSize, faceSize, THREE.RGBAFormat);
    dt.colorSpace = THREE.SRGBColorSpace;
    dt.needsUpdate = true;
    faces.push(dt);
  }

  const cube = new THREE.CubeTexture(faces);
  cube.colorSpace = THREE.SRGBColorSpace;
  cube.generateMipmaps = true;
  cube.minFilter = THREE.LinearMipmapLinearFilter;
  cube.magFilter = THREE.LinearFilter;
  cube.needsUpdate = true;
  return cube;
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

  // 2. Carved sandstone ashlar wall with hieroglyphic relief registers & vertical soot darkening
  const sandstoneWallRelief = buildPbrSet(size, size, 5, 2, (u, v, out) => {
    const cols = 6;
    const rows = 8;
    const rowIdx = Math.floor(v * rows);
    const stagger = (rowIdx % 2) * 0.5;
    const fu = (u * cols + stagger) % 1;
    const fv = (v * rows) % 1;

    const n = fbmTiled(seed, hWall, u, v, 8);
    const fine = tiledNoise2D(seed, hWall ^ 0x451d, u, v, 24);
    const blockTint = 0.86 + toUnit(hashInts(seed, hWall, Math.floor(u * cols + stagger), rowIdx)) * 0.24;
    const inJoint = fu < 0.028 || fu > 0.972 || fv < 0.036 || fv > 0.964;

    // Horizontal carved hieroglyphic frieze registers (invented geometric marks)
    const inReliefBand = (v > 0.26 && v < 0.44) || (v > 0.58 && v < 0.74);
    let glyphDepth = 0;
    if (inReliefBand && !inJoint) {
      const gx = (u * 18) % 1;
      const gy = ((v * 10) % 1);
      const cellIdx = Math.floor(u * 18) + Math.floor(v * 10) * 31;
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

    // Soot darkening rising from lower oil troughs (strongest v in [0.12, 0.65])
    const sootPlume = Math.exp(-Math.pow((v - 0.36) / 0.28, 2)) * (0.38 + 0.32 * tiledNoise2D(seed, hWall ^ 0x2201, u, v, 6));
    const sootMul = 1.0 - sootPlume * 0.68;

    let r = (128 + n * 24) * blockTint;
    let g = (104 + n * 20) * blockTint;
    let b = (76 + n * 15) * blockTint;
    let height = 0.66 + n * 0.18 + fine * 0.06;
    let roughness = 0.88 + fine * 0.08;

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

    out[0] = r * sootMul;
    out[1] = g * sootMul;
    out[2] = b * sootMul;
    return { roughness, height };
  });

  // 3. Dark carved sandstone ceiling slabs with subtle coffer seams and weathered paint
  const ceilingStone = buildPbrSet(size, size, 4, 8, (u, v, out) => {
    const n = fbmTiled(seed, hCeil, u, v, 8);
    const fu = (u * 3) % 1;
    const fv = (v * 5) % 1;
    const seam = fu < 0.04 || fu > 0.96 || fv < 0.04 || fv > 0.96;
    const mul = seam ? 0.55 : 1.0;

    out[0] = (74 + n * 22) * mul;
    out[1] = (64 + n * 18) * mul;
    out[2] = (54 + n * 15) * mul;
    return { roughness: seam ? 0.96 : 0.9, height: seam ? 0.25 : 0.65 + n * 0.22 };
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

  // 6. Green-patinated aged bronze (mirror stands, frames, braziers, sconces)
  const patinatedBronze = buildPbrSet(size, size, 2, 2, (u, v, out) => {
    const n = fbmTiled(seed, hBronze, u, v, 8);
    const patina = Math.max(0, Math.min(1, (n - 0.38) * 1.9));
    // Blend dark bronze (#6e5434) with verdigris patina (#3e6452)
    out[0] = 110 * (1 - patina) + 62 * patina;
    out[1] = 84 * (1 - patina) + 102 * patina;
    out[2] = 52 * (1 - patina) + 82 * patina;
    return { roughness: 0.34 + patina * 0.32, height: 0.5 + n * 0.28 };
  });

  const mirrorEnvLit = buildHallMirrorEnvCube(seed, true, false);
  const mirrorEnvDark = buildHallMirrorEnvCube(seed, false, false);
  const mirrorEnvEscape = buildHallMirrorEnvCube(seed, false, true);
  const envBytes = 3 * 6 * 64 * 64 * 4; // ~295 KB total for all 3 baked states

  const allSets = [
    sandstoneFloor,
    sandstoneWallRelief,
    ceilingStone,
    gildedColumn,
    hammeredGold,
    patinatedBronze,
  ];
  const totalBytes = allSets.reduce((sum, s) => sum + s.byteSize, 0) + envBytes;

  return {
    sandstoneFloor,
    sandstoneWallRelief,
    ceilingStone,
    gildedColumn,
    hammeredGold,
    patinatedBronze,
    mirrorEnvLit,
    mirrorEnvDark,
    mirrorEnvEscape,
    totalBytes,
    dispose: () => {
      for (const s of allSets) {
        s.map.dispose();
        s.roughnessMap.dispose();
        s.bumpMap.dispose();
      }
      mirrorEnvLit.dispose();
      mirrorEnvDark.dispose();
      mirrorEnvEscape.dispose();
    },
  };
}
