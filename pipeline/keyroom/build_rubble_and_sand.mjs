#!/usr/bin/env node
// Deterministic offline builder for Key Room floor rubble & sand-banked stone chips
// (keyroom.rubble-and-sand, Lead Ruling 538ci):
// - public/assets/keyroom/rubble_and_sand.glb (single named mesh: keyroom_rubble_and_sand)
// - public/assets/keyroom/rubble_sandstone_albedo.webp (256x256 sRGB WebP)
// - public/assets/keyroom/rubble_sandstone_bump.webp (256x256 linear WebP)
//
// Usage: node pipeline/keyroom/build_rubble_and_sand.mjs

import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import * as THREE from 'three';

const REPO_ROOT = resolve(import.meta.dirname, '../..');
const OUT_DIR = join(REPO_ROOT, 'public/assets/keyroom');
mkdirSync(OUT_DIR, { recursive: true });

// ---------------------------------------------------------------------------
// Deterministic PRNG & value noise
// ---------------------------------------------------------------------------
function hashString(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function createRng(seedStr) {
  let s = hashString(seedStr) || 1;
  return {
    next() {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    range(a, b) {
      return a + (b - a) * this.next();
    },
  };
}

function hashInts(a, b, c) {
  let h = (a ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ (b >>> 0), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (c >>> 0), 0xc2b2ae35) >>> 0;
  h ^= h >>> 15;
  return ((h >>> 0) & 0xffff) / 65535;
}

function smoothstep(t) {
  return t * t * (3 - 2 * t);
}

function tileNoise2D(u, v, period, seed) {
  const x = ((u % 1) + 1) % 1 * period;
  const y = ((v % 1) + 1) % 1 * period;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = smoothstep(x - ix);
  const fy = smoothstep(y - iy);
  const x0 = ix % period;
  const x1 = (ix + 1) % period;
  const y0 = iy % period;
  const y1 = (iy + 1) % period;
  const v00 = hashInts(x0, y0, seed);
  const v10 = hashInts(x1, y0, seed);
  const v01 = hashInts(x0, y1, seed);
  const v11 = hashInts(x1, y1, seed);
  const a = v00 + (v10 - v00) * fx;
  const b = v01 + (v11 - v01) * fx;
  return a + (b - a) * fy;
}

function fbmTile(u, v, basePeriod, octaves, seed) {
  let val = 0;
  let amp = 0.5;
  let norm = 0;
  let p = basePeriod;
  for (let i = 0; i < octaves; i++) {
    val += amp * tileNoise2D(u, v, p, seed + i * 97);
    norm += amp;
    amp *= 0.5;
    p *= 2;
  }
  return val / norm;
}

// ---------------------------------------------------------------------------
// GLB v2 writer (single named mesh, positions + normals + uvs + uint16/32 indices)
// ---------------------------------------------------------------------------
function pad4(buf, padByte = 0) {
  const rem = buf.length % 4;
  if (rem === 0) return buf;
  return Buffer.concat([buf, Buffer.alloc(4 - rem, padByte)]);
}

function writeGlb(outPath, meshName, geo) {
  const posAttr = geo.getAttribute('position');
  const normAttr = geo.getAttribute('normal');
  const uvAttr = geo.getAttribute('uv');
  const idxAttr = geo.getIndex();

  const vertCount = posAttr.count;
  const posBuf = Buffer.from(new Float32Array(posAttr.array).buffer);
  const normBuf = Buffer.from(new Float32Array(normAttr.array).buffer);
  const uvBuf = Buffer.from(new Float32Array(uvAttr.array).buffer);

  const useUint32 = vertCount > 65535;
  const idxArray = useUint32
    ? new Uint32Array(idxAttr.array)
    : new Uint16Array(idxAttr.array);
  const idxBuf = Buffer.from(idxArray.buffer);

  const minPos = [Infinity, Infinity, Infinity];
  const maxPos = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < vertCount; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    if (x < minPos[0]) minPos[0] = x;
    if (y < minPos[1]) minPos[1] = y;
    if (z < minPos[2]) minPos[2] = z;
    if (x > maxPos[0]) maxPos[0] = x;
    if (y > maxPos[1]) maxPos[1] = y;
    if (z > maxPos[2]) maxPos[2] = z;
  }

  const parts = [posBuf, normBuf, uvBuf, idxBuf];
  const offsets = [];
  let cursor = 0;
  const paddedParts = parts.map((p) => {
    offsets.push({ offset: cursor, length: p.length });
    const pp = pad4(p, 0);
    cursor += pp.length;
    return pp;
  });
  const binChunk = Buffer.concat(paddedParts);

  const gltf = {
    asset: { version: '2.0', generator: 'pipeline/keyroom/build_rubble_and_sand.mjs' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ name: meshName, mesh: 0 }],
    meshes: [
      {
        name: meshName,
        primitives: [
          {
            attributes: { POSITION: 0, NORMAL: 1, TEXCOORD_0: 2 },
            indices: 3,
            mode: 4,
          },
        ],
      },
    ],
    buffers: [{ byteLength: binChunk.length }],
    bufferViews: [
      { buffer: 0, byteOffset: offsets[0].offset, byteLength: offsets[0].length, target: 34962 },
      { buffer: 0, byteOffset: offsets[1].offset, byteLength: offsets[1].length, target: 34962 },
      { buffer: 0, byteOffset: offsets[2].offset, byteLength: offsets[2].length, target: 34962 },
      { buffer: 0, byteOffset: offsets[3].offset, byteLength: offsets[3].length, target: 34963 },
    ],
    accessors: [
      {
        bufferView: 0,
        componentType: 5126,
        count: vertCount,
        type: 'VEC3',
        min: minPos,
        max: maxPos,
      },
      { bufferView: 1, componentType: 5126, count: vertCount, type: 'VEC3' },
      { bufferView: 2, componentType: 5126, count: vertCount, type: 'VEC2' },
      {
        bufferView: 3,
        componentType: useUint32 ? 5125 : 5123,
        count: idxAttr.count,
        type: 'SCALAR',
      },
    ],
  };

  const jsonBuf = pad4(Buffer.from(JSON.stringify(gltf), 'utf8'), 0x20);
  const totalLen = 12 + 8 + jsonBuf.length + 8 + binChunk.length;
  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0); // glTF
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(totalLen, 8);

  const jsonHdr = Buffer.alloc(8);
  jsonHdr.writeUInt32LE(jsonBuf.length, 0);
  jsonHdr.writeUInt32LE(0x4e4f534a, 4); // JSON

  const binHdr = Buffer.alloc(8);
  binHdr.writeUInt32LE(binChunk.length, 0);
  binHdr.writeUInt32LE(0x004e4942, 4); // BIN

  writeFileSync(outPath, Buffer.concat([header, jsonHdr, jsonBuf, binHdr, binChunk]));
}

