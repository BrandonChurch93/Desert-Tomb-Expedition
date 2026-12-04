// The headset emulator for the tests' browser (kit/03-METHOD.md; the manager's ruling): iwer 2.9.2, a dev
// dependency, put into the page by this browser before the page's own code runs and in no file of the site.
// The emulator is never a headset: nothing measured through this file is a number from a headset.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './browser.mjs';
import { serveDist } from './serve.mjs';
import { within } from './progress.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const EMULATOR = { name: 'iwer', profile: 'metaQuest3' };
export const REPORTS = join(ROOT, 'tools', 'reports', 'phase-2');

export function emulatorVersion() {
  return JSON.parse(readFileSync(join(ROOT, 'node_modules', 'iwer', 'package.json'), 'utf8')).version;
}

/** Opens the built page at the rough tier with the emulator's Quest 3 profile standing in for a headset. */
/** The page's size in the runs: small, because this machine draws by software and the runs measure the state, not the picture. */
export const RUN_SIZE = { width: 320, height: 180 };
/** Seconds one step of the session may take before the run stops itself: a bound against a hang, not a measure. */
export const STEP_STOP_S = Number(process.env.EMULATOR_STEP_STOP_S) > 0 ? Number(process.env.EMULATOR_STEP_STOP_S) : 600;

export async function openEmulator({ tier = 'rough', width = RUN_SIZE.width, height = RUN_SIZE.height, onPage } = {}) {
  const version = emulatorVersion();
  if (version !== '2.9.2') throw new Error(`the emulator must be iwer 2.9.2 exactly; node_modules has ${version}`);
  const source = readFileSync(join(ROOT, 'node_modules', 'iwer', 'build', 'iwer.min.js'), 'utf8');
  const server = await serveDist();
  const b = await launch({ width, height });
  const page = b.page;
  // forceInstall: this Chromium has a navigator.xr of its own that supports no session; the emulator's replaces it.
  await page.addInitScript({ content: `${source}
;(() => { const d = new IWER.XRDevice(IWER.${EMULATOR.profile}, { stereoEnabled: true }); d.installRuntime({ forceInstall: true }); window.__EMU__ = d; })();` });
  // onPage: a run that listens to the page (its requests, say) hooks in before the page's first request leaves.
  if (onPage) onPage(page, server.url);
  await page.goto(`${server.url}?mode=live&tier=${tier}`);
  await page.evaluate(() => window.__DTE__.ready);

  const api = {
    page, version, consoleLines: b.consoleLines,
    /** Presses the page's own button: the page asks WebXR for the session, as a visitor's press does. */
    async enter() {
      await page.waitForSelector('#xr-enter', { timeout: 20000 });
      // The test takes the clock and the walk stands at its start, tick 0: from here only the session's frames step it.
      await page.evaluate(() => window.__DTE__.sessionTestStart());
      await page.click('#xr-enter');
      await page.waitForFunction(() => { const r = window.__DTE__.sessionReport(); return r.presenting && r.frames > 2; }, null, { timeout: 30000 });
      return api.report();
    },
    async exit() {
      // The emulator lays the session's picture over the whole page, so the button is pressed through the document.
      await page.evaluate(() => document.getElementById('xr-enter').click());
      await page.waitForFunction(() => !window.__DTE__.sessionReport().presenting, null, { timeout: 30000 });
    },
    /**
     * Sets what the emulated headset tracks, in its own floor space (metres, quaternions x y z w).
     * { mode: 'controller' | 'hand', head: { p, q }, left / right: { p, q, squeeze, trigger, stick: [x, y], click, pinch } }
     */
    async set(input) {
      await page.evaluate((i) => {
        const d = window.__EMU__;
        const place = (o, v) => { if (v && v.p) o.position.set(v.p[0], v.p[1], v.p[2]); if (v && v.q) o.quaternion.set(v.q[0], v.q[1], v.q[2], v.q[3]); };
        if (i.mode) d.primaryInputMode = i.mode;
        if (i.head) place(d, i.head);
        for (const side of ['left', 'right']) {
          const v = i[side];
          if (!v) continue;
          const c = d.controllers[side];
          const h = d.hands[side];
          if (c) place(c, v);
          if (h) place(h, v);
          const button = (id, value) => { if (typeof c.setButtonValueImmediate === 'function') c.setButtonValueImmediate(id, value); else c.updateButtonValue(id, value); };
          if (c && v.squeeze !== undefined) button('squeeze', v.squeeze);
          if (c && v.trigger !== undefined) button('trigger', v.trigger);
          if (c && v.click !== undefined) button('thumbstick', v.click ? 1 : 0);
          if (c && v.stick) c.updateAxes('thumbstick', v.stick[0], v.stick[1]);
          if (h && v.pinch !== undefined) { if (typeof h.setPinchValueImmediate === 'function') h.setPinchValueImmediate(v.pinch); else h.updatePinchValue(v.pinch); }
        }
      }, input);
    },
    /** The session's own frames step `ticks` ticks, `perFrame` to a frame; resolves when they are stepped and drawn. */
    async step(ticks, perFrame = 1) {
      // A step that never comes back stops the run with a line that names it (tools/lib/progress.mjs), where before
      // the run stood still until it was cut from outside. The bound is far above what a step of 240 ticks takes.
      return within(page.evaluate(([n, f]) => window.__DTE__.sessionStep(n, f), [ticks, perFrame]), STEP_STOP_S, `a step of ${ticks} ticks, ${perFrame} to a frame,`);
    },
    /** `frames` frames of a display of `hz`: the test makes each frame's time, the ticks follow by the clock's rule. */
    async pace(frames, hz, blend = true) {
      return page.evaluate(([n, h, b]) => window.__DTE__.sessionPace(n, h, b), [frames, hz, blend]);
    },
    /** The test puts the walker at a place of the layout (no stick walks past the door seal in the live code yet). */
    async place(x, z, yaw) { return page.evaluate(([px, pz, py]) => window.__DTE__.sessionPlace(px, pz, py === null ? undefined : py), [x, z, yaw === undefined ? null : yaw]); },
    /** The test sets numbers of the mechanisms' state (a slab dropped, the escape's sand): no hand brings them about in the live code yet. */
    async mech(patch) { return page.evaluate((p) => window.__DTE__.sessionMechanisms(p), patch); },
    /** The test switches the session's turn: 'snap' or 'smooth' (walk.turn: an option the walker can switch on). */
    async turn(mode) { return page.evaluate((m) => window.__DTE__.sessionTurn(m), mode); },
    async report() { return page.evaluate(() => window.__DTE__.sessionReport()); },
    async close() { await b.browser.close(); await server.close(); },
  };
  return api;
}

