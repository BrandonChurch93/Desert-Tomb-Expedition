#!/usr/bin/env node
/**
 * Order 196: Build KTX2/Basis playable textures (ASTC on Quest, clean fallback elsewhere) for:
 *  - The 6 embedded 2048x2048 maps of corridors_hero.glb -> public/assets-playable/corridors/corridors_hero.glb
 *  - The 24 gallery 1024x1024 playable maps -> public/assets-playable/gallery/.../*.ktx2
 *  - The 9 bridge_keyroom 1024x1024 playable maps -> public/assets-playable/bridge_keyroom/*.ktx2
 *
 * Uses toktx (Khronos KTX-Software v4.4.2):
 *  - UASTC + zstd for all normal maps, gold king albedos, metal albedo, and corridor portal albedos.
 *  - High-quality ETC1S (qlevel 200) for stone/sand albedos and ORM maps.
 *  - Exact resolution preserved (2048 for corridors, 1024 for gallery & bridge_keyroom).
 *  - Upper-left origin (matches flipY = false on all 39 maps).
 *
 * Order 224 (the rest of the Gallery): 30 more maps, each with its coder named in GALLERY_224 below
 * (measured against the picture the page loads today, tools/reports/gallery-ktx2-224.md).
 *   node tools/build-playable-ktx2.mjs --only=224   builds those 30 alone and leaves the pilot's files as they are.
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const TOKTX = process.env.TOKTX || '/tmp/ktx-tools/KTX-Software-4.4.2-Linux-x86_64/bin/toktx';

const GALLERY_1024 = [
  'gallery/architecture/maps/beam_albedo.webp',
  'gallery/architecture/maps/beam_normal.webp',
  'gallery/architecture/maps/ceiling_albedo.webp',
  'gallery/architecture/maps/ceiling_normal.webp',
  'gallery/architecture/maps/plinth_albedo.webp',
  'gallery/architecture/maps/plinth_normal.webp',
  'gallery/architecture/maps/sand_albedo.webp',
  'gallery/architecture/maps/sand_normal.webp',
  'gallery/bay1/maps/king_left1_albedo.webp',
  'gallery/bay1/maps/king_left1_normal.webp',
  'gallery/kings/king2/king2_albedo.webp',
  'gallery/kings/king2/king2_normal.webp',
  'gallery/kings/king3/maps/king3_albedo.webp',
  'gallery/kings/king3/maps/king3_normal.webp',
  'gallery/kings/king4/maps/king4_albedo.webp',
  'gallery/kings/king4/maps/king4_normal.webp',
  'gallery/kings/king5/maps/king5_albedo.webp',
  'gallery/kings/king5/maps/king5_normal.webp',
  'gallery/kings/king6/king6_albedo.webp',
  'gallery/kings/king6/king6_normal.webp',
  'gallery/kings/king7/king7_albedo.webp',
  'gallery/kings/king7/king7_normal.webp',
  'gallery/kings/king8/king8_albedo.webp',
  'gallery/kings/king8/king8_normal.webp',
];

const BRIDGE_KEYROOM_1024 = [
  'bridge_keyroom/blocks_albedo.webp',
  'bridge_keyroom/blocks_normal.webp',
  'bridge_keyroom/blocks_orm.webp',
  'bridge_keyroom/metal_albedo.webp',
  'bridge_keyroom/metal_normal.webp',
  'bridge_keyroom/metal_orm.webp',
  'bridge_keyroom/slab_albedo.webp',
  'bridge_keyroom/slab_normal.webp',
  'bridge_keyroom/slab_orm.webp',
];

/**
 * Order 224. `from` is the file live play loads today (under public/); `stem` is the manifest's stem and the .ktx2
 * goes to public/assets-playable/<stem>.ktx2. `coder` is per map: ETC1S where its picture held (32 dB and more
 * against the source on stone, sand and plain ORM), UASTC for normals, the kings' ORM (their gold), the painted
 * walls and pillars, the webs, and any ORM that ETC1S broke (pillar 21.6 dB, ceiling 29.5 dB, side wall 31.4 dB).
 * Left out on purpose: the four sheets of baked torch light and the kings' fire sheets (RGBM: UASTC measured a mean
 * error of 0.018 of full scale in the lit texels and 823 texels off by more than 0.1 on pack_1), the webs' film map
 * (one channel on the card already) and rubble_stone_albedo (its loader asks the card for mipmaps).
 */
