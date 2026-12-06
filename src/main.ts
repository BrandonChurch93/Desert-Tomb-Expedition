// Desert Tomb Expedition: the page. Vite + TypeScript, static, no page framework.
// Modes by address: ?mode=live (default), autopilot, capture, probe.
// Scenes: ?scene=blockout (default, Phase 2 grey stand-in walk) or ?scene=heavy-test (Phase 0 heavy test scene).
// Reading test views (blockout): ?view=msg-bright, ?view=msg-dark.
import { loadConfigInPage } from './core/config';
import { Engine, type SceneKind } from './core/engine';
import { realNowMs } from './core/realtime';
import { frameInterface } from './capture/interface';
import { PRESETS, TIERS, repair } from './capture/presets';
import { DIAGNOSTICS } from './testscene/scene';
import { HEAVY_TAKE } from './testscene/take';
import type { Input } from './walk/state';
import { readSessionSample } from './walk/session-read';
import { createDragClickGuard } from './ui/drag-click-guard';

const MODES = ['live', 'autopilot', 'capture', 'probe'] as const;
const SCENES = ['blockout', 'heavy-test'] as const;
const note = document.getElementById('note') as HTMLElement;
const say = (text: string) => { if (note) { note.textContent = text; note.style.display = text ? 'block' : 'none'; } };

async function attachWebXRButton(engine: Engine): Promise<void> {
  const nav = navigator as Navigator & {
    xr?: {
      isSessionSupported?: (mode: string) => Promise<boolean>;
      requestSession?: (mode: string, init?: Record<string, unknown>) => Promise<any>;
    };
  };
  if (!nav.xr || typeof nav.xr.isSessionSupported !== 'function' || typeof nav.xr.requestSession !== 'function') return;
  let supported = false;
  try { supported = await nav.xr.isSessionSupported('immersive-vr'); } catch { return; }
  if (!supported) return;

  const btn = document.createElement('button');
  btn.id = 'xr-enter';
  btn.textContent = 'Enter VR';
  Object.assign(btn.style, {
    position: 'fixed',
    right: '14px',
    bottom: '14px',
    zIndex: '20',
    padding: '8px 14px',
    background: 'rgba(20, 16, 12, 0.82)',
    color: '#F6EFE0',
    border: '1px solid rgba(246, 239, 224, 0.35)',
    font: '14px Georgia, "Times New Roman", serif',
    cursor: 'pointer',
  });
  let activeSession: any = null;
  btn.addEventListener('click', async () => {
    if (activeSession) {
      await activeSession.end();
      return;
    }
    try {
      const session = await nav.xr!.requestSession!('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'] });
      activeSession = session;
      engine.renderer.xr.enabled = true;
      await engine.renderer.xr.setSession(session);
      btn.textContent = 'Exit VR';
      session.addEventListener('end', () => {
        activeSession = null;
        engine.renderer.xr.enabled = false;
        engine.renderer.setAnimationLoop(null);
        engine.endSession();
        btn.textContent = 'Enter VR';
      });
      // In a session the ticks follow the session's own frames, in whole ticks, and the world is drawn there, both eyes.
      // What the session tracks becomes the inputs of the tick (src/walk/session-input.ts). `time` is the session frame's own.
      engine.beginSession();
      engine.renderer.setAnimationLoop((time: number, frame?: unknown) => {
        const sample = readSessionSample(frame, engine.renderer.xr.getReferenceSpace(), session);
        if (!sample) return;
        engine.stepSession(sample, time);
        engine.drawSession(sample);
      });
    } catch (err) {
      console.info('[xr] unable to start immersive-vr session:', err);
    }
  });
  document.body.appendChild(btn);
}

