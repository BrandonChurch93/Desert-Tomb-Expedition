#!/usr/bin/env node
// Deterministic offline builder for remaining Key Room stand-ins (Ruling 538bg):
// 1. Iron hardware (keyroom.spiked-ceiling-slab + keyroom.recess-chain-iron):
//    - public/assets/keyroom/iron_hardware.glb (keyroom_chains_iron, keyroom_counterweights_iron,
//      keyroom_recess_chain_iron, keyroom_slab_chains_iron)
//    - public/assets/keyroom/forged_iron_{albedo,roughness,bump}.webp (256x256)
// 2. Exit doorway inner reveal (keyroom.exit-inner-reveal):
//    - public/assets/keyroom/exit_inner_reveal.glb
//    - public/assets/keyroom/exit_reveal_{albedo,bump}.webp (256x256)
// 3. Left wall seam masonry (keyroom.left-wall-seam-masonry):
//    - public/assets/keyroom/left_wall_seam_masonry.glb (reuses shell_ashlar WebPs)
// 4. Key contact shadow (keyroom.key-contact-shadow):
//    - public/assets/keyroom/key_contact_shadow.glb
//    - public/assets/keyroom/key_contact_shadow.webp (128x64 RGBA)
// 5. Key Room cobwebs (ramp.cobwebs):
//    - public/assets/keyroom/cobwebs.glb
//    - public/assets/keyroom/cobweb_threads.webp (256x256 RGBA)
//
// Usage: node pipeline/keyroom/build_remaining_standins.mjs

import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import * as THREE from 'three';

const REPO_ROOT = resolve(import.meta.dirname, '../..');
const OUT_DIR = join(REPO_ROOT, 'public/assets/keyroom');
mkdirSync(OUT_DIR, { recursive: true });

// ---------------------------------------------------------------------------
// Deterministic hash & noise helpers matching src/world/keyroom/textures.ts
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
  h = Math.imul(h ^ (d >>> 0), 0x27d4eb2d) >>> 0;
  h ^= h >>> 15;
  return h >>> 0;
}

function toUnit(h) {
  return (h >>> 0) / 4294967296;
}

function smooth(t) {
  return t * t * (3 - 2 * t);
}

function tiledNoise2D(seed, salt, u, v, period) {
  const px = ((u % 1) + 1) % 1 * period;
  const py = ((v % 1) + 1) % 1 * period;
  const x0 = Math.floor(px) % period;
  const y0 = Math.floor(py) % period;
  const x1 = (x0 + 1) % period;
  const y1 = (y0 + 1) % period;
  const fx = smooth(px - Math.floor(px));
  const fy = smooth(py - Math.floor(py));
  const v00 = toUnit(hashInts(seed, salt, x0, y0));
  const v10 = toUnit(hashInts(seed, salt, x1, y0));
  const v01 = toUnit(hashInts(seed, salt, x0, y1));
  const v11 = toUnit(hashInts(seed, salt, x1, y1));
  const top = v00 + (v10 - v00) * fx;
  const bot = v01 + (v11 - v01) * fx;
  return top + (bot - top) * fy;
}

function fbmTiled(seed, salt, u, v, basePeriod) {
  let total = 0;
  let amp = 0.5;
  let norm = 0;
  let period = basePeriod;
  for (let oct = 0; oct < 4; oct++) {
    total += tiledNoise2D(seed, salt + oct * 97, u, v, period) * amp;
    norm += amp;
    amp *= 0.5;
    period *= 2;
  }
  return total / norm;
}

function clampByte(v) {
  return Math.max(0, Math.min(255, Math.round(v)));
}

function encodeWebp(rawRgba, w, h, outPath, quality = 90, lossless = false) {
  const tmpRaw = `${outPath}.rgba.tmp`;
  writeFileSync(tmpRaw, rawRgba);
  const pyCode = [
    'import sys',
    'from PIL import Image',
    'raw = open(sys.argv[1], "rb").read()',
    'w, h = int(sys.argv[2]), int(sys.argv[3])',
    'img = Image.frombytes("RGBA", (w, h), raw)',
    'lossless = sys.argv[6] == "1"',
    'if lossless:',
    '    img.save(sys.argv[4], "WEBP", lossless=True, method=6)',
    'else:',
    '    img.save(sys.argv[4], "WEBP", quality=int(sys.argv[5]), method=6)',
  ].join('\n');
  try {
    execFileSync('python3', ['-c', pyCode, tmpRaw, String(w), String(h), outPath, String(quality), lossless ? '1' : '0'], {
      stdio: 'inherit',
    });
  } finally {
    unlinkSync(tmpRaw);
  }
}

