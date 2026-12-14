// inv.mjs <dist>: READ ONLY, page only. What stands in the hall's own group (names, kinds, triangles, lights), for the cost survey.
import { execSync } from 'node:child_process';
import { launch } from '../../../../tools/lib/browser.mjs';
import { serveDist } from './serve_shm.mjs';
let n = '0'; try { n = execSync('pgrep -fc "[c]hrom"', { encoding: 'utf8' }).trim(); } catch (e) { n = String(e.stdout ?? '0').trim() || '0'; }
if (n !== '0') { console.log('REFUSED: a Chromium is running'); process.exit(2); }
const [d] = process.argv.slice(2);
const DRAWS = Number(process.env.DRAWS || 10);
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
await page.evaluate(async () => { window.__DTE__.setFormat(1280, 720); await window.__DTE__.setTier('rough'); await window.__DTE__.still('gallery.test'); });
const pixels = async () => {
  const chunk = 6 * 1024 * 1024; let from = 0; const parts = []; let length = Infinity;
  while (from < length) { const r = await page.evaluate(([f, c]) => window.__DTE__.pixels(f, c), [from, chunk]); length = r.length; parts.push(Buffer.from(r.base64, 'base64')); from += chunk; }
  return Buffer.concat(parts);
};

const inv = await page.evaluate(() => {
  const out = [];
  let area = null; for (const s of window.__scenes) s.traverse((o) => { if (o.name === 'area_7_gallery') area = o; });
  if (!area) return ['no area_7_gallery'];
  const tris = (o) => { const g = o.geometry; if (!g) return 0; const n = g.index ? g.index.count : (g.attributes.position?.count ?? 0); const dr = g.drawRange; const c = Math.min(n, dr.count === Infinity ? n : dr.count); return Math.round(c / 3) * (o.isInstancedMesh ? o.count : 1); };
  const sum = (o) => { const r = { mesh: 0, points: 0, sprite: 0, light: 0, shadow: 0, tris: 0, hidden: 0 }; o.traverse((c) => { if (c.isMesh) { r.mesh++; r.tris += tris(c); } else if (c.isPoints) r.points++; else if (c.isSprite) r.sprite++; else if (c.isLight) { r.light++; if (c.castShadow) r.shadow++; } if (!c.visible) r.hidden++; }); return r; };
  const line = (o, depth) => { const r = sum(o); const m = o.isMesh || o.isPoints ? (Array.isArray(o.material) ? o.material[0] : o.material) : null; out.push(`${'  '.repeat(depth)}${o.name || '(' + o.type + ')'} [${o.type}${o.visible ? '' : ' HIDDEN'}${o.isLight ? ' intensity ' + o.intensity.toFixed(2) + (o.castShadow ? ' SHADOW' : '') : ''}${m ? ' ' + m.type + (m.transparent ? ' transparent' : '') + (m.name ? ' ' + m.name : '') + ' rO ' + o.renderOrder + (o.castShadow ? ' casts' : '') : ''}] meshes ${r.mesh} points ${r.points} lights ${r.light} (shadow ${r.shadow}) tris ${r.tris} hidden-below ${r.hidden}`); };
  const walk = (o, depth, max) => { line(o, depth); if (depth < max) { const kids = o.children; const seen = {}; for (const k of kids) { const key = (k.name || k.type).replace(/[0-9]+/g, '#'); if (depth >= 2 && !k.children.length) { seen[key] = (seen[key] || 0) + 1; if (seen[key] > 3) continue; } walk(k, depth + 1, max); } for (const [k, v] of Object.entries(seen)) if (v > 3) out.push(`${'  '.repeat(depth + 1)}... ${v} in all named like ${k}`); } };
  walk(area, 0, 4);
  // lights anywhere in the scene, and what the renderer holds
  const lights = []; for (const s of window.__scenes) s.traverse((c) => { if (c.isLight) { let vis = true; for (let p = c; p; p = p.parent) if (!p.visible) vis = false; const chain = []; for (let p = c; p; p = p.parent) chain.unshift(p.name || p.type); lights.push(`${c.type} ${c.name || '-'} intensity ${c.intensity.toFixed(3)} ${c.castShadow ? 'SHADOW ' + (c.shadow?.mapSize?.x ?? '?') + (c.shadow?.autoUpdate === false ? ' (no auto update)' : '') : ''} ${vis ? 'on' : 'hidden'} :: ${chain.slice(1, 4).join(' > ')}`); } });
  out.push('LIGHTS ' + lights.length); for (const l of lights) out.push('  ' + l);
  return out;
});
for (const l of inv) console.log('INV', l);
await b.browser.close(); await server.close();
console.log('INV_DONE');
