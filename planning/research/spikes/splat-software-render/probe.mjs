// Quick look: node probe.mjs <file> <w> <h> <camJSON> [boxJSON] [outName]
import fs from "node:fs";
import sharp from "sharp";
import { startServer, launch, openPage, ROOT } from "./lib.mjs";
const [file, w, h, camJ, boxJ, outName] = process.argv.slice(2);
const { srv, base } = await startServer();
const { browser } = await launch();
const { page, logs } = await openPage(browser, base, +w, +h);
const t0 = Date.now();
const info = await page.evaluate(o => window.init(o), { url: `/splats/${file}`, width: +w, height: +h, flipX: true, box: boxJ && boxJ !== "null" ? JSON.parse(boxJ) : null });
console.log("init", JSON.stringify(info), "wall ms", Date.now() - t0);
const cams = JSON.parse(camJ);
let i = 0;
for (const cam of cams) {
  if (cam.box) await page.evaluate(p => window.S.box.position.fromArray(p), cam.box);
  const r = await page.evaluate(c => window.drawFrame(c), cam);
  const st = await page.evaluate(() => window.frameStats());
  console.log("frame", JSON.stringify(r), JSON.stringify(st));
  const png = await page.evaluate(() => window.canvasPng());
  await sharp(Buffer.from(png.b64, "base64")).resize({ width: 1280 }).jpeg({ quality: 80 }).toFile(`${ROOT}/out/${outName || "probe"}_${i++}.jpg`);
}
console.log(logs.join("\n"));
await browser.close(); srv.close();
