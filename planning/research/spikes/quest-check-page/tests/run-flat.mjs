// Test a and c: flat run end to end in headless Chromium (SwiftShader), served from a path prefix.
// Usage: node tests/run-flat.mjs            (3 second stages, 480x270, splats answered from tests/.cache)
//        REAL_URLS=1 node tests/run-flat.mjs  (splats fetched from their public addresses)
//        STAGE_SECONDS=20 W=640 H=360 TAG=flat-long node tests/run-flat.mjs
//        BREAK=snow TAG=flat-broken node tests/run-flat.mjs   (one file made to fail)
import fs from "node:fs";
import path from "node:path";
import { startServer, launch, watchNetwork, watchConsole, shot, sleep, check, EVIDENCE } from "./lib.mjs";

const STAGE_SECONDS = process.env.STAGE_SECONDS || "3";
const W = +(process.env.W || 480), H = +(process.env.H || 270);
const TAG = process.env.TAG || "flat";
const BREAK = process.env.BREAK || "";
const SETTLE = process.env.SETTLE || "";
const SMALL = process.env.SMALL === "1";
const checks = [];
const { srv, requests, base } = await startServer(process.env.PREFIX || "/some/other/place/qc");
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
const external = await watchNetwork(ctx, base);
const page = await ctx.newPage();
const logs = watchConsole(page);
const t0 = Date.now();
const url = `${base}?stage_seconds=${STAGE_SECONDS}&autostart=flat${BREAK ? "&break=" + BREAK : ""}${SETTLE ? "&settle_seconds=" + SETTLE : ""}`;
console.log("open", url);
await page.goto(url);

let lastStage = -2, shots = [];
for (;;) {
  const st = await page.evaluate(() => ({ phase: window.questCheck?.phase, stage: window.questCheck?.stageIndex, frames: window.questCheck?.frames, runs: window.questCheck?.runs().length, assets: window.questCheck?.assets() }));
  if (st.phase === "idle" && st.runs > 0) break;
  if (st.phase === "loading" && lastStage === -2 && st.frames >= 2) {
    lastStage = -1;
    await shot(page, `${TAG}-loading.jpg`);
    console.log(`${((Date.now() - t0) / 1000).toFixed(0)}s loading`, JSON.stringify(st.assets));
  }
  if (st.phase === "stages" && st.stage !== lastStage) {
    lastStage = st.stage;
    const f0 = st.frames;
    // wait for the stage's own picture: two more frames, or the stage ending
    await page.waitForFunction((i) => window.questCheck.stageIndex !== i || !window.questCheck.settling, st.stage, { timeout: 1800000, polling: 200 }).catch(() => {});
    await page.waitForFunction(([i, f]) => window.questCheck.stageIndex !== i || window.questCheck.frames >= f + 1, [st.stage, await page.evaluate(() => window.questCheck.frames)], { timeout: 1800000, polling: 200 }).catch(() => {});
    const name = `${TAG}-shot-${shots.length + 1}.jpg`; // the panel in the picture says which stage it shows
    await shot(page, name);
    shots.push(name);
    console.log(`${((Date.now() - t0) / 1000).toFixed(0)}s stage S${st.stage + 1} shot`);
  }
  if (Date.now() - t0 > 40 * 60000) { console.log("timeout"); break; }
  await sleep(200);
}

const out = await page.evaluate(() => ({
  runs: window.questCheck.runs(),
  text: document.querySelector("#results textarea")?.value,
  code: document.querySelector("#results p.code")?.textContent,
  hash: location.hash,
  tableRows: document.querySelectorAll("#results table tbody tr").length,
  stageHidden: document.getElementById("stage").hidden,
  status: document.getElementById("runStatus").textContent,
  xrStatus: document.getElementById("xrStatus").textContent,
  vrDisabled: document.getElementById("enterVr").disabled,
}));
const run = out.runs[0];
await page.setViewportSize({ width: 1280, height: 900 });
await sleep(300);
await shot(page, `${TAG}-results.jpg`, { fullPage: true });