// ---------------------------------------------------------------------------
// Minimal deterministic GLB writer supporting 1..N named meshes
// ---------------------------------------------------------------------------
function makeTransform(x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ'));
  m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(sx, sy, sz));
  return m;
}

function mergeGeometryParts(parts) {
  let totalVerts = 0;
  let totalIndices = 0;
  const prepared = [];
  for (const part of parts) {
    const g = part.geometry.clone();
    if (part.matrix) g.applyMatrix4(part.matrix);
    const pos = g.getAttribute('position');
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    const norm = g.getAttribute('normal');
    const uv = g.getAttribute('uv');
    const idx = g.getIndex();
    const vCount = pos.count;
    const iCount = idx ? idx.count : vCount;
    prepared.push({ g, pos, norm, uv, idx, vCount, iCount });
    totalVerts += vCount;
    totalIndices += iCount;
  }
  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const indices = totalVerts > 65535 ? new Uint32Array(totalIndices) : new Uint16Array(totalIndices);

  let vOff = 0;
  let iOff = 0;
  for (const item of prepared) {
    for (let i = 0; i < item.vCount; i++) {
      positions[(vOff + i) * 3] = item.pos.getX(i);
      positions[(vOff + i) * 3 + 1] = item.pos.getY(i);
      positions[(vOff + i) * 3 + 2] = item.pos.getZ(i);
      normals[(vOff + i) * 3] = item.norm.getX(i);
      normals[(vOff + i) * 3 + 1] = item.norm.getY(i);
      normals[(vOff + i) * 3 + 2] = item.norm.getZ(i);
      if (item.uv) {
        uvs[(vOff + i) * 2] = item.uv.getX(i);
        uvs[(vOff + i) * 2 + 1] = item.uv.getY(i);
      }
    }
    if (item.idx) {
      for (let i = 0; i < item.iCount; i++) {
        indices[iOff + i] = item.idx.getX(i) + vOff;
      }
    } else {
      for (let i = 0; i < item.iCount; i++) {
        indices[iOff + i] = vOff + i;
      }
    }
    vOff += item.vCount;
    iOff += item.iCount;
    item.g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  out.setIndex(new THREE.BufferAttribute(indices, 1));
  return out;
}

function writeMultiMeshGlb(namedGeos, outPath) {
  const chunks = [];
  let byteOffset = 0;
  const bufferViews = [];
  const accessors = [];
  const meshes = [];
  const nodes = [];

  const pushBuf = (arrBuf, target) => {
    const pad = (4 - (byteOffset % 4)) % 4;
    if (pad > 0) {
      chunks.push(Buffer.alloc(pad));
      byteOffset += pad;
    }
    const buf = Buffer.from(arrBuf.buffer, arrBuf.byteOffset, arrBuf.byteLength);
    const viewIndex = bufferViews.length;
    bufferViews.push({
      buffer: 0,
      byteOffset,
      byteLength: buf.byteLength,
      target,
    });
    chunks.push(buf);
    byteOffset += buf.byteLength;
    return viewIndex;
  };

  for (let mIdx = 0; mIdx < namedGeos.length; mIdx++) {
    const { name, geometry } = namedGeos[mIdx];
    const posAttr = geometry.getAttribute('position');
    const normAttr = geometry.getAttribute('normal');
    const uvAttr = geometry.getAttribute('uv');
    const colAttr = geometry.getAttribute('color');
    const idxAttr = geometry.getIndex();

    const posArr = new Float32Array(posAttr.array);
    const normArr = new Float32Array(normAttr.array);
    const uvArr = new Float32Array(uvAttr.array);
    const idxArr = idxAttr
      ? (posAttr.count > 65535 ? new Uint32Array(idxAttr.array) : new Uint16Array(idxAttr.array))
      : new Uint16Array(Array.from({ length: posAttr.count }, (_, i) => i));

    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
    for (let i = 0; i < posAttr.count; i++) {
      const x = posArr[i * 3], y = posArr[i * 3 + 1], z = posArr[i * 3 + 2];
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
      if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
    }

    const posView = pushBuf(posArr, 34962);
    const normView = pushBuf(normArr, 34962);
    const uvView = pushBuf(uvArr, 34962);
    const posAcc = accessors.length;
    accessors.push({
      bufferView: posView,
      componentType: 5126,
      count: posAttr.count,
      type: 'VEC3',
      min: [minX, minY, minZ],
      max: [maxX, maxY, maxZ],
    });
    const normAcc = accessors.length;
    accessors.push({ bufferView: normView, componentType: 5126, count: normAttr.count, type: 'VEC3' });
    const uvAcc = accessors.length;
    accessors.push({ bufferView: uvView, componentType: 5126, count: uvAttr.count, type: 'VEC2' });

    const attributes = { POSITION: posAcc, NORMAL: normAcc, TEXCOORD_0: uvAcc };
    if (colAttr) {
      const colArr = new Float32Array(colAttr.array);
      const colView = pushBuf(colArr, 34962);
      const colAcc = accessors.length;
      accessors.push({ bufferView: colView, componentType: 5126, count: colAttr.count, type: 'VEC3' });
      attributes.COLOR_0 = colAcc;
    }

    const idxView = pushBuf(idxArr, 34963);
    const idxAcc = accessors.length;
    accessors.push({
      bufferView: idxView,
      componentType: idxArr instanceof Uint32Array ? 5125 : 5123,
      count: idxArr.length,
      type: 'SCALAR',
    });

    meshes.push({
      name,
      primitives: [{ attributes, indices: idxAcc, mode: 4 }],
    });
    nodes.push({ name, mesh: mIdx });
  }

  const binPad = (4 - (byteOffset % 4)) % 4;
  if (binPad > 0) {
    chunks.push(Buffer.alloc(binPad));
    byteOffset += binPad;
  }
  const binBuf = Buffer.concat(chunks);

  const gltf = {
    asset: { version: '2.0', generator: 'pipeline/keyroom/build_remaining_standins.mjs' },
    scene: 0,
    scenes: [{ nodes: nodes.map((_, i) => i) }],
    nodes,
    meshes,
    buffers: [{ byteLength: binBuf.byteLength }],
    bufferViews,
    accessors,
  };
  let jsonBuf = Buffer.from(JSON.stringify(gltf), 'utf8');
  const jsonPad = (4 - (jsonBuf.byteLength % 4)) % 4;
  if (jsonPad > 0) {
    jsonBuf = Buffer.concat([jsonBuf, Buffer.alloc(jsonPad, 0x20)]);
  }

  const totalLen = 12 + 8 + jsonBuf.byteLength + 8 + binBuf.byteLength;
  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0);
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(totalLen, 8);

  const jsonHdr = Buffer.alloc(8);
  jsonHdr.writeUInt32LE(jsonBuf.byteLength, 0);
  jsonHdr.writeUInt32LE(0x4e4f534a, 4);

  const binHdr = Buffer.alloc(8);
  binHdr.writeUInt32LE(binBuf.byteLength, 0);
  binHdr.writeUInt32LE(0x004e4942, 4);

  writeFileSync(outPath, Buffer.concat([header, jsonHdr, jsonBuf, binHdr, binBuf]));
}

