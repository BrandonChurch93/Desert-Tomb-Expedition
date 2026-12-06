// Compares stills by numbers only (nothing is drawn on a picture, no picture is written).
// For each pair: mean luminance of the whole frame, the share of pixels that changed, the box that holds the change, and
// 15 fixed patches (5 across by 3 down, each a block of the frame, in memory only) with their mean luminance and colour.
import { PNG } from 'pngjs';
import { readFileSync, writeFileSync } from 'node:fs';
const dir = new URL('./stills/', import.meta.url).pathname;
const load = (f) => PNG.sync.read(readFileSync(f.startsWith('/') ? f : dir + f));
const lum = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
function stats(p) {
  let sum = 0, bright = 0; const n = p.width * p.height;
  const patches = Array.from({ length: 15 }, () => ({ r: 0, g: 0, b: 0, n: 0 }));
  for (let y = 0; y < p.height; y++) for (let x = 0; x < p.width; x++) {
    const i = (y * p.width + x) * 4; const l = lum(p.data[i], p.data[i + 1], p.data[i + 2]);
    sum += l; if (l >= 250) bright++;
    const q = patches[Math.min(2, Math.floor(y * 3 / p.height)) * 5 + Math.min(4, Math.floor(x * 5 / p.width))];
    q.r += p.data[i]; q.g += p.data[i + 1]; q.b += p.data[i + 2]; q.n++;
  }
  return { size: [p.width, p.height], meanLum: +(sum / n).toFixed(2), clippedPct: +(100 * bright / n).toFixed(3), patches: patches.map((q) => [Math.round(q.r / q.n), Math.round(q.g / q.n), Math.round(q.b / q.n)]) };
}
function pair(a, b) {
  const A = load(a), B = load(b); let changed = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, dl = 0;
  for (let y = 0; y < A.height; y++) for (let x = 0; x < A.width; x++) {
    const i = (y * A.width + x) * 4;
    const d = Math.abs(A.data[i] - B.data[i]) + Math.abs(A.data[i + 1] - B.data[i + 1]) + Math.abs(A.data[i + 2] - B.data[i + 2]);
    if (d > 24) { changed++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    dl += lum(B.data[i], B.data[i + 1], B.data[i + 2]) - lum(A.data[i], A.data[i + 1], A.data[i + 2]);
  }
  const n = A.width * A.height;
  return { before: a, after: b, changedPct: +(100 * changed / n).toFixed(3), changeBox: changed ? [x0, y0, x1, y1] : null, meanLumChange: +(dl / n).toFixed(3), beforeStats: stats(A), afterStats: stats(B) };
}
const args = process.argv.slice(2);
const out = [];
for (let i = 0; i + 1 < args.length; i += 2) out.push(pair(args[i], args[i + 1]));
writeFileSync(new URL('./compare.json', import.meta.url).pathname, JSON.stringify(out, null, 1));
for (const o of out) console.log(JSON.stringify({ before: o.before, after: o.after, changedPct: o.changedPct, changeBox: o.changeBox, meanLumChange: o.meanLumChange, lumBefore: o.beforeStats.meanLum, lumAfter: o.afterStats.meanLum, clippedBefore: o.beforeStats.clippedPct, clippedAfter: o.afterStats.clippedPct }));
