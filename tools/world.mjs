#!/usr/bin/env node
// npm run world  (kit/05-ARCHITECTURE.md, The helper commands; kit/08-BUILD-ORDER.md, Phase 0, step 12)
//
// Checks world/ against config/showcase.json and draws the plan of the route from the data.
//   1. The sha256 of world/inventory.json and world/layout.json equals the config's.
//   2. Every unit in `units` has its area in the layout.
//   3. Every view in `views` that names a camera of the layout has that camera there.
//   4. walk.measured: the lengths and times are worked out again from the layout's path points.
//   5. The plan: drawn from world/layout.json alone, never over a picture, as plan.svg.
//
// A mismatch is never mended by hand: world/ changes only by addendum, so the command prints the
// line that goes to the manager. Nothing here edits world/ or the config.
//
// Outputs: out/work/world/check.txt, world.json (the numbers and the record), plan.svg.

import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { cpus, hostname } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'out', 'work', 'world');
const quiet = process.argv.includes('--quiet');

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');
const readJson = (rel) => JSON.parse(readFileSync(join(ROOT, rel), 'utf8'));

const config = readJson('config/showcase.json');
const lines = [];
const failures = [];
const pass = (text) => lines.push(`PASS  ${text}`);
const note = (text) => lines.push(`NOTE  ${text}`);
const fail = (text) => { lines.push(`FAIL  ${text}`); failures.push(text); };

// 1. The two files against the config.
const files = {};
for (const which of ['inventory', 'layout']) {
  const entry = config.world?.[which];
  if (!entry?.path || !entry?.sha256) { fail(`config world.${which} has no path or no sha256`); continue; }
  let buf;
  try { buf = readFileSync(join(ROOT, entry.path)); } catch { fail(`${entry.path} is missing`); continue; }
  const got = sha256(buf);
  files[which] = { path: entry.path, sha256: got, bytes: buf.length };
  if (got === entry.sha256) pass(`${entry.path}: sha256 equals world.${which}.sha256 (${got.slice(0, 12)}..., ${buf.length} bytes)`);
  else fail(`${entry.path}: sha256 is ${got}, world.${which}.sha256 is ${entry.sha256}`);
}

const layout = readJson(config.world.layout.path);
const inventory = readJson(config.world.inventory.path);
const areas = new Map(layout.areas.map((a) => [String(a.id), a]));

// 2. Every unit has its area.
for (const [unit, u] of Object.entries(config.units)) {
  const id = String(u.area);
  if (id === 'all') { note(`unit ${unit}: area "all" (it is carried through every area; no area of its own)`); continue; }
  const area = areas.get(id);
  if (!area) { fail(`unit ${unit}: its area "${id}" is not in ${config.world.layout.path}`); continue; }
  if (area.unit === unit) pass(`unit ${unit}: area ${id}, "${area.name}"`);
  else note(`unit ${unit}: stands in area ${id}, "${area.name}", which is the area of unit ${area.unit}`);
}
for (const area of layout.areas) {
  if (area.unit && !config.units[area.unit]) fail(`area ${area.id}, "${area.name}": its unit "${area.unit}" is not in units`);
}

// 3. Every view has its camera.
// How a key of the config names a camera of the layout (kit/06-ASSETS.md: S13 and S13b are keyed
// 13a and 13b there; the scene pictures S01 to S12 are the layout's P01 to P12; LOOK is LOOK).
const layoutCameraId = (key) => {
  if (key === 'S13') return '13a';
  if (key === 'S13b') return '13b';
  const m = /^S(\d\d)$/.exec(key);
  return m ? `P${m[1]}` : key;
};
const cameras = new Map();
for (const area of layout.areas) for (const cam of area.cameras ?? []) cameras.set(String(cam.picture), { ...cam, area: String(area.id) });
const isVec3 = (v) => Array.isArray(v) && v.length === 3 && v.every((n) => Number.isFinite(n));
const viewCameras = {};
for (const [name, view] of Object.entries(config.views)) {
  const m = /^world\/layout\.json, the camera of (\S+)$/.exec(String(view.camera));
  if (!m) { note(`view ${name}: its camera is placed by the Builder, not given by the layout ("${String(view.camera).slice(0, 70)}...")`); continue; }
  const key = m[1];
  if (!config.keys[key] && !(config.keysPending ?? {})[key]) fail(`view ${name}: names the camera of ${key}, which is neither in keys nor in keysPending`);
  const cam = cameras.get(layoutCameraId(key));
  if (!cam) { fail(`view ${name}: the layout has no camera for ${key} (looked for "${layoutCameraId(key)}")`); continue; }
  if (!isVec3(cam.p) || !isVec3(cam.look_at) || !Number.isFinite(cam.vfov_deg)) { fail(`view ${name}: the camera of ${key} lacks p, look_at or vfov_deg`); continue; }
  viewCameras[name] = { key, layoutCamera: layoutCameraId(key), area: cam.area, p: cam.p, look_at: cam.look_at, vfov_deg: cam.vfov_deg };
  const unitArea = config.units[view.unit]?.area;
  const where = String(unitArea) === cam.area ? `area ${cam.area}` : `area ${cam.area} (the unit's own area is ${unitArea})`;
  pass(`view ${name}: the camera of ${key} is in the layout as "${layoutCameraId(key)}", ${where}, ${cam.vfov_deg} degrees high`);
}
for (const [key, k] of Object.entries(config.keys)) {
  if (!/^(S\d\d|S13b|LOOK)$/.test(key)) continue;
  if (!cameras.get(layoutCameraId(key))) note(`key ${key}: the layout holds no camera for it`);
}

