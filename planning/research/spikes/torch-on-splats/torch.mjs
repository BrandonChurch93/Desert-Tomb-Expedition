// Renders the torch-on-splats stills and the contact sheet.
//   node torch.mjs                 full run: kitchen_2m at 1920x1080 -> out/*.jpg, out/contact_sheet.jpg, out/results.json
//   FILE=kitchen_500k W=960 H=540 OUT=dev node torch.mjs      quick draft
//   ONLY=E node torch.mjs          only shots whose label starts with E (plus set-up)
import fs from "node:fs";
import sharp from "sharp";
import { startServer, launch, openPage, memWatcher, median, ROOT } from "./lib.mjs";

const FILE = process.env.FILE || "kitchen_2m", W = +(process.env.W || 1920), H = +(process.env.H || 1080);
const OUT = `${ROOT}/${process.env.OUT || "out"}`; fs.mkdirSync(OUT, { recursive: true });
const ONLY = process.env.ONLY ? process.env.ONLY.split(",") : null;

// Room (from the Marble collider, node geo.mjs): floor y about -0.95, left counter top about -0.30, window wall x = -0.94,
// back wall z = -4.06, right wall x = 1.47, ceiling y = 1.06. Camera start is the world origin.
const CAM = { pos: [0.1, 0.05, 0.6], look: [0.05, -0.2, -3] };
const NIGHT = [0.11, 0.125, 0.16];            // display-space fraction per channel: about 12 percent, slightly blue
const TORCH = { strength: 4.0, k: 5.0, clampMax: 1.5, tint: [1.0, 0.62, 0.30], ambientDisplay: NIGHT, normalMix: 0 };
const P = { left: [-0.55, 0.15, -2.0], mid: [0.3, 0.0, -3.3], right: [0.65, 0.15, -2.1] };
const sub = (a, b) => a.map((v, i) => v - b[i]), add = (a, b) => a.map((v, i) => v + b[i]), mul = (a, s) => a.map(v => v * s);
const norm = (a) => mul(a, 1 / Math.hypot(...a)), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// carried torch: 0.3 m ahead of the camera, 0.4 m to the right, 0.2 m below
const carried = (cam) => { const f = norm(sub(cam.look, cam.pos)), r = norm(cross(f, [0, 1, 0])), u = cross(r, f); return add(add(add(cam.pos, mul(f, 0.3)), mul(r, 0.4)), mul(u, -0.2)); };
const walk = [[0.3, 0.05, 1.0], [0.15, 0.05, 0.1], [0.0, 0.05, -0.8]].map(pos => ({ pos, look: [-0.6, -0.35, -2.4] }));
const MESHES = { statue: [0.42, -0.95, -2.5], statueYaw: 0.5, prop: [-0.6, -0.30, -1.45], propSize: 0.09 };

const shots = [
  { label: "0", name: "0_plain_daylight", caption: "0 plain render (as exported)", torch: { plain: true }, cam: CAM, repeat: 3 },
  { label: "A", name: "A_night_base", caption: "A night base, no torch", torch: { ...TORCH, strength: 0 }, cam: CAM },
  { label: "B1", name: "B1_torch_left_window", caption: "B1 torch left, near window", torch: { ...TORCH, pos: P.left }, cam: CAM, marker: true },
  { label: "B2", name: "B2_torch_mid_stove", caption: "B2 torch middle, near stove", torch: { ...TORCH, pos: P.mid }, cam: CAM, marker: true, repeat: 3 },
  { label: "B3", name: "B3_torch_right_fridge", caption: "B3 torch right, near fridge", torch: { ...TORCH, pos: P.right }, cam: CAM, marker: true },
  { label: "B4", name: "B4_torch_mid_with_normals", caption: "B4 extra: B2 + shading by splat normal", torch: { ...TORCH, pos: P.mid, normalMix: 1, strength: 5.0 }, cam: CAM, marker: true },
  ...walk.map((cam, i) => ({ label: `C${i + 1}`, name: `C${i + 1}_carried_torch`, caption: `C${i + 1} carried torch, walk step ${i + 1}`, torch: { ...TORCH, pos: carried(cam) }, cam })),
  { label: "D1", name: "D1_meshes_torch_between", caption: "D1 meshes + PointLight, torch between", torch: { ...TORCH, pos: [-0.05, 0.0, -1.5] }, cam: CAM, marker: true, meshes: true },
  { label: "D2", name: "D2_meshes_torch_front_right", caption: "D2 meshes + PointLight, torch front right", torch: { ...TORCH, pos: [0.7, 0.3, -1.3] }, cam: { pos: [-0.1, 0.1, 0.2], look: [0.1, -0.3, -2.5] }, marker: true, meshes: true },
  { label: "E", name: "E_spark_shadow", caption: "E spark-shadow: statue shadow on splats", torch: { ...TORCH, pos: [-0.05, 0.0, -1.5] }, cam: CAM, marker: true, meshes: true, shadow: true },
  { label: "E2", name: "E2_spark_shadow_torch_left", caption: "E2 extra: spark-shadow, torch at left", torch: { ...TORCH, pos: [-0.45, 0.25, -2.2] }, cam: CAM, marker: true, meshes: true, shadow: true },
].filter(s => !ONLY || s.label === "0" || ONLY.some(o => s.label.startsWith(o)));

