/**
 * Job 494ws part B (Ruling 538ug): in live play the count of point lights handed to the shading programs
 * is one fixed number; when more real lights are in view the ones of least effect at the camera are left
 * out, with a margin so that no light flickers in and out at the edge of the list. The fixed film and
 * gate views keep the behaviour they had.
 *
 * Ruling 538uo: the engine asks for the cap in live play (`capToTarget`), so every live draw below passes
 * it as true. Ruling 538uv: the engine also tells the pool that this is live play (the fifth argument of
 * `apply`, `this.mode === 'live'`, src/core/engine.ts); the pool does not read the page address. With that
 * argument false, or with the cap off, the kept list is today's: the last tests hold the pool to it.
 *
 * Two parts.
 * 1. Always, in node, no page: the pool itself (the margin, the fixed count, the fixed views as they were).
 * 2. On request only: the built page is opened as a player has it (`?mode=live`) in the software headset
 *    (iwer, Quest 3 profile; it is not a real Quest 3), the Gallery is walked with all 16 torches lit, the
 *    head turns south and back, and the test counts the programs built and reads the light count:
 *      npm run build
 *      GALLERY_LIT_WALK=1 node_modules/.bin/vitest run src/world/gallery/litGalleryLightCount494ws.test.ts
 *      GALLERY_LIT_WALK_RECORD=<file>     (the run's lines kept in <file>)
 *    It is not part of a plain test run: it opens a browser and takes about six minutes in software drawing.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  CONSTANT_POINT_LIGHT_TARGET,
  ConstantPointLightPool,
  KEPT_LIGHT_SCORE_MARGIN,
} from '../../scene/lightCulling';

/** The wall torches' own flicker range (src/world/gallery/torches.ts: 1.0 + n1 * 0.14 + n2 * 0.07, n in -1..1). */
const FLICKER_LOW = 0.79;
const FLICKER_HIGH = 1.21;

