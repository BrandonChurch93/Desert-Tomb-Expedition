// Renders the stills for this test, one browser at a time, and compares them.
// node shoot.mjs [flat|ref|xrmono|xrstereo|flateye|xrfull ...]   (default: the first four)
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { execSync } from "node:child_process";
import { createRequire } from "node:module";
import sharp from "sharp";
import { chromium } from "playwright-core";

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const REF = path.resolve(ROOT, "../splat-software-render");      // read only: plain three 0.187 + Spark harness and the sample splats
const OUT = path.join(ROOT, "out");
const W = 960, H = 540;
const BOX = { pos: [1.0, -0.6, -3.0], size: 0.6 };
const CAM = { pos: [0, 0, 0], look: [0, 0, -1] };
const SPLAT = "/splats/kitchen_500k.spz";
const FLAGS = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-webgl", "--force-device-scale-factor=1", "--force-color-profile=srgb"];
const MIME = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm", ".json": "application/json", ".spz": "application/octet-stream" };
const require = createRequire(import.meta.url);
const NAME = (short) => `Desert and Swamp - Spark On IWSDK Test ${short} - ${W}x${H}.jpg`;

function startServer() {
  const srv = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    let file;
    if (p.startsWith("/splats/") || p.startsWith("/node_modules/") || p === "/page.html") file = path.join(REF, p);
    else file = path.join(ROOT, "dist", p === "/" ? "index.html" : p);
    fs.stat(file, (err, st) => {
      if (err || !st.isFile()) { res.writeHead(404); return res.end("not found"); }
      res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream", "Content-Length": st.size });
      fs.createReadStream(file).pipe(res);
    });
  });
  return new Promise((r) => srv.listen(0, "127.0.0.1", () => r({ srv, base: `http://127.0.0.1:${srv.address().port}` })));
}

// Other agents render on this machine: wait up to 60 s for any other browser's GPU process to go away.
async function waitForQuiet() {
  const t0 = Date.now();
  for (;;) {
    let busy = "";
    try { busy = execSync('pgrep -f "chrome.*--type=gpu-process" || true').toString().trim(); } catch {}
    if (!busy) return { waitedMs: Date.now() - t0, busy: false };
    if (Date.now() - t0 > 60000) return { waitedMs: Date.now() - t0, busy: true };
    await new Promise((r) => setTimeout(r, 2000));
  }
}

async function withPage(initScript, fn) {
  const quiet = await waitForQuiet();
  const browser = await chromium.launch({ headless: true, args: FLAGS });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const logs = [];
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") logs.push(`${m.type()}: ${m.text().slice(0, 400)}`); });
  page.on("pageerror", (e) => logs.push(`pageerror: ${String(e).slice(0, 600)}`));
  if (initScript) await page.addInitScript({ content: initScript });
  try { return { ...(await fn(page)), logs, quiet }; } finally { await browser.close(); }
}

const save = async (dataUrlOrB64, short) => {
  const b = Buffer.from(dataUrlOrB64.includes(",") ? dataUrlOrB64.slice(dataUrlOrB64.indexOf(",") + 1) : dataUrlOrB64, "base64");
  fs.writeFileSync(path.join(OUT, `${short}.png`), b);
  const meta = await sharp(b).metadata();
  await sharp(b).flatten({ background: "#000" }).jpeg({ quality: 92 }).toFile(path.join(OUT, NAME(short)));
  return { png: `out/${short}.png`, jpg: `out/${NAME(short)}`, width: meta.width, height: meta.height };
};

const iwerScript = (stereo, fovyDeg) => fs.readFileSync(require.resolve("iwer/build/iwer.min.js"), "utf8") + `;(()=>{
  const d = new IWER.XRDevice(IWER.metaQuest3, { stereoEnabled: ${stereo}${fovyDeg ? `, fovy: ${(fovyDeg * Math.PI) / 180}` : ""} });
  d.installRuntime({ forceInstall: true });
  d.position.set(0, 0, 0); d.quaternion.set(0, 0, 0, 1);
  window.__xrDevice = d;
})();`;

