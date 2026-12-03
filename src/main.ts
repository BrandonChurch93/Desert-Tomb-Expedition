// Desert Tomb Expedition: the page. Vite + TypeScript, static, no page framework.
// Modes by address: ?mode=live (default), autopilot, capture, probe. Review menu: tier, seed, preset, view, stats.
import { loadConfigInPage } from './core/config';
import { Engine } from './core/engine';
import { realNowMs } from './core/realtime';
import { frameInterface } from './capture/interface';
import { PRESETS, TIERS, repair } from './capture/presets';
import { DIAGNOSTICS } from './testscene/scene';
import { HEAVY_TAKE } from './testscene/take';
import type { Input } from './walk/state';

const MODES = ['live', 'autopilot', 'capture', 'probe'] as const;
const note = document.getElementById('note') as HTMLElement;
const say = (text: string) => { if (note) { note.textContent = text; note.style.display = text ? 'block' : 'none'; } };

async function start() {
  const q = new URLSearchParams(location.search);
  const config = loadConfigInPage();
  const mode = repair('mode', q.get('mode'), MODES, 'live');
  const preset = repair('preset', q.get('preset'), PRESETS, PRESETS[0]);
  const tier = repair('tier', q.get('tier'), TIERS, 'rough') as any;
  let seed = config.seed;
  if (q.get('seed') !== null) { const n = Number(q.get('seed')); if (Number.isInteger(n) && n >= 0 && n <= 0xffffffff) seed = n; else console.info(`[address] seed "${q.get('seed')}" is not a whole number from 0 to 4294967295; using ${seed}`); }
  const stats = q.get('stats') !== null && q.get('stats') !== '0';
  const engine = new Engine(config, { seed, preset, mode, tier });
  await engine.init(document.getElementById('stage') as HTMLElement);
  const view = q.get('view');
  if (view) { const r = engine.place.setDiagnostic(repair('view', view, DIAGNOSTICS, 'standins')); console.info('[address] ' + r.message); }
  const api = frameInterface(engine);

  if (mode === 'capture' || mode === 'probe') {
    // No loop: a frame is drawn when a tool asks. probe is thin in Phase 0: it reports and draws on request,
    // and the drawing of probes (cube captures for baking) is built with the baker.
    engine.clock.takeOver();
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

  // live and autopilot: ticks follow real time in whole ticks, at most clock.maxCatchUpTicks for a drawn frame.
  const held = new Set<string>();
  let pending: Input | null = null;
  const controls = () => {
    const f = (held.has('KeyW') || held.has('ArrowUp') ? 1 : 0) - (held.has('KeyS') || held.has('ArrowDown') ? 1 : 0);
    const r = (held.has('KeyD') ? 1 : 0) - (held.has('KeyA') ? 1 : 0);
    const t = (held.has('ArrowRight') || held.has('KeyE') ? 1 : 0) - (held.has('ArrowLeft') || held.has('KeyQ') ? 1 : 0);
    pending = { tick: 0, move: [f, r], run: held.has('ShiftLeft') || held.has('ShiftRight'), turn: t, ...(pending && pending.light ? { light: pending.light } : {}) };
  };
  if (mode === 'live') {
    // The test scene has no light but its fires. The first is lit at the start, so that the page does not open black,
    // and a note names the keys until one is pressed. Stills and takes are made in capture and autopilot, which have neither.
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
    if (engine.clock.stepped) return; // a tool has taken the clock: it steps and draws itself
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

const dte: any = { ready: null };
dte.ready = start().then((api) => { Object.assign(dte, api); return true; }).catch((e) => {
  const text = String((e && e.message) || e);
  console.error(text);
  say(text);
  dte.error = text;
  throw e;
});
(window as any).__DTE__ = dte;
