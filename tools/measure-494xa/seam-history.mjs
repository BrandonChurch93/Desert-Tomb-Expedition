#!/usr/bin/env node
// Job 494xa, order 495aq task 1 (measure only, CPU, software drawing): does the picture at one tick depend on frames
// drawn before it? Run from a checkout with a built dist/ (it uses that checkout's tools/lib):
//   node <this file> --tick 16821 --draw-at "16581" --size 1920x1080 --tier film --out <folder>
// The page is opened as tools/record-walk.mjs opens it (capture mode, scene blockout). It is stepped undrawn, drawn at
// each tick of --draw-at ("none" for a fresh page), stepped undrawn to --tick and drawn there. Written to the folder:
// frame.rgba (the whole picture, 4 bytes a pixel, top row first) and state.json (game state, and for every mesh of
// the Gallery's kings: geometry vertex count, material, room-mirror picture, numeric uniforms; the kings' model table
// the page offers as window.__DTE_KING_LOD_STATE__). Nothing of the game is changed.
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { writeFileSync, mkdirSync } from 'node:fs';
const lib = (f) => import(pathToFileURL(resolve(process.cwd(), 'tools/lib', f)).href);
const { launch } = await lib('browser.mjs');
const { serveDist } = await lib('serve.mjs');
const { codeHash } = await lib('record.mjs');
const { args, parseSize } = await lib('session.mjs');
const a = args(process.argv.slice(2));
const size = parseSize(a.size || '1920x1080', null); const tier = String(a.tier || 'film'); const tickWanted = Number(a.tick);
const drawAt = String(a['draw-at'] ?? 'none') === 'none' ? [] : String(a['draw-at']).split(',').map(Number);
const outDir = String(a.out); mkdirSync(outDir, { recursive: true });
const HOOK = "(() => { const T = new EventTarget(); const S = window.__P494_SCENE__ = { scenes: [] }; T.addEventListener('observe', (ev) => { const d = ev.detail; if (d && d.isScene) S.scenes.push(d); }); window.__THREE_DEVTOOLS__ = T; })();\n";
const code = codeHash();
const server = await serveDist({ ensureFresh: false, code });
const b = await launch({ width: Math.min(size.width, 1920), height: Math.min(size.height, 1080), extraArgs: [] });
const page = b.page; const out = { tick: tickWanted, drawAt, size, tier, code, draws: [] };
const call = (name, ...aa) => page.evaluate(([n, x]) => window.__DTE__[n](...x), [name, aa]);
const kings = () => page.evaluate(() => {
  const S = window.__P494_SCENE__; const rows = [];
  for (const sc of S.scenes) sc.traverse((o) => {
    if (!o.isMesh) return; let inKings = false; for (let q = o; q; q = q.parent) if (/king/i.test(q.name || '')) inKings = true; if (!inKings) return;
    const m = Array.isArray(o.material) ? o.material[0] : o.material; let vis = true; for (let q = o; q; q = q.parent) if (!q.visible) vis = false;
    rows.push({ name: o.name, parent: o.parent && o.parent.name, visible: vis, vertices: o.geometry && o.geometry.attributes.position ? o.geometry.attributes.position.count : null, index: o.geometry && o.geometry.index ? o.geometry.index.count : null, geometry: o.geometry && o.geometry.uuid, material: m && m.name, envMap: m && m.envMap ? m.envMap.uuid : null, envMapSize: m && m.envMap && m.envMap.image ? [m.envMap.image.width, m.envMap.image.height] : null, envMapIntensity: m && m.envMapIntensity, map: m && m.map ? m.map.uuid : null, uniforms: m && m.userData && m.userData.shader && m.userData.shader.uniforms ? Object.fromEntries(Object.entries(m.userData.shader.uniforms).filter(([, u]) => typeof u.value === 'number').map(([k, u]) => [k, u.value])) : undefined });
  });
  return { kings: rows, lod: typeof window.__DTE_KING_LOD_STATE__ === 'function' ? window.__DTE_KING_LOD_STATE__() : null };
});
try {
  await page.addInitScript({ content: HOOK });
  await page.goto(`${server.url}?mode=capture&tier=${tier}&scene=blockout`);
  await page.evaluate(() => window.__DTE__.ready);
  await call('setFormat', size.width, size.height, 60);
  let tick = (await call('state')).tick;
  const stepTo = async (t) => { while (tick < t) { const n = Math.min(600, t - tick); await call('step', n); tick += n; } };
  for (const t of [...drawAt, tickWanted]) { await stepTo(t); const t0 = Date.now(); await call('draw'); const s = await call('state'); out.draws.push({ tick: s.tick, seconds: (Date.now() - t0) / 1000, stateId: s.stateId, walker: [s.walker.x, s.walker.y, s.walker.z], ...(await kings()) }); }
  const total = size.width * size.height * 4; const parts = []; const chunk = 1920 * 4 * 120;
  for (let f = 0; f < total; f += chunk) { const r = await page.evaluate(([x, c]) => window.__DTE__.pixels(x, c), [f, Math.min(chunk, total - f)]); parts.push(Buffer.from(r.base64, 'base64')); }
  writeFileSync(resolve(outDir, 'frame.rgba'), Buffer.concat(parts));
  out.pageErrors = b.consoleLines.filter((l) => l.startsWith('[pageerror]'));
} finally { await b.browser.close(); await server.close(); }
writeFileSync(resolve(outDir, 'state.json'), JSON.stringify(out, null, 1));
console.log(`written ${outDir}: draws at ${out.draws.map((d) => d.tick + ' (' + d.seconds + ' s)').join(', ')}; page errors ${out.pageErrors?.length}`);
