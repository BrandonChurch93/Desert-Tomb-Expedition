#!/usr/bin/env node
// Deterministic zero-bpy baker for Hall of Pillars pre-baked surface maps:
//   - public/assets/pillars_treasury/hall_sand_drift_albedo.png  (256x256 RGBA, sRGB)
//   - public/assets/pillars_treasury/hall_cobweb_albedo.png      (256x256 RGBA, sRGB)
//
// Preserves the exact procedural math formerly in src/world/pillars/materials.ts,
// with PNG rows flipped vertically (row 0 = v=1 top) so THREE.TextureLoader (flipY=true)
// uploads the bit-for-bit identical RGBA buffer as the former THREE.DataTexture (flipY=false).
//
// Usage: node pipeline/pillars/bake_hall_sand_cobweb_maps.mjs

import { execFileSync } from 'node:child_process';
import { mkdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const OUT_DIR = resolve(REPO_ROOT, 'public/assets/pillars_treasury');

function generateSandDriftRgba(size = 256) {
  const data = new Uint8Array(size * size * 4);
  const sandHash = (a, b) => {
    const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return h - Math.floor(h);
  };
  const sandVNoise = (x, y) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = sandHash(ix, iy);
    const b = sandHash(ix + 1, iy);
    const c = sandHash(ix, iy + 1);
    const d = sandHash(ix + 1, iy + 1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  };
  const sandFbm = (x, y) =>
    sandVNoise(x, y) * 0.54 +
    sandVNoise(x * 2.07 + 11.3, y * 2.07 + 5.7) * 0.30 +
    sandVNoise(x * 4.19 + 23.1, y * 4.19 + 17.9) * 0.16;

  for (let py = 0; py < size; py++) {
    const dy = ((py + 0.5) / size) * 2 - 1;
    for (let px = 0; px < size; px++) {
      const dx = ((px + 0.5) / size) * 2 - 1;
      const r = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx);
      const wx = dx * 2.15 + dy * 0.65;
      const wy = -dx * 0.55 + dy * 4.60;
      const windCloud = sandFbm(wx + 4.2, wy + 7.8) - 0.5;
      const windWisps = sandVNoise(dx * 5.2 + dy * 1.4 + 9.1, dy * 11.5 + 3.4) - 0.5;
      const lobe = 0.11 * Math.sin(ang * 3.0 + 0.7) + 0.07 * Math.cos(ang * 5.0 - 1.2) + 0.04 * Math.sin(ang * 7.0 + 2.1);
      const grain = sandHash(px, py);
      const speck = sandHash(px * 1.7 + 13.1, py * 1.9 + 7.3);
      const edge = (r + lobe + windCloud * 0.38 + windWisps * 0.16 + (grain - 0.5) * 0.08 - 0.12) / 0.76;
      const t = edge <= 0 ? 0 : edge >= 1 ? 1 : edge;
      const smooth = 1 - t * t * (3 - 2 * t);

      let pebbleMask = 0;
      let pebbleShade = 1.0;
      for (let scale = 0; scale < 2; scale++) {
        const cellSz = scale === 0 ? 9 : 5;
        const cx = Math.floor(px / cellSz);
        const cy = Math.floor(py / cellSz);
        const present = sandHash(cx + scale * 71, cy + scale * 43);
        const threshold = scale === 0 ? 0.62 : 0.70;
        if (present > threshold && smooth > 0.08) {
          const jx = (cx + 0.22 + 0.56 * sandHash(cx * 3 + 1, cy * 5 + scale)) * cellSz;
          const jy = (cy + 0.22 + 0.56 * sandHash(cx * 7 + 2, cy * 2 + scale)) * cellSz;
          const pr = (scale === 0 ? 1.55 : 0.95) * (0.75 + 0.5 * sandHash(cx + 19, cy + 29));
          const d = Math.hypot(px - jx, py - jy);
          if (d < pr) {
            pebbleMask = Math.max(pebbleMask, 1.0 - d / pr);
            const tone = sandHash(cx * 11, cy * 13 + scale);
            pebbleShade = tone > 0.84 ? 1.18 : 0.26 + tone * 0.34;
          } else if (d < pr * 1.45 && py > jy) {
            pebbleShade = Math.min(pebbleShade, 0.76);
          }
        }
      }

      const fineDarkGrit = speck > 0.89 && smooth > 0.12 ? 0.44 + grain * 0.24 : 1.0;
      const finePaleGrit = speck < 0.06 && smooth > 0.18 ? 1.13 : 1.0;

      const windDensity = 0.84 + 0.28 * (windWisps + 0.5);
      const baseAlpha = Math.pow(smooth, 3.2) * 118 * windDensity;
      const alpha = Math.max(0, Math.min(255, Math.round(Math.max(baseAlpha, pebbleMask * Math.pow(smooth, 1.8) * 178))));

      const ripple = Math.sin(dx * 15.0 + dy * 4.8 + windCloud * 3.2) * 0.068;
      const microWindGrain = (sandVNoise(dx * 18.0 + dy * 4.0 + 2.3, dy * 38.0 + 6.1) - 0.5) * 0.088;
      const crestLift = (1 - Math.min(1, r)) * 0.055;
      const shade = (0.93 + ripple + microWindGrain + crestLift + (grain - 0.5) * 0.060) * pebbleShade * fineDarkGrit * finePaleGrit;
      const idx = (py * size + px) * 4;
      data[idx] = Math.max(0, Math.min(255, Math.round(226 * shade)));
      data[idx + 1] = Math.max(0, Math.min(255, Math.round(206 * shade)));
      data[idx + 2] = Math.max(0, Math.min(255, Math.round(174 * shade)));
      data[idx + 3] = alpha;
    }
  }
  return data;
}

