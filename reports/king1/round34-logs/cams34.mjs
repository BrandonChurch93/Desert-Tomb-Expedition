// cams34.mjs: cams33.mjs unchanged but for where it writes (memory, /dev/shm/k1r34/stills, not disk). Same UNFORCED eye and the same four views p1,p2 (passing) and t1,t2 (standing, turned in plan).
// Unforced: the eye is on the aisle's centre line (x 0) at config walk.eyeHeightM 1.65 m over the gallery floor y -3.5 (y -1.85), LEVEL (no pitch, the aim point is at eye height),
//   lens 61.84 degrees (the gallery look camera's), 1360 x 765, tick 120, carried torch with the camera. Nothing is aimed at the hands.
// p1, p2 : PASSING, heading straight down the aisle (-z), 6.0 m and 4.1 m before King 1's place (z -69.4, z -71.3; he stands at x -3.55..-3.85, z -75.40).
// t1, t2 : TURNING, the same eye turned in plan only toward King 1's place (x -3.55, z -75.40): 2.0 m before him (z -73.4) and abreast of him (z -75.4).
// Views are drawn in the order given; no view is added to the engine; nothing is marked on a frame.
import { join } from 'node:path';
import { openSession, writePng, args, nowS } from '../../../tools/lib/session.mjs';
import { writeJson, OUT } from '../../../tools/lib/record.mjs';
const a = args();
const tier = a.tier || 'film';
const EY = -1.85, K = [-3.55, EY, -75.40];
const CAMS = {
  p1: { p: [0, EY, -69.4], l: [0, EY, -79.4], f: 61.84, w: 1360, h: 765 },
  p2: { p: [0, EY, -71.3], l: [0, EY, -81.3], f: 61.84, w: 1360, h: 765 },
  t1: { p: [0, EY, -73.4], l: K, f: 61.84, w: 1360, h: 765 },
  t2: { p: [0, EY, -75.4], l: K, f: 61.84, w: 1360, h: 765 },
};
const s = await openSession({ tier, scene: 'blockout', quiet: true });
const t00 = nowS();
try {
  await s.call('setFormat', 64, 36);
  await s.call('still', 'gallery.king1.close');           // the gallery's tier and the hall's view state (carried torch on, tick 120); this small frame is thrown away
  const loadS = nowS() - t00;
  for (const v of String(a.views || 'p1,p2,t1,t2').split(',')) {
    const c = CAMS[v];
    await s.call('setFormat', c.w, c.h);
    const cam = await s.call('setCamera', c.p, c.l, c.f);
    const t0 = nowS();
    const r = await s.call('draw');
    const px = await s.pixels();
    const file = join('/dev/shm/k1r34/stills', `${a.name}_${v}.png`);
    const png = writePng(file, px);
    const drawS = nowS() - t0;
    writeJson(file.replace(/\.png$/, '.json'), { what: 'out/work/king1/cams33.mjs', view: v, tier, codeHash: s.code, position: c.p, lookAt: c.l, vfov: c.f, camera: cam, samples: r.samples, firstStillSeconds: loadS, drawSeconds: drawS, file: png.path, bytes: png.bytes, fileSha256: png.fileSha256, pixelsSha256: png.pixelsSha256 });
    console.log(file, png.fileSha256, r.samples, drawS.toFixed(1));
  }
} finally { await s.close(); }
