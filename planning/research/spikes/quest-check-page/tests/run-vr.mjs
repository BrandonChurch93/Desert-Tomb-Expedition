// Test b: the VR code path with Meta's Immersive Web Emulation Runtime (iwer) emulating a Quest 3 in headless Chromium.
// Usage: node tests/run-vr.mjs      (3 second stages, 640x320 window = two 320x320 eyes, splats from tests/.cache)
//        HALF=1 TAG=vr-half node tests/run-vr.mjs   (uses the "Enter VR at half resolution" button)
import fs from "node:fs";
import path from "node:path";
import { startServer, launch, watchNetwork, watchConsole, shot, sleep, check, EVIDENCE, HERE } from "./lib.mjs";

const STAGE_SECONDS = process.env.STAGE_SECONDS || "3";
const W = +(process.env.W || 640), H = +(process.env.H || 320);
const TAG = process.env.TAG || "vr";
const BUTTON = process.env.HALF === "1" ? "#enterVrHalf" : "#enterVr";
const checks = [];
const { srv, requests, base } = await startServer(process.env.PREFIX || "/headset/test/qc");
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
const external = await watchNetwork(ctx, base);
const page = await ctx.newPage();
const logs = watchConsole(page);
await page.addInitScript({ path: path.join(HERE, "..", "node_modules", "iwer", "build", "iwer.min.js") });
await page.addInitScript(() => {
  const device = new IWER.XRDevice(IWER.metaQuest3, { stereoEnabled: true });
  device.installRuntime({ forceInstall: true }); // headless Chromium has a native navigator.xr with no headset
  window.xrDevice = device;
});
const t0 = Date.now();
const secs = () => `${((Date.now() - t0) / 1000).toFixed(0)}s`;
const SMALL = process.env.SMALL === "1";
const FULL = SMALL ? 200000 : 2000000;
const ONLY = process.env.STAGES || ""; // for example STAGES=S1,S5 QUICK=1 for a short run
const QUICK = process.env.QUICK === "1";
const url = `${base}?stage_seconds=${STAGE_SECONDS}${ONLY ? "&stages=" + ONLY : ""}${process.env.SETTLE ? "&settle_seconds=" + process.env.SETTLE : ""}`;
console.log("open", url);
await page.goto(url);
const q = (fn, arg) => page.evaluate(fn, arg);
const frames = () => q(() => window.questCheck.frames);
const waitFrames = async (n) => {
  const f = await frames();
  await page.waitForFunction((target) => window.questCheck.frames >= target || window.questCheck.phase === "idle", f + n, { timeout: 900000, polling: 200 });
};

await page.waitForFunction(() => Object.values(window.questCheck.assets()).every((a) => a.state === "ready" || a.state === "failed") && !document.querySelector("#enterVr").disabled, null, { timeout: 300000 });
const before = await q(() => ({ xrStatus: document.getElementById("xrStatus").textContent, ua: navigator.userAgent, iwer: window.xrDevice.version, assets: window.questCheck.assets() }));
console.log(secs(), "files ready, WebXR status:", before.xrStatus);
await shot(page, `${TAG}-0-flat-page-before.jpg`, { fullPage: true });
await page.click(BUTTON);

let lastStage = -2;
const shots = [];
for (;;) {
  const st = await q(() => ({ phase: window.questCheck.phase, stage: window.questCheck.stageIndex, frames: window.questCheck.frames }));
  if (st.phase === "free") break;
  if (st.phase === "idle" && Date.now() - t0 > 5000 && (await q(() => window.questCheck.runs().length)) > 0) break;
  if (st.phase === "stages" && st.stage !== lastStage) {
    lastStage = st.stage;
    await page.waitForFunction((i) => window.questCheck.stageIndex !== i || !window.questCheck.settling, st.stage, { timeout: 1800000, polling: 200 }).catch(() => {});
    await page.waitForFunction(([i, f]) => window.questCheck.stageIndex !== i || window.questCheck.frames >= f + 1, [st.stage, await page.evaluate(() => window.questCheck.frames)], { timeout: 1800000, polling: 200 }).catch(() => {});
    const name = `${TAG}-shot-${shots.length + 1}-both-eyes.jpg`; // the panel in the picture says which stage it shows
    await shot(page, name);
    shots.push(name);
    console.log(secs(), `stage S${st.stage + 1} shot`);
  }
  if (Date.now() - t0 > 45 * 60000) { console.log("timeout"); break; }
  await sleep(200);
}
const phaseAfterStages = await q(() => window.questCheck.phase);
check(checks, "session started, stages ran, free look reached", phaseAfterStages === "free", `phase ${phaseAfterStages}`);

