// Renders the breaking-room test pictures.
//   node run.mjs                         final: kitchen_500k at 1920x1080 -> out/
//   W=960 H=540 OUT=dev node run.mjs     draft
//   ONLY=1,3b node run.mjs               only items whose key is listed
//   FILE=kitchen_2m ONLY=5 node run.mjs  another splat file
import fs from "node:fs"; import sharp from "sharp";
import { openPage, ROOT, add, sub, mul, norm, qAxis, qMul, qRot, rng, G, bodyAt } from "./lib.mjs";

const FILE = process.env.FILE || "kitchen_500k", W = +(process.env.W || 1920), H = +(process.env.H || 1080);
const OUT = `${ROOT}/${process.env.OUT || "out"}`; fs.mkdirSync(OUT, { recursive: true });
const ONLY = process.env.ONLY ? process.env.ONLY.split(",") : null;
const PREFIX = "Desert Tomb Expedition - Breaking Room Test";

// Room in world units after the 180 degree turn (1 unit is about 1.35 m). MEASURED with tools/hist.mjs:
// floor y = -0.99, ceiling y = 1.16, right wall x = 1.47, left wall x = -0.88 to -1.0, back wall z = -4.06.
const FLOOR = -0.99, CEIL = 1.16;
const CAM = { pos: [0.1, -0.35, 0.9], look: [0.1, 0.3, -3], fov: 60 };
const conj = (q) => [-q[0], -q[1], -q[2], q[3]];
// The floor is not flat (MEASURED: its splats lie between y = -1.07 and -0.94). floorAt(x, z) = upper part of the floor splats near that spot, read from the .spz file.
import zlib from "node:zlib";
const floorAt = (() => { const buf = zlib.gunzipSync(fs.readFileSync(`${ROOT}/splats/${FILE}.spz`)); const n = buf.readUInt32LE(8), sc = 1 / (1 << buf[13]); const cell = 0.1, grid = new Map(); const rd = (b) => { let v = buf[b] | (buf[b + 1] << 8) | (buf[b + 2] << 16); if (v & 0x800000) v |= 0xff000000; return v * sc; };
  for (let i = 0; i < n; i++) { const b = 16 + i * 9; const y = -rd(b + 3); if (y < -1.15 || y > -0.88) continue; const k = `${Math.floor(rd(b) / cell)},${Math.floor(-rd(b + 6) / cell)}`; (grid.get(k) || grid.set(k, []).get(k)).push(y); }
  return (x, z) => { const ys = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) ys.push(...(grid.get(`${Math.floor(x / cell) + i},${Math.floor(z / cell) + j}`) || [])); if (ys.length < 20) return FLOOR; ys.sort((a, b) => a - b); return ys[Math.floor(ys.length * 0.7)]; }; })();

// ---- the ceiling slab (with the ceiling lamp): box picked by eye from a tinted probe render ----
const SLAB = { box: [[-0.3, 0.9, -2.85], [0.6, 1.5, -1.75]], centre: [0.15, CEIL, -2.3], half: [0.45, 0.05, 0.55] };
const RAG = 0.05;   // noise on the box outline, in world units, so the piece and the hole are not ruled rectangles
function splatBody({ centre, half, t0 = 0, drift = [0, 0], axis = [1, 0, 0], turns = 1 }) {
  return { start: centre, half, t0, drift, spinAxis: axis, floor: FLOOR, angTotal: Math.PI * turns, restQuat: conj(qAxis(axis, Math.PI * turns)) };
}
const pieceAt = (b, t) => { const s = bodyAt(b, t); return { q: s.quat, pivot: b.start, t: sub(s.pos, b.start), s }; };
const slabBody = splatBody({ centre: SLAB.centre, half: SLAB.half, drift: [0.08, 0.3], axis: [1, 0, 0.25], turns: 1 });
const slabGroup = (t, extra = {}) => ({ box: SLAB.box, boxNoise: RAG, pieces: [pieceAt(slabBody, t)], ...extra });

