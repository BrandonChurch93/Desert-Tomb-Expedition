// R12 live-loader verification: Installed vs R11 vs R12 (collar/shoulder-only trial)
// across Approach, Pass, and Look-back at identical tick, torch, and player positions,
// plus a native collar/shoulder detail view and chest-pickup verification.
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { build } from 'esbuild';
import { launch } from '../../../tools/lib/browser.mjs';

const root = process.cwd();
const output = resolve('out/work/treasury_figure_r14/live_renders');
await mkdir(output, { recursive: true });

const files = new Map([
  ...['treasury.glb','treasury_fallen_figure.glb','treasury_fallen_figure_rough.glb',
      'treasury_albedo.png','treasury_normal.png','treasury_orm.png',
      'treasury_rough_albedo.png','treasury_rough_normal.png','treasury_rough_orm.png',
      'hall_pillars.glb','hall_pillars_albedo.png','hall_pillars_normal.png','hall_pillars_orm.png'].map(n =>
    ['/assets/pillars_treasury/' + n, join(root, 'public/assets/pillars_treasury', n)]
  ),
  ['/trial/r14_rough.glb', join(root, 'out/work/treasury_figure_r14/trials/treasury_fallen_figure_r14_rough_13k.glb')],
  ['/trial/r14_film.glb', join(root, 'out/work/treasury_figure_r14/trials/treasury_fallen_figure_r14_film.glb')],
]);

