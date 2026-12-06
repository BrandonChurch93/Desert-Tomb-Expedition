import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';

const D65_XN = 0.95047;
const D65_YN = 1.0;
const D65_ZN = 1.08883;
const LAB_EPSILON = 216 / 24389;
const LAB_KAPPA = 24389 / 27;
const CHROMA_HUE_THRESHOLD = 8;

export const DEFAULT_BOXES = Object.freeze([
  { name: 'whole', box: [0, 0, 1, 1] },
  { name: 'top_quarter', box: [0, 0, 1, 0.25] },
  { name: 'middle_half', box: [0, 0.25, 1, 0.75] },
  { name: 'bottom_quarter', box: [0, 0.75, 1, 1] },
]);

function srgbChannelToLinear(c255) {
  const u = c255 / 255;
  return u <= 0.04045 ? u / 12.92 : Math.pow((u + 0.055) / 1.055, 2.4);
}

function labF(t) {
  return t > LAB_EPSILON ? Math.cbrt(t) : (LAB_KAPPA * t + 16) / 116;
}

/**
 * Convert sRGB (0..255) to CIELAB (D65) plus C* and hue angle h* in [0, 360).
 */
export function srgbToLab(r255, g255, b255) {
  const r = srgbChannelToLinear(r255);
  const g = srgbChannelToLinear(g255);
  const b = srgbChannelToLinear(b255);

  const x = 0.4124564 * r + 0.3575761 * g + 0.1804375 * b;
  const y = 0.2126729 * r + 0.7151522 * g + 0.0721750 * b;
  const z = 0.0193339 * r + 0.1191920 * g + 0.9503041 * b;

  const fx = labF(x / D65_XN);
  const fy = labF(y / D65_YN);
  const fz = labF(z / D65_ZN);

  const L = 116 * fy - 16;
  const a = 500 * (fx - fy);
  const bStar = 200 * (fy - fz);
  const C = Math.hypot(a, bStar);
  const h = ((Math.atan2(bStar, a) * 180) / Math.PI + 360) % 360;
  return { L, a, b: bStar, C, h };
}

/**
 * Scale an RGBA image buffer to (dstWidth, dstHeight) by exact 2D area averaging.
 * Returns { width, height, data } where data is Float32Array of length dstW * dstH * 3 (RGB in 0..255).
 */
export function resizeAreaAverage(srcWidth, srcHeight, srcRgba, dstWidth, dstHeight) {
  if (srcWidth === dstWidth && srcHeight === dstHeight) {
    const out = new Float32Array(dstWidth * dstHeight * 3);
    for (let p = 0; p < dstWidth * dstHeight; p++) {
      out[p * 3] = srcRgba[p * 4];
      out[p * 3 + 1] = srcRgba[p * 4 + 1];
      out[p * 3 + 2] = srcRgba[p * 4 + 2];
    }
    return { width: dstWidth, height: dstHeight, data: out };
  }

  const out = new Float32Array(dstWidth * dstHeight * 3);
  const scaleX = srcWidth / dstWidth;
  const scaleY = srcHeight / dstHeight;

  // Precompute x-axis intervals and weights for each destination column.
  const xStarts = new Int32Array(dstWidth);
  const xEnds = new Int32Array(dstWidth);
  const xLeftW = new Float64Array(dstWidth);
  const xRightW = new Float64Array(dstWidth);
  for (let dx = 0; dx < dstWidth; dx++) {
    const sx0 = dx * scaleX;
    const sx1 = (dx + 1) * scaleX;
    const ix0 = Math.floor(sx0);
    const ix1 = Math.min(srcWidth - 1, Math.floor(sx1 - 1e-12));
    xStarts[dx] = ix0;
    xEnds[dx] = ix1;
    if (ix0 === ix1) {
      xLeftW[dx] = sx1 - sx0;
      xRightW[dx] = 0;
    } else {
      xLeftW[dx] = ix0 + 1 - sx0;
      xRightW[dx] = sx1 - ix1;
    }
  }

  for (let dy = 0; dy < dstHeight; dy++) {
    const sy0 = dy * scaleY;
    const sy1 = (dy + 1) * scaleY;
    const iy0 = Math.floor(sy0);
    const iy1 = Math.min(srcHeight - 1, Math.floor(sy1 - 1e-12));
    const rowOffset = dy * dstWidth;

    for (let dx = 0; dx < dstWidth; dx++) {
      const ix0 = xStarts[dx];
      const ix1 = xEnds[dx];
      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      let wSum = 0;

      for (let sy = iy0; sy <= iy1; sy++) {
        const wy =
          iy0 === iy1
            ? sy1 - sy0
            : sy === iy0
              ? iy0 + 1 - sy0
              : sy === iy1
                ? sy1 - iy1
                : 1;
        const srcRow = sy * srcWidth;
        for (let sx = ix0; sx <= ix1; sx++) {
          const wx =
            ix0 === ix1
              ? xLeftW[dx]
              : sx === ix0
                ? xLeftW[dx]
                : sx === ix1
                  ? xRightW[dx]
                  : 1;
          const w = wx * wy;
          const idx = (srcRow + sx) * 4;
          rSum += srcRgba[idx] * w;
          gSum += srcRgba[idx + 1] * w;
          bSum += srcRgba[idx + 2] * w;
          wSum += w;
        }
      }

      const dstIdx = (rowOffset + dx) * 3;
      const inv = wSum > 0 ? 1 / wSum : 0;
      out[dstIdx] = rSum * inv;
      out[dstIdx + 1] = gSum * inv;
      out[dstIdx + 2] = bSum * inv;
    }
  }

  return { width: dstWidth, height: dstHeight, data: out };
}

