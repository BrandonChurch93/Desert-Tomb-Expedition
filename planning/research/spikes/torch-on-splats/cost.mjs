// F: cost of the torch modifier. Same camera, blocks of frames: plain, torch, plain, torch.
// The first frame of each block is dropped (it includes the shader rebuild after switching the modifier).
// Two numbers per frame: wall-clock seconds, and CPU seconds used by the whole browser process tree
// (utime + stime from /proc/<pid>/stat). CPU seconds are the fairer number when other jobs share the machine.
//   node cost.mjs            kitchen_2m at 1920x1080 -> out/cost.json
import fs from "node:fs";
import { execSync } from "node:child_process";
import { startServer, launch, openPage, median, ROOT } from "./lib.mjs";
const FILE = process.env.FILE || "kitchen_2m", W = +(process.env.W || 1920), H = +(process.env.H || 1080), N = +(process.env.N || 3);
const CAM = { pos: [0.1, 0.05, 0.6], look: [0.05, -0.2, -3] };
const TORCH = { strength: 4.0, k: 5.0, clampMax: 1.5, tint: [1.0, 0.62, 0.30], ambientDisplay: [0.11, 0.125, 0.16], normalMix: 0, pos: [0.3, 0.0, -3.3] };
const { srv, base } = await startServer();
const { browser, marker } = await launch();
const cpuS = () => {
  const procs = execSync("ps -eo pid=,ppid=,args=", { encoding: "utf8", maxBuffer: 16e6 }).split("\n").map(l => l.trim().match(/^(\d+)\s+(\d+)\s+(.*)$/)).filter(Boolean).map(m => ({ pid: +m[1], ppid: +m[2], args: m[3] }));
  const root = procs.find(p => p.args.includes(marker)); const set = new Set([root.pid]);
  for (let grew = true; grew;) { grew = false; for (const p of procs) if (set.has(p.ppid) && !set.has(p.pid)) { set.add(p.pid); grew = true; } }
  let ticks = 0;
  for (const pid of set) { try { const f = fs.readFileSync(`/proc/${pid}/stat`, "utf8"); const a = f.slice(f.lastIndexOf(")") + 2).split(" "); ticks += +a[11] + +a[12]; } catch {} }
  return ticks / 100;   // getconf CLK_TCK = 100
};
const { page } = await openPage(browser, base, W, H);
await page.evaluate((o) => window.init(o), { url: `/splats/${FILE}.spz`, width: W, height: H, k: TORCH.k });
const out = { file: FILE, width: W, height: H, framesPerBlock: N, blocks: [] };
for (const kind of ["plain", "torch", "plain", "torch"]) {
  await page.evaluate((t) => window.setTorch(t), kind === "plain" ? { plain: true } : TORCH);
  const frames = [];
  for (let i = 0; i < N; i++) { if (kind === "torch") await page.evaluate((x) => window.setTorch({ pos: [0.3 + x, 0.0, -3.3] }), 0.01 * i); const c0 = cpuS(); const f = await page.evaluate((c) => window.drawFrame(c), CAM); f.cpuS = cpuS() - c0; frames.push(f); }
  out.blocks.push({ kind, totalMs: frames.map(f => +f.totalMs.toFixed(0)), sortMs: frames.map(f => +f.sortMs.toFixed(0)), drawMs: frames.map(f => +f.drawMs.toFixed(0)), cpuS: frames.map(f => +f.cpuS.toFixed(2)) });
  console.log(kind.padEnd(6), frames.map(f => `${(f.totalMs / 1000).toFixed(2)}s wall, ${f.cpuS.toFixed(1)}s cpu`).join("  "));
  fs.writeFileSync(`${ROOT}/out/cost.json`, JSON.stringify(out, null, 2));
}
const kept = (k) => out.blocks.filter(b => b.kind === k).flatMap(b => b.totalMs.slice(1));
out.keptPlainMs = kept("plain"); out.keptTorchMs = kept("torch");
out.medianPlainS = median(out.keptPlainMs) / 1000; out.medianTorchS = median(out.keptTorchMs) / 1000;
const keptCpu = (k) => out.blocks.filter(b => b.kind === k).flatMap(b => b.cpuS.slice(1));
out.keptPlainCpuS = keptCpu("plain"); out.keptTorchCpuS = keptCpu("torch");
out.medianPlainCpuS = median(out.keptPlainCpuS); out.medianTorchCpuS = median(out.keptTorchCpuS);
out.loadavg = fs.readFileSync("/proc/loadavg", "utf8").trim();
fs.writeFileSync(`${ROOT}/out/cost.json`, JSON.stringify(out, null, 2));
console.log("median wall: plain", out.medianPlainS.toFixed(2), "s, torch", out.medianTorchS.toFixed(2), "s");
console.log("median cpu:  plain", out.medianPlainCpuS.toFixed(1), "s, torch", out.medianTorchCpuS.toFixed(1), "s");
await browser.close(); srv.close();
