// Renders a list of cameras with three 0.187 + Spark 2.4.0 in headless Chromium (SwiftShader, no graphics card).
// usage: node render.mjs <job.json> [--force]
// job: { width, height, spz: "/abs/file.spz"|null, flipX: bool, boxes: [...], outDir, cameras: [{ name, mode, three: <camera.py to_three()> }] }
// Local only. No network calls except to its own 127.0.0.1 file server. One browser, closed at the end.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { createRequire } from "node:module";

const HERE = path.dirname(new URL(import.meta.url).pathname);
const HARNESS = process.env.SPLAT_HARNESS || path.resolve(HERE, "../../splat-software-render");
const require = createRequire(path.join(HARNESS, "package.json"));
const { chromium } = require("playwright");
const GL_FLAGS = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-webgl"];
const MIME = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm", ".json": "application/json" };

const jobPath = process.argv[2];
const force = process.argv.includes("--force");
if (!jobPath) { console.error("usage: node render.mjs <job.json> [--force]"); process.exit(2); }
const job = JSON.parse(fs.readFileSync(jobPath, "utf8"));

// rule on this machine: at most one browser at a time
let others = "";
try { others = execSync("pgrep -fa 'chrom|headless_shell' || true", { encoding: "utf8" }).split("\n").filter(l => l && !l.includes("pgrep")).join("\n"); } catch {}
if (others && !force) { console.error("REFUSED: another Chromium is running on this machine (one browser at a time). Re-run later or pass --force.\n" + others.split("\n").slice(0, 3).map(l => l.slice(0, 140)).join("\n")); process.exit(8); }

const srv = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split("?")[0]);
  let p = null;
  if (u === "/favicon.ico") { res.writeHead(204); res.end(); return; }
  if (u === "/page.html") p = path.join(HERE, "page.html");
  else if (u.startsWith("/node_modules/")) { p = path.normalize(path.join(HARNESS, u)); if (!p.startsWith(path.join(HARNESS, "node_modules"))) p = null; }
  else if (u === "/data/splat.spz" && job.spz) p = job.spz;
  if (!p || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end("not found"); return; }
  res.writeHead(200, { "Content-Type": MIME[path.extname(p)] || "application/octet-stream", "Content-Length": fs.statSync(p).size });
  fs.createReadStream(p).pipe(res);
});
await new Promise(r => srv.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${srv.address().port}`;
const tAll = Date.now();
const browser = await chromium.launch({ headless: true, args: GL_FLAGS });
const log = { startedAt: new Date().toISOString(), width: job.width, height: job.height, spz: job.spz, flipX: !!job.flipX, frames: [], pageMessages: [] };
let code = 0;
try {
  const ctx = await browser.newContext({ viewport: { width: job.width, height: job.height }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.on("console", m => { if (m.type() === "error" || m.type() === "warning") log.pageMessages.push(`[${m.type()}] ${m.text()}`); });
  page.on("pageerror", e => log.pageMessages.push(`[pageerror] ${e.message}`));
  await page.goto(`${base}/page.html`);
  await page.waitForFunction("window.ready === true", null, { timeout: 60000 });
  const t0 = Date.now();
  log.init = await page.evaluate(o => window.init(o), { width: job.width, height: job.height, splatUrl: job.spz ? "/data/splat.spz" : null, flipX: !!job.flipX, boxes: job.boxes || [] });
  log.init.wallMs = Date.now() - t0;
  fs.mkdirSync(job.outDir, { recursive: true });
  for (const cam of job.cameras) {
    const t1 = Date.now();
    const r = await page.evaluate(([c, mode]) => window.draw(c, mode), [cam.three, cam.mode || "viewOffset"]);
    const file = path.join(job.outDir, `${cam.name}.png`);
    fs.writeFileSync(file, Buffer.from(r.b64, "base64"));
    delete r.b64;
    log.frames.push({ name: cam.name, mode: cam.mode || "viewOffset", file, wallMs: Date.now() - t1, ...r });
    console.log(`rendered ${cam.name} (${cam.mode || "viewOffset"}) in ${((Date.now() - t1) / 1000).toFixed(1)} s, non-black ${(r.nonBlackFraction * 100).toFixed(1)}%`);
  }
} catch (e) { log.error = String(e && e.stack || e); console.error("RENDER FAILED: " + log.error); code = 1; }
await browser.close(); srv.close();
log.totalWallMs = Date.now() - tAll;
fs.mkdirSync(job.outDir, { recursive: true });
fs.writeFileSync(path.join(job.outDir, "render_log.json"), JSON.stringify(log, null, 1));
if (log.pageMessages.length) console.log("page messages:\n" + log.pageMessages.slice(0, 8).join("\n"));
console.log(`total ${(log.totalWallMs / 1000).toFixed(1)} s; log ${path.join(job.outDir, "render_log.json")}`);
process.exit(code);