// ---------------------------------------------------------------------------
// 1. Iron Hardware GLB + Forged Iron WebPs
// ---------------------------------------------------------------------------
const SEED = 20260606; // DEFAULT_KEYROOM_SEED (matches world/inventory.json / keyroom spec)
const CHAIN_SEGMENTS = 7; // compact 7-segment forged links (matches rough tier silhouette at 8-9 mm wire)

function appendChainParts(parts, x, z, yTop, yBottom, linkPitch, linkRadius, tubeRadius, radialSegments) {
  const span = Math.max(0.05, yTop - yBottom);
  const count = Math.max(2, Math.floor(span / linkPitch));
  for (let i = 0; i < count; i++) {
    const y = yTop - (i + 0.5) * (span / count);
    const rotY = (i % 2) * (Math.PI / 2);
    parts.push({
      geometry: new THREE.TorusGeometry(linkRadius, tubeRadius, 4, radialSegments),
      matrix: makeTransform(x, y, z, 0, rotY, 0, 0.72, 1.18, 0.72),
    });
  }
}

// 1a. keyroom_chains_iron (wall torch iron brackets)
const KEYROOM_TORCHES = [
  { bracketPos: [-1.49, -1.86, -69.88], wallNormal: [0, 0, 1] },
  { bracketPos: [1.28, -1.68, -67.4], wallNormal: [-1, 0, 0] },
];
const bracketParts = [];
for (const t of KEYROOM_TORCHES) {
  const [bx, by, bz] = t.bracketPos;
  const [nx, , nz] = t.wallNormal;
  const yaw = Math.atan2(nx, nz);
  bracketParts.push({
    geometry: new THREE.BoxGeometry(0.11, 0.30, 0.014),
    matrix: makeTransform(bx - nx * 0.106, by, bz - nz * 0.106, 0, yaw, 0),
  });
  bracketParts.push({
    geometry: new THREE.BoxGeometry(0.08, 0.26, 0.03),
    matrix: makeTransform(bx - nx * 0.09, by, bz - nz * 0.09, 0, yaw, 0),
  });
  bracketParts.push({
    geometry: new THREE.BoxGeometry(0.022, 0.022, 0.018),
    matrix: makeTransform(bx - nx * 0.072, by + 0.098, bz - nz * 0.072, 0, yaw, 0),
  });
  bracketParts.push({
    geometry: new THREE.BoxGeometry(0.022, 0.022, 0.018),
    matrix: makeTransform(bx - nx * 0.072, by - 0.102, bz - nz * 0.072, 0, yaw, 0),
  });
  bracketParts.push({
    geometry: new THREE.BoxGeometry(0.09, 0.03, 0.14),
    matrix: makeTransform(bx - nx * 0.03, by + 0.06, bz - nz * 0.03, 0, yaw, 0),
  });
  bracketParts.push({
    geometry: new THREE.BoxGeometry(0.09, 0.03, 0.14),
    matrix: makeTransform(bx - nx * 0.03, by - 0.08, bz - nz * 0.03, 0, yaw, 0),
  });
}
const chainsIronGeo = mergeGeometryParts(bracketParts);