// ---------------------------------------------------------------------------
// WebP encoder via Python Pillow (100% deterministic, zero metadata)
// ---------------------------------------------------------------------------
function writeWebpFromRgba(outPath, width, height, rgba, quality = 86) {
  const rawPath = `${outPath}.raw.tmp`;
  writeFileSync(rawPath, rgba);
  try {
    execFileSync(
      'python3',
      [
        '-c',
        `import sys
from PIL import Image
raw = open(sys.argv[1], 'rb').read()
im = Image.frombytes('RGBA', (int(sys.argv[2]), int(sys.argv[3])), raw)
im.convert('RGB').save(sys.argv[4], 'WEBP', quality=int(sys.argv[5]), method=6)`,
        rawPath,
        String(width),
        String(height),
        outPath,
        String(quality),
      ],
      { stdio: 'inherit' },
    );
  } finally {
    try {
      unlinkSync(rawPath);
    } catch {
      // ignore
    }
  }
}

// ---------------------------------------------------------------------------
// 1. Build sculpted, grounded sandstone rubble geometry (Area 6 floor)
// ---------------------------------------------------------------------------
const FLOOR_Y = -3.5;
const ROOM_MIN_X = -2.6;
const ROOM_MAX_X = 1.4;
const ROOM_MIN_Z = -70.0;
const ROOM_MAX_Z = -66.0;

// Pedestal bounds: center (-0.6, -3.0, -68.0), size 0.8 x 1.0 x 0.8 => x in [-1.0, -0.2], z in [-68.4, -67.6]
const PED_MIN_X = -1.0;
const PED_MAX_X = -0.2;
const PED_MIN_Z = -68.4;
const PED_MAX_Z = -67.6;

