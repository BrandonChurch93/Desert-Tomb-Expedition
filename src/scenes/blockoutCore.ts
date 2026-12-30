// Phase 4 integrated scene of the entire Desert Tomb Expedition route (Areas 1..9, including 4a treasury).
// Every dimension and coordinate matches world/layout.json via src/scenes/colliders.ts.
// All 12 units (10 world units + scorpion + hands) are wired as staging in code (stand-ins) until built assets replace them:
//   - Area 1 (camp):     src/world/camp/
//   - Area 2 (front):    src/world/front/
//   - Area 3 (ramp):     src/world/ramp/
//   - Area 4 (pillars):  src/world/pillars/
//   - Area 4a (treasury):src/world/treasury/
//   - Area 5 (bridge):   src/world/bridge/
//   - Area 6 (keyroom):  src/world/keyroom/
//   - Area 7 (gallery):  src/world/gallery/
//   - Area 8 (burial):   src/world/burial/
//   - Area 9 (escape):   src/world/escape/
//   - Giant scorpion:    src/creatures/scorpion.ts
//   - Explorer hands:    src/hands/
// Deterministic: seeded PRNG only, no wall clock, no Math.random.

import * as THREE from 'three';
import { capTreePlayableTextures } from '../utils/playableTextureCap';
import {
  flushPendingResumableTasks,
  runSerializedLiveBuild,
  waitResumableTasksIdle,
  yieldAnimationFrame,
} from '../core/deferUpload';
import { runStagedRampCorridors } from './stageRampCorridors';
import { restPrybarOnFloor } from '../hands/restingPrybar';
import { NEAR_LIGHT_KNEE_CEILING, TOOLS_BESIDE_FLAME_SHARE, applyNearLightKnee } from '../hands/nearLightKnee';
import { setKingEscapeMode } from '../world/gallery/kings/surface';
import { ensureMessageFontLoaded, isMessageFontLoadedInBrowser } from '../hands/font';
import {
  RESTART_WORDS_CONTROLLER,
  RESTART_WORDS_CONTROLLER_HANDS_FULL,
  RESTART_WORDS_DESKTOP,
  RESTART_WORDS_HAND,
  RESTART_WORDS_HAND_HANDS_FULL,
} from '../walk/live-restart';
import {
  CAMP_LAMP_CONTROLLER_WORDS,
  CAMP_LAMP_TOUCH_WORDS,
} from '../world/camp/campLampTouchWords';
import {
  collectMeshInventory,
  syncStandInFlags,
  type MeshInventoryRow,
} from '../parts/register';
import {
  LAYOUT_AREAS,
  buildLayoutColliders,
  floorHeightAt,
  type BoxCollider,
  type LayoutArea,
  KEY_ROOM_SLABS,
  keyRoomExitDoorDropProgress,
  keyRoomSlabCentreY,
  keyRoomSlabDropProgress,
  syncBridgeBladeColliders,
  syncScorpionCollider,
  syncEscapeFallenColumnColliders,
} from './colliders';
import { SCORPION_FIGHT_POS, type EscapeRoomId, type MechanismState } from './mechanisms';
import { bridgeSmallScorpionsScattered, pillarsSmallScorpionsScattered } from '../world/smallLife/scatter';
import type { FullWalkState } from '../walk/simulation';
import {
  ALL_TOOL_IDS,
  CRATE_TOOL_ROTATIONS,
  INITIAL_TOOL_POSITIONS,
  IRON_TORCH_HOLDERS,
  HandsMaterialLibrary,
  buildBronzeKey,
  buildExplorerBrush,
  buildExplorerHandsPair,
  buildGoldMask,
  buildPitchTorch,
  buildPryBar,
  buildSunDisc,
  buildTorchHolderMesh,
  MESSAGE_VISUAL_STYLE,
  createFloatingWordSprite,
  fitFloatingWordSpriteToCamera,
  restoreFloatingWordSpriteScale,
  LIVE_MESSAGE_CANVAS_SCALE,
  ensureHeroToolUpgradedInBrowser,
  isHeroToolDrawn,
  mountWaistGearInBrowser,
  syncWaistGearTransform,
  upgradeBlockoutToolsInBrowser,
  upgradeTorchHoldersInBrowser,
  type ExplorerHandsPair,
  type HeroToolId,
  type LoadedHeroTool,
  type ToolId,
  type ToolSystemState,
  type TorchAsset,
  type TorchHolderAsset,
  type TorchHolderUpgradeHandle,
  type TorchHolderVariant,
  type WorldMessagePlacement,
} from '../hands';
import { buildCampUnit, type CampUnitResult } from '../world/camp';
import { buildFrontUnit, type FrontUnitResult } from '../world/front';
import type { RampUnitResult } from '../world/ramp';
import type { LoadedCorridors } from '../world/corridors/corridorsLoader';
import { PILLARS_FAR_DOOR, pillarsBeamLegs, pillarsMirrorAlignedYaw } from '../world/pillars/spec';
import { loadDoorHoldDustMade, type DoorHoldDustMade } from '../world/pillars/doorHoldDust';
import { bridgeFiresLitFlags } from '../world/bridge/spec';
import type { PillarsUnitResult } from '../world/pillars';
import type { TreasuryUnitResult } from '../world/treasury';
import type { MechanismLoadResult } from '../world/mechanisms/mechanismLoader';
import type { BridgeUnitResult } from '../world/bridge';
import { KEYROOM_SPIKED_CEILING } from '../world/keyroom/spec';
import type { KeyroomUnitResult } from '../world/keyroom';
import type { GalleryBuildResult } from '../world/gallery';
import { BURIAL_SARCOPHAGUS } from '../world/burial/spec';
import type { BurialUnitResult } from '../world/burial';
import type { EscapeUnitResult } from '../world/escape';
import {
  dressWorldWithPropsInBrowser,
  WORLD_PROP_PLACEMENTS,
  type DressedWorldProps,
} from '../world/props/dressWorld';
import {
  mountExteriorHorizonInBrowser,
  type LoadedExteriorHorizonAsset,
} from '../world/exterior/horizonLoader';
import type { ScorpionRig } from '../creatures/scorpion';
import {
  DEFAULT_LAZY_AREA_LOADERS,
  importAreaModuleWithRetry,
  type AreaModuleRetryOptions,
  type EagerAreaModules,
  type LazyAreaModuleKey,
  type LazyAreaModuleLoaders,
} from './areaModuleLoader';
import {
  forgetRefusedMadeFiles,
  installMadeFileAskAgain,
  loadSection,
  loadWithoutEnd,
  noMadeFileRefused,
  sectionLoadRetry,
  setSectionLoadRetry,
  uninstallMadeFileAskAgain,
  whenNoMadeFileRefused,
  type SectionLoadRetry,
} from '../core/sectionLoadRetry';
import {
  applyRoomVisibility,
  CULL_ROOM_AREA_ID,
  CULL_ROOM_IDS,
  HEADSET_FAR_ROOM_BLOCKER_HEX,
  HEADSET_FAR_ROOM_BLOCKER_Z,
  setSubtreeDrawn,
  type CullCameraLike,
  type CullGates,
  type CullRoomId,
  type RoomVisibility,
} from '../scene/roomCulling';

export type WorldUnitId =
  | 'camp'
  | 'front'
  | 'ramp'
  | 'pillars'
  | 'treasury'
  | 'bridge'
  | 'keyroom'
  | 'gallery'
  | 'burial'
  | 'escape';

export type AllUnitId = WorldUnitId | 'scorpion' | 'hands';

export const ALL_UNIT_IDS: readonly AllUnitId[] = [
  'camp',
  'front',
  'ramp',
  'pillars',
  'treasury',
  'bridge',
  'keyroom',
  'gallery',
  'burial',
  'escape',
  'scorpion',
  'hands',
] as const;

export interface UnitStandInSummary {
  unit: AllUnitId;
  totalMeshes: number;
  builtMeshes: number;
  standInMeshes: number;
}

export interface Phase4SceneSummary {
  seed: number;
  units: Record<AllUnitId, UnitStandInSummary>;
  totalMeshes: number;
  totalStandInMeshes: number;
  allUnitsZeroStandIns: boolean;
}

export interface AreaBlockout {
  areaId: string;
  unit: string;
  name: string;
  group: THREE.Group;
  meshes: THREE.Mesh[];
  lights: THREE.Light[];
  bounds: LayoutArea['bounds'];
}

export interface MechanismVisualRefs {
  tombDoorSlab: THREE.Mesh | null;
  tombDoorBaseY: number;
  pillarsFarDoorLeft: THREE.Object3D | null;
  pillarsFarDoorRight: THREE.Object3D | null;
  pillarsFarDoorBaseX: [number, number];
  mirrors: THREE.Object3D[];
  bridgePlatform: THREE.Object3D | null;
  bridgeBasePos: THREE.Vector3;
  blades: THREE.Object3D[];
  bladeBaseY: number[];
  keyRoomEntrySlab: THREE.Object3D | null;
  keyRoomFarSlab: THREE.Object3D | null;
  keyRoomCeilingSlab: THREE.Object3D | null;
  keyRoomSpikes: THREE.Object3D | null;
  keyRoomKey: THREE.Object3D | null;
  keyRoomBaseY: { entry: number; far: number; ceiling: number; spikes: number };
  scorpionMesh: THREE.Object3D | null;
  sarcophagusLid: THREE.Object3D | null;
  sarcophagusLidBaseX: number;
  burialMaskMesh: THREE.Object3D | null;
  escapeOnlyMeshes: THREE.Mesh[];
  risingSandPlanes: Map<Exclude<EscapeRoomId, 'outside'>, THREE.Mesh>;
}

/** Pure-code planned parts currently `state: "built"` (empty while all 101 parts are staging in code / stand-ins). */
export const PURE_CODE_BUILT_PART_IDS: ReadonlySet<string> = new Set();

/**
 * Stamps `standin` and `isStandIn` on an object tree strictly from `parts/PARTS.json`
 * via `syncStandInFlags`, without erasing existing metadata.
 */
function markBuiltTree(
  root: THREE.Object3D,
  extraUserData: Record<string, unknown> = {},
): THREE.Mesh[] {
  const meshes: THREE.Mesh[] = [];
  root.traverse((obj) => {
    obj.userData = {
      ...extraUserData,
      ...obj.userData,
    };
    if (obj instanceof THREE.Mesh) {
      meshes.push(obj);
    }
  });
  syncStandInFlags(root);
  return meshes;
}

function collectLights(root: THREE.Object3D): THREE.Light[] {
  const lights: THREE.Light[] = [];
  root.traverse((obj) => {
    if (obj instanceof THREE.Light) {
      lights.push(obj);
    }
  });
  return lights;
}

export interface DeferredLoadGroupStatus {
  id: string;
  triggerZ: number | null;
  triggered: boolean;
  triggeredAtZ: number | null;
  triggeredAtMs: number | null;
  ready: boolean;
  readyAtMs: number | null;
  failed?: boolean;
  /** Tries of this section's download that have failed so far; it is tried again without end (Ruling 538ml). */
  failedTries?: number;
}

export interface DoorHoldSpec {
  readonly id: string;
  readonly label: string;
  readonly gateZ: number;
  readonly requiredGroups: readonly string[];
}

export interface DoorHoldStat {
  id: string;
  label: string;
  gateZ: number;
  requiredGroups: readonly string[];
  holdMs: number;
  holdTicks: number;
}

/**
 * Five in-world architectural thresholds that act purely as a safety net when a deferred room
 * has not finished streaming yet. On a 25 Mbps link every group finishes ahead of arrival and
 * each door costs 0 ms.
 */
export const DOOR_HOLD_SPECS: readonly DoorHoldSpec[] = [
  { id: 'door1_tomb_entrance', label: 'Tomb Entrance', gateZ: 12.0, requiredGroups: ['ramp_corridors'] },
  { id: 'door2_pillars_arch', label: 'Pillars Hall Entry', gateZ: -18.0, requiredGroups: ['pillars_treasury'] },
  { id: 'door3_bridge_keyroom', label: 'Bridge & Key Room', gateZ: -56.0, requiredGroups: ['bridge_keyroom'] },
  {
    id: 'door4_gallery_south',
    label: 'Gallery South Door',
    gateZ: -69.6,
    // Ruling 538pb item 1 (538py): the scorpion is seen from this door, so the door waits for it too. It stays
    // on door 5 as well, and it stays a deferred group.
    requiredGroups: ['gallery_hall', 'gallery_kings_near', 'gallery_kings_far', 'gallery_scorpion'],
  },
  {
    id: 'door5_burial_seal',
    label: 'Burial Chamber Seal',
    gateZ: -103.5,
    requiredGroups: ['gallery_scorpion', 'burial'],
  },
] as const;

/** World Z where the active Hall of Pillars far-door leaf collider holds the player while bridge_keyroom loads (Ruling 538eu). */
const PILLARS_FAR_DOOR_HOLD_Z = -52.8;
/** A start time far behind any walk: the ramp's small scorpions are shown already hidden (see the ramp sync). */
const RAMP_CREATURES_LONG_GONE_S = -1e6;
/** A time of firing far in the past: the ramp's darts drawn at rest in the far wall. */
const RAMP_DARTS_LONG_STRUCK_AT_S = -1e6;
/**
 * How far back from the far door the hold cue shows while the door waits (Ruling 538ml item 3). The last mirror
 * stands at z = -51.5 and answers from 3.5 m, so a player who lines it up from z = -48.0 has a beam on the seal
 * and a shut door; the cue has to show from there, not only from the last 1.8 m.
 */
export const PILLARS_FAR_DOOR_CUE_NEAR_Z = -48.0;
const PILLARS_FAR_DOOR_HOLD_SPEC: DoorHoldSpec = {
  id: 'door3_bridge_keyroom',
  label: 'Bridge & Key Room',
  gateZ: PILLARS_FAR_DOOR_HOLD_Z,
  requiredGroups: ['bridge_keyroom'],
};

interface PillarsFarDoorWaitingApi {
  isFarDoorWaitingForNextSection?: () => boolean;
  setFarDoorWaitingForNextSection?: (waiting: boolean) => void;
}

export class BlockoutSceneCore {
  readonly seed: number;
  readonly root = new THREE.Group();
  readonly areas = new Map<string, AreaBlockout>();
  readonly colliders: BoxCollider[];
  readonly colliderHelpersGroup = new THREE.Group();
  readonly holdersGroup = new THREE.Group();
  readonly toolsGroup = new THREE.Group();
  readonly handsGroup = new THREE.Group();
  readonly waistGearGroup = new THREE.Group();
  readonly messagesGroup = new THREE.Group();
  readonly refs: MechanismVisualRefs;
  readonly toolMeshes = new Map<ToolId, THREE.Object3D>();
  readonly jewelMesh!: THREE.Group;
  private readonly heroToolMeshes = new Map<HeroToolId, THREE.Object3D>();
  private treasuryJewelTaken = false;
  readonly stats = { triangles: 0, meshes: 0, textureMb: 0, lights: 0 };

  // All 10 Phase 4 world units + scorpion + hands
  readonly campUnit!: CampUnitResult;
  readonly frontUnit!: FrontUnitResult;
  readonly rampUnit!: RampUnitResult;
  readonly pillarsUnit!: PillarsUnitResult;
  readonly treasuryUnit!: TreasuryUnitResult;
  readonly bridgeUnit!: BridgeUnitResult;
  readonly keyroomUnit!: KeyroomUnitResult;
  readonly galleryUnit!: GalleryBuildResult;
  readonly burialUnit!: BurialUnitResult;
  readonly escapeUnit!: EscapeUnitResult;
  /** The corridors kit between the rooms (browser only): resolves once it is in the scene, or to null. */
  readonly corridorsReady: Promise<LoadedCorridors | null> = Promise.resolve(null);
  private ironHoldersUpgradePromise: Promise<TorchHolderUpgradeHandle | null> | null = null;

  readonly scorpionRig!: ScorpionRig;
  readonly handsPair!: ExplorerHandsPair;
  readonly handsRig!: ExplorerHandsPair;
  readonly torchAsset!: TorchAsset;
  readonly carriedLight!: THREE.PointLight;
  readonly torchHolderAssets: TorchHolderAsset[] = [];
  readonly heroToolsReady!: Promise<LoadedHeroTool[]>;
  readonly mechanismsReady!: Promise<MechanismLoadResult>;
  private mechanismsSync: () => void = () => {};
  readonly worldPropsReady!: Promise<DressedWorldProps | null>;
  readonly exteriorHorizonReady!: Promise<LoadedExteriorHorizonAsset | null>;

  private disposed = false;
  private readonly crateToolAtCrate = new Map<ToolId, boolean>([
    ['torch', true],
    ['prybar', true],
    ['disc', true],
  ]);
  private handsMaterials: HandsMaterialLibrary;
  private disposables: Array<{ dispose(): void }> = [];
  /** Ruling 538gl: single unlit opaque quad behind the 7->6 far doorway (z = -70.2), shown only while headset cut hides keyroom. */
  farDoorwayBlocker!: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private messageSprites = new Map<string, THREE.Sprite>();
  private prewarmedMessageSprites = new Map<string, THREE.Sprite>();
  private lastMessages: readonly WorldMessagePlacement[] = [];
  private hemiLight: THREE.HemisphereLight | null = null;
  private sunLight: THREE.DirectionalLight | null = null;
  private hemiBaseIntensity = 0.65;
  private sunBaseIntensity = 1.15;
  private simTimeS = 0;
  /** True while live play hands the scene its time by the walk tick (setLiveSceneTick); false for the film. */
  private liveSceneTime = false;
  private door4ExitWasHeld = false;
  private door4ExitHoldProgress = 0;
  private door4ExitHoldTimeS = 0;
  private lastTorchLit = false;
  private readonly areaById: Map<string, LayoutArea>;
  private readonly deferredGroups = new Map<string, { status: DeferredLoadGroupStatus; promise: Promise<void> | null }>();
  private readonly doorHoldStats = new Map<string, DoorHoldStat>(
    DOOR_HOLD_SPECS.map((s) => [s.id, { ...s, holdMs: 0, holdTicks: 0 }]),
  );
  private activeDoorHold: { spec: DoorHoldSpec; elapsedMs: number } | null = null;
  private doorHoldCueSprite: THREE.Sprite | null = null;
  private doorHoldCueBaseScale: [number, number] | null = null;
  private doorHoldDustPoints: THREE.Points | null = null;
  private doorHoldDustSeeds: Float32Array | null = null;
  /** The cue's dust as a made card and baked map (part pillars.door-hold-dust); null until its two files have loaded. */
  private doorHoldDustMade: DoorHoldDustMade | null = null;
  private doorHoldDustAsked = false;
  private pillarsFarDoorWaiting = false;
  private prefetchChainStarted = false;
  /**
   * Zero-intensity PointLight placeholders held from boot in deferred live mode so
   * Three.js's NUM_POINT_LIGHTS macro stays constant when Pillars (roof light) and
   * Treasury (sconce light) mount later, avoiding a mid-walk synchronous recompile
   * of already-visible camp/hero PBR materials. Each placeholder is hidden atomically
   * on the exact tick its corresponding room group becomes visible.
   */
  private readonly deferredPointLightPads = new Map<string, THREE.PointLight>();
  // Order 424: Persistent container for scene-global lights (camp_sunset_sun, camp_open_sky,
  // and a 0-intensity SpotLight placeholder whenever Area 3 rampUnit is absent) so Order 397
  // area release/rebuild and deferred ramp load NEVER mutate NUM_DIR_LIGHTS,
  // NUM_DIR_LIGHT_SHADOWS, NUM_HEMI_LIGHTS, or NUM_SPOT_LIGHTS mid-walk.
  private readonly sceneGlobalLightsGroup = new THREE.Group();
  private rampSpotPlaceholder: THREE.SpotLight | null = null;
  // Order 434: Dedicated parent for exterior_desert_horizon (distant mesas) directly on
  // this.root so Order 397 releasing Area 1 (campUnit) at z <= -55 never deletes the mesas
  // before Escape; culled indoors via applyRoomCulling alongside camp/front.
  private readonly exteriorHorizonGroup = new THREE.Group();
  private readonly loadedModules: Partial<EagerAreaModules> = {};
  private readonly inFlightModuleLoads = new Map<LazyAreaModuleKey, Promise<unknown>>();
  private readonly lazyLoaders: LazyAreaModuleLoaders;
  private readonly retryOptions: AreaModuleRetryOptions;
  readonly firstCampReady: Promise<void>;

  /** The wait between tries of a failed section download; a test puts its own here so no real time runs. */
  sectionRetrySleep: (ms: number) => Promise<void> = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  /**
   * Reads the made Key Room wall torches (models and maps) and puts them in the room. `null` where there is no
   * page (unit tests); a test may set its own before the room is built.
   */
  keyroomWallTorchRead:
    | ((
        group: THREE.Group,
        lights: readonly THREE.PointLight[],
      ) => Promise<{ sync: (timeS: number) => void; dispose: () => void }>)
    | null =
    typeof window !== 'undefined'
      ? (group, lights) =>
          import('../hands/keyroomWallTorches').then(({ loadKeyroomWallTorches }) =>
            loadKeyroomWallTorches(group, lights),
          )
      : null;

  /**
   * Ruling 538ml item 2, live play only: a failed section download counts as not ready and is tried again with
   * waits that lengthen, without end. Used for the `bridge_keyroom` group here and, through
   * `setSectionLoadRetry`, for its shared model download (`src/world/bridge_keyroom/loader.ts`), so that neither
   * room falls back to its code-built shell.
   */
  private readonly sectionRetryRule: SectionLoadRetry = {
    sleep: (ms) => this.sectionRetrySleep(ms),
    keepGoing: () => !this.disposed,
    onFailed: (section, failedTries, waitMs, err) => {
      const entry = this.deferredGroups.get(section);
      if (entry) {
        entry.status.ready = false;
        entry.status.failed = true;
        entry.status.failedTries = failedTries;
      }
      console.warn(
        `[blockout] section "${section}" download failed (try ${failedTries}); door stays shut, next try in ${waitMs} ms`,
        err,
      );
    },
    onLoaded: (section) => {
      const entry = this.deferredGroups.get(section);
      if (entry) entry.status.failed = false;
    },
    onFileRefused: (url, failedTries, waitMs, _err, waitedOn) => {
      if (!waitedOn) {
        // Ruling 538pg: a read no section waits on. It is asked again, and no section is failed or held for it.
        console.warn(
          `[blockout] made file "${url}" refused (try ${failedTries}); no section waits on it, asked again in ${waitMs} ms`,
        );
        return;
      }
      // Every section that is being loaded counts as failed for now: it is not ready and its door stays shut.
      for (const entry of this.deferredGroups.values()) {
        if (!entry.status.triggered || entry.status.ready) continue;
        entry.status.failed = true;
        entry.status.failedTries = Math.max(entry.status.failedTries ?? 0, failedTries);
      }
      console.warn(
        `[blockout] made file "${url}" refused (try ${failedTries}); nothing is shown in its place, asked again in ${waitMs} ms`,
      );
    },
  };

  /**
   * Ruling 538pa, live play only: while a made file is refused, no section is shown, none counts as ready (so
   * the door before it stays shut) and the first load is not over (so the loading screen stays up). The asking
   * again is done at the download itself (`askMadeFilesAgain`, and `imageFetchRetry.ts` for pictures), so no
   * room hears of the refusal and none draws what it would make in code. In normal play nothing is refused and
   * this adds no wait.
   */
  private holdsForRefusedMadeFile(): boolean {
    return this.deferInterior && !this.disposed && !noMadeFileRefused();
  }

