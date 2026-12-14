// straydiag.mjs: READ ONLY. Fresh pages (env LEGS='label=dist|...'), the first is the reference. Each page: ROUNDS rounds of the three views,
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

  const ROUNDS = Number(process.env.ROUNDS || 3);
  const facts = await page.evaluate(() => { let hooked = 0, meshes = 0; window.__sc = null; for (const s of window.__scenes) if (s.getObjectByName('desert-tomb-blockout')) window.__sc = s; window.__sc.traverse((o) => { if (o.isMesh) { meshes++; if (o.onBeforeRender && o.onBeforeRender.name === 'galleryDoorwayClipBefore') hooked++; } }); return { hooked, meshes, ms: Math.round(performance.now()) }; });
  console.log('PAGE', k, leg.label, JSON.stringify(facts), T());
  const at = (data, x, y) => { const i = (y * 1280 + x) * 4; return `${data[i]}.${data[i + 1]}.${data[i + 2]}`; };
  const coordsOf = (a, o) => { const out = []; if (!a.equals(o)) for (let i = 0; i < a.length; i += 4) if (a[i] !== o[i] || a[i + 1] !== o[i + 1] || a[i + 2] !== o[i + 2]) out.push([(i / 4) % 1280, Math.floor(i / 4 / 1280)]); return out; };
  const pxNow = async (cam, pts) => page.evaluate(async ([c, pts]) => { window.__DTE__.setCamera(...c); await window.__DTE__.draw(); await window.__DTE__.draw(); const out = []; for (const [x, y] of pts) { const r = await window.__DTE__.pixels((y * 1280 + x) * 4, 4); const b = atob(r.base64); out.push([b.charCodeAt(0), b.charCodeAt(1), b.charCodeAt(2)].join('.')); } return out; }, [cam, pts]);
  let probes = 0; const probed = new Set();
  for (let round = 1; round <= ROUNDS; round++) {
    for (const [nm, cam] of VIEWS) {
      const on = await shot(cam, false);
      if (!first[nm]) { first[nm] = on.data; console.log('REF', nm, 'from page', k, leg.label); continue; }
      const cs = coordsOf(first[nm], on.data);
      console.log('DIAG', k, leg.label, 'round', round, nm, 'clipped', on.clips, 'px', cs.length, cs.slice(0, 6).map(([x, y]) => `(${x},${y}) ${at(first[nm], x, y)}>${at(on.data, x, y)}`).join(' '), T());
      if (!cs.length || cs.length > 40 || probed.has(nm) || probes >= 2) continue;
      probed.add(nm); probes++;
      const pts = cs.slice(0, 3);
      for (const [x, y] of pts) { const nb = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) nb.push(`${at(first[nm], x + dx, y + dy)}>${at(on.data, x + dx, y + dy)}`); console.log('NEIGH', nm, `(${x},${y})`, 'reference>page, 3x3 rows:', nb.join(' ')); }
      const again = await shot(cam, false); console.log('AGAIN', nm, 'drawn again: px against the reference', coordsOf(first[nm], again.data).length, '| against the draw before', coordsOf(on.data, again.data).length);
      const off = await shot(cam, true); console.log('HELDOFF', nm, 'scissor held off: px against the reference', coordsOf(first[nm], off.data).length, '| against as built', coordsOf(again.data, off.data).length);
      // who owns the pixel: hide one object at a time, 3 levels down from the scene
      const base = await pxNow(cam, pts);
      let level = await page.evaluate(() => window.__sc.children.map((o, i) => ({ path: [i], name: o.name || o.type, vis: o.visible })));
      for (let depth = 0; depth < 4 && level.length; depth++) {
        const hits = [];
        for (const c of level) {
          if (!c.vis) continue;
          await page.evaluate((path) => { let o = window.__sc; for (const i of path) o = o.children[i]; o.visible = false; }, c.path);
          const v = await pxNow(cam, pts);
          await page.evaluate((path) => { let o = window.__sc; for (const i of path) o = o.children[i]; o.visible = true; }, c.path);
          if (v.join() !== base.join()) hits.push({ ...c, v });
        }
        console.log('OWNER', nm, 'depth', depth, 'tried', level.filter((c) => c.vis).length, 'base', base.join(' '), '| hiding changes the px:', hits.map((h) => `${h.name} -> ${h.v.join(' ')}`).join(' ; ').slice(0, 700));
        level = [];
        for (const h of hits.slice(0, 4)) level.push(...await page.evaluate((path) => { let o = window.__sc; for (const i of path) o = o.children[i]; return o.children.map((ch, i) => ({ path: [...path, i], name: ch.name || ch.type, vis: ch.visible })); }, h.path));
        if (level.length > 80) level = level.slice(0, 80);
      }
      const restored = await shot(cam, false); console.log('RESTORED', nm, 'px against the draw before the probe', coordsOf(again.data, restored.data).length);
      await page.evaluate(async () => { await window.__DTE__.still('gallery.test'); });
      const re = await shot(cam, false); console.log('RESTILL', nm, 'after the still is retaken: px against the reference', coordsOf(first[nm], re.data).length, T());
    }
  }
  await b.browser.close(); await server.close();
}
console.log('DIAG_DONE');
