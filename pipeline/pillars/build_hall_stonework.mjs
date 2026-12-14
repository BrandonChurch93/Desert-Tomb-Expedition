#!/usr/bin/env node
/**
 * Offline generator for Hall of Pillars carved stonework (Rule 56, zero bpy).
 * Exports:
 *   - public/assets/pillars_treasury/hall_stonework.glb
 *   - public/assets/pillars_treasury/hall_stonework_albedo.png   (512x512 sRGB)
 *   - public/assets/pillars_treasury/hall_stonework_roughness.png (256x256 grayscale)
 *   - public/assets/pillars_treasury/hall_stonework_bump.png      (256x256 grayscale)
 *
 * Bakes all static vertex-color shading AND the static oil-trough coping/wall
 * limestone modulation (previously carvedSandstone.onBeforeCompile) offline so
 * runtime uses a plain MeshStandardMaterial with zero custom shaders and zero
 * hidden browser fallback meshes.
 */

import * as THREE from 'three';
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(__dirname, '../..');
const OUT_DIR = resolve(REPO_ROOT, 'public/assets/pillars_treasury');

// ---------------------------------------------------------------------------
// Deterministic constants matching src/world/pillars/spec.ts (world/layout.json)
// ---------------------------------------------------------------------------
const SEED = 1922;
const COLUMN_RADIAL_SEGMENTS = 14; // matches rough-tier plinth silhouette cleanly
const FLOOR_Y = -3.5;
const CEIL_Y = 5.5;
const HOLE_Z = -40.0;

const COLUMNS = [
  { x: -3.9, z: -31.5, shaftRadius: 0.92, plinthRadius: 1.04, plinthHeight: 0.5, plinthCentreY: -3.25 },
  { x: -3.9, z: -37.0, shaftRadius: 0.92, plinthRadius: 1.04, plinthHeight: 0.5, plinthCentreY: -3.25 },
  { x: -3.9, z: -42.5, shaftRadius: 0.92, plinthRadius: 1.04, plinthHeight: 0.5, plinthCentreY: -3.25 },
  { x: -3.9, z: -48.0, shaftRadius: 0.92, plinthRadius: 1.04, plinthHeight: 0.5, plinthCentreY: -3.25 },
  { x: 3.9, z: -31.5, shaftRadius: 0.92, plinthRadius: 1.04, plinthHeight: 0.5, plinthCentreY: -3.25 },
  { x: 3.9, z: -37.0, shaftRadius: 0.92, plinthRadius: 1.04, plinthHeight: 0.5, plinthCentreY: -3.25 },
  { x: 3.9, z: -42.5, shaftRadius: 0.92, plinthRadius: 1.04, plinthHeight: 0.5, plinthCentreY: -3.25 },
  { x: 3.9, z: -48.0, shaftRadius: 0.92, plinthRadius: 1.04, plinthHeight: 0.5, plinthCentreY: -3.25 },
];

const OIL_TROUGHS = [
  { side: 'left', centre: [-2.55, -3.15, -40.5], size: [0.6, 0.7, 23.0] },
  { side: 'right', centre: [2.55, -3.15, -34.025], size: [0.6, 0.7, 10.05] },
  { side: 'right', centre: [2.55, -3.15, -46.225], size: [0.6, 0.7, 11.55] },
];

// ---------------------------------------------------------------------------
// Deterministic noise helpers matching src/core/random.ts & textures.ts
// ---------------------------------------------------------------------------
function hashString(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function hashInts(a, b, c, d) {
  let h = (a ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ (b >>> 0), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (c >>> 0), 0xc2b2ae35) >>> 0;
  h = Math.imul(h ^ (d >>> 0), 0x27d4eb2f) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

function toUnit(u32) {
  return (u32 >>> 0) / 4294967296;
}

function smooth(t) {
  return t * t * (3 - 2 * t);
}

function tiledNoise2D(seed, salt, u, v, period) {
  const x = u * period;
  const y = v * period;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = smooth(x - x0);
  const fy = smooth(y - y0);
  const ix0 = ((x0 % period) + period) % period;
  const iy0 = ((y0 % period) + period) % period;
  const ix1 = (ix0 + 1) % period;
  const iy1 = (iy0 + 1) % period;
  const v00 = toUnit(hashInts(seed, salt, ix0, iy0));
  const v10 = toUnit(hashInts(seed, salt, ix1, iy0));
  const v01 = toUnit(hashInts(seed, salt, ix0, iy1));
  const v11 = toUnit(hashInts(seed, salt, ix1, iy1));
  return (v00 * (1 - fx) + v10 * fx) * (1 - fy) + (v01 * (1 - fx) + v11 * fx) * fy;
}

function fbmTiled(seed, salt, u, v, basePeriod) {
  let sum = 0;
  let amp = 0.55;
  let norm = 0;
  let p = basePeriod;
  for (let o = 0; o < 4; o++) {
    sum += tiledNoise2D(seed, salt + o * 1013, u, v, p) * amp;
    norm += amp;
    amp *= 0.5;
    p *= 2;
  }
  return sum / norm;
}

// ---------------------------------------------------------------------------
// Minimal dependency-free PNG encoder (RGB or Grayscale, zlib level 9)
// ---------------------------------------------------------------------------
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crc]);
}

