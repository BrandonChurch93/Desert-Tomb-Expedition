#!/usr/bin/env node
/**
 * Deterministic GLB 2.0 builder for Key Room pouring sand curtains
 * (`public/assets/keyroom/sand_curtains.glb`).
 *
 * Replaces the two code-built PlaneGeometry cards of `keyroom_sand_curtains`
 * (Area 6, left and right edges of the heavy spiked ceiling slab) with sculpted,
 * gently curving 3D falling-sand ribbons carrying smooth normals and [0..1] UVs
 * matched to the shared Blender-rendered falling-sand curtain map
 * (`public/assets/shared/falling_sand/curtain_rgba.png`).
 *
 * Pure Node.js, zero external dependencies, deterministic byte-for-byte output.
 */
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const ROOT = resolve(dirname(new URL(import.meta.url).pathname), '../..');
const OUT_PATH = resolve(ROOT, 'public/assets/keyroom/sand_curtains.glb');

const SEG_U = 6;
const SEG_V = 12;

const CURTAINS = [
  {
    name: 'left',
    pos: [-1.62, -2.02, -68.42],
    rotY: 0.24,
    width: 0.62,
    height: 2.22,
    bowZ: 0.04,
    phase: 0.35,
  },
  {
    name: 'right',
    pos: [0.46, -2.02, -68.44],
    rotY: -0.26,
    width: 0.62,
    height: 2.22,
    bowZ: 0.04,
    phase: 1.95,
  },
];

function buildRibbons() {
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  for (const c of CURTAINS) {
    const baseVertex = positions.length / 3;
    const cols = SEG_U + 1;
    const rows = SEG_V + 1;
    const localPts = [];

    for (let iv = 0; iv <= SEG_V; iv++) {
      const v = iv / SEG_V; // 0 = bottom (near floor), 1 = top (slab lip)
      const yLocal = (v - 0.5) * c.height;
      // Gently narrower at the slab lip (v=1), fanning slightly as sand falls (v=0)
      const fanScale = 1.06 - 0.14 * v;
      // Subtle parabolic outward cascade + gentle drift wave
      const cascadeZ = c.bowZ * Math.sin(v * Math.PI) + 0.014 * Math.sin(v * Math.PI * 2.5 + c.phase);

      for (let iu = 0; iu <= SEG_U; iu++) {
        const u = iu / SEG_U;
        const xLocal = (u - 0.5) * c.width * fanScale;
        // Soft cross-ribbon flute so the curtain reads as layered streams rather than a flat card
        const fluteZ = 0.018 * Math.sin(u * Math.PI) + 0.008 * Math.cos(u * Math.PI * 3.0 + v * 2.2 + c.phase);
        const zLocal = cascadeZ + fluteZ;
        localPts.push([xLocal, yLocal, zLocal]);
      }
    }

    // Compute smooth per-vertex normals in local space via central differences
    const cosY = Math.cos(c.rotY);
    const sinY = Math.sin(c.rotY);
    for (let iv = 0; iv <= SEG_V; iv++) {
      const v = iv / SEG_V;
      for (let iu = 0; iu <= SEG_U; iu++) {
        const u = iu / SEG_U;
        const idx = iv * cols + iu;
        const p = localPts[idx];

        const pL = localPts[iv * cols + Math.max(0, iu - 1)];
        const pR = localPts[iv * cols + Math.min(SEG_U, iu + 1)];
        const pD = localPts[Math.max(0, iv - 1) * cols + iu];
        const pU = localPts[Math.min(SEG_V, iv + 1) * cols + iu];

        const tx = pR[0] - pL[0];
        const ty = pR[1] - pL[1];
        const tz = pR[2] - pL[2];

        const bx = pU[0] - pD[0];
        const by = pU[1] - pD[1];
        const bz = pU[2] - pD[2];

        let nx = ty * bz - tz * by;
        let ny = tz * bx - tx * bz;
        let nz = tx * by - ty * bx;
        const nLen = Math.hypot(nx, ny, nz) || 1;
        nx /= nLen;
        ny /= nLen;
        nz /= nLen;

        // Rotate by rotY around Y and translate to world position
        const wx = c.pos[0] + p[0] * cosY + p[2] * sinY;
        const wy = c.pos[1] + p[1];
        const wz = c.pos[2] - p[0] * sinY + p[2] * cosY;

        const wnx = nx * cosY + nz * sinY;
        const wny = ny;
        const wnz = -nx * sinY + nz * cosY;

        positions.push(wx, wy, wz);
        normals.push(wnx, wny, wnz);
        uvs.push(u, v);
      }
    }

    for (let iv = 0; iv < SEG_V; iv++) {
      for (let iu = 0; iu < SEG_U; iu++) {
        const a = baseVertex + iv * cols + iu;
        const b = a + 1;
        const d = a + cols;
        const e = d + 1;
        indices.push(a, b, e, a, e, d);
      }
    }
  }

  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    uvs: new Float32Array(uvs),
    indices: new Uint16Array(indices),
  };
}