const shots = {
  // 1. IWSDK world (super-three 0.185.0) + Spark, flat screen, before any session.
  async flat(base) {
    return withPage(null, async (page) => {
      const t0 = Date.now();
      await page.goto(base + "/", { waitUntil: "load", timeout: 120000 });
      const info = await page.evaluate((o) => window.init(o), { url: SPLAT, box: BOX });
      await page.evaluate((c) => window.setFlatCamera(c.pos, c.look), CAM);
      const s = await page.evaluate(() => window.still());
      const t1 = Date.now();
      const s2 = await page.evaluate(() => window.still(1));
      const file = await save(s.url, "IWSDK Flat");
      delete s.url; delete s2.url;
      return { info, still: s, secondStillMs: Date.now() - t1, wallMs: Date.now() - t0, file };
    });
  },
  // 2. Plain three 0.187.0 + Spark: the existing harness page, same camera, same box.
  async ref(base) {
    return withPage(null, async (page) => {
      const t0 = Date.now();
      await page.goto(base + "/page.html", { waitUntil: "load", timeout: 120000 });
      const info = await page.evaluate((o) => window.init(o), { url: SPLAT, width: W, height: H, flipX: true, box: BOX });
      const frame = await page.evaluate((c) => window.drawFrame(c), CAM);
      const rev = await page.evaluate(() => window.S.THREE.REVISION);
      const png = await page.evaluate(() => window.canvasPng());
      const file = await save(png.b64, "Plain Three 187");
      return { info, threeRevision: rev, frame, wallMs: Date.now() - t0, file };
    });
  },
  // 3. Headset emulator (IWER, Quest 3 profile), one eye, field of view forced to 60 degrees so it can be compared with the flat still.
  async xrmono(base) { return xrShot(base, false, 60, "IWSDK Emulator One Eye"); },
  // 4. Headset emulator, Quest 3 profile as shipped, both eyes side by side.
  async xrstereo(base) { return xrShot(base, true, null, "IWSDK Emulator Both Eyes"); },
  // 6. The flat screen again, with the camera put at the exact pose and projection of the emulator's eye in still 3.
  async flateye(base) {
    const eye = results.xrmono && results.xrmono.still && results.xrmono.still.eye;
    if (!eye) return { failed: "no eye pose on file; run xrmono first" };
    return withPage(null, async (page) => {
      const t0 = Date.now();
      await page.goto(base + "/", { waitUntil: "load", timeout: 120000 });
      const info = await page.evaluate((o) => window.init(o), { url: SPLAT, box: BOX });
      await page.evaluate((e) => window.setFlatCameraExact(e), eye);
      const s = await page.evaluate(() => window.still());
      const file = await save(s.url, "IWSDK Flat At Emulator Eye");
      delete s.url;
      return { info, eyeUsed: eye, still: s, wallMs: Date.now() - t0, file };
    });
  },
  // 5. As 3, with the SDK's movement, grabbing and physics systems switched on.
  async xrfull(base) { return xrShot(base, false, 60, "IWSDK Emulator Features On", true); },
  // Probe: same as xrfull but samples the frame count and camera every 10 s first,
  // then waits at most 12 frames for Spark to settle before grabbing. Added after xrfull ran 14 minutes without returning a still.
  async xrfullprobe(base) {
    return withPage(iwerScript(false, 60), async (page) => {
      const t0 = Date.now();
      await page.goto(base + "/", { waitUntil: "load", timeout: 120000 });
      const info = await page.evaluate((o) => window.init(o), { url: SPLAT, box: BOX, full: true });
      const enter = await page.evaluate(() => window.enterXR());
      const samples = [];
      for (let i = 0; i < 3; i++) {
        await new Promise((r) => setTimeout(r, 8000));
        samples.push(await page.evaluate(() => { const S = window.S; const p = S.world.camera.getWorldPosition(new S.world.camera.position.constructor());
          return { t: Math.round(performance.now()), frames: S.frames, cam: p.toArray().map((v) => +v.toFixed(3)), player: S.world.player ? S.world.player.position.toArray().map((v) => +v.toFixed(3)) : null,
            sorting: !!S.spark.sorting, sortDirty: !!S.spark.sortDirty, active: S.spark.activeSplats, errors: S.errors.slice(0, 5) }; }));
      }
      const s = await page.evaluate(() => window.still(3, 12));
      const file = await save(s.url, "IWSDK Emulator Features On"); delete s.url;
      return { info, enter, samples, still: s, wallMs: Date.now() - t0, file };
    });
  },
};

async function xrShot(base, stereo, fovyDeg, short, full = false) {
  return withPage(iwerScript(stereo, fovyDeg), async (page) => {
    const t0 = Date.now();
    await page.goto(base + "/", { waitUntil: "load", timeout: 120000 });
    const info = await page.evaluate((o) => window.init(o), { url: SPLAT, box: BOX, full });
    const enter = await page.evaluate(() => window.enterXR());
    if (!enter.ok) return { info, enter, wallMs: Date.now() - t0 };
    const s = await page.evaluate(() => window.still(3, 80));
    const dev = await page.evaluate(() => ({ name: window.__xrDevice.name, stereo: window.__xrDevice.stereoEnabled, fovy: window.__xrDevice.fovy, ipd: window.__xrDevice.ipd, pos: window.__xrDevice.position.toArray ? window.__xrDevice.position.toArray() : [window.__xrDevice.position.x, window.__xrDevice.position.y, window.__xrDevice.position.z] }));
    let file = await save(s.url, short);
    // IWER may draw into its own canvas; if the SDK canvas grab came back empty, fall back to a page screenshot.
    const st = await sharp(path.join(OUT, `${short}.png`)).stats();
    const mean = st.channels.slice(0, 3).reduce((a, c) => a + c.mean, 0) / 3;
    let fallback = false;
    if (mean < 1) { fallback = true; const shot = await page.screenshot({ type: "png" }); file = await save(shot.toString("base64"), short); }
    delete s.url;
    return { info, enter, device: dev, still: s, grabMean: mean, usedPageScreenshot: fallback, wallMs: Date.now() - t0, file };
  });
}

