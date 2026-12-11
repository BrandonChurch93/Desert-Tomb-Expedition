// Round 41A regression, browser side: the gallery's play clock in the real app.
//
// Three things are held, each on the built page as a player gets it (?mode=live, the app's own loop and clock):
//   1. Ordinary play moves the gallery: the time its flames, lit air and low dust are drawn at is the walk's own tick
//      in seconds, at every sample, and it rises. (Main before this round: it stayed 0 for ever.)
//   2. Ordinary play moves no other room: from the camp, the walker's own eye, two drawings many ticks apart are the
//      same picture. (Round 40A's trial stepped the whole scene from the live loop: they differed.)
//   3. A page that has been played draws a still, a stepped frame and a sought frame of a take exactly as a fresh capture
//      page draws them. (Round 40A's trial: the still carried the play's time.)
//
// Nothing in the page is changed and no knob of the app is used beyond its capture interface (window.__DTE__). To read
// the time a program is drawn at, the browser's own WebGL calls getUniformLocation and uniform1f are wrapped before the
// page's scripts run, in this test only: every upload of a float uniform whose name holds "Time" is noted.
// The scene side of the same guard is src/world/gallery/play-clock.test.ts.
import { describe, it, expect } from 'vitest';
import { launch } from '../tools/lib/browser.mjs';
import { serveDist } from '../tools/lib/serve.mjs';
import { openSession } from '../tools/lib/session.mjs';

const W = 160;
const H = 90;
const TICK_HZ = 60;

/** Runs in the page before its scripts: notes every float uniform upload whose name holds "Time". */
function watchTimeUniforms() {
  const R = (window.__PLAY_CLOCK_TEST__ = { progs: new Map(), locs: new WeakMap(), pids: new WeakMap(), next: 1 });
  const hook = (P) => {
    if (!P) return;
    const gul = P.getUniformLocation;
    const u1f = P.uniform1f;
    P.getUniformLocation = function (program, name) {
      const loc = gul.call(this, program, name);
      if (loc) {
        let pid = R.pids.get(program);
        if (!pid) {
          pid = R.next++;
          R.pids.set(program, pid);
          R.progs.set(pid, { names: new Set(), time: {} });
        }
        R.progs.get(pid).names.add(name);
        R.locs.set(loc, { pid, name });
      }
      return loc;
    };
    P.uniform1f = function (loc, v) {
      const e = loc && R.locs.get(loc);
      if (e && /time/i.test(e.name)) {
        const t = R.progs.get(e.pid).time;
        const r = (t[e.name] ??= { uploads: 0, last: v });
        r.uploads++;
        r.last = v;
      }
      return u1f.call(this, loc, v);
    };
  };
  hook(window.WebGL2RenderingContext && window.WebGL2RenderingContext.prototype);
  hook(window.WebGLRenderingContext && window.WebGLRenderingContext.prototype);
  R.snap = () => {
    const out = [];
    for (const [pid, p] of R.progs) {
      for (const [name, r] of Object.entries(p.time)) {
        out.push({ pid, name, uploads: r.uploads, last: r.last, names: [...p.names] });
      }
    }
    return out;
  };
}

/** The real app in ordinary play, at the given query, its format set as the capture tools set it. */
async function openPlay(query) {
  const server = await serveDist();
  const b = await launch({ width: W, height: H });
  await b.page.addInitScript(watchTimeUniforms);
  await b.page.goto(`${server.url}?mode=live&tier=rough&scene=blockout${query}`);
  await b.page.evaluate(() => window.__DTE__.ready);
  await b.page.evaluate(([w, h]) => window.__DTE__.setFormat(w, h), [W, H]);
  return {
    page: b.page,
    /** One reading between two of the app's frames: the walk's tick and every noted time uniform. */
    sample: () =>
      b.page.evaluate(() => ({
        tick: window.__DTE__.state().tick,
        uniforms: window.__PLAY_CLOCK_TEST__.snap(),
      })),
    call: (name, ...a) => b.page.evaluate(([n, aa]) => window.__DTE__[n](...aa), [name, a]),
    async close() {
      await b.browser.close();
      await server.close();
    },
  };
}

/** The gallery's programs that are drawn at a time: its fire, its lit air and low dust, its bay flame. */
const isGalleryTime = (u) => u.name === 'uTimeS' && u.names.some((n) => n === 'uTorchPos[0]' || n === 'uTorchPos');