// ---- the slab cut into pieces by three noisy planes ----
const pl = (n, pt) => { const u = norm(n); return [...u, u[0] * pt[0] + u[1] * pt[1] + u[2] * pt[2]]; };
const PLANES = [pl([1, 0, 0.3], SLAB.centre), pl([-0.25, 0, 1], SLAB.centre), pl([0.75, 0, 0.7], [0.36, CEIL, -2.55])];
const pieceBodies = (() => { const r = rng(11); return Array.from({ length: 8 }, (_, id) => {
  const c = [SLAB.centre[0] + (id & 1 ? 0.22 : -0.22), CEIL, SLAB.centre[2] + (id & 2 ? 0.27 : -0.27)];
  const a = r() * Math.PI * 2;
  return splatBody({ centre: c, half: [0.2, 0.05, 0.24], t0: 0.02 + r() * 0.16, drift: [(id & 1 ? 1 : -1) * (0.1 + r() * 0.3), (id & 2 ? 1 : -1) * (0.1 + r() * 0.3) + 0.25], axis: [Math.cos(a), 0, Math.sin(a)], turns: 1 + (r() > 0.6 ? 1 : 0) });
}); })();
const piecesGroup = (t, extra = {}) => ({ box: SLAB.box, boxNoise: RAG, planes: PLANES, noiseAmp: 0.05, noiseFreq: 5, pieces: pieceBodies.map(b => pieceAt(b, t)), ...extra });

// ---- mesh stone blocks ----
const BLOCKS = (() => { const r = rng(5); const sizes = [[0.34, 0.2, 0.26], [0.28, 0.18, 0.22], [0.4, 0.22, 0.3], [0.22, 0.16, 0.2], [0.3, 0.24, 0.24], [0.26, 0.14, 0.34], [0.36, 0.2, 0.22], [0.2, 0.15, 0.18]];
  const land = [[-0.42, -1.25], [0.3, -0.75], [0.05, -1.9], [0.62, -1.35], [-0.2, -2.7], [0.45, -2.5], [0.72, -0.35], [-0.05, -0.15]];
  return sizes.map((size, i) => { const yaw = r() * Math.PI * 2, a = r() * Math.PI * 2; const tip = r() > 0.7 ? qAxis([1, 0, 0], Math.PI / 2) : [0, 0, 0, 1];
    return { def: { size }, body: { start: [land[i][0], 0.95, land[i][1]], half: mul(size, 0.5), t0: i * 0.11, drift: [(r() - 0.5) * 0.2, (r() - 0.5) * 0.2], restQuat: qMul(qAxis([0, 1, 0], yaw), tip), spinAxis: [Math.cos(a), 0, Math.sin(a)], spin: 2.5 + r() * 3, floor: floorAt(land[i][0], land[i][1]), tb: 0.2 + r() * 0.12 } }; }); })();
const LAMP = { pos: [0.55, -0.35, -1.0], intensity: 1.6, color: [1.0, 0.62, 0.32], splatGain: [1.5, 0.8, 0.3], k: 3 };
const FILL = { hemi: 0.75, amb: 0.2 };
const BLOCKCAM = { pos: [0.0, 0.2, 0.75], look: [0.15, -0.95, -1.7], fov: 60 };
// footprint of a block on the floor: rectangle in the frame of the block's own heading; [halfA, halfB, cos, sin]
function footOf(b, s) { const ux = qRot(s.quat, [1, 0, 0]); let h = Math.hypot(ux[0], ux[2]); const u = h > 0.3 ? [ux[0] / h, ux[2] / h] : (() => { const uz = qRot(s.quat, [0, 0, 1]); const k = Math.hypot(uz[0], uz[2]); return [uz[0] / k, uz[2] / k]; })();
  let ha = 0, hb = 0; for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) { const c = qRot(s.quat, [sx * b.half[0], sy * b.half[1], sz * b.half[2]]); ha = Math.max(ha, Math.abs(c[0] * u[0] + c[2] * u[1])); hb = Math.max(hb, Math.abs(-c[0] * u[1] + c[2] * u[0])); }
  return [ha * 0.94, hb * 0.94, u[0], u[1]]; }