function percentileSorted(sorted, q) {
  const n = sorted.length;
  if (n === 0) return null;
  if (n === 1) return sorted[0];
  const pos = q * (n - 1);
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  const frac = pos - lo;
  return sorted[lo] * (1 - frac) + sorted[hi] * frac;
}

function circularMedianDeg(anglesDeg) {
  const n = anglesDeg.length;
  if (n === 0) return null;
  let sinSum = 0;
  let cosSum = 0;
  for (let i = 0; i < n; i++) {
    const rad = (anglesDeg[i] * Math.PI) / 180;
    sinSum += Math.sin(rad);
    cosSum += Math.cos(rad);
  }
  const meanDeg = ((Math.atan2(sinSum, cosSum) * 180) / Math.PI + 360) % 360;
  const deltas = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let d = ((anglesDeg[i] - meanDeg + 540) % 360) - 180;
    if (d <= -180) d += 360;
    deltas[i] = d;
  }
  deltas.sort();
  const medDelta = percentileSorted(deltas, 0.5);
  return ((meanDeg + medDelta) % 360 + 360) % 360;
}

export function angularDiffDeg(stillDeg, picDeg) {
  if (stillDeg === null || picDeg === null) return null;
  let d = ((stillDeg - picDeg + 540) % 360) - 180;
  if (d <= -180) d += 360;
  return d;
}

/**
 * Measure a single fractional box [x0, y0, x1, y1] on a float RGB image.
 */
export function measureRegion(rgbImage, box) {
  const { width, height, data } = rgbImage;
  const [x0, y0, x1, y1] = box;
  const px0 = Math.max(0, Math.min(width - 1, Math.round(x0 * width)));
  const px1 = Math.max(px0 + 1, Math.min(width, Math.round(x1 * width)));
  const py0 = Math.max(0, Math.min(height - 1, Math.round(y0 * height)));
  const py1 = Math.max(py0 + 1, Math.min(height, Math.round(y1 * height)));

  const count = (px1 - px0) * (py1 - py0);
  const lValues = new Float32Array(count);
  const hues = [];
  let lSum = 0;
  let cSum = 0;
  let under20 = 0;
  let over50 = 0;
  let k = 0;

  for (let y = py0; y < py1; y++) {
    const rowOff = y * width;
    for (let x = px0; x < px1; x++) {
      const idx = (rowOff + x) * 3;
      const { L, C, h } = srgbToLab(data[idx], data[idx + 1], data[idx + 2]);
      lValues[k++] = L;
      lSum += L;
      cSum += C;
      if (L < 20) under20++;
      if (L > 50) over50++;
      if (C > CHROMA_HUE_THRESHOLD) hues.push(h);
    }
  }

  lValues.sort();
  return {
    pixels: count,
    L_mean: lSum / count,
    L_p10: percentileSorted(lValues, 0.1),
    L_p50: percentileSorted(lValues, 0.5),
    L_p90: percentileSorted(lValues, 0.9),
    C_mean: cSum / count,
    h_median: circularMedianDeg(hues),
    h_count: hues.length,
    share_L_lt_20: under20 / count,
    share_L_gt_50: over50 / count,
  };
}