function isPlacementValid(cx, cz, radius, placed) {
  const wallMargin = 0.08;
  if (
    cx - radius < ROOM_MIN_X + wallMargin ||
    cx + radius > ROOM_MAX_X - wallMargin ||
    cz - radius < ROOM_MIN_Z + wallMargin ||
    cz + radius > ROOM_MAX_Z - wallMargin
  ) {
    return false;
  }
  // Keep strictly clear of pedestal
  const pedMargin = 0.09;
  if (
    cx + radius > PED_MIN_X - pedMargin &&
    cx - radius < PED_MAX_X + pedMargin &&
    cz + radius > PED_MIN_Z - pedMargin &&
    cz - radius < PED_MAX_Z + pedMargin
  ) {
    return false;
  }
  // Keep clear of entry doorway sill (x in [-0.6, 0.6], z = -66.0)
  if (Math.abs(cx) - radius < 0.72 && cz + radius > -66.48) {
    return false;
  }
  // Keep clear of exit doorway sill (x in [-0.5, 0.5], z = -70.0)
  if (Math.abs(cx) - radius < 0.64 && cz - radius < -69.52) {
    return false;
  }
  // Avoid overlapping previously placed chunks
  for (const p of placed) {
    const dx = cx - p.cx;
    const dz = cz - p.cz;
    if (Math.hypot(dx, dz) < radius + p.r + 0.03) {
      return false;
    }
  }
  return true;
}

function buildSculptedChunk(cx, cz, rx, ry, rz, yaw, seedIdx) {
  const rng = createRng(`keyroom.rubble.chunk.${seedIdx}`);
  // Deduplicate IcosahedronGeometry(1.0, 0) vertices -> 12 unique verts, 20 crisp angular fracture faces
  const base = new THREE.IcosahedronGeometry(1.0, 0);
  const rawPos = base.getAttribute('position');
  const vertMap = new Map();
  const uniquePts = [];
  const indices = [];
  for (let i = 0; i < rawPos.count; i++) {
    const x = rawPos.getX(i);
    const y = rawPos.getY(i);
    const z = rawPos.getZ(i);
    const key = `${Math.round(x * 1e4)},${Math.round(y * 1e4)},${Math.round(z * 1e4)}`;
    let idx = vertMap.get(key);
    if (idx === undefined) {
      idx = uniquePts.length / 3;
      vertMap.set(key, idx);
      uniquePts.push(x, y, z);
    }
    indices.push(idx);
  }
  const vertCount = uniquePts.length / 3;

  // 5 deterministic cleavage planes per chunk to create crisp angular fractured sandstone faces
  const planes = [];
  for (let p = 0; p < 5; p++) {
    const theta = rng.range(0, Math.PI * 2);
    const phi = rng.range(0.25, 1.42);
    const nx = Math.sin(phi) * Math.cos(theta);
    const ny = Math.cos(phi);
    const nz = Math.sin(phi) * Math.sin(theta);
    const dist = rng.range(0.50, 0.78);
    planes.push({ nx, ny, nz, dist });
  }
  const strataPhase = rng.range(0, Math.PI * 2);
  const strataFreq = rng.range(4.5, 7.5);
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);

  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);

  // First pass: sculpt in local space, flatten base so every chunk sits solidly on floor
  let minLy = Infinity;
  let maxLy = -Infinity;
  const localPts = new Float32Array(vertCount * 3);

  for (let i = 0; i < vertCount; i++) {
    let x = uniquePts[i * 3];
    let y = uniquePts[i * 3 + 1];
    let z = uniquePts[i * 3 + 2];

    // Flatten underside below y = -0.18 so stone rests broad-side down, never balanced on a tip
    if (y < -0.18) {
      y = -0.18 + (y + 0.18) * 0.12;
    }

    // Apply sharp fracture cleavage planes
    for (const pl of planes) {
      const d = x * pl.nx + y * pl.ny + z * pl.nz;
      if (d > pl.dist) {
        const excess = d - pl.dist;
        x -= pl.nx * excess * 0.96;
        y -= pl.ny * excess * 0.96;
        z -= pl.nz * excess * 0.96;
      }
    }

    // Subtle sedimentary strata & micro-chip roughness
    const strata = Math.sin(y * strataFreq + strataPhase) * 0.04;
    const chip = (hashInts(Math.round((x + 2) * 19), Math.round((y + 2) * 19), seedIdx * 31 + Math.round((z + 2) * 19)) - 0.5) * 0.11;
    const radialScale = 1.0 + strata + chip;
    x *= radialScale;
    z *= radialScale;

    const sx = x * rx;
    const sy = y * ry;
    const sz = z * rz;
    if (sy < minLy) minLy = sy;
    if (sy > maxLy) maxLy = sy;

    localPts[i * 3] = sx;
    localPts[i * 3 + 1] = sy;
    localPts[i * 3 + 2] = sz;
  }

  const hSpan = Math.max(1e-4, maxLy - minLy);
  // Embed 4 mm below FLOOR_Y so zero pieces can ever float
  const baseEmbed = 0.004;

  for (let i = 0; i < vertCount; i++) {
    const lx = localPts[i * 3];
    const ly = localPts[i * 3 + 1] - minLy; // 0 at base, hSpan at top
    const lz = localPts[i * 3 + 2];

    const wx = cx + lx * cosY - lz * sinY;
    const wy = FLOOR_Y - baseEmbed + ly;
    const wz = cz + lx * sinY + lz * cosY;

    positions[i * 3] = wx;
    positions[i * 3 + 1] = wy;
    positions[i * 3 + 2] = wz;

    // Cylindrical U around rock + normalized height V (0 = dusty floor contact, 1 = fractured top)
    const ang = Math.atan2(lz, lx);
    const u = ((ang / (Math.PI * 2)) + 1.0 + seedIdx * 0.173) % 1.0;
    const v = Math.min(0.99, Math.max(0.01, ly / hSpan));
    uvs[i * 2] = u;
    uvs[i * 2 + 1] = v;
  }

  const indexed = new THREE.BufferGeometry();
  indexed.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  indexed.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  indexed.setIndex(indices);
  // Convert to flat-faceted fracture normals so torchlight catches crisp stone cleavage planes
  const flat = indexed.toNonIndexed();
  flat.computeVertexNormals();
  const flatVerts = flat.getAttribute('position').count;
  const seqIdx = new Uint16Array(flatVerts);
  for (let i = 0; i < flatVerts; i++) seqIdx[i] = i;
  flat.setIndex(new THREE.BufferAttribute(seqIdx, 1));
  indexed.dispose();
  base.dispose();
  return flat;
}

