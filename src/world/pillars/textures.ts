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
    // Authentic aged temple bronze with muted olive-verdigris patina in recesses and warm burnished crests
    const patRaw = Math.max(0, Math.min(1, (n - 0.36) / 0.36));
    const patina = patRaw * patRaw * (3 - 2 * patRaw) * 0.58;
    const chalk = Math.max(0, Math.min(1, (n - 0.58) / 0.30)) * 0.36;
    // Deep dark-bronze tarnish in hammered pits and streaks
    const tarnish = Math.max(0, Math.min(1, (0.44 - fine) * 2.2)) * 0.42;
    const pitDark = pits < 0.28 ? (0.28 - pits) * 1.1 : 0;
    // Warm burnished antique bronze (#a88048 -> #4e3a22) blended with aged olive-verdigris (#4e8c72 -> dusty #78a890)
    const bronzeR = 168 * (1 - tarnish) + 78 * tarnish;
    const bronzeG = 128 * (1 - tarnish) + 58 * tarnish;
    const bronzeB = 72 * (1 - tarnish) + 34 * tarnish;
    const verdR = 78 * (1 - chalk) + 116 * chalk;
    const verdG = 138 * (1 - chalk) + 166 * chalk;
    const verdB = 108 * (1 - chalk) + 136 * chalk;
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
    hammeredGold,
    patinatedBronze,
  ];
  const totalBytes = allSets.reduce((sum, s) => sum + s.byteSize, 0);

  return {
    sandstoneFloor,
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