// shadow = darken floor splats by distance to the footprint (contact shadow); clear = shrink floor splats at the foot of a resting block
function blocksAt(t, list = BLOCKS, { clear = true, shadow = 0.85 } = {}) {
  const st = list.map(b => bodyAt(b.body, t));
  const blobs = st.map((s, i) => [s.pos[0], s.clear, s.pos[2], clear && t >= s.tRest ? 1 : 0]);
  return { blocks: { defs: list.map(b => b.def), state: st.map((s, i) => ({ pos: s.pos, quat: s.quat, visible: t >= (list[i].body.t0 || 0) })) }, shadows: { floor: FLOOR, strength: shadow, blobs, feet: st.map((s, i) => t >= (list[i].body.t0 || 0) ? footOf(list[i].body, s) : [0, 0, 1, 0]) }, st };
}

// ---- cracks on the right wall (x = 1.47) ----
const WALLX = 1.47;
const CRACK = (() => { const r = rng(3); const segs = []; const walk = (from, dir, n, len, birth, wm) => { let p = from, d = dir; const pts = [p];
    for (let i = 0; i < n; i++) { const a = Math.atan2(d[1], d[0]) + (r() - 0.5) * 1.3; d = [Math.cos(a) * 0.6 + dir[0] * 0.4, Math.sin(a) * 0.6 + dir[1] * 0.4]; const l = len * (0.6 + r() * 0.8); const q = [p[0] + d[0] * l, p[1] + d[1] * l];
      segs.push({ a: [WALLX, p[1], p[0]], b: [WALLX, q[1], q[0]], birth: birth + i * 0.1, wm }); p = q; pts.push(p); } return pts; };
  const main = walk([-0.86, 0.34], [0.55, -0.83], 11, 0.085, 0, 1);      // (z, y) on the wall, from under the shelf down to the worktop
  walk(main[3], [-0.9, -0.45], 4, 0.06, 0.3, 0.6); walk(main[6], [0.95, -0.2], 4, 0.07, 0.6, 0.6); walk(main[8], [-0.7, -0.7], 3, 0.05, 0.8, 0.5);
  return segs; })();
const CRACKCAM = { pos: [0.35, 0.02, 0.2], look: [WALLX, 0.02, -0.55], fov: 50 };
const cracks = (t, w = 0.012) => ({ segs: CRACK, t, w, rim: 0.6, dur: 0.1, n: [1, 0, 0], tol: 0.06 });
function crackSplats(t) {     // 5b: the crack as its own thin dark splats, 1 cm in front of the wall. Each segment is broken into a fine zigzag, the width tapers along each branch, a pale chipped rim sits on the lower side.
  const out = []; const r = rng(41);
  for (const s of CRACK) { const k = Math.min(1, Math.max(0, (t - s.birth) / 0.1)); const d0 = sub(s.b, s.a), L0 = Math.hypot(...d0); const u = mul(d0, 1 / L0), nrm = [0, -u[2], u[1]]; const sub_n = 5;
    const pts = [s.a]; for (let i = 1; i < sub_n; i++) pts.push(add(add(s.a, mul(d0, i / sub_n)), mul(nrm, (r() - 0.5) * 0.012))); pts.push(s.b);
    if (k <= 0) continue; const wide = s.wm * (1.25 - 0.5 * Math.min(1, s.birth));
    for (let m = 0; m < sub_n; m++) { const f0 = m / sub_n; if (f0 >= k) break; const a = pts[m], f1 = Math.min(k, (m + 1) / sub_n), b = add(a, mul(sub(pts[m + 1], a), (f1 - f0) * sub_n)); const d = sub(b, a), L = Math.hypot(...d); if (L < 1e-5) continue; const v = mul(d, 1 / L);
      const ax = norm([0, -v[2], v[1]]), ang = Math.atan2(v[1], -v[2]);   // long axis of the splat (local z) laid along the segment, in the wall plane
      const q = [Math.sin(ang / 2), 0, 0, Math.cos(ang / 2)]; const n = Math.max(1, Math.ceil(L / 0.003));
      for (let i = 0; i <= n; i++) { const p = add(a, mul(d, i / n)); const w = 0.0016 * wide * (0.7 + 0.6 * r());
        out.push([WALLX - 0.008, p[1] - 0.0035 * wide, p[2] + 0.001, 0.001, w * 1.3, 0.004, 0.35, 0.86, 0.84, 0.8, ...q]);      // pale chipped rim, under the crack
        out.push([WALLX - 0.011, p[1], p[2], 0.001, w, 0.004, 0.96, 0.03, 0.024, 0.02, ...q]); } } }                              // dark core
  return out;
}

