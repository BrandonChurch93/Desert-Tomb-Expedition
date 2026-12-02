// Reads an .spz file directly (gzip, fixed-point positions) and draws orthographic point maps, so regions can be picked without rendering.
//   node tools/spzmap.mjs kitchen_500k
import fs from "node:fs"; import zlib from "node:zlib"; import sharp from "sharp";
const name = process.argv[2] || "kitchen_500k";
const buf = zlib.gunzipSync(fs.readFileSync(`splats/${name}.spz`));
const magic = buf.readUInt32LE(0), version = buf.readUInt32LE(4), n = buf.readUInt32LE(8), shDeg = buf[12], frac = buf[13], flags = buf[14];
console.log({ magic: magic.toString(16), version, n, shDeg, frac, flags, bytes: buf.length });
let o = 16; const P = new Float32Array(n * 3), C = new Uint8Array(n * 3), A = new Uint8Array(n);
const s = 1 / (1 << frac);
for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const b = o + i * 9 + k * 3; let v = buf[b] | (buf[b + 1] << 8) | (buf[b + 2] << 16); if (v & 0x800000) v |= 0xff000000; P[i * 3 + k] = v * s * (k === 0 ? 1 : -1); } // flip y,z -> world
o += n * 9; for (let i = 0; i < n; i++) A[i] = buf[o + i]; o += n;
for (let i = 0; i < n * 3; i++) { const c = (buf[o + i] / 255 - 0.5) / 0.15; C[i] = Math.max(0, Math.min(255, Math.round((0.5 + 0.2820948 * c) * 255))); }
const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], P[i * 3 + k]); mx[k] = Math.max(mx[k], P[i * 3 + k]); }
console.log("bounds", mn.map(v => v.toFixed(2)), mx.map(v => v.toFixed(2)));
// map(ax, ay, slabAxis, lo, hi, range): plots splats with slab coordinate in [lo,hi]; far-to-near along slab axis sign
async function map(file, ax, ay, sa, lo, hi, [x0, x1, y0, y1], nearIsHigh = true) {
  const sc = 300, W = Math.round((x1 - x0) * sc), H = Math.round((y1 - y0) * sc), img = Buffer.alloc(W * H * 3, 20), zb = new Float32Array(W * H).fill(nearIsHigh ? -1e9 : 1e9);
  for (let i = 0; i < n; i++) { const z = P[i * 3 + sa]; if (z < lo || z > hi || A[i] < 60) continue; const px = Math.floor((P[i * 3 + ax] - x0) * sc), py = H - 1 - Math.floor((P[i * 3 + ay] - y0) * sc); if (px < 0 || py < 0 || px >= W || py >= H) continue;
    for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) { const q = Math.min(W - 1, px + dx) + Math.min(H - 1, py + dy) * W; if (nearIsHigh ? z > zb[q] : z < zb[q]) { zb[q] = z; img[q * 3] = C[i * 3]; img[q * 3 + 1] = C[i * 3 + 1]; img[q * 3 + 2] = C[i * 3 + 2]; } } }
  // grid lines every 0.5 units
  const comps = []; let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">`;
  for (let v = Math.ceil(x0 * 2) / 2; v <= x1; v += 0.5) svg += `<line x1="${(v - x0) * sc}" y1="0" x2="${(v - x0) * sc}" y2="${H}" stroke="#f0f" stroke-width="1" opacity="0.6"/><text x="${(v - x0) * sc + 3}" y="14" fill="#ff0" font-size="14" font-family="DejaVu Sans">${v}</text>`;
  for (let v = Math.ceil(y0 * 2) / 2; v <= y1; v += 0.5) svg += `<line x1="0" y1="${H - (v - y0) * sc}" x2="${W}" y2="${H - (v - y0) * sc}" stroke="#0ff" stroke-width="1" opacity="0.6"/><text x="3" y="${H - (v - y0) * sc - 3}" fill="#0ff" font-size="14" font-family="DejaVu Sans">${v}</text>`;
  svg += "</svg>";
  await sharp(img, { raw: { width: W, height: H, channels: 3 } }).composite([{ input: Buffer.from(svg) }]).jpeg({ quality: 88 }).toFile(file);
}
await map("dev/map_${name}_front_backwall.jpg", 0, 1, 2, -4.6, -3.2, [-1.6, 2.2, -1.3, 1.5], true);   // x vs y, looking at back wall from inside (nearest = highest z)
await map("dev/map_${name}_top.jpg", 0, 2, 1, -1.2, 0.9, [-1.8, 2.4, -5.0, 2.5], true);              // x vs z (z up in picture = -z... see below), top-down, ceiling removed
await map("dev/map_${name}_side_rightwall.jpg", 2, 1, 0, 0.3, 2.0, [-5.0, 2.5, -1.3, 1.5], false);     // z vs y, looking at right wall (+x) from inside: nearest = lowest x
await map("dev/map_${name}_side_leftwall.jpg", 2, 1, 0, -1.6, 0.0, [-5.0, 2.5, -1.3, 1.5], true);      // z vs y, looking at left wall
await map("dev/map_${name}_ceiling.jpg", 0, 2, 1, 0.6, 1.6, [-1.8, 2.4, -5.0, 2.5], false);            // looking up at ceiling
