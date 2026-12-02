// Shared helpers: static server, browser launch, polite wait for the other agent, small vector and motion maths.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { chromium } from "playwright";

export const ROOT = path.dirname(new URL(import.meta.url).pathname);
const MIME = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm", ".spz": "application/octet-stream", ".json": "application/json" };
export function startServer() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const p = path.normalize(path.join(ROOT, decodeURIComponent(req.url.split("?")[0])));
      if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end("not found"); return; }
      res.writeHead(200, { "Content-Type": MIME[path.extname(p)] || "application/octet-stream", "Content-Length": fs.statSync(p).size });
      fs.createReadStream(p).pipe(res);
    });
    srv.listen(0, "127.0.0.1", () => resolve({ srv, base: `http://127.0.0.1:${srv.address().port}` }));
  });
}
export const GL_FLAGS = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-webgl"];
// Until 22:55 Mountain Time another agent has priority: if another Chromium GPU process is running, wait up to 60 s, then go ahead.
export async function politeWait() {
  const mt = new Date().toLocaleString("en-GB", { timeZone: "America/Boise", hour12: false, hour: "2-digit", minute: "2-digit" });
  const [h, m] = mt.split(":").map(Number);
  if (!(h === 21 || (h === 22 && m < 55))) return 0;
  const t0 = Date.now();
  while (Date.now() - t0 < 60000) { let busy = ""; try { busy = execSync('pgrep -f "[c]hrome.*--type=gpu-process" || true', { encoding: "utf8" }).trim(); } catch {} if (!busy) break; await new Promise(r => setTimeout(r, 3000)); }
  return (Date.now() - t0) / 1000;
}
export async function openPage(width, height) {
  const waited = await politeWait();
  const { srv, base } = await startServer();
  const browser = await chromium.launch({ headless: true, args: GL_FLAGS });
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  const page = await ctx.newPage(); const logs = [];
  page.on("console", m => { if (m.type() === "error" || m.type() === "warning") logs.push(`[${m.type()}] ${m.text()}`); });
  page.on("pageerror", e => logs.push(`[pageerror] ${e.message}`));
  await page.goto(`${base}/page.html`); await page.waitForFunction("window.ready === true", null, { timeout: 60000 });
  return { srv, browser, page, logs, waited };
}

// ---- maths ----
export const add = (a, b) => a.map((v, i) => v + b[i]), sub = (a, b) => a.map((v, i) => v - b[i]), mul = (a, s) => a.map(v => v * s);
export const norm = (a) => mul(a, 1 / Math.hypot(...a));
export const qAxis = (axis, ang) => { const n = norm(axis), s = Math.sin(ang / 2); return [n[0] * s, n[1] * s, n[2] * s, Math.cos(ang / 2)]; };
export const qMul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const qRot = (q, v) => { const u = [q[0], q[1], q[2]], c = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; const t = mul(c(u, v), 2); return add(add(v, mul(t, q[3])), c(u, t)); };
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const G = 9.81 / 1.35;     // gravity in file units per second squared (1 unit is about 1.35 m)

// Hand physics for one box-like body: free fall with spin, one bounce, rest lying flat on the floor.
// b: { start:[x,y,z] centre at t0, half:[hx,hy,hz], t0, drift:[vx,vz], restQuat, spinAxis, spin (rad/s) or angTotal (rad), floor, tb (bounce time), a1 (tilt at impact) }
// The turn is built backwards from the rest pose so the body ends exactly flat. The centre falls freely (y0 - g t^2 / 2) until the lowest corner meets the floor.
export function bodyAt(b, t) {
  const tt = Math.max(0, t - (b.t0 || 0));
  const support = (q) => { const ax = [qRot(q, [1, 0, 0]), qRot(q, [0, 1, 0]), qRot(q, [0, 0, 1])]; return Math.abs(ax[0][1]) * b.half[0] + Math.abs(ax[1][1]) * b.half[1] + Math.abs(ax[2][1]) * b.half[2]; };
  const restQ = b.restQuat || [0, 0, 0, 1], axis = b.spinAxis || [1, 0, 0], tb = b.tb ?? 0.28, a1 = b.a1 ?? 0.3;
  const s1 = support(qMul(restQ, qAxis(axis, a1)));
  const t1 = Math.sqrt(2 * Math.max(0.02, b.start[1] - s1 - b.floor) / G), tRest = t1 + tb;
  const ang0 = b.angTotal ?? (a1 + b.spin * t1);
  let ang, y, clear;
  if (tt < t1) { ang = a1 + (ang0 - a1) * (1 - Math.pow(tt / t1, 1.4)); const q0 = qMul(restQ, qAxis(axis, ang)); y = Math.max(b.start[1] - 0.5 * G * tt * tt, b.floor + support(q0)); clear = y - support(q0) - b.floor; }
  else if (tt < tRest) { const u = (tt - t1) / tb; ang = a1 * (1 - u) * (1 - u); clear = 0.5 * G * tb * tb * u * (1 - u); y = b.floor + clear + support(qMul(restQ, qAxis(axis, ang))); }
  else { ang = 0; clear = 0; y = b.floor + support(restQ); }
  const q = qMul(restQ, qAxis(axis, ang)); const k = Math.min(tt, tRest);
  return { pos: [b.start[0] + (b.drift?.[0] || 0) * k, y, b.start[2] + (b.drift?.[1] || 0) * k], quat: q, tImpact: (b.t0 || 0) + t1, tRest: (b.t0 || 0) + tRest, clear };
}
