// Ruling 538py item 2 (b), fixed views: for every view the engine's still() names, in capture mode (as the film and
// the gates draw them): are the two driver meshes in the scene at all, their inventory rows, and their pixels in the
// engine's 1-sample ID buffer (standinsPixelBreakdown). No pictures are saved or opened. Usage: node views.mjs <url>
import { launch } from '../../../tools/lib/browser.mjs';
const base = process.argv[2] || 'http://127.0.0.1:5199/';
const log = (...a) => console.log(...a);
const VIEWS = ['camp.test', 'front.test', 'ramp.test', 'ramp.s03', 'gallery.look', 'gallery.test', 'hands.test', 'scorpion.test', 'pillars.test', 'treasury.test', 'bridge.test', 'keyroom.test', 'escape.test',
  'corridors.pillars', 'corridors.gallery', 'burial.test', 'burial.walker', 'msg-bright', 'msg-dark', 'camp.fit', 'bridge.fit', 'keyroom.fit', 'scorpion.fit', 'mechanisms.keyroom', 'pillars.s04', 'treasury.s05',
  'burial.mummy.close', 'burial.mask.close', 'gallery.king1.close', 'gallery.king2.close', 'gallery.king2.face', 'gallery.king3.feet', 'gallery.king3.close', 'gallery.king4.close', 'gallery.king5.close', 'gallery.king6.close',
  'gallery.king7.close', 'gallery.king7.front', 'gallery.king8.close', 'vfx.ramp', 'vfx.pillars', 'vfx.treasury', 'vfx.bridge', 'vfx.keyroom', 'escape.s12', 'escape.s13a', 'escape.s13b', 'props.brush', 'exterior.camp', 'exterior.front'];
const b = await launch({ width: 640, height: 360 });
const page = b.page;
await page.goto(`${base}?mode=capture&tier=rough`);
await page.waitForFunction(() => window.__DTE__ && window.__ENG__, undefined, { timeout: 120000 });
await page.evaluate(() => window.__DTE__.ready);
await page.evaluate(() => window.__DTE__.setFormat(640, 360));
log('capture mode ready; loads:', await page.evaluate(() => (window.__DTE__.deferredLoadStatus ? window.__DTE__.deferredLoadStatus().map((s) => s.id + ':' + (s.ready ? 'ready' : s.triggered ? 'loading' : '-')).join(' ') : 'n/a')));
let done = 0, withDriver = 0, driverPx = 0, failed = [];
for (const view of VIEWS.slice(Number(process.argv[3] || 0))) {
  const t0 = Date.now();
  const r = await page.evaluate(async (view) => {
    try { await window.__DTE__.still(view); } catch (e) { return { err: String(e).slice(0, 160) }; }
    const eng = window.__ENG__; const out = { drivers: {} };
    for (const n of ['escape_shader_warmup_driver', 'escape_staged_map_upload_driver']) {
      const found = []; eng.scene.traverse((o) => { if (o.name === n) found.push(o); });
      out.drivers[n] = found.length === 0 ? 'not in the scene' : found.map((o) => { let shown = true; for (let p = o; p; p = p.parent) if (!p.visible) shown = false; return shown ? 'DRAWN' : 'hidden'; }).join(',');
    }
    const rows = window.__DTE__.meshInventory();
    out.driverRows = rows.filter((r) => /escape_(shader_warmup|staged_map_upload)_driver/.test(r.rawLabel)).map((r) => `${r.unit}|${r.rawLabel} flagged-drawn ${r.visibleStandInCount}`);
    out.worldRowsDrawnFlagged = rows.filter((r) => r.unit === 'world' && r.visibleStandInCount > 0).map((r) => (r.resolvedPartId || r.rawLabel) + ' x' + r.visibleStandInCount);
    out.escapeUnitBuilt = !!(eng.blockout && eng.blockout.escapeUnit);
    const px = window.__DTE__.standinsPixelBreakdown();
    out.totalPixels = px.totalPixels; out.flaggedPixelsAllUnits = px.flaggedPixels;
    out.driverPixels = px.parts.filter((p) => /driver/.test(p.part)).reduce((a, p) => a + p.pixels, 0);
    out.worldPixels = px.parts.filter((p) => p.unit === 'world').map((p) => `${p.part} ${p.pixels} px`);
    return out;
  }, view);
  if (r.err) { failed.push(view); log('VIEW', view, 'NOT DRAWN:', r.err); continue; }
  done++; if (Object.values(r.drivers).some((v) => v !== 'not in the scene')) withDriver++; driverPx += r.driverPixels;
  log('VIEW', view, ((Date.now() - t0) / 1000).toFixed(1) + ' s', JSON.stringify(r));
}
log(`SUMMARY views asked ${VIEWS.length}, drawn ${done}, not drawn ${failed.length} (${failed.join(', ')}), views with a driver mesh in the scene ${withDriver}, driver pixels over all drawn views ${driverPx}`);
log('ERRORS', b.consoleLines.filter((l) => /pageerror|\[error\]/.test(l)).slice(0, 6).join(' // '));
await b.browser?.close?.(); await b.close?.();
process.exit(0);