const { srv, base } = await startServer();
const { browser, marker } = await launch();
const mem = memWatcher(marker);
const { page, logs } = await openPage(browser, base, W, H);
const init = await page.evaluate((o) => window.init(o), { url: `/splats/${FILE}.spz`, width: W, height: H, k: TORCH.k });
console.log("init", JSON.stringify(init));
await page.evaluate((m) => {
  window.addMeshes(m); window.showMeshes(false);
  const S = window.S, T = S.THREE;
  S.flame = new T.Mesh(new T.SphereGeometry(0.025, 16, 12), new T.MeshBasicMaterial({ color: 0xffe0a0 })); S.flame.visible = false; S.scene.add(S.flame);
}, MESHES);
const results = { file: FILE, width: W, height: H, init, params: { CAM, NIGHT, TORCH, P, MESHES }, shots: {} };
// ONLY=... re-renders some shots and keeps the others from the previous results.json
if (ONLY && fs.existsSync(`${OUT}/results.json`)) { const prev = JSON.parse(fs.readFileSync(`${OUT}/results.json`, "utf8")); if (prev.file === FILE && prev.width === W) Object.assign(results, { shots: prev.shots, peak: prev.peak, fullRunPageLogs: prev.pageLogs }); }
let shadowOn = false;
for (const s of shots) {
  if (ONLY && s.label === "0") continue;
  let err = null;
  await page.evaluate(([s]) => {
    const S = window.S;
    window.setTorch(s.torch); window.showMeshes(!!s.meshes);
    S.flame.visible = !!s.marker; if (s.torch.pos) S.flame.position.fromArray(s.torch.pos);
    S.pointLight.visible = !!s.meshes; S.ambientLight.visible = !!s.meshes;
  }, [s]);
  if (s.shadow && !shadowOn) { try { shadowOn = true; const t0 = Date.now(); await page.evaluate(() => window.enableShadow({ mapSize: 1024 })); console.log("spark-shadow enabled in", Date.now() - t0, "ms"); } catch (e) { err = String(e.message || e); console.log("spark-shadow FAILED:", err); } }
  const frames = [];
  if (!err) for (let i = 0; i < (process.env.NOREPEAT ? 1 : (s.repeat || 1)); i++) {
    try { frames.push(await page.evaluate((c) => window.drawFrame(c), s.cam)); } catch (e) { err = String(e.message || e); console.log("draw FAILED:", err); break; }
  }
  if (frames.length) {
    const buf = Buffer.from(await page.evaluate(() => window.canvasPng()), "base64");
    await sharp(buf).jpeg({ quality: 92 }).toFile(`${OUT}/${s.name}.jpg`);
  }
  results.shots[s.label] = { name: s.name, caption: s.caption, torch: s.torch, cam: s.cam, frames, error: err };
  console.log(s.label.padEnd(3), frames.map(f => `${(f.totalMs / 1000).toFixed(2)}s`).join(" "), frames.length ? `mean ${frames.at(-1).meanRGB.toFixed(1)}` : "", err || "");
  fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(results, null, 2));
}
const pk = mem.stop(); if (!ONLY) results.peak = pk; else results.peakOnlyRun = pk; results.pageLogs = logs.filter(l => !/404/.test(l));
fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(results, null, 2));
console.log("logs:", results.pageLogs.join("\n").slice(0, 3000));
await browser.close(); srv.close();

// contact sheet
const done = Object.values(results.shots).filter(r => r.frames.length && r.name[0] !== "0");
if (done.length) {
  const cols = 3, tw = 800, th = 450, lab = 44, pad = 12, rows = Math.ceil(done.length / cols);
  const comps = [];
  for (let i = 0; i < done.length; i++) {
    const x = pad + (i % cols) * (tw + pad), y = pad + Math.floor(i / cols) * (th + lab + pad);
    comps.push({ input: await sharp(`${OUT}/${done[i].name}.jpg`).resize(tw, th).toBuffer(), left: x, top: y });
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${tw}" height="${lab}"><rect width="100%" height="100%" fill="#111"/><text x="10" y="30" font-family="DejaVu Sans, Arial, sans-serif" font-size="24" fill="#fff">${done[i].caption.replace(/&/g, "&amp;")}</text></svg>`;
    comps.push({ input: Buffer.from(svg), left: x, top: y + th });
  }
  await sharp({ create: { width: pad + cols * (tw + pad), height: pad + rows * (th + lab + pad), channels: 3, background: "#333" } }).composite(comps).jpeg({ quality: 92 }).toFile(`${OUT}/contact_sheet.jpg`);
  console.log("contact sheet written");
}
