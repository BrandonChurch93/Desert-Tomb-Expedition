// Ordinary desktop walk at e33bd2e, driven only by real keyboard and mouse events (Playwright page.keyboard / page.mouse).
// State is read only (window.__DTE__.state()); nothing is written to the world. No teleport, no seeded state.
import { launch } from '../../../tools/lib/browser.mjs';
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const OUT = new URL('./', import.meta.url).pathname;
const STILLS = OUT + 'stills/';
mkdirSync(STILLS, { recursive: true });
const TRACE = OUT + 'trace.jsonl';
writeFileSync(TRACE, '');
const mt = () => execFileSync('date', [], { env: { ...process.env, TZ: 'America/Boise' }, encoding: 'utf8' }).trim();
const log = (o) => { const line = JSON.stringify({ mt: mt(), ...o }); appendFileSync(TRACE, line + '\n'); console.log(line.slice(0, 700)); };
const DEADLINE = Date.now() + Number(process.env.BUDGET_MIN || 60) * 60000;

const { browser, page, chromiumInfo, consoleLines } = await launch({});
const URL_ = 'http://127.0.0.1:5199/';
await page.goto(URL_, { waitUntil: 'load' });
await page.evaluate(() => window.__DTE__.ready);
const info = await page.evaluate(() => { const i = window.__DTE__.info(); return { mode: i.mode, sceneKind: i.sceneKind, tier: i.tier, format: i.format, tickRate: i.tickRate, seed: i.seed, hashes: i.hashes, gl: i.gl, versions: i.versions }; });
log({ step: 'open', url: URL_, chromium: chromiumInfo, info });

const st = () => page.evaluate(() => {
  const s = window.__DTE__.state(); const m = s.mechanisms;
  const r3 = (v) => Math.round(v * 1000) / 1000;
  return {
    tick: s.tick, stateId: s.stateId, areaId: s.areaId,
    w: { x: r3(s.walker.x), y: r3(s.walker.y), z: r3(s.walker.z), yaw: r3(s.walker.yaw), pitch: r3(s.walker.pitch), eyeY: r3(s.walker.eyeY) },
    tools: Object.fromEntries(Object.entries(s.tools.inventory).map(([k, v]) => [k, v.location + (v.lit ? '+lit' : '')])),
    m, danger: s.danger, seal: s.lastDoorSealCheck, nEv: (s.events || []).length, lastEv: (s.events || []).slice(-2),
    lock: document.pointerLockElement ? 1 : 0,
  };
});
const brief = (s) => ({ tick: s.tick, area: s.areaId, stateId: s.stateId, pos: [s.w.x, s.w.y, s.w.z], yaw: s.w.yaw, pitch: s.w.pitch });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (a) => Math.atan2(Math.sin(a), Math.cos(a));