// Curated clusters + deterministic scatter around floor perimeter, wall corners, and pedestal skirt
const placed = [];
const chunks = [];

// Anchor clusters near key floor sand drifts & corners (clearly visible in eye-height floor views)
const curated = [
  // SW & W wall-base rubble clusters (under gear recess & south-west corner)
  { cx: -2.18, cz: -67.15, rx: 0.068, ry: 0.044, rz: 0.056, yaw: 0.4 },
  { cx: -2.02, cz: -67.32, rx: 0.044, ry: 0.028, rz: 0.038, yaw: 1.9 },
  { cx: -2.28, cz: -68.65, rx: 0.064, ry: 0.040, rz: 0.054, yaw: 2.3 },
  { cx: -2.12, cz: -68.92, rx: 0.040, ry: 0.026, rz: 0.036, yaw: 0.8 },
  { cx: -1.95, cz: -69.52, rx: 0.072, ry: 0.046, rz: 0.058, yaw: 1.1 },
  { cx: -1.72, cz: -69.64, rx: 0.046, ry: 0.030, rz: 0.040, yaw: 2.8 },
  // Near pedestal sand-skirt edges (outside pedestal clearance)
  { cx: -1.32, cz: -67.62, rx: 0.054, ry: 0.034, rz: 0.046, yaw: 0.7 },
  { cx: -1.24, cz: -68.38, rx: 0.044, ry: 0.028, rz: 0.038, yaw: 2.1 },
  { cx: -0.02, cz: -68.68, rx: 0.052, ry: 0.033, rz: 0.044, yaw: 1.5 },
  { cx: -0.62, cz: -67.12, rx: 0.046, ry: 0.030, rz: 0.040, yaw: 2.9 },
  // SE & E wall-base rubble clusters (beside right falling sand curtain & floor mound)
  { cx: 0.88, cz: -67.25, rx: 0.070, ry: 0.045, rz: 0.058, yaw: 0.6 },
  { cx: 1.04, cz: -67.52, rx: 0.046, ry: 0.030, rz: 0.040, yaw: 2.4 },
  { cx: 0.72, cz: -68.25, rx: 0.060, ry: 0.038, rz: 0.050, yaw: 1.3 },
  { cx: 0.96, cz: -68.82, rx: 0.066, ry: 0.042, rz: 0.054, yaw: 2.0 },
  { cx: 1.08, cz: -69.28, rx: 0.050, ry: 0.032, rz: 0.042, yaw: 0.3 },
  { cx: 0.86, cz: -69.54, rx: 0.060, ry: 0.038, rz: 0.050, yaw: 1.7 },
  // Foreground / mid-floor spalls (visible from south entry looking north)
  { cx: -1.48, cz: -66.75, rx: 0.058, ry: 0.036, rz: 0.048, yaw: 0.9 },
  { cx: -1.18, cz: -66.58, rx: 0.040, ry: 0.025, rz: 0.034, yaw: 2.5 },
  { cx: 0.32, cz: -67.42, rx: 0.046, ry: 0.029, rz: 0.038, yaw: 1.8 },
  { cx: 0.14, cz: -67.08, rx: 0.038, ry: 0.024, rz: 0.032, yaw: 0.2 },
];