/** Waits for the app's own loop to carry the walk's tick to at least `tick`; returns the reading then. */
async function waitForTick(play, tick, limitMs = 180000) {
  const t0 = Date.now();
  for (;;) {
    const s = await play.sample();
    if (s.tick >= tick) return s;
    if (Date.now() - t0 > limitMs) throw new Error(`the app's loop did not reach tick ${tick} in ${limitMs} ms (at ${s.tick})`);
    await play.page.waitForTimeout(250);
  }
}

/** What a capture draws, in one fixed order: the LOOK still, a stepped frame from a set eye, a sought frame of the escape. */
async function captureSequence(call) {
  const still = await call('still', 'gallery.look');
  await call('step', 5);
  await call('setCamera', [0, -1.85, -71.0], [0, -2.02, -81.0]);
  const stepped = await call('draw');
  await call('loadTake', 'escape.walk');
  const sought = await call('frame', 141);
  return { still: still.sha256, stepped: stepped.sha256, sought: sought.sha256 };
}

describe('gallery play clock (round 41A), the real app in ordinary play', () => {
  it('moves the gallery with the walk tick, and a played page then captures exactly as a fresh page', async () => {
    const fresh = await openSession({ tier: 'rough', scene: 'blockout', width: W, height: H, quiet: true });
    let want;
    try {
      want = await captureSequence(fresh.call);
    } finally {
      await fresh.close();
    }
    expect(want.still).toMatch(/^[0-9a-f]{64}$/);

    const play = await openPlay('&view=gallery.look');
    try {
      // A page in play is ready before the gallery's parts are all there (only a capture page waits for them), and it
      // plays from its first frame. So first the played page is asked for the LOOK still until that is the fresh
      // page's: the parts are in, and already a played page has drawn a fresh page's still. (Round 40A's trial never
      // gets here: after any play its still carried the play's time.)
      const t0 = Date.now();
      for (;;) {
        const r = await play.call('still', 'gallery.look');
        if (r.sha256 === want.still) break;
        if (Date.now() - t0 > 240000) {
          throw new Error('in 240 s of ordinary play the page never drew the LOOK still as a fresh capture page draws it');
        }
        await play.page.waitForTimeout(1500);
      }

      // 1. Ordinary play at the LOOK eye: the gallery's time is the walk's tick, sample after sample, and it rises.
      const first = await waitForTick(play, (await play.sample()).tick + 4);
      const a = await waitForTick(play, first.tick + 4);
      const b = await waitForTick(play, a.tick + 8);
      for (const s of [a, b]) {
        const gallery = s.uniforms.filter(isGalleryTime);
        expect(gallery.length).toBeGreaterThan(0);
        for (const u of gallery) expect(u.last).toBeCloseTo(s.tick / TICK_HZ, 4);
      }
      expect(b.tick).toBeGreaterThan(a.tick);
      // Every program that moved between the two readings moved to the walk's tick: nothing runs on a second clock.
      const before = new Map(a.uniforms.map((u) => [`${u.pid}:${u.name}`, u]));
      const moved = b.uniforms.filter((u) => (before.get(`${u.pid}:${u.name}`)?.uploads ?? 0) !== u.uploads);
      expect(moved.length).toBeGreaterThan(0);
      for (const u of moved) expect(u.last).toBeCloseTo(b.tick / TICK_HZ, 4);

      // 3. The same page, now played: a still, a stepped frame and a sought frame are a fresh capture page's.
      const got = await captureSequence(play.call);
      expect(got.still).toBe(want.still);
      expect(got.stepped).toBe(want.stepped);
      expect(got.sought).toBe(want.sought);
    } finally {
      await play.close();
    }
  }, 600000);

  it('moves no other room: from the camp, the walker\'s own eye, the picture stands still while the tick runs', async () => {
    const play = await openPlay('');
    try {
      const first = await waitForTick(play, 12);
      const a = await play.call('draw');
      const mid = await waitForTick(play, first.tick + 30);
      const b = await play.call('draw');
      const end = await waitForTick(play, mid.tick + 30);
      const c = await play.call('draw');
      expect(end.tick).toBeGreaterThanOrEqual(first.tick + 60);
      expect(b.sha256).toBe(a.sha256);
      expect(c.sha256).toBe(a.sha256);
      // No program in sight of the camp is given a new time by play.
      const before = new Map(first.uniforms.map((u) => [`${u.pid}:${u.name}`, u.uploads]));
      for (const u of end.uniforms) {
        if (before.has(`${u.pid}:${u.name}`) && !isGalleryTime(u)) expect(u.uploads).toBe(before.get(`${u.pid}:${u.name}`));
      }
    } finally {
      await play.close();
    }
  }, 600000);
});
