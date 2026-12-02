// Shared helpers: static server, browser launch, memory sampling
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { chromium } from "playwright";

export const ROOT = path.dirname(new URL(import.meta.url).pathname);
const MIME = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm", ".spz": "application/octet-stream", ".ply": "application/octet-stream", ".json": "application/json", ".glb": "model/gltf-binary" };

export function startServer(port = 0) {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const p = path.normalize(path.join(ROOT, decodeURIComponent(req.url.split("?")[0])));
      if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end("not found"); return; }
      res.writeHead(200, { "Content-Type": MIME[path.extname(p)] || "application/octet-stream", "Content-Length": fs.statSync(p).size });
      fs.createReadStream(p).pipe(res);
    });
    srv.listen(port, "127.0.0.1", () => resolve({ srv, base: `http://127.0.0.1:${srv.address().port}` }));
  });
}

export const GL_FLAGS = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-webgl"];

export async function launch(extraArgs = []) {
  const marker = `--spike-marker=${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
  const browser = await chromium.launch({ headless: true, args: [...GL_FLAGS, marker, ...extraArgs] });
  return { browser, marker };
}

// Sum of memory over the browser process tree (kB). Uses Pss from smaps_rollup when readable, else RSS.
export function sampleMemKb(marker) {
  let out;
  try { out = execSync("ps -eo pid=,ppid=,rss=,args=", { encoding: "utf8", maxBuffer: 16e6 }); } catch { return null; }
  const procs = out.split("\n").map(l => l.trim().match(/^(\d+)\s+(\d+)\s+(\d+)\s+(.*)$/)).filter(Boolean)
    .map(m => ({ pid: +m[1], ppid: +m[2], rss: +m[3], args: m[4] }));
  const root = procs.find(p => p.args.includes(marker));
  if (!root) return null;
  const set = new Set([root.pid]);
  let grew = true;
  while (grew) { grew = false; for (const p of procs) if (set.has(p.ppid) && !set.has(p.pid)) { set.add(p.pid); grew = true; } }
  let rss = 0, pss = 0, pssOk = true;
  for (const p of procs) if (set.has(p.pid)) {
    rss += p.rss;
    try { const m = fs.readFileSync(`/proc/${p.pid}/smaps_rollup`, "utf8").match(/^Pss:\s+(\d+)/m); pss += m ? +m[1] : 0; } catch { pssOk = false; }
  }
  return { rssKb: rss, pssKb: pssOk ? pss : null, nProcs: set.size };
}

export function memWatcher(marker, intervalMs = 500) {
  let peakRss = 0, peakPss = 0;
  const t = setInterval(() => { const m = sampleMemKb(marker); if (m) { peakRss = Math.max(peakRss, m.rssKb); if (m.pssKb) peakPss = Math.max(peakPss, m.pssKb); } }, intervalMs);
  return { stop() { clearInterval(t); return { peakRssMb: Math.round(peakRss / 1024), peakPssMb: peakPss ? Math.round(peakPss / 1024) : null }; } };
}

export async function openPage(browser, base, width, height) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const logs = [];
  page.on("console", m => { if (m.type() === "error" || m.type() === "warning") logs.push(`[${m.type()}] ${m.text()}`); });
  page.on("pageerror", e => logs.push(`[pageerror] ${e.message}`));
  await page.goto(`${base}/page.html`);
  await page.waitForFunction("window.ready === true", null, { timeout: 60000 });
  return { ctx, page, logs };
}

export const median = (a) => { const s = [...a].sort((x, y) => x - y); const n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