const entry = `
import * as THREE from 'three';
import cfg from './config/showcase.json';
import look from './config/look.json';
import { buildTreasuryUnit } from './src/world/treasury/index';
import { buildPillarsUnit } from './src/world/pillars';
import { WalkSimulation } from './src/walk/simulation';
import { interactLive, liveNumbers } from './src/walk/live-step';
import { pickUpTool, holsterTool } from './src/hands/tools';

const params = new URLSearchParams(location.search);
const glbUrl = params.get('glb');
const tierParam = params.get('tier') || 'rough';

const origFetch = window.fetch.bind(window);
window.fetch = (input, init) => {
  const u = typeof input === 'string' ? input : input.url;
  if (glbUrl && (u.includes('treasury_fallen_figure.glb') || u.includes('treasury_fallen_figure_rough.glb'))) {
    return origFetch(glbUrl, init);
  }
  return origFetch(input, init);
};

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(960, 540);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = look.exposure.byArea.treasury;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x171415);

const treasury = buildTreasuryUnit({ seed: cfg.seed, tier: 'rough', figureTier: tierParam === 'film' ? 'film' : 'rough' });
scene.add(treasury.group);
const loaded = await treasury.blenderReady;
if (!loaded) throw Error('Missing production treasury shell');

const hall = buildPillarsUnit({ seed: cfg.seed, tier: 'rough' });
scene.add(hall.group);
await hall.blenderReady;
hall.update(1);

const lamp = new THREE.PointLight('#ffae54', 10.5, 16, 1.65);
scene.add(lamp);

const sim = new WalkSimulation(cfg.seed);
const live = liveNumbers(cfg);
const eyeY = -3.5 + live.eyeHeightM;
Object.assign(sim.state.walker, { x: 10, y: -3.5, z: -40.162, eyeY });
sim.state.areaId = '4a';
pickUpTool(sim.state.tools, 'prybar', 'main');
holsterTool(sim.state.tools, 'prybar');

const cam = new THREE.PerspectiveCamera(52, 960 / 540, 0.02, 65);

function roomCost() {
  const images = new Set();
  let triangles = 0, batches = 0, baseTextureBytes = 0;
  treasury.group.traverseVisible(o => {
    if (!o.isMesh) return;
    const geo = o.geometry, mat = Array.isArray(o.material) ? o.material : [o.material];
    if (!mat.some(m => m.visible)) return;
    triangles += ((geo.index?.count ?? geo.getAttribute('position').count) / 3) * (o.isInstancedMesh ? o.count : 1);
    batches += Array.isArray(o.material) ? geo.groups.filter(g => mat[g.materialIndex]?.visible).length : 1;
    for (const m of mat) for (const t of Object.values(m)) {
      if (!t?.isTexture || images.has(t.source)) continue;
      const img = t.source.data; images.add(t.source); baseTextureBytes += img.width * img.height * 4;
    }
  });
  return { triangles, batches, images: images.size, baseTextureBytes };
}

function evalPath(u) {
  let ex, ez, tx, ty, tz, chestOpen = 0, jewelTaken = false;
  if (u <= 0.38) {
    const k = u / 0.38;
    ex = 7.15 + (8.85 - 7.15) * k;
    ez = -40.16 + (-40.28 - -40.16) * k;
    tx = 9.58 + (9.60 - 9.58) * k;
    ty = -2.68 + (-2.74 - -2.68) * k;
    tz = -41.94 + (-41.96 - -41.94) * k;
  } else if (u <= 0.70) {
    const k = (u - 0.38) / 0.32;
    ex = 8.85 + (10.15 - 8.85) * k;
    ez = -40.28 + (-40.30 - -40.28) * k;
    tx = 9.60 + (9.78 - 9.60) * k;
    ty = -2.74 + (-2.88 - -2.74) * k;
    tz = -41.96 + (-41.88 - -41.96) * k;
    if (u >= 0.62) chestOpen = Math.min(1, (u - 0.62) / 0.08);
  } else {
    const k = (u - 0.70) / 0.30;
    ex = 10.15 + (10.62 - 10.15) * k;
    ez = -40.30 + (-40.72 - -40.30) * k;
    tx = 9.78 + (9.50 - 9.78) * k;
    ty = -2.88 + (-2.76 - -2.88) * k;
    tz = -41.88 + (-41.98 - -41.88) * k;
    chestOpen = 1;
    jewelTaken = u >= 0.76;
  }
  return { ex, ey: eyeY, ez, tx, ty, tz, chestOpen, jewelTaken };
}

window.snapWalk = (u) => {
  const p = evalPath(u);
  treasury.setChestOpen(p.chestOpen);
  treasury.setJewelTaken(p.jewelTaken);
  treasury.update(1.0);
  lamp.position.set(p.ex + 0.22, p.ey - 0.18, p.ez - 0.14);
  cam.position.set(p.ex, p.ey, p.ez);
  cam.lookAt(p.tx, p.ty, p.tz);
  cam.fov = 52;
  cam.updateProjectionMatrix();
  renderer.render(scene, cam);
  return renderer.domElement.toDataURL('image/png').split(',')[1];
};
window.snapView = (view) => {
  if (view === 'approach' || view === 'pass' || view === 'lookback') {
    const uMap = { approach: 0.14, pass: 0.48, lookback: 0.94 };
    const p = evalPath(uMap[view]);
    treasury.setChestOpen(p.chestOpen);
    treasury.setJewelTaken(p.jewelTaken);
    treasury.update(1.0);
    lamp.position.set(p.ex + 0.22, p.ey - 0.18, p.ez - 0.14);
    cam.position.set(p.ex, p.ey, p.ez);
    cam.lookAt(p.tx, p.ty, p.tz);
    cam.fov = 52;
  } else if (view === 'collar_detail') {
    // Native detail view (exposure-neutral, identical Pass torch) focused on collar, shoulders & face
    const p = evalPath(0.48);
    treasury.setChestOpen(0);
    treasury.setJewelTaken(false);
    treasury.update(1.0);
    lamp.position.set(p.ex + 0.22, p.ey - 0.18, p.ez - 0.14);
    cam.position.set(9.45, -2.18, -40.95);
    cam.lookAt(9.48, -2.42, -41.96);
    cam.fov = 34;
  }
  cam.updateProjectionMatrix();
  renderer.render(scene, cam);
  return {
    calls: renderer.info.render.calls,
    drawnTris: renderer.info.render.triangles,
    png: renderer.domElement.toDataURL('image/png').split(',')[1],
  };
};

window.measureFull = () => {
  const f = treasury.getFallenFigureAsset();
  const shell = treasury.getBlenderAsset().object;
  treasury.group.updateMatrixWorld(true);
  const v = new THREE.Vector3();
  const low = new THREE.Vector3(0, Infinity, 0), back = new THREE.Vector3(0, 0, Infinity);
  const pts = [];
  let top = -Infinity, nearestWheelVertex = Infinity;
  f.object.traverse(o => {
    if (!o.isMesh) return;
    const pos = o.geometry.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
      pts.push(v.toArray());
      top = Math.max(top, v.y);
      if (v.y < low.y) low.copy(v);
      if (v.z < back.z) back.copy(v);
      const w = v.clone().sub(new THREE.Vector3(8.832, -3, -41.95)).applyAxisAngle(new THREE.Vector3(1, 0, 0), 0.18);
      nearestWheelVertex = Math.min(nearestWheelVertex, Math.hypot(Math.hypot(w.x, w.y) - 0.455, w.z) - 0.045);
    }
  });
  const ray = (from, dir) => new THREE.Raycaster(from, dir).intersectObject(shell, true)[0]?.point.toArray();
  const floor = ray(low.clone().add(new THREE.Vector3(0, 0.15, 0)), new THREE.Vector3(0, -1, 0));
  const wall = ray(back.clone().add(new THREE.Vector3(0, 0, 0.15)), new THREE.Vector3(0, 0, -1));
  const floorY = floor ? floor[1] : -3.5;
  const wallZ = wall ? wall[2] : -42.25;
  return {
    triangles: f.triangles,
    room: roomCost(),
    soleGap_mm: +((low.y - floorY) * 1000).toFixed(3),
    soleVerts_le_3mm: pts.filter(p => p[1] - floorY <= 0.003).length,
    backGap_mm: +((back.z - wallZ) * 1000).toFixed(3),
    wallVerts_le_3mm: pts.filter(p => p[2] - wallZ <= 0.003).length,
    crownClearance_top10cm_cm: +((Math.min(...pts.filter(p => p[1] > top - 0.10).map(p => p[2])) - wallZ) * 100).toFixed(3),
    nearestWheelVertex_cm: +(nearestWheelVertex * 100).toFixed(3),
  };
};

window.testChest = () => {
  const stages = [];
  for (const press of [false, true, true]) {
    const action = press ? interactLive(sim, live).action : 'none';
    const m = sim.state.mechanisms;
    treasury.setChestOpen(m.treasuryChestOpened ? 1 : 0);
    treasury.setJewelTaken(m.treasuryJewelTaken);
    treasury.update(1);
    stages.push({ action, open: m.treasuryChestOpened, taken: m.treasuryJewelTaken, roomTris: roomCost().triangles });
  }
  return stages;
};
`;

