// eye29.mjs --name k1_r29e_<state> [--tier film]: round 29, one frame from the walker's own eye. config walk.eyeHeightM is 1.65 m; the gallery floor is at y -3.5,
// so the eye is at y -1.85 (the gallery look camera of world/layout.json stands lower, at -2.014). The walker stands where that look camera stands
// (x 0, z -71.277), with its lens (61.84 degrees), and looks at King 1's chest as walk28.mjs does. Tick 120, the carried torch with the camera, as the engine places it.
import { join } from 'node:path';
import { openSession, writePng, args, nowS } from '../../../tools/lib/session.mjs';
import { writeJson, OUT } from '../../../tools/lib/record.mjs';
const a = args();
const tier = a.tier || 'film';
const LOOK = [-3.55, -1.0, -75.40], POS = [0, -1.85, -71.277];
const s = await openSession({ tier, scene: 'blockout', quiet: true });
try {
  await s.call('setFormat', 64, 36);
  await s.call('still', 'gallery.king1.close');
  await s.call('setFormat', Number(a.w || 1360), Number(a.h || 765));
  const cam = await s.call('setCamera', POS, LOOK, 61.84);
  const t0 = nowS();
  const r = await s.call('draw');
  const px = await s.pixels();
  const file = join(OUT, 'stills', `${a.name}.png`);
  const png = writePng(file, px);
  console.log(file, png.fileSha256, r.samples, 120, (nowS() - t0).toFixed(1));
  writeJson(join(OUT, 'stills', `${a.name}.json`), { what: 'out/work/king1/eye29.mjs', tier, codeHash: s.code, position: POS, lookAt: LOOK, vfov: 61.84, camera: cam, samples: r.samples, file: png.path, bytes: png.bytes, fileSha256: png.fileSha256, pixelsSha256: png.pixelsSha256, drawSeconds: nowS() - t0 });
} finally { await s.close(); }
