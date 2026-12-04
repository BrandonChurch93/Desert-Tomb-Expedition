// Deterministic CIE Lab 15-patch (5x3), 4x3 box, and whole-frame color breakdown comparison.
// Strictly read-only in memory: never draws grids, boxes, lines, or overlays onto any PNG.
// Usage:
//   node tools/patch-compare.mjs --render <render.png> --ref <ref.png> [--json]
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { PNG } from 'pngjs';

// Precomputed sRGB [0..255] -> linear [0..1] LUT (IEC 61966-2-1).
const SRGB_TO_LINEAR = new Float64Array(256);
for (let i = 0; i < 256; i++) {
  const s = i / 255;
  SRGB_TO_LINEAR[i] = s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

// D65 reference white (2-degree observer).
const XN = 0.95047;
const YN = 1.0;
const ZN = 1.08883;
const EPSILON = 216 / 24389;
const KAPPA = 24389 / 27;

function labF(t) {
  return t > EPSILON ? Math.cbrt(t) : (KAPPA * t + 16) / 116;
}

/** Convert 8-bit sRGB (0..255) to CIE L*a*b* (D65). */
export function srgbToLab(r8, g8, b8) {
  const r = SRGB_TO_LINEAR[r8 & 255];
  const g = SRGB_TO_LINEAR[g8 & 255];
  const b = SRGB_TO_LINEAR[b8 & 255];

  const x = (0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / XN;
  const y = (0.2126729 * r + 0.7151522 * g + 0.0721750 * b) / YN;
  const z = (0.0193339 * r + 0.1191920 * g + 0.9503041 * b) / ZN;

  const fx = labF(x);
  const fy = labF(y);
  const fz = labF(z);

  return {
    L: 116 * fy - 16,
    a: 500 * (fx - fy),
    b: 200 * (fy - fz),
  };
}

/** CIE76 Euclidean distance in Lab space. */
export function deltaE76(c1, c2) {
  const dL = c1.L - c2.L;
  const da = c1.a - c2.a;
  const db = c1.b - c2.b;
  return Math.sqrt(dL * dL + da * da + db * db);
}

export const PATCH_NAMES_5X3 = [
  ['top-far-left', 'top-left', 'top-mid', 'top-right', 'top-far-right'],
  ['mid-far-left', 'left-mid', 'center-mid', 'right-mid', 'mid-far-right'],
  ['floor-far-left', 'floor-left', 'floor-mid', 'floor-right', 'floor-far-right'],
];

function patchName(cols, rows, c, r) {
  if (cols === 5 && rows === 3) return PATCH_NAMES_5X3[r][c];
  const rName = rows === 3 ? ['top', 'mid', 'floor'][r] : `r${r}`;
  const cName = cols === 4 ? ['far-left', 'left-mid', 'right-mid', 'far-right'][c] : `c${c}`;
  return `${rName}-${cName}`;
}

/**
 * Analyze a single decoded RGBA image buffer ({ width, height, data }):
 * - whole-frame color breakdown (near-black L<8, neutral C<10, warm 20..100, green 100..200, blue 200..320, red rest)
 * - mean warm chroma
 * - patch mean Lab / chroma for both 5x3 (15 patches) and 4x3 (12 boxes) grids (measured strictly in memory).
 */
export function analyzeImage(img) {
  const { width, height, data } = img;
  const totalPx = width * height;
  if (totalPx === 0) throw new Error('Image has zero pixels');

  const n5x3 = 15;
  const sumL5 = new Float64Array(n5x3);
  const sumA5 = new Float64Array(n5x3);
  const sumB5 = new Float64Array(n5x3);
  const sumC5 = new Float64Array(n5x3);
  const cnt5 = new Uint32Array(n5x3);

  const n4x3 = 12;
  const sumL4 = new Float64Array(n4x3);
  const sumA4 = new Float64Array(n4x3);
  const sumB4 = new Float64Array(n4x3);
  const sumC4 = new Float64Array(n4x3);
  const cnt4 = new Uint32Array(n4x3);

  let sumLAll = 0;
  let sumCAll = 0;
  let nearBlack = 0;
  let neutral = 0;
  let warm = 0;
  let green = 0;
  let blue = 0;
  let red = 0;
  let warmChromaSum = 0;

  // Precompute column indices for x in [0..width-1]
  const col5OfX = new Uint8Array(width);
  const col4OfX = new Uint8Array(width);
  for (let x = 0; x < width; x++) {
    col5OfX[x] = Math.min(4, Math.floor((x * 5) / width));
    col4OfX[x] = Math.min(3, Math.floor((x * 4) / width));
  }

  let off = 0;
  for (let y = 0; y < height; y++) {
    const r3 = Math.min(2, Math.floor((y * 3) / height));
    const base5 = r3 * 5;
    const base4 = r3 * 4;
    for (let x = 0; x < width; x++) {
      const r = SRGB_TO_LINEAR[data[off]];
      const g = SRGB_TO_LINEAR[data[off + 1]];
      const b = SRGB_TO_LINEAR[data[off + 2]];
      off += 4;

      const xX = (0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / XN;
      const yY = (0.2126729 * r + 0.7151522 * g + 0.0721750 * b) / YN;
      const zZ = (0.0193339 * r + 0.1191920 * g + 0.9503041 * b) / ZN;

      const fx = xX > EPSILON ? Math.cbrt(xX) : (KAPPA * xX + 16) / 116;
      const fy = yY > EPSILON ? Math.cbrt(yY) : (KAPPA * yY + 16) / 116;
      const fz = zZ > EPSILON ? Math.cbrt(zZ) : (KAPPA * zZ + 16) / 116;

      const L = 116 * fy - 16;
      const a = 500 * (fx - fy);
      const bLab = 200 * (fy - fz);
      const C = Math.sqrt(a * a + bLab * bLab);

      sumLAll += L;
      sumCAll += C;

      if (L < 8) {
        nearBlack++;
      } else if (C < 10) {
        neutral++;
      } else {
        let hue = (Math.atan2(bLab, a) * 180) / Math.PI;
        if (hue < 0) hue += 360;
        if (hue >= 20 && hue < 100) {
          warm++;
          warmChromaSum += C;
        } else if (hue >= 100 && hue < 200) {
          green++;
        } else if (hue >= 200 && hue < 320) {
          blue++;
        } else {
          red++;
        }
      }

      const i5 = base5 + col5OfX[x];
      sumL5[i5] += L;
      sumA5[i5] += a;
      sumB5[i5] += bLab;
      sumC5[i5] += C;
      cnt5[i5]++;

      const i4 = base4 + col4OfX[x];
      sumL4[i4] += L;
      sumA4[i4] += a;
      sumB4[i4] += bLab;
      sumC4[i4] += C;
      cnt4[i4]++;
    }
  }

  const buildPatches = (cols, rows, sumL, sumA, sumB, sumC, cnt) => {
    const out = [];
    for (let r = 0; r < rows; r++) {
      const y0 = Math.floor((r * height) / rows);
      const y1 = Math.floor(((r + 1) * height) / rows);
      for (let c = 0; c < cols; c++) {
        const x0 = Math.floor((c * width) / cols);
        const x1 = Math.floor(((c + 1) * width) / cols);
        const idx = r * cols + c;
        const n = cnt[idx] || 1;
        out.push({
          index: idx,
          row: r,
          col: c,
          name: patchName(cols, rows, c, r),
          bounds: { x0, y0, x1, y1 },
          L: sumL[idx] / n,
          a: sumA[idx] / n,
          b: sumB[idx] / n,
          chroma: sumC[idx] / n,
        });
      }
    }
    return out;
  };

  return {
    width,
    height,
    totalPx,
    wholeFrame: {
      meanL: sumLAll / totalPx,
      meanChroma: sumCAll / totalPx,
      nearBlackPct: (nearBlack / totalPx) * 100,
      neutralPct: (neutral / totalPx) * 100,
      warmPct: (warm / totalPx) * 100,
      greenPct: (green / totalPx) * 100,
      bluePct: (blue / totalPx) * 100,
      redPct: (red / totalPx) * 100,
      meanWarmChroma: warm > 0 ? warmChromaSum / warm : 0,
    },
    patches5x3: buildPatches(5, 3, sumL5, sumA5, sumB5, sumC5, cnt5),
    patches4x3: buildPatches(4, 3, sumL4, sumA4, sumB4, sumC4, cnt4),
  };
}

/** Compare two decoded RGBA images (must have identical dimensions). */
export function compareImages(renderImg, refImg) {
  if (renderImg.width !== refImg.width || renderImg.height !== refImg.height) {
    throw new Error(
      `Dimension mismatch: render ${renderImg.width}x${renderImg.height} vs ref ${refImg.width}x${refImg.height}`,
    );
  }
  const render = analyzeImage(renderImg);
  const ref = analyzeImage(refImg);

  const summarizeGrid = (rPatches, refPatches) => {
    const diffs = rPatches.map((rp, i) => {
      const fp = refPatches[i];
      return {
        index: rp.index,
        row: rp.row,
        col: rp.col,
        name: rp.name,
        bounds: rp.bounds,
        deltaE: deltaE76(rp, fp),
        render: { L: rp.L, a: rp.a, b: rp.b, chroma: rp.chroma },
        ref: { L: fp.L, a: fp.a, b: fp.b, chroma: fp.chroma },
      };
    });
    const meanDeltaE = diffs.reduce((s, d) => s + d.deltaE, 0) / diffs.length;
    const meanL = rPatches.reduce((s, p) => s + p.L, 0) / rPatches.length;
    const refMeanL = refPatches.reduce((s, p) => s + p.L, 0) / refPatches.length;
    const meanChroma = rPatches.reduce((s, p) => s + p.chroma, 0) / rPatches.length;
    const refMeanChroma = refPatches.reduce((s, p) => s + p.chroma, 0) / refPatches.length;
    const worst3 = [...diffs].sort((a, b) => b.deltaE - a.deltaE).slice(0, 3);
    return { meanDeltaE, meanL, refMeanL, meanChroma, refMeanChroma, worst3, patches: diffs };
  };

  return {
    width: render.width,
    height: render.height,
    renderWholeFrame: render.wholeFrame,
    refWholeFrame: ref.wholeFrame,
    grid5x3: summarizeGrid(render.patches5x3, ref.patches5x3),
    grid4x3: summarizeGrid(render.patches4x3, ref.patches4x3),
  };
}

export function readPngFile(filePath) {
  return PNG.sync.read(readFileSync(filePath));
}

function fmt(n, d = 2) {
  return Number(n).toFixed(d);
}

function printHuman(label, res) {
  const rw = res.renderWholeFrame;
  const fw = res.refWholeFrame;
  const g5 = res.grid5x3;
  const g4 = res.grid4x3;
  console.log(`=== ${label} (${res.width}x${res.height}) ===`);
  console.log(
    `15-patch (5x3): mean Delta-E = ${fmt(g5.meanDeltaE)} | mean L = ${fmt(g5.meanL)} (ref ${fmt(g5.refMeanL)}) | mean chroma = ${fmt(g5.meanChroma)} (ref ${fmt(g5.refMeanChroma)})`,
  );
  console.log(
    `12-box   (4x3): mean Delta-E = ${fmt(g4.meanDeltaE)} | mean L = ${fmt(g4.meanL)} (ref ${fmt(g4.refMeanL)}) | mean chroma = ${fmt(g4.meanChroma)} (ref ${fmt(g4.refMeanChroma)})`,
  );
  console.log('Worst 3 patches (5x3):');
  for (const p of g5.worst3) {
    console.log(
      `  - ${p.name} (r${p.row}c${p.col}): Delta-E=${fmt(p.deltaE)}, render L=${fmt(p.render.L)} C=${fmt(p.render.chroma)} vs ref L=${fmt(p.ref.L)} C=${fmt(p.ref.chroma)}`,
    );
  }
  console.log(
    `Whole-frame (render): near-black=${fmt(rw.nearBlackPct)}% | neutral=${fmt(rw.neutralPct)}% | warm=${fmt(rw.warmPct)}% | blue=${fmt(rw.bluePct)}% | green=${fmt(rw.greenPct)}% | red=${fmt(rw.redPct)}% | mean warm chroma=${fmt(rw.meanWarmChroma)}`,
  );
  console.log(
    `Whole-frame (ref):    near-black=${fmt(fw.nearBlackPct)}% | neutral=${fmt(fw.neutralPct)}% | warm=${fmt(fw.warmPct)}% | blue=${fmt(fw.bluePct)}% | green=${fmt(fw.greenPct)}% | red=${fmt(fw.redPct)}% | mean warm chroma=${fmt(fw.meanWarmChroma)}`,
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const argv = process.argv.slice(2);
  let renderPath = null;
  let refPath = null;
  let label = null;
  let asJson = false;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--render') renderPath = argv[++i];
    else if (argv[i] === '--ref') refPath = argv[++i];
    else if (argv[i] === '--label') label = argv[++i];
    else if (argv[i] === '--json') asJson = true;
  }
  if (!renderPath || !refPath) {
    console.error('Usage: node tools/patch-compare.mjs --render <render.png> --ref <ref.png> [--label <name>] [--json]');
    process.exit(2);
  }
  const res = compareImages(readPngFile(renderPath), readPngFile(refPath));
  if (asJson) {
    console.log(JSON.stringify(res, null, 2));
  } else {
    printHuman(label || `${renderPath} vs ${refPath}`, res);
  }
}
