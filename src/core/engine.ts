// The engine of the scaffold: one renderer (the SDK's, with its own loop stopped and stepped by hand), one scene,
// one sampler, one fixed clock, one state. Every mode and tier draws through drawMoment().
import { World } from '@iwsdk/core';
import * as THREE from 'three';
import { FixedClock } from './clock';
import { Sampler, jitterTable, EXTENSIONS_USED, type SampleJitter } from './sampler';
import { sha256Bytes } from './sha256';
import { Simulation, type Input, type WorldState } from '../walk/state';
import { makeTake, momentAt, parseTake, serializeTake, takeHash, type Moment, type Take } from '../capture/take';
import { HeavyTestScene, DIAGNOSTICS, DIAGNOSTICS_BUILT, type TierName } from '../testscene/scene';
import { HEAVY_PRESET, HEAVY_TAKE, HEAVY_VIEW, heavyArena, heavyInitial, heavyViewMoment, heavyWalkInputs } from '../testscene/take';
import { repair, TIERS } from '../capture/presets';

declare const __DTE_BUILD__: Record<string, string>;
declare const __DTE_VERSIONS__: Record<string, string>;
export interface FrameResult { width: number; height: number; tier: string; diagnostic: string | null; time: number; samples: number; sha256: string; drawCalls: number; drawCallsASample: number; trianglesASample: number }

/** Convert horizontal field of view (formats.captureFovDegrees) to Three.js vertical FOV for a given aspect ratio. */
export function verticalFovFromHorizontal(horizontalFovDeg: number, aspect: number): number {
  const safeAspect = aspect > 0 ? aspect : 16 / 9;
  const hRad = (horizontalFovDeg * Math.PI) / 180;
  const vRad = 2 * Math.atan(Math.tan(hRad / 2) / safeAspect);
  return (vRad * 180) / Math.PI;
}

export class Engine {
  config: any; seed: number; preset: string; mode: string;
  tier: TierName = 'rough';
  format: { width: number; height: number; fps: number };
  clock: FixedClock;
  world: any; renderer!: THREE.WebGLRenderer; sampler!: Sampler;
  scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera();
  place!: HeavyTestScene;
  sim!: Simulation; initial!: WorldState;
  take: Take | null = null;
  lastPixels: Uint8Array = new Uint8Array(0);
  last: FrameResult | null = null;
  versions: Record<string, string> = {};
  gl: { renderer: string; maxTextureSize: number } = { renderer: '', maxTextureSize: 0 };
  private jitters: SampleJitter[] = [];

  constructor(config: any, opts: { seed: number; preset: string; mode: string; tier: TierName }) {
    this.config = config; this.seed = opts.seed; this.preset = opts.preset; this.mode = opts.mode; this.tier = opts.tier;
    this.format = { ...config.formats.preview };
    this.clock = new FixedClock(config.clock);
  }

  async init(container: HTMLElement): Promise<void> {
    this.world = await World.create(container as HTMLDivElement, { xr: false, features: { locomotion: false, grabbing: false, physics: false, sceneUnderstanding: false, spatialUI: false } } as any);
    const r: THREE.WebGLRenderer = this.world.renderer;
    r.setAnimationLoop(null); // the fixed clock steps the world; the SDK's own loop is stopped
    r.setPixelRatio(1);
    r.toneMapping = THREE.NoToneMapping;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.setClearColor(0x000000, 1);
    this.renderer = r;
    const gl = r.getContext() as WebGL2RenderingContext;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info'); // read for info() only; nothing is drawn with it
    this.gl = { renderer: dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : String(gl.getParameter(gl.RENDERER)), maxTextureSize: gl.getParameter(gl.MAX_TEXTURE_SIZE) };
    this.sampler = new Sampler(r);
    this.scene.background = new THREE.Color(0, 0, 0);
    this.place = new HeavyTestScene(this.config, this.seed, this.gl.maxTextureSize);
    this.scene.add(this.place.root);
    this.camera.near = 0.05; this.camera.far = 120;
    this.sampler.exposure = this.place.exposure;
    this.setTier(this.tier);
    const fillWindow = this.mode === 'live' || this.mode === 'autopilot';
    const initW = fillWindow && container.clientWidth >= 16 ? container.clientWidth : this.format.width;
    const initH = fillWindow && container.clientHeight >= 16 ? container.clientHeight : this.format.height;
    this.setFormat(initW, initH, this.format.fps);
    this.reset();
    r.compile(this.scene, this.camera);
  }

  reset(): void {
    const arena = heavyArena(this.config, this.place.hall);
    this.initial = heavyInitial(this.config, this.place.hall, this.seed);
    this.sim = new Simulation(this.initial, arena);
    this.clock.tick = 0;
  }