// 1b. keyroom_counterweights_iron
const cwParts = [];
for (const wz of [-66.55, -69.68]) {
  cwParts.push({
    geometry: new THREE.BoxGeometry(0.22, 0.56, 0.22),
    matrix: makeTransform(-2.44, 0, wz),
  });
  cwParts.push({
    geometry: new THREE.TorusGeometry(0.055, 0.014, 5, 8),
    matrix: makeTransform(-2.44, 0.31, wz),
  });
}
const counterweightsGeo = mergeGeometryParts(cwParts);

// 1c. keyroom_recess_chain_iron (terminates cleanly into a forged-iron sill slot collar on the recess stone sill)
const recessChainParts = [];
appendChainParts(recessChainParts, -2.86, -69.0, -1.3, -2.685, 0.055, 0.028, 0.008, CHAIN_SEGMENTS);
recessChainParts.push({
  geometry: new THREE.BoxGeometry(0.11, 0.028, 0.11),
  matrix: makeTransform(-2.86, -2.696, -69.0),
});
recessChainParts.push({
  geometry: new THREE.TorusGeometry(0.034, 0.009, 5, 8),
  matrix: makeTransform(-2.86, -2.678, -69.0, Math.PI / 2, 0, 0),
});
const recessChainGeo = mergeGeometryParts(recessChainParts);

// 1d. keyroom_slab_chains_iron
const slabChainParts = [];
const chainAnchorY = 0.64 + 0.43;
const monolithZ = -1.14;
const slabCornerAnchors = [
  [-0.86, monolithZ - 0.50],
  [0.86, monolithZ - 0.50],
  [-0.86, monolithZ + 0.50],
  [0.86, monolithZ + 0.50],
];
for (const [lx, lz] of slabCornerAnchors) {
  slabChainParts.push({
    geometry: new THREE.BoxGeometry(0.14, 0.06, 0.14),
    matrix: makeTransform(lx, chainAnchorY, lz),
  });
  slabChainParts.push({
    geometry: new THREE.TorusGeometry(0.048, 0.013, 5, 8),
    matrix: makeTransform(lx, chainAnchorY + 0.05, lz),
  });
  appendChainParts(slabChainParts, lx, lz, chainAnchorY + 1.25, chainAnchorY + 0.07, 0.075, 0.032, 0.009, CHAIN_SEGMENTS);
}
const slabChainsGeo = mergeGeometryParts(slabChainParts);

