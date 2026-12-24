#!/usr/bin/env node
// node tools/film-kings-scout.mjs --from-tick 15046 --to-tick 22450 --out <schedule.json> [--size 96x54] [--tier rough]
//
// Measures which model each Gallery king wears at every tick of a run that draws every tick through the walker's
// eye (Order 495aw, Ruling 538ys). A king swaps between his full and his lighter model by the distance of the eye,
// with a band between the two distances in which he keeps the model he has: so the model he wears at a tick depends
// on where the eye was before. A film piece that starts in the middle of the walk has no "before"; the recorder's
// piece-start rule (tools/lib/film-kings.mjs) gives it one from the schedule written here.
//
// The page is opened once, the walk is stepped undrawn to --from-tick, and from there every tick is drawn at a small
// size and the kings' table of the page (window.__DTE_KING_LOD_STATE__) is read after each draw. Only changes are
// kept. Which model a king wears depends on the place of the eye alone, not on the size or the detail of the picture.
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { args, nowS, openSession, parseSize } from './lib/session.mjs';
import { baseRecord } from './lib/record.mjs';

const a = args();
const fromTick = Number(a['from-tick']); const toTick = Number(a['to-tick']);
if (!Number.isInteger(fromTick) || !Number.isInteger(toTick) || fromTick < 0 || toTick <= fromTick) throw new Error('film-kings-scout: --from-tick and --to-tick must be whole numbers, the second above the first');
if (!a.out) throw new Error('film-kings-scout: --out <schedule.json> is needed');
const size = parseSize(a.size, { width: 96, height: 54 }); const tier = a.tier || 'rough';
const t0 = nowS();
const s = await openSession({ mode: 'capture', tier, scene: 'blockout', width: size.width, height: size.height, quiet: true });
let schedule;
try {
  await s.call('setFormat', size.width, size.height, 60);
  const table = () => s.page.evaluate(() => window.__DTE_KING_LOD_STATE__());
  const before = await table();
  let tick = 0;
  while (tick < fromTick) { const n = Math.min(600, fromTick - tick); await s.call('step', n); tick += n; }
  const state = new Map(before.map((k) => [k.id, k.isLow]));
  const flips = []; let firstTable = null; let lastTable = null; let draws = 0;
  const take = (atTick, ids, bits) => { for (let i = 0; i < ids.length; i++) { const low = bits[i] === '1'; if (state.get(ids[i]) !== low) { state.set(ids[i], low); flips.push({ tick: atTick, id: ids[i], isLow: low }); } } };
  await s.call('draw'); draws += 1; firstTable = await table();
  take(tick, firstTable.map((k) => k.id), firstTable.map((k) => (k.isLow ? '1' : '0')).join(''));
  let lastSaid = nowS();
  while (tick < toTick) {
    const n = Math.min(60, toTick - tick);
    const r = await s.page.evaluate(async (count) => {
      const out = [];
      for (let i = 0; i < count; i++) { await window.__DTE__.step(1); await window.__DTE__.draw(); const t = window.__DTE_KING_LOD_STATE__(); out.push(t.map((k) => (k.isLow ? '1' : '0')).join('')); }
      return { ids: window.__DTE_KING_LOD_STATE__().map((k) => k.id), out };
    }, n);
    for (let i = 0; i < r.out.length; i++) take(tick + 1 + i, r.ids, r.out[i]);
    tick += n; draws += n;
    if (nowS() - lastSaid > 30) { lastSaid = nowS(); console.log(`film-kings-scout: tick ${tick}, ${draws} draws, ${flips.length} changes, ${(nowS() - t0).toFixed(0)} s`); }
  }
  lastTable = await table();
  const st = await s.call('state');
  schedule = {
    ...baseRecord({ what: 'tools/film-kings-scout.mjs', command: `node tools/film-kings-scout.mjs ${process.argv.slice(2).join(' ')}` }),
    whatThisIs: 'Which model each Gallery king wears, tick by tick, in a run that draws every tick through the walker\'s eye. Read by tools/lib/film-kings.mjs for the piece-start rule of the film recorder.',
    label: 'MEASURED by this run (software drawing on a CPU unless the renderer line says otherwise).',
    codeHash: s.code, tier, size: `${size.width}x${size.height}`, renderer: await s.page.evaluate(() => { try { const c = document.createElement('canvas').getContext('webgl2'); const e = c.getExtension('WEBGL_debug_renderer_info'); return e ? c.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'not told'; } catch { return 'not told'; } }),
    fromTick, toTick, everyTick: 1, draws, lastTickRead: st.tick, pageErrors: s.consoleLines.filter((l) => l.startsWith('[pageerror]')).length,
    tableTierRead: [...new Set(firstTable.map((k) => k.tier))],
    kings: firstTable.map((k) => ({ id: k.id, switchToFullM: k.switchToFullM, switchToLowM: k.switchToLowM })).sort((x, y) => (x.id < y.id ? -1 : 1)),
    beforeFirstDraw: Object.fromEntries(before.map((k) => [k.id, k.isLow]).sort()),
    atFirstDraw: firstTable.map((k) => ({ id: k.id, isLow: k.isLow, distM: k.distM })).sort((x, y) => (x.id < y.id ? -1 : 1)),
    atLastDraw: lastTable.map((k) => ({ id: k.id, isLow: k.isLow, distM: k.distM })).sort((x, y) => (x.id < y.id ? -1 : 1)),
    flips,
  };
} finally { await s.close(); }
const out = resolve(a.out); mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, JSON.stringify(schedule, null, 1) + '\n');
console.log(`film-kings-scout: ${schedule.draws} draws from tick ${fromTick} to ${toTick}; ${schedule.flips.length} changes; ${(nowS() - t0).toFixed(1)} s; ${out}`);
