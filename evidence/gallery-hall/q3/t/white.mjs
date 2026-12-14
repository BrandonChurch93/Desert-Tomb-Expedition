// white.mjs <outdir> <label=dist>: READ ONLY. One capture page of one build. Are there blank pale rectangles beside either
// doorway of the Gallery of Kings at walking height? Views toward the Key Room door (z -70.2) and toward the burial doorway
// (z -104.5), rough and film, with the fires out (the page as it loads) and with the wall torches lit (after the game's own
// walk to the far end). Each picture is saved unmarked and read for pale flat pixels; the hall's meshes near each doorway that
// carry no colour map, a pale colour or an emissive are listed by name. Nothing of the project is written.
import { mkdirSync, appendFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { launch } from '../../../../tools/lib/browser.mjs';
import { writePng } from '../../../../tools/lib/session.mjs';
import { serveDist } from './serve_shm.mjs';
let n = '0'; try { n = execSync('pgrep -fc "[c]hrom"', { encoding: 'utf8' }).trim(); } catch (e) { n = String(e.stdout ?? '0').trim() || '0'; }
if (n !== '0') { console.log('REFUSED: a Chromium is running'); process.exit(2); }
const [dir, leg, maxTicks = '60000'] = process.argv.slice(2);
const [label, d] = leg.split('=');
mkdirSync(dir, { recursive: true });
const server = await serveDist({ dir: d });
const b = await launch({ width: 1280, height: 720 });
const page = b.page;
await page.addInitScript(() => {
  window.__scenes = [];
  window.__THREE_DEVTOOLS__ = new EventTarget();
  window.__THREE_DEVTOOLS__.addEventListener('observe', (e) => { if (e.detail && e.detail.isScene) window.__scenes.push(e.detail); });
});
await page.goto(`${server.url}?mode=capture&tier=rough&scene=blockout`);
await page.evaluate(() => window.__DTE__.ready);
await page.evaluate(() => { window.__DTE__.setFormat(1280, 720); return window.__DTE__.setTier('rough'); });
const pixels = async () => {
  const chunk = 6 * 1024 * 1024; let from = 0; const parts = []; let length = Infinity, w = 0, h = 0;
  while (from < length) { const r = await page.evaluate(([f, c]) => window.__DTE__.pixels(f, c), [from, chunk]); length = r.length; w = r.width; h = r.height; parts.push(Buffer.from(r.base64, 'base64')); from = r.to; }
  return { width: w, height: h, data: Buffer.concat(parts) };
};
// pale flat pixels: every channel at or over 170 and the channels within 40 of each other; joined into boxes (4-neighbours)
const pale = (p) => {
  const W = p.width, H = p.height, ch = p.data.length / (W * H); const m = new Uint8Array(W * H); let total = 0;
  for (let i = 0; i < W * H; i++) { const r = p.data[i * ch], g = p.data[i * ch + 1], bl = p.data[i * ch + 2]; if (Math.min(r, g, bl) >= 170 && Math.max(r, g, bl) - Math.min(r, g, bl) <= 40) { m[i] = 1; total++; } }
  const boxes = []; const st = [];
  for (let i = 0; i < W * H; i++) {
    if (m[i] !== 1) continue; let k = 0, x0 = W, y0 = H, x1 = 0, y1 = 0, s = [0, 0, 0]; st.push(i); m[i] = 2;
    while (st.length) { const j = st.pop(); const x = j % W, y = (j - x) / W; k++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); s[0] += p.data[j * ch]; s[1] += p.data[j * ch + 1]; s[2] += p.data[j * ch + 2];
      if (x > 0 && m[j - 1] === 1) { m[j - 1] = 2; st.push(j - 1); } if (x < W - 1 && m[j + 1] === 1) { m[j + 1] = 2; st.push(j + 1); } if (y > 0 && m[j - W] === 1) { m[j - W] = 2; st.push(j - W); } if (y < H - 1 && m[j + W] === 1) { m[j + W] = 2; st.push(j + W); } }
    if (k >= 60) boxes.push({ px: k, box: [x0, y0, x1, y1], fill: +(k / ((x1 - x0 + 1) * (y1 - y0 + 1))).toFixed(2), rgb: s.map((v) => Math.round(v / k)) });
  }
  boxes.sort((a, c) => c.px - a.px);
  return { total, boxes: boxes.slice(0, 8) };
};
const E = -1.85;
const CAMS = {
  'south-from-96': [[0, E, -96.0], [0, -1.6, -70.2], 43], 'south-from-88': [[0, E, -88.0], [0, -1.6, -70.2], 43], 'south-from-80': [[0, E, -80.0], [0, -1.6, -70.2], 43], 'south-from-75': [[0, E, -75.0], [0, -1.6, -70.2], 43],
  'south-off-88': [[1.2, E, -88.0], [-0.4, -1.6, -70.2], 43],
  'north-from-73': [[0, E, -73.0], [0, -1.6, -104.5], 43], 'north-from-82': [[0, E, -82.0], [0, -1.6, -104.5], 43], 'north-from-90': [[0, E, -90.0], [0, -1.6, -104.5], 43], 'north-from-97': [[0, E, -97.0], [0, -1.6, -104.5], 43], 'north-from-101': [[0, E, -101.0], [0, -1.6, -104.5], 43],
  'north-off-90': [[-1.2, E, -90.0], [0.4, -1.6, -104.5], 43],
};
const shot = async (state, tier, k, cam) => {
  await page.evaluate((t) => window.__DTE__.setTier(t), tier);
  await page.evaluate((c) => window.__DTE__.setCamera(...c), cam);
  const r = await page.evaluate(() => window.__DTE__.draw());
  const p = await pixels(); const png = writePng(`${dir}/${label}-${state}-${tier}-${k}.png`, p); const q = pale(p);
  const row = { label, state, tier, view: k, sha: String(png.pixelsSha256).slice(0, 12), calls: r?.drawCalls, paleTotal: q.total, boxes: q.boxes };
  appendFileSync(`${dir}/white.jsonl`, JSON.stringify(row) + '\n');
  console.log('WHITE', JSON.stringify(row));
};
// the hall's own list: meshes whose world box comes within 4.5 m of either doorway, with what could draw them blank
const scan = () => page.evaluate(() => {
  let scene = null; for (const s of window.__scenes) if (s.getObjectByName('desert-tomb-blockout')) scene = s;
  const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  const path = (o) => { const out = []; for (let p = o; p && p !== scene; p = p.parent) out.push(p.name || p.type); return out.reverse().join(' / '); };
  const out = []; let seen = 0;
  scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    if (!(o.isMesh || o.isSprite || o.isPoints) || !o.geometry) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox; if (!bb) return;
    const me = o.matrixWorld.elements; let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (const cx of [bb.min.x, bb.max.x]) for (const cy of [bb.min.y, bb.max.y]) for (const cz of [bb.min.z, bb.max.z]) {
      const w = [me[0] * cx + me[4] * cy + me[8] * cz + me[12], me[1] * cx + me[5] * cy + me[9] * cz + me[13], me[2] * cx + me[6] * cy + me[10] * cz + me[14]];
      for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], w[i]); hi[i] = Math.max(hi[i], w[i]); }
    }
    const nearDoor = (z) => lo[2] <= z + 4.5 && hi[2] >= z - 4.5 && lo[0] <= 6 && hi[0] >= -6 && hi[1] >= -4 && lo[1] <= 4;
    const which = nearDoor(-70.2) ? 'south' : nearDoor(-104.5) ? 'north' : null; if (!which) return;
    if (hi[2] - lo[2] > 20 && hi[0] - lo[0] > 20) return;   // sky, ground, far backdrops
    seen++;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m) continue;
      const c = m.color ? [m.color.r, m.color.g, m.color.b] : null; const lum = c ? 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] : null;
      const e = m.emissive ? Math.max(m.emissive.r, m.emissive.g, m.emissive.b) * (m.emissiveIntensity ?? 1) : 0;
      const mapOk = m.map ? !!(m.map.image && (m.map.image.width || m.map.image.data || m.map.isCompressedTexture || m.map.mipmaps?.length)) : null;
      const flags = [];
      if (!m.map && lum !== null && lum >= 0.5) flags.push('no map, pale colour');
      if (m.map && !mapOk) flags.push('map with no image');
      if (e >= 0.5 && !m.emissiveMap) flags.push('emissive plate');
      if (m.isMeshBasicMaterial && !m.map && lum !== null && lum >= 0.3) flags.push('unlit basic');
      if (/placeholder|standin|debug|default/i.test((m.name || '') + ' ' + (o.name || '')) || o.userData?.standin === true) flags.push('named stand-in');
      if (!flags.length) continue;
      out.push({ door: which, name: o.name, path: path(o).slice(-150), shown: shown(o), mat: m.type, matName: m.name, color: c && c.map((v) => +v.toFixed(3)), map: m.map ? (m.map.name || m.map.image?.src?.slice(-60) || 'yes') : null, emissive: +e.toFixed(2), opacity: m.opacity, transparent: m.transparent, unit: o.userData?.unit ?? null, box: [lo.map((v) => +v.toFixed(2)), hi.map((v) => +v.toFixed(2))], flags });
    }
  });
  return { seen, out };
});
const sc0 = await scan(); console.log('SCAN fires-out meshes near doors', sc0.seen, 'flagged', sc0.out.length);
for (const r of sc0.out) { appendFileSync(`${dir}/scan.jsonl`, JSON.stringify({ state: 'out', ...r }) + '\n'); console.log('FLAG out', JSON.stringify(r)); }
for (const tier of ['rough', 'film']) for (const [k, c] of Object.entries(CAMS)) await shot('out', tier, k, c);
await page.evaluate(() => window.__DTE__.setTier('rough'));
const brief = () => page.evaluate(() => { const s = window.__DTE__.state(); const m = s.mechanisms || {}; return { tick: s.tick, area: s.areaId, x: +s.walker.x.toFixed(2), z: +s.walker.z.toFixed(2), lit: (m.galleryTorchesLit || []).map((v) => (v ? 1 : 0)).join(''), scorpion: m.scorpionEmerged }; });
let last = null, far = null;
for (let t = 0; t < Number(maxTicks); t += 250) {
  await page.evaluate(() => window.__DTE__.step(250)); const s = await brief(); last = s;
  if (s.z <= -93.0 && s.z > -104 && Math.abs(s.x) < 4) { far = s; break; }
}
console.log('STOPPED', JSON.stringify(last), 'far end reached', !!far);
if (far) {
  const sc1 = await scan(); console.log('SCAN lit meshes near doors', sc1.seen, 'flagged', sc1.out.length);
  for (const r of sc1.out) { appendFileSync(`${dir}/scan.jsonl`, JSON.stringify({ state: 'lit', ...r }) + '\n'); console.log('FLAG lit', JSON.stringify(r)); }
  for (const tier of ['rough', 'film']) for (const [k, c] of Object.entries(CAMS)) await shot('lit', tier, k, c);
}
await b.browser.close(); await server.close();
console.log('WHITE_DONE', label);