const { outputFiles } = await build({
  stdin: { contents: entry, resolveDir: root, loader: 'ts' },
  bundle: true,
  format: 'esm',
  target: 'es2022',
  loader: { '.woff2': 'dataurl' },
  write: false,
  logLevel: 'silent',
});

const server = createServer(async (req, res) => {
  const urlPath = req.url.split('?')[0];
  if (urlPath === '/') {
    res.setHeader('content-type', 'text/html');
    res.end('<!doctype html><meta charset="utf-8"><script type="module" src="/app.js"></script>');
  } else if (urlPath === '/app.js') {
    res.setHeader('content-type', 'text/javascript');
    res.end(outputFiles[0].contents);
  } else if (files.has(urlPath)) {
    res.setHeader('content-type', urlPath.endsWith('.glb') ? 'model/gltf-binary' : 'image/png');
    res.end(await readFile(files.get(urlPath)));
  } else {
    res.writeHead(404).end();
  }
});

await new Promise(r => server.listen(0, '127.0.0.1', r));
const uri = 'http://127.0.0.1:' + server.address().port + '/';
let browser;
try {
  const b = await launch({ width: 960, height: 540 });
  browser = b.browser;
  const results = {};
  const views = ['approach', 'pass', 'lookback', 'collar_detail'];
  const walkDir = resolve('out/work/treasury_figure_r14/walk_frames');
  await mkdir(walkDir, { recursive: true });
  const runs = [
    { key: 'installed_rough', glb: '', tier: 'rough', walk: true },
    { key: 'installed_film', glb: '', tier: 'film' },
    { key: 'r14_rough', glb: '/trial/r14_rough.glb', tier: 'rough', chest: true, walk: true },
    { key: 'r14_film', glb: '/trial/r14_film.glb', tier: 'film' },
  ];
  for (const r of runs) {
    const q = r.glb ? `?glb=${encodeURIComponent(r.glb)}&tier=${r.tier}` : `?tier=${r.tier}`;
    await b.page.goto(`${uri}${q}`);
    await b.page.waitForFunction(() => typeof window.snapView === 'function', undefined, { timeout: 60000 });
    const m = await b.page.evaluate(() => window.measureFull());
    for (const v of views) {
      const snap = await b.page.evaluate(vn => window.snapView(vn), v);
      await writeFile(join(output, `${r.key}-${v}.png`), Buffer.from(snap.png, 'base64'));
    }
    if (r.walk) {
      const N = 48;
      for (let i = 0; i < N; i++) {
        const u = i / (N - 1);
        const png = await b.page.evaluate(uu => window.snapWalk(uu), u);
        await writeFile(join(walkDir, `${r.key}_${String(i).padStart(3, '0')}.png`), Buffer.from(png, 'base64'));
      }
    }
    const chest = r.chest ? await b.page.evaluate(() => window.testChest()) : null;
    results[r.key] = { ...m, chest };
  }
  await writeFile(join(output, 'r14_live_loader_metrics.json'), JSON.stringify(results, null, 2) + '\n');
  console.log(JSON.stringify(results, null, 2));
} finally {
  if (browser) await browser.close();
  await new Promise(r => server.close(r));
}