  /** Ruling 538qd item 2 (see `showGalleryOnceWhole`). */
  private galleryHallPrepared = false;
  private farKingsFullFilesOn = false;

  private async untilNoMadeFileRefused(): Promise<void> {
    while (this.holdsForRefusedMadeFile()) await whenNoMadeFileRefused();
  }

  /** `prepareDeferredObject`, and after it the hold above: whoever shows the object once this resolves waits too. */
  private prepareThenHoldForMadeFiles(): ((obj: THREE.Object3D) => Promise<void>) | undefined {
    const prepare = this.prepareDeferredObject;
    if (!prepare || !this.deferInterior) return prepare;
    return async (obj) => {
      await prepare(obj);
      if (this.holdsForRefusedMadeFile()) await this.untilNoMadeFileRefused();
    };
  }

  constructor(
    seed = 1,
    private readonly figureTier: 'rough' | 'preview' | 'film' = 'rough',
    private readonly deferInterior = false,
    private readonly prepareDeferredObject?: (obj: THREE.Object3D) => Promise<void>,
    eagerModules?: Partial<EagerAreaModules>,
    lazyLoaders?: Partial<LazyAreaModuleLoaders>,
    retryOptions?: AreaModuleRetryOptions,
  ) {
    this.seed = seed >>> 0;
    if (this.deferInterior) {
      setSectionLoadRetry(this.sectionRetryRule);
      // Ruling 538pa: in the page, every read of a made file is asked again without end while it is refused.
      if (typeof window !== 'undefined') installMadeFileAskAgain();
    }
    if (eagerModules) {
      Object.assign(this.loadedModules, eagerModules);
    }
    this.lazyLoaders = { ...DEFAULT_LAZY_AREA_LOADERS, ...lazyLoaders };
    this.retryOptions = retryOptions ?? {};
    this.root.name = 'desert-tomb-blockout';
    this.areaById = new Map<string, LayoutArea>(LAYOUT_AREAS.map((a) => [a.id, a]));
    this.colliders = buildLayoutColliders();
    this.handsMaterials = new HandsMaterialLibrary(this.seed, 128);
    this.disposables.push(this.handsMaterials);

    this.refs = {
      tombDoorSlab: null,
      tombDoorBaseY: 1.6,
      pillarsFarDoorLeft: null,
      pillarsFarDoorRight: null,
      pillarsFarDoorBaseX: [
        PILLARS_FAR_DOOR.leafLeftCentre[0],
        PILLARS_FAR_DOOR.leafRightCentre[0],
      ],
      mirrors: [],
      bridgePlatform: null,
      bridgeBasePos: new THREE.Vector3(0, -3.7, -59.75),
      blades: [],
      bladeBaseY: [],
      keyRoomEntrySlab: null,
      keyRoomFarSlab: null,
      keyRoomCeilingSlab: null,
      keyRoomSpikes: null,
      keyRoomKey: null,
      keyRoomBaseY: {
        entry: -0.2,
        far: -0.5,
        ceiling: KEYROOM_SPIKED_CEILING.restUndersideY,
        spikes: KEYROOM_SPIKED_CEILING.restUndersideY,
      },
      scorpionMesh: null,
      sarcophagusLid: null,
      sarcophagusLidBaseX: BURIAL_SARCOPHAGUS.lidRestCentre[0],
      burialMaskMesh: null,
      escapeOnlyMeshes: [],
      risingSandPlanes: new Map(),
    };

    if (this.deferInterior) {
      for (const [id, triggerZ] of [
        ['camp_extras', null],
        ['ramp_corridors', 45.0],
        ['pillars_treasury', 12.0],
        ['bridge_keyroom', -16.0],
        ['gallery_hall', -20.0],
        ['gallery_kings_near', -28.0],
        ['gallery_scorpion', -20.0],
        ['burial', -62.0],
        ['escape', -68.0],
        ['gallery_kings_far', -36.0],
      ] as const) {
        this.deferredGroups.set(id, {
          status: { id, triggerZ, triggered: false, triggeredAtZ: null, triggeredAtMs: null, ready: false, readyAtMs: null },
          promise: null,
        });
      }
      (this as { heroToolsReady: Promise<LoadedHeroTool[]> }).heroToolsReady = Promise.resolve([]);
      (this as { worldPropsReady: Promise<DressedWorldProps | null> }).worldPropsReady = Promise.resolve(null);
      (this as { exteriorHorizonReady: Promise<LoadedExteriorHorizonAsset | null> }).exteriorHorizonReady = Promise.resolve(null);
      (this as { mechanismsReady: Promise<MechanismLoadResult> }).mechanismsReady = Promise.resolve({
        loaded: [],
        failed: [],
        mountedCount: 0,
        sync: () => {},
        dispose: () => {},
      });
    } else if (this.loadedModules.scorpion) {
      this.scorpionRig = new this.loadedModules.scorpion.ScorpionRig(this.seed);
      this.disposables.push(this.scorpionRig);
    }

    this.buildAllAreas();
    this.buildIronHolders();
    this.buildBuiltToolsAndHands();
    this.buildColliderHelpers();
    this.computeStats();

    if (this.deferInterior) {
      // Load camp extras (horizon, hands, tools, camp props) inside the first-load gate
      // so zero camp meshes pop in at spawn; the caller starts the walk-order prefetch chain
      // after the loading screen clears.
      this.startCampExtrasLoad(55.0);
      const campExtrasPromise = this.deferredGroups.get('camp_extras')?.promise ?? Promise.resolve();
      // Ruling 538pa: the first load is not over while a made file is refused; the loading screen stays up.
      this.firstCampReady = Promise.all([
        this.campUnit?.assetsReady ?? Promise.resolve(null),
        this.frontUnit?.assetsReady ?? Promise.resolve(null),
        campExtrasPromise,
      ]).then(() => (this.holdsForRefusedMadeFile() ? this.untilNoMadeFileRefused() : undefined));
    } else {
      this.firstCampReady = Promise.resolve();
    }

    this.colliderHelpersGroup.name = 'blockout-colliders';
    this.colliderHelpersGroup.visible = false;
    this.holdersGroup.name = 'iron-torch-holders';
    this.toolsGroup.name = 'hands-tools';
    this.handsGroup.name = 'explorer-hands';
    this.waistGearGroup.name = 'explorer-waist-gear';
    this.messagesGroup.name = 'world-messages';
    this.messagesGroup.userData = {
      unit: 'hands',
      partId: 'hands.pickup-messages',
      isStandIn: true,
      standin: true,
    };

    this.root.add(this.holdersGroup);
    this.root.add(this.toolsGroup);
    this.root.add(this.handsGroup);
    this.root.add(this.waistGearGroup);
    this.root.add(this.colliderHelpersGroup);
    this.root.add(this.messagesGroup);
    // Order 434: Mount distant mesas on a dedicated exteriorHorizonGroup on this.root so
    // Order 397's releaseAreaUnit('1') does not discard them when leaving Camp/Front.
    this.exteriorHorizonGroup.name = 'exterior_horizon_group_434';
    this.root.add(this.exteriorHorizonGroup);
  }