/** A record of an emulator run: plain text, every line saying "emulator", no wall-clock time in it. */
export function writeRecord(name, lines) {
  mkdirSync(REPORTS, { recursive: true });
  const text = lines.map((l) => `emulator | ${l}`).join('\n') + '\n';
  const path = join(REPORTS, name);
  writeFileSync(path, text);
  return { path, sha256: createHash('sha256').update(text).digest('hex'), lines: lines.length };
}

/**
 * The scripted wearer's way out of the camp, [x, z]: from the map table round the table and the crates to the open
 * sand toward the canyon. Found from the colliders by code; the runs' own points, not the layout's path points
 * (the walk's script goes from the table straight through the table's solid, which a walker with a body cannot).
 */
export const CAMP_WAY_OUT = [[24.303, 53.293], [22.6, 53.2], [21.5, 51.0]];
/** The farthest a scripted hand may be from the head for a reach to count, in metres: the runs' own bound of an arm. */
export const ARM_M = 1.0;
/** How high the head is over the floor when the wearer bends to something low, in metres. */
export const BENT_HEAD_M = 0.8;

export const f3 = (v) => (Math.round(v * 1000) / 1000).toFixed(3);
export const yawQuat = (yaw) => [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)];
/** A head turned by `yaw` about the upright, then tilted up by `pitch`. */
export const headQuat = (yaw, pitch = 0) => [
  Math.cos(yaw / 2) * Math.sin(pitch / 2), Math.sin(yaw / 2) * Math.cos(pitch / 2),
  -Math.sin(yaw / 2) * Math.sin(pitch / 2), Math.cos(yaw / 2) * Math.cos(pitch / 2),
];
export const deg = (rad) => (rad * 180) / Math.PI;

/**
 * A scripted wearer of the emulated headset: aims the head, walks by the other hand's stick, puts a hand at a
 * place of the world, closes and opens it. It reads where the session's floor space stands from the page and
 * sets only what a headset would track.
 */