writeMultiMeshGlb(
  [
    { name: 'keyroom_chains_iron', geometry: chainsIronGeo },
    { name: 'keyroom_counterweights_iron', geometry: counterweightsGeo },
    { name: 'keyroom_recess_chain_iron', geometry: recessChainGeo },
    { name: 'keyroom_slab_chains_iron', geometry: slabChainsGeo },
  ],
  join(OUT_DIR, 'iron_hardware.glb'),
);

// 1e. Forged iron WebP maps (256x256, matching textures.ts forgedIron)
{
  const size = 256;
  const hIron = hashString('keyroom.tex.forged_iron');
  const albedo = new Uint8Array(size * size * 4);
  const rough = new Uint8Array(size * size * 4);
  const bump = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const hammer = fbmTiled(SEED, hIron, u, v, 14);
      const scale = fbmTiled(SEED, hIron ^ 0x412d, u, v, 6);
      const peen = tiledNoise2D(SEED, hIron ^ 0x9b37, u, v, 44);
      const rustHint = Math.max(0, scale - 0.58) * 1.65;
      const burnish = Math.max(0, hammer - 0.58) * 1.35;
      const r = 24 + scale * 18 + burnish * 26 + rustHint * 44;
      const g = 22 + scale * 16 + burnish * 22 + rustHint * 18;
      const b = 21 + scale * 15 + burnish * 20 + rustHint * 6;
      const roughness = Math.min(0.90, Math.max(0.28, 0.42 + (1 - hammer) * 0.24 + rustHint * 0.26 - burnish * 0.14));
      const height = Math.min(1, Math.max(0, 0.5 + (hammer - 0.5) * 0.36 + (peen - 0.5) * 0.16 + (scale - 0.5) * 0.14));
      const idx = (y * size + x) * 4;
      albedo[idx] = clampByte(r); albedo[idx + 1] = clampByte(g); albedo[idx + 2] = clampByte(b); albedo[idx + 3] = 255;
      const rv = clampByte(roughness * 255);
      rough[idx] = rv; rough[idx + 1] = rv; rough[idx + 2] = rv; rough[idx + 3] = 255;
      const bv = clampByte(height * 255);
      bump[idx] = bv; bump[idx + 1] = bv; bump[idx + 2] = bv; bump[idx + 3] = 255;
    }
  }
  encodeWebp(albedo, size, size, join(OUT_DIR, 'forged_iron_albedo.webp'), 90, false);
  encodeWebp(rough, size, size, join(OUT_DIR, 'forged_iron_roughness.webp'), 88, false);
  encodeWebp(bump, size, size, join(OUT_DIR, 'forged_iron_bump.webp'), 88, false);
}