// 4. walk.measured, worked out again from the path points.
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const pathLength = (pts) => pts.slice(1).reduce((sum, p, i) => sum + dist(pts[i].p, p.p), 0);
const stopSeconds = (pts) => pts.reduce((sum, p) => sum + (p.stop_s ?? 0), 0);
const perArea = layout.areas.map((a) => ({ id: String(a.id), unit: a.unit, name: a.name, points: (a.path ?? []).length, metres: pathLength(a.path ?? []), stopSeconds: stopSeconds(a.path ?? []) }));
const wayIn = perArea.filter((a) => a.unit !== 'escape');
const escape = perArea.filter((a) => a.unit === 'escape');
const sum = (list, f) => list.reduce((s, a) => s + f(a), 0);
const walk = config.walk;
const got = {
  wayInM: sum(wayIn, (a) => a.metres),
  wayInStops: sum(wayIn, (a) => a.stopSeconds),
  sideRoomM: sum(wayIn.filter((a) => a.unit === 'treasury'), (a) => a.metres),
  escapeM: sum(escape, (a) => a.metres),
  escapeStops: sum(escape, (a) => a.stopSeconds),
};
got.wayInSeconds = Math.round(got.wayInM / walk.walkSpeedMps) + got.wayInStops;
got.escapeSeconds = Math.round(got.escapeM / walk.walkSpeedMps) + got.escapeStops;
got.wholeSeconds = got.wayInSeconds + got.escapeSeconds;
got.escapeRunSeconds = Math.round(got.escapeM / walk.runSpeedMps) + got.escapeStops;
const want = walk.measured ?? {};
const compare = (key, value, digits) => {
  const rounded = Number(value.toFixed(digits));
  if (want[key] === undefined) return fail(`walk.measured.${key} is not in the config`);
  if (rounded === want[key]) pass(`walk.measured.${key}: the config says ${want[key]}, the layout gives ${value.toFixed(2)}`);
  else fail(`walk.measured.${key}: the config says ${want[key]}, the layout gives ${value.toFixed(2)} (${rounded} when rounded the same way)`);
};
compare('wayInM', got.wayInM, 0);
compare('sideRoomM', got.sideRoomM, 1);
compare('escapeM', got.escapeM, 0);
compare('wayInSeconds', got.wayInSeconds, 0);
compare('escapeSeconds', got.escapeSeconds, 0);
compare('wholeSeconds', got.wholeSeconds, 0);
compare('escapeRunSeconds', got.escapeRunSeconds, 0);
const floorSeconds = (walk.minPlayMinutes ?? 0) * 60;
note(`the walk's length: ${got.wholeSeconds} s at walk.walkSpeedMps with the layout's planned stops (${got.wayInStops + got.escapeStops} s of stops); walk.minPlayMinutes asks ${floorSeconds} s of the performer's whole play. Reported, never failed: it is measured on the blockout in Phase 2.`);

// What the layout holds, counted.
const counts = {
  areas: layout.areas.length,
  solids: sum(layout.areas, (a) => (a.solids ?? []).length),
  fires: sum(layout.areas, (a) => (a.fires ?? []).length),
  firesByUnit: Object.fromEntries(layout.areas.map((a) => [a.unit, (a.fires ?? []).length])),
  firesOnPlannedPath: sum(layout.areas, (a) => (a.fires ?? []).filter((f) => f.on_planned_path).length),
  firesBurningOnArrival: sum(layout.areas, (a) => (a.fires ?? []).filter((f) => f.state === 'burning on arrival').length),
  cameras: cameras.size,
  pathPoints: sum(layout.areas, (a) => (a.path ?? []).length),
  inventoryTopKeys: Object.keys(inventory).length,
};
note(`the layout holds ${counts.areas} areas, ${counts.solids} solids, ${counts.fires} fires (${counts.firesBurningOnArrival} burning on arrival), ${counts.cameras} cameras and ${counts.pathPoints} path points`);