export function diffMetrics(stillM, picM) {
  return {
    L_mean: stillM.L_mean - picM.L_mean,
    L_p10: stillM.L_p10 - picM.L_p10,
    L_p50: stillM.L_p50 - picM.L_p50,
    L_p90: stillM.L_p90 - picM.L_p90,
    C_mean: stillM.C_mean - picM.C_mean,
    h_median: angularDiffDeg(stillM.h_median, picM.h_median),
    share_L_lt_20: stillM.share_L_lt_20 - picM.share_L_lt_20,
    share_L_gt_50: stillM.share_L_gt_50 - picM.share_L_gt_50,
  };
}

export function parseBoxSpec(spec) {
  const eq = spec.indexOf('=');
  if (eq <= 0) {
    throw new Error(`Invalid box spec "${spec}": expected name=x0,y0,x1,y1`);
  }
  const name = spec.slice(0, eq).trim();
  const parts = spec
    .slice(eq + 1)
    .split(',')
    .map((s) => Number(s.trim()));
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) {
    throw new Error(`Invalid box spec "${spec}": expected four numeric fractions`);
  }
  const [x0, y0, x1, y1] = parts;
  if (x0 < 0 || y0 < 0 || x1 > 1 || y1 > 1 || x0 >= x1 || y0 >= y1) {
    throw new Error(`Invalid box bounds "${spec}": require 0 <= x0 < x1 <= 1 and 0 <= y0 < y1 <= 1`);
  }
  return { name, box: [x0, y0, x1, y1] };
}

/**
 * Compare two decoded PNG objects ({ width, height, data }) across default + extra boxes.
 */
export function measurePair(picturePng, stillPng, extraBoxes = []) {
  const picRgb = resizeAreaAverage(
    picturePng.width,
    picturePng.height,
    picturePng.data,
    picturePng.width,
    picturePng.height,
  );
  const scaled = stillPng.width !== picturePng.width || stillPng.height !== picturePng.height;
  const stillRgb = resizeAreaAverage(
    stillPng.width,
    stillPng.height,
    stillPng.data,
    picturePng.width,
    picturePng.height,
  );

  const allBoxes = [...DEFAULT_BOXES, ...extraBoxes];
  const regions = allBoxes.map(({ name, box }) => {
    const picture = measureRegion(picRgb, box);
    const still = measureRegion(stillRgb, box);
    return {
      name,
      box,
      pixels: picture.pixels,
      picture,
      still,
      diff: diffMetrics(still, picture),
    };
  });

  return {
    pictureSize: { width: picturePng.width, height: picturePng.height },
    stillOriginalSize: { width: stillPng.width, height: stillPng.height },
    scaledToPicture: scaled,
    regions,
  };
}

export function measureFiles(picturePath, stillPath, extraBoxes = []) {
  const picPng = PNG.sync.read(readFileSync(resolve(picturePath)));
  const stillPng = PNG.sync.read(readFileSync(resolve(stillPath)));
  const result = measurePair(picPng, stillPng, extraBoxes);
  return {
    picturePath,
    stillPath,
    ...result,
  };
}

function fmtNum(v, digits = 2, signed = false) {
  if (v === null || v === undefined || Number.isNaN(v)) return 'n/a';
  const s = v.toFixed(digits);
  return signed && v > 0 ? `+${s}` : s;
}