// ---------------------------------------------------------------------------
// 2. Exit Inner Reveal GLB + Weathered Sandstone Ashlar WebPs (Ruling 538ck)
// ---------------------------------------------------------------------------
{
  const exitRevealParts = [
    // Continuous weathered sandstone threshold sill bridging Key Room (z=-70.0) to Gallery (z=-70.29)
    { geometry: new THREE.BoxGeometry(1.06, 0.024, 0.34, 4, 1, 2), matrix: makeTransform(0.0, -3.508, -70.12) },
    { geometry: new THREE.BoxGeometry(0.03, 2.02, 0.28, 1, 10, 2), matrix: makeTransform(-0.505, -2.49, -70.08) },
    { geometry: new THREE.BoxGeometry(0.03, 2.02, 0.28, 1, 10, 2), matrix: makeTransform(0.505, -2.49, -70.08) },
    { geometry: new THREE.BoxGeometry(1.04, 0.03, 0.28, 4, 1, 2), matrix: makeTransform(0.0, -1.495, -70.08) },
  ];
  const exitRevealGeo = mergeGeometryParts(exitRevealParts);
  const pos = exitRevealGeo.getAttribute('position');
  const norm = exitRevealGeo.getAttribute('normal');
  const uv = exitRevealGeo.getAttribute('uv');
  const uvScale = 0.65;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
    const ax = Math.abs(norm.getX(i)), ay = Math.abs(norm.getY(i)), az = Math.abs(norm.getZ(i));
    if (ax >= ay && ax >= az) uv.setXY(i, (vz + 69.0) * uvScale, (vy + 2.0) * uvScale);
    else if (ay >= ax && ay >= az) uv.setXY(i, (vz + 69.0) * uvScale, (vx + 2.5) * uvScale);
    else uv.setXY(i, (vx + 2.5) * uvScale, (vy + 2.0) * uvScale);
  }
  writeMultiMeshGlb([{ name: 'keyroom_exit_inner_reveal', geometry: exitRevealGeo }], join(OUT_DIR, 'exit_inner_reveal.glb'));

  // Weathered dark umber-sandstone ashlar albedo + bump WebPs matching Key Room exit frame & floor
  const size = 256;
  const hSandstone = hashString('keyroom.tex.sandstone');
  const albedo = new Uint8Array(size * size * 4);
  const bump = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const rows = 2, cols = 2;
      const rowIdx = Math.floor(v * rows);
      const vInRow = v * rows - rowIdx;
      const uShift = (rowIdx % 2) * 0.5;
      const uScaled = (u * cols + uShift) % cols;
      const colIdx = Math.floor(uScaled);
      const uInCol = uScaled - colIdx;

      const blockTone = toUnit(hashInts(SEED, hSandstone, colIdx, rowIdx)) * 0.12 - 0.06;
      const grain = fbmTiled(SEED, hSandstone, u, v, 8);
      const fineGrit = tiledNoise2D(SEED, hSandstone ^ 0x41a7, u, v, 32);
      const crack = Math.abs(tiledNoise2D(SEED, hSandstone ^ 0x99d1, u * 1.5, v * 1.5, 10) - 0.5);

      const isMortar = vInRow < 0.024 || vInRow > 0.976 || uInCol < 0.020 || uInCol > 0.980;
      const nearEdge = vInRow < 0.055 || vInRow > 0.945 || uInCol < 0.045 || uInCol > 0.955;

      let r = 114 + (grain - 0.5) * 26 + (fineGrit - 0.5) * 14 + blockTone * 72;
      let g = 94 + (grain - 0.5) * 22 + (fineGrit - 0.5) * 12 + blockTone * 60;
      let b = 70 + (grain - 0.5) * 16 + (fineGrit - 0.5) * 10 + blockTone * 46;
      let height = 0.62 + (grain - 0.5) * 0.24 + (fineGrit - 0.5) * 0.1;

      if (crack < 0.016) { r *= 0.72; g *= 0.70; b *= 0.68; height -= 0.20; }
      if (isMortar) {
        r = 58 + grain * 18; g = 47 + grain * 14; b = 34 + grain * 10;
        height = 0.20 + fineGrit * 0.08;
      } else if (nearEdge) {
        r *= 0.92; g *= 0.92; b *= 0.91; height -= 0.07;
      }
      const idx = (y * size + x) * 4;
      albedo[idx] = clampByte(r); albedo[idx + 1] = clampByte(g); albedo[idx + 2] = clampByte(b); albedo[idx + 3] = 255;
      const bv = clampByte(Math.min(1, Math.max(0, height)) * 255);
      bump[idx] = bv; bump[idx + 1] = bv; bump[idx + 2] = bv; bump[idx + 3] = 255;
    }
  }
  encodeWebp(albedo, size, size, join(OUT_DIR, 'exit_reveal_albedo.webp'), 90, false);
  encodeWebp(bump, size, size, join(OUT_DIR, 'exit_reveal_bump.webp'), 88, false);
}

// ---------------------------------------------------------------------------
// 3. Left Wall Seam Masonry GLB (reuses shell_ashlar WebPs)
// ---------------------------------------------------------------------------
{
  const seamGeo = mergeGeometryParts([
    { geometry: new THREE.BoxGeometry(0.46, 1.53, 1.12), matrix: makeTransform(-2.85, -0.525, -69.0) },
    { geometry: new THREE.BoxGeometry(0.46, 0.78, 1.12), matrix: makeTransform(-2.85, -3.1, -69.0) },
  ]);
  const pos = seamGeo.getAttribute('position');
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    col[i * 3] = 0.84; col[i * 3 + 1] = 0.84; col[i * 3 + 2] = 0.84;
  }
  seamGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  writeMultiMeshGlb([{ name: 'keyroom_left_wall_seam_masonry', geometry: seamGeo }], join(OUT_DIR, 'left_wall_seam_masonry.glb'));
}

