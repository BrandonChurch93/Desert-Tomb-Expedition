#!/usr/bin/env node
// Deterministic builder for Key Room carved exit drop-slab GLB + WebP PBR maps (Ruling 538bg).
// Outputs:
//   - public/assets/keyroom/exit_slab.glb (unit 1x1x1 carved drop-slab BufferGeometry, 12 tris,
//     indices 0..29 = 5 plain edges/back, indices 30..35 = room-facing +Z carved face)
//   - public/assets/keyroom/exit_slab_albedo.webp (512x1024 RGB WebP q=92 method=6)
//   - public/assets/keyroom/exit_slab_normal.webp (512x1024 RGB WebP q=92 method=6)
//   - public/assets/keyroom/exit_slab_roughness.webp (512x1024 RGB WebP q=92 method=6)
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as esbuild from 'esbuild';
import * as THREE from 'three';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '../..');
const OUT_DIR = join(REPO, 'public/assets/keyroom');
const TMP_BUNDLE = join(REPO, 'out/work/.tmp_bake_exit_slab.mjs');
const TMP_RAW_DIR = join(REPO, 'out/work/.tmp_bake_exit_slab_raw');

mkdirSync(OUT_DIR, { recursive: true });
mkdirSync(TMP_RAW_DIR, { recursive: true });

// 1. Build deterministic GLB for the unit exit slab with exact BoxGeometry +Z group ordering
function writeUnitSlabGlb(outPath) {
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const idx = Array.from(geo.index.array);
  const reordered = new Uint16Array([...idx.slice(0, 24), ...idx.slice(30), ...idx.slice(24, 30)]);

  const posArr = new Float32Array(geo.getAttribute('position').array);
  const normArr = new Float32Array(geo.getAttribute('normal').array);
  const uvArr = new Float32Array(geo.getAttribute('uv').array);
  geo.dispose();

  const pad4 = (buf) => {
    const rem = buf.byteLength % 4;
    return rem === 0 ? buf : Buffer.concat([buf, Buffer.alloc(4 - rem)]);
  };

  const posBuf = pad4(Buffer.from(posArr.buffer, posArr.byteOffset, posArr.byteLength));
  const normBuf = pad4(Buffer.from(normArr.buffer, normArr.byteOffset, normArr.byteLength));
  const uvBuf = pad4(Buffer.from(uvArr.buffer, uvArr.byteOffset, uvArr.byteLength));
  const idxBuf = pad4(Buffer.from(reordered.buffer, reordered.byteOffset, reordered.byteLength));

  const binBuf = Buffer.concat([posBuf, normBuf, uvBuf, idxBuf]);

  const jsonObj = {
    asset: { version: '2.0', generator: 'pipeline/keyroom/build_exit_slab.mjs' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ name: 'hero_door_keyroom_exit', mesh: 0 }],
    meshes: [
      {
        name: 'hero_door_keyroom_exit',
        primitives: [
          {
            attributes: { POSITION: 0, NORMAL: 1, TEXCOORD_0: 2 },
            indices: 3,
            mode: 4,
          },
        ],
      },
    ],
    buffers: [{ byteLength: binBuf.byteLength }],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: posArr.byteLength, target: 34962 },
      { buffer: 0, byteOffset: posBuf.byteLength, byteLength: normArr.byteLength, target: 34962 },
      { buffer: 0, byteOffset: posBuf.byteLength + normBuf.byteLength, byteLength: uvArr.byteLength, target: 34962 },
      {
        buffer: 0,
        byteOffset: posBuf.byteLength + normBuf.byteLength + uvBuf.byteLength,
        byteLength: reordered.byteLength,
        target: 34963,
      },
    ],
    accessors: [
      {
        bufferView: 0,
        componentType: 5126,
        count: posArr.length / 3,
        type: 'VEC3',
        min: [-0.5, -0.5, -0.5],
        max: [0.5, 0.5, 0.5],
      },
      { bufferView: 1, componentType: 5126, count: normArr.length / 3, type: 'VEC3' },
      { bufferView: 2, componentType: 5126, count: uvArr.length / 2, type: 'VEC2' },
      { bufferView: 3, componentType: 5123, count: reordered.length, type: 'SCALAR', min: [0], max: [23] },
    ],
  };

  let jsonBuf = Buffer.from(JSON.stringify(jsonObj), 'utf8');
  const jsonRem = jsonBuf.byteLength % 4;
  if (jsonRem !== 0) {
    jsonBuf = Buffer.concat([jsonBuf, Buffer.alloc(4 - jsonRem, 0x20)]);
  }

  const totalLen = 12 + 8 + jsonBuf.byteLength + 8 + binBuf.byteLength;
  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0); // 'glTF'
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(totalLen, 8);

  const jsonChunkHdr = Buffer.alloc(8);
  jsonChunkHdr.writeUInt32LE(jsonBuf.byteLength, 0);
  jsonChunkHdr.writeUInt32LE(0x4e4f534a, 4); // 'JSON'

  const binChunkHdr = Buffer.alloc(8);
  binChunkHdr.writeUInt32LE(binBuf.byteLength, 0);
  binChunkHdr.writeUInt32LE(0x004e4942, 4); // 'BIN\0'

  writeFileSync(outPath, Buffer.concat([header, jsonChunkHdr, jsonBuf, binChunkHdr, binBuf]));
}

