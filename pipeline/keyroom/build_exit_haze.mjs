#!/usr/bin/env node
/**
 * Deterministic builder for Area 6 Key Room exit doorway atmospheric haze &
 * diagonal torchlight shafts (`keyroom_exit_haze`).
 *
 * Outputs:
 *   - public/assets/keyroom/exit_haze.glb (128-tri 2-layer bowed volumetric veil)
 *   - public/assets/keyroom/exit_haze_rgba.png (512x512 RGBA volumetric beam & mist map)
 *
 * Local space matches `keyroom_exit_haze` mesh origin at world (0.08, -2.36, -69.42).
 * Zero Math.random; bit-identical across runs.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { deflateSync } from 'node:zlib';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(__dirname, '../..');
const OUT_GLB = resolve(REPO_ROOT, 'public/assets/keyroom/exit_haze.glb');
const OUT_PNG = resolve(REPO_ROOT, 'public/assets/keyroom/exit_haze_rgba.png');

// ---------------------------------------------------------------------------
// 1. Build 2-layer gently bowed volumetric doorway veil GLB (128 tris, 1 mesh)
// ---------------------------------------------------------------------------
function buildVeilGeometry() {
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  function addCurvedSheet({
    width,
    height,
    segX,
    segY,
    offsetX,
    offsetY,
    offsetZ,
    bowZ,
    rippleZ,
    uMin,
    uMax,
    vMin,
    vMax,
  }) {
    const baseVertex = positions.length / 3;
    const gridPos = [];

    for (let iy = 0; iy <= segY; iy++) {
      const ty = iy / segY; // 0 = bottom, 1 = top
      const y = (ty - 0.5) * height + offsetY;
      const sinY = Math.sin(ty * Math.PI);
      const v = vMin + ty * (vMax - vMin);

      for (let ix = 0; ix <= segX; ix++) {
        const tx = ix / segX; // 0 = left, 1 = right
        const x = (tx - 0.5) * width + offsetX;
        const sinX = Math.sin(tx * Math.PI);
        const u = uMin + tx * (uMax - uMin);

        // Smooth doorway-draft bow + subtle billowing wave, strictly 0 at outer rim
        const envelope = sinX * sinY;
        const wave = Math.sin(tx * Math.PI * 2.0 + ty * Math.PI * 1.4) * rippleZ * envelope;
        const z = offsetZ + bowZ * envelope + wave;

        gridPos.push([x, y, z]);
        positions.push(x, y, z);
        uvs.push(u, v);
      }
    }

    // Compute smooth grid normals
    const cols = segX + 1;
    for (let iy = 0; iy <= segY; iy++) {
      for (let ix = 0; ix <= segX; ix++) {
        const idx = iy * cols + ix;
        const pL = gridPos[iy * cols + Math.max(0, ix - 1)];
        const pR = gridPos[iy * cols + Math.min(segX, ix + 1)];
        const pD = gridPos[Math.max(0, iy - 1) * cols + ix];
        const pU = gridPos[Math.min(segY, iy + 1) * cols + ix];

        const txX = pR[0] - pL[0];
        const txY = pR[1] - pL[1];
        const txZ = pR[2] - pL[2];
        const tyX = pU[0] - pD[0];
        const tyY = pU[1] - pD[1];
        const tyZ = pU[2] - pD[2];

        let nx = txY * tyZ - txZ * tyY;
        let ny = txZ * tyX - txX * tyZ;
        let nz = txX * tyY - txY * tyX;
        const len = Math.hypot(nx, ny, nz) || 1;
        nx /= len;
        ny /= len;
        nz /= len;
        normals.push(nx, ny, nz);
      }
    }

    for (let iy = 0; iy < segY; iy++) {
      for (let ix = 0; ix < segX; ix++) {
        const a = baseVertex + iy * cols + ix;
        const b = a + 1;
        const c = a + cols;
        const d = c + 1;
        indices.push(a, b, d, a, d, c);
      }
    }
  }

  // Primary doorway-draft veil (96 tris): wraps gently into the exit shaft
  addCurvedSheet({
    width: 1.66,
    height: 2.26,
    segX: 6,
    segY: 8,
    offsetX: 0.0,
    offsetY: 0.0,
    offsetZ: -0.02,
    bowZ: 0.09,
    rippleZ: 0.018,
    uMin: 0.0,
    uMax: 1.0,
    vMin: 0.0,
    vMax: 1.0,
  });

  // Secondary counter-bowed volumetric mist veil (32 tris): full [0,1] UVs so all
  // 4 borders feather strictly to alpha=0 (zero hard edge), creating parallax depth.
  addCurvedSheet({
    width: 1.48,
    height: 1.96,
    segX: 4,
    segY: 4,
    offsetX: -0.04,
    offsetY: -0.10,
    offsetZ: 0.14,
    bowZ: -0.065,
    rippleZ: 0.020,
    uMin: 0.0,
    uMax: 1.0,
    vMin: 0.0,
    vMax: 1.0,
  });

  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    uvs: new Float32Array(uvs),
    indices: new Uint16Array(indices),
  };
}

function packGlb(geo) {
  const { positions, normals, uvs, indices } = geo;
  const vertCount = positions.length / 3;
  const triCount = indices.length / 3;

  const minPos = [Infinity, Infinity, Infinity];
  const maxPos = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < vertCount; i++) {
    for (let k = 0; k < 3; k++) {
      const v = positions[i * 3 + k];
      if (v < minPos[k]) minPos[k] = v;
      if (v > maxPos[k]) maxPos[k] = v;
    }
  }

  const posBuf = Buffer.from(positions.buffer, positions.byteOffset, positions.byteLength);
  const normBuf = Buffer.from(normals.buffer, normals.byteOffset, normals.byteLength);
  const uvBuf = Buffer.from(uvs.buffer, uvs.byteOffset, uvs.byteLength);
  const idxBuf = Buffer.from(indices.buffer, indices.byteOffset, indices.byteLength);

  const pad4 = (buf) => {
    const rem = buf.length % 4;
    return rem === 0 ? buf : Buffer.concat([buf, Buffer.alloc(4 - rem)]);
  };

  const b0 = pad4(posBuf);
  const b1 = pad4(normBuf);
  const b2 = pad4(uvBuf);
  const b3 = pad4(idxBuf);

  const off0 = 0;
  const off1 = off0 + b0.length;
  const off2 = off1 + b1.length;
  const off3 = off2 + b2.length;
  const binChunk = Buffer.concat([b0, b1, b2, b3]);

  const gltf = {
    asset: { version: '2.0', generator: 'pipeline/keyroom/build_exit_haze.mjs' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ name: 'keyroom_exit_haze', mesh: 0 }],
    meshes: [
      {
        name: 'keyroom_exit_haze_mesh',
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
      { buffer: 0, byteOffset: off0, byteLength: posBuf.length, target: 34962 },
      { buffer: 0, byteOffset: off1, byteLength: normBuf.length, target: 34962 },
      { buffer: 0, byteOffset: off2, byteLength: uvBuf.length, target: 34962 },
      { buffer: 0, byteOffset: off3, byteLength: idxBuf.length, target: 34963 },
    ],
    accessors: [
      { bufferView: 0, componentType: 5126, count: vertCount, type: 'VEC3', min: minPos, max: maxPos },
      { bufferView: 1, componentType: 5126, count: vertCount, type: 'VEC3' },
      { bufferView: 2, componentType: 5126, count: vertCount, type: 'VEC2' },
      { bufferView: 3, componentType: 5123, count: indices.length, type: 'SCALAR' },
    ],
  };

  let jsonBuf = Buffer.from(JSON.stringify(gltf), 'utf8');
  const jsonRem = jsonBuf.length % 4;
  if (jsonRem !== 0) {
    jsonBuf = Buffer.concat([jsonBuf, Buffer.from(' '.repeat(4 - jsonRem), 'utf8')]);
  }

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

  return {
    glb: Buffer.concat([header, jsonHdr, jsonBuf, binHdr, binChunk]),
    vertCount,
    triCount,
  };
}

// ---------------------------------------------------------------------------
// 2. Build deterministic 512x512 RGBA volumetric torch-shaft & mist PNG
// ---------------------------------------------------------------------------
function hash2(ix, iy, seed) {
  let h = (ix * 374761393 + iy * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function valueNoise(x, y, seed) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy, seed);
  const b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed);
  const d = hash2(ix + 1, iy + 1, seed);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x, y, octaves, seed) {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += valueNoise(x * freq, y * freq, seed + i * 97) * amp;
    norm += amp;
    freq *= 2.02;
    amp *= 0.5;
  }
  return sum / norm;
}

function smoothstep01(t) {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function clampByte(v) {
  return Math.max(0, Math.min(255, Math.round(v)));
}

function buildHazePng(size = 512) {
  // Raw RGBA rows with PNG filter byte 0 per row (filter 1/Sub compresses even smaller!)
  const stride = size * 4;
  const raw = Buffer.alloc((stride + 1) * size);
  const rowBuf = new Uint8Array(stride);

  for (let y = 0; y < size; y++) {
    // PNG y=0 is top -> v=1 (top), y=size-1 is bottom -> v=0 (bottom)
    const v = 1 - y / (size - 1);
    const envY = Math.pow(smoothstep01((v - 0.04) / 0.22) * smoothstep01((0.95 - v) / 0.24), 1.38);
    const floorMistV = Math.exp(-Math.pow((v - 0.23) / 0.25, 2));

    for (let x = 0; x < size; x++) {
      const u = x / (size - 1);
      const envX = Math.pow(smoothstep01((u - 0.05) / 0.24) * smoothstep01((0.95 - u) / 0.22), 1.38);
      const floorMistU = Math.exp(-Math.pow((u - 0.50) / 0.37, 2));

      // Subtle domain-warped multi-octave smoky dust billows
      const warpX = (fbm(u * 2.4 + 3.1, v * 2.4 + 1.7, 3, 6101) - 0.5) * 0.22;
      const warpY = (fbm(u * 2.4 + 7.3, v * 2.4 + 5.9, 3, 6133) - 0.5) * 0.22;
      const cloudCoarse = fbm((u + warpX) * 2.8, (v + warpY) * 2.8, 4, 6203);
      const cloudFine = fbm((u - warpY * 0.5) * 6.4 + 0.31, (v + warpX * 0.5) * 6.4 + 0.47, 3, 6277);
      const dustCloud = 0.62 * cloudCoarse + 0.38 * cloudFine;

      // Diagonal golden torchlight shafts fanning down-left from the right-wall torch (u=1.18, v=0.88)
      const dx = u - 1.18;
      const dy = v - 0.88;
      const dist = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx);
      const radialFalloff = Math.exp(-dist * 0.66) * (0.34 + 0.66 * smoothstep01(u / 0.86));

      const rayUpper = Math.exp(-Math.pow((angle + 2.66) / 0.092, 2));
      const rayMid = Math.exp(-Math.pow((angle + 2.40) / 0.104, 2));
      const rayLower = Math.exp(-Math.pow((angle + 2.13) / 0.114, 2));
      const softHalo = Math.exp(-Math.pow((angle + 2.40) / 0.38, 2));
      const softRays = (rayUpper * 0.78 + rayMid * 0.90 + rayLower * 0.72 + softHalo * 0.24) * radialFalloff;

      const rayContrib = 0.56 * softRays * (0.56 + 0.56 * dustCloud);
      const mistContrib = 0.36 * floorMistV * floorMistU * (0.30 + 0.90 * dustCloud);
      const mist = Math.max(0, envX * envY * (rayContrib + mistContrib));

      const rayShare = rayContrib / Math.max(1e-4, rayContrib + mistContrib);
      const r = clampByte(208 + rayShare * 32 + dustCloud * 10);
      const g = clampByte(199 + rayShare * 17 + dustCloud * 9);
      const b = clampByte(188 - rayShare * 24 + dustCloud * 8);
      const a = clampByte(Math.min(0.66, mist) * 255);

      const off = x * 4;
      rowBuf[off] = r;
      rowBuf[off + 1] = g;
      rowBuf[off + 2] = b;
      rowBuf[off + 3] = a;
    }

    // PNG Sub filter (type 1) for compact lossless compression
    const rowOff = y * (stride + 1);
    raw[rowOff] = 1;
    for (let i = 0; i < stride; i++) {
      const left = i >= 4 ? rowBuf[i - 4] : 0;
      raw[rowOff + 1 + i] = (rowBuf[i] - left) & 0xff;
    }
  }

  return encodePngRgba(size, size, raw);
}

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePngRgba(width, height, filteredRaw) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const idat = deflateSync(filteredRaw, { level: 9 });
  return Buffer.concat([sig, pngChunk('IHDR', ihdr), pngChunk('IDAT', idat), pngChunk('IEND', Buffer.alloc(0))]);
}

// ---------------------------------------------------------------------------
// 3. Write outputs & log hashes
// ---------------------------------------------------------------------------
mkdirSync(dirname(OUT_GLB), { recursive: true });
const geo = buildVeilGeometry();
const { glb, vertCount, triCount } = packGlb(geo);
writeFileSync(OUT_GLB, glb);

const png = buildHazePng(512);
writeFileSync(OUT_PNG, png);

const glbSha = createHash('sha256').update(glb).digest('hex');
const pngSha = createHash('sha256').update(png).digest('hex');

console.log(
  JSON.stringify(
    {
      glb: { path: 'public/assets/keyroom/exit_haze.glb', bytes: glb.length, verts: vertCount, tris: triCount, sha256: glbSha },
      png: { path: 'public/assets/keyroom/exit_haze_rgba.png', bytes: png.length, dim: '512x512', sha256: pngSha },
    },
    null,
    2,
  ),
);