if (phaseAfterStages === "free" && QUICK) {
  await waitFrames(2);
  await q(() => { window.xrDevice.controllers.left.updateButtonValue("trigger", 1); window.xrDevice.controllers.right.updateButtonValue("trigger", 1); });
  await page.waitForFunction(() => window.questCheck.phase === "idle", null, { timeout: 900000, polling: 200 }).catch(() => {});
} else if (phaseAfterStages === "free") {
  const state = () => q(() => ({ cap: window.questCheck.freeCap, drawn: window.questCheck.activeSplats, rig: window.questCheck.rig, panel: window.questCheck.panelVisible, presenting: !!navigator.xr && window.questCheck.phase }));
  const press = async (hand, id) => {
    await q(([h, b]) => window.xrDevice.controllers[h].updateButtonValue(b, 1), [hand, id]);
    await waitFrames(2);
    await q(([h, b]) => window.xrDevice.controllers[h].updateButtonValue(b, 0), [hand, id]);
    await waitFrames(2);
  };
  await waitFrames(3);
  await shot(page, `${TAG}-free-look-results-panel-both-eyes.jpg`);
  shots.push(`${TAG}-free-look-results-panel-both-eyes.jpg`);
  const s0 = await state();
  console.log(secs(), "free look", JSON.stringify(s0));
  check(checks, "free look starts at the full splat count", s0.cap === "full" && s0.drawn === FULL, `cap ${s0.cap}, drawing ${s0.drawn}`);

  await press("right", "a-button");
  await waitFrames(2);
  const s1 = await state();
  check(checks, "button A changes the cap to 500k and fewer splats are drawn", s1.cap === "500k" && s1.drawn < (SMALL ? 200000 : 700000), `cap ${s1.cap}, drawing ${s1.drawn}`);
  await shot(page, `${TAG}-free-look-cap-500k-both-eyes.jpg`);

  await press("right", "b-button");
  const s2 = await state();
  check(checks, "button B hides the panel", s2.panel === false);
  await shot(page, `${TAG}-free-look-panel-hidden-both-eyes.jpg`);
  await press("right", "b-button");
  const s3 = await state();
  check(checks, "button B shows the panel again", s3.panel === true);

  await q(() => window.xrDevice.controllers.left.updateAxes("thumbstick", 0, -1)); // stick forward
  await waitFrames(3);
  await q(() => window.xrDevice.controllers.left.updateAxes("thumbstick", 0, 0));
  await waitFrames(1);
  const s4 = await state();
  check(checks, "left stick forward walks forward (towards -z)", s4.rig.z < s3.rig.z - 0.05 && Math.abs(s4.rig.x - s3.rig.x) < 0.05 && s4.rig.y === 0, `z ${s3.rig.z.toFixed(2)} -> ${s4.rig.z.toFixed(2)}`);

  await q(() => window.xrDevice.controllers.right.updateAxes("thumbstick", 1, 0)); // stick right
  await waitFrames(3);
  await q(() => window.xrDevice.controllers.right.updateAxes("thumbstick", 0, 0));
  await waitFrames(2);
  const s5 = await state();
  const turned = ((s5.rig.yaw - s4.rig.yaw) * 180) / Math.PI;
  check(checks, "right stick held right gives exactly one 30 degree turn to the right", Math.abs(turned + 30) < 0.01, `turned ${turned.toFixed(2)} degrees`);
  await shot(page, `${TAG}-free-look-after-walk-and-turn-both-eyes.jpg`);

  // both triggers held: leave VR
  await q(() => { window.xrDevice.controllers.left.updateButtonValue("trigger", 1); window.xrDevice.controllers.right.updateButtonValue("trigger", 1); });
  await page.waitForFunction(() => window.questCheck.phase === "idle", null, { timeout: 900000, polling: 200 }).catch(() => {});
  console.log(secs(), "session ended");
}

