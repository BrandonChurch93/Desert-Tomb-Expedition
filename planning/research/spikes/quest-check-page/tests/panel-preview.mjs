// Draws the in-VR panel at full size from a made-up run, to check the layout. The numbers are a layout sample, NOT measurements.
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { startServer, launch, watchNetwork, watchConsole, EVIDENCE } from "./lib.mjs";
process.env.SMALL = "1";
const stage = (id, label, fps, extra = {}) => ({ id, label, skipped: false, fileSplats: 2000000, drawnMin: 2000000, drawnMax: 2000000, avgFps: fps, medianMs: 1000 / fps, p95Ms: 1100 / fps, p99Ms: 1900 / fps, longFrames: 12, frames: Math.round(fps * 10), foveation: 0, renderSize: [1680, 1760], readySeconds: 0.2, ...extra });
const run = {
  startedIso: "2000-01-01T00:00:00.000Z", startedLocal: "LAYOUT SAMPLE, not a measurement", mode: "vr", complete: true,
  options: { stageSeconds: 12, warmupSeconds: 2, fbScale: 1, maxStdDev: 2.236 },
  env: { userAgent: "LAYOUT SAMPLE (X11; Linux x86_64; Quest 3) OculusBrowser", three: "0.187.0 (r187)", spark: "2.4.0", gl: "sample" },
  xr: { frameRateBefore: 72, frameRateAfter: 90, targetFrameRateRequest: "ok", supportedFrameRates: [72, 80, 90, 120], eye: [1680, 1760], framebuffer: [3360, 1760], layerType: "XRProjectionLayer", defaultFoveation: 0, nativeScale: 1.2, eyes: 2 },
  targetFps: 90, targetFpsSource: "reported by the session", assets: {},
  stages: [stage("S1", "kitchen 500k", 88.8), stage("S2", "kitchen 2m at splat count 1m", 71.2), stage("S3", "kitchen 2m full", 44.9), stage("S4", "kitchen 2m full + lit meshes", 36.1), stage("S5", "kitchen 2m + meshes, foveation 1", 41.7, { foveation: 1 }), { id: "S6", label: "snow street", skipped: true, reason: "file did not load (sample)" }],
  errors: [],
};
const { srv, base } = await startServer("/panel");
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: 1100, height: 900 } });
await watchNetwork(ctx, base);
const page = await ctx.newPage();
const logs = watchConsole(page);
await page.goto(`${base}#r=${Buffer.from(JSON.stringify([run])).toString("base64url")}`);
await page.waitForFunction(() => window.questCheck && window.questCheck.runs().length === 1);
for (const kind of ["stage", "results", "free"]) {
  const url = await page.evaluate((k) => window.questCheck.panelPreview(k), kind);
  await sharp(Buffer.from(url.split(",")[1], "base64")).flatten({ background: "#404850" }).jpeg({ quality: 92 }).toFile(path.join(EVIDENCE, `panel-layout-sample-${kind}.jpg`));
}
await page.screenshot({ path: path.join(EVIDENCE, "flat-page-layout-sample-restored-from-address.jpg"), type: "jpeg", quality: 92, fullPage: true });
console.log("restored code:", await page.evaluate(() => document.querySelector("#results p.code").textContent), "console:", logs);
await browser.close(); srv.close();