for (let i = 0; i < curated.length; i++) {
  const c = curated[i];
  const r = Math.max(c.rx, c.rz) * 1.12;
  if (!isPlacementValid(c.cx, c.cz, r, placed)) {
    throw new Error(`Curated rubble chunk ${i} failed clearance check at (${c.cx}, ${c.cz})`);
  }
  placed.push({ cx: c.cx, cz: c.cz, r });
  chunks.push(buildSculptedChunk(c.cx, c.cz, c.rx, c.ry, c.rz, c.yaw, i + 1));
}

// Add 14 smaller deterministic sandstone spall chips around the floor
const scatterRng = createRng('keyroom.rubble.scatter.538ci');
let attempts = 0;
while (chunks.length < 34 && attempts < 500) {
  attempts++;
  const cx = scatterRng.range(ROOM_MIN_X + 0.22, ROOM_MAX_X - 0.22);
  const cz = scatterRng.range(ROOM_MIN_Z + 0.22, ROOM_MAX_Z - 0.22);
  const rx = scatterRng.range(0.032, 0.065);
  const ry = scatterRng.range(0.018, 0.036);
  const rz = scatterRng.range(0.030, 0.060);
  const yaw = scatterRng.range(0, Math.PI * 2);
  const r = Math.max(rx, rz) * 1.15;
  if (!isPlacementValid(cx, cz, r, placed)) continue;
  placed.push({ cx, cz, r });
  chunks.push(buildSculptedChunk(cx, cz, rx, ry, rz, yaw, chunks.length + 1));
}

// Merge all sculpted indexed chunks into one indexed BufferGeometry
let totalVerts = 0;
let totalIndices = 0;
for (const g of chunks) {
  totalVerts += g.getAttribute('position').count;
  totalIndices += g.getIndex().count;
}
const mergedPos = new Float32Array(totalVerts * 3);
const mergedNorm = new Float32Array(totalVerts * 3);
const mergedUv = new Float32Array(totalVerts * 2);
const mergedIdx = new Uint16Array(totalIndices);

let vOff = 0;
let iOff = 0;
for (const g of chunks) {
  const p = g.getAttribute('position');
  const n = g.getAttribute('normal');
  const uv = g.getAttribute('uv');
  const idx = g.getIndex();
  mergedPos.set(p.array, vOff * 3);
  mergedNorm.set(n.array, vOff * 3);
  mergedUv.set(uv.array, vOff * 2);
  for (let i = 0; i < idx.count; i++) mergedIdx[iOff + i] = idx.getX(i) + vOff;
  vOff += p.count;
  iOff += idx.count;
  g.dispose();
}

// Hard geometry safety assertion: zero wall clip, zero pedestal clip, zero floating
for (let i = 0; i < totalVerts; i++) {
  const x = mergedPos[i * 3];
  const y = mergedPos[i * 3 + 1];
  const z = mergedPos[i * 3 + 2];
  if (x <= ROOM_MIN_X || x >= ROOM_MAX_X || z <= ROOM_MIN_Z || z >= ROOM_MAX_Z) {
    throw new Error(`Vertex ${i} clipped room wall at (${x.toFixed(3)}, ${y.toFixed(3)}, ${z.toFixed(3)})`);
  }
  if (x > PED_MIN_X && x < PED_MAX_X && z > PED_MIN_Z && z < PED_MAX_Z) {
    throw new Error(`Vertex ${i} clipped pedestal at (${x.toFixed(3)}, ${y.toFixed(3)}, ${z.toFixed(3)})`);
  }
  if (y < FLOOR_Y - 0.015 || y > FLOOR_Y + 0.14) {
    throw new Error(`Vertex ${i} Y out of grounded range: ${y.toFixed(4)}`);
  }
}