async function diff(a, b, crop) {
  const load = async (n) => { let i = sharp(path.join(OUT, `${n}.png`)).flatten({ background: "#000" }).removeAlpha(); if (crop) i = i.extract(crop); return i.raw().toBuffer({ resolveWithObject: true }); };
  const A = await load(a), B = await load(b);
  if (A.info.width !== B.info.width || A.info.height !== B.info.height) return { error: `size differs ${A.info.width}x${A.info.height} vs ${B.info.width}x${B.info.height}` };
  let sum = 0, max = 0, over8 = 0, over32 = 0, exact = 0; const n = A.info.width * A.info.height;
  const out = Buffer.alloc(n * 3);
  for (let i = 0; i < n; i++) {
    const d = Math.max(Math.abs(A.data[i * 3] - B.data[i * 3]), Math.abs(A.data[i * 3 + 1] - B.data[i * 3 + 1]), Math.abs(A.data[i * 3 + 2] - B.data[i * 3 + 2]));
    sum += d; if (d > max) max = d; if (d > 8) over8++; if (d > 32) over32++; if (d === 0) exact++;
    const v = Math.min(255, d * 8); out[i * 3] = v; out[i * 3 + 1] = v; out[i * 3 + 2] = v;
  }
  if (!crop) await sharp(out, { raw: { width: A.info.width, height: A.info.height, channels: 3 } }).jpeg({ quality: 92 }).toFile(path.join(OUT, `diff_${a}_vs_${b}.jpg`.replace(/ /g, "_")));
  return { pixels: n, identicalFraction: exact / n, meanAbsDiff: sum / n, maxDiff: max, fractionOver8: over8 / n, fractionOver32: over32 / n };
}

const want = process.argv.slice(2).length ? process.argv.slice(2) : ["flat", "ref", "xrmono", "xrstereo"];
const { srv, base } = await startServer();
const resultsFile = path.join(OUT, "results.json");
const results = fs.existsSync(resultsFile) ? JSON.parse(fs.readFileSync(resultsFile, "utf8")) : {};
for (const k of want) {
  if (k === "diff") continue;
  const t = Date.now();
  try { results[k] = await shots[k](base); } catch (e) { results[k] = { failed: String(e && e.stack || e).slice(0, 1500) }; }
  results[k].when = new Date().toISOString();
  console.log(k, Math.round((Date.now() - t) / 1000) + " s", JSON.stringify(results[k]).slice(0, 2500));
  fs.writeFileSync(resultsFile, JSON.stringify(results, null, 1));
}
const has = (n) => fs.existsSync(path.join(OUT, `${n}.png`));
results.diffs = {};
if (has("IWSDK Flat") && has("Plain Three 187")) {
  results.diffs.flat_vs_plain = await diff("IWSDK Flat", "Plain Three 187");
  results.diffs.flat_vs_plain_left_half_no_box = await diff("IWSDK Flat", "Plain Three 187", { left: 0, top: 0, width: 480, height: 540 });
}
if (has("IWSDK Emulator One Eye") && has("IWSDK Flat")) results.diffs.emulator_one_eye_vs_flat = await diff("IWSDK Emulator One Eye", "IWSDK Flat");
if (has("IWSDK Emulator One Eye") && has("Plain Three 187")) results.diffs.emulator_one_eye_vs_plain = await diff("IWSDK Emulator One Eye", "Plain Three 187");
if (has("IWSDK Emulator One Eye") && has("IWSDK Flat At Emulator Eye")) results.diffs.emulator_one_eye_vs_flat_at_same_eye = await diff("IWSDK Emulator One Eye", "IWSDK Flat At Emulator Eye");
if (has("IWSDK Emulator Features On") && has("IWSDK Emulator One Eye")) results.diffs.emulator_features_on_vs_off = await diff("IWSDK Emulator Features On", "IWSDK Emulator One Eye");
console.log("diffs", JSON.stringify(results.diffs, null, 1));
fs.writeFileSync(resultsFile, JSON.stringify(results, null, 1));
srv.close();
