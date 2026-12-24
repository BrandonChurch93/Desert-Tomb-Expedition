#!/usr/bin/env node
// Job 494xa (measure only), ruling 538xg item 5: what is drawn although it is not in view, seen from the Gallery's
// entry door facing north, and what each such thing costs.
// The same fresh page and the same place as seeded-view.mjs: the software headset session (iwer, Quest 3, both eyes),
// the wearer put just inside the door from the Key Room (layout.json: door centre [0, -2.5, -70.2]) by the page's own
// test call sessionPlace, looking level down the hall at the doorway to the Burial Chamber (z -104.5). Nothing is
// walked. When the deferred loads are done the view is held for DTE_VIEW_S seconds (marks view_start, view_end).
// Then the scene is read by code (run-with-probe.mjs with DTE_SCENE_HOOK=1 hands the three.js scene and renderer to
// the page's window.__P494_SCENE__):
//   1. every object the renderer draws in this view is listed with its name, its unit, its triangles and whether it
//      is set never to be culled (frustumCulled false) and whether its bounds touch the view at all;
//   2. the candidates are the drawn objects that are set never to be culled, the drawn objects whose bounds do not
//      touch the view, and the drawn objects whose name matches the lead's list (DTE_SWEEP_NAMES, a regular expression);
//      objects of one name are one candidate;
//   3. each candidate in turn is taken out of the drawing for DTE_SWEEP_S seconds and put back for DTE_SWEEP_S
//      seconds (its layer mask is set to 0 and restored: nothing of the game is edited, the object is not removed);
//      the renderer's own counts of draw calls and triangles are read in both states, and the frames of both states
//      lie between the marks hold_start:sw<i>h / hold_end:sw<i>h (hidden) and hold_start:sw<i>s / hold_end:sw<i>s
//      (shown), so that run-with-probe.mjs gives the frame and GPU time of each (summary.holds).
// With DTE_SWEEP_S=0 each state is held for six frames only: the counts, no times (software drawing).
// The renderer's counters are running totals in this game; the tool reads them frame by frame (see info below).
// Usage: DTE_SCENE_HOOK=1 node tools/measure-494xa/run-with-probe.mjs <label> tools/measure-494xa/sweep-view.mjs <controller|hand>
// Writes out/work/494xa-sweep-<label>.json and prints "SWEEP | ...". Draws nothing on any picture. Not a physical Quest.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openEmulator, wearer } from '../lib/emulator.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const config = JSON.parse(readFileSync(join(ROOT, 'config', 'showcase.json'), 'utf8'));
const kind = process.argv[2] === 'hand' ? 'hand' : 'controller';
const [ax, az] = (process.env.DTE_VIEW_AT || '0,-71.0').split(/[,:]/).map(Number);
const [tx, tz] = (process.env.DTE_VIEW_TO || '0,-104.5').split(/[,:]/).map(Number);
const holdS = Number(process.env.DTE_VIEW_S || 15);
const sweepS = Number(process.env.DTE_SWEEP_S || 0);
const NAMES = process.env.DTE_SWEEP_NAMES || 'small_scorpions|trap_darts|lit_air_glow|standing_brazier|gilded_tomb_door|keyroom_gears';
const maxCand = Number(process.env.DTE_SWEEP_MAX || 80);
const label = process.env.DTE_SWEEP_LABEL || 'view';
const out = { kind, at: [ax, az], to: [tx, tz], holdS, sweepS, names: NAMES };
const e = await openEmulator({ tier: 'rough' });
const w = wearer(e, config);
const page = e.page;
const now = () => page.evaluate(() => performance.now());
const mark = (l) => page.evaluate((x) => window.__P494__ && window.__P494__.mark(x), l);
const pending = () => page.evaluate(() => (window.__DTE__.deferredLoadStatus() || []).filter((d) => d.triggered && !d.ready).map((d) => d.id));