function encodePng(width, height, channels, pixels) {
  const colorType = channels === 3 ? 2 : 0;
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = colorType;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * channels;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    pixels.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------------------
// 1. Generate carvedSandstone PBR maps (albedo 512, roughness 256, bump 256)
// ---------------------------------------------------------------------------
function generateMaps() {
  const hCarved = hashString('pillars.carvedSandstone');

  const evalPixel = (u, v) => {
    const n = fbmTiled(SEED, hCarved, u, v, 6);
    const fine = tiledNoise2D(SEED, hCarved ^ 0x3a71, u, v, 24);
    const pits = tiledNoise2D(SEED, hCarved ^ 0x7c19, u, v, 32);
    const strata = tiledNoise2D(SEED, hCarved ^ 0x1e55, u * 0.5, v * 3.0, 6);
    const chisel = tiledNoise2D(SEED, hCarved ^ 0x92b3, u * 2.0, v * 8.0, 8);

    const blockCols = 2;
    const wobble = (tiledNoise2D(SEED, hCarved ^ 0x5521, u, v, 12) - 0.5) * 0.018;
    const uShifted = (((u * blockCols + wobble) % 1) + 1) % 1;
    const blockIdx = Math.floor((((u * blockCols + wobble) % blockCols) + blockCols) % blockCols);
    const blockTone = 0.91 + toUnit(hashInts(SEED, hCarved, blockIdx, 3)) * 0.16;

    const seamDist = Math.min(uShifted, 1 - uShifted);
    const jointHalfW = 0.022;
    const bevelW = 0.056;
    const inJoint = seamDist < jointHalfW;
    const inBevel = !inJoint && seamDist < bevelW;

    const crackWave = Math.abs(v - (0.52 + 0.08 * (n - 0.5)));
    const inCrack = !inJoint && crackWave < 0.01 && fine > 0.48;

    let r = (206 + n * 24 + (strata - 0.5) * 16 + (chisel - 0.5) * 10) * blockTone;
    let g = (196 + n * 22 + (strata - 0.5) * 14 + (chisel - 0.5) * 9) * blockTone;
    let b = (176 + n * 18 + (strata - 0.5) * 12 + (chisel - 0.5) * 8) * blockTone;
    let height = 0.64 + n * 0.16 + (chisel - 0.5) * 0.14;
    let roughness = 0.84 + fine * 0.1;

    if (pits < 0.24) {
      const pitAmt = (0.24 - pits) / 0.24;
      const pitDark = 1.0 - pitAmt * 0.28;
      r *= pitDark;
      g *= pitDark;
      b *= pitDark;
      height -= pitAmt * 0.28;
      roughness = Math.min(0.98, roughness + pitAmt * 0.1);
    }

    if (inJoint) {
      const depth = 1.0 - seamDist / jointHalfW;
      const mul = 0.32 + (1 - depth) * 0.22;
      r *= mul;
      g *= mul;
      b *= mul;
      height = 0.08 + (1 - depth) * 0.14;
      roughness = 0.98;
    } else if (inBevel) {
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

    return {
      r: Math.max(0, Math.min(255, Math.round(r))),
      g: Math.max(0, Math.min(255, Math.round(g))),
      b: Math.max(0, Math.min(255, Math.round(b))),
      roughness: Math.max(0, Math.min(255, Math.round(roughness * 255))),
      height: Math.max(0, Math.min(255, Math.round(Math.max(0.05, Math.min(1.0, height)) * 255))),
    };
  };

  // Encode row 0 as v=0 so flipY=false matches Three.js DataTexture & GLB UV convention identically
  const A = 512;
  const albedo = Buffer.alloc(A * A * 3);
  for (let y = 0; y < A; y++) {
    const v = (y + 0.5) / A;
    for (let x = 0; x < A; x++) {
      const u = (x + 0.5) / A;
      const px = evalPixel(u, v);
      const o = (y * A + x) * 3;
      albedo[o] = px.r;
      albedo[o + 1] = px.g;
      albedo[o + 2] = px.b;
    }
  }

  const M = 256;
  const rough = Buffer.alloc(M * M);
  const bump = Buffer.alloc(M * M);
  for (let y = 0; y < M; y++) {
    const v = (y + 0.5) / M;
    for (let x = 0; x < M; x++) {
      const u = (x + 0.5) / M;
      const px = evalPixel(u, v);
      rough[y * M + x] = px.roughness;
      bump[y * M + x] = px.height;
    }
  }

  return {
    albedoPng: encodePng(A, A, 3, albedo),
    roughPng: encodePng(M, M, 1, rough),
    bumpPng: encodePng(M, M, 1, bump),
  };
}

// ---------------------------------------------------------------------------
// 2. Build exact pillars_carved_stonework geometry + baked vertex colors
// ---------------------------------------------------------------------------
function makeTransform(x, y, z, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'XYZ'));
  m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1));
  return m;
}

function mergeParts(parts) {
  const pos = [];
  const nor = [];
  const uv = [];
  const idx = [];
  let vOff = 0;
  for (const part of parts) {
    const g = part.geometry.clone();
    g.applyMatrix4(part.matrix);
    const p = g.getAttribute('position');
    const n = g.getAttribute('normal');
    const u = g.getAttribute('uv');
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      nor.push(n.getX(i), n.getY(i), n.getZ(i));
      uv.push(u.getX(i), u.getY(i));
    }
    const gi = g.getIndex();
    if (gi) {
      for (let i = 0; i < gi.count; i++) idx.push(gi.getX(i) + vOff);
    } else {
      for (let i = 0; i < p.count; i++) idx.push(i + vOff);
    }
    vOff += p.count;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  out.setIndex(idx);
  return out;
}

