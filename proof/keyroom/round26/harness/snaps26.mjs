import { launch } from '../../../tools/lib/browser.mjs';
import { writeFileSync } from 'node:fs';
const b = await launch({ width: 320, height: 180 }); const page = b.page;
await page.goto('http://127.0.0.1:5199/?mode=live&stats=1'); await page.evaluate(() => window.__DTE__.ready);
const r = await page.evaluate(async () => {
  const m = await import('/src/core/engine.ts'); const proto = m.Engine.prototype; const orig = proto.drawLive; let eng = null;
  proto.drawLive = function (read) { eng = this; return orig.call(this, read); };
  for (let i = 0; i < 600 && !eng; i++) await new Promise((r) => setTimeout(r, 100));
  proto.drawLive = orig; eng.clock.takeOver();
  window.__DTE__.loadTake('escape.walk');
  return eng.escapeTakeSnapshots.map((s) => [s.tick, +s.x.toFixed(3), +s.z.toFixed(3), +s.yaw.toFixed(3), s.areaId, +s.eyeY.toFixed(3), +s.y.toFixed(3)]);
});
writeFileSync('out/work/keyroom_r26/run/snaps.json', JSON.stringify(r));
await b.browser.close();
