// Renders the water-on-splats stills.
//   node water.mjs                                        final stills: kitchen_500k at 1920x1080 -> out/
//   FILE=kitchen_500k W=960 H=540 OUT=dev node water.mjs   quick draft
//   ONLY=3,4 node water.mjs                               only shots whose label starts with 3 or 4
//   FILE=kitchen_2m ONLY=1 OUT=out2m node water.mjs        one frame on the 2,000,000-splat file
import fs from "node:fs";
import sharp from "sharp";
import { startServer, launch, openPage, ROOT } from "./lib.mjs";

const FILE = process.env.FILE || "kitchen_500k", W = +(process.env.W || 1920), H = +(process.env.H || 1080);
const OUT = `${ROOT}/${process.env.OUT || "out"}`; fs.mkdirSync(OUT, { recursive: true });
const ONLY = process.env.ONLY ? process.env.ONLY.split(",") : null;
const REPEAT = +(process.env.REPEAT || 1);
const PREFIX = "Swamp Temple Expedition - Water On Splats Test";

// Room, world units after the 180 degree flip (1 unit is about 1.35 m): floor y about -0.98, worktop about -0.32,
// window wall x = -0.94, back wall z = -4.06, right wall x = 1.47, ceiling y = 1.06.
const FLOOR = -0.98, UNIT = 1.35;
const SHALLOW = FLOOR + 0.35 / UNIT;     // 0.35 m of water  -> y = -0.72
const WAIST = FLOOR + 1.0 / UNIT;        // 1.0 m of water   -> y = -0.24
const TEA = { absorb: [0.8, 1.6, 3.2], scatterCol: [0.095, 0.058, 0.02], scatterK: 0.9, lightPathW: 1.0, wetBand: 0.035, wetDark: 0.5, causticUnder: 0, causticAbove: 0, time: 0, depthViz: 0, lampStrength: 0 };
const COMP = { reflMode: 1, rippleAmp: 0.0026, rippleFreq: 5.5, refrStrength: 0.012, reflDist: 1.0, envCol: [0.45, 0.45, 0.45], deepCol: [0.03, 0.018, 0.006], sunCol: [0, 0, 0], lampCol: [0, 0, 0], ringAmp: 0, reflGain: 1.0, showLayer: 0, f0: 0.02 };
const CAM = { pos: [0.15, 0.05, -0.15], look: [0.1, -0.55, -3.4] };
const BOAT = { pos: [0.28, SHALLOW - 0.045, -1.75], yaw: 1.25, roll: 0.02, length: 1.25, width: 0.5, height: 0.15 };
const boatComp = { boatPos: BOAT.pos, boatHalf: [BOAT.length / 2 - 0.06, BOAT.width / 2], boatYaw: BOAT.yaw, ringAmp: 0.004, ringK: 48, ringFall: 3.6, ringSpeed: 4, boatShade: 0.55 };