const down = new Set();
async function keys(want) {
  for (const k of [...down]) if (!want.includes(k)) { await page.keyboard.up(k); down.delete(k); }
  for (const k of want) if (!down.has(k)) { await page.keyboard.down(k); down.add(k); }
}
async function nextFrame(prevTick, timeoutMs = 20000) {
  const t0 = Date.now();
  for (;;) {
    const t = await page.evaluate(() => window.__DTE__.state().tick);
    if (t !== prevTick) return t;
    if (Date.now() - t0 > timeoutMs) throw new Error('world stopped stepping at tick ' + prevTick);
    await sleep(25);
  }
}
async function waitTicks(n, label) {
  await keys([]);
  let s = await st(); const end = s.tick + n; let t = s.tick;
  while (t < end) t = await nextFrame(t);
  s = await st(); log({ step: 'wait', label, ticks: n, ...brief(s) });
  return s;
}
let frames = 0, wallStart = Date.now(), tickStart = null;
async function walkTo(tx, tz, tol, { run = true, maxFrames = 700, label = '' } = {}) {
  let s = await st(); if (tickStart === null) tickStart = s.tick;
  const setBack0 = s.danger.setBackCount; let stuck = 0; let last = [s.w.x, s.w.z];
  for (let f = 0; f < maxFrames; f++) {
    const dx = tx - s.w.x, dz = tz - s.w.z, dist = Math.hypot(dx, dz);
    if (dist <= tol) { await keys([]); log({ step: 'walkTo', label, target: [tx, tz], tol, ok: true, frames: f, ...brief(s) }); return { ok: true, s }; }
    if (s.danger.setBackCount !== setBack0) { await keys([]); log({ step: 'walkTo', label, target: [tx, tz], ok: false, why: 'setback', danger: s.danger, lastEv: s.lastEv, ...brief(s) }); return { ok: false, why: 'setback', s }; }
    const diff = norm(Math.atan2(-dx, -dz) - s.w.yaw);
    const want = [];
    if (Math.abs(diff) > 0.07) want.push(diff < 0 ? 'ArrowRight' : 'ArrowLeft');
    if (Math.abs(diff) < 0.35) { want.push('KeyW'); if (run && dist > Math.max(0.6, tol * 2)) want.push('ShiftLeft'); }
    await keys(want);
    await nextFrame(s.tick); frames++;
    s = await st();
    const moved = Math.hypot(s.w.x - last[0], s.w.z - last[1]);
    if (want.includes('KeyW') && moved < 0.01) stuck++; else stuck = 0;
    last = [s.w.x, s.w.z];
    if (stuck > 25) { await keys([]); log({ step: 'walkTo', label, target: [tx, tz], ok: false, why: 'blocked: forward held, no movement for 25 frames', ...brief(s) }); return { ok: false, why: 'blocked', s }; }
    if (Date.now() > DEADLINE) { await keys([]); log({ step: 'walkTo', label, ok: false, why: 'time budget', ...brief(s) }); return { ok: false, why: 'time', s }; }
  }
  await keys([]); log({ step: 'walkTo', label, target: [tx, tz], ok: false, why: 'frame cap', ...brief(s) });
  return { ok: false, why: 'cap', s };
}
async function face(tx, tz, label, tol = 0.07) {
  let s = await st();
  for (let f = 0; f < 80; f++) {
    const diff = norm(Math.atan2(-(tx - s.w.x), -(tz - s.w.z)) - s.w.yaw);
    if (Math.abs(diff) <= tol) break;
    await keys([diff < 0 ? 'ArrowRight' : 'ArrowLeft']);
    await nextFrame(s.tick); await keys([]);
    const t = await nextFrame(s.tick + 0).catch(() => 0);
    s = await st();
  }
  await keys([]); s = await st(); log({ step: 'face', label, toward: [tx, tz], ...brief(s) }); return s;
}
const diffState = (a, b) => {
  const out = {};
  for (const k of Object.keys(b.tools)) if (a.tools[k] !== b.tools[k]) out['tool.' + k] = [a.tools[k], b.tools[k]];
  for (const k of Object.keys(b.m)) if (JSON.stringify(a.m[k]) !== JSON.stringify(b.m[k])) out['mech.' + k] = [a.m[k], b.m[k]];
  if (a.stateId !== b.stateId) out.stateId = [a.stateId, b.stateId];
  if (JSON.stringify(a.seal) !== JSON.stringify(b.seal)) out.doorSealCheck = b.seal;
  if (a.lock !== b.lock) out.pointerLock = [a.lock, b.lock];
  return out;
};
async function press(code, label) {
  const a = await st();
  await page.keyboard.press(code);
  const b = await st();
  const d = diffState(a, b);
  log({ step: 'key', key: code, label, changed: d, ...brief(b) });
  return { a, b, d };
}
async function click(label) {
  const a = await st();
  await page.mouse.click(640, 360);
  const b = await st();
  const d = diffState(a, b);
  log({ step: 'mouse click canvas centre', label, changed: d, ...brief(b) });
  return { a, b, d };
}
let stillN = 0;
async function still(name) {
  const s0 = await st();
  const file = `${String(++stillN).padStart(2, '0')}-${name}.png`;
  await page.screenshot({ path: STILLS + file });
  const s1 = await st();
  log({ step: 'still', file, how: 'page.screenshot of the 1280x720 viewport, live view as shown, nothing drawn on it', tickBefore: s0.tick, tickAfter: s1.tick, camera: { walker: s1.w, eyeHeightM: 1.65, note: 'live walker camera; position = walker x,z with eye at walker.y + eyeY-derived eye height (see report), yaw/pitch in rad' }, mech: { mirrorsAligned: s1.m.mirrorsAligned, sunBeamHitsSeal: s1.m.sunBeamHitsSeal, pillarsFarDoorOpenProgress: s1.m.pillarsFarDoorOpenProgress, tombDoorOpenProgress: s1.m.tombDoorOpenProgress }, area: s1.areaId });
  return s1;
}
const need = (cond, where, extra = {}) => { if (!cond) { const e = new Error('CONTROL STOPS: ' + where); e.extra = extra; throw e; } };