const bad = logs.filter((l) => !(BREAK && /missing|404|Failed to load resource|requestfailed/i.test(l)));
check(checks, "no console errors or warnings", bad.length === 0, bad.slice(0, 5).join(" | "));
check(checks, "run saved and complete", run && run.complete);
check(checks, "six stage rows", run && run.stages.length === 6 && out.tableRows === 6, `stages ${run?.stages.length}, table rows ${out.tableRows}`);
const ran = run.stages.filter((s) => !s.skipped), skipped = run.stages.filter((s) => s.skipped);
if (BREAK) check(checks, "broken file gives a skipped stage with a reason", skipped.length >= 1 && skipped.every((s) => s.reason), skipped.map((s) => `${s.id}: ${s.reason}`).join(" | "));
else check(checks, "every stage ran", ran.length === 6);
check(checks, "every stage that ran has at least one measured frame", ran.every((s) => s.frames >= 1), ran.map((s) => `${s.id}:${s.frames}`).join(" "));
check(checks, "text block present and short", out.text && out.text.includes("S1 kitchen 500k") && out.text.length < 2500, `${out.text?.length} characters, ${out.text?.split("\n").length} lines`);
check(checks, "canvas overlay hidden after the run", out.stageHidden);
check(checks, "WebXR missing is said plainly, Enter VR disabled", out.vrDisabled && /VR is not available in this view/.test(out.xrStatus), out.xrStatus);
check(checks, "short result code shown", /^FLAT A\S+ B\S+ C\S+ D\S+ E\S+ F\S+$/.test(out.code || ""), out.code);
const s2 = run.stages.find((s) => s.id === "S2"), s3 = run.stages.find((s) => s.id === "S3");
if (s2 && !s2.skipped && s3 && !s3.skipped) check(checks, SMALL ? "thinned files: S2 draws the level-of-detail set, S3 draws every splat in the file" : "S2 draws about 1,000,000 splats, S3 draws all 2,000,000", SMALL ? (s2.drawnMax > 120000 && s2.drawnMax < 200000 && s3.drawnMax === 200000) : (s2.drawnMax > 600000 && s2.drawnMax <= 1150000 && s3.drawnMax === 2000000), `S2 ${s2.drawnMin}-${s2.drawnMax}, S3 ${s3.drawnMin}-${s3.drawnMax}`);
const offPrefix = requests.filter((r) => r.status !== 200);
check(checks, "path prefix: every request to the server stayed under the prefix and answered 200", offPrefix.length === 0 && requests.length >= 8, `${requests.length} requests, ${offPrefix.length} not 200`);
const otherHosts = external.filter((e) => !/wlt-ai-cdn\.art|sparkjs\.dev\/assets\/splats/.test(e.url));
check(checks, "no off-site requests except the three splat files", otherHosts.length === 0, external.map((e) => `${e.url.split("/").pop()} (${e.served})`).join(", ") + (otherHosts.length ? " OTHER: " + otherHosts.map((e) => e.url).join(",") : ""));

// reload: saved results are shown again
check(checks, "results written into the page address", out.hash.startsWith("#r=") , `${out.hash.length} characters after the #`);
await page.goto("about:blank");
await page.goto(base + out.hash);
await page.waitForSelector("#results textarea", { timeout: 20000 }).catch(() => {});
const again = await page.evaluate(() => document.querySelector("#results textarea")?.value || "");
check(checks, "results shown again after reload", again === out.text);

const report = { tag: TAG, url, thinnedFiles: SMALL, code: out.code, viewport: [W, H], realUrls: process.env.REAL_URLS === "1", wallSeconds: Math.round((Date.now() - t0) / 1000), checks, consoleLogs: logs, serverRequests: requests, externalRequests: external, run, text: out.text, screenshots: [...shots, `${TAG}-results.jpg`] };
fs.writeFileSync(path.join(EVIDENCE, `${TAG}-report.json`), JSON.stringify(report, null, 2));
console.log("\n" + out.text + "\n");
await browser.close();
srv.close();
const failed = checks.filter((c) => !c.ok).length;
console.log(failed ? `${failed} CHECK(S) FAILED` : "ALL CHECKS PASSED", `in ${report.wallSeconds}s`);
process.exit(failed ? 1 : 0);