// ---- sand stream and dust puff, as lists of splats ----
const SAND = { src: [0.3, CEIL - 0.02, -1.75], rate: 3200 };
function sandAt(t) { const FL = floorAt(SAND.src[0], SAND.src[2]); const r = rng(77); const out = []; const fallT = Math.sqrt(2 * (SAND.src[1] - FL) / G); const n = Math.floor(SAND.rate * t);
  for (let i = 0; i < n; i++) { const born = i / SAND.rate, age = t - born; const jx = (r() - 0.5), jz = (r() - 0.5), tone = 0.8 + r() * 0.35, sz = 0.002 + r() * 0.003, v0 = 0.3 + r() * 0.5, w = r();
    const gust = 0.55 + 0.45 * Math.sin(born * 23) * Math.sin(born * 7.3 + 1);      // the stream thins and thickens
    if (age < fallT * 0.995) { if (w > gust) continue; const drop = v0 * age + 0.5 * G * age * age; const y = SAND.src[1] - drop; if (y < FL) continue; const v = v0 + G * age, spread = 0.008 + 0.022 * age;
      out.push([SAND.src[0] + jx * spread + 0.012 * Math.sin(born * 9 + y * 3), y, SAND.src[2] + jz * spread, sz, sz + v * 0.005, sz, 0.55, 0.80 * tone, 0.70 * tone, 0.53 * tone]); }
    else if (i % 3 === 0) { const R = 0.04 + 0.13 * Math.sqrt(Math.min(1, (born + 0.3) / 2.5)); const rr = R * Math.sqrt(w), a = jx * 12.566; const hgt = 0.08 * Math.sqrt(Math.min(1, (t - fallT) / 2)) * (1 - rr / R);   // the heap
      out.push([SAND.src[0] + rr * Math.cos(a), FL + 0.004 + hgt * (0.5 + 0.5 * r()), SAND.src[2] + rr * Math.sin(a), 0.009, 0.005, 0.009, 0.8, 0.76 * tone, 0.66 * tone, 0.5 * tone]); }
    else if (i % 6 === 1 && age < fallT + 0.5) { const a2 = jz * 12.566, k = age - fallT; out.push([SAND.src[0] + Math.cos(a2) * (0.04 + k * 0.3), FL + 0.03 + k * 0.12 * w, SAND.src[2] + Math.sin(a2) * (0.04 + k * 0.3), 0.025 + k * 0.08, 0.02 + k * 0.05, 0.025 + k * 0.08, 0.08 * (1 - k / 0.5), 0.72, 0.65, 0.54]); } }
  return out; }
// dust puff: a ring of lumps that rolls outward and up from the landing spot, each lump a cluster of soft splats (lumpy, not an even haze)
function puffAt(t, at, t0, lumps = 16, seed = 9, Rmax = 0.5) { const FL = floorAt(at[0], at[2]); const a = t - t0; if (a <= 0) return []; const r = rng(seed); const out = []; const grow = 1 - Math.exp(-a * 2.4);
  for (let L = 0; L < lumps; L++) { const ang = (L + r() * 0.8) / lumps * Math.PI * 2, reach = 0.35 + 0.65 * r(), big = 0.6 + 0.8 * r(), rise = r();
    const R = Rmax * reach * grow, cy = FL + 0.05 + (0.06 + 0.22 * rise) * grow + 0.06 * a * rise, cx = at[0] + Math.cos(ang) * R, cz = at[2] + Math.sin(ang) * R, rad = (0.05 + 0.1 * grow) * big;
    for (let i = 0; i < 9; i++) { const tone = 0.85 + r() * 0.3, s = rad * (0.45 + 0.5 * r()), th = r() * 6.283, ph = Math.acos(2 * r() - 1), d = rad * 0.75 * Math.cbrt(r());
      const roll = a * 1.5 + L; const ox = d * Math.sin(ph) * Math.cos(th + roll), oy = d * Math.cos(ph) * 0.7, oz = d * Math.sin(ph) * Math.sin(th + roll);
      out.push([cx + ox, Math.max(FL + s * 0.5, cy + oy), cz + oz, s, s * 0.8, s, 0.3 * Math.exp(-a * 0.8) * (0.6 + 0.4 * r()), 0.68 * tone, 0.62 * tone, 0.54 * tone]); } }
  return out; }