function packGlb(geom) {
  const posBytes = Buffer.from(geom.positions.buffer);
  const normBytes = Buffer.from(geom.normals.buffer);
  const uvBytes = Buffer.from(geom.uvs.buffer);
  const idxBytes = Buffer.from(geom.indices.buffer);

  const align4 = (n) => (n + 3) & ~3;
  const posOffset = 0;
  const normOffset = align4(posOffset + posBytes.length);
  const uvOffset = align4(normOffset + normBytes.length);
  const idxOffset = align4(uvOffset + uvBytes.length);
  const binLength = align4(idxOffset + idxBytes.length);

  const binBuf = Buffer.alloc(binLength, 0);
  posBytes.copy(binBuf, posOffset);
  normBytes.copy(binBuf, normOffset);
  uvBytes.copy(binBuf, uvOffset);
  idxBytes.copy(binBuf, idxOffset);

  const minPos = [Infinity, Infinity, Infinity];
  const maxPos = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < geom.positions.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      const v = geom.positions[i + k];
      if (v < minPos[k]) minPos[k] = v;
      if (v > maxPos[k]) maxPos[k] = v;
    }
  }

  const vertCount = geom.positions.length / 3;
  const idxCount = geom.indices.length;

  const gltf = {
    asset: { version: '2.0', generator: 'pipeline/keyroom/build_sand_curtains.mjs' },
    scene: 0,
    scenes: [{ name: 'KeyroomSandCurtains', nodes: [0] }],
    nodes: [{ name: 'keyroom_sand_curtains', mesh: 0 }],
    meshes: [
      {
        name: 'keyroom_sand_curtains',
        primitives: [
          {
            attributes: { POSITION: 0, NORMAL: 1, TEXCOORD_0: 2 },
            indices: 3,
            mode: 4,
          },
        ],
      },
    ],
    buffers: [{ byteLength: binLength }],
    bufferViews: [
      { buffer: 0, byteOffset: posOffset, byteLength: posBytes.length, target: 34962 },
      { buffer: 0, byteOffset: normOffset, byteLength: normBytes.length, target: 34962 },
      { buffer: 0, byteOffset: uvOffset, byteLength: uvBytes.length, target: 34962 },
      { buffer: 0, byteOffset: idxOffset, byteLength: idxBytes.length, target: 34963 },
    ],
    accessors: [
      { bufferView: 0, componentType: 5126, count: vertCount, type: 'VEC3', min: minPos, max: maxPos },
      { bufferView: 1, componentType: 5126, count: vertCount, type: 'VEC3' },
      { bufferView: 2, componentType: 5126, count: vertCount, type: 'VEC2' },
      { bufferView: 3, componentType: 5123, count: idxCount, type: 'SCALAR' },
    ],
  };

  const jsonRaw = Buffer.from(JSON.stringify(gltf), 'utf8');
  const jsonPadLen = align4(jsonRaw.length);
  const jsonBuf = Buffer.alloc(jsonPadLen, 0x20);
  jsonRaw.copy(jsonBuf, 0);

  const totalLen = 12 + 8 + jsonPadLen + 8 + binLength;
  const out = Buffer.alloc(totalLen);
  out.writeUInt32LE(0x46546c67, 0); // 'glTF'
  out.writeUInt32LE(2, 4);
  out.writeUInt32LE(totalLen, 8);
  out.writeUInt32LE(jsonPadLen, 12);
  out.writeUInt32LE(0x4e4f534a, 16); // 'JSON'
  jsonBuf.copy(out, 20);
  const binChunkOff = 20 + jsonPadLen;
  out.writeUInt32LE(binLength, binChunkOff);
  out.writeUInt32LE(0x004e4942, binChunkOff + 4); // 'BIN\0'
  binBuf.copy(out, binChunkOff + 8);
  return out;
}

const geom = buildRibbons();
const glb = packGlb(geom);
mkdirSync(dirname(OUT_PATH), { recursive: true });
writeFileSync(OUT_PATH, glb);
const sha256 = createHash('sha256').update(glb).digest('hex');
console.log(
  `wrote ${OUT_PATH}: ${glb.length} B, ${geom.positions.length / 3} verts, ${geom.indices.length / 3} tris, sha256=${sha256}`,
);
