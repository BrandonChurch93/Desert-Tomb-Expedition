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
import { restPrybarOnFloor } from '../hands/restingPrybar';
import { setKingEscapeMode } from '../world/gallery/kings/surface';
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
  keyRoomSlabCentreY,
  syncBridgeBladeColliders,
} from './colliders';
import type { EscapeRoomId, MechanismState } from './mechanisms';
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
  createFloatingWordSprite,
  upgradeBlockoutToolsInBrowser,
  type ExplorerHandsPair,
  type LoadedHeroTool,
  type ToolId,
  type ToolSystemState,
  type TorchAsset,
  type TorchHolderAsset,
  type TorchHolderVariant,
  type WorldMessagePlacement,
} from '../hands';
import { buildCampUnit, type CampUnitResult } from '../world/camp';
import { buildFrontUnit, type FrontUnitResult } from '../world/front';
import { buildRampUnit, type RampUnitResult } from '../world/ramp';
import { hideCorridorsStaging, loadCorridors, type LoadedCorridors } from '../world/corridors/corridorsLoader';
import { buildPillarsUnit, PILLARS_FAR_DOOR, type PillarsUnitResult } from '../world/pillars';
import { buildTreasuryUnit, type TreasuryUnitResult } from '../world/treasury';
import {
  loadAndAttachHeroMechanisms,
  type MechanismLoadResult,
} from '../world/mechanisms/mechanismLoader';
import { buildBridgeUnit, type BridgeUnitResult } from '../world/bridge';
import {
  buildKeyroomUnit,
  KEYROOM_SPIKED_CEILING,
  type KeyroomUnitResult,
} from '../world/keyroom';
import { buildGalleryLookSample, type GalleryBuildResult } from '../world/gallery';
import {
  buildBurialUnit,
  BURIAL_SARCOPHAGUS,
  type BurialUnitResult,
} from '../world/burial';
import { buildEscapeUnit, type EscapeUnitResult } from '../world/escape';
import {
  dressWorldWithPropsInBrowser,
  type DressedWorldProps,
} from '../world/props/dressWorld';
import {
  mountExteriorHorizonInBrowser,
  type LoadedExteriorHorizonAsset,
} from '../world/exterior/horizonLoader';
import { ScorpionRig } from '../creatures/scorpion';
import { applyRoomVisibility, CULL_ROOM_AREA_ID, CULL_ROOM_IDS, type CullGates, type CullRoomId, type RoomVisibility } from '../scene/roomCulling';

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

export class BlockoutScene {
  readonly seed: number;
  readonly root = new THREE.Group();
  readonly areas = new Map<string, AreaBlockout>();
  readonly colliders: BoxCollider[];
  readonly colliderHelpersGroup = new THREE.Group();
  readonly holdersGroup = new THREE.Group();
  readonly toolsGroup = new THREE.Group();
  readonly handsGroup = new THREE.Group();
  readonly messagesGroup = new THREE.Group();
  readonly refs: MechanismVisualRefs;
  readonly toolMeshes = new Map<ToolId, THREE.Object3D>();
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
  private handsMaterials: HandsMaterialLibrary;
  private disposables: Array<{ dispose(): void }> = [];
  private messageSprites = new Map<string, THREE.Sprite>();
  private hemiLight: THREE.HemisphereLight | null = null;
  private sunLight: THREE.DirectionalLight | null = null;
  private hemiBaseIntensity = 0.65;
  private sunBaseIntensity = 1.15;
  private simTimeS = 0;
  private lastTorchLit = false;
  private activeTwoHandHold: 'none' | 'disc' | 'mask' | 'mask_lift' | 'mask_one_hand' = 'none';
  private maskLiftOverride = false;

  /** Toggle the daylight ending two-handed mask inspection lift pose (never held backward). */
  setMaskLiftPose(active: boolean): void {
    this.maskLiftOverride = active;
  }

  constructor(seed = 1, private readonly figureTier: 'rough' | 'preview' | 'film' = 'rough') {
    this.seed = seed >>> 0;
    this.root.name = 'desert-tomb-blockout';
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

    this.scorpionRig = new ScorpionRig(this.seed);
    this.disposables.push(this.scorpionRig);

    this.buildAllAreas();
    this.buildIronHolders();
    this.buildBuiltToolsAndHands();
    this.buildColliderHelpers();
    this.computeStats();

    this.colliderHelpersGroup.name = 'blockout-colliders';
    this.colliderHelpersGroup.visible = false;
    this.holdersGroup.name = 'iron-torch-holders';
    this.toolsGroup.name = 'hands-tools';
    this.handsGroup.name = 'explorer-hands';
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
    this.root.add(this.colliderHelpersGroup);
    this.root.add(this.messagesGroup);
  }

