// Finer look at horizontal layers. usage: node analyze-fine.mjs file cx cz radius ylo yhi bin
import fs from "node:fs"; import zlib from "node:zlib"; import path from "node:path";
const DIR = path.join(path.dirname(new URL(import.meta.url).pathname), ".cache");
const [f, cx, cz, R, ylo, yhi, bin] = process.argv.slice(2).map((v, i) => i ? +v : v);
const buf = zlib.gunzipSync(fs.readFileSync(path.join(DIR, f)));
const n = buf.readUInt32LE(8), s = 1 / (1 << buf[13]);
let o = 16; const rd = () => { let v = buf[o] | (buf[o + 1] << 8) | (buf[o + 2] << 16); if (v & 0x800000) v |= 0xff000000; o += 3; return v * s; };
const nb = Math.round((yhi - ylo) / bin), h = new Uint32Array(nb); let used = 0;
const P = new Float32Array(n * 3);
for (let i = 0; i < n; i++) { P[3 * i] = rd(); P[3 * i + 1] = -rd(); P[3 * i + 2] = -rd(); }
const al = buf.subarray(o, o + n);
for (let i = 0; i < n; i++) { if (al[i] < 128) continue; if (Math.hypot(P[3 * i] - cx, P[3 * i + 2] - cz) > R) continue; used++; const b = Math.floor((P[3 * i + 1] - ylo) / bin); if (b >= 0 && b < nb) h[b]++; }
const max = Math.max(...h);
console.log(`${f}: ${used} opaque splats within ${R} of (${cx}, ${cz})`);
for (let b = 0; b < nb; b++) console.log((ylo + b * bin).toFixed(3).padStart(9), String(h[b]).padStart(7), "#".repeat(Math.round(60 * h[b] / max)));