async function start() {
  const q = new URLSearchParams(location.search);
  const config = loadConfigInPage();
  const mode = repair('mode', q.get('mode'), MODES, 'live');
  const sceneKind = repair('scene', q.get('scene'), SCENES, 'blockout') as SceneKind;
  const preset = repair('preset', q.get('preset'), PRESETS, PRESETS[0]);
  const tier = repair('tier', q.get('tier'), TIERS, 'rough') as any;
  let seed = config.seed;
  if (q.get('seed') !== null) {
    const n = Number(q.get('seed'));
    if (Number.isInteger(n) && n >= 0 && n <= 0xffffffff) seed = n;
    else console.info(`[address] seed "${q.get('seed')}" is not a whole number from 0 to 4294967295; using ${seed}`);
  }
  const stats = q.get('stats') !== null && q.get('stats') !== '0';
  const engine = new Engine(config, { seed, preset, mode, tier, scene: sceneKind });
  await engine.init(document.getElementById('stage') as HTMLElement);

  const view = q.get('view');
  if (view) {
    if (sceneKind === 'blockout' && (view === 'msg-bright' || view === 'msg-dark')) {
      const r = engine.setReadingTestView(view);
      console.info(`[address] reading test view ${r.view} at ${r.distanceM} m: "${r.messageText}"`);
    } else if (sceneKind === 'heavy-test') {
      const r = engine.place.setDiagnostic(repair('view', view, DIAGNOSTICS, 'standins'));
      console.info('[address] ' + r.message);
    } else {
      const r = engine.setDiagnostic(view);
      console.info('[address] ' + r.message);
    }
  }
  // cull=off draws every room, as before the room culler (for before/after counts)
  if (q.get('cull') === 'off') engine.roomCullingEnabled = false;
  // Test-only live entry: initializes real engine/walkSim state beside the open sarcophagus in Area 8
  // so ordinary desktop live mouse/WASD controls can be verified without mutating a snapshot.
  if (mode === 'live' && sceneKind === 'blockout' && q.get('liveStart') === 'burial_open') {
    engine.initLiveBurialOpenForTest();
  }
  const api = frameInterface(engine);

  if (mode === 'capture' || mode === 'probe') {
    engine.clock.takeOver();
    if (engine.blockout?.galleryUnit?.bay1Ready) {
      await engine.blockout.galleryUnit.bay1Ready;
      await engine.blockout.galleryUnit.preloadAllLightLayers();
    }
    // stills wait for the Blender-made parts of the blade bridge and the key room (or for their fallback)
    if (engine.blockout?.bridgeUnit?.blenderReady) await engine.blockout.bridgeUnit.blenderReady;
    if (engine.blockout?.keyroomUnit?.blenderReady) await engine.blockout.keyroomUnit.blenderReady;
    if (engine.blockout?.burialUnit?.chamberReady) {
      await engine.blockout.burialUnit.chamberReady;
    }
    if (engine.blockout?.escapeUnit?.escapeReady) {
      await engine.blockout.escapeUnit.escapeReady;
    }
    if (engine.blockout?.burialUnit?.mummyReady) {
      await engine.blockout.burialUnit.mummyReady;
    }
    if (engine.blockout?.scorpionRig?.heroReady) {
      await engine.blockout.scorpionRig.heroReady;
    }
    if (engine.blockout?.handsPair?.handsReady) {
      await engine.blockout.handsPair.handsReady;
    }
    if (engine.blockout?.heroToolsReady) {
      await engine.blockout.heroToolsReady;
    }
    if (engine.blockout?.burialUnit?.maskReady) {
      await engine.blockout.burialUnit.maskReady;
    }
    if (engine.blockout?.worldPropsReady) {
      await engine.blockout.worldPropsReady;
    }
    // Hall of Pillars + Treasury: wait for the Blender-built assets (or their clean fallback) before a still is drawn.
    await engine.blockout?.pillarsUnit?.blenderReady;
    await engine.blockout?.treasuryUnit?.blenderReady;
    if (engine.blockout?.exteriorHorizonReady) {
      await engine.blockout.exteriorHorizonReady;
    }
    if (engine.blockout?.campUnit?.assetsReady) await engine.blockout.campUnit.assetsReady;
    if (engine.blockout?.frontUnit?.assetsReady) await engine.blockout.frontUnit.assetsReady;
    if (engine.blockout?.rampUnit?.bakedReady) await engine.blockout.rampUnit.bakedReady;
    if (engine.blockout?.mechanismsReady) await engine.blockout.mechanismsReady;
    if (engine.blockout?.corridorsReady) await engine.blockout.corridorsReady;
    if (mode === 'probe') console.info('[probe] thin in Phase 0: no probe is drawn yet; info(), still() and frame() work as in capture');
    return api;
  }

  // live and autopilot: view fills the window and resizes with it; fixed 16:9 is for capture/probe alone.
  const stage = document.getElementById('stage') as HTMLElement;
  const syncWindowSize = () => {
    if (engine.clock.stepped) return;
    if (stage.clientWidth >= 16 && stage.clientHeight >= 16 &&
        (stage.clientWidth !== engine.format.width || stage.clientHeight !== engine.format.height)) {
      engine.setFormat(stage.clientWidth, stage.clientHeight);
    }
  };
  addEventListener('resize', syncWindowSize);

  if (sceneKind === 'heavy-test') {
    // Phase 0 heavy test scene live & autopilot path (preserved unchanged)
    const held = new Set<string>();
    let pending: Input | null = null;
    const controls = () => {
      const f = (held.has('KeyW') || held.has('ArrowUp') ? 1 : 0) - (held.has('KeyS') || held.has('ArrowDown') ? 1 : 0);
      const r = (held.has('KeyD') ? 1 : 0) - (held.has('KeyA') ? 1 : 0);
      const t = (held.has('ArrowRight') || held.has('KeyE') ? 1 : 0) - (held.has('ArrowLeft') || held.has('KeyQ') ? 1 : 0);
      pending = { tick: 0, move: [f, r], run: held.has('ShiftLeft') || held.has('ShiftRight'), turn: t, ...(pending && pending.light ? { light: pending.light } : {}) };
    };
    if (mode === 'live') {
      engine.sim.addInputs([{ tick: 0, light: [0] }]);
      let noteUp = !stats;
      if (noteUp) say('Heavy test scene of Phase 0. It is not the world.\nF lights the next fire. W and S walk, A and D step sideways.\nQ and E turn, Shift runs.');
      addEventListener('keydown', (e) => {
        if (noteUp) { noteUp = false; say(''); }
        held.add(e.code); controls();
        if (e.code === 'KeyF') { const next = engine.sim.state.fires.findIndex((v) => v < 0); if (next >= 0) pending = { ...(pending ?? { tick: 0 }), light: [next] }; }
      });
      addEventListener('keyup', (e) => { held.delete(e.code); controls(); });
    } else {
      engine.sim.addInputs(engine.makeNamedTake(HEAVY_TAKE).inputs);
    }
    let drawn = 0, shownAt = 0;
    const loop = () => {
      requestAnimationFrame(loop);
      const now = realNowMs();
      const ticks = engine.clock.followRealTime(now);
      if (engine.clock.stepped) return;
      if (pending) { engine.sim.addInputs([{ ...pending, tick: engine.sim.state.tick }]); pending = null; }
      if (ticks > 0) { engine.sim.step(ticks); engine.clock.advance(ticks); }
      engine.drawLive(false);
      drawn++;
      if (stats && now - shownAt > 1000) {
        const s = engine.place.stats;
        say(`${mode} | tier ${engine.tier} | ${engine.format.width}x${engine.format.height} | tick ${engine.sim.state.tick} | ${(drawn * 1000 / (now - shownAt)).toFixed(1)} frames a second | ${s.triangles} triangles, ${s.meshes} meshes, ${s.textureMb} MB textures | heavy test scene: every part is a stand-in`);
        shownAt = now; drawn = 0;
      }
    };
    requestAnimationFrame(loop);
    return api;
  }

  // Full 10-area expedition world: live WASD + pointer-lock mouse look + E/click pick-up + Q drop + WebXR entry
  const held = new Set<string>();
  let yawDelta = 0;
  let pitchDelta = 0;
  const dragGuard = createDragClickGuard();

  if (mode === 'live') {
    void attachWebXRButton(engine);
    let noteUp = !stats;
    if (noteUp) {
      say('Desert Tomb Expedition · WASD / Arrows to walk · Mouse drag to look\nShift runs · E or click picks up / uses · Q drops held tool');
    }
    const canvas = engine.renderer.domElement;
    canvas.addEventListener('click', () => {
      if (noteUp) { noteUp = false; say(''); }
      if (dragGuard.consumeClickSuppression()) return;
      if (document.pointerLockElement === canvas) {
        engine.interactBlockout();
      } else {
        engine.interactBlockout();
        if (typeof canvas.requestPointerLock === 'function') {
          try { canvas.requestPointerLock(); } catch { /* pointer lock optional */ }
        }
      }
    });
    canvas.addEventListener('mousedown', () => { dragGuard.onMouseDown(); });
    addEventListener('mouseup', () => { dragGuard.onMouseUp(); });
    addEventListener('mousemove', (e) => {
      const locked = document.pointerLockElement === canvas;
      dragGuard.onMouseMove(e.movementX, e.movementY, locked);
      if (locked || dragGuard.isDragging()) {
        yawDelta -= e.movementX * 0.0025;
        pitchDelta -= e.movementY * 0.0025;
      }
    });
    addEventListener('keydown', (e) => {
      if (noteUp) { noteUp = false; say(''); }
      held.add(e.code);
      if (e.code === 'KeyE' && !e.repeat) engine.interactBlockout();
      if (e.code === 'KeyQ' && !e.repeat) engine.dropHeldBlockout();
    });
    addEventListener('keyup', (e) => { held.delete(e.code); });
  }

  let drawn = 0, shownAt = 0;
  const loop = () => {
    requestAnimationFrame(loop);
    if (engine.renderer.xr.isPresenting) return;
    const now = realNowMs();
    const ticks = engine.clock.followRealTime(now);
    if (engine.clock.stepped) return;

    if (mode === 'live') {
      const f = (held.has('KeyW') || held.has('ArrowUp') ? 1 : 0) - (held.has('KeyS') || held.has('ArrowDown') ? 1 : 0);
      const r = (held.has('KeyD') ? 1 : 0) - (held.has('KeyA') ? 1 : 0);
      const t = (held.has('ArrowRight') ? 1 : 0) - (held.has('ArrowLeft') ? 1 : 0);
      const run = held.has('ShiftLeft') || held.has('ShiftRight');
      if (ticks > 0 || yawDelta !== 0 || pitchDelta !== 0) {
        engine.stepBlockoutLive({ forward: f, right: r, turn: t, run, yawDelta, pitchDelta }, ticks);
        yawDelta = 0;
        pitchDelta = 0;
      }
    } else if (ticks > 0) {
      engine.stepBlockoutAutopilot(ticks);
    }

    engine.drawLive(false);
    drawn++;
    if (stats && now - shownAt > 1000) {
      const s = engine.blockout?.stats ?? { triangles: 0, meshes: 0 };
      const ws = engine.walkSim?.state;
      say(`${mode} | blockout | tier ${engine.tier} | ${engine.format.width}x${engine.format.height} | area ${ws?.areaId ?? '?'} | tick ${ws?.tick ?? 0} | ${(drawn * 1000 / (now - shownAt)).toFixed(1)} fps | ${s.triangles} tris, ${s.meshes} meshes`);
      shownAt = now; drawn = 0;
    }
  };
  requestAnimationFrame(loop);
  return api;
}

const dte: any = { ready: null };
dte.ready = start().then((api) => { Object.assign(dte, api); return true; }).catch((e) => {
  const text = String((e && e.message) || e);
  console.error(text);
  say(text);
  dte.error = text;
  throw e;
});
(window as any).__DTE__ = dte;