export function wearer(e, config) {
  const speed = (run) => (run ? config.walk.runSpeedMps : config.walk.walkSpeedMps) / config.clock.tickHz;
  const w = {
    mode: 'controller',
    /** A run may set this to hear of a long walk while it goes: beat(ticks walked so far, metres left before the leg). */
    beat: null,
    head: { p: [0, 1.6, 0], yaw: 0, pitch: 0 },
    async setHead(p, yaw = w.head.yaw, pitch = 0) { w.head = { p, yaw, pitch }; await e.set({ head: { p, q: headQuat(yaw, pitch) } }); },
    /** Turns the head so that the walker looks along `worldYaw`, level or tilted by `pitch`. */
    async look(worldYaw, pitch = 0) { const r = await e.report(); await w.setHead(w.head.p, worldYaw - r.rig.yaw, pitch); },
    /** Looks toward a point: level, or with `tilt` straight at it from the head's own height. */
    async lookAt(point, tilt = false) {
      const r = await e.report();
      const dx = point[0] - r.walker.x;
      const dz = point[2] - r.walker.z;
      const pitch = tilt ? Math.atan2(point[1] - (r.walker.y + w.head.p[1]), Math.hypot(dx, dz)) : 0;
      await w.look(Math.atan2(-dx, -dz), pitch);
    },
    /** Walks by the stick to within `stop` metres of [x, z]. Returns what it took. */
    async walkTo(point, { stop = 0.05, run = false, perFrame = 4 } = {}) {
      let ticks = 0;
      let last = Infinity;
      for (let i = 0; i < 400; i++) {
        const r = await e.report();
        const dx = point[0] - r.walker.x;
        const dz = point[1] - r.walker.z;
        const d = Math.hypot(dx, dz);
        if (d <= stop) break;
        if (d > last - 1e-4 && i > 0) break; // held by a solid: no nearer than before
        last = d;
        await w.look(Math.atan2(-dx, -dz));
        const n = Math.max(1, Math.min(240, Math.floor((d - stop) / speed(run))));
        await e.set({ left: { stick: [0, -1], click: run } });
        await e.step(n, Math.min(perFrame, n));
        ticks += n;
        if (w.beat) w.beat(ticks, d);
      }
      await e.set({ left: { stick: [0, 0], click: false } });
      const r = await e.report();
      return { ticks, walker: r.walker, left: Math.hypot(point[0] - r.walker.x, point[1] - r.walker.z) };
    },
    /** Puts a hand at a place of the world. Returns how far that is from the head, in metres. */
    async hand(side, point) {
      const r = await e.report();
      const c = Math.cos(r.rig.yaw);
      const s = Math.sin(r.rig.yaw);
      const dx = point[0] - r.rig.x;
      const dz = point[2] - r.rig.z;
      const local = [dx * c - dz * s, point[1] - r.rig.y, dx * s + dz * c];
      await e.set({ [side]: { p: local } });
      return Math.hypot(local[0] - w.head.p[0], local[1] - w.head.p[1], local[2] - w.head.p[2]);
    },
    /** Closes (1) or opens (0) a hand: a controller's squeeze, a tracked hand's pinch. Steps one tick; returns the actions of it. */
    async grip(side, value) {
      const before = (await e.report()).actions.length;
      await e.set({ [side]: w.mode === 'hand' ? { pinch: value } : { squeeze: value } });
      await e.step(1);
      return (await e.report()).actions.slice(before);
    },
    /** A controller's trigger pressed and let go: a use. Returns the actions of it. */
    async use(side) {
      const before = (await e.report()).actions.length;
      await e.set({ [side]: { trigger: 1 } });
      await e.step(1);
      await e.set({ [side]: { trigger: 0 } });
      await e.step(1);
      return (await e.report()).actions.slice(before);
    },
    /** Switches between controllers and tracked hands, keeping shut the hands that are shut. */
    async setMode(mode, shut = {}) {
      w.mode = mode;
      const grip = (v) => (mode === 'hand' ? { pinch: v ? 1 : 0 } : { squeeze: v ? 1 : 0 });
      await e.set({ left: grip(shut.left), right: grip(shut.right) });
      await e.set({ mode });
      await e.set({ left: grip(shut.left), right: grip(shut.right) });
      await e.step(1);
    },
  };
  return w;
}
