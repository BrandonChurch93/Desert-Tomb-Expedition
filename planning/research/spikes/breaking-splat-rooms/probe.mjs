// Quick look: node probe.mjs <name> '<json frame description>' [w h file]   -> dev/probe_<name>.jpg
import fs from "node:fs"; import sharp from "sharp"; import { openPage, ROOT } from "./lib.mjs";
const [name, json, w = "960", h = "540", file = "kitchen_500k"] = process.argv.slice(2);
const list = JSON.parse(json); const W = +w, H = +h;
const { srv, browser, page, logs, waited } = await openPage(W, H);
console.log("waited", waited, "init", JSON.stringify(await page.evaluate((o) => window.init(o), { url: `/splats/${file}.spz`, width: W, height: H })));
let i = 0;
for (const p of Array.isArray(list) ? list : [list]) {
  const r = await page.evaluate((p) => window.drawFrame(p), p);
  const buf = Buffer.from(await page.evaluate(() => window.canvasPng()), "base64");
  await sharp(buf).jpeg({ quality: 90 }).toFile(`${ROOT}/dev/probe_${name}${i ? "_" + i : ""}.jpg`); i++;
  console.log((r.totalMs / 1000).toFixed(2) + "s", JSON.stringify(r));
}
if (logs.length) console.log(logs.join("\n").slice(0, 3000));
await browser.close(); srv.close();