const shots = [
  { label: "0", name: "0 Plain Room No Water", caption: "0 plain room, no water (reference)", p: { plain: true, cam: CAM } },
  { label: "1", name: "1 Mirror Reflection", caption: "1 mirror pass: second viewpoint drawn into a texture", p: { cam: CAM, water: { ...TEA, waterY: SHALLOW }, comp: COMP } },
  { label: "1b", name: "1b Cube Map Reflection", caption: "1b fallback: static cube map of the room", cube: { center: [0.25, 0.1, -1.8], size: 512 }, p: { cam: CAM, noMirror: true, water: { ...TEA, waterY: SHALLOW }, comp: { ...COMP, reflMode: 2 } } },
  { label: "1c", name: "1c No Reflection", caption: "1c no reflection at all (flat grey), for comparison", p: { cam: CAM, noMirror: true, water: { ...TEA, waterY: SHALLOW }, comp: { ...COMP, reflMode: 0, envCol: [0.25, 0.25, 0.25] } } },
  { label: "2", name: "2 See Through Depth Tint", caption: "2 looking down: tint by water path, refraction lift", p: { cam: { pos: [0.15, 0.25, -0.6], look: [0.2, -0.98, -2.3] }, water: { ...TEA, waterY: SHALLOW, causticUnder: 0.35, causticScale: 2.2 }, comp: COMP } },
  { label: "2b", name: "2b Depth Below Surface As Colour", caption: "2b diagnostic: depth below surface per splat, as grey", p: { cam: { pos: [0.15, 0.25, -0.6], look: [0.2, -0.98, -2.3] }, noMirror: true, water: { ...TEA, waterY: SHALLOW, depthViz: 1, depthMax: 0.27 }, comp: { ...COMP, showLayer: 1 } } },
  { label: "2c", name: "2c Spark Depth Write Probe", caption: "2c diagnostic: Spark depthWrite on, depth buffer as grey", depthProbe: true, p: { cam: { pos: [0.15, 0.25, -0.6], look: [0.2, -0.98, -2.3] } } },
  { label: "3", name: "3 Waterline Close Up", caption: "3 waterline close up on cabinet fronts", p: { cam: { pos: [0.25, -0.42, -1.2], look: [-0.75, -0.74, -2.2], fov: 40 }, water: { ...TEA, waterY: SHALLOW }, comp: COMP } },
  { label: "3b", name: "3b Waterline Zoom", caption: "3b waterline zoomed in (narrow lens, true pixels)", p: { cam: { pos: [0.25, -0.42, -1.2], look: [-0.62, -0.72, -2.2], fov: 13 }, water: { ...TEA, waterY: SHALLOW }, comp: COMP } },
  { label: "4", name: "4 Boat Mesh In Water", caption: "4 mesh punt, ripple ring, one warm lamp", boat: BOAT, p: { cam: { pos: [0.0, -0.1, 0.3], look: [0.25, -0.75, -2.0], fov: 60 }, lampOnBoat: 2.2, water: { ...TEA, waterY: SHALLOW, lampStrength: 2.6, lampK: 5 }, comp: { ...COMP, ...boatComp, lampCol: [2.4, 1.4, 0.5], lampPower: 220 } } },
  { label: "5a", name: "5a Waist Deep From Above", caption: "5a waist deep (1.0 m), from above", p: { cam: { pos: [0.15, 0.3, -0.15], look: [0.1, -0.4, -3.4], fov: 60 }, water: { ...TEA, waterY: WAIST }, comp: COMP } },
  { label: "5", name: "5 Under The Surface", caption: "5 camera 0.3 m under the surface, waist deep", p: { cam: { pos: [0.2, WAIST - 0.3 / UNIT, -0.1], look: [0.15, WAIST - 0.3 / UNIT + 0.3, -3.4], fov: 72 }, water: { ...TEA, waterY: WAIST, absorb: [0.22, 0.42, 0.85], scatterCol: [0.15, 0.115, 0.05], scatterK: 0.3, lightPathW: 0.4, causticUnder: 0.6, causticScale: 2.2, time: 1.0 }, comp: { ...COMP, fogCol: [0.15, 0.115, 0.05], fogK: 0.3, rippleAmp: 0.004, envCol: [0.9, 0.9, 0.85] } } },
  { label: "6", name: "6 Sun Glitter And Caustic Net", caption: "6 sun glitter and light net on walls (code only)", p: { cam: { pos: [0.5, -0.22, -0.6], look: [-0.6, -0.75, -1.5], fov: 60 }, water: { ...TEA, waterY: SHALLOW, causticAbove: 3.0, causticUnder: 0.5, causticScale: 2.4, causticHeight: 0.8, time: 2.0 }, comp: { ...COMP, rippleAmp: 0.0035, rippleFreq: 7.0, sunDir: [-0.8, 0.5, -0.33], sunCol: [30, 27, 22], sunPower: 9000 } } },
  { label: "6b", name: "6b Glitter Sequence Frame 2", caption: "6b same view 0.25 s later", p: { cam: { pos: [0.5, -0.22, -0.6], look: [-0.6, -0.75, -1.5], fov: 60 }, water: { ...TEA, waterY: SHALLOW, causticAbove: 3.0, causticUnder: 0.5, causticScale: 2.4, causticHeight: 0.8, time: 2.25 }, comp: { ...COMP, rippleAmp: 0.0035, rippleFreq: 7.0, sunDir: [-0.8, 0.5, -0.33], sunCol: [30, 27, 22], sunPower: 9000 } } },
  { label: "6c", name: "6c Glitter Sequence Frame 3", caption: "6c same view 0.5 s later", p: { cam: { pos: [0.5, -0.22, -0.6], look: [-0.6, -0.75, -1.5], fov: 60 }, water: { ...TEA, waterY: SHALLOW, causticAbove: 3.0, causticUnder: 0.5, causticScale: 2.4, causticHeight: 0.8, time: 2.5 }, comp: { ...COMP, rippleAmp: 0.0035, rippleFreq: 7.0, sunDir: [-0.8, 0.5, -0.33], sunCol: [30, 27, 22], sunPower: 9000 } } },
].filter(s => !ONLY || ONLY.some(o => s.label === o || (o.endsWith("*") && s.label.startsWith(o.slice(0, -1)))));