// ---------------------------------------------------------------------------
// 4. Key Contact Shadow GLB + WebP (128x64 RGBA)
// ---------------------------------------------------------------------------
{
  const keyShadowGeo = new THREE.PlaneGeometry(0.50, 0.26);
  keyShadowGeo.rotateX(-Math.PI / 2);
  writeMultiMeshGlb([{ name: 'keyroom_key_contact_shadow', geometry: keyShadowGeo }], join(OUT_DIR, 'key_contact_shadow.glb'));

  const w = 128, h = 64;
  const hSandstone = hashString('keyroom.tex.sandstone');
  const bytes = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const v = (y + 0.5) / h;
    const pz = (v - 0.5) * 0.26;
    const fadeV = Math.min(1, Math.min(v, 1 - v) / 0.14);
    for (let x = 0; x < w; x++) {
      const u = (x + 0.5) / w;
      const px = (u - 0.5) * 0.50;
      const fadeU = Math.min(1, Math.min(u, 1 - u) / 0.10);
      const edgeMask = fadeU * fadeU * (3 - 2 * fadeU) * fadeV * fadeV * (3 - 2 * fadeV);

      const dBowCenter = Math.hypot(px + 0.115, pz);
      const dBowRing = Math.abs(dBowCenter - 0.052);
      const bowCore = Math.exp(-Math.pow(dBowRing / 0.026, 2)) * 0.92;
      const bowFill = Math.exp(-Math.pow(dBowCenter / 0.088, 2)) * 0.42;

      const shaftClampedX = Math.max(-0.065, Math.min(0.155, px));
      const dShaft = Math.hypot(px - shaftClampedX, pz);
      const shaftCore = Math.exp(-Math.pow(dShaft / 0.022, 2)) * 0.94;
      const shaftPenumbra = Math.exp(-Math.pow(dShaft / 0.052, 2)) * 0.46;

      const bitDx = Math.max(0, Math.abs(px - 0.138) - 0.032);
      const bitDz = Math.max(0, Math.abs(pz - 0.034) - 0.024);
      const dBit = Math.hypot(bitDx, bitDz);
      const bitCore = Math.exp(-Math.pow(dBit / 0.020, 2)) * 0.92;
      const bitPenumbra = Math.exp(-Math.pow(dBit / 0.048, 2)) * 0.45;

      const shadowAlpha = Math.min(1, Math.max(bowCore, bowFill, shaftCore, shaftPenumbra, bitCore, bitPenumbra));
      const dustGrain = 0.65 + 0.35 * toUnit(hashInts(hSandstone, x, y, 77));
      const shaftDustRing = Math.exp(-Math.pow((dShaft - 0.036) / 0.022, 2)) * 0.30;
      const bowDustRing = Math.exp(-Math.pow((dBowRing - 0.034) / 0.020, 2)) * 0.22;
      const dustAlpha = Math.max(shaftDustRing, bowDustRing) * dustGrain * (1 - Math.min(1, shadowAlpha * 1.15));

      const totalAlpha = Math.min(1, shadowAlpha + dustAlpha) * edgeMask;
      const dustMix = totalAlpha > 1e-4 ? dustAlpha / (shadowAlpha + dustAlpha) : 0;
      const idx = (y * w + x) * 4;
      bytes[idx] = clampByte(20 * (1 - dustMix) + 194 * dustMix);
      bytes[idx + 1] = clampByte(14 * (1 - dustMix) + 168 * dustMix);
      bytes[idx + 2] = clampByte(8 * (1 - dustMix) + 132 * dustMix);
      bytes[idx + 3] = clampByte(totalAlpha * 255);
    }
  }
  encodeWebp(bytes, w, h, join(OUT_DIR, 'key_contact_shadow.webp'), 90, false);
}

