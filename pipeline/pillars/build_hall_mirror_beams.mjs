#!/usr/bin/env node
/**
 * The light beams between the bronze mirrors of the Hall of Pillars (part `pillars.mirror-beams`), as a made
 * mesh and a baked map (Ruling 538mi: a code-drawn effect gets a part row, then a made version).
 *
 * Zero bpy: pure Node + Three.js + zlib. Two runs give the same bytes. Writes under public/assets/pillars_treasury/:
 *   - hall_mirror_beams.glb         one node `hall_mirror_beams`: the four legs of the beam one after another,
 *                                   72 corners each (12 sides, 2 triangles a side, not indexed), with normals
 *                                   and one UV set. The same numbers as `makeBeamPart` and `mergeGeometryParts`
 *                                   of src/world/pillars/geometry.ts make in code.
 *   - hall_mirror_beam_profile.png  4 x 256 RGB, linear values. Row j, counted from the top, is the place
 *                                   v = (j + 0.5) / 256 along a leg (v = 0 where the leg starts). Red: the dip in
 *                                   the middle of the span. Green: the feather at the two ends. Blue: where the
 *                                   glow at a mirror sits. These are the three things the beam's shader
 *                                   (SHAFT_FRAGMENT, src/world/pillars/softFx.ts) worked out from v alone.
 *
 * The points below are PILLARS_MIRROR_BEAM of src/world/pillars/spec.ts and the radii of geometry.ts; the
 * feather and glow numbers are those of `mirrorBeam` in src/world/pillars/materials.ts and of the shader.
 * src/world/pillars/mirrorBeams.test.ts compares the two files with the code, number for number.
 *
 *   node pipeline/pillars/build_hall_mirror_beams.mjs [--out-dir <dir>]
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import * as THREE from 'three';

const REPO_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const outArg = process.argv.indexOf('--out-dir');
const OUT_DIR = outArg >= 0 ? path.resolve(process.argv[outArg + 1]) : path.join(REPO_ROOT, 'public/assets/pillars_treasury');

const NODE_NAME = 'hall_mirror_beams';
// src/world/pillars/spec.ts, PILLARS_MIRROR_BEAM
const HEADS = [
  [2.0, -2.05, -32.337],
  [-1.867, -2.07, -37.996],
  [2.0, -2.09, -38.382],
  [2.0, -2.14, -44.993],
];
const SEAL_HIT = [0.0, -1.65, -52.92];
// src/world/pillars/geometry.ts: makeBeamPart(a, b, radiusAtB, radiusAtA, sides)
const LEGS = [
  [HEADS[0], HEADS[1], 0.115, 0.095, 12],
  [HEADS[1], HEADS[2], 0.092, 0.080, 12],
  [HEADS[2], HEADS[3], 0.120, 0.098, 12],
  [SEAL_HIT, HEADS[3], 0.098, 0.175, 12],
];
// src/world/pillars/materials.ts, mirrorBeam: endFeather
const END_FEATHER = 0.16;
const MAP_W = 4;
const MAP_H = 256;

/** One leg, as makeBeamPart and mergeGeometryParts of src/world/pillars/geometry.ts make it. */
function leg(a, b, radiusTop, radiusBottom, radialSegments) {
  const va = new THREE.Vector3(a[0], a[1], a[2]);
  const vb = new THREE.Vector3(b[0], b[1], b[2]);
  const dir = new THREE.Vector3().subVectors(vb, va);
  const len = dir.length();
  const mid = new THREE.Vector3().addVectors(va, vb).multiplyScalar(0.5);
  const geom = new THREE.CylinderGeometry(radiusTop, radiusBottom, len, radialSegments, 1, true);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  const matrix = new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1));
  const g = geom.toNonIndexed();
  g.applyMatrix4(matrix);
  return g;
}

function buildBeams() {
  const legs = LEGS.map((l) => leg(...l));
  const count = legs.reduce((n, g) => n + g.attributes.position.count, 0);
  const position = new Float32Array(count * 3);
  const normal = new Float32Array(count * 3);
  const uv = new Float32Array(count * 2);
  let at = 0;
  for (const g of legs) {
    const n = g.attributes.position.count;
    for (let i = 0; i < n; i++) {
      const o3 = (at + i) * 3;
      const o2 = (at + i) * 2;
      position[o3] = g.attributes.position.getX(i);
      position[o3 + 1] = g.attributes.position.getY(i);
      position[o3 + 2] = g.attributes.position.getZ(i);
      normal[o3] = g.attributes.normal.getX(i);
      normal[o3 + 1] = g.attributes.normal.getY(i);
      normal[o3 + 2] = g.attributes.normal.getZ(i);
      uv[o2] = g.attributes.uv.getX(i);
      uv[o2 + 1] = g.attributes.uv.getY(i);
    }
    at += n;
  }
  return { position, normal, uv, count, cornersPerLeg: count / legs.length };
}