function makeVisibleStoneBox(w, h, d, opts = {}) {
  const hx = w * 0.5;
  const hy = h * 0.5;
  const hz = d * 0.5;
  const tz = opts.tileZ ?? Math.max(1, d / 1.15);
  const segsZ = Math.max(1, Math.round(opts.segsZ ?? 1));
  const segsY = Math.max(1, Math.round(opts.segsY ?? 1));
  const pos = [];
  const nor = [];
  const uv = [];
  const idx = [];
  const addQuadUv = (p0, p1, p2, p3, n, u0, v0, u1, v1) => {
    const base = pos.length / 3;
    pos.push(...p0, ...p1, ...p2, ...p3);
    nor.push(...n, ...n, ...n, ...n);
    uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  const vSide = Math.max(0.25, h / 0.8);
  const uCap = Math.max(0.25, w / 0.8);
  for (let s = 0; s < segsZ; s++) {
    const t0 = s / segsZ;
    const t1 = (s + 1) / segsZ;
    const zA = hz - t0 * d;
    const zB = hz - t1 * d;
    const u0 = t0 * tz;
    const u1 = t1 * tz;
    for (let sy = 0; sy < segsY; sy++) {
      const y0 = -hy + (sy / segsY) * h;
      const y1 = -hy + ((sy + 1) / segsY) * h;
      const v0 = (sy / segsY) * vSide;
      const v1 = ((sy + 1) / segsY) * vSide;
      if (!opts.skipPosX) {
        addQuadUv([hx, y0, zA], [hx, y0, zB], [hx, y1, zB], [hx, y1, zA], [1, 0, 0], u0, v0, u1, v1);
      }
      if (!opts.skipNegX) {
        const zN0 = -hz + t0 * d;
        const zN1 = -hz + t1 * d;
        addQuadUv([-hx, y0, zN0], [-hx, y0, zN1], [-hx, y1, zN1], [-hx, y1, zN0], [-1, 0, 0], u0, v0, u1, v1);
      }
    }
    if (!opts.skipTop) {
      addQuadUv([-hx, hy, zA], [hx, hy, zA], [hx, hy, zB], [-hx, hy, zB], [0, 1, 0], 0, u0, uCap, u1);
    }
    if (!opts.skipBottom) {
      const zB0 = -hz + t0 * d;
      const zB1 = -hz + t1 * d;
      addQuadUv([-hx, -hy, zB0], [hx, -hy, zB0], [hx, -hy, zB1], [-hx, -hy, zB1], [0, -1, 0], 0, u0, uCap, u1);
    }
  }
  addQuadUv([-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz], [0, 0, 1], 0, 0, uCap, vSide);
  addQuadUv([hx, -hy, -hz], [-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz], [0, 0, -1], 0, 0, uCap, vSide);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

function buildStoneworkGeometry() {
  const stoneParts = [];

  for (const col of COLUMNS) {
    stoneParts.push({
      geometry: new THREE.CylinderGeometry(col.plinthRadius * 0.96, col.plinthRadius, col.plinthHeight, COLUMN_RADIAL_SEGMENTS),
      matrix: makeTransform(col.x, col.plinthCentreY, col.z),
    });
    stoneParts.push({
      geometry: new THREE.CylinderGeometry(col.shaftRadius * 1.06, col.plinthRadius * 0.96, 0.08, COLUMN_RADIAL_SEGMENTS),
      matrix: makeTransform(col.x, FLOOR_Y + col.plinthHeight + 0.04, col.z),
    });
    stoneParts.push({
      geometry: new THREE.BoxGeometry(1.9, 0.22, 1.9),
      matrix: makeTransform(col.x, CEIL_Y - 0.56, col.z),
    });
  }

  const remapMonolithUv = (g, uScale, uOff, vScale, vOff) => {
    const uv = g.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uOff + uv.getX(i) * uScale, vOff + uv.getY(i) * vScale);
    return g;
  };
  stoneParts.push({ geometry: new THREE.BoxGeometry(0.24, 2.28, 0.34), matrix: makeTransform(4.9, -2.36, -40.52) });
  stoneParts.push({ geometry: new THREE.BoxGeometry(0.24, 2.28, 0.34), matrix: makeTransform(4.9, -2.36, -38.98) });
  stoneParts.push({ geometry: remapMonolithUv(new THREE.BoxGeometry(0.26, 0.56, 1.94), 0.38, 0.06, 0.36, 0.08), matrix: makeTransform(4.88, -1.22, -39.75) });
  stoneParts.push({ geometry: remapMonolithUv(new THREE.BoxGeometry(0.32, 0.26, 2.08), 0.38, 0.56, 0.28, 0.12), matrix: makeTransform(4.84, -0.82, -39.75) });

  stoneParts.push({ geometry: new THREE.BoxGeometry(4.46, 0.055, 0.52, 16, 1, 4), matrix: makeTransform(0.0, FLOOR_Y + 0.0275, -28.26) });
  stoneParts.push({ geometry: remapMonolithUv(new THREE.BoxGeometry(2.9, 0.076, 0.48, 1, 1, 1), 0.38, 0.06, 0.36, 0.08), matrix: makeTransform(0.0, FLOOR_Y - 0.022, -52.96) });
  stoneParts.push({ geometry: new THREE.BoxGeometry(0.64, 0.076, 1.32, 1, 1, 1), matrix: makeTransform(4.92, FLOOR_Y - 0.022, -39.75) });
  for (const sx of [-1, 1]) {
    stoneParts.push({ geometry: new THREE.BoxGeometry(0.11, 3.66, 0.26, 1, 8, 2), matrix: makeTransform(sx * 1.88, FLOOR_Y + 1.83, -28.26) });
  }

  const troughHeatAt = (side, z) => {
    const phase = side === 'left' ? 0.0 : 2.35;
    const w1 = 0.5 + 0.5 * Math.sin(z * 1.18 + phase);
    const w2 = 0.5 + 0.5 * Math.sin(z * 2.65 - phase * 1.4 + 0.9);
    const w3 = 0.5 + 0.5 * Math.cos(z * 0.62 + phase * 0.7);
    const raw = Math.max(0, Math.min(1, w1 * 0.52 + w2 * 0.3 + w3 * 0.18));
    return raw * raw * (3 - 2 * raw);
  };

  for (const trough of OIL_TROUGHS) {
    const [tx, ty, tz] = trough.centre;
    const [tw, th, tl] = trough.size;
    const baseY = ty - th * 0.5;
    const topY = ty + th * 0.5;
    const aisleSign = trough.side === 'left' ? 1 : -1;
    const blockCount = Math.max(4, Math.round(tl / 1.15));
    const blockLen = tl / blockCount;
    const zStart = tz - tl * 0.5;

    const plinthH = 0.11;
    stoneParts.push({
      geometry: makeVisibleStoneBox(tw + 0.07, plinthH, tl, { skipBottom: true }),
      matrix: makeTransform(tx, baseY + plinthH * 0.5, tz),
    });

    const bodyH = th * 0.78 - plinthH;
    const bodyY = baseY + plinthH + bodyH * 0.5;
    const bodyGeo = new THREE.BoxGeometry(tw, bodyH, tl, 1, 1, blockCount);
    const bodyPos = bodyGeo.attributes.position;
    const bodyNor = bodyGeo.attributes.normal;
    const bodyUv = bodyGeo.attributes.uv;
    for (let vi = 0; vi < bodyPos.count; vi++) {
      if (Math.abs(bodyNor.getX(vi)) > 0.5) bodyUv.setX(vi, (bodyPos.getZ(vi) + tl * 0.5) / 1.15);
    }
    const bodyIdx = bodyGeo.getIndex();
    const keptIdx = [];
    for (let ii = 0; ii < bodyIdx.count; ii += 3) {
      const a = bodyIdx.getX(ii);
      if (Math.abs(bodyNor.getY(a)) > 0.5) continue;
      keptIdx.push(a, bodyIdx.getX(ii + 1), bodyIdx.getX(ii + 2));
    }
    bodyGeo.setIndex(keptIdx);
    stoneParts.push({ geometry: bodyGeo, matrix: makeTransform(tx, bodyY, tz) });

    for (let b = 3; b < blockCount; b += 3) {
      stoneParts.push({
        geometry: makeVisibleStoneBox(0.032, bodyH + 0.04, 0.14, {
          skipBottom: true,
          skipNegX: aisleSign > 0,
          skipPosX: aisleSign < 0,
          tileZ: 0.25,
        }),
        matrix: makeTransform(tx + aisleSign * (tw * 0.5 + 0.012), bodyY + 0.02, zStart + b * blockLen),
      });
    }

    const curbW = 0.12;
    const curbH = th * 0.24;
    const curbY = topY - curbH * 0.5;
    const curbLen = tl + 0.02;
    const curbSegsZ = blockCount * 2;
    stoneParts.push({
      geometry: makeVisibleStoneBox(curbW + 0.02, curbH, curbLen, { skipBottom: true, segsZ: curbSegsZ }),
      matrix: makeTransform(tx - (tw * 0.5 - curbW * 0.5) - 0.01, curbY, tz),
    });
    stoneParts.push({
      geometry: makeVisibleStoneBox(curbW + 0.02, curbH, curbLen, { skipBottom: true, segsZ: curbSegsZ }),
      matrix: makeTransform(tx + (tw * 0.5 - curbW * 0.5) + 0.01, curbY, tz),
    });
    stoneParts.push({
      geometry: makeVisibleStoneBox(0.055, 0.055, tl, {
        skipNegX: aisleSign > 0,
        skipPosX: aisleSign < 0,
        segsZ: curbSegsZ,
      }),
      matrix: makeTransform(tx + aisleSign * (tw * 0.5 + 0.008), topY - curbH - 0.015, tz, 0, 0, aisleSign * 0.35),
    });
    const endCapW = Math.max(0.1, tw - curbW * 2);
    const endCapD = 0.13;
    stoneParts.push({
      geometry: makeVisibleStoneBox(endCapW, curbH, endCapD, { skipBottom: true, skipPosX: true, skipNegX: true, tileZ: 0.2 }),
      matrix: makeTransform(tx, curbY, tz - curbLen * 0.5 + endCapD * 0.5),
    });
    stoneParts.push({
      geometry: makeVisibleStoneBox(endCapW, curbH, endCapD, { skipBottom: true, skipPosX: true, skipNegX: true, tileZ: 0.2 }),
      matrix: makeTransform(tx, curbY, tz + curbLen * 0.5 - endCapD * 0.5),
    });
  }

  // Ragged fractured ceiling oculus + sunlit desert-sky aperture cap
  {
    const segs = 32;
    const pos = [];
    const uv = [];
    const idx = [];
    const fractHash = (k) => {
      const s = Math.sin(k * 127.1 + 19.7) * 43758.5453;
      return s - Math.floor(s);
    };
    const oculusR = (i) => {
      const k = i % segs;
      const a = (k / segs) * Math.PI * 2;
      const h1 = fractHash(k * 1.37) - 0.5;
      const h2 = fractHash(k * 3.11 + 5.2) - 0.5;
      const jag = 0.13 * h1 + 0.07 * h2 + 0.08 * Math.sin(a * 3.0 + 0.5) + 0.05 * Math.cos(a * 5.0 - 0.9);
      const leftNotch = Math.exp(-Math.pow(((a - Math.PI) + Math.PI * 3) % (Math.PI * 2) - Math.PI, 2) * 5.5) * 0.22;
      const rx = Math.max(0.42, Math.min(0.74, 0.63 + jag + leftNotch));
      const rz = Math.max(0.32, Math.min(0.68, 0.46 + jag * 0.72 + leftNotch * 0.35));
      const stepY = 0.012 + Math.abs(h1) * 0.032;
      return { rx, rz, stepY };
    };
    const ringCount = 4;
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const { rx, rz, stepY } = oculusR(i);
      const u = (i / segs) * 4.0;
      const outerX = Math.max(Math.abs(ca) > 0.001 ? Math.min(1.06, 0.76 / Math.max(Math.abs(ca), Math.abs(sa))) : 0.76, rx + 0.1);
      pos.push(ca * outerX, CEIL_Y + 0.008, HOLE_Z + sa * outerX);
      uv.push(u, 0.0);
      pos.push(ca * (rx + 0.09), CEIL_Y + 0.002 - stepY * 0.18, HOLE_Z + sa * (rz + 0.08));
      uv.push(u, 0.35);
      pos.push(ca * rx, CEIL_Y + 0.032, HOLE_Z + sa * rz);
      uv.push(u, 0.68);
      pos.push(ca * (rx + 0.04), CEIL_Y + 0.22, HOLE_Z + sa * (rz + 0.03));
      uv.push(u, 1.0);
    }
    for (let i = 0; i < segs; i++) {
      const a0 = i * ringCount;
      const b0 = (i + 1) * ringCount;
      for (let r = 0; r < ringCount - 1; r++) {
        idx.push(a0 + r, b0 + r, b0 + r + 1);
        idx.push(a0 + r, b0 + r + 1, a0 + r + 1);
      }
    }
    const skyCenterIdx = pos.length / 3;
    pos.push(0.0, CEIL_Y + 0.19, HOLE_Z);
    uv.push(0.5, 0.5);
    const skyRingStart = pos.length / 3;
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const { rx, rz } = oculusR(i);
      pos.push(Math.cos(a) * (rx + 0.04), CEIL_Y + 0.19, HOLE_Z + Math.sin(a) * (rz + 0.03));
      uv.push(0.5 + Math.cos(a) * 0.45, 0.5 + Math.sin(a) * 0.45);
    }
    for (let i = 0; i < segs; i++) idx.push(skyCenterIdx, skyRingStart + i, skyRingStart + i + 1);
    const indexedOculus = new THREE.BufferGeometry();
    indexedOculus.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    indexedOculus.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    indexedOculus.setIndex(idx);
    const oculusGeom = indexedOculus.toNonIndexed();
    indexedOculus.dispose();
    oculusGeom.computeVertexNormals();
    stoneParts.push({ geometry: oculusGeom, matrix: new THREE.Matrix4() });
  }

  const geom = mergeParts(stoneParts);
  const pos = geom.attributes.position;
  const nor = geom.attributes.normal;
  const colors = new Float32Array(pos.count * 3);
  const hash2 = (a, b) => {
    const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const smoothstep = (e0, e1, x) => {
    const t = clamp01((x - e0) / (e1 - e0));
    return t * t * (3 - 2 * t);
  };

  for (let i = 0; i < pos.count; i++) {
    const wx = pos.getX(i);
    const wy = pos.getY(i);
    const wz = pos.getZ(i);
    const nx = nor.getX(i);
    const ny = nor.getY(i);
    const inTroughX = smoothstep(1.95, 2.15, Math.abs(wx)) * (1 - smoothstep(2.92, 3.08, Math.abs(wx)));
    const inTroughY = (1 - smoothstep(-2.78, -2.65, wy)) * smoothstep(-3.55, -3.48, wy);
    const mask = inTroughX * inTroughY;
    let r = 1.0;
    let g = 1.0;
    let b = 1.0;

    if (mask > 0.01) {
      const blockId = Math.floor((wz + 52.0) / 1.15);
      const sideKey = wx >= 0 ? 7.3 : 0.0;
      const blockHash = hash2(blockId, sideKey);
      const blockTone = 0.86 + 0.22 * blockHash;
      const blockWarm = (hash2(blockId + 19.0, sideKey + 4.7) - 0.5) * 0.08;
      r = (0.9 + blockWarm) * blockTone;
      g = (0.835 + blockWarm * 0.45) * blockTone;
      b = (0.74 - blockWarm * 0.5) * blockTone;
      const heat = troughHeatAt(wx < 0 ? 'left' : 'right', wz);
      const flarePeak = smoothstep(0.24, 0.82, heat);
      const sootFloorY = -3.02 - flarePeak * 0.16;
      if (wy > sootFloorY) {
        const innerEdge = smoothstep(2.12, 2.34, Math.abs(wx));
        const topLip = smoothstep(-2.87, -2.8, wy);
        const sootVar = 0.72 + 0.28 * hash2(Math.floor(wz * 2.1), sideKey + 3.1);
        const heightGrad = smoothstep(sootFloorY, -2.802, wy);
        const innerLipSoot = topLip * innerEdge * (0.36 + 0.58 * flarePeak) * sootVar * 0.8;
        const outerLickSoot = heightGrad * (0.18 + 0.72 * flarePeak) * (0.54 + 0.34 * innerEdge) * sootVar * 0.74;
        const seamPhase = (((wz + 52.0) / 1.15) % 1 + 1) % 1;
        const seamDist = Math.min(seamPhase, 1 - seamPhase, Math.abs(seamPhase - 0.5));
        const seamSoot = topLip * (0.32 + 0.56 * flarePeak) * (1 - smoothstep(0.0, 0.16, seamDist)) * 0.32;
        const soot = clamp01(Math.max(innerLipSoot, outerLickSoot) + seamSoot);
        r = r * (1 - soot) + 0.155 * soot;
        g = g * (1 - soot) + 0.105 * soot;
        b = b * (1 - soot) + 0.068 * soot;
        const innerBevel = topLip * smoothstep(2.18, 2.3, Math.abs(wx)) * (1 - smoothstep(2.3, 2.42, Math.abs(wx)));
        const flameBounce = innerBevel * (0.55 + 0.45 * flarePeak);
        r += flameBounce * 0.16;
        g += flameBounce * 0.1;
        b += flameBounce * 0.03;
      }
      const underLip = smoothstep(-3.12, -2.99, wy) * (1 - smoothstep(-2.98, -2.92, wy)) * 0.24;
      r *= 1 - underLip;
      g *= 1 - underLip;
      b *= 1 - underLip;
      const baseContact = smoothstep(-3.32, -3.5, wy);
      const baseAo = 1 - baseContact * 0.44;
      const baseSand = baseContact * 0.22;
      r = (r * (1 - baseSand) + 0.84 * baseSand) * baseAo;
      g = (g * (1 - baseSand) + 0.76 * baseSand) * baseAo;
      b = (b * (1 - baseSand) + 0.64 * baseSand) * baseAo;

      // Bake static oil-trough coping/sidewall modulation previously in carvedSandstone.onBeforeCompile
      const csAx = Math.abs(wx);
      if (csAx > 2.08 && csAx < 2.98 && wy > -3.52 && wy < -2.68 && wz > -52.2 && wz < -28.8) {
        const csTopMask = smoothstep(0.35, 0.8, ny);
        if (wy > -2.96) {
          const csLipMask = smoothstep(-2.94, -2.84, wy);
          const csBlock = Math.floor((wz + 29.0) / 0.94);
          const csHash = ((Math.sin(csBlock * 12.9898 + Math.sign(wx) * 4.1414) * 43758.5453) % 1 + 1) % 1;
          const csTone = 0.9 + 0.18 * csHash;
          const csInnerChar = smoothstep(2.26, 2.4, csAx) * (1 - smoothstep(2.68, 2.84, csAx)) * csTopMask * 0.54;
          const mul = (1 + (csTone - 1) * (csLipMask * 0.88)) * (1 - csInnerChar);
          r *= mul;
          g *= mul;
          b *= mul;
        } else {
          const csSideWall = smoothstep(0.45, 0.85, Math.abs(nx)) * (1 - smoothstep(2.38, 2.48, csAx));
          const csUnderShadow = smoothstep(-3.08, -2.965, wy) * csSideWall * 0.58;
          const csPlinthDust = smoothstep(-3.43, -3.385, wy) * (1 - smoothstep(-3.385, -3.35, wy)) * csTopMask * 0.34;
          const csFloorToe = (1 - smoothstep(-3.5, -3.44, wy)) * csSideWall * 0.48;
          // Match linear mix(map*vColor, 0.48, 0.48) in vColor space (average linear limestone map ~ 0.58 -> 0.48/0.58 ~ 0.83)
          const wCool = csSideWall * 0.48;
          r = r * (1 - wCool) + 0.82 * wCool;
          g = g * (1 - wCool) + 0.84 * wCool;
          b = b * (1 - wCool) + 0.83 * wCool;
          r = r * (1 - csPlinthDust) + 0.78 * csPlinthDust;
          g = g * (1 - csPlinthDust) + 0.78 * csPlinthDust;
          b = b * (1 - csPlinthDust) + 0.74 * csPlinthDust;
          const sh = (1 - csUnderShadow) * (1 - csFloorToe);
          r *= sh;
          g *= sh;
          b *= sh;
        }
      }
    } else if (wy > 5.0 && Math.abs(wz - HOLE_Z) < 1.5 && Math.abs(wx) < 1.5) {
      const dist = Math.hypot(wx * 0.94, (wz - HOLE_Z) * 1.18);
      if (wy > CEIL_Y + 0.16 && wy < CEIL_Y + 0.21) {
        const core = clamp01(1.0 - smoothstep(0.22, 0.76, dist));
        r = 8.2 + 8.0 * core;
        g = 7.4 + 7.4 * core;
        b = 5.8 + 6.6 * core;
      } else {
        const grain = 0.84 + 0.32 * hash2(Math.floor((wx + 5.0) * 8.0), Math.floor((wz + 55.0) * 8.0));
        const upperLit = smoothstep(5.53, 5.7, wy);
        const fractureRim = (1.0 - smoothstep(0.46, 0.72, dist)) * (1.0 - upperLit);
        const outerBlend = smoothstep(0.58, 0.9, dist) * (1.0 - upperLit);
        const baseR = 0.068 * outerBlend + 0.115 * (1.0 - outerBlend) + 0.15 * fractureRim;
        const baseG = 0.048 * outerBlend + 0.082 * (1.0 - outerBlend) + 0.11 * fractureRim;
        const baseB = 0.03 * outerBlend + 0.052 * (1.0 - outerBlend) + 0.065 * fractureRim;
        r = (baseR + 2.35 * upperLit) * grain;
        g = (baseG + 2.02 * upperLit) * grain;
        b = (baseB + 1.5 * upperLit) * grain;
      }
    } else if (wx > 4.6 && wz > -40.9 && wz < -38.6 && wy >= -3.55 && wy <= -0.65 && !(wy < -3.46 && wz > -40.34 && wz < -39.16)) {
      const grain = 0.88 + 0.18 * hash2(Math.floor((wy + 4.0) * 3.2), Math.floor((wz + 42.0) * 3.2));
      const footAo = 0.62 + 0.38 * smoothstep(-3.5, -3.02, wy);
      const wallRecess = 1.0 - smoothstep(4.82, 5.04, wx) * 0.34;
      const underLintel = 1.0 - smoothstep(-1.66, -1.48, wy) * (1.0 - smoothstep(-1.46, -1.34, wy)) * 0.32;
      const corniceShade = 1.0 - smoothstep(-1.05, -0.68, wy) * 0.18;
      const fireWarm = (1.0 - smoothstep(-3.2, -1.35, wy)) * footAo * wallRecess * 0.22;
      const shade = grain * footAo * wallRecess * underLintel * corniceShade;
      // Slightly tempered albedo (~0.88) replaces runtime pylon highlight roll-off without custom shader
      r = (0.58 + fireWarm * 0.9) * shade * 0.88;
      g = (0.48 + fireWarm * 0.56) * shade * 0.88;
      b = (0.36 + fireWarm * 0.24) * shade * 0.88;
    } else if (wy > 4.5 && Math.abs(wx) > 2.5) {
      const grain = 0.9 + 0.18 * hash2(Math.floor((wx + 6.0) * 3.1), Math.floor((wz + 55.0) * 3.1));
      const topAo = 1.0 - smoothstep(4.85, 5.05, wy) * 0.34;
      const shade = grain * topAo;
      r = 0.34 * shade;
      g = 0.24 * shade;
      b = 0.15 * shade;
    } else if (wy < -2.8 && Math.abs(wx) > 2.75 && Math.abs(wx) < 5.05) {
      const grain = 0.9 + 0.18 * hash2(Math.floor((wx + 6.0) * 3.5), Math.floor((wz + 55.0) * 3.5));
      const floorAo = 1.0 - smoothstep(-3.3, -3.5, wy) * 0.42;
      const collarAo = 1.0 - smoothstep(-3.04, -2.92, wy) * 0.36;
      const aisleSoot = 1.0 - (1.0 - smoothstep(2.8, 3.55, Math.abs(wx))) * smoothstep(-3.26, -2.94, wy) * 0.24;
      const shade = grain * floorAo * collarAo * aisleSoot;
      r = 0.8 * shade;
      g = 0.72 * shade;
      b = 0.6 * shade;
    } else if (wz > -28.56 && Math.abs(wx) < 2.3 && wy < -3.38) {
      const grain = 0.9 + 0.18 * hash2(Math.floor((wx + 4.0) * 2.4), Math.floor((wz + 30.0) * 6.0));
      const centerSpan = 1.0 - smoothstep(1.18, 2.2, Math.abs(wx));
      const rampFade = 1.0 - smoothstep(-28.28, -28.0, wz) * 0.68;
      const topLip = smoothstep(-3.5, -3.445, wy);
      const warmGraze = centerSpan * rampFade * (0.4 + 0.6 * topLip);
      r = (0.58 + 0.78 * warmGraze) * grain;
      g = (0.52 + 0.62 * warmGraze) * grain;
      b = (0.44 + 0.36 * warmGraze) * grain;
    } else if (wz > -28.45 && Math.abs(wx) > 1.78 && Math.abs(wx) < 2.02 && wy >= -3.52 && wy < 0.25) {
      const grain = 0.88 + 0.2 * hash2(Math.floor((wx + 4.0) * 5.0), Math.floor((wy + 4.0) * 3.2));
      const upwardFade = 1.0 - smoothstep(-3.2, -0.25, wy);
      const footContact = 0.5 + 0.5 * smoothstep(-3.5, -3.08, wy);
      const hallSide = 1.0 - smoothstep(-28.39, -28.13, wz) * 0.64;
      const innerEdge = 1.0 - smoothstep(1.825, 1.935, Math.abs(wx)) * 0.42;
      const flameGraze = upwardFade * footContact * hallSide * innerEdge;
      const floorBounce = (1.0 - smoothstep(-3.42, -1.75, wy)) * (0.42 + 0.58 * smoothstep(-28.39, -28.13, wz));
      r = (0.44 + 2.15 * flameGraze + 1.05 * floorBounce) * grain;
      g = (0.4 + 1.44 * flameGraze + 0.74 * floorBounce) * grain;
      b = (0.34 + 0.62 * flameGraze + 0.36 * floorBounce) * grain;
    } else if (wy < -3.45 && ((wz < -52.68 && Math.abs(wx) < 1.55) || (wx > 4.55 && wz > -40.5 && wz < -39.0))) {
      const grain = 0.9 + 0.16 * hash2(Math.floor((wx + 6.0) * 3.2), Math.floor((wz + 55.0) * 3.2));
      const topLift = 0.78 + 0.22 * smoothstep(-3.55, -3.484, wy);
      r = 0.86 * grain * topLift;
      g = 0.74 * grain * topLift;
      b = 0.56 * grain * topLift;
    }

    colors[i * 3] = r;
    colors[i * 3 + 1] = g;
    colors[i * 3 + 2] = b;
  }
  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geom;
}

