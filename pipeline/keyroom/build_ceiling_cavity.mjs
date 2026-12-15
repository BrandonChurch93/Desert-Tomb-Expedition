#!/usr/bin/env node
/**
 * Deterministic GLB 2.0 builder for Key Room recessed trap-shaft ceiling cavity
 * (`public/assets/keyroom/ceiling_cavity.glb`).
 *
 * Replaces the 14 code-built BoxGeometry pieces of `keyroom_ceiling_cavity`
 * (Area 6: recessed trap-shaft ceiling, 4 ashlar soffit beams, 3 stepped stone
 * corbel ledges, and 6 north/corner/sub-floor seam-backing slabs) with a
 * single chamfered architectural sandstone masonry GLB carrying world-space
 * box-projected UVs (`TEXCOORD_0`) and baked deep-shaft AO + warm torch-bounce
 * vertex colors (`COLOR_0`), paired at load with the existing deferred
 * `public/assets/bridge_keyroom/blocks_albedo.png` ashlar sandstone map.
 *
 * Pure Node.js, zero external dependencies, deterministic byte-for-byte output.
 */
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const ROOT = resolve(dirname(new URL(import.meta.url).pathname), '../..');
const OUT_PATH = resolve(ROOT, 'public/assets/keyroom/ceiling_cavity.glb');

const UV_SCALE = 0.55;

/**
 * Push a single flat-shaded quad (2 triangles) with outward normal,
 * world-space box-projected UVs, and baked shaft-AO + torch-bounce vertex colors.
 */
function pushQuad(out, p0, p1, p2, p3, n) {
  const base = out.positions.length / 3;
  const pts = [p0, p1, p2, p3];
  const anx = Math.abs(n[0]);
  const any = Math.abs(n[1]);
  const anz = Math.abs(n[2]);

  for (const [px, py, pz] of pts) {
    out.positions.push(px, py, pz);
    out.normals.push(n[0], n[1], n[2]);

    // World-space box-projected UVs matched to sandstone ashlar course scale
    let u;
    let v;
    if (any >= anx && any >= anz) {
      u = px * UV_SCALE;
      v = pz * UV_SCALE;
    } else if (anx >= anz) {
      u = pz * UV_SCALE;
      v = py * UV_SCALE;
    } else {
      u = px * UV_SCALE;
      v = py * UV_SCALE;
    }
    out.uvs.push(u, v);

    // Deep shadow high in the trap shaft (-0.18), warm upward torchlight bounce on lower soffits (-0.62)
    const hFrac = Math.max(0, Math.min(1, (-0.18 - py) / 0.44));
    const soffitCatch = n[1] < -0.35 ? 0.22 : (n[1] < -0.1 ? 0.14 : 0.08);
    // Warm bias toward right-wall torch (+x) and subtle deterministic ashlar block variation
    const torchProx = Math.max(0, Math.min(1, (px + 1.8) / 3.2)) * 0.20;
    const blockHash = Math.sin(Math.floor(px * 1.4) * 3.17 + Math.floor(pz * 1.4) * 2.41 + Math.floor(py * 2.5) * 4.03);
    const blockVar = blockHash * 0.045;
    const shade = Math.max(0.24, Math.min(0.88, 0.36 + hFrac * 0.34 + soffitCatch + torchProx + blockVar));
    out.colors.push(
      Math.min(1.0, shade * 0.98),
      Math.min(1.0, shade * 0.95),
      Math.min(1.0, shade * 0.84),
    );
  }
  out.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

/**
 * Push an axis-aligned box centered at (cx, cy, cz) with size (sx, sy, sz).
 * When `bevelBottom > 0`, adds a 45-degree chamfered lower lip along the bottom
 * perimeter so overhead soffit beams and corbel ledges catch warm torch grazing light.
 */
function pushBox(out, cx, cy, cz, sx, sy, sz, bevelBottom = 0) {
  const hx = sx * 0.5;
  const hy = sy * 0.5;
  const hz = sz * 0.5;
  const x0 = cx - hx;
  const x1 = cx + hx;
  const y0 = cy - hy;
  const y1 = cy + hy;
  const z0 = cz - hz;
  const z1 = cz + hz;

  if (bevelBottom <= 0) {
    // +Y top
    pushQuad(out, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0]);
    // -Y bottom
    pushQuad(out, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0]);
    // +X east
    pushQuad(out, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0]);
    // -X west
    pushQuad(out, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]);
    // +Z south
    pushQuad(out, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]);
    // -Z north
    pushQuad(out, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1]);
    return;
  }

  const b = Math.min(bevelBottom, hx * 0.4, hy * 0.4, hz * 0.4);
  const yb = y0 + b;
  const bx0 = x0 + b;
  const bx1 = x1 - b;
  const bz0 = z0 + b;
  const bz1 = z1 - b;
  const invSqrt2 = Math.SQRT1_2;

  // +Y top
  pushQuad(out, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0]);
  // -Y recessed bottom face
  pushQuad(out, [bx0, y0, bz0], [bx1, y0, bz0], [bx1, y0, bz1], [bx0, y0, bz1], [0, -1, 0]);
  // Vertical upper side walls (from yb to y1)
  pushQuad(out, [x1, yb, z1], [x1, yb, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0]);
  pushQuad(out, [x0, yb, z0], [x0, yb, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]);
  pushQuad(out, [x0, yb, z1], [x1, yb, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]);
  pushQuad(out, [x1, yb, z0], [x0, yb, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1]);
  // 45-degree chamfered lower stone bevels catching upward torchlight
  pushQuad(out, [bx1, y0, bz1], [bx1, y0, bz0], [x1, yb, z0], [x1, yb, z1], [invSqrt2, -invSqrt2, 0]);
  pushQuad(out, [bx0, y0, bz0], [bx0, y0, bz1], [x0, yb, z1], [x0, yb, z0], [-invSqrt2, -invSqrt2, 0]);
  pushQuad(out, [bx0, y0, bz1], [bx1, y0, bz1], [x1, yb, z1], [x0, yb, z1], [0, -invSqrt2, invSqrt2]);
  pushQuad(out, [bx1, y0, bz0], [bx0, y0, bz0], [x0, yb, z0], [x1, yb, z0], [0, -invSqrt2, -invSqrt2]);
}