function writeGlb({ position, normal, uv, count }) {
  const chunks = [];
  const bufferViews = [];
  let byteOffset = 0;
  const push = (arr) => {
    const raw = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength);
    bufferViews.push({ buffer: 0, byteOffset, byteLength: raw.length, target: 34962 });
    chunks.push(raw);
    byteOffset += raw.length;
    return bufferViews.length - 1;
  };
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < position.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      min[k] = Math.min(min[k], position[i + k]);
      max[k] = Math.max(max[k], position[i + k]);
    }
  }
  const accessors = [
    { bufferView: push(position), componentType: 5126, count, type: 'VEC3', min, max },
    { bufferView: push(normal), componentType: 5126, count, type: 'VEC3' },
    { bufferView: push(uv), componentType: 5126, count, type: 'VEC2' },
  ];
  const bin = Buffer.concat(chunks);
  const gltf = {
    asset: { version: '2.0', generator: 'pipeline/pillars/build_hall_mirror_beams.mjs' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ name: NODE_NAME, mesh: 0 }],
    meshes: [{ name: NODE_NAME, primitives: [{ attributes: { POSITION: 0, NORMAL: 1, TEXCOORD_0: 2 }, mode: 4 }] }],
    buffers: [{ byteLength: bin.length }],
    bufferViews,
    accessors,
  };
  const jsonRaw = Buffer.from(JSON.stringify(gltf), 'utf8');
  const jsonPad = (4 - (jsonRaw.length % 4)) % 4;
  const json = jsonPad ? Buffer.concat([jsonRaw, Buffer.alloc(jsonPad, 0x20)]) : jsonRaw;
  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0);
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(12 + 8 + json.length + 8 + bin.length, 8);
  const jh = Buffer.alloc(8);
  jh.writeUInt32LE(json.length, 0);
  jh.writeUInt32LE(0x4e4f534a, 4);
  const bh = Buffer.alloc(8);
  bh.writeUInt32LE(bin.length, 0);
  bh.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([header, jh, json, bh, bin]);
}

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
/** GLSL smoothstep, also with the first edge above the second, as the shader uses it. */
const smoothstep = (e0, e1, x) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

/** The three things the shader worked out from v alone, each 0 to 1. */
export function profileAt(v) {
  const endBias = Math.abs(v * 2 - 1);
  const spanDip = 0.6 + (1.0 - 0.6) * endBias * endBias;
  const endSoft = smoothstep(0.0, Math.max(0.001, END_FEATHER), v) * smoothstep(1.0, 1.0 - Math.max(0.001, END_FEATHER * 1.4), v);
  const e0 = Math.max(0, 1 - v * 3.6);
  const e1 = Math.max(0, 1 - (1 - v) * 3.6);
  const endZone = e0 * e0 * e0 + e1 * e1 * e1;
  const endCap = smoothstep(0.0, 0.11, v) * smoothstep(1.0, 0.89, v);
  return [spanDip, endSoft, endZone * endCap];
}

// PNG, 8-bit RGB, no filter, so the bytes do not depend on a filter choice
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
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
function writeProfilePng() {
  const stride = MAP_W * 3;
  const raw = Buffer.alloc((stride + 1) * MAP_H);
  for (let j = 0; j < MAP_H; j++) {
    const rgb = profileAt((j + 0.5) / MAP_H).map((x) => Math.round(255 * clamp01(x)));
    const row = j * (stride + 1);
    raw[row] = 0;
    for (let i = 0; i < MAP_W; i++) for (let c = 0; c < 3; c++) raw[row + 1 + i * 3 + c] = rgb[c];
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(MAP_W, 0);
  ihdr.writeUInt32BE(MAP_H, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const beams = buildBeams();
  const outputs = [
    ['hall_mirror_beams.glb', writeGlb(beams)],
    ['hall_mirror_beam_profile.png', writeProfilePng()],
  ];
  console.log(`corners: ${beams.count} (${beams.cornersPerLeg} a leg, ${LEGS.length} legs), triangles: ${beams.count / 3}`);
  for (const [name, buf] of outputs) {
    fs.writeFileSync(path.join(OUT_DIR, name), buf);
    console.log(`${name.padEnd(30)} : ${String(buf.length).padStart(6)} B  sha256=${crypto.createHash('sha256').update(buf).digest('hex')}`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === new URL(import.meta.url).pathname) main();