const { srv, base } = await startServer();
const { browser } = await launch();
const { page, logs } = await openPage(browser, base, W, H);
const init = await page.evaluate((o) => window.init(o), { url: `/splats/${FILE}.spz`, width: W, height: H });
console.log("init", JSON.stringify(init));
const resPath = `${OUT}/results.json`;
const results = fs.existsSync(resPath) ? JSON.parse(fs.readFileSync(resPath, "utf8")) : { shots: {} };
Object.assign(results, { file: FILE, width: W, height: H, init });
for (const s of shots) {
  let extra = {};
  if (s.boat) { const b = await page.evaluate((b) => window.addBoat(b), s.boat); s.p.lamp = { pos: b.lantern, intensity: s.p.lampOnBoat }; extra.lantern = b.lantern; }
  else await page.evaluate(() => { window.S.meshes.visible = false; });
  if (s.cube) { extra.cubeMs = (await page.evaluate((c) => window.makeCube(c), { ...s.cube, waterY: s.p.water.waterY })).ms; console.log("cube map built in", (extra.cubeMs / 1000).toFixed(2), "s"); }
  if (process.env.SHOW) s.p.comp = { ...s.p.comp, showLayer: +process.env.SHOW };
  const frames = [];
  if (s.depthProbe) frames.push(await page.evaluate((p) => window.depthProbe(p), s.p));
  else for (let i = 0; i < REPEAT; i++) frames.push(await page.evaluate((p) => window.drawFrame(p), s.p));
  const buf = Buffer.from(await page.evaluate(() => window.canvasPng()), "base64");
  const file = `${PREFIX} ${s.name} - ${W}x${H}.jpg`;
  await sharp(buf).jpeg({ quality: 92 }).toFile(`${OUT}/${file}`);
  const mst = new Date().toLocaleString("en-US", { timeZone: "America/Boise", hour12: false });
  results.shots[s.label] = { file, caption: s.caption, params: s.p, frames, ...extra, renderedMountainTime: mst };
  const f = frames.at(-1);
  console.log(s.label.padEnd(3), frames.map(f => `${(f.totalMs / 1000).toFixed(2)}s`).join(" "), Object.entries(f.passes).map(([k, v]) => `${k} ${(v / 1000).toFixed(2)}`).join(", "), `active ${f.activeMain}/${f.activeMirror}`);
  fs.writeFileSync(resPath, JSON.stringify(results, null, 2));
}
results.pageLogs = logs.filter(l => !/404/.test(l));
fs.writeFileSync(resPath, JSON.stringify(results, null, 2));
if (results.pageLogs.length) console.log("page logs:\n" + results.pageLogs.join("\n").slice(0, 4000));
await browser.close(); srv.close();
