#!/usr/bin/env node
/**
 * Deterministic offline generator for Area 4 (Hall of Pillars) far monumental door:
 * surround + pylon piers + cavetto cornice + winged-sun bas-relief, twin carved sandstone
 * sliding leaves, and split 1.85 m rayed gold sun seal.
 *
 * Zero bpy dependency — pure Node + Three.js + zlib PNG encoder.
 * Outputs under public/assets/pillars_treasury/:
 *   - hall_far_door.glb                   (5 named meshes: far_door_surround, far_door_left_leaf, far_door_right_leaf, sun_seal_left, sun_seal_right)
 *   - hall_far_door_surround_albedo.png   (512x512 sRGB)
 *   - hall_far_door_surround_emissive.png (256x256 sRGB, beam-driven radial sunlight bounce)
 *   - hall_far_door_surround_bump.png     (256x256 linear grayscale)
 *   - hall_far_door_slab_albedo.png       (256x512 sRGB)
 *   - hall_far_door_slab_bump.png         (256x512 linear grayscale)
 *   - hall_sun_seal_albedo.png            (128x128 sRGB)
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import * as THREE from 'three';

const REPO_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const OUT_DIR = path.join(REPO_ROOT, 'public/assets/pillars_treasury');

// Canonical PILLARS_FAR_DOOR dimensions from src/world/pillars/spec.ts
const FAR_DOOR = {
  frameJambLeft: { centre: [-1.7, -0.5, -52.9], size: [0.6, 6.0, 0.2] },
  frameJambRight: { centre: [1.7, -0.5, -52.9], size: [0.6, 6.0, 0.2] },
  frameLintel: { centre: [0.0, 1.95, -52.9], size: [2.8, 1.1, 0.2] },
  leafLeftCentre: [-0.7, -1.05, -53.125],
  leafRightCentre: [0.7, -1.05, -53.125],
  leafSize: [1.4, 4.9, 0.25],
  sealCentre: [0.0, -1.65, -52.96],
  sealDiameter: 1.85,
};

// ---------------------------------------------------------------------------
// Deterministic noise helpers (exact match to farDoorSlab.ts & textures.ts)
// ---------------------------------------------------------------------------
function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}
function clampByte(v) {
  return v <= 0 ? 0 : v >= 255 ? 255 : Math.round(v);
}
function smoothstep(e0, e1, x) {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}
function hash2i(ix, iy, seed) {
  let h =
    Math.imul(ix | 0, 374761393) ^
    Math.imul(iy | 0, 668265263) ^
    Math.imul(seed | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}
function noise2(x, y, seed) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2i(ix, iy, seed);
  const b = hash2i(ix + 1, iy, seed);
  const c = hash2i(ix, iy + 1, seed);
  const d = hash2i(ix + 1, iy + 1, seed);
  return (a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy) * 2 - 1;
}
function fbm2(x, y, seed) {
  return (
    0.52 * noise2(x, y, seed) +
    0.28 * noise2(x * 2.13 + 7.1, y * 2.13 - 3.4, seed + 17) +
    0.14 * noise2(x * 4.37 - 2.8, y * 4.37 + 9.2, seed + 31) +
    0.06 * noise2(x * 8.91 + 4.5, y * 8.91 - 6.1, seed + 53)
  );
}
function hashString(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function hash2d(seed, x, y, salt) {
  let h = (seed ^ Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(salt, 2147483647)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  h = (h ^ (h >>> 16)) >>> 0;
  return h / 4294967296;
}
function tiledNoise2D(seed, salt, u, v, period) {
  const gx = u * period;
  const gy = v * period;
  const x0 = Math.floor(gx);
  const y0 = Math.floor(gy);
  const fx = gx - x0;
  const fy = gy - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const ix0 = ((x0 % period) + period) % period;
  const iy0 = ((y0 % period) + period) % period;
  const ix1 = (ix0 + 1) % period;
  const iy1 = (iy0 + 1) % period;
  const n00 = hash2d(seed, ix0, iy0, salt);
  const n10 = hash2d(seed, ix1, iy0, salt);
  const n01 = hash2d(seed, ix0, iy1, salt);
  const n11 = hash2d(seed, ix1, iy1, salt);
  return (n00 + (n10 - n00) * sx) + ((n01 + (n11 - n01) * sx) - (n00 + (n10 - n00) * sx)) * sy;
}
function fbmTiled(seed, salt, u, v, basePeriod, octaves = 3) {
  let total = 0;
  let amp = 0.55;
  let norm = 0;
  let period = basePeriod;
  for (let o = 0; o < octaves; o++) {
    total += amp * tiledNoise2D(seed, salt + o * 1013, u, v, period);
    norm += amp;
    amp *= 0.5;
    period *= 2;
  }
  return total / norm;
}

// ---------------------------------------------------------------------------
// Minimal deterministic PNG encoder (colorType 2=RGB, 0=Gray)
// ---------------------------------------------------------------------------
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}
function encodePng(width, height, colorType, rawPixels) {
  const bpp = colorType === 0 ? 1 : 3;
  const stride = width * bpp;
  const filtered = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowOff = y * (stride + 1);
    filtered[rowOff] = 1; // Sub filter
    const srcOff = y * stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? rawPixels[srcOff + x - bpp] : 0;
      filtered[rowOff + 1 + x] = (rawPixels[srcOff + x] - a) & 0xff;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = colorType;
  const idat = zlib.deflateSync(filtered, { level: 9 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------------------
// 1. Bake sandstone far-door slab maps (256x512 albedo + bump, exact match to farDoorSlab.ts)
// ---------------------------------------------------------------------------
function bakeDoorSlabMaps() {
  const W = 128;
  const H = 256;
  const width = FAR_DOOR.leafSize[0];
  const height = FAR_DOOR.leafSize[1];
  const sealRelY = FAR_DOOR.sealCentre[1] - FAR_DOOR.leafLeftCentre[1];
  const sealRadius = FAR_DOOR.sealDiameter * 0.5;
  const albedo = Buffer.alloc(W * H * 3);
  const bump = Buffer.alloc(W * H);

  for (let row = 0; row < H; row++) {
    // flipY = false on GLB textures: PNG row 0 = v=0 (bottom) or row 0 = v=1 (top).
    // In glTF UV space, v=0 is top of PNG image; Three.js BoxGeometry has v=1 at top (+Y), v=0 at bottom (-Y).
    // With flipY = false, PNG row 0 maps to v=0 (bottom), so j = row gives v = (row + 0.5)/H matching DataTexture!
    const v = (row + 0.5) / H;
    const ly = (v - 0.5) * height;
    for (let col = 0; col < W; col++) {
      const u = (col + 0.5) / W;
      const broad = fbm2(u * 3.2 + 1.4, v * 5.6 - 0.9, 4101);
      const med = fbm2(u * 10.5 - 3.1, v * 19.0 + 2.7, 4127);
      const grit = noise2(u * 44.0, v * 88.0, 4159);
      const pitRaw = noise2(u * 30.0 + 7.2, v * 60.0 - 3.9, 4211);
      const pitting = pitRaw > 0.46 ? (pitRaw - 0.46) * 0.52 : 0;
      const bedding = Math.sin((v * 11.0 + broad * 0.45 + med * 0.12) * Math.PI) * 0.028;
      const streak = Math.max(0, fbm2(u * 11.5 + 0.5, v * 2.0 + 5.0, 4177));
      const lintelStreak = Math.pow(v, 1.45) * (0.14 + 0.26 * streak);
      const seamDist = 1.0 - u;
      const seamBevel = Math.exp(-(seamDist * seamDist) / (0.022 * 0.022)) * 0.66;
      const outerEdgeShade = Math.exp(-(u * u) / (0.042 * 0.042)) * 0.38;
      const topShadow = Math.exp(-((1.0 - v) * (1.0 - v)) / (0.085 * 0.085)) * 0.42;
      const foot = clamp01((0.24 - v) / 0.24);
      const cornerProximity = Math.max(
        Math.exp(-(u * u) / (0.34 * 0.34)),
        Math.exp(-(seamDist * seamDist) / (0.22 * 0.22)) * 0.55,
      );
      const footDark = foot * foot * (0.22 + 0.24 * cornerProximity + 0.10 * Math.max(0, -broad));
      const c1 = Math.abs((u - 0.36) * 1.35 - (v - 0.56) * 0.62 + med * 0.042);
      const c2 = Math.abs((u - 0.68) * 1.25 + (v - 0.26) * 0.58 + med * 0.038);
      const c3 = Math.abs((u - 0.52) * 1.15 - (v - 0.80) * 0.45 + med * 0.032);
      let crack = 0;
      if (v > 0.44 && v < 0.70 && c1 < 0.007) crack = Math.max(crack, (1 - c1 / 0.007) * 0.36);
      if (v > 0.16 && v < 0.40 && c2 < 0.0065) crack = Math.max(crack, (1 - c2 / 0.0065) * 0.34);
      if (v > 0.74 && v < 0.89 && c3 < 0.006) crack = Math.max(crack, (1 - c3 / 0.006) * 0.28);
      const dxSeal = (1.0 - u) * width;
      const dySeal = ly - sealRelY;
      const rSeal = Math.hypot(dxSeal, dySeal);
      const sealRing = Math.exp(-((rSeal - sealRadius * 0.48) * (rSeal - sealRadius * 0.48)) / (0.055 * 0.055)) * 0.14;
      const sealBounce = Math.exp(-(rSeal * rSeal) / (sealRadius * sealRadius * 1.45)) * 0.30;
      let shade = 1.0 + bedding + 0.13 * broad + 0.065 * med + 0.035 * grit;
      shade *= 1.0 - lintelStreak - pitting;
      shade *= 1.0 - crack;
      shade *= 1.0 - seamBevel - outerEdgeShade - topShadow - footDark - sealRing;
      shade = Math.max(0.24, Math.min(1.32, shade + sealBounce));
      const p3 = (row * W + col) * 3;
      albedo[p3] = clampByte((204 + 26 * sealBounce) * shade + 6 * broad);
      albedo[p3 + 1] = clampByte((186 + 18 * sealBounce) * shade + 5 * broad);
      albedo[p3 + 2] = clampByte((158 + 4 * sealBounce) * shade - 4 * foot);
      const hVal = clampByte(
        255 *
          (0.66 + 0.14 * med + 0.10 * grit + 0.06 * broad - 0.28 * pitting - 0.52 * crack - 0.52 * seamBevel - 0.22 * sealRing),
      );
      bump[row * W + col] = hVal;
    }
  }
  return {
    albedoPng: encodePng(W, H, 2, albedo),
    bumpPng: encodePng(W, H, 0, bump),
  };
}

// ---------------------------------------------------------------------------
// 2. Bake monumental far-door surround planar maps (albedo 512x512, emissive 256x256, bump 256x256)
//    Bakes ashlar sandstone courses + winged-sun bas-relief + cavetto reed fluting +
//    jamb/cornice/architrave AO + radial sun-seal bounce (eliminating farDoorSurround.onBeforeCompile).
// ---------------------------------------------------------------------------
function evalSandstoneBase(u, v) {
  const seed = 1922;
  const hFloor = hashString('pillars.sandstoneFloor');
  const tu = (((u * 6) % 1) + 1) % 1;
  const tv = (((v * 14) % 1) + 1) % 1;
  const cols = 4;
  const rows = 6;
  const rowIdx = Math.floor(tv * rows);
  const stagger = (rowIdx % 2) * 0.5;
  const fu = (((tu * cols + stagger) % 1) + 1) % 1;
  const fv = (((tv * rows) % 1) + 1) % 1;
  const joint = fu < 0.04 || fu > 0.96 || fv < 0.04 || fv > 0.96;
  const n = fbmTiled(seed, hFloor, tu, tv, 8);
  const grit = tiledNoise2D(seed, hFloor ^ 0x9e37, tu, tv, 32);
  const sandPatch = Math.max(0, fbmTiled(seed, hFloor ^ 0x45d9, tu, tv, 4) - 0.52) * 2.1;
  if (joint) {
    return { r: (128 + grit * 26) / 255, g: (106 + grit * 22) / 255, b: (78 + grit * 16) / 255, h: 0.2 };
  }
  const slabHash = ((rowIdx * 37 + Math.floor(tu * cols + stagger) * 91) % 17) / 17;
  const tint = 0.88 + slabHash * 0.18;
  return {
    r: ((164 + n * 28 + sandPatch * 32) * tint) / 255,
    g: ((136 + n * 24 + sandPatch * 28) * tint) / 255,
    b: ((92 + n * 16 + sandPatch * 22) * tint) / 255,
    h: 0.62 + n * 0.24 + grit * 0.08,
  };
}

function evalSurroundModulation(wx, wy) {
  const fdAx = Math.abs(wx);
  const fdY = wy;
  // Architectural overhang shadows, pilaster seam, winged-sun bas-relief & cavetto fluting
  const pilasterSeam = (1 - smoothstep(0.0, 0.14, Math.abs(fdAx - 1.62))) * (fdY <= 1.42 ? 1 : 0) * 0.7;
  const underCornice = (1 - smoothstep(0.0, 0.44, 2.45 - fdY)) * (fdY <= 2.45 ? 1 : 0);
  const corniceShadowLine = Math.exp(-Math.pow((fdY - 2.35) / 0.065, 2)) * (fdAx <= 2.96 ? 1 : 0);
  const underArch = (1 - smoothstep(0.0, 0.28, 1.42 - fdY)) * (fdY <= 1.42 ? 1 : 0);
  const sillAo = 1 - (1 - smoothstep(-3.52, -2.96, fdY)) * 0.38;

  const frontLintelFace = smoothstep(1.66, 1.72, fdY) * (1 - smoothstep(2.36, 2.42, fdY));
  const dSunDisk = Math.hypot(fdAx, fdY - 2.02);
  const sunDiskFill = smoothstep(0.17, 0.125, dSunDisk) * frontLintelFace;
  const sunDiskGroove = Math.exp(-Math.pow((dSunDisk - 0.172) / 0.028, 2)) * frontLintelFace;
  const wingT = clamp01((fdAx - 0.18) / 1.66);
  const wingMidY = 2.03 + 0.055 * Math.sin(wingT * Math.PI) - 0.03 * wingT;
  const wingHalfH = 0.135 + (0.032 - 0.135) * Math.pow(wingT, 0.85);
  const dyWing = (fdY - wingMidY) / Math.max(wingHalfH, 0.01);
  const wingSpan = smoothstep(0.16, 0.22, fdAx) * (1 - smoothstep(1.62, 1.84, fdAx)) * frontLintelFace;
  const wingFill = wingSpan * (1 - smoothstep(0.76, 1.02, Math.abs(dyWing)));
  const wingGroove = wingSpan * Math.exp(-Math.pow((Math.abs(dyWing) - 1.02) / 0.22, 2));
  const featherFlute = (0.5 + 0.5 * Math.sin(fdAx * 17.0 - (fdY - 2.02) * 11.0)) * (0.65 + 0.35 * Math.sin(dyWing * Math.PI * 2));
  const cavettoMask = smoothstep(2.50, 2.55, fdY) * (1 - smoothstep(2.74, 2.82, fdY)) * (fdAx <= 3.04 ? 1 : 0);
  const cavettoFlute = cavettoMask * (0.5 + 0.5 * Math.sin(fdAx * 18.0));
  const reliefShadow = clamp01(Math.min(0.68, sunDiskGroove * 0.50 + wingGroove * 0.46 + corniceShadowLine * 0.48 + cavettoFlute * 0.17));
  const reliefHighlight = clamp01(Math.min(0.42, sunDiskFill * 0.36 + wingFill * (0.19 + 0.17 * featherFlute) + (1 - cavettoFlute) * cavettoMask * 0.15));
  const portalAo = (1 - pilasterSeam * 0.46) * (1 - underCornice * 0.62) * (1 - underArch * 0.42) * sillAo * (1 - reliefShadow);

  const fireWarmthY = 1 - smoothstep(-3.4, 2.2, fdY);
  const pilasterFrontEdge = (1 - smoothstep(0.0, 0.09, Math.abs(fdAx - 1.44))) * (fdY <= 1.42 ? 1 : 0);
  const archEdge = 1 - smoothstep(0.0, 0.08, Math.abs(fdY - 1.44));
  const torusBand = 1 - smoothstep(0.0, 0.11, Math.abs(fdY - 2.45));
  const bevelCatch = clamp01(pilasterFrontEdge * (0.55 + 0.45 * fireWarmthY) + archEdge * 0.65 + torusBand * 0.82 + reliefHighlight * 1.15);
  const outerPierTone = 1 - smoothstep(1.58, 1.72, fdAx) * (fdY <= 1.40 ? 1 : 0) * 0.22;

  // Radial sunlight bounce from struck sun seal (0, -1.65, -52.85)
  const sealDist = Math.hypot(wx * 0.82, (wy + 1.65) * 0.68);
  const sealHalo = Math.exp(-sealDist * 0.65) * 1.15;
  const pylonFill = Math.exp(-sealDist * 0.26) * 0.38;
  const baseGround = smoothstep(-3.55, -2.95, wy);
  const emScale = (sealHalo + pylonFill) * (0.62 + 0.38 * baseGround) * portalAo * (1 + bevelCatch * 0.62 + reliefHighlight * 0.85);

  return { portalAo, outerPierTone, bevelCatch, reliefHighlight, reliefShadow, emScale };
}

function bakeSurroundMaps() {
  const AW = 256;
  const AH = 256;
  const albedo = Buffer.alloc(AW * AH * 3);
  for (let y = 0; y < AH; y++) {
    const v = (y + 0.5) / AH;
    const wy = -3.6 + v * 6.6;
    for (let x = 0; x < AW; x++) {
      const u = (x + 0.5) / AW;
      const wx = -3.2 + u * 6.4;
      const base = evalSandstoneBase((wx + 12.0) / 20.5, (wy + 8.0) / 42.0);
      const mod = evalSurroundModulation(wx, wy);
      const wF = mod.bevelCatch * 0.65;
      const ftR = 1 + (1.22 - 1) * wF;
      const ftG = 1 + (1.12 - 1) * wF;
      const ftB = 1 + (0.96 - 1) * wF;
      const mul = mod.portalAo * mod.outerPierTone * (1 + mod.reliefHighlight * 0.55);
      // Apply material tint 0xc8c0b2 -> (0.784, 0.753, 0.698)
      const p3 = (y * AW + x) * 3;
      albedo[p3] = clampByte(base.r * 0.784 * mul * ftR * 255);
      albedo[p3 + 1] = clampByte(base.g * 0.753 * mul * ftG * 255);
      albedo[p3 + 2] = clampByte(base.b * 0.698 * mul * ftB * 255);
    }
  }

  const EW = 128;
  const EH = 128;
  const emissive = Buffer.alloc(EW * EH * 3);
  const bump = Buffer.alloc(EW * EH);
  for (let y = 0; y < EH; y++) {
    const v = (y + 0.5) / EH;
    const wy = -3.6 + v * 6.6;
    for (let x = 0; x < EW; x++) {
      const u = (x + 0.5) / EW;
      const wx = -3.2 + u * 6.4;
      const base = evalSandstoneBase((wx + 12.0) / 20.5, (wy + 8.0) / 42.0);
      const mod = evalSurroundModulation(wx, wy);
      // Emissive map carries base sandstone * radial bounce factor (scaled by 0.5 so <=1 fits cleanly in 8-bit sRGB; material emissiveIntensity = 1.72 * showBeam)
      const eMul = mod.emScale * 0.5;
      const p3 = (y * EW + x) * 3;
      emissive[p3] = clampByte(base.r * eMul * 255);
      emissive[p3 + 1] = clampByte(base.g * eMul * 255);
      emissive[p3 + 2] = clampByte(base.b * eMul * 255);
      bump[y * EW + x] = clampByte((base.h + mod.reliefHighlight * 0.35 - mod.reliefShadow * 0.35) * 255);
    }
  }

  return {
    albedoPng: encodePng(AW, AH, 2, albedo),
    emissivePng: encodePng(EW, EH, 2, emissive),
    bumpPng: encodePng(EW, EH, 0, bump),
  };
}

// ---------------------------------------------------------------------------
// 3. Bake compact hammered gold albedo (128x128) for sun seal
// ---------------------------------------------------------------------------
function bakeSunSealAlbedo() {
  const S = 128;
  const seed = 1922;
  const hGold = hashString('pillars.hammeredGold');
  const px = Buffer.alloc(S * S * 3);
  for (let y = 0; y < S; y++) {
    const v = (y + 0.5) / S;
    for (let x = 0; x < S; x++) {
      const u = (x + 0.5) / S;
      const n = fbmTiled(seed, hGold, u, v, 12);
      const fine = tiledNoise2D(seed, hGold ^ 0x3371, u, v, 32);
      const p3 = (y * S + x) * 3;
      px[p3] = clampByte(240 + n * 15);
      px[p3 + 1] = clampByte(192 + n * 18);
      px[p3 + 2] = clampByte(66 + n * 14 + fine * 10);
    }
  }
  return encodePng(S, S, 2, px);
}

// ---------------------------------------------------------------------------
// Geometry helpers
// ---------------------------------------------------------------------------
function makeTransform(px, py, pz, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'XYZ'));
  m.compose(new THREE.Vector3(px, py, pz), q, new THREE.Vector3(sx, sy, sz));
  return m;
}
function mergeParts(parts) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];
  let vertexOffset = 0;
  for (const part of parts) {
    const g = part.geometry.clone();
    if (part.matrix) g.applyMatrix4(part.matrix);
    if (!g.attributes.normal) g.computeVertexNormals();
    const pos = g.attributes.position;
    const nor = g.attributes.normal;
    const uv = g.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      positions.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      normals.push(nor.getX(i), nor.getY(i), nor.getZ(i));
      if (uv) uvs.push(uv.getX(i), uv.getY(i));
      else uvs.push(0, 0);
    }
    const idx = g.getIndex();
    if (idx) {
      for (let i = 0; i < idx.count; i++) indices.push(idx.getX(i) + vertexOffset);
    } else {
      for (let i = 0; i < pos.count; i++) indices.push(i + vertexOffset);
    }
    vertexOffset += pos.count;
    g.dispose();
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  merged.setIndex(indices);
  return merged;
}

function buildFarDoorSurroundGeometry() {
  const parts = [
    { geometry: new THREE.BoxGeometry(...FAR_DOOR.frameJambLeft.size), matrix: makeTransform(...FAR_DOOR.frameJambLeft.centre) },
    { geometry: new THREE.BoxGeometry(...FAR_DOOR.frameJambRight.size), matrix: makeTransform(...FAR_DOOR.frameJambRight.centre) },
    { geometry: new THREE.BoxGeometry(...FAR_DOOR.frameLintel.size), matrix: makeTransform(...FAR_DOOR.frameLintel.centre) },
    { geometry: new THREE.BoxGeometry(1.38, 6.0, 0.26), matrix: makeTransform(-2.17, -0.5, -52.86) },
    { geometry: new THREE.BoxGeometry(1.38, 6.0, 0.26), matrix: makeTransform(2.17, -0.5, -52.86) },
    { geometry: new THREE.BoxGeometry(0.22, 5.1, 0.3), matrix: makeTransform(-1.51, -0.95, -52.82) },
    { geometry: new THREE.BoxGeometry(0.22, 5.1, 0.3), matrix: makeTransform(1.51, -0.95, -52.82) },
    { geometry: new THREE.BoxGeometry(1.52, 0.44, 0.34), matrix: makeTransform(-2.14, -3.28, -52.82) },
    { geometry: new THREE.BoxGeometry(1.52, 0.44, 0.34), matrix: makeTransform(2.14, -3.28, -52.82) },
    { geometry: new THREE.BoxGeometry(5.84, 0.28, 0.3), matrix: makeTransform(0.0, 1.54, -52.8) },
    { geometry: new THREE.CylinderGeometry(0.095, 0.095, 5.96, 10), matrix: makeTransform(0.0, 2.46, -52.72, 0, 0, Math.PI / 2) },
    { geometry: new THREE.BoxGeometry(6.2, 0.38, 0.54), matrix: makeTransform(0.0, 2.68, -52.76) },
    { geometry: new THREE.BoxGeometry(6.16, 0.26, 0.38), matrix: makeTransform(0.0, 2.54, -52.64, -0.46, 0, 0) },
  ];
  const g = mergeParts(parts);
  const pos = g.getAttribute('position');
  const uv = g.getAttribute('uv');
  for (let i = 0; i < pos.count; i++) {
    const wx = pos.getX(i);
    const wy = pos.getY(i);
    uv.setXY(i, clamp01((wx + 3.2) / 6.4), clamp01((wy + 3.6) / 6.6));
  }
  return g;
}

function buildSunSealHalfGeometry(side) {
  const parts = [];
  const radius = FAR_DOOR.sealDiameter * 0.5;
  const profile = [
    [0, 0.014], [radius * 0.35, 0.014], [radius * 0.37, 0.034],
    [radius * 0.33, 0.048], [radius * 0.31, 0.072], [radius * 0.25, 0.106],
    [radius * 0.17, 0.130], [radius * 0.08, 0.143], [0, 0.148],
  ].map(([r, z]) => new THREE.Vector2(r, z));
  parts.push({
    geometry: new THREE.LatheGeometry(profile, 20, side === 1 ? 0 : Math.PI, Math.PI),
    matrix: makeTransform(0, 0, 0, Math.PI / 2, 0, 0),
  });
  const cut = new THREE.Shape();
  cut.moveTo(side * profile[0].y, 0);
  for (const q of profile.slice(1)) cut.lineTo(side * q.y, q.x);
  for (const q of profile.slice(1, -1).reverse()) cut.lineTo(side * q.y, -q.x);
  cut.closePath();
  parts.push({ geometry: new THREE.ShapeGeometry(cut), matrix: makeTransform(0, 0, 0, 0, -side * Math.PI / 2, 0) });
  parts.push({
    geometry: new THREE.TorusGeometry(radius * 0.365, 0.022, 8, 20, Math.PI),
    matrix: makeTransform(0, 0, 0.036, 0, 0, -side * Math.PI / 2),
  });
  const rayCount = 10;
  const innerR = radius * 0.35;
  for (let i = 0; i < rayCount; i++) {
    const frac = (i + 0.5) / rayCount;
    const angle = (side === 1 ? -Math.PI / 2 : Math.PI / 2) + frac * Math.PI;
    const isLong = i % 2 === 0;
    const rayLen = radius * (isLong ? 0.65 : 0.45);
    const rayW = isLong ? 0.046 : 0.036;
    const dist = innerR + rayLen * 0.5;
    parts.push({
      geometry: new THREE.ConeGeometry(rayW, rayLen, 4),
      matrix: makeTransform(Math.cos(angle) * dist, Math.sin(angle) * dist, 0.034, 0, 0, angle - Math.PI / 2, 1, 1, 0.58),
    });
  }
  const g = mergeParts(parts);
  // Bake collar AO & convex dome gold richness into vertex colors (replaces sunSealGold.onBeforeCompile)
  const pos = g.getAttribute('position');
  const nor = g.getAttribute('normal');
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const lx = pos.getX(i);
    const ly = pos.getY(i);
    const nz = Math.abs(nor.getZ(i));
    const sealR = Math.hypot(lx, ly);
    const sealDome = 1 - smoothstep(0.06, 0.32, sealR);
    const collarAo = 1 - Math.exp(-Math.pow((sealR - 0.355) / 0.042, 2)) * 0.72;
    const crest = Math.pow(clamp01(nz), 1.2);
    let r = (0.42 + 1.18 * crest) * collarAo;
    let gr = (0.30 + 1.02 * crest) * collarAo;
    let b = (0.14 + 0.72 * crest) * collarAo;
    r = r * (1 - sealDome * 0.45) + r * 1.24 * (sealDome * 0.45);
    gr = gr * (1 - sealDome * 0.45) + gr * 1.16 * (sealDome * 0.45);
    b = b * (1 - sealDome * 0.45) + b * 0.94 * (sealDome * 0.45);
    col[i * 3] = Math.min(1.6, r);
    col[i * 3 + 1] = Math.min(1.6, gr);
    col[i * 3 + 2] = Math.min(1.6, b);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

// ---------------------------------------------------------------------------
// Multi-node GLB writer (pure binary glTF 2.0)
// ---------------------------------------------------------------------------
function writeMultiMeshGlb(meshEntries) {
  const chunks = [];
  const bufferViews = [];
  const accessors = [];
  const meshes = [];
  const nodes = [];
  let byteOffset = 0;

  const pushBuffer = (typedArr, target) => {
    const raw = Buffer.from(typedArr.buffer, typedArr.byteOffset, typedArr.byteLength);
    const pad = (4 - (raw.length % 4)) % 4;
    chunks.push(raw);
    if (pad) chunks.push(Buffer.alloc(pad));
    const bvIdx = bufferViews.length;
    bufferViews.push({ buffer: 0, byteOffset, byteLength: raw.length, ...(target ? { target } : {}) });
    byteOffset += raw.length + pad;
    return bvIdx;
  };

  for (const entry of meshEntries) {
    const g = entry.geometry;
    const pos = new Float32Array(g.attributes.position.array);
    const nor = new Float32Array(g.attributes.normal.array);
    const uv = new Float32Array(g.attributes.uv.array);
    const idxRaw = g.getIndex().array;
    const useU16 = pos.length / 3 <= 65535;
    const idx = useU16 ? new Uint16Array(idxRaw) : new Uint32Array(idxRaw);

    const minP = [Infinity, Infinity, Infinity];
    const maxP = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < pos.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        if (pos[i + k] < minP[k]) minP[k] = pos[i + k];
        if (pos[i + k] > maxP[k]) maxP[k] = pos[i + k];
      }
    }
    const posAcc = accessors.length;
    accessors.push({ bufferView: pushBuffer(pos, 34962), componentType: 5126, count: pos.length / 3, type: 'VEC3', min: minP, max: maxP });
    const norAcc = accessors.length;
    accessors.push({ bufferView: pushBuffer(nor, 34962), componentType: 5126, count: nor.length / 3, type: 'VEC3' });
    const uvAcc = accessors.length;
    accessors.push({ bufferView: pushBuffer(uv, 34962), componentType: 5126, count: uv.length / 2, type: 'VEC2' });
    const attrs = { POSITION: posAcc, NORMAL: norAcc, TEXCOORD_0: uvAcc };
    if (g.attributes.color) {
      const col = new Float32Array(g.attributes.color.array);
      const colAcc = accessors.length;
      accessors.push({ bufferView: pushBuffer(col, 34962), componentType: 5126, count: col.length / 3, type: 'VEC3' });
      attrs.COLOR_0 = colAcc;
    }
    const idxAcc = accessors.length;
    accessors.push({ bufferView: pushBuffer(idx, 34963), componentType: useU16 ? 5123 : 5125, count: idx.length, type: 'SCALAR' });

    const meshIdx = meshes.length;
    meshes.push({ name: entry.name, primitives: [{ attributes: attrs, indices: idxAcc, material: 0 }] });
    nodes.push({ name: entry.name, mesh: meshIdx });
  }

  const binBuf = Buffer.concat(chunks);
  const gltf = {
    asset: { version: '2.0', generator: 'pipeline/pillars/build_hall_far_door.mjs' },
    scene: 0,
    scenes: [{ nodes: nodes.map((_, i) => i) }],
    nodes,
    meshes,
    materials: [{ name: 'hall_far_door_placeholder', pbrMetallicRoughness: { roughnessFactor: 0.85, metallicFactor: 0.03 } }],
    buffers: [{ byteLength: binBuf.length }],
    bufferViews,
    accessors,
  };
  const jsonRaw = Buffer.from(JSON.stringify(gltf), 'utf8');
  const jsonPad = (4 - (jsonRaw.length % 4)) % 4;
  const jsonBuf = jsonPad ? Buffer.concat([jsonRaw, Buffer.alloc(jsonPad, 0x20)]) : jsonRaw;

  const totalLen = 12 + 8 + jsonBuf.length + 8 + binBuf.length;
  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0);
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(totalLen, 8);
  const jh = Buffer.alloc(8);
  jh.writeUInt32LE(jsonBuf.length, 0);
  jh.writeUInt32LE(0x4e4f534a, 4);
  const bh = Buffer.alloc(8);
  bh.writeUInt32LE(binBuf.length, 0);
  bh.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([header, jh, jsonBuf, bh, binBuf]);
}

function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const surroundGeom = buildFarDoorSurroundGeometry();
  const leafGeomL = new THREE.BoxGeometry(...FAR_DOOR.leafSize);
  const leafGeomR = new THREE.BoxGeometry(...FAR_DOOR.leafSize);
  const sealGeomL = buildSunSealHalfGeometry(-1);
  const sealGeomR = buildSunSealHalfGeometry(1);

  const glb = writeMultiMeshGlb([
    { name: 'far_door_surround', geometry: surroundGeom },
    { name: 'far_door_left_leaf', geometry: leafGeomL },
    { name: 'far_door_right_leaf', geometry: leafGeomR },
    { name: 'sun_seal_left', geometry: sealGeomL },
    { name: 'sun_seal_right', geometry: sealGeomR },
  ]);
  const surroundMaps = bakeSurroundMaps();
  const slabMaps = bakeDoorSlabMaps();
  const sealAlbedo = bakeSunSealAlbedo();

  const outputs = [
    ['hall_far_door.glb', glb],
    ['hall_far_door_surround_albedo.png', surroundMaps.albedoPng],
    ['hall_far_door_surround_emissive.png', surroundMaps.emissivePng],
    ['hall_far_door_surround_bump.png', surroundMaps.bumpPng],
    ['hall_far_door_slab_albedo.png', slabMaps.albedoPng],
    ['hall_far_door_slab_bump.png', slabMaps.bumpPng],
    ['hall_sun_seal_albedo.png', sealAlbedo],
  ];
  let totalBytes = 0;
  for (const [name, buf] of outputs) {
    const outPath = path.join(OUT_DIR, name);
    fs.writeFileSync(outPath, buf);
    const sha = crypto.createHash('sha256').update(buf).digest('hex');
    totalBytes += buf.length;
    console.log(`${name.padEnd(36)} : ${String(buf.length).padStart(7)} B  sha256=${sha}`);
  }
  console.log(`Total bytes                          : ${totalBytes} B`);
}

main();
