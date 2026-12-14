#!/usr/bin/env node
/**
 * Deterministic offline generator for Area 4 (Hall of Pillars) bronze mirrors on stands,
 * wall sconces, and forged iron hardware.
 *
 * Zero bpy dependency — pure Node + Three.js + zlib PNG encoder.
 * Outputs under public/assets/pillars_treasury/:
 *   - hall_mirrors_props.glb        (4 named meshes: mirror_bezel_unit, mirror_face_unit, mirror_stands_and_sconce_cups, iron_sconces)
 *   - hall_bronze_albedo.png        (256x256 sRGB)
 *   - hall_bronze_roughness.png     (128x128 linear grayscale)
 *   - hall_bronze_bump.png          (128x128 linear grayscale)
 *   - hall_mirror_face_albedo.png   (128x128 sRGB)
 *   - hall_mirror_face_emissive.png (128x128 sRGB)
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import * as THREE from 'three';

const REPO_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const OUT_DIR = path.join(REPO_ROOT, 'public/assets/pillars_treasury');

const FLOOR_Y = -3.5;
const MIRRORS = [
  { id: 'mirror_near_right', centre: [2.0, -2.7, -32.337], initialYawDeg: -130, mirrorScale: 1.0 },
  { id: 'mirror_left', centre: [-1.867, -2.7, -37.996], initialYawDeg: 45, mirrorScale: 0.96 },
  { id: 'mirror_far_right', centre: [2.0, -2.7, -38.382], initialYawDeg: -145, mirrorScale: 0.92 },
  { id: 'mirror_small_far', centre: [2.0, -2.7, -44.993], initialYawDeg: -158, mirrorScale: 0.82 },
];
const SCONCES = [
  { side: 'left', wallPos: [-4.95, -0.9, -34.25], flamePos: [-4.68, -0.52, -34.25] },
  { side: 'left', wallPos: [-4.95, -0.9, -45.25], flamePos: [-4.68, -0.52, -45.25] },
  { side: 'right', wallPos: [4.95, -0.9, -34.25], flamePos: [4.68, -0.52, -34.25] },
  { side: 'right', wallPos: [4.95, -0.9, -45.25], flamePos: [4.68, -0.52, -45.25] },
];

// ---------------------------------------------------------------------------
// Deterministic noise & PNG encoder
// ---------------------------------------------------------------------------
function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
function clampByte(v) { return v <= 0 ? 0 : v >= 255 ? 255 : Math.round(v); }
function smoothstep(e0, e1, x) { const t = clamp01((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); }
function hashString(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function hash2d(seed, x, y, salt) {
  let h = (seed ^ Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(salt, 2147483647)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  h = (h ^ (h >>> 16)) >>> 0;
  return h / 4294967296;
}
function tiledNoise2D(seed, salt, u, v, period) {
  const gx = u * period; const gy = v * period;
  const x0 = Math.floor(gx); const y0 = Math.floor(gy);
  const fx = gx - x0; const fy = gy - y0;
  const sx = fx * fx * (3 - 2 * fx); const sy = fy * fy * (3 - 2 * fy);
  const ix0 = ((x0 % period) + period) % period; const iy0 = ((y0 % period) + period) % period;
  const ix1 = (ix0 + 1) % period; const iy1 = (iy0 + 1) % period;
  const n00 = hash2d(seed, ix0, iy0, salt); const n10 = hash2d(seed, ix1, iy0, salt);
  const n01 = hash2d(seed, ix0, iy1, salt); const n11 = hash2d(seed, ix1, iy1, salt);
  return (n00 + (n10 - n00) * sx) + ((n01 + (n11 - n01) * sx) - (n00 + (n10 - n00) * sx)) * sy;
}
function fbmTiled(seed, salt, u, v, basePeriod, octaves = 3) {
  let total = 0, amp = 0.55, norm = 0, period = basePeriod;
  for (let o = 0; o < octaves; o++) {
    total += amp * tiledNoise2D(seed, salt + o * 1013, u, v, period);
    norm += amp; amp *= 0.5; period *= 2;
  }
  return total / norm;
}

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
    filtered[rowOff] = 1;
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
// 1. Bake patinated bronze maps (256x256 albedo, 128x128 roughness, 128x128 bump)
// ---------------------------------------------------------------------------
function bakeBronzeMaps() {
  const seed = 1922;
  const hBronze = hashString('pillars.patinatedBronze');
  const AW = 128, AH = 128;
  const albedo = Buffer.alloc(AW * AH * 3);
  for (let y = 0; y < AH; y++) {
    const v = (y + 0.5) / AH;
    for (let x = 0; x < AW; x++) {
      const u = (x + 0.5) / AW;
      const n = fbmTiled(seed, hBronze, u, v, 8);
      const fine = tiledNoise2D(seed, hBronze ^ 0x61b3, u, v, 28);
      const pits = tiledNoise2D(seed, hBronze ^ 0x29c7, u, v, 44);
      const patina = Math.max(0, fbmTiled(seed, hBronze ^ 0x7a1f, u, v, 6) - 0.52) * 2.2;
      const tarnish = Math.max(0, fbmTiled(seed, hBronze ^ 0x91e3, u, v, 4) - 0.44) * 1.4;
      const pitDark = pits < 0.24 ? (0.24 - pits) * 1.4 : 0;
      const r = (128 + n * 40 + fine * 14) * (1 - patina * 0.50 - tarnish * 0.28 - pitDark * 0.45) + patina * 34;
      const g = (94 + n * 30 + fine * 10) * (1 - patina * 0.22 - tarnish * 0.26 - pitDark * 0.45) + patina * 72;
      const b = (56 + n * 18 + fine * 6) * (1 - patina * 0.14 - tarnish * 0.20 - pitDark * 0.42) + patina * 56;
      const p3 = (y * AW + x) * 3;
      albedo[p3] = clampByte(r);
      albedo[p3 + 1] = clampByte(g);
      albedo[p3 + 2] = clampByte(b);
    }
  }
  const S = 128;
  const rough = Buffer.alloc(S * S);
  const bump = Buffer.alloc(S * S);
  for (let y = 0; y < S; y++) {
    const v = (y + 0.5) / S;
    for (let x = 0; x < S; x++) {
      const u = (x + 0.5) / S;
      const n = fbmTiled(seed, hBronze, u, v, 8);
      const fine = tiledNoise2D(seed, hBronze ^ 0x61b3, u, v, 28);
      const pits = tiledNoise2D(seed, hBronze ^ 0x29c7, u, v, 44);
      const patina = Math.max(0, fbmTiled(seed, hBronze ^ 0x7a1f, u, v, 6) - 0.52) * 2.2;
      const tarnish = Math.max(0, fbmTiled(seed, hBronze ^ 0x91e3, u, v, 4) - 0.44) * 1.4;
      const pitDark = pits < 0.24 ? (0.24 - pits) * 1.4 : 0;
      rough[y * S + x] = clampByte(Math.min(0.95, 0.26 + patina * 0.58 + tarnish * 0.14 + pitDark * 0.16) * 255);
      bump[y * S + x] = clampByte(Math.max(0.08, 0.52 + fine * 0.22 - pitDark * 0.34 + patina * 0.10) * 255);
    }
  }
  return {
    albedoPng: encodePng(AW, AH, 2, albedo),
    roughPng: encodePng(S, S, 0, rough),
    bumpPng: encodePng(S, S, 0, bump),
  };
}

// ---------------------------------------------------------------------------
// 2. Bake polished antique bronze mirror face maps (128x128 albedo + 128x128 emissive)
//    Bakes all UV modulation previously in polishedMirrorBronze.onBeforeCompile!
// ---------------------------------------------------------------------------
function bakeMirrorFaceMaps() {
  const S = 128;
  const seed = 1922;
  const hGold = hashString('pillars.hammeredGold');
  const albedo = Buffer.alloc(S * S * 3);
  const emissive = Buffer.alloc(S * S * 3);
  for (let y = 0; y < S; y++) {
    const v = (y + 0.5) / S;
    for (let x = 0; x < S; x++) {
      const u = (x + 0.5) / S;
      const n = fbmTiled(seed, hGold, u * 2, v * 2, 12);
      const fine = tiledNoise2D(seed, hGold ^ 0x3371, u * 2, v * 2, 32);
      const br = (240 + n * 15) / 255;
      const bg = (192 + n * 18) / 255;
      const bb = (66 + n * 14 + fine * 10) / 255;

      const px = (u - 0.5) * 2.0;
      const py = (v - 0.5) * 2.0;
      const rad = clamp01(Math.hypot(px, py));
      const ang = Math.atan2(py, px);
      const lipWobble = 0.055 * Math.sin(ang * 7.0 + rad * 11.0) + 0.035 * Math.cos(ang * 13.0 - rad * 8.0);
      const lipTarnish = smoothstep(0.76, 0.995, rad + lipWobble * 0.7);
      const sheen = 0.76 + 0.42 * smoothstep(-0.80, 0.85, px * 0.58 + py * 0.81);
      const center = 0.88 + 0.24 * Math.exp(-((px - 0.05) ** 2 + (py - 0.08) ** 2) * 1.35);
      const lum = br * 0.30 + bg * 0.59 + bb * 0.11;
      let ar = (br * 0.62 + lum * 1.06 * 0.38) * sheen * center * (1 - lipTarnish * 0.62 + 0.42 * lipTarnish * 0.62);
      let ag = (bg * 0.62 + lum * 0.96 * 0.38) * sheen * center * (1 - lipTarnish * 0.62 + 0.39 * lipTarnish * 0.62);
      let ab = (bb * 0.62 + lum * 0.76 * 0.38) * sheen * center * (1 - lipTarnish * 0.62 + 0.28 * lipTarnish * 0.62);
      const p3 = (y * S + x) * 3;
      albedo[p3] = clampByte(ar * 255);
      albedo[p3 + 1] = clampByte(ag * 255);
      albedo[p3 + 2] = clampByte(ab * 255);

      const tarnishRing = smoothstep(0.81, 0.99, rad + lipWobble * 0.7);
      const coreDist = Math.hypot((px - 0.04) * 0.96, (py - 0.06) * 0.90);
      const hotspot = Math.exp(-coreDist * coreDist * 1.95);
      const halo = Math.exp(-coreDist * coreDist * 0.68);
      const rimShadow = smoothstep(1.0, 0.42, rad) * (1.0 - 0.44 * tarnishRing);
      const specGrad = 0.90 + 0.24 * smoothstep(-0.8, 0.85, px * 0.58 + py * 0.81);
      const grain = 0.92 + 0.16 * ((ar + ag + ab) / 3);
      let tr = 0.98 * (1 - halo) + 1.28 * halo;
      let tg = 0.72 * (1 - halo) + 1.06 * halo;
      let tb = 0.32 * (1 - halo) + 0.66 * halo;
      tr = tr * (1 - hotspot) + 1.64 * hotspot;
      tg = tg * (1 - hotspot) + 1.50 * hotspot;
      tb = tb * (1 - hotspot) + 1.18 * hotspot;
      tr = tr * (1 - tarnishRing * 0.52) + 0.48 * tarnishRing * 0.52;
      tg = tg * (1 - tarnishRing * 0.52) + 0.37 * tarnishRing * 0.52;
      tb = tb * (1 - tarnishRing * 0.52) + 0.20 * tarnishRing * 0.52;
      const falloff = (0.36 + 0.42 * halo + 0.64 * hotspot) * (0.44 + 0.56 * rimShadow) * specGrad * grain * 0.55;
      emissive[p3] = clampByte(tr * falloff * 255);
      emissive[p3 + 1] = clampByte(tg * falloff * 255);
      emissive[p3 + 2] = clampByte(tb * falloff * 255);
    }
  }
  return {
    albedoPng: encodePng(S, S, 2, albedo),
    emissivePng: encodePng(S, S, 2, emissive),
  };
}

// ---------------------------------------------------------------------------
// Geometry builders
// ---------------------------------------------------------------------------
function makeTransform(px, py, pz, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'XYZ'));
  m.compose(new THREE.Vector3(px, py, pz), q, new THREE.Vector3(sx, sy, sz));
  return m;
}
function mergeParts(parts) {
  const positions = [], normals = [], uvs = [], indices = [];
  let vertexOffset = 0;
  for (const part of parts) {
    const g = part.geometry.clone();
    if (part.matrix) g.applyMatrix4(part.matrix);
    if (!g.attributes.normal) g.computeVertexNormals();
    const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      positions.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      normals.push(nor.getX(i), nor.getY(i), nor.getZ(i));
      if (uv) uvs.push(uv.getX(i), uv.getY(i));
      else uvs.push(0, 0);
    }
    const idx = g.getIndex();
    if (idx) { for (let i = 0; i < idx.count; i++) indices.push(idx.getX(i) + vertexOffset); }
    else { for (let i = 0; i < pos.count; i++) indices.push(i + vertexOffset); }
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

function buildMirrorBezelUnit() {
  const seg = 12;
  const parts = [
    { geometry: new THREE.BoxGeometry(0.36, 0.05, 0.06), matrix: makeTransform(0, 0.04, 0) },
    { geometry: new THREE.BoxGeometry(0.045, 0.44, 0.06), matrix: makeTransform(-0.28, 0.26, 0) },
    { geometry: new THREE.BoxGeometry(0.045, 0.44, 0.06), matrix: makeTransform(0.28, 0.26, 0) },
    { geometry: new THREE.TorusGeometry(0.3, 0.036, 8, seg), matrix: makeTransform(0, 0.46, 0, 0, 0, 0, 0.92, 1.38, 1.0) },
    { geometry: new THREE.CylinderGeometry(0.28, 0.28, 0.03, seg), matrix: makeTransform(0, 0.46, -0.015, Math.PI / 2, 0, 0, 0.92, 1.0, 1.36) },
    { geometry: new THREE.TorusGeometry(0.235, 0.018, 6, 16), matrix: makeTransform(0, 0.46, -0.028, 0, 0, 0, 0.92, 1.36, 1.0) },
    { geometry: new THREE.BoxGeometry(0.52, 0.034, 0.024), matrix: makeTransform(0, 0.46, -0.032) },
    { geometry: new THREE.BoxGeometry(0.034, 0.72, 0.024), matrix: makeTransform(0, 0.46, -0.032) },
    { geometry: new THREE.CylinderGeometry(0.082, 0.112, 0.026, 12), matrix: makeTransform(0, 0.46, -0.036, Math.PI / 2, 0, 0) },
    { geometry: new THREE.SphereGeometry(0.064, 10, 6), matrix: makeTransform(0, 0.46, -0.044, 0, 0, 0, 1.0, 1.0, 0.55) },
  ];
  const g = mergeParts(parts);
  const pos = g.getAttribute('position');
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const lx = pos.getX(i), ly = pos.getY(i), lz = pos.getZ(i);
    const dy = ly - 0.46;
    const radial = Math.hypot(lx / 0.92, dy / 1.36);
    let r = 1.0, gr = 0.86, b = 0.62; // antique dark bronze bezel tint (baked from patinatedBronze.onBeforeCompile)
    if (lz < -0.008 && ly > 0.10) {
      const isBoss = lz < -0.036 && Math.hypot(lx, dy) < 0.12;
      const isBraceOrRing = lz < -0.029 && !isBoss;
      if (isBoss) {
        const domeLift = smoothstep(-0.036, -0.072, lz);
        r = 1.58 + 0.56 * domeLift; gr = 1.20 + 0.40 * domeLift; b = 0.54 + 0.16 * domeLift;
      } else if (isBraceOrRing) {
        r = 1.34; gr = 1.06; b = 0.64;
      } else {
        const edgeAo = 0.30 + 0.16 * (1.0 - smoothstep(0.12, 0.28, radial));
        r = edgeAo * 0.92; gr = edgeAo * 0.84; b = edgeAo * 0.70;
      }
    } else if (ly > 0.10) {
      const rimCrest = smoothstep(0.25, 0.33, radial);
      const collarAo = smoothstep(0.10, 0.22, ly);
      const shade = 0.72 + 0.28 * collarAo;
      r = shade * (1.04 + 0.22 * rimCrest);
      gr = shade * (0.86 + 0.14 * rimCrest);
      b = shade * (0.62 + 0.04 * rimCrest);
    }
    col[i * 3] = r; col[i * 3 + 1] = gr; col[i * 3 + 2] = b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

function buildMirrorFaceUnit() {
  return mergeParts([
    { geometry: new THREE.CylinderGeometry(0.265, 0.265, 0.014, 16), matrix: makeTransform(0, 0.46, 0.008, Math.PI / 2, 0, 0, 0.9, 1.0, 1.34) },
  ]);
}

function buildMirrorStandsAndSconceCups() {
  const seg = 12;
  const parts = [];
  for (const m of MIRRORS) {
    const [mx, , mz] = m.centre;
    const sc = m.mirrorScale;
    parts.push({ geometry: new THREE.CylinderGeometry(0.24 * sc, 0.3 * sc, 0.09, seg), matrix: makeTransform(mx, FLOOR_Y + 0.045, mz) });
    parts.push({ geometry: new THREE.CylinderGeometry(0.12 * sc, 0.19 * sc, 0.14, seg), matrix: makeTransform(mx, FLOOR_Y + 0.16, mz) });
    parts.push({ geometry: new THREE.CylinderGeometry(0.055 * sc, 0.075 * sc, 0.88 * sc, seg), matrix: makeTransform(mx, FLOOR_Y + 0.23 + 0.44 * sc, mz) });
    parts.push({ geometry: new THREE.CylinderGeometry(0.095 * sc, 0.085 * sc, 0.08, seg), matrix: makeTransform(mx, FLOOR_Y + 0.23 + 0.88 * sc, mz) });
  }
  for (const sc of SCONCES) {
    const [, wy, wz] = sc.wallPos;
    parts.push({ geometry: new THREE.CylinderGeometry(0.14, 0.07, 0.24, 10), matrix: makeTransform(sc.flamePos[0], wy + 0.16, wz) });
  }
  const g = mergeParts(parts);
  // Bake pedestal upward sand-dust, verdigris patina & floor-contact AO (previously in patinatedBronze.onBeforeCompile)
  const pos = g.getAttribute('position');
  const nor = g.getAttribute('normal');
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const wy = pos.getY(i);
    const ny = nor.getY(i);
    let r = 0.86, gr = 0.90, b = 0.84; // restrained verdigris bronze base
    const upDust = smoothstep(0.24, 0.76, ny) * (1 - smoothstep(-3.32, -2.98, wy));
    r = r * (1 - upDust * 0.65) + 1.15 * (upDust * 0.65);
    gr = gr * (1 - upDust * 0.65) + 1.06 * (upDust * 0.65);
    b = b * (1 - upDust * 0.65) + 0.90 * (upDust * 0.65);
    const footAo = 0.26 + 0.74 * smoothstep(-3.50, -3.37, wy);
    col[i * 3] = r * footAo;
    col[i * 3 + 1] = gr * footAo;
    col[i * 3 + 2] = b * footAo;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

function buildIronSconces() {
  const parts = [];
  for (const sc of SCONCES) {
    const dir = sc.side === 'left' ? 1 : -1;
    const [wx, wy, wz] = sc.wallPos;
    parts.push({ geometry: new THREE.BoxGeometry(0.06, 0.42, 0.16), matrix: makeTransform(wx + dir * 0.03, wy, wz) });
    parts.push({ geometry: new THREE.BoxGeometry(0.28, 0.05, 0.06), matrix: makeTransform(wx + dir * 0.16, wy + 0.04, wz) });
  }
  return mergeParts(parts);
}

// ---------------------------------------------------------------------------
// Multi-node GLB writer
// ---------------------------------------------------------------------------
function writeMultiMeshGlb(meshEntries) {
  const chunks = [], bufferViews = [], accessors = [], meshes = [], nodes = [];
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
    const minP = [Infinity, Infinity, Infinity], maxP = [-Infinity, -Infinity, -Infinity];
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
    asset: { version: '2.0', generator: 'pipeline/pillars/build_hall_mirrors_props.mjs' },
    scene: 0,
    scenes: [{ nodes: nodes.map((_, i) => i) }],
    nodes, meshes,
    materials: [{ name: 'hall_mirrors_placeholder', pbrMetallicRoughness: { roughnessFactor: 0.54, metallicFactor: 0.52 } }],
    buffers: [{ byteLength: binBuf.length }],
    bufferViews, accessors,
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
  const glb = writeMultiMeshGlb([
    { name: 'mirror_bezel_unit', geometry: buildMirrorBezelUnit() },
    { name: 'mirror_face_unit', geometry: buildMirrorFaceUnit() },
    { name: 'mirror_stands_and_sconce_cups', geometry: buildMirrorStandsAndSconceCups() },
    { name: 'iron_sconces', geometry: buildIronSconces() },
  ]);
  const bronzeMaps = bakeBronzeMaps();
  const faceMaps = bakeMirrorFaceMaps();
  const outputs = [
    ['hall_mirrors_props.glb', glb],
    ['hall_bronze_albedo.png', bronzeMaps.albedoPng],
    ['hall_bronze_roughness.png', bronzeMaps.roughPng],
    ['hall_bronze_bump.png', bronzeMaps.bumpPng],
    ['hall_mirror_face_albedo.png', faceMaps.albedoPng],
    ['hall_mirror_face_emissive.png', faceMaps.emissivePng],
  ];
  let totalBytes = 0;
  for (const [name, buf] of outputs) {
    const outPath = path.join(OUT_DIR, name);
    fs.writeFileSync(outPath, buf);
    const sha = crypto.createHash('sha256').update(buf).digest('hex');
    totalBytes += buf.length;
    console.log(`${name.padEnd(32)} : ${String(buf.length).padStart(7)} B  sha256=${sha}`);
  }
  console.log(`Total bytes                      : ${totalBytes} B`);
}

main();