const A224 = 'gallery/architecture/maps';
const GALLERY_224 = [
  ...['beam', 'plinth', 'sand', 'end_wall', 'floor', 'torch'].map((n) => ({ stem: `${A224}/${n}_orm`, coder: 'etc1s' })),
  ...['ceiling', 'pillar', 'wall_side'].map((n) => ({ stem: `${A224}/${n}_orm`, coder: 'uastc' })),
  ...['end_wall', 'floor', 'torch'].map((n) => ({ stem: `${A224}/${n}_albedo`, coder: 'etc1s', srgb: true })),
  ...['pillar', 'wall_side', 'cobweb'].map((n) => ({ stem: `${A224}/${n}_albedo`, coder: 'uastc', srgb: true })),
  ...['end_wall', 'floor', 'pillar', 'torch', 'torch_holder', 'wall_side'].map((n) => ({ stem: `${A224}/${n}_normal`, coder: 'uastc' })),
  { stem: 'gallery/bay1/maps/king_left1_orm', coder: 'uastc' },
  { stem: 'gallery/kings/king2/king2_orm', coder: 'uastc' },
  { stem: 'gallery/kings/king3/maps/king3_orm', coder: 'uastc' },
  { stem: 'gallery/kings/king4/maps/king4_orm', coder: 'uastc' },
  { stem: 'gallery/kings/king5/maps/king5_orm', coder: 'uastc' },
  { stem: 'gallery/kings/king6/king6_orm', coder: 'uastc' },
  { stem: 'gallery/kings/king7/king7_orm', coder: 'uastc' },
  { stem: 'gallery/kings/king8/king8_orm', coder: 'uastc' },
  // the hung webs' threads: live play loads the 2048 x 1024 original, so that is what is coded (colour read as it stands)
  { stem: 'gallery/air/maps/cobweb_drapes_albedo', from: 'assets/gallery/air/maps/cobweb_drapes_albedo.png', coder: 'uastc' },
].map((e) => ({ srgb: false, from: `assets-playable/${e.stem}.webp`, ...e }));

const ONLY = (process.argv.find((a) => a.startsWith('--only=')) || '').slice('--only='.length);

function encode224(tmpDir) {
  let before = 0;
  let after = 0;
  for (const e of GALLERY_224) {
    const src = path.join(ROOT, 'public', e.from);
    const dst = path.join(ROOT, 'public/assets-playable', `${e.stem}.ktx2`);
    const tmpPng = path.join(tmpDir, e.stem.replace(/[\\/]/g, '_') + '.png');
    execFileSync('python3', ['-c', `from PIL import Image; im=Image.open(${JSON.stringify(src)}); im=im if im.mode in ('RGB','RGBA') else im.convert('RGB'); im.save(${JSON.stringify(tmpPng)})`]);
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    const args = [
      '--t2', '--genmipmap', '--assign_oetf', e.srgb ? 'srgb' : 'linear',
      ...(e.coder === 'uastc'
        ? ['--encode', 'uastc', '--uastc_quality', '2', '--uastc_rdo_l', '1.5', '--zcmp', '18']
        : ['--encode', 'etc1s', '--clevel', '2', '--qlevel', '220']),
      dst, tmpPng,
    ];
    execFileSync(TOKTX, args, { stdio: 'pipe' });
    const was = fs.statSync(src).size;
    const now = fs.statSync(dst).size;
    before += was;
    after += now;
    console.log(`[224 ] ${e.stem.padEnd(52)} ${e.coder === 'uastc' ? 'UASTC' : 'ETC1S'} ${e.srgb ? 'sRGB ' : 'lin  '} ${(was / 1024).toFixed(0).padStart(4)} KB -> ${(now / 1024).toFixed(0).padStart(4)} KB ktx2`);
  }
  console.log(`Order 224, ${GALLERY_224.length} maps: ${before} bytes as loaded today -> ${after} bytes ktx2`);
}