// ---- in the page: the list of what is drawn ----
const collect = (namesSrc) => {
  const S = window.__P494_SCENE__; if (!S || !S.renderers.length) return { error: 'no scene hook in the page' };
  const r = S.renderers[S.renderers.length - 1];
  const cam = r.xr && r.xr.isPresenting ? r.xr.getCamera() : null;
  if (!cam) return { error: 'no headset camera' };
  const names = new RegExp(namesSrc);
  // the six planes of the view the renderer culls with (the same arithmetic as the library's Frustum)
  const m = cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse).elements;
  const planes = [[m[3] - m[0], m[7] - m[4], m[11] - m[8], m[15] - m[12]], [m[3] + m[0], m[7] + m[4], m[11] + m[8], m[15] + m[12]], [m[3] + m[1], m[7] + m[5], m[11] + m[9], m[15] + m[13]], [m[3] - m[1], m[7] - m[5], m[11] - m[9], m[15] - m[13]], [m[3] - m[2], m[7] - m[6], m[11] - m[10], m[15] - m[14]], [m[3] + m[2], m[7] + m[6], m[11] + m[10], m[15] + m[14]]]
    .map((p) => { const l = Math.hypot(p[0], p[1], p[2]) || 1; return p.map((x) => x / l); });
  const touches = (c, rad) => planes.every((p) => p[0] * c.x + p[1] * c.y + p[2] * c.z + p[3] >= -rad);
  const store = (window.__P494_SWEEP__ = { objs: [], renderer: r }); const rows = [];
  let renderables = 0; let neverCulledNotDrawn = 0;
  const missed = [];
  const visit = (o, vis, path, unit, si) => {
    const v = vis && o.visible !== false;
    const ud = o.userData || {};
    const u = (typeof ud.unit === 'string' && ud.unit) || unit;
    const p = o.name ? path.concat(o.name) : path;
    if (o.isMesh || o.isPoints || o.isLine || o.isSprite) {
      renderables++;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      const matOk = mats.some((x) => x && x.visible !== false);
      const layerOk = o.layers.test(cam.layers);
      let inView = null;
      try {
        if (o.isSprite) { const c = o.position.clone().set(0, 0, 0).applyMatrix4(o.matrixWorld); inView = touches(c, 0.7071067811865476 * o.matrixWorld.getMaxScaleOnAxis()); }
        else {
          const g = o.geometry;
          if (o.isInstancedMesh && o.count > 0 && g) {
            if (!g.boundingSphere) g.computeBoundingSphere();
            const mm = o.matrixWorld.clone(); inView = false;
            for (let k = 0; k < o.count && !inView; k++) { o.getMatrixAt(k, mm); mm.premultiply(o.matrixWorld); const c = g.boundingSphere.center.clone().applyMatrix4(mm); inView = touches(c, g.boundingSphere.radius * mm.getMaxScaleOnAxis()); }
          } else if (g) {
            if (!g.boundingSphere) g.computeBoundingSphere();
            const c = g.boundingSphere.center.clone().applyMatrix4(o.matrixWorld); inView = touches(c, g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis());
          }
        }
      } catch (err) { inView = null; }
      // what the library itself tests before it draws an object: the visible chain, the layers, and the view unless frustumCulled is false
      let libView = inView;
      if (o.isInstancedMesh && o.frustumCulled) { try { if (o.boundingSphere === null) o.computeBoundingSphere(); const c = o.boundingSphere.center.clone().applyMatrix4(o.matrixWorld); libView = touches(c, o.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis()); } catch (err) { libView = inView; } }
      const drawn = v && layerOk && matOk && (o.frustumCulled === false || libView !== false) && !(o.isInstancedMesh && o.count === 0);
      if (v && layerOk && matOk && o.frustumCulled === false && !drawn) neverCulledNotDrawn++;
      // a name on the lead's list that is not drawn in this view: say why (so that a list made in another game state can be told apart)
      if (!drawn && missed.length < 200) { try { if (names.test(p.join('/'))) missed.push({ name: o.name || '', path: p.slice(-4).join('/'), unit: u || '', type: o.type, neverCulled: o.frustumCulled === false, why: !v ? 'not visible (itself or a parent is switched off)' : !layerOk ? 'not on a layer the camera draws' : !matOk ? 'its material is switched off' : (o.isInstancedMesh && o.count === 0) ? 'instance count 0' : 'culled: its bounds do not touch the view' }); } catch (err) { /* the list of drawn things still holds */ } }
      if (drawn) {
        const g = o.geometry; let n = 0; let groups = 1;
        if (o.isSprite) n = 6; else if (g) { n = g.index ? g.index.count : (g.attributes.position ? g.attributes.position.count : 0); if (g.drawRange && Number.isFinite(g.drawRange.count)) n = Math.max(0, Math.min(n - g.drawRange.start, g.drawRange.count)); if (Array.isArray(o.material) && g.groups && g.groups.length) groups = g.groups.length; }
        const inst = o.isInstancedMesh ? o.count : 1;
        const m0 = mats[0] || {};
        store.objs.push(o);
        rows.push({ i: store.objs.length - 1, scene: si, name: o.name || '', path: p.slice(-4).join('/'), unit: u || '', part: String(ud.partId || ud.part || ''), type: o.type, instances: inst, tris: o.isMesh || o.isSprite ? Math.floor(n / 3) * inst : 0, points: o.isPoints ? n : 0, groups, neverCulled: o.frustumCulled === false, inView, mat: m0.type || '', matName: m0.name || '', transparent: !!m0.transparent, listed: names.test(p.join('/')) });
      }
    }
    for (const c of o.children) visit(c, v, p, u, si);
  };
  S.scenes.forEach((sc, si) => visit(sc, true, [], '', si));
  const x = r.info.render;
  return { scenes: S.scenes.length, renderers: S.renderers.length, renderables, drawnObjects: rows.length, neverCulledNotDrawn, info: { calls: x.calls, triangles: x.triangles, points: x.points, lines: x.lines, autoReset: r.info.autoReset }, eyes: cam.cameras ? cam.cameras.length : 1, rows, missed };
};
// The renderer's own counters are running totals in this game (info.autoReset is false and nothing resets them), so a
// count is read as the difference between two consecutive display frames: one requestAnimationFrame loop of the tool's
// own notes the totals once a frame (the emulated headset draws its frames from the same loop). Nothing of the game
// is changed by it. info(k) gives the median of the last k whole frames.
const ringStart = () => page.evaluate(() => {
  const r = window.__P494_SWEEP__.renderer; const R = (window.__P494_RING__ = { n: 0, last: null, d: [] });
  const tick = () => { const x = r.info.render; const cur = [x.calls, x.triangles, x.points, x.frame]; if (R.last) { R.d.push(cur.map((v, i) => v - R.last[i])); if (R.d.length > 256) R.d.shift(); } R.last = cur; R.n++; window.requestAnimationFrame(tick); };
  window.requestAnimationFrame(tick); return true;
});
const ringN = () => page.evaluate(() => window.__P494_RING__.n);
const info = (k = 4) => page.evaluate((kk) => {
  const d = window.__P494_RING__.d.slice(-kk); const med = (i) => { const s = d.map((x) => x[i]).sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : null; };
  const span = (i) => { const s = d.map((x) => x[i]); return s.length ? [Math.min(...s), Math.max(...s)] : null; };
  return { frames: d.length, calls: med(0), triangles: med(1), points: med(2), renders: med(3), callsSpan: span(0), trianglesSpan: span(1) };
}, k);
// one state of the sweep: with a time, hold it that long and read the frames of the hold (at most 200); without, wait for
// six whole frames and read the last four
const state = async (s) => {
  const n0 = await ringN();
  if (s > 0) { const h0 = await now(); while ((await now()) - h0 < s * 1000) await e.step(120, 4); const n = (await ringN()) - n0; return info(Math.max(1, Math.min(200, n - 2))); }
  let guard = 0; while ((await ringN()) - n0 < 6 && guard++ < 400) await e.step(4, 4);
  return info(4);
};
const hide = (idx) => page.evaluate((list) => { for (const i of list) { const o = window.__P494_SWEEP__.objs[i]; if (o.__m494 === undefined) { o.__m494 = o.layers.mask; o.layers.mask = 0; } } return true; }, idx);
const show = (idx) => page.evaluate((list) => { for (const i of list) { const o = window.__P494_SWEEP__.objs[i]; if (o.__m494 !== undefined) { o.layers.mask = o.__m494; delete o.__m494; } } return true; }, idx);