function fmtPct(v, signed = false) {
  if (v === null || v === undefined || Number.isNaN(v)) return 'n/a';
  const pct = v * 100;
  const s = `${pct.toFixed(1)}%`;
  return signed && pct > 0 ? `+${s}` : s;
}

function fmtHue(v, signed = false) {
  if (v === null || v === undefined || Number.isNaN(v)) return 'n/a';
  const s = `${v.toFixed(1)}°`;
  return signed && v > 0 ? `+${s}` : s;
}

export function formatMarkdown(report) {
  const lines = [
    '| Region | Source | L* mean | L* p10 | L* p50 | L* p90 | C* mean | h* med (C*>8) | L*<20 | L*>50 |',
    '| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
  ];
  for (const r of report.regions) {
    const p = r.picture;
    const s = r.still;
    const d = r.diff;
    lines.push(
      `| ${r.name} | picture | ${fmtNum(p.L_mean)} | ${fmtNum(p.L_p10)} | ${fmtNum(p.L_p50)} | ${fmtNum(p.L_p90)} | ${fmtNum(p.C_mean)} | ${fmtHue(p.h_median)} | ${fmtPct(p.share_L_lt_20)} | ${fmtPct(p.share_L_gt_50)} |`,
    );
    lines.push(
      `| ${r.name} | still | ${fmtNum(s.L_mean)} | ${fmtNum(s.L_p10)} | ${fmtNum(s.L_p50)} | ${fmtNum(s.L_p90)} | ${fmtNum(s.C_mean)} | ${fmtHue(s.h_median)} | ${fmtPct(s.share_L_lt_20)} | ${fmtPct(s.share_L_gt_50)} |`,
    );
    lines.push(
      `| ${r.name} | diff (still-pic) | ${fmtNum(d.L_mean, 2, true)} | ${fmtNum(d.L_p10, 2, true)} | ${fmtNum(d.L_p50, 2, true)} | ${fmtNum(d.L_p90, 2, true)} | ${fmtNum(d.C_mean, 2, true)} | ${fmtHue(d.h_median, true)} | ${fmtPct(d.share_L_lt_20, true)} | ${fmtPct(d.share_L_gt_50, true)} |`,
    );
  }
  return lines.join('\n');
}

function parseCliArgs(argv) {
  let format = 'both';
  const positional = [];
  const boxes = [];

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--json') {
      format = 'json';
    } else if (arg === '--markdown' || arg === '--md') {
      format = 'markdown';
    } else if (arg === '--both') {
      format = 'both';
    } else if (arg === '--box') {
      const next = argv[++i];
      if (!next) throw new Error('--box requires name=x0,y0,x1,y1');
      boxes.push(parseBoxSpec(next));
    } else if (arg.includes('=') && positional.length >= 2) {
      boxes.push(parseBoxSpec(arg));
    } else if (arg === '--help' || arg === '-h') {
      return { help: true };
    } else {
      positional.push(arg);
    }
  }

  if (positional.length < 2) {
    throw new Error('Usage: node tools/look-meas.mjs <picture.png> <still.png> [name=x0,y0,x1,y1 ...] [--json|--markdown|--both]');
  }

  return {
    help: false,
    format,
    picturePath: positional[0],
    stillPath: positional[1],
    boxes,
  };
}

function main() {
  const args = parseCliArgs(process.argv.slice(2));
  if (args.help) {
    console.log(
      'Usage: node tools/look-meas.mjs <picture.png> <still.png> [name=x0,y0,x1,y1 ...] [--json|--markdown|--both]',
    );
    process.exit(0);
  }

  const report = measureFiles(args.picturePath, args.stillPath, args.boxes);
  if (args.format === 'markdown') {
    console.log(formatMarkdown(report));
  } else if (args.format === 'json') {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(formatMarkdown(report));
    console.log('');
    console.log(JSON.stringify(report, null, 2));
  }
}

const isEntrypoint =
  process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isEntrypoint) {
  main();
}
