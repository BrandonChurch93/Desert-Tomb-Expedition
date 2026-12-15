#!/usr/bin/env node
/**
 * Generates and appends (or replaces) the `bk_keyroom_ceiling_cavity` node inside
 * `public/assets/bridge_keyroom/keyroom.glb` and updates `public/assets/bridge_keyroom/manifest.json`.
 *
 * Pure Node.js (zero bpy, zero external dependencies). Uses only the existing
 * `bk_sandstone_slab` material (`slab_albedo/normal/orm.png`, 0 B new textures).
 * Idempotent: running twice produces byte-identical output.
 */

import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HERE, '../..');
const BK_DIR = resolve(REPO_ROOT, 'public/assets/bridge_keyroom');
const GLB_PATH = resolve(BK_DIR, 'keyroom.glb');
const MANIFEST_PATH = resolve(BK_DIR, 'manifest.json');

const NODE_NAME = 'bk_keyroom_ceiling_cavity';
const MATERIAL_NAME = 'bk_sandstone_slab';
const UV_SCALE = 0.5; // matches bk_sandstone_slab tileM = 2.0 m

/** Build an axis-aligned box with flat face normals, world-space box-projected UVs, and vertex colors. */
function makeBox(cx, cy, cz, sx, sy, sz, colorFn) {
  const hx = sx * 0.5;
  const hy = sy * 0.5;
  const hz = sz * 0.5;
  const x0 = cx - hx, x1 = cx + hx;
  const y0 = cy - hy, y1 = cy + hy;
  const z0 = cz - hz, z1 = cz + hz;

  // 6 faces, outward normals, CCW winding
  const faces = [
    // +X
    { n: [1, 0, 0], v: [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]] },
    // -X
    { n: [-1, 0, 0], v: [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]] },
    // +Y
    { n: [0, 1, 0], v: [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]] },
    // -Y
    { n: [0, -1, 0], v: [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]] },
    // +Z
    { n: [0, 0, 1], v: [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]] },
    // -Z
    { n: [0, 0, -1], v: [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]] },
  ];

  const positions = [];
  const normals = [];
  const uvs = [];
  const colors = [];
  const indices = [];

  let base = 0;
  for (const f of faces) {
    const [nx, ny, nz] = f.n;
    const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
    for (const [px, py, pz] of f.v) {
      positions.push(px, py, pz);
      normals.push(nx, ny, nz);
      if (ay >= ax && ay >= az) {
        uvs.push(px * UV_SCALE, pz * UV_SCALE);
      } else if (ax >= az) {
        uvs.push(pz * UV_SCALE, py * UV_SCALE);
      } else {
        uvs.push(px * UV_SCALE, py * UV_SCALE);
      }
      const [r, g, b] = colorFn(px, py, pz, nx, ny, nz);
      colors.push(r, g, b, 1.0);
    }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    base += 4;
  }

  return { positions, normals, uvs, colors, indices };
}

/**
 * Build a chamfered-bottom ashlar beam (stepped bevel along bottom edges so soffit beams
 * catch warm torchlight instead of hard razor edges).
 */
function makeBeveledBeam(cx, cy, cz, sx, sy, sz, bevel, colorFn) {
  const b = Math.min(bevel, sx * 0.2, sy * 0.25, sz * 0.2);
  const topH = sy - b;
  // Upper main body + narrower lower bevel lip
  const upper = makeBox(cx, cy + b * 0.5, cz, sx, topH, sz, colorFn);
  const lower = makeBox(cx, cy - sy * 0.5 + b * 0.5, cz, sx - 2 * b, b, sz - 2 * b, colorFn);
  return mergeParts([upper, lower]);
}

function mergeParts(parts) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const colors = [];
  const indices = [];
  let vOffset = 0;

  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i++) positions.push(p.positions[i]);
    for (let i = 0; i < p.normals.length; i++) normals.push(p.normals[i]);
    for (let i = 0; i < p.uvs.length; i++) uvs.push(p.uvs[i]);
    for (let i = 0; i < p.colors.length; i++) colors.push(p.colors[i]);
    for (let i = 0; i < p.indices.length; i++) indices.push(p.indices[i] + vOffset);
    vOffset += p.positions.length / 3;
  }

  return { positions, normals, uvs, colors, indices };
}

