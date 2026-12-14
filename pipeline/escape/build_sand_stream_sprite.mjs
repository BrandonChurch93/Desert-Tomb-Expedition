#!/usr/bin/env node
/**
 * Deterministic generator for the Escape pouring sand-stream sprite texture.
 * Outputs a 512x512 8-bit RGBA PNG (seamless vertically, feathered Gaussian edges
 * reaching strict 0 well before left/right borders for zero quad seams).
 *
 * Usage:
 *   node pipeline/escape/build_sand_stream_sprite.mjs [output_path]
 * Default output: public/assets/escape/maps/sand_stream_sprite.png
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const W = 512;
const H = 512;
const SEED = 1;

function hashString(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function hashInts(a, b, c, d) {
  let h = (a | 0) ^ 0x9e3779b9;
  h = Math.imul(h ^ (b | 0), 0x85ebca6b);
  h = Math.imul(h ^ (c | 0), 0xc2b2ae35);
  h = Math.imul(h ^ (d | 0), 0x27d4eb2f);
  h ^= h >>> 15;
  return h >>> 0;
}

function toUnit(u32) {
  return (u32 >>> 0) / 4294967296;
}

function tiledNoise2DAniso(seed, streamHash, u, v, periodX, periodY) {
  const x = u * periodX;
  const y = v * periodY;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);

  const ix0 = ((x0 % periodX) + periodX) % periodX;
  const iy0 = ((y0 % periodY) + periodY) % periodY;
  const ix1 = (ix0 + 1) % periodX;
  const iy1 = (iy0 + 1) % periodY;

  const n00 = toUnit(hashInts(seed, streamHash, ix0, iy0));
  const n10 = toUnit(hashInts(seed, streamHash, ix1, iy0));
  const n01 = toUnit(hashInts(seed, streamHash, ix0, iy1));
  const n11 = toUnit(hashInts(seed, streamHash, ix1, iy1));

  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

function fbmTiledAniso(seed, streamHash, u, v, periodX, periodY) {
  const n1 = tiledNoise2DAniso(seed, streamHash, u, v, periodX, periodY);
  const n2 = tiledNoise2DAniso(seed, streamHash ^ 0x2f6e2b1, u, v, periodX * 2, periodY * 2);
  const n3 = tiledNoise2DAniso(seed, streamHash ^ 0x517cc1b, u, v, periodX * 4, periodY * 4);
  return n1 * 0.58 + n2 * 0.28 + n3 * 0.14;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePngRgba(width, height, rgba) {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const outRow = y * (stride + 1);
    const inRow = y * stride;
    raw[outRow] = 2; // Up filter (optimal for vertically streaked sand cascades)
    for (let x = 0; x < stride; x++) {
      const up = y > 0 ? rgba[inRow - stride + x] : 0;
      raw[outRow + 1 + x] = (rgba[inRow + x] - up) & 0xff;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // 8-bit depth
  ihdr[9] = 6; // RGBA color type
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const idat = zlib.deflateSync(raw, { level: 9 });
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', idat),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

const hCurtain = hashString('escape.tex.sandCurtain');
const rgba = new Uint8Array(W * H * 4);

for (let y = 0; y < H; y++) {
  const v = y / H;
  for (let x = 0; x < W; x++) {
    const u = x / W;
    const du = Math.abs(Math.min(1, Math.max(0, u)) - 0.5) * 2;
    const outerFade = du >= 0.94 ? 0 : Math.pow(1 - Math.pow(du / 0.94, 2.2), 1.35);
    const dustEnvelope = Math.exp(-du * du * 2.5) * outerFade;
    const coreEnvelope = Math.exp(-du * du * 6.8) * outerFade;

    const warpU = (fbmTiledAniso(SEED, hCurtain ^ 0x31a9, u, v, 8, 2) - 0.5) * 0.11;
    const streaks = fbmTiledAniso(SEED, hCurtain, u + warpU, v, 43, 4);
    const fineFall = tiledNoise2DAniso(SEED, hCurtain ^ 0x6b22c1, u, v, 134, 45);
    const grainFall = tiledNoise2DAniso(SEED, hCurtain ^ 0x4e7a, u + warpU * 0.5, v, 640, 240);
    const wispBreakup = fbmTiledAniso(SEED, hCurtain ^ 0x94d3, u, v, 19, 7);

    const braidWide = 0.5 + 0.5 * Math.sin(((u + warpU * 0.9) * 7.0 + streaks * 0.85) * Math.PI * 2);
    const braidFine = 0.5 + 0.5 * Math.sin(((u - warpU * 0.7) * 16.0 + fineFall * 0.95) * Math.PI * 2);
    const braidMix = braidWide * 0.64 + braidFine * 0.36;
    const filamentBoost = 0.40 + braidMix * 0.60;

    const coreFilaments =
      coreEnvelope * filamentBoost * (0.44 + streaks * 0.42 + fineFall * 0.22 + grainFall * 0.18);
    const outerDustVeil =
      dustEnvelope * (0.20 + wispBreakup * 0.46 + fineFall * 0.16 + grainFall * 0.10);
    const density = Math.min(1, coreFilaments * 0.88 + outerDustVeil * 0.58);

    const coreLit = Math.min(
      1,
      Math.pow(
        Math.max(0, coreEnvelope * (0.34 + braidMix * 0.44 + streaks * 0.28 + grainFall * 0.18)),
        1.15,
      ),
    );

    const off = (y * W + x) * 4;
    const alpha = Math.min(255, Math.round(density * 244));
    if (alpha === 0) {
      rgba[off] = 186;
      rgba[off + 1] = 138;
      rgba[off + 2] = 78;
      rgba[off + 3] = 0;
    } else {
      rgba[off] = Math.round(186 + coreLit * 68);
      rgba[off + 1] = Math.round(138 + coreLit * 100);
      rgba[off + 2] = Math.round(78 + coreLit * 120);
      rgba[off + 3] = alpha;
    }
  }
}

const outPath = process.argv[2] || path.resolve('public/assets/escape/maps/sand_stream_sprite.png');
fs.mkdirSync(path.dirname(outPath), { recursive: true });
const png = encodePngRgba(W, H, rgba);
fs.writeFileSync(outPath, png);
console.log(`Wrote ${outPath} (${W}x${H}, 8-bit RGBA PNG, ${png.length} bytes)`);