const DUSTCAM = { pos: [-0.3, -0.55, 0.35], look: [0.15, -0.8, -2.2], fov: 60 };
const DUSTBLOCKS = [{ def: { size: [0.4, 0.26, 0.32] }, body: { start: [-0.12, 0.95, -2.35], half: [0.2, 0.13, 0.16], t0: 0.02, drift: [0.05, 0.1], restQuat: qAxis([0, 1, 0], 0.5), spinAxis: [1, 0, 0.4], spin: 3.5, floor: floorAt(-0.1, -2.3) } },
  { def: { size: [0.26, 0.18, 0.22] }, body: { start: [0.12, -0.9, -0.75], half: [0.13, 0.09, 0.11], t0: -5, drift: [0, 0], restQuat: qAxis([0, 1, 0], 1.1), spinAxis: [1, 0, 0], spin: 0, a1: 0, floor: floorAt(0.12, -0.75) } }];
function dustFrame(t, asSprites = false) { const b = blocksAt(t, DUSTBLOCKS); const tImp = b.st[0].tImpact; const at = [DUSTBLOCKS[0].body.start[0] + 0.03, FLOOR, DUSTBLOCKS[0].body.start[2] + 0.07];
  const list = [...sandAt(t), ...puffAt(t, at, tImp)]; return { cam: DUSTCAM, blocks: b.blocks, shadows: b.shadows, lamp: LAMP, fill: FILL, [asSprites ? "sprites" : "particles"]: list }; }

// ---- fridge topple and tremor ----
const FRIDGE = { box: [[0.76, -1.0, -2.5], [1.56, 0.52, -1.62]], pivot: [0.78, FLOOR, -2.06] };
const fridgeAt = (t) => { const T = 1.15; let th = t < T ? (Math.PI / 2) * Math.pow(t / T, 2.4) : Math.PI / 2 - 0.05 * Math.max(0, Math.sin((t - T) * 14)) * Math.exp(-(t - T) * 8); return { box: FRIDGE.box, pieces: [{ q: qAxis([0, 0, 1], th), pivot: FRIDGE.pivot, t: [0, 0, 0] }] }; };

// dust front for the swap test: soft lumps filling the room in front of the camera; cover 0 to 1 sets how many lumps exist and how dense they are
function dustFront(cover) { if (cover <= 0) return []; const r = rng(123); const out = []; const N = 2200;
  for (let i = 0; i < N; i++) { const x = -1.45 + 2.9 * r(), yf = r(), z = 0.8 - 3.75 * r(), s = 0.12 + 0.2 * r(), tone = 0.82 + 0.3 * r(), o = 0.25 + 0.3 * r(), born = r();
    const top = FLOOR + (CEIL - FLOOR) * Math.min(1, cover * 1.6); const y = FLOOR + (CEIL - FLOOR) * yf; if (y > top + 0.2 * (r() - 0.5)) continue; if (born > cover * cover) continue;
    out.push([x, y, z, s, s * 0.75, s, o * cover, 0.66 * tone, 0.59 * tone, 0.5 * tone]); }
  return out; }
const strip = (key, name, caption, times, fn) => ({ key, name, caption, frames: times.map(t => ({ label: `t = ${t.toFixed(2)} s`, p: fn(t) })) });
const PIECECAM = { pos: [0.1, -0.1, -0.9], look: [0.15, 0.55, -2.3], fov: 50 };
const HOLECAM = { pos: [0.15, -0.55, -0.95], look: [0.15, CEIL, -2.4], fov: 60 };
const gone = (extra = {}) => ({ box: SLAB.box, boxNoise: RAG, pieces: [{ q: [0, 0, 0, 1], pivot: [0, 0, 0], t: [0, -50, 0] }], ...extra });
const BACKING = { pos: [0.15, CEIL + 0.34, SLAB.centre[2]], rot: [Math.PI / 2, 0, 0], size: [1.0, 1.2], rows: 4, color: [74, 66, 57], rough: 0.02, step: 0.12, sides: [1.0, 0.6, 1.2], sidesPos: [0.15, CEIL + 0.34, SLAB.centre[2]] };
const HOLELAMP = { pos: [-0.3, 0.8, -1.7], intensity: 1.1, color: [1.0, 0.7, 0.42], splatGain: [0, 0, 0], k: 3 };