function cavityVertexColor(px, py, _pz, _nx, ny, _nz) {
  // Linear vertex color matching the shadowed recessed shaft (old stand-in used color 0x7c6850
  // ~= [0.20, 0.14, 0.08] linear, whereas bk_sandstone_slab uses base color 0xffffff).
  // Deeper shadow high in the recessed shaft (-0.18), subtle warm bounce on lower soffits (-0.62).
  const hFrac = Math.max(0, Math.min(1, (-0.18 - py) / 0.44));
  const soffitCatch = ny < -0.35 ? 0.055 : 0.02;
  const torchProx = Math.max(0, Math.min(1, (px + 1.8) / 3.2)) * 0.055;
  const shade = 0.17 + hFrac * 0.10 + soffitCatch + torchProx;
  return [
    Math.max(0.14, Math.min(0.38, shade * 1.04)),
    Math.max(0.11, Math.min(0.31, shade * 0.85)),
    Math.max(0.08, Math.min(0.23, shade * 0.65)),
  ];
}

function backingVertexColor() {
  return [0.14, 0.11, 0.09];
}

function buildCeilingCavityGeometry() {
  const parts = [
    // Overhead recessed shaft masonry ceiling
    makeBox(-0.6, -0.18, -68.0, 3.8, 0.14, 3.8, cavityVertexColor),

    // Left, right, front, and back ashlar soffit beams framing the recessed ceiling cavity
    makeBeveledBeam(-2.44, -0.44, -68.0, 0.32, 0.36, 3.6, 0.025, cavityVertexColor),
    makeBeveledBeam(1.24, -0.44, -68.0, 0.32, 0.36, 3.6, 0.025, cavityVertexColor),
    makeBeveledBeam(-0.6, -0.44, -66.19, 3.8, 0.36, 0.38, 0.025, cavityVertexColor),
    makeBeveledBeam(-0.6, -0.44, -69.81, 3.8, 0.36, 0.38, 0.025, cavityVertexColor),

    // Recessed stepped stone corbel ledges inside the left, right, and back shaft walls
    makeBeveledBeam(-2.22, -0.34, -68.0, 0.18, 0.14, 3.36, 0.018, cavityVertexColor),
    makeBeveledBeam(1.02, -0.34, -68.0, 0.18, 0.14, 3.36, 0.018, cavityVertexColor),
    makeBeveledBeam(-0.6, -0.34, -69.56, 3.36, 0.14, 0.18, 0.018, cavityVertexColor),

    // Opaque north/corner/base seam backing (Trial 207): strictly behind visible shell faces,
    // inside wall thickness z in [-70.18, -70.005] and below floor y <= -3.505, clear of exit doorway
    // x in [-0.5, +0.5], y in [-3.5, -1.5], gear recess z in [-69.5, -68.5], and Gallery Hall z <= -70.2.
    makeBox(-1.91, -1.735, -70.0925, 2.78, 3.97, 0.175, backingVertexColor),
    makeBox(1.05, -1.735, -70.0925, 1.06, 3.97, 0.175, backingVertexColor),
    makeBox(0.0, -0.6, -70.0925, 1.1, 1.7, 0.175, backingVertexColor),
    makeBox(-0.86, -3.6125, -69.83, 4.88, 0.215, 0.7, backingVertexColor),
    makeBox(-2.9525, -1.735, -69.8425, 0.695, 3.97, 0.675, backingVertexColor),
    makeBox(1.4925, -1.735, -69.99, 0.175, 3.97, 0.38, backingVertexColor),
  ];

  return mergeParts(parts);
}

function pad4(buf, padByte = 0x00) {
  const rem = buf.length % 4;
  if (rem === 0) return buf;
  return Buffer.concat([buf, Buffer.alloc(4 - rem, padByte)]);
}

function parseGlb(buf) {
  if (buf.readUInt32LE(0) !== 0x46546c67) throw new Error('Not a GLB file');
  const jsonLen = buf.readUInt32LE(12);
  if (buf.readUInt32LE(16) !== 0x4e4f534a) throw new Error('Missing JSON chunk');
  const json = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));
  const binHeaderOff = 20 + jsonLen;
  const binLen = buf.readUInt32LE(binHeaderOff);
  if (buf.readUInt32LE(binHeaderOff + 4) !== 0x004e4942) throw new Error('Missing BIN chunk');
  const bin = buf.subarray(binHeaderOff + 8, binHeaderOff + 8 + binLen);
  return { json, bin };
}