  setFormat(width: number, height: number, fps?: number): { width: number; height: number; fps: number } {
    const w = Math.max(16, Math.min(8192, Math.round(width))), h = Math.max(16, Math.min(8192, Math.round(height)));
    this.format = { width: w, height: h, fps: fps && fps > 0 ? fps : this.format.fps };
    this.renderer.setSize(w, h, false);
    const c = this.renderer.domElement;
    c.style.width = '100%';
    c.style.height = '100%';
    c.style.objectFit = this.mode === 'live' || this.mode === 'autopilot' ? 'fill' : 'contain';
    this.sampler.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.fov = verticalFovFromHorizontal(this.config.formats.captureFovDegrees, this.camera.aspect);
    this.camera.updateProjectionMatrix();
    return this.format;
  }

  setTier(name: string): string {
    const t = repair('tier', name, TIERS, this.tier) as TierName;
    this.tier = t;
    this.jitters = jitterTable(this.seed, this.config.tiers[t].samples);
    this.place.setTier(t, this.renderer);
    return t;
  }

  /** Draws one frame from one moment. `shutterTicks` is how long the shutter is open, in ticks. */
  drawMoment(at: (time: number) => Moment, time: number, shutterTicks: number, read = true): FrameResult {
    const cam = this.camera, place = this.place, w = this.format.width, h = this.format.height;
    const focalPx = (h / 2) / Math.tan((cam.fov * Math.PI) / 360);
    this.renderer.info.autoReset = false; const callsAtStart = this.renderer.info.render.calls;
    // once a frame: the state at the shutter's opening, the shadows and the gold's reflections
    const open = at(time);
    cam.clearViewOffset(); place.placeCamera(cam, open);
    place.applyTime(time, open.fires);
    place.prepareFrame(this.renderer, this.scene, cam.position.clone());
    const right = new THREE.Vector3(), up = new THREE.Vector3();
    const counts = this.renderer.info; let callsBefore = 0, trisBefore = 0, callsASample = 0, trisASample = 0;
    const pixels = this.sampler.draw(this.jitters, (j, target) => {
      const t = time + j.shutter * shutterTicks;
      const m = j.shutter === 0 ? open : at(t);
      place.placeCamera(cam, m);
      place.applyTime(t, m.fires);
      const lx = j.lens[0] * place.lens.apertureRadiusM, ly = j.lens[1] * place.lens.apertureRadiusM;
      if (lx !== 0 || ly !== 0) {
        right.setFromMatrixColumn(cam.matrixWorld, 0); up.setFromMatrixColumn(cam.matrixWorld, 1);
        cam.position.addScaledVector(right, lx).addScaledVector(up, ly); cam.updateMatrixWorld(true);
      }
      const k = focalPx / place.lens.focusDistanceM;
      cam.setViewOffset(w, h, j.pixel[0] - lx * k, j.pixel[1] + ly * k, w, h);
      this.renderer.setRenderTarget(target);
      callsBefore = counts.render.calls; trisBefore = counts.render.triangles;
      this.renderer.render(this.scene, cam);
      if (j.index === 0) { callsASample = counts.render.calls - callsBefore; trisASample = counts.render.triangles - trisBefore; }
    }, place.graded, read);
    this.lastPixels = pixels;
    this.last = { width: w, height: h, tier: this.tier, diagnostic: place.diagnosticName, time, samples: this.jitters.length, sha256: read ? sha256Bytes(pixels) : '', drawCalls: counts.render.calls - callsAtStart, drawCallsASample: callsASample, trianglesASample: trisASample };
    return this.last;
  }

  get shutterTicks(): number { return (this.config.film.shutterDegrees / 360) * (this.config.clock.tickHz / this.format.fps); }

  // ---- takes, frames, stills ---------------------------------------------------------------------------------

