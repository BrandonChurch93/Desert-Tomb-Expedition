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
import { BlockoutScene } from '../scenes/blockout';
import { areaIdAtPosition, floorHeightAt, resolveHorizontalCollision } from '../scenes/colliders';
import { SCORPION_FIGHT_POS, SCORPION_REST_POS } from '../scenes/mechanisms';
import { LOOK_SAMPLE_TORCHES_LIT } from '../world/gallery/spec';
import { WalkSimulation, buildFullRouteScript, type WalkScriptCommand } from '../walk/simulation';
import {
  buildCampMotionClip,
  buildHumanMotionClip,
  type CampMotionClipBundle,
} from '../perform/performer';
import {
  ALL_TOOL_IDS,
  INITIAL_TOOL_POSITIONS,
  MESSAGE_VISUAL_STYLE,
  dropTool,
  evaluateDoorSealGate,
  lightWalkerTorch,
  pickUpTool,
  stepToolSystem,
  type ToolId,
  type Vec3,
  type WorldMessagePlacement,
} from '../hands/tools';

declare const __DTE_BUILD__: Record<string, string>;
declare const __DTE_VERSIONS__: Record<string, string>;

export type SceneKind = 'blockout' | 'heavy-test';
export type ReadingTestView = 'msg-bright' | 'msg-dark';
export type Phase3ViewName = 'gallery.look' | 'gallery.test' | 'hands.test' | 'scorpion.test';

export const PHASE3_VIEWS: readonly Phase3ViewName[] = [
  'gallery.look',
  'gallery.test',
  'hands.test',
  'scorpion.test',
] as const;

export function isPhase3View(view: string): view is Phase3ViewName {
  return (PHASE3_VIEWS as readonly string[]).includes(view);
}

/** Exact Area 7 cameras from world/layout.json for Phase 3 Review Stop 1. */
export const PHASE3_GALLERY_CAMERAS = {
  'gallery.look': {
    p: [0.047, -1.911, -70.048] as readonly [number, number, number],
    lookAt: [-0.011, -1.001, -80.006] as readonly [number, number, number],
    vfovDeg: 56.35,
  },
  'gallery.test': {
    p: [-0.023, -1.479, -70.308] as readonly [number, number, number],
    lookAt: [0.052, -1.542, -80.307] as readonly [number, number, number],
    vfovDeg: 57.59,
  },
} as const;

export const PHASE3_CARRIED_TORCH_OFFSET: readonly [number, number, number] = [-0.35, 0.15, -0.55];
export const PHASE3_STILL_TICK = 120;

export interface FrameResult {
  width: number;
  height: number;
  tier: string;
  diagnostic: string | null;
  time: number;
  samples: number;
  sha256: string;
  drawCalls: number;
  drawCallsASample: number;
  trianglesASample: number;
}

export interface LiveMoveInput {
  forward: number;
  right: number;
  turn: number;
  run: boolean;
  yawDelta?: number;
  pitchDelta?: number;
}

export interface BlockoutMessageMetric {
  thing: string;
  kind: string;
  text: string;
  distanceM: number;
  worldLineHeightM: number;
  projectedSpriteHeightPx: number;
  projectedLetterHeightPx: number;
  strongShadow: boolean;
  color: string;
  fixedToScreen: false;
  hasPanel: false;
  sound: 'none';
}

/** Convert horizontal field of view (formats.captureFovDegrees) to Three.js vertical FOV for a given aspect ratio. */
export function verticalFovFromHorizontal(horizontalFovDeg: number, aspect: number): number {
  const safeAspect = aspect > 0 ? aspect : 16 / 9;
  const hRad = (horizontalFovDeg * Math.PI) / 180;
  const vRad = 2 * Math.atan(Math.tan(hRad / 2) / safeAspect);
  return (vRad * 180) / Math.PI;
}

export class Engine {
  config: any; seed: number; preset: string; mode: string; sceneKind: SceneKind;
  tier: TierName = 'rough';
  format: { width: number; height: number; fps: number };
  clock: FixedClock;
  world: any; renderer!: THREE.WebGLRenderer; sampler!: Sampler;
  scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera();
  place!: HeavyTestScene;
  blockout: BlockoutScene | null = null;
  walkSim: WalkSimulation | null = null;
  sim!: Simulation; initial!: WorldState;
  take: Take | null = null;
  lastPixels: Uint8Array = new Uint8Array(0);
  last: FrameResult | null = null;
  versions: Record<string, string> = {};
  gl: { renderer: string; maxTextureSize: number } = { renderer: '', maxTextureSize: 0 };
  readingTestView: ReadingTestView | null = null;
  activePhase3View: Phase3ViewName | null = null;
  private readingTestMessages: WorldMessagePlacement[] = [];
  private readingTestCamera: { pos: Vec3; yaw: number; pitch: number } | null = null;
  private customCamera: { pos: [number, number, number]; lookAt: [number, number, number]; vfovDeg?: number } | null = null;
  private carriedTorchLight: THREE.PointLight | null = null;
  private carriedTorchActive = false;
  private mountedToolsInHands = false;
  private handsMotionPhaseS = 0;
  private autopilotQueue: WalkScriptCommand[] = [];
  private autopilotWaitTicks = 0;
  private performerClip: CampMotionClipBundle | null = null;
  private performerTick = 0;
  private jitters: SampleJitter[] = [];

  constructor(config: any, opts: { seed: number; preset: string; mode: string; tier: TierName; scene?: SceneKind }) {
    this.config = config;
    this.seed = opts.seed;
    this.preset = opts.preset;
    this.mode = opts.mode;
    this.tier = opts.tier;
    this.sceneKind = opts.scene ?? 'blockout';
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

    if (this.sceneKind === 'heavy-test') {
      this.scene.background = new THREE.Color(0, 0, 0);
      this.place = new HeavyTestScene(this.config, this.seed, this.gl.maxTextureSize);
      this.scene.add(this.place.root);
      this.camera.near = 0.05; this.camera.far = 120;
      this.sampler.exposure = this.place.exposure;
    } else {
      this.scene.background = new THREE.Color(0xd6a674);
      this.blockout = new BlockoutScene(this.seed);
      this.scene.add(this.blockout.root);
      this.camera.near = 0.05; this.camera.far = 220;
      this.sampler.exposure = 1.0;
    }

    this.setTier(this.tier);
    const fillWindow = this.mode === 'live' || this.mode === 'autopilot';
    const initW = fillWindow && container.clientWidth >= 16 ? container.clientWidth : this.format.width;
    const initH = fillWindow && container.clientHeight >= 16 ? container.clientHeight : this.format.height;
    this.setFormat(initW, initH, this.format.fps);
    this.reset();
    r.compile(this.scene, this.camera);
  }

