#!/usr/bin/env node
/**
 * Deterministic generator for the Escape night sky dome texture.
 * Outputs a 1024x512 8-bit dithered RGB PNG (zenith at top row 0, horizon at bottom row 511)
 * matching Three.js SphereGeometry(190, 20, 10, 0, 2*PI, 0, PI*0.56) with TextureLoader flipY=true.
 *
 * Usage:
 *   node pipeline/escape/build_night_sky_dome.mjs [output_path]
 * Default output: public/assets/escape/maps/night_sky_dome.png
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const W = 1024;
const H = 512;
const thetaMax = Math.PI * 0.56;

const mwNx = 0.6777965, mwNy = -0.6458061, mwNz = -0.3518944;
const mwAx = -0.5255025, mwAy = -0.7607274, mwAz = 0.3843675;

function smoothstep(e0, e1, x) {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function hash2(ix, iy) {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function vnoise2(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm2(x, y) {
  return (
    0.54 * vnoise2(x, y) +
    0.30 * vnoise2(x * 2.07 + 13.4, y * 2.03 - 7.1) +
    0.16 * vnoise2(x * 4.19 - 5.2, y * 4.11 + 19.3)
  );
}

function toSrgbByte(lin) {
  const c = Math.max(0, Math.min(1, lin));
  const s = c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
  return Math.max(0, Math.min(255, Math.round(s * 255)));
}

// 4x4 Bayer ordered dither matrix in [-0.5, +0.5] for smooth 8-bit sky gradients
const BAYER4 = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
];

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

function encodePngRgb(width, height, rgb) {
  // Use PNG Sub filter (type 1) per scanline for high compression on smooth gradients
  const stride = width * 3;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const outRow = y * (stride + 1);
    const inRow = y * stride;
    raw[outRow] = 1; // Sub filter
    for (let x = 0; x < stride; x++) {
      const left = x >= 3 ? rgb[inRow + x - 3] : 0;
      raw[outRow + 1 + x] = (rgb[inRow + x] - left) & 0xff;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // 8-bit depth
  ihdr[9] = 2; // RGB color type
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

const rgb = new Uint8Array(W * H * 3);

// Row 0 = zenith (uvY = 1, theta = 0); row H - 1 = horizon (uvY = 0, theta = thetaMax)
for (let row = 0; row < H; row++) {
  const v = (row + 0.5) / H;
  const theta = v * thetaMax;
  const sinT = Math.sin(theta);
  const dy = Math.cos(theta);
  const h = Math.max(0, Math.min(1, dy));
  const sMid = smoothstep(0.0, 0.22, h);
  const sZen = smoothstep(0.18, 0.76, h);

  const baseR = lerp(lerp(0.015, 0.0045, sMid), 0.0022, sZen);
  const baseG = lerp(lerp(0.032, 0.0115, sMid), 0.0058, sZen);
  const baseB = lerp(lerp(0.078, 0.0340, sMid), 0.0190, sZen);
  const sBandH = smoothstep(0.015, 0.11, h);
  const sHaloH = smoothstep(0.01, 0.09, h);
  const sDustH = smoothstep(0.025, 0.13, h);

  for (let ix = 0; ix < W; ix++) {
    const phi = ((ix + 0.5) / W) * Math.PI * 2;
    const dx = -Math.cos(phi) * sinT;
    const dz = Math.sin(phi) * sinT;

    let r = baseR;
    let g = baseG;
    let b = baseB;

    const signedDist = dx * mwNx + dy * mwNy + dz * mwNz;
    const distBand = Math.abs(signedDist);
    const db2 = distBand * distBand;

    const halo = Math.exp(-db2 * 24.0) * sHaloH;
    r += 0.11 * halo * 0.15;
    g += 0.19 * halo * 0.15;
    b += 0.42 * halo * 0.15;

    if (distBand < 0.36 && sBandH > 0.001) {
      const along = dx * mwAx + dy * mwAy + dz * mwAz;
      const nWarp = fbm2(along * 7.5 + 3.1, signedDist * 9.5 - 1.7) - 0.5;
      const warpedDist = signedDist + nWarp * 0.055;
      const wdb2 = warpedDist * warpedDist;
      const band = Math.exp(-wdb2 * 96.0) * sBandH;

      const cloudMacro = fbm2(along * 11.0 + nWarp * 2.2, warpedDist * 18.0 + 4.3);
      const cloudDetail = fbm2(along * 26.0 - 5.1, warpedDist * 38.0 + nWarp * 3.0);
      const knots = smoothstep(0.48, 0.86, cloudMacro * 0.58 + cloudDetail * 0.42);
      const aShift = along + 0.07;
      const core = Math.exp(-aShift * aShift * 14.0);

      const blueCloud = band * (0.28 + 0.88 * knots) * 0.40;
      const warmCore = band * core * (0.24 + 1.08 * knots) * 0.52;
      r += 0.15 * blueCloud + 0.66 * warmCore;
      g += 0.24 * blueCloud + 0.44 * warmCore;
      b += 0.48 * blueCloud + 0.30 * warmCore;

      const riftNoise = fbm2(along * 14.5 + 9.2, signedDist * 22.0 - 4.4) - 0.5;
      const dOff = signedDist - 0.008 + riftNoise * 0.052;
      const dustMain = Math.exp(-dOff * dOff * 720.0) * (0.48 + 0.52 * core) * sDustH;
      const dBranch = signedDist + 0.034 - riftNoise * 0.038;
      const dustBranch = Math.exp(-dBranch * dBranch * 1300.0) * (0.42 + 0.35 * cloudDetail) * sDustH;
      const dustMottle = 0.72 + 0.55 * cloudDetail;
      const dustKeep = Math.max(0.18, 1.0 - (0.76 * dustMain + 0.50 * dustBranch) * dustMottle);
      r *= dustKeep;
      g *= dustKeep;
      b *= dustKeep;
    }

    // 8-bit ordered Bayer dither in sRGB space (+/- 0.5 LSB) to eliminate dark-sky banding
    const bayer = (BAYER4[(row & 3) * 4 + (ix & 3)] / 16 - 0.5) / 255.0;
    const toDitheredByte = (lin) => {
      const c = Math.max(0, Math.min(1, lin));
      const s = (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055) + bayer;
      return Math.max(0, Math.min(255, Math.round(s * 255)));
    };

    const off = (row * W + ix) * 3;
    rgb[off] = toDitheredByte(r);
    rgb[off + 1] = toDitheredByte(g);
    rgb[off + 2] = toDitheredByte(b);
  }
}

const outPath = process.argv[2] || path.resolve('public/assets/escape/maps/night_sky_dome.png');
fs.mkdirSync(path.dirname(outPath), { recursive: true });
const png = encodePngRgb(W, H, rgb);
fs.writeFileSync(outPath, png);
console.log(`Wrote ${outPath} (${W}x${H}, 8-bit dithered RGB PNG, ${png.length} bytes)`);