const out = await q(() => ({
  phase: window.questCheck.phase,
  runs: window.questCheck.runs(),
  text: document.querySelector("#results textarea")?.value,
  code: document.querySelector("#results p.code")?.textContent,
  tableRows: document.querySelectorAll("#results table tbody tr").length,
  status: document.getElementById("runStatus").textContent,
  canvasVisible: !!document.querySelector("canvas") && document.querySelector("canvas").offsetParent !== null,
}));
const run = out.runs[0];
await page.setViewportSize({ width: 1280, height: 900 });
await sleep(500);
await shot(page, `${TAG}-results-flat-page-after.jpg`, { fullPage: true });

check(checks, "session ended and the flat page is back", out.phase === "idle", out.status);
check(checks, "short result code shown", /^(Q3|VR) [NH] A\S+ B\S+ C\S+ D\S+ E\S+ F\S+$/.test(out.code || ""), out.code);
check(checks, "no console errors or warnings", logs.length === 0, logs.slice(0, 5).join(" | "));
check(checks, "VR run saved and complete, six stages, results table and text on the flat page", run && run.mode === "vr" && run.complete && run.stages.length === 6 && out.tableRows === 6 && /\| VR \|/.test(out.text || ""));
if (run) {
  const x = run.xr, ran = run.stages.filter((s) => !s.skipped);
  check(checks, "every selected stage ran with at least one measured frame", ran.length === (ONLY ? ONLY.split(",").length : 6) && ran.every((s) => s.frames >= 1), ran.map((s) => `${s.id}:${s.frames}`).join(" "));
  check(checks, "frame rate request recorded", x.targetFrameRateRequest === "ok" && Array.isArray(x.supportedFrameRates), `before ${x.frameRateBefore}, after ${x.frameRateAfter}, supported ${x.supportedFrameRates}, request ${x.targetFrameRateRequest}`);
  check(checks, "two eyes and per-eye size recorded", x.eyes === 2 && Array.isArray(x.eye), `eye ${x.eye}, framebuffer ${x.framebuffer}, ${x.layerType}`);
  const fov = Object.fromEntries(run.stages.map((s) => [s.id, s.foveation]));
  const other = x.defaultFoveation >= 0.99 ? 0 : 1;
  check(checks, `stages other than S5 at the default foveation (${x.defaultFoveation}), S5 at the other extreme (${other})`, fov.S5 === other && ["S1", "S2", "S3", "S4", "S6"].every((k) => fov[k] === undefined || fov[k] === x.defaultFoveation) && run.stages[4].label.endsWith(`foveation ${other}`), `default ${x.defaultFoveation}, stages ${JSON.stringify(fov)}`);
  const s2 = run.stages[1], s3 = run.stages[2];
  if (!s2.skipped && !s3.skipped) check(checks, SMALL ? "thinned files: S2 draws the level-of-detail set, S3 draws every splat in the file" : "S2 draws about 1,000,000 splats, S3 draws all 2,000,000", SMALL ? (s2.drawnMax > 120000 && s2.drawnMax < 200000 && s3.drawnMax === 200000) : (s2.drawnMax > 600000 && s2.drawnMax <= 1150000 && s3.drawnMax === 2000000), `S2 ${s2.drawnMin}-${s2.drawnMax}, S3 ${s3.drawnMin}-${s3.drawnMax}`);
}
const report = { tag: TAG, url, thinnedFiles: SMALL, code: out.code, button: BUTTON, viewport: [W, H], iwerVersion: before.iwer, emulatedUserAgent: before.ua, wallSeconds: Math.round((Date.now() - t0) / 1000), checks, consoleLogs: logs, externalRequests: external, notOk: requests.filter((r) => r.status !== 200), run, text: out.text, screenshots: shots };
fs.writeFileSync(path.join(EVIDENCE, `${TAG}-report.json`), JSON.stringify(report, null, 2));
console.log("\n" + out.text + "\n");
await browser.close();
srv.close();
const failed = checks.filter((c) => !c.ok).length;
console.log(failed ? `${failed} CHECK(S) FAILED` : "ALL CHECKS PASSED", `in ${report.wallSeconds}s`);
process.exit(failed ? 1 : 0);
