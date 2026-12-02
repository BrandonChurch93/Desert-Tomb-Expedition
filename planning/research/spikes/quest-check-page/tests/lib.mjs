// Shared test helpers: a plain static server that serves ../site under a path prefix, browser launch, splat routing.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

export const HERE = path.dirname(new URL(import.meta.url).pathname);
export const SITE = path.join(HERE, "..", "site");
export const EVIDENCE = path.join(HERE, "..", "evidence");
export const CACHE = path.join(HERE, ".cache");
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".txt": "text/plain; charset=utf-8", ".json": "application/json" };

// Serves the site folder at http://127.0.0.1:<port><prefix>/ and answers 404 for everything outside the prefix,
// so any absolute path ("/js/main.js") in the site would fail.
export function startServer(prefix = "/some/other/place/qc", port = 0, extraHeaders = {}) {
  const requests = [];
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const url = decodeURIComponent(req.url.split("?")[0]);
      let status = 404, file = null;
      if (url === prefix || url.startsWith(prefix + "/")) {
        let rel = url.slice(prefix.length);
        if (rel === "" ) { res.writeHead(301, { Location: prefix + "/" }); res.end(); requests.push({ url, status: 301 }); return; }
        if (rel.endsWith("/")) rel += "index.html";
        const p = path.normalize(path.join(SITE, rel));
        if (p.startsWith(SITE) && fs.existsSync(p) && fs.statSync(p).isFile()) { status = 200; file = p; }
      }
      requests.push({ url, status });
      if (!file) { res.writeHead(404, { "Content-Type": "text/plain" }); res.end("not found"); return; }
      res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream", "Content-Length": fs.statSync(file).size, "Cache-Control": "no-store", ...extraHeaders });
      fs.createReadStream(file).pipe(res);
    });
    srv.listen(port, "127.0.0.1", () => resolve({ srv, requests, base: `http://127.0.0.1:${srv.address().port}${prefix}/` }));
  });
}

export const GL_FLAGS = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-webgl"];
export const launch = () => chromium.launch({ headless: true, args: GL_FLAGS });

const LOCAL = {
  "rustic_kitchen_with_natural_light_500k.spz": "kitchen_500k.spz",
  "rustic_kitchen_with_natural_light_2m.spz": "kitchen_2m.spz",
  "snow-street.spz": "snow-street.spz",
};
// Unless REAL_URLS=1, answer the three splat URLs from tests/.cache (same bytes, same CORS header) to spare the public hosts.
// Returns the list of external requests seen, to prove the page asks for nothing else off-site.
export async function watchNetwork(ctx, base) {
  const external = [];
  const real = process.env.REAL_URLS === "1";
  await ctx.route((u) => !u.href.startsWith(base) , async (route) => {
    const url = route.request().url();
    if (url.startsWith("data:") || url.startsWith("blob:")) return route.continue();
    const name = url.split("/").pop().split("?")[0];
    // SMALL=1: thinned copies made by tests/make-small.mjs (one splat in ten), for fast plumbing tests
    const local = LOCAL[name] && path.join(CACHE, (process.env.SMALL === "1" ? "small_" : "") + LOCAL[name]);
    external.push({ url, served: !real && local && fs.existsSync(local) ? path.basename(local) + " (local copy)" : "network" });
    if (!real && local && fs.existsSync(local)) {
      return route.fulfill({ status: 200, headers: { "access-control-allow-origin": "*", "content-type": "application/octet-stream" }, body: fs.readFileSync(local) });
    }
    return route.continue();
  });
  return external;
}

export function watchConsole(page) {
  const logs = [];
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") logs.push(`[${m.type()}] ${m.text()}`); });
  page.on("pageerror", (e) => logs.push(`[pageerror] ${e.message}`));
  page.on("requestfailed", (r) => logs.push(`[requestfailed] ${r.url()} ${r.failure()?.errorText}`));
  return logs;
}

export const shot = (page, name, opts = {}) => page.screenshot({ path: path.join(EVIDENCE, name), type: "jpeg", quality: 92, timeout: 0, ...opts });
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export function check(list, name, ok, detail = "") {
  list.push({ name, ok: !!ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  (" + detail + ")" : ""}`);
}
