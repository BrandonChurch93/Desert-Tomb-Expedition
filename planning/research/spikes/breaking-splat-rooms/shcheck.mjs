// View-dependent colour check. Turns one box of splats by 90 degrees two ways and compares the pictures:
//   route A (dyno modifier in the room's SplatMesh) against route B (own SplatMesh, turned as a three.js object).
// Run on a file that stores spherical harmonics (snow-street.spz, degree 2). The 0 degree pair is the control.
//   node shcheck.mjs            -> out/ picture and out/shcheck.json
import fs from "node:fs"; import sharp from "sharp"; import { openPage, ROOT, qAxis } from "./lib.mjs";
const FILE = process.env.FILE || "snow-street", W = +(process.env.W || 960), H = +(process.env.H || 540), OUT = `${ROOT}/${process.env.OUT || "out"}`;
const cam = JSON.parse(process.env.CAM || '{"pos":[8,12,104],"look":[2,13,94],"fov":60}');
const box = JSON.parse(process.env.BOX || '[[-1,10,91],[5,16,97]]');
const pivot = box[0].map((v, i) => (v + box[1][i]) / 2);
const { srv, browser, page, logs } = await openPage(W, H);
const init = await page.evaluate((o) => window.init(o), { url: `/splats/${FILE}.spz`, width: W, height: H });
const grab = async (route, ang) => { const r = await page.evaluate((p) => window.drawFrame(p), { cam, route, group: { box, pieces: [{ q: qAxis([0, 1, 0], ang), pivot, t: [0, 0, 0] }] } }); const png = Buffer.from(await page.evaluate(() => window.canvasPng()), "base64"); return { r, png, raw: await sharp(png).removeAlpha().raw().toBuffer() }; };
const out = { file: FILE, numSh: init.numSh, numSplats: init.numSplats, cam, box, pairs: {} }; const tiles = [];
for (const [name, ang] of [["turn 0 degrees (control)", 0], ["turn 90 degrees", Math.PI / 2]]) {
  const a = await grab("A", ang), b = await grab("B", ang); let sum = 0, n = 0, big = 0; const diff = Buffer.alloc(a.raw.length);
  for (let i = 0; i < a.raw.length; i++) { const d = Math.abs(a.raw[i] - b.raw[i]); sum += d; if (d > 8) big++; diff[i] = Math.min(255, d * 8); }
  out.pairs[name] = { meanAbsDiff: +(sum / a.raw.length).toFixed(3), shareOfValuesOver8: +(big / a.raw.length).toFixed(4), secondsA: +(a.r.totalMs / 1000).toFixed(2), secondsB: +(b.r.totalMs / 1000).toFixed(2) };
  tiles.push(a.png, b.png, await sharp(diff, { raw: { width: W, height: H, channels: 3 } }).png().toBuffer());
  console.log(name, JSON.stringify(out.pairs[name]));
}
const name = `Desert Tomb Expedition - Breaking Room Test 1s View Dependent Colour Route A B Difference - ${W * 3}x${H * 2}.jpg`;
await sharp({ create: { width: W * 3, height: H * 2, channels: 3, background: "#000" } }).composite(tiles.map((b, i) => ({ input: b, left: (i % 3) * W, top: Math.floor(i / 3) * H }))).jpeg({ quality: 92 }).toFile(`${OUT}/${name}`);
out.picture = name; fs.writeFileSync(`${OUT}/shcheck.json`, JSON.stringify(out, null, 2)); console.log(name, logs.filter(l => !/404/.test(l)).join("\n").slice(0, 1500));
await browser.close(); srv.close();