const mergedGeo = new THREE.BufferGeometry();
mergedGeo.setAttribute('position', new THREE.BufferAttribute(mergedPos, 3));
mergedGeo.setAttribute('normal', new THREE.BufferAttribute(mergedNorm, 3));
mergedGeo.setAttribute('uv', new THREE.BufferAttribute(mergedUv, 2));
mergedGeo.setIndex(new THREE.BufferAttribute(mergedIdx, 1));

const glbPath = join(OUT_DIR, 'rubble_and_sand.glb');
writeGlb(glbPath, 'keyroom_rubble_and_sand', mergedGeo);
mergedGeo.dispose();

// ---------------------------------------------------------------------------
// 2. Bake 256x256 sandstone rubble albedo & bump WebP maps
// ---------------------------------------------------------------------------
const TEX_SIZE = 256;
const albedoRgba = Buffer.alloc(TEX_SIZE * TEX_SIZE * 4);
const bumpRgba = Buffer.alloc(TEX_SIZE * TEX_SIZE * 4);

for (let y = 0; y < TEX_SIZE; y++) {
  // v = 0 at bottom (floor contact), 1 at top (fractured crest)
  const v = 1.0 - y / (TEX_SIZE - 1);
  for (let x = 0; x < TEX_SIZE; x++) {
    const u = x / TEX_SIZE;
    const coarse = fbmTile(u, v, 6, 4, 1101);
    const fine = fbmTile(u, v, 24, 3, 2203);
    // Horizontal sedimentary sandstone bands
    const strata = 0.5 + 0.5 * Math.sin(v * Math.PI * 10.0 + coarse * 3.2);
    // Subtle fracture cracks
    const crackField = Math.abs(fbmTile(u, v, 10, 3, 3307) - 0.5);
    const crack = crackField < 0.032 ? (0.032 - crackField) / 0.032 : 0.0;

    // Grounded base dust & contact AO (v in [0, 0.30] softly darkens/dusts into floor)
    const baseAo = v < 0.30 ? 0.50 + 0.50 * smoothstep(v / 0.30) : 1.0;
    const crestHighlight = v > 0.78 ? 1.0 + 0.08 * smoothstep((v - 0.78) / 0.22) : 1.0;

    const shade = (0.72 + coarse * 0.26 + fine * 0.10 + strata * 0.08 - crack * 0.30) * baseAo * crestHighlight;
    // Weathered dark umber-ochre sandstone matching Key Room shadowed floor flags
    const r = Math.max(0, Math.min(255, Math.round(126 * shade)));
    const g = Math.max(0, Math.min(255, Math.round(98 * shade)));
    const b = Math.max(0, Math.min(255, Math.round(68 * shade)));

    const idx = (y * TEX_SIZE + x) * 4;
    albedoRgba[idx] = r;
    albedoRgba[idx + 1] = g;
    albedoRgba[idx + 2] = b;
    albedoRgba[idx + 3] = 255;

    const hVal = Math.max(
      0,
      Math.min(255, Math.round((0.45 + coarse * 0.32 + fine * 0.18 + strata * 0.10 - crack * 0.45) * 255)),
    );
    bumpRgba[idx] = hVal;
    bumpRgba[idx + 1] = hVal;
    bumpRgba[idx + 2] = hVal;
    bumpRgba[idx + 3] = 255;
  }
}

const albedoPath = join(OUT_DIR, 'rubble_sandstone_albedo.webp');
const bumpPath = join(OUT_DIR, 'rubble_sandstone_bump.webp');
writeWebpFromRgba(albedoPath, TEX_SIZE, TEX_SIZE, albedoRgba, 86);
writeWebpFromRgba(bumpPath, TEX_SIZE, TEX_SIZE, bumpRgba, 84);

const files = [glbPath, albedoPath, bumpPath];
let totalBytes = 0;
console.log(`Built ${chunks.length} sculpted chunks (${totalVerts} verts, ${totalIndices / 3} tris)`);
for (const f of files) {
  const buf = readFileSync(f);
  totalBytes += buf.length;
  const sha = createHash('sha256').update(buf).digest('hex');
  console.log(`  ${f.replace(REPO_ROOT + '/', '')}: ${buf.length} B  sha256=${sha}`);
}
console.log(`TOTAL ASSET BYTES: ${totalBytes} B`);
