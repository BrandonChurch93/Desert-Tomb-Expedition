// esc6.mjs <dist>: READ ONLY. ONE page. The escape walk take (escape.walk: the collapse sequence as the engine itself records it),
// frame by frame at a step: each frame drawn with the doorway clip at work and with the browser's scissor switch held off; in the
// gallery also with the shell liner hidden; the hall's shell pieces watched for any move; then the clip's stand-down measured by
// moving one shell piece in the page. Unmarked, no pictures kept unless OUT is set.
import { execSync } from 'node:child_process';
import { launch } from '../../../../tools/lib/browser.mjs';
import { serveDist } from './serve_shm.mjs';
let n = '0'; try { n = execSync('pgrep -fc "[c]hrom"', { encoding: 'utf8' }).trim(); } catch (e) { n = String(e.stdout ?? '0').trim() || '0'; }
if (n !== '0') { console.log('REFUSED: a Chromium is running'); process.exit(2); }
const [d] = process.argv.slice(2); const STEP = Number(process.env.STEP || 0);
const SKIP = process.env.SKIP === '1'; // only what follows the walks: slab shut, the neighbours, the sizes
const T = () => new Date().toLocaleTimeString('en-GB', { timeZone: 'America/Boise' });
const server = await serveDist({ dir: d });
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
await page.evaluate(async () => { window.__DTE__.setFormat(1280, 720); await window.__DTE__.setTier('rough'); });
const pixels = async () => {
  const chunk = 6 * 1024 * 1024; let from = 0; const parts = []; let length = Infinity;
  while (from < length) { const r = await page.evaluate(([f, c]) => window.__DTE__.pixels(f, c), [from, chunk]); length = r.length; parts.push(Buffer.from(r.base64, 'base64')); from += chunk; }
  return Buffer.concat(parts);
};

