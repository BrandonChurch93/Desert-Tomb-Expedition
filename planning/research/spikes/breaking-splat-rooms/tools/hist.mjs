// node tools/hist.mjs <axis 0|1|2> <lo> <hi> <step> x0 x1 y0 y1 z0 z1   : histogram of splat centres along one axis inside a world box
import fs from "node:fs"; import zlib from "node:zlib";
const a = process.argv.slice(2).map(Number); const [ax, lo, hi, step, x0, x1, y0, y1, z0, z1] = a;
const buf = zlib.gunzipSync(fs.readFileSync(`splats/${process.env.FILE || "kitchen_500k"}.spz`)); const n = buf.readUInt32LE(8), s = 1 / (1 << buf[13]);
const bins = new Array(Math.ceil((hi - lo) / step)).fill(0); const P = [0, 0, 0];
for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { const b = 16 + i * 9 + k * 3; let v = buf[b] | (buf[b + 1] << 8) | (buf[b + 2] << 16); if (v & 0x800000) v |= 0xff000000; P[k] = v * s * (k === 0 ? 1 : -1); }
  if (P[0] < x0 || P[0] > x1 || P[1] < y0 || P[1] > y1 || P[2] < z0 || P[2] > z1) continue; const q = Math.floor((P[ax] - lo) / step); if (q >= 0 && q < bins.length) bins[q]++; }
const mx = Math.max(...bins); bins.forEach((c, i) => { if (c > mx * 0.03) console.log((lo + i * step).toFixed(3), String(c).padStart(6), "#".repeat(Math.round(40 * c / mx))); });
