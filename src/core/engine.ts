// The engine of the scaffold: one renderer (the SDK's, with its own loop stopped and stepped by hand), one scene,
// one sampler, one fixed clock, one state. Every mode and tier draws through drawMoment().
import { setCarriedFlameBurning } from '../hands/nearLightKnee';
import { withDesktopHeldTools, withDesktopJewel, withDesktopMask, withDesktopPrybar, type DesktopHeldMount } from '../hands/desktopPrybar';
import { ensureHeroToolUpgradedInBrowser } from '../hands/heroLoader';
import { DesktopEncounter, isScorpionWardedByTorch } from '../walk/desktopEncounter';
import { SessionEncounter, barTouches } from '../walk/sessionEncounter';
import { SoundEngine, type SoundEngineStatus } from '../audio/soundEngine';
import type { FullWalkState } from '../walk/simulation';
import layoutData from '../../world/layout.json';
import { World } from '@iwsdk/core';
import * as THREE from 'three';
import { PILLARS_TREASURY_STILL_CAMERAS } from '../world/pillarsTreasury/blenderAssets';
import { FixedClock } from './clock';
import { readSubpixelGrid } from './subpixelGrid';
import { installPlayableWebpResolver } from './playableWebp';
import { initKtx2Runtime, setOnKtx2TextureReady } from './ktx2Runtime';
import { installImageFetchRetry } from './imageFetchRetry';
import { isVfxStillView, VFX_STILL_VIEWS } from '../world/shared/vfxStillViews';
import { preinstallEscapeNightShaderHooks } from '../world/escape/nightSky';
import { Sampler, jitterTable, EXTENSIONS_USED, type SampleJitter } from './sampler';
import { applyClayOverrides, createClayMaterials, type ClayMaterials } from './clayMode';
import { sha256Bytes } from './sha256';
import { Simulation, type Input, type WorldState } from '../walk/state';
import { makeTake, momentAt, parseTake, serializeTake, takeHash, type Moment, type Take } from '../capture/take';
import { HeavyTestScene, DIAGNOSTICS, DIAGNOSTICS_BUILT, type TierName } from '../testscene/scene';
import { HEAVY_PRESET, HEAVY_TAKE, HEAVY_VIEW, heavyArena, heavyInitial, heavyViewMoment, heavyWalkInputs } from '../testscene/take';
import { repair, TIERS } from '../capture/presets';
import { BlockoutSceneCore as BlockoutScene } from '../scenes/blockoutCore';
import { installLiveParseSerializer, setSchedulerPresenting, waitResumableTasksIdle } from './deferUpload';
import { yieldNextFrame } from './frameYield';
import { realNowMs } from './realtime';
import {
  CULL_ROOM_AREA_ID,
  CULL_ROOM_BOUNDS,
  createRoomCullStack,
  parseFarRoomCullSwitch,
  type CullBounds,
  type RoomVisibility,
} from '../scene/roomCulling';
import {
  CONSTANT_POINT_LIGHT_TARGET,
  ConstantPointLightPool,
  isDeepInteriorWarmupObject,
  pointLightTargetForVisibility,
  PRE_BRIDGE_MASKED_LIGHT_AREAS,
} from '../scene/lightCulling';
import {
  AREA_ARRIVAL_POINT_LIGHT_COUNTS,
  arrivalPointLightCountForObject,
  BURIAL_K14_WARMUP_AREAS,
  ESCAPE_K14_WARMUP_AREAS,
  EngineWarmupQueue,
  GALLERY_ENV_WARMUP_AREAS,
  isTextureReadyForUpload,
  PILLARS_BRIDGE_K14_WARMUP_AREAS,
  PILLARS_FAR_DOOR_HIDDEN_WARMUP_NAMES,
  PILLARS_FAR_DOOR_WARMUP_AREAS,
  TREASURY_APPROACH_HIDDEN_WARMUP_NAMES,
  TREASURY_APPROACH_WARMUP_AREAS,
  buildEscapeHeroBootWarmupProxies,
  type EngineRoomWarmupSlotRequest,
  type EngineWarmupStats,
} from '../scene/roomWarmup';
import { createGalleryNorthDoorwayScissor } from '../scene/northDoorwayScissor';
import { createDoorwayPortalCuller } from '../scene/doorwayPortalCull';
import { createInstanceFrustumCuller } from '../scene/instanceFrustumCull';
import {
  CARRIED_TORCH_COLOR,
  CARRIED_TORCH_DECAY,
  CARRIED_TORCH_DISTANCE,
  computeStandInTorchPosition,
  evaluateCarriedTorchIntensity,
} from '../scene/carriedTorchByPlace';
import { areaIdAtPosition, floorHeightAt, resolveHorizontalCollision } from '../scenes/colliders';
import { SCORPION_FIGHT_POS, SCORPION_REST_POS, cloneMechanismState, type MechanismState } from '../scenes/mechanisms';
import { LOOK_SAMPLE_TORCHES_LIT } from '../world/gallery/spec';
import { setKingEscapeMode } from '../world/gallery/kings/surface';
import { BRIDGE_FIT_CAMERA } from '../world/bridge/spec';
import { KEYROOM_DOORS, KEYROOM_FIT_CAMERA } from '../world/keyroom/spec';
import { scorpionFitCamera } from '../capture/filmShots';
import { EXTERIOR_ATMOSPHERE_SPEC, applyExteriorAtmosphere } from '../world/exterior/horizonLoader';
import {
  WalkSimulation,
  buildFullRouteScript,
  recordEscapeWalkTake,
  type EscapeTakeSnapshot,
  type WalkScriptCommand,
} from '../walk/simulation';
import {
  buildCampMotionClip,
  buildHumanMotionClip,
  type CampMotionClipBundle,
} from '../perform/performer';
import {
  ALL_TOOL_IDS,
  INITIAL_TOOL_POSITIONS,
  MESSAGE_VISUAL_STYLE,
  pickUpTool,
  stepToolSystem,
  type ToolId,
  type Vec3,
  type WorldMessagePlacement,
} from '../hands/tools';
import {
  FRONT_DOOR_MISSING_DISC_TEXT,
  dropHeldLive,
  formatSessionInteractionPrompt,
  formatSessionPickupMessage,
  handBeltPrompt,
  handTurnPrompt,
  hasHeldBeltTool,
  interactLive,
  isTargetInWalkerView,
  liveInteractionPrompts,
  liveNumbers,
  rampDartSetBackHintPrompts,
  type LiveReach,
  sessionPickupPrompts,
  stepLiveTicks,
  toggleSatchelKeyLive,
  type LiveHand,
  type LiveMoveInput,
} from '../walk/live-step';
import { atWalkEnd, keyHoldAsksRestart, liveRestartPrompts, newRestartHold, sessionAsksRestart, type RestartHold } from '../walk/live-restart';
import {
  applyStuckRescue,
  isSessionRescueInputHeld,
  keyHoldAsksRescue,
  newStuckRescueState,
  observeDoorwayCrossing,
  observeStuckProgress,
  resetStuckRescueState,
  sessionAsksRescue,
  stuckRescueHintPrompts,
  type StuckRescueState,
} from '../walk/stuck-rescue';
import {
  newSessionRigState,
  sessionNumbers,
  sessionRigPose,
  sessionToWorld,
  stepSessionFrame,
  STICK_DEAD_ZONE,
  type SessionFrameResult,
  type SessionRigState,
  type SessionSample,
} from '../walk/session-input';

declare const __DTE_BUILD__: Record<string, string>;
declare const __DTE_VERSIONS__: Record<string, string>;

export type SceneKind = 'blockout' | 'heavy-test';
export type ReadingTestView = 'msg-bright' | 'msg-dark';
export type Phase3ViewName = 'gallery.look' | 'gallery.test' | 'hands.test' | 'scorpion.test';
export type Phase4ViewName = 'camp.test' | 'front.test' | 'ramp.test';

export const PHASE3_VIEWS: readonly Phase3ViewName[] = [
  'gallery.look',
  'gallery.test',
  'hands.test',
  'scorpion.test',
] as const;

export const PHASE4_VIEWS: readonly Phase4ViewName[] = [
  'camp.test',
  'front.test',
  'ramp.test',
] as const;

export function isPhase3View(view: string): view is Phase3ViewName {
  return (PHASE3_VIEWS as readonly string[]).includes(view);
}

export function isPhase4View(view: string): view is Phase4ViewName {
  return (PHASE4_VIEWS as readonly string[]).includes(view);
}

/** Exact Area 1, 2, 3 cameras from world/layout.json for Dig Camp, Tomb Front, and Entry Ramp. */
export const PHASE4_CAMERAS = {
  'camp.test': {
    p: [24.5, 0.15, 56.118] as readonly [number, number, number],
    lookAt: [18.864, -1.329, 47.99] as readonly [number, number, number],
    vfovDeg: 50.0,
  },
  'front.test': {
    p: [0.0, 0.95, 9.4] as readonly [number, number, number],
    lookAt: [0.0, 1.05, 0.55] as readonly [number, number, number],
    vfovDeg: 44.0,
  },
  'ramp.test': {
    p: [-0.095, 1.691, -1.645] as readonly [number, number, number],
    lookAt: [0.681, -0.39, -11.395] as readonly [number, number, number],
    vfovDeg: 45.83,
  },
} as const;

/** Test views of the underground units (`pillars.test`, `treasury.test`, `bridge.test`, `keyroom.test`, `escape.test`). */
export type UnitTestViewName = 'pillars.test' | 'treasury.test' | 'bridge.test' | 'keyroom.test' | 'escape.test';
export const UNIT_TEST_VIEWS: readonly UnitTestViewName[] = [
  'pillars.test',
  'treasury.test',
  'bridge.test',
  'keyroom.test',
  'escape.test',
] as const;
export function isUnitTestView(view: string): view is UnitTestViewName {
  return (UNIT_TEST_VIEWS as readonly string[]).includes(view);
}
/** The cameras of S04, S05, S06, S07, and S12, as world/layout.json gives them. */
export const UNIT_TEST_CAMERAS = {
  'pillars.test': {
    p: [-0.003, -2.114, -27.067] as readonly [number, number, number],
    lookAt: [0.016, -1.109, -37.017] as readonly [number, number, number],
    vfovDeg: 53.27,
  },
  'treasury.test': {
    p: [6, -2.124, -38.004] as readonly [number, number, number],
    lookAt: [13.868, -2.733, -44.146] as readonly [number, number, number],
    vfovDeg: 50,
  },
  'bridge.test': {
    p: [0.023, -1.817, -50.4] as readonly [number, number, number],
    lookAt: [0.006, -2.762, -60.355] as readonly [number, number, number],
    vfovDeg: 29.42,
  },
  'keyroom.test': {
    p: [-0.081, -1.973, -65.749] as readonly [number, number, number],
    lookAt: [-2.651, -2.565, -75.395] as readonly [number, number, number],
    vfovDeg: 48.59,
  },
  'escape.test': {
    p: [0.023, -1.479, -105.392] as readonly [number, number, number],
    lookAt: [-0.052, -1.542, -95.393] as readonly [number, number, number],
    vfovDeg: 57.59,
  },
} as const;
/** How far the spiked slab is down in S07 (config/showcase.json, keyroom.test). */
export const KEYROOM_TEST_CEILING_DROP_M = 0.7;

/** Exact Area 7 cameras from world/layout.json for Phase 3 Review Stop 1. */
export const PHASE3_GALLERY_CAMERAS = {
  'gallery.look': {
    p: [0.0, -2.014, -71.277] as readonly [number, number, number],
    lookAt: [0.0, -0.918, -81.217] as readonly [number, number, number],
    vfovDeg: 61.84,
  },
  'gallery.test': {
    p: [-0.023, -1.479, -70.308] as readonly [number, number, number],
    lookAt: [0.052, -1.542, -80.307] as readonly [number, number, number],
    vfovDeg: 57.59,
  },
} as const;

/**
 * Walker's stills of the corridors kit (src/world/corridors): eye height 1.65 m above the floor of world/layout.json.
 * `corridors.pillars` looks back from the hall's aisle at the foot of the ramp (left of the sun shaft); `corridors.gallery` looks from the
 * gallery's end at the doorway to the burial chamber.
 */
export const CORRIDORS_VIEWS = {
  'corridors.pillars': { p: [-1.4, -1.85, -33.6], lookAt: [0.2, -0.7, -28.25], vfovDeg: 68, areaId: '4' },
  'corridors.gallery': { p: [0.5, -1.85, -101.0], lookAt: [0.0, -2.3, -104.9], vfovDeg: 50, areaId: '7' },
} as const;
export type CorridorsViewName = keyof typeof CORRIDORS_VIEWS;

/** `ramp.s03`: the camera of picture P03 (S03) in world/layout.json, Area 3. In work (pipeline/blender/ramp). */
export const RAMP_S03_VIEW = 'ramp.s03';
export const RAMP_S03_CAMERA = {
  p: [-0.095, 1.691, -1.645] as readonly [number, number, number],
  lookAt: [0.681, -0.39, -11.395] as readonly [number, number, number],
  vfovDeg: 45.83,
} as const;
export const RAMP_S03_EXPOSURE = 1.0;
export const RAMP_S03_FOG = { color: 0x1a140c, density: 0.012 } as const;

/** Phase 4 test view of the burial chamber: the camera of S10 in world/layout.json (area 8, picture P10). */
export const BURIAL_TEST_VIEW = 'burial.test' as const;
export const BURIAL_TEST_CAMERA = {
  p: [0.0, -1.85, -105.5] as readonly [number, number, number],
  lookAt: [0.0, -2.05, -112.5] as readonly [number, number, number],
  vfovDeg: 43.94,
} as const;

/**
 * The walker's still of the same unit (kit/04-LOOK.md: the same place in plan, the same heading, at walk eye height):
 * S10's camera is a raised view, 3.1 m above the floor, and looks over the lintel of the 2.6 m doorway.
 */
export const BURIAL_WALKER_VIEW = 'burial.walker' as const;
export const BURIAL_WALKER_CAMERA = {
  p: [-0.01, -1.85, -102.839] as readonly [number, number, number],
  lookAt: [0.035, -2.3, -112.593] as readonly [number, number, number],
  vfovDeg: 43.94,
} as const;

export const PHASE3_CARRIED_TORCH_OFFSET: readonly [number, number, number] = [-0.35, 0.15, -0.55];
export const PHASE3_STILL_TICK = 120;

const GALLERY_KING_FRONT_FILL = 1210 / 1530;
const GALLERY_KING_FRONT_FOV_DEG = 50;

/**
 * Level straight-ahead camera for any named gallery king (`king1`..`king8`), derived from
 * `world/layout.json` and the live scene object's world bounding box (no layout numbers typed in).
 */
export function galleryKingFrontCamera(
  kingId: string,
  scene?: THREE.Object3D | null,
): { eye: [number, number, number]; target: [number, number, number]; fov: number } {
  const numMatch = /^king(\d+)$/i.exec(kingId.trim());
  if (!numMatch) throw new Error(`galleryKingFrontCamera: unknown king id "${kingId}"`);
  const kingNum = Number(numMatch[1]);
  const areas = (layoutData as unknown as {
    areas: Array<{
      unit?: string;
      solids: Array<{
        name: string;
        kind?: string;
        centre: [number, number, number];
        size: [number, number, number];
      }>;
    }>;
  }).areas;
  const galleryArea = areas.find((a) => a.unit === 'gallery');
  if (!galleryArea) throw new Error('galleryKingFrontCamera: gallery area missing from world/layout.json');
  const floorSolid = galleryArea.solids.find((s) => s.kind === 'floor');
  if (!floorSolid) throw new Error('galleryKingFrontCamera: gallery floor missing from world/layout.json');
  const aisleCentreX = floorSolid.centre[0];
  const kingPattern = new RegExp(`:\\s*King\\s+${kingNum}\\b`);
  const kingSolid = galleryArea.solids.find((s) => s.kind === 'statue' && kingPattern.test(s.name));
  if (!kingSolid) throw new Error(`galleryKingFrontCamera: King ${kingNum} missing from world/layout.json`);

  let midX = kingSolid.centre[0];
  let midY = kingSolid.centre[1];
  let midZ = kingSolid.centre[2];
  let height = kingSolid.size[1];

  const key = `king${kingNum}`;
  const kingObj = scene?.getObjectByName(`gallery_built_${key}`) ?? scene?.getObjectByName(`bay1_${key}`) ?? null;
  if (kingObj) {
    kingObj.updateWorldMatrix(true, true);
    const box = new THREE.Box3().setFromObject(kingObj);
    if (!box.isEmpty()) {
      midX = (box.min.x + box.max.x) * 0.5;
      midY = (box.min.y + box.max.y) * 0.5;
      midZ = (box.min.z + box.max.z) * 0.5;
      height = box.max.y - box.min.y;
    }
  }

  const facingX = midX >= aisleCentreX ? -1 : 1;
  const distance = height / (2 * GALLERY_KING_FRONT_FILL * Math.tan((GALLERY_KING_FRONT_FOV_DEG * Math.PI) / 360));
  return {
    eye: [midX + facingX * distance, midY, midZ],
    target: [midX, midY, midZ],
    fov: GALLERY_KING_FRONT_FOV_DEG,
  };
}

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

export type { LiveMoveInput } from '../walk/live-step';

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

/** What a session's draw blends between two ticks: where the floor space stands, and each moving thing's progress. */
interface SessionDrawn { x: number; y: number; z: number; yaw: number; progress: Record<string, number> }

const SESSION_LINEAR_FOG_MARKER = '// dte-session-linear-fog';

/**
 * Ruling 538ko Step A: in headset sessions (`TONE_MAPPING` defined via `CustomToneMapping`),
 * mix `scene.fog` in linear working space before tone mapping and suppress the post-colorspace
 * `fog_fragment` pass so fog is not applied twice or in sRGB space. Desktop (`NoToneMapping`)
 * leaves `TONE_MAPPING` undefined and runs the unmodified Three.js path (0 px diff).
 */
export function installSessionLinearFogChunks(): void {
  if (!THREE.ShaderChunk.tonemapping_fragment.includes(SESSION_LINEAR_FOG_MARKER)) {
    const linearFogBeforeToneMapping = `${SESSION_LINEAR_FOG_MARKER}
#if defined( TONE_MAPPING )
\t#ifdef USE_FOG
\t\t#ifdef FOG_EXP2
\t\t\tfloat dteFogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
\t\t#else
\t\t\tfloat dteFogFactor = smoothstep( fogNear, fogFar, vFogDepth );
\t\t#endif
\t\tvec3 dteFogLinear = mix(
\t\t\tfogColor / 12.92,
\t\t\tpow( max( ( fogColor + 0.055 ) / 1.055, vec3( 0.0 ) ), vec3( 2.4 ) ),
\t\t\tstep( vec3( 0.04045 ), fogColor )
\t\t);
\t\tgl_FragColor.rgb = mix( gl_FragColor.rgb, dteFogLinear, dteFogFactor );
\t#endif
\tgl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`;
    const patchedTm = THREE.ShaderChunk.tonemapping_fragment.replace(
      '#if defined( TONE_MAPPING )\n\tgl_FragColor.rgb = toneMapping( gl_FragColor.rgb );\n#endif',
      linearFogBeforeToneMapping,
    );
    if (!patchedTm.includes(SESSION_LINEAR_FOG_MARKER)) {
      throw new Error('Session linear-fog tonemapping_fragment patch failed to match Three.js source');
    }
    THREE.ShaderChunk.tonemapping_fragment = patchedTm;
  }

  if (!THREE.ShaderChunk.fog_fragment.includes(SESSION_LINEAR_FOG_MARKER)) {
    THREE.ShaderChunk.fog_fragment = `${SESSION_LINEAR_FOG_MARKER}\n#if !defined( TONE_MAPPING )\n${THREE.ShaderChunk.fog_fragment}\n#endif`;
  }
}

const ESCAPE_LINEAR_WARMUP_FOG = new THREE.Fog(0x07090f, 12, 120);
const STEREO_WARMUP_W = 1;
const STEREO_WARMUP_H = 1;

function createStereoWarmupTarget(r: THREE.WebGLRenderer): THREE.WebGLRenderTarget | null {
  if (typeof r.setRenderTarget !== 'function') return null;
  const gl = typeof r.getContext === 'function' ? r.getContext() : null;
  const attrs = gl && typeof gl.getContextAttributes === 'function' ? gl.getContextAttributes() : null;
  const antialias = attrs?.antialias ?? true;
  const depth = attrs?.depth ?? true;
  const stencil = attrs?.stencil ?? false;
  let samples = 0;
  if (antialias && r.capabilities?.isWebGL2 !== false) {
    const capMax = (r.capabilities as { maxSamples?: number } | undefined)?.maxSamples;
    const maxSamples = typeof capMax === 'number' ? capMax : 4;
    samples = Math.min(4, Math.max(0, maxSamples));
  }
  const rt = new THREE.WebGLRenderTarget(STEREO_WARMUP_W, STEREO_WARMUP_H, {
    format: THREE.RGBAFormat,
    type: THREE.UnsignedByteType,
    colorSpace: (r.outputColorSpace || THREE.SRGBColorSpace) as THREE.ColorSpace,
    depthBuffer: depth,
    stencilBuffer: stencil,
    samples,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    generateMipmaps: false,
  });
  // Mark as XR render target so Three.js WebGLPrograms keeps the exact headset toneMapping
  // and SRGB outputColorSpace instead of compiling a duplicate linear/NoToneMapping shader set.
  (rt as { isXRRenderTarget?: boolean }).isXRRenderTarget = true;
  return rt;
}

