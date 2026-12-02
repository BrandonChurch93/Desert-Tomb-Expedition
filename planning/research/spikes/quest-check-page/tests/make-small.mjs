// Test helper only. Writes thinned copies of the three sample files into tests/.cache (every Nth splat kept, each
// kept splat enlarged to cover the gaps). Software rendering here costs seconds per frame per million splats, so the
// plumbing tests of the VR path use these thinned files. They never go into the site.
import fs from "node:fs";
import zlib from "node:zlib";
import path from "node:path";
const DIR = path.join(path.dirname(new URL(import.meta.url).pathname), ".cache");
const KEEP = +(process.env.KEEP || 10);
const GROW = Math.round(Math.log(Math.sqrt(KEEP)) * 16); // spz stores log(scale) as (value + 10) * 16
for (const [src, dst] of [["kitchen_500k.spz", "small_kitchen_500k.spz"], ["kitchen_2m.spz", "small_kitchen_2m.spz"], ["snow-street.spz", "small_snow-street.spz"]]) {
  const buf = zlib.gunzipSync(fs.readFileSync(path.join(DIR, src)));
  const version = buf.readUInt32LE(4), n = buf.readUInt32LE(8), shDegree = buf[12];
  const shDim = [0, 3, 8, 15][shDegree];
  const rotBytes = version >= 3 ? 4 : 3;
  const fields = [9, 1, 3, 3, rotBytes, shDim * 3]; // positions, alphas, colours, scales, rotations, spherical harmonics
  const total = 16 + n * fields.reduce((a, b) => a + b, 0);
  if (total !== buf.length) throw new Error(`${src}: unexpected layout (${total} vs ${buf.length})`);
  const m = Math.floor(n / KEEP);
  const out = Buffer.alloc(16 + m * fields.reduce((a, b) => a + b, 0));
  buf.copy(out, 0, 0, 16);
  out.writeUInt32LE(m, 8);
  let so = 16, o = 16;
  fields.forEach((w, fi) => {
    for (let i = 0; i < m; i++) {
      buf.copy(out, o, so + i * KEEP * w, so + i * KEEP * w + w);
      if (fi === 3) for (let k = 0; k < 3; k++) out[o + k] = Math.min(255, out[o + k] + GROW);
      o += w;
    }
    so += n * w;
  });
  fs.writeFileSync(path.join(DIR, dst), zlib.gzipSync(out));
  console.log(`${dst}: ${m} of ${n} splats, version ${version}, SH degree ${shDegree}`);
}
