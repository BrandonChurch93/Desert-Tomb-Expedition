#!/usr/bin/env node
// Job 494xa, order 495aq task 1 (measure only, CPU, software drawing): which objects of the scene stand behind given
// pixel boxes of a record-walk frame. Run from a checkout with a built dist/ (it uses that checkout's tools/lib):
//   node <this file> --tick 16821 --size 1920x1080 --tier film --boxes "1194,71,8,62;1206,511,19,15" [--hide N] [--out file.json]
// The page is opened as tools/record-walk.mjs opens it (capture mode, scene blockout), stepped undrawn to the tick and
// drawn once. The scene and the camera are read through the listener three.js offers to developer tools
// (window.__THREE_DEVTOOLS__) and Scene.onBeforeRender; nothing of the game is changed on disk. For each box: every
// visible drawable whose projected bounding box meets the box, smallest first; then (--hide N) the N smallest are
// hidden one at a time, the frame is drawn again and the change inside the box is measured.
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { writeFileSync } from 'node:fs';
const lib = (f) => import(pathToFileURL(resolve(process.cwd(), 'tools/lib', f)).href);
const { launch } = await lib('browser.mjs');
const { serveDist } = await lib('serve.mjs');
const { codeHash } = await lib('record.mjs');
const { args, parseSize } = await lib('session.mjs');
const a = args(process.argv.slice(2));
const size = parseSize(a.size || '1920x1080', null); const tier = String(a.tier || 'film'); const tickWanted = Number(a.tick);
const boxes = String(a.boxes).split(';').map((s) => s.split(',').map(Number));
const hideN = Number(a.hide ?? 0); const draws = Number(a.draws ?? 1);
const HOOK = "(() => { const T = new EventTarget(); const S = window.__P494_SCENE__ = { scenes: [], renderers: [], calls: [] }; T.addEventListener('observe', (ev) => { const d = ev.detail; if (d && d.isScene) { S.scenes.push(d); } else if (d && d.isWebGLRenderer) S.renderers.push(d); }); window.__THREE_DEVTOOLS__ = T; })();\n";
const code = codeHash();
const server = await serveDist({ ensureFresh: false, code });
const b = await launch({ width: Math.min(size.width, 1920), height: Math.min(size.height, 1080), extraArgs: [] });
const page = b.page; const out = { tick: tickWanted, size, tier, boxes, code };
const call = (name, ...aa) => page.evaluate(([n, x]) => window.__DTE__[n](...x), [name, aa]);
try {
  await page.addInitScript({ content: HOOK });
  await page.goto(`${server.url}?mode=capture&tier=${tier}&scene=blockout`);
  await page.evaluate(() => window.__DTE__.ready);
  await call('setFormat', size.width, size.height, 60);
  let tick = (await call('state')).tick; const first = tickWanted - (draws - 1);
  while (tick < first) { const n = Math.min(600, first - tick); await call('step', n); tick += n; }
  // Watch every render call of the draw: which scene, which camera.
  await page.evaluate(() => { const S = window.__P494_SCENE__; S.scenes.forEach((sc, i) => { if (sc.__p494) return; sc.__p494 = true; const was = sc.onBeforeRender; sc.onBeforeRender = function (r, s, cam, target) { S.calls.push({ scene: i, cam, target: target ? [target.width, target.height] : null }); return was.apply(this, arguments); }; }); });
  const t0 = Date.now();
  for (let k = 0; k < draws; k++) { if (k) { await call('step', 1); tick += 1; } await page.evaluate(() => { window.__P494_SCENE__.calls.length = 0; }); await call('draw'); }
  out.drawSeconds = (Date.now() - t0) / 1000; out.state = await call('state').then((s) => ({ tick: s.tick, stateId: s.stateId, areaId: s.areaId, walker: s.walker }));
  const region = async ([x, y, w, h]) => { const r = await page.evaluate(([f, c]) => window.__DTE__.pixels(f, c), [y * size.width * 4, h * size.width * 4]); const d = Buffer.from(r.base64, 'base64'); const o = []; for (let j = 0; j < h; j++) o.push(d.subarray((j * size.width + x) * 4, (j * size.width + x + w) * 4)); return Buffer.concat(o); };
  out.found = await page.evaluate(([boxes, W, H]) => {
    const S = window.__P494_SCENE__; const byScene = {}; for (const c of S.calls) { const k = c.scene + '|' + c.cam.uuid; (byScene[k] = byScene[k] || { scene: c.scene, cam: c.cam, calls: 0, targets: {} }).calls++; byScene[k].targets[String(c.target)] = 1; }
    const kinds = Object.values(byScene).map((v) => { let n = 0; S.scenes[v.scene].traverse(() => { n++; }); return { ...v, objects: n }; });
    const res = { renderCalls: S.calls.length, scenes: S.scenes.length, kinds: kinds.map((k) => ({ scene: k.scene, camType: k.cam.type, camName: k.cam.name, calls: k.calls, objects: k.objects, targets: Object.keys(k.targets) })), perBox: [] };
    const main = kinds.filter((k) => k.cam.isPerspectiveCamera && k.targets[W + ',' + H]).sort((p, q) => q.calls - p.calls)[0] || kinds.filter((k) => k.cam.isPerspectiveCamera && !(k.cam.parent && k.cam.parent.type === 'CubeCamera')).sort((p, q) => q.objects - p.objects)[0]; if (!main) return res;
    const cam = main.cam; const scene = S.scenes[main.scene]; scene.updateMatrixWorld(true);
    const pe = cam.projectionMatrix.elements, vi = cam.matrixWorldInverse.elements;
    const mul = (m, v) => [m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12] * v[3], m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13] * v[3], m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14] * v[3], m[3] * v[0] + m[7] * v[1] + m[11] * v[2] + m[15] * v[3]];
    const mm = (p, q) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = p[r] * q[c * 4] + p[4 + r] * q[c * 4 + 1] + p[8 + r] * q[c * 4 + 2] + p[12 + r] * q[c * 4 + 3]; return o; };
    res.camera = { type: cam.type, fov: cam.fov, aspect: cam.aspect, position: cam.getWorldPosition(cam.position.clone()).toArray().map((v) => +v.toFixed(3)), view: cam.view ? { ...cam.view } : null };
    const path = (o) => { const p = []; for (let q = o; q && p.length < 7; q = q.parent) p.push(q.name || q.type); return p.join(' < '); };
    const matInfo = (m) => m ? { name: m.name, type: m.type, transparent: m.transparent, opacity: m.opacity, map: m.map ? (m.map.name || (m.map.image && (m.map.image.src || m.map.image.currentSrc) || '').split('/').slice(-2).join('/')) : null, mapOffset: m.map ? [m.map.offset.x, m.map.offset.y] : null, uniforms: m.uniforms ? Object.fromEntries(Object.entries(m.uniforms).filter(([, u]) => typeof u.value === 'number').map(([k, u]) => [k, u.value])) : undefined, userData: Object.keys(m.userData || {}) } : null;
    const list = []; window.__P494_PICK__ = [];
    scene.traverse((o) => {
      if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || !o.geometry) return;
      for (let q = o; q; q = q.parent) if (!q.visible) return;
      const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); const bb = g.boundingBox; if (!bb || !isFinite(bb.min.x)) return;
      const mats = []; if (o.isInstancedMesh) { const arr = o.instanceMatrix.array; for (let i = 0; i < o.count; i++) mats.push(mm(o.matrixWorld.elements, Array.from(arr.subarray(i * 16, i * 16 + 16)))); } else mats.push(o.matrixWorld.elements);
      mats.forEach((mw, inst) => {
        const pv = mm(pe, mm(vi, mw)); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, zmin = 1e9, behind = 0;
        for (let i = 0; i < 8; i++) { const c = mul(pv, [i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z, 1]); if (c[3] <= 1e-6) { behind++; continue; } const sx = (c[0] / c[3] * 0.5 + 0.5) * W, sy = (1 - (c[1] / c[3] * 0.5 + 0.5)) * H; x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy); zmin = Math.min(zmin, c[3]); }
        if (behind === 8) return; list.push({ o, inst: o.isInstancedMesh ? inst : null, box: [x0, y0, x1, y1], behind, zmin });
      });
    });
    res.drawablesVisible = list.length;
    for (const [bx, by, bw, bh] of boxes) {
      const hit = list.filter((e) => e.box[0] <= bx + bw && e.box[2] >= bx && e.box[1] <= by + bh && e.box[3] >= by).sort((p, q) => ((p.box[2] - p.box[0]) * (p.box[3] - p.box[1])) - ((q.box[2] - q.box[0]) * (q.box[3] - q.box[1])));
      res.perBox.push({ box: [bx, by, bw, bh], candidates: hit.length, list: hit.slice(0, 40).map((e) => { const id = window.__P494_PICK__.push(e.o) - 1; const m = Array.isArray(e.o.material) ? e.o.material[0] : e.o.material; return { pick: id, name: e.o.name, type: e.o.type, path: path(e.o), instance: e.inst, screenBox: e.box.map((v) => Math.round(v)), partlyBehindCamera: e.behind > 0, nearestDepthM: +e.zmin.toFixed(2), renderOrder: e.o.renderOrder, frustumCulled: e.o.frustumCulled, hasOnBeforeRender: String(e.o.onBeforeRender).length > 20, userData: Object.keys(e.o.userData || {}), material: matInfo(m), vertices: e.o.geometry.attributes.position ? e.o.geometry.attributes.position.count : null }; }) });
    }
    return res;
  }, [boxes, size.width, size.height]);
  if (hideN > 0) {
    out.hideTests = [];
    for (let bi = 0; bi < boxes.length; bi++) {
      const base1 = await region(boxes[bi]); await call('draw'); const base2 = await region(boxes[bi]);
      const diff = (p, q) => { let n = 0, s = 0, mx = 0; for (let i = 0; i < p.length; i += 4) { const d = Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2])); if (d) n++; s += d; mx = Math.max(mx, d); } return { pixelsChanged: n, ofPixels: p.length / 4, meanWorstChannel: +(s / (p.length / 4)).toFixed(3), largest: mx }; };
      const row = { box: boxes[bi], redrawWithNothingHidden: diff(base1, base2), tests: [] };
      const seen = new Set();
      for (const c of out.found.perBox[bi].list) { if (row.tests.length >= hideN) break; if (seen.has(c.pick)) continue; seen.add(c.pick);
        await page.evaluate((i) => { window.__P494_PICK__[i].visible = false; }, c.pick); await call('draw'); const now = await region(boxes[bi]);
        await page.evaluate((i) => { window.__P494_PICK__[i].visible = true; }, c.pick);
        row.tests.push({ pick: c.pick, name: c.name, path: c.path, hidden: diff(base2, now) }); }
      out.hideTests.push(row);
    }
  }
  out.pageErrors = b.consoleLines.filter((l) => l.startsWith('[pageerror]'));
} finally { await b.browser.close(); await server.close(); }
const text = JSON.stringify(out, null, 1); if (a.out) writeFileSync(String(a.out), text); console.log(a.out ? `written ${a.out} (${text.length} chars); draw ${out.drawSeconds} s; page errors ${out.pageErrors?.length}` : text);
