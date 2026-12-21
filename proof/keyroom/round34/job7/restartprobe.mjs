// Job 7 probe (dev server + temp engine handle): the whole game by the live step and interact paths the keys
// reach (engine.stepBlockoutLive, engine.interactBlockout), then a REAL R key press at the canyon mouth, then the
// restarted world compared with a fresh page that never played. No pictures are taken or opened.
import { launch } from '../../../tools/lib/browser.mjs';
import { writeFileSync } from 'node:fs';
const url = process.argv[2] || 'http://127.0.0.1:5199/';
const mode = process.argv[3] || 'both'; // play | fresh | both
const T = Number(process.argv[4] || 9000);
const out = process.argv[5] || 'out/work/keyroom_r38';
const log = (...a) => console.log(...a);

async function open() {
  const b = await launch({ width: 640, height: 360 });
  const page = b.page;
  for (let attempt = 0; attempt < 3; attempt++) {
    await page.goto(url);
    try { await page.waitForFunction(() => window.__DTE__ && window.__ENG__ && window.__DTE__.state && window.__DTE__.state(), undefined, { timeout: 90000 }); break; } catch (e) { log('retry load', String(e).slice(0, 80)); }
  }
  await page.waitForTimeout(3000);
  await page.evaluate(() => {
    const eng = window.__ENG__;
    const r3 = (v) => Math.round(v * 1000) / 1000;
    const P = (window.__P = {});
    P.w = () => { const s = eng.walkSim.state; return { x: r3(s.walker.x), z: r3(s.walker.z), area: s.areaId, st: s.stateId, tick: s.tick, sb: s.danger.setBackCount }; };
    P.idle = (n) => { for (let i = 0; i < n; i++) eng.stepBlockoutLive({ forward: 0, right: 0, turn: 0, run: false, yawDelta: 0, pitchDelta: 0 }, 1); return P.w(); };
    // Walk toward (tx, tz) by the live step: the look turns to the target (a mouse turn), W held, Shift held.
    P.walk = (tx, tz, n, tol, bladeWait) => {
      const s = eng.walkSim.state, w = s.walker; let moved = 0; const x0 = w.x, z0 = w.z;
      for (let i = 0; i < n; i++) {
        const dx = tx - w.x, dz = tz - w.z; if (Math.hypot(dx, dz) <= tol) return { done: true, ...P.w() };
        const m = s.mechanisms;
        if (bladeWait && !m.escapeActive && w.z <= -55.0 && w.z >= -64.0) {
          const blocked = [-57.0, -58.667, -60.333, -62.0].some((bz, idx) => { if (m.bladeFallen[idx]) return false; const a = w.z - bz; return a > 0.15 && a < 0.75 && Math.abs(m.bladeAnglesRad[idx]) < 0.55; });
          if (blocked) { P.idle(1); continue; }
        }
        const yaw = Math.atan2(-dx, -dz);
        eng.stepBlockoutLive({ forward: 1, right: 0, turn: 0, run: true, yawDelta: yaw - w.yaw, pitchDelta: 0 }, 1);
      }
      moved = Math.hypot(w.x - x0, w.z - z0);
      return { done: false, moved: r3(moved), ...P.w() };
    };
    P.use = () => eng.interactBlockout();
    P.mech = () => JSON.parse(JSON.stringify(eng.walkSim.state.mechanisms));
    P.inv = () => { const inv = eng.walkSim.state.tools.inventory; const o = {}; for (const k of Object.keys(inv)) o[k] = inv[k].location + (inv[k].lit ? '*' : ''); return o; };
    P.loads = () => window.__DTE__.deferredLoadStatus().map((s) => s.id + ':' + (s.ready ? 'ready' : s.triggered ? 'loading' : '-')).join(' ');
    P.state = () => JSON.stringify(eng.walkSim.state, (k, v) => (typeof v === 'number' ? Math.round(v * 1e5) / 1e5 : v instanceof Map ? [...v.entries()] : v instanceof Set ? [...v.values()] : v));
    // Every object of the scene: shown or not, where it stands, its light, its material's plain numbers.
    P.digest = () => {
      eng.drawDesktopLive(false);
      const d = {};
      const visit = (o, path, shownAbove) => {
        const shown = shownAbove && o.visible;
        const rec = [o.visible ? 1 : 0, shown ? 1 : 0, r3(o.position.x), r3(o.position.y), r3(o.position.z), r3(o.quaternion.x), r3(o.quaternion.y), r3(o.quaternion.z), r3(o.quaternion.w), r3(o.scale.x), r3(o.scale.y), r3(o.scale.z)];
        if (o.isLight) rec.push('L', r3(o.intensity), o.color ? o.color.getHex() : 0, r3(o.distance ?? -1), r3(o.decay ?? -1), o.groundColor ? o.groundColor.getHex() : -1, o.castShadow ? 1 : 0);
        const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
        for (const m of mats) {
          if (!m) continue;
          rec.push('M', r3(m.opacity ?? 1), m.visible ? 1 : 0, r3(m.emissiveIntensity ?? 0), m.map ? 1 : 0, m.color ? m.color.getHex() : -1, m.emissive ? m.emissive.getHex() : -1, m.transparent ? 1 : 0, m.depthWrite ? 1 : 0);
          if (m.uniforms) for (const k of Object.keys(m.uniforms).sort()) { const v = m.uniforms[k] && m.uniforms[k].value; if (typeof v === 'number') rec.push(k, r3(v)); }
        }
        if (o.isInstancedMesh && o.instanceMatrix) { let h = 0; const a = o.instanceMatrix.array; for (let i = 0; i < a.length; i++) h = (h * 31 + Math.round(a[i] * 100)) | 0; rec.push('I', o.count, h); }
        if (o.morphTargetInfluences) rec.push('T', ...o.morphTargetInfluences.map(r3));
        d[path] = rec.join(',');
        const seen = {};
        for (const c of o.children) { const n = c.name || c.type; seen[n] = (seen[n] || 0) + 1; visit(c, path + '/' + n + (seen[n] > 1 ? '#' + seen[n] : ''), shown); }
      };
      visit(eng.scene, 'scene', true);
      // what is not an object: the sky behind, the fog, the exposure, the camera, the page's own overlays
      const sc = eng.scene, f = sc.fog, bg = sc.background;
      d['~scene'] = ['bg', bg && bg.isColor ? bg.getHex() : bg ? (bg.name || bg.uuid ? 'tex' : 'x') : 'none', 'fog', f ? [f.color.getHex(), r3(f.near ?? -1), r3(f.far ?? -1), r3(f.density ?? -1)].join('/') : 'none',
        'exp', r3(eng.renderer.toneMappingExposure), 'sexp', r3(eng.sampler ? eng.sampler.exposure : -1), 'fov', r3(eng.camera.fov), 'cam', r3(eng.camera.position.x), r3(eng.camera.position.y), r3(eng.camera.position.z), r3(eng.camera.quaternion.y), r3(eng.camera.quaternion.w),
        'ud', Object.keys(sc.userData).sort().map((k) => { const v = sc.userData[k]; return k + '=' + (typeof v === 'number' ? r3(v) : typeof v === 'string' || typeof v === 'boolean' ? v : typeof v); }).join(';')].join(',');
      d['~page'] = [...document.body.querySelectorAll('*')].filter((e) => e.tagName !== 'CANVAS' && e.tagName !== 'SCRIPT' && e.children.length === 0).map((e) => e.tagName + '#' + e.id + ':' + (getComputedStyle(e).display === 'none' || e.hidden ? 'hid' : 'shown') + ':' + (e.textContent || '').trim().slice(0, 40)).join(' | ');
      return d;
    };
  });
  return { b, page };
}

