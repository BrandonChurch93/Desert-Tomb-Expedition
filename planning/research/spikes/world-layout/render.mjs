// Renders the grey-box views headless, one page at a time. Run: node render.mjs [cam|plan|section ...]
import http from "node:http"; import fs from "node:fs"; import path from "node:path";
import { chromium } from "playwright";
const HERE = path.dirname(new URL(import.meta.url).pathname), ROOT = path.resolve(HERE, "../..");
const MIME = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json" };
const srv = http.createServer((req, res) => {
  const p = path.normalize(path.join(ROOT, decodeURIComponent(req.url.split("?")[0])));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end("not found"); return; }
  res.writeHead(200, { "Content-Type": MIME[path.extname(p)] || "application/octet-stream" }); fs.createReadStream(p).pipe(res);
});
await new Promise(r => srv.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${srv.address().port}/spikes/world-layout/page.html`;
const browser = await chromium.launch({ headless: true, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-webgl"] });
fs.mkdirSync(path.join(HERE, "renders"), { recursive: true });
async function shot(query, w, h, name) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 }); const page = await ctx.newPage();
  page.on("console", m => { if (m.type() === "error") console.log("[page error]", m.text()); }); page.on("pageerror", e => console.log("[page error]", e.message));
  await page.goto(base + "?" + query); await page.waitForFunction("window.ready === true", null, { timeout: 120000 });
  await page.screenshot({ path: path.join(HERE, "renders", name) }); await ctx.close(); console.log("wrote", name);
}
const want = process.argv.slice(2); const all = want.length === 0;
const PPM = 19.5, mL = 46, mT = 54, mB = 30;
const strips = [["A", 66, -28, -8, 30], ["B", -28, -114, -7, 12.5]];
if (all || want.includes("plan")) for (const [n, z0, z1, x0, x1] of strips) await shot(`mode=plan&z0=${z0}&z1=${z1}&x0=${x0}&x1=${x1}`, Math.round(mL + 10 + (z0 - z1) * PPM), Math.round(mT + mB + (x1 - x0) * PPM), `plan-${n}.png`);
if (all || want.includes("section")) for (const [n, z0, z1, y0, y1] of [["A", 66, -28, -5, 12], ["B", -28, -114, -16.5, 7]]) await shot(`mode=section&z0=${z0}&z1=${z1}&y0=${y0}&y1=${y1}`, Math.round(mL + 10 + (z0 - z1) * PPM), Math.round(mT + mB + (y1 - y0) * PPM), `section-${n}.png`);
for (const c of ["P01","P02","P03","P04","P05","P06","P07","P08","P09","P10","P11","P12","13a","13b","LOOK"]) if (all || want.includes("cam") || want.includes(c)) await shot(`mode=cam&pic=${c}`, 1280, 720, `cam-${c}.png`);
// third pass: bare tiles (no grid, no labels) for the 3840x2160 sheets; each tile at most 1920x1080
const BARE = { bplan: [30, ["A", 66, -28, -8, 32], ["B", -28, -114, -7, 12.5]], bsection: [39, ["A", 66, -28, -5, 12], ["B", -28, -114, -17, 7]], bmap: [21, ["A", 66, -114, -7, 32]], bmap2: [31, ["T", 66, -54.2, -6.5, 28], ["B", -53.2, -113.6, -5.6, 5.6]] };
for (const kind of Object.keys(BARE)) if ((all && !kind.startsWith("bmap")) || want.includes(kind)) { const [ppm, ...ss] = BARE[kind];
  for (const [n, z0, z1, v0, v1] of ss) { const nz = Math.ceil((z0 - z1) * ppm / 1900), nv = Math.ceil((v1 - v0) * ppm / 1080), dz = (z0 - z1) / nz, dv = (v1 - v0) / nv;
    for (let i = 0; i < nz; i++) for (let j = 0; j < nv; j++) { const za = z0 - i * dz, zb = za - dz, va = v0 + j * dv, vb = va + dv;
      await shot(kind !== "bsection" ? `mode=plan&bare=1${kind.startsWith("bmap") ? "&map=1" : ""}&z0=${za}&z1=${zb}&x0=${va}&x1=${vb}` : `mode=section&bare=1&z0=${za}&z1=${zb}&y0=${va}&y1=${vb}`, Math.round(dz * ppm), Math.round(dv * ppm), `${kind}-${n}-${i}-${j}.png`); } } }
await browser.close(); srv.close();
