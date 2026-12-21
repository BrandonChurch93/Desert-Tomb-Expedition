// Job 7, the headset's press, in the headset emulator (iwer, Quest 3 profile) on the dev server with a temp engine
// handle. The emulator is never a headset: nothing here is a number from a headset. The end state is reached by
// the walk's own route script (a state edit, not hand play); the press is the emulated controller's trigger and
// the emulated tracked hand's pinch, through the session's own frames.
import { readFileSync } from 'node:fs';
import { launch } from '../../../tools/lib/browser.mjs';
const url = (process.argv[2] || 'http://127.0.0.1:5199/') + '?mode=live&tier=rough';
const source = readFileSync('node_modules/iwer/build/iwer.min.js', 'utf8');
const b = await launch({ width: 320, height: 180 });
const page = b.page;
const ev = (fn, ...a) => page.evaluate(fn, ...a);
const log = (...a) => console.log('emulator |', ...a);
await page.addInitScript({ content: `${source}\n;(() => { const d = new IWER.XRDevice(IWER.metaQuest3, { stereoEnabled: true }); d.installRuntime({ forceInstall: true }); window.__EMU__ = d; })();` });
const set = (i) => ev((i) => {
  const d = window.__EMU__;
  if (i.mode) d.primaryInputMode = i.mode;
  for (const side of ['left', 'right']) {
    const v = i[side]; if (!v) continue;
    const c = d.controllers[side], h = d.hands[side];
    const button = (id, value) => { if (typeof c.setButtonValueImmediate === 'function') c.setButtonValueImmediate(id, value); else c.updateButtonValue(id, value); };
    if (c && v.trigger !== undefined) button('trigger', v.trigger);
    if (c && v.squeeze !== undefined) button('squeeze', v.squeeze);
    if (h && v.pinch !== undefined) { if (typeof h.setPinchValueImmediate === 'function') h.setPinchValueImmediate(v.pinch); else h.updatePinchValue(v.pinch); }
  }
}, i);
const step = (n) => ev((n) => window.__DTE__.sessionStep(n, 1), n);
const rep = async () => { const r = await ev(() => { const r = window.__DTE__.sessionReport(); const e = window.__ENG__; const words = []; for (const [k, s] of e.blockout.messageSprites.entries()) { let on = s.visible && !!s.parent; for (let p = s.parent; p && on; p = p.parent) on = p.visible; if (on) words.push(k.split('|')[2]); } return { st: e.walkSim.state.stateId, tick: r.tick, area: r.areaId, walker: [r.walker.x, r.walker.z].map((v) => Math.round(v * 1000) / 1000), rig: r.rig ? [r.rig.x, r.rig.z].map((v) => Math.round(v * 1000) / 1000) : null, eye: r.eye.map((v) => Math.round(v * 100) / 100), presenting: r.presenting, mask: r.tools.mask.location, torch: r.tools.torch.location + (r.tools.torch.lit ? '*' : ''), key: r.tools.key.location, words, actions: r.actions ? r.actions.slice(-3).map((a) => a.hand + ':' + a.kind + ':' + a.action) : [] }; }); return JSON.stringify(r); };
const toEnd = async () => {
  await ev(() => { const e = window.__ENG__; e.walkSim.runScript(e.autopilotQueue); const w = e.walkSim.state.walker; window.__DTE__.sessionPlace(w.x, w.z, w.yaw); });
  await step(2);
};
let ok = true; const check = (name, pass) => { ok = ok && pass; log(`check ${pass ? 'pass' : 'FAIL'} | ${name}`); };
try {
  await page.goto(url);
  await ev(() => window.__DTE__.ready);
  await page.waitForFunction(() => window.__ENG__ && window.__DTE__.state && window.__DTE__.state(), undefined, { timeout: 90000 });
  for (let i = 0; i < 150; i++) {
    const s = await ev(() => { const e = window.__ENG__; e.blockout.ensureEscapeLoading(null); for (const z of [40, 10, -2, -20, -40, -55, -67, -85, -105]) window.__DTE__.ensureDeferredForZ(z); return window.__DTE__.deferredLoadStatus().filter((s) => !s.ready).map((s) => s.id).join(',') + (e.blockout.isEscapeReady() ? '' : ' way-out-not-ready'); });
    if (!s) break; if (i % 15 === 0) log('loading', s); await page.waitForTimeout(2000);
  }
  await page.waitForSelector('#xr-enter', { timeout: 20000 });
  await ev(() => window.__DTE__.sessionTestStart());
  await page.click('#xr-enter');
  await page.waitForFunction(() => { const r = window.__DTE__.sessionReport(); return r.presenting && r.frames > 2; }, null, { timeout: 30000 });
  await step(2);
  log('in the session, at the start:', await rep());
  // A trigger at the start, far from the end: nothing restarts (the tick runs on).
  await set({ mode: 'controller', right: { trigger: 1 } }); await step(2); await set({ right: { trigger: 0 } }); await step(2);
  let r = JSON.parse(await rep()); log('trigger at the start:', JSON.stringify(r));
  check('a trigger at the Dig Camp start restarts nothing (tick runs on past 4)', r.st === 'camp_arrival' && r.tick >= 6);

  await toEnd();
  r = JSON.parse(await rep()); log('at the end (by the route script):', JSON.stringify(r));
  check('the walk stands at escape_canyon_mouth with the mask in the main hand', r.st === 'escape_canyon_mouth' && r.mask === 'main_hand');
  check('the words shown at the end are "Start again"', r.words.length === 1 && r.words[0] === 'Start again');
  await step(30);
  r = JSON.parse(await rep());
  check('30 frames with no press: still at the end', r.st === 'escape_canyon_mouth');
  await set({ mode: 'controller', left: { trigger: 1 } }); await step(1);
  r = JSON.parse(await rep()); log('one frame with the left controller trigger pulled:', JSON.stringify(r));
  check('controller trigger at the end: back at camp_arrival, tick 0 or 1, things back in the crate, mask on the sarcophagus, key on the pedestal', r.st === 'camp_arrival' && r.tick <= 1 && r.mask === 'sarcophagus' && r.torch === 'camp_crate' && r.key === 'pedestal');
  check('the walker stands at the Dig Camp start (25.556, 55.011) and the session draws from there', Math.hypot(r.walker[0] - 25.556, r.walker[1] - 55.011) < 0.01 && Math.hypot(r.eye[0] - 25.556, r.eye[2] - 55.011) < 0.5 && r.presenting);
  await step(20);
  r = JSON.parse(await rep()); log('trigger still held, 20 frames on:', JSON.stringify(r));
  check('the held trigger restarts nothing more (tick runs on to 20 or more)', r.st === 'camp_arrival' && r.tick >= 20);
  await set({ left: { trigger: 0 } }); await step(2);

  // tracked hands: the pinch of an empty hand
  await toEnd();
  await set({ mode: 'hand', left: { pinch: 0 }, right: { pinch: 0 } }); await step(3);
  r = JSON.parse(await rep()); log('at the end again, tracked hands:', JSON.stringify(r));
  check('at the end again (second time round), still there with open hands', r.st === 'escape_canyon_mouth');
  await set({ left: { pinch: 1 } }); await step(1);
  r = JSON.parse(await rep()); log('one frame with the left hand pinched:', JSON.stringify(r));
  check('tracked hand pinch at the end: back at camp_arrival, all cleared', r.st === 'camp_arrival' && r.tick <= 1 && r.mask === 'sarcophagus' && r.torch === 'camp_crate');
  await set({ left: { pinch: 0 } }); await step(2);
  log('page errors:', b.consoleLines.filter((l) => /pageerror|\[error\]/.test(l)).slice(0, 5).join(' // ') || 'none');
  log(ok ? 'ALL CHECKS PASS' : 'A CHECK FAILED');
} finally { await b.browser.close(); }
