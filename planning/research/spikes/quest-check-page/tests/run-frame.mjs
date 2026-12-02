// Sandboxed preview check: the site inside <iframe sandbox="allow-scripts"> (opaque origin, no WebXR, no clipboard,
// no storage, history calls refused). Uses the thinned files. Run twice by the script: once with a server that allows
// cross-origin script loading (needed for module scripts in an opaque-origin frame) and once without.
import fs from "node:fs";
import path from "node:path";
import { startServer, launch, watchNetwork, watchConsole, shot, sleep, check, EVIDENCE } from "./lib.mjs";
process.env.SMALL = "1";
const checks = [];
const report = { checks, cases: {} };
const browser = await launch();
for (const cors of [true, false]) {
  const { srv, base } = await startServer("/preview/frame", 0, cors ? { "Access-Control-Allow-Origin": "*" } : {});
  const ctx = await browser.newContext({ viewport: { width: 900, height: 700 }, deviceScaleFactor: 1 });
  await watchNetwork(ctx, base);
  const page = await ctx.newPage();
  const logs = watchConsole(page);
  await page.setContent(`<body style="margin:0;background:#333"><iframe sandbox="allow-scripts" style="width:900px;height:700px;border:0" src="${base}?stage_seconds=3&autostart=flat&settle_seconds=40&break=snow"></iframe>`);
  const frame = page.frames().find((f) => f !== page.mainFrame()) || (await page.waitForEvent("frameattached"));
  await frame.waitForLoadState("load");
  if (cors) {
    await frame.waitForFunction(() => window.questCheck && window.questCheck.phase === "idle" && window.questCheck.runs().length > 0, null, { timeout: 600000, polling: 500 });
    await frame.click("#results button");
    await sleep(300);
    const out = await frame.evaluate(() => ({
      origin: window.origin, xrStatus: document.getElementById("xrStatus").textContent, vrDisabled: document.getElementById("enterVr").disabled,
      run: window.questCheck.runs()[0], code: document.querySelector("#results p.code")?.textContent, text: document.querySelector("#results textarea")?.value,
      copyMsg: document.querySelector("#results .buttons .status")?.textContent, selected: (() => { const t = document.querySelector("#results textarea"); return t.selectionEnd - t.selectionStart; })(),
      hash: location.hash.length,
    }));
    await shot(page, "frame-sandboxed-results.jpg");
    check(checks, "sandboxed frame has an opaque origin", out.origin === "null", out.origin);
    check(checks, "sandboxed frame: plain message that VR is not available, Enter VR off", out.vrDisabled && /VR is not available in this view\. Open the page address directly in the Quest browser\./.test(out.xrStatus), out.xrStatus);
    check(checks, "sandboxed frame: flat run completes, stages S1 to S5 run", out.run && out.run.complete && out.run.stages.length === 6 && out.run.stages.slice(0, 5).every((s) => !s.skipped && s.frames >= 1), out.code);
    const s6 = out.run.stages[5];
    check(checks, "a file that fails to load (snow street, made to fail with ?break=snow) gives a skipped stage with the reason", s6.skipped && /did not load/.test(s6.reason) && /F--$/.test(out.code), `S6: ${s6.reason}`);
    check(checks, "sandboxed frame: copy either works or leaves the text selected", /Copied\./.test(out.copyMsg) || (out.selected === out.text.length && /long press/.test(out.copyMsg)), `${out.copyMsg} (selected ${out.selected} of ${out.text.length})`);
    const bad = logs.filter((l) => !/snow-street\.spz\.missing|Failed to load resource|404/.test(l));
    check(checks, "sandboxed frame: no console errors apart from the file made to fail", bad.length === 0, bad.slice(0, 4).join(" | "));
    report.cases.withCors = { ...out, logs };
  } else {
    await sleep(7500);
    const out = await frame.evaluate(() => ({ loaded: !!window.questCheck, xrStatus: document.getElementById("xrStatus").textContent }));
    await shot(page, "frame-sandboxed-no-cors.jpg");
    check(checks, "sandboxed frame on a server WITHOUT cross-origin headers: module code is blocked, the page says so plainly", !out.loaded && /did not load/.test(out.xrStatus), out.xrStatus);
    report.cases.withoutCors = { ...out, logs };
  }
  await ctx.close();
  srv.close();
}
fs.writeFileSync(path.join(EVIDENCE, "frame-report.json"), JSON.stringify(report, null, 2));
await browser.close();
const failed = checks.filter((c) => !c.ok).length;
console.log(failed ? `${failed} CHECK(S) FAILED` : "ALL CHECKS PASSED");
process.exit(failed ? 1 : 0);
