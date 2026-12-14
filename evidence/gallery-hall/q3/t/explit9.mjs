// explit.mjs <outdir> <dist>: ONE capture page of one build, READ ONLY (no file of the project changed). Where does the near-door
// walking view's cost lie WITH THE FIRES LIT (the page after a lit still, as on the judge's host)? In-page legs of 15 draws each:
// end wall and hood as built / hidden / cheaper materials / the light-loop guard, with the pixel hash of each leg.
import { appendFileSync, mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { launch } from '../../../../tools/lib/browser.mjs';
import { writePng } from '../../../../tools/lib/session.mjs';
import { serveDist } from './serve_shm.mjs';
let n = '0'; try { n = execSync('pgrep -fc "[c]hrom"', { encoding: 'utf8' }).trim(); } catch (e) { n = String(e.stdout ?? '0').trim() || '0'; }
if (n !== '0') { console.log('REFUSED: a Chromium is running'); process.exit(2); }
const [dir, d] = process.argv.slice(2);
const LEGS = (process.env.LEGS || 'shown,hidden,wallhidden,hoodhidden,noenv,guard,guardnoenv,map,plainstd,nopoints,nofar,shown,hidden').split(',');
const N = Number(process.env.DRAWS || 15);
mkdirSync(dir, { recursive: true });
const server = await serveDist({ dir: d });
const b = await launch({ width: 1280, height: 720 });
const page = b.page;
await page.addInitScript(() => {
  window.__scenes = [];
  window.__THREE_DEVTOOLS__ = new EventTarget();
  window.__THREE_DEVTOOLS__.addEventListener('observe', (e) => { if (e.detail && e.detail.isScene) window.__scenes.push(e.detail); if (e.detail && e.detail.isWebGLRenderer) window.__renderer = e.detail; });
});
await page.goto(`${server.url}?mode=capture&tier=rough&scene=blockout`);
await page.evaluate(() => window.__DTE__.ready);
await page.evaluate(async ([fw, fh]) => { window.__DTE__.setFormat(fw, fh); await window.__DTE__.setTier('rough'); if (!window.__noStill) { await window.__DTE__.still('gallery.test'); await window.__DTE__.setTier('rough'); } }, (process.env.FORMAT || '1280x720').split('x').map(Number));
const CAM = [[0, -1.85, -78.0], [0, -1.6, -70.3], 43];
await page.evaluate((c) => { window.__DTE__.setCamera(...c); return window.__DTE__.draw(); }, CAM);
const rinfo = await page.evaluate(() => { const r = window.__renderer; if (!r) return null; const gl = r.getContext(); const dbg = gl.getExtension('WEBGL_debug_renderer_info'); return { log: r.capabilities.logarithmicDepthBuffer, rev: r.capabilities.reversedDepthBuffer ?? null, sort: r.sortObjects, depthFunc: gl.getParameter(gl.DEPTH_FUNC), samples: gl.getParameter(gl.SAMPLES), gpu: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : null, aa: gl.getContextAttributes() }; });
console.log('RINFO', JSON.stringify(rinfo));
const info = await page.evaluate(() => {
  let w = null; const arch = [];
  for (const s of window.__scenes) s.traverse((o) => { if (o.name === 'arch_end_wall_south') w = o; if (o.isMesh && /^arch_/.test(o.name) && !arch.includes(o.name)) arch.push(o.name); });
  let root = w; while (root.parent) root = root.parent;
  const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  const on = []; let all = 0;
  root.traverse((o) => { if (o.isLight) { all++; if (shown(o) && o.intensity > 0) { const p = o.getWorldPosition(o.position.clone()); on.push([o.type.replace('Light', ''), o.name, +o.intensity.toFixed(2), +(o.distance ?? 0).toFixed(2), p.toArray().map((x) => +x.toFixed(1))]); } } });
  const m = w.material;
  return { arch, lightsInScene: all, shown: on, wall: { rough: m.roughness, metal: m.metalness, env: !!m.envMap, envI: m.envMapIntensity, key: String(m.customProgramCacheKey()).slice(0, 120), maps: ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap'].filter((k) => m[k]) } };
});
console.log('INFO', JSON.stringify(info));
const pixels = async () => {
  const chunk = 6 * 1024 * 1024; let from = 0; const parts = []; let length = Infinity, w = 0, h = 0;
  while (from < length) { const r = await page.evaluate(([f, c]) => window.__DTE__.pixels(f, c), [from, chunk]); length = r.length; w = r.width; h = r.height; parts.push(Buffer.from(r.base64, 'base64')); from = r.to; }
  return { width: w, height: h, data: Buffer.concat(parts) };
};
const leg = (v) => page.evaluate(async ([c, v, N]) => {
  const arch = []; const lights = []; let Basic = null;
  for (const s of window.__scenes) s.traverse((o) => { if (o.isLight) lights.push(o); if (!Basic && o.isMesh && o.material && o.material.type === 'MeshBasicMaterial') Basic = o.material.constructor; if (o.isMesh && /^arch_/.test(o.name) && o.material && o.material.type === 'MeshStandardMaterial' && !arch.includes(o)) arch.push(o); });
  const isDoor = (w) => /end_wall_south|hood/.test(w.name);
  const guardPatch = (sh) => {
    const f0 = sh.fragmentShader;
    let f = f0.replace('galleryPrevDiffuse = reflectedLight.directDiffuse;', 'if ( directLight.visible ) { galleryPrevDiffuse = reflectedLight.directDiffuse;');
    f = f.replace(/(\* gallerySpecScale;\s*\})/, '$1 }');
    window.__guardPatched = (window.__guardPatched || 0) + (f !== f0 ? 1 : 0); sh.fragmentShader = f;
  };
  const restore = []; const used = [];
  const swap = (w, tag, make) => {
    const U = w.userData; const m0 = U.__m0;
    if (!U['__' + tag]) U['__' + tag] = make(m0);
    const m = U['__' + tag]; w.material = m; used.push(w.name);
    const prevOBR = w.onBeforeRender; restore.push(() => { w.onBeforeRender = prevOBR; });
    if (m.isMeshStandardMaterial && tag.indexOf('noenv') < 0 && tag !== 'plainstdnoenv') w.onBeforeRender = function (r, sc, cam2, g, material) { if (material === m && (material.envMap !== m0.envMap || material.envMapIntensity !== m0.envMapIntensity)) { material.envMap = m0.envMap; material.envMapIntensity = m0.envMapIntensity; } if (prevOBR) prevOBR.apply(this, arguments); };
  };
  const clone = (m0, key, f) => { const m = m0.clone(); m.onBeforeCompile = m0.onBeforeCompile; m.customProgramCacheKey = () => m0.customProgramCacheKey() + key; m.envMap = m0.envMap; f && f(m, m0); return m; };
  for (const w of arch) {
    const U = w.userData; if (!U.__m0) U.__m0 = w.material; const m0 = U.__m0; w.material = m0; const vis = w.visible; restore.push(() => { w.material = m0; w.visible = vis; });
    const door = isDoor(w);
    if (v === 'hidden' && door) w.visible = false;
    if (v === 'wallhidden' && /end_wall_south/.test(w.name)) w.visible = false;
    if (v === 'hoodhidden' && /hood/.test(w.name)) w.visible = false;
    if (v === 'noenv' && door) swap(w, 'noenv', (m0) => clone(m0, '_noenv', (m) => { m.envMap = null; }));
    if (v === 'guard') swap(w, 'guard', (m0) => clone(m0, '_guard', (m) => { m.onBeforeCompile = (sh, r) => { m0.onBeforeCompile(sh, r); guardPatch(sh); }; }));
    if (v === 'guardnoenv') { if (door) swap(w, 'guardnoenv', (m0) => clone(m0, '_guardnoenv', (m) => { m.envMap = null; m.onBeforeCompile = (sh, r) => { m0.onBeforeCompile(sh, r); guardPatch(sh); }; })); else swap(w, 'guard', (m0) => clone(m0, '_guard', (m) => { m.onBeforeCompile = (sh, r) => { m0.onBeforeCompile(sh, r); guardPatch(sh); }; })); }
    const lean = (kind) => (m0) => clone(m0, '_' + kind, (m) => {
      if (/B|C/.test(kind)) m.envMap = null;
      m.onBeforeCompile = (sh, r) => { m0.onBeforeCompile(sh, r); const f0 = sh.fragmentShader;
        let f = f0.replace('galleryPrevDiffuse = reflectedLight.directDiffuse;', 'bool gFixed = abs( pointLight.distance - uGalleryFixed.x ) < 0.001 || abs( pointLight.distance - uGalleryFixed.y ) < 0.001; if ( directLight.visible && ! gFixed ) { galleryPrevDiffuse = reflectedLight.directDiffuse;');
        f = f.replace(/(\* gallerySpecScale;\s*\})/, '$1 }');
        if (/C/.test(kind)) f = f.replace(/(galleryPrevSpecular = reflectedLight\.directSpecular;\s*)RE_Direct\( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight \);/, '$1reflectedLight.directDiffuse += saturate( dot( geometryNormal, directLight.direction ) ) * directLight.color * BRDF_Lambert( material.diffuseColor );');
        window.__leanPatched = (window.__leanPatched || 0) + (f !== f0 ? 1 : 0); sh.fragmentShader = f; };
    });
    const g2 = (cond, lam) => (m0) => clone(m0, '_g2' + cond.length + (lam ? 'L' : ''), (m) => { m.onBeforeCompile = (sh, r) => { m0.onBeforeCompile(sh, r); const f0 = sh.fragmentShader;
        let f = f0.replace('galleryPrevDiffuse = reflectedLight.directDiffuse;', 'bool gFixed = abs( pointLight.distance - uGalleryFixed.x ) < 0.001 || abs( pointLight.distance - uGalleryFixed.y ) < 0.001; if ( ' + cond + ' ) { galleryPrevDiffuse = reflectedLight.directDiffuse;');
        f = f.replace(/(\* gallerySpecScale;\s*\})/, '$1 }');
        if (lam) f = f.replace(/(galleryPrevSpecular = reflectedLight\.directSpecular;\s*)RE_Direct\( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight \);/, '$1reflectedLight.directDiffuse += saturate( dot( geometryNormal, directLight.direction ) ) * directLight.color * BRDF_Lambert( material.diffuseColor );');
        window.__leanPatched = (window.__leanPatched || 0) + (f !== f0 ? 1 : 0); sh.fragmentShader = f; }; });
    const LAM = /(galleryPrevSpecular = reflectedLight\.directSpecular;\s*)RE_Direct\( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight \);/;
    const w3 = (tag, cond, lam, noenv) => (m0) => clone(m0, '_w3' + tag, (m) => { if (noenv) m.envMap = null; m.onBeforeCompile = (sh, r) => { m0.onBeforeCompile(sh, r); const f0 = sh.fragmentShader;
        let f = f0.replace('galleryPrevDiffuse = reflectedLight.directDiffuse;', 'if ( ' + cond.replace(/gFixed/g, '( abs( pointLight.distance - uGalleryFixed.x ) < 0.001 || abs( pointLight.distance - uGalleryFixed.y ) < 0.001 )') + ' ) { galleryPrevDiffuse = reflectedLight.directDiffuse;');
        f = f.replace(/(\* gallerySpecScale;\s*\})/, '$1 }');
        if (lam) f = f.replace(LAM, '$1reflectedLight.directDiffuse += saturate( dot( geometryNormal, directLight.direction ) ) * directLight.color * BRDF_Lambert( material.diffuseColor );');
        window.__leanPatched = (window.__leanPatched || 0) + (f !== f0 ? 1 : 0); sh.fragmentShader = f; }; });
    const W3 = { wguard: ['directLight.visible', 0, 0], wnever: ['false', 0, 0], wufalse: ['uGalleryFixed.x < -1.0', 0, 0], wnofixed: ['! gFixed', 0, 0], wlambert: ['! gFixed', 1, 0], wnevernoenv: ['false', 0, 1], wlambertnoenv: ['! gFixed', 1, 1] };
    if (W3[v] && /end_wall_south/.test(w.name)) swap(w, v + (W3[v][2] ? 'noenv' : ''), w3(v, W3[v][0], W3[v][1], W3[v][2]));
    const A3 = { aufalse: ['uGalleryFixed.x < -1.0', 0], anofixed: ['! gFixed', 0], alambert: ['! gFixed', 1] };
    if (A3[v]) swap(w, v, w3(v, A3[v][0], A3[v][1], 0));
    const selPatch = (m0) => clone(m0, '_sel', (m) => { m.onBeforeCompile = (sh, r) => { m0.onBeforeCompile(sh, r); const f0 = sh.fragmentShader;
        window.__gIdx = window.__gIdx || { value: new Int32Array(16) }; window.__gCount = window.__gCount || { value: 0 };
        sh.uniforms.uGIdx = window.__gIdx; sh.uniforms.uGCount = window.__gCount; window.__pl = sh.uniforms.pointLights;
        let f = f0.replace(/#pragma unroll_loop_start\s+for \( int i = 0; i < NUM_POINT_LIGHTS; i \+\+ \) \{([\s\S]*?)\}\s+#pragma unroll_loop_end/, (all, body) => 'for ( int k = 0; k < uGCount; k ++ ) {' + body.replace(/pointLights\[ i \]/g, 'pointLights[ uGIdx[ k ] ]').replace(/#if defined\( USE_SHADOWMAP \)[\s\S]*?#endif/, '') + '}');
        f = f.replace('#include <common>', '#include <common>\nuniform int uGIdx[ 16 ];\nuniform int uGCount;');
        window.__leanPatched = (window.__leanPatched || 0) + (f !== f0 ? 1 : 0); sh.fragmentShader = f; }; });
    if (v.split('+').some((p) => p.startsWith('sel:'))) swap(w, 'sel', selPatch);
    if (v.startsWith('wsel:') && /end_wall_south/.test(w.name)) swap(w, 'sel', selPatch);
    for (const part of v.split('+')) { if (part.startsWith('ro:')) { const [, re, n] = part.split(':'); if (new RegExp(re).test(w.name)) { const ro = w.renderOrder; w.renderOrder = Number(n); restore.push(() => { w.renderOrder = ro; }); used.push(w.name + '@' + n); } } }
    if (v === 'leanA' && door) swap(w, 'leanA', lean('A'));
    if (v === 'leanB' && door) swap(w, 'leanBnoenv', lean('B'));
    if (v === 'leanC' && door) swap(w, 'leanCnoenv', lean('C'));
    if (v === 'guard2') swap(w, 'guard2', g2('directLight.visible && dot( geometryNormal, directLight.direction ) > 0.0', false));
    if (v === 'allnofixed') swap(w, 'allnofixed', g2('directLight.visible && ! gFixed', false));
    if (v === 'alllambert') swap(w, 'alllambert', g2('directLight.visible && ! gFixed && dot( geometryNormal, directLight.direction ) > 0.0', true));
    if (v.startsWith('hide:') && new RegExp(v.slice(5)).test(w.name)) w.visible = false;
    if (v.split('+').includes('map') && door) swap(w, 'map', (m0) => new Basic({ map: m0.map, color: 0x403020 }));
    if (v === 'plainstd' && door) swap(w, 'plainstd', (m0) => { const m = m0.clone(); m.onBeforeCompile = () => {}; m.customProgramCacheKey = () => 'plain'; m.normalMap = null; m.roughnessMap = null; m.metalnessMap = null; m.aoMap = null; m.metalness = 0; m.roughness = 1; return m; });
  }
  if (v.startsWith('hideobj:')) { const re = new RegExp(v.slice(8)); for (const s of window.__scenes) s.traverse((o) => { if (o.name && re.test(o.name) && o.visible && !o.isLight) { o.visible = false; used.push(o.name); restore.push(() => { o.visible = true; }); } }); }
  if (v.startsWith('hidemesh:')) { const re = new RegExp(v.slice(9)); for (const s of window.__scenes) s.traverse((o) => { if (o.name && re.test(o.name)) o.traverse((x) => { if ((x.isMesh || x.isPoints || x.isLine || x.isSprite) && x.visible) { x.visible = false; used.push(x.name); restore.push(() => { x.visible = true; }); } }); }); }
  const shownL = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  const off = v.startsWith('off:') ? lights.filter((o) => o.isPointLight && shownL(o) && new RegExp(v.slice(4)).test(o.name)) : v === 'nopoints' ? lights.filter((o) => o.isPointLight && shownL(o)) : v === 'nofar' ? lights.filter((o) => o.isPointLight && shownL(o) && !/gallery|torch/i.test(o.name)) : [];
  off.forEach((o) => { o.visible = false; });
  window.__DTE__.setCamera(...c); let r = await window.__DTE__.draw();
  let picked = null;
  if (/sel:/.test(v)) { const mode = v.split('+').find((p) => p.startsWith('sel:')).split(':')[1]; const pl = window.__pl.value; const idx = [];
    const near = (d, list) => list.some((x) => Math.abs(d - x) < 1e-3);
    pl.forEach((p, i) => { const d = p.distance; const keep = mode === 'all' ? true : mode === 'nofar' ? !near(d, [4.2, 18, 5.65]) : mode === 'fills' ? near(d, [9, 7.5, 5]) : mode === 'fillscarried' ? near(d, [9, 7.5, 5, 11.5]) : false; if (keep) idx.push(i); });
    window.__gIdx.value.fill(0); idx.forEach((x, k) => { window.__gIdx.value[k] = x; }); window.__gCount.value = idx.length; picked = { n: pl.length, idx, dist: pl.map((p) => +p.distance.toFixed(2)) }; }
  r = await window.__DTE__.draw(); r = await window.__DTE__.draw(); const out = [];
  for (let i = 0; i < N; i++) { const a = performance.now(); r = await window.__DTE__.draw(); out.push(performance.now() - a); }
  off.forEach((o) => { o.visible = true; });
  restore.forEach((f) => f());
  const srt = [...out].sort((x, y) => x - y);
  return { variant: v, median: +srt[Math.floor(N / 2)].toFixed(1), least: +srt[0].toFixed(1), greatest: +srt[N - 1].toFixed(1), drawCalls: r.drawCalls, triangles: r.triangles ?? null, swapped: used, lightsOff: off.map((o) => o.name), picked, guardPatched: window.__guardPatched || 0, leanPatched: window.__leanPatched || 0 };
}, [CAM, v, N]);
const seen = {};
for (const v of LEGS) {
  let t; try { t = await leg(v); } catch (e) { console.log('LEG FAILED', v, String(e).slice(0, 400)); continue; }
  seen[v] = (seen[v] || 0) + 1;
  const png = writePng(`${dir}/near-lit-${v.replace(/[^a-zA-Z0-9]+/g, '_')}${seen[v] > 1 ? '-again' : ''}.png`, await pixels());
  const row = { ...t, sha: String(png.pixelsSha256).slice(0, 12) };
  appendFileSync(`${dir}/explit.jsonl`, JSON.stringify(row) + '\n'); console.log('LEG', JSON.stringify(row));
}
const bad = (b.consoleLines ?? []).filter((l) => /error|fail/i.test(String(l))).slice(0, 8).map((l) => String(l).slice(0, 240));
console.log('console lines of concern', bad.length, JSON.stringify(bad));
await b.browser.close(); await server.close();
console.log('EXPLIT_DONE', dir);
