// What each trick costs per frame on this machine (software rendering). Each case is drawn N times; the median is reported.
//   node cost.mjs                 -> out/cost.json and a table on screen     (W, H, FILE, N as environment variables)
import fs from "node:fs"; import { openPage, ROOT, qAxis, rng } from "./lib.mjs";
const FILE = process.env.FILE || "kitchen_500k", W = +(process.env.W || 1920), H = +(process.env.H || 1080), N = +(process.env.N || 3), OUT = `${ROOT}/${process.env.OUT || "out"}`;
const cam = { pos: [0.1, -0.35, 0.9], look: [0.1, 0.3, -3], fov: 60 };
const box = [[-0.3, 0.9, -2.85], [0.6, 1.5, -1.75]], piv = [0.15, 1.16, -2.3];
const piece = (i) => ({ q: qAxis([1, 0, 0.3 * i], 0.9 + 0.2 * i), pivot: piv, t: [0.05 * i, -0.6 - 0.05 * i, 0.1] });
const r = rng(1); const parts = (n) => Array.from({ length: n }, () => [r() * 1.2 - 0.4, r() * 1.5 - 0.9, -1 - r() * 1.5, 0.02, 0.02, 0.02, 0.3, 0.7, 0.6, 0.5]);
const segs = Array.from({ length: 24 }, (_, i) => ({ a: [1.47, 0.3 - i * 0.02, -0.8 + i * 0.02], b: [1.47, 0.28 - i * 0.02, -0.78 + i * 0.02], birth: 0, wm: 1 }));
const cases = [
  ["plain room, no modifier attached", { cam, noModifier: true }],
  ["modifier attached, everything off", { cam }],
  ["one rigid piece (route A, modifier)", { cam, group: { box, pieces: [piece(0)] } }],
  ["eight pieces, noisy cuts, edges shrunk and faded", { cam, group: { box, planes: [[1, 0, 0, 0.15], [0, 0, 1, -2.3], [0.7, 0, 0.7, -1.5]], noiseAmp: 0.05, edgeMode: 3, restEdge: true, pieces: Array.from({ length: 8 }, (_, i) => piece(i)) } }],
  ["one rigid piece (route B, second SplatMesh)", { cam, route: "B", group: { box, pieces: [piece(0)] } }],
  ["one rigid piece (route C, skinning)", { cam, route: "C", group: { box, pieces: [piece(0)] } }],
  ["crack colour test, 24 segments", { cam, cracks: { segs, t: 5, w: 0.012 } }],
  ["contact shadows and floor clearing, 8 blocks", { cam, shadows: { floor: -0.99, strength: 0.8, blobs: Array.from({ length: 8 }, (_, i) => [i * 0.15 - 0.5, 0, -1 - i * 0.2, 1]), feet: Array.from({ length: 8 }, () => [0.15, 0.12, 1, 0]) } }],
  ["whole-room tremor", { cam, tremor: { amp: 0.015, t: 0.04 } }],
  ["1,000 extra splats rebuilt this frame", { cam, particles: parts(1000) }],
  ["10,000 extra splats rebuilt this frame", { cam, particles: parts(10000) }],
  ["plain room again (drift check)", { cam, noModifier: true }],
];
const { srv, browser, page, logs, waited } = await openPage(W, H);
const init = await page.evaluate((o) => window.init(o), { url: `/splats/${FILE}.spz`, width: W, height: H });
const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1]; const rows = [];
await page.evaluate((p) => window.drawFrame(p), cases[0][1]);    // warm up
for (const [name, p] of cases) { const t = []; for (let i = 0; i < N + 1; i++) { const res = await page.evaluate((p) => window.drawFrame(p), p); if (i > 0) t.push(res); }   // the first draw of each case pays for the shader rebuild and is left out
  const row = { name, totalS: +(med(t.map(x => x.totalMs)) / 1000).toFixed(2), updateS: +(med(t.map(x => x.updateMs)) / 1000).toFixed(2), drawS: +(med(t.map(x => x.drawMs)) / 1000).toFixed(2) }; rows.push(row); console.log(`| ${name} | ${row.totalS.toFixed(2)} | ${row.updateS.toFixed(2)} | ${row.drawS.toFixed(2)} |`); }
fs.writeFileSync(`${OUT}/cost.json`, JSON.stringify({ file: FILE, width: W, height: H, splats: init.numSplats, repeats: N, when: new Date().toLocaleString("en-GB", { timeZone: "America/Boise" }) + " MT", waited, rows, logs: logs.filter(l => !/404/.test(l)) }, null, 2));
await browser.close(); srv.close();