  private buildAllAreas(): void {
    const areaById = this.areaById;

    // Area 1: Camp
    {
      const area = areaById.get('1')!;
      const camp = buildCampUnit({
        seed: this.seed,
        onOpenCrateReady: () => this.onCampOpenCrateReady(),
      });
      (this as { campUnit: CampUnitResult }).campUnit = camp;
      this.disposables.push(camp);

      const meshes = markBuiltTree(camp.group, { areaId: area.id, unit: area.unit });
      const lights = collectLights(camp.group);
      for (const l of lights) {
        if (l instanceof THREE.HemisphereLight) {
          this.hemiLight = l;
          this.hemiBaseIntensity = l.intensity;
        } else if (l instanceof THREE.DirectionalLight) {
          this.sunLight = l;
          this.sunBaseIntensity = l.intensity;
        }
      }

      this.root.add(camp.group);
      this.areas.set(area.id, {
        areaId: area.id,
        unit: area.unit,
        name: area.name,
        group: camp.group,
        meshes,
        lights,
        bounds: area.bounds,
      });
    }

    // Area 2: Tomb Front & Slot Canyon
    {
      const area = areaById.get('2')!;
      const front = buildFrontUnit({ seed: this.seed });
      (this as { frontUnit: FrontUnitResult }).frontUnit = front;
      this.disposables.push(front);

      const meshes = markBuiltTree(front.group, { areaId: area.id, unit: area.unit });
      const lights = collectLights(front.group);
      this.refs.tombDoorSlab = front.entrySlab;
      this.refs.tombDoorBaseY = front.entrySlab.position.y;

      this.root.add(front.group);
      this.areas.set(area.id, {
        areaId: area.id,
        unit: area.unit,
        name: area.name,
        group: front.group,
        meshes,
        lights,
        bounds: area.bounds,
      });
    }

    if (this.deferInterior) {
      // Live mode: register empty placeholder groups for Areas 3..9 so room culling and area lookups
      // work before each interior room is triggered by walker proximity (ensureUnitsForZ).
      for (const id of ['3', '4', '4a', '5', '6', '7', '8', '9']) {
        const area = areaById.get(id)!;
        const placeholder = new THREE.Group();
        placeholder.name = `deferred_area_${id}_${area.unit}`;
        this.root.add(placeholder);
        this.areas.set(area.id, {
          areaId: area.id,
          unit: area.unit,
          name: area.name,
          group: placeholder,
          meshes: [],
          lights: [],
          bounds: area.bounds,
        });
      }
      this.sceneGlobalLightsGroup.name = 'scene_global_lights_424';
      this.root.add(this.sceneGlobalLightsGroup);
      const spotPad = new THREE.SpotLight(0x000000, 0, 1, Math.PI / 4, 0.72, 2);
      spotPad.name = 'ramp_daylight_opening_placeholder';
      spotPad.castShadow = false;
      spotPad.visible = true;
      this.rampSpotPlaceholder = spotPad;
      this.sceneGlobalLightsGroup.add(spotPad, spotPad.target);
      for (const id of ['4', '4a']) {
        const pad = new THREE.PointLight(0x000000, 0, 1, 2);
        pad.name = `deferred_point_light_pad_${id}`;
        pad.castShadow = false;
        pad.visible = true;
        this.root.add(pad);
        this.deferredPointLightPads.set(id, pad);
      }
      // Warm the 5-map tangent-space MeshStandardMaterial variant (used by deferred hero tools
      // such as the solar disc) on frame 0 while the loading overlay is up, then remove & dispose
      // immediately after the first render so it adds 0 steady-state draw calls and 0 pixels.
      const warmGeom = new THREE.BufferGeometry();
      warmGeom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
      warmGeom.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0]), 3));
      const warmUv = new THREE.BufferAttribute(new Float32Array(6), 2);
      warmGeom.setAttribute('uv', warmUv);
      warmGeom.setAttribute('uv1', warmUv);
      warmGeom.setAttribute('tangent', new THREE.BufferAttribute(new Float32Array([1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1]), 4));
      const warmTex = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1);
      warmTex.needsUpdate = true;
      const warmMat = new THREE.MeshStandardMaterial({
        name: 'deferred_tangent_pbr_warmup',
        map: warmTex,
        normalMap: warmTex,
        aoMap: warmTex,
        roughnessMap: warmTex,
        metalnessMap: warmTex,
      });
      applyNearLightKnee(warmMat, NEAR_LIGHT_KNEE_CEILING, TOOLS_BESIDE_FLAME_SHARE, 'tool', 1.0);
      const warmMesh = new THREE.Mesh(warmGeom, warmMat);
      warmMesh.name = 'deferred_tangent_pbr_warmup_mesh';
      warmMesh.castShadow = false;
      warmMesh.receiveShadow = true;
      warmMesh.frustumCulled = false;
      warmMesh.scale.set(0, 0, 0);
      let warmMeshRemoved = false;
      const removeWarmMesh = (): void => {
        if (warmMeshRemoved) return;
        warmMeshRemoved = true;
        warmMesh.removeFromParent();
        warmGeom.dispose();
        warmTex.dispose();
      };
      warmMesh.onAfterRender = removeWarmMesh;
      this.disposables.push({
        dispose: () => {
          removeWarmMesh();
          warmMat.dispose();
        },
      });
      this.root.add(warmMesh);
      return;
    }

    if (this.loadedModules.ramp) this.buildRampArea();
    if (this.loadedModules.pillars) this.buildPillarsArea();
    if (this.loadedModules.treasury) this.buildTreasuryArea();
    if (this.loadedModules.bridge) this.buildBridgeArea();
    if (this.loadedModules.keyroom) this.buildKeyroomArea();
    if (this.loadedModules.gallery && this.loadedModules.scorpion) this.buildGalleryArea();
    if (this.loadedModules.burial) this.buildBurialArea();
    if (this.loadedModules.escape) this.buildEscapeArea();
    if (this.loadedModules.corridors) this.startCorridorsLoad();
  }

  /**
   * Dynamically loads an interior area module (with 3 retries on failed fetch) and caches it.
   * Deduplicates concurrent requests; clears the in-flight slot on final failure.
   */
  private loadAreaModule<K extends LazyAreaModuleKey>(key: K): Promise<EagerAreaModules[K]> {
    const existing = this.loadedModules[key];
    if (existing) return Promise.resolve(existing);
    const inFlight = this.inFlightModuleLoads.get(key) as Promise<EagerAreaModules[K]> | undefined;
    if (inFlight) return inFlight;
    const p = importAreaModuleWithRetry(key, this.lazyLoaders[key], this.retryOptions)
      .then((mod) => {
        this.loadedModules[key] = mod;
        this.inFlightModuleLoads.delete(key);
        return mod;
      })
      .catch((err) => {
        this.inFlightModuleLoads.delete(key);
        throw err;
      });
    this.inFlightModuleLoads.set(key, p);
    return p;
  }

  /**
   * Non-live (capture / stills / film) helper: dynamically loads every behind-the-door area module
   * and builds all interior areas before the first render so every fixed view is pixel-identical.
   */
  async loadAllInteriorAreas(): Promise<void> {
    if (this.deferInterior || this.disposed) return;
    await Promise.all([
      this.loadAreaModule('ramp'),
      this.loadAreaModule('corridors'),
      this.loadAreaModule('pillars'),
      this.loadAreaModule('treasury'),
      this.loadAreaModule('bridge'),
      this.loadAreaModule('keyroom'),
      this.loadAreaModule('mechanisms'),
      this.loadAreaModule('gallery'),
      this.loadAreaModule('burial'),
      this.loadAreaModule('escape'),
      this.loadAreaModule('scorpion'),
    ]);
    if (this.disposed) return;
    if (!this.scorpionRig && this.loadedModules.scorpion) {
      (this as { scorpionRig: ScorpionRig }).scorpionRig = new this.loadedModules.scorpion.ScorpionRig(this.seed);
      this.disposables.push(this.scorpionRig);
    }
    this.buildRampArea();
    this.buildPillarsArea();
    this.buildTreasuryArea();
    this.buildBridgeArea();
    this.buildKeyroomArea();
    this.buildGalleryArea();
    this.buildBurialArea();
    this.buildEscapeArea();
    this.startCorridorsLoad();
    this.startMechanismsLoad();
    this.computeStats();
  }

  private replaceAreaEntry(areaId: string, group: THREE.Group, meshes: THREE.Mesh[], lights: THREE.Light[]): void {
    const prev = this.areas.get(areaId);
    if (prev && prev.group !== group && prev.group.parent) {
      prev.group.parent.remove(prev.group);
    }
    if (this.deferInterior && this.prepareDeferredObject && areaId !== '1' && areaId !== '2') {
      group.visible = false;
    } else {
      const pad = this.deferredPointLightPads.get(areaId);
      if (pad) pad.visible = false;
    }
    const area = this.areaById.get(areaId)!;
    this.root.add(group);
    this.areas.set(area.id, {
      areaId: area.id,
      unit: area.unit,
      name: area.name,
      group,
      meshes,
      lights,
      bounds: area.bounds,
    });
  }

  private buildRampArea(): void {
    if (this.rampUnit) return;
    const mod = this.loadedModules.ramp;
    if (!mod) throw new Error('ramp module not loaded');
    const area = this.areaById.get('3')!;
    const ramp = mod.buildRampUnit({ seed: this.seed });
    this.mountRampUnit(area, ramp);
  }

  private async buildRampAreaAsync(): Promise<void> {
    if (this.rampUnit) return;
    const mod = this.loadedModules.ramp;
    if (!mod) throw new Error('ramp module not loaded');
    const inBrowser = typeof window !== 'undefined' && typeof requestAnimationFrame === 'function';
    if (!inBrowser || typeof mod.buildRampUnitAsync !== 'function') {
      this.buildRampArea();
      return;
    }
    const area = this.areaById.get('3')!;
    const ramp = await mod.buildRampUnitAsync({ seed: this.seed }, yieldAnimationFrame);
    if (this.disposed) {
      ramp.dispose();
      return;
    }
    if (this.rampUnit) {
      ramp.dispose();
      return;
    }
    this.mountRampUnit(area, ramp);
  }

  /**
   * Order 433 / 424: Keep NUM_SPOT_LIGHTS strictly 1 whenever Area 3 rampUnit is absent, hidden,
   * or has daylightLight.visible === false (baked lighting loaded or daylightFactor === 0).
   */
  private syncRampSpotPlaceholder(): void {
    if (!this.rampSpotPlaceholder) return;
    const ramp = this.rampUnit;
    const rampSpotActive = Boolean(ramp && ramp.group.visible && ramp.daylightLight.visible);
    this.rampSpotPlaceholder.visible = !rampSpotActive;
  }

  private mountRampUnit(area: LayoutArea, ramp: RampUnitResult): void {
    (this as { rampUnit: RampUnitResult }).rampUnit = ramp;
    this.disposables.push(ramp);
    const meshes = markBuiltTree(ramp.group, { areaId: area.id, unit: area.unit });
    this.replaceAreaEntry(area.id, ramp.group, meshes, [...ramp.lights]);
    this.syncRampSpotPlaceholder();
    if (ramp.bakedReady) {
      void ramp.bakedReady.then(() => {
        if (!this.disposed) this.syncRampSpotPlaceholder();
      });
    }
  }

  private buildPillarsArea(): void {
    if (this.pillarsUnit) return;
    const mod = this.loadedModules.pillars;
    if (!mod) throw new Error('pillars module not loaded');
    const area = this.areaById.get('4')!;
    const pillars = mod.buildPillarsUnit({ seed: this.seed });
    (this as { pillarsUnit: PillarsUnitResult }).pillarsUnit = pillars;
    this.disposables.push(pillars);
    const meshes = markBuiltTree(pillars.group, { areaId: area.id, unit: area.unit });
    pillars.group.traverse((obj) => {
      if (obj.name === 'pillars_far_door_left_pivot') {
        this.refs.pillarsFarDoorLeft = obj;
        this.refs.pillarsFarDoorBaseX[0] = obj.position.x;
      } else if (obj.name === 'pillars_far_door_right_pivot') {
        this.refs.pillarsFarDoorRight = obj;
        this.refs.pillarsFarDoorBaseX[1] = obj.position.x;
      } else if (obj.name.startsWith('pillars_mirror_pivot_')) {
        this.refs.mirrors.push(obj);
      }
    });
    this.replaceAreaEntry(area.id, pillars.group, meshes, [...pillars.lights]);
  }

  private buildTreasuryArea(): void {
    if (this.treasuryUnit) return;
    const mod = this.loadedModules.treasury;
    if (!mod) throw new Error('treasury module not loaded');
    const area = this.areaById.get('4a')!;
    const treasury = mod.buildTreasuryUnit({ seed: this.seed, figureTier: this.figureTier, shellTier: this.figureTier });
    (this as { treasuryUnit: TreasuryUnitResult }).treasuryUnit = treasury;
    this.disposables.push(treasury);
    const meshes = markBuiltTree(treasury.group, { areaId: area.id, unit: area.unit });
    this.replaceAreaEntry(area.id, treasury.group, meshes, [...treasury.lights]);
  }

  private buildBridgeArea(): void {
    if (this.bridgeUnit) return;
    const mod = this.loadedModules.bridge;
    if (!mod) throw new Error('bridge module not loaded');
    const area = this.areaById.get('5')!;
    const bridge = mod.buildBridgeUnit({ seed: this.seed });
    (this as { bridgeUnit: BridgeUnitResult }).bridgeUnit = bridge;
    this.disposables.push(bridge);
    const meshes = markBuiltTree(bridge.group, { areaId: area.id, unit: area.unit });
    this.refs.bridgePlatform = bridge.breakableDeck.group;
    this.refs.bridgeBasePos.copy(bridge.breakableDeck.group.position);
    this.refs.blades = bridge.blades.map((b) => b.pivotGroup);
    this.refs.bladeBaseY = bridge.blades.map((b) => b.pivotGroup.position.y);
    this.replaceAreaEntry(area.id, bridge.group, meshes, [...bridge.lights]);
  }

  private buildKeyroomArea(): void {
    if (this.keyroomUnit) return;
    const mod = this.loadedModules.keyroom;
    if (!mod) throw new Error('keyroom module not loaded');
    const area = this.areaById.get('6')!;
    const rawKeyroom = mod.buildKeyroomUnit({ seed: this.seed, deferTextures: this.deferInterior });
    let lastTimeS = 0;
    let keyroomDisposed = false;
    let madeWallTorches: { sync: (timeS: number) => void; dispose: () => void } | null = null;
    const readWallTorches = this.keyroomWallTorchRead;
    // Ruling 538pa item 1: in live play a refused read is asked again without end and the section is not ready
    // meanwhile, so the code-made torches are never shown in its place. Capture, film and tests keep one try.
    const wallTorchesReady: Promise<void> =
      readWallTorches
        ? loadSection('bridge_keyroom', () => readWallTorches(rawKeyroom.group, rawKeyroom.lights))
            .then((loaded) => {
              if (keyroomDisposed || this.disposed) {
                loaded.dispose();
                return;
              }
              madeWallTorches = loaded;
              loaded.sync(lastTimeS);
            })
            .catch((err) => {
              console.warn('[keyroom.wallTorches] load failed, keeping fallback:', err);
            })
        : Promise.resolve();
    const keyroom: KeyroomUnitResult = {
      ...rawKeyroom,
      get blenderReady() {
        return Promise.all([rawKeyroom.blenderReady, wallTorchesReady]).then(([ok]) => ok);
      },
      update(t: number) {
        lastTimeS = t;
        rawKeyroom.update(t);
        madeWallTorches?.sync(t);
      },
      setTorchesLit(lit: boolean | readonly boolean[]) {
        rawKeyroom.setTorchesLit(lit);
        madeWallTorches?.sync(lastTimeS);
      },
      dispose() {
        keyroomDisposed = true;
        madeWallTorches?.dispose();
        madeWallTorches = null;
        rawKeyroom.dispose();
      },
    };
    (this as { keyroomUnit: KeyroomUnitResult }).keyroomUnit = keyroom;
    this.disposables.push(keyroom);
    const meshes = markBuiltTree(keyroom.group, { areaId: area.id, unit: area.unit });
    this.refs.keyRoomCeilingSlab = keyroom.spikedCeiling;
    this.refs.keyRoomSpikes = keyroom.spikedCeiling;
    this.refs.keyRoomBaseY.ceiling = KEYROOM_SPIKED_CEILING.restUndersideY;
    this.refs.keyRoomBaseY.spikes = KEYROOM_SPIKED_CEILING.restUndersideY;
    this.replaceAreaEntry(area.id, keyroom.group, meshes, [...keyroom.lights]);
  }

  private buildGalleryArea(): void {
    if (this.galleryUnit) return;
    const galleryMod = this.loadedModules.gallery;
    const scorpionMod = this.loadedModules.scorpion;
    if (!galleryMod || !scorpionMod) throw new Error('gallery/scorpion module not loaded');
    if (!this.scorpionRig) {
      (this as { scorpionRig: ScorpionRig }).scorpionRig = new scorpionMod.ScorpionRig(
        this.seed,
        undefined,
        this.deferInterior,
      );
      this.disposables.push(this.scorpionRig);
    }
    const area = this.areaById.get('7')!;
    const gallery = galleryMod.buildGalleryLookSample({
      seed: this.seed,
      deferSubgroups: this.deferInterior,
      onPrepareGroup: this.prepareThenHoldForMadeFiles(),
    });
    (this as { galleryUnit: GalleryBuildResult }).galleryUnit = gallery;
    this.disposables.push(gallery);
    gallery.group.remove(gallery.scorpionMesh);
    const galleryOnlyMeshes = gallery.meshes.filter((m) => m !== gallery.scorpionMesh);
    syncStandInFlags(gallery.group);
    const scorpionMeshes = markBuiltTree(this.scorpionRig.root, { areaId: area.id });
    if (this.deferInterior && this.prepareDeferredObject) {
      this.scorpionRig.root.visible = false;
      this.scorpionRig.root.userData.warmupShownLater = true;
    }
    gallery.group.add(this.scorpionRig.root);
    this.refs.scorpionMesh = this.scorpionRig.bodyGroup;
    this.replaceAreaEntry(area.id, gallery.group, [...galleryOnlyMeshes, ...scorpionMeshes], [...gallery.lights]);
    // Ruling 538mw: warm Gallery prompt SpriteMaterials before Door 4 opens so msg_torch_take never compiles mid-walk.
    this.prewarmGalleryPromptSprites();
  }

  private buildBurialArea(): void {
    if (this.burialUnit) return;
    const mod = this.loadedModules.burial;
    if (!mod) throw new Error('burial module not loaded');
    const area = this.areaById.get('8')!;
    const burial = mod.buildBurialUnit({ seed: this.seed });
    (this as { burialUnit: BurialUnitResult }).burialUnit = burial;
    this.disposables.push(burial);
    const meshes = markBuiltTree(burial.group, { areaId: area.id, unit: area.unit });
    this.refs.sarcophagusLid = burial.sarcophagusLid;
    this.refs.sarcophagusLidBaseX = BURIAL_SARCOPHAGUS.lidRestCentre[0];
    this.refs.burialMaskMesh = burial.maskGroup;
    this.replaceAreaEntry(area.id, burial.group, meshes, [...burial.lights]);
    const loadBlocker = (mod as {
      loadBurialFarDoorwayBlockerAsset?: () => Promise<{
        readonly geometry: THREE.BufferGeometry;
        readonly map: THREE.Texture;
        dispose(): void;
      } | null>;
    }).loadBurialFarDoorwayBlockerAsset;
    if (typeof loadBlocker === 'function') {
      void loadBlocker()
        .then((asset) => {
          if (!asset) return;
          if (this.disposed) {
            asset.dispose();
            return;
          }
          const prevGeo = this.farDoorwayBlocker.geometry;
          this.farDoorwayBlocker.geometry = asset.geometry;
          this.farDoorwayBlocker.material.map = asset.map;
          this.farDoorwayBlocker.material.needsUpdate = true;
          prevGeo.dispose();
          this.disposables.push(asset);
        })
        .catch(() => {});
    }
  }

  private buildEscapeArea(): void {
    if (this.escapeUnit) return;
    const mod = this.loadedModules.escape;
    if (!mod) throw new Error('escape module not loaded');
    const area = this.areaById.get('9')!;
    const escape = mod.buildEscapeUnit({
      seed: this.seed,
      initialActive: false,
      initialProgress: 0,
      stageMapUploads: this.deferInterior,
    });
    (this as { escapeUnit: EscapeUnitResult }).escapeUnit = escape;
    this.disposables.push(escape);
    const meshes = markBuiltTree(escape.group, { areaId: area.id, unit: area.unit });
    this.refs.escapeOnlyMeshes = [...meshes];
    this.refs.risingSandPlanes.set('burial', escape.sandFloodInteriorMesh);
    this.refs.risingSandPlanes.set('gallery', escape.sandFloodInteriorMesh);
    this.refs.risingSandPlanes.set('keyroom', escape.sandFloodInteriorMesh);
    this.refs.risingSandPlanes.set('bridge', escape.sandFloodInteriorMesh);
    this.refs.risingSandPlanes.set('pillars', escape.sandFloodInteriorMesh);
    this.refs.risingSandPlanes.set('ramp', escape.sandFloodRampMesh);
    this.replaceAreaEntry(area.id, escape.group, meshes, [...escape.lights]);
  }

  private startIronHoldersLoad(): Promise<TorchHolderUpgradeHandle | null> {
    if (this.ironHoldersUpgradePromise) return this.ironHoldersUpgradePromise;
    if (typeof window === 'undefined') return Promise.resolve(null);
    this.ironHoldersUpgradePromise = upgradeTorchHoldersInBrowser(this.torchHolderAssets, {
      isDisposed: () => this.disposed,
    })
      .then((handle) => {
        if (handle) this.disposables.push(handle);
        return handle;
      })
      .catch((err: unknown) => {
        console.warn('forged iron torch holders not loaded; staging stays', err);
        return null;
      });
    return this.ironHoldersUpgradePromise;
  }

  private startCorridorsLoad(keepHidden = false): Promise<LoadedCorridors | null> {
    if (typeof window === 'undefined') return Promise.resolve(null);
    const mod = this.loadedModules.corridors;
    if (!mod) return Promise.resolve(null);
    const p = mod.loadCorridors(keepHidden ? { yieldFrame: yieldAnimationFrame } : {})
      .then((corridors) => {
        if (keepHidden && this.deferInterior && this.prepareDeferredObject) {
          corridors.group.visible = false;
        }
        this.root.add(corridors.group);
        mod.hideCorridorsStaging(this.root);
        this.disposables.push(corridors);
        return corridors;
      })
      .catch((err: unknown) => {
        console.warn('corridors kit not loaded; the staging stays', err);
        return null;
      });
    (this as { corridorsReady: Promise<LoadedCorridors | null> }).corridorsReady = p;
    return p;
  }

  private startMechanismsLoad(): Promise<MechanismLoadResult> {
    const mod = this.loadedModules.mechanisms;
    const p =
      typeof window !== 'undefined' && mod && this.pillarsUnit && this.bridgeUnit && this.keyroomUnit
        ? mod.loadAndAttachHeroMechanisms({
            pillarsRoot: this.pillarsUnit.group,
            bridgeRoot: this.bridgeUnit.group,
            keyroomRoot: this.keyroomUnit.group,
          }).then((res) => {
            if (this.disposed) {
              res.dispose();
              return res;
            }
            this.mechanismsSync = res.sync;
            this.disposables.push(res);
            if (this.deferInterior) {
              capTreePlayableTextures(this.root, { maxDim: 512 });
            }
            return res;
          })
        : Promise.resolve({
            loaded: [],
            failed: [],
            mountedCount: 0,
            sync: () => {},
            dispose: () => {},
          });
    (this as { mechanismsReady: Promise<MechanismLoadResult> }).mechanismsReady = p;
    return p;
  }

  private triggerDeferredGroup(
    id: string,
    walkerZ: number | null,
    start: () => Promise<void>,
    retryWithoutEnd = false,
  ): Promise<void> {
    const entry = this.deferredGroups.get(id);
    if (!entry) return Promise.resolve();
    if (entry.status.triggered) return entry.promise ?? Promise.resolve();
    entry.status.triggered = true;
    entry.status.triggeredAtZ = walkerZ;
    entry.status.triggeredAtMs = Math.round(this.simTimeS * 1000);
    entry.status.failed = false;
    // Ruling 538ml item 2: a failed download of this section is tried again with waits that lengthen, without
    // end. The promise stays open meanwhile, so the section stays not ready and its door stays shut.
    const run = retryWithoutEnd && this.deferInterior ? loadWithoutEnd(id, start, this.sectionRetryRule) : start();
    entry.promise = run.then(
      () => {
        const markReady = (): void => {
          if (this.deferInterior && !this.disposed) {
            capTreePlayableTextures(this.root, { maxDim: 512 });
          }
          entry.status.ready = true;
          entry.status.failed = false;
          entry.status.readyAtMs = Math.round(this.simTimeS * 1000);
        };
        // Ruling 538pa: not ready while a made file is refused, so the door before this section stays shut.
        if (this.holdsForRefusedMadeFile()) return this.untilNoMadeFileRefused().then(markReady);
        markReady();
        return undefined;
      },
      (err: unknown) => {
        // Keep ready = false so the door stays shut when a module fetch fails after 3 retries.
        entry.status.ready = false;
        entry.status.failed = true;
        console.warn(`[blockout] deferred group "${id}" failed to load; door stays shut`, err);
      },
    );
    return entry.promise;
  }

  private isGroupReady(id: string): boolean {
    if (!this.deferInterior) return true;
    return this.deferredGroups.get(id)?.status.ready === true;
  }

  private async prepareGroupTree(obj: THREE.Object3D | undefined | null): Promise<void> {
    if (!obj || !this.prepareDeferredObject || this.disposed) return;
    await this.prepareDeferredObject(obj);
  }

  /**
   * Ruling 538qd item 2: the gallery is shown once its hall is prepared AND the far kings' full files are on.
   * Until then the far kings stand in their light form, which the register flags (no made picture on them yet),
   * and Door 4 is shut anyway (it waits for `gallery_kings_far` among others), so the walker sees no difference.
   * Whichever of the two comes last shows the group; the other leaves it hidden. The hall is prepared once, by
   * `gallery_hall`; nothing is prepared a second time here.
   */
  private async showGalleryOnceWhole(): Promise<void> {
    if (!this.galleryHallPrepared || !this.farKingsFullFilesOn) return;
    const group = this.galleryUnit?.group;
    if (!group || this.disposed) return;
    // Ruling 538pa: the section stays hidden while a made file is refused.
    if (this.holdsForRefusedMadeFile()) await this.untilNoMadeFileRefused();
    if (!this.disposed) group.visible = true;
  }

  private async prepareAndShowGroupTree(obj: THREE.Object3D | undefined | null, padAreaId?: string): Promise<void> {
    if (!obj || this.disposed) return;
    if (this.prepareDeferredObject) {
      await this.prepareDeferredObject(obj);
    }
    // Ruling 538pa: the section stays hidden while a made file is refused.
    if (this.holdsForRefusedMadeFile()) await this.untilNoMadeFileRefused();
    if (!this.disposed) {
      if (padAreaId) {
        const pad = this.deferredPointLightPads.get(padAreaId);
        if (pad) pad.visible = false;
      }
      obj.visible = true;
      if (this.rampSpotPlaceholder && obj === this.rampUnit?.group) {
        this.syncRampSpotPlaceholder();
      }
    }
  }

  private startCampExtrasLoad(walkerZ: number | null = null): Promise<void> {
    if (!this.deferInterior) return Promise.resolve();
    return this.triggerDeferredGroup('camp_extras', walkerZ, async () => {
      const toolsP = upgradeBlockoutToolsInBrowser(this.toolMeshes, {
        // The three things in the camp's open crate and the brush he starts with: the loading screen waits for
        // their made files, so none of them is drawn as made in code (Ruling 538qd item 3a).
        toolIds: ['torch', 'prybar', 'disc', 'brush'],
        isDisposed: () => this.disposed,
      }).then((loaded) => {
        for (const item of loaded) this.disposables.push(item);
        this.syncCrateToolsGate();
        return loaded;
      });
      (this as { heroToolsReady: Promise<LoadedHeroTool[]> }).heroToolsReady = toolsP;

      const handsP = this.handsPair.startMpfbLoad ? this.handsPair.startMpfbLoad() : Promise.resolve();

      const propsP = Promise.resolve<DressedWorldProps | null>(null);
      (this as { worldPropsReady: Promise<DressedWorldProps | null> }).worldPropsReady = propsP;

      // Order 434: Mount distant mesas on dedicated exteriorHorizonGroup on this.root so
      // Order 397's releaseAreaUnit('1') does not discard them when leaving Camp/Front.
      const horizonParent = this.exteriorHorizonGroup;
      const horizonP = mountExteriorHorizonInBrowser(horizonParent).then((loaded) => {
        if (loaded) {
          if (this.disposed) {
            loaded.dispose();
            return null;
          }
          this.disposables.push(loaded);
        }
        return loaded;
      });
      (this as { exteriorHorizonReady: Promise<LoadedExteriorHorizonAsset | null> }).exteriorHorizonReady = horizonP;

      const [loadedTools] = await Promise.all([
        toolsP,
        handsP,
        propsP,
        horizonP,
        this.campUnit?.assetsReady ?? Promise.resolve(null),
        this.frontUnit?.assetsReady ?? Promise.resolve(null),
      ]);
      await this.prepareGroupTree(horizonParent);
      await this.warmupLoadedToolsUnderOverlay(loadedTools);
      await this.warmupWorldMessageSpriteUnderOverlay();
      void Promise.resolve()
        .then(() => this.firstCampReady)
        .then(() => mountWaistGearInBrowser(this.waistGearGroup, this.handsPair.root, () => this.disposed, this.prepareDeferredObject))
        .then((loaded) => {
          if (loaded) this.disposables.push(loaded);
        });
    });
  }

  /**
   * Ruling 538bd (Cause 2) — Pre-compile the floating world-message SpriteMaterial
   * program AND pre-upload the initial camp prompt CanvasTextures under `#loading`
   * before play begins. `compileAsync` skips `THREE.Sprite`, and creating/uploading
   * the `1987x584` mipmapped `CanvasTexture` on the first frame the walker enters
   * crate reach (~2.0-2.3 s into Dig Camp) triggers a ~600 ms GPU upload + mipmap
   * stall on SwiftShader. Pre-warming the initial camp prompts into
   * `this.messageSprites` at `opacity: 0` and `0.0001` scale under `#loading`
   * lets the pre-reveal render + `waitGpuIdle()` drain all texture uploads and
   * shader linking before `#loading` clears, then `onAfterRender` removes each
   * sprite from `this.root` and restores its real opacity/scale so the visual
   * output is bit-for-bit unchanged.
   */
  private prewarmMessageSprite(msg: WorldMessagePlacement): boolean {
    if (this.disposed || typeof document === 'undefined' || !isMessageFontLoadedInBrowser()) return false;
    const key = `${msg.thing}|${msg.kind}|${msg.text}|${msg.strongShadow ? 1 : 0}`;
    if (this.prewarmedMessageSprites.has(key) || this.messageSprites.has(key)) return false;
    const sprite = createFloatingWordSprite(
      msg,
      this.deferInterior ? { canvasScale: LIVE_MESSAGE_CANVAS_SCALE } : undefined,
    );
    sprite.userData = {
      ...sprite.userData,
      unit: 'hands',
      partId: 'hands.pickup-messages',
      isStandIn: true,
      standin: true,
    };
    this.prewarmedMessageSprites.set(key, sprite);

    const origScale = sprite.scale.clone();
    const origOpacity = sprite.material.opacity;
    const origFrustumCulled = sprite.frustumCulled;
    sprite.frustumCulled = false;
    sprite.scale.set(0.0001, 0.0001, 1);
    sprite.material.opacity = 0;

    let restored = false;
    const restoreAndRemove = () => {
      if (restored) return;
      restored = true;
      this.root.remove(sprite);
      sprite.scale.copy(origScale);
      sprite.material.opacity = origOpacity;
      sprite.frustumCulled = origFrustumCulled;
      sprite.onAfterRender = () => {};
    };
    sprite.userData.__restorePrewarm = restoreAndRemove;
    sprite.onAfterRender = restoreAndRemove;
    this.root.add(sprite);
    return true;
  }

  /**
   * Ruling 538mw — Pre-create and render-warm the Gallery prompt sprites (desktop + headset
   * session text variants) before the Gallery opens so `msg_torch_take` never triggers a
   * mid-walk SpriteMaterial compile or mipmap upload hitch.
   */
  private prewarmGalleryPromptSprites(): boolean {
    if (this.disposed || typeof document === 'undefined' || !isMessageFontLoadedInBrowser()) return false;
    const galleryPrompts: readonly {
      thing: ToolId;
      text: string;
      kind?: WorldMessagePlacement['kind'];
      strongShadow?: boolean;
    }[] = [
      { thing: 'torch', text: 'E: Light wall torch' },
      { thing: 'torch', text: 'Light wall torch' },
      { thing: 'torch', text: 'Pull trigger or touch torch to wall torch.' },
      { thing: 'torch', text: 'Pinch to light wall torch' },
      { thing: 'torch', text: 'E: Light oil channel' },
      { thing: 'torch', text: 'Light oil channel' },
      { thing: 'prybar', text: 'E: Strike scorpion with pry bar' },
      { thing: 'prybar', text: 'Move closer and strike with the pry bar' },
      { thing: 'prybar', text: 'Your pry bar is in the Key Room gears. Go back and take it; the doors stay open.' },
      { thing: 'prybar', text: 'You dropped your pry bar. Go back and pick it up.' },
      { thing: 'prybar', text: 'Your pry bar is back in the camp crate. Go back and take it.' },
      { thing: 'prybar', text: 'Take your pry bar with you', kind: 'leftBehind' },
      { thing: 'prybar', text: 'Strike scorpion with pry bar (trigger or swing)' },
      { thing: 'prybar', text: 'Squeeze belt for pry bar to strike scorpion' },
      { thing: 'prybar', text: 'Strike scorpion with pry bar (pinch or swing)' },
      { thing: 'prybar', text: 'Pinch belt for pry bar to strike scorpion' },
      // Order 365: Pre-warm front_door_seal prompts (Area 2 bright-area strongShadow: false
      // for liveInteractionPrompts, and strongShadow: true for evaluateDoorSealGate) so arriving
      // at or opening the tomb front door seal never uploads a ~1.1 MB CanvasTexture mid-walk.
      { thing: 'disc', kind: 'leftBehind', text: 'The sun disc is at Dig Camp.', strongShadow: false },
      { thing: 'torch', kind: 'leftBehind', text: 'Light your torch at the camp oil lamp.', strongShadow: false },
      { thing: 'disc', kind: 'take', text: 'E: Fit sun disc in door', strongShadow: false },
      { thing: 'disc', kind: 'take', text: 'Fit sun disc in door', strongShadow: false },
      { thing: 'disc', kind: 'take', text: 'Pull trigger or touch sun disc to door seal.', strongShadow: false },
      { thing: 'disc', kind: 'take', text: 'Touch sun disc to door seal.', strongShadow: false },
      { thing: 'torch', kind: 'take', text: 'Pull trigger or touch torch to brazier.', strongShadow: true },
      { thing: 'torch', kind: 'take', text: 'Touch torch to brazier.', strongShadow: true },
      { thing: 'torch', kind: 'take', text: 'Q: Stand torch in holder', strongShadow: false },
      { thing: 'torch', kind: 'take', text: 'E: Light torch at lantern', strongShadow: false },
      { thing: 'torch', kind: 'take', text: 'E: Take torch', strongShadow: false },
      { thing: 'prybar', kind: 'take', text: 'E: Take pry bar', strongShadow: false },
      { thing: 'disc', kind: 'take', text: 'E: Take sun disc (to satchel)', strongShadow: false },
      { thing: 'disc', kind: 'take', text: 'E: Take sun disc', strongShadow: false },
      { thing: 'prybar', kind: 'take', text: 'E: Take camp map', strongShadow: false },
      { thing: 'prybar', kind: 'take', text: 'E: Pry open supply crate', strongShadow: false },
      { thing: 'prybar', kind: 'take', text: 'Q: Lay map on table', strongShadow: false },
      { thing: 'prybar', kind: 'take', text: 'Q: Drop camp map', strongShadow: false },
      { thing: 'prybar', kind: 'take', text: 'Q: Drop camp map', strongShadow: true },
      { thing: 'prybar', kind: 'take', text: 'E: Pry open chest', strongShadow: true },
      { thing: 'prybar', kind: 'take', text: 'Pry open chest', strongShadow: true },
      { thing: 'prybar', kind: 'take', text: 'E: Take gold scorpion jewel', strongShadow: true },
      { thing: 'prybar', kind: 'take', text: 'Squeeze to take the gold scorpion jewel.', strongShadow: true },
      { thing: 'prybar', kind: 'take', text: 'Pinch to take the gold scorpion jewel.', strongShadow: true },
      { thing: 'brush', kind: 'take', text: 'E: Brush carved wall', strongShadow: true },
      { thing: 'brush', kind: 'take', text: 'Brush carved wall', strongShadow: true },
      { thing: 'torch', kind: 'leftBehind', text: 'Your torch is still at the camp.', strongShadow: true },
      { thing: 'prybar', kind: 'leftBehind', text: 'Your pry bar is still at the camp.', strongShadow: true },
      { thing: 'disc', kind: 'leftBehind', text: 'Your sun disc is still at the camp.', strongShadow: true },
      { thing: 'brush', kind: 'dropped_far_once', text: 'Pick up the brush.', strongShadow: true },
      { thing: 'brush', kind: 'dropped_far_once', text: 'Pick up your brush.', strongShadow: true },
      // Order 353: Pre-warm Pillars, Bridge, and Key Room event-moment prompts
      // so the first frame of each mechanism transition never builds/uploads a large CanvasTexture.
      { thing: 'torch', text: 'E: Light oil trough' },
      { thing: 'torch', text: 'Light oil trough' },
      { thing: 'torch', text: 'Pull trigger or touch torch to oil trough.' },
      { thing: 'torch', text: 'Touch torch to oil trough.' },
      { thing: 'disc', text: 'E: Turn mirror' },
      { thing: 'disc', text: 'Turn mirror' },
      { thing: 'torch', text: 'E: Light oil basin' },
      { thing: 'torch', text: 'Light oil basin' },
      { thing: 'torch', text: 'Touch torch to oil basin.' },
      { thing: 'prybar', text: 'E: Pull bridge chain' },
      { thing: 'prybar', text: 'Pull bridge chain' },
      { thing: 'prybar', text: 'Squeeze to pull bridge chain' },
      { thing: 'prybar', text: 'Pinch to pull bridge chain' },
      { thing: 'key', text: 'E: Take the tomb key' },
      { thing: 'key', text: 'Take the tomb key' },
      { thing: 'key', text: 'Squeeze to take the tomb key.' },
      { thing: 'prybar', text: 'E: Jam gears with pry bar' },
      { thing: 'prybar', text: 'Jam gears with pry bar' },
      { thing: 'prybar', text: 'Pull trigger or touch pry bar to gears.' },
      { thing: 'prybar', text: 'Touch pry bar to gears.' },
      { thing: 'prybar', text: 'E: Take pry bar — doors stay open' },
      { thing: 'prybar', text: 'Squeeze to take pry bar — doors stay open' },
      { thing: 'prybar', text: 'Pinch to take pry bar — doors stay open' },
      // Order 367: Pre-warm escape_canyon_mouth restart prompts (all 5 desktop/controller/hand
      // variants from liveRestartPrompts) so arriving at z >= 28.5 never builds/uploads a
      // large CanvasTexture + mipmap chain on the first canyon-mouth frame.
      { thing: 'mask', kind: 'take', strongShadow: true, text: RESTART_WORDS_DESKTOP },
      { thing: 'mask', kind: 'take', strongShadow: true, text: RESTART_WORDS_CONTROLLER },
      { thing: 'mask', kind: 'take', strongShadow: true, text: RESTART_WORDS_HAND },
      { thing: 'mask', kind: 'take', strongShadow: true, text: RESTART_WORDS_CONTROLLER_HANDS_FULL },
      { thing: 'mask', kind: 'take', strongShadow: true, text: RESTART_WORDS_HAND_HANDS_FULL },
    ];
    let warmed = false;
    for (const entry of galleryPrompts) {
      const ok = this.prewarmMessageSprite({
        thing: entry.thing,
        kind: entry.kind ?? 'take',
        text: entry.text,
        worldPosition: [0, -1.9, -74.0],
        atReadingDistance: true,
        strongShadow: entry.strongShadow ?? true,
        style: MESSAGE_VISUAL_STYLE,
        opacity: 1,
      });
      if (ok) warmed = true;
    }
    return warmed;
  }

  /**
   * Order 395: Pre-builds and GPU-uploads the grab/pinch/touch prompt sprites shown on
   * hands-only (and controller) camp arrival, camp torch pickup, and early interior play
   * so no CanvasTexture + mipmap chain builds on the first hands-only frames.
   */
  prewarmHandTrackingPromptSprites(renderer?: THREE.WebGLRenderer): boolean {
    if (this.disposed) return false;
    const prompts: Array<{
      thing: WorldMessagePlacement['thing'];
      text: string;
      kind?: WorldMessagePlacement['kind'];
      strongShadow?: boolean;
    }> = [
      { thing: 'torch', kind: 'take', strongShadow: true, text: 'Pinch thumb to middle finger to turn.' },
      { thing: 'torch', kind: 'take', strongShadow: true, text: 'Bring hand to waist and release to belt tool.' },
      { thing: 'torch', kind: 'take', strongShadow: true, text: CAMP_LAMP_TOUCH_WORDS },
      { thing: 'torch', kind: 'take', strongShadow: true, text: CAMP_LAMP_CONTROLLER_WORDS },
      { thing: 'torch', kind: 'take', strongShadow: true, text: 'Pinch to take torch' },
      { thing: 'torch', kind: 'take', strongShadow: true, text: 'Squeeze to take torch' },
      { thing: 'brush', kind: 'take', strongShadow: true, text: 'Pinch to take brush' },
      { thing: 'brush', kind: 'take', strongShadow: true, text: 'Squeeze to take brush' },
      { thing: 'prybar', kind: 'take', strongShadow: true, text: 'Pinch to take pry bar' },
      { thing: 'prybar', kind: 'take', strongShadow: true, text: 'Squeeze to take pry bar' },
      { thing: 'torch', kind: 'take', strongShadow: true, text: 'Pinch to take sun disc' },
      { thing: 'torch', kind: 'take', strongShadow: true, text: 'Squeeze to take sun disc' },
      { thing: 'torch', kind: 'take', strongShadow: true, text: 'Pinch to take camp map' },
      { thing: 'torch', kind: 'take', strongShadow: true, text: 'Squeeze to take camp map' },
      { thing: 'key', kind: 'take', strongShadow: true, text: 'Pinch to take tomb key' },
      { thing: 'key', kind: 'take', strongShadow: true, text: 'Squeeze to take tomb key' },
      { thing: 'mask', kind: 'take', strongShadow: true, text: 'Pinch to lift golden mask' },
      { thing: 'mask', kind: 'take', strongShadow: true, text: 'Squeeze to lift golden mask' },
      { thing: 'torch', kind: 'take', strongShadow: true, text: 'Step round the raised stone in the floor.' },
    ];
    let warmed = false;
    for (const entry of prompts) {
      const ok = this.prewarmMessageSprite({
        thing: entry.thing,
        kind: entry.kind ?? 'take',
        text: entry.text,
        worldPosition: [0, 1.5, 50.0],
        atReadingDistance: true,
        strongShadow: entry.strongShadow ?? true,
        style: MESSAGE_VISUAL_STYLE,
        opacity: 1,
      });
      if (ok) warmed = true;
    }
    if (renderer && typeof renderer.initTexture === 'function') {
      for (const sprite of this.messageSprites.values()) {
        const tex = (sprite.material as THREE.SpriteMaterial | undefined)?.map;
        if (tex && tex.image) {
          try {
            renderer.initTexture(tex);
          } catch {
            // Non-fatal: falls back to first draw upload.
          }
        }
      }
    }
    return warmed;
  }

  private async warmupWorldMessageSpriteUnderOverlay(): Promise<void> {
    if (!this.prepareDeferredObject || this.disposed) return;

    if (typeof document !== 'undefined') {
      try {
        await ensureMessageFontLoaded();
      } catch {
        // Fallback to dummy SpriteMaterial warm-up below if font failed.
      }
    }
    if (this.disposed) return;

    let warmedAny = false;
    if (typeof document !== 'undefined' && isMessageFontLoadedInBrowser()) {
      for (const msg of this.lastMessages) {
        if (this.prewarmMessageSprite(msg)) warmedAny = true;
      }
      if (this.prewarmGalleryPromptSprites()) warmedAny = true;
      if (this.prewarmHandTrackingPromptSprites()) warmedAny = true;
    }

    if (warmedAny) return;

    const dummyTex = new THREE.DataTexture(new Uint8Array(4 * 4 * 4), 4, 4, THREE.RGBAFormat);
    dummyTex.colorSpace = THREE.SRGBColorSpace;
    dummyTex.generateMipmaps = true;
    dummyTex.minFilter = THREE.LinearMipmapLinearFilter;
    dummyTex.magFilter = THREE.LinearFilter;
    dummyTex.needsUpdate = true;
    const dummyMat = new THREE.SpriteMaterial({
      map: dummyTex,
      transparent: true,
      opacity: 0,
      depthTest: false,
      depthWrite: false,
    });
    const dummySprite = new THREE.Sprite(dummyMat);
    dummySprite.name = '__sprite_material_warmup__';
    dummySprite.frustumCulled = false;
    dummySprite.scale.set(0.0001, 0.0001, 1);
    let removed = false;
    const removeFromScene = () => {
      if (removed) return;
      removed = true;
      this.root.remove(dummySprite);
      dummySprite.onAfterRender = () => {};
    };
    dummySprite.onAfterRender = removeFromScene;
    this.disposables.push({
      dispose: () => {
        removeFromScene();
        dummyTex.dispose();
        dummyMat.dispose();
      },
    });
    this.root.add(dummySprite);
  }

  /**
   * Ruling 538az Item 1 — Time-sliced shader warm-up for upgraded hero tools in
   * `this.toolsGroup` under the loading overlay (before the player has control).
   * Compiles at most 2 loaded tool roots per animation frame (<= 2 programs/frame)
   * without relying on parallel shader compile or toggling `.visible`, then yields
   * one frame so the compile frame finishes while the loading overlay is still up.
   */
  private async warmupLoadedToolsUnderOverlay(loadedTools: readonly LoadedHeroTool[]): Promise<void> {
    if (!this.prepareDeferredObject || this.disposed || loadedTools.length === 0) return;

    for (let i = 0; i < loadedTools.length; i++) {
      if (this.disposed) return;
      if (i > 0 && i % 2 === 0) {
        await yieldAnimationFrame();
        if (this.disposed) return;
      }
      await this.prepareDeferredObject(loadedTools[i].root);
    }
    if (!this.disposed) {
      await yieldAnimationFrame();
    }
  }

  /**
   * The door-hold cue's made dust: the card model and its map under `shared/door_hold/`, two small files. They
   * belong to the load group `ramp_corridors` (Ruling 538ow): that group's loader asks for them here, once, as
   * its first step, and does not wait for them. The first door holds while this very group loads, so the dust
   * must not stand behind the group's own files; until it has come, the points made in code stand.
   */
  private askDoorHoldDustOnce(): void {
    if (this.doorHoldDustAsked || this.disposed) return;
    this.doorHoldDustAsked = true;
    loadDoorHoldDustMade((made) => {
      this.doorHoldDustMade = made;
      this.root.add(made.mesh);
      this.disposables.push(...made.disposables);
    }, () => this.disposed);
  }

  private triggerGroupById(id: string, z: number | null): Promise<void> {
    switch (id) {
      case 'camp_extras':
        return this.startCampExtrasLoad(z);
      case 'ramp_corridors':
        return this.triggerDeferredGroup('ramp_corridors', z, async () => {
          if (!this.deferInterior) return;
          this.askDoorHoldDustOnce();
          await runStagedRampCorridors({
            isDisposed: () => this.disposed,
            loadRampModule: () => this.loadAreaModule('ramp').then(() => undefined),
            loadCorridorsModule: () => this.loadAreaModule('corridors').then(() => undefined),
            buildRampArea: () => this.buildRampAreaAsync(),
            getRampGroup: () => this.rampUnit?.group,
            waitRampBakedReady: () => this.rampUnit?.bakedReady ?? Promise.resolve(),
            loadCorridorsHidden: () => this.startCorridorsLoad(true).then((c) => c?.group ?? null),
            loadIronHolders: () => this.startIronHoldersLoad(),
            getHoldersGroup: () => this.holdersGroup,
            prepareObject: this.prepareThenHoldForMadeFiles(),
          });
        });
      case 'pillars_treasury':
        return this.triggerDeferredGroup('pillars_treasury', z, async () => {
          await Promise.all([this.loadAreaModule('pillars'), this.loadAreaModule('treasury')]);
          if (this.disposed) return;
          await runSerializedLiveBuild('pillars', () => this.buildPillarsArea());
          await runSerializedLiveBuild('treasury', () => this.buildTreasuryArea());
          const treasuryPropsP = dressWorldWithPropsInBrowser(this.root, {
            placements: WORLD_PROP_PLACEMENTS.filter((p) => p.propId !== 'canopic_jar'),
            isDisposed: () => this.disposed,
          }).then((dressed) => {
            if (dressed) this.disposables.push(dressed);
          });
          const jewelToolP = upgradeBlockoutToolsInBrowser(this.heroToolMeshes, {
            toolIds: ['jewel'],
            isDisposed: () => this.disposed,
          }).then((loaded) => {
            for (const item of loaded) this.disposables.push(item);
          });
          await Promise.all([this.pillarsUnit?.blenderReady, this.treasuryUnit?.blenderReady, treasuryPropsP, jewelToolP]);
          await Promise.all([
            this.prepareAndShowGroupTree(this.pillarsUnit?.group, '4'),
            this.prepareAndShowGroupTree(this.treasuryUnit?.group, '4a'),
            this.prepareGroupTree(this.heroToolMeshes.get('jewel')),
          ]);
        });
      case 'bridge_keyroom':
        // Last argument: a failed download here is tried again without end, door shut meanwhile (Ruling 538ml).
        return this.triggerDeferredGroup('bridge_keyroom', z, async () => {
          await Promise.all([
            this.loadAreaModule('pillars'),
            this.loadAreaModule('bridge'),
            this.loadAreaModule('keyroom'),
            this.loadAreaModule('mechanisms'),
          ]);
          if (this.disposed) return;
          if (!this.pillarsUnit) await runSerializedLiveBuild('pillars', () => this.buildPillarsArea());
          await runSerializedLiveBuild('bridge', () => this.buildBridgeArea());
          await runSerializedLiveBuild('keyroom', () => this.buildKeyroomArea());
          await waitResumableTasksIdle();
          const mechP = this.startMechanismsLoad();
          const keyToolP = upgradeBlockoutToolsInBrowser(this.toolMeshes, {
            toolIds: ['key'],
            isDisposed: () => this.disposed,
          }).then((loaded) => {
            for (const item of loaded) this.disposables.push(item);
            this.syncCrateToolsGate();
          });
          await Promise.all([this.bridgeUnit?.blenderReady, this.keyroomUnit?.blenderReady, mechP, keyToolP]);
          await Promise.all([
            this.prepareAndShowGroupTree(this.bridgeUnit?.group),
            this.prepareAndShowGroupTree(this.keyroomUnit?.group),
            this.prepareGroupTree(this.toolMeshes.get('key')),
          ]);
        }, true);
      case 'gallery_hall':
        return this.triggerDeferredGroup('gallery_hall', z, async () => {
          await Promise.all([this.loadAreaModule('gallery'), this.loadAreaModule('scorpion')]);
          if (this.disposed) return;
          if (!this.galleryUnit) await runSerializedLiveBuild('gallery', () => this.buildGalleryArea());
          await waitResumableTasksIdle();
          await this.galleryUnit?.loadHallAndBay1();
          await this.prepareGroupTree(this.galleryUnit?.group);
          this.galleryHallPrepared = true;
          await this.showGalleryOnceWhole();
        });
      case 'gallery_kings_near':
        return this.triggerDeferredGroup('gallery_kings_near', z, async () => {
          await Promise.all([this.loadAreaModule('gallery'), this.loadAreaModule('scorpion')]);
          if (this.disposed) return;
          if (!this.galleryUnit) await runSerializedLiveBuild('gallery', () => this.buildGalleryArea());
          await this.galleryUnit?.loadNearKings();
        });
      case 'gallery_kings_far':
        return this.triggerDeferredGroup('gallery_kings_far', z, async () => {
          await Promise.all([this.loadAreaModule('gallery'), this.loadAreaModule('scorpion')]);
          if (this.disposed) return;
          if (!this.galleryUnit) await runSerializedLiveBuild('gallery', () => this.buildGalleryArea());
          await this.galleryUnit?.loadFarKings();
          this.farKingsFullFilesOn = true;
          await this.showGalleryOnceWhole();
        });
      case 'gallery_scorpion':
        return this.triggerDeferredGroup('gallery_scorpion', z, async () => {
          await Promise.all([this.loadAreaModule('gallery'), this.loadAreaModule('scorpion')]);
          if (this.disposed) return;
          if (!this.galleryUnit) await runSerializedLiveBuild('gallery', () => this.buildGalleryArea());
          await this.scorpionRig?.startHeroLoad();
          await this.prepareAndShowGroupTree(this.scorpionRig?.root);
        });
      case 'burial':
        return this.triggerDeferredGroup('burial', z, async () => {
          await this.loadAreaModule('burial');
          if (this.disposed) return;
          await runSerializedLiveBuild('burial', () => this.buildBurialArea());
          await waitResumableTasksIdle();
          const burialPropsP = dressWorldWithPropsInBrowser(this.root, {
            placements: WORLD_PROP_PLACEMENTS.filter((p) => p.propId === 'canopic_jar'),
            isDisposed: () => this.disposed,
          }).then((dressed) => {
            if (dressed) this.disposables.push(dressed);
          });
          const maskToolP = upgradeBlockoutToolsInBrowser(this.toolMeshes, {
            toolIds: ['mask'],
            isDisposed: () => this.disposed,
          }).then((loaded) => {
            for (const item of loaded) this.disposables.push(item);
          });
          await Promise.all([
            this.burialUnit?.chamberReady,
            this.burialUnit?.mummyReady,
            this.burialUnit?.maskReady,
            burialPropsP,
            maskToolP,
          ]);
          await this.prepareGroupTree(this.toolMeshes.get('mask'));
          await this.prepareAndShowGroupTree(this.burialUnit?.group);
        });
      case 'escape':
        return this.triggerDeferredGroup('escape', z, async () => {
          await this.loadAreaModule('escape');
          if (this.disposed) return;
          if (!this.escapeUnit) await runSerializedLiveBuild('escape', () => this.buildEscapeArea());
          await waitResumableTasksIdle();
          await this.escapeUnit?.escapeReady;
          if (this.escapeUnit && !this.disposed) {
            this.escapeUnit.attachInPassWarmup(this.root);
            await waitResumableTasksIdle();
          }
        });
      default:
        return Promise.resolve();
    }
  }

  /**
   * True once both `escape` and `gallery_kings_far` deferred groups are loaded and ready (or in
   * eager/capture mode where assets are built synchronously). Gates `lift_mask` ->
   * `escape_burial_start` so escape can never begin with any `escape` asset or far-king statue
   * unloaded (Ruling 496f Mechanism 1, Ruling 538ep Task 2b).
   */
  isEscapeReady(): boolean {
    if (!this.deferInterior) return true;
    return (
      this.deferredGroups.get('escape')?.status.ready === true &&
      this.deferredGroups.get('gallery_kings_far')?.status.ready === true &&
      (this.escapeUnit?.isMapUploadQueueEmpty() ?? true)
    );
  }

  /**
   * Ensures the `escape` deferred group has started loading (idempotent), and once `escape` is
   * ready also ensures `gallery_kings_far` has started without altering the Ruling 498f load order.
   */
  ensureEscapeLoading(z: number | null = null): void {
    if (!this.deferInterior || this.disposed) return;
    void this.triggerGroupById('escape', z);
    if (this.deferredGroups.get('escape')?.status.ready === true) {
      void this.triggerGroupById('gallery_kings_far', z);
    }
  }

  static readonly WALK_PREFETCH_ORDER = [
    'ramp_corridors',
    'pillars_treasury',
    'bridge_keyroom',
    'gallery_hall',
    'gallery_kings_near',
    'gallery_scorpion',
    'burial',
    'escape',
    'gallery_kings_far',
  ] as const;

  /**
   * Starts a 2-worker walk-order prefetch queue immediately after first frame (idempotent):
   * - Stage 1 (Door 1): `ramp_corridors` solo so Door 1 gets 100% of the pipe.
   * - Stage 2 (Doors 2-4): 2 workers drain `pillars_treasury`, `bridge_keyroom`, `gallery_hall`,
   *   `gallery_kings_near` in order; `gallery_scorpion` starts in the same step as `gallery_hall` and
   *   `gallery_kings_near` because Door 4 waits for it too (Ruling 538pb item 1).
   * - Door 4, on its own (Ruling 538qd item 2): `gallery_kings_far` is asked for once `gallery_kings_near` has
   *   come; no later stage waits for it and none holds it back.
   * - Stage 3a (Door 5): `burial` follows.
   * - Stage 3b (Post-Door-5): `escape` (gated at `lift_mask`).
   */
  startPrefetchChain(): void {
    if (!this.deferInterior || this.prefetchChainStarted || this.disposed) return;
    if (typeof window === 'undefined') return;
    this.prefetchChainStarted = true;
    void (async () => {
      if (this.disposed) return;
      const delay = (ms: number): Promise<void> =>
        new Promise<void>((resolve) => {
          const timer = setTimeout(resolve, ms);
          if (typeof timer === 'object' && timer !== null && 'unref' in timer) {
            (timer as { unref?: () => void }).unref?.();
          }
        });
      const waitUpTo = (p: Promise<void>, ms: number): Promise<void> => {
        let timer: ReturnType<typeof setTimeout> | null = null;
        const timeout = new Promise<void>((resolve) => {
          timer = setTimeout(resolve, ms);
        });
        return Promise.race([p, timeout]).finally(() => {
          if (timer !== null) clearTimeout(timer);
        });
      };
      // Stage 1-2 (Doors 1-4): give ramp_corridors 6 s solo, overlap pillars_treasury until both
      // Door 1 and Door 2 are ready (~11 s), then give bridge_keyroom a 3 s head start before
      // gallery_hall and gallery_kings_near join so Doors 1-4 all clear cleanly ahead of a
      // non-stop 3.5 m/s walker (Ruling 498o). Keep pillars_treasury out of the first 2.0 s after
      // first camp frame on fast links (Ruling 538bc Cause 3) without delaying slower links where
      // ramp_corridors already exceeds 2.2 s.
      const campFirstWindowHold = delay(2200);
      const rampP = this.triggerGroupById('ramp_corridors', null);
      await Promise.all([waitUpTo(rampP, 6000), campFirstWindowHold]);
      if (this.disposed) return;
      const pillarsP = this.triggerGroupById('pillars_treasury', null);
      await Promise.all([rampP, pillarsP]);
      if (this.disposed) return;
      const bridgeP = this.triggerGroupById('bridge_keyroom', null);
      await waitUpTo(bridgeP, 3000);
      if (this.disposed) return;
      const galleryHallP = this.triggerGroupById('gallery_hall', null);
      const galleryNearP = this.triggerGroupById('gallery_kings_near', null);
      // Ruling 538qd item 2: the far kings are asked for on their own, once the near kings have come, and nothing
      // below waits for them or holds them back. A refused or late scorpion, burial chamber or escape can no
      // longer keep them from being asked (they stand before Door 4, which waits for them).
      void galleryNearP.then(() => (this.disposed ? undefined : this.triggerGroupById('gallery_kings_far', null)));
      // Ruling 538pb item 1 (538py): Door 4 waits for the scorpion too, so its download starts in the same
      // step as the hall's and the near kings', never after them.
      const galleryScorpionP = this.triggerGroupById('gallery_scorpion', null);
      await Promise.all([bridgeP, galleryHallP, galleryNearP, galleryScorpionP]);
      if (this.disposed) return;
      // Stage 3a (Door 5): pull burial right after the gallery's Door 4 groups.
      await this.triggerGroupById('burial', null);
      if (this.disposed) return;
      // Stage 3b (Post-Door-5): pull escape after the burial chamber (Ruling 498f). The far kings are already
      // asked for above (Ruling 538qd item 2); the last call below only makes sure of it.
      await this.triggerGroupById('escape', null);
      if (this.disposed) return;
      await this.triggerGroupById('gallery_kings_far', null);
    })();
  }

  /**
   * Pre-headset full-speed preparation: downloads and builds every deferred area
   * behind the Enter VR card without the desktop walk-order hold timers.
   * When the player enters VR early (`isInSession()` returns true), extra workers
   * wind down gracefully so only worker 0 loads one group at a time in walk order
   * with a frame yield between groups (Order 215).
   * Safe to call multiple times; `triggerGroupById` deduplicates each group.
   */
  async prepareAllAreasForHeadset(
    onProgress?: (fraction: number) => void,
    isInSession?: () => boolean,
    onCampReady?: () => Promise<void> | void,
    isEventBusy?: () => boolean,
  ): Promise<void> {
    if (!this.deferInterior || this.disposed) {
      if (!this.disposed && onCampReady) {
        await onCampReady();
      }
      onProgress?.(1);
      return;
    }
    this.prefetchChainStarted = true;
    await this.firstCampReady;
    if (this.disposed) return;

    const groups: readonly string[] = ['camp_extras', ...BlockoutSceneCore.WALK_PREFETCH_ORDER];
    const total = groups.length;
    let completed = 0;
    onProgress?.(0);

    // Order 390 + 402: When an early-entry `onCampReady` hook is supplied, load `camp_extras`
    // first solo so Dig Camp gets 100% of the pipe and Enter VR unlocks immediately; otherwise
    // launch all 6 parallel workers from index 0 behind the loading card.
    let nextIdx = 0;
    if (onCampReady) {
      const preEntryGroups = ['camp_extras'] as const;
      for (const id of preEntryGroups) {
        try {
          await this.triggerGroupById(id, null);
        } catch (err) {
          console.warn(`[prepare] group "${id}" failed during pre-headset prep:`, err);
        }
        if (this.disposed) return;
        completed += 1;
        onProgress?.(completed / total);
      }
      await onCampReady();
      if (this.disposed) return;
      nextIdx = preEntryGroups.length;
    }
    // Order 390 + 402: Once `onCampReady` unlocks Enter VR, use 1 worker in exact
    // WALK_PREFETCH_ORDER, yielding between groups and pausing while gameplay events play
    // (`isEventBusy`) so a deferred room build never lands on an active event frame.
    const workerCount =
      onCampReady || isInSession?.() ? 1 : Math.min(6, Math.max(1, total - nextIdx));
    const worker = async (workerId: number): Promise<void> => {
      while (!this.disposed) {
        if (workerId > 0 && isInSession?.()) return;
        const idx = nextIdx++;
        if (idx >= total) return;
        const id = groups[idx];
        // Wait out any active gameplay event before starting the next room's build.
        let eventWaitFrames = 0;
        while (isInSession?.() && isEventBusy?.() && !this.disposed && eventWaitFrames < 180) {
          eventWaitFrames += 1;
          await yieldAnimationFrame();
        }
        if (this.disposed) return;
        try {
          await this.triggerGroupById(id, null);
        } catch (err) {
          console.warn(`[prepare] group "${id}" failed during pre-headset prep:`, err);
        }
        completed += 1;
        onProgress?.(completed / total);
        if (onCampReady || isInSession?.()) {
          await yieldAnimationFrame();
          if (isInSession?.()) {
            await yieldAnimationFrame();
          }
        }
      }
    };

    await Promise.all(Array.from({ length: workerCount }, (_, i) => worker(i)));
    if (!this.disposed) {
      onProgress?.(1);
    }
  }

  /** Live-mode hook: ensures camp extras and walk-order prefetch chain are running (idempotent). */
  startPostFirstFrameAssets(walkerZ: number | null = null): void {
    if (!this.deferInterior) return;
    void this.startCampExtrasLoad(walkerZ);
    this.startPrefetchChain();
  }

  private earlierGroupsReady(targetId: string): boolean {
    for (const id of BlockoutSceneCore.WALK_PREFETCH_ORDER) {
      if (id === targetId) return true;
      if (this.deferredGroups.get(id)?.status.ready !== true) return false;
    }
    return true;
  }

  /**
   * Live-mode area-before-it preloader (Ruling 490z #3a): starts fetching each area's files
   * as soon as the walker enters the area before it, while keeping strict door-arrival priority
   * so later rooms never steal bandwidth from an unready earlier door at 10 Mbps.
   */
  ensureUnitsForZ(z: number): void {
    if (!this.deferInterior || !Number.isFinite(z)) return;
    // Area 1 Camp (z <= 54) -> fetch Area 2/3 Ramp & Corridors
    if (z <= 54.0) {
      this.startPostFirstFrameAssets(z);
      void this.triggerGroupById('ramp_corridors', z);
    }
    // Area 2 Tomb Front (z <= 30) -> fetch Area 4/5 Pillars & Treasury once Door 1 is ready
    if (z <= 30.0 && this.earlierGroupsReady('pillars_treasury')) {
      void this.triggerGroupById('pillars_treasury', z);
    }
    // Area 3 Ramp (z <= 12) -> fetch Area 5/6 Bridge & Key Room once Door 2 is ready
    if (z <= 12.0 && this.earlierGroupsReady('bridge_keyroom')) {
      void this.triggerGroupById('bridge_keyroom', z);
    }
    // Area 4 Pillars (z <= -18) -> fetch Area 7 Gallery South Door once Door 3 is ready
    if (z <= -18.0 && this.earlierGroupsReady('gallery_hall')) {
      void this.triggerGroupById('gallery_hall', z);
    }
    // Ruling 538pb item 1 (538py): Door 4 waits for the scorpion too, so it is asked for in the same step as
    // the hall (once Door 3 is ready), no later than the hall and the kings.
    if (z <= -18.0 && this.earlierGroupsReady('gallery_hall')) {
      void this.triggerGroupById('gallery_scorpion', z);
    }
    if (z <= -18.0 && this.earlierGroupsReady('gallery_kings_near')) {
      void this.triggerGroupById('gallery_kings_near', z);
    }
    // Ruling 538qd item 2: the far kings are asked for on their own once the near kings are ready (they stand
    // before Door 4); the burial chamber and the escape neither wait for them nor hold them back.
    if (z <= -18.0 && this.earlierGroupsReady('gallery_scorpion')) {
      void this.triggerGroupById('gallery_kings_far', z);
    }
    // Area 5/6 Bridge & Key Room (z <= -50) -> fetch Burial once Door 4's groups are ready
    if (z <= -50.0 && this.earlierGroupsReady('burial')) {
      void this.triggerGroupById('burial', z);
    }
    // Burial approach / Door 5 (z <= -95) -> start escape once burial is ready; only start
    // gallery_kings_far after escape is ready so small escape files never queue behind it.
    if (z <= -95.0 && this.deferredGroups.get('burial')?.status.ready === true) {
      void this.triggerGroupById('escape', z);
      if (this.deferredGroups.get('escape')?.status.ready === true) {
        void this.triggerGroupById('gallery_kings_far', z);
      }
    }
    // Inside Burial Chamber (z <= -103.5) -> always ensure escape is loading regardless of far kings
    if (z <= -103.5) {
      void this.triggerGroupById('escape', z);
    }
    // Order 397: Release GPU textures & geometries of distant areas the current place no longer needs.
    this.releaseUnusedAreasForZ(z);
  }

  /**
   * Order 397: Releases GPU resources (textures, geometries, materials) of areas left far behind
   * so a Quest browser tab never keeps all 10 areas resident simultaneously.
   * Safe for both forward descent (rebuilds on demand if the walker returns) and Escape (releases
   * flooded rooms permanently behind the runner while restoring Escape-path rooms ahead).
   */
  releaseUnusedAreasForZ(z: number, escapeActive: boolean = this.lastEscapeActive): string[] {
    if (!this.deferInterior || this.disposed || !Number.isFinite(z)) return [];
    const released: string[] = [];

    if (!escapeActive) {
      if (z <= -55.0 && this.releaseAreaUnit('1')) released.push('1');
      if (z <= -62.0 && this.releaseAreaUnit('4b')) released.push('4b');
      if (z <= -76.0) {
        if (this.releaseAreaUnit('2')) released.push('2');
        if (this.releaseAreaUnit('3')) released.push('3');
      }
      if (z <= -104.0 && this.releaseAreaUnit('4')) released.push('4');

      // On-demand restore if walker backtracks toward an earlier area
      if (z >= 25.0 && !this.campUnit) this.rebuildCampArea();
      if (z >= -10.0 && !this.frontUnit) this.rebuildFrontArea();
      if (z >= -20.0 && !this.rampUnit && this.loadedModules.ramp) this.buildRampArea();
      if (z >= -52.0 && !this.pillarsUnit && this.loadedModules.pillars) this.buildPillarsArea();
      if (z >= -48.0 && !this.treasuryUnit && this.loadedModules.treasury) this.buildTreasuryArea();
    } else {
      // During Escape (running from z=-114 toward +z): ensure ahead rooms are resident,
      // and permanently release flooded rooms behind the runner.
      // Order 424: Do NOT push rebuilt Escape-path rooms into synchronous prepareDeferredObject
      // (which stalled escape_burial_start for 14 s via engineWarmup.compileAsync); their
      // WebGLPrograms are already cached from the way in with constant global light counts,
      // and stepEscapeNightCanyonWarmup warms night-fog exterior variants incrementally.
      if (!this.campUnit) {
        this.rebuildCampArea();
      }
      if (!this.frontUnit) {
        this.rebuildFrontArea();
      }
      if (!this.pillarsUnit && this.loadedModules.pillars && z < -12.0) {
        this.buildPillarsArea();
        const g = this.areas.get('4')?.group;
        if (g) g.visible = true;
        const pad = this.deferredPointLightPads.get('4');
        if (pad) pad.visible = false;
      }
      if (!this.rampUnit && this.loadedModules.ramp && z >= -95.0 && z < 16.0) {
        this.buildRampArea();
        const g = this.areas.get('3')?.group;
        if (g) g.visible = true;
        this.syncRampSpotPlaceholder();
      }

      if (z >= -100.0 && this.releaseAreaUnit('8')) released.push('8');
      if (z >= -70.0 && this.releaseAreaUnit('7')) released.push('7');
      if (z >= -58.0 && this.releaseAreaUnit('6')) released.push('6');
      if (z >= -44.0 && this.releaseAreaUnit('5')) released.push('5');
      if (z >= -12.0 && this.releaseAreaUnit('4')) released.push('4');
      if (z >= 16.0 && this.releaseAreaUnit('3')) released.push('3');
    }

    return released;
  }

  private rebuildCampArea(): void {
    const area = this.areaById.get('1');
    if (!area || this.campUnit) return;
    const camp = buildCampUnit({
      seed: this.seed,
      onOpenCrateReady: () => this.onCampOpenCrateReady(),
    });
    // Order 424/434: Keep the preserved scene-global sun/sky lights in sceneGlobalLightsGroup
    // when present (removing the rebuilt duplicates from camp.group) so NUM_DIR_LIGHTS and
    // NUM_HEMI_LIGHTS stay strictly 1 each and nightSky's cached light refs stay live.
    for (const lightName of ['camp_sunset_sun', 'camp_open_sky']) {
      if (this.sceneGlobalLightsGroup.getObjectByName(lightName)) {
        const dup = camp.group.getObjectByName(lightName);
        if (dup) {
          const dirTarget = (dup as THREE.DirectionalLight).target;
          if (dirTarget && dirTarget.parent) {
            dirTarget.parent.remove(dirTarget);
          }
          dup.parent?.remove(dup);
        }
      }
    }
    (this as { campUnit: CampUnitResult }).campUnit = camp;
    this.disposables.push(camp);
    const meshes = markBuiltTree(camp.group, { areaId: area.id, unit: area.unit });
    const lights = collectLights(camp.group);
    this.replaceAreaEntry(area.id, camp.group, meshes, lights);
  }

  private rebuildFrontArea(): void {
    const area = this.areaById.get('2');
    if (!area || this.frontUnit) return;
    const front = buildFrontUnit({ seed: this.seed });
    (this as { frontUnit: FrontUnitResult }).frontUnit = front;
    this.disposables.push(front);
    const meshes = markBuiltTree(front.group, { areaId: area.id, unit: area.unit });
    const lights = collectLights(front.group);
    this.refs.tombDoorSlab = front.entrySlab;
    this.refs.tombDoorBaseY = front.entrySlab.position.y;
    this.replaceAreaEntry(area.id, front.group, meshes, lights);
  }

  private releaseAreaUnit(areaId: '1' | '2' | '3' | '4' | '4b' | '5' | '6' | '7' | '8'): boolean {
    const unitFieldMap = {
      '1': 'campUnit',
      '2': 'frontUnit',
      '3': 'rampUnit',
      '4': 'pillarsUnit',
      '4b': 'treasuryUnit',
      '5': 'bridgeUnit',
      '6': 'keyroomUnit',
      '7': 'galleryUnit',
      '8': 'burialUnit',
    } as const;
    const field = unitFieldMap[areaId];
    const self = this as unknown as Record<string, { dispose?: () => void; group?: THREE.Group } | undefined>;
    const unit = self[field];
    if (!unit) return false;

    const entry = this.areas.get(areaId);
    const areaGroup = entry?.group ?? unit.group;
    // Order 424: Preserve scene-global camp_sunset_sun (DirectionalLight, castShadow=true) and
    // camp_open_sky (HemisphereLight) when releasing Area 1 so Order 397 memory disposal never
    // mutates NUM_DIR_LIGHTS/NUM_DIR_LIGHT_SHADOWS/NUM_HEMI_LIGHTS mid-walk (eliminating the
    // 7 s bridge_near_ledge re-link storm and preserving Ruling 538kx Gallery B/C fill and
    // Job 494xg Escape nightSky crossfade).
    if (areaId === '1' && areaGroup) {
      if (!this.sceneGlobalLightsGroup.parent) {
        this.sceneGlobalLightsGroup.name = 'scene_global_lights_424';
        this.root.add(this.sceneGlobalLightsGroup);
      }
      for (const lightName of ['camp_sunset_sun', 'camp_open_sky']) {
        const lightObj = areaGroup.getObjectByName(lightName);
        if (lightObj && !this.sceneGlobalLightsGroup.getObjectByName(lightName)) {
          const dirTarget = (lightObj as THREE.DirectionalLight).target;
          if (dirTarget) {
            dirTarget.removeFromParent();
            this.sceneGlobalLightsGroup.add(dirTarget);
          }
          lightObj.removeFromParent();
          this.sceneGlobalLightsGroup.add(lightObj);
        }
      }
    }
    // Order 424: Re-enable the 0-intensity SpotLight placeholder when releasing Area 3 so
    // NUM_SPOT_LIGHTS remains strictly 1 across keyroom_unlocked and escape_tomb_front.
    if (areaId === '3' && this.rampSpotPlaceholder) {
      this.rampSpotPlaceholder.visible = true;
    }

    if (entry?.group?.parent) {
      entry.group.parent.remove(entry.group);
    } else if (unit.group?.parent) {
      unit.group.parent.remove(unit.group);
    }

    try {
      unit.dispose?.();
    } catch {
      // ignore disposal errors on partially loaded units
    }
    const idx = this.disposables.indexOf(unit as { dispose(): void });
    if (idx !== -1) this.disposables.splice(idx, 1);

    this.areas.delete(areaId);
    self[field] = undefined;
    return true;
  }

  /** Read-only status of live-mode deferred asset groups (empty array in eager/capture mode). */
  getDeferredLoadStatus(): DeferredLoadGroupStatus[] {
    return [...this.deferredGroups.values()].map((e) => ({ ...e.status }));
  }

  private isPillarsFarDoorWaiting(): boolean {
    const api = this.pillarsUnit as PillarsFarDoorWaitingApi | undefined;
    if (typeof api?.isFarDoorWaitingForNextSection === 'function') {
      return api.isFarDoorWaitingForNextSection();
    }
    return this.pillarsFarDoorWaiting;
  }

  /**
   * Updates the in-world door-grinding cue (Ruling 490z #3b / 538eu part A): after 0.3 s of any remaining hold,
   * shows falling sand dust from the lintel with subtle stone-grinding shudder and one line in
   * the existing pickup-message floating-word style (no fade, no spinner, no progress bar).
   */
  private updateDoorHoldCue(floorY: number, viewerZ?: number): void {
    const hold = this.activeDoorHold;
    const showCue = Boolean(hold && hold.elapsedMs >= 300);
    if (!showCue || !hold) {
      if (this.doorHoldCueSprite) this.doorHoldCueSprite.visible = false;
      if (this.doorHoldDustPoints) this.doorHoldDustPoints.visible = false;
      this.doorHoldDustMade?.hide();
      return;
    }

    const tS = hold.elapsedMs * 0.001;
    const gateZ = hold.spec.gateZ;
    const isPillarsFarDoorLeafHold =
      hold.spec.id === 'door3_bridge_keyroom' && gateZ > -53.0;
    const isDoor4GallerySlabHold = hold.spec.id === 'door4_gallery_south';
    const isClosedDoorSlabHold = isPillarsFarDoorLeafHold || isDoor4GallerySlabHold;
    // Place closed-door hold cues in front of their physical slabs at stereo reading distance
    // (Pillars far leaves at z = -52.8 -> -53.35; Key Room exit slab at z = -70.15 -> -70.02),
    // rendered cleanly over the shut stone (depthTest: false) so neither eye sees slab occlusion.
    const cueZ = isPillarsFarDoorLeafHold
      ? -53.35
      : isDoor4GallerySlabHold
        ? -70.02
        : gateZ - 0.85;
    const shudderX = Math.sin(tS * 44.0) * 0.012;

    if (!this.doorHoldCueSprite) {
      const sprite = createFloatingWordSprite(
        {
          thing: 'torch',
          kind: 'take',
          text: 'Stone door grinding — stand clear',
          worldPosition: [0, floorY + 1.55, cueZ],
          atReadingDistance: true,
          strongShadow: true,
          style: MESSAGE_VISUAL_STYLE,
          opacity: 1,
        },
        this.deferInterior ? { canvasScale: LIVE_MESSAGE_CANVAS_SCALE } : undefined,
      );
      sprite.name = 'door_hold_grinding_cue';
      sprite.userData = {
        ...sprite.userData,
        unit: 'hands',
        partId: 'hands.pickup-messages',
        isStandIn: true,
        standin: true,
      };
      this.doorHoldCueBaseScale = [sprite.scale.x, sprite.scale.y];
      this.doorHoldCueSprite = sprite;
      this.messagesGroup.add(sprite);
    }
    this.doorHoldCueSprite.visible = true;
    this.doorHoldCueSprite.position.set(shudderX * 0.4, floorY + 1.55, cueZ);
    this.doorHoldCueSprite.renderOrder = isClosedDoorSlabHold ? 20 : 0;
    if (this.doorHoldCueBaseScale) {
      const distToSprite =
        isClosedDoorSlabHold && typeof viewerZ === 'number'
          ? Math.max(0.35, viewerZ - cueZ)
          : 0.85;
      const scaleFactor = isClosedDoorSlabHold
        ? Math.max(0.35, Math.min(1, distToSprite / 1.05))
        : 1;
      this.doorHoldCueSprite.scale.set(
        this.doorHoldCueBaseScale[0] * scaleFactor,
        this.doorHoldCueBaseScale[1] * scaleFactor,
        1,
      );
    }
    if (this.doorHoldCueSprite.material instanceof THREE.SpriteMaterial) {
      // Gentle continuous breathing pulse (0.80–1.00) keeps the cue alive and
      // readable across 50–84 s slow-link waits without ever fading out or
      // reading as frozen/finished (Ruling 538fe).
      this.doorHoldCueSprite.material.opacity = isClosedDoorSlabHold
        ? 0.90 + 0.10 * Math.sin(tS * 2.2)
        : 1;
      this.doorHoldCueSprite.material.depthTest = !isClosedDoorSlabHold;
    }

    // Falling lintel dust motes (deterministic, zero extra textures)
    const COUNT = 28;
    if (!this.doorHoldDustPoints) {
      const geo = new THREE.BufferGeometry();
      const pos = new Float32Array(COUNT * 3);
      const seeds = new Float32Array(COUNT * 3);
      for (let i = 0; i < COUNT; i++) {
        const s1 = ((i * 37 + 11) % 97) / 97;
        const s2 = ((i * 53 + 23) % 89) / 89;
        const s3 = ((i * 71 + 7) % 83) / 83;
        seeds[i * 3 + 0] = (s1 - 0.5) * 1.9; // lateral spread across doorway
        seeds[i * 3 + 1] = s2; // initial vertical phase
        seeds[i * 3 + 2] = (s3 - 0.5) * 0.35; // depth jitter near threshold
      }
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const mat = new THREE.PointsMaterial({
        color: 0xd8bd8a,
        size: 0.055,
        sizeAttenuation: true,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
      });
      const pts = new THREE.Points(geo, mat);
      pts.name = 'door_hold_lintel_dust';
      pts.frustumCulled = false;
      this.doorHoldDustSeeds = seeds;
      this.doorHoldDustPoints = pts;
      this.root.add(pts);
      this.disposables.push(geo, mat);
    }
    const pts = this.doorHoldDustPoints;
    const seeds = this.doorHoldDustSeeds!;
    const attr = pts.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    for (let i = 0; i < COUNT; i++) {
      const x0 = seeds[i * 3 + 0];
      const phase = (seeds[i * 3 + 1] + tS * (0.55 + (i % 5) * 0.08)) % 1.0;
      const z0 = seeds[i * 3 + 2];
      arr[i * 3 + 0] = x0 + shudderX + Math.sin(tS * 3.1 + i) * 0.03;
      arr[i * 3 + 1] = floorY + 2.55 - phase * 2.45;
      arr[i * 3 + 2] = isPillarsFarDoorLeafHold
        ? -52.88 + z0 * 0.35
        : isDoor4GallerySlabHold
          ? -69.98 + z0 * 0.35
          : gateZ - 0.38 + z0;
    }
    attr.needsUpdate = true;
    // Drawn with the made card once it has loaded; until then the points made in code stand (a flagged stand-in).
    this.doorHoldDustMade?.show(arr);
    pts.visible = !this.doorHoldDustMade;
    // Ruling 538pa: in live play, while a made file is refused, nothing made in code is drawn in its place, so
    // the points do not stand for a refused card; the door stays shut and the line above it still says why.
    if (this.holdsForRefusedMadeFile()) pts.visible = false;
  }

  /**
   * Safety-net door hold for live mode: if the walker tries to cross one of the 5 architectural
   * thresholds before its deferred group(s) are ready, gently hold at the threshold and record
   * hold duration. Costs 0 ms whenever every group finishes ahead of arrival.
   */
  clampWalkerZForDoorHolds(prevZ: number, nextZ: number, dtMs: number): number {
    if (!this.deferInterior || !Number.isFinite(nextZ)) return nextZ;
    let clamped = nextZ;
    let heldSpec: DoorHoldSpec | null = null;
    for (const spec of DOOR_HOLD_SPECS) {
      if (clamped < spec.gateZ && prevZ >= spec.gateZ - 0.06) {
        const allReady = spec.requiredGroups.every((id) => this.deferredGroups.get(id)?.status.ready === true);
        if (!allReady) {
          clamped = spec.gateZ;
          heldSpec = spec;
          const stat = this.doorHoldStats.get(spec.id);
          if (stat) {
            stat.holdMs = Math.round((stat.holdMs + Math.max(0, dtMs)) * 100) / 100;
            stat.holdTicks += 1;
          }
          for (const id of spec.requiredGroups) {
            void this.triggerGroupById(id, clamped);
          }
          break;
        }
      }
    }
    if (!heldSpec && this.isPillarsFarDoorWaiting() && clamped <= PILLARS_FAR_DOOR_CUE_NEAR_Z && clamped >= -53.5) {
      heldSpec = PILLARS_FAR_DOOR_HOLD_SPEC;
      const stat = this.doorHoldStats.get(heldSpec.id);
      if (stat) {
        stat.holdMs = Math.round((stat.holdMs + Math.max(0, dtMs)) * 100) / 100;
        stat.holdTicks += 1;
      }
      for (const id of heldSpec.requiredGroups) {
        void this.triggerGroupById(id, clamped);
      }
    }
    const doorFloorY = clamped > 0 ? 0.0 : -3.4;
    if (heldSpec) {
      flushPendingResumableTasks();
      if (this.activeDoorHold && this.activeDoorHold.spec.id === heldSpec.id) {
        this.activeDoorHold.elapsedMs += Math.max(0, dtMs);
      } else {
        this.activeDoorHold = { spec: heldSpec, elapsedMs: Math.max(0, dtMs) };
      }
      this.updateDoorHoldCue(doorFloorY, clamped);
    } else if (this.activeDoorHold) {
      this.activeDoorHold = null;
      this.updateDoorHoldCue(doorFloorY, clamped);
    }
    return clamped;
  }

  /** Read-only hold time stats for the 5 safety-net doors. */
  getDoorHoldStats(): DoorHoldStat[] {
    return [...this.doorHoldStats.values()].map((s) => ({ ...s }));
  }

  /** True while the walker is held at a closed door waiting on the next section (Ruling 538sn). */
  isDoorHeld(): boolean {
    return this.activeDoorHold !== null;
  }

  /** Resolves once every currently-triggered deferred group has finished loading. */
  async waitForTriggeredDeferredLoads(): Promise<void> {
    const pending = [...this.deferredGroups.values()]
      .map((e) => e.promise)
      .filter((p): p is Promise<void> => p !== null);
    await Promise.all(pending);
  }

  private buildIronHolders(): void {
    for (const h of IRON_TORCH_HOLDERS) {
      const variant: TorchHolderVariant = h.isDoorSealHolder
        ? 'stake'
        : h.id.includes('sarcophagus')
          ? 'standing'
          : 'wall';
      const holder = buildTorchHolderMesh({
        seed: this.seed,
        materials: this.handsMaterials,
        variant,
      });
      this.disposables.push(holder);
      this.torchHolderAssets.push(holder);

      holder.root.name = h.id;
      holder.root.position.set(h.position[0], h.position[1], h.position[2]);
      if (variant === 'wall') {
        // Wall backplate faces +Z in local space; orient left-side holders (+X into walkway) and right-side holders (-X)
        holder.root.rotation.y = h.position[0] < 0 ? Math.PI / 2 : -Math.PI / 2;
      }
      markBuiltTree(holder.root, {
        areaId: h.areaId,
        unit: 'hands',
        holderId: h.id,
        holderAreaUnit: h.unit,
      });
      this.holdersGroup.add(holder.root);
    }
  }

  private buildBuiltToolsAndHands(): void {
    const sharedOpts = { seed: this.seed, materials: this.handsMaterials };

    const torch = buildPitchTorch(sharedOpts);
    const prybar = buildPryBar(sharedOpts);
    const disc = buildSunDisc(sharedOpts);
    const brush = buildExplorerBrush(sharedOpts);
    const key = buildBronzeKey(sharedOpts);
    const mask = buildGoldMask(sharedOpts);
    const handsPair = buildExplorerHandsPair({
      ...sharedOpts,
      deferMpfbLoad: this.deferInterior,
      handMapDetail: this.figureTier === 'film' ? 'film' : 'playable',
    });

    (this as { torchAsset: TorchAsset }).torchAsset = torch;
    (this as { carriedLight: THREE.PointLight }).carriedLight = torch.light;
    (this as { handsPair: ExplorerHandsPair }).handsPair = handsPair;
    (this as { handsRig: ExplorerHandsPair }).handsRig = handsPair;

    this.disposables.push(torch, prybar, disc, brush, key, mask, handsPair);

    // Start torch flame/light off until synced with ToolSystemState
    torch.update(0, false);

    const builtTools: Array<{ id: ToolId; root: THREE.Group }> = [
      { id: 'torch', root: torch.root },
      { id: 'prybar', root: prybar.root },
      { id: 'disc', root: disc.root },
      { id: 'brush', root: brush.root },
      { id: 'key', root: key.root },
      { id: 'mask', root: mask.root },
    ];

    for (const entry of builtTools) {
      const p = INITIAL_TOOL_POSITIONS[entry.id];
      entry.root.position.set(p[0], p[1], p[2]);
      if (entry.id === 'torch' || entry.id === 'prybar' || entry.id === 'disc') {
        const rot = CRATE_TOOL_ROTATIONS[entry.id];
        entry.root.rotation.set(rot[0], rot[1], rot[2], 'YXZ');
      }
      entry.root.name = `tool_${entry.id}`;
      const isCrateTool = entry.id === 'torch' || entry.id === 'prybar' || entry.id === 'disc';
      if (isCrateTool) {
        entry.root.visible = true;
        if (!this.isCampOpenCrateReady()) {
          this.setCrateToolGateHidden(entry.root, true);
        }
      } else {
        entry.root.visible = false;
      }
      markBuiltTree(entry.root, { unit: 'hands', toolId: entry.id });
      this.toolsGroup.add(entry.root);
      this.toolMeshes.set(entry.id, entry.root);
      this.heroToolMeshes.set(entry.id, entry.root);
    }

    // 494sq: Treasury gold scorpion jewel hand mount (no code stand-in mesh; upgraded to Blender GLB + PBR maps).
    const jewelRoot = new THREE.Group();
    jewelRoot.name = 'tool_jewel';
    jewelRoot.visible = false;
    markBuiltTree(jewelRoot, { unit: 'hands', toolId: 'jewel' });
    this.toolsGroup.add(jewelRoot);
    (this as { jewelMesh: THREE.Group }).jewelMesh = jewelRoot;
    this.heroToolMeshes.set('jewel', jewelRoot);

    // First-person explorer hands pair (hidden in world-origin space until mounted to camera/view)
    handsPair.root.visible = false;
    markBuiltTree(handsPair.root, { unit: 'hands' });
    this.handsGroup.add(handsPair.root);

    // Ruling 538gl / 538gi Option B: single unlit opaque light-blocker quad behind the 7->6 doorway (z = -70.2).
    // Fits behind Gallery's south end wall (front face z = -70.32, back z = -70.02, opening x in [-0.5, 0.5], y in [-3.5, -1.495])
    // with >= 0.25 m margin on all four sides, facing -Z (Burial side), hidden on desktop and whenever keyroom is drawn.
    const blockerGeo = new THREE.PlaneGeometry(1.6, 2.6);
    const blockerMat = new THREE.MeshBasicMaterial({
      color: HEADSET_FAR_ROOM_BLOCKER_HEX,
      fog: false,
      toneMapped: false,
      side: THREE.FrontSide,
    });
    blockerMat.name = 'burial_far_doorway_blocker_mat';
    const blockerMesh = new THREE.Mesh(blockerGeo, blockerMat);
    blockerMesh.name = 'burial_far_doorway_blocker';
    blockerMesh.position.set(0, -2.45, HEADSET_FAR_ROOM_BLOCKER_Z);
    blockerMesh.rotation.y = Math.PI;
    blockerMesh.visible = false;
    blockerMesh.castShadow = false;
    blockerMesh.receiveShadow = false;
    blockerMesh.userData = {
      partId: 'burial.far-doorway-blocker',
    };
    syncStandInFlags(blockerMesh);
    this.root.add(blockerMesh);
    this.farDoorwayBlocker = blockerMesh;
    this.disposables.push(blockerGeo, blockerMat);

    if (this.deferInterior) {
      // Live mode: heroTools, worldProps, exteriorHorizon, and mechanisms start after the first camp frame
      // (startPostFirstFrameAssets) or when the walker approaches interior rooms (ensureUnitsForZ).
      return;
    }

    // Upgrade torch, prybar, solar disc, hand brush, key, mask, and treasury jewel to Blender-built hero GLBs in browser environments
    (this as { heroToolsReady: Promise<LoadedHeroTool[]> }).heroToolsReady =
      upgradeBlockoutToolsInBrowser(this.heroToolMeshes, {
        isDisposed: () => this.disposed,
      }).then(async (loaded) => {
        for (const item of loaded) this.disposables.push(item);
        this.syncCrateToolsGate();
        // Stills wait on heroToolsReady (src/main.ts), so the entry ramp and forged iron torch holders join here.
        if (!this.rampUnit && !this.disposed) {
          await this.loadAreaModule('ramp');
          if (!this.disposed) this.buildRampArea();
        }
        await Promise.all([this.rampUnit?.bakedReady, this.startIronHoldersLoad()]);
        return loaded;
      });

    // Dress Dig Camp (map table), Treasury (floor/ledge), and Burial Chamber (dais corners) with Blender props
    (this as { worldPropsReady: Promise<DressedWorldProps | null> }).worldPropsReady =
      dressWorldWithPropsInBrowser(this.root, {
        isDisposed: () => this.disposed,
      }).then((dressed) => {
        if (dressed) this.disposables.push(dressed);
        return dressed;
      });

    // Order 434: Mount distant mesas on a dedicated exteriorHorizonGroup on this.root so
    // Order 397 releasing campUnit at z <= -55 never strips them before the night Escape.
    // Culled indoors through applyRoomCulling alongside camp/front.
    this.exteriorHorizonGroup.name = 'exterior_horizon_group_434';
    if (!this.exteriorHorizonGroup.parent) {
      this.root.add(this.exteriorHorizonGroup);
    }
    (this as { exteriorHorizonReady: Promise<LoadedExteriorHorizonAsset | null> }).exteriorHorizonReady =
      mountExteriorHorizonInBrowser(this.exteriorHorizonGroup).then((loaded) => {
        if (loaded) {
          if (this.disposed) {
            loaded.dispose();
            return null;
          }
          this.disposables.push(loaded);
        }
        return loaded;
      });

    // Upgrade interactive doors, keyroom gears/counterweight, tomb key, and standing braziers in browser environments
    this.startMechanismsLoad();
  }

  private lastEscapeActive = false;
  private lastMaskLifted = false;

  /**
   * Draws only the rooms that can be seen from the eye position (src/scene/roomCulling.ts).  Lights are never
   * switched; with `enabled` false every room is drawn.
   */
  applyRoomCulling(
    eye: readonly [number, number, number],
    enabled = true,
    gates: CullGates = {},
    camera?: CullCameraLike,
  ): RoomVisibility {
    const groups: Partial<Record<CullRoomId, THREE.Object3D>> = {};
    for (const id of CULL_ROOM_IDS) {
      const area = this.areas.get(CULL_ROOM_AREA_ID[id]);
      if (area) groups[id] = area.group;
    }
    const result = applyRoomVisibility(groups, eye, enabled, gates, camera, this.farDoorwayBlocker);
    if (this.exteriorHorizonGroup.children.length > 0) {
      setSubtreeDrawn(
        this.exteriorHorizonGroup,
        !enabled || result.visible.includes('camp') || result.visible.includes('front'),
      );
    }
    this.burialUnit?.setFireViewer(
      enabled ? eye : null,
      enabled ? camera : null,
      enabled ? gates.headsetBurialEscapeEyes : null,
      gates,
    );
    if (!gates.localRoomOnly) {
      this.burialUnit?.syncEscapeTextures(
        eye[2],
        this.lastEscapeActive,
        result.visible.includes('burial'),
        Boolean(gates.tombDoorShut),
      );
    }
    return result;
  }

  /** Uploads at most ONE queued Burial texture per drawn frame on walk-back (Ruling 538jf). */
  pumpBurialEscapeTextureUpload(renderer: Pick<THREE.WebGLRenderer, 'initTexture'> | null | undefined): boolean {
    return this.burialUnit?.pumpEscapeTextureUpload(renderer) ?? false;
  }

  syncHeroMechanisms(): void {
    this.mechanismsSync();
  }

  private buildColliderHelpers(): void {
    const wallMat = new THREE.MeshBasicMaterial({ color: 0x00cc88, wireframe: true });
    this.disposables.push(wallMat);
    for (const c of this.colliders) {
      if (c.category !== 'wall' && c.category !== 'obstacle') continue;
      const geom = new THREE.BoxGeometry(c.size[0], c.size[1], c.size[2]);
      this.disposables.push(geom);
      const mesh = new THREE.Mesh(geom, wallMat);
      mesh.position.set(c.centre[0], c.centre[1], c.centre[2]);
      mesh.rotation.y = c.turnYRad;
      mesh.name = `col_${c.id}`;
      mesh.userData = {
        colliderHelper: true,
      };
      this.colliderHelpersGroup.add(mesh);
    }
  }

  private computeStats(): void {
    let meshes = 0;
    let triangles = 0;
    let lights = 0;
    const seenTextures = new Set<THREE.Texture>();
    const collectTex = (t: unknown) => {
      if (t instanceof THREE.Texture) seenTextures.add(t);
    };

    this.root.traverse((obj) => {
      if (obj === this.colliderHelpersGroup || obj.userData?.colliderHelper === true) return;
      if (obj instanceof THREE.Mesh) {
        meshes += 1;
        const g = obj.geometry;
        let baseTris = 0;
        if (g.index) baseTris = Math.floor(g.index.count / 3);
        else if (g.attributes.position) baseTris = Math.floor(g.attributes.position.count / 3);
        triangles += obj instanceof THREE.InstancedMesh ? baseTris * obj.count : baseTris;

        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (!m) continue;
          const anyMat = m as unknown as Record<string, unknown>;
          collectTex(anyMat.map);
          collectTex(anyMat.normalMap);
          collectTex(anyMat.bumpMap);
          collectTex(anyMat.roughnessMap);
          collectTex(anyMat.metalnessMap);
          collectTex(anyMat.emissiveMap);
        }
      } else if (obj instanceof THREE.Light) {
        lights += 1;
      }
    });

    let textureBytes = 0;
    for (const tex of seenTextures) {
      const img = tex.image as { width?: number; height?: number } | undefined;
      const w = img?.width ?? 0;
      const h = img?.height ?? 0;
      textureBytes += Math.ceil((w * h * 4 * 4) / 3);
    }

    this.stats.meshes = meshes;
    this.stats.triangles = triangles;
    this.stats.textureMb = Number((textureBytes / (1024 * 1024)).toFixed(3));
    this.stats.lights = lights;
  }

  /**
   * Returns a deterministic summary of all 12 units (`camp`, `front`, `ramp`, `pillars`,
   * `treasury`, `bridge`, `keyroom`, `gallery`, `burial`, `escape`, `scorpion`, `hands`)
   * reporting mesh counts and how many remain staging in code (stand-ins).
   */
  getPhase4Summary(): Phase4SceneSummary {
    const tallyUnit = (unit: AllUnitId): UnitStandInSummary => {
      let totalMeshes = 0;
      let builtMeshes = 0;
      let standInMeshes = 0;
      this.root.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        if (obj.userData?.colliderHelper === true) return;
        if (obj.userData?.unit !== unit) return;
        totalMeshes += 1;
        if (obj.userData?.standin === true || obj.userData?.isStandIn === true) {
          standInMeshes += 1;
        } else {
          builtMeshes += 1;
        }
      });
      return { unit, totalMeshes, builtMeshes, standInMeshes };
    };

    const units = {} as Record<AllUnitId, UnitStandInSummary>;
    let totalMeshes = 0;
    let totalStandInMeshes = 0;
    let allUnitsZeroStandIns = true;

    for (const unit of ALL_UNIT_IDS) {
      const s = tallyUnit(unit);
      units[unit] = s;
      totalMeshes += s.totalMeshes;
      totalStandInMeshes += s.standInMeshes;
      if (s.builtMeshes === 0 || s.standInMeshes > 0) {
        allUnitsZeroStandIns = false;
      }
    }

    return {
      seed: this.seed,
      units,
      totalMeshes,
      totalStandInMeshes,
      allUnitsZeroStandIns,
    };
  }

  private standInsDiagnosticActive = false;
  private savedMaterials = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
  private savedSpriteMaterials = new Map<THREE.Sprite, THREE.SpriteMaterial>();
  private savedPointsMaterials = new Map<THREE.Points, THREE.Material | THREE.Material[]>();
  private standInDiagMat: THREE.MeshBasicMaterial | null = null;
  private builtDiagMat: THREE.MeshBasicMaterial | null = null;
  private hiddenOverlayDiagMat: THREE.MeshBasicMaterial | null = null;
  private standInSpriteDiagMat: THREE.SpriteMaterial | null = null;
  private builtSpriteDiagMat: THREE.SpriteMaterial | null = null;
  private hiddenOverlaySpriteDiagMat: THREE.SpriteMaterial | null = null;
  private standInPointsDiagMat: THREE.PointsMaterial | null = null;
  private builtPointsDiagMat: THREE.PointsMaterial | null = null;

  /**
   * Ruling 530c: detects transparent non-depth-writing additive glow/air overlay volumes
   * (and transparent non-depth-writing sprites) so the opaque stand-in pass swaps them to
   * a shared non-drawing material (`material.visible = false`) instead of an opaque quad
   * without ever mutating `Object3D.visible`.
   */
  private isAdditiveOverlayMaterial(
    mat: THREE.Material | THREE.Material[] | null | undefined,
    isSprite = false,
  ): boolean {
    if (!mat) return false;
    const list = Array.isArray(mat) ? mat : [mat];
    if (list.length === 0) return false;
    return list.every((m) => {
      if (!m || m.transparent !== true || m.depthWrite !== false) return false;
      return isSprite ? true : m.blending === THREE.AdditiveBlending;
    });
  }

  setShowColliders(visible: boolean): void {
    this.colliderHelpersGroup.visible = visible;
  }

  /**
   * Toggles the `standins` diagnostic view: highlights every staging-in-code stand-in mesh or sprite
   * (`userData.isStandIn === true`) in flat magenta and renders built parts
   * and loaded Blender assets in dark charcoal. Transparent additive glow/air overlays are swapped
   * to a shared non-drawing material (`material.visible = false`) so they do not occlude solid geometry.
   */
  setStandInsDiagnostic(enabled: boolean): void {
    if (enabled === this.standInsDiagnosticActive) return;
    this.standInsDiagnosticActive = enabled;
    if (enabled) {
      if (!this.standInDiagMat) {
        this.standInDiagMat = new THREE.MeshBasicMaterial({ color: 0xff008c });
        this.disposables.push(this.standInDiagMat);
      }
      if (!this.builtDiagMat) {
        this.builtDiagMat = new THREE.MeshBasicMaterial({ color: 0x0d0d0d });
        this.disposables.push(this.builtDiagMat);
      }
      if (!this.hiddenOverlayDiagMat) {
        this.hiddenOverlayDiagMat = new THREE.MeshBasicMaterial({ color: 0x000000, visible: false });
        this.disposables.push(this.hiddenOverlayDiagMat);
      }
      if (!this.standInSpriteDiagMat) {
        this.standInSpriteDiagMat = new THREE.SpriteMaterial({ color: 0xff008c });
        this.disposables.push(this.standInSpriteDiagMat);
      }
      if (!this.builtSpriteDiagMat) {
        this.builtSpriteDiagMat = new THREE.SpriteMaterial({ color: 0x0d0d0d });
        this.disposables.push(this.builtSpriteDiagMat);
      }
      if (!this.hiddenOverlaySpriteDiagMat) {
        this.hiddenOverlaySpriteDiagMat = new THREE.SpriteMaterial({ color: 0x000000, visible: false });
        this.disposables.push(this.hiddenOverlaySpriteDiagMat);
      }
      if (!this.standInPointsDiagMat) {
        this.standInPointsDiagMat = new THREE.PointsMaterial({
          color: 0xff008c,
          size: 2,
          sizeAttenuation: false,
          transparent: false,
          blending: THREE.NormalBlending,
        });
        this.disposables.push(this.standInPointsDiagMat);
      }
      if (!this.builtPointsDiagMat) {
        this.builtPointsDiagMat = new THREE.PointsMaterial({
          color: 0x0d0d0d,
          size: 2,
          sizeAttenuation: false,
          transparent: false,
          blending: THREE.NormalBlending,
        });
        this.disposables.push(this.builtPointsDiagMat);
      }
      this.savedMaterials.clear();
      this.savedSpriteMaterials.clear();
      this.savedPointsMaterials.clear();
      syncStandInFlags(this.root, this.colliderHelpersGroup);
      this.root.traverse((obj) => {
        if (obj === this.colliderHelpersGroup || obj.userData?.colliderHelper === true) return;
        const isStandIn = obj.userData?.isStandIn === true || obj.userData?.standin === true;
        if (obj instanceof THREE.Mesh) {
          this.savedMaterials.set(obj, obj.material);
          if (this.isAdditiveOverlayMaterial(obj.material, false)) {
            obj.material = this.hiddenOverlayDiagMat!;
          } else {
            obj.material = isStandIn ? this.standInDiagMat! : this.builtDiagMat!;
          }
        } else if (obj instanceof THREE.Sprite) {
          this.savedSpriteMaterials.set(obj, obj.material);
          if (this.isAdditiveOverlayMaterial(obj.material, true)) {
            obj.material = this.hiddenOverlaySpriteDiagMat!;
          } else {
            obj.material = isStandIn ? this.standInSpriteDiagMat! : this.builtSpriteDiagMat!;
          }
        } else if (obj instanceof THREE.Points) {
          this.savedPointsMaterials.set(obj, obj.material);
          obj.material = isStandIn ? this.standInPointsDiagMat! : this.builtPointsDiagMat!;
        }
      });
    } else {
      for (const [mesh, mat] of this.savedMaterials.entries()) {
        mesh.material = mat;
      }
      this.savedMaterials.clear();
      for (const [sprite, mat] of this.savedSpriteMaterials.entries()) {
        sprite.material = mat;
      }
      this.savedSpriteMaterials.clear();
      for (const [points, mat] of this.savedPointsMaterials.entries()) {
        points.material = mat;
      }
      this.savedPointsMaterials.clear();
    }
  }

  isStandInsDiagnosticActive(): boolean {
    return this.standInsDiagnosticActive;
  }

  /**
   * Temporarily swaps every mesh/sprite material to a deterministic 12-bit RGB ID
   * (4 bits per channel, step 17/255) per unique `(unit, part)` stand-in key and pure black
   * for non-stand-ins, returning the ID table and a restore callback.
   *
   * Ruling 530c:
   * - Skips `syncStandInFlags` when `standInsDiagnosticActive` is already true (so untextured
   *   `builtDiagMat` never poisons built meshes into stand-ins).
   * - In the default opaque pass (`overlaysOnly: false`), transparent additive glow/air overlays
   *   use a shared non-drawing material (`material.visible = false`).
   * - In the overlay pass (`overlaysOnly: true`), only additive overlay stand-ins are drawn in ID
   *   colours and everything else uses the non-drawing material, measuring union screen coverage.
   */
  applyStandInIdMaterials(options?: { overlaysOnly?: boolean; scene?: THREE.Object3D }): {
    entries: Array<{ id: number; unit: string; part: string }>;
    restore: () => void;
  } {
    const overlaysOnly = options?.overlaysOnly === true;
    const traverseRoot = options?.scene ?? this.root;
    if (!this.standInsDiagnosticActive) {
      syncStandInFlags(this.root, this.colliderHelpersGroup);
    }
    const savedMeshes = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
    const savedSprites = new Map<THREE.Sprite, THREE.SpriteMaterial>();
    const savedPoints = new Map<THREE.Points, THREE.Material | THREE.Material[]>();
    const savedLines = new Map<THREE.Line, THREE.Material | THREE.Material[]>();
    const tempMaterials: THREE.Material[] = [];

    const blackMeshMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
    const blackMeshBackMat = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.BackSide });
    const blackMeshDoubleMat = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide });
    const blackSpriteMat = new THREE.SpriteMaterial({ color: 0x000000 });
    const hiddenMeshMat = new THREE.MeshBasicMaterial({ color: 0x000000, visible: false });
    const hiddenSpriteMat = new THREE.SpriteMaterial({ color: 0x000000, visible: false });
    const hiddenPointsMat = new THREE.PointsMaterial({ color: 0x000000, visible: false });
    const blackPointsMat = new THREE.PointsMaterial({
      color: 0x000000,
      size: 2,
      sizeAttenuation: false,
      transparent: false,
      blending: THREE.NormalBlending,
    });
    const blackLineMat = new THREE.LineBasicMaterial({ color: 0x000000 });
    const hiddenLineMat = new THREE.LineBasicMaterial({ color: 0x000000, visible: false });
    tempMaterials.push(
      blackMeshMat,
      blackMeshBackMat,
      blackMeshDoubleMat,
      blackSpriteMat,
      hiddenMeshMat,
      hiddenSpriteMat,
      hiddenPointsMat,
      blackPointsMat,
      blackLineMat,
      hiddenLineMat,
    );

    const blackMeshFor = (origMat: THREE.Material | THREE.Material[]): THREE.MeshBasicMaterial => {
      const m = Array.isArray(origMat) ? origMat[0] : origMat;
      if (m?.side === THREE.BackSide) return blackMeshBackMat;
      if (m?.side === THREE.DoubleSide) return blackMeshDoubleMat;
      return blackMeshMat;
    };

    const keyToId = new Map<string, number>();
    const entries: Array<{ id: number; unit: string; part: string }> = [];
    const idMeshMats = new Map<number, THREE.MeshBasicMaterial>();
    const idSpriteMats = new Map<number, THREE.SpriteMaterial>();
    const idPointsMats = new Map<number, THREE.PointsMaterial>();

    const getId = (unit: string, part: string): number => {
      const key = `${unit}\0${part}`;
      const existing = keyToId.get(key);
      if (existing !== undefined) return existing;
      const id = entries.length + 1;
      if (id >= 4095) return 4095;
      keyToId.set(key, id);
      entries.push({ id, unit, part });
      const r = ((id >> 8) & 0xf) * 17;
      const g = ((id >> 4) & 0xf) * 17;
      const b = (id & 0xf) * 17;
      const hex = (r << 16) | (g << 8) | b;
      const meshMat = new THREE.MeshBasicMaterial({ color: hex });
      const spriteMat = new THREE.SpriteMaterial({ color: hex });
      const pointsMat = new THREE.PointsMaterial({
        color: hex,
        size: 2,
        sizeAttenuation: false,
        transparent: false,
        blending: THREE.NormalBlending,
      });
      idMeshMats.set(id, meshMat);
      idSpriteMats.set(id, spriteMat);
      idPointsMats.set(id, pointsMat);
      tempMaterials.push(meshMat, spriteMat, pointsMat);
      return id;
    };

    const visit = (obj: THREE.Object3D, unitHint: string, partHint: string): void => {
      if (obj === this.colliderHelpersGroup || obj.userData?.colliderHelper === true) return;
      const nextUnit =
        typeof obj.userData?.unit === 'string' && obj.userData.unit.length > 0
          ? obj.userData.unit
          : unitHint;
      const nextPart =
        typeof obj.userData?.partId === 'string' && obj.userData.partId.length > 0
          ? obj.userData.partId
          : partHint;

      const isStandIn = obj.userData?.isStandIn === true || obj.userData?.standin === true;
      if (obj instanceof THREE.Mesh) {
        savedMeshes.set(obj, obj.material);
        const origMat = this.standInsDiagnosticActive
          ? (this.savedMaterials.get(obj) ?? obj.material)
          : obj.material;
        const isOverlay = this.isAdditiveOverlayMaterial(origMat, false);
        if (overlaysOnly) {
          if (isOverlay && isStandIn) {
            const partLabel =
              nextPart ||
              (typeof obj.userData?.kingId === 'string' && obj.userData.kingId) ||
              (typeof obj.userData?.part === 'string' && obj.userData.part) ||
              (obj.name && obj.name.length > 0 ? obj.name : '') ||
              (obj.parent?.name && obj.parent.name.length > 0 ? obj.parent.name : 'unnamed');
            obj.material = idMeshMats.get(getId(nextUnit, partLabel))!;
          } else {
            obj.material = hiddenMeshMat;
          }
        } else if (isOverlay) {
          obj.material = hiddenMeshMat;
        } else if (isStandIn) {
          const partLabel =
            nextPart ||
            (typeof obj.userData?.kingId === 'string' && obj.userData.kingId) ||
            (typeof obj.userData?.part === 'string' && obj.userData.part) ||
            (obj.name && obj.name.length > 0 ? obj.name : '') ||
            (obj.parent?.name && obj.parent.name.length > 0 ? obj.parent.name : 'unnamed');
          obj.material = idMeshMats.get(getId(nextUnit, partLabel))!;
        } else {
          obj.material = blackMeshFor(origMat);
        }
      } else if (obj instanceof THREE.Sprite) {
        savedSprites.set(obj, obj.material);
        const origMat = this.standInsDiagnosticActive
          ? (this.savedSpriteMaterials.get(obj) ?? obj.material)
          : obj.material;
        const isOverlay = this.isAdditiveOverlayMaterial(origMat, true);
        if (overlaysOnly) {
          if (isOverlay && isStandIn) {
            const partLabel =
              nextPart ||
              (typeof obj.userData?.part === 'string' && obj.userData.part) ||
              (obj.name && obj.name.length > 0 ? obj.name : '') ||
              (obj.parent?.name && obj.parent.name.length > 0 ? obj.parent.name : 'unnamed');
            obj.material = idSpriteMats.get(getId(nextUnit, partLabel))!;
          } else {
            obj.material = hiddenSpriteMat;
          }
        } else if (isOverlay) {
          obj.material = hiddenSpriteMat;
        } else if (isStandIn) {
          const partLabel =
            nextPart ||
            (typeof obj.userData?.part === 'string' && obj.userData.part) ||
            (obj.name && obj.name.length > 0 ? obj.name : '') ||
            (obj.parent?.name && obj.parent.name.length > 0 ? obj.parent.name : 'unnamed');
          obj.material = idSpriteMats.get(getId(nextUnit, partLabel))!;
        } else {
          obj.material = blackSpriteMat;
        }
      } else if (obj instanceof THREE.Points) {
        savedPoints.set(obj, obj.material);
        const isOverlay = this.isAdditiveOverlayMaterial(obj.material, false);
        if (overlaysOnly) {
          obj.material = hiddenPointsMat;
        } else if (isOverlay) {
          obj.material = hiddenPointsMat;
        } else if (isStandIn) {
          const partLabel =
            nextPart ||
            (typeof obj.userData?.part === 'string' && obj.userData.part) ||
            (obj.name && obj.name.length > 0 ? obj.name : '') ||
            (obj.parent?.name && obj.parent.name.length > 0 ? obj.parent.name : 'unnamed');
          obj.material = idPointsMats.get(getId(nextUnit, partLabel))!;
        } else {
          obj.material = blackPointsMat;
        }
      } else if (obj instanceof THREE.Line) {
        savedLines.set(obj, obj.material);
        const isOverlay = this.isAdditiveOverlayMaterial(obj.material, false);
        if (overlaysOnly || isOverlay) {
          obj.material = hiddenLineMat;
        } else {
          obj.material = blackLineMat;
        }
      }

      for (const child of obj.children) {
        visit(child, nextUnit, nextPart);
      }
    };

    visit(traverseRoot, 'world', '');

    return {
      entries,
      restore: () => {
        for (const [mesh, mat] of savedMeshes.entries()) {
          mesh.material = mat;
        }
        for (const [sprite, mat] of savedSprites.entries()) {
          sprite.material = mat;
        }
        for (const [points, mat] of savedPoints.entries()) {
          points.material = mat;
        }
        for (const [line, mat] of savedLines.entries()) {
          line.material = mat;
        }
        for (const m of tempMaterials) {
          m.dispose();
        }
      },
    };
  }

  meshInventory(): MeshInventoryRow[] {
    if (!this.standInsDiagnosticActive) {
      syncStandInFlags(this.root, this.colliderHelpersGroup);
    }
    return collectMeshInventory(this.root, this.colliderHelpersGroup);
  }

  /**
   * Lists every visible mesh/sprite flagged `standin` / `isStandIn` whose world bounds
   * intersect the given camera's view frustum, grouped by unit and part name.
   *
   * Ruling 530c:
   * - Skips `syncStandInFlags` when `standInsDiagnosticActive` is true so diagnostic
   *   materials never re-flag built meshes as stand-ins.
   * - Overlay stand-ins stay in `totalVisibleMeshes` and `parts`, and are also listed
   *   in `overlays` with their object name and inherited partId.
   */
  standinsInView(camera: THREE.Camera): {
    totalVisibleMeshes: number;
    parts: Array<{ unit: string; part: string; meshes: number }>;
    overlays: Array<{ name: string; unit: string; part: string }>;
  } {
    if (!this.standInsDiagnosticActive) {
      syncStandInFlags(this.root, this.colliderHelpersGroup);
    }
    camera.updateMatrixWorld(true);
    const projScreenMatrix = new THREE.Matrix4().multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse,
    );
    const frustum = new THREE.Frustum().setFromProjectionMatrix(projScreenMatrix);
    const box = new THREE.Box3();
    const counts = new Map<string, { unit: string; part: string; meshes: number }>();
    const overlays: Array<{ name: string; unit: string; part: string }> = [];
    let totalVisibleMeshes = 0;

    const visit = (obj: THREE.Object3D, unitHint: string): void => {
      if (!obj.visible) return;
      if (obj === this.colliderHelpersGroup || obj.userData?.colliderHelper === true) return;
      const nextUnit =
        typeof obj.userData?.unit === 'string' && obj.userData.unit.length > 0
          ? obj.userData.unit
          : unitHint;

      const isStandIn = obj.userData?.isStandIn === true || obj.userData?.standin === true;
      if (isStandIn && (obj instanceof THREE.Mesh || obj instanceof THREE.Sprite)) {
        box.setFromObject(obj);
        if (!box.isEmpty() && frustum.intersectsBox(box)) {
          totalVisibleMeshes += 1;
          const partLabel =
            (typeof obj.userData?.partId === 'string' && obj.userData.partId) ||
            (typeof obj.userData?.kingId === 'string' && obj.userData.kingId) ||
            (typeof obj.userData?.part === 'string' && obj.userData.part) ||
            (obj.name && obj.name.length > 0 ? obj.name : '') ||
            (obj.parent?.name && obj.parent.name.length > 0 ? obj.parent.name : 'unnamed');
          const key = `${nextUnit}:${partLabel}`;
          const prev = counts.get(key);
          if (prev) prev.meshes += 1;
          else counts.set(key, { unit: nextUnit, part: partLabel, meshes: 1 });

          const isSprite = obj instanceof THREE.Sprite;
          const origMat = this.standInsDiagnosticActive
            ? (isSprite
                ? (this.savedSpriteMaterials.get(obj) ?? obj.material)
                : (this.savedMaterials.get(obj) ?? obj.material))
            : obj.material;
          if (this.isAdditiveOverlayMaterial(origMat, isSprite)) {
            overlays.push({
              name: obj.name || obj.parent?.name || 'unnamed',
              unit: nextUnit,
              part: partLabel,
            });
          }
        }
      }

      for (const child of obj.children) {
        visit(child, nextUnit);
      }
    };

    this.root.updateMatrixWorld(true);
    visit(this.root, 'world');

    const parts = [...counts.values()].sort(
      (a, b) => b.meshes - a.meshes || a.unit.localeCompare(b.unit) || a.part.localeCompare(b.part),
    );
    return { totalVisibleMeshes, parts, overlays };
  }

  /** Switch lighting for the message reading test (bright sunlit camp vs dark unlit tomb entry). */
  setReadingTestLighting(mode: 'default' | 'bright' | 'dark'): void {
    if (mode === 'bright') {
      if (this.hemiLight) this.hemiLight.intensity = this.hemiBaseIntensity * 1.4;
      if (this.sunLight) this.sunLight.intensity = this.sunBaseIntensity * 1.35;
      this.rampUnit?.setDaylightStrength(1.0);
    } else if (mode === 'dark') {
      if (this.hemiLight) this.hemiLight.intensity = 0.06;
      if (this.sunLight) this.sunLight.intensity = 0.04;
      this.rampUnit?.setDaylightStrength(0.0);
    } else {
      if (this.hemiLight) this.hemiLight.intensity = this.hemiBaseIntensity;
      if (this.sunLight) this.sunLight.intensity = this.sunBaseIntensity;
      this.rampUnit?.setDaylightStrength(1.0);
    }
    this.syncRampSpotPlaceholder();
  }

  /**
   * Ruling 538nr: live play's scene time is the walk tick. The engine calls this before every live
   * `syncFromMechanisms`, and `step(tick, dt)` once for each new tick, so the units' fires, lights and small life
   * run in hand play as on the film frame, and the same ticks give the same pixels. No wall clock is read.
   * `null` hands the time back to the film's own calls (`step`, `syncFromWalkState`).
   */
  setLiveSceneTick(tick: number | null, dt = 1 / 60): void {
    this.liveSceneTime = tick !== null;
    if (tick !== null) this.simTimeS = Number.isFinite(tick) && Number.isFinite(dt) ? tick * dt : 0;
  }

  /** Advance deterministic time-based animation on all 10 world units and carried torch. */
  step(tick: number, dt = 1 / 60): void {
    const t = Number.isFinite(tick) && Number.isFinite(dt) ? tick * dt : 0;
    this.simTimeS = t;
    this.campUnit?.update(t);
    this.frontUnit?.update(t);
    this.rampUnit?.update(t);
    this.syncRampSpotPlaceholder();
    this.pillarsUnit?.update(t);
    this.treasuryUnit?.update(t);
    this.bridgeUnit?.update(t);
    this.keyroomUnit?.update(t);
    this.burialUnit?.update(t);
    this.escapeUnit?.update(t);
    this.torchAsset.update(t, this.lastTorchLit);
  }

  /** Returns true once `camp_open_crate.glb` has settled (loaded, failed, or aborted; true outside browser). */
  isOpenCrateReady(): boolean {
    return this.campUnit ? this.campUnit.isOpenCrateLoaded() : true;
  }

  /** 494sn: true once the tool's made GLB model is mounted and drawn (true outside browser). */
  isToolModelDrawn(id: ToolId): boolean {
    if (typeof window === 'undefined' || typeof fetch !== 'function') return true;
    return isHeroToolDrawn(this.toolMeshes.get(id));
  }

  private isCampOpenCrateReady(): boolean {
    return this.isOpenCrateReady();
  }

  /**
   * Hides or restores only the non-light visual descendants (meshes/sprites/points) of a crate tool
   * without ever toggling `.visible` on any `THREE.Light` or on any ancestor of `torch_carried_light`
   * (Ruling 505m(1)).
   */
  private setCrateToolGateHidden(root: THREE.Object3D, hidden: boolean): void {
    root.visible = true;
    root.traverse((obj) => {
      if ((obj as THREE.Light).isLight) return;
      if ((obj as THREE.Mesh).isMesh || (obj as THREE.Sprite).isSprite || (obj as THREE.Points).isPoints) {
        if (hidden) {
          if (obj.visible) {
            obj.userData.__crateGateHidden = true;
            obj.visible = false;
          }
        } else if (obj.userData.__crateGateHidden) {
          delete obj.userData.__crateGateHidden;
          obj.visible = true;
        }
      }
    });
  }

  private syncCrateToolsGate(): void {
    if (this.disposed) return;
    const ready = this.isCampOpenCrateReady();
    for (const id of ['torch', 'prybar', 'disc'] as const) {
      if (!this.crateToolAtCrate.get(id)) continue;
      const obj = this.toolMeshes.get(id);
      if (!obj) continue;
      this.setCrateToolGateHidden(obj, !ready);
    }
  }

  private onCampOpenCrateReady(): void {
    this.syncCrateToolsGate();
    this.syncWorldMessages(this.lastMessages);
  }

  /** Sync visible built tool models from ToolSystemState. */
  syncTools(tools: ToolSystemState): void {
    const leftMount = this.handsPair.left.toolMount;
    const rightMount = this.handsPair.right.toolMount;
    const handsAttached = this.handsPair.root.visible;
    const crateReady = this.isCampOpenCrateReady();
    for (const id of ALL_TOOL_IDS) {
      const obj = this.toolMeshes.get(id);
      if (!obj) continue;
      const state = tools.inventory[id];
      const isCrateTool = id === 'torch' || id === 'prybar' || id === 'disc';
      if (isCrateTool) {
        this.crateToolAtCrate.set(id, state.location === 'camp_crate');
      }
      const inHand = state.location === 'main_hand' || state.location === 'other_hand';
      if (inHand && handsAttached) {
        if (isCrateTool) this.setCrateToolGateHidden(obj, false);
        const targetMount = state.location === 'other_hand' ? leftMount : rightMount;
        if (obj.parent !== targetMount) {
          targetMount.add(obj);
          if (id === 'torch') {
            obj.position.set(0, -0.08, 0);
            obj.rotation.set(-0.20, 0.0, 0.08, 'XYZ');
          } else if (id === 'prybar') {
            obj.position.set(0, -0.06, 0);
            obj.rotation.set(-0.24, -0.35, -0.10, 'XYZ');
          } else if (id === 'brush') {
            obj.position.set(0, 0, 0);
            obj.rotation.set(-0.22, -0.28, -0.08, 'XYZ');
          } else {
            obj.position.set(0, 0, 0);
            obj.rotation.set(0, 0, 0, 'XYZ');
          }
        }
        obj.visible = true;
        continue;
      }
      if (obj.parent === leftMount || obj.parent === rightMount) {
        this.toolsGroup.add(obj);
      }
      const pos = tools.positions[id];
      const discSlabDropM =
        id === 'disc' && state.location === 'door_slab_embedded' && this.refs.tombDoorSlab
          ? Math.max(0, this.refs.tombDoorBaseY - this.refs.tombDoorSlab.position.y)
          : 0;
      obj.position.set(pos[0], pos[1] - discSlabDropM, pos[2]);
      if (state.location === 'camp_crate' && isCrateTool) {
        const rot = CRATE_TOOL_ROTATIONS[id];
        obj.rotation.set(rot[0], rot[1], rot[2], 'YXZ');
      } else if (state.location === 'ground' && id === 'prybar') {
        restPrybarOnFloor(obj, floorHeightAt(pos[0], pos[2]));
      } else {
        obj.rotation.set(0, 0, 0, 'XYZ');
      }
      if (isCrateTool && state.location === 'camp_crate' && !crateReady) {
        this.setCrateToolGateHidden(obj, true);
        continue;
      }
      if (isCrateTool) {
        this.setCrateToolGateHidden(obj, false);
      }
      obj.visible =
        state.location === 'camp_crate' ||
        state.location === 'ground' ||
        state.location === 'door_seal_holder' ||
        (id === 'torch' && state.location === 'rides_at' && tools.torchHolderId !== null) ||
        (state.location === 'door_slab_embedded' && discSlabDropM < 1.2);
    }
    this.lastTorchLit = tools.inventory.torch.lit;
    this.torchAsset.update(this.simTimeS, this.lastTorchLit);
    this.syncJewelInHand(this.treasuryJewelTaken, tools);
    syncWaistGearTransform(
      this.waistGearGroup,
      this.handsPair.root,
      tools.walkerPos ? { x: tools.walkerPos[0], y: tools.walkerPos[1], z: tools.walkerPos[2] } : null,
    );
    this.burialUnit?.setMaskTaken(this.lastMaskLifted, tools.inventory.mask.location === 'sarcophagus');
  }

  /** 494sq: mount or detach the taken Treasury gold scorpion jewel on the player's hand mount. */
  syncJewelInHand(taken: boolean, tools?: ToolSystemState): void {
    this.treasuryJewelTaken = taken;
    const jewel = this.jewelMesh;
    if (!jewel) return;
    if (taken) {
      ensureHeroToolUpgradedInBrowser('jewel', jewel, () => this.disposed);
    }
    const leftMount = this.handsPair.left.toolMount;
    const rightMount = this.handsPair.right.toolMount;
    if (taken && this.handsPair.root.visible) {
      const mainOccupied = tools
        ? ALL_TOOL_IDS.some((id) => tools.inventory[id].location === 'main_hand')
        : false;
      const otherOccupied = tools
        ? ALL_TOOL_IDS.some((id) => tools.inventory[id].location === 'other_hand')
        : false;
      const targetMount = !mainOccupied ? rightMount : !otherOccupied ? leftMount : rightMount;
      if (jewel.parent !== targetMount) {
        targetMount.add(jewel);
        jewel.position.set(0, 0, 0);
        jewel.rotation.set(0, 0, 0, 'XYZ');
      }
      jewel.visible = true;
      return;
    }
    if (jewel.parent === leftMount || jewel.parent === rightMount) {
      this.toolsGroup.add(jewel);
    }
    jewel.visible = false;
  }

  /** Convenience helper to sync mechanisms, tools, and time-stepped unit animations from a FullWalkState. */
  syncFromWalkState(
    state: FullWalkState,
    messages?: readonly WorldMessagePlacement[],
  ): void {
    this.liveSceneTime = false;
    this.simTimeS = state.elapsedSeconds;
    const msgs = messages ?? [...state.tools.activeMessages, ...state.tools.doorSealMessages];
    this.syncFromMechanisms(state.mechanisms, msgs);
    this.syncTools(state.tools);
    syncWaistGearTransform(this.waistGearGroup, this.handsPair.root, state.walker);
    this.step(state.tick, 1 / (state.tickHz || 60));
  }

  /**
   * Job 494zb: the unfold out of the rest bay and the flinch at a hit, posed once for the state that asks for them.
   * A pose only: no number of the game state is written. True when one was posed (the sync that posed it poses
   * nothing else in that call).
   */
  private scorpionPoseEvent(m: MechanismState, rig: ScorpionRig): boolean {
    const ud = rig.root.userData;
    if (ud.syncDefeatedFall) {
      rig.resetToRest();
      ud.syncDefeatedFall = false;
      ud.syncEmerged = false;
      ud.syncAction = 'rest';
      ud.syncHitsTaken = 0;
    }
    if (!ud.syncEmerged) {
      rig.setAction({ action: 'emerge', targetXZ: [m.scorpionPosition[0], m.scorpionPosition[2]] });
      for (let i = 0; i < 240; i++) rig.advancePose();
      ud.syncEmerged = true;
      ud.syncAction = 'emerge';
      ud.syncHitsTaken = m.scorpionHitsTaken;
      return true;
    }
    if (m.scorpionHitsTaken > ((ud.syncHitsTaken as number | undefined) ?? 0)) {
      rig.setAction({ action: 'flinch' });
      for (let i = 0; i < 12; i++) rig.advancePose();
      ud.syncHitsTaken = m.scorpionHitsTaken;
      ud.syncAction = 'flinch';
      return true;
    }
    return false;
  }

  /**
   * Job 494zb: the giant scorpion's own walk, one step for one game tick. Called by the tick loop of a session
   * (the desktop keys have `DesktopEncounter.stepCreature` for the same), never by a draw: `syncFromMechanisms`
   * only shows the state. Warded by a lit torch it backs away (Ruling 538na); with the ward over it walks back to
   * `SCORPION_FIGHT_POS` (Ruling 538sh / 494tp). The rig's own speeds are kept: one pose a tick, as before at one
   * sync a tick. So the same ticks leave the scorpion at the same place however the drawn frames fall.
   */
  stepScorpionTick(m: MechanismState, scorpionWarded: boolean): void {
    const rig = this.scorpionRig;
    if (!rig || !this.refs.scorpionMesh || !m.scorpionEmerged || m.scorpionDefeated) return;
    // The unfold or the flinch is a pose only and does not use up the tick: whether a draw's sync posed it before
    // this tick or this tick poses it itself, the walk steps the same.
    this.scorpionPoseEvent(m, rig);
    const action = scorpionWarded
      ? 'back_away'
      : Math.hypot(m.scorpionPosition[0] - SCORPION_FIGHT_POS[0], m.scorpionPosition[2] - SCORPION_FIGHT_POS[2]) >= 0.1
        ? 'walk'
        : null;
    if (!action) return;
    if (rig.root.userData.syncAction !== action) {
      rig.setAction({ action });
      rig.root.userData.syncAction = action;
    }
    rig.advancePose();
    m.scorpionPosition = [rig.bodyGroup.position.x, rig.bodyGroup.position.y, rig.bodyGroup.position.z];
  }

  /** Sync every mechanism mesh, collider, and floating world-space message from deterministic simulation state. */
  syncFromMechanisms(
    m: MechanismState,
    messages: readonly WorldMessagePlacement[] = [],
    articulatedDesktop = false,
    scorpionWarded = false,
  ): void {
    this.lastEscapeActive = m.escapeActive === true;
    // Area 1 (camp): the loose map lies where the walk has it, or goes with the hand that holds it
    this.campUnit?.setMap(m.campMapLocation, m.campMapPosition, m.campMapYaw);
    this.campUnit?.setCrateLids(m.campCrateLidsOpen);

    // Area 2 (front): tomb door slab (and parented sealSocket) grinds 3.2 m down into floor
    // In deferred live mode, keep the physical slab shut until ramp_corridors is ready (no empty doorway).
    if (this.refs.tombDoorSlab) {
      const door1Ready = this.isGroupReady('ramp_corridors');
      const openProgress = door1Ready ? m.tombDoorOpenProgress : 0;
      this.refs.tombDoorSlab.position.y = this.refs.tombDoorBaseY - openProgress * 3.2;
    }
    this.frontUnit?.setDoorSealBrushed(m.doorSealBrushed);

    // Area 3 (ramp): brazier + wall torches, trap stone, and doorway daylight
    if (this.rampUnit) {
      this.rampUnit.setFiresLit(
        [
          m.rampBrazierLit,
          m.rampWallTorchesLit[0],
          m.rampWallTorchesLit[1],
          m.rampWallTorchesLit[2],
        ],
        this.simTimeS,
      );
      this.rampUnit.setTrapPressed(m.dartStonePressed ? 1 : 0);
      // The darts fly from the moment the trap fired. A view set up with the darts spent and no walk behind it
      // (no time of firing) shows them long struck in the far wall, not caught in flight.
      this.rampUnit.setDartsFired(
        m.dartsFired ? (m.rampDartsFiredAtS ?? RAMP_DARTS_LONG_STRUCK_AT_S) : null,
      );
      // Small scorpions: gone into the wall foot once the walker's light has reached them. A view set up with the
      // wall torch over them already burning (no walk behind it) shows them long gone, not caught mid-run.
      this.rampUnit.setCreaturesScattered(
        m.rampSmallCreaturesScattered || m.rampWallTorchesLit[0],
        m.rampSmallCreaturesScattered ? undefined : RAMP_CREATURES_LONG_GONE_S,
      );
      this.rampUnit.setDaylightStrength(m.escapeActive ? 0.0 : (m.tombDoorOpenProgress > 0.05 ? 1.0 : 0.2));
      this.syncRampSpotPlaceholder();
    }
    this.syncRampSpotPlaceholder();

    // Area 4 (pillars): oil troughs, reflected sun beam, far door leaves, mirrors, and escape night
    const door3Ready = this.isGroupReady('bridge_keyroom');
    const farDoorWaiting = m.pillarsFarDoorOpenProgress > 0 && !door3Ready;
    this.pillarsFarDoorWaiting = farDoorWaiting;
    if (this.pillarsUnit) {
      this.pillarsUnit.setTroughsLit(m.pillarsOilLit);
      this.pillarsUnit.setTroughFireProgress(m.pillarsOilFireProgress);
      this.pillarsUnit.setBeamActive(m.sunBeamHitsSeal);
      this.pillarsUnit.setBeamLegs(pillarsBeamLegs(m.mirrorsAligned));
      this.pillarsUnit.setFarDoorOpen(door3Ready ? m.pillarsFarDoorOpenProgress : 0);
      (this.pillarsUnit as PillarsFarDoorWaitingApi).setFarDoorWaitingForNextSection?.(farDoorWaiting);
      for (let i = 0; i < 4; i++) {
        this.pillarsUnit.setMirrorAngle(i, m.mirrorsAligned[i] ? pillarsMirrorAlignedYaw(i) : 0);
      }
      this.pillarsUnit.setEscapeNight(m.escapeActive);
      this.pillarsUnit.setSmallScorpionsScattered(pillarsSmallScorpionsScattered(m));
    }
    if (!farDoorWaiting && this.activeDoorHold?.spec.id === 'door3_bridge_keyroom' && this.activeDoorHold.spec.gateZ > -53.0) {
      this.activeDoorHold = null;
      this.updateDoorHoldCue(-3.4);
    }

    // Area 4a (treasury): hero chest lid, scorpion jewel visibility, brushed relief wall & light-scattered creatures
    if (this.treasuryUnit) {
      this.treasuryUnit.setChestOpen(m.treasuryChestOpened ? 1 : 0);
      this.treasuryUnit.setJewelTaken(m.treasuryJewelTaken);
      this.treasuryUnit.setWallBrushed(m.treasuryWallBrushed);
      this.treasuryUnit.setCreaturesScattered(m.treasurySmallCreaturesScattered);
    }
    this.syncJewelInHand(m.treasuryJewelTaken);

    // Area 5 (bridge): breakable deck deployment & escape collapse, pendulum blades, and fires
    if (this.bridgeUnit) {
      this.bridgeUnit.breakableDeck.setDeployed(m.bridgeSwingProgress);
      const plankCount = this.bridgeUnit.breakableDeck.planks.length;
      for (let i = 0; i < plankCount; i++) {
        const broken = m.escapeActive && i < m.escapeBridgeSegmentsBroken;
        this.bridgeUnit.breakableDeck.breakPlank(i, broken ? 1 : 0);
      }
      for (let i = 0; i < this.bridgeUnit.blades.length; i++) {
        this.bridgeUnit.blades[i].setDropped(m.bladeFallen[i] ? 1 : 0);
      }
      this.bridgeUnit.setFiresLit(
        bridgeFiresLitFlags(m.bridgeOilBasinLit, m.bridgeGutterFireProgress, m.bridgeFarBowlsLit),
        this.simTimeS,
      );
      this.bridgeUnit.setSmallScorpionsScattered(bridgeSmallScorpionsScattered(m));
    }

    // Area 6 (keyroom): spiked ceiling descent, slab doors, key pickup, and wall torches
    if (this.keyroomUnit) {
      this.keyroomUnit.setCeilingHeight(
        KEYROOM_SPIKED_CEILING.restUndersideY - m.keyRoomCeilingDropM,
      );
      const door4Ready =
        this.isGroupReady('gallery_hall') &&
        this.isGroupReady('gallery_kings_near') &&
        this.isGroupReady('gallery_kings_far') &&
        this.isGroupReady('gallery_scorpion');
      const door4Dt = Math.max(0, Math.min(0.1, this.simTimeS - this.door4ExitHoldTimeS));
      this.door4ExitHoldTimeS = this.simTimeS;
      const targetExitDrop = keyRoomExitDoorDropProgress(m);
      if (!door4Ready) {
        this.door4ExitWasHeld = true;
        this.door4ExitHoldProgress = 1;
      } else if (this.door4ExitWasHeld && this.door4ExitHoldProgress > targetExitDrop) {
        this.door4ExitHoldProgress = Math.max(
          targetExitDrop,
          this.door4ExitHoldProgress - (door4Dt > 0 ? door4Dt : 1 / 60) / 3.0,
        );
        if (this.door4ExitHoldProgress <= targetExitDrop) {
          this.door4ExitWasHeld = false;
        }
      } else {
        this.door4ExitWasHeld = false;
        this.door4ExitHoldProgress = targetExitDrop;
      }
      this.keyroomUnit.setDoorDrop(
        m.keyRoomDoorDropProgress,
        this.door4ExitHoldProgress,
      );
      this.keyroomUnit.setKeyTaken(m.keyTaken);
      this.keyroomUnit.setTorchesLit(m.keyRoomWallTorchesLit);
      // Optional call: a test double of the Key Room unit may carry no small creatures (door4-kings-far-hold).
      this.keyroomUnit.setCreaturesScattered?.(
        m.keyRoomSmallCreaturesScattered,
        m.keyRoomSmallCreaturesScatteredAtS >= 0 ? m.keyRoomSmallCreaturesScatteredAtS : undefined,
      );
    }
    this.mechanismsSync();

    // Area 7 (gallery + scorpion): wall torches, light-scattered small scorpions, and articulated scorpion
    if (this.galleryUnit) {
      this.galleryUnit.setSmallScorpionsScattered(m.gallerySmallScorpionsScattered, this.simTimeS);
      // Live play (Ruling 538nr): the hall's fire and small life follow the scene time; its made light keeps the
      // held time it had in play before (0), so it is not worked out again on every tick.
      this.galleryUnit.setLitTorches(m.galleryTorchesLit, this.simTimeS, this.liveSceneTime ? 0 : this.simTimeS);
    }
    if (this.refs.scorpionMesh && !articulatedDesktop) {
      const rig = this.scorpionRig;
      const syncShadow = (): void => {
        const shadow = rig?.root.getObjectByName('scorpion_contact_shadow');
        if (shadow) {
          shadow.position.x = m.scorpionPosition[0];
          shadow.position.z = m.scorpionPosition[2];
          shadow.rotation.y = this.refs.scorpionMesh!.rotation.y;
        }
      };
      if (m.scorpionDefeated && rig) {
        if (!rig.root.userData.syncDefeatedFall || Math.abs(this.refs.scorpionMesh.rotation.z) < 0.01) {
          if (!rig.root.userData.syncEmerged) {
            rig.setAction({ action: 'emerge', targetXZ: [m.scorpionPosition[0], m.scorpionPosition[2]] });
            for (let i = 0; i < 240; i++) rig.advancePose();
            rig.root.userData.syncEmerged = true;
          }
          rig.setAction({ action: 'fall' });
          for (let i = 0; i < 100; i++) rig.advancePose();
          rig.root.userData.syncDefeatedFall = true;
          rig.root.userData.syncAction = 'fall';
        }
        this.refs.scorpionMesh.position.x = m.scorpionPosition[0];
        this.refs.scorpionMesh.position.z = m.scorpionPosition[2];
        syncShadow();
      } else if (m.scorpionEmerged && rig) {
        if (this.scorpionPoseEvent(m, rig)) {
          // the unfold or the flinch was posed for this state
        } else if (
          scorpionWarded ||
          Math.hypot(m.scorpionPosition[0] - SCORPION_FIGHT_POS[0], m.scorpionPosition[2] - SCORPION_FIGHT_POS[2]) >= 0.1
        ) {
          // Job 494zb: backing away from a lit torch and walking back to the fight spot (Ruling 538sh / 494tp) are
          // game state. They step once for each game tick in `stepScorpionTick`, never here: a sync draws the state
          // it is given and writes nothing into it.
        } else if (m.scorpionTailRaised && rig.root.userData.syncAction !== 'hiss') {
          rig.setAction({ action: 'hiss' });
          for (let i = 0; i < 30; i++) rig.advancePose();
          rig.root.userData.syncAction = 'hiss';
        } else if (!m.scorpionTailRaised && rig.root.userData.syncAction === 'hiss') {
          rig.setAction({ action: 'strike' });
          for (let i = 0; i < 18; i++) rig.advancePose();
          rig.root.userData.syncAction = 'strike';
        }
        this.refs.scorpionMesh.position.x = m.scorpionPosition[0];
        this.refs.scorpionMesh.position.z = m.scorpionPosition[2];
        syncShadow();
      } else {
        if (rig && (rig.root.userData.syncDefeatedFall || rig.root.userData.syncEmerged)) {
          rig.resetToRest();
          rig.root.userData.syncDefeatedFall = false;
          rig.root.userData.syncEmerged = false;
          rig.root.userData.syncAction = 'rest';
          rig.root.userData.syncHitsTaken = 0;
        }
        this.refs.scorpionMesh.position.set(
          m.scorpionPosition[0],
          m.scorpionPosition[1],
          m.scorpionPosition[2],
        );
        this.refs.scorpionMesh.rotation.z = 0;
      }
    }

    // Area 8 (burial): sarcophagus lid slide, gold burial mask visibility, and oil troughs
    this.lastEscapeActive = m.escapeActive;
    if (this.burialUnit) {
      this.burialUnit.setLidSlide(m.sarcophagusLidOpenProgress);
      this.lastMaskLifted = m.maskLifted;
      this.burialUnit.setMaskTaken(m.maskLifted);
      this.burialUnit.setFiresLit(
        m.burialOilLit,
        m.burialOilLit ? (m.burialOilFireProgress > 0 ? m.burialOilFireProgress : 1) : 0,
      );
      this.burialUnit.setCreaturesScattered?.(
        m.burialSmallCreaturesScattered,
        m.burialSmallCreaturesScatteredAtS >= 0 ? m.burialSmallCreaturesScatteredAtS : undefined,
      );
    }

    // Area 9 (escape): active flag and overall collapse/flood progression
    if (this.escapeUnit) {
      this.escapeUnit.setActive(m.escapeActive);
      setKingEscapeMode(m.escapeActive);
      if (m.escapeActive) {
        const maxSand = Math.max(
          m.escapeSandLevelM.burial,
          m.escapeSandLevelM.gallery,
          m.escapeSandLevelM.keyroom,
          m.escapeSandLevelM.bridge,
          m.escapeSandLevelM.pillars,
          m.escapeSandLevelM.ramp,
        );
        const escapeProgress = Math.min(
          1,
          Math.max(m.escapeTombFrontCollapseProgress, maxSand / 1.65),
        );
        this.escapeUnit.setRoomSandLevels?.(m.escapeSandLevelM);
        this.escapeUnit.setEscapeProgress(escapeProgress);
        this.escapeUnit.setTombFrontCollapseProgress?.(m.escapeTombFrontCollapseProgress);
        this.escapeUnit.setKingsToppled?.(m.escapeKingsToppled);
        this.escapeUnit.setPillarsFallen?.(m.escapePillarsFallen);
      } else {
        this.escapeUnit.setRoomSandLevels?.(null);
        this.escapeUnit.setEscapeProgress(0);
        this.escapeUnit.setTombFrontCollapseProgress?.(null);
        this.escapeUnit.setKingsToppled?.(null);
        this.escapeUnit.setPillarsFallen?.(null);
      }
    }

    // Sync collider active flags for opened doors and escape debris
    for (const c of this.colliders) {
      if (c.escapeOnly) {
        if (/^Heap of boulders where the door was/i.test(c.name)) {
          // Tomb front follows the walker and never shuts him in (kit/02-SUBJECT.md line 328).
          c.active = m.escapeActive && m.escapeTombFrontCollapseProgress >= 0.85;
        } else if (/^Fallen king across the aisle/i.test(c.name)) {
          c.active = m.escapeActive && m.escapeKingsToppled >= 1;
        } else if (/^King falling from the right/i.test(c.name)) {
          c.active = m.escapeActive && m.escapeKingsToppled >= 2;
        } else {
          c.active = m.escapeActive;
        }
      } else if (
        c.areaId === '2' &&
        (/^Door slab with the socket ring/i.test(c.name) || /^Socket ring on the door slab/i.test(c.name))
      ) {
        // The socket ring is on the slab and travels down with it (world/layout.json, the ring's note): its solid goes
        // with the slab's. Left on, it holds the walker in the doorway after the slab is down.
        c.active = m.tombDoorOpenProgress < 0.85;
      } else if (c.areaId === '4' && /^Far door leaf/i.test(c.name)) {
        c.active = !this.isGroupReady('bridge_keyroom') || m.pillarsFarDoorOpenProgress < 0.85;
      } else if (
        c.areaId === '6' &&
        (/^Entry door slab/i.test(c.name) || /^Far door slab/i.test(c.name))
      ) {
        // The solid goes down with the slab (kit/02-SUBJECT.md line 79; `messages.unreachable`: "behind a shut door or a
        // dropped slab"): at rest it hangs over the doorway, clear of the walker's head, and shut it fills the doorway.
        const slab = KEY_ROOM_SLABS.find((k) => k.name.test(c.name));
        if (slab) c.centre[1] = keyRoomSlabCentreY(slab, keyRoomSlabDropProgress(slab, m));
        c.active = true;
      } else if (c.areaId === '8' && /^Sarcophagus lid/i.test(c.name)) {
        const slide = Math.max(0, Math.min(1, m.sarcophagusLidOpenProgress));
        c.centre[0] = BURIAL_SARCOPHAGUS.lidRestCentre[0] + slide * BURIAL_SARCOPHAGUS.lidMaxSlideX;
        c.active = true;
      } else if (c.areaId === '8' && /^Gold burial mask on the body/i.test(c.name)) {
        c.active = !m.maskLifted;
      }
    }
    syncBridgeBladeColliders(this.colliders, m.bladeAnglesRad, m.bladeFallen);
    syncScorpionCollider(
      this.colliders,
      m.scorpionEmerged,
      m.scorpionDefeated,
      m.escapeActive,
      m.scorpionPosition,
    );
    syncEscapeFallenColumnColliders(this.colliders, m.escapeActive, m.escapePillarsFallen);

    this.lastMessages = messages;
    this.syncWorldMessages(messages);
  }

  private syncWorldMessages(messages: readonly WorldMessagePlacement[]): void {
    if (this.disposed) return;
    if (this.doorHoldCueSprite?.visible) {
      messages = messages.filter((msg) => msg.text === 'Slabs lifting — wait a moment');
      for (const sprite of this.messageSprites.values()) sprite.visible = false;
      if (!messages.length) return;
    }
    // Sync floating world-space messages (cache sprites by key so live mode does not re-upload textures every frame).
    // Show at most ONE prompt at a time: for 'take' prompts with a known walker distance, gate to within 2.5 m reach
    // and pick only the single nearest item so prompts never overlap or render in mismatched sizes.
    // Ruling 505m(4): 'take' prompts for tools still at camp_crate wait on camp_open_crate.glb settling.
    const TAKE_PROMPT_REACH_M = 2.5;
    const crateReady = this.isOpenCrateReady();
    let visibleMessages: WorldMessagePlacement[] = [];
    if (messages.length > 0) {
      const nonTake = messages.filter((msg) => msg.kind !== 'take');
      if (nonTake.length > 0) {
        if (nonTake[0].kind === 'dropped_above') {
          // Ruling 538rm item 4 (494rq): show one floating line per dropped tool at once (up to 5).
          const seen = new Set<string>();
          visibleMessages = nonTake
            .filter((msg) => {
              if (msg.kind !== 'dropped_above' || seen.has(msg.thing)) return false;
              seen.add(msg.thing);
              return true;
            })
            .slice(0, 5);
        } else {
          visibleMessages = [nonTake[0]];
        }
      } else {
        let bestTake: WorldMessagePlacement | null = null;
        let bestDist = Infinity;
        for (const msg of messages) {
          if (msg.walkerDistanceM === undefined) {
            // Reading-test view (explicit single message with no walkerDistanceM gate)
            bestTake = msg;
            break;
          }
          if (
            !crateReady &&
            msg.kind === 'take' &&
            (msg.thing === 'torch' || msg.thing === 'prybar' || msg.thing === 'disc') &&
            this.crateToolAtCrate.get(msg.thing)
          ) {
            continue;
          }
          const reachM = msg.maxDisplayDistanceM ?? TAKE_PROMPT_REACH_M;
          if (msg.walkerDistanceM <= reachM && msg.walkerDistanceM < bestDist) {
            bestDist = msg.walkerDistanceM;
            bestTake = msg;
          }
        }
        if (bestTake) {
          visibleMessages = [bestTake];
        }
      }
    }

    const wantedKeys = new Set<string>();
    for (const msg of visibleMessages) {
      const key = `${msg.thing}|${msg.kind}|${msg.text}|${msg.strongShadow ? 1 : 0}`;
      wantedKeys.add(key);
      let sprite = this.messageSprites.get(key);
      if (!sprite) {
        const cached = this.prewarmedMessageSprites.get(key);
        if (cached) {
          const restore = cached.userData.__restorePrewarm;
          if (typeof restore === 'function') restore();
          sprite = cached;
          sprite.position.set(msg.worldPosition[0], msg.worldPosition[1], msg.worldPosition[2]);
        } else {
          // Ruling 538mw: create each prompt's SpriteMaterial + CanvasTexture once and cache it for the
          // lifetime of the scene so entering/leaving reach never disposes and recompiles the shader.
          sprite = createFloatingWordSprite(
            msg,
            this.deferInterior ? { canvasScale: LIVE_MESSAGE_CANVAS_SCALE } : undefined,
          );
          sprite.userData = {
            ...sprite.userData,
            unit: 'hands',
            partId: 'hands.pickup-messages',
            isStandIn: true,
            standin: true,
          };
          this.prewarmedMessageSprites.set(key, sprite);
        }
        sprite.visible = true;
        this.messageSprites.set(key, sprite);
        this.messagesGroup.add(sprite);
      } else {
        sprite.visible = true;
        sprite.position.set(msg.worldPosition[0], msg.worldPosition[1], msg.worldPosition[2]);
      }
      // The far words fade (kit/02-SUBJECT.md, The pick-up messages): the state gives how strongly they are drawn.
      if (sprite.material instanceof THREE.SpriteMaterial) sprite.material.opacity = msg.opacity ?? 1;
    }
    for (const [key, sprite] of this.messageSprites.entries()) {
      if (!wantedKeys.has(key)) {
        // Ruling 538mw: hide and detach without disposing material/texture while the scene lives.
        sprite.visible = false;
        this.messagesGroup.remove(sprite);
        this.messageSprites.delete(key);
      }
    }
  }

  /**
   * Order 336: keep every visible floating world-message sprite inside the desktop camera view
   * at close range without affecting headset rendering.
   */
  fitWorldMessagesToCamera(camera: THREE.PerspectiveCamera): void {
    for (const child of this.messagesGroup.children) {
      if ((child as THREE.Sprite).isSprite && child.visible) {
        fitFloatingWordSpriteToCamera(child as THREE.Sprite, camera);
      }
    }
  }

  /** Restores unscaled world-space sprite dimensions before immersive XR eye rendering. */
  restoreWorldMessagesBaseScale(): void {
    for (const child of this.messagesGroup.children) {
      if ((child as THREE.Sprite).isSprite) {
        restoreFloatingWordSpriteScale(child as THREE.Sprite);
      }
    }
  }

  dispose(): void {
    this.disposed = true;
    if (sectionLoadRetry() === this.sectionRetryRule) {
      setSectionLoadRetry(null);
      uninstallMadeFileAskAgain();
      forgetRefusedMadeFiles();
    }
    if (this.doorHoldCueSprite) {
      if (this.doorHoldCueSprite.material instanceof THREE.SpriteMaterial) {
        this.doorHoldCueSprite.material.map?.dispose();
        this.doorHoldCueSprite.material.dispose();
      }
      this.doorHoldCueSprite = null;
    }
    const allMessageSprites = new Set<THREE.Sprite>([
      ...this.messageSprites.values(),
      ...this.prewarmedMessageSprites.values(),
    ]);
    for (const sprite of allMessageSprites) {
      this.root.remove(sprite);
      this.messagesGroup.remove(sprite);
      if (sprite.material instanceof THREE.SpriteMaterial) {
        sprite.material.map?.dispose();
        sprite.material.dispose();
      }
    }
    this.messageSprites.clear();
    this.prewarmedMessageSprites.clear();
    for (const d of this.disposables) d.dispose();
    this.disposables = [];
  }
}