  reset(): void {
    this.clock.tick = 0;
    if (this.sceneKind === 'heavy-test') {
      const arena = heavyArena(this.config, this.place.hall);
      this.initial = heavyInitial(this.config, this.place.hall, this.seed);
      this.sim = new Simulation(this.initial, arena);
      return;
    }
    this.readingTestView = null;
    this.activePhase3View = null;
    this.readingTestMessages = [];
    this.readingTestCamera = null;
    this.customCamera = null;
    this.carriedTorchActive = false;
    this.handsMotionPhaseS = 0;
    if (this.carriedTorchLight) this.carriedTorchLight.visible = false;
    this.unmountToolsFromHands();
    this.scene.fog = null;
    this.sampler.exposure = 1.0;
    this.walkSim = new WalkSimulation(this.seed, this.config.clock.tickHz);
    // Start at Area 1 (camp_arrival) facing the open crate with the three start messages
    const w = this.walkSim.state.walker;
    const dx = 22.225 - w.x;
    const dz = 54.381 - w.z;
    w.yaw = Math.atan2(-dx, -dz);
    w.pitch = -0.1;
    this.autopilotQueue = buildFullRouteScript({ includeTreasury: true, escapeRun: true });
    this.autopilotWaitTicks = 0;
    this.blockout?.setReadingTestLighting('default');
    this.syncBlockoutVisuals();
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
    if (this.sceneKind === 'heavy-test') {
      this.place.setTier(t, this.renderer);
    } else {
      this.renderer.shadowMap.enabled = false;
    }
    return t;
  }

  // ---- blockout live / autopilot / reading test --------------------------------------------------------------

  private syncBlockoutVisuals(): void {
    if (!this.blockout || !this.walkSim) return;
    const s = this.walkSim.state;
    const msgs: WorldMessagePlacement[] = this.readingTestView
      ? this.readingTestMessages
      : [...s.tools.activeMessages, ...s.tools.doorSealMessages];
    this.blockout.syncFromMechanisms(s.mechanisms, msgs);
    this.blockout.syncTools(s.tools);
    if (!this.readingTestView) {
      const outside = s.walker.z > 0;
      const bg = this.scene.background;
      if (bg instanceof THREE.Color) bg.setHex(outside ? 0xd6a674 : 0x0a0908);
    }
  }

  /** Apply one deterministic live tick of desktop WASD/mouse input in blockout mode. */
  stepBlockoutLive(input: LiveMoveInput, ticks = 1): void {
    if (!this.walkSim || !this.blockout) return;
    const s = this.walkSim.state;
    const dt = 1 / this.config.clock.tickHz;
    const bodyRadius = this.config.walk.bodyWidthM * 0.5;
    const eyeHeight = this.config.walk.eyeHeightM;
    const turnRate = (this.config.walk.turn.smoothDegreesPerSecond * Math.PI) / 180;

    if (input.yawDelta) s.walker.yaw += input.yawDelta;
    if (input.pitchDelta) s.walker.pitch = Math.max(-1.35, Math.min(1.35, s.walker.pitch + input.pitchDelta));

    const steps = Math.max(0, Math.floor(ticks));
    for (let i = 0; i < steps; i++) {
      if (input.turn !== 0) s.walker.yaw -= input.turn * turnRate * dt;
      let moved = false;
      if (input.forward !== 0 || input.right !== 0) {
        const len = Math.hypot(input.forward, input.right) || 1;
        const f = input.forward / len;
        const r = input.right / len;
        const speed = input.run ? this.config.walk.runSpeedMps : this.config.walk.walkSpeedMps;
        const sinY = Math.sin(s.walker.yaw);
        const cosY = Math.cos(s.walker.yaw);
        const dx = (-sinY * f + cosY * r) * speed * dt;
        const dz = (-cosY * f - sinY * r) * speed * dt;
        const res = resolveHorizontalCollision(
          s.walker.x + dx,
          s.walker.y,
          s.walker.z + dz,
          bodyRadius,
          eyeHeight,
          this.blockout.colliders,
        );
        s.walker.x = res.x;
        s.walker.z = res.z;
        s.walker.y = floorHeightAt(res.x, res.z);
        s.walker.eyeY = s.walker.y + eyeHeight;
        s.areaId = areaIdAtPosition(s.walker.x, s.walker.z);
        moved = true;
      }
      this.walkSim.stepOneTick();
      s.walker.moving = moved;
      s.walker.running = moved && input.run;
      this.clock.advance(1);
    }
    this.syncBlockoutVisuals();
  }

