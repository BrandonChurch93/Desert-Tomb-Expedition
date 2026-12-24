#!/usr/bin/env node
// Job 494xa, order 495aq task 3: compares two rows of lossless frames (frame-%06d.png) pixel by pixel, all three
// colour channels, with the same measures as frame_compare.py (job 495ai).
//   node compare-frames.mjs <folder A> <first frame of A> <folder B> <first frame of B> <count> [<folder for difference pictures> [gain]]
// One JSON line a frame pair: bytes the same or not, pixels that differ, pixels over 8 of 255 in any channel, the
// largest difference, the mean absolute difference over all pixels and channels, the box of all changed pixels and
// the box that holds 95 percent of them (1.25 percent left out on each side). Difference pictures (|a - b| times the
// gain, cut off at 255, nothing drawn on them) are written for the first pair, the last pair and the pair with the
// most changed pixels. Reads only.
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
const require = createRequire(resolve(process.cwd(), 'package.json'));
const { PNG } = require('pngjs');
const [dirA, offA, dirB, offB, count, outDir, gainArg] = process.argv.slice(2);
const gain = Number(gainArg ?? 4); const name = (i) => `frame-${String(i).padStart(6, '0')}.png`;
const sha = (b) => createHash('sha256').update(b).digest('hex');
if (outDir) mkdirSync(outDir, { recursive: true });
const rows = []; let most = null;
const picture = (pa, pb, file) => { const o = new PNG({ width: pa.width, height: pa.height }); for (let i = 0; i < pa.data.length; i += 4) { for (let c = 0; c < 3; c++) o.data[i + c] = Math.min(255, Math.abs(pa.data[i + c] - pb.data[i + c]) * gain); o.data[i + 3] = 255; } writeFileSync(file, PNG.sync.write(o)); };
for (let k = 0; k < Number(count); k++) {
  const fa = join(dirA, name(Number(offA) + k)), fb = join(dirB, name(Number(offB) + k));
  const ba = readFileSync(fa), bb = readFileSync(fb);
  const r = { k, a: name(Number(offA) + k), b: name(Number(offB) + k), sha_a: sha(ba), sha_b: sha(bb) };
  r.same_bytes = r.sha_a === r.sha_b;
  if (r.same_bytes) { Object.assign(r, { differ: 0, over8: 0, largest: 0, mean_abs: 0, box95: null, box_all: null }); rows.push(r); console.log(JSON.stringify(r)); continue; }
  const pa = PNG.sync.read(ba), pb = PNG.sync.read(bb);
  if (pa.width !== pb.width || pa.height !== pb.height) { r.error = 'sizes differ'; rows.push(r); console.log(JSON.stringify(r)); continue; }
  const W = pa.width, H = pa.height; const cols = new Uint32Array(W), rws = new Uint32Array(H);
  let n = 0, over8 = 0, largest = 0, sum = 0, alpha = 0, x0 = W, x1 = -1, y0 = H, y1 = -1, by1 = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4; const d0 = Math.abs(pa.data[i] - pb.data[i]), d1 = Math.abs(pa.data[i + 1] - pb.data[i + 1]), d2 = Math.abs(pa.data[i + 2] - pb.data[i + 2]);
    if (pa.data[i + 3] !== pb.data[i + 3]) alpha++;
    const w = Math.max(d0, d1, d2); if (!w) continue;
    n++; sum += d0 + d1 + d2; if (w > 8) over8++; if (w === 1) by1++; if (w > largest) largest = w; cols[x]++; rws[y]++;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  Object.assign(r, { pixels: W * H, differ: n, differ_share: n / (W * H), over8, over8_share: over8 / (W * H), by1, largest, mean_abs: sum / (W * H * 3), alpha_differs: alpha });
  if (n) {
    const edge = (arr) => { const lo = 0.0125 * n, hi = 0.9875 * n; let c = 0, p = -1, q = -1; for (let i = 0; i < arr.length; i++) { c += arr[i]; if (p < 0 && c > lo) p = i; if (q < 0 && c >= hi) { q = i; break; } } return [p, q]; };
    const [bx0, bx1] = edge(cols), [by0, by1b] = edge(rws); let inside = 0;
    for (let y = by0; y <= by1b; y++) for (let x = bx0; x <= bx1; x++) { const i = (y * W + x) * 4; if (pa.data[i] !== pb.data[i] || pa.data[i + 1] !== pb.data[i + 1] || pa.data[i + 2] !== pb.data[i + 2]) inside++; }
    r.box95 = [bx0, by0, bx1 - bx0 + 1, by1b - by0 + 1]; r.inside_box_share_of_changed = inside / n; r.box_all = [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
  } else { r.box95 = null; r.box_all = null; }
  if (outDir && n && (k === 0 || k === Number(count) - 1)) { const f = join(outDir, `difference-pair-${String(k).padStart(3, '0')}-gain${gain}.png`); picture(pa, pb, f); r.difference_picture = f; }
  if (n && (!most || n > most.n)) most = { n, k, fa, fb };
  rows.push(r); console.log(JSON.stringify(r));
}
if (outDir && most && most.k !== 0 && most.k !== Number(count) - 1) { const f = join(outDir, `difference-pair-${String(most.k).padStart(3, '0')}-gain${gain}.png`); picture(PNG.sync.read(readFileSync(most.fa)), PNG.sync.read(readFileSync(most.fb)), f); }
const dif = rows.filter((r) => !r.same_bytes);
console.log(JSON.stringify({ summary: true, pairs: rows.length, same_bytes: rows.length - dif.length, different: dif.length, first_different: dif.length ? dif[0].k : null, most_changed: most ? { k: most.k, differ: most.n } : null, largest_any: Math.max(0, ...rows.map((r) => r.largest || 0)), over8_max: Math.max(0, ...rows.map((r) => r.over8 || 0)) }));
