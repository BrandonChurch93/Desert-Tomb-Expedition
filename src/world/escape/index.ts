// Phase 4 unit builder for Area 9 (The escape: Rising Sand, Sand Falls, Falling Masonry, Daylight Rescue).
// Deterministic seeded PRNG, procedural Three.js geometry + PBR textures, zero external URLs, zero bpy.
// Staging in code, stand-in (userData.isStandIn = true, userData.standin = true, userData.unit = 'escape', userData.areaId = '9').

import * as THREE from 'three';
import { hashString, SeededRandom, smoothNoise } from '../../core/random';
import {
  buildEscapeGeometry,
  countGeometryTriangles,
  type FallingPieceSeed,
} from './geometry';
import { createEscapeMaterials, type EscapeFloodRoomDeltaUniforms } from './materials';
import { setEscapeSandGrowth } from './sandGrowth';
import {
  ESCAPE_AREA_ID,
  ESCAPE_BOUNDS,
  ESCAPE_BUDGET,
  ESCAPE_DEFAULT_SEED,
  ESCAPE_DOORWAY_HEAP,
  ESCAPE_FALLING_KING,
  ESCAPE_LIGHTING,
  ESCAPE_RAMP_SAND_ZONE,
  ESCAPE_SAND_FLOOD_RANGE,
  ESCAPE_UNIT,
  type EscapeBudgetStats,
  type EscapeTier,
} from './spec';

export const ESCAPE_DOORWAY_HEAP_MIN_CLEARANCE_M = 0.25;

/** Shortest 3D Euclidean clearance from the eye to the ESCAPE_DOORWAY_HEAP box (0 if inside). */
export function computeDoorwayHeapEyeClearance(
  eyeX: number,
  eyeY: number,
  eyeZ: number,
): number {
  const [cx, cy, cz] = ESCAPE_DOORWAY_HEAP.centre;
  const [sx, sy, sz] = ESCAPE_DOORWAY_HEAP.size;
  const dx = Math.max(0, Math.abs(eyeX - cx) - sx * 0.5);
  const dy = Math.max(0, Math.abs(eyeY - cy) - sy * 0.5);
  const dz = Math.max(0, Math.abs(eyeZ - cz) - sz * 0.5);
  return Math.hypot(dx, dy, dz);
}
import { createEscapeTextureAtlas } from './textures';
import {
  upgradeEscapeUnitInBrowser,
  type LoadedEscapeHeroAsset,
} from './heroLoader';
import {
  computeEscapeNightBlend,
  ESCAPE_NIGHT_SPEC,
  EscapeNightAtmosphereController,
  loadEscapeNightSkyDomeTexture,
} from './nightSky';
import { EscapeGalleryCollapseController } from './galleryCollapseFx';
import {
  createEscapeInPassWarmupDriver,
  EscapePointLightBudgetController,
  type EscapeInPassWarmupHandle,
  type EscapeInPassWarmupOptions,
} from './escapePointLightBudget';
import {
  acquireSharedFallingSandMaps,
  type OwnedSharedFallingSandMaps,
} from '../shared/fallingSandMaps';
import {
  loadEscapeSandFloodMaps,
  type OwnedEscapeSandFloodMaps,
} from './sandFloodMaps';
import {
  loadEscapeCollapseAssets,
  type OwnedEscapeCollapseAssets,
} from './collapseAssets';
import {
  loadEscapeDebrisSparksAsset,
  type OwnedEscapeDebrisSparksAsset,
} from './debrisSparksAsset';
import {
  createEscapeStagedMapUploadDriver,
  createEscapeStagedMapUploadQueue,
  type EscapeStagedMapUploadDriverHandle,
} from './stagedMapUpload';
import {
  createEscapeInPassSceneHook,
  type EscapeInPassSceneHookHandle,
} from './inPassSceneHook';

const DEG2RAD = Math.PI / 180;
const SHIMMER_STREAM = hashString('escape.daylight.shimmer');
const TREMOR_STREAM = hashString('escape.collapse.tremor');

export interface EscapeBuildOptions {
  readonly seed?: number;
  readonly tier?: EscapeTier;
  /** Initial escape progression in [0, 1] (defaults to 0.5 mid-escape S12 state). */
  readonly initialProgress?: number;
  /** Whether the escape overlay starts active/visible (defaults to true). */
  readonly initialActive?: boolean;
  /** Stage escape map GPU uploads 1 per 4 frames, largest first (live mode; Ruling 538jo Item 3.1). */
  readonly stageMapUploads?: boolean;
}

export interface EscapeRoomSandLevelsM {
  readonly burial: number;
  readonly gallery: number;
  readonly keyroom: number;
  readonly bridge: number;
  readonly pillars: number;
  readonly ramp: number;
}

/**
 * Maps a single room's physical sand depth (`escapeSandLevelM[room]`, in metres)
 * to its visual sand-plane vertical offset relative to `ESCAPE_BOUNDS.floorLevelInterior`.
 * Dry rooms (`0 m`) stay tucked beneath the flagstones (`-0.28 m`); thin early films
 * (e.g. `0.016 m` in Key Room) stay low at floor level without flooding the room;
 * deeper levels track `levelM` smoothly up to `ESCAPE_SAND_FLOOD_RANGE.maxOffsetY`.
 */
export function computeRoomSandOffsetY(levelM: number, waveHeave: number): number {
  const clamped = Math.max(0, levelM);
  if (clamped <= 1e-4) return -0.28;
  const emergeT = Math.min(1, clamped / 0.08);
  const emerge = emergeT * emergeT * (3 - 2 * emergeT);
  const targetOffset = Math.min(
    ESCAPE_SAND_FLOOD_RANGE.maxOffsetY,
    -0.06 + clamped * 0.88,
  );
  const waveScale = Math.min(1, clamped / 0.15);
  return -0.28 + (targetOffset + 0.28) * emerge + waveHeave * waveScale;
}

export interface EscapeUnitResult {
  readonly group: THREE.Group;
  readonly meshes: THREE.Mesh[];
  readonly lights: THREE.Light[];
  readonly rescueSpotLight: THREE.SpotLight;
  readonly moonLight: THREE.DirectionalLight;
  readonly sandFloodInteriorMesh: THREE.Mesh;
  readonly sandFloodRampMesh: THREE.Mesh;
  readonly fallingKingMesh: THREE.Mesh;
  readonly doorwayHeapMesh: THREE.Mesh;
  readonly daylightShaftOuterMesh: THREE.Mesh;
  readonly daylightShaftCoreMesh: THREE.Mesh;
  readonly escapeReady: Promise<LoadedEscapeHeroAsset[]>;
  readonly attachInPassWarmup: (
    hostRoot: THREE.Object3D,
    options?: EscapeInPassWarmupOptions,
  ) => void;
  readonly isMapUploadQueueEmpty: () => boolean;
  readonly getMapUploadPendingCount: () => number;
  readonly flushMapUploads: (renderer?: THREE.WebGLRenderer | null) => void;
  /** Order 302: upload at most one pending XR collapse-FX or staged escape texture per frame after render. */
  readonly pumpPendingTextureUpload: (renderer: THREE.WebGLRenderer) => boolean;
  readonly setEscapeProgress: (p: number) => void;
  readonly setTombFrontCollapseProgress?: (p: number | null) => void;
  readonly setKingsToppled?: (count: number | null) => void;
  readonly setRoomSandLevels?: (levels: EscapeRoomSandLevelsM | null) => void;
  readonly setPillarsFallen?: (count: number | null) => void;
  readonly setEyePosition: (pos: readonly [number, number, number] | null) => void;
  readonly getEscapeProgress: () => number;
  readonly setActive: (active: boolean) => void;
  readonly isActive: () => boolean;
  readonly isDoorwaySealLatched: () => boolean;
  readonly update: (t: number) => void;
  readonly dispose: () => void;
  readonly getBudgetStats: () => EscapeBudgetStats;
}

