#!/usr/bin/env node
/**
 * Deterministic offline generator for Area 4 (Hall of Pillars) recessed oil-trough beds,
 * wind-blown sand drifts, and weathered limestone floor chips.
 *
 * Zero bpy dependency — pure Node + Three.js + zlib PNG encoder.
 * Outputs under public/assets/pillars_treasury/:
 *   - hall_oil_beds.glb             (3 named meshes: oil_beds, sand_drifts, floor_debris_unit)
 *   - hall_oil_bed_emissive.png     (64x256 sRGB molten ember veins)
 *   - hall_oil_bed_roughness.png    (64x256 linear grayscale oil crust)
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import * as THREE from 'three';

const REPO_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const OUT_DIR = path.join(REPO_ROOT, 'public/assets/pillars_treasury');

const FLOOR_Y = -3.5;
const OIL_TROUGHS = [
  { side: 'left', centre: [-2.55, -3.15, -40.5], size: [0.6, 0.7, 23.0] },
  { side: 'right', centre: [2.55, -3.15, -34.025], size: [0.6, 0.7, 10.05] },
  { side: 'right', centre: [2.55, -3.15, -46.225], size: [0.6, 0.7, 11.55] },
];
const COLUMNS = [
  { side: 'left', z: -31.5 }, { side: 'left', z: -37.0 }, { side: 'left', z: -42.5 }, { side: 'left', z: -48.0 },
  { side: 'right', z: -31.5 }, { side: 'right', z: -37.0 }, { side: 'right', z: -42.5 }, { side: 'right', z: -48.0 },
];

// Deterministic PRNG & noise
function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
function clampByte(v) { return v <= 0 ? 0 : v >= 255 ? 255 : Math.round(v); }
function smoothstep(e0, e1, x) { const t = clamp01((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); }
function oilHash(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function oilNoise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = oilHash(ix, iy), b = oilHash(ix + 1, iy), c = oilHash(ix, iy + 1), d = oilHash(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}
function createStream(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function troughHeatAt(side, z) {
  // Smooth organic flame-cluster heat modulation along each trough
  const phase = side === 'left' ? 0.4 : 1.9;
  const w1 = 0.5 + 0.5 * Math.sin(z * 0.72 + phase);
  const w2 = 0.5 + 0.5 * Math.cos(z * 1.48 - phase * 1.3);
  return clamp01(0.28 + 0.48 * w1 + 0.24 * w2);
}

// PNG encoder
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
// Bake molten oil-bed emissive & crust roughness maps (128x512 charred pitch & ember fissures)
// ---------------------------------------------------------------------------
function oilFbm(x, y) {
  return (
    oilNoise(x, y) * 0.54 +
    oilNoise(x * 2.15 + 7.3, y * 2.15 + 3.7) * 0.30 +
    oilNoise(x * 4.4 + 13.1, y * 4.4 + 9.2) * 0.16
  );
}
function oilRidge(x, y) {
  const n = oilNoise(x, y);
  return 1.0 - Math.abs(n * 2.0 - 1.0);
}

function bakeOilBedMaps() {
  const W = 96, H = 384;
  const emissive = Buffer.alloc(W * H * 3);
  const rough = Buffer.alloc(W * H);
  for (let y = 0; y < H; y++) {
    const v = (y + 0.5) / H;
    const wz = -29.0 - v * 23.0;
    for (let x = 0; x < W; x++) {
      const u = (x + 0.5) / W;
      const edgeDist = Math.abs(u - 0.5) * 2.0; // 0 at center, 1 at stone rim
      const opx = u * 5.2, opz = wz * 2.4;

      // Cracked charred pitch islands near rim, glossy molten oil slicks in center
      const crustFbm = oilFbm(opx, opz);
      const fissure1 = oilRidge(opx * 1.85 + 2.3, opz * 1.85 + 1.1);
      const fissure2 = oilRidge(opx * 3.9 + 8.7, opz * 3.9 + 5.4);
      const fissure = smoothstep(0.62, 0.94, fissure1 * 0.65 + fissure2 * 0.35);

      const rimChar = smoothstep(0.45, 0.96, edgeDist);
      const crustMask = clamp01(smoothstep(0.36, 0.72, crustFbm + rimChar * 0.38) * (1.0 - fissure * 0.72));
      // Glossy liquid oil in molten channel (0.09–0.22), matte soot-charred pitch crust at rim (0.74–0.92)
      const rVal = 0.10 + 0.78 * crustMask + 0.06 * (1.0 - fissure) * rimChar;
      rough[y * W + x] = clampByte(clamp01(rVal) * 255);

      // Luminous white-gold/amber molten core veins fading into deep ember-red fissures under charred rim
      const centerChannel = 1.0 - smoothstep(0.18, 0.92, edgeDist);
      const hotPool = smoothstep(0.28, 0.74, oilFbm(opx * 1.4 + 4.1, opz * 1.4 + 2.9)) * centerChannel;
      const emberVein = clamp01(hotPool * 0.78 + fissure * (0.48 + 0.52 * centerChannel));
      const glow = 0.04 + 0.94 * emberVein * (1.0 - rimChar * 0.68);
      const whiteHot = smoothstep(0.62, 0.96, emberVein) * centerChannel;

      const tr = (0.68 + 0.44 * emberVein) + 0.12 * whiteHot;
      const tg = (0.16 + 0.58 * emberVein) + 0.24 * whiteHot;
      const tb = (0.03 + 0.14 * emberVein) + 0.36 * whiteHot;
      const p3 = (y * W + x) * 3;
      emissive[p3] = clampByte(glow * tr * 255);
      emissive[p3 + 1] = clampByte(glow * tg * 255);
      emissive[p3 + 2] = clampByte(glow * tb * 255);
    }
  }
  return {
    emissivePng: encodePng(W, H, 2, emissive),
    roughPng: encodePng(W, H, 0, rough),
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

function buildOilBeds() {
  const parts = [];
  for (const t of OIL_TROUGHS) {
    const [tx, ty, tz] = t.centre;
    const [tw, th, tl] = t.size;
    const segsX = 8;
    const segsZ = Math.max(12, Math.round(tl / 0.45));
    const bedW = tw - 0.22;
    const bedL = tl - 0.24;
    const box = new THREE.BoxGeometry(bedW, 0.05, bedL, segsX, 1, segsZ);
    const p = box.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const lx = p.getX(i);
      const ly = p.getY(i);
      const lz = p.getZ(i);
      if (ly > 0) {
        // Sculpt concave recessed oil meniscus + hardened pitch-and-char crust ridges along stone rim
        const uNorm = Math.abs(lx) / (bedW * 0.5); // 0 center .. 1 rim
        const wz = tz + lz;
        const wx = tx + lx;
        const meniscus = -0.014 * (1.0 - uNorm * uNorm) + 0.022 * Math.pow(uNorm, 2.4);
        const crustBump = (oilFbm(wx * 5.5, wz * 3.2) - 0.5) * (0.012 + 0.024 * uNorm);
        const oilRipple = Math.sin(wz * 4.8 + wx * 7.2) * 0.003 * (1.0 - uNorm);
        p.setY(i, ly + meniscus + crustBump + oilRipple);
      }
    }
    box.computeVertexNormals();
    parts.push({
      geometry: box,
      matrix: makeTransform(tx, ty + th * 0.32, tz),
    });
  }
  const g = mergeParts(parts);
  g.computeVertexNormals();
  const pos = g.getAttribute('position');
  const uv = g.getAttribute('uv');
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const ox = pos.getX(i), oz = pos.getZ(i);
    const side = ox < 0 ? 'left' : 'right';
    const heat = troughHeatAt(side, oz);
    const centerDist = Math.abs(Math.abs(ox) - 2.55) / 0.19;
    const rimChar = smoothstep(0.55, 1.0, centerDist);
    const edgeCool = 1.0 - Math.min(1, centerDist * centerDist) * 0.62;
    const pulse = (0.28 + 0.72 * heat) * edgeCool;
    col[i * 3] = Math.min(1, (0.16 + 0.84 * pulse) * (1.0 - rimChar * 0.42));
    col[i * 3 + 1] = Math.min(1, (0.12 + 0.80 * pulse) * (1.0 - rimChar * 0.52));
    col[i * 3 + 2] = Math.min(1, (0.08 + 0.64 * pulse) * (1.0 - rimChar * 0.60));
    // Planar trough UVs matching bakeOilBedMaps (u across trough width, v along Z)
    const u = clamp01((Math.abs(ox) - 2.36) / 0.38);
    const v = clamp01((-29.0 - oz) / 23.0);
    uv.setXY(i, u, v);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

function makeSandDriftDisc(radius, crestH, segs = 10) {
  const baseLift = 0.023;
  const pos = [0, baseLift + crestH, 0];
  const nor = [0, 1, 0];
  const uv = [0.5, 0.5];
  const idx = [];
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    pos.push(ca * radius, baseLift, sa * radius);
    nor.push(ca * 0.12, 0.993, sa * 0.12);
    uv.push(0.5 + ca * 0.5, 0.5 + sa * 0.5);
  }
  for (let i = 1; i <= segs; i++) idx.push(0, i + 1, i);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

function buildSandDrifts() {
  const next = createStream(192204);
  const parts = [];
  for (const col of COLUMNS) {
    const dir = col.side === 'left' ? 1 : -1;
    const bx = col.side === 'left' ? -1.76 : 1.76;
    parts.push({
      geometry: makeSandDriftDisc(0.72 + next() * 0.18, 0.012 + next() * 0.006, 10),
      matrix: makeTransform(bx + dir * 0.06, FLOOR_Y, col.z + (next() - 0.5) * 0.9, 0, next() * Math.PI, 0, 0.92, 1.0, 1.65),
    });
  }
  const aislePatches = [
    [-0.55, -31.4, 0.88, 0.006, 1.50],
    [0.62, -36.8, 0.86, 0.006, 1.55],
    [-0.48, -42.6, 0.90, 0.006, 1.55],
    [0.52, -47.6, 0.84, 0.006, 1.45],
    [-0.82, -50.6, 0.72, 0.010, 1.20],
    [0.84, -50.5, 0.72, 0.010, 1.20],
  ];
  for (const [ax, az, ar, ah, azScale] of aislePatches) {
    parts.push({
      geometry: makeSandDriftDisc(ar + next() * 0.10, ah + next() * 0.006, 10),
      matrix: makeTransform(ax, FLOOR_Y, az, 0, next() * Math.PI, 0, 1.02, 1.0, azScale),
    });
  }
  return mergeParts(parts);
}

function buildFloorDebrisUnit() {
  const g = new THREE.DodecahedronGeometry(0.065, 0);
  const pos = g.attributes.position;
  const col = new Float32Array(pos.count * 3);
  for (let v = 0; v < pos.count; v++) {
    const ny = clamp01((pos.getY(v) + 0.065) / 0.13);
    const baseAo = 0.18 + 0.82 * Math.sqrt(ny);
    const topDust = 1.0 + ny * 0.42;
    col[v * 3] = 0.76 * baseAo * topDust;
    col[v * 3 + 1] = 0.88 * baseAo * topDust;
    col[v * 3 + 2] = 1.12 * baseAo * topDust;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (!g.getIndex()) {
    const idx = [];
    for (let i = 0; i < pos.count; i++) idx.push(i);
    g.setIndex(idx);
  }
  return g;
}

// Multi-node GLB writer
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
    const uv = g.attributes.uv ? new Float32Array(g.attributes.uv.array) : new Float32Array((pos.length / 3) * 2);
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
    asset: { version: '2.0', generator: 'pipeline/pillars/build_hall_oil_beds.mjs' },
    scene: 0,
    scenes: [{ nodes: nodes.map((_, i) => i) }],
    nodes, meshes,
    materials: [{ name: 'hall_oil_beds_placeholder', pbrMetallicRoughness: { roughnessFactor: 0.35, metallicFactor: 0.20 } }],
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
    { name: 'oil_beds', geometry: buildOilBeds() },
    { name: 'sand_drifts', geometry: buildSandDrifts() },
    { name: 'floor_debris_unit', geometry: buildFloorDebrisUnit() },
  ]);
  const oilMaps = bakeOilBedMaps();
  const outputs = [
    ['hall_oil_beds.glb', glb],
    ['hall_oil_bed_emissive.png', oilMaps.emissivePng],
    ['hall_oil_bed_roughness.png', oilMaps.roughPng],
  ];
  let totalBytes = 0;
  for (const [name, buf] of outputs) {
    const outPath = path.join(OUT_DIR, name);
    fs.writeFileSync(outPath, buf);
    const sha = crypto.createHash('sha256').update(buf).digest('hex');
    totalBytes += buf.length;
    console.log(`${name.padEnd(28)} : ${String(buf.length).padStart(7)} B  sha256=${sha}`);
  }
  console.log(`Total bytes                  : ${totalBytes} B`);
}

main();
