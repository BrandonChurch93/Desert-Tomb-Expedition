// Prints the tables used in RESULTS.md from out/*.json:  node summarize.mjs
import fs from "node:fs";
const rd = (f) => fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null;
const f2 = (x) => x == null ? "n/a" : x.toFixed(2);
const row = (tag, r) => `| ${tag} | ${r.init.numSplats} | ${r.width}x${r.height} | ${r.timedFrames} | ${f2(r.medianSec)} | ${f2(r.worstSec)} | ${f2(r.bestSec)} | ${f2(r.medianSortSec)} | ${(r.pageLoadMs / 1000).toFixed(2)} | ${r.peakPssMb} | ${r.peakRssMb} | ${r.frames[r.frames.length - 1].activeSplats} |`;
const head = "| run | splats in file | size | timed frames | median s/frame | worst s/frame | best s/frame | median sort s | page load s | peak PSS MB | peak RSS MB | splats drawn (last frame) |\n|---|---|---|---|---|---|---|---|---|---|---|---|";
for (const f of ["speed", "variation"]) {
  const j = rd(`out/${f}.json`); if (!j) continue;
  console.log(`\n${f}\n${head}`);
  for (const [tag, r] of Object.entries(j.runs)) console.log(row(tag, r));
  if (f === "speed") for (const [tag, r] of Object.entries(j.runs)) console.log(`${tag}: toBlob PNG encode ${Math.round(r.pngOfLastFrame.encodeMs)} ms (${r.pngOfLastFrame.bytes} bytes), playwright screenshot ${r.playwrightScreenshotMs} ms, per-frame s: ${r.frames.map(x => (x.totalMs / 1000).toFixed(1)).join(" ")}; logs: ${r.pageLogs.length}`);
  if (f === "variation") { console.log(JSON.stringify(j.diff_default_vs_maxStdDev3), JSON.stringify(j.diff_default_vs_lod)); for (const [tag, r] of Object.entries(j.runs)) console.log(tag, "per-frame s:", r.frames.map(x => (x.totalMs / 1000).toFixed(1)).join(" "), "lodWait ms:", r.frames.map(x => Math.round(x.lodWaitMs || 0)).join(" "), "logs:", JSON.stringify(r.pageLogs).slice(0, 400)); }
}
const c = rd("out/correctness.json");
if (c) for (const [tag, r] of Object.entries(c.runs)) console.log("\ncorrectness", tag, JSON.stringify({ AB: r.diff_pageA_vs_pageB, again: r.diff_pageA_vs_sameAgain, boxVisiblePixels: r.boxVisiblePixels, boxSilhouettePixels: r.boxSilhouettePixels, frac: r.boxVisibleFraction, statsA: r.A.stats, statsB: r.B.stats, frameA: r.A.frame, loadA: r.A.pageLoadMs, loadB: r.B.pageLoadMs, gl: r.A.init.glInfo }));
