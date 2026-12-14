// straypair.mjs (control): every page against every other page, pairwise, with the coordinates.
// from stray.mjs: READ ONLY. Fresh pages of two builds in turn (env LEGS='label=dist|...'). On each page: near-door, gallery-fwd, gallery-back
// (fires lit), drawn with the doorway clip as built and with the browser's scissor switch held off. Reports the px that differ from
// the first page, the values at given pixels, and clip on against held off on the same page. Unmarked, no pictures kept.
import { execSync } from 'node:child_process';
import { launch } from '../../../../tools/lib/browser.mjs';
import { serveDist } from './serve_shm.mjs';
let n = '0'; try { n = execSync('pgrep -fc "[c]hrom"', { encoding: 'utf8' }).trim(); } catch (e) { n = String(e.stdout ?? '0').trim() || '0'; }
if (n !== '0') { console.log('REFUSED: a Chromium is running'); process.exit(2); }
const LEGS = process.env.LEGS.split('|').map((x) => ({ label: x.split('=')[0], dist: x.split('=')[1] }));
const T = () => new Date().toLocaleTimeString('en-GB', { timeZone: 'America/Boise' });
const VIEWS = [['near', [[0, -1.85, -78.0], [0, -1.6, -70.3], 43], [[1157, 300]]], ['fwd', [[0, -1.85, -73.0], [0, -1.6, -92.0], 43], [[947, 48], [272, 91], [504, 230]]], ['back', [[0, -1.85, -96.0], [0, -1.6, -72.0], 43], [[991, 121]]]];
const first = {}; const keep = {};
const diff = (a, o) => { let px = 0, mx = 0; const at = []; if (!a.equals(o)) for (let i = 0; i < a.length; i += 4) { const dd = Math.max(Math.abs(a[i] - o[i]), Math.abs(a[i + 1] - o[i + 1]), Math.abs(a[i + 2] - o[i + 2])); if (dd) { px++; if (dd > mx) mx = dd; if (at.length < 6) at.push(`${(i / 4) % 1280},${Math.floor(i / 4 / 1280)}`); } } return `px ${px} max ${mx}${at.length ? ' at ' + at.join(' ') : ''}`; };
let k = 0;
for (const leg of LEGS) {
  k++;
  const server = await serveDist({ dir: leg.dist });
  const b = await launch({ width: 1280, height: 720 });
  const page = b.page;
  await page.addInitScript(() => {
    window.__scenes = [];
    window.__THREE_DEVTOOLS__ = new EventTarget();
    window.__THREE_DEVTOOLS__.addEventListener('observe', (e) => { if (e.detail && e.detail.isScene) window.__scenes.push(e.detail); });
    window.__clipOff = false; window.__clips = 0; window.__gls = 0;
    const wrap = (proto) => {
      if (!proto) return; const get = proto.getContext;
      proto.getContext = function (type, ...rest) {
        const gl = get.call(this, type, ...rest);
        if (gl && /webgl/.test(String(type)) && !gl.__sc4) {
          gl.__sc4 = true; window.__gls++;
          const enable = gl.enable.bind(gl);
          gl.enable = (cap) => { if (cap === gl.SCISSOR_TEST) { window.__clips++; if (window.__clipOff) return; } enable(cap); };
        }
        return gl;
      };
    };
    wrap(window.HTMLCanvasElement && HTMLCanvasElement.prototype); wrap(window.OffscreenCanvas && OffscreenCanvas.prototype);
  });
  await page.goto(`${server.url}?mode=capture&tier=rough&scene=blockout`);
  await page.evaluate(() => window.__DTE__.ready);
  await page.evaluate(async () => { window.__DTE__.setFormat(1280, 720); await window.__DTE__.setTier('rough'); await window.__DTE__.still('gallery.test'); });
  const pixels = async () => {
    const chunk = 6 * 1024 * 1024; let from = 0; const parts = []; let length = Infinity;
    while (from < length) { const r = await page.evaluate(([f, c]) => window.__DTE__.pixels(f, c), [from, chunk]); length = r.length; parts.push(Buffer.from(r.base64, 'base64')); from += chunk; }
    return Buffer.concat(parts);
  };
  const shot = async (cam, off) => {
    const r = await page.evaluate(async ([c, off]) => { window.__clipOff = off; window.__clips = 0; window.__DTE__.setCamera(...c); await window.__DTE__.draw(); const r = await window.__DTE__.draw(); window.__clipOff = false; return { calls: r?.drawCalls, clips: window.__clips }; }, [cam, off]);
    return { ...r, data: await pixels() };
  };
  // rows are stored top-down or bottom-up? read both ways once and say which matches the picture files: here the buffer's own order is used
  for (const [nm, cam, pts] of VIEWS) {
    const on = await shot(cam, false); const off = await shot(cam, true);
    if (!first[nm]) first[nm] = on.data; (keep[nm] ??= []).push(on.data);
    const vals = pts.map(([x, y]) => { const i = (y * 1280 + x) * 4; return `(${x},${y}) ${on.data[i]}.${on.data[i + 1]}.${on.data[i + 2]}`; }).join(' ');
    console.log('STRAY', k, leg.label, nm, 'clipped', on.clips, '| on vs held off:', diff(on.data, off.data), '| vs first page:', diff(first[nm], on.data), '| values', vals, T());
  }
  await b.browser.close(); await server.close();
}

const coords = (a, o) => { const at = []; for (let i = 0; i < a.length; i += 4) { if (a[i] !== o[i] || a[i + 1] !== o[i + 1] || a[i + 2] !== o[i + 2]) at.push(`(${(i / 4) % 1280},${Math.floor(i / 4 / 1280)}) ${a[i]}.${a[i + 1]}.${a[i + 2]}>${o[i]}.${o[i + 1]}.${o[i + 2]}`); } return at; };
for (const nm of Object.keys(keep)) {
  const pages = keep[nm]; const seen = new Map(); let pairsDiff = 0, pairs = 0;
  for (let i = 0; i < pages.length; i++) for (let j = i + 1; j < pages.length; j++) { pairs++; if (pages[i].equals(pages[j])) { console.log('PAIR', nm, i + 1, j + 1, 'px 0'); continue; } pairsDiff++; const c = coords(pages[i], pages[j]); console.log('PAIR', nm, i + 1, j + 1, 'px', c.length, c.slice(0, 12).join(' ')); for (const x of c) { const k = x.split(' ')[0]; seen.set(k, (seen.get(k) ?? 0) + 1); } }
  console.log('PAIRSUM', nm, 'pages', pages.length, 'pairs', pairs, 'pairs that differ', pairsDiff, 'coordinates ever differing', JSON.stringify([...seen.entries()]));
}
console.log('STRAY_DONE');