// the file is written after the list and after every candidate, so that a run that meets its limit leaves what it reached
const save = () => { try { mkdirSync(join(ROOT, 'out', 'work'), { recursive: true }); writeFileSync(join(ROOT, 'out', 'work', `494xa-sweep-${label}.json`), JSON.stringify(out)); } catch (err) { console.log('SWEEP file not written: ' + err.message); } };
let failed = null;
try {
  let r = await e.enter();
  out.session = { presenting: r.presenting, eyes: r.eyes };
  await w.setHead([0, 1.6, 0], 0);
  await e.step(1);
  out.placed = await page.evaluate(([x, z]) => window.__DTE__.sessionPlace(x, z, 0), [ax, az]);
  await e.step(1);
  if (kind === 'hand') await w.setMode('hand', { left: true });
  await w.lookAt([tx, 0, tz]);
  await e.step(1);
  const t0 = await now();
  // Until nothing is loading, and then five seconds more; at most 600 s.
  let quiet = null;
  while ((await now()) - t0 < 600000) {
    await e.step(60, 4);
    const p = await pending();
    if (p.length) { quiet = null; continue; }
    if (quiet === null) quiet = await now();
    if ((await now()) - quiet >= 5000) break;
  }
  out.loadWaitS = Math.round((await now()) - t0) / 1000;
  out.pendingAtHold = await pending();
  r = await e.report();
  out.atHold = await page.evaluate(() => { const s = window.__DTE__.state(); return { area: String(s.areaId), state: s.stateId, x: s.walker.x, z: s.walker.z, yaw: s.walker.yaw }; });
  out.roomVisibility = await page.evaluate(() => { try { return window.__DTE__.roomVisibility(); } catch (err) { return String(err); } });
  await mark('view_start');
  const h0 = await now();
  while ((await now()) - h0 < holdS * 1000) await e.step(120, 4);
  await mark('view_end');
  out.heldS = Math.round((await now()) - h0) / 1000;

  // ---- the list ----
  await e.step(4, 4);
  const list = await page.evaluate(collect, NAMES);
  if (list.error) throw new Error(list.error);
  out.list = { ...list, rows: undefined, missed: undefined };
  out.listedNotDrawn = list.missed || [];
  out.rows = list.rows;
  // candidates: one per name
  const cand = new Map();
  for (const row of list.rows) {
    if (!(row.neverCulled || row.inView === false || row.listed)) continue;
    const key = (row.name || row.path || row.type) + (row.unit ? ' [' + row.unit + ']' : '');
    const c = cand.get(key) || { key, idx: [], objects: 0, tris: 0, points: 0, groups: 0, neverCulled: 0, outOfView: 0, listed: 0, types: new Set(), mats: new Set() };
    c.idx.push(row.i); c.objects++; c.tris += row.tris; c.points += row.points; c.groups += row.groups; if (row.neverCulled) c.neverCulled++; if (row.inView === false) c.outOfView++; if (row.listed) c.listed++; c.types.add(row.type + (row.instances > 1 ? ' x' + row.instances : '')); c.mats.add(row.mat + (row.transparent ? ' (transparent)' : ''));
    cand.set(key, c);
  }
  const cands = [...cand.values()].map((c) => ({ ...c, types: [...c.types], mats: [...c.mats] }));
  out.candidatesFound = cands.length;
  out.sweep = [];
  save();
  await ringStart();
  const base0 = await state(sweepS);
  out.baseInfo = base0;
  save();
  let gi = 0;
  for (const c of cands.slice(0, maxCand)) {
    await hide(c.idx);
    await e.step(8, 4);
    await mark('hold_start:sw' + gi + 'h'); const hid = await state(sweepS); await mark('hold_end:sw' + gi + 'h');
    await show(c.idx);
    await e.step(8, 4);
    await mark('hold_start:sw' + gi + 's'); const shown = await state(sweepS); await mark('hold_end:sw' + gi + 's');
    out.sweep.push({ g: gi, key: c.key, objects: c.objects, neverCulled: c.neverCulled, outOfView: c.outOfView, listed: c.listed, types: c.types, mats: c.mats, listTris: c.tris, listPoints: c.points, listCallsPerEye: c.groups, callsShown: shown.calls, callsHidden: hid.calls, trisShown: shown.triangles, trisHidden: hid.triangles, pointsShown: shown.points, pointsHidden: hid.points, framesShown: shown.frames, framesHidden: hid.frames, callsSpanShown: shown.callsSpan, callsSpanHidden: hid.callsSpan, trisSpanShown: shown.trianglesSpan, trisSpanHidden: hid.trianglesSpan });
    gi++;
    save();
  }
  // all candidates out at once, and back
  const all = cands.flatMap((c) => c.idx);
  if (all.length) {
    await hide(all); await e.step(8, 4);
    await mark('hold_start:swALLh'); const hid = await state(sweepS); await mark('hold_end:swALLh');
    await show(all); await e.step(8, 4);
    await mark('hold_start:swALLs'); const shown = await state(sweepS); await mark('hold_end:swALLs');
    out.sweepAll = { objects: all.length, callsShown: shown.calls, callsHidden: hid.calls, trisShown: shown.triangles, trisHidden: hid.triangles, pointsShown: shown.points, pointsHidden: hid.points };
  }
  out.endInfo = await state(sweepS);
} catch (err) {
  failed = err; out.error = String((err && err.message) || err).split('\n')[0];
} finally {
  save();
  console.log(`SWEEP | ${kind} | at [${ax}, ${az}] looking to [${tx}, ${tz}] | area ${out.atHold && out.atHold.area} | load wait ${out.loadWaitS} s | held ${out.heldS} s | drawn objects ${out.list && out.list.drawnObjects} | draw calls a frame ${out.baseInfo && out.baseInfo.calls} | triangles a frame ${out.baseInfo && out.baseInfo.triangles} | renders a frame ${out.baseInfo && out.baseInfo.renders} | candidates ${out.candidatesFound} | swept ${out.sweep ? out.sweep.length : 0}${out.error ? ' | ERROR ' + out.error : ''}`);
  await e.close();
}
process.exit(failed ? 1 : 0);