const ev = (page, fn, ...args) => page.evaluate(fn, ...args);
async function settle(page) {
  // the page's own loop draws while the files come in (the walker stands, no key held), then the clock is taken back
  await ev(page, () => { window.__ENG__.clock.release(); });
  try { await settleInner(page); } finally { await ev(page, () => { window.__ENG__.clock.takeOver(); }); }
}
async function settleInner(page) {
  for (let i = 0; i < 120; i++) {
    const s = await ev(page, () => window.__DTE__.deferredLoadStatus().filter((s) => s.triggered && !s.ready).map((s) => s.id).join(','));
    if (!s) return; if (i % 15 === 0) log('  loading', s); await page.waitForTimeout(2000);
  }
}
async function walkTo(page, tx, tz, o = {}) {
  const tol = o.tol ?? 0.35; let total = 0;
  for (let c = 0; c < (o.chunks ?? 60); c++) {
    const r = await ev(page, ([tx, tz, tol, bw]) => window.__P.walk(tx, tz, 60, tol, bw), [tx, tz, tol, !!o.bladeWait]);
    total += 60;
    if (r.done) return r;
    if (r.moved < 0.05) { await settle(page); await ev(page, () => window.__ENG__.drawDesktopLive(false)); }
  }
  const w = await ev(page, () => window.__P.w());
  log(`  STALL walkTo(${tx}, ${tz}) at`, JSON.stringify(w));
  return { done: false, ...w };
}
const use = async (page, want) => { const r = await ev(page, () => window.__P.use()); log(`  E -> ${r.action}${want && r.action !== want ? '  (wanted ' + want + ')' : ''}`); return r; };
const idleUntil = async (page, pred, max, label) => { for (let i = 0; i < max; i += 30) { if (await ev(page, pred)) return true; await ev(page, () => window.__P.idle(30)); } log('  idleUntil timed out:', label); return false; };