function isHiddenInSubtree(obj: THREE.Object3D, stopAt: THREE.Object3D): boolean {
  if (obj.layers.mask === 0) return true;
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (!cur.visible) return true;
    if (cur === stopAt) break;
    cur = cur.parent;
  }
  return false;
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
  private escapeTakeSnapshots: EscapeTakeSnapshot[] = [];
  lastPixels: Uint8Array = new Uint8Array(0);
  last: FrameResult | null = null;
  versions: Record<string, string> = {};
  gl: { renderer: string; maxTextureSize: number } = { renderer: '', maxTextureSize: 0 };
  readingTestView: ReadingTestView | null = null;
  activePhase3View: Phase3ViewName | null = null;
  /** Ruling 538nr: the walk tick the units were last stepped for in live play (syncBlockoutVisuals). */
  private liveSteppedTick = -1;
  /** True while a film frame syncs the scene: the film keeps its own time whatever the page's mode. */
  private filmFrameSync = false;
  private readingTestMessages: WorldMessagePlacement[] = [];
  private readingTestCamera: { pos: Vec3; yaw: number; pitch: number } | null = null;
  private customCamera: { pos: [number, number, number]; lookAt: [number, number, number]; vfovDeg?: number } | null = null;
  private carriedTorchLight: THREE.PointLight | null = null;
  private carriedTorchActive = false;
  private readonly liveTorchWorldPos = new THREE.Vector3();
  private readonly torchLightLocalPos = new THREE.Vector3(0, 0.305, 0);
  private readonly desktopEncounter = new DesktopEncounter();
  private readonly sessionEncounter = new SessionEncounter();
  private readonly soundEngine: SoundEngine | null;
  private lastSoundState: FullWalkState | null = null;
  /** The two reaches of config walk.reach, read once with the rest of the live numbers; the prompts ask with them. */
  private readonly liveReach: LiveReach;
  private mountedToolsInHands = false;
  private clayMaterials: ClayMaterials | null = null;
  private clayDrawActive = false;
  private sessionRig: THREE.Group | null = null;
  private sessionState: SessionRigState | null = null;
  private sessionInputKind: 'controller' | 'hand' = 'controller';
  private sessionHeadHeightM: number | null = null;
  private handTurnPromptShown = false;
  private handTurnPromptRemainingTicks = 0;
  private handBeltPromptShown = false;
  private handBeltPromptRemainingTicks = 0;
  private sessionCount = { frames: 0, steppedFrames: 0, ticks: 0 };
  private sessionQueue = 0;
  private sessionPerFrame = 1;
  private sessionWaits: Array<() => void> = [];
  private sessionActions: Array<{ tick: number } & SessionFrameResult['actions'][number]> = [];
  private sessionTrace: string[] = [];
  // The session's draw between ticks: the floor space and the moving things of the last two ticks, blended.
  private sessionPrev: SessionDrawn | null = null;
  private sessionCur: SessionDrawn | null = null;
  private sessionAlpha = 1;
  // A test's paced frames: the frame times of a display of `hz`, made by the test, never read from a clock.
  private sessionBlendDrawn = false;
  /** The moving things' numbers the last session frame was drawn from: the state's own, or blended between two ticks. */
  private sessionDrawnMech: unknown = null;
  /** The walker's option of a smooth turn (walk.turn), when a test has switched it; null: as the config has it. */
  private sessionTurnMode: 'snap' | 'smooth' | null = null;
  private sessionPace: { clock: FixedClock; hz: number; frame: number; left: number; blend: boolean } | null = null;
  private sessionDrawTrace: Array<{ ticks: number; alpha: number; x: number; y: number; z: number; yaw: number; eyeX: number; eyeZ: number; doorY: number | null; things: Record<string, number | null> }> = [];
  private handsMotionPhaseS = 0;
  private autopilotQueue: WalkScriptCommand[] = [];
  private autopilotWaitTicks = 0;
  private performerClip: CampMotionClipBundle | null = null;
  private performerTick = 0;
  private jitters: SampleJitter[] = [];
  // Order 368 + 369: Post-Enter-VR sliced pre-upload queue for culled interior rooms (Areas 3–6, 8),
  // Gallery initial 6-face envCapture, queued Gallery arch light-layer pictures, and post-envCapture
  // Area 7 Gallery PSO/near-LOD pre-upload so Enter VR stays fast (~177 timing) while all 5 Order 353
  // event moments and keyroom_unlocked stay at 0 uploads and 0 PSO/shader recompiles.
  private deferredEventTexQueue: THREE.Texture[] = [];
  private deferredEventTexIndex = 0;
  private deferredEventMeshQueue: Array<{ root: THREE.Object3D; mesh: THREE.Object3D; force?: boolean }> = [];
  private deferredEventMeshIndex = 0;
  private deferredGalleryScheduled = false;
  private deferredGalleryEnvPending = false;
  private deferredGalleryLightSumPending = false;
  private deferredGalleryPostEnvPending = false;
  private deferredGalleryPostEnvQueue: THREE.Object3D[] = [];
  private deferredGalleryPostEnvIndex = 0;
  private deferredEventCooldown = 0;
  private deferredGalleryWarmupCam: THREE.Camera | null = null;
  private postEntryEnqueuedMeshes = new WeakSet<THREE.Object3D>();
  private postEntryEnqueuedTextures = new WeakSet<THREE.Texture>();
  private deferredCompiledMaterials = new WeakMap<THREE.Material, string>();
  // Order 392: Track meshes/textures actually warmed by deferred slices, plus a dedicated
  // Key Room (Area 6) pre-approach warm-up that runs ahead of the blade-bridge crossing end
  // (z <= -50 or standing in bridge) so Area 6 textures, VBOs, lights, and 4x-MSAA PSOs are
  // hot before the player reaches the key-room approach even if layers.mask !== 0.
  private deferredWarmedMeshes = new WeakSet<THREE.Object3D>();
  private deferredUploadedTextures = new WeakSet<THREE.Texture>();
  private keyroomBridgeWarmupQueued = false;
  private keyroomBridgeWarmupDone = false;
  private keyroomWarmupTexQueue: THREE.Texture[] = [];
  private keyroomWarmupTexIndex = 0;
  private keyroomWarmupMeshQueue: THREE.Object3D[] = [];
  private keyroomWarmupMeshIndex = 0;
  private keyroomWarmupCam: THREE.Camera | null = null;
  // Order 400: Sliced pre-warmers for the night escape (escape start + night canyon mouth).
  private escapeStartWarmupQueued = false;
  private escapeStartWarmupDone = false;
  private escapeStartWarmupTexQueue: THREE.Texture[] = [];
  private escapeStartWarmupTexIndex = 0;
  private escapeStartWarmupMeshQueue: THREE.Object3D[] = [];
  private escapeStartWarmupMeshIndex = 0;
  private escapeStartWarmupCam: THREE.Camera | null = null;
  private escapeStartWarmedKeys = new Set<string>();
  private escapeNightCanyonWarmedMeshes = new WeakSet<THREE.Object3D>();
  private escapeNightCanyonWarmupQueued = false;
  private escapeNightCanyonWarmupDone = false;
  private escapeNightCanyonTexQueue: THREE.Texture[] = [];
  private escapeNightCanyonTexIndex = 0;
  private escapeNightCanyonMeshQueue: Array<{ root: THREE.Object3D; mesh: THREE.Object3D }> = [];
  private escapeNightCanyonMeshIndex = 0;
  private escapeNightCanyonWarmupCam: THREE.Camera | null = null;
  private escapeNightCanyonWarmupFog: THREE.Fog | null = null;
  // Order 401: Dedicated Tomb Front seal / open doorway / Entry Ramp / through-doorway Pillars
  // pre-approach warm-up that runs while approaching the Tomb Front (z <= 26 or standing in 'front'/'ramp')
  // so everything revealed when the seal opens is hot before tombDoorOpenProgress > 0.
  private tombSealWarmupQueued = false;
  private tombSealWarmupDone = false;
  private tombSealWarmupTexQueue: THREE.Texture[] = [];
  private tombSealWarmupTexIndex = 0;
  private tombSealWarmupMeshQueue: Array<{ root: THREE.Object3D; mesh: THREE.Object3D }> = [];
  private tombSealWarmupMeshIndex = 0;
  private tombSealWarmupCam: THREE.Camera | null = null;
  // Order 398: Dedicated Scorpion fight & defeat warm-up during the Gallery approach
  // (z <= -62 or standing in keyroom/gallery) so scorpion hero meshes, scorpion_contact_shadow
  // (dust/haze shader + atlas), fight cue sprites, Gallery far-bay dust/lights, and Burial
  // Door-5 defeat meshes are all hot in 4x-MSAA before emergence, strikes, and defeat.
  private scorpionWarmupStage: 0 | 1 | 2 | 3 = 0;
  private scorpionStageQueued = false;
  private scorpionPromptsWarmed = false;
  private scorpionWarmupTexQueue: THREE.Texture[] = [];
  private scorpionWarmupTexIndex = 0;
  private scorpionWarmupMeshQueue: Array<{ root: THREE.Object3D; mesh: THREE.Object3D; camKind: 'fight' | 'defeat' }> = [];
  private scorpionWarmupMeshIndex = 0;
  private scorpionFightWarmupCam: THREE.Camera | null = null;
  private burialDefeatWarmupCam: THREE.Camera | null = null;
  // Order 386: Compact 1x1 4x-MSAA XR warmup render target shared between
  // pre-Enter-VR non-deferred target warm-ups and post-Enter-VR sliced deferred warm-ups so
  // every material compiles its 4x-MSAA GPU PSO on a cold shader cache without the 135 s wait.
  private stereoWarmupRt: THREE.WebGLRenderTarget | null = null;
  // Order 393: per-mesh+material dedup & aimed cameras for Pillars oil-lit and Burial unlocked
  // 4x-MSAA XR pre-warming (Phase 5 of stepDeferredEventWarmup + late-load catch-up).
  private order393WarmedKeys = new Set<string>();
  private order393WarmedTex = new WeakSet<THREE.Texture>();
  private order393PillarsCam: THREE.Camera | null = null;
  private order393BurialCam: THREE.Camera | null = null;
  // Order 402: Event-pause gate & frame-budget guard so post-entry warm-up slices never land
  // on active gameplay events or overlap with engineWarmup compileAsync slices.
  private lastWarmupEventSig = '';
  private warmupEventHoldFrames = 0;
  private lastEngineWarmupActiveToken = -100;
  private lastSessionRenderMs = 0;
  // Order 402: Non-blocking 2-stage compileAsync -> 4x-MSAA draw gate for in-play preuploadMeshSlice
  // so no deferred warm-up slice ever blocks the main thread in synchronous gl.getProgramParameter.
  private pendingSliceCompile: {
    root: THREE.Object3D;
    meshes: THREE.Object3D[];
    cam: THREE.Camera;
    overrideFog?: THREE.Fog | null;
    waitFrames: number;
    maxWaitFrames: number;
    compiledAtMs: number;
    ready: boolean;
  } | null = null;
  // Order 395: Scratch objects for zero-allocation out-of-view hand culling in placeSessionHands.
  private readonly handCullHeadFwd = new THREE.Vector3();
  private readonly handCullDelta = new THREE.Vector3();
  private readonly handCullHeadQuat = new THREE.Quaternion();

  constructor(config: any, opts: { seed: number; preset: string; mode: string; tier: TierName; scene?: SceneKind }) {
    this.config = config;
    this.liveReach = liveNumbers(config);
    this.seed = opts.seed;
    this.preset = opts.preset;
    this.mode = opts.mode;
    this.tier = opts.tier;
    this.sceneKind = opts.scene ?? 'blockout';
    this.format = { ...config.formats.preview };
    this.clock = new FixedClock(config.clock);
    this.soundEngine = opts.mode === 'live' ? new SoundEngine({ seed: opts.seed, enabled: true }) : null;
    installPlayableWebpResolver(this.mode);
    installImageFetchRetry();
  }

  async init(container: HTMLElement): Promise<void> {
    this.world = await World.create(container as HTMLDivElement, { xr: false, features: { locomotion: false, grabbing: false, physics: false, sceneUnderstanding: false, spatialUI: false } } as any);
    const r: THREE.WebGLRenderer = this.world.renderer;
    r.setOpaqueSort((await import('./stableOpaqueSort')).stableOpaqueSort); // Order 495dw: opaque draw order by the recorded list, the same on every page load
    r.setAnimationLoop(null); // the fixed clock steps the world; the SDK's own loop is stopped
    r.setPixelRatio(1);
    r.toneMapping = THREE.NoToneMapping;
    // The session's grade: the sampler's own curve (sampler.ts GRADE), in three's custom tone-mapping slot.
    const patchedToneMapping = THREE.ShaderChunk.tonemapping_pars_fragment.replace(
      'vec3 CustomToneMapping( vec3 color ) { return color; }',
      'vec3 CustomToneMapping( vec3 color ) { color *= toneMappingExposure; return clamp( ( color * ( 2.51 * color + 0.03 ) ) / ( color * ( 2.43 * color + 0.59 ) + 0.14 ), 0.0, 1.0 ); }',
    );
    if (patchedToneMapping.includes('{ return color; }')) {
      throw new Error('CustomToneMapping shader chunk patch failed to match Three.js source');
    }
    THREE.ShaderChunk.tonemapping_pars_fragment = patchedToneMapping;
    installSessionLinearFogChunks();
    r.shadowMap.type = THREE.PCFShadowMap;
    r.setClearColor(0x000000, 1);
    this.renderer = r;
    const gl = r.getContext() as WebGL2RenderingContext;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info'); // read for info() only; nothing is drawn with it
    this.gl = { renderer: dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : String(gl.getParameter(gl.RENDERER)), maxTextureSize: gl.getParameter(gl.MAX_TEXTURE_SIZE) };
    readSubpixelGrid(gl);
    initKtx2Runtime(r, this.mode);
    if (this.mode === 'live') {
      setOnKtx2TextureReady((tex) => {
        if (this.inSession) this.engineWarmup.enqueueTextureUpload(tex);
      });
    }
    this.sampler = new Sampler(r);

    if (this.sceneKind === 'heavy-test') {
      this.scene.background = new THREE.Color(0, 0, 0);
      this.place = new HeavyTestScene(this.config, this.seed, this.gl.maxTextureSize);
      this.scene.add(this.place.root);
      this.camera.near = 0.05; this.camera.far = 120;
      this.sampler.exposure = this.place.exposure;
    } else {
      this.scene.background = new THREE.Color(0xdca56c);
      if (this.mode === 'live') {
        const forceCheckShaderErrors =
          typeof window !== 'undefined' &&
          new URLSearchParams(window.location.search).get('checkShaderErrors') === '1';
        r.debug.checkShaderErrors = forceCheckShaderErrors;
        installLiveParseSerializer();
      }
      const roomCullStack = createRoomCullStack<THREE.Camera>((camera) => this.cullRoomsFor(camera));
      this.blockout = new BlockoutScene(
        this.seed,
        this.tier,
        this.mode === 'live',
        this.mode === 'live'
          ? (obj: THREE.Object3D) => {
              if (typeof window === 'undefined') return Promise.resolve();
              // Under the initial #loading screen (before the continuous frame loop starts after
              // firstCampReady), compile Camp boot assets directly so #loading never stalls waiting
              // for a second frame. Every post-boot deferred unit (warmupFrameToken >= 2) goes
              // through the single serialized engine-loop warm-up queue.
              if (this.warmupFrameToken <= 1) {
                if (typeof r.compileAsync === 'function') {
                  return r.compileAsync(obj, this.camera, this.scene).then(() => undefined, () => undefined);
                }
                return Promise.resolve();
              }
              // During pre-headset full-area preparation (before the player enters a session),
              // skip the redundant desktop NoToneMapping compile here and record the object so
              // warmupHeadsetAllAreas() compiles it once in headset CustomToneMapping state, or
              // beginSession() immediately enqueues it for sliced per-frame warming if the player
              // enters VR early (Order 215).
              if (this.headsetPrewarmActive && !this.inSession) {
                this.builtDuringPrewarm.push(obj);
                return Promise.resolve();
              }
              return this.enqueueDeferredWarmup(obj, roomCullStack);
            }
          : undefined,
      );
      if (this.mode !== 'live') {
        await this.blockout.loadAllInteriorAreas();
      }
      this.scene.add(this.blockout.root);
      this.pointLightPool = new ConstantPointLightPool(this.scene);
      // Rooms that cannot be seen from where the eye stands are left out of the drawing (lights stay).
      // Track nested renders (e.g. a CubeCamera capture fired mid-frame) so the outer camera's culling is restored
      // immediately when the inner render finishes, before the outer pass draws its remaining meshes.
      this.scene.onBeforeRender = (renderer, _scene, camera) => {
        roomCullStack.onBeforeRender(camera);
        if (roomCullStack.depth() === 1) {
          this.blockout?.pumpBurialEscapeTextureUpload(renderer);
        }
      };
      this.blockout.campUnit.installSceneHook();
      this.scene.onAfterRender = () => {
        roomCullStack.onAfterRender();
        if (roomCullStack.depth() === 0) {
          this.pointLightPool?.restore();
        }
      };
      this.camera.near = 0.05; this.camera.far = 360;
      this.sampler.exposure = 1.0;
      // Mount torch_carried_light directly on blockout.root once at live-mode init time so hiding tool_torch
      // on desktop pickup never hides the light or mutates active point-light counts.
      if (this.mode === 'live') {
        this.blockout.root.add(this.blockout.carriedLight);
        this.syncCarriedTorchLightWorldPosition();
      }
    }

    this.setTier(this.tier);
    const fillWindow = this.mode === 'live' || this.mode === 'autopilot';
    const initW = fillWindow && container.clientWidth >= 16 ? container.clientWidth : this.format.width;
    const initH = fillWindow && container.clientHeight >= 16 ? container.clientHeight : this.format.height;
    this.setFormat(initW, initH, this.format.fps);
    this.reset();
    if (this.blockout && this.mode === 'live') {
      this.placeBlockoutCamera();
      this.camera.updateMatrixWorld(true);
      this.cullRoomsFor(this.camera);
      const visibleAreaIds = new Set(
        (this.lastRoomVisibility?.visible ?? []).map((roomId) => CULL_ROOM_AREA_ID[roomId]),
      );
      const detached: Array<{ group: THREE.Object3D; parent: THREE.Object3D }> = [];
      for (const [areaId, area] of this.blockout.areas.entries()) {
        if (!visibleAreaIds.has(areaId) && area.group.parent) {
          detached.push({ group: area.group, parent: area.group.parent });
          area.group.parent.remove(area.group);
        }
      }
      r.compile(this.scene, this.camera);
      this.pointLightPool?.restore();
      for (const { group, parent } of detached) parent.add(group);
    } else {
      if (this.blockout) {
        this.cullRoomsFor(this.camera);
        r.compile(this.scene, this.camera);
        this.pointLightPool?.restore();
      } else {
        r.compile(this.scene, this.camera);
      }
    }
  }

  /**
   * Pre-compiles Dig Camp / Tomb Front / Exterior / Hands / Tools shaders and uploads their GPU
   * textures for the live WebXR headset render state (direct sRGB framebuffer, CustomToneMapping,
   * K=14 point lights, visible hands) while `#loading` is still up, so clicking Enter VR never
   * hits a multi-second shader-compile stall on the first headset frame.
   */
  warmupHeadsetBoot(): void {
    if (!this.blockout || this.mode !== 'live' || this.inSession) return;
    const r = this.renderer;
    this.placeBlockoutCamera();
    this.camera.updateMatrixWorld(true);
    this.cullRoomsFor(this.camera);
    const visibleAreaIds = new Set(
      (this.lastRoomVisibility?.visible ?? []).map((roomId) => CULL_ROOM_AREA_ID[roomId]),
    );
    const detached: Array<{ group: THREE.Object3D; parent: THREE.Object3D }> = [];
    for (const [areaId, area] of this.blockout.areas.entries()) {
      if (!visibleAreaIds.has(areaId) && area.group.parent) {
        detached.push({ group: area.group, parent: area.group.parent });
        area.group.parent.remove(area.group);
      }
    }
    const savedVis: Array<{ obj: THREE.Object3D; visible: boolean }> = [];
    const showTemp = (obj: THREE.Object3D | null | undefined) => {
      if (!obj || obj.visible) return;
      savedVis.push({ obj, visible: obj.visible });
      obj.visible = true;
    };
    showTemp(this.blockout.handsPair.root);
    showTemp(this.blockout.handsPair.left.root);
    showTemp(this.blockout.handsPair.right.root);
    showTemp(this.blockout.waistGearGroup);
    showTemp(this.blockout.toolsGroup);
    for (const id of ['torch', 'prybar', 'disc', 'brush'] as const) {
      showTemp(this.blockout.toolMeshes.get(id));
    }

    const prevToneMapping = r.toneMapping;
    const prevExposure = r.toneMappingExposure;
    const prevTarget = r.getRenderTarget();
    const gradeOff =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('sessionGrade') === '0';
    try {
      // Order 251: install byte-identical blend=0 night-escape shader hooks on exterior materials
      // before initial boot compile so Night Escape activation never invalidates compiled shaders.
      preinstallEscapeNightShaderHooks(this.scene);
      r.setRenderTarget(null);
      r.toneMapping = gradeOff ? THREE.NoToneMapping : THREE.CustomToneMapping;
      r.toneMappingExposure = this.sampler.exposure;
      r.compile(this.scene, this.camera);
      // Order 240: pre-compile PMREMGenerator shaders behind #loading so entering Hall of Pillars
      // after an early Enter VR never triggers a synchronous multi-shader PMREM compile mid-session.
      this.engineWarmup.prelinkPmrem(r);
      // Order 250/251/252: pre-compile heavy Escape/Burial/Key Room hero proxies (including burial_mummy_mat
      // linen-weave shader) and boot-present offscreen cube-face materials behind #loading at K=14.
      // Keep bootWarmupProxies alive on Engine (instead of disposing immediately) so Three.js keeps
      // their compiled WebGLPrograms in its program cache and never calls gl.deleteProgram mid-boot.
      const prevBootFog = this.scene.fog;
      this.bootWarmupProxies?.dispose();
      const bootProxies = buildEscapeHeroBootWarmupProxies();
      this.bootWarmupProxies = bootProxies;
      try {
        this.applyPointLightCullingFor(this.camera, CONSTANT_POINT_LIGHT_TARGET, true);
        // Main XR direct-framebuffer variants (current linear fog + null interior fog).
        // Keep the linear-fog pass for Burial dais rim and mummy proxies too: Order 270 measured
        // that those exact 3 linear-fog variants (bowl fpeum53, holder fm71vw1, burial_mummy_mat
        // f46kbd5) are what Pillars mirrors_aligned and burial_lid_open link in XR.
        for (const proxy of bootProxies.meshes) {
          r.compile(proxy, this.camera, this.scene);
        }
        this.scene.fog = null;
        for (const proxy of bootProxies.meshes) {
          r.compile(proxy, this.camera, this.scene);
        }
        // Offscreen NoToneMapping cube-face variants (Gallery zoneCubeTarget)
        this.engineWarmup.prelinkBootOffscreenTargets(r, this.scene, this.camera, bootProxies.meshes);
      } catch {
        // Non-fatal: Three.js falls back to first-draw compile.
      } finally {
        this.scene.fog = prevBootFog;
        r.setRenderTarget(null);
        r.toneMapping = gradeOff ? THREE.NoToneMapping : THREE.CustomToneMapping;
        this.pointLightPool?.restore();
      }
      // One hidden direct-framebuffer draw behind #loading warms BackgroundCubeMaterial and
      // forces driver PSO/JIT specialization before Enter VR is enabled; drawDesktopLivePaced()
      // immediately overwrites the canvas before clearLoading().
      r.render(this.scene, this.camera);
      if (typeof r.initTexture === 'function') {
        const uploaded = new Set<THREE.Texture>();
        const uploadMat = (mat: THREE.Material) => {
          for (const val of Object.values(mat as unknown as Record<string, unknown>)) {
            if (val && typeof val === 'object' && (val as THREE.Texture).isTexture) {
              const tex = val as THREE.Texture;
              if (isTextureReadyForUpload(tex) && !uploaded.has(tex)) {
                uploaded.add(tex);
                try { r.initTexture(tex); } catch { /* ignore unsupported texture types */ }
              }
            }
          }
          const uniforms = (mat as THREE.ShaderMaterial).uniforms;
          if (uniforms && typeof uniforms === 'object') {
            for (const u of Object.values(uniforms)) {
              const val = u?.value;
              if (val && typeof val === 'object' && (val as THREE.Texture).isTexture) {
                const tex = val as THREE.Texture;
                if (isTextureReadyForUpload(tex) && !uploaded.has(tex)) {
                  uploaded.add(tex);
                  try { r.initTexture(tex); } catch { /* ignore unsupported texture types */ }
                }
              }
            }
          }
        };
        this.scene.traverseVisible((obj) => {
          const mesh = obj as THREE.Mesh;
          if (!mesh.material) return;
          if (Array.isArray(mesh.material)) {
            for (const m of mesh.material) if (m) uploadMat(m);
          } else {
            uploadMat(mesh.material);
          }
        });
      }
    } finally {
      r.toneMapping = prevToneMapping;
      r.toneMappingExposure = prevExposure;
      r.setRenderTarget(prevTarget);
      for (let i = savedVis.length - 1; i >= 0; i--) {
        savedVis[i].obj.visible = savedVis[i].visible;
      }
      this.pointLightPool?.restore();
      for (const { group, parent } of detached) parent.add(group);
    }
  }

  /** True while pre-headset full-area prep is building deferred areas behind the Enter VR card. */
  private headsetPrewarmActive = false;
  /** True once warmupHeadsetAllAreas() finished linking all areas before Enter VR (Order 326). */
  private headsetAllAreasWarmed = false;
  private headsetWarmedObjects = new WeakSet<THREE.Object3D>();
  private builtDuringPrewarm: THREE.Object3D[] = [];
  private bootWarmupProxies: { meshes: THREE.Object3D[]; dispose: () => void } | null = null;
  private roomCullStackRef: { depth(): number } | null = null;

  private enqueueDeferredWarmup(
    obj: THREE.Object3D,
    cullStack?: { depth(): number } | null,
  ): Promise<void> {
    if (cullStack) this.roomCullStackRef = cullStack;
    const stack = cullStack ?? this.roomCullStackRef;
    // Ruling 538xh (Job 494zd): default fixed K=14 builds every deferred warm-up at 14;
    // setting the fixedLights URL param to 0 restores the 125th per-room arrival light counts.
    const arrivalLights = this.fixedLights
      ? CONSTANT_POINT_LIGHT_TARGET
      : arrivalPointLightCountForObject(obj) ??
        (isDeepInteriorWarmupObject(obj) ? CONSTANT_POINT_LIGHT_TARGET : null);
    const baseBatch = this.inSession ? 1 : 4;
    const passes =
      arrivalLights !== null
        ? [
            {
              batchSize: baseBatch,
              onBeforeSlice: () => {
                if (!stack || stack.depth() === 0) {
                  this.applyPointLightCullingFor(this.camera, arrivalLights, true);
                }
              },
              onAfterSlice: () => {
                if (!stack || stack.depth() === 0) this.pointLightPool?.restore();
              },
            },
          ]
        : [{ batchSize: baseBatch }];
    return this.engineWarmup.enqueueDeferredObject(obj, { passes }).then(() => {
      this.headsetWarmedObjects.add(obj);
      if (!this.headsetAllAreasWarmed) {
        this.enqueuePostEntryEventWarmup(obj);
      }
    });
  }

  /**
   * Order 390 + 395 + 402: Enqueue each newly shader-warmed interior object's textures and
   * meshes into `stepDeferredEventWarmup` (sharing Order 392's `deferredWarmedMeshes` /
   * `deferredUploadedTextures`), placing hidden/event-triggered meshes ahead of static stone
   * so event shaders/PSOs warm first in quiet stretches of the walk.
   */
  private enqueuePostEntryEventWarmup(obj: THREE.Object3D): void {
    if (!this.blockout) return;
    this.deferredUploadedTextures ??= new WeakSet<THREE.Texture>();
    this.deferredWarmedMeshes ??= new WeakSet<THREE.Object3D>();
    const collectTex = (val: unknown) => {
      if (!val || typeof val !== 'object' || !(val as THREE.Texture).isTexture) return;
      const t = val as THREE.Texture;
      if (!t.image || this.postEntryEnqueuedTextures.has(t) || this.deferredUploadedTextures.has(t)) return;
      this.postEntryEnqueuedTextures.add(t);
      this.deferredEventTexQueue.push(t);
    };
    const collectMatTextures = (mat: THREE.Material | null | undefined) => {
      if (!mat) return;
      for (const val of Object.values(mat as unknown as Record<string, unknown>)) {
        collectTex(val);
      }
      const uniforms = (mat as THREE.ShaderMaterial).uniforms;
      if (uniforms && typeof uniforms === 'object') {
        for (const u of Object.values(uniforms)) {
          collectTex(u?.value);
        }
      }
    };
    const priorityEntries: Array<{ root: THREE.Object3D; mesh: THREE.Object3D; force: boolean }> = [];
    const regularEntries: Array<{ root: THREE.Object3D; mesh: THREE.Object3D; force: boolean }> = [];
    const EVENT_MESH_RE =
      /flame|fire|oil|ember|spark|beam|glow|trough|basin|torch|door|blade|scorpion|sand|rubble|cobweb|plume|mote|debris|shaft|dust|veil|wisp|curtain|air/i;
    obj.traverse((node) => {
      if ((node as THREE.Light).isLight) return;
      const m = node as THREE.Mesh;
      if (!m.geometry || !m.material) return;
      if (this.postEntryEnqueuedMeshes.has(node) || this.deferredWarmedMeshes.has(node)) return;
      this.postEntryEnqueuedMeshes.add(node);
      if (Array.isArray(m.material)) {
        for (const mat of m.material) collectMatTextures(mat);
      } else {
        collectMatTextures(m.material);
      }
      const entry = { root: obj, mesh: node, force: true };
      if (!node.visible || EVENT_MESH_RE.test(node.name)) {
        priorityEntries.push(entry);
      } else {
        regularEntries.push(entry);
      }
    });
    for (const e of priorityEntries) this.deferredEventMeshQueue.push(e);
    for (const e of regularEntries) this.deferredEventMeshQueue.push(e);

    if (!this.deferredGalleryScheduled && this.blockout.galleryUnit) {
      const galleryArea = this.blockout.areas.get('7');
      let isGalleryDescendant = false;
      if (galleryArea) {
        let cur: THREE.Object3D | null = obj;
        while (cur) {
          if (cur === galleryArea.group || cur === this.blockout.galleryUnit.group) {
            isGalleryDescendant = true;
            break;
          }
          cur = cur.parent;
        }
      }
      if (isGalleryDescendant || obj.name.includes('gallery')) {
        this.deferredGalleryScheduled = true;
        this.deferredGalleryEnvPending = true;
        this.deferredGalleryLightSumPending = true;
        this.deferredGalleryPostEnvPending = true;
      }
    }
  }

  /**
   * Order 395: Warm everything hand tracking uses for the first time before play:
   * MPFB hand meshes & skinning (`skeleton.update()`), grab/pinch/touch prompt sprites,
   * and torch-in-hand + pry-bar-in-hand 4x-MSAA stereo states, then restore original state.
   */
  private async warmupHandsAndToolsInHand(r: THREE.WebGLRenderer): Promise<void> {
    if (!this.blockout || this.inSession) return;
    const handsPair = this.blockout.handsPair;
    if (handsPair?.startMpfbLoad) {
      try {
        await handsPair.startMpfbLoad();
      } catch {
        // Non-fatal: fallback procedural hands still warm below.
      }
    } else if (handsPair?.handsReady) {
      try {
        await handsPair.handsReady;
      } catch {
        // Non-fatal: fallback procedural hands still warm below.
      }
    }
    if (!this.blockout || this.inSession) return;
    this.blockout.prewarmHandTrackingPromptSprites?.(r);

    const left = handsPair?.left;
    const right = handsPair?.right;
    if (!left || !right || !handsPair?.root) return;

    const toolMeshes = this.blockout.toolMeshes;
    const torchObj = toolMeshes?.get?.('torch') ?? null;
    const prybarObj = toolMeshes?.get?.('prybar') ?? null;

    const prevLeftGrip = left.grip ?? 'relaxed';
    const prevRightGrip = right.grip ?? 'relaxed';
    const prevRootVis = handsPair.root.visible;
    const prevLeftVis = left.root.visible;
    const prevRightVis = right.root.visible;
    const prevTorchParent = torchObj?.parent ?? null;
    const prevTorchPos = torchObj ? torchObj.position.clone() : null;
    const prevTorchRot = torchObj ? torchObj.rotation.clone() : null;
    const prevTorchVis = torchObj?.visible ?? false;
    const prevPryParent = prybarObj?.parent ?? null;
    const prevPryPos = prybarObj ? prybarObj.position.clone() : null;
    const prevPryRot = prybarObj ? prybarObj.rotation.clone() : null;
    const prevPryVis = prybarObj?.visible ?? false;

    try {
      handsPair.root.visible = true;
      left.root.visible = true;
      right.root.visible = true;
      left.setGrip?.('torch');
      right.setGrip?.('prybar');
      if (torchObj && left.toolMount) {
        left.toolMount.add(torchObj);
        torchObj.position.set(0, -0.08, 0);
        torchObj.rotation.set(-0.2, 0, 0.08);
        torchObj.visible = true;
      }
      if (prybarObj && right.toolMount) {
        right.toolMount.add(prybarObj);
        prybarObj.position.set(0, -0.06, 0);
        prybarObj.rotation.set(-0.24, -0.35, -0.1);
        prybarObj.visible = true;
      }
      handsPair.root.updateMatrixWorld(true);
      const meshes: THREE.Object3D[] = [];
      handsPair.root.traverse((obj) => {
        if ((obj as THREE.Light).isLight || obj.layers.mask === 0) return;
        const sm = obj as THREE.SkinnedMesh;
        if (sm.isSkinnedMesh && sm.skeleton) {
          sm.skeleton.update();
        }
        const m = obj as THREE.Mesh;
        if (m.geometry && m.material) {
          meshes.push(obj);
        }
      });
      if (meshes.length > 0 && typeof r.getViewport === 'function') {
        this.preuploadMeshSlice(handsPair.root, meshes, this.camera);
      }
    } catch {
      // Non-fatal: falls back to first-frame draw.
    } finally {
      if (torchObj && prevTorchParent) {
        prevTorchParent.add(torchObj);
        if (prevTorchPos) torchObj.position.copy(prevTorchPos);
        if (prevTorchRot) torchObj.rotation.copy(prevTorchRot);
        torchObj.visible = prevTorchVis;
      }
      if (prybarObj && prevPryParent) {
        prevPryParent.add(prybarObj);
        if (prevPryPos) prybarObj.position.copy(prevPryPos);
        if (prevPryRot) prybarObj.rotation.copy(prevPryRot);
        prybarObj.visible = prevPryVis;
      }
      left.setGrip?.(prevLeftGrip);
      right.setGrip?.(prevRightGrip);
      left.root.visible = prevLeftVis;
      right.root.visible = prevRightVis;
      handsPair.root.visible = prevRootVis;
      handsPair.root.updateMatrixWorld(true);
    }
  }

  /**
   * Order 390: Fast camp-only headset warm-up run right after `camp_extras` finishes loading so
   * Enter VR unlocks as soon as Dig Camp, Tomb Front, hands, and tools are warm (including hidden
   * camp torch flame/smoke/sparks and 4x-MSAA stereo PSOs), without waiting for all 9 interior rooms.
   */
  async warmupHeadsetCamp(): Promise<void> {
    if (!this.blockout || this.mode !== 'live' || this.inSession) return;
    const r = this.renderer;
    const gradeOff =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('sessionGrade') === '0';
    const headsetToneMapping = gradeOff ? THREE.NoToneMapping : THREE.CustomToneMapping;

    const interiorGroups = new Set<THREE.Object3D>();
    for (const id of ['3', '4', '4a', '5', '6', '7', '8', '9']) {
      const a = this.blockout.areas.get(id);
      if (a) interiorGroups.add(a.group);
    }

    const seen = new Set<THREE.Object3D>();
    const campTargets: THREE.Object3D[] = [];
    const addTarget = (obj: THREE.Object3D | null | undefined) => {
      if (!obj || seen.has(obj) || interiorGroups.has(obj)) return;
      seen.add(obj);
      campTargets.push(obj);
    };
    addTarget(this.blockout.areas.get('1')?.group);
    addTarget(this.blockout.areas.get('2')?.group);
    addTarget(this.blockout.toolsGroup);
    addTarget(this.blockout.waistGearGroup);
    addTarget(this.blockout.handsPair.root);
    for (const child of this.blockout.root.children) {
      if ((child as THREE.Light).isLight || interiorGroups.has(child)) continue;
      addTarget(child);
    }

    const collectLightFreeSubtrees = (root: THREE.Object3D): THREE.Object3D[] => {
      const hasLight = (node: THREE.Object3D): boolean => {
        if ((node as THREE.Light).isLight) return true;
        for (const ch of node.children) {
          if (hasLight(ch)) return true;
        }
        return false;
      };
      const out: THREE.Object3D[] = [];
      const visit = (node: THREE.Object3D) => {
        if ((node as THREE.Light).isLight) return;
        if (!hasLight(node)) {
          out.push(node);
          return;
        }
        for (const ch of node.children) visit(ch);
      };
      visit(root);
      return out;
    };

    const savedVis: Array<{ obj: THREE.Object3D; visible: boolean }> = [];
    const savedMatVis: Array<{ mat: THREE.Material; visible: boolean }> = [];
    const showMat = (mat: THREE.Material | null | undefined) => {
      if (mat && !mat.visible) {
        savedMatVis.push({ mat, visible: false });
        mat.visible = true;
      }
    };
    for (const target of campTargets) {
      let anc: THREE.Object3D | null = target.parent;
      while (anc && anc !== this.scene) {
        if (!anc.visible) {
          savedVis.push({ obj: anc, visible: false });
          anc.visible = true;
        }
        anc = anc.parent;
      }
      target.traverse((obj) => {
        if ((obj as THREE.Light).isLight || obj.layers.mask === 0) return;
        if (!obj.visible) {
          savedVis.push({ obj, visible: false });
          obj.visible = true;
        }
        const mesh = obj as THREE.Mesh;
        if (mesh.material) {
          if (Array.isArray(mesh.material)) {
            for (const m of mesh.material) showMat(m);
          } else {
            showMat(mesh.material);
          }
        }
      });
    }

    const prevTone = r.toneMapping;
    const prevExposure = r.toneMappingExposure;
    const prevTarget = r.getRenderTarget();
    try {
      this.applyPointLightCullingFor(this.camera, CONSTANT_POINT_LIGHT_TARGET, true);
      r.setRenderTarget(null);
      r.toneMapping = headsetToneMapping;
      r.toneMappingExposure = this.sampler.exposure;
      const subtrees: THREE.Object3D[] = [];
      for (const target of campTargets) {
        for (const sub of collectLightFreeSubtrees(target)) subtrees.push(sub);
      }
      if (typeof r.compileAsync === 'function') {
        await Promise.all(subtrees.map((sub) => r.compileAsync(sub, this.camera, this.scene)));
      } else {
        for (const sub of subtrees) r.compile(sub, this.camera, this.scene);
      }
    } catch {
      // Non-fatal: any uncompiled material falls back to first draw.
    } finally {
      r.toneMapping = prevTone;
      r.toneMappingExposure = prevExposure;
      r.setRenderTarget(prevTarget);
      this.pointLightPool?.restore();
      for (let i = savedMatVis.length - 1; i >= 0; i--) {
        savedMatVis[i]!.mat.visible = savedMatVis[i]!.visible;
      }
      for (let i = savedVis.length - 1; i >= 0; i--) {
        savedVis[i]!.obj.visible = savedVis[i]!.visible;
      }
    }

    if (this.inSession || !this.blockout) return;

    const uploadTex = (val: unknown) => {
      if (typeof r.initTexture !== 'function' || !val || typeof val !== 'object') return;
      if (!(val as THREE.Texture).isTexture) return;
      const tex = val as THREE.Texture;
      if (!tex.image || this.postEntryEnqueuedTextures.has(tex)) return;
      this.postEntryEnqueuedTextures.add(tex);
      if ((tex as THREE.CompressedTexture).isCompressedTexture && tex.generateMipmaps) {
        tex.generateMipmaps = false;
      }
      try {
        r.initTexture(tex);
      } catch {
        // Non-fatal
      }
    };
    const uploadMatTex = (mat: THREE.Material | null | undefined) => {
      if (!mat) return;
      for (const val of Object.values(mat as unknown as Record<string, unknown>)) uploadTex(val);
      const uniforms = (mat as THREE.ShaderMaterial).uniforms;
      if (uniforms && typeof uniforms === 'object') {
        for (const u of Object.values(uniforms)) uploadTex(u?.value);
      }
    };

    for (const target of campTargets) {
      if (this.inSession || !this.blockout) return;
      const meshes: THREE.Object3D[] = [];
      target.traverse((obj) => {
        if ((obj as THREE.Light).isLight || obj.layers.mask === 0) return;
        const m = obj as THREE.Mesh;
        if (!m.geometry || !m.material) return;
        if (Array.isArray(m.material)) {
          for (const mat of m.material) uploadMatTex(mat);
        } else {
          uploadMatTex(m.material);
        }
        this.postEntryEnqueuedMeshes.add(obj);
        meshes.push(obj);
      });
      if (meshes.length > 0 && typeof r.getViewport === 'function') {
        this.preuploadMeshSlice(target, meshes, this.camera);
      }
      this.headsetWarmedObjects.add(target);
    }

    // Order 395: Warm MPFB hand skinning, hand-tracking prompt sprites, and torch/prybar-in-hand states.
    if (typeof this.warmupHandsAndToolsInHand === 'function') {
      await this.warmupHandsAndToolsInHand(r);
    }

    // Remove camp objects already warmed above from builtDuringPrewarm so beginSession() skips them.
    if (this.builtDuringPrewarm.length > 0) {
      this.builtDuringPrewarm = this.builtDuringPrewarm.filter(
        (obj) => !this.headsetWarmedObjects.has(obj) && !seen.has(obj),
      );
    }
  }

  setHeadsetPrewarmActive(active: boolean): void {
    this.headsetPrewarmActive = active;
  }

  /**
   * Compiles shader programs and uploads textures for every built area and shared group
   * under the exact WebXR headset render state (direct sRGB framebuffer, CustomToneMapping,
   * K=14 point lights, linear day and night-escape fog) before `window.__areasPrepared`
   * flips true, so no material links its shader mid-session on the normal Enter VR path.
   */
  async warmupHeadsetAllAreas(onProgress?: (fraction: number) => void): Promise<void> {
    if (!this.blockout || this.mode !== 'live' || this.inSession) {
      onProgress?.(1);
      return;
    }
    // Order 362: drain budgeted procedural CanvasTexture fills (e.g. exteriorNightFraming
    // sandstone/mist/halo textures) before uploading textures so no late `texSubImage2D`
    // fires on the first outdoor night frame at escape_tomb_front / escape_canyon_mouth.
    await waitResumableTasksIdle();
    if (!this.blockout || this.inSession) {
      onProgress?.(1);
      return;
    }
    const r = this.renderer;
    // Order 395: Await MPFB hand models + prewarm hand-tracking prompt sprites before compiling
    // so handsPair.root shaders, skinning, and prompt textures are hot before Enter VR.
    if (this.blockout.handsPair?.startMpfbLoad) {
      try {
        await this.blockout.handsPair.startMpfbLoad();
      } catch {
        // Non-fatal: fallback procedural hands still warm below.
      }
    } else if (this.blockout.handsPair?.handsReady) {
      try {
        await this.blockout.handsPair.handsReady;
      } catch {
        // Non-fatal: fallback procedural hands still warm below.
      }
    }
    if (!this.blockout || this.inSession) {
      onProgress?.(1);
      return;
    }
    this.blockout.prewarmHandTrackingPromptSprites?.(r);
    const gradeOff =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('sessionGrade') === '0';
    const headsetToneMapping = gradeOff ? THREE.NoToneMapping : THREE.CustomToneMapping;

    const seenTargets = new Set<THREE.Object3D>();
    const targets: THREE.Object3D[] = [];
    const addTarget = (obj: THREE.Object3D | null | undefined) => {
      if (!obj || seenTargets.has(obj)) return;
      seenTargets.add(obj);
      targets.push(obj);
    };

    for (const area of this.blockout.areas.values()) {
      addTarget(area.group);
    }
    addTarget(this.blockout.toolsGroup);
    addTarget(this.blockout.waistGearGroup);
    addTarget(this.blockout.handsPair.root);
    for (const child of this.blockout.root.children) {
      if ((child as THREE.Light).isLight) continue;
      addTarget(child);
    }
    for (const child of this.scene.children) {
      if (child === this.blockout.root || (child as THREE.Light).isLight) continue;
      addTarget(child);
    }

    const uploaded = new Set<THREE.Texture>();
    const uploadTexturesIn = (root: THREE.Object3D, includeHidden = false) => {
      if (typeof r.initTexture !== 'function') return;
      const initSafeTexture = (tex: THREE.Texture) => {
        if (!tex.image || uploaded.has(tex)) return;
        uploaded.add(tex);
        if ((tex as THREE.CompressedTexture).isCompressedTexture && tex.generateMipmaps) {
          tex.generateMipmaps = false;
        }
        try {
          r.initTexture(tex);
        } catch {
          /* ignore unsupported texture types */
        }
      };
      const uploadMat = (mat: THREE.Material) => {
        for (const val of Object.values(mat as unknown as Record<string, unknown>)) {
          if (val && typeof val === 'object' && (val as THREE.Texture).isTexture) {
            initSafeTexture(val as THREE.Texture);
          }
        }
        const uniforms = (mat as THREE.ShaderMaterial).uniforms;
        if (uniforms && typeof uniforms === 'object') {
          for (const u of Object.values(uniforms)) {
            const val = u?.value;
            if (val && typeof val === 'object' && (val as THREE.Texture).isTexture) {
              initSafeTexture(val as THREE.Texture);
            }
          }
        }
      };
      const visitMesh = (obj: THREE.Object3D) => {
        if (obj.layers.mask === 0) return;
        const mesh = obj as THREE.Mesh;
        if (!mesh.material) return;
        if (Array.isArray(mesh.material)) {
          for (const m of mesh.material) if (m) uploadMat(m);
        } else {
          uploadMat(mesh.material);
        }
      };
      if (includeHidden) {
        root.traverse(visitMesh);
      } else {
        root.traverseVisible(visitMesh);
      }
    };

    const deferredAreaIds = ['3', '4', '4a', '5', '6', '8'] as const;
    const deferredAreaGroups = new Set<THREE.Object3D>();
    for (const id of deferredAreaIds) {
      const a = this.blockout.areas.get(id);
      if (a) deferredAreaGroups.add(a.group);
    }

    // Order 362: Area '3' (ramp) is part of OUTDOOR_VISIBILITY (['camp', 'front', 'ramp']),
    // so keep it in nightEscapeTargets so ramp torch flames and walls compile under night fog.
    const interiorAreaGroups = new Set<THREE.Object3D>();
    for (const id of ['4', '5', '6', '7', '8']) {
      const a = this.blockout.areas.get(id);
      if (a) interiorAreaGroups.add(a.group);
    }
    const nightEscapeTargets = targets.filter((t) => !interiorAreaGroups.has(t));

    // Live VR play uses linear THREE.Fog everywhere (day applyExteriorAtmosphere and night
    // escape nightFog); FogExp2 is only used by diagnostic still views, so we omit it here.
    // Run nightEscape BEFORE day so lazy night-sky material hooks (ensureHorizonStrataBreakup,
    // registerLateFrontSandMaterials) are already installed and restored to blend=0 when the
    // day pass compiles every target — guaranteeing 0 links on both day entry and night escape.
    // Three.js `compile(obj, cam, targetScene)` gathers lights from BOTH `targetScene` and `obj`,
    // which double-counts any light already inside `obj` (e.g., `camp_sunset_sun` and `camp_open_sky`
    // in Area 1, or active point lights in interior areas) and produces mismatched program cache keys
    // (directionalLights[2] instead of [1]). Split any subtree that contains a Light into its
    // light-free child subtrees so `this.scene` lights are counted exactly once.
    const collectLightFreeSubtrees = (root: THREE.Object3D): THREE.Object3D[] => {
      const hasLight = (node: THREE.Object3D): boolean => {
        if ((node as THREE.Light).isLight) return true;
        for (const ch of node.children) {
          if (hasLight(ch)) return true;
        }
        return false;
      };
      const out: THREE.Object3D[] = [];
      const visit = (node: THREE.Object3D) => {
        if ((node as THREE.Light).isLight) return;
        if (!hasLight(node)) {
          out.push(node);
          return;
        }
        for (const ch of node.children) {
          visit(ch);
        }
      };
      visit(root);
      return out;
    };

    const compileLightFreeBatch = async (roots: readonly THREE.Object3D[]): Promise<void> => {
      const subtrees: THREE.Object3D[] = [];
      for (const root of roots) {
        for (const sub of collectLightFreeSubtrees(root)) {
          subtrees.push(sub);
        }
      }
      if (typeof r.compileAsync === 'function') {
        await Promise.all(subtrees.map((sub) => r.compileAsync(sub, this.camera, this.scene)));
      } else {
        for (const sub of subtrees) {
          r.compile(sub, this.camera, this.scene);
        }
      }
    };

    const preuploadTargetBuffers = (
      target: THREE.Object3D,
      camOverride?: THREE.Camera,
      includeHidden = false,
      forceCulled = false,
    ): void => {
      if (
        typeof r.getViewport !== 'function' ||
        typeof r.setViewport !== 'function' ||
        typeof r.setScissor !== 'function' ||
        typeof r.setScissorTest !== 'function' ||
        typeof r.render !== 'function'
      ) {
        return;
      }
      const WARMUP_LAYER = 30;
      const savedVisLocal: Array<{ obj: THREE.Object3D; visible: boolean }> = [];
      const savedMatVisLocal: Array<{ mat: THREE.Material; visible: boolean }> = [];
      const savedCull: Array<{ obj: THREE.Object3D; frustumCulled: boolean }> = [];
      const savedMeshLayers: Array<{ obj: THREE.Object3D; mask: number }> = [];
      const savedLightLayers: Array<{ obj: THREE.Object3D; mask: number }> = [];
      const revealMatLocal = (mat: THREE.Material | null | undefined) => {
        if (mat && !mat.visible) {
          savedMatVisLocal.push({ mat, visible: false });
          mat.visible = true;
        }
      };
      const savedDrawRanges: Array<{ geom: THREE.BufferGeometry; start: number; count: number }> = [];
      const markMeshForWarmup = (obj: THREE.Object3D) => {
        const m = obj as THREE.Mesh;
        if (!m.geometry || !m.material) return;
        savedMeshLayers.push({ obj, mask: obj.layers.mask });
        obj.layers.enable(WARMUP_LAYER);
        if (obj.frustumCulled) {
          savedCull.push({ obj, frustumCulled: true });
          obj.frustumCulled = false;
        }
      };
      if (includeHidden) {
        // Order 377 + 386 + 402: Re-show non-culled hidden meshes AND hidden materials (e.g., unlit camp
        // torch flame/smoke/sparks, seal dust) and isolate ONLY `target` via WARMUP_LAYER so
        // preuploadTargetBuffers never re-renders sibling rooms that contain lights.
        let ancNow: THREE.Object3D | null = target.parent;
        while (ancNow && ancNow !== this.scene) {
          if (!ancNow.visible) {
            savedVisLocal.push({ obj: ancNow, visible: false });
            ancNow.visible = true;
          }
          ancNow = ancNow.parent;
        }
        target.traverse((obj) => {
          if ((obj as THREE.Light).isLight || (!forceCulled && obj.layers.mask === 0)) return;
          if (!obj.visible) {
            savedVisLocal.push({ obj, visible: false });
            obj.visible = true;
          }
          markMeshForWarmup(obj);
          const geom = (obj as THREE.Mesh).geometry;
          if (geom && geom.drawRange && geom.drawRange.count === 0) {
            savedDrawRanges.push({ geom, start: geom.drawRange.start, count: geom.drawRange.count });
            geom.setDrawRange(0, Infinity);
          }
          const mat = (obj as THREE.Mesh).material;
          if (mat) {
            if (Array.isArray(mat)) {
              for (const m of mat) revealMatLocal(m);
            } else {
              revealMatLocal(mat);
            }
          }
        });
      } else {
        target.traverseVisible((obj) => {
          if ((obj as THREE.Light).isLight || (!forceCulled && obj.layers.mask === 0)) return;
          markMeshForWarmup(obj);
        });
      }
      if (savedMeshLayers.length === 0) {
        for (let i = savedMatVisLocal.length - 1; i >= 0; i--) {
          savedMatVisLocal[i]!.mat.visible = savedMatVisLocal[i]!.visible;
        }
        for (let i = savedVisLocal.length - 1; i >= 0; i--) {
          savedVisLocal[i]!.obj.visible = savedVisLocal[i]!.visible;
        }
        return;
      }
      // Enable WARMUP_LAYER on active visible lights so K=14 light state matches XR exactly.
      this.scene.traverseVisible((obj) => {
        if ((obj as THREE.Light).isLight) {
          savedLightLayers.push({ obj, mask: obj.layers.mask });
          obj.layers.enable(WARMUP_LAYER);
        }
      });
      const prevRenderTarget = typeof r.getRenderTarget === 'function' ? r.getRenderTarget() : null;
      const prevViewport = new THREE.Vector4();
      const prevScissor = new THREE.Vector4();
      r.getViewport(prevViewport);
      if (typeof r.getScissor === 'function') r.getScissor(prevScissor);
      const prevScissorTest = typeof r.getScissorTest === 'function' ? r.getScissorTest() : false;
      const prevAutoClear = r.autoClear;
      const prevShadowAuto = r.shadowMap ? r.shadowMap.autoUpdate : false;
      const prevSkipEnv = this.scene.userData.skipEnvCapture;
      const prevSceneOnBeforeRender = this.scene.onBeforeRender;
      if (!this.stereoWarmupRt) {
        try {
          this.stereoWarmupRt = createStereoWarmupTarget(r);
        } catch {
          this.stereoWarmupRt = null;
        }
      }
      const baseCam = camOverride ?? this.camera;
      const prevCamLayerMask = baseCam.layers.mask;
      try {
        baseCam.layers.set(WARMUP_LAYER);
        r.autoClear = false;
        if (r.shadowMap) r.shadowMap.autoUpdate = false;
        this.scene.userData.skipEnvCapture = true;
        // Suppress scene.onBeforeRender (applyRoomCulling) so it does not re-hide `target`.
        this.scene.onBeforeRender = () => {};
        // Order 369 + 386 + 402: Keep real color/depth write masks and draw ONLY `target`'s meshes
        // once into the 1x1 4x-MSAA RGBA8+depth render target (matching Quest 3 / T4 XRWebGLLayer).
        if (this.stereoWarmupRt && typeof r.setRenderTarget === 'function') {
          r.setRenderTarget(this.stereoWarmupRt);
          r.setViewport(0, 0, STEREO_WARMUP_W, STEREO_WARMUP_H);
          r.setScissorTest(false);
          if (typeof r.clear === 'function') r.clear(true, true, this.stereoWarmupRt.stencilBuffer);
          else if (typeof r.clearDepth === 'function') r.clearDepth();
          r.render(this.scene, baseCam);
        } else {
          r.setViewport(0, 0, 1, 1);
          r.setScissor(0, 0, 1, 1);
          r.setScissorTest(true);
          if (typeof r.clearDepth === 'function') r.clearDepth();
          r.render(this.scene, baseCam);
        }
        // Order 402: Mark every mesh drawn into the 4x-MSAA stereo target as already warmed so
        // post-entry `stepDeferredEventWarmup` skips redundant in-play re-draws.
        if (this.deferredWarmedMeshes) {
          for (let i = 0; i < savedMeshLayers.length; i += 1) {
            this.deferredWarmedMeshes.add(savedMeshLayers[i]!.obj);
          }
        }
      } finally {
        baseCam.layers.mask = prevCamLayerMask;
        if (typeof r.setRenderTarget === 'function') r.setRenderTarget(prevRenderTarget);
        this.scene.onBeforeRender = prevSceneOnBeforeRender;
        r.autoClear = prevAutoClear;
        if (r.shadowMap) r.shadowMap.autoUpdate = prevShadowAuto;
        this.scene.userData.skipEnvCapture = prevSkipEnv;
        r.setScissorTest(prevScissorTest);
        r.setScissor(prevScissor);
        r.setViewport(prevViewport);
        for (let i = savedLightLayers.length - 1; i >= 0; i--) {
          savedLightLayers[i]!.obj.layers.mask = savedLightLayers[i]!.mask;
        }
        for (let i = savedMeshLayers.length - 1; i >= 0; i--) {
          savedMeshLayers[i]!.obj.layers.mask = savedMeshLayers[i]!.mask;
        }
        for (let i = savedMatVisLocal.length - 1; i >= 0; i--) {
          savedMatVisLocal[i]!.mat.visible = savedMatVisLocal[i]!.visible;
        }
        for (let i = savedDrawRanges.length - 1; i >= 0; i--) {
          const dr = savedDrawRanges[i]!;
          dr.geom.setDrawRange(dr.start, dr.count);
        }
        for (let i = savedCull.length - 1; i >= 0; i--) {
          savedCull[i]!.obj.frustumCulled = savedCull[i]!.frustumCulled;
        }
        for (let i = savedVisLocal.length - 1; i >= 0; i--) {
          savedVisLocal[i]!.obj.visible = savedVisLocal[i]!.visible;
        }
      }
    };

    const revealTargets = (list: readonly THREE.Object3D[]) => {
      const savedVis: Array<{ obj: THREE.Object3D; visible: boolean }> = [];
      const savedMatVis: Array<{ mat: THREE.Material; visible: boolean }> = [];
      const seenVis = new Set<THREE.Object3D>();
      const seenMat = new Set<THREE.Material>();
      const showNode = (obj: THREE.Object3D) => {
        if (!obj.visible && !seenVis.has(obj)) {
          seenVis.add(obj);
          savedVis.push({ obj, visible: false });
          obj.visible = true;
        }
      };
      const showMat = (mat: THREE.Material | null | undefined) => {
        if (mat && !mat.visible && !seenMat.has(mat)) {
          seenMat.add(mat);
          savedMatVis.push({ mat, visible: false });
          mat.visible = true;
        }
      };
      for (const target of list) {
        let anc: THREE.Object3D | null = target.parent;
        while (anc && anc !== this.scene) {
          showNode(anc);
          anc = anc.parent;
        }
        target.traverse((obj) => {
          if ((obj as THREE.Light).isLight) return;
          showNode(obj);
          const mesh = obj as THREE.Mesh;
          if (mesh.material) {
            if (Array.isArray(mesh.material)) {
              for (const m of mesh.material) showMat(m);
            } else {
              showMat(mesh.material);
            }
          }
        });
      }
      return () => {
        for (let i = savedMatVis.length - 1; i >= 0; i--) {
          savedMatVis[i]!.mat.visible = savedMatVis[i]!.visible;
        }
        for (let i = savedVis.length - 1; i >= 0; i--) {
          savedVis[i]!.obj.visible = savedVis[i]!.visible;
        }
      };
    };

    const passes: Array<{
      nightEscape: boolean;
      upload: boolean;
      list: THREE.Object3D[];
    }> = [
      { nightEscape: true, upload: false, list: nightEscapeTargets },
      { nightEscape: false, upload: true, list: targets },
    ];
    const totalSteps = Math.max(
      1,
      passes.reduce((sum, p) => sum + p.list.length, 0),
    );
    let completed = 0;
    let lastYieldMs = realNowMs();
    const maybeYield = async (): Promise<void> => {
      const nowMs = realNowMs();
      if (nowMs - lastYieldMs >= 32) {
        await yieldNextFrame();
        lastYieldMs = realNowMs();
      }
    };

    // Order 372 + 373 + 381: Batch `compileAsync` across all targets in each pass and time-slice
    // frame yields (>= 32 ms via realNowMs), while keeping Order 368's post-Enter-VR sliced
    // pre-uploads for culled interior rooms + Gallery and Order 377's pre-Enter-VR hidden torch
    // flame pre-upload for non-deferred targets.
    for (const pass of passes) {
      if (this.inSession || !this.blockout) return;
      const escapeUnit = pass.nightEscape ? this.blockout?.escapeUnit ?? null : null;
      const prevEscapeActive = escapeUnit ? escapeUnit.isActive() : false;
      const prevEscapeProgress = escapeUnit ? escapeUnit.getEscapeProgress() : 0;
      const prevPassFog = this.scene.fog;
      if (escapeUnit) {
        try {
          escapeUnit.setActive(true);
          escapeUnit.setEscapeProgress(1);
          escapeUnit.update(0);
          await waitResumableTasksIdle();
        } catch {
          // Non-fatal: continue with current scene atmosphere.
        }
      }
      const restoreBatchVis = revealTargets(pass.list);
      const prevBatchTone = r.toneMapping;
      const prevBatchExposure = r.toneMappingExposure;
      const prevBatchTarget = r.getRenderTarget();
      try {
        this.applyPointLightCullingFor(this.camera, CONSTANT_POINT_LIGHT_TARGET, true);
        r.setRenderTarget(null);
        r.toneMapping = headsetToneMapping;
        r.toneMappingExposure = this.sampler.exposure;
        await compileLightFreeBatch(pass.list);
      } catch {
        // Non-fatal: any uncompiled material falls back to first draw.
      } finally {
        r.toneMapping = prevBatchTone;
        r.toneMappingExposure = prevBatchExposure;
        r.setRenderTarget(prevBatchTarget);
        this.pointLightPool?.restore();
        restoreBatchVis();
      }
      await maybeYield();
      try {
        for (const target of pass.list) {
          if (this.inSession || !this.blockout) return;
          if (pass.upload || (escapeUnit && target === escapeUnit.group)) {
            const prevToneMapping = r.toneMapping;
            const prevExposure = r.toneMappingExposure;
            const prevTarget = r.getRenderTarget();
            const prevFog = this.scene.fog;
            try {
              this.applyPointLightCullingFor(this.camera, CONSTANT_POINT_LIGHT_TARGET, true);
              r.setRenderTarget(null);
              r.toneMapping = headsetToneMapping;
              r.toneMappingExposure = this.sampler.exposure;
              const includeHidden = !deferredAreaGroups.has(target);
              uploadTexturesIn(target, includeHidden);
              preuploadTargetBuffers(target, undefined, includeHidden);
              if (pass.upload) {
                this.headsetWarmedObjects.add(target);
              }
            } catch {
              // Non-fatal: any uncompiled material falls back to first draw.
            } finally {
              this.scene.fog = prevFog;
              r.toneMapping = prevToneMapping;
              r.toneMappingExposure = prevExposure;
              r.setRenderTarget(prevTarget);
              this.pointLightPool?.restore();
            }
          }

          completed += 1;
          onProgress?.(completed / totalSteps);
          await maybeYield();
        }
      } finally {
        if (escapeUnit) {
          try {
            escapeUnit.setEscapeProgress(prevEscapeProgress);
            escapeUnit.setActive(prevEscapeActive);
            escapeUnit.update(0);
          } catch {
            // Non-fatal.
          }
        }
        this.scene.fog = prevPassFog;
      }
    }

    // Order 395: Exercise MPFB hand skinning + torch-in-hand + pry-bar-in-hand in 4x-MSAA stereo.
    if (!this.inSession && this.blockout && typeof this.warmupHandsAndToolsInHand === 'function') {
      await this.warmupHandsAndToolsInHand(r);
    }

    // Pre-compile the Gallery's private light-sum scene (`arch_light_*` and king fire sums,
    // drawn in a scene of its own with no lights and no fog) so lighting the first torch in
    // Pillars/Gallery never links its shader mid-session.
    if (!this.inSession && this.blockout && !this.galleryLightSumWarmed) {
      try {
        if (this.blockout.galleryUnit?.stepWarmupLightSum) {
          this.blockout.galleryUnit.stepWarmupLightSum(r);
        } else {
          this.blockout.galleryUnit?.warmupLightSum(r);
        }
        this.galleryLightSumWarmed = true;
      } catch {
        // Non-fatal: falls back to first sum draw.
      }
    }

    // Pre-compile HalfFloatType PMREMGenerator shaders (CubemapToCubeUV, PMREMGGXConvolution)
    // and HalfFloatType offscreen CubeCamera render-target variants (NoToneMapping, linear
    // output) of hands, tools, and nearby areas so the first CubeCamera reflection probe in
    // Ramp/Pillars/Gallery never triggers mid-session shader links.
    if (!this.inSession && this.blockout) {
      const prevToneMapping = r.toneMapping;
      const prevTarget = r.getRenderTarget();
      let cubeRt: THREE.WebGLCubeRenderTarget | null = null;
      try {
        cubeRt = new THREE.WebGLCubeRenderTarget(16, { type: THREE.HalfFloatType });
        const pmrem = new THREE.PMREMGenerator(r);
        try {
          const envRt = pmrem.fromCubemap(cubeRt.texture);
          envRt.dispose();
        } finally {
          pmrem.dispose();
        }

        // Order 348: Gallery's `zoneCubeCamera` runs with `ROOM_VISIBILITY.gallery` active
        // (the full tomb axis Areas 3–8 plus Escape Area 9 and shared non-area `blockout.root`
        // children such as `corridors` portals, mechanisms, and props). Order 268 still excludes
        // `explorer-hands`. Pre-compile every Gallery-visible `NoToneMapping` HalfFloatType
        // CubeCamera shader variant behind `#loading` so entering the Gallery or fighting the
        // scorpion never triggers mid-session `compileShader`/`linkProgram` stalls.
        const offscreenTargets: THREE.Object3D[] = [
          this.blockout.toolsGroup,
          this.blockout.waistGearGroup,
        ];
        const offscreenSeen = new Set<THREE.Object3D>(offscreenTargets);
        const areaGroups = new Set<THREE.Object3D>();
        for (const area of this.blockout.areas.values()) {
          areaGroups.add(area.group);
        }
        const galleryVisibleAreaIds = ['3', '4', '5', '6', '7', '8', '9'];
        for (const areaId of galleryVisibleAreaIds) {
          const area = this.blockout.areas.get(areaId);
          if (area && !offscreenSeen.has(area.group)) {
            offscreenSeen.add(area.group);
            offscreenTargets.push(area.group);
          }
        }
        for (const child of this.blockout.root.children) {
          if (
            areaGroups.has(child) ||
            offscreenSeen.has(child) ||
            (child as THREE.Light).isLight ||
            child.name === 'explorer-hands'
          ) {
            continue;
          }
          offscreenSeen.add(child);
          offscreenTargets.push(child);
        }
        if (!this.inSession && offscreenTargets.length > 0) {
          const restoreOffscreenVis = revealTargets(offscreenTargets);
          try {
            this.applyPointLightCullingFor(this.camera, CONSTANT_POINT_LIGHT_TARGET, true);
            r.setRenderTarget(cubeRt);
            r.toneMapping = THREE.NoToneMapping;
            await compileLightFreeBatch(offscreenTargets);
          } finally {
            this.pointLightPool?.restore();
            restoreOffscreenVis();
          }
          await maybeYield();
        }
        if (!this.inSession) {
          this.blockout.galleryUnit?.markCubeMaterialsWarmed?.(offscreenTargets, this.scene);
          this.blockout.galleryUnit?.warmupFirePointProgram?.(r, this.scene, this.camera);
        }
      } catch {
        // Non-fatal: PMREM / offscreen probe falls back to first capture.
      } finally {
        cubeRt?.dispose();
        r.toneMapping = prevToneMapping;
        r.setRenderTarget(prevTarget);
      }
    }

    // Order 368 + 369: Defer culled interior-room VBO/texture pre-uploads (Areas 3–6, 8),
    // the 6-face Gallery initial prepareEnvCapture(), remaining Gallery light-layer picture
    // uploads, and post-envCapture Area 7 Gallery PSO/near-LOD pre-uploads until after Enter VR,
    // running them in tiny budgeted slices while the player is in Dig Camp / Front / Ramp.
    if (!this.inSession && this.blockout) {
      this.deferredUploadedTextures ??= new WeakSet<THREE.Texture>();
      for (const tex of uploaded) {
        this.deferredUploadedTextures.add(tex);
      }
      const deferredOrder = ['3', '4', '4a', '5', '6', '8'];
      const queue: Array<{ root: THREE.Object3D; mesh: THREE.Object3D }> = [];
      const deferredTextures: THREE.Texture[] = [];
      const queuedDeferredTextures = new Set<THREE.Texture>(uploaded);
      const collectDeferredTex = (tex: unknown) => {
        if (!tex || typeof tex !== 'object' || !(tex as THREE.Texture).isTexture) return;
        const t = tex as THREE.Texture;
        if (!t.image || queuedDeferredTextures.has(t)) return;
        queuedDeferredTextures.add(t);
        deferredTextures.push(t);
      };
      const collectDeferredMatTextures = (mat: THREE.Material | null | undefined) => {
        if (!mat) return;
        for (const val of Object.values(mat as unknown as Record<string, unknown>)) {
          collectDeferredTex(val);
        }
        const uniforms = (mat as THREE.ShaderMaterial).uniforms;
        if (uniforms && typeof uniforms === 'object') {
          for (const u of Object.values(uniforms)) {
            collectDeferredTex(u?.value);
          }
        }
      };
      for (const areaId of deferredOrder) {
        const area = this.blockout.areas.get(areaId);
        if (!area) continue;
        area.group.traverse((obj) => {
          if ((obj as THREE.Light).isLight) return;
          const m = obj as THREE.Mesh;
          if (!m.geometry || !m.material) return;
          if (isHiddenInSubtree(obj, area.group)) {
            queue.push({ root: area.group, mesh: obj });
            if (Array.isArray(m.material)) {
              for (const mat of m.material) collectDeferredMatTextures(mat);
            } else {
              collectDeferredMatTextures(m.material);
            }
          }
        });
      }
      this.deferredEventTexQueue = deferredTextures;
      this.deferredEventTexIndex = 0;
      this.deferredEventMeshQueue = queue;
      this.deferredEventMeshIndex = 0;
      const hasGallery = Boolean(this.blockout.galleryUnit);
      this.deferredGalleryEnvPending = hasGallery;
      this.deferredGalleryLightSumPending = hasGallery;
      this.deferredGalleryPostEnvPending = hasGallery;
      this.deferredGalleryPostEnvQueue = [];
      this.deferredGalleryPostEnvIndex = 0;
      this.deferredEventCooldown = 6;
      this.deferredGalleryWarmupCam = null;
    }
    if (!this.inSession) {
      // Order 326: every object built during pre-headset prep is now compiled under the
      // live headset render state; mark them warmed and clear `builtDuringPrewarm` so
      // `beginSession()` never re-enqueues them into `EngineWarmupQueue` mid-walk.
      for (const obj of this.builtDuringPrewarm) {
        this.headsetWarmedObjects.add(obj);
      }
      this.builtDuringPrewarm.length = 0;
      this.headsetAllAreasWarmed = true;
      this.engineWarmup.markPrewarmed(true);
    }
    onProgress?.(1);
  }

  reset(): void {
    this.desktopEncounter.reset();
    resetStuckRescueState(Engine.rescueOf(this));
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
    applyExteriorAtmosphere(this.scene);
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
    this.setBlockoutReadingTestLighting('default');
    this.camera.fov = verticalFovFromHorizontal(this.config.formats.captureFovDegrees, this.camera.aspect);
    this.camera.updateProjectionMatrix();
    const dustSheets = this.blockout?.keyroomUnit?.group.getObjectByName('keyroom_dust_sheets');
    if (dustSheets) dustSheets.visible = true;
    this.blockout?.escapeUnit?.setActive(false);
    setKingEscapeMode(false);
    this.blockout?.escapeUnit?.setEscapeProgress(0);
    this.blockout?.escapeUnit?.setEyePosition(null);
    this.blockout?.escapeUnit?.update(0);
    this.blockout?.burialUnit?.setLidSlide(0);
    this.blockout?.scorpionRig?.resetToRest();
    this.blockout?.galleryUnit?.markEnvDirty();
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
      void this.blockout?.treasuryUnit?.setFigureTier(t, { keepCurrent: true });
      void this.blockout?.treasuryUnit?.setShellTier(t);
      void this.blockout?.handsPair?.setDetail?.(t === 'film' ? 'film' : 'playable');
    }
    return t;
  }

  // ---- blockout live / autopilot / reading test --------------------------------------------------------------

  private syncBlockoutVisuals(mechanisms?: MechanismState): void {
    if (!this.blockout || !this.walkSim) return;
    const s = this.walkSim.state;
    if (this.mode === 'live') this.blockout.ensureUnitsForZ(s.walker.z);
    const promptEyeHeightM =
      this.inSession && typeof this.sessionHeadHeightM === 'number'
        ? this.sessionHeadHeightM
        : this.config.walk.eyeHeightM;
    const livePrompts: WorldMessagePlacement[] = this.mode === 'live'
      ? liveInteractionPrompts(s, promptEyeHeightM, this.inSession, this.liveReach).map((msg) => formatSessionInteractionPrompt(msg, this.inSession, this.sessionInputKind))
      : [];
    const frontDoorMissingDiscPrompts = livePrompts.filter((msg) => msg.text === FRONT_DOOR_MISSING_DISC_TEXT);
    const otherLivePrompts = frontDoorMissingDiscPrompts.length > 0
      ? livePrompts.filter((msg) => msg.text !== FRONT_DOOR_MISSING_DISC_TEXT)
      : livePrompts;
    const visibleToolMessages =
      this.mode === 'live' && !this.inSession
        ? s.tools.activeMessages.filter((msg) => msg.kind !== 'take' || isTargetInWalkerView(s.walker, msg.worldPosition))
        : s.tools.activeMessages;
    const msgs: WorldMessagePlacement[] = this.readingTestView
      ? this.readingTestMessages
      : this.mode === 'live' && atWalkEnd(s)
        ? liveRestartPrompts(s, promptEyeHeightM, this.inSession, this.sessionInputKind) // Ruling 538ux: at the end the end line outranks every other line
      : [
          ...(this.mode === 'live' ? stuckRescueHintPrompts(Engine.rescueOf(this), s, promptEyeHeightM, this.inSession, this.sessionInputKind) : []),
          ...(this.mode === 'live' ? rampDartSetBackHintPrompts(s, promptEyeHeightM, this.inSession, this.sessionInputKind) : []),
          ...frontDoorMissingDiscPrompts,
          ...visibleToolMessages.map((msg) => formatSessionPickupMessage(msg, this.inSession, this.sessionInputKind)),
          ...s.tools.doorSealMessages.map((msg) => formatSessionPickupMessage(msg, this.inSession, this.sessionInputKind)),
          ...otherLivePrompts,
          ...(this.mode === 'live' ? sessionPickupPrompts(s, promptEyeHeightM, this.inSession).map((msg) => formatSessionPickupMessage(msg, this.inSession, this.sessionInputKind)) : []),
          ...(this.mode === 'live' && this.inSession && this.sessionInputKind === 'hand' && this.handTurnPromptRemainingTicks > 0 ? [handTurnPrompt(s, promptEyeHeightM)] : []),
          ...(this.mode === 'live' && this.inSession && this.handTurnPromptRemainingTicks === 0 && this.handBeltPromptRemainingTicks > 0 ? [handBeltPrompt(s, promptEyeHeightM)] : []),
          ...(this.mode === 'live' ? liveRestartPrompts(s, promptEyeHeightM, this.inSession, this.sessionInputKind) : []),
        ];
    // Ruling 538nr: in live play (desktop keys and headset hands) the scene's time is the walk tick, and the
    // units' updates run once for each new tick, as the film frame runs them: the same ticks give the same pixels.
    // No wall clock is read. The film frame and the still test views keep their own time.
    // A walk state with no tick (a test's stand-in) moves nothing, as before.
    // Ruling 538zl, Order 495bo: a capture page that a tool has stepped (the film recorder: `step`, then `draw`)
    // takes the walk tick as the scene's time too, so fire, dust and the Gallery's light pictures are those of the
    // tick drawn, not of the page's first draw. Its made light follows the same time (the held time of 538nr is
    // live play's alone), so `setLiveSceneTick` is not called for it. Stepped means: the walk's own time stands at
    // its tick (walk/simulation.ts sets it at each tick it steps). A fixed view sets the tick alone, so it is as before.
    const steppedCapture = this.mode === 'capture' && this.clock.stepped && s.tick > 0 && Math.round(s.elapsedSeconds * (s.tickHz || 60)) === s.tick;
    if ((this.mode === 'live' || steppedCapture) && !this.filmFrameSync && !this.readingTestView && !this.activePhase3View && Number.isFinite(s.tick)) {
      const tickS = 1 / (s.tickHz || 60);
      if (this.mode === 'live') this.blockout.setLiveSceneTick(s.tick, tickS);
      if (this.liveSteppedTick !== s.tick) {
        this.liveSteppedTick = s.tick;
        this.blockout.step(s.tick, tickS);
      }
    } else if (this.liveSteppedTick >= 0) {
      // Live play's time was on: hand the time back to the film's own calls.
      this.liveSteppedTick = -1;
      this.blockout.setLiveSceneTick(null);
    }
    this.blockout.syncFromMechanisms(
      mechanisms ?? s.mechanisms,
      msgs,
      !mechanisms && this.ordinaryDesktop() && this.desktopEncounter.driving,
      !mechanisms && isScorpionWardedByTorch(s),
    );
    if (this.soundEngine && !mechanisms) {
      const snap = this.walkSim.snapshot();
      this.soundEngine.step(this.lastSoundState, snap, this.camera);
      this.lastSoundState = snap;
    }
    if ((mechanisms ?? s.mechanisms).escapeActive) {
      this.blockout.escapeUnit?.setEyePosition([s.walker.x, s.walker.eyeY, s.walker.z]);
      this.blockout.escapeUnit?.update(s.elapsedSeconds);
    }
    this.blockout.syncTools(s.tools);
    if (s.tools?.inventory?.prybar?.location === 'gear_recess') {
      const bar = this.blockout.toolMeshes.get('prybar');
      if (bar) {
        if (bar.parent !== this.blockout.toolsGroup) this.blockout.toolsGroup.add(bar);
        bar.position.set(...s.tools.positions.prybar);
        bar.rotation.set(0, 0, Math.PI / 2 + 0.35, 'XYZ');
        bar.visible = true;
      }
    }
    if (this.blockout.carriedLight.parent === this.blockout.root) {
      if (s.tools.inventory.torch.lit) {
        this.torchLightLocalPos.copy(this.blockout.carriedLight.position);
      } else {
        this.torchLightLocalPos.set(0, 0.305, 0);
      }
      this.syncCarriedTorchLightWorldPosition();
    }
    if (!this.readingTestView && !this.activePhase3View) {
      const outside = s.walker.z > 0;
      const bg = this.scene.background;
      const escapeNight = (this.scene.userData.escapeNightBlend as number | undefined) ?? 0;
      if (bg instanceof THREE.Color && escapeNight <= 0.001) {
        bg.setHex(outside ? 0xd6a674 : 0x0a0908);
      }
      // Smooth daylight-to-underground ramp across the tomb doorway (z = +0.5 -> -7.5 m)
      const u = Math.min(1, Math.max(0, (0.5 - s.walker.z) / 8.0));
      this.scene.userData.liveUndergroundLightBlend = u * u * (3 - 2 * u);
    } else {
      this.scene.userData.liveUndergroundLightBlend = 0;
    }
  }

  /** Sync torch_carried_light (mounted on blockout.root) to torch.root's exact world position + local flame offset. */
  private syncCarriedTorchLightWorldPosition(): void {
    if (!this.blockout || this.blockout.carriedLight.parent !== this.blockout.root) return;
    this.blockout.torchAsset.root.updateMatrixWorld(true);
    this.blockout.carriedLight.position
      .copy(this.torchLightLocalPos)
      .applyMatrix4(this.blockout.torchAsset.root.matrixWorld);
    this.blockout.carriedLight.updateMatrixWorld(true);
  }

  /** Switch blockout reading-test lighting and record the active mode on scene.userData for camp daylight scope. */
  private setBlockoutReadingTestLighting(mode: 'default' | 'bright' | 'dark'): void {
    this.scene.userData.readingTestLightingMode = mode;
    if (mode !== 'default') {
      this.scene.userData.liveUndergroundLightBlend = 0;
    }
    this.blockout?.setReadingTestLighting(mode);
  }

  soundStatus(): SoundEngineStatus | null {
    return this.soundEngine ? this.soundEngine.status() : null;
  }

  /** Apply whole deterministic live ticks of one input in blockout mode: the keys and mouse, or a session's frame. */
  stepBlockoutLive(input: LiveMoveInput, ticks = 1, frameElapsedMs = 0): void {
    if (!this.walkSim || !this.blockout) return;
    const sim = this.walkSim, b = this.blockout;
    const current = this.ordinaryDesktop();
    if (!current && this.desktopEncounter.driving) { this.desktopEncounter.reset(); b.scorpionRig?.resetToRest(); }
    const prevZ = sim.state.walker.z;
    const prevArea = areaIdAtPosition(sim.state.walker.x, sim.state.walker.z);
    const wasAtEnd = atWalkEnd(sim.state);
    const stepped = stepLiveTicks(sim, b.colliders, liveNumbers(this.config), input, ticks, current ? () => {
      const s = sim.state;
      if (!b.scorpionRig) return;
      this.desktopEncounter.stepCreature(s, b.scorpionRig);
      if (!this.desktopEncounter.needsContact(s)) return;
      const bar = this.desktopBar();
      if (!bar) { this.desktopEncounter.cancelSwing(); return; }
      this.placeBlockoutCamera();
      withDesktopPrybar(this.camera, b.handsPair, bar, () => this.desktopEncounter.testMounted(s,b.scorpionRig,bar), this.desktopEncounter.age(s));
    } : this.inSession ? undefined : () => {
      // Job 494zb: a keys view that is not the ordinary desktop (a set camera, tools mounted in the hands) has no
      // desktop encounter: the scorpion's walk steps here once for each tick, never by the draw's sync.
      b.stepScorpionTick(sim.state.mechanisms, isScorpionWardedByTorch(sim.state));
    });
    if (this.mode === 'live' && stepped > 0) {
      const dtMs = (stepped / this.config.clock.tickHz) * 1000;
      const clampedZ = b.clampWalkerZForDoorHolds(prevZ, sim.state.walker.z, dtMs);
      if (clampedZ !== sim.state.walker.z) {
        sim.state.walker.z = clampedZ;
      }
    }
    if (this.mode === 'live' && stepped > 0) {
      const rescue = Engine.rescueOf(this);
      observeDoorwayCrossing(rescue, prevArea, sim.state);
      const pushing = (input.forward ?? 0) !== 0 || (input.right ?? 0) !== 0;
      observeStuckProgress(rescue, sim.state, pushing, stepped, this.restartKeyDown === true);
    }
    this.clock.advance(stepped);
    this.syncBlockoutVisuals();
    Engine.holdRestartKey(this, wasAtEnd, stepped);
    const rescueElapsedMs = !this.clock.stepped ? frameElapsedMs : 0;
    if (this.mode === 'live' && keyHoldAsksRescue(Engine.rescueOf(this), wasAtEnd, sim.state, this.restartKeyDown === true, stepped, rescueElapsedMs)) {
      this.rescueToLastDoorway();
    }
  }

  /** Advance blockout autopilot along the full route script by `ticks`. */
  stepBlockoutAutopilot(ticks = 1): void {
    if (!this.walkSim || !this.blockout) return;
    const steps = Math.max(0, Math.floor(ticks));
    const dt = 1 / this.config.clock.tickHz;
    const sim = this.walkSim, b = this.blockout;
    // Ruling 538xt / Job 494zu: the route's walker steps the giant scorpion once for each game tick, after the tick
    // (also after a `continue`), by the same call a session's frame and the keys views make; never by the draw's sync.
    const scorpionTick = (): void => b.stepScorpionTick(sim.state.mechanisms, isScorpionWardedByTorch(sim.state));
    for (let i = 0; i < steps; i++, scorpionTick()) {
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
        const startsEscape = cmd.action === 'lift_mask' || cmd.targetStateId === 'escape_burial_start';
        if (startsEscape && this.blockout && !this.blockout.isEscapeReady()) {
          this.blockout.ensureEscapeLoading(this.walkSim.state.walker.z);
          this.walkSim.stepOneTick();
          this.clock.advance(1);
          continue;
        }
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
          this.walkSim.recordTargetState(cmd.targetStateId);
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

  /** Interactive E / click pick-up, camp lamp light, or door-seal check in blockout mode. A session gives the hand. */
  interactBlockout(by?: LiveHand): { action: string; detail: string } {
    if (!this.walkSim) return { action: 'none', detail: 'no blockout walk active' };
    if (!by && this.desktopBar()) {
      const swing = this.desktopEncounter.use(this.walkSim.state);
      if (swing) {
        this.syncBlockoutVisuals();
        return swing;
      }
    }
    const ordinary = interactLive(this.walkSim, liveNumbers(this.config), by, {
      canStartEscape: () => (this.blockout ? this.blockout.isEscapeReady() : true),
      onEscapeBlocked: () => this.blockout?.ensureEscapeLoading(this.walkSim?.state.walker.z ?? null),
      canTakeCampCrateTools: () => (this.blockout ? this.blockout.isOpenCrateReady() : true),
      canTakeTool: (id) => (this.blockout ? this.blockout.isToolModelDrawn(id) : true),
    });
    if (ordinary.action !== 'none') this.syncBlockoutVisuals();
    return ordinary;
  }

  /** Interactive Q drop of currently held tool in blockout mode. A session gives the hand that lets go. */
  dropHeldBlockout(by?: LiveHand): { action: string; detail: string } {
    if (!this.walkSim) return { action: 'none', detail: 'no blockout walk active' };
    const r = dropHeldLive(this.walkSim, this.blockout ? this.blockout.colliders : [], liveNumbers(this.config), by);
    if (this.walkSim.state.tools.inventory.prybar.location !== 'main_hand') this.desktopEncounter.cancelSwing();
    if (r.action !== 'none') this.syncBlockoutVisuals();
    return r;
  }

  /** Interactive K toggle for taking/holstering/using the tomb key riding in the satchel on desktop keys. */
  toggleSatchelKeyBlockout(): { action: string; detail: string } {
    if (!this.walkSim) return { action: 'none', detail: 'no blockout walk active' };
    const r = toggleSatchelKeyLive(this.walkSim, liveNumbers(this.config));
    if (this.walkSim.state.tools.inventory.prybar.location !== 'main_hand') this.desktopEncounter.cancelSwing();
    if (r.action !== 'none') this.syncBlockoutVisuals();
    return r;
  }

  /** The desktop's R key is down, as the page's key listeners tell it (Ruling 538tq). */
  restartKeyDown = false;
  /** Called when a held R has started the game again: the page puts its own start lines back. */
  onKeyRestart: (() => void) | null = null;
  /** The two holds of each engine (the R key; a session's hands). Kept beside the engine, not on it: a test's stand-in engine, which has no fields of its own, has them too. */
  private static readonly restartHolds = new WeakMap<object, { key: RestartHold; session: RestartHold }>();
  private static restartHoldsOf(engine: object): { key: RestartHold; session: RestartHold } {
    let holds = Engine.restartHolds.get(engine);
    if (!holds) { holds = { key: newRestartHold(), session: newRestartHold() }; Engine.restartHolds.set(engine, holds); }
    return holds;
  }

  /** Stuck-player rescue state (Order 255), kept beside the engine so test stand-ins work too. */
  private static readonly rescueStates = new WeakMap<object, StuckRescueState>();
  private static rescueOf(engine: object): StuckRescueState {
    let rescue = Engine.rescueStates.get(engine);
    if (!rescue) { rescue = newStuckRescueState(); Engine.rescueStates.set(engine, rescue); }
    return rescue;
  }

  /** A held R at the end, counted in the walk's ticks however they are stepped: by the page's frames, or by a test that holds the clock. */
  private static holdRestartKey(engine: Engine, wasAtEnd: boolean, ticks: number): void {
    if (!engine.walkSim) return;
    if (keyHoldAsksRestart(Engine.restartHoldsOf(engine).key, wasAtEnd, engine.walkSim.state, engine.restartKeyDown === true, ticks) && engine.restartAtEnd()) engine.onKeyRestart?.();
  }

  /**
   * The restart at the end (desktop, R held; a session, a press held by a hand that holds nothing): only at the
   * walk's end state, the whole game goes back to the Dig Camp start with every state cleared, as a fresh load has
   * it. True if it restarted.
   */
  restartAtEnd(): boolean {
    if (!this.walkSim || !this.blockout || this.mode !== 'live' || !atWalkEnd(this.walkSim.state)) return false;
    this.reset();
    // The camp's oil lamp: the night of the way out hands back the strength it found, and it found the lamp put
    // out by the way out's light budget (0). The camp sets its lamp again, as it did when the lamp loaded.
    this.blockout.campUnit.update(0);
    // The ticks are owed from now: no time spent at the end is caught up at the start.
    if (!this.clock.stepped) this.clock.release();
    if (this.sessionState) {
      // The session's floor space is laid again where the walker now stands and looks; a held press stays held.
      this.sessionState.started = false;
      this.sessionEncounter.reset();
      this.sessionPrev = null;
      this.sessionCur = null;
      if (this.clock.stepped) this.sessionTrace.push(JSON.stringify({ restart: true }));
    } else {
      this.placeBlockoutCamera();
    }
    this.syncBlockoutVisuals();
    return true;
  }

  /**
   * Stuck-player rescue (Order 255): returns the player to the last doorway they came through, facing into the room,
   * preserving all progress and carried items. Works in every area and both phases (way in and escape), never at the end state.
   */
  rescueToLastDoorway(): boolean {
    if (!this.walkSim || !this.blockout || this.mode !== 'live' || atWalkEnd(this.walkSim.state)) return false;
    const target = applyStuckRescue(Engine.rescueOf(this), this.walkSim.state);
    if (!target) return false;
    if (this.sessionState) {
      this.sessionState.started = false;
      this.sessionPrev = null;
      this.sessionCur = null;
    } else {
      this.placeBlockoutCamera();
    }
    this.syncBlockoutVisuals();
    return true;
  }

  // ---- headset session (kit/05-ARCHITECTURE.md, The state): what a session tracks becomes the inputs of the tick --

  /** True while a session's frames step the ticks and draw the world. */
  get inSession(): boolean { return this.sessionRig !== null; }

  /** A session opens: the eye hangs in the session's floor space, and that space stands where the walker stands. */
  beginSession(): boolean {
    if (!this.blockout || !this.walkSim || this.sessionRig) return false;
    this.unmountToolsFromHands();
    const rig = new THREE.Group();
    rig.name = 'session-floor-space';
    this.scene.add(rig);
    this.camera.clearViewOffset();
    this.camera.position.set(0, 0, 0);
    this.camera.quaternion.identity();
    rig.add(this.camera);
    this.sessionRig = rig;
    this.sessionState = newSessionRigState();
    this.sessionInputKind = 'controller';
    this.sessionHeadHeightM = null;
    this.handTurnPromptRemainingTicks = 0;
    this.handBeltPromptRemainingTicks = 0;
    this.sessionEncounter.reset();
    this.sessionCount = { frames: 0, steppedFrames: 0, ticks: 0 };
    this.sessionQueue = 0;
    this.sessionActions = [];
    this.sessionTrace = [];
    this.sessionPrev = null;
    this.sessionCur = null;
    this.sessionAlpha = 1;
    this.sessionPace = null;
    this.sessionDrawTrace = [];
    // The ticks now follow the session's frames: the count of owed time starts again at the session's first frame.
    if (!this.clock.stepped) this.clock.release();
    // ?sessionGrade=0 switches the session's grade off; default on.
    const gradeOff = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('sessionGrade') === '0';
    this.renderer.toneMapping = gradeOff ? THREE.NoToneMapping : THREE.CustomToneMapping;
    // Order 215 + 386 + 390: if the player entered VR early while pre-headset preparation was still running,
    // stop skipping per-object warm-up, give the first 6 VR arrival frames a cooldown free of background
    // slices, and queue any already-built un-warmed objects into the sliced per-frame session warm-up queue.
    this.headsetPrewarmActive = false;
    this.deferredEventCooldown = Math.max(this.deferredEventCooldown, 6);
    if (this.builtDuringPrewarm.length > 0) {
      const pending = this.builtDuringPrewarm.splice(0, this.builtDuringPrewarm.length);
      for (const obj of pending) {
        if (!this.headsetWarmedObjects.has(obj)) {
          void this.enqueueDeferredWarmup(obj);
        }
      }
    }
    setSchedulerPresenting(true);
    return true;
  }

  /** A session closes: the eye is the desktop's again, and the ticks follow the page's frames again. */
  endSession(): void {
    if (!this.sessionRig) return;
    if (this.blockout) {
      const { handsPair, toolMeshes, toolsGroup, jewelMesh } = this.blockout;
      for (const id of ALL_TOOL_IDS) {
        const obj = toolMeshes.get(id);
        if (obj && obj.parent !== toolsGroup) { toolsGroup.add(obj); obj.rotation.set(0, 0, 0); }
      }
      if (jewelMesh && jewelMesh.parent !== toolsGroup) {
        toolsGroup.add(jewelMesh);
        jewelMesh.rotation.set(0, 0, 0);
      }
      if (jewelMesh) jewelMesh.visible = false;
      handsPair.left.setGrip('relaxed');
      handsPair.right.setGrip('relaxed');
      handsPair.root.position.set(0, 0, 0);
      handsPair.root.quaternion.identity();
    }
    this.sessionRig.remove(this.camera);
    this.scene.remove(this.sessionRig);
    this.sessionRig = null;
    this.pendingSliceCompile = null;
    if (this.stereoWarmupRt) {
      this.stereoWarmupRt.dispose();
      this.stereoWarmupRt = null;
    }
    this.keyroomBridgeWarmupQueued = false;
    this.keyroomBridgeWarmupDone = false;
    this.keyroomWarmupTexQueue = [];
    this.keyroomWarmupTexIndex = 0;
    this.keyroomWarmupMeshQueue = [];
    this.keyroomWarmupMeshIndex = 0;
    this.keyroomWarmupCam = null;
    this.escapeStartWarmupQueued = false;
    this.escapeStartWarmupDone = false;
    this.escapeStartWarmupTexQueue = [];
    this.escapeStartWarmupTexIndex = 0;
    this.escapeStartWarmupMeshQueue = [];
    this.escapeStartWarmupMeshIndex = 0;
    this.escapeStartWarmupCam = null;
    this.escapeStartWarmedKeys.clear();
    this.escapeNightCanyonWarmupQueued = false;
    this.escapeNightCanyonWarmupDone = false;
    this.escapeNightCanyonTexQueue = [];
    this.escapeNightCanyonTexIndex = 0;
    this.escapeNightCanyonMeshQueue = [];
    this.escapeNightCanyonMeshIndex = 0;
    this.scorpionWarmupStage = 0;
    this.scorpionStageQueued = false;
    this.scorpionPromptsWarmed = false;
    this.scorpionWarmupTexQueue = [];
    this.scorpionWarmupTexIndex = 0;
    this.scorpionWarmupMeshQueue = [];
    this.scorpionWarmupMeshIndex = 0;
    this.scorpionFightWarmupCam = null;
    this.burialDefeatWarmupCam = null;
    this.escapeNightCanyonWarmupCam = null;
    this.escapeNightCanyonWarmupFog = null;
    this.tombSealWarmupQueued = false;
    this.tombSealWarmupDone = false;
    this.tombSealWarmupTexQueue = [];
    this.tombSealWarmupTexIndex = 0;
    this.tombSealWarmupMeshQueue = [];
    this.tombSealWarmupMeshIndex = 0;
    this.tombSealWarmupCam = null;
    this.renderer.toneMapping = THREE.NoToneMapping;
    setSchedulerPresenting(false);
    this.sessionState = null;
    this.sessionInputKind = 'controller';
    this.sessionHeadHeightM = null;
    this.handTurnPromptRemainingTicks = 0;
    this.handBeltPromptRemainingTicks = 0;
    this.sessionQueue = 0;
    this.sessionPrev = null;
    this.sessionCur = null;
    this.sessionPace = null;
    this.finishSessionWaits();
    this.unmountToolsFromHands();
    if (!this.clock.stepped) this.clock.release();
    this.setFormat(this.format.width, this.format.height);
    this.placeBlockoutCamera();
    this.syncBlockoutVisuals();
  }

  /**
   * One frame of a session. The whole number of ticks it steps: live, the ticks owed at clock.tickHz since the
   * session's last frame by that frame's own time, at most clock.maxCatchUpTicks, the rest carried; once a test
   * has taken the clock, the ticks the test asked for and no others. A frame of no ticks changes nothing.
   */
  stepSession(sample: SessionSample, frameTimeMs: number): SessionFrameResult {
    const none: SessionFrameResult = { ticks: 0, actions: [] };
    if (!this.walkSim || !this.blockout || !this.sessionState) return none;
    const headY = sample.head.position[1];
    if (Number.isFinite(headY) && headY > 0.2) {
      this.sessionHeadHeightM = headY;
    }
    if (sample.left?.kind === 'hand' || sample.right?.kind === 'hand') {
      this.sessionInputKind = 'hand';
      if (!this.handTurnPromptShown) {
        this.handTurnPromptShown = true;
        this.handTurnPromptRemainingTicks = Math.round(4 * this.config.clock.tickHz);
      }
    } else if (sample.left?.kind === 'controller' || sample.right?.kind === 'controller') {
      this.sessionInputKind = 'controller';
      this.handTurnPromptRemainingTicks = 0;
    }
    this.sessionCount.frames++;
    let ticks: number;
    const pace = this.sessionPace;
    if (pace && pace.left > 0) {
      // A test's display of `hz`: this frame's time is its number over hz, and the whole ticks owed are chosen
      // by the clock's own rule, as live. The part of a tick left over blends the draw.
      pace.frame++;
      pace.left--;
      ticks = pace.clock.followRealTime((pace.frame * 1000) / pace.hz);
      this.sessionAlpha = pace.blend ? pace.clock.owedFraction : 1;
    } else if (this.clock.stepped) {
      ticks = Math.min(this.sessionQueue, this.sessionPerFrame);
      this.sessionQueue -= ticks;
      this.sessionAlpha = 1;
    } else {
      ticks = this.clock.followRealTime(frameTimeMs);
      this.sessionAlpha = this.clock.owedFraction;
    }
    if (ticks <= 0) return none;
    // A draw between ticks showed the moving things between two ticks: before a tick steps, everything the scene
    // keeps of them (their solids too) stands as the state has it again, so no draw ever reaches a decision.
    if (this.sessionBlendDrawn) { this.syncBlockoutVisuals(); this.sessionBlendDrawn = false; }
    const before = this.sessionCur;
    const prevZ = this.walkSim.state.walker.z;
    const prevArea = areaIdAtPosition(this.walkSim.state.walker.x, this.walkSim.state.walker.z);
    const wasAtEnd = atWalkEnd(this.walkSim.state);
    let mid: SessionDrawn | null = null;
    const r = stepSessionFrame(
      this.walkSim, this.blockout.colliders, liveNumbers(this.config), this.sessionTurnNumbers(),
      this.sessionState, sample, ticks,
      () => { mid = this.sessionDrawnNow(sample); },
      {
        canStartEscape: () => (this.blockout ? this.blockout.isEscapeReady() : true),
        onEscapeBlocked: () => this.blockout?.ensureEscapeLoading(this.walkSim?.state.walker.z ?? null),
        canTakeCampCrateTools: () => (this.blockout ? this.blockout.isOpenCrateReady() : true),
        canTakeTool: (id) => (this.blockout ? this.blockout.isToolModelDrawn(id) : true),
      },
    );
    if (this.handTurnPromptRemainingTicks > 0) {
      if (this.sessionState.handTurn.didTurn) {
        this.handTurnPromptRemainingTicks = 0;
      } else {
        this.handTurnPromptRemainingTicks = Math.max(0, this.handTurnPromptRemainingTicks - r.ticks);
      }
    }
    if (!this.handBeltPromptShown && this.handTurnPromptRemainingTicks === 0 && this.walkSim.state.areaId === '1' && hasHeldBeltTool(this.walkSim.state)) {
      this.handBeltPromptShown = true;
      this.handBeltPromptRemainingTicks = Math.round(5 * this.config.clock.tickHz);
    } else if (this.handBeltPromptRemainingTicks > 0) {
      if (r.actions.some((a) => a.action === 'holster') || this.walkSim.state.areaId !== '1') {
        this.handBeltPromptRemainingTicks = 0;
      } else {
        this.handBeltPromptRemainingTicks = Math.max(0, this.handBeltPromptRemainingTicks - r.ticks);
      }
    }
    if (this.mode === 'live' && r.ticks > 0) {
      const dtMs = (r.ticks / this.config.clock.tickHz) * 1000;
      const clampedZ = this.blockout.clampWalkerZForDoorHolds(prevZ, this.walkSim.state.walker.z, dtMs);
      if (clampedZ !== this.walkSim.state.walker.z) {
        this.walkSim.state.walker.z = clampedZ;
      }
    }
    // A session's strike: the bar in the wearer's hand, where this frame's sample has it, against the creature.
    const barAt = this.walkSim.state.tools.inventory.prybar.location;
    const barSide = barAt === 'main_hand' ? ('main' as const) : barAt === 'other_hand' ? ('other' as const) : null;
    const barHand = barSide === 'main' ? sample.right : barSide === 'other' ? sample.left : null;
    const struck = this.sessionEncounter ? this.sessionEncounter.step(this.walkSim, barHand ? barHand.position : null, r.ticks, () => {
      const bar = this.blockout?.toolMeshes.get('prybar');
      const rig = this.blockout?.scorpionRig;
      if (!bar || !rig || !this.sessionState || !this.walkSim) return null;
      // The hands stand by this frame's sample and the state's own pose, not by the last draw's blend.
      this.placeSessionHands(sessionRigPose(this.sessionState, sample, this.walkSim.state.walker), sample);
      return barTouches(bar, rig.root);
    }) : null;
    if (struck && barSide && barHand) {
      const sm = this.walkSim.state.mechanisms;
      r.actions.push({
        hand: barSide, kind: 'use',
        at: sessionToWorld(this.sessionState, sample, this.walkSim.state.walker, barHand.position),
        action: 'strike_scorpion',
        detail: struck === 'defeated' ? 'Defeated giant scorpion' : `Struck giant scorpion (${sm.scorpionHitsTaken}/${sm.scorpionHitsRequired})`,
      });
    }
    const cur = this.sessionDrawnNow(sample);
    let prev: SessionDrawn = mid ?? before ?? cur;
    // A snap turn is drawn whole in the frame it happens: no part of a snap is ever shown.
    if (this.sessionTurnNumbers().turn === 'snap' && prev.yaw !== cur.yaw) prev = cur;
    this.sessionPrev = prev;
    this.sessionCur = cur;
    this.clock.advance(r.ticks);
    this.sessionCount.steppedFrames++;
    this.sessionCount.ticks += r.ticks;
    // Job 494zb: the giant scorpion's walk (away from a lit torch, back to the fight spot) is game state: it steps
    // once for each game tick of this frame, here, and never by a draw's sync. The ward is read anew for each tick.
    for (let i = 0; i < r.ticks; i++) {
      this.blockout.stepScorpionTick(this.walkSim.state.mechanisms, isScorpionWardedByTorch(this.walkSim.state));
    }
    if (this.mode === 'live' && r.ticks > 0) {
      const rescue = Engine.rescueOf(this);
      observeDoorwayCrossing(rescue, prevArea, this.walkSim.state);
      const ctrlPush =
        sample.left?.kind === 'controller' &&
        Math.hypot(sample.left.stick[0], sample.left.stick[1]) >= STICK_DEAD_ZONE;
      const handPush = this.sessionState.handWalk.swingHoldTicks > 0;
      observeStuckProgress(rescue, this.walkSim.state, Boolean(ctrlPush || handPush), r.ticks, isSessionRescueInputHeld(sample));
    }
    this.syncBlockoutVisuals();
    if (this.clock.stepped) {
      this.sessionTrace.push(JSON.stringify({ ticks: r.ticks, sample }));
      for (const a of r.actions) this.sessionActions.push({ tick: this.walkSim.state.tick, ...a });
    }
    // The restart at the end (Ruling 538tq): a hand's press that did nothing else, begun at the end state and held.
    if (sessionAsksRestart(Engine.restartHoldsOf(this).session, wasAtEnd, this.walkSim.state, r.actions, this.sessionState, r.ticks)) this.restartAtEnd();
    if (this.mode === 'live' && sessionAsksRescue(Engine.rescueOf(this), wasAtEnd, this.walkSim.state, sample, r.ticks)) {
      this.rescueToLastDoorway();
    }
    return r;
  }

  /** The hands' models stand where the session tracks the hands, and each carries what the state says it holds. */
  private placeSessionHands(pose: { x: number; y: number; z: number; yaw: number }, sample: SessionSample): void {
    if (!this.walkSim || !this.blockout) return;
    const { handsPair, toolMeshes, toolsGroup, jewelMesh } = this.blockout;
    const inv = this.walkSim.state.tools.inventory;
    const jewelTaken = this.walkSim.state.mechanisms.treasuryJewelTaken;
    handsPair.root.position.set(pose.x, pose.y, pose.z);
    handsPair.root.rotation.set(0, pose.yaw, 0);
    // Order 395: Avoid per-frame array/closure allocations (`sides` + `ALL_TOOL_IDS.find`).
    let rightHeldId: (typeof ALL_TOOL_IDS)[number] | undefined;
    let leftHeldId: (typeof ALL_TOOL_IDS)[number] | undefined;
    for (let i = 0; i < ALL_TOOL_IDS.length; i += 1) {
      const id = ALL_TOOL_IDS[i]!;
      const loc = inv[id].location;
      if (loc === 'main_hand') rightHeldId = id;
      else if (loc === 'other_hand') leftHeldId = id;
    }
    const jewelSideLoc: 'main_hand' | 'other_hand' | null = !jewelTaken
      ? null
      : sample.right && !rightHeldId
        ? 'main_hand'
        : sample.left && !leftHeldId
          ? 'other_hand'
          : sample.right
            ? 'main_hand'
            : sample.left
              ? 'other_hand'
              : null;
    if (jewelTaken && jewelMesh) {
      const blockout = this.blockout;
      ensureHeroToolUpgradedInBrowser('jewel', jewelMesh, () => this.blockout !== blockout);
    }

    // Order 395: Pre-compute head forward direction in session-rig local space to skip drawing
    // forearm/skin meshes for hands well behind the head while keeping toolMount active so a
    // held lit torch's PointLight stays lit.
    const headPos = sample.head?.position ?? null;
    const headQuat = sample.head?.quaternion ?? null;
    let hasHeadView = false;
    if (headPos && headQuat) {
      this.handCullHeadQuat.set(headQuat[0], headQuat[1], headQuat[2], headQuat[3]);
      this.handCullHeadFwd.set(0, 0, -1).applyQuaternion(this.handCullHeadQuat);
      hasHeadView = true;
    }

    let anyHand = false;
    for (let s = 0; s < 2; s += 1) {
      const isRight = s === 0;
      const model = isRight ? handsPair.right : handsPair.left;
      const hand = isRight ? sample.right : sample.left;
      const location = isRight ? 'main_hand' : 'other_hand';
      const visible = hand !== null;
      const heldId = isRight ? rightHeldId : leftHeldId;
      const holdsJewel = jewelSideLoc === location;
      model.root.visible = visible;
      let forearmInView = visible;
      if (hand) {
        anyHand = true;
        model.root.position.set(hand.position[0], hand.position[1], hand.position[2]);
        model.root.quaternion.set(hand.quaternion[0], hand.quaternion[1], hand.quaternion[2], hand.quaternion[3]);
        // Only cull empty off-screen hands; toolMount is a child of palm->forearm, so a hand
        // holding a tool (especially the lit torch and its PointLight) must stay visible.
        if (!heldId && !holdsJewel && hasHeadView && headPos) {
          this.handCullDelta.set(
            hand.position[0] - headPos[0],
            hand.position[1] - headPos[1],
            hand.position[2] - headPos[2],
          );
          const distSq = this.handCullDelta.lengthSq();
          if (distSq > 0.10) {
            const dot = this.handCullDelta.dot(this.handCullHeadFwd) / Math.sqrt(distSq);
            if (dot < -0.25) forearmInView = false;
          }
        }
      }
      if (model.forearm) {
        model.forearm.visible = forearmInView;
      }
      if (forearmInView) {
        model.setGrip(heldId ?? (holdsJewel ? 'key' : 'relaxed'));
      }
      for (let i = 0; i < ALL_TOOL_IDS.length; i += 1) {
        const id = ALL_TOOL_IDS[i]!;
        const obj = toolMeshes.get(id);
        if (!obj) continue;
        if (id === heldId) {
          if (obj.parent !== model.toolMount) model.toolMount.add(obj);
          obj.position.set(0, id === 'torch' ? -0.08 : id === 'prybar' ? -0.06 : 0, 0);
          if (id === 'torch') obj.rotation.set(-0.2, 0, 0.08);
          else if (id === 'prybar') obj.rotation.set(-0.24, -0.35, -0.1);
          else obj.rotation.set(0, 0, 0);
          obj.visible = visible;
        } else if (obj.parent === model.toolMount) {
          toolsGroup.add(obj);
          obj.rotation.set(0, 0, 0);
          const p = this.walkSim.state.tools.positions[id];
          obj.position.set(p[0], p[1], p[2]);
        }
      }
      if (jewelMesh && holdsJewel) {
        if (jewelMesh.parent !== model.toolMount) model.toolMount.add(jewelMesh);
        jewelMesh.position.set(0, 0, 0);
        jewelMesh.rotation.set(0, 0, 0);
        jewelMesh.visible = visible;
      }
    }
    if (jewelMesh && jewelSideLoc === null) {
      if (jewelMesh.parent !== toolsGroup) toolsGroup.add(jewelMesh);
      jewelMesh.rotation.set(0, 0, 0);
      jewelMesh.visible = false;
    }
    handsPair.root.visible = anyHand;
    handsPair.root.updateMatrixWorld(true);
  }

  /** Draws the world for the session, both eyes: the renderer draws once for each eye of the session's view. */
  drawSession(sample: SessionSample): void {
    if (!this.walkSim || !this.blockout || !this.sessionRig || !this.sessionState) return;
    const w = this.walkSim.state.walker;
    let pose = sessionRigPose(this.sessionState, sample, w);
    this.sessionDrawnMech = this.walkSim.state.mechanisms;
    // Between ticks: the floor space stands between where the last two ticks put it, by the part of a tick the
    // frame's time stands past the last one. The state is not touched; the head and the hands are never held back.
    const a = this.sessionAlpha;
    const p0 = this.sessionPrev;
    const p1 = this.sessionCur;
    if (p0 && p1 && a < 1) {
      let dyaw = p1.yaw - p0.yaw;
      dyaw -= Math.round(dyaw / (2 * Math.PI)) * 2 * Math.PI;
      pose = { x: p0.x + (p1.x - p0.x) * a, y: p0.y + (p1.y - p0.y) * a, z: p0.z + (p1.z - p0.z) * a, yaw: p0.yaw + dyaw * a };
      // Every moving thing the state keeps as a progress: drawn between its last two ticks as well.
      let moving = false;
      const mech: any = { ...this.walkSim.state.mechanisms };
      for (const k of Object.keys(p1.progress)) {
        const v0 = p0.progress[k];
        const v1 = p1.progress[k];
        if (v0 === undefined || v0 === v1) continue;
        const dot = k.indexOf('.');
        if (dot < 0) mech[k] = v0 + (v1 - v0) * a;
        else {
          // A number inside a record or a list of the state: the draw gets a copy, the state is not touched.
          const outer = k.slice(0, dot);
          if (mech[outer] === (this.walkSim.state.mechanisms as any)[outer]) mech[outer] = Array.isArray(mech[outer]) ? [...mech[outer]] : { ...mech[outer] };
          mech[outer][k.slice(dot + 1)] = v0 + (v1 - v0) * a;
        }
        moving = true;
      }
      if (moving) { this.syncBlockoutVisuals(mech); this.sessionBlendDrawn = true; this.sessionDrawnMech = mech; }
    }
    this.sessionRig.position.set(pose.x, pose.y, pose.z);
    this.sessionRig.rotation.set(0, pose.yaw, 0);
    this.sessionRig.updateMatrixWorld(true);

    this.placeSessionHands(pose, sample);
    this.blockout.restoreWorldMessagesBaseScale();

    // The session's eye views have no parent: the session places them in the world itself, each frame. A part that
    // asks such a view where it stands (getWorldPosition, from a hook in the middle of the draw) would otherwise put it
    // back in the room's own space, for the rest of that eye's drawing and for sessionReport(). Their world places
    // are the session's alone to set.
    const sessionEyes: any = this.renderer.xr.isPresenting ? this.renderer.xr.getCamera() : null;
    if (sessionEyes) { sessionEyes.matrixWorldAutoUpdate = false; for (const c of sessionEyes.cameras) c.matrixWorldAutoUpdate = false; }
    this.renderer.toneMappingExposure = this.sampler.exposure;
    const prevSkipEnvCapture = this.scene.userData.skipEnvCapture;
    const skipEscapeEnvRecapture =
      this.walkSim?.state.mechanisms.escapeActive === true &&
      (this.blockout.galleryUnit?.getEnvCaptureStats()?.zoneCaptureCount ?? 0) > 0;
    if (skipEscapeEnvRecapture) {
      this.scene.userData.skipEnvCapture = true;
    }
    const sessionRenderStartMs = realNowMs();
    try {
      const cullCam = sessionEyes ?? this.camera;
      const pillarsFarDoorShut = (this.walkSim?.state.mechanisms.pillarsFarDoorOpenProgress ?? 0) <= 0;
      const krGroup = this.blockout.areas.get('6')?.group;
      const krEntry = krGroup?.getObjectByName('keyroom_door_entry');
      const krExit = krGroup?.getObjectByName('keyroom_door_exit');
      const keyRoomEntryShut = krEntry ? krEntry.position.y <= KEYROOM_DOORS.entry.shutCenterY + 1e-3 : false;
      const keyRoomExitShut = krExit ? krExit.position.y <= KEYROOM_DOORS.exit.shutCenterY + 1e-3 : false;
      this.galleryNorthScissor.scanIfNeeded(this.scene);
      this.galleryNorthScissor.cullOutsideDoorway(this.scene, cullCam);
      this.doorwayPortalCuller.scanIfNeeded(this.scene);
      this.doorwayPortalCuller.cull(this.scene, cullCam, {
        pillarsFarDoorShut,
        keyRoomEntryShut,
        keyRoomExitShut,
      });
      this.instanceFrustumCuller.scanIfNeeded(this.scene);
      this.instanceFrustumCuller.cull(cullCam, this.tier === 'rough');
      this.renderer.render(this.scene, this.camera);
    } finally {
      this.instanceFrustumCuller.settle();
      this.doorwayPortalCuller.settle();
      this.galleryNorthScissor.settle(this.renderer);
      this.scene.userData.skipEnvCapture = prevSkipEnvCapture;
    }
    this.lastSessionRenderMs = realNowMs() - sessionRenderStartMs;
    this.warmupFrameToken += 1;
    this.stepEngineWarmup(this.camera, null, true);
    if (this.sessionPace) {
      // The middle of the eye views as they were drawn, in the world: what the wearer's eye is carried by.
      const xr: any = this.renderer.xr;
      const e = (xr.isPresenting ? xr.getCamera() : this.camera).matrixWorld.elements;
      this.sessionDrawTrace.push({ ticks: this.sessionCount.ticks, alpha: a, x: pose.x, y: pose.y, z: pose.z, yaw: pose.yaw, eyeX: e[12], eyeZ: e[14], doorY: this.blockout.refs.tombDoorSlab ? this.blockout.refs.tombDoorSlab.position.y : null, things: this.sessionDrawnThings() });
      if (this.sessionPace.left === 0) this.sessionPace = null;
    }
    if (this.clock.stepped && this.sessionQueue === 0 && !this.sessionPace) this.finishSessionWaits();
  }

  /**
   * For the tests of the draw between ticks: where the other moving things were drawn in the last frame. A part's
   * own place in the scene where the staging has one part to read, else the number the picture was drawn from.
   */
  private sessionDrawnThings(): Record<string, number | null> {
    const refs = this.blockout!.refs;
    const dm: any = this.sessionDrawnMech ?? this.walkSim!.state.mechanisms;
    const blade = refs.blades && refs.blades[0] ? refs.blades[0] : null;
    return {
      farDoorX: refs.pillarsFarDoorLeft ? refs.pillarsFarDoorLeft.position.x : null,
      bridgeDeployed: this.blockout!.bridgeUnit ? this.blockout!.bridgeUnit.breakableDeck.getDeployed() : null,
      keySlabsDrawnFrom: dm.keyRoomDoorDropProgress,
      ceilingY: refs.keyRoomCeilingSlab ? refs.keyRoomCeilingSlab.position.y : null,
      lidX: refs.sarcophagusLid ? refs.sarcophagusLid.position.x : null,
      sandBurialDrawnFrom: dm.escapeSandLevelM.burial,
      bladeDrawnFrom: dm.bladeAnglesRad[0],
      bladeTurn: blade ? blade.rotation.x + blade.rotation.y + blade.rotation.z : null,
    };
  }

  /** Where the session's floor space stands now, and every progress of the moving things: what a draw blends. */
  private sessionDrawnNow(sample: SessionSample): SessionDrawn {
    const pose = sessionRigPose(this.sessionState!, sample, this.walkSim!.state.walker);
    const progress: Record<string, number> = {};
    const mech: any = this.walkSim!.state.mechanisms;
    // Every number of the state a moving thing is drawn from: the progresses, the lengths in metres (the spiked
    // ceiling's drop), the sand's depth in each room of the escape, and the four blades' angles in the rooms they
    // can be seen from (they swing on every tick, so elsewhere they would only cost a second sync of the scene).
    const bladesSeen = ['4', '5', '6'].includes(this.walkSim!.state.areaId);
    for (const k of Object.keys(mech)) {
      const v = mech[k];
      if (typeof v === 'number') { if (k.endsWith('Progress') || k.endsWith('M')) progress[k] = v; }
      else if (k === 'escapeSandLevelM' && v) for (const r of Object.keys(v)) progress[`${k}.${r}`] = v[r];
      else if (k === 'bladeAnglesRad' && bladesSeen && Array.isArray(v)) v.forEach((angle: number, i: number) => { progress[`${k}.${i}`] = angle; });
    }
    return { x: pose.x, y: pose.y, z: pose.z, yaw: pose.yaw, progress };
  }

  /**
   * A test asks for `frames` frames of a display of `hz`: each frame's time is made by the test (its number over
   * hz), the whole ticks follow by the clock's own rule, and the draw blends the last two ticks, or not (`blend`).
   */
  queueSessionFrames(frames: number, hz: number, blend = true): Promise<number> {
    if (!this.sessionRig) return Promise.reject(new Error('no session is running'));
    if (!this.clock.stepped) this.clock.takeOver();
    const pace = new FixedClock(this.config.clock);
    pace.followRealTime(0);
    this.sessionDrawTrace = [];
    this.sessionPace = { clock: pace, hz, frame: 0, left: Math.max(1, Math.floor(frames)), blend };
    return new Promise((done) => { this.sessionWaits.push(() => done(this.walkSim ? this.walkSim.state.tick : 0)); });
  }

  private finishSessionWaits(): void {
    const waits = this.sessionWaits;
    this.sessionWaits = [];
    for (const done of waits) done();
  }

  /** A test asks the session's frames to step `ticks` ticks, `perFrame` to a frame; it has taken the clock. */
  queueSessionTicks(ticks: number, perFrame = 1): Promise<number> {
    if (!this.sessionRig) return Promise.reject(new Error('no session is running'));
    if (!this.clock.stepped) this.clock.takeOver();
    this.sessionPerFrame = Math.max(1, Math.min(this.clock.maxCatchUpTicks, Math.floor(perFrame)));
    this.sessionQueue += Math.max(0, Math.floor(ticks));
    return new Promise((done) => { this.sessionWaits.push(() => done(this.walkSim ? this.walkSim.state.tick : 0)); });
  }

  /**
   * A test alone, once it holds the clock: puts the walker at a place of the layout, on its floor. The rooms past
   * the door seal have no live use by a hand yet, so no stick can walk there; a run that must stand there says so.
   */
  placeWalkerInSession(x: number, z: number, yaw?: number): boolean {
    if (!this.walkSim || !this.sessionState || !this.clock.stepped) return false;
    const w = this.walkSim.state.walker;
    w.x = x;
    w.z = z;
    w.y = floorHeightAt(x, z);
    w.eyeY = w.y + this.config.walk.eyeHeightM;
    this.walkSim.state.areaId = areaIdAtPosition(x, z);
    if (yaw !== undefined) { this.sessionState.rigYaw += yaw - w.yaw; w.yaw = yaw; }
    this.sessionPrev = null;
    this.sessionCur = null;
    this.sessionTrace.push(JSON.stringify({ place: [x, z, yaw ?? null] }));
    if (this.mode === 'live') this.blockout?.ensureUnitsForZ(z);
    this.syncBlockoutVisuals();
    return true;
  }

  /**
   * A test alone, once it holds the clock: sets numbers of the mechanisms' state (a slab dropped, the escape's
   * sand risen), for places no hand can bring about in the live code yet. Written into the inputs.
   */
  setSessionMechanisms(patch: Record<string, unknown>): boolean {
    if (!this.walkSim || !this.sessionState || !this.clock.stepped) return false;
    const m: any = this.walkSim.state.mechanisms;
    for (const k of Object.keys(patch)) {
      if (!(k in m)) return false;
      const v: any = patch[k];
      if (v && typeof v === 'object' && !Array.isArray(v) && m[k] && typeof m[k] === 'object') Object.assign(m[k], v);
      else m[k] = v;
    }
    this.sessionPrev = null;
    this.sessionCur = null;
    this.sessionTrace.push(JSON.stringify({ mechanisms: patch }));
    this.syncBlockoutVisuals();
    return true;
  }

  /** The session's numbers, with the turn as the walker's option has it. */
  private sessionTurnNumbers() {
    const n = sessionNumbers(this.config);
    return this.sessionTurnMode ? { ...n, turn: this.sessionTurnMode } : n;
  }

  /** A test alone, once it holds the clock: the session's turn, 'snap' or 'smooth' (the walker's option, walk.turn). */
  setSessionTurn(mode: 'snap' | 'smooth'): boolean {
    if (!this.sessionState || !this.clock.stepped) return false;
    this.sessionTurnMode = mode;
    this.sessionTrace.push(JSON.stringify({ turn: mode }));
    return true;
  }

  /** What a test reads of a session: its counts, the walker, the hands' things, the actions and two hashes. */
  sessionReport(): any {
    const s = this.walkSim ? this.walkSim.state : null;
    const text = new TextEncoder();
    const xr: any = this.renderer.xr;
    const eyes = xr.isPresenting ? xr.getCamera().cameras.length : 0;
    return {
      inSession: this.inSession,
      presenting: Boolean(xr.isPresenting),
      eyes,
      clockTaken: this.clock.stepped,
      frames: this.sessionCount.frames,
      steppedFrames: this.sessionCount.steppedFrames,
      ticks: this.sessionCount.ticks,
      queued: this.sessionQueue,
      tick: s ? s.tick : 0,
      areaId: s ? s.areaId : '',
      walker: s ? { x: s.walker.x, y: s.walker.y, z: s.walker.z, yaw: s.walker.yaw, pitch: s.walker.pitch, moving: s.walker.moving, running: s.walker.running } : null,
      // The middle of the eye views the session's camera drew last, in the world.
      eye: (() => {
        const views: THREE.Camera[] = xr.isPresenting ? xr.getCamera().cameras : [this.camera];
        const sum = new THREE.Vector3();
        const v = new THREE.Vector3();
        for (const c of views) sum.add(v.setFromMatrixPosition(c.matrixWorld));
        if (views.length) sum.multiplyScalar(1 / views.length);
        return [sum.x, sum.y, sum.z];
      })(),
      // The way the session's camera looked when it drew last, in the world.
      eyeAxis: (() => {
        const e = (xr.isPresenting ? xr.getCamera() : this.camera).matrixWorld.elements;
        const n = Math.hypot(e[8], e[9], e[10]) || 1;
        return [-e[8] / n, -e[9] / n, -e[10] / n];
      })(),
      rig: this.sessionRig ? { x: this.sessionRig.position.x, y: this.sessionRig.position.y, z: this.sessionRig.position.z, yaw: this.sessionRig.rotation.y } : null,
      tools: s ? Object.fromEntries(ALL_TOOL_IDS.map((id) => [id, { location: s.tools.inventory[id].location, lit: s.tools.inventory[id].lit, position: s.tools.positions[id] }])) : {},
      torchHolderId: s ? s.tools.torchHolderId : null,
      // Each message with where it falls in each eye view drawn last (x and y from -1 to 1 across the view, z the depth).
      messages: s ? [...s.tools.activeMessages, ...s.tools.doorSealMessages].map((m) => ({
        thing: m.thing, kind: m.kind, text: m.text, worldPosition: m.worldPosition, atReadingDistance: m.atReadingDistance, opacity: m.opacity ?? 1,
        inEyes: (xr.isPresenting ? (xr.getCamera().cameras as THREE.Camera[]) : []).map((c) => {
          const v = new THREE.Vector3(m.worldPosition[0], m.worldPosition[1], m.worldPosition[2]).project(c);
          return [v.x, v.y, v.z];
        }),
      })) : [],
      // The words as they are drawn: each sprite of the scene with its size, and where its four edges fall in each
      // eye view drawn last (a sprite is turned to each eye). The things the same way, by the corners of their boxes.
      words: this.blockout ? this.blockout.messagesGroup.children.map((o) => {
        const sp = o as THREE.Sprite;
        const centre = sp.getWorldPosition(new THREE.Vector3());
        const cx = sp.center ? sp.center.x : 0.5;
        const cy = sp.center ? sp.center.y : 0.5;
        return {
          position: [centre.x, centre.y, centre.z], size: [sp.scale.x, sp.scale.y], visible: sp.visible,
          opacity: (sp.material as THREE.SpriteMaterial).opacity,
          inEyes: (xr.isPresenting ? (xr.getCamera().cameras as any[]) : []).map((c) => {
            const m = c.matrixWorld.elements;
            const right = new THREE.Vector3(m[0], m[1], m[2]).normalize();
            const up = new THREE.Vector3(m[4], m[5], m[6]).normalize();
            const eyeAt = new THREE.Vector3(m[12], m[13], m[14]);
            const corner = (u: number, v: number) => centre.clone().addScaledVector(right, (u - cx) * sp.scale.x).addScaledVector(up, (v - cy) * sp.scale.y).project(c);
            const a = corner(0, 0);
            const b = corner(1, 1);
            const far = eyeAt.distanceTo(centre);
            return {
              rect: [Math.min(a.x, b.x), Math.min(a.y, b.y), Math.max(a.x, b.x), Math.max(a.y, b.y)], depth: (a.z + b.z) / 2, far,
              heightDeg: (2 * Math.atan(sp.scale.y / 2 / (far || 1)) * 180) / Math.PI,
              heightPx: c.viewport ? (Math.abs(b.y - a.y) / 2) * c.viewport.w : 0,
            };
          }),
        };
      }) : [],
      things: this.blockout ? Object.fromEntries(ALL_TOOL_IDS.map((id) => {
        const obj = this.blockout!.toolMeshes.get(id);
        if (!obj) return [id, null];
        const box = new THREE.Box3().setFromObject(obj);
        return [id, {
          visible: obj.visible, box: [box.min.x, box.min.y, box.min.z, box.max.x, box.max.y, box.max.z],
          inEyes: (xr.isPresenting ? (xr.getCamera().cameras as any[]) : []).map((c) => {
            const m = c.matrixWorld.elements;
            const eyeAt = new THREE.Vector3(m[12], m[13], m[14]);
            let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, depth = Infinity, far = Infinity;
            for (let i = 0; i < 8; i++) {
              const p = new THREE.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z);
              far = Math.min(far, eyeAt.distanceTo(p));
              p.project(c);
              x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); depth = Math.min(depth, p.z);
            }
            return { rect: [x0, y0, x1, y1], depth, far };
          }),
        }];
      })) : {},
      mechanisms: s ? { doorSealBrushed: s.mechanisms.doorSealBrushed, doorSunDiscFitted: s.mechanisms.doorSunDiscFitted, doorSunDiscTurned: s.mechanisms.doorSunDiscTurned, tombDoorOpenProgress: s.mechanisms.tombDoorOpenProgress, keyRoomDoorDropProgress: s.mechanisms.keyRoomDoorDropProgress, escapeActive: s.mechanisms.escapeActive, escapeFurthestRoom: s.mechanisms.escapeFurthestRoom, escapeSandLevelM: { ...s.mechanisms.escapeSandLevelM } } : {},
      actions: this.sessionActions,
      drawn: this.sessionDrawTrace,
      inputsSha256: sha256Bytes(text.encode(this.sessionTrace.join('\n'))),
      inputsCount: this.sessionTrace.length,
      stateSha256: s ? sha256Bytes(text.encode(JSON.stringify(this.walkSim!.snapshot()))) : '',
    };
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
      this.setBlockoutReadingTestLighting('bright');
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
    this.setBlockoutReadingTestLighting('dark');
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
    const rawMsgs: WorldMessagePlacement[] = this.readingTestView
      ? this.readingTestMessages
      : this.walkSim
        ? [...this.walkSim.state.tools.activeMessages, ...this.walkSim.state.tools.doorSealMessages]
        : [];
    const crateReady = this.blockout.isOpenCrateReady();
    const msgs: WorldMessagePlacement[] =
      this.readingTestView || crateReady || !this.walkSim
        ? rawMsgs
        : rawMsgs.filter((m) => {
            if (m.kind !== 'take') return true;
            const toolState = this.walkSim!.state.tools.inventory[m.thing as keyof typeof this.walkSim.state.tools.inventory];
            return !(toolState && toolState.location === 'camp_crate');
          });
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
      // Warm torchlight matching config/look.json lightGroups.torch (#ff9838, 16 cd, 11.5 m, decay 2.0)
      const light = new THREE.PointLight(
        CARRIED_TORCH_COLOR,
        0,
        CARRIED_TORCH_DISTANCE,
        CARRIED_TORCH_DECAY,
      );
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
    torchRoot.position.set(0, -0.08, 0);
    torchRoot.rotation.set(-0.20, 0.0, 0.08);
    torchAsset.update(timeS, true);

    const prybarRoot = toolMeshes.get('prybar');
    if (prybarRoot) {
      handsPair.right.toolMount.add(prybarRoot);
      prybarRoot.visible = true;
      prybarRoot.position.set(0, -0.06, 0);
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
      const brushRoot = toolMeshes.get('brush');
      if (brushRoot) {
        toolsGroup.add(brushRoot);
        brushRoot.rotation.set(0, 0, 0);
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
    handsPair.left.root.position.set(-0.22 + swayX, -0.11 + bob * 0.85, -0.54);
    handsPair.left.root.rotation.set(0.14 + wristPitchL, 0.24, -0.12 + wristRollL);

    handsPair.right.root.position.set(0.22 + swayX, -0.11 + bob, -0.52);
    handsPair.right.root.rotation.set(0.14 + wristPitchR, -0.24, 0.12 + wristRollR);

    torchAsset.update(PHASE3_STILL_TICK / this.config.clock.tickHz + phaseS, true);
  }

  private syncCarriedTorchAndHands(): void {
    const simTimeS =
      (this.walkSim ? this.walkSim.state.tick : PHASE3_STILL_TICK) / this.config.clock.tickHz +
      this.handsMotionPhaseS;
    const torchIntensity = evaluateCarriedTorchIntensity(simTimeS);
    const handsLight = this.blockout?.torchAsset.light ?? null;
    const tools = this.walkSim?.state.tools;
    const torchInWorldHolder = tools?.inventory.torch.location === 'door_seal_holder' ||
      (tools?.inventory.torch.location === 'rides_at' && tools.torchHolderId !== null);
    const torchOnGroundLit =
      tools?.inventory.torch.location === 'ground' && Boolean(tools.inventory.torch.lit);
    const livePlayMode = !this.readingTestView && !this.activePhase3View && Boolean(this.walkSim);

    if (livePlayMode) {
      if (this.carriedTorchLight) {
        this.carriedTorchLight.intensity = 0;
      }
      const torchHeldLit =
        (tools?.inventory.torch.location === 'main_hand' || tools?.inventory.torch.location === 'other_hand') &&
        Boolean(tools?.inventory.torch.lit);
      if (handsLight) {
        if (torchHeldLit) {
          if (this.blockout && !this.blockout.handsPair.root.visible) {
            computeStandInTorchPosition(this.camera, this.liveTorchWorldPos);
            handsLight.position.copy(this.liveTorchWorldPos);
            handsLight.updateMatrixWorld(true);
          } else {
            this.syncCarriedTorchLightWorldPosition();
          }
          handsLight.color.setHex(CARRIED_TORCH_COLOR);
          handsLight.intensity = torchIntensity;
          handsLight.distance = CARRIED_TORCH_DISTANCE;
          handsLight.decay = CARRIED_TORCH_DECAY;
          setCarriedFlameBurning(torchIntensity > 0);
        } else if (torchInWorldHolder || torchOnGroundLit) {
          this.syncCarriedTorchLightWorldPosition();
          setCarriedFlameBurning(false);
        } else {
          handsLight.intensity = 0;
          setCarriedFlameBurning(false);
        }
      } else {
        setCarriedFlameBurning(false);
      }
    } else if (this.carriedTorchActive && this.mountedToolsInHands && handsLight) {
      // Single-source mutual exclusion: hands flame light burns at config/look.json strength; stand-in is OFF.
      handsLight.color.setHex(CARRIED_TORCH_COLOR);
      handsLight.intensity = torchIntensity;
      handsLight.distance = CARRIED_TORCH_DISTANCE;
      handsLight.decay = CARRIED_TORCH_DECAY;
      handsLight.visible = true;
      if (this.carriedTorchLight) {
        this.carriedTorchLight.intensity = 0;
        this.carriedTorchLight.visible = false;
      }
      setCarriedFlameBurning(torchIntensity > 0);
    } else if (this.carriedTorchActive && this.carriedTorchLight) {
      computeStandInTorchPosition(this.camera, this.carriedTorchLight.position);
      this.carriedTorchLight.color.setHex(CARRIED_TORCH_COLOR);
      this.carriedTorchLight.intensity = torchIntensity;
      this.carriedTorchLight.distance = CARRIED_TORCH_DISTANCE;
      this.carriedTorchLight.decay = CARRIED_TORCH_DECAY;
      this.carriedTorchLight.visible = true;
      if (handsLight && !torchInWorldHolder) {
        handsLight.intensity = 0;
        handsLight.visible = false;
      }
      setCarriedFlameBurning(torchIntensity > 0);
    } else {
      if (this.carriedTorchLight) {
        this.carriedTorchLight.intensity = 0;
        this.carriedTorchLight.visible = false;
      }
      if (handsLight && !torchInWorldHolder) {
        handsLight.intensity = 0;
        handsLight.visible = false;
      }
      setCarriedFlameBurning(false);
    }

    if (this.blockout && this.mountedToolsInHands) {
      const handsRoot = this.blockout.handsPair.root;
      handsRoot.visible = true;
      handsRoot.position.copy(this.camera.position);
      handsRoot.quaternion.copy(this.camera.quaternion);
      handsRoot.updateMatrixWorld(true);
      this.syncCarriedTorchLightWorldPosition();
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

  /** Mount or unmount first-person explorer hands with lit Hero Torch (left) and Forged Pry Bar (right). */
  setHandsMounted(mounted: boolean, phaseS = 0): { mounted: boolean } {
    if (mounted) {
      this.carriedTorchActive = true;
      this.mountToolsInHands(Number.isFinite(phaseS) ? phaseS : 0);
    } else {
      this.unmountToolsFromHands();
    }
    return { mounted: this.mountedToolsInHands };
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

  /**
   * `ramp.s03`: the entry ramp from the camera world/layout.json gives picture P03 (S03), with the brazier and the
   * three wall torches lit and the doorway's daylight on, beside `SR3 03`. The sun and sky of the canyon are turned
   * down as in the dark views: inside the ramp the light is the doorway's and the fires'.
   */
  setRampS03View(): { view: string; camera: { pos: [number, number, number]; lookAt: [number, number, number]; vfovDeg: number } } {
    if (!this.blockout || !this.walkSim) {
      throw new Error(`view "${RAMP_S03_VIEW}" requires scene=blockout`);
    }
    this.readingTestView = null;
    this.readingTestMessages = [];
    this.readingTestCamera = null;
    this.activePhase3View = null;
    const s = this.walkSim.state;
    s.tick = PHASE3_STILL_TICK;
    this.clock.tick = PHASE3_STILL_TICK;
    s.areaId = '3';
    s.mechanisms.escapeActive = false;
    s.mechanisms.rampBrazierLit = true;
    s.mechanisms.rampWallTorchesLit = [true, true, true];
    s.mechanisms.dartStonePressed = false;
    s.mechanisms.tombDoorOpenProgress = 1;      // the doorway at the top stands open: its daylight is on
    this.syncBlockoutVisuals();
    this.setBlockoutReadingTestLighting('dark');
    this.blockout.rampUnit.setDaylightStrength(1.0);
    this.blockout.rampUnit.update(PHASE3_STILL_TICK / this.config.clock.tickHz);
    this.scene.background = new THREE.Color(0x050507);
    this.scene.fog = new THREE.FogExp2(RAMP_S03_FOG.color, RAMP_S03_FOG.density);
    this.sampler.exposure = RAMP_S03_EXPOSURE;
    this.unmountToolsFromHands();
    this.carriedTorchActive = false;
    if (this.carriedTorchLight) this.carriedTorchLight.intensity = 0;
    const cam = this.setCamera(RAMP_S03_CAMERA.p, RAMP_S03_CAMERA.lookAt, RAMP_S03_CAMERA.vfovDeg);
    return { view: RAMP_S03_VIEW, camera: cam };
  }

  /**
   * Seed the four fixed escape views (`escape.test`, `escape.s12`, `escape.s13a`, `escape.s13b`)
   * with the real recorded walk mechanism state (Ruling 538eh / 538ej / 538el).
   */
  private seedEscapeRealWalkMechanisms(m: NonNullable<Engine['walkSim']>['state']['mechanisms']): void {
    m.escapeActive = true;
    m.scorpionEmerged = true;
    m.scorpionDefeated = true;
    m.scorpionHitsTaken = m.scorpionHitsRequired;
    m.scorpionPosition = [0, -2.9, -98.8];
    m.pillarsFarDoorOpenProgress = 1;
    m.tombDoorOpenProgress = 1;
    m.doorSealBrushed = true;
    m.doorSunDiscFitted = true;
    m.doorSunDiscTurned = true;
    m.bridgeSwingProgress = 1;
    m.keyTaken = true;
    m.keyRoomDoorsLockedOpen = true;
    m.keyRoomGearsJammed = false;
    m.sarcophagusUnlocked = true;
    m.sarcophagusLidOpenProgress = 1;
    m.maskLifted = true;
    m.galleryTorchesLit = [
      true, false, true, false, true, false, true, false,
      false, true, false, true, false, true, false, true,
    ];
    m.burialOilLit = true;
    m.burialOilFireProgress = 1;
    m.keyRoomWallTorchesLit = [true, true];
    m.bridgeOilBasinLit = true;
    m.bridgeFarBowlsLit = true;
    m.pillarsOilLit = true;
    m.pillarsOilFireProgress = 1;
    m.mirrorsAligned = [true, true, true, true];
    m.sunBeamHitsSeal = true;
    m.rampBrazierLit = true;
    m.rampWallTorchesLit = [true, true, true];
  }

  /**
   * Configure the test view of the blade bridge (S06: deck across, four blades swinging, all fires lit) or of
   * the key room (S07: the spiked slab 0.7 m down, the far door shut, both wall torches lit).
   */
  setUnitTestView(view: UnitTestViewName): {
    view: UnitTestViewName;
    tick: number;
    camera: { pos: [number, number, number]; lookAt: [number, number, number]; vfovDeg: number };
  } {
    if (!this.blockout || !this.walkSim) {
      throw new Error(`view "${view}" requires scene=blockout`);
    }
    this.readingTestView = null;
    this.readingTestMessages = [];
    this.readingTestCamera = null;
    this.activePhase3View = null;
    this.unmountToolsFromHands();
    this.carriedTorchActive = false;
    if (this.carriedTorchLight) this.carriedTorchLight.intensity = 0;

    const s = this.walkSim.state;
    s.tick = PHASE3_STILL_TICK;
    this.clock.tick = PHASE3_STILL_TICK;
    s.areaId =
      view === 'pillars.test'
        ? '4'
        : view === 'treasury.test'
          ? '4a'
          : view === 'bridge.test'
            ? '5'
            : view === 'keyroom.test'
              ? '6'
              : '9';
    const m = s.mechanisms;
    m.escapeActive = view === 'escape.test';
    m.bridgeSwingProgress = 1;
    m.bladeFallen = [false, false, false, false];
    m.bridgeOilBasinLit = true;
    m.bridgeFarBowlsLit = true;
    m.keyTaken = false;
    m.keyRoomWallTorchesLit = [true, true];
    m.keyRoomCeilingDropM = view === 'keyroom.test' ? KEYROOM_TEST_CEILING_DROP_M : 0;
    m.keyRoomDoorDropProgress = 0;
    // S04 (pillars.test) shows the lit side oil troughs and reflected mirror-to-door sunbeam
    // with the carved far door closed, matching SR1 04 Hall of Pillars.
    m.pillarsOilLit = view === 'pillars.test';
    m.pillarsOilFireProgress = view === 'pillars.test' ? 1 : 0;
    m.mirrorsAligned =
      view === 'pillars.test' ? [true, true, true, true] : [false, false, false, false];
    m.sunBeamHitsSeal = view === 'pillars.test';
    // S06 is seen from the hall of pillars through its far door: the leaves stand open;
    // S04 (pillars.test) sees the closed carved far door at the end of the hall.
    m.pillarsFarDoorOpenProgress = view === 'bridge.test' ? 1 : 0;
    if (view === 'escape.test') {
      this.seedEscapeRealWalkMechanisms(m);
    }

    // underground: no daylight; the rooms' own fires light them
    this.setBlockoutReadingTestLighting('dark');
    this.scene.background = new THREE.Color(0x050507);
    this.scene.fog = new THREE.FogExp2(0x07090f, 0.016);
    this.sampler.exposure = 1.12;
    this.syncBlockoutVisuals();
    // S07 is seen from the way in, so that door stays up; the far door is shut
    if (view === 'keyroom.test') this.blockout.keyroomUnit.setDoorsShut(false, true);

    const c = UNIT_TEST_CAMERAS[view];
    const cam = this.setCamera(c.p, c.lookAt, c.vfovDeg);
    return { view, tick: PHASE3_STILL_TICK, camera: cam };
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

    // Dark underground gallery lighting + exponential haze + gallery exposure from config/look.json.
    // The far end of the hall falls to black (LOOK): a near-black haze, thick enough to close the last bays.
    this.setBlockoutReadingTestLighting('dark');
    this.scene.background = new THREE.Color(0x020203);
    this.scene.fog = new THREE.FogExp2(0x020203, 0.05);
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
      // The wall torches stand unlit, as the walker finds them: with them burning, their light lay so evenly
      // over the floor that the carried torch added nothing to see (floor beside the walker, measured: the same
      // with the carried light at 2.6 and at 5.5). Here the carried torch is the light, and its pool can be judged.
      s.mechanisms.galleryTorchesLit = LOOK_SAMPLE_TORCHES_LIT.map(() => false);
      s.mechanisms.scorpionEmerged = false;
      s.mechanisms.scorpionPosition = [...SCORPION_REST_POS];
      this.syncBlockoutVisuals();
      this.blockout.scorpionRig.resetToRest();

      // Carried torch parameters come exclusively from config/look.json via syncCarriedTorchAndHands().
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
    this.carriedTorchActive = true;
    const cam = this.setCamera(camPos, camTarget, defaultVfov);
    return {
      view,
      tick: PHASE3_STILL_TICK,
      camera: cam,
      carriedTorchPos: [torchLight.position.x, torchLight.position.y, torchLight.position.z],
    };
  }

  /** Configure one of the Phase 4 Dig Camp / Tomb Front / Entry Ramp views (`camp.test`, `front.test`, `ramp.test`). */
  setPhase4View(view: Phase4ViewName): {
    view: Phase4ViewName;
    tick: number;
    camera: { pos: [number, number, number]; lookAt: [number, number, number]; vfovDeg: number };
  } {
    if (!this.blockout || !this.walkSim) {
      throw new Error(`Phase 4 view "${view}" requires scene=blockout`);
    }
    this.readingTestView = null;
    this.readingTestMessages = [];
    this.readingTestCamera = null;
    this.activePhase3View = null;
    this.carriedTorchActive = false;
    this.unmountToolsFromHands();

    const s = this.walkSim.state;
    s.tick = PHASE3_STILL_TICK;
    this.clock.tick = PHASE3_STILL_TICK;
    s.mechanisms.escapeActive = false;

    const camSpec = PHASE4_CAMERAS[view];
    if (view === 'camp.test') {
      s.areaId = '1';
      this.setBlockoutReadingTestLighting('bright');
      this.scene.background = new THREE.Color(0xdca87c);
      this.scene.fog = new THREE.Fog(
        EXTERIOR_ATMOSPHERE_SPEC.fogColorHex,
        EXTERIOR_ATMOSPHERE_SPEC.fogNearM,
        EXTERIOR_ATMOSPHERE_SPEC.fogFarM,
      );
      this.sampler.exposure = 1.04;
      this.syncBlockoutVisuals();
    } else if (view === 'front.test') {
      s.areaId = '2';
      s.mechanisms.tombDoorOpenProgress = 0;
      this.setBlockoutReadingTestLighting('bright');
      this.scene.background = new THREE.Color(0xc9966e);
      this.scene.fog = new THREE.FogExp2(0xc48f67, 0.0085);
      this.sampler.exposure = 1.02;
      this.syncBlockoutVisuals();
      if (this.blockout.frontUnit) {
        this.blockout.frontUnit.entrySlab.position.y = 1.6;
        this.blockout.frontUnit.update(PHASE3_STILL_TICK / this.config.clock.tickHz);
      }
    } else {
      s.areaId = '3';
      s.mechanisms.tombDoorOpenProgress = 1;
      this.setBlockoutReadingTestLighting('dark');
      this.scene.background = new THREE.Color(0x0b0908);
      this.scene.fog = new THREE.FogExp2(0x14100d, 0.018);
      this.sampler.exposure = 1.1;
      this.syncBlockoutVisuals();
      this.blockout.rampUnit?.setDaylightStrength(1.0);
      this.blockout.rampUnit?.setFiresLit([true, true, true, true, true, true], PHASE3_STILL_TICK / this.config.clock.tickHz);
    }

    const cam = this.setCamera(camSpec.p, camSpec.lookAt, camSpec.vfovDeg);
    return {
      view,
      tick: PHASE3_STILL_TICK,
      camera: cam,
    };
  }

  /** Configure a still of the corridors kit: the fires of the rooms on both sides of the doorway lit. */
  setCorridorsView(view: CorridorsViewName): {
    view: CorridorsViewName;
    tick: number;
    camera: { pos: [number, number, number]; lookAt: [number, number, number]; vfovDeg: number };
  } {
    if (!this.blockout || !this.walkSim) {
      throw new Error(`view "${view}" requires scene=blockout`);
    }
    this.readingTestView = null;
    this.readingTestMessages = [];
    this.readingTestCamera = null;
    this.activePhase3View = null;

    const spec = CORRIDORS_VIEWS[view];
    const s = this.walkSim.state;
    s.tick = PHASE3_STILL_TICK;
    this.clock.tick = PHASE3_STILL_TICK;
    s.areaId = spec.areaId;
    s.mechanisms.escapeActive = false;
    // pillars view: the scorpion rests; gallery view: it has come out to its fighting place, which lies behind the camera
    s.mechanisms.scorpionDefeated = false;
    s.mechanisms.scorpionEmerged = false;
    s.mechanisms.scorpionPosition = [...SCORPION_REST_POS];
    if (view === 'corridors.pillars') {
      s.mechanisms.rampBrazierLit = true;
      s.mechanisms.rampWallTorchesLit = [true, true, true];
      s.mechanisms.pillarsOilLit = true;
      s.mechanisms.pillarsOilFireProgress = 1;
    } else {
      s.mechanisms.galleryTorchesLit = s.mechanisms.galleryTorchesLit.map(() => true);
      s.mechanisms.burialOilLit = true;
      s.mechanisms.burialOilFireProgress = 1;
      s.mechanisms.scorpionEmerged = true;
      s.mechanisms.scorpionPosition = [...SCORPION_FIGHT_POS];
    }

    this.setBlockoutReadingTestLighting('dark');
    this.scene.background = new THREE.Color(0x050507);
    this.scene.fog = new THREE.FogExp2(0x07090f, 0.016);
    this.sampler.exposure = 1.12;
    this.unmountToolsFromHands();
    this.syncBlockoutVisuals();
    const rig = this.blockout.scorpionRig;
    rig.resetToRest();
    if (view === 'corridors.gallery') {
      rig.setAction({ action: 'emerge', targetXZ: [SCORPION_FIGHT_POS[0], SCORPION_FIGHT_POS[2]] });
      for (let i = 0; i < 240; i++) rig.step();
    }
    // the walker's own torch, as in the gallery views: without it the carving over the doors stands in the dark
    this.ensureCarriedTorchLight();
    this.carriedTorchActive = true;
    const cam = this.setCamera(spec.p, spec.lookAt, spec.vfovDeg);
    return { view, tick: PHASE3_STILL_TICK, camera: cam };
  }

  /** Configure `burial.test`: the burial chamber through its doorway from the camera of S10, its fires lit. */
  setBurialTestView(walker = false): {
    view: typeof BURIAL_TEST_VIEW | typeof BURIAL_WALKER_VIEW;
    tick: number;
    camera: { pos: [number, number, number]; lookAt: [number, number, number]; vfovDeg: number };
  } {
    if (!this.blockout || !this.walkSim) {
      throw new Error(`view "${BURIAL_TEST_VIEW}" requires scene=blockout`);
    }
    this.readingTestView = null;
    this.readingTestMessages = [];
    this.readingTestCamera = null;
    this.activePhase3View = null;

    const s = this.walkSim.state;
    s.tick = PHASE3_STILL_TICK;
    this.clock.tick = PHASE3_STILL_TICK;
    s.areaId = '8';
    s.mechanisms.escapeActive = false;
    s.mechanisms.scorpionDefeated = true;
    s.mechanisms.burialOilLit = true;
    s.mechanisms.burialOilFireProgress = 1;

    this.setBlockoutReadingTestLighting('dark');
    this.scene.background = new THREE.Color(0x050507);
    this.scene.fog = new THREE.FogExp2(0x07090f, 0.016);
    this.sampler.exposure = 1.12;
    this.unmountToolsFromHands();
    this.syncBlockoutVisuals();
    this.carriedTorchActive = false;
    const spec = walker ? BURIAL_WALKER_CAMERA : BURIAL_TEST_CAMERA;
    const cam = this.setCamera(spec.p, spec.lookAt, spec.vfovDeg);
    return { view: walker ? BURIAL_WALKER_VIEW : BURIAL_TEST_VIEW, tick: PHASE3_STILL_TICK, camera: cam };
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

  /** Room culling switch (address: cull=off shows every room, as before the culler). */
  roomCullingEnabled = true;
  /** Headset Burial-escape far-room cull switch (`?farRoomCull=0|false` disables; default ON in headset sessions, Ruling 538ge B7). */
  farRoomCullEnabled = parseFarRoomCullSwitch(typeof window !== 'undefined' ? window.location.search : '');
  /** What the culler last applied (null before the first drawing). */
  lastRoomVisibility: RoomVisibility | null = null;
  private readonly fixedLights = typeof window === 'undefined' || new URLSearchParams(window.location.search).get('fixedLights') !== '0'; // Ruling 538xh (Job 494zd): fixed K=14 is default on in live play; `?fixedLights=0` restores 125th per-room counts.
  private readonly cullEye = new THREE.Vector3();
  private readonly engineWarmup = new EngineWarmupQueue();
  private galleryLightSumWarmed = false;
  private warmupFrameToken = 0;
  private readonly galleryNorthScissor = createGalleryNorthDoorwayScissor();
  private readonly doorwayPortalCuller = createDoorwayPortalCuller();
  private readonly instanceFrustumCuller = createInstanceFrustumCuller();
  private pointLightPool: ConstantPointLightPool | null = null;

  /** Read-only snapshot of the single engine-loop warm-up queue. */
  warmupQueueStats(): EngineWarmupStats {
    return this.engineWarmup.getStats();
  }

  /**
   * Order 402: Returns true while any gameplay event is playing, for a short quiet hold (~1 s)
   * after any discrete event transition, or when this XR frame's main render already exceeded
   * the 16 ms frame budget — so post-entry warm-up slices never stack onto active event frames.
   */
  isWarmupPausedForEvent(): boolean {
    const sim = this.walkSim;
    const m = sim?.state.mechanisms;
    if (!m) return false;

    const mirrorsCount =
      (m.mirrorsAligned[0] ? 1 : 0) +
      (m.mirrorsAligned[1] ? 1 : 0) +
      (m.mirrorsAligned[2] ? 1 : 0) +
      (m.mirrorsAligned[3] ? 1 : 0);
    const sig =
      `${m.doorSunDiscTurned ? 1 : 0}|${m.pillarsOilLit ? 1 : 0}|${mirrorsCount}|` +
      `${m.sunBeamHitsSeal ? 1 : 0}|${m.bridgeOilBasinLit ? 1 : 0}|${m.bridgeFarBowlsLit ? 1 : 0}|` +
      `${m.bridgeChainPulled ? 1 : 0}|${m.keyTaken ? 1 : 0}|${m.keyRoomDoorsLockedOpen ? 1 : 0}|` +
      `${m.keyRoomGearsJammed ? 1 : 0}|${m.scorpionEmerged ? 1 : 0}|${m.scorpionDefeated ? 1 : 0}|` +
      `${m.scorpionHitsTaken}|${m.burialOilLit ? 1 : 0}|${m.sarcophagusUnlocked ? 1 : 0}|` +
      `${m.maskLifted ? 1 : 0}|${m.escapeActive ? 1 : 0}`;
    if (this.lastWarmupEventSig && this.lastWarmupEventSig !== sig) {
      this.warmupEventHoldFrames = 16;
    }
    this.lastWarmupEventSig = sig;

    const elapsedS = sim.state.elapsedSeconds ?? 0;
    const dartsActive = m.rampDartsFiredAtS !== null && elapsedS - m.rampDartsFiredAtS < 2.5;
    const walkerZ = sim.state.walker.z;
    const crossingBlades = walkerZ <= -55.8 && walkerZ >= -63.2;

    const activeEvent =
      (m.tombDoorOpenProgress > 0 && m.tombDoorOpenProgress < 1) ||
      dartsActive ||
      (m.pillarsOilFireProgress > 0 && m.pillarsOilFireProgress < 1) ||
      (m.pillarsFarDoorOpenProgress > 0 && m.pillarsFarDoorOpenProgress < 1) ||
      (m.bridgeGutterFireProgress > 0 && m.bridgeGutterFireProgress < 1) ||
      (m.bridgeSwingProgress > 0 && m.bridgeSwingProgress < 1) ||
      crossingBlades ||
      m.keyRoomTrapActive ||
      (m.keyRoomDoorDropProgress > 0 && m.keyRoomDoorDropProgress < 1) ||
      (m.scorpionEmerged && !m.scorpionDefeated) ||
      (m.burialOilFireProgress > 0 && m.burialOilFireProgress < 1) ||
      (m.sarcophagusLidOpenProgress > 0 && m.sarcophagusLidOpenProgress < 1);

    if (activeEvent) {
      this.warmupEventHoldFrames = Math.max(this.warmupEventHoldFrames, 8);
      return true;
    }
    if (this.warmupEventHoldFrames > 0) {
      this.warmupEventHoldFrames -= 1;
      return true;
    }
    if (this.lastSessionRenderMs > 40) {
      return true;
    }
    return false;
  }

  private stepEngineWarmup(
    cam: THREE.Camera,
    warmupTarget: THREE.WebGLRenderTarget | null,
    allowMainTargetFallback: boolean,
  ): boolean {
    const blockout = this.blockout;
    if (!blockout) return false;
    if (this.inSession && this.isWarmupPausedForEvent()) {
      return false;
    }
    const m = this.walkSim?.state.mechanisms;
    const livePlayerCam =
      m !== undefined &&
      !m.escapeActive &&
      !this.activePhase3View &&
      !this.readingTestView &&
      !this.customCamera;
    const inXr = this.renderer.xr?.isPresenting === true;
    const doorHeld = blockout.isDoorHeld();
    // Order 252: always clamp XR room-slot compile batches to 1 even during door holds so two
    // heavy PBR shaders never link synchronously in one XR frame (keyroom_unlocked / escapeK14).
    const roomBatch = inXr ? 1 : 2;
    const slots: EngineRoomWarmupSlotRequest[] = [];

    if (livePlayerCam && !(inXr && this.headsetAllAreasWarmed)) {
      const standing = this.lastRoomVisibility?.standingIn ?? [];
      const inPillars = standing.includes('pillars') && !standing.includes('bridge');
      if (warmupTarget !== null) {
        if (
          m.pillarsOilLit &&
          m.pillarsFarDoorOpenProgress <= 0 &&
          cam.position.z <= -30 &&
          inPillars
        ) {
          slots.push({
            id: 'pillarsFarDoorMainPass',
            areaIds: PILLARS_FAR_DOOR_WARMUP_AREAS,
            batchSize: roomBatch,
            hiddenNames: PILLARS_FAR_DOOR_HIDDEN_WARMUP_NAMES,
            requiresMainTarget: true,
            onBeforeSlice: () =>
              this.applyPointLightCullingFor(
                cam,
                this.fixedLights ? CONSTANT_POINT_LIGHT_TARGET : AREA_ARRIVAL_POINT_LIGHT_COUNTS['5'],
                true,
              ),
            onAfterSlice: () => this.pointLightPool?.restore(),
          });
        }
      } else if (inPillars) {
        if (!this.fixedLights) {
          slots.push({
            id: 'treasuryApproachK10',
            areaIds: TREASURY_APPROACH_WARMUP_AREAS,
            batchSize: roomBatch,
            hiddenNames: TREASURY_APPROACH_HIDDEN_WARMUP_NAMES,
            includeUntagged: true,
            onBeforeSlice: () =>
              this.applyPointLightCullingFor(cam, AREA_ARRIVAL_POINT_LIGHT_COUNTS['4a'], true),
            onAfterSlice: () => this.pointLightPool?.restore(),
          });
        }
        if (m.pillarsOilLit && m.pillarsFarDoorOpenProgress <= 0 && (inXr || cam.position.z > -30)) {
          slots.push({
            id: 'pillarsFarDoor',
            areaIds: PILLARS_FAR_DOOR_WARMUP_AREAS,
            batchSize: roomBatch,
            hiddenNames: PILLARS_FAR_DOOR_HIDDEN_WARMUP_NAMES,
            onBeforeSlice: () =>
              this.applyPointLightCullingFor(
                cam,
                this.fixedLights ? CONSTANT_POINT_LIGHT_TARGET : AREA_ARRIVAL_POINT_LIGHT_COUNTS['5'],
                true,
              ),
            onAfterSlice: () => this.pointLightPool?.restore(),
          });
        }
        if (
          (this.fixedLights || m.pillarsOilLit) &&
          !(m.pillarsFarDoorOpenProgress > 0 && m.pillarsFarDoorOpenProgress < 0.99)
        ) {
          slots.push({
            id: 'pillarsBridgeK14',
            areaIds: PILLARS_BRIDGE_K14_WARMUP_AREAS,
            batchSize: roomBatch,
            hiddenNames: this.fixedLights
              ? [...TREASURY_APPROACH_HIDDEN_WARMUP_NAMES, ...PILLARS_FAR_DOOR_HIDDEN_WARMUP_NAMES]
              : PILLARS_FAR_DOOR_HIDDEN_WARMUP_NAMES,
            includeUntagged: this.fixedLights ? true : undefined,
            onBeforeSlice: () => this.applyPointLightCullingFor(cam, CONSTANT_POINT_LIGHT_TARGET, true),
            onAfterSlice: () => this.pointLightPool?.restore(),
          });
        }
      } else if (
        standing.includes('bridge') ||
        standing.includes('keyroom') ||
        standing.includes('gallery') ||
        standing.includes('burial')
      ) {
        if ((blockout.galleryUnit?.getEnvCaptureStats()?.zoneCaptureCount ?? 0) > 0) {
          slots.push({
            id: 'galleryEnv',
            areaIds: GALLERY_ENV_WARMUP_AREAS,
            batchSize: roomBatch,
            envMapOnly: true,
            onBeforeSlice: () => this.applyPointLightCullingFor(cam, CONSTANT_POINT_LIGHT_TARGET, true),
            onAfterSlice: () => this.pointLightPool?.restore(),
          });
        }
        slots.push({
          id: 'burialK14',
          areaIds: BURIAL_K14_WARMUP_AREAS,
          batchSize: roomBatch,
          onBeforeSlice: () => this.applyPointLightCullingFor(cam, CONSTANT_POINT_LIGHT_TARGET, true),
          onAfterSlice: () => this.pointLightPool?.restore(),
        });
        let prevEscapeSliceFog: THREE.Fog | THREE.FogExp2 | null = null;
        slots.push({
          id: 'escapeK14',
          areaIds: ESCAPE_K14_WARMUP_AREAS,
          batchSize: roomBatch,
          includeHidden: true,
          onBeforeSlice: () => {
            preinstallEscapeNightShaderHooks(this.scene);
            prevEscapeSliceFog = this.scene.fog;
            this.scene.fog = ESCAPE_LINEAR_WARMUP_FOG;
            this.applyPointLightCullingFor(cam, CONSTANT_POINT_LIGHT_TARGET, true);
          },
          onAfterSlice: () => {
            this.scene.fog = prevEscapeSliceFog;
            this.pointLightPool?.restore();
          },
        });
      }
    }

    const res = this.engineWarmup.stepFrame({
      frameToken: this.warmupFrameToken,
      renderer: this.renderer,
      scene: this.scene,
      camera: cam,
      worldRoot: blockout.root,
      warmupTarget,
      activeRoomSlots: slots,
      allowMainTargetFallback,
      allowXrDoorHoldBatch: doorHeld,
      // Order 240/252: never chain Phase B->A or burst multiple shaders per frame in XR;
      // keep 1 shader per slice (roomBatch=1, xrDoorHoldBatchSize=1) with a 2/3-frame cooldown
      // so Gallery/Escape warmups finish before gallery_approaching without stalling submitFrame.
      xrDoorHoldChainPhaseB: false,
      xrDoorHoldBatchSize: doorHeld ? 1 : undefined,
      xrCompileCooldownFrames: inXr ? (doorHeld ? 2 : 3) : 0,
    });
    const warmupStats = this.engineWarmup.getStats();
    if (res.phase !== 'idle' || !warmupStats.idle) {
      this.lastEngineWarmupActiveToken = this.warmupFrameToken;
    }
    // Order 240 + 402: Never run synchronous full `warmupLightSum` in a single XR frame
    // (caused 894 ms stall at pillars_lit); route it through Phase 3 of `stepDeferredEventWarmup`
    // (1 light-layer picture per slice) instead.
    if (
      res.phase === 'idle' &&
      !warmupTarget &&
      !this.galleryLightSumWarmed &&
      blockout.galleryUnit &&
      livePlayerCam
    ) {
      const standingNow = this.lastRoomVisibility?.standingIn ?? [];
      if (
        standingNow.includes('pillars') ||
        standingNow.includes('bridge') ||
        standingNow.includes('keyroom')
      ) {
        if (this.inSession) {
          this.deferredGalleryLightSumPending = true;
          this.galleryLightSumWarmed = true;
        } else {
          try {
            blockout.galleryUnit.warmupLightSum(this.renderer);
            this.galleryLightSumWarmed = true;
          } catch {
            // Non-fatal: falls back to first sum draw.
          }
        }
      }
    }
    if (
      res.phase === 'idle' &&
      warmupStats.idle &&
      this.warmupFrameToken - this.lastEngineWarmupActiveToken > 4 &&
      !warmupTarget &&
      this.inSession &&
      livePlayerCam
    ) {
      this.stepDeferredEventWarmup(cam);
    }
    return res.phase === 'compile' || res.phase === 'jit';
  }

  /**
   * Order 368 + 369 + 402: Post-Enter-VR sliced pre-upload of culled interior-room VBOs/textures
   * (Areas 3–6, 8), Gallery's initial 6-face CubeCamera reflection capture, queued Gallery
   * light-layer pictures, and post-envCapture Area 7 Gallery PSO/near-LOD meshes. Runs at most
   * 1 isolated mesh per slice every 3rd quiet idle frame (paused during and around gameplay events).
   */
  private stepDeferredEventWarmup(cam: THREE.Camera): void {
    const blockout = this.blockout;
    if (!blockout) return;
    if (this.pendingSliceCompile) {
      if (this.pendingSliceCompile.waitFrames > 0) {
        this.pendingSliceCompile.waitFrames -= 1;
        this.pendingSliceCompile.maxWaitFrames -= 1;
        return;
      }
      if (!this.pendingSliceCompile.ready) {
        return;
      }
      // Order 424/426: On headless T4 where ticks run in 4-6 ms wall time, 24 frames is only
      // ~100-140 ms (< 250-350 ms ProgramGL::postLinkJobImpl). Also wait until >= 450 ms real
      // time has elapsed (capped by maxWaitFrames so fast/mocked-clock tests still drain cleanly).
      const elapsedCompileMs =
        typeof performance !== 'undefined' ? performance.now() - this.pendingSliceCompile.compiledAtMs : 450;
      if (this.pendingSliceCompile.maxWaitFrames > 0 && elapsedCompileMs < 450) {
        this.pendingSliceCompile.maxWaitFrames -= 1;
        return;
      }
      const pending = this.pendingSliceCompile;
      this.pendingSliceCompile = null;
      this.preuploadMeshSlice(pending.root, pending.meshes, pending.cam, pending.overrideFog, true);
      this.deferredEventCooldown = 1;
      return;
    }
    if (this.deferredEventCooldown > 0) {
      this.deferredEventCooldown -= 1;
      return;
    }
    const r = this.renderer;
    const SLICE_SIZE = 1;
    const COOLDOWN_FRAMES = 1;
    this.deferredUploadedTextures ??= new WeakSet<THREE.Texture>();
    this.deferredWarmedMeshes ??= new WeakSet<THREE.Object3D>();
    this.escapeNightCanyonWarmedMeshes ??= new WeakSet<THREE.Object3D>();

    // Priority Gallery light-sum (once prepareEnvCapture has finished): drain Gallery arch
    // light-layer pictures (1 tiny 2D upload per slice + envCapture.flushSums, zero shader links)
    // ahead of mesh queues so Gallery B/C stills always have full arch light-layer sums baked
    // while strictly preserving Order 369's prepareEnvCapture -> stepWarmupLightSum ordering.
    if (!this.deferredGalleryEnvPending && this.deferredGalleryLightSumPending && blockout.galleryUnit) {
      const prevXrEnabled = r.xr ? r.xr.enabled : false;
      const prevTarget = r.getRenderTarget();
      try {
        if (r.xr) r.xr.enabled = false;
        if (blockout.galleryUnit.stepWarmupLightSum) {
          const more = blockout.galleryUnit.stepWarmupLightSum(r);
          if (!more) this.deferredGalleryLightSumPending = false;
        } else {
          blockout.galleryUnit.warmupLightSum(r);
          this.deferredGalleryLightSumPending = false;
        }
      } catch {
        this.deferredGalleryLightSumPending = false;
      } finally {
        r.setRenderTarget(prevTarget);
        if (r.xr) r.xr.enabled = prevXrEnabled;
      }
      this.deferredEventCooldown = 1;
      return;
    }

    // Order 401: Prioritize open Tomb Front door, doorway, Entry Ramp (Area 3), and
    // through-doorway Pillars (Area 4) textures, VBOs, lights, and 4x-MSAA PSOs while
    // approaching the Tomb Front (z <= 26 or standing in 'front'/'ramp') before the seal opens.
    if (typeof this.stepTombSealWarmup === 'function' && this.stepTombSealWarmup(cam, SLICE_SIZE)) {
      return;
    }

    // Order 400: Prioritize night canyon mouth pre-warming in tiny 1-texture / 1-mesh 4x-MSAA
    // slices during the run back out before reaching the night canyon mouth.
    if (
      typeof this.stepEscapeNightCanyonWarmup === 'function' &&
      this.stepEscapeNightCanyonWarmup(cam, 1)
    ) {
      return;
    }

    // Order 392: Prioritize Key Room (Area 6) textures, VBOs, lights, and 4x-MSAA PSOs
    // while approaching or crossing the Blade Bridge (z <= -50 or standing in 'bridge')
    // so Area 6 is fully warmed before the crossing ends even though ROOM_VISIBILITY.bridge
    // already sets Area 6 layers.mask = 1.
    if (typeof this.stepKeyroomBridgeWarmup === 'function' && this.stepKeyroomBridgeWarmup(cam, SLICE_SIZE)) {
      return;
    }

    // Order 398: Prioritize Scorpion fight & defeat warm-up (scorpion hero meshes,
    // scorpion_contact_shadow dust/haze shader + atlas, fight cue sprites, Gallery far-bay
    // dust/lights, and Burial Door-5 defeat meshes) while approaching or walking the Gallery
    // (z <= -62 or standing in 'keyroom'/'gallery') so emergence, strikes, and defeat compile
    // 0 new programs and upload 0 textures.
    if (typeof this.stepScorpionGalleryWarmup === 'function' && this.stepScorpionGalleryWarmup(cam, SLICE_SIZE)) {
      return;
    }

    // Phase 0 (Order 386): upload 1 deduplicated deferred interior texture per slice via
    // initTexture() so Phase 1's 1-mesh slices never stall on multi-texture texSubImage2D bursts.
    if (this.deferredEventTexIndex < this.deferredEventTexQueue.length) {
      const tex = this.deferredEventTexQueue[this.deferredEventTexIndex]!;
      this.deferredEventTexIndex += 1;
      if (this.deferredEventTexIndex >= this.deferredEventTexQueue.length) {
        this.deferredEventTexQueue = [];
        this.deferredEventTexIndex = 0;
      }
      if (!this.deferredUploadedTextures.has(tex) && typeof r.initTexture === 'function' && tex.image) {
        if ((tex as THREE.CompressedTexture).isCompressedTexture && tex.generateMipmaps) {
          tex.generateMipmaps = false;
        }
        try {
          r.initTexture(tex);
          this.deferredUploadedTextures.add(tex);
        } catch {
          // Non-fatal: falls back to first draw upload.
        }
      }
      this.deferredEventCooldown = COOLDOWN_FRAMES;
      return;
    }

    // Phase 1: pre-upload 1 isolated culled/hidden interior mesh (Areas 3–6, 8) via 4x-MSAA stereo draw.
    if (this.deferredEventMeshIndex < this.deferredEventMeshQueue.length) {
      const batch: THREE.Object3D[] = [];
      let batchRoot: THREE.Object3D | null = null;
      while (
        this.deferredEventMeshIndex < this.deferredEventMeshQueue.length &&
        batch.length < SLICE_SIZE
      ) {
        const entry = this.deferredEventMeshQueue[this.deferredEventMeshIndex]!;
        if (batchRoot && entry.root !== batchRoot) break;
        this.deferredEventMeshIndex += 1;
        if (this.deferredWarmedMeshes.has(entry.mesh)) continue;
        if (!entry.force && !isHiddenInSubtree(entry.mesh, entry.root) && entry.mesh.layers.mask !== 0) continue;
        batchRoot = entry.root;
        batch.push(entry.mesh);
      }
      if (this.deferredEventMeshIndex >= this.deferredEventMeshQueue.length) {
        this.deferredEventMeshQueue = [];
        this.deferredEventMeshIndex = 0;
      }
      if (batch.length > 0 && batchRoot && typeof r.getViewport === 'function') {
        this.preuploadMeshSlice(batchRoot, batch, cam);
        this.deferredEventCooldown = COOLDOWN_FRAMES;
        return;
      }
      return;
    }

    // Phase 2: step Gallery initial 6-face CubeCamera envCapture 1 step per slice.
    if (this.deferredGalleryEnvPending && blockout.galleryUnit) {
      if ((blockout.galleryUnit.getEnvCaptureStats()?.zoneCaptureCount ?? 0) > 0) {
        this.deferredGalleryEnvPending = false;
      } else {
        if (!this.deferredGalleryWarmupCam) {
          const gCam = this.camera.clone();
          gCam.position.set(0, -2.0, -80.0);
          gCam.lookAt(0, -2.0, -95.0);
          gCam.updateMatrixWorld(true);
          this.deferredGalleryWarmupCam = gCam;
        }
        const prevXrEnabled = r.xr ? r.xr.enabled : false;
        const prevToneMapping = r.toneMapping;
        const prevTarget = r.getRenderTarget();
        const savedVis: Array<{ obj: THREE.Object3D; visible: boolean }> = [];
        const galleryArea = blockout.areas.get('7');
        if (galleryArea) {
          let anc: THREE.Object3D | null = galleryArea.group;
          while (anc && anc !== this.scene) {
            if (!anc.visible) {
              savedVis.push({ obj: anc, visible: false });
              anc.visible = true;
            }
            anc = anc.parent;
          }
        }
        try {
          if (r.xr) r.xr.enabled = false;
          this.applyPointLightCullingFor(this.deferredGalleryWarmupCam, CONSTANT_POINT_LIGHT_TARGET, true);
          r.setRenderTarget(null);
          r.toneMapping = THREE.CustomToneMapping;
          blockout.galleryUnit.prepareEnvCapture(r, this.scene, this.deferredGalleryWarmupCam);
          if ((blockout.galleryUnit.getEnvCaptureStats()?.zoneCaptureCount ?? 0) > 0) {
            this.deferredGalleryEnvPending = false;
          }
        } catch {
          this.deferredGalleryEnvPending = false;
        } finally {
          this.pointLightPool?.restore();
          r.toneMapping = prevToneMapping;
          r.setRenderTarget(prevTarget);
          if (r.xr) r.xr.enabled = prevXrEnabled;
          for (let i = savedVis.length - 1; i >= 0; i--) {
            savedVis[i]!.obj.visible = savedVis[i]!.visible;
          }
        }
        this.deferredEventCooldown = 1;
        return;
      }
    }

    // Phase 3: drain remaining Gallery arch light-layer pictures 1 per slice.
    if (this.deferredGalleryLightSumPending && blockout.galleryUnit) {
      const prevXrEnabled = r.xr ? r.xr.enabled : false;
      const prevTarget = r.getRenderTarget();
      try {
        if (r.xr) r.xr.enabled = false;
        if (blockout.galleryUnit.stepWarmupLightSum) {
          const more = blockout.galleryUnit.stepWarmupLightSum(r);
          if (!more) this.deferredGalleryLightSumPending = false;
        } else {
          blockout.galleryUnit.warmupLightSum(r);
          this.deferredGalleryLightSumPending = false;
        }
      } catch {
        this.deferredGalleryLightSumPending = false;
      } finally {
        r.setRenderTarget(prevTarget);
        if (r.xr) r.xr.enabled = prevXrEnabled;
      }
      this.deferredEventCooldown = 1;
      return;
    }

    // Phase 4 (Order 369): after prepareEnvCapture() assigns the real PMREM envMap and switches
    // king LODs, slice-draw Area 7 Gallery meshes from deferredGalleryWarmupCam with real
    // color/depth write masks so post-envCapture PSOs and near-LOD meshes are hot before keyroom_unlocked.
    if (this.deferredGalleryPostEnvPending) {
      const galleryArea = blockout.areas.get('7');
      if (!galleryArea || typeof r.getViewport !== 'function') {
        this.deferredGalleryPostEnvPending = false;
        return;
      }
      if (this.deferredGalleryPostEnvQueue.length === 0 && this.deferredGalleryPostEnvIndex === 0) {
        const meshes: THREE.Object3D[] = [];
        galleryArea.group.traverse((obj) => {
          if ((obj as THREE.Light).isLight) return;
          const m = obj as THREE.Mesh;
          if (!m.geometry || !m.material) return;
          meshes.push(obj);
        });
        this.deferredGalleryPostEnvQueue = meshes;
        if (meshes.length === 0) {
          this.deferredGalleryPostEnvPending = false;
          return;
        }
      }
      if (this.deferredGalleryPostEnvIndex < this.deferredGalleryPostEnvQueue.length) {
        const end = Math.min(
          this.deferredGalleryPostEnvIndex + SLICE_SIZE,
          this.deferredGalleryPostEnvQueue.length,
        );
        const batch = this.deferredGalleryPostEnvQueue.slice(this.deferredGalleryPostEnvIndex, end);
        this.deferredGalleryPostEnvIndex = end;
        const gCam = this.deferredGalleryWarmupCam ?? cam;
        this.preuploadMeshSlice(galleryArea.group, batch, gCam);
        if (this.deferredGalleryPostEnvIndex >= this.deferredGalleryPostEnvQueue.length) {
          this.deferredGalleryPostEnvPending = false;
          this.deferredGalleryPostEnvQueue = [];
        }
        this.deferredEventCooldown = 1;
      } else {
        this.deferredGalleryPostEnvPending = false;
        this.deferredGalleryPostEnvQueue = [];
      }
      return;
    }

    // Phase 5 (Order 393): pre-warm Pillars oil-lit flames/beams and Burial unlocked sarcophagus
    // lid/interior meshes & textures into the 4x-MSAA XR target from aimed room cameras so neither
    // moment pays first-draw PSO/texture/VBO cost. Runs after Phase 4 and catches late async loads.
    if (typeof this.stepOrder393MomentWarmup === 'function' && this.stepOrder393MomentWarmup()) {
      this.deferredEventCooldown = 1;
      return;
    }

    // Phase 6 (Order 411 / Order 400 Phase A): after escapeReady + staged PBR map uploads finish,
    // drain 1 staged map / 1 texture / 1 mesh per slice into the 4x-MSAA XR target BEFORE mask lift
    // so escape_gallery_start has zero map flushes and zero post-map shader recompiles.
    if (
      typeof this.stepEscapeStartWarmup === 'function' &&
      this.stepEscapeStartWarmup(cam, 1)
    ) {
      return;
    }

    if (
      this.headsetAllAreasWarmed &&
      this.escapeStartWarmupDone &&
      this.escapeNightCanyonWarmupDone &&
      this.scorpionWarmupStage === 3 &&
      this.stereoWarmupRt
    ) {
      this.stereoWarmupRt.dispose();
      this.stereoWarmupRt = null;
    }
  }

  /**
   * Order 398: Warm everything the Scorpion fight and defeat need during the Gallery approach
   * (z <= -62 or standing in 'keyroom'/'gallery'): scorpion hero GLB meshes/materials/textures,
   * scorpion_contact_shadow (custom dust/haze shader + scorpion_dust_atlas.png, rendered with
   * WARMUP_LAYER_BIT so bodyGroup.updateMatrix() keeps it visible), scorpion fight cue sprites,
   * Area 7 Gallery far-bay dust/embers/lights, and Area 8 Burial Chamber Door-5 defeat meshes.
   * Mirrors Order 392's stepKeyroomBridgeWarmup pattern so emergence, strikes, and defeat do
   * not stall on cold compiles or texture/buffer uploads.
   */
  private stepScorpionGalleryWarmup(cam: THREE.Camera, sliceSize: number): boolean {
    const blockout = this.blockout;
    if (!blockout) return false;
    const standing = this.lastRoomVisibility?.standingIn ?? [];
    const walkerZ = this.walkSim?.state.walker.z ?? cam.position.z;
    const approachingGallery =
      standing.includes('keyroom') ||
      standing.includes('gallery') ||
      walkerZ <= -62 ||
      cam.position.z <= -62;
    if (!approachingGallery) return false;
    // Never run background warm-up slices during the active scorpion fight or defeat fall.
    if (this.walkSim?.state.mechanisms?.scorpionEmerged) return false;

    const galleryArea = blockout.areas.get('7');
    const burialArea = blockout.areas.get('8');
    const scorpionRoot = blockout.scorpionRig?.root ?? null;
    if (!galleryArea && !scorpionRoot) return false;

    // Warm the missing scorpion fight cue sprites once at Gallery approach so the first fight
    // frame never builds/uploads a ~1 MB CanvasTexture + SpriteMaterial mid-encounter.
    if (!this.scorpionPromptsWarmed) {
      this.scorpionPromptsWarmed = true;
      const prewarmFn = (
        blockout as unknown as {
          prewarmMessageSprite?: (msg: {
            thing: string;
            kind: string;
            text: string;
            worldPosition: readonly [number, number, number];
            atReadingDistance: boolean;
            strongShadow: boolean;
            style: unknown;
            opacity: number;
          }) => boolean;
        }
      ).prewarmMessageSprite;
      if (typeof prewarmFn === 'function') {
        const fightCuePrompts: ReadonlyArray<{ thing: string; kind: string; text: string }> = [
          {
            thing: 'torch',
            kind: 'leftBehind',
            text: 'Hold your lit torch in hand to drive it back; strike with the pry bar.',
          },
          { thing: 'prybar', kind: 'take', text: 'Torch wards it — squeeze to take pry bar' },
          { thing: 'prybar', kind: 'take', text: 'Squeeze to take pry bar to strike scorpion' },
          { thing: 'prybar', kind: 'take', text: 'Torch wards it — pinch to take pry bar' },
          { thing: 'prybar', kind: 'take', text: 'Pinch to take pry bar to strike scorpion' },
          { thing: 'prybar', kind: 'take', text: 'Torch wards it — switch to pry bar (E)' },
          { thing: 'prybar', kind: 'take', text: 'Switch to pry bar to strike scorpion (E)' },
          { thing: 'prybar', kind: 'take', text: 'Get pry bar to strike scorpion (E)' },
        ];
        for (const prompt of fightCuePrompts) {
          try {
            prewarmFn.call(blockout, {
              thing: prompt.thing,
              kind: prompt.kind,
              text: prompt.text,
              worldPosition: [0, -1.9, -95.0],
              atReadingDistance: true,
              strongShadow: true,
              style: MESSAGE_VISUAL_STYLE,
              opacity: 1,
            });
          } catch {
            // Non-fatal in headless/Node tests.
          }
        }
      }
    }

    // Re-check if scorpion hero GLB or Burial meshes arrived after initial 3-stage completion.
    if (this.scorpionWarmupStage === 3) {
      let hasNewScorpion = false;
      let hasNewBurial = false;
      const checkRoot = (root: THREE.Object3D | null | undefined): boolean => {
        if (!root) return false;
        let found = false;
        root.traverse((obj) => {
          if (found || (obj as THREE.Light).isLight) return;
          const m = obj as THREE.Mesh;
          if (!m.geometry || !m.material) return;
          if (!this.deferredWarmedMeshes.has(obj)) found = true;
        });
        return found;
      };
      hasNewScorpion = checkRoot(scorpionRoot);
      if (!hasNewScorpion) hasNewBurial = checkRoot(burialArea?.group);
      if (!hasNewScorpion && !hasNewBurial) return false;
      this.scorpionWarmupStage = hasNewScorpion ? 0 : 1;
      this.scorpionStageQueued = false;
    }

    if (!this.scorpionFightWarmupCam) {
      const fCam = this.camera.clone();
      fCam.position.set(0, -1.85, -96.0);
      fCam.lookAt(0, -2.5, -99.5);
      fCam.updateMatrixWorld(true);
      this.scorpionFightWarmupCam = fCam;
    }
    if (!this.burialDefeatWarmupCam) {
      const dCam = this.camera.clone();
      dCam.position.set(0, -1.85, -102.5);
      dCam.lookAt(0, -2.1, -110.0);
      dCam.updateMatrixWorld(true);
      this.burialDefeatWarmupCam = dCam;
    }

    // Staged priority queue:
    // Stage 0: Scorpion contact shadow (dust/haze shader + atlas) FIRST, then scorpion hero rig.
    // Stage 1: Area 8 Burial Chamber (Door 5 opening sightline on scorpion defeat).
    // Stage 2: Area 7 Gallery (far-bay dust, embers, haze, torches, kings).
    while (!this.scorpionStageQueued && this.scorpionWarmupStage < 3) {
      this.scorpionStageQueued = true;
      this.scorpionWarmupTexQueue = [];
      this.scorpionWarmupTexIndex = 0;
      this.scorpionWarmupMeshQueue = [];
      this.scorpionWarmupMeshIndex = 0;

      const queuedTex = new Set<THREE.Texture>();
      const queuedMeshes = new Set<THREE.Object3D>();
      const collectTex = (tex: unknown) => {
        if (!tex || typeof tex !== 'object' || !(tex as THREE.Texture).isTexture) return;
        const t = tex as THREE.Texture;
        if (!t.image || this.deferredUploadedTextures.has(t) || queuedTex.has(t)) return;
        queuedTex.add(t);
        this.scorpionWarmupTexQueue.push(t);
      };
      const collectMatTex = (mat: THREE.Material | null | undefined) => {
        if (!mat) return;
        for (const val of Object.values(mat as unknown as Record<string, unknown>)) {
          collectTex(val);
        }
        const uniforms = (mat as THREE.ShaderMaterial).uniforms;
        if (uniforms && typeof uniforms === 'object') {
          for (const u of Object.values(uniforms)) {
            collectTex(u?.value);
          }
        }
      };
      const enqueueObj = (
        obj: THREE.Object3D,
        sliceRoot: THREE.Object3D,
        camKind: 'fight' | 'defeat',
      ) => {
        if ((obj as THREE.Light).isLight) return;
        const m = obj as THREE.Mesh;
        if (!m.geometry || !m.material) return;
        if (Array.isArray(m.material)) {
          for (const mat of m.material) collectMatTex(mat);
        } else {
          collectMatTex(m.material);
        }
        if (!this.deferredWarmedMeshes.has(obj) && !queuedMeshes.has(obj)) {
          queuedMeshes.add(obj);
          this.scorpionWarmupMeshQueue.push({ root: sliceRoot, mesh: obj, camKind });
        }
      };

      if (this.scorpionWarmupStage === 0) {
        const sSliceRoot = galleryArea?.group ?? scorpionRoot;
        if (scorpionRoot && sSliceRoot) {
          // Put scorpion_contact_shadow first so its custom dust/haze shader compiles on frame 1–2.
          const shadow = scorpionRoot.getObjectByName('scorpion_contact_shadow');
          if (shadow) enqueueObj(shadow, sSliceRoot, 'fight');
          scorpionRoot.traverse((obj) => enqueueObj(obj, sSliceRoot, 'fight'));
        }
      } else if (this.scorpionWarmupStage === 1) {
        if (burialArea?.group) {
          burialArea.group.traverse((obj) => enqueueObj(obj, burialArea.group, 'defeat'));
        }
      } else if (this.scorpionWarmupStage === 2) {
        if (galleryArea?.group) {
          galleryArea.group.traverse((obj) => enqueueObj(obj, galleryArea.group, 'fight'));
        }
      }

      if (this.scorpionWarmupTexQueue.length === 0 && this.scorpionWarmupMeshQueue.length === 0) {
        this.scorpionWarmupStage = (this.scorpionWarmupStage + 1) as 0 | 1 | 2 | 3;
        this.scorpionStageQueued = false;
      }
    }

    if (this.scorpionWarmupStage === 3) {
      return false;
    }

    const r = this.renderer;
    if (this.scorpionWarmupTexIndex < this.scorpionWarmupTexQueue.length) {
      const tex = this.scorpionWarmupTexQueue[this.scorpionWarmupTexIndex]!;
      this.scorpionWarmupTexIndex += 1;
      if (this.scorpionWarmupTexIndex >= this.scorpionWarmupTexQueue.length) {
        this.scorpionWarmupTexQueue = [];
      }
      if (!this.deferredUploadedTextures.has(tex) && typeof r.initTexture === 'function' && tex.image) {
        if ((tex as THREE.CompressedTexture).isCompressedTexture && tex.generateMipmaps) {
          tex.generateMipmaps = false;
        }
        try {
          r.initTexture(tex);
          this.deferredUploadedTextures.add(tex);
        } catch {
          // Non-fatal: falls back to first draw upload.
        }
      }
      this.deferredEventCooldown = 0;
      return true;
    }

    const stageSliceSize = Math.max(sliceSize, 4);
    if (this.scorpionWarmupMeshIndex < this.scorpionWarmupMeshQueue.length) {
      const batch: THREE.Object3D[] = [];
      let batchRoot: THREE.Object3D | null = null;
      let batchCamKind: 'fight' | 'defeat' = 'fight';
      while (
        this.scorpionWarmupMeshIndex < this.scorpionWarmupMeshQueue.length &&
        batch.length < stageSliceSize
      ) {
        const entry = this.scorpionWarmupMeshQueue[this.scorpionWarmupMeshIndex]!;
        if (batchRoot && (entry.root !== batchRoot || entry.camKind !== batchCamKind)) break;
        this.scorpionWarmupMeshIndex += 1;
        if (this.deferredWarmedMeshes.has(entry.mesh)) continue;
        batchRoot = entry.root;
        batchCamKind = entry.camKind;
        batch.push(entry.mesh);
      }
      if (batch.length > 0 && batchRoot && typeof r.getViewport === 'function') {
        const targetCam =
          batchCamKind === 'defeat'
            ? (this.burialDefeatWarmupCam ?? cam)
            : (this.scorpionFightWarmupCam ?? cam);
        this.preuploadMeshSlice(batchRoot, batch, targetCam);
        this.deferredEventCooldown = 0;
        return true;
      }
    }

    // Current stage finished; advance to next stage on next frame.
    this.scorpionWarmupStage = (this.scorpionWarmupStage + 1) as 0 | 1 | 2 | 3;
    this.scorpionStageQueued = false;
    this.scorpionWarmupTexQueue = [];
    this.scorpionWarmupMeshQueue = [];
    return this.scorpionWarmupStage < 3;
  }

  /**
   * Order 392: Warm Area 6 (Key Room) textures, VBOs, lights, and 4x-MSAA GPU PSOs while the
   * player is approaching or crossing the Blade Bridge (z <= -50 or standing in 'bridge'),
   * before the crossing ends. Unlike Phase 1, never skips Area 6 meshes when layers.mask !== 0
   * (ROOM_VISIBILITY.bridge already unmasks keyroom while frustum culling hides its interior).
   */
  private stepKeyroomBridgeWarmup(cam: THREE.Camera, sliceSize: number): boolean {
    if (this.keyroomBridgeWarmupDone) return false;
    const blockout = this.blockout;
    if (!blockout) return false;
    const standing = this.lastRoomVisibility?.standingIn ?? [];
    const walkerZ = this.walkSim?.state.walker.z ?? cam.position.z;
    const nearBridge =
      standing.includes('bridge') ||
      standing.includes('keyroom') ||
      walkerZ <= -50 ||
      cam.position.z <= -50;
    if (!nearBridge) return false;

    const krArea = blockout.areas.get('6');
    if (!krArea) return false;

    if (!this.keyroomBridgeWarmupQueued) {
      this.keyroomBridgeWarmupQueued = true;
      const queuedTex = new Set<THREE.Texture>();
      const collectTex = (tex: unknown) => {
        if (!tex || typeof tex !== 'object' || !(tex as THREE.Texture).isTexture) return;
        const t = tex as THREE.Texture;
        if (!t.image || this.deferredUploadedTextures.has(t) || queuedTex.has(t)) return;
        queuedTex.add(t);
        this.keyroomWarmupTexQueue.push(t);
      };
      const collectMatTex = (mat: THREE.Material | null | undefined) => {
        if (!mat) return;
        for (const val of Object.values(mat as unknown as Record<string, unknown>)) {
          collectTex(val);
        }
        const uniforms = (mat as THREE.ShaderMaterial).uniforms;
        if (uniforms && typeof uniforms === 'object') {
          for (const u of Object.values(uniforms)) {
            collectTex(u?.value);
          }
        }
      };
      krArea.group.traverse((obj) => {
        if ((obj as THREE.Light).isLight) return;
        const m = obj as THREE.Mesh;
        if (!m.geometry || !m.material) return;
        if (Array.isArray(m.material)) {
          for (const mat of m.material) collectMatTex(mat);
        } else {
          collectMatTex(m.material);
        }
        if (!this.deferredWarmedMeshes.has(obj)) {
          this.keyroomWarmupMeshQueue.push(obj);
        }
      });
      if (this.keyroomWarmupTexQueue.length === 0 && this.keyroomWarmupMeshQueue.length === 0) {
        this.keyroomBridgeWarmupDone = true;
        return false;
      }
      if (!this.keyroomWarmupCam) {
        const krCam = this.camera.clone();
        krCam.position.set(0, -2.0, -64.5);
        krCam.lookAt(0, -2.0, -69.5);
        krCam.updateMatrixWorld(true);
        this.keyroomWarmupCam = krCam;
      }
    }

    const r = this.renderer;
    if (this.keyroomWarmupTexIndex < this.keyroomWarmupTexQueue.length) {
      const tex = this.keyroomWarmupTexQueue[this.keyroomWarmupTexIndex]!;
      this.keyroomWarmupTexIndex += 1;
      if (this.keyroomWarmupTexIndex >= this.keyroomWarmupTexQueue.length) {
        this.keyroomWarmupTexQueue = [];
      }
      if (!this.deferredUploadedTextures.has(tex) && typeof r.initTexture === 'function' && tex.image) {
        if ((tex as THREE.CompressedTexture).isCompressedTexture && tex.generateMipmaps) {
          tex.generateMipmaps = false;
        }
        try {
          r.initTexture(tex);
          this.deferredUploadedTextures.add(tex);
        } catch {
          // Non-fatal: falls back to first draw upload.
        }
      }
      this.deferredEventCooldown = 1;
      return true;
    }

    if (this.keyroomWarmupMeshIndex < this.keyroomWarmupMeshQueue.length) {
      const batch: THREE.Object3D[] = [];
      while (
        this.keyroomWarmupMeshIndex < this.keyroomWarmupMeshQueue.length &&
        batch.length < sliceSize
      ) {
        const mesh = this.keyroomWarmupMeshQueue[this.keyroomWarmupMeshIndex]!;
        this.keyroomWarmupMeshIndex += 1;
        if (this.deferredWarmedMeshes.has(mesh)) continue;
        batch.push(mesh);
      }
      if (batch.length > 0 && typeof r.getViewport === 'function') {
        this.preuploadMeshSlice(krArea.group, batch, this.keyroomWarmupCam ?? cam);
        this.deferredEventCooldown = 1;
        return true;
      }
    }

    this.keyroomBridgeWarmupDone = true;
    this.keyroomWarmupTexQueue = [];
    this.keyroomWarmupMeshQueue = [];
    this.keyroomWarmupCam = null;
    return false;
  }

  private stepOrder393MomentWarmup(): boolean {
    const blockout = this.blockout;
    const r = this.renderer;
    const m = this.walkSim?.state.mechanisms;
    if (!blockout || !m || typeof r.getViewport !== 'function') return false;

    const findNextTexture = (mat: THREE.Material | null | undefined): THREE.Texture | null => {
      if (!mat) return null;
      for (const val of Object.values(mat as unknown as Record<string, unknown>)) {
        if (val && typeof val === 'object' && (val as THREE.Texture).isTexture) {
          const t = val as THREE.Texture;
          if (t.image && !this.order393WarmedTex.has(t)) return t;
        }
      }
      const uniforms = (mat as THREE.ShaderMaterial).uniforms;
      if (uniforms && typeof uniforms === 'object') {
        for (const u of Object.values(uniforms)) {
          const val = u?.value;
          if (val && typeof val === 'object' && (val as THREE.Texture).isTexture) {
            const t = val as THREE.Texture;
            if (t.image && !this.order393WarmedTex.has(t)) return t;
          }
        }
      }
      return null;
    };

    const stepTargets = (
      root: THREE.Object3D,
      targets: readonly THREE.Object3D[],
      aimCam: THREE.Camera,
    ): boolean => {
      for (const obj of targets) {
        const mesh = obj as THREE.Mesh;
        if (!mesh.geometry || !mesh.material) continue;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        const key = `${mesh.uuid}:${mats.map((x) => x?.uuid ?? '').join(',')}`;
        if (this.order393WarmedKeys.has(key)) continue;
        for (const mat of mats) {
          const tex = findNextTexture(mat);
          if (tex) {
            this.order393WarmedTex.add(tex);
            if (typeof r.initTexture === 'function') {
              if ((tex as THREE.CompressedTexture).isCompressedTexture && tex.generateMipmaps) {
                tex.generateMipmaps = false;
              }
              try {
                r.initTexture(tex);
              } catch {
                // Non-fatal: falls back to first draw upload.
              }
            }
            return true;
          }
        }
        this.preuploadMeshSlice(root, [mesh], aimCam);
        this.order393WarmedKeys.add(key);
        return true;
      }
      return false;
    };

    if (!m.pillarsOilLit && blockout.pillarsUnit?.getOilLitWarmupTargets) {
      const pillarsArea = blockout.areas.get('4');
      if (pillarsArea) {
        if (!this.order393PillarsCam) {
          const c = this.camera.clone();
          c.position.set(0, -1.6, -28.0);
          c.lookAt(0, -2.5, -36.0);
          c.updateMatrixWorld(true);
          this.order393PillarsCam = c;
        }
        if (stepTargets(pillarsArea.group, blockout.pillarsUnit.getOilLitWarmupTargets(), this.order393PillarsCam)) {
          return true;
        }
      }
    }

    if (m.sarcophagusLidOpenProgress <= 0 && blockout.burialUnit?.getUnlockWarmupTargets) {
      const burialArea = blockout.areas.get('8');
      if (burialArea) {
        if (!this.order393BurialCam) {
          const c = this.camera.clone();
          c.position.set(0, -1.4, -108.4);
          c.lookAt(0, -2.4, -110.9);
          c.updateMatrixWorld(true);
          this.order393BurialCam = c;
        }
        if (stepTargets(burialArea.group, blockout.burialUnit.getUnlockWarmupTargets(), this.order393BurialCam)) {
          return true;
        }
      }
    }

    return false;
  }

  /**
   * Order 411 / Order 400 (Phase A): Warm Area 9 (`escapeUnit.group`) collapse rubble, falling blocks,
   * dust sheets, debris sparks, sand cones/curtains/flood, king, night sky, starfield, and
   * exterior night framing in 1-map / 1-texture / 1-mesh 4x-MSAA slices once `escapeUnit` is ready
   * (`z <= -72`, pausing through the scorpion fight zone `z in [-97, -92]`, and never running
   * once `escapeActive` is true so `escape_gallery_start` has zero map flushes and zero post-map
   * shader recompiles).
   * Waits for `isEscapeReady()`, drains staged PBR map uploads 1-per-slice BEFORE compiling meshes,
   * and keys warmed meshes by `${obj.uuid}:${mat.uuid}:${mat.version}` so any post-map
   * `material.needsUpdate = true` is always compiled in its final state.
   * Compatible with Order 394 `instanceFrustumCull` (never mutates `InstancedMesh.count`).
   */
  private stepEscapeStartWarmup(cam: THREE.Camera, sliceSize: number): boolean {
    if (this.escapeStartWarmupDone) return false;
    const blockout = this.blockout;
    const escapeUnit = blockout?.escapeUnit ?? null;
    if (!blockout || !escapeUnit) return false;

    const escapeActive = this.walkSim?.state.mechanisms.escapeActive === true;
    if (escapeActive) return false;
    const standing = this.lastRoomVisibility?.standingIn ?? [];
    const walkerZ = this.walkSim?.state.walker.z ?? cam.position.z;
    const inScorpionFightZone = walkerZ <= -92.0 && walkerZ >= -97.0;
    if (inScorpionFightZone) return false;
    const readyForEscapeStart =
      standing.includes('burial') ||
      walkerZ <= -72.0 ||
      cam.position.z <= -72.0;
    if (!readyForEscapeStart) return false;

    // Order 411: Wait until async hero GLBs (falling_blocks, broken_pillar_drums, doorway_frame,
    // fractured_lintels, fallen_king_waist_break, sand_flood maps) and prebuilt collapse/night FX
    // are attached before snapshotting escapeUnit.group.
    if (typeof escapeUnit.isEscapeReady === 'function' && !escapeUnit.isEscapeReady()) {
      return false;
    }

    const r = this.renderer;
    this.escapeStartWarmedKeys ??= new Set<string>();

    // Order 411: Drain staged PBR map uploads 1 map per slice BEFORE queueing/compiling meshes so
    // setActive(true) at lift_mask never flushes maps synchronously AND every material is compiled
    // with its final post-map shader program.
    if (
      typeof escapeUnit.stepMapUpload === 'function' &&
      typeof escapeUnit.isMapUploadQueueEmpty === 'function' &&
      !escapeUnit.isMapUploadQueueEmpty()
    ) {
      if (escapeUnit.stepMapUpload(r)) {
        this.deferredEventCooldown = 1;
        return true;
      }
    }

    const makeEscapeMeshKey = (obj: THREE.Object3D): string => {
      const m = obj as THREE.Mesh;
      const mat = m.material;
      const matKey = Array.isArray(mat)
        ? mat.map((item) => `${item?.uuid ?? 'none'}:${item?.version ?? 0}`).join('|')
        : `${mat?.uuid ?? 'none'}:${mat?.version ?? 0}`;
      return `${obj.uuid}:${matKey}`;
    };

    if (!this.escapeStartWarmupQueued) {
      this.escapeStartWarmupQueued = true;
      const queuedTex = new Set<THREE.Texture>();
      const collectTex = (tex: unknown) => {
        if (!tex || typeof tex !== 'object' || !(tex as THREE.Texture).isTexture) return;
        const t = tex as THREE.Texture;
        if (!t.image || this.deferredUploadedTextures.has(t) || queuedTex.has(t)) return;
        queuedTex.add(t);
        this.escapeStartWarmupTexQueue.push(t);
      };
      const collectMatTex = (mat: THREE.Material | null | undefined) => {
        if (!mat) return;
        for (const val of Object.values(mat as unknown as Record<string, unknown>)) {
          collectTex(val);
        }
        const uniforms = (mat as THREE.ShaderMaterial).uniforms;
        if (uniforms && typeof uniforms === 'object') {
          for (const u of Object.values(uniforms)) {
            collectTex(u?.value);
          }
        }
      };
      escapeUnit.group.traverse((obj) => {
        if ((obj as THREE.Light).isLight) return;
        const m = obj as THREE.Mesh;
        if (!m.geometry || !m.material) return;
        if (Array.isArray(m.material)) {
          for (const mat of m.material) collectMatTex(mat);
        } else {
          collectMatTex(m.material);
        }
        if (!this.escapeStartWarmedKeys.has(makeEscapeMeshKey(obj))) {
          this.escapeStartWarmupMeshQueue.push(obj);
        }
      });
      if (
        this.escapeStartWarmupTexQueue.length === 0 &&
        this.escapeStartWarmupMeshQueue.length === 0
      ) {
        this.escapeStartWarmupDone = true;
        return false;
      }
      if (!this.escapeStartWarmupCam) {
        const eCam = this.camera.clone();
        eCam.position.set(0, -1.5, -104.0);
        eCam.lookAt(0, -1.5, -94.0);
        eCam.updateMatrixWorld(true);
        this.escapeStartWarmupCam = eCam;
      }
    }

    if (this.escapeStartWarmupTexIndex < this.escapeStartWarmupTexQueue.length) {
      const tex = this.escapeStartWarmupTexQueue[this.escapeStartWarmupTexIndex]!;
      this.escapeStartWarmupTexIndex += 1;
      if (this.escapeStartWarmupTexIndex >= this.escapeStartWarmupTexQueue.length) {
        this.escapeStartWarmupTexQueue = [];
      }
      if (!this.deferredUploadedTextures.has(tex) && typeof r.initTexture === 'function' && tex.image) {
        if ((tex as THREE.CompressedTexture).isCompressedTexture && tex.generateMipmaps) {
          tex.generateMipmaps = false;
        }
        try {
          r.initTexture(tex);
          this.deferredUploadedTextures.add(tex);
        } catch {
          // Non-fatal: falls back to first draw upload.
        }
      }
      this.deferredEventCooldown = 1;
      return true;
    }

    if (this.escapeStartWarmupMeshIndex < this.escapeStartWarmupMeshQueue.length) {
      const batch: THREE.Object3D[] = [];
      const batchKeys: string[] = [];
      while (
        this.escapeStartWarmupMeshIndex < this.escapeStartWarmupMeshQueue.length &&
        batch.length < sliceSize
      ) {
        const mesh = this.escapeStartWarmupMeshQueue[this.escapeStartWarmupMeshIndex]!;
        this.escapeStartWarmupMeshIndex += 1;
        const key = makeEscapeMeshKey(mesh);
        if (this.escapeStartWarmedKeys.has(key)) continue;
        batch.push(mesh);
        batchKeys.push(key);
      }
      if (batch.length > 0 && typeof r.getViewport === 'function') {
        this.preuploadMeshSlice(escapeUnit.group, batch, this.escapeStartWarmupCam ?? cam);
        for (const key of batchKeys) this.escapeStartWarmedKeys.add(key);
        this.deferredEventCooldown = 1;
        return true;
      }
    }

    this.escapeStartWarmupDone = true;
    this.escapeStartWarmupTexQueue = [];
    this.escapeStartWarmupMeshQueue = [];
    this.escapeStartWarmupCam = null;
    return false;
  }

  /**
   * Order 400 (Phase B): Warm the night canyon mouth before the player emerges from the tomb
   * during the escape run (`escapeActive` and approaching Key Room / Bridge / Pillars / Ramp / Front,
   * `z >= -85`). Uploads any remaining escape/night textures 1-per-slice and draws Area 9 plus
   * the 8 named exterior night-hooked canyon/sand/horizon groups in 1-mesh 4x-MSAA slices under
   * night `THREE.Fog(0x091120, 58, 196)` and a canyon-mouth camera pose.
   */
  private stepEscapeNightCanyonWarmup(cam: THREE.Camera, sliceSize: number): boolean {
    if (this.escapeNightCanyonWarmupDone) return false;
    const blockout = this.blockout;
    const escapeUnit = blockout?.escapeUnit ?? null;
    if (!blockout || !escapeUnit) return false;

    const escapeActive = this.walkSim?.state.mechanisms.escapeActive === true;
    if (!escapeActive) return false;

    const standing = this.lastRoomVisibility?.standingIn ?? [];
    const walkerZ = this.walkSim?.state.walker.z ?? cam.position.z;
    const approachingCanyonMouth =
      walkerZ >= -85 ||
      cam.position.z >= -85 ||
      standing.includes('keyroom') ||
      standing.includes('bridge') ||
      standing.includes('pillars') ||
      standing.includes('ramp') ||
      standing.includes('front') ||
      standing.includes('camp');
    if (!approachingCanyonMouth) return false;

    if (!this.escapeNightCanyonWarmupQueued) {
      this.escapeNightCanyonWarmupQueued = true;
      preinstallEscapeNightShaderHooks(this.scene);
      const queuedTex = new Set<THREE.Texture>();
      const collectTex = (tex: unknown) => {
        if (!tex || typeof tex !== 'object' || !(tex as THREE.Texture).isTexture) return;
        const t = tex as THREE.Texture;
        if (!t.image || this.deferredUploadedTextures.has(t) || queuedTex.has(t)) return;
        queuedTex.add(t);
        this.escapeNightCanyonTexQueue.push(t);
      };
      const collectMatTex = (mat: THREE.Material | null | undefined) => {
        if (!mat) return;
        for (const val of Object.values(mat as unknown as Record<string, unknown>)) {
          collectTex(val);
        }
        const uniforms = (mat as THREE.ShaderMaterial).uniforms;
        if (uniforms && typeof uniforms === 'object') {
          for (const u of Object.values(uniforms)) {
            collectTex(u?.value);
          }
        }
      };
      const NIGHT_CANYON_OBJECT_NAMES = [
        'front_slot_canyon_walls',
        'front_cliff_tie_ins',
        'front_canyon_court_ground',
        'front_sand_drifts_hero',
        'front_rim_dust_veil',
        'front_sand_wisps',
        'camp_sand_ground',
        'camp_cliff_ridge',
        'exterior_desert_far_sand',
        'exterior_desert_horizon',
      ] as const;
      const roots: THREE.Object3D[] = [escapeUnit.group];
      for (const name of NIGHT_CANYON_OBJECT_NAMES) {
        const obj = this.scene.getObjectByName(name);
        if (obj) roots.push(obj);
      }

      for (const root of roots) {
        root.traverse((obj) => {
          if ((obj as THREE.Light).isLight) return;
          const m = obj as THREE.Mesh;
          const isSprite = Boolean((obj as THREE.Sprite).isSprite && (obj as THREE.Sprite).material);
          if (!isSprite && (!m.geometry || !m.material)) return;
          const matField = (obj as THREE.Mesh | THREE.Sprite).material;
          if (Array.isArray(matField)) {
            for (const mat of matField) collectMatTex(mat);
          } else {
            collectMatTex(matField);
          }
          if (!this.escapeNightCanyonWarmedMeshes.has(obj)) {
            this.escapeNightCanyonMeshQueue.push({ root, mesh: obj });
          }
        });
      }

      if (
        this.escapeNightCanyonTexQueue.length === 0 &&
        this.escapeNightCanyonMeshQueue.length === 0
      ) {
        this.escapeNightCanyonWarmupDone = true;
        return false;
      }
      if (!this.escapeNightCanyonWarmupCam) {
        const cCam = this.camera.clone();
        cCam.position.set(0.05, 0.45, 16.98);
        cCam.lookAt(2.0, 1.5, 28.0);
        cCam.updateMatrixWorld(true);
        this.escapeNightCanyonWarmupCam = cCam;
      }
      if (!this.escapeNightCanyonWarmupFog) {
        this.escapeNightCanyonWarmupFog = new THREE.Fog(0x091120, 58, 196);
      }
    }

    const r = this.renderer;
    if (this.escapeNightCanyonTexIndex < this.escapeNightCanyonTexQueue.length) {
      const tex = this.escapeNightCanyonTexQueue[this.escapeNightCanyonTexIndex]!;
      this.escapeNightCanyonTexIndex += 1;
      if (this.escapeNightCanyonTexIndex >= this.escapeNightCanyonTexQueue.length) {
        this.escapeNightCanyonTexQueue = [];
      }
      if (!this.deferredUploadedTextures.has(tex) && typeof r.initTexture === 'function' && tex.image) {
        if ((tex as THREE.CompressedTexture).isCompressedTexture && tex.generateMipmaps) {
          tex.generateMipmaps = false;
        }
        try {
          r.initTexture(tex);
          this.deferredUploadedTextures.add(tex);
        } catch {
          // Non-fatal: falls back to first draw upload.
        }
      }
      this.deferredEventCooldown = 1;
      return true;
    }

    if (this.escapeNightCanyonMeshIndex < this.escapeNightCanyonMeshQueue.length) {
      const batch: THREE.Object3D[] = [];
      let batchRoot: THREE.Object3D | null = null;
      while (
        this.escapeNightCanyonMeshIndex < this.escapeNightCanyonMeshQueue.length &&
        batch.length < sliceSize
      ) {
        const entry = this.escapeNightCanyonMeshQueue[this.escapeNightCanyonMeshIndex]!;
        if (batchRoot && entry.root !== batchRoot) break;
        this.escapeNightCanyonMeshIndex += 1;
        if (this.escapeNightCanyonWarmedMeshes.has(entry.mesh)) continue;
        batchRoot = entry.root;
        batch.push(entry.mesh);
      }
      if (batch.length > 0 && batchRoot && typeof r.getViewport === 'function') {
        this.preuploadMeshSlice(
          batchRoot,
          batch,
          this.escapeNightCanyonWarmupCam ?? cam,
          this.escapeNightCanyonWarmupFog ?? undefined,
        );
        for (const mesh of batch) {
          this.escapeNightCanyonWarmedMeshes.add(mesh);
        }
        this.deferredEventCooldown = 1;
        return true;
      }
    }

    this.escapeNightCanyonWarmupDone = true;
    this.escapeNightCanyonTexQueue = [];
    this.escapeNightCanyonMeshQueue = [];
    this.escapeNightCanyonWarmupCam = null;
    this.escapeNightCanyonWarmupFog = null;
    return false;
  }

  /**
   * Order 401: Warm open Tomb Front door/doorway (Area 2 hidden meshes), Entry Ramp (Area 3),
   * and through-doorway Hall of Pillars (Area 4 sightline meshes kept by Order 394's
   * doorwayPortalCull) while approaching the Tomb Front (z <= 26 or standing in 'front'/'ramp')
   * before the seal opens. Uploads textures 1/slice and draws meshes 2/slice into the 1x1
   * 4x-MSAA isXRRenderTarget target using a doorway/ramp warmup camera (0, 0.2, 4.5).
   */
  private stepTombSealWarmup(cam: THREE.Camera, sliceSize: number): boolean {
    if (this.tombSealWarmupDone) return false;
    const blockout = this.blockout;
    if (!blockout) return false;
    const standing = this.lastRoomVisibility?.standingIn ?? [];
    const walkerZ = this.walkSim?.state.walker.z ?? cam.position.z;
    const nearFront =
      standing.includes('front') ||
      standing.includes('ramp') ||
      walkerZ <= 26 ||
      cam.position.z <= 26;
    if (!nearFront) return false;

    const rampArea = blockout.areas.get('3');
    if (!rampArea) return false;

    if (!this.tombSealWarmupQueued) {
      this.tombSealWarmupQueued = true;
      const queuedTex = new Set<THREE.Texture>();
      const collectTex = (tex: unknown) => {
        if (!tex || typeof tex !== 'object' || !(tex as THREE.Texture).isTexture) return;
        const t = tex as THREE.Texture;
        if (!t.image || this.deferredUploadedTextures.has(t) || queuedTex.has(t)) return;
        queuedTex.add(t);
        this.tombSealWarmupTexQueue.push(t);
      };
      const collectMatTex = (mat: THREE.Material | null | undefined) => {
        if (!mat) return;
        for (const val of Object.values(mat as unknown as Record<string, unknown>)) {
          collectTex(val);
        }
        const uniforms = (mat as THREE.ShaderMaterial).uniforms;
        if (uniforms && typeof uniforms === 'object') {
          for (const u of Object.values(uniforms)) {
            collectTex(u?.value);
          }
        }
      };
      const enqueueArea = (
        areaGroup: THREE.Object3D,
        predicate: (obj: THREE.Object3D) => boolean,
      ) => {
        areaGroup.traverse((obj) => {
          if ((obj as THREE.Light).isLight) return;
          const m = obj as THREE.Mesh;
          if (!m.geometry || !m.material) return;
          if (!predicate(obj)) return;
          if (Array.isArray(m.material)) {
            for (const mat of m.material) collectMatTex(mat);
          } else {
            collectMatTex(m.material);
          }
          if (!this.deferredWarmedMeshes.has(obj)) {
            this.tombSealWarmupMeshQueue.push({ root: areaGroup, mesh: obj });
          }
        });
      };

      // 1. Area 2 (Tomb Front): hidden/masked open-door & seal meshes not already drawn
      const frontArea = blockout.areas.get('2');
      if (frontArea) {
        enqueueArea(frontArea.group, (obj) => !obj.visible || obj.layers.mask === 0);
      }

      // 2. Area 3 (Entry Ramp): ALL visible & hidden meshes (never skip layers.mask !== 0)
      enqueueArea(rampArea.group, () => true);

      // 3. Area 4 (Hall of Pillars): meshes intersecting the open-doorway / entry-ramp sightline
      //    (|x| <= 10.5) that Order 394's doorwayPortalCull keeps visible at seal open and ramp entry
      const pillarsArea = blockout.areas.get('4');
      if (pillarsArea) {
        const tmpBox = new THREE.Box3();
        enqueueArea(pillarsArea.group, (obj) => {
          if (obj instanceof THREE.InstancedMesh) {
            if (!obj.boundingBox) return true;
            tmpBox.copy(obj.boundingBox).applyMatrix4(obj.matrixWorld);
            if (tmpBox.isEmpty()) return true;
            return tmpBox.min.x <= 10.5 && tmpBox.max.x >= -10.5;
          }
          const geom = (obj as THREE.Mesh).geometry;
          if (!geom) return false;
          if (!geom.boundingBox) geom.computeBoundingBox();
          if (!geom.boundingBox || geom.boundingBox.isEmpty()) return true;
          tmpBox.copy(geom.boundingBox).applyMatrix4(obj.matrixWorld);
          if (tmpBox.isEmpty()) return true;
          return tmpBox.min.x <= 10.5 && tmpBox.max.x >= -10.5;
        });
      }

      if (this.tombSealWarmupTexQueue.length === 0 && this.tombSealWarmupMeshQueue.length === 0) {
        this.tombSealWarmupDone = true;
        return false;
      }
      if (!this.tombSealWarmupCam) {
        const sealCam = this.camera.clone();
        sealCam.position.set(0, 0.2, 4.5);
        sealCam.lookAt(0, -1.5, -18.0);
        sealCam.updateMatrixWorld(true);
        this.tombSealWarmupCam = sealCam;
      }
    }

    const r = this.renderer;
    if (this.tombSealWarmupTexIndex < this.tombSealWarmupTexQueue.length) {
      let uploadedCount = 0;
      while (
        this.tombSealWarmupTexIndex < this.tombSealWarmupTexQueue.length &&
        uploadedCount < 2
      ) {
        const tex = this.tombSealWarmupTexQueue[this.tombSealWarmupTexIndex]!;
        this.tombSealWarmupTexIndex += 1;
        if (!this.deferredUploadedTextures.has(tex) && typeof r.initTexture === 'function' && tex.image) {
          if ((tex as THREE.CompressedTexture).isCompressedTexture && tex.generateMipmaps) {
            tex.generateMipmaps = false;
          }
          try {
            r.initTexture(tex);
            this.deferredUploadedTextures.add(tex);
            uploadedCount += 1;
          } catch {
            // Non-fatal: falls back to first draw upload.
          }
        }
      }
      if (this.tombSealWarmupTexIndex >= this.tombSealWarmupTexQueue.length) {
        this.tombSealWarmupTexQueue = [];
        this.tombSealWarmupTexIndex = 0;
      }
      this.deferredEventCooldown = 0;
      return true;
    }

    const sealMeshSlice = Math.max(sliceSize, 1);
    if (this.tombSealWarmupMeshIndex < this.tombSealWarmupMeshQueue.length) {
      const batch: THREE.Object3D[] = [];
      let batchRoot: THREE.Object3D | null = null;
      while (
        this.tombSealWarmupMeshIndex < this.tombSealWarmupMeshQueue.length &&
        batch.length < sealMeshSlice
      ) {
        const entry = this.tombSealWarmupMeshQueue[this.tombSealWarmupMeshIndex]!;
        if (batchRoot && entry.root !== batchRoot) break;
        this.tombSealWarmupMeshIndex += 1;
        if (this.deferredWarmedMeshes.has(entry.mesh)) continue;
        batchRoot = entry.root;
        batch.push(entry.mesh);
      }
      if (this.tombSealWarmupMeshIndex >= this.tombSealWarmupMeshQueue.length) {
        this.tombSealWarmupMeshQueue = [];
        this.tombSealWarmupMeshIndex = 0;
      }
      if (batch.length > 0 && batchRoot && typeof r.getViewport === 'function') {
        this.preuploadMeshSlice(batchRoot, batch, this.tombSealWarmupCam ?? cam);
        this.deferredEventCooldown = 1;
        return true;
      }
    }

    this.tombSealWarmupDone = true;
    this.tombSealWarmupTexQueue = [];
    this.tombSealWarmupTexIndex = 0;
    this.tombSealWarmupMeshQueue = [];
    this.tombSealWarmupMeshIndex = 0;
    this.tombSealWarmupCam = null;
    return false;
  }

  private preuploadMeshSlice(
    root: THREE.Object3D,
    meshes: readonly THREE.Object3D[],
    cam: THREE.Camera,
    overrideFog?: THREE.Fog | null,
    skipAsyncCompile = false,
  ): void {
    const r = this.renderer;
    const WARMUP_LAYER = 30;
    const savedVis: Array<{ obj: THREE.Object3D; visible: boolean }> = [];
    const savedMatVis: Array<{ mat: THREE.Material; visible: boolean }> = [];
    const savedLayers: Array<{ obj: THREE.Object3D; mask: number }> = [];
    const savedLightLayers: Array<{ obj: THREE.Object3D; mask: number }> = [];
    const savedCull: Array<{ obj: THREE.Object3D; frustumCulled: boolean }> = [];
    const revealMat = (mat: THREE.Material | null | undefined) => {
      if (mat && !mat.visible) {
        savedMatVis.push({ mat, visible: false });
        mat.visible = true;
      }
    };
    const showAncestors = (obj: THREE.Object3D) => {
      let a: THREE.Object3D | null = obj.parent;
      while (a && a !== this.scene) {
        if (!a.visible) {
          savedVis.push({ obj: a, visible: false });
          a.visible = true;
        }
        a = a.parent;
      }
    };
    for (const mesh of meshes) {
      showAncestors(mesh);
      if (!mesh.visible) {
        savedVis.push({ obj: mesh, visible: false });
        mesh.visible = true;
      }
      savedLayers.push({ obj: mesh, mask: mesh.layers.mask });
      mesh.layers.enable(WARMUP_LAYER);
      if (mesh.frustumCulled) {
        savedCull.push({ obj: mesh, frustumCulled: true });
        mesh.frustumCulled = false;
      }
      const mat = (mesh as THREE.Mesh).material;
      if (mat) {
        if (Array.isArray(mat)) {
          for (const m of mat) revealMat(m);
        } else {
          revealMat(mat);
        }
      }
    }

    const prevXrEnabled = r.xr ? r.xr.enabled : false;
    const prevTarget = r.getRenderTarget();
    const prevToneMapping = r.toneMapping;
    const prevExposure = r.toneMappingExposure;
    const prevViewport = new THREE.Vector4();
    const prevScissor = new THREE.Vector4();
    r.getViewport(prevViewport);
    if (typeof r.getScissor === 'function') r.getScissor(prevScissor);
    const prevScissorTest = typeof r.getScissorTest === 'function' ? r.getScissorTest() : false;
    const prevAutoClear = r.autoClear;
    const prevShadowAuto = r.shadowMap ? r.shadowMap.autoUpdate : false;
    const prevSkipEnv = this.scene.userData.skipEnvCapture;
    const prevSceneOnBeforeRender = this.scene.onBeforeRender;
    const prevFog = this.scene.fog;
    const prevCamLayerMask = cam?.layers?.mask;
    try {
      if (r.xr) r.xr.enabled = false;
      if (overrideFog !== undefined) this.scene.fog = overrideFog;
      this.applyPointLightCullingFor(cam, CONSTANT_POINT_LIGHT_TARGET, true);
      // Order 402: Enable WARMUP_LAYER ONLY on active visible lights + the exact `meshes` in this
      // slice so `r.render()` draws literally ONLY `meshes` (never sibling rooms with lights or
      // other visible meshes inside `root`) while preserving the exact K=14 XR lighting state.
      if (cam?.layers) {
        this.scene.traverseVisible((obj) => {
          if ((obj as THREE.Light).isLight) {
            savedLightLayers.push({ obj, mask: obj.layers.mask });
            obj.layers.enable(WARMUP_LAYER);
          }
        });
        cam.layers.set(WARMUP_LAYER);
      }
      r.setRenderTarget(null);
      r.toneMapping = THREE.CustomToneMapping;
      r.toneMappingExposure = this.sampler.exposure;
      r.autoClear = false;
      if (r.shadowMap) r.shadowMap.autoUpdate = false;
      this.scene.userData.skipEnvCapture = true;
      this.scene.onBeforeRender = () => {};
      if (!this.stereoWarmupRt) {
        try {
          this.stereoWarmupRt = createStereoWarmupTarget(r);
        } catch {
          this.stereoWarmupRt = null;
        }
      }
      this.deferredCompiledMaterials ??= new WeakMap<THREE.Material, string>();
      const matVariantKey = (m: THREE.Material): string =>
        `${m.version}|${(m as THREE.MeshStandardMaterial).envMap ? 1 : 0}|${m.side}`;
      let needsAsyncCompile = overrideFog !== undefined;
      if (!needsAsyncCompile) {
        for (const mesh of meshes) {
          const mat = (mesh as THREE.Mesh).material;
          if (!mat) continue;
          if (Array.isArray(mat)) {
            for (const m of mat) {
              if (m && this.deferredCompiledMaterials.get(m) !== matVariantKey(m)) {
                needsAsyncCompile = true;
                break;
              }
            }
          } else if (this.deferredCompiledMaterials.get(mat) !== matVariantKey(mat)) {
            needsAsyncCompile = true;
          }
          if (needsAsyncCompile) break;
        }
      }
      if (
        this.inSession &&
        !skipAsyncCompile &&
        needsAsyncCompile &&
        (typeof r.compile === 'function' || typeof r.compileAsync === 'function')
      ) {
        if (this.stereoWarmupRt && typeof r.setRenderTarget === 'function') {
          r.setRenderTarget(this.stereoWarmupRt);
        }
        if (overrideFog === undefined) {
          for (const mesh of meshes) {
            const mat = (mesh as THREE.Mesh).material;
            if (!mat) continue;
            if (Array.isArray(mat)) {
              for (const m of mat) {
                if (m) this.deferredCompiledMaterials.set(m, matVariantKey(m));
              }
            } else {
              this.deferredCompiledMaterials.set(mat, matVariantKey(mat));
            }
          }
        }
        if (typeof r.compile === 'function') {
          // Order 424/426: Use r.compile() (which ONLY submits gl.compileShader + gl.linkProgram
          // without Three.js compileAsync's immediate synchronous gl.getProgramParameter(
          // COMPLETION_STATUS_KHR) stall). For DoubleSide transparent materials, ALSO compile
          // the BackSide (FLIP_SIDED) pass so r.render() never triggers a synchronous link for
          // the second pass. Wait at least 24 frames AND 450 ms wall time (capped at 120 frames)
          // before completing the 1x1 4x-MSAA draw into stereoWarmupRt.
          const pending = {
            root,
            meshes: [...meshes],
            cam,
            overrideFog,
            waitFrames: 24,
            maxWaitFrames: 120,
            compiledAtMs: typeof performance !== 'undefined' ? performance.now() : 0,
            ready: true,
          };
          this.pendingSliceCompile = pending;
          for (const mesh of meshes) {
            const mat = (mesh as THREE.Mesh).material;
            const doubleSideTransparent: THREE.Material[] = [];
            if (mat) {
              const mats = Array.isArray(mat) ? mat : [mat];
              for (const m of mats) {
                if (m && m.transparent && m.side === THREE.DoubleSide) {
                  doubleSideTransparent.push(m);
                }
              }
            }
            try {
              if (doubleSideTransparent.length > 0) {
                for (const m of doubleSideTransparent) m.side = THREE.BackSide;
                r.compile(mesh, cam, this.scene);
                for (const m of doubleSideTransparent) m.side = THREE.DoubleSide;
              }
              r.compile(mesh, cam, this.scene);
            } catch {
              for (const m of doubleSideTransparent) m.side = THREE.DoubleSide;
            }
          }
          return;
        }
        const pending = {
          root,
          meshes: [...meshes],
          cam,
          overrideFog,
          waitFrames: 0,
          maxWaitFrames: 0,
          compiledAtMs: 0,
          ready: false,
        };
        this.pendingSliceCompile = pending;
        const promises: Promise<unknown>[] = [];
        for (const mesh of meshes) {
          try {
            promises.push(Promise.resolve(r.compileAsync(mesh, cam, this.scene)).catch(() => undefined));
          } catch {
            // Non-fatal: falls back to synchronous draw once ready.
          }
        }
        Promise.all(promises).then(
          () => {
            pending.ready = true;
          },
          () => {
            pending.ready = true;
          },
        );
        return;
      }
      if (this.stereoWarmupRt && typeof r.setRenderTarget === 'function') {
        r.setRenderTarget(this.stereoWarmupRt);
        r.setViewport(0, 0, STEREO_WARMUP_W, STEREO_WARMUP_H);
        r.setScissorTest(false);
        if (typeof r.clear === 'function') r.clear(true, true, this.stereoWarmupRt.stencilBuffer);
        else if (typeof r.clearDepth === 'function') r.clearDepth();
        r.render(this.scene, cam);
      } else {
        r.setViewport(0, 0, 1, 1);
        r.setScissor(0, 0, 1, 1);
        r.setScissorTest(true);
        if (typeof r.clearDepth === 'function') r.clearDepth();
        r.render(this.scene, cam);
      }
      this.deferredWarmedMeshes ??= new WeakSet<THREE.Object3D>();
      for (const mesh of meshes) {
        this.deferredWarmedMeshes.add(mesh);
      }
    } catch {
      // Non-fatal: falls back to first draw.
    } finally {
      this.scene.fog = prevFog;
      if (cam?.layers && prevCamLayerMask !== undefined) {
        cam.layers.mask = prevCamLayerMask;
      }
      for (let i = savedLightLayers.length - 1; i >= 0; i--) {
        savedLightLayers[i]!.obj.layers.mask = savedLightLayers[i]!.mask;
      }
      this.scene.onBeforeRender = prevSceneOnBeforeRender;
      this.pointLightPool?.restore();
      r.autoClear = prevAutoClear;
      if (r.shadowMap) r.shadowMap.autoUpdate = prevShadowAuto;
      this.scene.userData.skipEnvCapture = prevSkipEnv;
      r.setScissorTest(prevScissorTest);
      r.setScissor(prevScissor);
      r.setViewport(prevViewport);
      r.toneMapping = prevToneMapping;
      r.toneMappingExposure = prevExposure;
      r.setRenderTarget(prevTarget);
      if (r.xr) r.xr.enabled = prevXrEnabled;
      for (let i = savedMatVis.length - 1; i >= 0; i--) {
        savedMatVis[i]!.mat.visible = savedMatVis[i]!.visible;
      }
      for (let i = savedCull.length - 1; i >= 0; i--) {
        savedCull[i]!.obj.frustumCulled = savedCull[i]!.frustumCulled;
      }
      for (let i = savedLayers.length - 1; i >= 0; i--) {
        savedLayers[i]!.obj.layers.mask = savedLayers[i]!.mask;
      }
      for (let i = savedVis.length - 1; i >= 0; i--) {
        savedVis[i]!.obj.visible = savedVis[i]!.visible;
      }
    }
  }

  private applyPointLightCullingFor(camera: THREE.Camera, targetOverride?: number, capToTarget = false): void {
    if (!this.pointLightPool) return;
    const vis = this.lastRoomVisibility;
    const escapeActive = this.walkSim?.state.mechanisms.escapeActive === true;
    // Ruling 538xh (Job 494zd): fixed K=14 is default on in live play; setting the fixedLights URL param
    // to 0 restores the 125th per-room counts. Stills and diagnostic views stay unchanged.
    const isLivePlay =
      this.mode === 'live' &&
      !this.activePhase3View &&
      !this.readingTestView &&
      !this.customCamera;
    const pillarsPooled =
      !escapeActive &&
      vis !== null &&
      vis.standingIn.includes('pillars') &&
      !vis.standingIn.includes('camp') &&
      !vis.standingIn.includes('front') &&
      !vis.standingIn.includes('ramp');
    const target =
      targetOverride ??
      (pillarsPooled || (this.mode === 'live' && this.fixedLights)
        ? isLivePlay || pillarsPooled
          ? CONSTANT_POINT_LIGHT_TARGET
          : pointLightTargetForVisibility(vis, escapeActive)
        : pointLightTargetForVisibility(vis, escapeActive));
    if (target === null) {
      this.pointLightPool.restore();
      if (this.mode === 'live' && vis && vis.standingIn.length > 0) {
        this.pointLightPool.maskAreaLights(PRE_BRIDGE_MASKED_LIGHT_AREAS);
      }
      return;
    }
    let drawnBounds: CullBounds[] | null = null;
    if (this.roomCullingEnabled && !escapeActive && vis && vis.standingIn.length > 0) {
      drawnBounds = vis.visible.map((id) => CULL_ROOM_BOUNDS[id]);
    }
    this.pointLightPool.apply(camera, drawnBounds, target, capToTarget || this.mode === 'live', this.mode === 'live');
  }

  private cullRoomsFor(camera: THREE.Camera): void {
    if (!this.blockout) return;
    this.cullEye.setFromMatrixPosition(camera.matrixWorld);
    // A door ends the sight line while shut; in escape, the tomb doorway counts as shut once the rubble seal latches.
    const m = this.walkSim?.state.mechanisms;
    const krGroup = this.blockout.keyroomUnit?.group;
    const krEntry = krGroup?.getObjectByName('keyroom_door_entry');
    const krExit = krGroup?.getObjectByName('keyroom_door_exit');
    const isCubeCameraFace = Boolean(
      camera.parent && (camera.parent instanceof THREE.CubeCamera || camera.parent.type === 'CubeCamera'),
    );
    const keyRoomEntryShut = krEntry ? krEntry.position.y <= KEYROOM_DOORS.entry.shutCenterY + 1e-3 : false;
    const keyRoomExitShut = krExit ? krExit.position.y <= KEYROOM_DOORS.exit.shutCenterY + 1e-3 : false;
    // A CubeCamera inside Gallery/Burial captures a local reflection probe for its own room; drawing distant rooms
    // behind it through open doorways compiles dozens of linear-target shaders for no reflection gain.
    const localRoomOnly =
      isCubeCameraFace &&
      this.cullEye.z < CULL_ROOM_BOUNDS.gallery.max[2] - 1e-3;
    const xrCam =
      this.farRoomCullEnabled && this.renderer.xr.isPresenting && !isCubeCameraFace && Boolean(m?.escapeActive)
        ? (this.renderer.xr.getCamera() as THREE.ArrayCamera | undefined)
        : undefined;
    const headsetBurialEscapeEyes =
      xrCam && Array.isArray(xrCam.cameras) && xrCam.cameras.length >= 2 ? xrCam.cameras : undefined;
    const gates =
      m && !m.escapeActive
        ? {
            tombDoorShut: m.tombDoorOpenProgress <= 0,
            pillarsFarDoorShut: m.pillarsFarDoorOpenProgress <= 0,
            keyRoomEntryShut,
            keyRoomExitShut,
            localRoomOnly,
          }
        : m && m.escapeActive && this.blockout.escapeUnit?.isDoorwaySealLatched()
          ? { tombDoorShut: true, keyRoomEntryShut, keyRoomExitShut, localRoomOnly, headsetBurialEscapeEyes }
          : { keyRoomEntryShut, keyRoomExitShut, localRoomOnly, headsetBurialEscapeEyes };
    this.lastRoomVisibility = this.blockout.applyRoomCulling(
      [this.cullEye.x, this.cullEye.y, this.cullEye.z],
      this.roomCullingEnabled,
      gates,
      camera,
    );
    this.applyPointLightCullingFor(camera, undefined, isCubeCameraFace);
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
    this.blockout?.fitWorldMessagesToCamera(cam);
    const isStandIns = this.blockout?.isStandInsDiagnosticActive() === true;
    let pixels: Uint8Array;
    if (isStandIns) {
      const prevBg = this.scene.background;
      const prevFog = this.scene.fog;
      const prevSkipEnvCapture = this.scene.userData.skipEnvCapture;
      const blackBg = new THREE.Color(0x000000);
      const singleJitter = [
        {
          index: 0,
          count: 1,
          pixel: [0, 0] as [number, number],
          lens: [0, 0] as [number, number],
          shutter: 0,
        },
      ];
      try {
        this.scene.userData.skipEnvCapture = true;
        this.scene.background = blackBg;
        this.scene.fog = null;
        pixels = this.sampler.draw(
          singleJitter,
          (_j, target) => {
            this.placeBlockoutCamera();
            cam.clearViewOffset();
            this.renderer.setRenderTarget(target);
            const callsBefore = counts.render.calls;
            const trisBefore = counts.render.triangles;
            this.renderer.render(this.scene, cam);
            callsASample = counts.render.calls - callsBefore;
            trisASample = counts.render.triangles - trisBefore;
          },
          false,
          read,
        );
      } finally {
        this.scene.userData.skipEnvCapture = prevSkipEnvCapture;
        this.scene.background = prevBg;
        this.scene.fog = prevFog;
      }
    } else if (this.clayDrawActive) {
      if (!this.clayMaterials) {
        this.clayMaterials = createClayMaterials();
      }
      this.placeBlockoutCamera();
      const prevBg = this.scene.background;
      const prevFog = this.scene.fog;
      const prevEnv = this.scene.environment;
      const prevExposure = this.sampler.exposure;
      const prevSkipEnvCapture = this.scene.userData.skipEnvCapture;
      const savedLights: Array<{ light: THREE.Light; intensity: number }> = [];
      this.scene.traverse((obj) => {
        if ((obj as THREE.Light).isLight) {
          const light = obj as THREE.Light;
          savedLights.push({ light, intensity: light.intensity });
          light.intensity = 0;
        }
      });

      const outdoors = cam.position.z > 0;
      const clayBg = new THREE.Color(outdoors ? 0xdcdcdc : 0x383838);
      const clayHemi = new THREE.HemisphereLight(0xffffff, 0x707070, 0.95);
      const clayKey = new THREE.DirectionalLight(0xffffff, 2.2);
      clayKey.castShadow = false;
      const camFwd = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion);
      const camRight = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion);
      const camUp = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
      clayKey.target.position.copy(cam.position).addScaledVector(camFwd, 12);
      clayKey.position
        .copy(clayKey.target.position)
        .addScaledVector(camRight, -24)
        .addScaledVector(camUp, 26)
        .addScaledVector(camFwd, -18);

      const clayOverride = applyClayOverrides(this.scene, this.clayMaterials);
      try {
        this.scene.userData.skipEnvCapture = true;
        this.scene.background = clayBg;
        this.scene.fog = null;
        this.scene.environment = null;
        this.sampler.exposure = 1.0;
        this.scene.add(clayHemi);
        this.scene.add(clayKey);
        this.scene.add(clayKey.target);
        pixels = this.sampler.draw(
          this.jitters,
          (j, target) => {
            cam.setViewOffset(w, h, j.pixel[0], j.pixel[1], w, h);
            this.renderer.setRenderTarget(target);
            const callsBefore = counts.render.calls;
            const trisBefore = counts.render.triangles;
            this.renderer.render(this.scene, cam);
            if (j.index === 0) {
              callsASample = counts.render.calls - callsBefore;
              trisASample = counts.render.triangles - trisBefore;
            }
          },
          true,
          read,
        );
      } finally {
        this.scene.userData.skipEnvCapture = prevSkipEnvCapture;
        this.scene.remove(clayHemi);
        this.scene.remove(clayKey);
        this.scene.remove(clayKey.target);
        clayHemi.dispose();
        clayKey.dispose();
        clayOverride.restore();
        for (const entry of savedLights) {
          entry.light.intensity = entry.intensity;
        }
        this.scene.background = prevBg;
        this.scene.fog = prevFog;
        this.scene.environment = prevEnv;
        this.sampler.exposure = prevExposure;
      }
    } else {
      pixels = this.sampler.draw(this.jitters, (j, target) => {
        this.placeBlockoutCamera();
        cam.setViewOffset(w, h, j.pixel[0], j.pixel[1], w, h);
        // Wait until the live walk camera crosses the Hall of Pillars far doorway onto the Blade Bridge
        // (z <= bridge.max[2], where the deep-interior K=14 point-light pool is active) before running
        // Gallery's 6-face CubeCamera + PMREM capture, so Gallery materials compile once at K=14 instead
        // of twice (K=29 in Pillars then K=14 on Bridge entry). Still/diagnostic/custom cameras run unconditionally.
        const skipEscapeEnvRecapture =
          !this.activePhase3View &&
          !this.readingTestView &&
          !this.customCamera &&
          this.walkSim?.state.mechanisms.escapeActive === true &&
          (this.blockout?.galleryUnit?.getEnvCaptureStats()?.zoneCaptureCount ?? 0) > 0;
        const allowGalleryEnvCapture =
          Boolean(this.activePhase3View || this.readingTestView || this.customCamera) ||
          (!skipEscapeEnvRecapture && cam.position.z <= CULL_ROOM_BOUNDS.bridge.max[2]);
        if (allowGalleryEnvCapture) {
          this.blockout?.galleryUnit?.prepareEnvCapture(this.renderer, this.scene, cam);
        }
        let preRenderMainTargetActive = false;
        if (j.index === 0) {
          this.warmupFrameToken += 1;
          // Ruling 538cm/538cz/538js: on the straight approach to the Hall of Pillars far door
          // (z <= -30, door still shut), step at most one small slice into `target` (the main
          // HalfFloat FBO, immediately cleared by renderer.render below) via the single engine
          // warm-up queue so main-pass PSO JIT finishes before f0296 unhides rooms 5-8.
          const m = this.walkSim?.state.mechanisms;
          preRenderMainTargetActive =
            this.blockout !== null &&
            m !== undefined &&
            !m.escapeActive &&
            !this.activePhase3View &&
            !this.readingTestView &&
            !this.customCamera &&
            m.pillarsOilLit &&
            m.pillarsFarDoorOpenProgress <= 0 &&
            cam.position.z <= -30 &&
            Boolean(this.lastRoomVisibility?.standingIn.includes('pillars')) &&
            !this.lastRoomVisibility?.standingIn.includes('bridge');
          if (preRenderMainTargetActive) {
            this.stepEngineWarmup(cam, target, false);
          }
        }
        this.renderer.setRenderTarget(target);
        const callsBefore = counts.render.calls;
        const trisBefore = counts.render.triangles;
        const prevSkipEnvCapture = this.scene.userData.skipEnvCapture;
        if (!allowGalleryEnvCapture) {
          this.scene.userData.skipEnvCapture = true;
        }
        try {
          this.galleryNorthScissor.scanIfNeeded(this.scene);
          this.galleryNorthScissor.cullOutsideDoorway(this.scene, cam);
          this.renderer.render(this.scene, cam);
        } finally {
          this.galleryNorthScissor.settle(this.renderer);
          this.scene.userData.skipEnvCapture = prevSkipEnvCapture;
        }
        if (j.index === 0) {
          callsASample = counts.render.calls - callsBefore;
          trisASample = counts.render.triangles - trisBefore;
          // Ruling 538js: step the single serialized engine warm-up queue (at most one small
          // slice per frame total; automatically skipped if pre-render stepped this frameToken).
          this.stepEngineWarmup(cam, null, !preRenderMainTargetActive);
        }
      }, true, read);
    }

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
    if (this.sceneKind === 'blockout') {
      if (name !== 'escape.walk') {
        throw new Error(`no take named "${name}" for ?scene=blockout; the takes are: escape.walk`);
      }
      const snaps = recordEscapeWalkTake(this.seed, this.config.clock.tickHz);
      this.escapeTakeSnapshots = snaps;
      const walker = snaps.map((s) => [s.x, s.z, s.y, s.yaw, 0]);
      const ticks = Math.max(0, snaps.length - 1);
      return {
        format: 'dte-take',
        version: 1,
        preset: 'escape.walk',
        seed: this.seed,
        tickHz: this.config.clock.tickHz,
        ticks,
        inputs: [],
        walker,
        fires: [],
        events: [],
      };
    }
    if (this.sceneKind !== 'heavy-test') throw new Error(`named take "${name}" is only available with ?scene=heavy-test`);
    if (name !== HEAVY_TAKE) throw new Error(`no take named "${name}"; the takes are: ${HEAVY_TAKE}`);
    const { inputs, ticks } = heavyWalkInputs(this.config, this.place.hall);
    return makeTake(HEAVY_PRESET, heavyInitial(this.config, this.place.hall, this.seed), heavyArena(this.config, this.place.hall), inputs, ticks);
  }
  loadTake(take: string | Take): { sha256: string; ticks: number; frames: number; preset: string; seed: number } {
    const t = typeof take === 'string' && !take.trim().startsWith('{') ? this.makeNamedTake(take) : parseTake(take as any);
    if (t.seed !== this.seed) throw new Error(`the take was made with seed ${t.seed}; this page runs seed ${this.seed}. Open the page with ?seed=${t.seed}`);
    if (t.tickHz !== this.config.clock.tickHz) throw new Error(`the take runs at ${t.tickHz} ticks a second; clock.tickHz is ${this.config.clock.tickHz}`);
    if (this.sceneKind === 'blockout' && t.preset === 'escape.walk' && this.escapeTakeSnapshots.length === 0) {
      this.escapeTakeSnapshots = recordEscapeWalkTake(this.seed, this.config.clock.tickHz);
    }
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
    if (this.sceneKind === 'blockout' && take.preset === 'escape.walk') {
      if (!this.walkSim || !this.blockout || this.escapeTakeSnapshots.length === 0) {
        throw new Error('escape.walk snapshots are not ready on blockout scene');
      }
      const snapIdx = Math.min(Math.max(Math.round(tick), 0), this.escapeTakeSnapshots.length - 1);
      const snap = this.escapeTakeSnapshots[snapIdx];
      this.customCamera = null;
      this.readingTestView = null;
      this.readingTestCamera = null;
      const w = this.walkSim.state.walker;
      w.x = snap.x;
      w.y = snap.y;
      w.z = snap.z;
      w.eyeY = snap.eyeY;
      w.yaw = snap.yaw;
      this.walkSim.state.areaId = snap.areaId;
      this.walkSim.state.tick = snap.tick;
      this.walkSim.state.elapsedSeconds = snap.tick / this.config.clock.tickHz;
      this.walkSim.state.mechanisms = cloneMechanismState(snap.mechanisms);
      // Pin post-mask-lifted tool inventory so frame(index) is 100% independent of prior frames
      const inv = this.walkSim.state.tools.inventory;
      inv.torch.location = 'other_hand';
      inv.torch.lit = true;
      inv.mask.location = 'main_hand';
      inv.prybar.location = 'rides_at';
      inv.disc.location = 'door_slab_embedded';
      inv.key.location = 'sarcophagus';
      this.filmFrameSync = true;
      try {
        this.syncBlockoutVisuals();
        this.blockout.step(snap.tick, 1 / this.config.clock.tickHz);
        this.syncBlockoutVisuals();
      } finally {
        this.filmFrameSync = false;
      }
      const r = this.drawBlockoutFrame(true);
      return { ...r, index, tick };
    }
    const r = this.drawMoment((t) => momentAt(take, t), tick, this.shutterTicks);
    return { ...r, index, tick };
  }

  still(view: string): FrameResult & { view: string } {
    if (this.sceneKind === 'blockout') {
      if (!this.clayDrawActive) {
        this.reset();
      }
      if (view.endsWith('.clay')) {
        const baseView = view.slice(0, -'.clay'.length);
        this.clayDrawActive = true;
        try {
          const r = this.still(baseView);
          return { ...r, view };
        } finally {
          this.clayDrawActive = false;
        }
      }
      if (view === 'camp.fit') {
        this.setPhase4View('camp.test');
        this.setCamera([23.671, -0.098, 55.922], [19.28, -1.504, 47.048], 51.23);
        const r = this.drawBlockoutFrame(true);
        return { ...r, view };
      }
      if (view === 'bridge.fit') {
        this.setUnitTestView('bridge.test');
        this.setCamera(BRIDGE_FIT_CAMERA.p, BRIDGE_FIT_CAMERA.lookAt, BRIDGE_FIT_CAMERA.vfovDeg);
        const r = this.drawBlockoutFrame(true);
        return { ...r, view };
      }
      if (view === 'keyroom.fit') {
        this.setUnitTestView('keyroom.test');
        this.setCamera(KEYROOM_FIT_CAMERA.p, KEYROOM_FIT_CAMERA.lookAt, KEYROOM_FIT_CAMERA.vfovDeg);
        const r = this.drawBlockoutFrame(true);
        return { ...r, view };
      }
      if (view === 'scorpion.fit') {
        this.setPhase3View('scorpion.test');
        const fit = scorpionFitCamera();
        this.setCamera(fit.pos, fit.lookAt, fit.vfovDeg);
        const r = this.drawBlockoutFrame(true);
        return { ...r, view };
      }
      if (view === 'msg-bright' || view === 'msg-dark') {
        this.setReadingTestView(view);
        const r = this.drawBlockoutFrame(true);
        return { ...r, view };
      }
      if (view === 'mechanisms.keyroom') {
        this.setPhase3View('gallery.look');
        // Frame Key Room central pedestal + tomb_key.glb, left-wall keyroom_gears.glb recess, and closed exit gilded_tomb_door.glb
        this.blockout?.keyroomUnit?.setKeyTaken(false);
        this.blockout?.keyroomUnit?.setDoorsShut(false, true);
        this.blockout?.keyroomUnit?.setTorchesLit(true);
        this.blockout?.keyroomUnit?.setCeilingHeight(-0.2);
        this.blockout?.keyroomUnit?.update(1.2);
        this.blockout?.syncHeroMechanisms();
        // Keep sightline crystal-clear for mechanism inspection still
        const dustSheets = this.blockout?.keyroomUnit?.group.getObjectByName('keyroom_dust_sheets');
        if (dustSheets) dustSheets.visible = false;
        const torchLight = this.ensureCarriedTorchLight();
        torchLight.position.set(-0.25, -1.45, -67.55);
        torchLight.intensity = 5.5;
        torchLight.distance = 14.0;
        torchLight.visible = true;
        this.sampler.exposure = 1.32;
        this.setCamera([1.15, -1.72, -66.75], [-1.10, -2.22, -68.95], 52.0);
        const r = this.drawBlockoutFrame(true);
        return { ...r, view };
      }
      if (view === 'pillars.s04' || view === 'treasury.s05') {
        // Still views of the two approved pictures through the layout's own cameras (P04, P05). The oil troughs
        // run lit and the mirror beam stands on the seal, as SR1 04 shows; no light value is changed here.
        const spec = PILLARS_TREASURY_STILL_CAMERAS[view];
        this.setPhase3View('gallery.look');
        const m = this.walkSim!.state.mechanisms;
        this.walkSim!.state.areaId = spec.areaId;
        m.pillarsOilLit = true;
        m.pillarsOilFireProgress = 1;
        m.mirrorsAligned = [true, true, true, true];
        m.sunBeamHitsSeal = true;
        m.treasuryChestOpened = true;
        this.syncBlockoutVisuals();
        this.setCamera([...spec.p], [...spec.lookAt], spec.vfovDeg);
        const r = this.drawBlockoutFrame(true);
        return { ...r, view };
      }
      if (view === 'burial.mummy.close') {
        // In-work check view of the wrapped body and the left offering mound (not a judged view): lid slid open (+x);
        // the camera stands high on the -x side toward the door and looks down into the open half of the sarcophagus.
        this.setPhase3View('gallery.look');
        if (this.walkSim) {
          this.walkSim.state.mechanisms.sarcophagusLidOpenProgress = 1;
          this.walkSim.state.mechanisms.maskLifted = false;
        }
        this.blockout?.burialUnit?.setLidSlide(1);
        this.setCamera([-1.3, -0.8, -107.7], [-1.1, -2.8, -110.3], 46.0);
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
      if (view === 'gallery.king3.close') {
        this.blockout?.galleryUnit?.setTier(this.tier);
        this.setPhase3View('gallery.look');
        this.setCamera([0.65, -1.75, -81.40], [-3.85, -1.00, -82.40], 50.0);
        const r = this.drawBlockoutFrame(true);
        return { ...r, view };
      }
      if (view === 'gallery.king4.close') {
        this.blockout?.galleryUnit?.setTier(this.tier);
        this.setPhase3View('gallery.look');
        this.setCamera([0.65, -1.75, -84.90], [-3.85, -1.00, -85.90], 50.0);
        const r = this.drawBlockoutFrame(true);
        return { ...r, view };
      }
      if (view === 'burial.mask.close') {
        // In-work check view of the hero mask (not a judged view): lid slid open (+x); the camera sits low over the open -x half, so every
        // sight line to the mask passes between the box's -x wall and the lid's edge at x = 0.
        this.setPhase3View('gallery.look');
        if (this.walkSim) {
          this.walkSim.state.mechanisms.sarcophagusLidOpenProgress = 1;
          this.walkSim.state.mechanisms.maskLifted = false;
        }
        this.blockout?.burialUnit?.setLidSlide(1);
        this.setCamera([-0.34, -2.02, -110.93], [0.0, -2.47, -111.188], 50.0);
        const r = this.drawBlockoutFrame(true);
        return { ...r, view };
      }
      if (view === 'gallery.king5.close') {
        this.blockout?.galleryUnit?.setTier(this.tier);
        this.setPhase3View('gallery.look');
        this.setCamera([-0.65, -1.75, -84.90], [3.85, -1.00, -85.90], 50.0);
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
      if (view === 'gallery.king7.close') {
        this.blockout?.galleryUnit?.setTier(this.tier);
        this.setPhase3View('gallery.look');
        this.setCamera([-0.90, -1.75, -74.50], [3.65, -0.95, -75.40], 50.0);
        const r = this.drawBlockoutFrame(true);
        return { ...r, view };
      }
      if (view === 'gallery.king7.front') {
        this.blockout?.galleryUnit?.setTier(this.tier);
        this.setPhase3View('gallery.look');
        const cam = galleryKingFrontCamera('king7', this.blockout?.root ?? this.scene);
        this.setCamera(cam.eye, cam.target, cam.fov);
        const r = this.drawBlockoutFrame(true);
        return { ...r, view };
      }
      if (view === 'gallery.king8.close') {
        this.blockout?.galleryUnit?.setTier(this.tier);
        this.setPhase3View('gallery.look');
        this.setCamera([-0.90, -1.75, -81.50], [3.65, -0.95, -82.40], 50.0);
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
      if (isVfxStillView(view)) {
        // The room's own layout camera with its fires lit, to look at fire, dust and webs; no light value changes
        const spec = VFX_STILL_VIEWS[view];
        this.setPhase3View('gallery.look');
        const m = this.walkSim!.state.mechanisms;
        this.walkSim!.state.areaId = spec.areaId;
        m.rampBrazierLit = true;
        m.rampWallTorchesLit = [true, true, true];
        m.pillarsOilLit = true;
        m.pillarsOilFireProgress = 1;
        m.mirrorsAligned = [true, true, true, true];
        m.sunBeamHitsSeal = true;
        m.bridgeOilBasinLit = true;
        m.bridgeFarBowlsLit = true;
        m.keyRoomWallTorchesLit = [true, true];
        // The hall's far door stands shut in its own picture (P04) and open for the rooms beyond it
        if (view !== 'vfx.pillars') m.pillarsFarDoorOpenProgress = 1;
        this.syncBlockoutVisuals();
        this.setCamera([...spec.p], [...spec.lookAt], spec.vfovDeg);
        const r = this.drawBlockoutFrame(true);
        return { ...r, view };
      }
      if (view === RAMP_S03_VIEW) {
        this.setRampS03View();
        const r = this.drawBlockoutFrame(true);
        return { ...r, view };
      }
      if (view === 'escape.s12') {
        if (this.walkSim) this.seedEscapeRealWalkMechanisms(this.walkSim.state.mechanisms);
        this.syncBlockoutVisuals();
        this.blockout?.galleryUnit?.setTier(this.tier);
        this.blockout?.escapeUnit?.setActive(true);
        setKingEscapeMode(true);
        this.blockout?.escapeUnit?.setEscapeProgress(0.55);
        this.blockout?.escapeUnit?.setEyePosition([0.023, -1.479, -105.392]);
        this.blockout?.escapeUnit?.update(2.4);
        this.setCamera([0.023, -1.479, -105.392], [-0.052, -1.542, -95.393], 57.59);
        const r = this.drawBlockoutFrame(true);
        return { ...r, view };
      }
      if (view === 'escape.s13a') {
        if (this.walkSim) this.seedEscapeRealWalkMechanisms(this.walkSim.state.mechanisms);
        this.syncBlockoutVisuals();
        this.blockout?.escapeUnit?.setActive(true);
        this.blockout?.escapeUnit?.setEscapeProgress(0.92);
        this.blockout?.escapeUnit?.setEyePosition([0.052, 0.45, 16.984]);
        this.blockout?.escapeUnit?.update(4.2);
        this.setCamera([0.052, 0.45, 16.984], [-0.108, 0.571, 6.986], 32.45);
        const r = this.drawBlockoutFrame(true);
        return { ...r, view };
      }
      if (view === 'escape.s13b') {
        if (this.walkSim) this.seedEscapeRealWalkMechanisms(this.walkSim.state.mechanisms);
        this.syncBlockoutVisuals();
        this.blockout?.escapeUnit?.setActive(true);
        this.blockout?.escapeUnit?.setEscapeProgress(1.0);
        this.blockout?.escapeUnit?.setEyePosition([1.147, 0.45, 23.638]);
        this.blockout?.escapeUnit?.update(5.0);
        this.setCamera([1.147, 0.45, 23.638], [7.055, 0.545, 31.706], 23.21);
        const r = this.drawBlockoutFrame(true);
        return { ...r, view };
      }
      if (view === 'props.brush') {
        if (this.blockout) {
          const { handsPair, torchAsset, toolMeshes } = this.blockout;
          this.setCamera([23.88, 0.12, 53.68], [23.78, -0.45, 52.52], 46.0);
          handsPair.left.setGrip('torch');
          handsPair.right.setGrip('brush');
          const torchRoot = torchAsset.root;
          handsPair.left.toolMount.add(torchRoot);
          torchRoot.visible = true;
          torchRoot.position.set(0, -0.02, 0);
          torchRoot.rotation.set(-0.20, 0.0, 0.08);
          torchAsset.update(0, true);
          const brushRoot = toolMeshes.get('brush');
          if (brushRoot) {
            handsPair.right.toolMount.add(brushRoot);
            brushRoot.visible = true;
            brushRoot.position.set(0, 0.0, 0);
            brushRoot.rotation.set(-0.22, -0.28, -0.08);
          }
          handsPair.root.visible = true;
          this.mountedToolsInHands = true;
          this.applyHandsMotionPose(0);
        }
        const r = this.drawBlockoutFrame(true);
        return { ...r, view };
      }
      if (view === 'exterior.camp') {
        this.activePhase3View = null;
        this.readingTestView = null;
        this.readingTestMessages = [];
        this.readingTestCamera = null;
        this.carriedTorchActive = false;
        if (this.carriedTorchLight) this.carriedTorchLight.visible = false;
        this.unmountToolsFromHands();
        this.setBlockoutReadingTestLighting('default');
        applyExteriorAtmosphere(this.scene);
        this.sampler.exposure = 1.0;
        // Exact P01 Dig Camp camera from world/layout.json (vfov 50 deg -> hfov ~78.3 deg at 16:9)
        this.setCamera([24.5, 0.15, 56.118], [18.864, -1.329, 47.99], 78.3);
        const r = this.drawBlockoutFrame(true);
        return { ...r, view };
      }
      if (view === 'exterior.front') {
        this.activePhase3View = null;
        this.readingTestView = null;
        this.readingTestMessages = [];
        this.readingTestCamera = null;
        this.carriedTorchActive = false;
        if (this.carriedTorchLight) this.carriedTorchLight.visible = false;
        this.unmountToolsFromHands();
        this.setBlockoutReadingTestLighting('default');
        applyExteriorAtmosphere(this.scene);
        this.sampler.exposure = 1.0;
        // Exact P02 Tomb Front camera from world/layout.json (vfov 32.71 deg -> hfov ~54.9 deg at 16:9)
        this.setCamera([0.043, 0.45, 16.882], [-0.136, 0.585, 6.885], 54.9);
        const r = this.drawBlockoutFrame(true);
        return { ...r, view };
      }
      if (isPhase3View(view)) {
        this.blockout?.galleryUnit?.setTier(this.tier);
        this.setPhase3View(view);
        const r = this.drawBlockoutFrame(true);
        return { ...r, view };
      }
      if (isPhase4View(view)) {
        this.setPhase4View(view);
        const r = this.drawBlockoutFrame(true);
        return { ...r, view };
      }
      if (view in CORRIDORS_VIEWS) {
        this.setCorridorsView(view as CorridorsViewName);
        const r = this.drawBlockoutFrame(true);
        return { ...r, view };
      }
      if (isUnitTestView(view)) {
        this.setUnitTestView(view);
        const r = this.drawBlockoutFrame(true);
        return { ...r, view };
      }
      if (view === BURIAL_TEST_VIEW || view === BURIAL_WALKER_VIEW) {
        this.setBurialTestView(view === BURIAL_WALKER_VIEW);
        const r = this.drawBlockoutFrame(true);
        return { ...r, view };
      }
      throw new Error(
        `no blockout view named "${view}"; supported views are: msg-bright, msg-dark, ${RAMP_S03_VIEW}, ${[...PHASE3_VIEWS, ...UNIT_TEST_VIEWS].join(', ')}, ${PHASE4_VIEWS.join(', ')}, ${Object.keys(CORRIDORS_VIEWS).join(', ')}, ${BURIAL_TEST_VIEW}, ${BURIAL_WALKER_VIEW}`,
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
      const wasAtEnd = this.walkSim ? atWalkEnd(this.walkSim.state) : false;
      this.stepBlockoutAutopilot(ticks);
      Engine.holdRestartKey(this, wasAtEnd, Math.max(0, Math.floor(ticks)));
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
  /** Normal mouse-and-keyboard view only. Captures, autopilot and XR keep their own rig. */
  private ordinaryDesktop(): boolean {
    return this.mode === 'live' && this.sceneKind === 'blockout' && !this.inSession && !this.customCamera
      && !this.readingTestView && !this.readingTestCamera && !this.activePhase3View && !this.performerClip && !this.mountedToolsInHands;
  }
  private desktopBar() {
    const b = this.blockout, bar = b?.toolMeshes.get('prybar');
    return this.ordinaryDesktop() && b && bar && bar.parent === b.toolsGroup && !b.handsPair.root.visible
      && this.walkSim?.state.tools.inventory.prybar.location === 'main_hand' ? bar : null;
  }
  private desktopJewel() {
    const b = this.blockout, jewel = b?.jewelMesh;
    return this.ordinaryDesktop() && b && jewel && jewel.parent === b.toolsGroup && !b.handsPair.root.visible
      && Boolean(this.walkSim?.state.mechanisms.treasuryJewelTaken) ? jewel : null;
  }
  private desktopMask() {
    const b = this.blockout, mask = b?.toolMeshes.get('mask');
    return this.ordinaryDesktop() && b && mask && mask.parent === b.toolsGroup && !b.handsPair.root.visible
      && this.walkSim?.state.tools.inventory.mask.location === 'main_hand' ? mask : null;
  }
  private desktopTool(id: 'torch' | 'disc' | 'key'): { obj: THREE.Object3D; hand: 'left' | 'right' } | null {
    const b = this.blockout, obj = b?.toolMeshes.get(id);
    if (!this.ordinaryDesktop() || !b || !obj || obj.parent !== b.toolsGroup || b.handsPair.root.visible) return null;
    const loc = this.walkSim?.state.tools.inventory[id].location;
    if (loc === 'other_hand') return { obj, hand: 'left' };
    if (loc === 'main_hand') return { obj, hand: 'right' };
    return null;
  }
  drawDesktopLive(read = false): FrameResult {
    const bar = this.desktopBar();
    const mask = this.desktopMask();
    const jewel = this.desktopJewel();
    const torch = this.desktopTool('torch');
    const disc = this.desktopTool('disc');
    const key = this.desktopTool('key');
    if (jewel) {
      const blockout = this.blockout;
      ensureHeroToolUpgradedInBrowser('jewel', jewel, () => this.blockout !== blockout);
    }
    if (!bar && !mask && !jewel && !torch && !disc && !key) return this.drawLive(read);
    this.placeBlockoutCamera();
    if (!torch && !disc && !key) {
      if (bar) {
        return withDesktopPrybar(
          this.camera,
          this.blockout!.handsPair,
          bar,
          () => this.drawLive(read),
          this.desktopEncounter.age(this.walkSim!.state),
          jewel,
        );
      }
      if (mask) {
        return withDesktopMask(this.camera, this.blockout!.handsPair, mask, () => this.drawLive(read));
      }
      return withDesktopJewel(this.camera, this.blockout!.handsPair, jewel!, () => this.drawLive(read));
    }
    let left: DesktopHeldMount | null = null;
    let right: DesktopHeldMount | null = null;
    const assign = (hand: 'left' | 'right', mount: DesktopHeldMount) => {
      if (hand === 'left') left = mount;
      else right = mount;
    };
    if (torch) assign(torch.hand, { obj: torch.obj, grip: 'torch', offset: [0, -0.08, 0], rotation: [-0.20, 0.0, 0.08] });
    if (disc) assign(disc.hand, { obj: disc.obj, grip: 'disc' });
    if (key) assign(key.hand, { obj: key.obj, grip: 'key' });
    if (bar && !right) right = { obj: bar, grip: 'prybar', offset: [0, -0.06, 0], rotation: [-0.24, -0.35, -0.10], swingAge: this.desktopEncounter.age(this.walkSim!.state) };
    if (mask && !right) right = { obj: mask, grip: 'mask' };
    if (jewel) {
      if (!left) left = { obj: jewel, grip: 'key' };
      else if (!right) right = { obj: jewel, grip: 'key' };
    }
    return withDesktopHeldTools(this.camera, this.blockout!.handsPair, { left, right }, () => this.drawLive(read));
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
    if (name && isPhase4View(name)) {
      this.setPhase4View(name);
      return { built: true, message: `Phase 4 view "${name}" active` };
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

  standinsInView(): { totalVisibleMeshes: number; parts: Array<{ unit: string; part: string; meshes: number }> } {
    if (this.sceneKind !== 'blockout' || !this.blockout) {
      return { totalVisibleMeshes: 0, parts: [] };
    }
    return this.blockout.standinsInView(this.camera);
  }

  meshInventory() {
    if (this.sceneKind !== 'blockout' || !this.blockout) {
      return [];
    }
    return this.blockout.meshInventory();
  }

  /**
   * Renders a 1-sample ungraded ID buffer of the current blockout camera view and returns
   * exact occlusion-accurate pixel counts per flagged `(unit, part)` stand-in.
   */
  standinsPixelBreakdown(): {
    width: number;
    height: number;
    totalPixels: number;
    flaggedPixels: number;
    parts: Array<{ unit: string; part: string; pixels: number; sharePct: number }>;
  } {
    const w = this.format.width;
    const h = this.format.height;
    const totalPixels = w * h;
    if (this.sceneKind !== 'blockout' || !this.blockout) {
      return { width: w, height: h, totalPixels, flaggedPixels: 0, parts: [] };
    }
    const { entries, restore } = this.blockout.applyStandInIdMaterials({ scene: this.scene });
    const prevBg = this.scene.background;
    const prevFog = this.scene.fog;
    const prevSkipEnvCapture = this.scene.userData.skipEnvCapture;
    const blackBg = new THREE.Color(0x000000);
    let pixels: Uint8Array;
    try {
      this.scene.userData.skipEnvCapture = true;
      this.scene.background = blackBg;
      this.scene.fog = null;
      const cam = this.camera;
      this.placeBlockoutCamera();
      const singleJitter = [{ index: 0, count: 1, pixel: [0, 0] as [number, number], lens: [0, 0] as [number, number], shutter: 0 }];
      pixels = this.sampler.draw(
        singleJitter,
        (_j, target) => {
          this.placeBlockoutCamera();
          cam.clearViewOffset();
          this.renderer.setRenderTarget(target);
          this.renderer.render(this.scene, cam);
        },
        false,
        true,
      );
    } finally {
      this.scene.userData.skipEnvCapture = prevSkipEnvCapture;
      this.scene.background = prevBg;
      this.scene.fog = prevFog;
      restore();
    }

    const counts = new Uint32Array(entries.length + 1);
    let flaggedPixels = 0;
    for (let i = 0; i < totalPixels; i++) {
      const off = i * 4;
      const r4 = Math.round(pixels[off] / 17);
      const g4 = Math.round(pixels[off + 1] / 17);
      const b4 = Math.round(pixels[off + 2] / 17);
      const id = (r4 << 8) | (g4 << 4) | b4;
      if (id > 0 && id <= entries.length) {
        counts[id] += 1;
        flaggedPixels += 1;
      }
    }

    const parts: Array<{ unit: string; part: string; pixels: number; sharePct: number }> = [];
    for (const entry of entries) {
      const px = counts[entry.id];
      if (px > 0) {
        parts.push({
          unit: entry.unit,
          part: entry.part,
          pixels: px,
          sharePct: (px / Math.max(1, totalPixels)) * 100,
        });
      }
    }
    parts.sort((a, b) => b.pixels - a.pixels || a.unit.localeCompare(b.unit) || a.part.localeCompare(b.part));
    return { width: w, height: h, totalPixels, flaggedPixels, parts };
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
