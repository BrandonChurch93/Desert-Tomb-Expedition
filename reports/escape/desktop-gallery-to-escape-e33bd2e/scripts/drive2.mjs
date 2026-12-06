// Round 2. The same saved driver from camp (no stills on the earlier route), then on past the gallery entrance:
// gallery, burial mask, return crossing and the way out. Real keyboard and mouse events only (page.keyboard / page.mouse).
// Every log line says what, if anything, the input read from the state for steering or timing.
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
    if (dist <= tol) { await keys([]); log({ step: 'walkTo', label, target: [tx, tz], tol, ok: true, frames: f, readsState: 'steering: walker position and heading; timing: none', ...brief(s) }); return { ok: true, s }; }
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
  log({ step: 'key', key: code, label, changed: d, readsState: 'none: pressed on arrival', ...brief(b) });
  return { a, b, d };
}
async function click(label) {
  const a = await st();
  await page.mouse.click(640, 360);
  const b = await st();
  const d = diffState(a, b);
  log({ step: 'mouse click canvas centre', label, changed: d, readsState: 'none: clicked on arrival', ...brief(b) });
  return { a, b, d };
}
let stillN = 21; let capturing = false;
async function still(name) {
  if (!capturing) { log({ step: 'still not taken (earlier route, captured in round 1, not replaced)', name }); return await st(); }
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
      log({ step: 'blade window', blade: b, bladeX: Math.round(prev * 100) / 100, go, readsState: 'timing: blade angle read from the state, not judged from the picture', ...brief(s) });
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
  s = await st(); log({ step: 'ROUND 2 BEGINS: past the Key Room far entrance, same place round 1 ended', ...brief(s), danger: s.danger, tools: s.tools });
  capturing = true;
  const esc = (x) => ({ escapeActive: x.m.escapeActive, escapeFurthestRoom: x.m.escapeFurthestRoom, maskLifted: x.m.maskLifted, sarcophagusUnlocked: x.m.sarcophagusUnlocked, sarcophagusLidOpenProgress: x.m.sarcophagusLidOpenProgress, burialOilLit: x.m.burialOilLit, scorpionEmerged: x.m.scorpionEmerged, scorpionDefeated: x.m.scorpionDefeated, scorpionHitsTaken: x.m.scorpionHitsTaken, scorpionHitsRequired: x.m.scorpionHitsRequired, scorpionPosition: x.m.scorpionPosition, scorpionTailRaised: x.m.scorpionTailRaised, galleryTorchesLitCount: (x.m.galleryTorchesLit || []).filter(Boolean).length, setBackCount: x.danger.setBackCount, lastSetBack: x.danger.lastSetBack, healthBar: x.danger.healthBar, gameOver: x.danger.gameOver });
  const settle = async () => { let t = (await st()).tick; t = await nextFrame(t); await nextFrame(t); };
  // walk to z along a lane; if forward is held and nothing moves, try the next lane
  async function lanesTo(z, lanes, label, tol = 0.35) {
    let r = null;
    for (const x of lanes) {
      const cur = await st();
      r = await walkTo(x, cur.w.z, 0.3, { label: label + ' (to lane x ' + x + ')', run: false });
      if (!r.ok && r.why !== 'blocked') return r;
      r = await walkTo(x, z, tol, { label: label + ' (lane x ' + x + ')', maxFrames: 900 });
      if (r.ok || r.why !== 'blocked') return r;
    }
    return r;
  }
  // a designed step tried with the two ordinary use controls: key E, then a mouse click
  async function tryDesigned(designed, label) {
    const p = await press('KeyE', label + ' (key E)');
    const c = await click(label + ' (mouse click)');
    const answered = Object.keys(p.d).length > 0 || Object.keys(c.d).filter((k) => k !== 'pointerLock').length > 0;
    const b = await st();
    log({ step: 'designed step tried', designed, label, answered, changedByE: p.d, changedByClick: c.d, ...brief(b), state: esc(b) });
    return { p, c, answered, b };
  }

  // --- Area 7: gallery of kings
  stage = 'gallery: first torch (designed step: light the torches)';
  need((await walkTo(0.9, -74.5, 0.4, { label: 'gallery, right of centre' })).ok, stage);
  { const r = await walkTo(2.3, -77.35, 0.4, { label: 'right torch at pillar 2', run: false }); if (!r.ok) log({ step: 'could not stand by the torch', why: r.why, ...brief(r.s) }); }
  await face(3.4, -77.35, 'toward the right torch at pillar 2', 0.12);
  await still('gallery-torch-before');
  await tryDesigned('light_gallery_torches', 'light the gallery torch at right pillar 2 with the carried torch');
  await settle();
  await still('gallery-torch-after-attempt');

  stage = 'gallery: walk the aisle to the scorpion trigger line (z -94.85)';
  { const r = await lanesTo(-94.2, [0.9, 1.9, -1.9], 'gallery aisle'); need(r.ok, stage + ': ' + r.why, { danger: r.s.danger }); }
  await face(0, -98.8, 'toward the far end', 0.1);
  await still('gallery-before-trigger');
  {
    const a = await st();
    const r = await walkTo(0.9, -95.6, 0.3, { label: 'across the trigger line', run: false });
    const b = await st();
    log({ step: 'crossed the scorpion trigger line', ok: r.ok, why: r.why, changed: diffState(a, b), ...brief(b), state: esc(b) });
    await face(0, -98.8, 'toward the scorpion fight place', 0.1);
    await settle();
    await still('gallery-scorpion-after-trigger');
  }
  stage = 'gallery: scorpion (designed step: strike it with the pry bar)';
  await tryDesigned('strike_scorpion', 'strike the scorpion from 3.3 m');
  {
    const r = await walkTo(0.5, -97.0, 0.3, { label: 'closer to the scorpion', run: false });
    log({ step: 'approach to the scorpion', ok: r.ok, why: r.why, ...brief(r.s), state: esc(r.s) });
    await face(0, -98.8, 'toward the scorpion', 0.1);
    await tryDesigned('strike_scorpion', 'strike the scorpion from close');
    await tryDesigned('strike_scorpion', 'strike the scorpion from close, again');
    // stand for 3 s of world time (one whole tail cycle) and see whether it strikes
    for (let k = 0; k < 3; k++) { const w = await waitTicks(60, 'standing by the scorpion, no key held'); log({ step: 'by the scorpion', ...brief(w), state: esc(w) }); }
    await still('gallery-scorpion-close');
  }

  stage = 'gallery: on to the burial doorway';
  { const r = await lanesTo(-103.6, [2.05, -2.05, 0.9, 0], 'past the scorpion'); log({ step: 'past the scorpion', ok: r.ok, why: r.why, ...brief(r.s), state: esc(r.s) }); need(r.ok, stage + ': ' + r.why, esc(r.s)); }
  need((await walkTo(0, -104.1, 0.25, { label: 'before the burial doorway', run: false })).ok, stage);
  need((await walkTo(0, -105.7, 0.25, { label: 'through the burial doorway', run: false })).ok, stage);
  s = await st(); log({ step: 'in the burial chamber', ...brief(s), state: esc(s), tools: s.tools });
  need(s.areaId === '8', stage + ' (area is ' + s.areaId + ')');
  await face(0, -111.2, 'toward the sarcophagus', 0.08);
  await still('burial-entered');

  // --- Area 8: burial chamber
  stage = 'burial: oil (designed step: light the burial oil)';
  await tryDesigned('light_burial_oil', 'light the burial oil from between the short troughs, 5.5 m from the mask');
  stage = 'burial: lock (designed step: unlock the sarcophagus with the key)';
  { const r = await walkTo(0, -107.2, 0.2, { label: 'to the foot of the steps', run: false }); log({ step: 'foot of the steps', ok: r.ok, why: r.why, ...brief(r.s) }); }
  await tryDesigned('unlock_sarcophagus', 'unlock the sarcophagus, lock about 1.65 m ahead, mask about 4 m ahead');
  stage = 'burial: lid and mask (designed steps: push the lid, lift the mask)';
  { const r = await walkTo(0, -108.25, 0.15, { label: 'onto the raised floor, to the foot of the sarcophagus', run: false }); log({ step: 'foot of the sarcophagus', ok: r.ok, why: r.why, ...brief(r.s) }); }
  await face(0, -111.2, 'toward the mask', 0.08);
  await settle();
  await still('burial-mask-before');
  let maskTaken = false;
  for (let i = 0; i < 3 && !maskTaken; i++) {
    const p = await press('KeyE', 'key E within reach of the mask, press ' + (i + 1));
    log({ step: 'mask press result', press: i + 1, changed: p.d, ...brief(p.b), state: esc(p.b), tools: p.b.tools });
    maskTaken = !/sarcophagus/.test(p.b.tools.mask);
  }
  await settle();
  await still('burial-mask-after');
  for (let k = 0; k < 2; k++) { const w = await waitTicks(60, 'after the mask press, no key held'); log({ step: 'after the mask press', ...brief(w), state: esc(w), sand: w.m.escapeSandLevelM, tools: w.tools }); }
  s = await st();
  if (!maskTaken) {
    log({ step: 'GENUINE STOP: the mask did not come to the walker by key E', ...brief(s), state: esc(s), tools: s.tools });
    await still('burial-stop');
    stage = 'stopped at the burial mask';
  } else {
    // --- the way back
    const leg = async (label) => { const x = await st(); log({ step: 'return milestone', label, ...brief(x), state: esc(x), sand: x.m.escapeSandLevelM, tools: x.tools }); return x; };
    stage = 'return: burial to gallery';
    need((await walkTo(0, -107.0, 0.25, { label: 'return, off the raised floor', run: true })).ok, stage);
    need((await walkTo(0, -104.0, 0.25, { label: 'return, through the burial doorway', run: true })).ok, stage);
    await leg('back in the gallery');
    await face(0, -70, 'toward the key room', 0.1); await still('return-gallery-from-burial-door');
    stage = 'return: gallery to key room';
    { const r = await lanesTo(-72.0, [0.9, 2.05, -2.05, 0], 'return, gallery aisle'); need(r.ok, stage + ': ' + r.why, esc(r.s)); }
    need((await walkTo(0, -70.9, 0.2, { label: 'return, before the key room far door', run: false })).ok, stage);
    need((await walkTo(0, -69.4, 0.2, { label: 'return, into the key room', run: false })).ok, stage);
    await leg('back in the key room');
    need((await walkTo(0.6, -68.0, 0.25, { label: 'return, past the pedestal', run: false })).ok, stage);
    need((await walkTo(0, -66.5, 0.2, { label: 'return, to the key room entry door', run: false })).ok, stage);
    need((await walkTo(0, -64.0, 0.25, { label: 'return, far ledge of the bridge' })).ok, stage);
    await leg('far ledge, before the return crossing');
    await face(0, -55, 'along the bridge, toward the hall', 0.08); await still('return-bridge-far-ledge');

    // return crossing: blades met in the order 3, 2, 1, 0
    let attempts2 = 0;
    back: for (;;) {
      attempts2++;
      need(attempts2 <= 4, 'return crossing not completed in 4 attempts');
      stage = `return crossing attempt ${attempts2}`;
      const sb0 = (await st()).danger.setBackCount;
      for (let b = 3; b >= 0; b--) {
        let r = await walkTo(0, BLADES[b] - 0.55, 0.12, { label: `return, before blade ${b}`, run: false });
        if (!r.ok) { if (r.why === 'setback') { log({ step: 'return crossing set-back', ...brief(r.s), danger: r.s.danger }); await still('return-crossing-setback'); break back; } need(false, stage + ` before blade ${b}: ${r.why}`); }
        s = await st(); let prev = Math.sin(s.m.bladeAnglesRad[b]) * 7.45; let go = false;
        for (let f = 0; f < 200 && !go; f++) {
          await nextFrame(s.tick); s = await st();
          const bx = Math.sin(s.m.bladeAnglesRad[b]) * 7.45;
          if (Math.abs(bx) > 1.2 && bx * (bx - prev) >= 0) go = true;
          prev = bx;
        }
        log({ step: 'blade window', blade: b, bladeX: Math.round(prev * 100) / 100, go, readsState: 'timing: blade angle read from the state, not judged from the picture', ...brief(s) });
        r = await walkTo(0, BLADES[b] + 0.55, 0.15, { label: `return, past blade ${b}`, run: true });
        if (!r.ok) { if (r.why === 'setback') { log({ step: 'return crossing set-back', ...brief(r.s), danger: r.s.danger }); await still('return-crossing-setback'); break back; } need(false, stage + ` past blade ${b}: ${r.why}`); }
        if ((await st()).danger.setBackCount !== sb0) { const x = await st(); log({ step: 'return crossing set-back', ...brief(x), danger: x.danger }); await still('return-crossing-setback'); break back; }
      }
      const r = await walkTo(0, -55.2, 0.25, { label: 'return, near ledge' });
      if (r.ok) break;
      if (r.why === 'setback') { log({ step: 'return crossing set-back', ...brief(r.s), danger: r.s.danger }); await still('return-crossing-setback'); break; }
      need(false, stage + ' to near ledge: ' + r.why);
    }
    await leg('near ledge, after the return crossing (attempts ' + attempts2 + ')');
    await face(0, -64, 'back along the bridge', 0.08); await still('return-bridge-near-ledge');

    stage = 'return: hall of pillars';
    need((await walkTo(0, -53.6, 0.25, { label: 'return, to the hall far door' })).ok, stage);
    need((await walkTo(0, -51.5, 0.3, { label: 'return, into the hall' })).ok, stage);
    await leg('back in the hall');
    await face(0, -28, 'toward the hall entrance', 0.08); await still('return-hall-from-far-door');
    { const r = await lanesTo(-29.0, [0, 0.6, -0.6], 'return, hall aisle'); need(r.ok, stage + ': ' + r.why); }
    stage = 'return: ramp';
    for (const [x, z] of [[0, -27.5], [-0.5, -18], [-1.1, -8], [0, -2], [0, 2.8]]) need((await walkTo(x, z, 0.8, { label: 'return, ramp' })).ok, stage + ` toward [${x},${z}]`);
    await leg('outside the tomb door');
    await face(0, 22, 'down the canyon', 0.08); await still('return-outside-tomb-door');
    stage = 'return: canyon to camp';
    for (const [x, z] of [[0, 10], [0, 22], [4.5, 28.5], [10, 36], [18, 46], [24.5, 54]]) need((await walkTo(x, z, 1.0, { label: 'return, canyon', maxFrames: 900 })).ok, stage + ` toward [${x},${z}]`);
    await leg('back at the camp');
    await still('return-camp');
    s = await st(); log({ step: 'END OF PLANNED ROUTE: back at the camp', ...brief(s), danger: s.danger, state: esc(s), tools: s.tools });
    stage = 'done';
  }
} catch (e) {
  await keys([]).catch(() => {});
  let s = null; try { s = await st(); } catch { /* page gone */ }
  log({ step: 'STOP', stage, error: String(e && e.message || e), extra: e && e.extra, ...(s ? { ...brief(s), tools: s.tools, danger: s.danger, lastEv: s.lastEv, mech: s.m } : {}) });
  capturing = true;
  try { await still('where-control-stops'); } catch { /* no still */ }
}
const sEnd = await st().catch(() => null);
log({ step: 'summary', stage, frames, wallSeconds: Math.round((Date.now() - wallStart) / 1000), ticks: sEnd && tickStart !== null ? sEnd.tick - tickStart : null, pageErrors: consoleLines.filter((l) => /pageerror|\[error\]/.test(l)).slice(0, 12), warnings: consoleLines.filter((l) => /\[warning\]/.test(l)).length });
await browser.close();