async function play(page) {
  await ev(page, () => { window.__ENG__.clock.takeOver(); });
  log('start', JSON.stringify(await ev(page, () => window.__P.w())));
  // Dig Camp: the crate, the lamp
  await walkTo(page, 22.3992, 54.3937 + 0.6);
  for (let i = 0; i < 3; i++) await use(page, 'pickup');
  await walkTo(page, 23.0, 53.4);
  await use(page, 'light_torch');
  log('camp', JSON.stringify(await ev(page, () => window.__P.inv())));
  for (const [x, z] of [[12, 38], [4.589, 28.553], [0, 22], [0, 10], [0, 2.2]]) await walkTo(page, x, z);
  await use(page, 'door_open');
  await idleUntil(page, () => window.__ENG__.walkSim.state.mechanisms.tombDoorOpenProgress >= 0.86, 900, 'tomb door');
  await settle(page);
  await walkTo(page, 0, -2); await walkTo(page, 0, -28); await walkTo(page, -1.5, -29.6);
  await use(page, 'light_pillars_oil');
  await walkTo(page, 0, -51.5);
  for (let i = 0; i < 6; i++) { const m = await ev(page, () => window.__P.mech()); if (m.sunBeamHitsSeal) break; await use(page); await ev(page, () => window.__P.idle(20)); }
  await idleUntil(page, () => window.__ENG__.walkSim.state.mechanisms.pillarsFarDoorOpenProgress >= 0.86, 900, 'far door');
  await settle(page);
  await walkTo(page, 0, -54.5); await walkTo(page, -1.2, -55.2);
  await use(page, 'light_bridge_oil');
  await walkTo(page, 1.2, -55.4);
  await use(page, 'pull_bridge_chain');
  await idleUntil(page, () => window.__ENG__.walkSim.state.mechanisms.bridgeSwingProgress >= 0.99, 600, 'bridge swing');
  await walkTo(page, 0, -55.2);
  for (let a = 0; a < 14; a++) {
    const r = await walkTo(page, 0, -64.5, { bladeWait: true, chunks: 12 });
    if (r.z <= -64.0) break; await ev(page, () => window.__P.idle(25));
  }
  log('past the bridge', JSON.stringify(await ev(page, () => window.__P.w())));
  await walkTo(page, 0, -67.5);
  await use(page, 'take_key');
  await walkTo(page, -1.4, -68.8);
  await use(page, 'jam_gears');
  await idleUntil(page, () => window.__ENG__.walkSim.state.mechanisms.keyRoomDoorsLockedOpen === true, 600, 'key room doors');
  await settle(page);
  await walkTo(page, 0, -72); await walkTo(page, -1.2, -85); await walkTo(page, 0, -95.2);
  for (let i = 0; i < 60; i++) {
    const m = await ev(page, () => window.__P.mech()); if (m.scorpionDefeated) break;
    if (!m.scorpionEmerged) { await ev(page, () => window.__P.idle(30)); continue; }
    // Join 494kp: the creature strikes a walker within 2.95 m; a riding bar's E reaches it within 4.2 m. Stand 3.5 m off its fight place.
    await walkTo(page, 0, -95.3, { tol: 0.3, chunks: 6 });
    if (Math.hypot(m.scorpionPosition[0] - 0, m.scorpionPosition[2] + 95.3) >= 4.1) { await ev(page, () => window.__P.idle(20)); continue; }
    const r = await ev(page, () => window.__P.use()); log('  strike', r.action, r.detail || '');
    await ev(page, () => window.__P.idle(45));
  }
  log('scorpion', JSON.stringify(await ev(page, () => { const m = window.__P.mech(); return [m.scorpionEmerged, m.scorpionDefeated]; })), JSON.stringify(await ev(page, () => window.__P.w())));
  await settle(page);
  await walkTo(page, 0, -105.4);
  await use(page, 'light_burial_oil');
  await walkTo(page, -0.4, -108.8);
  await use(page, 'unlock_sarcophagus');
  await walkTo(page, -1.3, -110.25);
  await use(page, 'push_sarcophagus_lid');
  await idleUntil(page, () => window.__ENG__.walkSim.state.mechanisms.sarcophagusLidOpenProgress >= 0.99, 900, 'lid');
  await settle(page);
  // the way out must be loaded before the mask lifts: the page's own loop runs (the walker stands) until it is
  await ev(page, () => { const e = window.__ENG__; e.blockout.ensureEscapeLoading(e.walkSim.state.walker.z); e.clock.release(); });
  for (let i = 0; i < 150; i++) {
    const ok = await ev(page, () => { const e = window.__ENG__; e.blockout.ensureEscapeLoading(e.walkSim.state.walker.z); return e.blockout.isEscapeReady(); });
    if (ok) break; if (i % 15 === 0) log('  way out loading', await ev(page, () => window.__P.loads())); await page.waitForTimeout(2000);
  }
  await ev(page, () => { window.__ENG__.clock.takeOver(); });
  for (let i = 0; i < 5; i++) { const r = await use(page, 'lift_mask'); if (r.action === 'lift_mask') break; await ev(page, () => window.__P.idle(30)); }
  log('mask', JSON.stringify(await ev(page, () => window.__P.inv())), JSON.stringify(await ev(page, () => window.__P.w())));
  for (const [x, z] of [[0, -103.5], [0, -102.5], [-1.8, -102], [-1.8, -99.5], [1, -97], [1, -93.5], [-1.2, -88], [-1.2, -83], [0, -72], [0, -69.5], [0, -64.5], [0, -55], [0, -52], [0, -27.5], [0, 2.5], [0, 9], [0, 22], [4.589, 29]]) {
    const r = await walkTo(page, x, z, { chunks: 40 });
    if (!r.done) log('  leg not done', x, z, JSON.stringify(r));
  }
  const end = await ev(page, () => window.__P.w());
  log('END', JSON.stringify(end), JSON.stringify(await ev(page, () => window.__P.inv())));
  return end;
}