  private buildAllAreas(): void {
    const areaById = new Map<string, LayoutArea>(LAYOUT_AREAS.map((a) => [a.id, a]));

    // Area 1: Camp
    {
      const area = areaById.get('1')!;
      const camp = buildCampUnit({ seed: this.seed });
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

    // Area 3: Entry Ramp
    {
      const area = areaById.get('3')!;
      const ramp = buildRampUnit({ seed: this.seed });
      (this as { rampUnit: RampUnitResult }).rampUnit = ramp;
      this.disposables.push(ramp);

      const meshes = markBuiltTree(ramp.group, { areaId: area.id, unit: area.unit });
      this.root.add(ramp.group);
      this.areas.set(area.id, {
        areaId: area.id,
        unit: area.unit,
        name: area.name,
        group: ramp.group,
        meshes,
        lights: [...ramp.lights],
        bounds: area.bounds,
      });
    }

    // Area 4: Hall of Pillars
    {
      const area = areaById.get('4')!;
      const pillars = buildPillarsUnit({ seed: this.seed });
      (this as { pillarsUnit: PillarsUnitResult }).pillarsUnit = pillars;
      this.disposables.push(pillars);

      const meshes = markBuiltTree(pillars.group, { areaId: area.id, unit: area.unit });
      // Bind door leaf pivots & mirror pivots for direct inspection / test compatibility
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

      this.root.add(pillars.group);
      this.areas.set(area.id, {
        areaId: area.id,
        unit: area.unit,
        name: area.name,
        group: pillars.group,
        meshes,
        lights: [...pillars.lights],
        bounds: area.bounds,
      });
    }

    // Area 4a: Treasury
    {
      const area = areaById.get('4a')!;
      const treasury = buildTreasuryUnit({ seed: this.seed, figureTier: this.figureTier, shellTier: this.figureTier });
      (this as { treasuryUnit: TreasuryUnitResult }).treasuryUnit = treasury;
      this.disposables.push(treasury);

      const meshes = markBuiltTree(treasury.group, { areaId: area.id, unit: area.unit });
      this.root.add(treasury.group);
      this.areas.set(area.id, {
        areaId: area.id,
        unit: area.unit,
        name: area.name,
        group: treasury.group,
        meshes,
        lights: [...treasury.lights],
        bounds: area.bounds,
      });
    }

    // Area 5: Blade Bridge
    {
      const area = areaById.get('5')!;
      const bridge = buildBridgeUnit({ seed: this.seed });
      (this as { bridgeUnit: BridgeUnitResult }).bridgeUnit = bridge;
      this.disposables.push(bridge);

      const meshes = markBuiltTree(bridge.group, { areaId: area.id, unit: area.unit });
      this.refs.bridgePlatform = bridge.breakableDeck.group;
      this.refs.bridgeBasePos.copy(bridge.breakableDeck.group.position);
      this.refs.blades = bridge.blades.map((b) => b.pivotGroup);
      this.refs.bladeBaseY = bridge.blades.map((b) => b.pivotGroup.position.y);

      this.root.add(bridge.group);
      this.areas.set(area.id, {
        areaId: area.id,
        unit: area.unit,
        name: area.name,
        group: bridge.group,
        meshes,
        lights: [...bridge.lights],
        bounds: area.bounds,
      });
    }

    // Area 6: Key Room
    {
      const area = areaById.get('6')!;
      const keyroom = buildKeyroomUnit({ seed: this.seed });
      (this as { keyroomUnit: KeyroomUnitResult }).keyroomUnit = keyroom;
      this.disposables.push(keyroom);

      const meshes = markBuiltTree(keyroom.group, { areaId: area.id, unit: area.unit });
      this.refs.keyRoomCeilingSlab = keyroom.spikedCeiling;
      this.refs.keyRoomSpikes = keyroom.spikedCeiling;
      this.refs.keyRoomBaseY.ceiling = KEYROOM_SPIKED_CEILING.restUndersideY;
      this.refs.keyRoomBaseY.spikes = KEYROOM_SPIKED_CEILING.restUndersideY;

      this.root.add(keyroom.group);
      this.areas.set(area.id, {
        areaId: area.id,
        unit: area.unit,
        name: area.name,
        group: keyroom.group,
        meshes,
        lights: [...keyroom.lights],
        bounds: area.bounds,
      });
    }

    // Area 7: Gallery of Kings + Articulated Giant Scorpion
    {
      const area = areaById.get('7')!;
      const gallery = buildGalleryLookSample({ seed: this.seed });
      (this as { galleryUnit: GalleryBuildResult }).galleryUnit = gallery;
      this.disposables.push(gallery);

      // Replace gallery's simplified scorpion placeholder with the upgraded articulated ScorpionRig.
      gallery.group.remove(gallery.scorpionMesh);
      const galleryOnlyMeshes = gallery.meshes.filter((m) => m !== gallery.scorpionMesh);
      syncStandInFlags(gallery.group);

      const scorpionMeshes = markBuiltTree(this.scorpionRig.root, { areaId: area.id });
      gallery.group.add(this.scorpionRig.root);
      this.refs.scorpionMesh = this.scorpionRig.bodyGroup;

      this.root.add(gallery.group);
      this.areas.set(area.id, {
        areaId: area.id,
        unit: area.unit,
        name: area.name,
        group: gallery.group,
        meshes: [...galleryOnlyMeshes, ...scorpionMeshes],
        lights: [...gallery.lights],
        bounds: area.bounds,
      });
    }

    // Area 8: Burial Chamber
    {
      const area = areaById.get('8')!;
      const burial = buildBurialUnit({ seed: this.seed });
      (this as { burialUnit: BurialUnitResult }).burialUnit = burial;
      this.disposables.push(burial);

      const meshes = markBuiltTree(burial.group, { areaId: area.id, unit: area.unit });
      this.refs.sarcophagusLid = burial.sarcophagusLid;
      this.refs.sarcophagusLidBaseX = BURIAL_SARCOPHAGUS.lidRestCentre[0];
      this.refs.burialMaskMesh = burial.maskGroup;

      this.root.add(burial.group);
      this.areas.set(area.id, {
        areaId: area.id,
        unit: area.unit,
        name: area.name,
        group: burial.group,
        meshes,
        lights: [...burial.lights],
        bounds: area.bounds,
      });
    }

    // Area 9: Escape Sequence Overlay (inactive until mask is lifted)
    {
      const area = areaById.get('9')!;
      const escape = buildEscapeUnit({
        seed: this.seed,
        initialActive: false,
        initialProgress: 0,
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

      this.root.add(escape.group);
      this.areas.set(area.id, {
        areaId: area.id,
        unit: area.unit,
        name: area.name,
        group: escape.group,
        meshes,
        lights: [...escape.lights],
        bounds: area.bounds,
      });
    }

    // Corridors kit: the doorway throats between the rooms, loaded in the browser only. It is a look only:
    // colliders and triggers come from world/layout.json and read neither it nor the staging it hides.
    if (typeof window !== 'undefined') {
      (this as { corridorsReady: Promise<LoadedCorridors | null> }).corridorsReady = loadCorridors()
        .then((corridors) => {
          this.root.add(corridors.group);
          hideCorridorsStaging(this.root);
          this.disposables.push(corridors);
          return corridors;
        })
        .catch((err: unknown) => {
          console.warn('corridors kit not loaded; the staging stays', err);
          return null;
        });
    }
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
    const handsPair = buildExplorerHandsPair(sharedOpts);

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
      entry.root.visible = entry.id === 'torch' || entry.id === 'prybar' || entry.id === 'disc';
      markBuiltTree(entry.root, { unit: 'hands', toolId: entry.id });
      this.toolsGroup.add(entry.root);
      this.toolMeshes.set(entry.id, entry.root);
    }

    // First-person explorer hands pair (hidden in world-origin space until mounted to camera/view)
    handsPair.root.visible = false;
    markBuiltTree(handsPair.root, { unit: 'hands' });
    this.handsGroup.add(handsPair.root);

    // Upgrade torch, prybar, solar disc, and hand brush to Blender-built hero GLBs in browser environments
    (this as { heroToolsReady: Promise<LoadedHeroTool[]> }).heroToolsReady =
      upgradeBlockoutToolsInBrowser(this.toolMeshes, {
        isDisposed: () => this.disposed,
      }).then(async (loaded) => {
        for (const item of loaded) this.disposables.push(item);
        // Stills wait on heroToolsReady (src/main.ts), so the entry ramp made in Blender joins here.
        await this.rampUnit.bakedReady;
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

    // The distant mesas belong to the exterior. Cull their meshes through the camp
    // group when indoors; the sky seen through the roof remains the scene background.
    const horizonParent = this.areas.get(CULL_ROOM_AREA_ID.camp)?.group ?? this.root;
    (this as { exteriorHorizonReady: Promise<LoadedExteriorHorizonAsset | null> }).exteriorHorizonReady =
      mountExteriorHorizonInBrowser(horizonParent).then((loaded) => {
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
    (this as { mechanismsReady: Promise<MechanismLoadResult> }).mechanismsReady =
      typeof window !== 'undefined'
        ? loadAndAttachHeroMechanisms({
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
            return res;
          })
        : Promise.resolve({
            loaded: [],
            failed: [],
            mountedCount: 0,
            sync: () => {},
            dispose: () => {},
          });
  }

  /**
   * Draws only the rooms that can be seen from the eye position (src/scene/roomCulling.ts).  Lights are never
   * switched; with `enabled` false every room is drawn.
   */
  applyRoomCulling(eye: readonly [number, number, number], enabled = true, gates: CullGates = {}): RoomVisibility {
    const groups: Partial<Record<CullRoomId, THREE.Object3D>> = {};
    for (const id of CULL_ROOM_IDS) {
      const area = this.areas.get(CULL_ROOM_AREA_ID[id]);
      if (area) groups[id] = area.group;
    }
    return applyRoomVisibility(groups, eye, enabled, gates);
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
  private standInSpriteDiagMat: THREE.SpriteMaterial | null = null;
  private builtSpriteDiagMat: THREE.SpriteMaterial | null = null;
  private standInPointsDiagMat: THREE.PointsMaterial | null = null;
  private builtPointsDiagMat: THREE.PointsMaterial | null = null;

  setShowColliders(visible: boolean): void {
    this.colliderHelpersGroup.visible = visible;
  }

  /**
   * Toggles the `standins` diagnostic view: highlights every staging-in-code stand-in mesh or sprite
   * (`userData.isStandIn === true`) in flat magenta and renders built parts
   * and loaded Blender assets in dark charcoal.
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
      if (!this.standInSpriteDiagMat) {
        this.standInSpriteDiagMat = new THREE.SpriteMaterial({ color: 0xff008c });
        this.disposables.push(this.standInSpriteDiagMat);
      }
      if (!this.builtSpriteDiagMat) {
        this.builtSpriteDiagMat = new THREE.SpriteMaterial({ color: 0x0d0d0d });
        this.disposables.push(this.builtSpriteDiagMat);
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
          obj.material = isStandIn ? this.standInDiagMat! : this.builtDiagMat!;
        } else if (obj instanceof THREE.Sprite) {
          this.savedSpriteMaterials.set(obj, obj.material);
          obj.material = isStandIn ? this.standInSpriteDiagMat! : this.builtSpriteDiagMat!;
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
   */
  applyStandInIdMaterials(): {
    entries: Array<{ id: number; unit: string; part: string }>;
    restore: () => void;
  } {
    syncStandInFlags(this.root, this.colliderHelpersGroup);
    const savedMeshes = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
    const savedSprites = new Map<THREE.Sprite, THREE.SpriteMaterial>();
    const savedPoints = new Map<THREE.Points, THREE.Material | THREE.Material[]>();
    const tempMaterials: THREE.Material[] = [];

    const blackMeshMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
    const blackSpriteMat = new THREE.SpriteMaterial({ color: 0x000000 });
    const blackPointsMat = new THREE.PointsMaterial({
      color: 0x000000,
      size: 2,
      sizeAttenuation: false,
      transparent: false,
      blending: THREE.NormalBlending,
    });
    tempMaterials.push(blackMeshMat, blackSpriteMat, blackPointsMat);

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
        if (isStandIn) {
          const partLabel =
            nextPart ||
            (typeof obj.userData?.kingId === 'string' && obj.userData.kingId) ||
            (typeof obj.userData?.part === 'string' && obj.userData.part) ||
            (obj.name && obj.name.length > 0 ? obj.name : '') ||
            (obj.parent?.name && obj.parent.name.length > 0 ? obj.parent.name : 'unnamed');
          obj.material = idMeshMats.get(getId(nextUnit, partLabel))!;
        } else {
          obj.material = blackMeshMat;
        }
      } else if (obj instanceof THREE.Sprite) {
        savedSprites.set(obj, obj.material);
        if (isStandIn) {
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
        if (isStandIn) {
          const partLabel =
            nextPart ||
            (typeof obj.userData?.part === 'string' && obj.userData.part) ||
            (obj.name && obj.name.length > 0 ? obj.name : '') ||
            (obj.parent?.name && obj.parent.name.length > 0 ? obj.parent.name : 'unnamed');
          obj.material = idPointsMats.get(getId(nextUnit, partLabel))!;
        } else {
          obj.material = blackPointsMat;
        }
      }

      for (const child of obj.children) {
        visit(child, nextUnit, nextPart);
      }
    };

    visit(this.root, 'world', '');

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
        for (const m of tempMaterials) {
          m.dispose();
        }
      },
    };
  }

  meshInventory(): MeshInventoryRow[] {
    syncStandInFlags(this.root, this.colliderHelpersGroup);
    return collectMeshInventory(this.root, this.colliderHelpersGroup);
  }

  /**
   * Lists every visible mesh/sprite flagged `standin` / `isStandIn` whose world bounds
   * intersect the given camera's view frustum, grouped by unit and part name.
   */
  standinsInView(camera: THREE.Camera): {
    totalVisibleMeshes: number;
    parts: Array<{ unit: string; part: string; meshes: number }>;
  } {
    syncStandInFlags(this.root, this.colliderHelpersGroup);
    camera.updateMatrixWorld(true);
    const projScreenMatrix = new THREE.Matrix4().multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse,
    );
    const frustum = new THREE.Frustum().setFromProjectionMatrix(projScreenMatrix);
    const box = new THREE.Box3();
    const counts = new Map<string, { unit: string; part: string; meshes: number }>();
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
    return { totalVisibleMeshes, parts };
  }

  /** Switch lighting for the message reading test (bright sunlit camp vs dark unlit tomb entry). */
  setReadingTestLighting(mode: 'default' | 'bright' | 'dark'): void {
    if (mode === 'bright') {
      if (this.hemiLight) this.hemiLight.intensity = this.hemiBaseIntensity * 1.4;
      if (this.sunLight) this.sunLight.intensity = this.sunBaseIntensity * 1.35;
      this.rampUnit.setDaylightStrength(1.0);
    } else if (mode === 'dark') {
      if (this.hemiLight) this.hemiLight.intensity = 0.06;
      if (this.sunLight) this.sunLight.intensity = 0.04;
      this.rampUnit.setDaylightStrength(0.0);
    } else {
      if (this.hemiLight) this.hemiLight.intensity = this.hemiBaseIntensity;
      if (this.sunLight) this.sunLight.intensity = this.sunBaseIntensity;
      this.rampUnit.setDaylightStrength(1.0);
    }
  }

  /** Advance deterministic time-based animation on all 10 world units and carried torch. */
  step(tick: number, dt = 1 / 60): void {
    const t = Number.isFinite(tick) && Number.isFinite(dt) ? tick * dt : 0;
    this.simTimeS = t;
    this.campUnit.update(t);
    this.frontUnit.update(t);
    this.rampUnit.update(t);
    this.pillarsUnit.update(t);
    this.treasuryUnit.update(t);
    this.bridgeUnit.update(t);
    this.keyroomUnit.update(t);
    this.burialUnit.update(t);
    this.escapeUnit.update(t);
    this.torchAsset.update(t, this.lastTorchLit);
  }

  /** Sync visible built tool models from ToolSystemState. */
  syncTools(tools: ToolSystemState): void {
    const leftHand = this.handsPair.left;
    const rightHand = this.handsPair.right;
    const leftMount = leftHand.toolMount;
    const rightMount = rightHand.toolMount;
    const handsAttached = this.handsPair.root.visible;

    const leftHeldId = ALL_TOOL_IDS.find((id) => tools.inventory[id].location === 'other_hand') ?? null;
    const rightHeldId = ALL_TOOL_IDS.find((id) => tools.inventory[id].location === 'main_hand') ?? null;
    const discTwoHanded = handsAttached && rightHeldId === 'disc' && leftHeldId === null;
    const maskTwoHanded = handsAttached && rightHeldId === 'mask' && leftHeldId === null;
    const maskLiftTwoHanded =
      maskTwoHanded && (this.maskLiftOverride || this.handsPair.root.position.z > 30);
    const maskOneHanded = handsAttached && rightHeldId === 'mask' && leftHeldId !== null;
    const nextHold: 'none' | 'disc' | 'mask' | 'mask_lift' | 'mask_one_hand' = discTwoHanded
      ? 'disc'
      : maskLiftTwoHanded
        ? 'mask_lift'
        : maskTwoHanded
          ? 'mask'
          : maskOneHanded
            ? 'mask_one_hand'
            : 'none';

    if (nextHold !== this.activeTwoHandHold || nextHold !== 'none') {
      if (nextHold === 'disc') {
        if (leftHand.grip !== 'disc') leftHand.setGrip('disc');
        if (rightHand.grip !== 'disc') rightHand.setGrip('disc');
        // Bring both hands up and inward onto the 0.30 m sun disc's left & right notched rims (full disc + both hands in 16:9 frame)
        leftHand.forearm.position.set(0.115, 0.095, -0.10);
        rightHand.forearm.position.set(-0.085, 0.095, -0.10);
      } else if (nextHold === 'mask_lift') {
        if (leftHand.grip !== 'mask') leftHand.setGrip('mask');
        if (rightHand.grip !== 'mask') rightHand.setGrip('mask');
        // Ending daylight two-handed inspection lift: raised eye-level collar hold framing gold royal face squarely toward camera
        leftHand.forearm.position.set(0.13, 0.085, -0.11);
        rightHand.forearm.position.set(-0.105, 0.085, -0.11);
      } else if (nextHold === 'mask') {
        if (leftHand.grip !== 'mask') leftHand.setGrip('mask');
        if (rightHand.grip !== 'mask') rightHand.setGrip('mask');
        // Two-handed lift/carry raising both hands visibly onto the gold mask's outer collar & lower cheeks
        leftHand.forearm.position.set(0.135, 0.045, -0.09);
        rightHand.forearm.position.set(-0.105, 0.045, -0.10);
      } else if (nextHold === 'mask_one_hand') {
        const leftPose = leftHeldId ?? 'relaxed';
        if (leftHand.grip !== leftPose) leftHand.setGrip(leftPose);
        if (rightHand.grip !== 'mask') rightHand.setGrip('mask');
        leftHand.forearm.position.set(0, 0, 0);
        // Clean one-handed right carry keeping the left hand free for the lit torch, with right hand visibly gripping collar
        rightHand.forearm.position.set(-0.02, 0.045, -0.10);
      } else if (this.activeTwoHandHold !== 'none') {
        // Restore nominal hand poses when leaving disc/mask hold
        leftHand.setGrip(leftHeldId ?? 'relaxed');
        rightHand.setGrip(rightHeldId ?? 'relaxed');
        leftHand.forearm.position.set(0, 0, 0);
        rightHand.forearm.position.set(0, 0, 0);
      }
      this.activeTwoHandHold = nextHold;
    }

    for (const id of ALL_TOOL_IDS) {
      const obj = this.toolMeshes.get(id);
      if (!obj) continue;
      const state = tools.inventory[id];
      const inHand = state.location === 'main_hand' || state.location === 'other_hand';
      if (inHand && handsAttached) {
        const targetMount = state.location === 'other_hand' ? leftMount : rightMount;
        const mountedNow = obj.parent !== targetMount;
        if (mountedNow) {
          targetMount.add(obj);
        }
        if (id === 'disc') {
          if (discTwoHanded) {
            // Centered between left & right rim-holding hands; full bronze disc face & boss clear of fingers in 16:9 frame
            obj.position.set(-0.155, 0.045, -0.02);
            obj.rotation.set(-0.14, 0.14, 0, 'XYZ');
          } else {
            // One-handed right rim-hold clear of the central embossed boss
            obj.position.set(-0.125, 0.045, -0.02);
            obj.rotation.set(-0.16, 0.20, 0, 'XYZ');
          }
        } else if (id === 'mask') {
          if (maskLiftTwoHanded) {
            // Ending daylight two-handed lift: dead-center upright gold face pitched cleanly toward camera (never held backward)
            obj.position.set(-0.145, 0.115, -0.07);
            obj.rotation.set(-0.82, 0.0, 0.0, 'XYZ');
          } else if (maskTwoHanded) {
            // Centered between both collar-gripping hands; negative X tilts crown back & gold royal face UP into light toward camera
            obj.position.set(-0.145, 0.095, -0.06);
            obj.rotation.set(-0.78, 0.16, 0, 'XYZ');
          } else {
            // One-handed right carry: negative X tilts gold royal face UP into torchlight & facing camera alongside left-hand torch
            obj.position.set(-0.095, 0.095, -0.06);
            obj.rotation.set(-0.72, 0.28, 0.04, 'XYZ');
          }
        } else if (mountedNow) {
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
      if (state.location === 'camp_crate' && (id === 'torch' || id === 'prybar' || id === 'disc')) {
        const rot = CRATE_TOOL_ROTATIONS[id];
        obj.rotation.set(rot[0], rot[1], rot[2], 'YXZ');
      } else if (state.location === 'ground' && id === 'prybar') {
        restPrybarOnFloor(obj, floorHeightAt(pos[0], pos[2]));
      } else {
        obj.rotation.set(0, 0, 0, 'XYZ');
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
  }

  /** Convenience helper to sync mechanisms, tools, and time-stepped unit animations from a FullWalkState. */
  syncFromWalkState(
    state: FullWalkState,
    messages?: readonly WorldMessagePlacement[],
  ): void {
    this.simTimeS = state.elapsedSeconds;
    const msgs = messages ?? [...state.tools.activeMessages, ...state.tools.doorSealMessages];
    this.syncFromMechanisms(state.mechanisms, msgs);
    this.syncTools(state.tools);
    this.step(state.tick, 1 / (state.tickHz || 60));
  }

  /** Sync every mechanism mesh, collider, and floating world-space message from deterministic simulation state. */
  syncFromMechanisms(m: MechanismState, messages: readonly WorldMessagePlacement[] = [], articulatedDesktop = false): void {
    // Area 2 (front): tomb door slab (and parented sealSocket) grinds 3.2 m down into floor
    if (this.refs.tombDoorSlab) {
      this.refs.tombDoorSlab.position.y = this.refs.tombDoorBaseY - m.tombDoorOpenProgress * 3.2;
    }

    // Area 3 (ramp): brazier + wall torches, trap stone, and doorway daylight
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
    this.rampUnit.setDaylightStrength(m.escapeActive ? 0.0 : (m.tombDoorOpenProgress > 0.05 ? 1.0 : 0.2));

    // Area 4 (pillars): oil troughs, reflected sun beam, far door leaves, mirrors, and escape night
    this.pillarsUnit.setTroughsLit(m.pillarsOilLit);
    this.pillarsUnit.setBeamActive(m.sunBeamHitsSeal);
    this.pillarsUnit.setFarDoorOpen(m.pillarsFarDoorOpenProgress);
    for (let i = 0; i < 4; i++) {
      this.pillarsUnit.setMirrorAngle(i, m.mirrorsAligned[i] ? Math.PI * 0.25 : 0);
    }
    this.pillarsUnit.setEscapeNight(m.escapeActive);

    // Area 4a (treasury): hero chest lid, scorpion jewel visibility & brushed relief wall
    this.treasuryUnit.setChestOpen(m.treasuryChestOpened ? 1 : 0);
    this.treasuryUnit.setJewelTaken(m.treasuryJewelTaken);
    this.treasuryUnit.setWallBrushed(m.treasuryWallBrushed);

    // Area 5 (bridge): breakable deck deployment & escape collapse, pendulum blades, and fires
    this.bridgeUnit.breakableDeck.setDeployed(m.bridgeSwingProgress);
    const plankCount = this.bridgeUnit.breakableDeck.planks.length;
    for (let i = 0; i < plankCount; i++) {
      const broken = m.escapeActive && i < m.escapeBridgeSegmentsBroken;
      this.bridgeUnit.breakableDeck.breakPlank(i, broken ? 1 : 0);
    }
    for (let i = 0; i < this.bridgeUnit.blades.length; i++) {
      this.bridgeUnit.blades[i].setDropped(m.bladeFallen[i] ? 1 : 0);
    }
    const basinLit = m.bridgeOilBasinLit;
    const farLit = m.bridgeFarBowlsLit;
    this.bridgeUnit.setFiresLit(
      [basinLit, basinLit || farLit, farLit, farLit, basinLit, basinLit, farLit, farLit],
      this.simTimeS,
    );

    // Area 6 (keyroom): spiked ceiling descent, slab doors, key pickup, and wall torches
    this.keyroomUnit.setCeilingHeight(
      KEYROOM_SPIKED_CEILING.restUndersideY - m.keyRoomCeilingDropM,
    );
    this.keyroomUnit.setDoorDrop(m.keyRoomDoorDropProgress, m.keyRoomDoorDropProgress);
    this.keyroomUnit.setKeyTaken(m.keyTaken);
    this.keyroomUnit.setTorchesLit(m.keyRoomWallTorchesLit[0] || m.keyRoomWallTorchesLit[1]);
    this.mechanismsSync();

    // Area 7 (gallery + scorpion): wall torches and articulated scorpion position & defeated tilt
    this.galleryUnit.setLitTorches(m.galleryTorchesLit, this.simTimeS);
    if (this.refs.scorpionMesh && !articulatedDesktop) {
      this.refs.scorpionMesh.position.set(
        m.scorpionPosition[0],
        m.scorpionPosition[1],
        m.scorpionPosition[2],
      );
      this.refs.scorpionMesh.rotation.z = m.scorpionDefeated ? Math.PI : 0;
    }

    // Area 8 (burial): sarcophagus lid slide, gold burial mask visibility, and oil troughs
    this.burialUnit.setLidSlide(m.sarcophagusLidOpenProgress);
    this.burialUnit.setMaskTaken(m.maskLifted);
    this.burialUnit.setFiresLit(m.burialOilLit);

    // Area 9 (escape): active flag and overall collapse/flood progression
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
      this.escapeUnit.setEscapeProgress(escapeProgress);
    } else {
      this.escapeUnit.setEscapeProgress(0);
    }

    // Sync collider active flags for opened doors and escape debris
    for (const c of this.colliders) {
      if (c.escapeOnly) {
        if (/^Heap of boulders where the door was/i.test(c.name)) {
          // Tomb front follows the walker and never shuts him in (kit/02-SUBJECT.md line 328).
          c.active = m.escapeActive && m.escapeTombFrontCollapseProgress >= 0.85;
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
        c.active = m.pillarsFarDoorOpenProgress < 0.85;
      } else if (
        c.areaId === '6' &&
        (/^Entry door slab/i.test(c.name) || /^Far door slab/i.test(c.name))
      ) {
        // The solid goes down with the slab (kit/02-SUBJECT.md line 79; `messages.unreachable`: "behind a shut door or a
        // dropped slab"): at rest it hangs over the doorway, clear of the walker's head, and shut it fills the doorway.
        const slab = KEY_ROOM_SLABS.find((k) => k.name.test(c.name));
        if (slab) c.centre[1] = keyRoomSlabCentreY(slab, m.keyRoomDoorDropProgress);
        c.active = true;
      }
    }
    syncBridgeBladeColliders(this.colliders, m.bladeAnglesRad, m.bladeFallen);

    // Sync floating world-space messages (cache sprites by key so live mode does not re-upload textures every frame).
    // Show at most ONE prompt at a time: for 'take' prompts with a known walker distance, gate to within 2.5 m reach
    // and pick only the single nearest item so prompts never overlap or render in mismatched sizes.
    const TAKE_PROMPT_REACH_M = 2.5;
    let visibleMessages: WorldMessagePlacement[] = [];
    if (messages.length > 0) {
      const nonTake = messages.filter((msg) => msg.kind !== 'take');
      if (nonTake.length > 0) {
        visibleMessages = [nonTake[0]];
      } else {
        let bestTake: WorldMessagePlacement | null = null;
        let bestDist = Infinity;
        for (const msg of messages) {
          if (msg.walkerDistanceM === undefined) {
            // Reading-test view (explicit single message with no walkerDistanceM gate)
            bestTake = msg;
            break;
          }
          if (msg.walkerDistanceM <= TAKE_PROMPT_REACH_M && msg.walkerDistanceM < bestDist) {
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
        sprite = createFloatingWordSprite(msg);
        sprite.userData = {
          ...sprite.userData,
          unit: 'hands',
          partId: 'hands.pickup-messages',
          isStandIn: true,
          standin: true,
        };
        this.messageSprites.set(key, sprite);
        this.messagesGroup.add(sprite);
      } else {
        sprite.position.set(msg.worldPosition[0], msg.worldPosition[1], msg.worldPosition[2]);
      }
      // The far words fade (kit/02-SUBJECT.md, The pick-up messages): the state gives how strongly they are drawn.
      if (sprite.material instanceof THREE.SpriteMaterial) sprite.material.opacity = msg.opacity ?? 1;
    }
    for (const [key, sprite] of this.messageSprites.entries()) {
      if (!wantedKeys.has(key)) {
        this.messagesGroup.remove(sprite);
        if (sprite.material instanceof THREE.SpriteMaterial) {
          sprite.material.map?.dispose();
          sprite.material.dispose();
        }
        this.messageSprites.delete(key);
      }
    }
  }

  dispose(): void {
    this.disposed = true;
    for (const sprite of this.messageSprites.values()) {
      this.messagesGroup.remove(sprite);
      if (sprite.material instanceof THREE.SpriteMaterial) {
        sprite.material.map?.dispose();
        sprite.material.dispose();
      }
    }
    this.messageSprites.clear();
    for (const d of this.disposables) d.dispose();
    this.disposables = [];
  }
}