function clamp01(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

function finishInstanceUpdate(mesh: THREE.InstancedMesh): void {
  mesh.instanceMatrix.needsUpdate = true;
  // setMatrixAt leaves both instance bounds cached. Consumers must see this
  // pose, not the last one visited; Three recomputes each bound on demand.
  mesh.boundingBox = null;
  mesh.boundingSphere = null;
}

/**
 * Builds the complete Phase 4 Escape Sequence (Area 9) overlay unit.
 * 100% deterministic from `seed` and `tier`; stays well within unit caps (<= 30k tris, <= 30 draw calls, <= 24 MB textures).
 */
export function buildEscapeUnit(options: EscapeBuildOptions = {}): EscapeUnitResult {
  const seed = options.seed ?? ESCAPE_DEFAULT_SEED;
  const tier: EscapeTier = options.tier ?? 'rough';
  const rng = new SeededRandom(seed);

  const atlas = createEscapeTextureAtlas(seed, tier);
  const materials = createEscapeMaterials(atlas);
  const geom = buildEscapeGeometry(materials, rng, tier);

  const group = new THREE.Group();
  group.name = `area_${ESCAPE_AREA_ID}_${ESCAPE_UNIT}`;
  group.userData = {
    isStandIn: true,
    standin: true,
    unit: ESCAPE_UNIT,
    areaId: ESCAPE_AREA_ID,
    tier,
    seed,
  };

  for (const m of geom.meshes) {
    group.add(m);
  }

  // Blinding warm canyon-mouth daylight rescue light (group `openings`)
  // Job 494xg: rescueSpotLight stays detached from the scene graph so NUM_SPOT_LIGHTS
  // never transitions 0->1 at Tomb Front or 1->0 at Canyon Mouth (avoiding two
  // full-scene shader recompiles). Its actual Tomb Front facade fill is emitted by
  // `facadeFillLight` (PointLight, managed inside ConstantPointLightPool's fixed 14).
  const rescueSpotLight = new THREE.SpotLight(
    ESCAPE_LIGHTING.rescueDaylight.color,
    ESCAPE_LIGHTING.rescueDaylight.maxIntensity * 0.5,
    ESCAPE_LIGHTING.rescueDaylight.distance,
    Math.PI / 3.4,
    0.65,
    ESCAPE_LIGHTING.rescueDaylight.decay,
  );
  rescueSpotLight.name = 'escape_canyon_daylight_rescue';
  rescueSpotLight.position.set(
    ESCAPE_LIGHTING.rescueDaylight.canyonMouthSource[0],
    ESCAPE_LIGHTING.rescueDaylight.canyonMouthSource[1],
    ESCAPE_LIGHTING.rescueDaylight.canyonMouthSource[2],
  );
  rescueSpotLight.target.position.set(
    ESCAPE_LIGHTING.rescueDaylight.canyonMouthTarget[0],
    ESCAPE_LIGHTING.rescueDaylight.canyonMouthTarget[1],
    ESCAPE_LIGHTING.rescueDaylight.canyonMouthTarget[2],
  );
  rescueSpotLight.userData = {
    isStandIn: true,
    standin: true,
    unit: ESCAPE_UNIT,
    areaId: ESCAPE_AREA_ID,
    lightGroup: 'openings',
  };

  const facadeFillLight = new THREE.PointLight(
    ESCAPE_LIGHTING.rescueDaylight.color,
    0,
    ESCAPE_LIGHTING.rescueDaylight.distance,
    ESCAPE_LIGHTING.rescueDaylight.decay,
  );
  facadeFillLight.name = 'escape_canyon_facade_fill';
  facadeFillLight.position.copy(rescueSpotLight.position);
  facadeFillLight.castShadow = false;
  facadeFillLight.userData = {
    isStandIn: true,
    standin: true,
    unit: ESCAPE_UNIT,
    areaId: ESCAPE_AREA_ID,
    lightGroup: 'openings',
  };
  group.add(facadeFillLight);

  // High overhead moonlight for collapsed Area 2 canyon front (group `night`)
  const moonLight = new THREE.DirectionalLight(
    ESCAPE_LIGHTING.nightMoon.color,
    ESCAPE_LIGHTING.nightMoon.intensity,
  );
  moonLight.name = 'escape_night_moon';
  moonLight.position.set(
    ESCAPE_LIGHTING.nightMoon.position[0],
    ESCAPE_LIGHTING.nightMoon.position[1],
    ESCAPE_LIGHTING.nightMoon.position[2],
  );
  moonLight.target.position.set(
    ESCAPE_LIGHTING.nightMoon.target[0],
    ESCAPE_LIGHTING.nightMoon.target[1],
    ESCAPE_LIGHTING.nightMoon.target[2],
  );
  moonLight.userData = {
    isStandIn: true,
    standin: true,
    unit: ESCAPE_UNIT,
    areaId: ESCAPE_AREA_ID,
    lightGroup: 'night',
  };
  group.add(moonLight, moonLight.target);

  const lights: THREE.Light[] = [facadeFillLight, moonLight];
  const nightAtmosphere = new EscapeNightAtmosphereController(seed);
  const galleryCollapseFx = new EscapeGalleryCollapseController(seed);
  const pointLightBudget = new EscapePointLightBudgetController();

  // Mutable deterministic animation state
  let progress = clamp01(options.initialProgress ?? 0.5);
  let tombFrontCollapseProgress: number | null = null;
  let kingsToppled: number | null = null;
  let roomSandLevels: EscapeRoomSandLevelsM | null = null;
  let pillarsFallen: number | null = null;
  let active = options.initialActive ?? true;
  let lastTime = 0;
  let eyePos: readonly [number, number, number] | null = null;

  const dummyMat = new THREE.Matrix4();
  const tmpPos = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();
  const tmpScale = new THREE.Vector3();
  const tmpEuler = new THREE.Euler(0, 0, 0, 'YXZ');

  const updateInstancedFalling = (
    mesh: THREE.InstancedMesh,
    seeds: readonly FallingPieceSeed[],
    t: number,
    scaleMul: number,
  ): void => {
    const activeScale = (0.25 + 0.75 * Math.min(1, progress * 1.4 + 0.15)) * scaleMul;
    for (let i = 0; i < seeds.length; i++) {
      const s = seeds[i];
      if (s.speed === 0) {
        tmpPos.set(s.x, s.endY, s.z);
        tmpEuler.set(s.rotX, s.rotY, s.rotZ);
      } else {
        const cycle = (s.phase + t * s.speed * (0.45 + 0.75 * progress) + progress * 0.55) % 1;
        // Gravity-accelerated fall curve
        const fallT = cycle * cycle;
        const y = s.startY + (s.endY - s.startY) * fallT;
        tmpPos.set(s.x, y, s.z);
        tmpEuler.set(
          s.rotX + (t * s.spinX + progress * 2.1),
          s.rotY + (t * s.spinY + progress * 1.4),
          s.rotZ + (t * s.spinZ + progress * 1.8),
        );
      }
      tmpQuat.setFromEuler(tmpEuler);
      tmpScale.set(s.scaleX * activeScale, s.scaleY * activeScale, s.scaleZ * activeScale);
      dummyMat.compose(tmpPos, tmpQuat, tmpScale);
      mesh.setMatrixAt(i, dummyMat);
    }
    finishInstanceUpdate(mesh);
  };

  const applyState = (t: number): void => {
    group.visible = active;
    // Past the canyon mouth (escape.s13b, z >= 20 m and progress >= 0.98; or progress >= 0.98
    // when no eye position is supplied, e.g. unit tests). Gating on z >= 20 m keeps the
    // doorway sand mound/rubble heap and cool moonlight facade spot visible in escape.s13a
    // (z = 16.98 m looking back at the sealed doorway) while culling them in escape.s13b (z = 23.64 m).
    const pastCanyonMouth = progress >= 0.98 && (eyePos === null || eyePos[2] >= 20.0);
    const deepInteriorEscape = progress < 0.60;
    rescueSpotLight.visible = active && progress > 0.01;
    // Job 494xg: rescueSpotLight stays detached from the scene graph always so
    // NUM_SPOT_LIGHTS never transitions 0->1 or 1->0 mid-escape; facadeFillLight
    // (PointLight inside ConstantPointLightPool) delivers the Tomb Front fill.
    if (rescueSpotLight.parent === group) {
      group.remove(rescueSpotLight, rescueSpotLight.target);
    }
    moonLight.visible = active;
    // Deep inside the tomb (progress < 0.60) OR when the ancestor scene already owns
    // `camp_sunset_sun` (Job 494xg: nightSky crossfades that single DirectionalLight
    // from sun to moon), keep moonLight detached so NUM_DIR_LIGHTS never changes
    // mid-escape while keeping moonLight.visible intact for unit state contracts.
    if (deepInteriorEscape || nightAtmosphere.hasSceneSunLight(group)) {
      if (moonLight.parent === group) {
        group.remove(moonLight, moonLight.target);
      }
    } else if (moonLight.parent !== group) {
      group.add(moonLight, moonLight.target);
    }
    geom.sandFloodInteriorMesh.visible = !pastCanyonMouth;
    geom.sandFloodRampMesh.visible = !pastCanyonMouth && !deepInteriorEscape;
    geom.sandConesMesh.visible = !pastCanyonMouth;
    geom.sandCurtainsMesh.visible = !pastCanyonMouth;
    geom.fallingKingMesh.visible = !pastCanyonMouth;
    const heapEyeClearance = eyePos
      ? computeDoorwayHeapEyeClearance(eyePos[0], eyePos[1], eyePos[2])
      : Infinity;
    const tombFrontProgress =
      tombFrontCollapseProgress !== null ? tombFrontCollapseProgress : progress;
    geom.doorwayHeapMesh.visible =
      !pastCanyonMouth &&
      !deepInteriorEscape &&
      heapEyeClearance >= ESCAPE_DOORWAY_HEAP_MIN_CLEARANCE_M &&
      (tombFrontCollapseProgress === null || tombFrontProgress > 0.001);
    geom.brokenLintelsMesh.visible = !pastCanyonMouth && !deepInteriorEscape;
    geom.ceilingChunksMesh.visible = !pastCanyonMouth;
    geom.rubbleBlocksMesh.visible = !pastCanyonMouth;
    geom.dustSheetsMesh.visible = !pastCanyonMouth;
    for (const heroName of [
      'escape_hero_doorway_frame',
      'escape_hero_doorway_masonry',
      'escape_hero_fractured_lintels',
    ]) {
      const h = group.getObjectByName(heroName);
      if (h) h.visible = !deepInteriorEscape;
    }

    const nightBlend = computeEscapeNightBlend(active, progress);
    const atmosphereNightBlend = computeEscapeNightBlend(active, progress, eyePos ? eyePos[2] : null);
    // Once fully outside the sealed tomb (nightBlend >= 0.99, s13a / s13b), cull deep-interior-only
    // escape collapse meshes occluded behind the sealed doorway breach at z = 0.82 (keep
    // sandCurtainsMesh, sandConesMesh, doorwayHeapMesh, and doorway_masonry visible).
    // Smoothly fade falling blocks, debris sparks, and ramp sand flood to 0 across
    // nightBlend = 0.72..0.99 so the visibility cut at nightBlend >= 0.99 never pops in one tick.
    const showDeepInterior = nightBlend < 0.99;
    const deepInteriorFadeRaw = Math.max(0, Math.min(1, 1 - (nightBlend - 0.72) / 0.27));
    const deepInteriorFade =
      deepInteriorFadeRaw * deepInteriorFadeRaw * (3 - 2 * deepInteriorFadeRaw);

    // 1. Rising sculpted desert-sand flood planes (Areas 8..4 interior + Area 3 ramp)
    const floodOffset =
      ESCAPE_SAND_FLOOD_RANGE.minOffsetY +
      (ESCAPE_SAND_FLOOD_RANGE.maxOffsetY - ESCAPE_SAND_FLOOD_RANGE.minOffsetY) * progress;
    const waveHeave = Math.sin(t * 1.7 + seed * 0.31) * ESCAPE_SAND_FLOOD_RANGE.waveAmplitude * (0.3 + 0.7 * progress);
    const roomDeltas = materials.desertSandFlood.userData.escapeRoomFloodDeltas as
      | EscapeFloodRoomDeltaUniforms
      | undefined;

    if (roomSandLevels) {
      const burialOff = computeRoomSandOffsetY(roomSandLevels.burial, waveHeave);
      const galleryOff = computeRoomSandOffsetY(roomSandLevels.gallery, waveHeave);
      const keyroomOff = computeRoomSandOffsetY(roomSandLevels.keyroom, waveHeave);
      const bridgeOff = computeRoomSandOffsetY(roomSandLevels.bridge, waveHeave);
      const pillarsOff = computeRoomSandOffsetY(roomSandLevels.pillars, waveHeave);
      const rampOff = computeRoomSandOffsetY(roomSandLevels.ramp, waveHeave * 0.65);

      geom.sandFloodInteriorMesh.position.y = ESCAPE_BOUNDS.floorLevelInterior + galleryOff;
      if (roomDeltas) {
        roomDeltas.uEscFloodDeltaBurial.value = burialOff - galleryOff;
        roomDeltas.uEscFloodDeltaGallery.value = 0;
        roomDeltas.uEscFloodDeltaKeyroom.value = keyroomOff - galleryOff;
        roomDeltas.uEscFloodDeltaBridge.value = bridgeOff - galleryOff;
        roomDeltas.uEscFloodDeltaPillars.value = pillarsOff - galleryOff;
      }
      geom.sandFloodRampMesh.position.y = ESCAPE_RAMP_SAND_ZONE.centre[1] + rampOff;
    } else {
      geom.sandFloodInteriorMesh.position.y = ESCAPE_BOUNDS.floorLevelInterior + floodOffset + waveHeave;
      if (roomDeltas) {
        roomDeltas.uEscFloodDeltaBurial.value = 0;
        roomDeltas.uEscFloodDeltaGallery.value = 0;
        roomDeltas.uEscFloodDeltaKeyroom.value = 0;
        roomDeltas.uEscFloodDeltaBridge.value = 0;
        roomDeltas.uEscFloodDeltaPillars.value = 0;
      }
      geom.sandFloodRampMesh.position.y =
        ESCAPE_RAMP_SAND_ZONE.centre[1] + floodOffset * 0.72 + waveHeave * 0.65;
    }
    const driftFloodUniform = (
      geom.sandConesMesh.material as THREE.Material & {
        userData?: { galleryDriftFloodY?: { value: number } };
      }
    )?.userData?.galleryDriftFloodY;
    if (driftFloodUniform) {
      driftFloodUniform.value = geom.sandFloodInteriorMesh.position.y;
    }

    // Scroll sand flood texture gently as sand surges down the corridors
    atlas.desertSand.map.offset.y = (t * 0.08 * (0.2 + progress)) % 1;

    // 2. Gallery floor sand cones grow as ceiling sand pours down
    setEscapeSandGrowth(geom.sandConesMesh, progress);

    // 3. Pouring sand curtains scroll vertically and thicken with escapeProgress
    if (materials.sandCurtain.map) {
      materials.sandCurtain.map.offset.y = (t * 0.95) % 1;
    }
    materials.sandCurtain.opacity = 0.22 + 0.54 * progress;

    // 4. Toppling gallery king pivots smoothly from upright (0 deg) through 45 deg (p=0.5) to 76 deg (p=1)
    // In live play (kingsToppled !== null), hold upright until m.escapeKingsToppled >= 2 so
    // the topple and Gallery set-back reset match mechanisms.ts; standalone setEscapeProgress(p)
    // leaves kingsToppled === null so fixed-view stills stay identical.
    const kingTiltProgress =
      kingsToppled === null ? progress : kingsToppled >= 2 ? Math.max(0.5, progress) : 0;
    const tiltDeg =
      kingTiltProgress <= 0.5
        ? ESCAPE_FALLING_KING.midTiltZDeg * (kingTiltProgress / 0.5)
        : ESCAPE_FALLING_KING.midTiltZDeg +
          (ESCAPE_FALLING_KING.maxTiltZDeg - ESCAPE_FALLING_KING.midTiltZDeg) *
            ((kingTiltProgress - 0.5) / 0.5);
    geom.fallingKingMesh.rotation.z = -tiltDeg * DEG2RAD;

    // 5. Doorway boulder heap drops/rises into full seal only as tomb front collapses behind the walker
    const heapSeal =
      tombFrontCollapseProgress !== null
        ? tombFrontProgress
        : Math.min(1, Math.max(0, (progress - 0.15) / 0.85));
    geom.doorwayHeapMesh.position.y = -(1 - heapSeal) * 1.15;
    geom.doorwayHeapMesh.scale.set(1, 0.35 + 0.65 * heapSeal, 1);

    // Subtle tremor on broken lintels
    const tremor = smoothNoise(seed, TREMOR_STREAM, 0, t * 8.5) * 0.025 * (0.25 + 0.75 * progress);
    geom.brokenLintelsMesh.position.set(tremor, Math.abs(tremor) * 0.5, 0);

    // 6. Falling painted ceiling chunks & sandstone rubble blocks (skip matrix uploads when hidden outside)
    if (showDeepInterior) {
      updateInstancedFalling(geom.ceilingChunksMesh, geom.ceilingChunkSeeds, t, deepInteriorFade);
      updateInstancedFalling(geom.rubbleBlocksMesh, geom.rubbleBlockSeeds, t, deepInteriorFade);
    }

    // 7. Rolling dust/haze sheets & swirling debris/sparks
    // Fade dustHazeSheet cleanly to 0 before showDeepInterior flips false at nightBlend >= 0.99
    // so looking back at the doorway never pops dust sheets off in a single tick.
    const dustPulse = 0.9 + 0.1 * Math.sin(t * 0.9 + seed * 0.17);
    const dustNightFade = Math.max(0, Math.min(1, 1 - nightBlend / 0.99));
    materials.dustHazeSheet.opacity = (0.30 + 0.28 * progress) * dustPulse * dustNightFade;
    geom.dustSheetsMesh.position.x = Math.sin(t * 0.35) * 0.22;

    geom.debrisSparksMesh.visible = showDeepInterior;
    if (showDeepInterior) {
      const sparkSeeds = geom.debrisSparkSeeds;
      for (let i = 0; i < sparkSeeds.length; i++) {
        const sp = sparkSeeds[i];
        const ang = sp.phase + t * sp.speed;
        tmpPos.set(
          sp.baseX + Math.sin(ang) * sp.radius,
          sp.baseY + Math.cos(ang * 0.77) * sp.radius * 0.65,
          sp.baseZ + Math.sin(ang * 0.63 + 1.2) * sp.radius,
        );
        tmpEuler.set(ang * 0.8, ang * 1.1, ang * 0.5);
        tmpQuat.setFromEuler(tmpEuler);
        const sScale = sp.scale * (0.4 + 0.6 * progress) * deepInteriorFade;
        tmpScale.set(sScale, sScale, sScale);
        dummyMat.compose(tmpPos, tmpQuat, tmpScale);
        geom.debrisSparksMesh.setMatrixAt(i, dummyMat);
      }
      finishInstanceUpdate(geom.debrisSparksMesh);
    }

    // 8. Rescue spot light intensity; daylight shaft cones stay off whenever escape is active
    // so they never disagree with Entry Ramp's night-escape daylight gate (m.escapeActive in blockout.ts:1280).
    const shimmer = 0.92 + 0.08 * smoothNoise(seed, SHIMMER_STREAM, 0, t * 2.4);
    const rescueStrength = (0.22 + 0.78 * Math.pow(progress, 0.8)) * shimmer;
    materials.daylightShaftOuter.opacity = 0;
    materials.daylightShaftCore.opacity = 0;
    geom.daylightShaftOuterMesh.visible = false;
    geom.daylightShaftCoreMesh.visible = false;
    rescueSpotLight.intensity = ESCAPE_LIGHTING.rescueDaylight.maxIntensity * rescueStrength;

    // 9. Exterior night transition (SR4 13a / 13b): smooth twilight crossfade across progress 0.58..0.90
    const outsideDoorway = eyePos !== null && eyePos[2] > 0.5;
    geom.sandFloodInteriorMesh.visible = showDeepInterior;
    geom.sandFloodRampMesh.visible = showDeepInterior;
    geom.sandConesMesh.visible = showDeepInterior && !pastCanyonMouth;
    geom.sandCurtainsMesh.visible = showDeepInterior && !pastCanyonMouth;
    geom.dustSheetsMesh.visible = showDeepInterior;
    geom.ceilingChunksMesh.visible = showDeepInterior;
    geom.rubbleBlocksMesh.visible = showDeepInterior;
    geom.brokenLintelsMesh.visible =
      showDeepInterior && !pastCanyonMouth && !deepInteriorEscape && !outsideDoorway;
    geom.fallingKingMesh.visible = showDeepInterior;
    const fallenKingVisible =
      showDeepInterior && (kingsToppled === null || kingsToppled >= 1);
    geom.fallenKingMesh.visible = fallenKingVisible;
    if (geom.fallenKingMesh.userData.isStandIn !== false) {
      const hollow = group.getObjectByName('escape_fallen_king_hollow');
      if (hollow) hollow.visible = fallenKingVisible;
    }
    for (let i = 0; i < geom.fallenPillarMeshes.length; i++) {
      geom.fallenPillarMeshes[i].visible =
        showDeepInterior && pillarsFallen !== null && pillarsFallen >= i + 1;
    }
    for (const occludedOutside of [
      'escape_hero_broken_pillar_drums',
      'escape_hero_doorway_frame',
      'escape_hero_fractured_lintels',
    ]) {
      const h = group.getObjectByName(occludedOutside);
      if (h) h.visible = showDeepInterior && !deepInteriorEscape && !outsideDoorway;
    }

    // Confine exterior night moonLight and scene-global `camp_open_sky` cool hemisphere shift
    // to outdoors (smooth cubic ramp across the tomb doorway z in [-2.0, +0.5]) so cool sky-blue
    // light never bleeds through closed roofs into Treasury or other closed rooms (Rulings 538ch, 538cp).
    const outdoorMoonRaw =
      eyePos === null ? 1 : Math.max(0, Math.min(1, (eyePos[2] - -2.0) / 2.5));
    const outdoorMoonFactor = outdoorMoonRaw * outdoorMoonRaw * (3 - 2 * outdoorMoonRaw);

    // Restore any PointLight intensities suppressed on the prior frame before
    // nightAtmosphere.apply() snapshots baseline intensities (e.g. camp_oil_lamp_light),
    // so night transition never captures 0 and never leaves the camp lamp dark after night
    // ends (Ruling 538mr).
    pointLightBudget.restore();
    nightAtmosphere.apply(
      group,
      atmosphereNightBlend,
      t,
      active ? progress : 0,
      outdoorMoonFactor,
      eyePos ? eyePos[2] : null,
    );
    galleryCollapseFx.apply(group, active, progress);
    pointLightBudget.apply(group, active, eyePos);

    if (atmosphereNightBlend > 0.001) {
      // Smoothly swing moonlight across z = 9.5..15.5 m on the real walk (or progress 0.93..0.99
      // when eyePos is unset) so the tomb facade never jumps in lighting during the z ~ 8 m
      // look-back crossing while escape.s13a (z = 16.98 m) and escape.s13b (z = 23.64 m) stay
      // bit-for-bit identical.
      const s13bSwingRaw =
        eyePos !== null
          ? Math.max(0, Math.min(1, (eyePos[2] - 9.5) / 6.0))
          : Math.max(0, Math.min(1, (progress - 0.93) / 0.06));
      const s13bSwing = s13bSwingRaw * s13bSwingRaw * (3 - 2 * s13bSwingRaw);
      const targetMoonColor = new THREE.Color(ESCAPE_NIGHT_SPEC.moonColorHex).lerp(
        new THREE.Color(ESCAPE_NIGHT_SPEC.s13bMoonColorHex),
        s13bSwing,
      );
      const targetMoonIntensity =
        ESCAPE_NIGHT_SPEC.moonIntensity +
        (ESCAPE_NIGHT_SPEC.s13bMoonIntensity - ESCAPE_NIGHT_SPEC.moonIntensity) * s13bSwing;
      const targetMoonPosX =
        ESCAPE_NIGHT_SPEC.moonPosition[0] +
        (ESCAPE_NIGHT_SPEC.s13bMoonPosition[0] - ESCAPE_NIGHT_SPEC.moonPosition[0]) * s13bSwing;
      const targetMoonPosY =
        ESCAPE_NIGHT_SPEC.moonPosition[1] +
        (ESCAPE_NIGHT_SPEC.s13bMoonPosition[1] - ESCAPE_NIGHT_SPEC.moonPosition[1]) * s13bSwing;
      const targetMoonPosZ =
        ESCAPE_NIGHT_SPEC.moonPosition[2] +
        (ESCAPE_NIGHT_SPEC.s13bMoonPosition[2] - ESCAPE_NIGHT_SPEC.moonPosition[2]) * s13bSwing;
      const targetMoonTgtX =
        ESCAPE_NIGHT_SPEC.moonTarget[0] +
        (ESCAPE_NIGHT_SPEC.s13bMoonTarget[0] - ESCAPE_NIGHT_SPEC.moonTarget[0]) * s13bSwing;
      const targetMoonTgtY =
        ESCAPE_NIGHT_SPEC.moonTarget[1] +
        (ESCAPE_NIGHT_SPEC.s13bMoonTarget[1] - ESCAPE_NIGHT_SPEC.moonTarget[1]) * s13bSwing;
      const targetMoonTgtZ =
        ESCAPE_NIGHT_SPEC.moonTarget[2] +
        (ESCAPE_NIGHT_SPEC.s13bMoonTarget[2] - ESCAPE_NIGHT_SPEC.moonTarget[2]) * s13bSwing;

      moonLight.color
        .setHex(ESCAPE_LIGHTING.nightMoon.color)
        .lerp(targetMoonColor, atmosphereNightBlend);
      moonLight.intensity =
        (ESCAPE_LIGHTING.nightMoon.intensity +
          (targetMoonIntensity - ESCAPE_LIGHTING.nightMoon.intensity) * atmosphereNightBlend) *
        outdoorMoonFactor;
      moonLight.position.set(
        ESCAPE_LIGHTING.nightMoon.position[0] +
          (targetMoonPosX - ESCAPE_LIGHTING.nightMoon.position[0]) * atmosphereNightBlend,
        ESCAPE_LIGHTING.nightMoon.position[1] +
          (targetMoonPosY - ESCAPE_LIGHTING.nightMoon.position[1]) * atmosphereNightBlend,
        ESCAPE_LIGHTING.nightMoon.position[2] +
          (targetMoonPosZ - ESCAPE_LIGHTING.nightMoon.position[2]) * atmosphereNightBlend,
      );
      moonLight.target.position.set(
        ESCAPE_LIGHTING.nightMoon.target[0] +
          (targetMoonTgtX - ESCAPE_LIGHTING.nightMoon.target[0]) * atmosphereNightBlend,
        ESCAPE_LIGHTING.nightMoon.target[1] +
          (targetMoonTgtY - ESCAPE_LIGHTING.nightMoon.target[1]) * atmosphereNightBlend,
        ESCAPE_LIGHTING.nightMoon.target[2] +
          (targetMoonTgtZ - ESCAPE_LIGHTING.nightMoon.target[2]) * atmosphereNightBlend,
      );
      rescueSpotLight.color
        .setHex(ESCAPE_LIGHTING.rescueDaylight.color)
        .lerp(new THREE.Color(ESCAPE_NIGHT_SPEC.facadeSpotColorHex), atmosphereNightBlend);
      rescueSpotLight.intensity =
        rescueSpotLight.intensity +
        (ESCAPE_NIGHT_SPEC.facadeSpotIntensity - rescueSpotLight.intensity) * atmosphereNightBlend;
      rescueSpotLight.penumbra = 0.65 + (0.85 - 0.65) * atmosphereNightBlend;
      rescueSpotLight.position.set(
        ESCAPE_LIGHTING.rescueDaylight.canyonMouthSource[0] +
          (ESCAPE_NIGHT_SPEC.facadeSpotPosition[0] - ESCAPE_LIGHTING.rescueDaylight.canyonMouthSource[0]) * atmosphereNightBlend,
        ESCAPE_LIGHTING.rescueDaylight.canyonMouthSource[1] +
          (ESCAPE_NIGHT_SPEC.facadeSpotPosition[1] - ESCAPE_LIGHTING.rescueDaylight.canyonMouthSource[1]) * atmosphereNightBlend,
        ESCAPE_LIGHTING.rescueDaylight.canyonMouthSource[2] +
          (ESCAPE_NIGHT_SPEC.facadeSpotPosition[2] - ESCAPE_LIGHTING.rescueDaylight.canyonMouthSource[2]) * atmosphereNightBlend,
      );
      rescueSpotLight.target.position.set(
        ESCAPE_LIGHTING.rescueDaylight.canyonMouthTarget[0] +
          (ESCAPE_NIGHT_SPEC.facadeSpotTarget[0] - ESCAPE_LIGHTING.rescueDaylight.canyonMouthTarget[0]) * atmosphereNightBlend,
        ESCAPE_LIGHTING.rescueDaylight.canyonMouthTarget[1] +
          (ESCAPE_NIGHT_SPEC.facadeSpotTarget[1] - ESCAPE_LIGHTING.rescueDaylight.canyonMouthTarget[1]) * atmosphereNightBlend,
        ESCAPE_LIGHTING.rescueDaylight.canyonMouthTarget[2] +
          (ESCAPE_NIGHT_SPEC.facadeSpotTarget[2] - ESCAPE_LIGHTING.rescueDaylight.canyonMouthTarget[2]) * atmosphereNightBlend,
      );
      const shaftFade = 1 - atmosphereNightBlend;
      materials.daylightShaftOuter.opacity = 0;
      materials.daylightShaftCore.opacity = 0;
      geom.daylightShaftOuterMesh.visible = false;
      geom.daylightShaftCoreMesh.visible = false;
      // Fade glowing interior debris sparks & warm dust haze out into cool moonlit mist outside
      geom.debrisSparksMesh.visible = active && nightBlend < 0.98;
      materials.debrisSpark.opacity = 0.92 * shaftFade;
      materials.dustHazeSheet.color
        .setHex(0xf0be62)
        .lerp(new THREE.Color(0x8eaad6), atmosphereNightBlend);
      materials.dustHazeSheet.opacity *= 1 - 0.72 * atmosphereNightBlend;
      // Compensate for the dusty desert-ochre sandCurtain albedo with a cool
      // slate-silver multiplier at night so the pouring doorway sand trickle
      // reads as neutral silver-moonlit limestone dust matching the impact mist below (SR4 13a)
      materials.sandCurtain.color
        .setHex(0xe8d5b0)
        .lerp(new THREE.Color(0x6c7c98), atmosphereNightBlend);
      materials.sandCurtain.emissive
        .setHex(0xa68c60)
        .lerp(new THREE.Color(0x282e3a), atmosphereNightBlend);
      materials.sandCurtain.emissiveIntensity = 0.48 + (0.14 - 0.48) * atmosphereNightBlend;
      materials.sandCurtain.opacity *= 1 - 0.45 * atmosphereNightBlend;
    } else {
      moonLight.color.setHex(ESCAPE_LIGHTING.nightMoon.color);
      moonLight.intensity = ESCAPE_LIGHTING.nightMoon.intensity * outdoorMoonFactor;
      moonLight.position.set(
        ESCAPE_LIGHTING.nightMoon.position[0],
        ESCAPE_LIGHTING.nightMoon.position[1],
        ESCAPE_LIGHTING.nightMoon.position[2],
      );
      moonLight.target.position.set(
        ESCAPE_LIGHTING.nightMoon.target[0],
        ESCAPE_LIGHTING.nightMoon.target[1],
        ESCAPE_LIGHTING.nightMoon.target[2],
      );
      rescueSpotLight.color.setHex(ESCAPE_LIGHTING.rescueDaylight.color);
      rescueSpotLight.penumbra = 0.65;
      rescueSpotLight.position.set(
        ESCAPE_LIGHTING.rescueDaylight.canyonMouthSource[0],
        ESCAPE_LIGHTING.rescueDaylight.canyonMouthSource[1],
        ESCAPE_LIGHTING.rescueDaylight.canyonMouthSource[2],
      );
      rescueSpotLight.target.position.set(
        ESCAPE_LIGHTING.rescueDaylight.canyonMouthTarget[0],
        ESCAPE_LIGHTING.rescueDaylight.canyonMouthTarget[1],
        ESCAPE_LIGHTING.rescueDaylight.canyonMouthTarget[2],
      );
      geom.daylightShaftOuterMesh.visible = false;
      geom.daylightShaftCoreMesh.visible = false;
      geom.debrisSparksMesh.visible = active;
      materials.debrisSpark.opacity = 0.92;
      materials.dustHazeSheet.color.setHex(0xdcb474);
      materials.sandCurtain.color.setHex(0xe8d5b0);
      materials.sandCurtain.emissive.setHex(0xa68c60);
      materials.sandCurtain.emissiveIntensity = 0.48;
    }

    // Mirror rescueSpotLight's Tomb Front facade fill onto facadeFillLight (PointLight)
    // when at Tomb Front (intensity=0 deep inside tomb or past canyon mouth).
    facadeFillLight.color.copy(rescueSpotLight.color);
    facadeFillLight.position.copy(rescueSpotLight.position);
    facadeFillLight.intensity =
      !active || pastCanyonMouth || deepInteriorEscape ? 0 : rescueSpotLight.intensity;
  };

  const setEscapeProgress = (p: number): void => {
    progress = clamp01(p);
    tombFrontCollapseProgress = null;
    kingsToppled = null;
    applyState(lastTime);
  };

  const setTombFrontCollapseProgress = (p: number | null): void => {
    tombFrontCollapseProgress = p === null ? null : clamp01(p);
    applyState(lastTime);
  };

  const setKingsToppled = (count: number | null): void => {
    kingsToppled = count === null ? null : Math.max(0, Math.floor(count));
    applyState(lastTime);
  };

  const setRoomSandLevels = (levels: EscapeRoomSandLevelsM | null): void => {
    roomSandLevels = levels ? { ...levels } : null;
    applyState(lastTime);
  };

  const setPillarsFallen = (count: number | null): void => {
    pillarsFallen = count === null ? null : Math.max(0, Math.floor(count));
    applyState(lastTime);
  };

  const setEyePosition = (pos: readonly [number, number, number] | null): void => {
    eyePos = pos;
    applyState(lastTime);
  };

  const stagedMapQueue = options.stageMapUploads === true
    ? createEscapeStagedMapUploadQueue()
    : null;
  let stagedMapDriver: EscapeStagedMapUploadDriverHandle | null = null;

  const setActive = (nextActive: boolean): void => {
    active = Boolean(nextActive);
    // Order 302: only flush without a renderer when no live in-pass driver is attached.
    // In live play, stagedMapDriver + pumpPendingTextureUpload drain remaining maps 1/frame
    // via renderer.initTexture() before binding, preventing a first-Gallery-draw upload burst.
    if (active && !stagedMapDriver && stagedMapQueue && !stagedMapQueue.isEmpty()) {
      stagedMapQueue.flush();
    }
    applyState(lastTime);
  };

  let inPassSceneHook: EscapeInPassSceneHookHandle | null = null;
  let inPassHostRoot: THREE.Object3D | null = null;
  let stagedMapsAllEnqueued = false;

  const update = (t: number): void => {
    lastTime = t;
    if (inPassSceneHook && inPassHostRoot && !inPassSceneHook.isAttached() && inPassSceneHook.hasWork()) {
      inPassSceneHook.attach(inPassHostRoot);
    }
    applyState(t);
  };

  // Initialize deterministic state at t = 0
  update(0);

  // Compute exact budget stats
  let triangles = 0;
  for (const m of geom.meshes) {
    const baseTris = countGeometryTriangles(m.geometry);
    if (m instanceof THREE.InstancedMesh) {
      triangles += baseTris * m.count;
    } else {
      triangles += baseTris;
    }
  }

  const budgetStats: EscapeBudgetStats = {
    triangles,
    drawCalls: geom.meshes.length,
    textureBytes: atlas.totalBytes,
    textureMb: Number((atlas.totalBytes / (1024 * 1024)).toFixed(3)),
    lights: lights.length,
    meshes: geom.meshes.length,
  };

  let disposed = false;
  const heroDisposables: LoadedEscapeHeroAsset[] = [];
  let sharedSandMaps: OwnedSharedFallingSandMaps | null = null;
  let sandFloodMaps: OwnedEscapeSandFloodMaps | null = null;
  let collapseAssets: OwnedEscapeCollapseAssets | null = null;
  let debrisSparksAsset: OwnedEscapeDebrisSparksAsset | null = null;
  const escapeReady = Promise.all([
    upgradeEscapeUnitInBrowser(
      {
        group,
        brokenLintelsMesh: geom.brokenLintelsMesh,
        ceilingChunksMesh: geom.ceilingChunksMesh,
        rubbleBlocksMesh: geom.rubbleBlocksMesh,
        doorwayHeapMesh: geom.doorwayHeapMesh,
        sandConesMesh: geom.sandConesMesh,
        fallingKingMesh: geom.fallingKingMesh,
        fallenKingMesh: geom.fallenKingMesh,
        fallenPillarMeshes: geom.fallenPillarMeshes,
      },
      {
        isDisposed: () => disposed,
        stagedQueue: stagedMapQueue ?? undefined,
      },
    ),
    acquireSharedFallingSandMaps(),
    loadEscapeNightSkyDomeTexture(),
    loadEscapeSandFloodMaps(),
    loadEscapeCollapseAssets(),
    loadEscapeDebrisSparksAsset(),
  ]).then(([loaded, sandMaps, skyTex, floodMaps, loadedCollapse, loadedDebrisSparks]) => {
    heroDisposables.push(...loaded);
    if (loadedCollapse) {
      if (disposed) {
        loadedCollapse.dispose();
      } else {
        collapseAssets = loadedCollapse;
        if (stagedMapQueue) {
          let collapseMapsReady = 0;
          const onCollapseMapReady = () => {
            collapseMapsReady += 1;
            if (!disposed && collapseMapsReady >= 2) {
              galleryCollapseFx.setCollapseAssets(loadedCollapse);
            }
          };
          stagedMapQueue.enqueue({
            id: 'escape/maps/collapse_flagstones_albedo',
            texture: loadedCollapse.flagstonesMap,
            apply: onCollapseMapReady,
          });
          stagedMapQueue.enqueue({
            id: 'escape/maps/collapse_ceiling_depth_albedo',
            texture: loadedCollapse.ceilingDepthMap,
            apply: onCollapseMapReady,
          });
        } else {
          galleryCollapseFx.setCollapseAssets(loadedCollapse);
        }
      }
    }
    if (loadedDebrisSparks) {
      if (disposed) {
        loadedDebrisSparks.dispose();
      } else {
        debrisSparksAsset = loadedDebrisSparks;
        const applyDebrisSparks = () => {
          if (disposed) return;
          geom.debrisSparksMesh.geometry = loadedDebrisSparks.geometry;
          materials.debrisSpark.map = loadedDebrisSparks.map;
          materials.debrisSpark.needsUpdate = true;
          geom.debrisSparksMesh.userData.standin = false;
          geom.debrisSparksMesh.userData.isStandIn = false;
        };
        if (stagedMapQueue) {
          stagedMapQueue.enqueue({
            id: 'escape/maps/debris_spark_albedo',
            texture: loadedDebrisSparks.map,
            apply: applyDebrisSparks,
          });
        } else {
          applyDebrisSparks();
        }
      }
    }
    if (sandMaps) {
      if (disposed) {
        sandMaps.dispose();
      } else {
        sharedSandMaps = sandMaps;
        sandMaps.curtain.repeat.set(1, 2);
        const applyCurtain = () => {
          if (disposed) return;
          materials.sandCurtain.map = sandMaps.curtain;
          materials.sandCurtain.needsUpdate = true;
          geom.sandCurtainsMesh.userData.standin = false;
          geom.sandCurtainsMesh.userData.isStandIn = false;
        };
        const applyPlume = () => {
          if (disposed) return;
          materials.dustHazeSheet.map = sandMaps.plume;
          materials.dustHazeSheet.needsUpdate = true;
          geom.dustSheetsMesh.userData.standin = false;
          geom.dustSheetsMesh.userData.isStandIn = false;
        };
        if (stagedMapQueue) {
          stagedMapQueue.enqueue({
            id: 'escape/maps/shared_sand_curtain',
            texture: sandMaps.curtain,
            apply: applyCurtain,
          });
          stagedMapQueue.enqueue({
            id: 'escape/maps/shared_sand_plume',
            texture: sandMaps.plume,
            apply: applyPlume,
          });
        } else {
          applyCurtain();
          applyPlume();
        }
      }
    }
    if (skyTex) {
      if (disposed) {
        skyTex.dispose();
      } else {
        // Order 495bu Part B: register skyTex immediately so prebuild(group) skips
        // generating the procedural 1024x256 DataTexture when creating skyDome.
        nightAtmosphere.setSkyDomeTexture(skyTex);
        if (stagedMapQueue) {
          stagedMapQueue.enqueue({
            id: 'escape/maps/night_sky_dome',
            texture: skyTex,
            apply: () => {
              if (!disposed) nightAtmosphere.setSkyDomeTexture(skyTex);
            },
          });
        }
      }
    }
    if (floodMaps) {
      if (disposed) {
        floodMaps.dispose();
      } else {
        sandFloodMaps = floodMaps;
        const applyFloodAlbedo = () => {
          if (disposed) return;
          materials.desertSandFlood.map = floodMaps.map;
          materials.desertSandFlood.needsUpdate = true;
          materials.desertSandCone.map = floodMaps.map;
          materials.desertSandCone.needsUpdate = true;
          geom.sandFloodInteriorMesh.userData.standin = false;
          geom.sandFloodInteriorMesh.userData.isStandIn = false;
          geom.sandFloodRampMesh.userData.standin = false;
          geom.sandFloodRampMesh.userData.isStandIn = false;
        };
        const applyFloodRoughness = () => {
          if (disposed) return;
          materials.desertSandFlood.roughnessMap = floodMaps.roughnessMap;
          materials.desertSandFlood.needsUpdate = true;
          materials.desertSandCone.roughnessMap = floodMaps.roughnessMap;
          materials.desertSandCone.needsUpdate = true;
        };
        const applyFloodBump = () => {
          if (disposed) return;
          materials.desertSandFlood.bumpMap = floodMaps.bumpMap;
          materials.desertSandFlood.needsUpdate = true;
          materials.desertSandCone.bumpMap = floodMaps.bumpMap;
          materials.desertSandCone.needsUpdate = true;
        };
        if (stagedMapQueue) {
          stagedMapQueue.enqueue({
            id: 'escape/maps/sand_flood_albedo',
            texture: floodMaps.map,
            apply: applyFloodAlbedo,
          });
          stagedMapQueue.enqueue({
            id: 'escape/maps/sand_flood_roughness',
            texture: floodMaps.roughnessMap,
            apply: applyFloodRoughness,
          });
          stagedMapQueue.enqueue({
            id: 'escape/maps/sand_flood_bump',
            texture: floodMaps.bumpMap,
            apply: applyFloodBump,
          });
        } else {
          applyFloodAlbedo();
          applyFloodRoughness();
          applyFloodBump();
        }
      }
    }
    stagedMapsAllEnqueued = true;
    if (active && !stagedMapDriver && stagedMapQueue && !stagedMapQueue.isEmpty()) {
      stagedMapQueue.flush();
    }
    return loaded;
  });

  let inPassWarmup: EscapeInPassWarmupHandle | null = null;
  const attachInPassWarmup = (
    hostRoot: THREE.Object3D,
    warmupOptions?: EscapeInPassWarmupOptions,
  ): void => {
    if (disposed) return;
    inPassHostRoot = hostRoot;
    // Order 495bu Part B (Ruling 538zt): Pre-build and attach skyDome, starfield, exterior
    // framing, and gallery collapse FX hidden (`visible = false`) under `escapeUnit.group` (area 9)
    // off the walking frame so shared XR warm-up queues discover and compile all Escape shaders
    // 1 mesh/frame well before mask lift and Key Room run-out.
    nightAtmosphere.prebuild(group);
    galleryCollapseFx.prebuild(group);
    if (!inPassSceneHook) {
      inPassSceneHook = createEscapeInPassSceneHook();
    }
    if (stagedMapQueue && !stagedMapDriver) {
      stagedMapDriver = createEscapeStagedMapUploadDriver(stagedMapQueue);
      inPassSceneHook.addWorker({
        driver: stagedMapDriver.driver,
        isDone: () => disposed || (stagedMapsAllEnqueued && stagedMapQueue.isEmpty()),
      });
    }
    if (!inPassWarmup) {
      inPassWarmup = createEscapeInPassWarmupDriver(group, {
        // Strictly past gallery_scorpion_fight (z = -96.0) so zero shader compiles fire during
        // the fight; 1 unique-material mesh per frame across the quiet post-fight Gallery-to-Burial
        // walk (z in [-109.5, -97.5]) finishes before burial_lid_open with no perceptible stall.
        minZ: -109.5,
        maxZ: -97.5,
        batchSize: 1,
        returnAxisAreaIds: ['8', '7', '6', '5', '4', '3'],
        jitOffscreen: true,
        // Ruling 538qd: begin lid-open warmup when Door 5 opens OR when the eye is within 3 m of
        // the sarcophagus ([0, -2.625, -110.25]), whichever is first (never gated on z <= -110.0).
        lidOpenSarcophagusCenter: [0.0, -2.625, -110.25],
        lidOpenSarcophagusRadiusM: 3.0,
        lidOpenSkipFrames: 2,
        collectLidOpenMeshes: (scene) => [
          ...galleryCollapseFx.ensureHiddenWarmupMeshes(scene),
          geom.sandFloodInteriorMesh,
          geom.sandFloodRampMesh,
          geom.sandConesMesh,
          geom.sandCurtainsMesh,
          geom.dustSheetsMesh,
          geom.ceilingChunksMesh,
          geom.rubbleBlocksMesh,
          geom.debrisSparksMesh,
          geom.fallingKingMesh,
          geom.fallenKingMesh,
          ...nightAtmosphere.ensureHiddenWarmupMeshes(scene),
        ],
        ...warmupOptions,
      });
      if (!inPassWarmup.isDone()) {
        const warmupHandle = inPassWarmup;
        inPassSceneHook.addWorker({
          driver: warmupHandle.driver,
          isDone: () => disposed || warmupHandle.isDone(),
        });
      }
    }
    // Neither driver mesh ever joins the scene graph; both run via scene.onBeforeRender.
    inPassSceneHook.attach(hostRoot);
  };

  const dispose = (): void => {
    disposed = true;
    inPassSceneHook?.dispose();
    inPassSceneHook = null;
    inPassHostRoot = null;
    stagedMapDriver?.dispose();
    stagedMapDriver = null;
    stagedMapQueue?.dispose();
    inPassWarmup?.dispose();
    inPassWarmup = null;
    pointLightBudget.dispose();
    nightAtmosphere.dispose();
    galleryCollapseFx.dispose();
    collapseAssets?.dispose();
    collapseAssets = null;
    debrisSparksAsset?.dispose();
    debrisSparksAsset = null;
    sharedSandMaps?.dispose();
    sharedSandMaps = null;
    sandFloodMaps?.dispose();
    sandFloodMaps = null;
    for (const h of heroDisposables) h.dispose();
    heroDisposables.length = 0;
    for (const d of geom.disposables) d.dispose();
    materials.dispose();
    atlas.dispose();
  };

  return {
    group,
    meshes: geom.meshes,
    lights,
    rescueSpotLight,
    moonLight,
    sandFloodInteriorMesh: geom.sandFloodInteriorMesh,
    sandFloodRampMesh: geom.sandFloodRampMesh,
    fallingKingMesh: geom.fallingKingMesh,
    doorwayHeapMesh: geom.doorwayHeapMesh,
    daylightShaftOuterMesh: geom.daylightShaftOuterMesh,
    daylightShaftCoreMesh: geom.daylightShaftCoreMesh,
    escapeReady,
    attachInPassWarmup,
    isMapUploadQueueEmpty: () => (stagedMapQueue ? stagedMapQueue.isEmpty() : true),
    getMapUploadPendingCount: () => (stagedMapQueue ? stagedMapQueue.getPendingCount() : 0),
    flushMapUploads: (renderer?: THREE.WebGLRenderer | null) => {
      stagedMapQueue?.flush(renderer);
    },
    pumpPendingTextureUpload: (renderer: THREE.WebGLRenderer): boolean => {
      if (disposed) return false;
      if (active && stagedMapQueue && !stagedMapQueue.isEmpty()) {
        return stagedMapQueue.pumpNow(renderer) !== null;
      }
      if (inPassWarmup?.pumpXrTextureUpload(renderer)) {
        return true;
      }
      return false;
    },
    setEscapeProgress,
    setTombFrontCollapseProgress,
    setKingsToppled,
    setRoomSandLevels,
    setPillarsFallen,
    setEyePosition,
    getEscapeProgress: () => progress,
    setActive,
    isActive: () => active,
    isDoorwaySealLatched: () => active && nightAtmosphere.isDoorwaySealLatched(),
    update,
    dispose,
    getBudgetStats: () => budgetStats,
  };
}

export * from './heroLoader';
export {
  ESCAPE_AREA_ID,
  ESCAPE_BOUNDS,
  ESCAPE_BUDGET,
  ESCAPE_DEFAULT_SEED,
  ESCAPE_UNIT,
  type EscapeBudgetStats,
  type EscapeTier,
};