  makeNamedTake(name: string): Take {
    if (name !== HEAVY_TAKE) throw new Error(`no take named "${name}"; the takes are: ${HEAVY_TAKE}`);
    const { inputs, ticks } = heavyWalkInputs(this.config, this.place.hall);
    return makeTake(HEAVY_PRESET, heavyInitial(this.config, this.place.hall, this.seed), heavyArena(this.config, this.place.hall), inputs, ticks);
  }
  loadTake(take: string | Take): { sha256: string; ticks: number; frames: number; preset: string; seed: number } {
    const t = typeof take === 'string' && !take.trim().startsWith('{') ? this.makeNamedTake(take) : parseTake(take as any);
    if (t.seed !== this.seed) throw new Error(`the take was made with seed ${t.seed}; this page runs seed ${this.seed}. Open the page with ?seed=${t.seed}`);
    if (t.tickHz !== this.config.clock.tickHz) throw new Error(`the take runs at ${t.tickHz} ticks a second; clock.tickHz is ${this.config.clock.tickHz}`);
    this.take = t; this.clock.takeOver();
    return { sha256: takeHash(t), ticks: t.ticks, frames: this.framesOfTake(), preset: t.preset, seed: t.seed };
  }
  framesOfTake(): number { return this.take ? Math.floor(this.take.ticks / (this.config.clock.tickHz / this.format.fps)) + 1 : 0; }
  frame(index: number): FrameResult & { index: number; tick: number } {
    if (!this.take) throw new Error('no take is loaded: call loadTake(take) first');
    const n = this.framesOfTake();
    if (!Number.isInteger(index) || index < 0 || index >= n) throw new Error(`frame ${index} is outside the take: it holds frames 0 to ${n - 1} at ${this.format.fps} frames a second`);
    const take = this.take; this.clock.takeOver();
    const tick = index * (this.config.clock.tickHz / this.format.fps); // capture: time is the frame index over the frame rate
    const r = this.drawMoment((t) => momentAt(take, t), tick, this.shutterTicks);
    return { ...r, index, tick };
  }
  still(view: string): FrameResult & { view: string } {
    if (view !== HEAVY_VIEW) throw new Error(`no view named "${view}" is built yet; Phase 0 builds one: ${HEAVY_VIEW}. The views of config views are built with their units.`);
    const m = heavyViewMoment(this.config, this.place.hall);
    const r = this.drawMoment(() => m, m.time, this.shutterTicks);
    return { ...r, view };
  }

  /** A tuning look at one part: the eye stands on the hall's middle line, a little before the part, and looks at it. */
  lookAt(partId: string): FrameResult & { part: string; eye: number[] } {
    const part = this.place.parts.find((p) => p.id === partId);
    if (!part) throw new Error(`no part "${partId}" in preset ${this.preset}`);
    this.scene.updateMatrixWorld(true); // the first call on a fresh load: nothing has been drawn yet
    const box = new THREE.Box3(); for (const m of part.meshes) box.expandByObject(m);
    const c = box.getCenter(new THREE.Vector3()); const hall = this.place.hall;
    const eyeY = hall.floorY + this.config.walk.eyeHeightM;
    const x = Math.abs(c.x) < 0.5 ? 0 : c.x * 0.15;
    const z = Math.min(hall.max[2] - 0.5, c.z + 2.6);
    const dx = c.x - x, dy = c.y - eyeY, dz = c.z - z;
    const m: Moment = { time: 0, x, z, floorY: hall.floorY, yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)), fires: hall.fires.map(() => -100000) };
    const r = this.drawMoment(() => m, 0, 0);
    return { ...r, part: partId, eye: [x, eyeY, z] };
  }

  // ---- the stepped state -------------------------------------------------------------------------------------

  step(ticks: number): number { this.clock.takeOver(); this.sim.step(ticks); this.clock.advance(ticks); return this.sim.state.tick; }
  liveMoment(): Moment { const s = this.sim.state; return { time: s.tick, x: s.walker.x, z: s.walker.z, floorY: s.walker.floorY, yaw: s.walker.yaw, pitch: s.walker.pitch, fires: s.fires }; }
  drawLive(read = false): FrameResult { const m = this.liveMoment(); return this.drawMoment(() => m, m.time, 0, read); }

  info(): any {
    return {
      name: this.config.name, mode: this.mode, frameRate: this.format.fps, format: { ...this.format }, tier: this.tier, samples: this.config.tiers[this.tier].samples,
      tickRate: this.config.clock.tickHz, preset: this.preset, seed: this.seed,
      hashes: { ...__DTE_BUILD__ },
      versions: { ...__DTE_VERSIONS__, threeRevision: THREE.REVISION },
      standins: this.place.standins(),
      standinsNote: 'every part of the heavy test scene is a stand-in: plain test pieces, nothing ships',
      extensionsUsed: [...EXTENSIONS_USED], gl: this.gl,
      diagnostic: this.place.diagnosticName, diagnostics: { registered: [...DIAGNOSTICS], built: [...DIAGNOSTICS_BUILT] },
      views: [HEAVY_VIEW], takes: [HEAVY_TAKE], take: this.take ? { sha256: takeHash(this.take), ticks: this.take.ticks, frames: this.framesOfTake() } : null,
      scene: this.place.describe(),
    };
  }
  takeText(): string | null { return this.take ? serializeTake(this.take) : null; }
}