// ---------------------------------------------------------------------------
// 5. Key Room Cobwebs GLB + Thread WebP (256x256 RGBA, matching softWebs.ts)
// ---------------------------------------------------------------------------
{
  const webGeo = mergeGeometryParts([
    // Upper-right SE ceiling corner cobweb tucked flush into east (x=1.4), south (z=-66.0), and ceiling (y=-0.5)
    { geometry: new THREE.PlaneGeometry(0.52, 0.44), matrix: makeTransform(1.22, -0.70, -66.18, 0.14, -Math.PI * 0.25, 0.06) },
    // Upper-right NE ceiling corner cobweb tucked flush into east (x=1.4), north (z=-70.0), and ceiling (y=-0.5)
    { geometry: new THREE.PlaneGeometry(0.52, 0.44), matrix: makeTransform(1.22, -0.70, -69.82, 0.14, -Math.PI * 0.75, -0.05) },
    // Gear-recess upper-left & lower-right delicate corner-tucked spiderwebs
    { geometry: new THREE.PlaneGeometry(0.40, 0.34), matrix: makeTransform(-2.54, -1.40, -68.42, 0.18, Math.PI * 0.44, 0.34) },
    { geometry: new THREE.PlaneGeometry(0.36, 0.30), matrix: makeTransform(-2.54, -2.56, -69.42, -0.10, Math.PI * 0.46, -0.24) },
    // Upper-left NW ceiling corner cobweb tucked flush into west (x=-2.6), north (z=-70.0), and ceiling (y=-0.5)
    { geometry: new THREE.PlaneGeometry(0.52, 0.44), matrix: makeTransform(-2.42, -0.70, -69.82, 0.14, Math.PI * 0.75, 0.04) },
  ]);
  writeMultiMeshGlb([{ name: 'keyroom_cobwebs', geometry: webGeo }], join(OUT_DIR, 'cobwebs.glb'));

  const smoothstep = (e0, e1, x) => {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };
  const fract = (x) => x - Math.floor(x);
  const size = 256;
  const bytes = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const v = 1 - (y + 0.5) / size; // UV v=0 at bottom, v=1 at top (flipY=true)
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size;
      const dx = (u - 0.5) * 2.0;
      const dy = (v - 0.5) * 2.0;
      const webR = Math.hypot(dx, dy);
      const webA = Math.atan2(dy, dx);
      const webSpokeAt = webA * (11.0 / 6.2831853) + 0.31 * Math.sin(webA * 3.0 + 1.7);
      const webSpokeDist = Math.abs(fract(webSpokeAt) - 0.5);
      const webSpokeW = 0.018 / Math.max(webR, 0.06) + 0.035;
      const webSpoke = 1.0 - smoothstep(0.0, webSpokeW, webSpokeDist);
      const webRingAt = webR * 7.5 + 1.6 * webSpokeDist * webSpokeDist + 0.12 * Math.sin(webA * 5.0);
      const webRingDist = Math.abs(fract(webRingAt) - 0.5);
      const webRing = 1.0 - smoothstep(0.0, 0.095, webRingDist);
      const webFade = (1.0 - smoothstep(0.62, 0.96, webR)) * smoothstep(0.02, 0.10, webR);
      const webThread = Math.max(webSpoke, webRing * 0.8);
      // Bake subtle dust-caught thread alpha so upper-corner & recess webs blend naturally
      const alpha = Math.max(0, Math.min(1, webFade * (0.08 + 1.45 * webThread) * 0.42));
      const idx = (y * size + x) * 4;
      bytes[idx] = 235;
      bytes[idx + 1] = 222;
      bytes[idx + 2] = 200;
      bytes[idx + 3] = clampByte(alpha * 255);
    }
  }
  encodeWebp(bytes, size, size, join(OUT_DIR, 'cobweb_threads.webp'), 82, false);
}

// Print sha256 + byte totals
const outputs = [
  'iron_hardware.glb',
  'forged_iron_albedo.webp',
  'forged_iron_roughness.webp',
  'forged_iron_bump.webp',
  'exit_inner_reveal.glb',
  'exit_reveal_albedo.webp',
  'exit_reveal_bump.webp',
  'left_wall_seam_masonry.glb',
  'key_contact_shadow.glb',
  'key_contact_shadow.webp',
  'cobwebs.glb',
  'cobweb_threads.webp',
];
let totalBytes = 0;
for (const name of outputs) {
  const full = join(OUT_DIR, name);
  const buf = readFileSync(full);
  totalBytes += buf.byteLength;
  const sha = createHash('sha256').update(buf).digest('hex');
  console.log(`${name.padEnd(32)} ${String(buf.byteLength).padStart(8)} B  ${sha}`);
}
console.log(`TOTAL = ${totalBytes} B`);