function useUastc(name) {
  if (name.includes('_normal')) return true;
  if (name.includes('king') && name.includes('_albedo')) return true; // gilded gold kings
  if (name.includes('metal_albedo')) return true; // bronze/gold metal
  return false;
}

function isSrgb(name) {
  return name.includes('_albedo');
}

function encodePngToKtx2(pngPath, ktx2Path, label) {
  const uastc = useUastc(label);
  const srgb = isSrgb(label);
  const args = [
    '--t2',
    '--genmipmap',
    '--assign_oetf', srgb ? 'srgb' : 'linear',
    ...(uastc
      ? ['--encode', 'uastc', '--uastc_quality', '2', '--uastc_rdo_l', '1.5', '--zcmp', '18']
      : ['--encode', 'etc1s', '--clevel', '2', '--qlevel', '220']),
    ktx2Path,
    pngPath,
  ];
  execFileSync(TOKTX, args, { stdio: 'pipe' });
  return { uastc, srgb, bytes: fs.statSync(ktx2Path).size };
}

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ktx2-pilot-'));

try {
  if (ONLY === '224') {
    encode224(tmpDir);
    fs.rmSync(tmpDir, { recursive: true, force: true });
    process.exit(0);
  }
  if (ONLY === '') encode224(tmpDir);
  // 1. Standalone 24 gallery + 9 bridge_keyroom maps
  const standalone = [...GALLERY_1024, ...BRIDGE_KEYROOM_1024];
  let webpTotal = 0;
  let ktx2Total = 0;
  for (const rel of standalone) {
    const srcWebp = path.join(ROOT, 'public/assets-playable', rel);
    const dstKtx2 = srcWebp.replace(/\.webp$/, '.ktx2');
    const tmpPng = path.join(tmpDir, rel.replace(/[\\/]/g, '_') + '.png');
    execFileSync('python3', ['-c', `from PIL import Image; Image.open(${JSON.stringify(srcWebp)}).save(${JSON.stringify(tmpPng)})`]);
    const webpBytes = fs.statSync(srcWebp).size;
    const res = encodePngToKtx2(tmpPng, dstKtx2, rel);
    webpTotal += webpBytes;
    ktx2Total += res.bytes;
    console.log(
      `[ktx2] ${rel.padEnd(48)} ${res.uastc ? 'UASTC' : 'ETC1S'} ${res.srgb ? 'sRGB ' : 'lin  '} ${(webpBytes / 1024).toFixed(0).padStart(4)} KB webp -> ${(res.bytes / 1024).toFixed(0).padStart(4)} KB ktx2`,
    );
  }
  console.log(
    `Standalone 33 maps: ${(webpTotal / 1048576).toFixed(2)} MiB webp -> ${(ktx2Total / 1048576).toFixed(2)} MiB ktx2`,
  );

  // 2. Repack corridors_hero.glb with KHR_texture_basisu
  const srcGlbPath = path.join(ROOT, 'public/assets/corridors/corridors_hero.glb');
  const dstGlbDir = path.join(ROOT, 'public/assets-playable/corridors');
  fs.mkdirSync(dstGlbDir, { recursive: true });
  const dstGlbPath = path.join(dstGlbDir, 'corridors_hero.glb');

  const glb = fs.readFileSync(srcGlbPath);
  const jsonLen = glb.readUInt32LE(12);
  const gltf = JSON.parse(glb.subarray(20, 20 + jsonLen).toString('utf8'));
  const binChunkStart = 20 + jsonLen;
  const binLen = glb.readUInt32LE(binChunkStart);
  const binData = glb.subarray(binChunkStart + 8, binChunkStart + 8 + binLen);

  // Identify image bufferViews so we keep non-image geometry/accessor bytes intact and append KTX2 buffers
  const imgBvIndices = new Set(gltf.images.map((im) => im.bufferView));
  const chunks = [];
  let offset = 0;

  // Rebuild bufferViews cleanly: keep non-image views at their new offsets, replace image views with KTX2 bytes
  const newBufferViews = [];
  const ktx2Buffers = new Map();

  for (let i = 0; i < gltf.images.length; i++) {
    const img = gltf.images[i];
    const bv = gltf.bufferViews[img.bufferView];
    const imgBytes = binData.subarray(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength);
    const tmpIn = path.join(tmpDir, `corr_${i}.img`);
    const tmpPng = path.join(tmpDir, `corr_${i}.png`);
    const tmpKtx2 = path.join(tmpDir, `corr_${i}.ktx2`);
    fs.writeFileSync(tmpIn, imgBytes);
    execFileSync('python3', ['-c', `from PIL import Image; Image.open(${JSON.stringify(tmpIn)}).save(${JSON.stringify(tmpPng)})`]);
    const res = encodePngToKtx2(tmpPng, tmpKtx2, img.name || `corr_${i}`);
    const ktxBuf = fs.readFileSync(tmpKtx2);
    ktx2Buffers.set(img.bufferView, ktxBuf);
    img.mimeType = 'image/ktx2';
    console.log(
      `[glb ] ${(img.name || `img_${i}`).padEnd(48)} ${res.uastc ? 'UASTC' : 'ETC1S'} ${res.srgb ? 'sRGB ' : 'lin  '} ${(imgBytes.length / 1024).toFixed(0).padStart(4)} KB orig -> ${(ktxBuf.length / 1024).toFixed(0).padStart(4)} KB ktx2`,
    );
  }

  for (let i = 0; i < gltf.bufferViews.length; i++) {
    const bv = { ...gltf.bufferViews[i] };
    const payload = imgBvIndices.has(i)
      ? ktx2Buffers.get(i)
      : binData.subarray(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength);
    // 4-byte align
    const pad = (4 - (offset % 4)) % 4;
    if (pad) {
      chunks.push(Buffer.alloc(pad));
      offset += pad;
    }
    bv.byteOffset = offset;
    bv.byteLength = payload.length;
    chunks.push(payload);
    offset += payload.length;
    newBufferViews.push(bv);
  }
  const endPad = (4 - (offset % 4)) % 4;
  if (endPad) {
    chunks.push(Buffer.alloc(endPad));
    offset += endPad;
  }
  const newBin = Buffer.concat(chunks);
  gltf.bufferViews = newBufferViews;
  gltf.buffers[0].byteLength = newBin.length;

  // Wire KHR_texture_basisu on every texture pointing to a KTX2 image
  gltf.extensionsUsed = Array.from(new Set([...(gltf.extensionsUsed || []), 'KHR_texture_basisu']));
  gltf.extensionsRequired = Array.from(new Set([...(gltf.extensionsRequired || []), 'KHR_texture_basisu']));
  for (const tex of gltf.textures || []) {
    if (typeof tex.source === 'number') {
      tex.extensions = { ...(tex.extensions || {}), KHR_texture_basisu: { source: tex.source } };
      delete tex.source;
    }
  }

  let jsonBuf = Buffer.from(JSON.stringify(gltf), 'utf8');
  const jsonPad = (4 - (jsonBuf.length % 4)) % 4;
  if (jsonPad) jsonBuf = Buffer.concat([jsonBuf, Buffer.alloc(jsonPad, 0x20)]);

  const totalLen = 12 + 8 + jsonBuf.length + 8 + newBin.length;
  const header = Buffer.alloc(12);
  header.write('glTF', 0, 4, 'ascii');
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(totalLen, 8);

  const jsonHdr = Buffer.alloc(8);
  jsonHdr.writeUInt32LE(jsonBuf.length, 0);
  jsonHdr.writeUInt32LE(0x4e4f534a, 4); // JSON

  const binHdr = Buffer.alloc(8);
  binHdr.writeUInt32LE(newBin.length, 0);
  binHdr.writeUInt32LE(0x004e4942, 4); // BIN

  fs.writeFileSync(dstGlbPath, Buffer.concat([header, jsonHdr, jsonBuf, binHdr, newBin]));
  console.log(
    `corridors_hero.glb: ${(glb.length / 1048576).toFixed(2)} MiB orig -> ${(fs.statSync(dstGlbPath).size / 1048576).toFixed(2)} MiB ktx2`,
  );
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
