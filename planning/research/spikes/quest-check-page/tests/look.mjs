// Picture check: runs chosen stages on a flat canvas with longer stages and saves one picture per stage once the
// stage's own splat set is on screen. Usage: SMALL=1 STAGES=S4,S6 node tests/look.mjs
import { startServer, launch, watchNetwork, watchConsole, shot, sleep } from "./lib.mjs";
const STAGES = process.env.STAGES || "S4,S6";
const TAG = process.env.TAG || "look";
const { srv, base } = await startServer("/look");
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: +(process.env.W || 640), height: +(process.env.H || 360) }, deviceScaleFactor: 1 });
await watchNetwork(ctx, base);
const page = await ctx.newPage();
const logs = watchConsole(page);
await page.goto(`${base}?stages=${STAGES}&stage_seconds=${process.env.STAGE_SECONDS || 15}&autostart=flat&settle_seconds=120`);
let last = -1;
for (;;) {
  const st = await page.evaluate(() => ({ phase: window.questCheck.phase, stage: window.questCheck.stageIndex, settling: window.questCheck.settling, frames: window.questCheck.frames, runs: window.questCheck.runs().length }));
  if (st.phase === "idle" && st.runs) break;
  if (st.phase === "stages" && !st.settling && st.stage !== last) {
    last = st.stage;
    await shot(page, `${TAG}-S${st.stage + 1}.jpg`);
    console.log(`S${st.stage + 1} picture saved`);
  }
  await sleep(300);
}
console.log(await page.evaluate(() => document.querySelector("#results textarea").value), logs);
await browser.close(); srv.close();