function buildCeilingCavity() {
  const out = { positions: [], normals: [], uvs: [], colors: [], indices: [] };

  // 1. Overhead recessed trap-shaft masonry ceiling
  pushBox(out, -0.6, -0.18, -68.0, 3.8, 0.14, 3.8, 0);

  // Coffered overhead stone ribs inside the shaft ceiling for architectural depth
  pushBox(out, -0.6, -0.27, -68.0, 3.36, 0.06, 0.22, 0.015);
  pushBox(out, -0.6, -0.27, -68.0, 0.22, 0.06, 3.36, 0.015);

  // 2. Left, right, front, and back chamfered ashlar soffit beams framing the recessed ceiling cavity
  pushBox(out, -2.44, -0.44, -68.0, 0.32, 0.36, 3.6, 0.032);
  pushBox(out, 1.24, -0.44, -68.0, 0.32, 0.36, 3.6, 0.032);
  pushBox(out, -0.6, -0.44, -66.19, 3.8, 0.36, 0.38, 0.032);
  pushBox(out, -0.6, -0.44, -69.81, 3.8, 0.36, 0.38, 0.032);

  // 3. Recessed stepped stone corbel ledges inside the left, right, and back shaft walls
  pushBox(out, -2.22, -0.34, -68.0, 0.18, 0.14, 3.36, 0.024);
  pushBox(out, 1.02, -0.34, -68.0, 0.18, 0.14, 3.36, 0.024);
  pushBox(out, -0.6, -0.34, -69.56, 3.36, 0.14, 0.18, 0.024);

  // 4. Opaque north/corner/base seam backing (strictly behind visible shell faces,
  //    z in [-70.18, -70.005] and below floor y <= -3.505, clear of exit doorway,
  //    gear recess z in [-69.5, -68.5], and Gallery Hall z <= -70.2).
  // Behind north wall, west wing
  pushBox(out, -1.91, -1.735, -70.0925, 2.78, 3.97, 0.175, 0);
  // Behind north wall, east wing
  pushBox(out, 1.05, -1.735, -70.0925, 1.06, 3.97, 0.175, 0);
  // Behind north wall above exit doorway lintel
  pushBox(out, 0.0, -0.6, -70.0925, 1.1, 1.7, 0.175, 0);
  // Sub-floor backing along north-wall base & west-wall corner
  pushBox(out, -0.86, -3.6125, -69.83, 4.88, 0.215, 0.7, 0);
  // Return leg behind west wall north of gear recess
  pushBox(out, -2.9525, -1.735, -69.8425, 0.695, 3.97, 0.675, 0);
  // Return leg behind east wall at east/north corner
  pushBox(out, 1.4925, -1.735, -69.99, 0.175, 3.97, 0.38, 0);

  return {
    positions: new Float32Array(out.positions),
    normals: new Float32Array(out.normals),
    uvs: new Float32Array(out.uvs),
    colors: new Float32Array(out.colors),
    indices: new Uint16Array(out.indices),
  };
}