function stripExistingNode(json, bin, nodeName) {
  const nodeIdx = json.nodes.findIndex((n) => n.name === nodeName);
  if (nodeIdx === -1) return { json, bin };

  const meshIdx = json.nodes[nodeIdx].mesh;
  // Remove from scene(s)
  for (const sc of json.scenes ?? []) {
    if (Array.isArray(sc.nodes)) {
      sc.nodes = sc.nodes.filter((i) => i !== nodeIdx).map((i) => (i > nodeIdx ? i - 1 : i));
    }
  }
  json.nodes.splice(nodeIdx, 1);

  if (meshIdx === undefined) return { json, bin };

  // Collect accessor and bufferView indices exclusively used by this mesh
  const mesh = json.meshes[meshIdx];
  const accSet = new Set();
  for (const p of mesh.primitives) {
    if (p.indices !== undefined) accSet.add(p.indices);
    for (const a of Object.values(p.attributes)) accSet.add(a);
  }
  const bvSet = new Set();
  for (const a of accSet) {
    if (json.accessors[a]?.bufferView !== undefined) bvSet.add(json.accessors[a].bufferView);
  }

  // Only clean tail-appended mesh/accessors/bufferViews cleanly (standard append order)
  const minAcc = Math.min(...accSet);
  const minBv = Math.min(...bvSet);
  let cutByte = bin.length;
  for (const bvIdx of bvSet) {
    const off = json.bufferViews[bvIdx].byteOffset ?? 0;
    if (off < cutByte) cutByte = off;
  }

  json.meshes.splice(meshIdx, 1);
  for (const n of json.nodes) {
    if (n.mesh !== undefined && n.mesh > meshIdx) n.mesh -= 1;
  }
  json.accessors.splice(minAcc);
  json.bufferViews.splice(minBv);
  const trimmedBin = Buffer.from(bin.subarray(0, cutByte));
  json.buffers[0].byteLength = trimmedBin.length;
  return { json, bin: trimmedBin };
}

function appendCavityNode(json, bin, geom) {
  const matIdx = json.materials.findIndex((m) => m.name === MATERIAL_NAME);
  if (matIdx === -1) throw new Error(`Material ${MATERIAL_NAME} not found in keyroom.glb`);

  const vCount = geom.positions.length / 3;
  const posArr = new Float32Array(geom.positions);
  const normArr = new Float32Array(geom.normals);
  const uvArr = new Float32Array(geom.uvs);
  const colArr = new Uint16Array(vCount * 4);
  for (let i = 0; i < vCount * 4; i++) {
    colArr[i] = Math.max(0, Math.min(65535, Math.round(geom.colors[i] * 65535)));
  }
  const idxArr = new Uint16Array(geom.indices);

  // Compute min/max for POSITION
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < vCount; i++) {
    const x = posArr[i * 3], y = posArr[i * 3 + 1], z = posArr[i * 3 + 2];
    if (x < min[0]) min[0] = x; if (x > max[0]) max[0] = x;
    if (y < min[1]) min[1] = y; if (y > max[1]) max[1] = y;
    if (z < min[2]) min[2] = z; if (z > max[2]) max[2] = z;
  }

  const chunks = [pad4(bin)];
  let cursor = chunks[0].length;

  const pushView = (typedArr, target) => {
    const raw = Buffer.from(typedArr.buffer, typedArr.byteOffset, typedArr.byteLength);
    const padded = pad4(raw);
    const bvIdx = json.bufferViews.length;
    json.bufferViews.push({
      buffer: 0,
      byteOffset: cursor,
      byteLength: raw.length,
      ...(target ? { target } : {}),
    });
    chunks.push(padded);
    cursor += padded.length;
    return bvIdx;
  };

  const posBv = pushView(posArr, 34962);
  const normBv = pushView(normArr, 34962);
  const uvBv = pushView(uvArr, 34962);
  const colBv = pushView(colArr, 34962);
  const idxBv = pushView(idxArr, 34963);

  const pushAcc = (def) => {
    const idx = json.accessors.length;
    json.accessors.push(def);
    return idx;
  };

  const posAcc = pushAcc({ bufferView: posBv, componentType: 5126, count: vCount, type: 'VEC3', min, max });
  const normAcc = pushAcc({ bufferView: normBv, componentType: 5126, count: vCount, type: 'VEC3' });
  const uvAcc = pushAcc({ bufferView: uvBv, componentType: 5126, count: vCount, type: 'VEC2' });
  const colAcc = pushAcc({ bufferView: colBv, componentType: 5123, count: vCount, type: 'VEC4', normalized: true });
  const idxAcc = pushAcc({ bufferView: idxBv, componentType: 5123, count: idxArr.length, type: 'SCALAR' });

  const meshIdx = json.meshes.length;
  json.meshes.push({
    name: NODE_NAME,
    primitives: [
      {
        attributes: {
          POSITION: posAcc,
          NORMAL: normAcc,
          TEXCOORD_0: uvAcc,
          COLOR_0: colAcc,
        },
        indices: idxAcc,
        material: matIdx,
      },
    ],
  });

  const nodeIdx = json.nodes.length;
  json.nodes.push({ mesh: meshIdx, name: NODE_NAME });
  if (json.scenes?.[0]?.nodes) json.scenes[0].nodes.push(nodeIdx);

  const newBin = Buffer.concat(chunks);
  json.buffers[0].byteLength = newBin.length;
  return { json, bin: newBin, triangles: idxArr.length / 3 };
}

