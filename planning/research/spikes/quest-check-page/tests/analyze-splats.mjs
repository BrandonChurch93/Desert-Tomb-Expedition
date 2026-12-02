// Reads the .spz sample files (gzip, fixed-point positions) and prints the numbers used to place each scene:
// splat count, bounding percentiles, and the densest horizontal layers (floor, worktop, ceiling).
// Positions are printed AFTER the 180 degree turn about X that the page applies (y -> -y, z -> -z).
import fs from "node:fs";
import zlib from "node:zlib";
import path from "node:path";
const DIR = path.join(path.dirname(new URL(import.meta.url).pathname), ".cache");
const pct = (sorted, p) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
for (const f of process.argv.slice(2).length ? process.argv.slice(2) : ["kitchen_500k.spz", "kitchen_2m.spz", "snow-street.spz"]) {
  const buf = zlib.gunzipSync(fs.readFileSync(path.join(DIR, f)));
  const magic = buf.readUInt32LE(0), version = buf.readUInt32LE(4), n = buf.readUInt32LE(8);
  const shDegree = buf[12], fracBits = buf[13], flags = buf[14];
  const scale = 1 / (1 << fracBits);
  const xs = new Float32Array(n), ys = new Float32Array(n), zs = new Float32Array(n);
  let o = 16;
  const rd = () => { let v = buf[o] | (buf[o + 1] << 8) | (buf[o + 2] << 16); if (v & 0x800000) v |= 0xff000000; o += 3; return v * scale; };
  for (let i = 0; i < n; i++) { xs[i] = rd(); ys[i] = -rd(); zs[i] = -rd(); }
  // alphas follow positions (1 byte each); use them to ignore near-transparent splats
  const alphas = buf.subarray(o, o + n);
  const out = { file: f, magic: magic.toString(16), version, splats: n, shDegree, fracBits, flags };
  for (const [name, a] of [["x", xs], ["y", ys], ["z", zs]]) {
    const s = Float32Array.from(a).sort();
    out[name] = { min: +s[0].toFixed(2), p01: +pct(s, 0.01).toFixed(2), p05: +pct(s, 0.05).toFixed(2), p50: +pct(s, 0.5).toFixed(2), p95: +pct(s, 0.95).toFixed(2), p99: +pct(s, 0.99).toFixed(2), max: +s[n - 1].toFixed(2) };
  }
  // histogram of height (y up) in 2 cm layers, only splats within 3 units horizontally of the origin and reasonably opaque
  const R = +(process.env.R || 3), BIN = 0.02, LO = -6, HI = 6, nb = Math.round((HI - LO) / BIN);
  const h = new Uint32Array(nb);
  for (let i = 0; i < n; i++) { if (alphas[i] < 128) continue; if (Math.hypot(xs[i], zs[i]) > R) continue; const b = Math.floor((ys[i] - LO) / BIN); if (b >= 0 && b < nb) h[b]++; }
  const peaks = [];
  for (let b = 2; b < nb - 2; b++) { const v = h[b - 1] + h[b] + h[b + 1]; if (h[b] >= h[b - 1] && h[b] >= h[b + 1] && h[b] > 0) peaks.push({ y: +(LO + (b + 0.5) * BIN).toFixed(2), count: v }); }
  peaks.sort((a, b) => b.count - a.count);
  out.densestLayers = peaks.slice(0, 10);
  // coarse profile every 10 cm
  const prof = {}; for (let b = 0; b < nb; b += 5) { let v = 0; for (let k = 0; k < 5; k++) v += h[b + k]; if (v > n / 2000) prof[(LO + b * BIN).toFixed(1)] = v; }
  out.profile10cm = prof;
  console.log(JSON.stringify(out));
}
