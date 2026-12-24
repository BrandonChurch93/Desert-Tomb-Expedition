#!/usr/bin/env node
// Job 494xa proof frame: which drawing path does this machine's headless Chromium give, and does the
// built game draw on it? Writes out/work/494xa/proof.json and an unmarked proof-frame.png.
//   node tools/measure-494xa/proof.mjs [combos]    combos like "shell:gl-egl,chrome:gl-egl,shell:vulkan"
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serveDist } from '../lib/serve.mjs';
import { launchDraw, glProbe, isSoftware } from './launch.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = process.env.DTE_OUT || join(ROOT, 'out', 'work', '494xa');
mkdirSync(OUT, { recursive: true });
const combos = (process.argv[2] || 'shell:software').split(',').map((s) => s.split(':'));
const out = { job: '494xa', what: 'proof frame', probes: [], game: null };
let chosen = null;
for (const [kind, draw] of combos) {
  const rec = { kind, draw };
  try {
    const b = await launchDraw({ kind, draw, width: 640, height: 360 });
    rec.browser = b.chromiumInfo.version; rec.flags = b.chromiumInfo.flags;
    await b.page.goto('about:blank');
    rec.gl = await glProbe(b.page);
    await b.browser.close();
    rec.hardware = !!(rec.gl.ok && !isSoftware(rec.gl.unmaskedRenderer) && rec.gl.readbackOk && !rec.gl.contextLost);
    if (rec.hardware && !chosen) chosen = { kind, draw };
  } catch (e) { rec.error = String(e.message || e).slice(0, 600); }
  out.probes.push(rec);
  console.log(`494XA proof | ${kind}:${draw} | ${rec.error ? 'ERROR ' + rec.error : rec.gl.ok ? rec.gl.unmaskedRenderer + ' | readback ' + rec.gl.readbackOk : rec.gl.why}`);
}
if (!chosen) chosen = { kind: combos[0][0], draw: combos[0][1], fallback: true };
// The game itself on the chosen path: load cold, wait for ready, read its own renderer, sample frames, one picture.
const g = { ...chosen };
try {
  const server = await serveDist({ ensureFresh: false });
  g.distCode = server.code;
  const b = await launchDraw({ kind: chosen.kind, draw: chosen.draw, width: 1280, height: 720 });
  await b.page.addInitScript({ content: `(() => { const d = []; let last = 0; const t = (ts) => { if (last) d.push(ts - last); last = ts; requestAnimationFrame(t); }; requestAnimationFrame(t); window.__FP__ = { take() { const x = d.splice(0); return x; } }; })();` });
  const t0 = Date.now();
  await b.page.goto(`${server.url}?mode=live&tier=rough`);
  await b.page.evaluate(() => window.__DTE__.ready);
  g.readyMs = Date.now() - t0;
  g.probe = await glProbe(b.page);
  const info = await b.page.evaluate(() => window.__DTE__.info());
  g.engineGl = info.gl; g.tier = info.tier; g.format = info.format; g.hashes = info.hashes;
  await b.page.evaluate(() => window.__FP__.take());
  await b.page.waitForTimeout(8000);
  const d = (await b.page.evaluate(() => window.__FP__.take())).sort((a, c) => a - c);
  const pct = (p) => (d.length ? Math.round(d[Math.min(d.length - 1, Math.floor(d.length * p))] * 100) / 100 : null);
  g.campIdle8s = { frames: d.length, p50Ms: pct(0.5), p95Ms: pct(0.95), maxMs: d.length ? Math.round(d[d.length - 1] * 100) / 100 : null };
  await b.page.screenshot({ path: join(OUT, 'proof-frame.png') });
  g.pageErrors = b.consoleLines.filter((l) => l.startsWith('[pageerror]')).slice(0, 5);
  g.state = await b.page.evaluate(() => { const s = window.__DTE__.state(); return s ? { areaId: s.areaId, stateId: s.stateId, tick: s.tick } : null; });
  await b.browser.close();
  await server.close();
} catch (e) { g.error = String(e.stack || e).slice(0, 1200); }
out.game = g;
writeFileSync(join(OUT, 'proof.json'), JSON.stringify(out, null, 2));
console.log('494XA proof | game | ' + JSON.stringify({ chosen, renderer: g.probe?.unmaskedRenderer, readyMs: g.readyMs, camp: g.campIdle8s, error: g.error }));