const glbOut = join(OUT_DIR, 'exit_slab.glb');
writeUnitSlabGlb(glbOut);

// 2. Compile exitSlab.ts and bake the 3 512x1024 relief maps to WebP
await esbuild.build({
  entryPoints: [join(REPO, 'src/world/keyroom/exitSlab.ts')],
  bundle: true,
  format: 'esm',
  platform: 'node',
  packages: 'external',
  outfile: TMP_BUNDLE,
});

const { buildFarDoorReliefBuffersSync } = await import(pathToFileURL(TMP_BUNDLE).href);
const bufs = buildFarDoorReliefBuffersSync();

const mapSpecs = [
  { name: 'exit_slab_albedo.webp', data: bufs.data, quality: 92 },
  { name: 'exit_slab_normal.webp', data: bufs.normalData, quality: 92 },
  { name: 'exit_slab_roughness.webp', data: bufs.roughData, quality: 92 },
];

const manifest = [];
for (const s of mapSpecs) {
  const rawPath = join(TMP_RAW_DIR, `${s.name}.rgba`);
  writeFileSync(rawPath, Buffer.from(s.data.buffer, s.data.byteOffset, s.data.byteLength));
  manifest.push({
    raw: rawPath,
    out: join(OUT_DIR, s.name),
    width: bufs.width,
    height: bufs.height,
    quality: s.quality,
  });
}

const pyCode = `
import json, sys
from PIL import Image
items = json.loads(sys.argv[1])
for it in items:
    with open(it['raw'], 'rb') as f:
        data = f.read()
    im = Image.frombytes('RGBA', (it['width'], it['height']), data)
    im.convert('RGB').save(it['out'], format='WEBP', quality=it['quality'], method=6)
`;
const py = spawnSync('python3', ['-c', pyCode, JSON.stringify(manifest)], { stdio: 'inherit' });
if (py.status !== 0) {
  throw new Error(`Pillow WebP encode failed with status ${py.status}`);
}

rmSync(TMP_BUNDLE, { force: true });
rmSync(TMP_RAW_DIR, { recursive: true, force: true });

let totalBytes = 0;
for (const name of ['exit_slab.glb', 'exit_slab_albedo.webp', 'exit_slab_normal.webp', 'exit_slab_roughness.webp']) {
  const full = join(OUT_DIR, name);
  const b = readFileSync(full);
  totalBytes += b.byteLength;
  const h = createHash('sha256').update(b).digest('hex');
  console.log(`${name}: ${b.byteLength} B  sha256=${h}`);
}
console.log(`TOTAL: ${totalBytes} B`);
