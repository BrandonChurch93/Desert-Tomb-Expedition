// DESKTOP ROUTE EVIDENCE. Not a headset run and not the emulator.
// Drives the ACTUAL built game (dist/ of the checkout given by DTE_ROOT) in a headless Chromium on software drawing,
// at the plain address (mode live, no seed given), with ordinary desktop inputs ONLY:
//   key down / key up (W A S D, arrows, Shift, E, Q) and mouse drags on the canvas.
// It READS the state through window.__DTE__.state() and calls nothing else of that interface:
// no placing, no granting, no stepping, no change of route state, no change of colliders.
// "goto" is a player's loop: look at the state, drag the mouse to face a point, hold W, stop when there or when stuck.
import { createInterface } from 'node:readline';
import { appendFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const ROOT = process.env.DTE_ROOT || '/tmp/main-route';
const OUT = process.env.ROUTE_OUT || new URL('.', import.meta.url).pathname;
const { launch } = await import(join(ROOT, 'tools/lib/browser.mjs'));
const { serveDist } = await import(join(ROOT, 'tools/lib/serve.mjs'));
const LOG = join(OUT, 'desktop-route-attempt.log');
const t0 = Date.now();
const mt = () => new Date().toLocaleTimeString('en-GB', { timeZone: 'America/Boise', hour12: false });
const log = (s) => { const l = `${mt()} | ${s}`; appendFileSync(LOG, l + '\n'); console.log(l); };
writeFileSync(LOG, '');
const W = Number(process.env.ROUTE_W || 640), H = Number(process.env.ROUTE_H || 360);
const server = await serveDist({ root: ROOT, dir: join(ROOT, 'dist'), ensureFresh: false });
const { browser, page, chromiumInfo, consoleLines } = await launch({ width: W, height: H });
log(`desktop route attempt | actual game, dist of ${ROOT} | code ${server.code ?? 'see build record'} | ${chromiumInfo.version} | window ${W}x${H} | software drawing, headless | NOT a headset, NOT the emulator`);
const address = server.url;
log(`address ${address} (no mode, no seed, no view in the address)`);
await page.goto(address, { waitUntil: 'load' });
await page.evaluate(() => window.__DTE__.ready);
log('page ready');
const down = new Set();
const read = () => page.evaluate(() => {
  const s = window.__DTE__.state(); if (!s) return null;
  const inv = {}; for (const k of Object.keys(s.tools.inventory)) { const t = s.tools.inventory[k]; inv[k] = t.location + (t.lit ? '(lit)' : ''); }
  const pos = {}; for (const k of Object.keys(s.tools.positions || {})) pos[k] = s.tools.positions[k].map((v) => +v.toFixed(2));
  const m = {}; for (const [k, v] of Object.entries(s.mechanisms)) { if (v === true || (typeof v === 'number' && v !== 0)) m[k] = typeof v === 'number' ? +v.toFixed(3) : v; else if (Array.isArray(v) && v.some((x) => x === true)) m[k] = v.map((x) => (x ? 1 : 0)).join(''); }
  const note = (document.getElementById('note') || document.querySelector('[data-say]') || {}).textContent || '';
  const msgs = []; const walk = (o, path, depth) => { if (!o || depth > 3) return; if (Array.isArray(o)) { o.forEach((x, i) => walk(x, path + '[' + i + ']', depth + 1)); return; } if (typeof o === 'object') { if (typeof o.text === 'string') msgs.push(o.text); for (const k of Object.keys(o)) if (/essage/.test(k) || depth < 1) walk(o[k], path + '.' + k, depth + 1); } };
  walk(s.tools, 'tools', 0);
  return { tick: s.tick, area: s.areaId, stateId: s.stateId, x: +s.walker.x.toFixed(3), y: +s.walker.y.toFixed(3), z: +s.walker.z.toFixed(3), yaw: +s.walker.yaw.toFixed(4), pitch: +s.walker.pitch.toFixed(3), inv, pos, mech: m, setBacks: s.danger.setBackCount, lastSetBack: s.danger.lastSetBack, door: s.lastDoorSealCheck ? { allowed: s.lastDoorSealCheck.allowed, missing: s.lastDoorSealCheck.missingTools } : null, events: s.events.slice(-4).map((e) => JSON.stringify(e).slice(0, 140)), visited: s.visitedAreas, msgs: [...new Set(msgs)], note: note.slice(0, 160) };
});
const brief = (s) => `tick ${s.tick} area ${s.area} state ${s.stateId} | walker x ${s.x} y ${s.y} z ${s.z} yaw ${s.yaw} pitch ${s.pitch} | setbacks ${s.setBacks}`;
const full = (s) => `${brief(s)} | tools ${JSON.stringify(s.inv)} | at ${JSON.stringify(s.pos)} | mechanisms ${JSON.stringify(s.mech)} | door ${JSON.stringify(s.door)} | lastSetBack ${JSON.stringify(s.lastSetBack)} | visited ${s.visited.join(',')} | messages ${JSON.stringify(s.msgs)} | events ${s.events.join(' ; ')}${s.note ? ' | note ' + JSON.stringify(s.note) : ''}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function drag(dx, dy) {
  // a real mouse drag on the canvas: press, move, release. Long drags are done in several strokes.
  let rx = dx, ry = dy;
  while (Math.abs(rx) > 0.5 || Math.abs(ry) > 0.5) {
    const sx = Math.max(-W * 0.4, Math.min(W * 0.4, rx)), sy = Math.max(-H * 0.4, Math.min(H * 0.4, ry));
    const x0 = W / 2 - sx / 2, y0 = H / 2 - sy / 2;
    await page.mouse.move(x0, y0);
    await page.mouse.down();
    await page.mouse.move(x0 + sx, y0 + sy, { steps: 4 });
    await page.mouse.up();
    rx -= sx; ry -= sy;
  }
}
const norm = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
async function face(tx, tz) {
  const s = await read();
  const want = Math.atan2(-(tx - s.x), -(tz - s.z));
  const err = norm(want - s.yaw);
  const px = Math.round(-err / 0.0025);
  if (Math.abs(px) >= 8) await drag(px, 0);
  return { err, px };
}
async function keys(dir, list) { for (const k of list) { if (dir === 'down') { await page.keyboard.down(k); down.add(k); } else { await page.keyboard.up(k); down.delete(k); } } }
async function goto(tx, tz, run, r, maxS) {
  const start = await read();
  log(`goto x ${tx} z ${tz} ${run ? 'running (Shift held)' : 'walking'} until within ${r} m, at most ${maxS} s | from ${brief(start)}`);
  const f = await face(tx, tz);
  log(`  input: mouse drag ${f.px} px across (yaw off by ${f.err.toFixed(3)} rad), then key down KeyW${run ? ' ShiftLeft' : ''}`);
  await keys('down', run ? ['ShiftLeft', 'KeyW'] : ['KeyW']);
  const began = Date.now(); let last = start, stuckFrom = start, result = 'time ran out';
  for (;;) {
    await sleep(350);
    const s = await read();
    const d = Math.hypot(tx - s.x, tz - s.z);
    if (s.setBacks !== start.setBacks) { result = `SET BACK (${JSON.stringify(s.lastSetBack)})`; last = s; break; }
    if (d <= r) { result = 'arrived'; last = s; break; }
    if (s.tick - stuckFrom.tick >= 150) {
      if (Math.hypot(s.x - stuckFrom.x, s.z - stuckFrom.z) < 0.08) { result = `STOPPED: no way forward (moved ${Math.hypot(s.x - stuckFrom.x, s.z - stuckFrom.z).toFixed(3)} m in ${s.tick - stuckFrom.tick} ticks with KeyW held), ${d.toFixed(2)} m short`; last = s; break; }
      stuckFrom = s;
    }
    if ((Date.now() - began) / 1000 > maxS) { last = s; break; }
    const want = Math.atan2(-(tx - s.x), -(tz - s.z)); const err = norm(want - s.yaw);
    if (Math.abs(err) > 0.06) { const px = Math.round(-err / 0.0025); await drag(px, 0); }
    last = s;
  }
  await keys('up', run ? ['KeyW', 'ShiftLeft'] : ['KeyW']);
  const end = await read();
  log(`  key up. goto ended: ${result} | ${brief(end)} | ${(end.tick - start.tick)} ticks, ${((Date.now() - began) / 1000).toFixed(1)} s on the wall clock`);
  return result;
}
const rl = createInterface({ input: process.stdin });
log('ready for inputs');
for await (const line of rl) {
  const a = line.trim().split(/\s+/); if (!a[0]) continue;
  try {
    if (a[0] === 'state') { log('state: ' + full(await read())); }
    else if (a[0] === 'down') { await keys('down', a.slice(1)); log(`input: key down ${a.slice(1).join(' ')} | ${brief(await read())}`); }
    else if (a[0] === 'up') { await keys('up', a.slice(1)); log(`input: key up ${a.slice(1).join(' ')} | ${brief(await read())}`); }
    else if (a[0] === 'press') { const b = await read(); await page.keyboard.press(a[1]); await sleep(Number(a[2] || 400)); const s = await read(); log(`input: key press ${a[1]} at ${brief(b)}`); log('  after: ' + full(s)); }
    else if (a[0] === 'drag') { const b = await read(); await drag(Number(a[1]), Number(a[2] || 0)); const s = await read(); log(`input: mouse drag ${a[1]} px across, ${a[2] || 0} px down | yaw ${b.yaw} -> ${s.yaw}, pitch ${b.pitch} -> ${s.pitch}`); }
    else if (a[0] === 'face') { const f = await face(Number(a[1]), Number(a[2])); log(`input: mouse drag ${f.px} px across to face x ${a[1]} z ${a[2]} | ${brief(await read())}`); }
    else if (a[0] === 'goto') { await goto(Number(a[1]), Number(a[2]), a[3] === 'run', Number(a[4] || 0.35), Number(a[5] || 240)); }
    else if (a[0] === 'wait') { await sleep(Number(a[1]) * 1000); log(`waited ${a[1]} s | ${brief(await read())}`); }
    else if (a[0] === 'shot') { const p = join(OUT, `desktop-route-${a[1]}.png`); await page.screenshot({ path: p }); log(`picture of the window, unmarked: ${p}`); }
    else if (a[0] === 'console') { log('console: ' + consoleLines.slice(-Number(a[1] || 8)).join(' || ').slice(0, 1500)); }
    else if (a[0] === 'note') { log('note: ' + a.slice(1).join(' ')); }
    else if (a[0] === 'quit') break;
    else log('unknown: ' + line);
  } catch (e) { log('ERROR ' + String(e && e.message || e).slice(0, 300)); }
  console.log('#done');
}
for (const k of [...down]) await page.keyboard.up(k);
log(`end of the attempt | ${((Date.now() - t0) / 1000).toFixed(0)} s on the wall clock`);
await browser.close(); await server.close?.();
process.exit(0);
