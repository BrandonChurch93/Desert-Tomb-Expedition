// cams30.mjs --name k1_r30_<state> [--tier film] [--views walk,close,front]: round 30, King 1 from the walker's eye and straight ahead, one session a state.
// walk : exactly eye29.mjs's frame (1360 x 765): the walker's eye (config walk.eyeHeightM 1.65 m over the gallery floor y -3.5 = y -1.85) where the gallery look
//        camera stands (x 0, z -71.277), its lens (61.84 degrees), looking at King 1's chest; 5.5 m from the fists. Tick 120, carried torch with the camera.
// close: the same eye height, lens and aim, walked up along the same line to 1.5 m (on the floor) from the aim point; 2720 x 1530. A close approach, not a new lens.
// front: front.mjs's own "front" (the whole figure at the approved T-D's framing, 2720 x 1530).
// Views are drawn in the order given; no view is added to the engine; nothing is marked on a frame.
import { join } from 'node:path';
import { openSession, writePng, args, nowS } from '../../../tools/lib/session.mjs';
import { writeJson, OUT } from '../../../tools/lib/record.mjs';
const a = args();
const tier = a.tier || 'film';
const LOOK = [-3.55, -1.0, -75.40], POS = [0, -1.85, -71.277];
const dx = POS[0] - LOOK[0], dz = POS[2] - LOOK[2], dl = Math.hypot(dx, dz);
const CAMS = {
  walk: { p: POS, l: LOOK, f: 61.84, w: 1360, h: 765 },
  close: { p: [LOOK[0] + 1.5 * dx / dl, -1.85, LOOK[2] + 1.5 * dz / dl], l: LOOK, f: 61.84, w: 2720, h: 1530 },
  front: { p: [1.50, -1.035, -75.40], l: [-3.85, -1.035, -75.40], f: 42.3, w: 2720, h: 1530 },
};
const s = await openSession({ tier, scene: 'blockout', quiet: true });
const t00 = nowS();
try {
  await s.call('setFormat', 64, 36);
  await s.call('still', 'gallery.king1.close');           // the gallery's tier and the hall's view state (carried torch on, tick 120); this small frame is thrown away
  const loadS = nowS() - t00;
  for (const v of String(a.views || 'walk,close,front').split(',')) {
    const c = CAMS[v];
    await s.call('setFormat', c.w, c.h);
    const cam = await s.call('setCamera', c.p, c.l, c.f);
    const t0 = nowS();
    const r = await s.call('draw');
    const px = await s.pixels();
    const file = join(OUT, 'stills', `${a.name}_${v}.png`);
    const png = writePng(file, px);
    const drawS = nowS() - t0;
    writeJson(file.replace(/\.png$/, '.json'), { what: 'out/work/king1/cams30.mjs', view: v, tier, codeHash: s.code, position: c.p, lookAt: c.l, vfov: c.f, camera: cam, samples: r.samples, firstStillSeconds: loadS, drawSeconds: drawS, file: png.path, bytes: png.bytes, fileSha256: png.fileSha256, pixelsSha256: png.pixelsSha256 });
    console.log(file, png.fileSha256, r.samples, drawS.toFixed(1));
  }
} finally { await s.close(); }
