// How strong is the view-dependent colour in a splat file?  node shstrength.mjs
// Draws the same view twice, with spherical harmonics on (as stored) and off (maxSh = 0), and reports the difference. Writes out/shstrength.json and a three-panel picture.
import fs from "node:fs"; import sharp from "sharp"; import { ROOT, openPage } from "./lib.mjs";
const FILE = process.env.FILE || "snow-street", W = +(process.env.W || 960), H = +(process.env.H || 540), OUT = `${ROOT}/${process.env.OUT || "out"}`;
const cam = JSON.parse(process.env.CAM || '{"pos":[8,12,104],"look":[2,13,94],"fov":60}');
const { srv, browser, page } = await openPage(W, H);
const init = await page.evaluate((o) => window.init(o), { url: `/splats/${FILE}.spz`, width: W, height: H });
const grab = async () => { await page.evaluate((p) => window.drawFrame(p), { cam, noModifier: true }); const png = Buffer.from(await page.evaluate(() => window.canvasPng()), "base64"); return { png, raw: await sharp(png).removeAlpha().raw().toBuffer() }; };
if (process.env.DROP) await page.evaluate(() => { window.__dropSh = true; });   // DROP=1: also remove the stored spherical harmonics data, a second way of switching it off
const on = await grab();
const set = await page.evaluate(() => { const m = window.S.splats; m.maxSh = 0; m.packedSplats.setMaxSh?.(0); if (window.__dropSh) { delete m.packedSplats.extra.sh1; delete m.packedSplats.extra.sh2; delete m.packedSplats.extra.sh3; } if (m.updateGenerator) m.updateGenerator(); if (m.updateVersion) m.updateVersion(); /* force Spark to regenerate the splats, otherwise the cached result is reused */ return { maxSh: m.maxSh, numSh: m.packedSplats.getNumSh() }; });
const off = await grab();
let sum = 0, big = 0, mx = 0; const diff = Buffer.alloc(on.raw.length);
for (let i = 0; i < on.raw.length; i++) { const d = Math.abs(on.raw[i] - off.raw[i]); sum += d; if (d > 8) big++; if (d > mx) mx = d; diff[i] = Math.min(255, d * 8); }
const out = { drop: !!process.env.DROP, file: FILE, numSh: init.numSh, set, width: W, height: H, meanAbsDiff: +(sum / on.raw.length).toFixed(3), shareOfValuesOver8: +(big / on.raw.length).toFixed(4), largest: mx, when: new Date().toLocaleString("en-GB", { timeZone: "America/Boise" }) + " MT" };
const name = `Desert Tomb Expedition - Breaking Room Test 1t View Dependent Colour On Off Difference - ${W * 3}x${H}.jpg`; out.picture = name;
await sharp({ create: { width: W * 3, height: H, channels: 3, background: "#000" } }).composite([on.png, off.png, await sharp(diff, { raw: { width: W, height: H, channels: 3 } }).png().toBuffer()].map((b, i) => ({ input: b, left: i * W, top: 0 }))).jpeg({ quality: 92 }).toFile(`${OUT}/${name}`);
fs.writeFileSync(`${OUT}/shstrength.json`, JSON.stringify(out, null, 2)); console.log(JSON.stringify(out));
await browser.close(); srv.close();
