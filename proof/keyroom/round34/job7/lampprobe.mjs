// Debug only (not a hand-play proof): the end reached by the walk's own script, then the real R key; reads lights.
import { launch } from '../../../tools/lib/browser.mjs';
const url = process.argv[2] || 'http://127.0.0.1:5199/';
const b = await launch({ width: 640, height: 360 });
const page = b.page;
const ev = (fn, ...a) => page.evaluate(fn, ...a);
try {
  await page.goto(url);
  await page.waitForFunction(() => window.__DTE__ && window.__ENG__ && window.__DTE__.state && window.__DTE__.state(), undefined, { timeout: 90000 });
  await page.waitForTimeout(3000);
  for (const z of [40, 10, -2, -20, -40, -55, -67, -85, -105]) await ev((z) => window.__DTE__.ensureDeferredForZ(z), z);
  for (let i = 0; i < 150; i++) {
    const s = await ev(() => { const e = window.__ENG__; e.blockout.ensureEscapeLoading(null); for (const z of [40, 10, -2, -20, -40, -55, -67, -85, -105]) window.__DTE__.ensureDeferredForZ(z); return window.__DTE__.deferredLoadStatus().filter((s) => !s.ready).map((s) => s.id).join(',') + (e.blockout.isEscapeReady() ? '' : ' escape-not-ready'); });
    if (!s) break; if (i % 15 === 0) console.log('  loading', s); await page.waitForTimeout(2000);
  }
  const read = (label) => ev((label) => {
    const e = window.__ENG__; const out = { label, st: e.walkSim.state.stateId, tick: e.walkSim.state.tick };
    for (const n of ['camp_oil_lamp_light', 'torch_carried_light', 'camp_sunset_sun', 'camp_open_sky']) { const o = e.scene.getObjectByName(n); out[n] = o ? [Math.round(o.intensity * 1000) / 1000, o.color.getHexString(), o.visible] : null; }
    return JSON.stringify(out);
  }, label);
  console.log(await read('fresh, loaded'));
  await ev(() => { const o = window.__ENG__.scene.getObjectByName('camp_oil_lamp_light'); let v = o.intensity; const seen = (window.__W = {}); const order = (window.__O = []); Object.defineProperty(o, 'intensity', { get: () => v, set: (x) => { const k = String(Math.round(x * 1000) / 1000) + ' @ ' + new Error().stack.split('\n').slice(2, 5).map((l) => l.trim().replace(/http:..127.0.0.1:5199/, '').slice(0, 90)).join(' < '); seen[k] = (seen[k] || 0) + 1; if (order.length < 14) order.push(k); v = x; } }); });
  await ev(() => { const e = window.__ENG__; e.clock.takeOver(); e.walkSim.runScript(e.autopilotQueue); e.syncBlockoutVisuals(); e.clock.release(); });
  await page.waitForTimeout(2500);
  console.log(await read('at the end'));
  await page.keyboard.press('KeyR');
  await page.waitForTimeout(300);
  console.log(await read('0.3 s after R'));
  await page.waitForTimeout(3000);
  console.log(await read('3.3 s after R'));
  console.log(await ev(() => JSON.stringify(window.__O, null, 1)));
  if (process.argv[3]) console.log(await ev(new Function('return (' + process.argv[3] + ')()')));
} finally { await b.browser.close(); }