const items = [
  { key: "0", name: "0 Plain Room", caption: "0 plain room, nothing changed (reference)", frames: [{ label: "", p: { cam: CAM } }] },
  strip("1", "1 Ceiling Slab Falls As One Body", "1 ceiling slab with lamp falls and flips as one rigid body (dyno world modifier)", [0, 0.15, 0.45, 0.8, 1.5], (t) => ({ cam: CAM, group: slabGroup(t) })),
  { key: "1r", name: "1r Three Routes Same Moment", caption: "1r same moment (t = 0.30 s) by three routes: A dyno modifier, B second SplatMesh, C skinning with one bone", frames: ["A", "B", "C"].map(route => ({ label: `route ${route}`, p: { cam: CAM, route, group: slabGroup(0.3, { boxNoise: 0 }) } })) },
  { key: "2", name: "2 Hole Left Behind", caption: "2 looking up into the hole: raw, with straddling splats faded, with a rough stone mesh recess behind (close and from the room)", frames: [
    { label: "raw hole", p: { cam: HOLECAM, group: gone() } },
    { label: "edge splats faded", p: { cam: HOLECAM, group: gone({ restEdge: true }) } },
    { label: "stone mesh behind", p: { cam: HOLECAM, group: gone(), backing: BACKING, lamp: HOLELAMP, fill: { hemi: 0.3, amb: 0.15 } } },
    { label: "stone mesh behind, room view", p: { cam: CAM, group: gone(), backing: BACKING, lamp: HOLELAMP, fill: { hemi: 0.3, amb: 0.15 } } }] },
  strip("3a", "3a Slab In Pieces Plain Cut", "3a slab cut by three noisy planes into pieces, each with its own motion, no edge treatment", [0.12, 0.3, 0.5, 0.85, 1.6], (t) => ({ cam: CAM, group: piecesGroup(t) })),
  strip("3b", "3b Slab In Pieces Edges Shrunk And Faded", "3b same pieces, splats near the cuts shrunk and faded", [0.12, 0.3, 0.5, 0.85, 1.6], (t) => ({ cam: CAM, group: piecesGroup(t, { edgeMode: 3, restEdge: true }) })),
  { key: "3c", name: "3c Pieces Close Up Plain Against Shrunk Against Faded", caption: "3c close view of the falling pieces at t = 0.42 s: plain cut, edge splats shrunk, edge splats shrunk and faded", frames: [
    { label: "plain cut", p: { cam: PIECECAM, group: piecesGroup(0.42) } },
    { label: "edges shrunk", p: { cam: PIECECAM, group: piecesGroup(0.42, { edgeMode: 1 }) } },
    { label: "edges shrunk and faded", p: { cam: PIECECAM, group: piecesGroup(0.42, { edgeMode: 3, restEdge: true }) } }] },
  strip("4", "4 Mesh Stone Blocks Drop", "4 eight mesh stone blocks: gravity, one bounce, rest; warm point light; blob shadows by darkening floor splats", [0.35, 0.7, 1.0, 1.4, 2.4], (t) => { const b = blocksAt(t); return { cam: BLOCKCAM, blocks: b.blocks, shadows: b.shadows, lamp: LAMP, fill: FILL }; }),
  { key: "4s", name: "4s Blocks At Rest Floor Contact And Shadow Routes", caption: "4s blocks at rest: untreated; floor splats at the foot of each block shrunk; plus contact shadows painted on floor splats; plus shadow map on a hidden plane", frames: [
    { label: "untreated", p: (() => { const b = blocksAt(3); return { cam: BLOCKCAM, blocks: b.blocks, lamp: LAMP, fill: FILL }; })() },
    { label: "floor splats shrunk at each block", p: (() => { const b = blocksAt(3, BLOCKS, { shadow: 0 }); return { cam: BLOCKCAM, blocks: b.blocks, shadows: b.shadows, lamp: LAMP, fill: FILL }; })() },
    { label: "shrunk, contact shadows on floor splats", p: (() => { const b = blocksAt(3); return { cam: BLOCKCAM, blocks: b.blocks, shadows: b.shadows, lamp: LAMP, fill: FILL }; })() },
    { label: "shrunk, contact shadows, shadow map plane", p: (() => { const b = blocksAt(3); return { cam: BLOCKCAM, blocks: b.blocks, shadows: b.shadows, shadowPlane: { y: FLOOR + 0.03, opacity: 0.45 }, lamp: LAMP, fill: FILL }; })() }] },
  strip("5a", "5a Crack By Darkening Wall Splats", "5a crack grown by darkening wall splats near line segments (world colour modifier)", [0.2, 0.5, 0.8, 1.1, 1.6], (t) => ({ cam: CRACKCAM, cracks: cracks(t) })),
  strip("5b", "5b Crack As Added Thin Splats", "5b same crack as thin dark splats added in front of the wall", [0.2, 0.5, 0.8, 1.1, 1.6], (t) => ({ cam: CRACKCAM, particles: crackSplats(t) })),
  strip("6", "6 Sand Stream And Dust Puff As Splats", "6 sand stream, heap and dust puff as extra splats (sorted with the room by Spark); mesh block lands", [0.25, 0.6, 0.85, 1.3, 2.2], (t) => dustFrame(t)),
  { key: "6x", name: "6x Dust Ordering Splats Versus Sprites", caption: "6x ordering check at t = 1.30 s: dust as splats (left) against dust as three.js sprites (right)", frames: [{ label: "dust as splats", p: dustFrame(1.3) }, { label: "dust as sprites", p: dustFrame(1.3, true) }] },
  strip("7a", "7a Whole Room Tremor", "7a every splat displaced by a travelling wave, about 2 cm peak", [0, 0.03, 0.06], (t) => ({ cam: CAM, tremor: { amp: t === 0 ? 0 : 0.015, t } })),
  strip("7b", "7b Fridge Topples", "7b tall object (fridge) topples about its base edge", [0, 0.5, 0.8, 1.0, 1.4], (t) => ({ cam: CAM, group: fridgeAt(t) })),
  { key: "8", name: "8 Swap Under Dust", caption: "8 swap route: tremor and rising splat dust over the untouched room, room state swapped at full cover, dust thins over the after state (hole with stone recess, mesh blocks at rest)", diffPair: [2, 3], frames: (() => {
    const before = (c, t) => ({ cam: CAM, tremor: { amp: 0.015, t }, particles: dustFront(c) });
    const after = (c) => { const b = blocksAt(3); return { cam: CAM, group: gone(), backing: BACKING, blocks: b.blocks, shadows: b.shadows, lamp: LAMP, fill: FILL, particles: dustFront(c) }; };
    return [{ label: "before, tremor", p: before(0, 0.03) }, { label: "before, dust rising", p: before(0.4, 0.06) }, { label: "before, full cover", p: before(1, 0.09) }, { label: "after, full cover (swapped)", p: after(1) }, { label: "after, dust thinning", p: after(0.4) }, { label: "after, dust nearly gone", p: after(0.2) }]; })() },
].filter(s => !ONLY || ONLY.includes(s.key));
if (ONLY) items.sort((a, b) => ONLY.indexOf(a.key) - ONLY.indexOf(b.key));       // render in the order asked for
if (process.env.FRAMES) { const fr = process.env.FRAMES.split(",").map(Number); for (const it of items) it.frames = it.frames.filter((_, i) => fr.includes(i)); }   // drafts: only some frames of each strip