function generateCobwebRgba(size = 256) {
  const data = new Uint8Array(size * size * 4);
  for (let py = 0; py < size; py++) {
    const v = (py + 0.5) / size;
    for (let px = 0; px < size; px++) {
      const u = (px + 0.5) / size;
      const dx = u;
      const dy = 1.0 - v;
      const r = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx);

      const catenaryCut =
        0.86 - 0.19 * Math.sin(ang * 2.0) + 0.07 * Math.sin(ang * 5.0 + 0.8) + 0.04 * Math.cos(ang * 9.0 - 0.5);
      const edgeMask = r < catenaryCut ? Math.pow(1.0 - Math.max(0, (r - 0.18) / (catenaryCut - 0.18)), 1.65) : 0.0;
      const borderFade =
        Math.min(1, u / 0.08) *
        Math.min(1, (1 - u) / 0.18) *
        Math.min(1, v / 0.16) *
        Math.min(1, (1 - v) / 0.08);

      const wobble = 0.042 * Math.sin(r * 13.0 + ang * 3.0) + 0.024 * Math.cos(r * 7.5 - ang * 6.0);
      const spokePhase = ((ang + wobble) / (Math.PI * 0.5)) * 5.2;
      const spokeDist = Math.abs(spokePhase - Math.round(spokePhase));
      const spokeW = 0.036 / Math.max(0.28, r);
      const spokeTear = Math.max(0.15, 0.45 + 0.55 * Math.sin(ang * 7.0 + r * 9.0));
      const spoke = Math.max(0, 1.0 - spokeDist / spokeW) * spokeTear;

      const sag = 0.068 * Math.sin(spokePhase * Math.PI) * Math.sin(spokePhase * Math.PI);
      const ringCoord = (r + sag) * 8.5 + 0.18 * Math.sin(ang * 4.0);
      const ringDist = Math.abs(ringCoord - Math.round(ringCoord));
      const tearMask = Math.max(0.0, 0.35 + 0.65 * Math.sin(ang * 8.0 + r * 10.0) * Math.cos(ang * 4.5 - r * 6.5));
      const ring = r > 0.10 && r < catenaryCut ? Math.max(0, 1.0 - ringDist / 0.115) * tearMask : 0.0;

      const veilWave = 0.5 + 0.5 * Math.sin(u * 11.0 + v * 9.0) * Math.cos(u * 6.5 - v * 13.0);
      const cornerHaze = (Math.exp(-r * 3.1) * 0.28 + Math.exp(-r * 1.85) * veilWave * 0.16) * edgeMask;

      const grainHash = Math.sin(px * 127.1 + py * 311.7) * 43758.5453;
      const grain = 0.78 + 0.44 * (grainHash - Math.floor(grainHash));
      const strand = Math.min(1.0, Math.max(spoke * 0.78, ring * 0.64) * grain + cornerHaze * 0.85);
      const alpha = Math.max(0, Math.min(255, Math.round(strand * edgeMask * borderFade * 212)));
      const idx = (py * size + px) * 4;
      data[idx] = 228;
      data[idx + 1] = 224;
      data[idx + 2] = 214;
      data[idx + 3] = alpha;
    }
  }
  return data;
}

function writeFlippedRgbaPng(filePath, rgbaBottomUp, size = 256) {
  const png = new PNG({ width: size, height: size, colorType: 6, inputColorType: 6, bitDepth: 8, inputHasAlpha: true });
  const rowBytes = size * 4;
  for (let pngY = 0; pngY < size; pngY++) {
    const srcY = size - 1 - pngY;
    const srcOff = srcY * rowBytes;
    const dstOff = pngY * rowBytes;
    png.data.set(rgbaBottomUp.subarray(srcOff, srcOff + rowBytes), dstOff);
  }
  const buf = PNG.sync.write(png, { colorType: 6, deflateLevel: 9, filterType: -1 });
  mkdirSync(dirname(filePath), { recursive: true });
  writeFileSync(filePath, buf);
  // Losslessly re-compress with Pillow (optimize=True, compress_level=9) to stay well under the 200 KB site budget.
  try {
    execFileSync(
      'python3',
      ['-c', 'import sys; from PIL import Image; p=sys.argv[1]; Image.open(p).save(p, format="PNG", optimize=True, compress_level=9)', filePath],
      { stdio: 'ignore' },
    );
  } catch {
    // Fallback to pngjs output if Pillow is unavailable.
  }
  return statSync(filePath).size;
}

const sandPath = resolve(OUT_DIR, 'hall_sand_drift_albedo.png');
const webPath = resolve(OUT_DIR, 'hall_cobweb_albedo.png');
const sandBytes = writeFlippedRgbaPng(sandPath, generateSandDriftRgba(256), 256);
const webBytes = writeFlippedRgbaPng(webPath, generateCobwebRgba(256), 256);
console.log(`Baked ${sandPath} (${sandBytes} B)`);
console.log(`Baked ${webPath} (${webBytes} B)`);
console.log(`Combined PNG bytes: ${sandBytes + webBytes} B`);
