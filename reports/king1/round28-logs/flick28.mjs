// flick28.mjs: round 28, a probe only (tiny frames, thrown away): does the carried torch's flicker follow setHandsMotion(phase), and do the wall torches follow step(ticks)?
import { openSession, args, nowS } from '../../../tools/lib/session.mjs';
const a = args();
const s = await openSession({ tier: a.tier || 'film', scene: 'blockout', quiet: true });
const mean = (px) => { let t = 0; const d = px.data || px; for (let i = 0; i < d.length; i += 4) t += d[i] + d[i + 1] + d[i + 2]; return (t / (d.length / 4) / 3).toFixed(3); };
try {
  await s.call('setFormat', 64, 36);
  await s.call('still', 'gallery.king1.close');
  await s.call('setFormat', 340, 191);
  const out = [];
  for (let i = 0; i < 6; i++) {
    const h = await s.call('setHandsMotion', i / 12);
    await s.call('setCamera', [0, -2.014, -71.277], [0, -0.918, -81.217], 61.84);
    const t0 = nowS(); const r = await s.call('draw'); const px = await s.pixels();
    out.push(['phase', (i / 12).toFixed(3), JSON.stringify(h), mean(px), r.samples, (nowS() - t0).toFixed(1)]);
  }
  await s.call('setHandsMotion', 0);
  for (let i = 0; i < 4; i++) {
    let st = null; try { st = await s.call('step', 5); } catch (e) { st = 'step failed: ' + String(e).slice(0, 120); }
    await s.call('setCamera', [0, -2.014, -71.277], [0, -0.918, -81.217], 61.84);
    const r = await s.call('draw'); const px = await s.pixels();
    out.push(['step5', i, JSON.stringify(st).slice(0, 160), mean(px), r.samples]);
  }
  for (const o of out) console.log(o.join('  '));
  console.log('pixels keys', Object.keys(await s.pixels()).join(','));
} finally { await s.close(); }
