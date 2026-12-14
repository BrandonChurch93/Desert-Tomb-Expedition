// straydiag3.mjs (as straydiag2, and the arrival order of the hall's stone files is forced: LEGS='label=dist@file.glb:ms+file2.glb:ms|...').
// straydiag2.mjs (signatures of each page: ids, draw order keys, stone geometry, camera; one round against the reference). From straydiag.mjs: READ ONLY. Fresh pages (env LEGS='label=dist|...'), the first is the reference. Each page: ROUNDS rounds of the three views,
// each against the reference; where a view differs: drawn again, drawn with the scissor held off, the pixel's neighbours, which objects
// (hidden one at a time, 3 levels down) own the pixel, and again after the still is retaken. Unmarked, no pictures kept.
// from stray.mjs: READ ONLY. Fresh pages of two builds in turn (env LEGS='label=dist|...'). On each page: near-door, gallery-fwd, gallery-back
// (fires lit), drawn with the doorway clip as built and with the browser's scissor switch held off. Reports the px that differ from
// the first page, the values at given pixels, and clip on against held off on the same page. Unmarked, no pictures kept.
import { execSync } from 'node:child_process';
import { launch } from '../../../../tools/lib/browser.mjs';
import { serveDist } from './serve_shm.mjs';
let n = '0'; try { n = execSync('pgrep -fc "[c]hrom"', { encoding: 'utf8' }).trim(); } catch (e) { n = String(e.stdout ?? '0').trim() || '0'; }
if (n !== '0') { console.log('REFUSED: a Chromium is running'); process.exit(2); }
const LEGS = process.env.LEGS.split('|').map((x) => { const [label, rest] = x.split('='); const [dist, d] = rest.split('@'); return { label, dist, delays: (d || '').split('+').filter(Boolean).map((s) => s.split(':')) }; });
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
  for (const [file, ms] of leg.delays) await page.route(`**/${file}`, async (route) => { await new Promise((r) => setTimeout(r, Number(ms))); await route.continue(); });
  if (leg.delays.length) console.log('HELD BACK', k, leg.label, JSON.stringify(leg.delays));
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


  const sig = await page.evaluate(async () => {
    window.__sc = null; for (const s of window.__scenes) if (s.getObjectByName('desert-tomb-blockout')) window.__sc = s;
    const fnv = (h, v) => { h ^= v; return Math.imul(h, 16777619) >>> 0; };
    const hs = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) h = fnv(h, str.charCodeAt(i)); return h.toString(16); };
    const hb = (arr) => { const u = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength); let h = 2166136261; for (let i = 0; i < u.length; i++) h = fnv(h, u[i]); return h.toString(16); };
    const arch = window.__sc.getObjectByName('gallery_architecture');
    const all = []; const archRows = []; const geo = []; let n = 0;
    window.__sc.traverse((o) => { if (!o.isMesh && !o.isPoints && !o.isLine) return; n++; const m = Array.isArray(o.material) ? o.material : [o.material]; all.push(`${o.name}:${o.id}:${m.map((x) => x && x.id).join('+')}:${o.renderOrder}`); });
    // the order of the stone among itself and against everything else: sorted as three sorts solid things that stand at one place
    const order = []; window.__sc.traverse((o) => { if (!o.isMesh) return; const m = Array.isArray(o.material) ? o.material : [o.material]; for (const x of m) if (x) order.push([o.renderOrder, x.id, o.id, o.name]); });
    order.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
    arch.traverse((o) => { if (!o.isMesh) return; const m = Array.isArray(o.material) ? o.material : [o.material];
      archRows.push(`${o.name}:${o.id}:${m.map((x) => x && x.id).join('+')}`);
      const p = o.geometry.getAttribute('position'); geo.push(`${o.name}:${hb(p.array)}:${o.isInstancedMesh ? hb(o.instanceMatrix.array) + ':' + o.count : '-'}:${hb(new Float32Array(o.matrixWorld.elements))}:${o.geometry.index ? hb(o.geometry.index.array) : '-'}`); });
    const names = order.map((r) => r[3]); const rank = (nm) => names.indexOf(nm);
    return { meshes: n, idsAll: hs(all.join('|')), orderNames: hs(names.join('|')), archIds: hs(archRows.join('|')), archGeo: hs(geo.join('|')), archRows: archRows.join(' '), geoRows: geo.join(' '),
      ranks: ['arch_pillar', 'arch_wall_side', 'arch_beam', 'arch_ceiling', 'arch_floor', 'arch_end_wall', 'arch_end_wall_south', 'gallery_shell_liner'].map((nm) => `${nm}=${rank(nm)}`).join(' '), orderList: names };
  });
  if (!globalThis.__order0) { globalThis.__order0 = sig.orderList; globalThis.__arch0 = sig.archRows; globalThis.__geo0 = sig.geoRows; }
  const o0 = globalThis.__order0; let firstDiff = -1; for (let i = 0; i < Math.max(o0.length, sig.orderList.length); i++) if (o0[i] !== sig.orderList[i]) { firstDiff = i; break; }
  console.log('SIG', k, leg.label, 'meshes', sig.meshes, 'ids of all', sig.idsAll, '| order of solid things by name', sig.orderNames, firstDiff < 0 ? '(same as page 1)' : `(differs from page 1 first at place ${firstDiff}: ${o0[firstDiff]} > ${sig.orderList[firstDiff]})`, '| stone ids', sig.archIds, sig.archRows === globalThis.__arch0 ? '(same)' : '(DIFFER)', '| stone geometry', sig.archGeo, sig.geoRows === globalThis.__geo0 ? '(same)' : '(DIFFER)', '|', sig.ranks, T());
  if (sig.archRows !== globalThis.__arch0) console.log('ARCHIDS', k, sig.archRows.slice(0, 900));
  if (sig.geoRows !== globalThis.__geo0) { const a = globalThis.__geo0.split(' '), c = sig.geoRows.split(' '); console.log('GEODIFF', k, c.filter((x, i) => x !== a[i]).join(' ').slice(0, 900)); }
  const at = (data, x, y) => { const i = (y * 1280 + x) * 4; return `${data[i]}.${data[i + 1]}.${data[i + 2]}`; };
  const coordsOf = (a, o) => { const out = []; if (!a.equals(o)) for (let i = 0; i < a.length; i += 4) if (a[i] !== o[i] || a[i + 1] !== o[i + 1] || a[i + 2] !== o[i + 2]) out.push([(i / 4) % 1280, Math.floor(i / 4 / 1280)]); return out; };
  for (const [nm, cam] of VIEWS) {
    const on = await shot(cam, false);
    if (!first[nm]) { first[nm] = on.data; console.log('REF', nm, 'from page', k, leg.label); continue; }
    const cs = coordsOf(first[nm], on.data);
    console.log('DIAG', k, leg.label, nm, 'clipped', on.clips, 'px', cs.length, cs.slice(0, 6).map(([x, y]) => `(${x},${y}) ${at(first[nm], x, y)}>${at(on.data, x, y)}`).join(' '), T());
  }
  await b.browser.close(); await server.close();
}
console.log('DIAG_DONE');