let stage = 'start';
try {
  // wait for the world to be stepping
  let s = await st(); await nextFrame(s.tick, 90000); s = await st();
  log({ step: 'camp start (normal, unseeded)', ...brief(s), tools: s.tools });
  await still('camp-start');

  // --- Area 1 camp: tools and torch
  stage = 'camp: walk to crate';
  need((await walkTo(22.99, 54.95, 0.7, { label: 'crate' })).ok, stage);
  stage = 'camp: pick up three tools with E';
  for (let i = 0; i < 3; i++) { const r = await press('KeyE', 'pick up ' + (i + 1)); need(Object.keys(r.d).some((k) => k.startsWith('tool.')), stage + ' #' + (i + 1), r.d); }
  stage = 'camp: walk to oil lamp';
  need((await walkTo(24.36, 53.0, 0.9, { label: 'oil lamp' })).ok, stage);
  stage = 'camp: light torch with E';
  { const r = await press('KeyE', 'light torch'); need(r.b.tools.torch.endsWith('+lit'), stage, r.d); }

  // --- Area 2: canyon to tomb door seal
  stage = 'canyon: walk to tomb door';
  for (const [x, z] of [[18, 46], [10, 36], [4.5, 28.5], [0, 22], [0, 10], [0, 1.8]]) need((await walkTo(x, z, 1.0, { label: 'canyon', maxFrames: 900 })).ok, stage + ` toward [${x},${z}]`);
  await still('tomb-door-before');
  stage = 'tomb door: E at seal';
  { const r = await press('KeyE', 'tomb door seal'); need(r.b.m.doorSunDiscTurned === true, stage, { d: r.d, seal: r.b.seal }); }
  stage = 'tomb door: wait for slab';
  for (let i = 0; i < 12; i++) { s = await waitTicks(60, 'tomb door opening'); if (s.m.tombDoorOpenProgress >= 1) break; }
  need(s.m.tombDoorOpenProgress >= 1, stage, { progress: s.m.tombDoorOpenProgress });
  await still('tomb-door-after');

  // --- Area 3 ramp into Area 4
  stage = 'ramp: walk down to hall of pillars';
  for (const [x, z] of [[0, -2], [-1.1, -8], [-0.5, -18], [0, -28.5]]) need((await walkTo(x, z, 0.8, { label: 'ramp' })).ok, stage + ` toward [${x},${z}]`);
  s = await st(); log({ step: 'entered hall', ...brief(s), danger: s.danger, mirrors: s.m.mirrorsAligned });
  await face(0, -53, 'hall entrance, toward far door');
  await still('hall-entrance-before');

  // --- Area 4: four mirrors
  const MIRRORS = [['mirror_near_right', 2.0, -32.337], ['mirror_left', -1.867, -37.996], ['mirror_far_right', 2.0, -38.382], ['mirror_small_far', 2.0, -44.993]];
  for (let i = 0; i < 4; i++) {
    const [id, mx, mz] = MIRRORS[i];
    stage = `hall: walk to mirror ${i + 1} (${id})`;
    const sx = mx > 0 ? mx - 0.8 : mx + 0.8;
    need((await walkTo(sx, mz, 0.5, { label: id })).ok, stage);
    stage = `hall: use mirror ${i + 1} (${id})`;
    if (i < 3) {
      await face(mx, mz, 'toward ' + id, 0.12);
      await still(`mirror${i + 1}-before`);
      let r;
      if (i === 1) r = await click('use ' + id + ' by mouse click');
      else if (i === 2) {
        // mouse drag look: press, move 80 px right and back 80 px left, release. Records yaw moved and whether the release also uses the mirror.
        const a = await st();
        await page.mouse.move(640, 360); await page.mouse.down();
        await page.mouse.move(720, 360, { steps: 4 }); await nextFrame(a.tick); await nextFrame((await st()).tick);
        const mid = await st();
        await page.mouse.move(640, 360, { steps: 4 }); await nextFrame(mid.tick); await nextFrame((await st()).tick);
        const back = await st();
        log({ step: 'mouse drag look (button held, 80 px right then 80 px left)', yawStart: a.w.yaw, yawAfterRight: mid.w.yaw, yawAfterBack: back.w.yaw, expectedRadPerPx: 0.0025, mirrorsDuringDrag: back.m.mirrorsAligned });
        await page.mouse.up();
        const b = await st(); const d = diffState(a, b);
        log({ step: 'mouse button released after drag', label: id, changed: d, ...brief(b) });
        r = { a, b, d };
        if (!b.m.mirrorsAligned[i]) r = await press('KeyE', 'use ' + id);
      } else r = await press('KeyE', 'use ' + id);
      need(r.b.m.mirrorsAligned[i] === true, stage, r.d);
      await nextFrame(r.b.tick); await nextFrame((await st()).tick);
      await still(`mirror${i + 1}-after`);
    } else {
      await face(0, -53, 'toward far door seal', 0.1);
      await still('seal-door-before');
      const r = await press('KeyE', 'use ' + id);
      need(r.b.m.mirrorsAligned[3] === true && r.b.m.sunBeamHitsSeal === true, stage, r.d);
      await still('seal-door-during-a');
      await still('seal-door-during-b');
      await still('seal-door-during-c');
      for (let k = 0; k < 8; k++) { s = await waitTicks(40, 'far door opening'); if (s.m.pillarsFarDoorOpenProgress >= 1) break; }
      need(s.m.pillarsFarDoorOpenProgress >= 1, 'hall: far door did not finish opening', { progress: s.m.pillarsFarDoorOpenProgress });
      await still('seal-door-after');
    }
  }

  // --- Area 5: bridge
  stage = 'bridge: walk through far door to near ledge';
  need((await walkTo(0, -51.5, 0.5, { label: 'to far door' })).ok, stage);
  need((await walkTo(0, -55.0, 0.45, { label: 'near ledge' })).ok, stage);
  s = await st(); log({ step: 'on bridge near ledge', ...brief(s) });
  await still('bridge-near-ledge');
  stage = 'bridge: oil basin';
  need((await walkTo(-1.75, -55.2, 0.45, { label: 'oil basin', run: false })).ok, stage);
  { const r = await press('KeyE', 'light oil basin'); need(r.b.m.bridgeOilBasinLit === true, stage, r.d); }
  stage = 'bridge: pull chain';
  need((await walkTo(1.8, -55.4, 0.45, { label: 'pull chain', run: false })).ok, stage);
  { const r = await press('KeyE', 'pull chain'); need(r.b.m.bridgeChainPulled === true, stage, r.d); }
  for (let k = 0; k < 12; k++) { s = await waitTicks(40, 'bridge swinging'); if (s.m.bridgeSwingProgress >= 1) break; }
  need(s.m.bridgeSwingProgress >= 1, 'bridge: deck did not finish swinging', { p: s.m.bridgeSwingProgress });
  await face(0, -64, 'along the bridge'); await still('bridge-extended');

  // crossing: wait before each blade until it is far to the side and moving away, then go
  const BLADES = [-57.4, -58.9, -60.4, -61.9];
  let attempts = 0;
  crossing: for (;;) {
    attempts++;
    need(attempts <= 4, 'bridge: crossing not completed in 4 attempts (blade setbacks)');
    stage = `bridge: crossing attempt ${attempts}`;
    const sb0 = (await st()).danger.setBackCount;
    let r = await walkTo(0, -55.4, 0.2, { label: 'centre on ledge', run: false });
    if (!r.ok) continue;
    for (let b = 0; b < 4; b++) {
      r = await walkTo(0, BLADES[b] + 0.55, 0.12, { label: `before blade ${b}`, run: false });
      if (!r.ok) { if (r.why === 'setback') continue crossing; need(false, stage + ` before blade ${b}: ${r.why}`); }
      s = await st(); let prev = Math.sin(s.m.bladeAnglesRad[b]) * 7.45; let go = false;
      for (let f = 0; f < 200 && !go; f++) {
        await nextFrame(s.tick); s = await st();
        const bx = Math.sin(s.m.bladeAnglesRad[b]) * 7.45;
        if (Math.abs(bx) > 1.2 && bx * (bx - prev) >= 0) go = true;
        prev = bx;
      }
      log({ step: 'blade window', blade: b, bladeX: Math.round(prev * 100) / 100, go, ...brief(s) });
      r = await walkTo(0, BLADES[b] - 0.55, 0.15, { label: `past blade ${b}`, run: true });
      if (!r.ok) { if (r.why === 'setback') continue crossing; need(false, stage + ` past blade ${b}: ${r.why}`); }
      if ((await st()).danger.setBackCount !== sb0) continue crossing;
    }
    r = await walkTo(0, -64.0, 0.25, { label: 'far ledge' });
    if (r.ok) break;
    if (r.why !== 'setback') need(false, stage + ' to far ledge: ' + r.why);
  }
  s = await st(); log({ step: 'far ledge reached', attempts, ...brief(s), danger: s.danger });
  await still('bridge-far-ledge');

  // --- Area 6: Key Room
  stage = 'key room: enter';
  need((await walkTo(0, -66.8, 0.25, { label: 'key room entry' })).ok, stage);
  s = await st(); need(s.areaId === '6', stage + ' (area is ' + s.areaId + ')');
  await still('keyroom-entered');
  stage = 'key room: take key';
  need((await walkTo(-0.5, -67.2, 0.25, { label: 'pedestal', run: false })).ok, stage);
  { const r = await press('KeyE', 'take key'); need(r.b.m.keyTaken === true, stage, r.d); }
  stage = 'key room: jam gears';
  need((await walkTo(-1.9, -68.8, 0.3, { label: 'gear recess' })).ok, stage);
  { const r = await press('KeyE', 'jam gears'); need(r.b.m.keyRoomGearsJammed === true, stage, r.d); }
  for (let k = 0; k < 8; k++) { s = await waitTicks(40, 'key room doors reopening'); if (s.m.keyRoomDoorDropProgress <= 0) break; }
  await still('keyroom-jammed');
  stage = 'key room: leave by far entrance';
  need((await walkTo(0, -69.5, 0.25, { label: 'far entrance' })).ok, stage);
  need((await walkTo(0, -71.0, 0.25, { label: 'into area 7' })).ok, stage);
  s = await st(); log({ step: 'END OF PLANNED ROUTE: past the Key Room far entrance', ...brief(s), danger: s.danger });
  await still('past-keyroom');
  stage = 'done';
} catch (e) {
  await keys([]).catch(() => {});
  let s = null; try { s = await st(); } catch { /* page gone */ }
  log({ step: 'STOP', stage, error: String(e && e.message || e), extra: e && e.extra, ...(s ? { ...brief(s), tools: s.tools, danger: s.danger, lastEv: s.lastEv, mech: s.m } : {}) });
  try { await still('where-control-stops'); } catch { /* no still */ }
}
const sEnd = await st().catch(() => null);
log({ step: 'summary', stage, frames, wallSeconds: Math.round((Date.now() - wallStart) / 1000), ticks: sEnd && tickStart !== null ? sEnd.tick - tickStart : null, pageErrors: consoleLines.filter((l) => /pageerror|\[error\]/.test(l)).slice(0, 12), warnings: consoleLines.filter((l) => /\[warning\]/.test(l)).length });
await browser.close();
