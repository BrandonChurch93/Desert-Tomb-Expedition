// tree.mjs <dist>: READ ONLY. Lists what the near-door view draws: top groups, visible meshes, materials, passes.
import { execSync } from 'node:child_process';
import { launch } from '../../../../tools/lib/browser.mjs';
import { serveDist } from './serve_shm.mjs';
let n = '0'; try { n = execSync('pgrep -fc "[c]hrom"', { encoding: 'utf8' }).trim(); } catch (e) { n = String(e.stdout ?? '0').trim() || '0'; }
if (n !== '0') { console.log('REFUSED: a Chromium is running'); process.exit(2); }
const [d] = process.argv.slice(2);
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
await page.evaluate(async () => { window.__DTE__.setFormat(1280, 720); await window.__DTE__.setTier('rough'); await window.__DTE__.still('gallery.test'); await window.__DTE__.setTier('rough'); });
const CAM = [[0, -1.85, -78.0], [0, -1.6, -70.3], 43];
const out = await page.evaluate(async (c) => {
  window.__DTE__.setCamera(...c); await window.__DTE__.draw();
  const res = { scenes: window.__scenes.length, renderer: !!window.__renderer, dte: Object.keys(window.__DTE__), groups: [] };
  const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  for (const s of window.__scenes) {
    const walk = (o, depth, path) => {
      let tris = 0, meshes = 0; const mats = new Set();
      o.traverse((x) => { if ((x.isMesh || x.isPoints || x.isSprite) && shown(x)) { meshes++; const g = x.geometry; const cnt = g ? (g.index ? g.index.count : (g.attributes.position ? g.attributes.position.count : 0)) / 3 * (x.isInstancedMesh ? x.count : 1) : 0; tris += cnt; (Array.isArray(x.material) ? x.material : [x.material]).forEach((m) => m && mats.add(m.type)); } });
      if (meshes === 0) return;
      res.groups.push({ path: path + '/' + (o.name || o.type), vis: shown(o), meshes, tris: Math.round(tris), mats: [...mats].join(','), ro: o.renderOrder });
      if (depth < 2 && o.children.length && meshes > 1) o.children.forEach((ch) => walk(ch, depth + 1, path + '/' + (o.name || o.type)));
    };
    s.children.forEach((ch) => walk(ch, 0, s.name || 'scene'));
    res.fog = s.fog ? s.fog.constructor.name || 'fog' : null; res.bg = s.background ? (s.background.isColor ? 'color' : s.background.type || 'tex') : null;
  }
  const r = window.__renderer; if (r) res.shadow = { enabled: r.shadowMap.enabled, auto: r.shadowMap.autoUpdate, type: r.shadowMap.type, pr: r.getPixelRatio(), tone: r.toneMapping };
  const casters = []; for (const s of window.__scenes) s.traverse((x) => { if (x.isLight && x.castShadow) casters.push(x.name); });
  res.casters = casters;
  return res;
}, CAM);
console.log(JSON.stringify(out.dte)); console.log('scenes', out.scenes, 'renderer', out.renderer, 'shadow', JSON.stringify(out.shadow), 'casters', out.casters, 'fog', out.fog, 'bg', out.bg);
for (const g of out.groups) console.log(`${g.vis ? ' ' : 'H'} ${String(g.meshes).padStart(4)} ${String(g.tris).padStart(8)}  ${g.path}  [${g.mats}] ro=${g.ro}`);
await b.browser.close(); await server.close();
console.log('TREE_DONE');
