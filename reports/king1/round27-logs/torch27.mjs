// torch27.mjs --name k1_r27t_<state> [--tier film] [--n 17]: round 27, a short moving torch pass by King 1.
// The engine's carried torch stands with the camera (src/scene/carriedTorchByPlace.ts: computeStandInTorchPosition), so the torch is moved by moving the camera,
// as the film's walker carries it: the camera goes down the hall's middle line (x 0, the gallery look camera's own height -2.014) from z -73.4 to -77.4
// (2 m before King 1 to 2 m past him, 0.25 m a frame) and looks at his mouth the whole way through a long lens (7 degrees), 1360 x 765.
// The page's own setCamera and draw; no view is added to the engine; the torch's flicker stands still (no tick is stepped).
import { join } from 'node:path';
import { openSession, writePng, args, nowS } from '../../../tools/lib/session.mjs';
import { writeJson, OUT } from '../../../tools/lib/record.mjs';
const a = args();
const tier = a.tier || 'film';
const N = Number(a.n || 17), Z0 = -73.4, Z1 = -77.4;
const s = await openSession({ tier, scene: 'blockout', quiet: true });
try {
  await s.call('setFormat', 64, 36);
  await s.call('still', 'gallery.king1.close');           // the gallery's tier and the hall's view state (carried torch on), as the close view sets them; this small frame is thrown away
  await s.call('setFormat', 1360, 765);
  const frames = [];
  for (let i = 0; i < N; i++) {
    const z = Z0 + (Z1 - Z0) * i / (N - 1);
    const cam = await s.call('setCamera', [0, -2.014, z], [-3.55, -0.12, -75.40], 7.0);
    const t0 = nowS();
    const r = await s.call('draw');
    const px = await s.pixels();
    const file = join(OUT, 'stills', `${a.name}_${String(i).padStart(2, '0')}.png`);
    const png = writePng(file, px);
    frames.push({ i, z, camera: cam, samples: r.samples, file: png.path, bytes: png.bytes, fileSha256: png.fileSha256, pixelsSha256: png.pixelsSha256 });
    console.log(file, png.fileSha256, r.samples, (nowS() - t0).toFixed(1));
  }
  writeJson(join(OUT, 'stills', `${a.name}.json`), { what: 'out/work/king1/torch27.mjs', tier, codeHash: s.code, frames });
} finally { await s.close(); }