async function toTick(page, T) {
  const w = await ev(page, () => window.__P.w());
  if (w.tick > T) throw new Error(`tick ${w.tick} already past ${T}`);
  let left = T - w.tick;
  while (left > 0) { const n = Math.min(300, left); await ev(page, (n) => window.__P.idle(n), n); left -= n; }
  return ev(page, () => window.__P.w());
}

let played = null, fresh = null;
if (mode !== 'fresh') {
  const { b, page } = await open();
  try {
    const end = await play(page);
    if (end.st !== 'escape_canyon_mouth') throw new Error('did not reach the end: ' + JSON.stringify(end));
    const mechEnd = await ev(page, () => window.__P.mech());
    log('end mechanisms (some):', JSON.stringify({ escapeActive: mechEnd.escapeActive, tombFront: mechEnd.escapeTombFrontCollapseProgress, kings: mechEnd.escapeKingsToppled, pillars: mechEnd.escapePillarsFallen, bridgeBroken: mechEnd.escapeBridgeSegmentsBroken, keyRoomDoorsLockedOpen: mechEnd.keyRoomDoorsLockedOpen }));
    // the clock back to real time: the live loop runs, the end words stand, then the REAL key press
    await ev(page, () => { window.__ENG__.clock.release(); });
    await page.waitForTimeout(2500);
    const words = await ev(page, () => { const e = window.__ENG__; const m = e.messageMetrics ? e.messageMetrics() : null; return JSON.stringify(m).slice(0, 400); });
    log('end words (messageMetrics):', words);
    const shownWords = await ev(page, () => { const b = window.__ENG__.blockout; const out = []; for (const [k, s] of b.messageSprites.entries()) { let on = s.visible; for (let p = s.parent; p && on; p = p.parent) on = p.visible; out.push({ key: k, shown: on && !!s.parent, at: s.position.toArray().map((v) => Math.round(v * 1000) / 1000), opacity: s.material.opacity }); } const w = window.__ENG__.walkSim.state.walker; return JSON.stringify({ walker: [w.x, w.eyeY, w.z].map((v) => Math.round(v * 1000) / 1000), words: out }); });
    log('words the world shows at the end:', shownWords);
    const before = await ev(page, () => window.__P.w());
    await page.keyboard.press('KeyQ'); await page.waitForTimeout(400); // not the restart key: nothing restarts
    const afterQ = await ev(page, () => window.__P.w());
    log('before R', JSON.stringify(before), ' after Q (not restart)', JSON.stringify({ st: afterQ.st, inv: await ev(page, () => window.__P.inv()) }));
    await page.keyboard.press('KeyR');
    await page.waitForTimeout(600);
    const after = await ev(page, () => window.__P.w());
    log('words the world shows after R:', await ev(page, () => JSON.stringify([...window.__ENG__.blockout.messageSprites.keys()])));
    log('after REAL R press', JSON.stringify(after), JSON.stringify(await ev(page, () => window.__P.inv())));
    // R again at the start: nothing (the tick runs on, the walker stays)
    await page.keyboard.press('KeyR'); await page.waitForTimeout(600);
    const after2 = await ev(page, () => window.__P.w());
    log('R again at the start (must not restart: tick runs on)', JSON.stringify(after2));
    await ev(page, () => { window.__ENG__.clock.takeOver(); });
    const at = await toTick(page, T);
    played = { w: at, loads: await ev(page, () => window.__P.loads()), state: await ev(page, () => window.__P.state()), digest: await ev(page, () => window.__P.digest()) };
    writeFileSync(`${out}/restart-played.json`, JSON.stringify(played));
    log('played snapshot at', JSON.stringify(at), 'objects', Object.keys(played.digest).length);
    log('ERRORS', b.consoleLines.filter((l) => /pageerror|\[error\]/.test(l)).slice(0, 6).join(' // '));
  } finally { await b.browser.close(); }
}
if (mode !== 'play') {
  const { b, page } = await open();
  try {
    // a fresh page that never played: every unit asked to load, the walker never leaves the start
    for (const z of [40, 10, -2, -20, -40, -55, -67, -85, -105]) await ev(page, (z) => window.__DTE__.ensureDeferredForZ(z), z);
    await ev(page, () => { const e = window.__ENG__; e.blockout.ensureEscapeLoading && e.blockout.ensureEscapeLoading(null); e.blockout.startPrefetchChain && e.blockout.startPrefetchChain(); });
    for (let i = 0; i < 150; i++) { const s = await ev(page, () => window.__P.loads()); if (!/loading|:-/.test(s)) break; if (i % 15 === 0) log('  fresh loading', s); await page.waitForTimeout(2000); }
    await ev(page, () => { window.__ENG__.clock.takeOver(); });
    const at = await toTick(page, T);
    fresh = { w: at, loads: await ev(page, () => window.__P.loads()), state: await ev(page, () => window.__P.state()), digest: await ev(page, () => window.__P.digest()) };
    writeFileSync(`${out}/restart-fresh.json`, JSON.stringify(fresh));
    log('fresh snapshot at', JSON.stringify(at), 'objects', Object.keys(fresh.digest).length);
    log('ERRORS', b.consoleLines.filter((l) => /pageerror|\[error\]/.test(l)).slice(0, 6).join(' // '));
  } finally { await b.browser.close(); }
}
