// Probe: what does Spark report on screen for the real snow street file (stage S6 alone)?
import { startServer, launch, watchNetwork, sleep } from "./lib.mjs";
const { srv, base } = await startServer("/probe");
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: 160, height: 90 }, deviceScaleFactor: 1 });
await watchNetwork(ctx, base);
const page = await ctx.newPage();
await page.goto(`${base}?stages=S6&stage_seconds=3&autostart=flat&settle_seconds=100`);
const t0 = Date.now();
for (;;) {
  const st = await page.evaluate(() => { const q = window.questCheck; let d = null; try { d = JSON.stringify(q.displayed); } catch (e) { d = String(e); } return { phase: q.phase, stage: q.stageIndex, settling: q.settling, frames: q.frames, active: q.activeSplats, displayed: d, snow: q.assets().snow, runs: q.runs().length }; });
  console.log(Math.round((Date.now() - t0) / 1000) + "s", JSON.stringify(st).slice(0, 400));
  if ((st.phase === "idle" && st.runs) || Date.now() - t0 > 170000) break;
  await sleep(4000);
}
await browser.close(); srv.close();