const { srv, browser, page, logs, waited } = await openPage(W, H);
const init = await page.evaluate((o) => window.init(o), { url: `/splats/${FILE}.spz`, width: W, height: H });
console.log(`waited ${waited.toFixed(0)} s for the other agent; init`, JSON.stringify(init));
const resFile = `${OUT}/results.json`; const results = fs.existsSync(resFile) ? JSON.parse(fs.readFileSync(resFile, "utf8")) : { items: {} };
Object.assign(results, { file: FILE, width: W, height: H, init });
if (!ONLY || ONLY.includes("stats")) { results.slabStats = await page.evaluate((b) => window.boxStats(b), SLAB.box); results.wallStats = await page.evaluate((b) => window.boxStats(b), [[1.4, -0.3, -1.0], [1.55, 0.4, -0.2]]); console.log("slab", JSON.stringify(results.slabStats), "wall", JSON.stringify(results.wallStats)); }
for (const it of items) {
  const tiles = [], times = [];
  for (const f of it.frames) {
    const r = await page.evaluate((p) => window.drawFrame(p), f.p); times.push(r);
    let img = sharp(Buffer.from(await page.evaluate(() => window.canvasPng()), "base64"));
    if (f.label) { const fs2 = Math.round(H / 30); img = img.composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${fs2 * 2}"><rect x="0" y="0" width="${f.label.length * fs2 * 0.62 + fs2}" height="${fs2 * 1.7}" fill="#000" opacity="0.6"/><text x="${fs2 / 2}" y="${fs2 * 1.2}" font-family="DejaVu Sans, Arial, sans-serif" font-size="${fs2}" fill="#fff">${f.label}</text></svg>`), left: 0, top: 0 }]); }
    tiles.push(await img.png().toBuffer());
  }
  let diff; if (it.diffPair && tiles.length > Math.max(...it.diffPair)) { const [a, b] = await Promise.all(it.diffPair.map(i => sharp(tiles[i]).removeAlpha().raw().toBuffer())); let sum = 0, mx = 0; const skip = Math.round(H / 30) * 2 * W * 3; /* the label band at the top is left out */ for (let i = skip; i < a.length; i++) { const d = Math.abs(a[i] - b[i]); sum += d; if (d > mx) mx = d; } diff = [+(sum / (a.length - skip)).toFixed(3), mx]; console.log("mean and largest absolute difference (0 to 255) between the two full-cover frames:", diff); }
  else if (it.key === "1r") { const raw = await Promise.all(tiles.map(b => sharp(b).removeAlpha().raw().toBuffer())); diff = raw.slice(1).map(r => { let sum = 0; for (let i = 0; i < r.length; i++) sum += Math.abs(r[i] - raw[0][i]); return +(sum / r.length).toFixed(3); }); console.log("mean absolute difference (0 to 255) of routes B and C against route A:", diff); }
  const n = tiles.length, file = `${PREFIX} ${it.name} - ${W * n}x${H}.jpg`;
  for (const old of fs.readdirSync(OUT)) if (old.startsWith(`${PREFIX} ${it.name} - `)) fs.unlinkSync(`${OUT}/${old}`);
  await sharp({ create: { width: W * n, height: H, channels: 3, background: "#000" } }).composite(tiles.map((b, i) => ({ input: b, left: i * W, top: 0 }))).jpeg({ quality: 92 }).toFile(`${OUT}/${file}`);
  results.items[it.key] = { file, caption: it.caption, diffAgainstFirst: diff, frames: it.frames.map((f, i) => ({ label: f.label, totalS: +(times[i].totalMs / 1000).toFixed(2), updateS: +(times[i].updateMs / 1000).toFixed(2), drawS: +(times[i].drawMs / 1000).toFixed(2), activeSplats: times[i].activeSplats, particles: times[i].particles })), when: new Date().toLocaleString("en-GB", { timeZone: "America/Boise" }) + " MT" };
  console.log(it.key.padEnd(3), times.map(t => (t.totalMs / 1000).toFixed(2) + "s").join(" "), "active", times.at(-1).activeSplats, "particles", times.at(-1).particles);
  fs.writeFileSync(resFile, JSON.stringify(results, null, 2));
}
results.pageLogs = logs.filter(l => !/404/.test(l)); fs.writeFileSync(resFile, JSON.stringify(results, null, 2));
if (results.pageLogs.length) console.log("page logs:\n" + results.pageLogs.join("\n").slice(0, 4000));
await browser.close(); srv.close();
