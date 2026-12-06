// walk.mjs <label> [frames=108] [tier=rough] [size=640x360] [first=0] [stride=1]: ONE fresh capture page; the regular
// gallery.look state (six torches lit, carried torch), then an eye 1.65 m over the gallery floor (y -1.85) walks the
// aisle at 1.3 m/s from z -71.0, 12 pictures a second (5 ticks of the existing clock each), looking down the far aisle,
// then to the left near wall, then to the right near wall, then down the far aisle again. Unmarked frames to
// out/work/r37/mov/<label>/w<i>.png, one JSON line each in records.jsonl (draw time in ms = the cost).
import { appendFileSync, mkdirSync } from 'node:fs';
import { openSession, writePng } from '../../../../tools/lib/session.mjs';
const [label, nArg, tier = 'rough', size = '640x360', first = '0', stride = '1'] = process.argv.slice(2);
const N = Number(nArg ?? 108); const [W, H] = size.split('x').map(Number);
const dir = `out/work/r37/mov/${label}`; mkdirSync(dir, { recursive: true });
const s = await openSession({ tier, scene: 'blockout', width: W, height: H, quiet: true });
await s.call('still', 'gallery.look');
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const bump = (x, a, b) => sm(a, a + 0.8, x) * (1 - sm(b - 0.8, b, x));
const st0 = await s.call('state');
console.log(label, 'state0 area', st0?.areaId, 'tick', st0?.tick, 'lit', JSON.stringify(st0?.mechanisms?.galleryTorchesLit));
let total = 0, n = 0;
for (let i = 0; i < N; i++) {
  const time = i / 12;
  const tick = await s.call('step', 5);
  if (i < Number(first) || (i - Number(first)) % Number(stride)) continue;
  const z = -71.0 - 1.3 * time;
  const yaw = (60 * bump(time, 2.0, 4.5) - 60 * bump(time, 4.75, 7.25)) * Math.PI / 180;
  const pos = [0, -1.85, z];
  const at = [-Math.sin(yaw) * 10, -2.02, z - Math.cos(yaw) * 10];
  await s.call('setCamera', pos, at);
  const t0 = Date.now(); const r = await s.call('draw'); const ms = Date.now() - t0; total += ms; n++;
  const png = writePng(`${dir}/w${String(i).padStart(3, '0')}.png`, await s.pixels());
  appendFileSync(`${dir}/records.jsonl`, JSON.stringify({ label, revision: process.env.TRIAL_REV, trackedChanges: Number(process.env.TRIAL_DIRTY), tier, size, i, timeS: +time.toFixed(3), tick, pos, lookAt: at.map((v) => +v.toFixed(3)), drawMs: ms, calls: r?.calls, triangles: r?.triangles, pixelsSha256: png.pixelsSha256, fileSha256: png.fileSha256 }) + '\n');
  if (i % 12 === 0) console.log(label, 'i', i, 'tick', tick, 'z', z.toFixed(2), 'yaw', (yaw * 180 / Math.PI).toFixed(0), String(png.pixelsSha256).slice(0, 8), ms, 'ms');
}
const st1 = await s.call('state');
console.log(label, 'state1 area', st1?.areaId, 'tick', st1?.tick, 'lit', JSON.stringify(st1?.mechanisms?.galleryTorchesLit));
console.log(label, 'frames', n, 'mean draw ms', (total / Math.max(1, n)).toFixed(0));
const bad = (s.consoleLines ?? []).filter((l) => /error|fail|warn/i.test(String(l))).slice(0, 12).map((l) => String(l).slice(0, 240));
console.log(label, 'console lines of concern', bad.length, JSON.stringify(bad).slice(0, 900));
await s.close();
console.log('WALK_DONE', label, new Date().toISOString());