function packGlb(json, bin) {
  const jsonBuf = pad4(Buffer.from(JSON.stringify(json), 'utf8'), 0x20);
  const binBuf = pad4(bin, 0x00);
  const totalLen = 12 + 8 + jsonBuf.length + 8 + binBuf.length;

  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0); // 'glTF'
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(totalLen, 8);

  const jsonHdr = Buffer.alloc(8);
  jsonHdr.writeUInt32LE(jsonBuf.length, 0);
  jsonHdr.writeUInt32LE(0x4e4f534a, 4); // 'JSON'

  const binHdr = Buffer.alloc(8);
  binHdr.writeUInt32LE(binBuf.length, 0);
  binHdr.writeUInt32LE(0x004e4942, 4); // 'BIN\0'

  return Buffer.concat([header, jsonHdr, jsonBuf, binHdr, binBuf]);
}

function main() {
  const origBuf = readFileSync(GLB_PATH);
  const origBytes = origBuf.length;
  const parsed = parseGlb(origBuf);
  const stripped = stripExistingNode(parsed.json, parsed.bin, NODE_NAME);
  const geom = buildCeilingCavityGeometry();
  const updated = appendCavityNode(stripped.json, stripped.bin, geom);
  const outBuf = packGlb(updated.json, updated.bin);
  writeFileSync(GLB_PATH, outBuf);

  const sha256 = createHash('sha256').update(outBuf).digest('hex');
  const manifest = JSON.parse(readFileSync(MANIFEST_PATH, 'utf8'));
  const kr = manifest.models.keyroom;
  kr.bytes = outBuf.length;
  kr.mb = Number((outBuf.length / 1048576).toFixed(3));
  kr.sha256 = sha256;

  const partEntry = {
    node: NODE_NAME,
    triangles: updated.triangles,
    drawCalls: 1,
    materials: [MATERIAL_NAME],
  };
  const existingIdx = kr.parts.findIndex((p) => p.node === NODE_NAME);
  if (existingIdx >= 0) {
    kr.parts[existingIdx] = partEntry;
  } else {
    kr.parts.push(partEntry);
  }

  let totalTris = 0;
  let totalDraws = 0;
  for (const p of kr.parts) {
    totalTris += p.triangles * (kr.instances[p.node] ?? 1);
    totalDraws += p.drawCalls;
  }
  kr.triangles = totalTris;
  kr.drawCalls = totalDraws;
  manifest.glbMb = Number(((manifest.models.bridge.bytes + kr.bytes) / 1048576).toFixed(3));

  writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n');

  console.log(JSON.stringify({
    node: NODE_NAME,
    triangles: updated.triangles,
    drawCalls: 1,
    origBytes,
    newBytes: outBuf.length,
    deltaBytes: outBuf.length - origBytes,
    sha256,
    keyroomTriangles: kr.triangles,
    keyroomDrawCalls: kr.drawCalls,
  }, null, 2));
}

main();