// ---------------------------------------------------------------------------
// 3. Minimal deterministic GLB 2.0 binary writer (POSITION, NORMAL, UV, COLOR_0, indices)
// ---------------------------------------------------------------------------
function writeGlb(geom) {
  const pos = new Float32Array(geom.attributes.position.array);
  const nor = new Float32Array(geom.attributes.normal.array);
  const uv = new Float32Array(geom.attributes.uv.array);
  const col = new Float32Array(geom.attributes.color.array);
  const idxRaw = geom.getIndex().array;
  const useU32 = pos.length / 3 > 65535;
  const idx = useU32 ? new Uint32Array(idxRaw) : new Uint16Array(idxRaw);

  const minP = [Infinity, Infinity, Infinity];
  const maxP = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < pos.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      if (pos[i + k] < minP[k]) minP[k] = pos[i + k];
      if (pos[i + k] > maxP[k]) maxP[k] = pos[i + k];
    }
  }

  const pad4 = (buf) => {
    const rem = buf.length % 4;
    return rem === 0 ? buf : Buffer.concat([buf, Buffer.alloc(4 - rem)]);
  };
  const bPos = pad4(Buffer.from(pos.buffer, pos.byteOffset, pos.byteLength));
  const bNor = pad4(Buffer.from(nor.buffer, nor.byteOffset, nor.byteLength));
  const bUv = pad4(Buffer.from(uv.buffer, uv.byteOffset, uv.byteLength));
  const bCol = pad4(Buffer.from(col.buffer, col.byteOffset, col.byteLength));
  const bIdx = pad4(Buffer.from(idx.buffer, idx.byteOffset, idx.byteLength));

  const offsets = [
    0,
    bPos.length,
    bPos.length + bNor.length,
    bPos.length + bNor.length + bUv.length,
    bPos.length + bNor.length + bUv.length + bCol.length,
  ];
  const binBuf = Buffer.concat([bPos, bNor, bUv, bCol, bIdx]);
  const vCount = pos.length / 3;

  const gltf = {
    asset: { version: '2.0', generator: 'pipeline/pillars/build_hall_stonework.mjs' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ name: 'pillars_carved_stonework', mesh: 0 }],
    meshes: [
      {
        name: 'pillars_carved_stonework',
        primitives: [
          {
            attributes: { POSITION: 0, NORMAL: 1, TEXCOORD_0: 2, COLOR_0: 3 },
            indices: 4,
            mode: 4,
          },
        ],
      },
    ],
    buffers: [{ byteLength: binBuf.length }],
    bufferViews: [
      { buffer: 0, byteOffset: offsets[0], byteLength: pos.byteLength, target: 34962 },
      { buffer: 0, byteOffset: offsets[1], byteLength: nor.byteLength, target: 34962 },
      { buffer: 0, byteOffset: offsets[2], byteLength: uv.byteLength, target: 34962 },
      { buffer: 0, byteOffset: offsets[3], byteLength: col.byteLength, target: 34962 },
      { buffer: 0, byteOffset: offsets[4], byteLength: idx.byteLength, target: 34963 },
    ],
    accessors: [
      { bufferView: 0, componentType: 5126, count: vCount, type: 'VEC3', min: minP, max: maxP },
      { bufferView: 1, componentType: 5126, count: vCount, type: 'VEC3' },
      { bufferView: 2, componentType: 5126, count: vCount, type: 'VEC2' },
      { bufferView: 3, componentType: 5126, count: vCount, type: 'VEC3' },
      { bufferView: 4, componentType: useU32 ? 5125 : 5123, count: idx.length, type: 'SCALAR' },
    ],
  };

  let jsonBuf = Buffer.from(JSON.stringify(gltf), 'utf8');
  const jRem = jsonBuf.length % 4;
  if (jRem !== 0) jsonBuf = Buffer.concat([jsonBuf, Buffer.alloc(4 - jRem, 0x20)]);

  const totalLen = 12 + 8 + jsonBuf.length + 8 + binBuf.length;
  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0);
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(totalLen, 8);

  const jHdr = Buffer.alloc(8);
  jHdr.writeUInt32LE(jsonBuf.length, 0);
  jHdr.writeUInt32LE(0x4e4f534a, 4);

  const bHdr = Buffer.alloc(8);
  bHdr.writeUInt32LE(binBuf.length, 0);
  bHdr.writeUInt32LE(0x004e4942, 4);

  return Buffer.concat([header, jHdr, jsonBuf, bHdr, binBuf]);
}

function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  const geom = buildStoneworkGeometry();
  const glb = writeGlb(geom);
  const { albedoPng, roughPng, bumpPng } = generateMaps();

  const files = [
    ['hall_stonework.glb', glb],
    ['hall_stonework_albedo.png', albedoPng],
    ['hall_stonework_roughness.png', roughPng],
    ['hall_stonework_bump.png', bumpPng],
  ];
  let total = 0;
  for (const [name, buf] of files) {
    const p = resolve(OUT_DIR, name);
    writeFileSync(p, buf);
    const sha = createHash('sha256').update(buf).digest('hex');
    total += buf.length;
    console.log(`${name.padEnd(30)} : ${String(buf.length).padStart(7)} B  sha256=${sha}`);
  }
  console.log(`Total triangles                : ${geom.getIndex().count / 3}`);
  console.log(`Total bytes                    : ${total} B`);
  geom.dispose();
}

main();