// 5. The plan, from the data alone: seen from above, x to the right, the way in (-z) up the page.
const PX = 12; // pixels to the metre
const MARGIN = 40;
let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
for (const a of layout.areas) {
  minX = Math.min(minX, a.bounds.min[0]); maxX = Math.max(maxX, a.bounds.max[0]);
  minZ = Math.min(minZ, a.bounds.min[2]); maxZ = Math.max(maxZ, a.bounds.max[2]);
}
const LABEL_W = 250;
const X = (x) => (MARGIN + LABEL_W + (x - minX) * PX).toFixed(1);
const Z = (z) => (MARGIN + (z - minZ) * PX).toFixed(1);
const width = Math.ceil(MARGIN * 2 + LABEL_W + (maxX - minX) * PX);
const height = Math.ceil(MARGIN * 2 + (maxZ - minZ) * PX + 30);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const svg = [];
svg.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="Georgia, serif">`);
svg.push(`<rect width="${width}" height="${height}" fill="#f4efe4"/>`);
const skipKinds = new Set(['floor', 'ceiling', 'void']);
const fillOf = { wall: '#8b7a63', rock: '#a8977c', pillar: '#6f5f48', statue: '#c79a2e', plinth: '#9d8a6a', prop: '#b9a98c', step: '#c9bca3', platform: '#c9bca3' };
for (const a of layout.areas) {
  if (a.unit === 'escape') continue; // the escape runs back through the areas above; only its path is drawn
  svg.push(`<g id="area-${esc(a.id)}">`);
  for (const s of a.solids ?? []) {
    if (skipKinds.has(s.kind) || s.overhead || s.only_in) continue;
    const [cx, , cz] = s.centre; const [sx, , sz] = s.size;
    const fill = fillOf[s.kind] ?? '#b9a98c';
    if (s.shape === 'cylinder') {
      svg.push(`<circle cx="${X(cx)}" cy="${Z(cz)}" r="${(sx / 2 * PX).toFixed(1)}" fill="${fill}"/>`);
    } else {
      const t = (s.turn_y_deg ?? 0) * Math.PI / 180; const c = Math.cos(t), n = Math.sin(t);
      const corners = [[-sx / 2, -sz / 2], [sx / 2, -sz / 2], [sx / 2, sz / 2], [-sx / 2, sz / 2]]
        .map(([lx, lz]) => `${X(cx + lx * c + lz * n)},${Z(cz - lx * n + lz * c)}`).join(' ');
      svg.push(`<polygon points="${corners}" fill="${fill}"/>`);
    }
  }
  for (const f of a.fires ?? []) svg.push(`<circle cx="${X(f.p[0])}" cy="${Z(f.p[2])}" r="3.2" fill="${f.state === 'burning on arrival' ? '#d9480f' : '#f08c00'}"/>`);
  const labelZ = (a.bounds.min[2] + a.bounds.max[2]) / 2;
  svg.push(`<text x="${MARGIN}" y="${Z(labelZ)}" font-size="15" fill="#3b3226">${esc(a.name)}</text>`);
  svg.push('</g>');
}
for (const a of layout.areas) {
  const pts = (a.path ?? []).map((p) => `${X(p.p[0])},${Z(p.p[2])}`).join(' ');
  if (!pts) continue;
  const escapeRun = a.unit === 'escape';
  svg.push(`<polyline points="${pts}" fill="none" stroke="${escapeRun ? '#1c7ed6' : '#2b8a3e'}" stroke-width="${escapeRun ? 1.4 : 2}"${escapeRun ? ' stroke-dasharray="5 4"' : ''}/>`);
}
svg.push(`<text x="${MARGIN}" y="${height - 16}" font-size="12" fill="#5c5140">${esc(config.name)}: the plan, drawn from ${esc(config.world.layout.path)} alone (${esc((files.layout?.sha256 ?? '').slice(0, 12))}). ${PX} px to the metre. Green: the way in. Blue, dashed: the escape. Orange: a fire.</text>`);
svg.push('</svg>');

// The record, and the files.
let commit = 'unknown';
try { commit = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim(); } catch {}
const record = {
  command: 'world',
  when: new Date().toLocaleString('en-US', { timeZone: 'America/Boise', dateStyle: 'medium', timeStyle: 'short' }) + ' MT',
  commit,
  code: { 'tools/world.mjs': sha256(readFileSync(fileURLToPath(import.meta.url))) },
  inputs: { config: sha256(readFileSync(join(ROOT, 'config/showcase.json'))), ...Object.fromEntries(Object.entries(files).map(([k, v]) => [k, v.sha256])) },
  machine: { host: hostname(), processors: cpus().length },
};
const result = { ok: failures.length === 0, failures, files, counts, walk: { config: want, layout: got, perArea }, viewCameras, record };
mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, 'plan.svg'), svg.join('\n') + '\n');
writeFileSync(join(OUT, 'world.json'), JSON.stringify(result, null, 2) + '\n');
const head = `npm run world, ${record.when}, commit ${commit}: ${failures.length === 0 ? 'green' : failures.length + ' mismatch(es)'}`;
const tail = failures.length === 0 ? [] : ['', ...failures.map((f) => `FOR THE MANAGER: ${config.name}, npm run world: ${f}. world/ changes only by addendum; nothing was mended by hand.`)];
writeFileSync(join(OUT, 'check.txt'), [head, ...lines, ...tail].join('\n') + '\n');
if (!quiet) console.log([head, ...lines, ...tail, `The plan: out/work/world/plan.svg (${width}x${height}, from the data alone).`].join('\n'));
process.exit(failures.length === 0 ? 0 : 1);