function packGlb(geom) {
  const posBytes = Buffer.from(geom.positions.buffer);
  const normBytes = Buffer.from(geom.normals.buffer);
  const uvBytes = Buffer.from(geom.uvs.buffer);
  const colBytes = Buffer.from(geom.colors.buffer);
  const idxBytes = Buffer.from(geom.indices.buffer);

  const align4 = (n) => (n + 3) & ~3;
  const posOffset = 0;
  const normOffset = align4(posOffset + posBytes.length);
  const uvOffset = align4(normOffset + normBytes.length);
  const colOffset = align4(uvOffset + uvBytes.length);
  const idxOffset = align4(colOffset + colBytes.length);
  const binLength = align4(idxOffset + idxBytes.length);

  const binBuf = Buffer.alloc(binLength, 0);
  posBytes.copy(binBuf, posOffset);
  normBytes.copy(binBuf, normOffset);
  uvBytes.copy(binBuf, uvOffset);
  colBytes.copy(binBuf, colOffset);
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
    asset: { version: '2.0', generator: 'pipeline/keyroom/build_ceiling_cavity.mjs' },
    scene: 0,
    scenes: [{ name: 'KeyroomCeilingCavity', nodes: [0] }],
    nodes: [{ name: 'keyroom_ceiling_cavity', mesh: 0 }],
    meshes: [
      {
        name: 'keyroom_ceiling_cavity',
        primitives: [
          {
            attributes: { POSITION: 0, NORMAL: 1, TEXCOORD_0: 2, COLOR_0: 3 },
            indices: 4,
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
      { buffer: 0, byteOffset: colOffset, byteLength: colBytes.length, target: 34962 },
      { buffer: 0, byteOffset: idxOffset, byteLength: idxBytes.length, target: 34963 },
    ],
    accessors: [
      { bufferView: 0, componentType: 5126, count: vertCount, type: 'VEC3', min: minPos, max: maxPos },
      { bufferView: 1, componentType: 5126, count: vertCount, type: 'VEC3' },
      { bufferView: 2, componentType: 5126, count: vertCount, type: 'VEC2' },
      { bufferView: 3, componentType: 5126, count: vertCount, type: 'VEC3' },
      { bufferView: 4, componentType: 5123, count: idxCount, type: 'SCALAR' },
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

const geom = buildCeilingCavity();
const glb = packGlb(geom);
mkdirSync(dirname(OUT_PATH), { recursive: true });
writeFileSync(OUT_PATH, glb);
const sha256 = createHash('sha256').update(glb).digest('hex');
console.log(
  `wrote ${OUT_PATH}: ${glb.length} B, ${geom.positions.length / 3} verts, ${geom.indices.length / 3} tris, sha256=${sha256}`,
);
