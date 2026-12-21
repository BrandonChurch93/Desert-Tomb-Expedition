// walk32b.mjs (round 32: walk32.mjs with --from K: the take's frames 0..K-1 are stepped by the engine's own step(5) but NOT drawn or written, so frames K..N-1 keep the take's own ticks and cameras at a smaller cost in bytes)
// walk32.mjs (round 31: walk28.mjs with --y, the eye height, and --z0, where the walk starts; the rest as below)
// walk28.mjs --name k1_r28w_<state> [--tier film] [--n 20]: round 28, a short walk past King 1 from the gallery's own view, under the engine's own torch flicker.
// The camera stands on the hall's middle line at the gallery look camera's height (-2.014) with that camera's lens (61.84 degrees), and walks from the
// door end toward King 1 at config walk.walkSpeedMps (1.3 m/s), 5 ticks of the engine's 60 Hz clock a frame (12 frames a second, 0.1083 m a frame),
// looking at the king's chest the whole way, as a walker turns his head to him. The carried torch stands with the camera, as the engine places it.
// Before every frame after the first the engine's own step(5) is called, so the flame's flicker is the engine's, the same ticks for every state.
import { join } from 'node:path';
import { openSession, writePng, args, nowS } from '../../../tools/lib/session.mjs';
import { writeJson, OUT } from '../../../tools/lib/record.mjs';
const a = args();
const tier = a.tier || 'film';
const N = Number(a.n || 20), Z0 = Number(a.z0 || -70.4), DZ = -1.3 * 5 / 60;
const FROM = Number(a.from || 0);
const LOOK = [-3.55, -1.0, -75.40];
const s = await openSession({ tier, scene: 'blockout', quiet: true });
try {
  await s.call('setFormat', 64, 36);
  await s.call('still', 'gallery.king1.close');           // the gallery's tier and the hall's view state (carried torch on, tick 120); this small frame is thrown away
  await s.call('setFormat', Number(a.w || 1360), Number(a.h || 765));
  const frames = [];
  for (let i = 0; i < N; i++) {
    const tick = i === 0 ? 120 : await s.call('step', 5);
    if (i < FROM) continue;
    const z = Z0 + DZ * i;
    const cam = await s.call('setCamera', [0, Number(a.y || -2.014), z], LOOK, 61.84);
    const t0 = nowS();
    const r = await s.call('draw');
    const px = await s.pixels();
    const file = join(OUT, 'stills', `${a.name}_${String(i).padStart(2, '0')}.png`);
    const png = writePng(file, px);
    frames.push({ i, z, tick, camera: cam, samples: r.samples, file: png.path, bytes: png.bytes, fileSha256: png.fileSha256, pixelsSha256: png.pixelsSha256 });
    console.log(file, png.fileSha256, r.samples, tick, (nowS() - t0).toFixed(1));
  }
  writeJson(join(OUT, 'stills', `${a.name}.json`), { what: 'out/work/king1/walk32b.mjs', from: FROM, tier, codeHash: s.code, lookAt: LOOK, vfov: 61.84, frames });
} finally { await s.close(); }