const diff = (a, o) => { let px = 0, mx = 0, brighter = 0; if (!a.equals(o)) for (let i = 0; i < a.length; i += 4) { const dd = Math.max(Math.abs(a[i] - o[i]), Math.abs(a[i + 1] - o[i + 1]), Math.abs(a[i + 2] - o[i + 2])); if (dd) { px++; if (dd > mx) mx = dd; if (o[i] > a[i] || o[i + 1] > a[i + 1] || o[i + 2] > a[i + 2]) brighter++; } } return [px, mx, brighter]; };
const SHELL = ['arch_end_wall_south', 'arch_wall_side', 'arch_floor', 'arch_ceiling', 'arch_beam', 'arch_end_wall', 'gallery_shell_liner'];
await page.evaluate(() => { window.__sc = null; for (const s of window.__scenes) if (s.getObjectByName('desert-tomb-blockout')) window.__sc = s; });
const shell = () => page.evaluate((names) => { const out = []; window.__sc.traverse((o) => { if (!names.includes(o.name)) return; let vis = true; for (let p = o; p; p = p.parent) if (!p.visible) vis = false; const m = Array.isArray(o.material) ? o.material[0] : o.material; out.push(`${o.name}:${vis ? 'shown' : 'HIDDEN'}:${o.matrixWorld.elements.map((x) => x.toFixed(4)).join(',')}:${o.geometry ? o.geometry.drawRange.start + '+' + o.geometry.drawRange.count : ''}:${m ? (m.transparent ? 'tr' : 'solid') + (m.opacity ?? '') : ''}`); }); return out.sort(); }, SHELL);
const frame = async (i, off) => { const r = await page.evaluate(async ([i, off]) => { window.__clipOff = off; window.__clips = 0; const r = await window.__DTE__.frame(i); window.__clipOff = false; const st = window.__DTE__.state(); const m = st?.mechanisms ?? {}; return { calls: r?.drawCalls, tris: r?.triangles, clips: window.__clips, area: st?.areaId, z: st?.walker?.z, x: st?.walker?.x, yaw: st?.walker?.yaw, esc: m.escapeActive, sand: m.escapeSandLevelM?.gallery, kings: m.escapeKingsToppled, front: m.escapeTombFrontCollapseProgress }; }, [i, off]); return { ...r, data: await pixels() }; };
const draw = async (cam, off) => { const r = await page.evaluate(async ([c, off]) => { window.__clipOff = off; window.__clips = 0; window.__DTE__.setCamera(...c); const r = await window.__DTE__.draw(); window.__clipOff = false; return { calls: r?.drawCalls, clips: window.__clips }; }, [cam, off]); return { ...r, data: await pixels() }; };
const liner = (on) => page.evaluate((on) => { window.__sc.getObjectByName('gallery_shell_liner').visible = on; }, on);
await page.evaluate(() => window.__DTE__.draw());
const shell0 = await shell(); console.log('SHELL before the escape:', shell0.length, 'pieces', shell0.map((x) => x.split(':').slice(0, 2).join(' ')).join(' | '));
const take = await page.evaluate(() => window.__DTE__.loadTake('escape.walk'));
console.log('TAKE', JSON.stringify(take), T());
const N = take.frames; const step = STEP || Math.max(1, Math.round(N / 80));
let views = 0, differing = 0, clipViews = 0, mostClips = 0, galleryViews = 0, linerViews = 0, linerPx = 0, linerBrighter = 0, shellMoves = 0; const bad = []; let galleryFrames = [];
for (let i = 0; i < N; i += step) {
  const a = await frame(i, false); const o = await frame(i, true); const [px, mx] = diff(a.data, o.data);
  views++; if (px) { differing++; bad.push(`frame ${i} px ${px} max ${mx}`); } if (a.clips) clipViews++; if (a.clips > mostClips) mostClips = a.clips;
  const sh = await shell(); const moved = sh.filter((x, k) => x !== shell0[k]).map((x) => x.split(':')[0]); if (moved.length) shellMoves++;
  let extra = '';
  if (a.area === '7' || (a.z < -70.2 && a.z > -104.5)) {
    galleryViews++; galleryFrames.push(i);
    await liner(false); const h = await frame(i, true); await liner(true);
    const [lp, lm, lb] = diff(h.data, o.data);   // from liner hidden to liner shown (both with the clip held off): what the liner changes
    const [bp] = diff(o.data, h.data).slice(2);
    linerViews++; if (lp) linerPx += lp; linerBrighter += lb;
    extra = ` | liner hidden against shown (clip held off both): px ${lp} max ${lm}, px brighter with the liner ${lb}`;
  }
  console.log('ESC', 'frame', i, 'area', a.area, 'walker', [a.x, a.z].map((v) => v?.toFixed(2)).join(','), 'escape', a.esc, 'gallery sand', a.sand?.toFixed?.(2), 'kings down', a.kings, '| objects clipped', a.clips, '(held off:', o.clips + ') calls', a.calls, o.calls, '| px differing', px, 'max', mx, '| shell pieces moved or hidden:', moved.length ? moved.join(',') : 'none', extra);
}
console.log('ESC_SUM frames drawn', views, 'of', N, 'step', step, '| with any differing px', differing, JSON.stringify(bad.slice(0, 8)), '| frames where objects were clipped', clipViews, 'most', mostClips, '| frames in the gallery', galleryViews, '| liner: frames', linerViews, 'px changed in all', linerPx, 'px brighter', linerBrighter, '| frames where a shell piece had moved or was hidden', shellMoves, T());
// own cameras in an escape state of the gallery (the middle gallery frame, and the last one)
const ND = [[0, -1.85, -78.0], [0, -1.6, -70.3], 43], FWD = [[0, -1.85, -73.0], [0, -1.6, -92.0], 43], BACK = [[0, -1.85, -96.0], [0, -1.6, -72.0], 43];
const S12A = [[0.45, -1.65, -103.5], [0.0, -1.75, -90.0], 57.59], S12B = [[0.45, -1.65, -95.0], [0.0, -1.75, -82.0], 57.59];
const picks = galleryFrames.length ? [galleryFrames[0], galleryFrames[Math.floor(galleryFrames.length / 2)], galleryFrames[galleryFrames.length - 1]] : [];
for (const gi of [...new Set(picks)]) {
  await frame(gi, false);
  for (const [nm, cam] of [['near-door', ND], ['gallery-fwd', FWD], ['gallery-back', BACK], ['S12-start', S12A], ['S12-end', S12B], ['door-walk-in-74', [[0, -1.85, -74.0], [0, -1.6, -70.3], 43]], ['door-walk-in-71.5', [[0, -1.85, -71.5], [0, -1.6, -66.0], 43]], ['key-side-out', [[0, -1.85, -68.0], [0, -1.7, -78.0], 43]]]) {
    const a = await draw(cam, false); const o = await draw(cam, true); const [px, mx] = diff(a.data, o.data);
    await liner(false); const h = await draw(cam, true); await liner(true); const [lp, lm, lb] = diff(h.data, o.data);
    console.log('ESCCAM', 'state of frame', gi, nm, 'objects clipped', a.clips, '(held off:', o.clips + ')', 'px differing', px, 'max', mx, '| liner hidden against shown: px', lp, 'max', lm, 'brighter with the liner', lb);
    if (process.env.OUT && gi === picks[1] && ['near-door', 'gallery-back', 'S12-start'].includes(nm)) { const { writeFileSync } = await import('node:fs'); writeFileSync(`${process.env.OUT}/esc-${nm}.rgba`, a.data); }
  }
}
// stand-down: one shell piece moved 2 cm in the page, then put back
if (picks.length) {
  const gi = picks[1]; await frame(gi, false);
  const a0 = await draw(ND, false);
  for (const name of ['arch_ceiling', 'arch_end_wall_south', 'gallery_shell_liner']) {
    await page.evaluate((name) => { const o = window.__sc.getObjectByName(name); window.__keep = { y: o.position.y, auto: o.matrixAutoUpdate }; o.matrixAutoUpdate = true; o.position.y += 0.02; o.updateMatrix(); o.updateMatrixWorld(true); }, name);
    const a = await draw(ND, false); const o = await draw(ND, true); const [px, mx] = diff(a.data, o.data);
    await page.evaluate((name) => { const o = window.__sc.getObjectByName(name); o.position.y = window.__keep.y; o.updateMatrix(); o.updateMatrixWorld(true); o.matrixAutoUpdate = window.__keep.auto; }, name);
    const back = await draw(ND, false);
    console.log('STANDDOWN', name, 'moved 2 cm: objects clipped', a.clips, '(before the move', a0.clips + ', after putting it back', back.clips + ')', '| moved, clip as built against held off: px', px, 'max', mx, '| put back equals before:', back.data.equals(a0.data));
  }
  await page.evaluate(() => { window.__sc.getObjectByName('arch_wall_side').visible = false; });
  const a = await draw(ND, false); await page.evaluate(() => { window.__sc.getObjectByName('arch_wall_side').visible = true; }); const back = await draw(ND, false);
  console.log('STANDDOWN arch_wall_side hidden: objects clipped', a.clips, '| shown again', back.clips, '| equals before:', back.data.equals(a0.data));
}
await b.browser.close(); await server.close(); console.log('ESC_DONE', T());
