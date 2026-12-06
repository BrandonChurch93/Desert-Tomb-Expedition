// Numerical sculpt-camera handoff. No image, render, overlay, or browser is opened.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { PerspectiveCamera, Vector3 } from 'three';
import { createServer } from 'vite';
import { loadConfig, ROOT } from './lib/config.mjs';

export function cameraReference(fit, size, room, fight) {
  const { width, height } = size, aspect = width / height;
  const cam = new PerspectiveCamera(fit.vfovDeg, aspect, 0.01, 1000);
  cam.position.set(...fit.pos);
  cam.lookAt(...fit.lookAt);
  cam.updateMatrixWorld(true);
  const positions = { aim: fit.lookAt, fightFloor: [fight[0], room.floor_level, fight[2]],
    raisedProbe: [fight[0], (room.floor_level + room.bounds.max[1]) / 2, fight[2]] };
  for (const [id, name] of [['left7','Plinth, left 7'], ['right7','Plinth, right 7'],
    ['left8','Plinth, left 8'], ['right8','Plinth, right 8']]) {
    const s = room.solids.find(x => x.name === name);
    if (!s) throw Error('Missing layout anchor: '+name);
    positions[id] = [s.centre[0], s.centre[1] + s.size[1] / 2, s.centre[2]];
  }
  const landmarks = Object.fromEntries(Object.entries(positions).map(([id, world]) => {
    const p = new Vector3(...world).project(cam);
    return [id, { world, uv: [(p.x+1)/2, (1-p.y)/2] }];
  }));
  return { view: 'scorpion.fit', width, height, coordinateSystem: 'metres, +Y up, camera toward -Z; uv origin at top left',
    camera: { position: fit.pos, lookAt: fit.lookAt, vfovDeg: fit.vfovDeg,
      hfovDeg: 2*Math.atan(Math.tan(fit.vfovDeg*Math.PI/360)*aspect)*180/Math.PI }, landmarks };
}

// Compare independently projected coordinates from the actual offline render camera, not a quoted focal length.
export function verifyProjection(ref, observed) {
  if (observed?.width !== ref.width || observed?.height !== ref.height)
    throw Error('Observed image dimensions must match the runtime render.');
  const ids = Object.keys(ref.landmarks);
  if (!observed.uv || Object.keys(observed.uv).length !== ids.length ||
      !ids.every(id => Object.hasOwn(observed.uv, id))) throw Error('Missing or unexpected landmark.');
  const errors = ids.map(id => {
    const uv = observed.uv[id], expected = ref.landmarks[id].uv;
    if (!Array.isArray(uv) || uv.length !== 2 || !uv.every(Number.isFinite)) throw Error('Invalid observed UV: '+id);
    return { id, errorPx: Math.hypot((uv[0]-expected[0])*ref.width, (uv[1]-expected[1])*ref.height) };
  });
  const maxErrorPx = Math.max(...errors.map(e => e.errorPx));
  return { ok: maxErrorPx <= 0.5, maxErrorPx, tolerancePx: 0.5, errors };
}

async function main(args) {
  if (!(args.length === 0 || (args.length === 2 && args[0] === '--check')))
    throw Error('Usage: node tools/scorpion-camera.mjs [--check observed.json]');
  const config = loadConfig();
  const server = await createServer({ root: ROOT, logLevel: 'silent',
    server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom' });
  try {
    const [film, layout, state] = await Promise.all([
      server.ssrLoadModule('/src/capture/filmShots.ts'), server.ssrLoadModule('/src/scenes/colliders.ts'),
      server.ssrLoadModule('/src/scenes/mechanisms.ts') ]);
    const room = layout.LAYOUT_AREAS.find(a => a.id === '7');
    const ref = cameraReference(film.scorpionFitCamera(), config.formats.sceneStill, room, state.SCORPION_FIGHT_POS);
    const result = args.length ? verifyProjection(ref, JSON.parse(readFileSync(args[1], 'utf8'))) : ref;
    console.log(JSON.stringify(result, null, 2));
    if (result.ok === false) process.exitCode = 1;
  } finally { await server.close(); }
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href)
  main(process.argv.slice(2)).catch(e => { console.error(e.message); process.exitCode = 1; });