  /** Advance blockout autopilot along the full route script by `ticks`. */
  stepBlockoutAutopilot(ticks = 1): void {
    if (!this.walkSim || !this.blockout) return;
    const steps = Math.max(0, Math.floor(ticks));
    const dt = 1 / this.config.clock.tickHz;
    for (let i = 0; i < steps; i++) {
      if (this.autopilotWaitTicks > 0) {
        this.autopilotWaitTicks -= 1;
        this.walkSim.stepOneTick();
        this.clock.advance(1);
        continue;
      }
      const cmd = this.autopilotQueue[0];
      if (!cmd) {
        this.walkSim.stepOneTick();
        this.clock.advance(1);
        continue;
      }
      if (cmd.kind === 'wait') {
        this.autopilotQueue.shift();
        this.autopilotWaitTicks = Math.max(1, Math.round((cmd.seconds ?? 1) * this.config.clock.tickHz)) - 1;
        this.walkSim.stepOneTick();
        this.clock.advance(1);
      } else if (cmd.kind === 'action') {
        this.autopilotQueue.shift();
        this.walkSim.performAction(cmd);
        this.clock.advance(1);
      } else if (cmd.kind === 'move_to' && cmd.to) {
        const w = this.walkSim.state.walker;
        const speed = (cmd.run ? this.config.walk.runSpeedMps : this.config.walk.walkSpeedMps) * (cmd.speedScale ?? 1);
        const stepDist = speed * dt;
        const dx = cmd.to[0] - w.x;
        const dz = cmd.to[2] - w.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= stepDist) {
          this.walkSim.stepOneTick({ dx, dz, running: Boolean(cmd.run), speedScale: cmd.speedScale ?? 1, movingTowardExit: dz > 0 });
          w.x = cmd.to[0]; w.y = cmd.to[1]; w.z = cmd.to[2]; w.eyeY = w.y + this.config.walk.eyeHeightM;
          this.autopilotQueue.shift();
        } else {
          this.walkSim.stepOneTick({
            dx: (dx / dist) * stepDist,
            dz: (dz / dist) * stepDist,
            running: Boolean(cmd.run),
            speedScale: cmd.speedScale ?? 1,
            movingTowardExit: dz > 0,
          });
        }
        this.clock.advance(1);
      } else {
        this.autopilotQueue.shift();
        this.walkSim.stepOneTick();
        this.clock.advance(1);
      }
    }
    this.syncBlockoutVisuals();
  }

  /** Interactive E / click pick-up, camp lamp light, or door-seal check in blockout mode. */
  interactBlockout(): { action: string; detail: string } {
    if (!this.walkSim) return { action: 'none', detail: 'no blockout walk active' };
    const s = this.walkSim.state;
    const pos: Vec3 = [s.walker.x, s.walker.y, s.walker.z];
    const isBright = s.areaId === '1' || s.areaId === '2';

    // 1. Nearest pickable tool within 3.2 m
    let bestId: ToolId | null = null;
    let bestDist = 3.2;
    for (const id of ALL_TOOL_IDS) {
      const t = s.tools.inventory[id];
      if (t.location !== 'camp_crate' && t.location !== 'ground' && t.location !== 'pedestal' && t.location !== 'sarcophagus') continue;
      const tp = s.tools.positions[id];
      const d = Math.hypot(tp[0] - pos[0], tp[2] - pos[2]);
      if (d < bestDist) { bestDist = d; bestId = id; }
    }
    if (bestId) {
      pickUpTool(s.tools, bestId);
      s.tools.doorSealMessages = [];
      stepToolSystem(s.tools, 0, pos, this.config.walk.eyeHeightM, isBright);
      this.syncBlockoutVisuals();
      return { action: 'pickup', detail: `Picked up ${bestId}` };
    }

    // 2. Light torch at camp map-table oil lamp
    const lampDist = Math.hypot(24.36 - pos[0], 52.154 - pos[2]);
    const torchLoc = s.tools.inventory.torch.location;
    if (lampDist < 3.0 && !s.tools.inventory.torch.lit && (torchLoc === 'main_hand' || torchLoc === 'other_hand')) {
      lightWalkerTorch(s.tools);
      this.syncBlockoutVisuals();
      return { action: 'light_torch', detail: 'Lit torch at camp oil lamp' };
    }

    // 3. Door seal check at tomb front (Area 2)
    const doorDist = Math.hypot(0 - pos[0], 1.1 - pos[2]);
    if (doorDist < 3.0) {
      if (!s.mechanisms.doorSealBrushed) {
        const bLoc = s.tools.inventory.brush.location;
        if (bLoc === 'main_hand' || bLoc === 'other_hand' || bLoc === 'rides_at') {
          s.mechanisms.doorSealBrushed = true;
        }
      }
      const check = evaluateDoorSealGate(s.tools, s.mechanisms.doorSealBrushed, pos, this.config.walk.eyeHeightM, false);
      s.lastDoorSealCheck = check;
      if (check.allowed) {
        s.mechanisms.doorSunDiscFitted = true;
        s.mechanisms.doorSunDiscTurned = true;
      }
      this.syncBlockoutVisuals();
      return {
        action: check.allowed ? 'door_open' : 'door_blocked',
        detail: check.allowed ? 'Sun disc turned in door seal' : `Missing: ${check.missingTools.join(', ')}`,
      };
    }

    return { action: 'none', detail: 'Nothing within reach' };
  }

  /** Interactive Q drop of currently held tool in blockout mode. */
  dropHeldBlockout(): { action: string; detail: string } {
    if (!this.walkSim) return { action: 'none', detail: 'no blockout walk active' };
    const s = this.walkSim.state;
    const held =
      ALL_TOOL_IDS.find((id) => s.tools.inventory[id].location === 'main_hand') ??
      ALL_TOOL_IDS.find((id) => s.tools.inventory[id].location === 'other_hand');
    if (!held) return { action: 'none', detail: 'No tool held' };
    const dropX = s.walker.x - Math.sin(s.walker.yaw) * 0.75;
    const dropZ = s.walker.z - Math.cos(s.walker.yaw) * 0.75;
    const dropY = floorHeightAt(dropX, dropZ) + 0.08;
    dropTool(s.tools, held, [dropX, dropY, dropZ]);
    const isBright = s.areaId === '1' || s.areaId === '2';
    stepToolSystem(s.tools, 0, [s.walker.x, s.walker.y, s.walker.z], this.config.walk.eyeHeightM, isBright);
    this.syncBlockoutVisuals();
    return { action: 'drop', detail: `Dropped ${held}` };
  }

  /** Configure the Phase 2 step 4 message reading test view at exact messages.readDistanceM (1.5 m). */
  setReadingTestView(view: ReadingTestView): { view: ReadingTestView; distanceM: number; messageText: string } {
    if (!this.blockout || !this.walkSim) throw new Error(`reading test view "${view}" requires scene=blockout`);
    this.activePhase3View = null;
    this.customCamera = null;
    this.carriedTorchActive = false;
    if (this.carriedTorchLight) this.carriedTorchLight.visible = false;
    this.unmountToolsFromHands();
    this.scene.fog = null;
    this.sampler.exposure = 1.0;
    this.readingTestView = view;
    const d = MESSAGE_VISUAL_STYLE.readDistanceM;

    if (view === 'msg-bright') {
      // Brightest place: Area 1 sunlit open crate with strong fallback shadow (no panel/card)
      this.blockout.setReadingTestLighting('bright');
      this.scene.background = new THREE.Color(0xe6be8a);
      const msgPos: Vec3 = [INITIAL_TOOL_POSITIONS.prybar[0], INITIAL_TOOL_POSITIONS.prybar[1] + 0.56, INITIAL_TOOL_POSITIONS.prybar[2]];
      this.readingTestMessages = [
        {
          thing: 'prybar',
          kind: 'take',
          text: 'Take the pry bar.',
          worldPosition: msgPos,
          atReadingDistance: true,
          strongShadow: true,
          style: MESSAGE_VISUAL_STYLE,
        },
      ];
      // Camera at exact readDistanceM (+X from crate message, looking -X)
      this.readingTestCamera = {
        pos: [msgPos[0] + d, msgPos[1], msgPos[2]],
        yaw: Math.PI / 2,
        pitch: 0,
      };
      this.syncBlockoutVisuals();
      return { view, distanceM: d, messageText: 'Take the pry bar.' };
    }

    // Darkest place: Area 2/3 unlit tomb entry / door seal (standard soft shadow, no panel/card)
    this.blockout.setReadingTestLighting('dark');
    this.scene.background = new THREE.Color(0x070606);
    const msgPos: Vec3 = [0, 1.55, 0.4];
    this.readingTestMessages = [
      {
        thing: 'torch',
        kind: 'leftBehind',
        text: 'Your torch is still at the camp.',
        worldPosition: msgPos,
        atReadingDistance: true,
        strongShadow: false,
        style: MESSAGE_VISUAL_STYLE,
      },
    ];
    // Camera at exact readDistanceM (+Z from door-seal message, looking -Z into unlit tomb door)
    this.readingTestCamera = {
      pos: [msgPos[0], msgPos[1], msgPos[2] + d],
      yaw: 0,
      pitch: 0,
    };
    this.syncBlockoutVisuals();
    return { view, distanceM: d, messageText: 'Your torch is still at the camp.' };
  }

  /** Compute exact projected pixel dimensions of active floating world-space messages. */
  messageMetrics(): BlockoutMessageMetric[] {
    if (!this.blockout) return [];
    const msgs: WorldMessagePlacement[] = this.readingTestView
      ? this.readingTestMessages
      : this.walkSim
        ? [...this.walkSim.state.tools.activeMessages, ...this.walkSim.state.tools.doorSealMessages]
        : [];
    const camPos = this.readingTestCamera
      ? new THREE.Vector3(...this.readingTestCamera.pos)
      : this.walkSim
        ? new THREE.Vector3(this.walkSim.state.walker.x, this.walkSim.state.walker.eyeY, this.walkSim.state.walker.z)
        : this.camera.position.clone();
    const vFovRad = (this.camera.fov * Math.PI) / 180;
    const hPx = this.format.height;
    // In createFloatingWordSprite: fontPx=64, padY=28 -> canvasH=146; Georgia cap-height is ~0.70*64=44.8px -> ratio 44.8/146
    const CAP_RATIO = (64 * 0.7) / Math.ceil(64 * 1.4 + 28 * 2);

    return msgs.map((m) => {
      const dist = camPos.distanceTo(new THREE.Vector3(...m.worldPosition));
      const frustumH = 2 * Math.max(0.01, dist) * Math.tan(vFovRad / 2);
      const spritePx = (m.style.worldLineHeightM / frustumH) * hPx;
      return {
        thing: m.thing,
        kind: m.kind,
        text: m.text,
        distanceM: Math.round(dist * 10000) / 10000,
        worldLineHeightM: m.style.worldLineHeightM,
        projectedSpriteHeightPx: Math.round(spritePx * 100) / 100,
        projectedLetterHeightPx: Math.round(spritePx * CAP_RATIO * 100) / 100,
        strongShadow: m.strongShadow,
        color: m.style.color,
        fixedToScreen: false,
        hasPanel: false,
        sound: 'none',
      };
    });
  }

  // ---- Phase 3 views & camera override ----------------------------------------------------------------------

  private ensureCarriedTorchLight(): THREE.PointLight {
    if (!this.carriedTorchLight) {
      // Warm torchlight matching config/look.json lightGroups.torch (#ff9838)
      const light = new THREE.PointLight(0xff9838, 3.0, 11.5, 1.8);
      light.name = 'phase3_carried_torch_light';
      light.visible = false;
      this.scene.add(light);
      this.carriedTorchLight = light;
    }
    return this.carriedTorchLight;
  }

  private mountToolsInHands(timeS: number): void {
    if (!this.blockout) return;
    const { handsPair, torchAsset, toolMeshes } = this.blockout;
    handsPair.left.setGrip('torch');
    handsPair.right.setGrip('prybar');

    const torchRoot = torchAsset.root;
    handsPair.left.toolMount.add(torchRoot);
    torchRoot.visible = true;
    torchRoot.position.set(0, -0.02, 0);
    torchRoot.rotation.set(-0.20, 0.0, 0.08);
    torchAsset.update(timeS, true);

    const prybarRoot = toolMeshes.get('prybar');
    if (prybarRoot) {
      handsPair.right.toolMount.add(prybarRoot);
      prybarRoot.visible = true;
      prybarRoot.position.set(0, 0.0, 0);
      prybarRoot.rotation.set(-0.24, -0.35, -0.10);
    }

    handsPair.root.visible = true;
    this.mountedToolsInHands = true;
    this.applyHandsMotionPose(this.handsMotionPhaseS);
  }

  private unmountToolsFromHands(): void {
    if (!this.blockout) return;
    const { handsPair, torchAsset, toolMeshes, toolsGroup } = this.blockout;
    if (this.mountedToolsInHands) {
      toolsGroup.add(torchAsset.root);
      torchAsset.root.rotation.set(0, 0, 0);
      torchAsset.update(0, false);
      const prybarRoot = toolMeshes.get('prybar');
      if (prybarRoot) {
        toolsGroup.add(prybarRoot);
        prybarRoot.rotation.set(0, 0, 0);
      }
      this.mountedToolsInHands = false;
    }
    handsPair.root.visible = false;
    handsPair.left.root.position.set(-0.24, -0.22, -0.36);
    handsPair.left.root.rotation.set(0.18, 0.22, -0.12);
    handsPair.right.root.position.set(0.24, -0.22, -0.36);
    handsPair.right.root.rotation.set(0.18, -0.22, 0.12);
  }

  private applyHandsMotionPose(phaseS: number): void {
    if (!this.blockout || !this.mountedToolsInHands) return;
    const { handsPair, torchAsset } = this.blockout;
    const strideHz = 1.85;
    const w = phaseS * Math.PI * 2 * strideHz;
    // Natural walking stride bob (double frequency vertical) + gentle lateral & wrist sway
    const bob = Math.abs(Math.sin(w * 0.5)) * 0.018;
    const swayX = Math.sin(w * 0.5) * 0.012;
    const wristPitchL = Math.sin(w * 0.5 + 0.4) * 0.045;
    const wristRollL = Math.cos(w * 0.5) * 0.032;
    const wristPitchR = Math.sin(w * 0.5 + Math.PI + 0.2) * 0.055;
    const wristRollR = Math.cos(w * 0.5 + Math.PI) * 0.038;

    // Frame both hands, full lit torch (grip through flame), and forged pry bar cleanly inside 16:9
    handsPair.left.root.position.set(-0.22 + swayX, -0.17 + bob * 0.85, -0.54);
    handsPair.left.root.rotation.set(0.14 + wristPitchL, 0.24, -0.12 + wristRollL);

    handsPair.right.root.position.set(0.22 + swayX, -0.17 + bob, -0.52);
    handsPair.right.root.rotation.set(0.14 + wristPitchR, -0.24, 0.12 + wristRollR);

    torchAsset.update(PHASE3_STILL_TICK / this.config.clock.tickHz + phaseS, true);
  }

  private syncCarriedTorchAndHands(): void {
    if (this.carriedTorchActive && this.carriedTorchLight) {
      const p = this.camera.position;
      this.carriedTorchLight.position.set(
        p.x + PHASE3_CARRIED_TORCH_OFFSET[0],
        p.y + PHASE3_CARRIED_TORCH_OFFSET[1],
        p.z + PHASE3_CARRIED_TORCH_OFFSET[2],
      );
      this.carriedTorchLight.visible = true;
    } else if (this.carriedTorchLight) {
      this.carriedTorchLight.visible = false;
    }

    if (this.blockout && this.mountedToolsInHands) {
      const handsRoot = this.blockout.handsPair.root;
      handsRoot.visible = true;
      handsRoot.position.copy(this.camera.position);
      handsRoot.quaternion.copy(this.camera.quaternion);
      handsRoot.updateMatrixWorld(true);
    }
  }

  /** Set deterministic camera position, look-at target, and optional vertical FOV (degrees). */
  setCamera(
    pos: readonly [number, number, number],
    lookAt: readonly [number, number, number],
    vfovDeg?: number,
  ): { pos: [number, number, number]; lookAt: [number, number, number]; vfovDeg: number } {
    this.readingTestCamera = null;
    const nextFov =
      typeof vfovDeg === 'number' && Number.isFinite(vfovDeg) && vfovDeg > 5 && vfovDeg < 150
        ? vfovDeg
        : this.camera.fov;
    this.customCamera = {
      pos: [pos[0], pos[1], pos[2]],
      lookAt: [lookAt[0], lookAt[1], lookAt[2]],
      vfovDeg: nextFov,
    };
    this.camera.fov = nextFov;
    this.camera.updateProjectionMatrix();
    this.placeBlockoutCamera();
    return {
      pos: [...this.customCamera.pos],
      lookAt: [...this.customCamera.lookAt],
      vfovDeg: nextFov,
    };
  }

  /** Advance deterministic first-person hands stride bob, wrist sway, and torch flicker (for motion clips). */
  setHandsMotion(phaseS: number): { phaseS: number; mounted: boolean } {
    this.handsMotionPhaseS = Number.isFinite(phaseS) ? phaseS : 0;
    this.applyHandsMotionPose(this.handsMotionPhaseS);
    this.syncCarriedTorchAndHands();
    return { phaseS: this.handsMotionPhaseS, mounted: this.mountedToolsInHands };
  }

  /**
   * Start a performer-driven clip (`human-motion` or `camp-motion`) backed by the performer's
   * input list (`src/perform/performer.ts`) and stepped through the real walking, grabbing, and
   * tool simulation (`src/walk/simulation.ts` + `src/hands/tools.ts`).
   */
  startPerformerClip(
    clipName: 'human-motion' | 'camp-motion' = 'human-motion',
    seed?: number | null,
    clipSeconds?: number | null,
  ): {
    clipName: 'human-motion' | 'camp-motion';
    seed: number;
    tickHz: number;
    durationSeconds: number;
    totalTicks: number;
    walkCommandsCount: number;
  } {
    if (!this.blockout) {
      throw new Error(`startPerformerClip("${clipName}") requires scene=blockout`);
    }
    const useSeed = typeof seed === 'number' && Number.isFinite(seed) ? seed : this.seed;
    const useSeconds =
      typeof clipSeconds === 'number' && Number.isFinite(clipSeconds) && clipSeconds > 0
        ? clipSeconds
        : Number(this.config?.quality?.clipSeconds ?? 8);
    const bundle =
      clipName === 'camp-motion'
        ? buildCampMotionClip(useSeed)
        : buildHumanMotionClip(useSeed, useSeconds);

    this.activePhase3View = null;
    this.readingTestView = null;
    this.readingTestCamera = null;
    this.customCamera = null;
    this.carriedTorchActive = false;
    this.unmountToolsFromHands();

    // Reset real WalkSimulation and load the performer's walk/grab/tool command list
    this.walkSim = new WalkSimulation(useSeed);
    this.walkSim.state.walker.x = bundle.startPos[0];
    this.walkSim.state.walker.y = bundle.startPos[1];
    this.walkSim.state.walker.z = bundle.startPos[2];
    this.walkSim.state.walker.eyeY = bundle.startPos[1] + this.config.walk.eyeHeightM;
    this.walkSim.state.areaId = areaIdAtPosition(bundle.startPos[0], bundle.startPos[2]);
    this.autopilotQueue = bundle.walkCommands.map((c) => ({ ...c }));
    this.autopilotWaitTicks = 0;
    this.performerClip = bundle;
    this.performerTick = 0;
    this.scene.fog = null;
    this.sampler.exposure = 1.0;

    this.applyPerformerFrame(0);
    this.syncBlockoutVisuals();

    return {
      clipName,
      seed: useSeed,
      tickHz: bundle.tickHz,
      durationSeconds: bundle.durationSeconds,
      totalTicks: bundle.totalTicks,
      walkCommandsCount: bundle.walkCommands.length,
    };
  }

  /** Advance the active performer clip and real WalkSimulation by `ticks` fixed-clock ticks. */
  stepPerformerClip(ticks = 1): {
    tick: number;
    elapsedSeconds: number;
    activeCue: string;
    walker: [number, number, number];
    heldTools: ToolId[];
  } {
    if (!this.performerClip || !this.walkSim || !this.blockout) {
      throw new Error('stepPerformerClip() requires startPerformerClip() to be called first');
    }
    const steps = Math.max(0, Math.floor(ticks));
    if (steps > 0) {
      this.stepBlockoutAutopilot(steps);
      this.performerTick = Math.min(this.performerClip.frames.length - 1, this.performerTick + steps);
    }
    this.applyPerformerFrame(this.performerTick);
    this.syncBlockoutVisuals();

    const f = this.performerClip.frames[this.performerTick];
    const inv = this.walkSim.state.tools.inventory;
    const heldTools = ALL_TOOL_IDS.filter(
      (id) => inv[id].location === 'main_hand' || inv[id].location === 'other_hand',
    );
    return {
      tick: this.performerTick,
      elapsedSeconds: f.elapsedSeconds,
      activeCue: f.activeCue,
      walker: [this.walkSim.state.walker.x, this.walkSim.state.walker.y, this.walkSim.state.walker.z],
      heldTools,
    };
  }

  private applyPerformerFrame(frameIdx: number): void {
    if (!this.performerClip || !this.walkSim || !this.blockout) return;
    const idx = Math.max(0, Math.min(this.performerClip.frames.length - 1, frameIdx));
    const f = this.performerClip.frames[idx];

    // Update real walker gaze from performer head yaw/pitch
    const w = this.walkSim.state.walker;
    w.yaw = f.headYawRad;
    w.pitch = f.headPitchRad;

    // Compute camera look-at vector from performer eye position + head yaw/pitch
    const cp = Math.cos(f.headPitchRad);
    const fwdX = -Math.sin(f.headYawRad) * cp;
    const fwdY = Math.sin(f.headPitchRad);
    const fwdZ = -Math.cos(f.headYawRad) * cp;
    const eyePos: [number, number, number] = [
      w.x + (f.eyePosition[0] - f.position[0]),
      w.y + (f.eyePosition[1] - f.position[1]),
      w.z + (f.eyePosition[2] - f.position[2]),
    ];
    const lookAt: [number, number, number] = [
      eyePos[0] + fwdX * 6,
      eyePos[1] + fwdY * 6,
      eyePos[2] + fwdZ * 6,
    ];
    this.customCamera = { pos: eyePos, lookAt, vfovDeg: 58 };
    this.camera.fov = 58;
    this.camera.updateProjectionMatrix();
    this.placeBlockoutCamera();

    // Show explorer hands at performer's real world hand positions and mount grabbed tools from WalkSimulation inventory
    const { handsPair, torchAsset, toolMeshes, toolsGroup } = this.blockout;
    const inv = this.walkSim.state.tools.inventory;
    const torchHeld = inv.torch.location === 'main_hand' || inv.torch.location === 'other_hand';
    const prybarHeld = inv.prybar.location === 'main_hand' || inv.prybar.location === 'other_hand';

    if (torchHeld && torchAsset.root.parent !== handsPair.left.toolMount) {
      handsPair.left.setGrip('torch');
      handsPair.left.toolMount.add(torchAsset.root);
      torchAsset.root.position.set(0, -0.02, 0);
      torchAsset.root.rotation.set(-0.2, 0.0, 0.08);
    } else if (!torchHeld && torchAsset.root.parent === handsPair.left.toolMount) {
      handsPair.left.setGrip('relaxed');
      toolsGroup.add(torchAsset.root);
      torchAsset.root.rotation.set(0, 0, 0);
    }
    const prybarRoot = toolMeshes.get('prybar');
    if (prybarRoot) {
      if (prybarHeld && prybarRoot.parent !== handsPair.right.toolMount) {
        handsPair.right.setGrip('prybar');
        handsPair.right.toolMount.add(prybarRoot);
        prybarRoot.position.set(0, 0, 0);
        prybarRoot.rotation.set(-0.24, -0.35, -0.1);
      } else if (!prybarHeld && prybarRoot.parent === handsPair.right.toolMount) {
        handsPair.right.setGrip('relaxed');
        toolsGroup.add(prybarRoot);
        prybarRoot.rotation.set(0, 0, 0);
      }
    }

    // Position hands directly in world space from the performer's evaluated hand trajectories
    handsPair.root.visible = true;
    handsPair.root.position.set(0, 0, 0);
    handsPair.root.quaternion.identity();
    handsPair.left.root.position.set(f.leftHandWorld[0], f.leftHandWorld[1], f.leftHandWorld[2]);
    handsPair.left.root.rotation.set(0.14, f.bodyYawRad + 0.24, -0.12);
    handsPair.right.root.position.set(f.rightHandWorld[0], f.rightHandWorld[1], f.rightHandWorld[2]);
    handsPair.right.root.rotation.set(0.14, f.bodyYawRad - 0.24, 0.12);
    handsPair.root.updateMatrixWorld(true);
    torchAsset.update(f.elapsedSeconds, inv.torch.lit);
  }

  /** Configure one of the Phase 3 Review Stop 1 views (`gallery.look`, `gallery.test`, `hands.test`, `scorpion.test`). */
  setPhase3View(view: Phase3ViewName): {
    view: Phase3ViewName;
    tick: number;
    camera: { pos: [number, number, number]; lookAt: [number, number, number]; vfovDeg: number };
    carriedTorchPos: [number, number, number] | null;
  } {
    if (!this.blockout || !this.walkSim) {
      throw new Error(`Phase 3 view "${view}" requires scene=blockout`);
    }
    this.readingTestView = null;
    this.readingTestMessages = [];
    this.readingTestCamera = null;
    this.activePhase3View = view;
    this.handsMotionPhaseS = 0;

    const s = this.walkSim.state;
    const timeS = PHASE3_STILL_TICK / this.config.clock.tickHz;
    s.tick = PHASE3_STILL_TICK;
    this.clock.tick = PHASE3_STILL_TICK;
    s.areaId = '7';
    s.mechanisms.escapeActive = false;
    s.mechanisms.scorpionDefeated = false;

    // Dark underground gallery lighting + exponential haze + gallery exposure from config/look.json
    this.blockout.setReadingTestLighting('dark');
    this.scene.background = new THREE.Color(0x050507);
    this.scene.fog = new THREE.FogExp2(0x07090f, 0.016);
    this.sampler.exposure = 1.12;

    const torchLight = this.ensureCarriedTorchLight();
    const defaultVfov = verticalFovFromHorizontal(this.config.formats.captureFovDegrees, this.camera.aspect);

    if (view === 'gallery.look' || view === 'gallery.test') {
      this.unmountToolsFromHands();
      s.mechanisms.galleryTorchesLit = [...LOOK_SAMPLE_TORCHES_LIT];
      s.mechanisms.scorpionEmerged = false;
      s.mechanisms.scorpionPosition = [...SCORPION_REST_POS];
      this.blockout.scorpionRig.resetToRest();
      this.syncBlockoutVisuals();
      // Keep scorpion rig cleanly at rest in far dark bay
      this.blockout.scorpionRig.resetToRest();

      const camSpec = PHASE3_GALLERY_CAMERAS[view];
      torchLight.intensity = 3.2;
      torchLight.distance = 11.5;
      this.carriedTorchActive = true;
      const cam = this.setCamera(camSpec.p, camSpec.lookAt, camSpec.vfovDeg);
      return {
        view,
        tick: PHASE3_STILL_TICK,
        camera: cam,
        carriedTorchPos: [torchLight.position.x, torchLight.position.y, torchLight.position.z],
      };
    }

    if (view === 'hands.test') {
      // Builder-placed close-up view of walker's hands holding lit torch (left) & pry bar (right)
      // in warm-lit Gallery of Kings on the aisle centerline at walk.eyeHeightM (-3.5 + 1.65 = -1.85).
      s.mechanisms.galleryTorchesLit = [...LOOK_SAMPLE_TORCHES_LIT];
      s.mechanisms.scorpionEmerged = false;
      s.mechanisms.scorpionPosition = [...SCORPION_REST_POS];
      this.syncBlockoutVisuals();
      this.blockout.scorpionRig.resetToRest();

      torchLight.intensity = 2.6;
      torchLight.distance = 9.5;
      this.carriedTorchActive = true;
      this.mountToolsInHands(timeS);
      const cam = this.setCamera([0.0, -1.85, -78.2], [0.0, -2.02, -88.2], defaultVfov);
      return {
        view,
        tick: PHASE3_STILL_TICK,
        camera: cam,
        carriedTorchPos: [torchLight.position.x, torchLight.position.y, torchLight.position.z],
      };
    }

    // scorpion.test: builder-placed view framing the hero giant scorpion in Area 7 end bay
    // Emerged from dark end bay into warm gallery torchlight, camera at walk.eyeHeightM 7.5 m back on aisle centerline.
    this.unmountToolsFromHands();
    // Light all 16 gallery wall torches so the far end bay and hero scorpion stand whole in warm torchlight
    s.mechanisms.galleryTorchesLit = LOOK_SAMPLE_TORCHES_LIT.map(() => true);
    s.mechanisms.scorpionEmerged = true;
    s.mechanisms.scorpionPosition = [...SCORPION_FIGHT_POS];
    this.syncBlockoutVisuals();

    // Deterministically step ScorpionRig out of rest bay into threat pose facing +Z
    const rig = this.blockout.scorpionRig;
    rig.resetToRest();
    rig.setAction({ action: 'emerge', targetXZ: [SCORPION_FIGHT_POS[0], SCORPION_FIGHT_POS[2]] });
    for (let i = 0; i < 240; i++) rig.step();
    rig.setAction({ action: 'hiss' });
    for (let i = 0; i < 60; i++) rig.step();

    const scPos = rig.bodyGroup.position;
    // Frame at walk.eyeHeightM (-1.85) on aisle centerline, 7.5 m in front of the scorpion looking down-aisle
    const camPos: [number, number, number] = [0.0, -1.85, scPos.z + 7.5];
    const camTarget: [number, number, number] = [scPos.x, -2.3, scPos.z];
    torchLight.intensity = 4.2;
    torchLight.distance = 14.0;
    this.carriedTorchActive = true;
    const cam = this.setCamera(camPos, camTarget, defaultVfov);
    return {
      view,
      tick: PHASE3_STILL_TICK,
      camera: cam,
      carriedTorchPos: [torchLight.position.x, torchLight.position.y, torchLight.position.z],
    };
  }

  // ---- rendering ---------------------------------------------------------------------------------------------

  private placeBlockoutCamera(): void {
    const cam = this.camera;
    cam.clearViewOffset();
    cam.rotation.order = 'YXZ';
    if (this.customCamera) {
      cam.position.set(this.customCamera.pos[0], this.customCamera.pos[1], this.customCamera.pos[2]);
      if (typeof this.customCamera.vfovDeg === 'number') {
        cam.fov = this.customCamera.vfovDeg;
        cam.updateProjectionMatrix();
      }
      cam.up.set(0, 1, 0);
      cam.lookAt(this.customCamera.lookAt[0], this.customCamera.lookAt[1], this.customCamera.lookAt[2]);
    } else if (this.readingTestCamera) {
      cam.position.set(this.readingTestCamera.pos[0], this.readingTestCamera.pos[1], this.readingTestCamera.pos[2]);
      cam.rotation.set(this.readingTestCamera.pitch, this.readingTestCamera.yaw, 0);
    } else if (this.walkSim) {
      const w = this.walkSim.state.walker;
      cam.position.set(w.x, w.eyeY, w.z);
      cam.rotation.set(w.pitch, w.yaw, 0);
    }
    cam.updateMatrixWorld(true);
    this.syncCarriedTorchAndHands();
  }

  drawBlockoutFrame(read = false): FrameResult {
    const cam = this.camera;
    const w = this.format.width;
    const h = this.format.height;
    this.renderer.info.autoReset = false;
    const callsAtStart = this.renderer.info.render.calls;
    const counts = this.renderer.info;
    let callsASample = 0;
    let trisASample = 0;

    this.placeBlockoutCamera();
    const pixels = this.sampler.draw(this.jitters, (j, target) => {
      this.placeBlockoutCamera();
      cam.setViewOffset(w, h, j.pixel[0], j.pixel[1], w, h);
      this.renderer.setRenderTarget(target);
      const callsBefore = counts.render.calls;
      const trisBefore = counts.render.triangles;
      this.renderer.render(this.scene, cam);
      if (j.index === 0) {
        callsASample = counts.render.calls - callsBefore;
        trisASample = counts.render.triangles - trisBefore;
      }
    }, true, read);

    const time = this.walkSim ? this.walkSim.state.tick : 0;
    this.lastPixels = pixels;
    this.last = {
      width: w,
      height: h,
      tier: this.tier,
      diagnostic: this.readingTestView,
      time,
      samples: this.jitters.length,
      sha256: read ? sha256Bytes(pixels) : '',
      drawCalls: counts.render.calls - callsAtStart,
      drawCallsASample: callsASample,
      trianglesASample: trisASample,
    };
    return this.last;
  }

  /** Draws one frame from one moment. `shutterTicks` is how long the shutter is open, in ticks. */
  drawMoment(at: (time: number) => Moment, time: number, shutterTicks: number, read = true): FrameResult {
    if (this.sceneKind === 'blockout') {
      return this.drawBlockoutFrame(read);
    }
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
    if (this.sceneKind !== 'heavy-test') throw new Error(`named take "${name}" is only available with ?scene=heavy-test`);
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
    if (this.sceneKind === 'blockout') {
      if (view === 'msg-bright' || view === 'msg-dark') {
        this.setReadingTestView(view);
        const r = this.drawBlockoutFrame(true);
        return { ...r, view };
      }
      if (view === 'gallery.king1.close') {
        this.blockout?.galleryUnit?.setTier(this.tier);
        this.setPhase3View('gallery.look');
        this.setCamera([-1.90, -0.05, -74.30], [-4.15, -0.08, -75.60], 48.0);
        const r = this.drawBlockoutFrame(true);
        return { ...r, view };
      }
      if (view === 'gallery.king3.feet') {
        this.blockout?.galleryUnit?.setTier(this.tier);
        this.setPhase3View('gallery.look');
        this.setCamera([-1.55, -2.58, -81.70], [-3.58, -2.72, -82.58], 38.0);
        const r = this.drawBlockoutFrame(true);
        return { ...r, view };
      }
      if (view === 'gallery.king6.close') {
        this.blockout?.galleryUnit?.setTier(this.tier);
        this.setPhase3View('gallery.look');
        this.setCamera([1.00, -1.85, -78.10], [-3.85, -1.00, -78.90], 50.0);
        const r = this.drawBlockoutFrame(true);
        return { ...r, view };
      }
      if (view === 'gallery.king2.close') {
        this.blockout?.galleryUnit?.setTier(this.tier);
        this.setPhase3View('gallery.look');
        this.setCamera([0.0, -1.90, -76.6], [3.85, -1.12, -78.90], 52.0);
        const r = this.drawBlockoutFrame(true);
        return { ...r, view };
      }
      if (view === 'gallery.king2.face') {
        this.blockout?.galleryUnit?.setTier(this.tier);
        this.setPhase3View('gallery.look');
        this.setCamera([0.0, -1.90, -78.30], [3.85, 0.15, -78.90], 24.0);
        const r = this.drawBlockoutFrame(true);
        return { ...r, view };
      }
      if (isPhase3View(view)) {
        this.blockout?.galleryUnit?.setTier(this.tier);
        this.setPhase3View(view);
        const r = this.drawBlockoutFrame(true);
        return { ...r, view };
      }
      throw new Error(
        `no blockout view named "${view}"; supported views are: msg-bright, msg-dark, ${PHASE3_VIEWS.join(', ')}`,
      );
    }
    if (view !== HEAVY_VIEW) throw new Error(`no view named "${view}" is built yet; Phase 0 builds one: ${HEAVY_VIEW}. The views of config views are built with their units.`);
    const m = heavyViewMoment(this.config, this.place.hall);
    const r = this.drawMoment(() => m, m.time, this.shutterTicks);
    return { ...r, view };
  }

  /** A tuning look at one part: the eye stands on the hall's middle line, a little before the part, and looks at it. */
  lookAt(partId: string): FrameResult & { part: string; eye: number[] } {
    if (this.sceneKind !== 'heavy-test') throw new Error('lookAt() is only built for ?scene=heavy-test');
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

  step(ticks: number): number {
    this.clock.takeOver();
    if (this.sceneKind === 'blockout') {
      this.stepBlockoutAutopilot(ticks);
      return this.walkSim ? this.walkSim.state.tick : 0;
    }
    this.sim.step(ticks);
    this.clock.advance(ticks);
    return this.sim.state.tick;
  }
  liveMoment(): Moment {
    if (this.sceneKind === 'blockout' && this.walkSim) {
      const s = this.walkSim.state;
      return { time: s.tick, x: s.walker.x, z: s.walker.z, floorY: s.walker.y, yaw: s.walker.yaw, pitch: s.walker.pitch, fires: [] };
    }
    const s = this.sim.state;
    return { time: s.tick, x: s.walker.x, z: s.walker.z, floorY: s.walker.floorY, yaw: s.walker.yaw, pitch: s.walker.pitch, fires: s.fires };
  }
  drawLive(read = false): FrameResult {
    if (this.sceneKind === 'blockout') {
      return this.drawBlockoutFrame(read);
    }
    const m = this.liveMoment();
    return this.drawMoment(() => m, m.time, 0, read);
  }

  setDiagnostic(name: string | null): { built: boolean; message: string } {
    if (this.sceneKind === 'heavy-test') return this.place.setDiagnostic(name);
    if (name && isPhase3View(name)) {
      this.setPhase3View(name);
      return { built: true, message: `Phase 3 view "${name}" active` };
    }
    if (name === 'colliders') {
      this.blockout?.setStandInsDiagnostic(false);
      this.blockout?.setShowColliders(true);
      return { built: true, message: 'blockout collider wireframes shown' };
    }
    if (name === 'standins') {
      this.blockout?.setShowColliders(false);
      this.blockout?.setStandInsDiagnostic(true);
      return { built: true, message: 'blockout stand-ins highlighted (code staging vs built parts)' };
    }
    this.blockout?.setShowColliders(false);
    this.blockout?.setStandInsDiagnostic(false);
    return { built: name === null, message: name ? `diagnostic "${name}" is not built for blockout` : 'diagnostics cleared' };
  }

  info(): any {
    if (this.sceneKind === 'blockout') {
      return {
        name: this.config.name,
        sceneKind: 'blockout',
        mode: this.mode,
        frameRate: this.format.fps,
        format: { ...this.format },
        tier: this.tier,
        samples: this.config.tiers[this.tier].samples,
        tickRate: this.config.clock.tickHz,
        preset: this.preset,
        seed: this.seed,
        hashes: { ...__DTE_BUILD__ },
        versions: { ...__DTE_VERSIONS__, threeRevision: THREE.REVISION },
        standinsNote: 'Phase 2 grey stand-in blockout of the full route (Areas 1..9 including 4a treasury)',
        extensionsUsed: [...EXTENSIONS_USED],
        gl: this.gl,
        readingTestView: this.readingTestView,
        activePhase3View: this.activePhase3View,
        views: ['msg-bright', 'msg-dark', ...PHASE3_VIEWS],
        messages: this.messageMetrics(),
        state: this.walkSim ? {
          tick: this.walkSim.state.tick,
          areaId: this.walkSim.state.areaId,
          stateId: this.walkSim.state.stateId,
          walker: this.walkSim.state.walker,
        } : null,
        stats: this.blockout?.stats ?? null,
      };
    }
    return {
      name: this.config.name, sceneKind: 'heavy-test', mode: this.mode, frameRate: this.format.fps, format: { ...this.format }, tier: this.tier, samples: this.config.tiers[this.tier].samples,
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
