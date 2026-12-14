// redraw.mjs <outdir>: READ ONLY. One page of /dev/shm/q3/dist (or DTE_DIST_DIR): back and fwd views, the picture at draw 1, 2 and 18.
import { mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { openSession, writePng } from './session_shm.mjs';
let n = '0'; try { n = execSync('pgrep -fc "[c]hrom"', { encoding: 'utf8' }).trim(); } catch (e) { n = String(e.stdout ?? '0').trim() || '0'; }
if (n !== '0') { console.log('REFUSED'); process.exit(2); }
const dir = process.argv[2]; mkdirSync(dir, { recursive: true });
const s = await openSession({ tier: 'rough', scene: 'blockout', width: 1280, height: 720, quiet: true });
await s.call('setTier', 'rough');
for (const [name, cam] of [['back', [[0, -1.85, -96.0], [0, -1.6, -72.0], 43]], ['fwd', [[0, -1.85, -73.0], [0, -1.6, -92.0], 43]]]) {
  await s.call('setCamera', ...cam);
  let k = 0;
  for (const upTo of [1, 2, 18]) {
    let r; while (k < upTo) { r = await s.call('draw'); k++; }
    const png = writePng(`${dir}/${name}-draw${upTo}.png`, await s.pixels());
    console.log('REDRAW', name, upTo, String(png.pixelsSha256).slice(0, 12), 'time', r?.time, 'calls', r?.drawCalls);
  }
}
await s.close(); console.log('REDRAW_DONE');
