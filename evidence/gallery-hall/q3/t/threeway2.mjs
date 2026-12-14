// exp.mjs <outdir>: ONE capture page of dist/ as built. Frame-time trials of the near end wall IN THE PAGE (no file changed):
// wall hidden / shown as built / shown drawn first (renderOrder -1) / cheaper materials, 15 draws each, at walking views.
import { appendFileSync, mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { launch } from '../../../../tools/lib/browser.mjs';
import { writePng } from '../../../../tools/lib/session.mjs';
import { serveDist } from './serve_shm.mjs';   // option C: the site is served from memory
let n = '0'; try { n = execSync('pgrep -fc "[c]hrom"', { encoding: 'utf8' }).trim(); } catch (e) { n = String(e.stdout ?? '0').trim() || '0'; }
if (n !== '0') { console.log('REFUSED: a Chromium is running (pgrep -fc chrom =', n, ')'); process.exit(2); }
const [dir] = process.argv.slice(2);
mkdirSync(dir, { recursive: true });
const server = await serveDist();
const b = await launch({ width: 1280, height: 720 });
const page = b.page;
await page.addInitScript(() => {
  window.__scenes = [];
  window.__THREE_DEVTOOLS__ = new EventTarget();
  window.__THREE_DEVTOOLS__.addEventListener('observe', (e) => { if (e.detail && e.detail.isScene) window.__scenes.push(e.detail); });
});
await page.goto(`${server.url}?mode=capture&tier=rough&scene=blockout`);
await page.evaluate(() => window.__DTE__.ready);
await page.evaluate(() => window.__DTE__.setFormat(1280, 720));
await page.evaluate(() => window.__DTE__.setTier('rough'));
await page.evaluate(() => { window.__DTE__.setCamera([0, -1.85, -78.0], [0, -1.6, -70.3], 43); return window.__DTE__.draw(); });
// the lights of the wall's own scene as they stand after a draw at the near view
const lights = await page.evaluate(() => {
  let w = null; for (const s of window.__scenes) s.traverse((o) => { if (o.name === 'arch_end_wall_south') w = o; });
  let root = w; while (root.parent) root = root.parent;
  const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  const all = [], on = [];
  root.traverse((o) => { if (o.isLight) { all.push(o.type); if (shown(o)) { const p = o.getWorldPosition(o.position.clone()); on.push([o.type, o.name, +o.intensity.toFixed(3), +(o.distance ?? 0).toFixed(2), o.castShadow, p.toArray().map((x) => +x.toFixed(1))]); } } });
  return { rootType: root.type, rootName: root.name, lightsInScene: all.length, shownLights: on };
});
console.log('WALL SCENE LIGHTS', JSON.stringify(lights));
async function pixels() {
  const chunk = 6 * 1024 * 1024; let from = 0; const parts = []; let length = Infinity, width = 0, height = 0;
  while (from < length) { const r = await page.evaluate(([f, c]) => window.__DTE__.pixels(f, c), [from, chunk]); length = r.length; width = r.width; height = r.height; parts.push(Buffer.from(r.base64, 'base64')); from = r.to; }
  return { width, height, data: Buffer.concat(parts) };
}
// threeway.mjs: PAGE ONLY, no file changed. The two fires-out judge views three ways: as it is; the hall's stone
// (gallery_architecture) without the camp's sun and sky; everything under area_7_gallery without them.
import * as THREE_NS from 'three';
const CHUNK = THREE_NS.ShaderChunk.lights_fragment_begin;
const leg = (cam, variant) => page.evaluate(async ([c, v, CHUNK]) => {
  let hall = null, stone = null; const allLights = [];
  for (const s of window.__scenes) s.traverse((o) => { if (o.name === 'area_7_gallery') hall = o; if (o.name === 'gallery_architecture') stone = o; if (o.isLight) allLights.push(`${o.type}:${o.name}:${o.visible}`); });
  const LIT = ['MeshStandardMaterial', 'MeshPhysicalMaterial', 'MeshLambertMaterial', 'MeshPhongMaterial', 'MeshToonMaterial'];
  const stat = window.__tw || (window.__tw = { patched: 0, missedDir: 0, missedHemi: 0, shaderLit: {}, otherTypes: {} });
  const noSunSky = (sh) => {
    let f = sh.fragmentShader;
    if (f.includes('#include <lights_fragment_begin>')) f = f.replace('#include <lights_fragment_begin>', CHUNK);
    const A = 'getDirectionalLightInfo( directionalLight, directLight );';
    const B = 'irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );';
    if (!f.includes(A)) stat.missedDir++; if (!f.includes(B)) stat.missedHemi++;
    f = f.replace(A, A + ' directLight.color = vec3( 0.0 );').replace(B, '');
    sh.fragmentShader = f; stat.patched++;
  };
  const root = v === 'stone' ? stone : (v === 'hall' || v === 'halltorch') ? hall : null;
  let torch = null, torchInfo = null;
  if (v === 'halltorch' || v === 'asistorch') {
    let src = null, top = hall; while (top.parent) top = top.parent;
    top.traverse((o) => { if (o.name === 'torch_carried_light') src = o; });
    torch = src.clone(); torch.name = 'page_only_carried_torch'; torch.visible = true; torch.intensity = 10.5;
    const [p, t] = c; const f = [t[0] - p[0], t[1] - p[1], t[2] - p[2]]; const fl = Math.hypot(...f); f[0] /= fl; f[1] /= fl; f[2] /= fl;
    const rt = [-f[2], 0, f[0]]; const rl = Math.hypot(...rt); rt[0] /= rl; rt[2] /= rl;   // right = forward x up
    torch.position.set(p[0] + f[0] * 0.45 + rt[0] * 0.28, p[1] - 0.12 + f[1] * 0.45, p[2] + f[2] * 0.45 + rt[2] * 0.28);
    top.add(torch); torch.updateMatrixWorld(true);
    torchInfo = { color: '#' + torch.color.getHexString(), intensity: torch.intensity, distance: torch.distance, decay: torch.decay, at: torch.position.toArray().map((x) => +x.toFixed(2)) };
  }
  const restore = []; let meshes = 0;
  if (root) root.traverse((o) => {
    if (!o.material || !(o.isMesh || o.isPoints || o.isLine || o.isSprite)) return;
    const U = o.userData; if (!U.__tw0) U.__tw0 = o.material; const m0 = U.__tw0;
    const list = Array.isArray(m0) ? m0 : [m0];
    if (!U.__twc) U.__twc = list.map((m) => {
      if (!LIT.includes(m.type)) { if (m.type === 'ShaderMaterial' && m.lights) stat.shaderLit[o.name] = 1; else stat.otherTypes[m.type] = (stat.otherTypes[m.type] || 0) + 1; return m; }
      const k = m.clone(); const obc = m.onBeforeCompile; const key0 = m.customProgramCacheKey();
      k.onBeforeCompile = (sh, r) => { obc.call(m, sh, r); noSunSky(sh); };
      k.customProgramCacheKey = () => key0 + '|' + (obc ? obc.toString().length : 0) + '_nosunsky';
      k.envMap = m.envMap; k.__src = m; return k;
    });
    const prevOBR = o.onBeforeRender; const prevMat = o.material;
    o.material = Array.isArray(m0) ? U.__twc : U.__twc[0]; meshes++;
    o.onBeforeRender = function (r, sc, cam2, g, material) {
      const src = material && material.__src;
      if (src) { if (material.envMap !== src.envMap) material.envMap = src.envMap; if (material.envMapIntensity !== src.envMapIntensity) material.envMapIntensity = src.envMapIntensity; if (material.opacity !== src.opacity) material.opacity = src.opacity; if (material.color && src.color && !material.color.equals(src.color)) material.color.copy(src.color); if (material.emissive && src.emissive && !material.emissive.equals(src.emissive)) material.emissive.copy(src.emissive); if (material.emissiveIntensity !== src.emissiveIntensity) material.emissiveIntensity = src.emissiveIntensity; }
      if (prevOBR) prevOBR.apply(this, arguments);
    };
    restore.push(() => { o.material = prevMat; o.onBeforeRender = prevOBR; });
  });
  window.__DTE__.setCamera(...c); let r = await window.__DTE__.draw(); r = await window.__DTE__.draw();
  restore.forEach((f) => f());
  if (torch) { torch.parent.remove(torch); }
  return { variant: v, torchInfo, meshes, drawCalls: r.drawCalls, stat: JSON.parse(JSON.stringify(stat)), lights: allLights };
}, [cam, variant, CHUNK]);
const VIEWS = [
  { name: 'gallery-fwd-rough', cam: [[0, -1.85, -73.0], [0, -1.6, -92.0], 43] },
  { name: 'gallery-back-rough', cam: [[0, -1.85, -96.0], [0, -1.6, -72.0], 43] },
];
let lightsPrinted = false;
for (const v of VIEWS) for (const variant of ['asis', 'halltorch', 'asistorch', 'asis']) {
  const t = await leg(v.cam, variant);
  if (!lightsPrinted) { writeFileSync(`${dir}/lights.json`, JSON.stringify(t.lights, null, 1)); lightsPrinted = true; }
  const again = variant === 'asis' && existsSync(`${dir}/${v.name}-asis.png`);
  const png = writePng(`${dir}/${v.name}-${variant}${again ? '-again' : ''}.png`, await pixels());
  console.log('LEG', v.name, t.variant, JSON.stringify(t.torchInfo), 'meshes swapped', t.meshes, 'calls', t.drawCalls, JSON.stringify(t.stat), String(png.pixelsSha256).slice(0, 12));
}
const bad = (b.consoleLines ?? []).filter((l) => /error|fail/i.test(String(l))).slice(0, 8).map((l) => String(l).slice(0, 240));
console.log('console lines of concern', bad.length, JSON.stringify(bad));
await b.browser.close(); await server.close();
console.log('THREEWAY_DONE', dir);
