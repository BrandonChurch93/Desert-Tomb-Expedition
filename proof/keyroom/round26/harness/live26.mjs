// Round 26: the shipped live loop at the return doorway, driven by real key and mouse events.
// Served from source by the vite dev server (npm run dev) so the page's own Engine can be reached without a source change.
import { launch } from '../../../tools/lib/browser.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const tag = arg('tag', 'probe'); const post = arg('post', 'on'); const W = +arg('w', 1360), H = +arg('h', 765);
const startTick = +arg('tick', 21894); const mode = arg('do', 'probe'); const tier = arg('tier', '');
const out = `out/work/keyroom_r26/run/${tag}`; mkdirSync(out, { recursive: true });
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const b = await launch({ width: W, height: H });
const page = b.page;
await page.goto(`http://127.0.0.1:5199/?mode=live${tier ? `&tier=${tier}` : ''}&stats=1`);
await page.evaluate(() => window.__DTE__.ready);
log('ready');
// the page's own engine: the same module the page imported; drawLive is wrapped to hand back "this" and to note each frame
const got = await page.evaluate(async () => {
  const m = await import('/src/core/engine.ts');
  const proto = m.Engine.prototype; const orig = proto.drawLive;
  const K = (window.__KR26__ = { eng: null, frames: [], shots: [], every: 0, pngEvery: 0, on: false, n: 0 });
  proto.drawLive = function (read) {
    const r = orig.call(this, read);
    K.eng = this;
    if (K.on) {
      const w = this.walkSim.state.walker; const now = performance.now();
      K.frames.push([K.n, this.walkSim.state.tick, +w.x.toFixed(4), +w.z.toFixed(4), +w.yaw.toFixed(4), +w.pitch.toFixed(4), Math.round(now)]);
      const c = this.renderer.domElement;
      if (K.pngEvery && K.n % K.pngEvery === 0) {
        const live = c.toDataURL('image/png'); K.shots.push([K.n, 'png', live]);
        if (K.pair) {
          // harness redraw of the same instant with the posts' flag flipped (and once with it unchanged, as a check)
          const cur = window.__KR_DIAG_POST__(null).on === 1;
          if (K.n === K.pngEvery) { orig.call(this, false); K.same = c.toDataURL('image/png') === live; }
          window.__KR_DIAG_POST__(!cur); orig.call(this, false); K.shots.push([K.n, 'other.png', c.toDataURL('image/png')]); window.__KR_DIAG_POST__(cur);
        }
      } else if (K.every && K.n % K.every === 0) K.shots.push([K.n, 'jpg', c.toDataURL('image/jpeg', 0.92)]);
      K.n++;
    }
    return r;
  };
  const oi = proto.interactBlockout; K.interacts = [];
  proto.interactBlockout = function (by) { const r = oi.call(this, by); K.interacts.push([this.walkSim.state.tick, r.action, r.detail]); return r; };
  for (let i = 0; i < 600 && !K.eng; i++) await new Promise((r) => setTimeout(r, 100));
  return !!K.eng;
});
log('engine handle', got);
const peek = () => page.evaluate(() => {
  const e = window.__KR26__.eng; const s = e.walkSim.state; const bo = e.blockout;
  const shown = (o) => { let q = o; while (q) { if (!q.visible) return false; q = q.parent; } return true; };
  const inv = {}; for (const k of Object.keys(s.tools.inventory)) inv[k] = s.tools.inventory[k].location + (s.tools.inventory[k].lit ? ' lit' : '');
  const hl = bo.torchAsset.light, cl = e.carriedTorchLight;
  const torchMesh = bo.toolMeshes.get('torch');
  const lights = (window.__KR_DIAG_CTL__ ? window.__KR_DIAG_CTL__(null, null, true).lights : []).filter((l) => l.shown && l.intensity > 0).map((l) => `${l.name || '(unnamed ' + l.type + ')'} ${l.intensity.toFixed(3)} @ ${l.p.map((v) => v.toFixed(2)).join(',')}`);
  return {
    tick: s.tick, area: s.areaId, walker: { x: s.walker.x, z: s.walker.z, yaw: s.walker.yaw, pitch: s.walker.pitch, eyeY: s.walker.eyeY },
    clock: { stepped: e.clock.stepped, tick: e.clock.tick, tickHz: e.clock.tickHz, maxCatchUp: e.clock.maxCatchUpTicks }, tier: e.tier, format: [e.format.width, e.format.height],
    carriedTorchActive: e.carriedTorchActive, mountedToolsInHands: e.mountedToolsInHands,
    handsMesh: { rootVisible: bo.handsPair.root.visible, shown: shown(bo.handsPair.root) },
    torchMesh: torchMesh ? { visible: torchMesh.visible, shown: shown(torchMesh), parent: torchMesh.parent?.name ?? null } : null,
    handsFlameLight: hl ? { visible: hl.visible, shown: shown(hl), intensity: hl.intensity } : null,
    standInLight: cl ? { visible: cl.visible, shown: shown(cl), intensity: cl.intensity } : null,
    inventory: inv, escapeActive: s.mechanisms.escapeActive, post: window.__KR_DIAG_POST__ ? window.__KR_DIAG_POST__(null) : null, lightsOn: lights,
  };
});
const fps = async (ms) => { const a = await page.evaluate(() => { const K = window.__KR26__; K.on = true; return [K.n, performance.now()]; }); await page.waitForTimeout(ms); const z = await page.evaluate(() => [window.__KR26__.n, performance.now()]); return (z[0] - a[0]) * 1000 / (z[1] - a[1]); };
const pull = async () => { const shots = await page.evaluate(() => window.__KR26__.shots.splice(0)); for (const [n, kind, url] of shots) writeFileSync(`${out}/f${String(n).padStart(4, '0')}.${kind}`, Buffer.from(url.split(',')[1], 'base64')); return shots.length; };
const frames = () => page.evaluate(() => window.__KR26__.frames);
const cur = () => page.evaluate(() => { const K = window.__KR26__; const s = K.eng.walkSim.state; return { n: K.n, tick: s.tick, x: s.walker.x, z: s.walker.z, yaw: s.walker.yaw }; });
const result = { tag, post, startTick, chromium: b.chromiumInfo.browserVersion, flags: b.chromiumInfo.flags };
result.fresh = await peek(); log('fresh live state', JSON.stringify(result.fresh));
result.freshFps = await fps(4000); log('fresh fps', result.freshFps.toFixed(2));
await page.evaluate(() => { window.__KR26__.on = false; });
// starting state: the engine's own escape take, one frame of it, then the clock is given back to real time
const fpsOf = await page.evaluate(() => window.__KR26__.eng.format.fps);
const t0 = Date.now();
result.take = await page.evaluate(() => window.__DTE__.loadTake('escape.walk'));
const index = await page.evaluate((t) => { const sn = window.__KR26__.eng.escapeTakeSnapshots; let best = 0; for (let i = 0; i < sn.length; i += 2) if (Math.abs(sn[i].tick - t) < Math.abs(sn[best].tick - t)) best = i; window.__KR26__.snapInfo = { count: sn.length, first: sn[0].tick, last: sn[sn.length - 1].tick, pick: best, pickTick: sn[best].tick }; return best / 2; }, startTick);
result.snapInfo = await page.evaluate(() => window.__KR26__.snapInfo); log('snapshots', JSON.stringify(result.snapInfo));
const fr = await page.evaluate((i) => { const r = window.__DTE__.frame(i); return { index: r.index, tick: r.tick, width: r.width, height: r.height, tier: r.tier }; }, index);
result.takeFrame = fr; log('take frame', JSON.stringify(fr), ((Date.now() - t0) / 1000).toFixed(1) + ' s');
result.held = await peek(); log('after take frame (clock held)', JSON.stringify(result.held));
// the keyroom unit lays the posts' shade lazily (one try each 30 updates); on this slow machine that is minutes, in native
// play half a second. The same update is run 31 times here, clock held, so the shade stands before the first live frame.
result.nudge = await page.evaluate(() => { const e = window.__KR26__.eng; const t = e.walkSim.state.tick / e.config.clock.tickHz; for (let i = 0; i < 31; i++) e.blockout.keyroomUnit.update(t); return window.__KR_DIAG_POST__(null); });
log('nudge', JSON.stringify(result.nudge));
await page.evaluate((on) => window.__KR_DIAG_POST__ && window.__KR_DIAG_POST__(on), post === 'on');
if (mode === 'probe') {
  await page.evaluate(() => { const K = window.__KR26__; K.n = 0; K.frames = []; K.every = 0; K.pngEvery = 0; K.eng.clock.release(); });
  result.idleFps = await fps(10000); log('idle fps at doorway start', result.idleFps.toFixed(2));
  result.live = await peek(); log('live at doorway start', JSON.stringify(result.live));
  await page.keyboard.down('KeyW'); await page.waitForTimeout(6000); await page.keyboard.up('KeyW');
  result.afterW = await cur(); log('after 6 s of W', JSON.stringify(result.afterW));
  result.frames = await frames();
  await page.evaluate(() => { const K = window.__KR26__; K.shots.push([K.n, 'png', K.eng.renderer.domElement.toDataURL('image/png')]); }); await pull();
}
if (mode === 'run' || mode === 'hands') {
  const pngEvery = +arg('png', 6); const pair = arg('pair', '1') === '1';
  const nextFrame = async () => { const n0 = (await cur()).n; await page.waitForFunction((n) => window.__KR26__.n > n, n0, { timeout: 120000, polling: 50 }); };
  const until = async (fn, a) => { for (;;) { await pull(); const c = await cur(); if (fn(c)) return c; await page.waitForTimeout(300); } };
  const marks = [];
  const mark = async (what) => { const c = await cur(); marks.push({ what, ...c }); log(what, JSON.stringify(c)); };
  var handsLabel = '';
  var shot = async (name0) => { const name = handsLabel + name0; await nextFrame(); await nextFrame(); await pull(); const c = await cur(); const st = await peek(); result.hands = result.hands || []; result.hands.push({ name, frame: c.n - 1, tick: c.tick, z: c.z, yaw: c.yaw, state: { carriedTorchActive: st.carriedTorchActive, mounted: st.mountedToolsInHands, handsMesh: st.handsMesh, torchMesh: st.torchMesh, handsFlameLight: st.handsFlameLight, standInLight: st.standInLight } }); log('hands', name, JSON.stringify(result.hands[result.hands.length - 1])); };
  const handsExhibit = async (label) => {
  handsLabel = label;
  // standing still: the canned hands mount against live play, light and mesh apart (each drawn by the live loop)
  await page.evaluate(() => { const K = window.__KR26__; K.pair = false; K.pngEvery = 1; });
  await shot('live-as-played');
  await page.evaluate(() => window.__DTE__.setHandsMounted(true)); await shot('canned-mount-light-and-mesh');
  await page.evaluate(() => { const e = window.__KR26__.eng; const K = window.__KR26__; K.hid = []; e.blockout.handsPair.root.traverse((o) => { if ((o.isMesh || o.isSprite || o.isPoints) && o.visible) { K.hid.push(o); o.visible = false; } }); }); await shot('canned-mount-light-only-meshes-hidden-by-harness');
  await page.evaluate(() => { const e = window.__KR26__.eng; const K = window.__KR26__; for (const o of K.hid) o.visible = true; K.hid = []; const l = e.blockout.torchAsset.light; Object.defineProperty(l, 'intensity', { get: () => 0, set: () => undefined, enumerable: true, configurable: true }); }); await shot('canned-mount-mesh-only-light-zeroed-by-harness');
  await page.evaluate(() => { const e = window.__KR26__.eng; const l = e.blockout.torchAsset.light; Object.defineProperty(l, 'intensity', { value: 0, writable: true, enumerable: true, configurable: true }); window.__DTE__.setHandsMounted(false); }); await shot('after-unmount');
  };
  await page.mouse.move(W / 2, H / 2);
  if (mode === 'run') await page.keyboard.down('KeyW');
  await page.evaluate(([e, p]) => { const K = window.__KR26__; K.n = 0; K.frames = []; K.shots = []; K.every = 1; K.pngEvery = e; K.pair = p; K.on = true; K.eng.clock.release(); }, [pngEvery, pair]);
  await mark('leg 1: W held, clock given back');
  await nextFrame(); result.liveFirst = await peek();
  if (mode === 'hands') {
    await handsExhibit('posts-flag-on/');
    await page.evaluate(() => window.__KR_DIAG_POST__(false)); await nextFrame();
    handsLabel = 'posts-flag-off/'; await shot('live-as-played');
    await page.evaluate(() => window.__DTE__.setHandsMounted(true)); await shot('canned-mount-light-and-mesh');
    await page.evaluate(() => { window.__DTE__.setHandsMounted(false); window.__KR_DIAG_POST__(true); });
  } else {
  await until((c) => c.z >= +arg('fwd', -70.0)); await page.keyboard.up('KeyW'); await mark('leg 1 end: W released');
  await page.keyboard.down('KeyS'); await mark('leg 2: S held');
  await until((c) => c.z <= +arg('back', -72.4)); await page.keyboard.up('KeyS'); await mark('leg 2 end: S released');
  await nextFrame(); await nextFrame();
  if (arg('legs', 'all') !== '2') {
  await page.mouse.down(); await mark('leg 3: mouse button held (free look)');
  var mx = W / 2;
  var drag = async (dx) => { mx += dx; await page.mouse.move(mx, H / 2); await nextFrame(); await pull(); };
  for (let i = 0; i < 4; i++) await drag(60);
  await mark('leg 3: looked right 240 px');
  for (let i = 0; i < 8; i++) await drag(-60);
  await mark('leg 3: looked left 480 px');
  for (let i = 0; i < 4; i++) await drag(60);
  await mark('leg 3 end: back to centre');
  await page.keyboard.down('KeyW'); await mark('leg 4: W held with free look');
  var seq = [-60, -60, 60, 60, 60, 60, -60, -60];
  for (const dx of seq) await drag(dx);
  await until((c) => c.z >= -70.9); await page.keyboard.up('KeyW'); await mark('leg 4 end: W released');
  await page.keyboard.down('KeyS'); await mark('leg 5: S held');
  await until((c) => c.z <= -72.4); await page.keyboard.up('KeyS'); await mark('leg 5 end: S released');
  await nextFrame(); await nextFrame(); await pull();
  await handsExhibit('');
  } else {
    await handsExhibit('posts-flag-as-run/');
    await page.evaluate((on) => window.__KR_DIAG_POST__(on), post !== 'on'); await nextFrame();
    await handsExhibit('posts-flag-flipped/');
    await page.evaluate((on) => window.__KR_DIAG_POST__(on), post === 'on');
  }
  }
  result.liveEnd = await peek();
  await page.evaluate(() => { window.__KR26__.on = false; });
  await pull();
  await page.mouse.up(); await page.waitForTimeout(1500);
  result.marks = marks; result.frames = await frames();
  result.interacts = await page.evaluate(() => window.__KR26__.interacts);
  result.sameRedraw = await page.evaluate(() => window.__KR26__.same ?? null);
  result.afterMouseUp = await peek();
  log('interacts', JSON.stringify(result.interacts), 'same redraw', result.sameRedraw, 'frames', result.frames.length);
}
writeFileSync(`${out}/result.json`, JSON.stringify(result, null, 1));
await b.browser.close();
log('done');
