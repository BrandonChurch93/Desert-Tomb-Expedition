// Runner. Usage:
//   node run.mjs correctness            -> out/correctness.json + pictures
//   node run.mjs speed [fileKey ...]    -> out/speed.json   (default: all files, 1920x1080 and 3840x2160)
//   node run.mjs variation              -> out/variation.json (kitchen_2m at 3840x2160: default, maxStdDev=3, lod:true)
import fs from "node:fs";
import os from "node:os";
import sharp from "sharp";
import { startServer, launch, openPage, memWatcher, median, ROOT, GL_FLAGS } from "./lib.mjs";

const FILES = {
  kitchen_500k: { file: "kitchen_500k.spz", url: "https://wlt-ai-cdn.art/example_exports/rustic_kitchen_with_natural_light/rustic_kitchen_with_natural_light_500k.spz" },
  kitchen_2m: { file: "kitchen_2m.spz", url: "https://wlt-ai-cdn.art/example_exports/rustic_kitchen_with_natural_light/rustic_kitchen_with_natural_light_2m.spz" },
  lane_2m: { file: "lane_2m.spz", url: "https://wlt-ai-cdn.art/example_exports/narrow_european_cobblestone_lane/narrow_european_cobblestone_lane_2m.spz" },
  snow_street: { file: "snow-street.spz", url: "https://sparkjs.dev/assets/splats/snow-street.spz" },
};
const BOX = { pos: [1.0, -0.6, -3.0], size: 0.6 };
const CAM0 = { pos: [0, 0, 0], look: [0, 0, -1] };
// Camera path: 3 cm forward and 1.5 cm sideways per frame, plus a slow turn. Every frame is a new view, so a new sort.
const pathCam = (i) => {
  const x = 0.015 * i, z = -0.03 * i, yaw = 0.004 * i;
  return { pos: [x, 0, z], look: [x + Math.sin(yaw), 0, z - Math.cos(yaw)] };
};
const NFRAMES = +(process.env.FRAMES || 12);   // 2 warm-up + the rest timed
const RES = (process.env.RES || "1080,4k").split(",").map(r => r === "4k" ? [3840, 2160] : [1920, 1080]);
const OUT = `${ROOT}/out`;
fs.mkdirSync(OUT, { recursive: true });
const savePng = async (page, name) => {
  const png = await page.evaluate(() => window.canvasPng());
  const buf = Buffer.from(png.b64, "base64");
  fs.writeFileSync(`${OUT}/${name}.png`, buf);
  await sharp(buf).resize({ width: 1600 }).jpeg({ quality: 85 }).toFile(`${OUT}/${name}.jpg`);
  return { encodeMs: png.encodeMs, bytes: png.bytes };
};
// pixel-by-pixel comparison of two PNG files
const diffPng = async (a, b, thresh = 0) => {
  const A = await sharp(`${OUT}/${a}.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const B = await sharp(`${OUT}/${b}.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  if (A.info.width !== B.info.width || A.info.height !== B.info.height) return { error: "size mismatch" };
  let differing = 0, maxDiff = 0, sumDiff = 0;
  for (let i = 0; i < A.data.length; i += 4) {
    const d = Math.max(Math.abs(A.data[i] - B.data[i]), Math.abs(A.data[i + 1] - B.data[i + 1]), Math.abs(A.data[i + 2] - B.data[i + 2]), Math.abs(A.data[i + 3] - B.data[i + 3]));
    if (d > thresh) { differing++; sumDiff += d; if (d > maxDiff) maxDiff = d; }
  }
  return { pixels: A.info.width * A.info.height, differingPixels: differing, maxChannelDiff: maxDiff, meanDiffOfDiffering: differing ? sumDiff / differing : 0,
           bytesIdentical: Buffer.compare(fs.readFileSync(`${OUT}/${a}.png`), fs.readFileSync(`${OUT}/${b}.png`)) === 0 };
};

async function session(fileKey, width, height, extra, fn) {
  const { srv, base } = await startServer();
  const { browser, marker } = await launch();
  const mem = memWatcher(marker);
  const tNav = Date.now();
  const { page, logs } = await openPage(browser, base, width, height);
  const init = await page.evaluate((o) => window.init(o), { url: `/splats/${FILES[fileKey].file}`, width, height, flipX: true, box: BOX, ...extra });
  const pageLoadMs = Date.now() - tNav;
  let result;
  try { result = await fn(page, init); } finally {
    const peak = mem.stop();
    await browser.close(); srv.close();
    result = { ...(result || {}), fileKey, width, height, extra, init, pageLoadMs, ...peak, pageLogs: logs.filter(l => !/404/.test(l)) };
  }
  return result;
}

async function timedPath(page, drawFn = "drawFrame") {
  const frames = [];
  for (let i = 0; i < NFRAMES; i++) {
    const t0 = Date.now();
    const r = await page.evaluate(([fn, c]) => window[fn](c), [drawFn, pathCam(i)]);
    r.wallMs = Date.now() - t0;    // as seen from Node, includes the Playwright round trip
    frames.push(r);
    process.stdout.write(`  frame ${i}: ${(r.totalMs / 1000).toFixed(2)} s (sort ${r.sortMs.toFixed(0)} ms, draw+readback ${(r.renderCallMs + r.readbackMs).toFixed(0)} ms, active ${r.activeSplats})\n`);
  }
  const timed = frames.slice(2).map(f => f.totalMs / 1000);
  const stats = await page.evaluate(() => window.frameStats());
  return { nFrames: NFRAMES, timedFrames: timed.length, frames, medianSec: median(timed), worstSec: Math.max(...timed), bestSec: Math.min(...timed),
           medianSortSec: median(frames.slice(2).map(f => f.sortMs / 1000)), lastFrameStats: stats };
}

const mode = process.argv[2] || "speed";
const machine = { cpus: os.cpus().length, cpuModel: os.cpus()[0].model, totalMemMb: Math.round(os.totalmem() / 1048576), flags: GL_FLAGS, date: new Date().toISOString() };

if (mode === "correctness") {
  const res = { machine, runs: {} };
  for (const [w, h] of RES) { const fileKey = "kitchen_2m";
    const tag = `${fileKey}_${w}x${h}`;
    console.log("correctness", tag);
    const one = async (name, full) => session(fileKey, w, h, {}, async (page) => {
      const o = {};
      o.frame = await page.evaluate((c) => window.drawFrame(c), CAM0);
      o.stats = await page.evaluate(() => window.frameStats());
      o.png = await savePng(page, `${tag}_${name}`);
      if (full) {
        // same page, second awaited update after a 2 s pause: does the picture change (late sort)?
        await page.waitForTimeout(2000);
        o.frameAgain = await page.evaluate((c) => window.drawFrame(c), CAM0);
        o.statsAgain = await page.evaluate(() => window.frameStats());
        await savePng(page, `${tag}_${name}_again`);
        // box hidden -> which pixels does the box change
        await page.evaluate(() => window.setBoxVisible(false));
        await page.evaluate((c) => window.drawFrame(c), CAM0);
        await savePng(page, `${tag}_nobox`);
        // box alone on black -> full silhouette of the box
        await page.evaluate(() => { window.setBoxVisible(true); window.S.splats.visible = false; });
        await page.evaluate((c) => window.drawFrame(c), CAM0);
        o.boxOnlyStats = await page.evaluate(() => window.frameStats());
        await savePng(page, `${tag}_boxonly`);
      }
      return o;
    });
    const A = await one("pageA", true);
    const B = await one("pageB", false);
    const r = { A, B };
    r.diff_pageA_vs_pageB = await diffPng(`${tag}_pageA`, `${tag}_pageB`);
    r.diff_pageA_vs_sameAgain = await diffPng(`${tag}_pageA`, `${tag}_pageA_again`);
    const boxDiff = await diffPng(`${tag}_pageA`, `${tag}_nobox`, 8);
    r.boxVisiblePixels = boxDiff.differingPixels;
    r.boxSilhouettePixels = Math.round(A.boxOnlyStats.nonBlackFraction * w * h);
    r.boxVisibleFraction = r.boxVisiblePixels / r.boxSilhouettePixels;
    console.log(JSON.stringify({ AB: r.diff_pageA_vs_pageB, again: r.diff_pageA_vs_sameAgain, boxVisible: r.boxVisiblePixels, boxSil: r.boxSilhouettePixels, hashA: A.stats.fnv1a, hashB: B.stats.fnv1a }));
    // keep only the reduced JPEGs (PNG files are git-ignored)
    res.runs[tag] = r;
    fs.writeFileSync(`${OUT}/correctness.json`, JSON.stringify(res, null, 2));
  }
} else if (mode === "speed") {
  const keys = process.argv.slice(3).length ? process.argv.slice(3) : Object.keys(FILES);
  const outFile = `${OUT}/speed.json`;
  const res = fs.existsSync(outFile) ? JSON.parse(fs.readFileSync(outFile, "utf8")) : { machine, runs: {} };
  for (const fileKey of keys) for (const [w, h] of RES) {
    const tag = `${fileKey}_${w}x${h}`;
    console.log("speed", tag);
    res.runs[tag] = await session(fileKey, w, h, {}, async (page) => {
      const r = await timedPath(page);
      r.pngOfLastFrame = await savePng(page, `speed_${tag}_last`);
      const t0 = Date.now(); await page.screenshot({ path: `${OUT}/speed_${tag}_playwright.png` }); r.playwrightScreenshotMs = Date.now() - t0;
      return r;
    });
    const r = res.runs[tag];
    console.log(`  => median ${r.medianSec.toFixed(2)} s, worst ${r.worstSec.toFixed(2)} s, load ${r.pageLoadMs} ms, peak PSS ${r.peakPssMb} MB, RSS ${r.peakRssMb} MB, splats ${r.init.numSplats}`);
    fs.writeFileSync(outFile, JSON.stringify(res, null, 2));
  }
} else if (mode === "variation") {
  const vf = `${OUT}/variation.json`;
  const res = fs.existsSync(vf) ? JSON.parse(fs.readFileSync(vf, "utf8")) : { machine, runs: {} };
  const all = { default: {}, maxStdDev3: { maxStdDev: 3 }, lod: { lod: true } };
  const pick = process.argv.slice(3).length ? process.argv.slice(3) : Object.keys(all);
  const variants = Object.fromEntries(pick.map(k => [k, all[k]]));
  for (const [name, extra] of Object.entries(variants)) {
    console.log("variation", name);
    res.runs[name] = await session("kitchen_2m", 3840, 2160, extra, async (page) => {
      const r = await timedPath(page, name === "lod" ? "drawFrameLod" : "drawFrame");
      await savePng(page, `variation_${name}_last`);
      return r;
    });
    const r = res.runs[name];
    console.log(`  => median ${r.medianSec.toFixed(2)} s, worst ${r.worstSec.toFixed(2)} s, load ${r.pageLoadMs} ms, hasLod ${r.init.hasLod}`);
    fs.writeFileSync(`${OUT}/variation.json`, JSON.stringify(res, null, 2));
  }
  for (const n of ["maxStdDev3", "lod"]) { try { res[`diff_default_vs_${n}`] = await diffPng("variation_default_last", `variation_${n}_last`); } catch (e) { res[`diff_default_vs_${n}`] = { error: String(e) }; } }
  try { res.diff_maxStdDev3_vs_lod = await diffPng("variation_maxStdDev3_last", "variation_lod_last", 8); } catch (e) { res.diff_maxStdDev3_vs_lod = { error: String(e) }; }
  fs.writeFileSync(`${OUT}/variation.json`, JSON.stringify(res, null, 2));
  console.log(JSON.stringify({ d1: res.diff_default_vs_maxStdDev3, d2: res.diff_default_vs_lod }));
}