/** A fixed, repeatable run of numbers in 0..1 (no clock, no Math.random). */
function series(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function eye(x: number, z: number, towardZ: number): THREE.PerspectiveCamera {
  const cam = new THREE.PerspectiveCamera(70, 16 / 9, 0.05, 400);
  cam.position.set(x, -1.9, z);
  cam.lookAt(x, -1.9, towardZ);
  cam.updateMatrixWorld(true);
  return cam;
}

function keptNames(lights: readonly THREE.PointLight[], cam: THREE.Camera): string {
  return lights
    .filter((l) => l.layers.test(cam.layers))
    .map((l) => l.name)
    .sort()
    .join(',');
}

/** One light beside the camera and a left and right pair of equal torches at equal distance ahead. */
function pairScene(scene: THREE.Scene): { lights: THREE.PointLight[]; left: THREE.PointLight; right: THREE.PointLight } {
  const near = new THREE.PointLight(0xffa050, 2.0, 10, 2);
  near.name = 'near';
  near.position.set(0.3, -2.0, -80);
  const left = new THREE.PointLight(0xffa050, 2.4, 14, 2);
  left.name = 'left';
  left.position.set(-3.4, -1.0, -86);
  const right = new THREE.PointLight(0xffa050, 2.4, 14, 2);
  right.name = 'right';
  right.position.set(3.4, -1.0, -86);
  const lights = [near, left, right];
  for (const l of lights) scene.add(l);
  scene.updateMatrixWorld(true);
  return { lights, left, right };
}

/** Draws `frames` frames with the pair flickering, and counts how often the list of kept lights changes. */
function changesOverFlicker(keepMargin: boolean, capToTarget: boolean, frames: number): { changes: number; counts: Set<number> } {
  const scene = new THREE.Scene();
  const pool = new ConstantPointLightPool(scene, 2);
  const { lights, left, right } = pairScene(scene);
  const cam = eye(0, -80, -200);
  const next = series(538);
  let last = '';
  let changes = 0;
  const counts = new Set<number>();
  for (let f = 0; f < frames; f++) {
    left.intensity = 2.4 * (FLICKER_LOW + (FLICKER_HIGH - FLICKER_LOW) * next());
    right.intensity = 2.4 * (FLICKER_LOW + (FLICKER_HIGH - FLICKER_LOW) * next());
    const stats = pool.apply(cam, null, 2, capToTarget, keepMargin);
    counts.add(stats.totalCounted);
    const now = keptNames(lights, cam);
    if (f > 0 && now !== last) changes += 1;
    last = now;
    pool.restore();
  }
  pool.dispose();
  return { changes, counts };
}

describe('494ws B: the margin keeps a light from flickering in and out at the edge of the list', () => {
  it('the margin stands above the widest ratio two equal flickering torches can reach', () => {
    expect(KEPT_LIGHT_SCORE_MARGIN).toBeGreaterThan(FLICKER_HIGH / FLICKER_LOW);
  });

  it('live play: with two equal torches flickering at equal distance, the kept list never changes after the first frame', () => {
    const run = changesOverFlicker(true, true, 400);
    expect(run.changes).toBe(0);
    expect([...run.counts]).toEqual([2]);
  });

  it('the same flicker with no memory of the last frame does trade the two lights (the test above is not empty)', () => {
    // A draw of the fixed views keeps no memory, though the cap is asked for (as for a room-capture face).
    const run = changesOverFlicker(false, true, 400);
    expect(run.changes).toBeGreaterThan(20);
    expect([...run.counts]).toEqual([2]);
  });

  it('live play: a light that comes to count clearly more than a kept one does take its place', () => {
    const scene = new THREE.Scene();
    const pool = new ConstantPointLightPool(scene, 1);
    const a = new THREE.PointLight(0xffa050, 2.4, 0, 2);
    a.name = 'a';
    a.position.set(0, -1.9, -80);
    const b = new THREE.PointLight(0xffa050, 2.4, 0, 2);
    b.name = 'b';
    b.position.set(0, -1.9, -100);
    scene.add(a, b);
    scene.updateMatrixWorld(true);
    const cam = new THREE.PerspectiveCamera(70, 16 / 9, 0.05, 400);
    const seen: string[] = [];
    // walk from beside a to beside b, looking along the hall
    for (let z = -81; z >= -99; z -= 0.25) {
      cam.position.set(0, -1.9, z);
      cam.lookAt(0, -1.9, -200);
      cam.updateMatrixWorld(true);
      pool.apply(cam, null, 1, true, true);
      seen.push(keptNames([a, b], cam));
      pool.restore();
    }
    expect(seen[0]).toBe('a');
    expect(seen[seen.length - 1]).toBe('b');
    // one change of hands on the way, and it comes after the midpoint (z = -90): the kept light holds on by the margin
    const firstB = seen.indexOf('b');
    expect(seen.slice(firstB).every((n) => n === 'b')).toBe(true);
    expect(-81 - 0.25 * firstB).toBeLessThan(-90);
    pool.dispose();
  });
});

describe('494ws B: one fixed count in live play, and the fixed views as they were', () => {
  function litGallery(scene: THREE.Scene): THREE.PointLight[] {
    const lights: THREE.PointLight[] = [];
    for (const x of [-3.4, 3.4]) {
      for (let p = 2; p <= 9; p++) {
        const l = new THREE.PointLight(0xffa050, 2.4, 14, 2);
        l.name = `torch_${x < 0 ? 'left' : 'right'}_${p}`;
        l.position.set(x, -1.0, -77.35 - 3.5 * (p - 2));
        lights.push(l);
      }
    }
    for (const z of [-78, -86, -94, -101]) {
      const fill = new THREE.PointLight(0xffb070, 0.6, 9, 2);
      fill.name = `fill_${-z}`;
      fill.position.set(0, -2.6, z);
      lights.push(fill);
    }
    const carried = new THREE.PointLight(0xffa050, 2.0, 10, 2);
    carried.name = 'carried';
    lights.push(carried);
    for (const l of lights) scene.add(l);
    return lights;
  }

  it('live play: walking the lit hall, turning south and back, the count stays at the target and the torches flicker without a light changing place more than the walk asks', () => {
    const scene = new THREE.Scene();
    const pool = new ConstantPointLightPool(scene, CONSTANT_POINT_LIGHT_TARGET);
    const lights = litGallery(scene);
    const carried = lights[lights.length - 1]!;
    const torches = lights.slice(0, 16);
    const next = series(494);
    const cam = new THREE.PerspectiveCamera(70, 16 / 9, 0.05, 400);
    const counts = new Set<number>();
    let last = '';
    let changes = 0;
    let frames = 0;
    const draw = (z: number, yaw: number): void => {
      for (const t of torches) t.intensity = 2.4 * (FLICKER_LOW + (FLICKER_HIGH - FLICKER_LOW) * next());
      carried.position.set(0.3, -2.0, z);
      scene.updateMatrixWorld(true);
      cam.position.set(0, -1.9, z);
      cam.rotation.set(0, yaw, 0);
      cam.updateMatrixWorld(true);
      const stats = pool.apply(cam, null, CONSTANT_POINT_LIGHT_TARGET, true, true);
      counts.add(stats.totalCounted);
      let n = 0;
      scene.traverseVisible((o) => {
        if ((o as THREE.PointLight).isPointLight === true && o.layers.test(cam.layers)) n += 1;
      });
      counts.add(n);
      const now = keptNames(lights, cam);
      if (frames > 0 && now !== last) changes += 1;
      last = now;
      frames += 1;
      pool.restore();
    };
    // north along the hall (yaw 0 looks toward -z), then a full turn to the south and back, then on to the far end
    for (let z = -72; z >= -88; z -= 0.05) draw(z, 0);
    const walkOnlyChanges = changes;
    for (let k = 0; k <= 120; k++) draw(-88, (Math.PI * k) / 120);
    for (let k = 120; k >= 0; k--) draw(-88, (Math.PI * k) / 120);
    for (let z = -88; z >= -103; z -= 0.05) draw(z, 0);
    expect([...counts]).toEqual([CONSTANT_POINT_LIGHT_TARGET]);
    // 21 real lights against 14: the list must change as the walk goes on, but far less often than once a frame
    expect(frames).toBeGreaterThan(800);
    expect(changes).toBeGreaterThan(0);
    expect(changes).toBeLessThan(60);
    expect(walkOnlyChanges).toBeLessThan(20);
    // after a draw every real light has its own mask back
    for (const l of lights) expect(l.layers.mask).toBe(1);
    pool.dispose();
  });

  it('fixed film and gate views: a real light in view is never dropped, as before the ruling', () => {
    const scene = new THREE.Scene();
    const pool = new ConstantPointLightPool(scene, CONSTANT_POINT_LIGHT_TARGET);
    const lights = litGallery(scene);
    lights[lights.length - 1]!.position.set(0.3, -2.0, -72);
    scene.updateMatrixWorld(true);
    const cam = eye(0, -72, -200);
    const first = pool.apply(cam, null, CONSTANT_POINT_LIGHT_TARGET, false);
    const keptFirst = keptNames(lights, cam);
    pool.restore();
    const second = pool.apply(cam, null, CONSTANT_POINT_LIGHT_TARGET, false);
    const keptSecond = keptNames(lights, cam);
    pool.restore();
    expect(first.activeReal).toBeGreaterThan(CONSTANT_POINT_LIGHT_TARGET);
    expect(first.activePads).toBe(0);
    expect(second).toEqual(first);
    expect(keptSecond).toBe(keptFirst);
    pool.dispose();
  });

  it('538uo: with the cap off a pool used for live play keeps exactly the lights a fixed-view pool keeps, whatever it kept before', () => {
    const sceneLive = new THREE.Scene();
    const sceneFixed = new THREE.Scene();
    const live = new ConstantPointLightPool(sceneLive, CONSTANT_POINT_LIGHT_TARGET);
    const fixed = new ConstantPointLightPool(sceneFixed, CONSTANT_POINT_LIGHT_TARGET);
    const lightsLive = litGallery(sceneLive);
    const lightsFixed = litGallery(sceneFixed);
    const camLive = new THREE.PerspectiveCamera(70, 16 / 9, 0.05, 400);
    const camFixed = new THREE.PerspectiveCamera(70, 16 / 9, 0.05, 400);
    const next = series(121);
    let draws = 0;
    let above = 0;
    for (let z = -72; z >= -103; z -= 0.5) {
      for (const yaw of [0, Math.PI / 2, Math.PI]) {
        const flick = lightsLive.map(() => FLICKER_LOW + (FLICKER_HIGH - FLICKER_LOW) * next());
        for (const [lights, cam, scene] of [[lightsLive, camLive, sceneLive], [lightsFixed, camFixed, sceneFixed]] as const) {
          lights.slice(0, 16).forEach((t, i) => { t.intensity = 2.4 * flick[i]!; });
          lights[lights.length - 1]!.position.set(0.3, -2.0, z);
          scene.updateMatrixWorld(true);
          cam.position.set(0, -1.9, z);
          cam.rotation.set(0, yaw, 0);
          cam.updateMatrixWorld(true);
        }
        // the live pool first draws capped (as live play does), so it has a memory of kept lights to forget
        live.apply(camLive, null, CONSTANT_POINT_LIGHT_TARGET, true, true);
        live.restore();
        // cap off, and the margin still asked for (the engine cannot do this in live play; a caller could)
        const a = live.apply(camLive, null, CONSTANT_POINT_LIGHT_TARGET, false, true);
        const keptLive = keptNames(lightsLive, camLive);
        live.restore();
        const b = fixed.apply(camFixed, null, CONSTANT_POINT_LIGHT_TARGET, false);
        const keptFixed = keptNames(lightsFixed, camFixed);
        fixed.restore();
        expect(a).toEqual(b);
        expect(keptLive).toBe(keptFixed);
        if (a.activeReal > CONSTANT_POINT_LIGHT_TARGET) above += 1;
        draws += 1;
      }
    }
    expect(draws).toBe(63 * 3);
    // not an empty comparison: in many of these draws more than the target are in view and all are kept
    expect(above).toBeGreaterThan(20);
    live.dispose();
    fixed.dispose();
  });

  it('538uv: with the fifth argument false a capped draw gives today\'s list: the list of a pool that has never drawn before', () => {
    const scene = new THREE.Scene();
    const used = new ConstantPointLightPool(scene, 2);
    const { lights, left, right } = pairScene(scene);
    const cam = eye(0, -80, -200);
    const next = series(538);
    let traded = 0;
    let last = '';
    for (let f = 0; f < 200; f++) {
      left.intensity = 2.4 * (FLICKER_LOW + (FLICKER_HIGH - FLICKER_LOW) * next());
      right.intensity = 2.4 * (FLICKER_LOW + (FLICKER_HIGH - FLICKER_LOW) * next());
      // the same pool has just drawn this camera with the margin (live play), and so has a kept list to forget
      used.apply(cam, null, 2, true, true);
      used.restore();
      const statsFalse = used.apply(cam, null, 2, true, false);
      const keptFalse = keptNames(lights, cam);
      used.restore();
      const statsLeftOut = used.apply(cam, null, 2, true);
      const keptLeftOut = keptNames(lights, cam);
      used.restore();
      const fresh = new ConstantPointLightPool(scene, 2);
      const statsFresh = fresh.apply(cam, null, 2, true);
      const keptFresh = keptNames(lights, cam);
      fresh.restore();
      fresh.dispose();
      expect(keptFalse).toBe(keptFresh);
      expect(keptLeftOut).toBe(keptFresh);
      expect(statsFalse).toEqual(statsFresh);
      expect(statsLeftOut).toEqual(statsFresh);
      if (f > 0 && keptFalse !== last) traded += 1;
      last = keptFalse;
    }
    // not an empty comparison: today's list does trade the two torches as they flicker
    expect(traded).toBeGreaterThan(10);
    used.dispose();
  });

  it('538uv: a draw with the fifth argument false leaves no memory behind for a later draw to lean on', () => {
    const scene = new THREE.Scene();
    const pool = new ConstantPointLightPool(scene, 1);
    const a = new THREE.PointLight(0xffa050, 2.4, 0, 2);
    a.name = 'a';
    a.position.set(-1, -1.9, -90);
    const b = new THREE.PointLight(0xffa050, 2.4, 0, 2);
    b.name = 'b';
    b.position.set(1, -1.9, -90);
    scene.add(a, b);
    scene.updateMatrixWorld(true);
    const cam = eye(0, -80, -200);
    // a is the stronger: a fixed-view draw keeps it
    a.intensity = 2.6;
    pool.apply(cam, null, 1, true, false);
    expect(keptNames([a, b], cam)).toBe('a');
    pool.restore();
    // b comes to be a little stronger, well inside the margin: a first live draw must take b, for nothing was remembered
    a.intensity = 2.4;
    b.intensity = 2.6;
    pool.apply(cam, null, 1, true, true);
    expect(keptNames([a, b], cam)).toBe('b');
    pool.restore();
    // and now a little weaker again: the live draw holds on to b by the margin, the fixed-view draw does not
    b.intensity = 2.3;
    pool.apply(cam, null, 1, true, true);
    expect(keptNames([a, b], cam)).toBe('b');
    pool.restore();
    pool.apply(cam, null, 1, true, false);
    expect(keptNames([a, b], cam)).toBe('a');
    pool.restore();
    pool.dispose();
  });

  it('538uv: the engine hands the pool its mode as the fifth argument, and the pool does not read the page address', () => {
    const engine = readFileSync(new URL('../../core/engine.ts', import.meta.url), 'utf8');
    const calls = engine.split('\n').filter((line) => line.includes('this.pointLightPool.apply('));
    expect(calls.length).toBe(1);
    expect(calls[0]!.trim()).toBe(
      "this.pointLightPool.apply(camera, drawnBounds, target, capToTarget || this.mode === 'live', this.mode === 'live');",
    );
    const pool = readFileSync(new URL('../../scene/lightCulling.ts', import.meta.url), 'utf8');
    expect(pool).not.toMatch(/\blocation\b|URLSearchParams|\bwindow\b|\bdocument\b/);
  });
});

/**
 * Part 2, on request. What the page is asked to count, as text (it runs in the page, not here):
 * every program linked, the point-light count written into each fragment shader built
 * (three.js writes the count into `uniform PointLight pointLights[ n ]`), and, at each drawing of a scene,
 * the point lights that are visible and on the camera's layers (the lights three.js hands to the programs).
 */
const PAGE_COUNTERS = `window.__scenes494 = []; window.__THREE_DEVTOOLS__ = new EventTarget();
window.__THREE_DEVTOOLS__.addEventListener('observe', (e) => { if (e.detail && e.detail.isScene) window.__scenes494.push(e.detail); });
(() => { const C = (window.__count494 = { link: 0, built: [], lights: [] }); const G = window.WebGL2RenderingContext && window.WebGL2RenderingContext.prototype; if (!G) return;
const link = G.linkProgram; G.linkProgram = function (...a) { C.link += 1; return link.apply(this, a); };
const source = G.shaderSource; G.shaderSource = function (shader, text) { try { if (this.getShaderParameter(shader, this.SHADER_TYPE) === this.FRAGMENT_SHADER) { const n = /uniform PointLight pointLights\\[\\s*(\\d+)\\s*\\]/.exec(text); const name = /#define SHADER_NAME ([^\\n]+)/.exec(text); C.built.push({ name: name ? name[1].trim() : '(no name)', pointLights: n ? Number(n[1]) : null }); } } catch (x) {} return source.call(this, shader, text); }; })();`;

/** Counts the lights at every drawing of every scene from here on; answers how many scenes it listens to. */
const PAGE_LISTEN = `(() => { const C = window.__count494; let n = 0;
for (const scene of window.__scenes494) { const before = scene.onBeforeRender; n += 1;
  scene.onBeforeRender = function (renderer, s, camera) { const out = before ? before.apply(this, arguments) : undefined;
    try { let c = 0; s.traverseVisible((o) => { if (o.isPointLight === true && o.layers.test(camera.layers)) c += 1; }); if (C.lights.length < 20000) C.lights.push(c); } catch (x) {}
    return out; }; }
return n; })()`;

/** One frame: the walker put at [x, z] facing north, the head turned to `look` (0 north, pi south), one tick, one drawing. */
const PAGE_FRAME = `(async (x, z, look) => { const D = window.__DTE__, d = window.__EMU__, C = window.__count494;
D.sessionPlace(x, z, 0);
const h = look - D.sessionReport().rig.yaw;
d.position.set(0, 1.6, 0); d.quaternion.set(0, Math.sin(h / 2), 0, Math.cos(h / 2));
const from = C.lights.length;
await D.sessionStep(1, 1);
const s = D.state();
return { link: C.link, built: C.built.length, lights: [...new Set(C.lights.slice(from))].sort((a, b) => a - b), state: s.stateId, lit: s.mechanisms.galleryTorchesLit.filter(Boolean).length }; })`;

const PAGE_TOTALS = `(() => { const C = window.__count494; return { link: C.link, built: C.built.map((q) => ({ name: q.name, pointLights: q.pointLights })) }; })()`;

/** After the torches light, the room's own light is taken again over the next drawn frames (Ruling 538hy: within 12). */
const LIT_SETTLE_FRAMES = 12;

const askedWalk = (process.env.GALLERY_LIT_WALK ?? '').trim();
if (askedWalk !== '' && askedWalk !== '0') {
  describe('494ws B: the built page in the software headset, the lit Gallery walked (asked for by GALLERY_LIT_WALK)', () => {
    it('all 16 torches lit, north along the hall, the head turned south and back: one light count, and no program built once the lighting has settled', async () => {
      const lines: string[] = [];
      const say = (text: string): void => { lines.push(`LITWALK ${text}`); console.log(`LITWALK ${text}`); };
      // a path, not a literal: the kit's emulator is plain JavaScript outside src/ and is not typed here
      const kit: string = new URL('../../../tools/lib/emulator.mjs', import.meta.url).href;
      const lib: any = await import(/* @vite-ignore */ kit);
      const pageErrors: string[] = [];
      const e: any = await lib.openEmulator({
        tier: 'rough',
        onPage: (page: any) => {
          page.on('pageerror', (x: unknown) => pageErrors.push(String(x).slice(0, 200)));
          page.addInitScript({ content: PAGE_COUNTERS });
        },
      });
      const page: any = e.page;
      const call = (name: string, ...args: unknown[]): Promise<any> =>
        page.evaluate(`window.__DTE__[${JSON.stringify(name)}](...${JSON.stringify(args)})`);
      type Row = { label: string; z: number; look: number; link: number; built: number; lights: number[]; state: string; lit: number };
      const rows: Row[] = [];
      const frame = async (label: string, z: number, look: number): Promise<Row> => {
        const r = await page.evaluate(`(${PAGE_FRAME})(0, ${z}, ${look})`);
        const row: Row = { label, z, look, ...r };
        rows.push(row);
        return row;
      };
      /** North from z -72 to -90, the head round to the south, south to -78, the head back, north to -92 (short of the scorpion's ground). */
      const path = async (label: string, step: number): Promise<void> => {
        for (let z = -72; z >= -90 - 1e-9; z -= step) await frame(label, z, 0);
        for (let k = 1; k <= 6; k++) await frame(label, -90, (Math.PI * k) / 6);
        for (let z = -90 + step; z <= -78 + 1e-9; z += step) await frame(label, z, Math.PI);
        for (let k = 5; k >= 0; k--) await frame(label, -78, (Math.PI * k) / 6);
        for (let z = -78 - step; z >= -92 - 1e-9; z -= step) await frame(label, z, 0);
      };
      const of = (label: string): Row[] => rows.filter((r) => r.label === label);
      const counts = (list: Row[]): number[] => [...new Set(list.flatMap((r) => r.lights))].sort((a, b) => a - b);
      try {
        // every section on the way is loaded, then the kit's scripted performer plays up to the Gallery's door
        for (let i = 0; i < 80; i++) {
          for (const z of [40, 20, -20, -40, -52, -70, -100, -108]) await call('ensureDeferredForZ', z);
          await call('waitForDeferredLoads');
          const status: Array<{ ready: boolean }> = await call('deferredLoadStatus');
          if (status.every((g) => g.ready === true)) break;
          await page.waitForTimeout(250);
        }
        let s = await call('state');
        for (let guard = 0; !s.visitedStates.includes('gallery_entry') && guard < 4000; guard++) {
          await call('step', s.visitedStates.includes('bridge_far_ledge') ? 10 : 300);
          s = await call('state');
        }
        expect(s.visitedStates).toContain('gallery_entry');
        say(`start: tick ${s.tick}, state ${s.stateId}, area ${s.areaId}, walker z ${s.walker.z.toFixed(2)}, torches lit ${s.mechanisms.galleryTorchesLit.filter(Boolean).length} of 16`);
        await page.waitForSelector('#xr-enter', { timeout: 20000 });
        await page.click('#xr-enter');
        await page.waitForFunction('(() => { const r = window.__DTE__.sessionReport(); return r.presenting && r.frames > 2; })()', null, { timeout: 60000 });
        await e.set({ head: { p: [0, 1.6, 0], q: [0, 0, 0, 1] }, left: { p: [-0.2, 1.1, -0.3], squeeze: 0 }, right: { p: [0.2, 1.1, -0.3], squeeze: 0 } });
        await e.step(1);
        const scenes: number = await page.evaluate(PAGE_LISTEN);
        expect(scenes).toBeGreaterThan(0);
        const atOpen = await page.evaluate(PAGE_TOTALS);

        // 1. the same path with no torch lit: whatever is first seen on it is built here, before the lighting
        await path('unlit', 2);
        for (let quiet = 0, n = 0, last = rows[rows.length - 1]!.link; quiet < 4 && n < 40; n++) {
          const r = await frame('unlit', -72, 0);
          quiet = r.link === last ? quiet + 1 : 0;
          last = r.link;
        }
        const unlit = of('unlit');
        say(`unlit: ${unlit.length} frames, programs linked ${unlit[unlit.length - 1]!.link - atOpen.link}, point lights counted ${counts(unlit).join(',')}`);

        // 2. all 16 torches light (the test sets the mechanism; a hand lights them one at a time)
        const ok: boolean = await e.mech({ galleryTorchesLit: new Array(16).fill(true) });
        const first = await frame('first lit frame', -72, 0);
        expect(ok).toBe(true);
        expect(first.lit).toBe(16);
        for (let i = 0; i < LIT_SETTLE_FRAMES; i++) await frame('lit settle', -72, 0);
        const settled = rows[rows.length - 1]!;
        say(`lighting: programs linked in the first lit frame ${first.link - unlit[unlit.length - 1]!.link}, in the ${LIT_SETTLE_FRAMES} frames after it ${settled.link - first.link}, point lights counted ${counts([...of('first lit frame'), ...of('lit settle')]).join(',')}`);

        // 3. the lit walk
        await path('lit', 0.5);
        const lit = of('lit');
        const end = await page.evaluate(PAGE_TOTALS);
        const builtInSession: Array<{ name: string; pointLights: number | null }> = end.built.slice(atOpen.built.length);
        const shaderCounts = [...new Set(builtInSession.map((q) => q.pointLights).filter((n): n is number => n !== null))].sort((a, b) => a - b);
        const afterSettle = end.link - settled.link;
        const walkLinks = lit.filter((r, i) => r.link !== (i === 0 ? settled.link : lit[i - 1]!.link)).map((r) => `z ${r.z} look ${r.look.toFixed(2)}`);
        say(`lit walk: ${lit.length} frames, programs linked after the lighting settled ${afterSettle}${walkLinks.length > 0 ? ` (at ${walkLinks.join('; ')})` : ''}, point lights counted ${counts(lit).join(',')}, states ${[...new Set(lit.map((r) => r.state))].join(',')}`);
        say(`fragment shaders built in the session ${builtInSession.length}, their point-light counts [${shaderCounts.join(',')}]${builtInSession.length > 0 ? `: ${builtInSession.map((q) => `${q.name} ${q.pointLights ?? '-'}`).join('; ').slice(0, 900)}` : ''}`);
        say(`page errors ${pageErrors.length}${pageErrors.length > 0 ? `: ${pageErrors.join(' | ')}` : ''}`);

        expect(pageErrors).toEqual([]);
        expect(lit.length).toBeGreaterThanOrEqual(100);
        // the count handed to the programs is the one fixed number, unlit and lit, at every drawing
        expect(counts(rows)).toEqual([CONSTANT_POINT_LIGHT_TARGET]);
        // and it is the only count written into any shader built in the session
        for (const n of shaderCounts) expect(n).toBe(CONSTANT_POINT_LIGHT_TARGET);
        // no program is built on the walk, the turn south or the turn back
        expect(afterSettle).toBe(0);
      } finally {
        if (process.env.GALLERY_LIT_WALK_RECORD) writeFileSync(process.env.GALLERY_LIT_WALK_RECORD, `${lines.join('\n')}\n`);
        await e.close();
      }
    }, 30 * 60_000);
  });
}
