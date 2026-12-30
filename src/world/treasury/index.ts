// Phase 4 builder for Area 4a (The side room / treasury).
// Deterministic seeded PRNG, staging-in-code Three.js geometry + PBR textures (stand-in), zero external URLs, zero bpy.

import * as THREE from 'three';
import { setTorchPlumeTime } from '../shared/softFlames';
import { hashString, SeededRandom, smoothNoise } from '../../core/random';
import { loadSection, sectionLoadRetry } from '../../core/sectionLoadRetry';
import { buildTreasuryGeometry, countGeometryTriangles, makeTransform } from './geometry';

/**
 * The name of the Treasury's section in the scene's deferred loading (`src/scenes/blockoutCore.ts`, the group Door 2
 * waits on).
 */
export const TREASURY_SECTION = 'pillars_treasury';
import { createTreasuryMaterials } from './materials';
import {
  computeSmallCreaturePose,
  TREASURY_AREA_ID,
  TREASURY_BOUNDS,
  TREASURY_BUDGET,
  TREASURY_DEFAULT_SEED,
  TREASURY_DOOR,
  TREASURY_SCONCE,
  TREASURY_SMALL_CREATURES,
  TREASURY_UNIT,
  type TreasuryTier,
} from './spec';
import { createTreasuryTextureAtlas } from './textures';
import {
  TREASURY_COINS_DEFAULT_POS,
  TREASURY_POT_COIN_CUE_MAP,
  TREASURY_POT_DEFAULT_POS,
  TreasuryPotCoinEmitter,
  toTreasuryWalkEvent,
  type TreasuryBreakCause,
  type TreasuryPotSizeClass,
  type TreasurySoundCueId,
  type TreasurySoundEvent,
  type TreasurySoundEventListener,
  type TreasurySoundEventName,
  type TreasurySoundVec3,
  type TreasuryWalkEventLike,
} from './potCoinEvents';
import {
  installBlenderAsset, loadBlenderAsset,
  defaultBlenderAssetIo,
  TREASURY_ASSET,
  TREASURY_PLAY_ASSET,
  type BlenderAssetIo,
  type LoadedBlenderAsset,
} from '../pillarsTreasury/blenderAssets';
import {
  attachTreasuryFallenFigure,
  TREASURY_FALLEN_FIGURE_REPLACES,
  type LoadedTreasuryFallenFigure,
} from './fallenFigureAsset';
import { attachTreasuryClayJars, type LoadedTreasuryClayJars } from './clayJarsAsset';
import { attachTreasurySpokedWheel, type LoadedTreasurySpokedWheel } from './spokedWheelAsset';
import { attachTreasuryBanglesBeads, type TreasuryBanglesHandle } from './banglesBeadsAsset';
import { attachTreasurySmallScorpions, type TreasurySmallScorpionsHandle } from './smallScorpionsAsset';
import { attachTreasuryCoins, type TreasuryCoinsHandle } from './coinsAsset';
import { attachTreasuryScarabs, type TreasuryScarabsHandle } from './scarabsAsset';
import { attachTreasuryHeroChest, type LoadedTreasuryHeroChest } from './heroChestAsset';
import { attachTreasuryBronzeArtifacts, type LoadedTreasuryBronzeArtifacts } from './bronzeArtifactsAsset';
import { attachTreasuryScorpionJewel, type LoadedTreasuryScorpionJewel } from './scorpionJewelAsset';
import { attachTreasuryRockCeiling, type LoadedTreasuryRockCeiling } from './rockCeilingAsset';
import { attachTreasuryCobwebs, type LoadedTreasuryCobwebs } from './cobwebsAsset';
import { attachTreasuryWallDustVeil, type TreasuryWallDustVeilHandle } from './wallDustVeilAsset';
import {
  attachTreasuryAmphoraDustDrifts,
  TREASURY_AMPHORA_DUST_DRIFTS_MESH_NAME,
  type TreasuryAmphoraDustDriftsHandle,
} from './amphoraDustDriftsAsset';
import { attachTreasuryDustMoteCard, type TreasuryDustMotesHandle } from './dustMoteCard';
import { attachTreasurySconceFlames, type TreasurySconceFlamesHandle } from './sconceFlamesAsset';

export const TREASURY_SHELL_ASSET_URLS = {
  glb: '/assets/pillars_treasury/treasury.glb',
  albedo: '/assets/pillars_treasury/treasury_albedo.png',
  normal: '/assets/pillars_treasury/treasury_normal.png',
  orm: '/assets/pillars_treasury/treasury_orm.png',
  roughAlbedo: '/assets/pillars_treasury/treasury_rough_albedo.png',
  roughNormal: '/assets/pillars_treasury/treasury_rough_normal.png',
  roughOrm: '/assets/pillars_treasury/treasury_rough_orm.png',
} as const;

const DEG2RAD = Math.PI / 180;
const FLICKER_STREAM = hashString('treasury.sconce.flicker');

/**
 * Exact bounding boxes and downward Y seating shifts for the five upright gold heap
 * vessels inside `treasury.glb` so every pedestal foot embeds cleanly into the sculpted
 * sand mound with zero air gap from player eye height (Ruling 538cc (f)).
 */
export const TREASURY_GOLD_HEAP_VESSEL_SEATING = [
  { id: 'center_tall_ewer', minX: 7.04, maxX: 7.32, minY: -3.08, maxY: -2.48, minZ: -41.84, maxZ: -41.56, dy: -0.115 },
  { id: 'small_left_ewer',  minX: 6.52, maxX: 6.75, minY: -3.17, maxY: -2.69, minZ: -41.66, maxZ: -41.44, dy: -0.030 },
  { id: 'left_large_urn',   minX: 6.41, maxX: 6.81, minY: -3.18, maxY: -2.53, minZ: -41.15, maxZ: -40.75, dy: -0.180 },
  { id: 'right_urn',        minX: 7.75, maxX: 8.09, minY: -3.27, maxY: -2.70, minZ: -41.92, maxZ: -41.58, dy: -0.115 },
  { id: 'front_goblet',     minX: 7.75, maxX: 7.95, minY: -3.22, maxY: -2.94, minZ: -41.15, maxZ: -40.95, dy: -0.040 },
] as const;

export interface TreasuryBuildOptions {
  readonly seed?: number;
  readonly tier?: TreasuryTier;
  /** Whether the warm wall sconce starts lit (defaults to true; set false for SP5 dark-start gameplay). */
  readonly sconceLit?: boolean;
  /** Reads for the Blender-built doorway, chests, vessels, table and sconce; false keeps the code-built unit. Default: the browser's own. */
  readonly blenderAssets?: BlenderAssetIo | false;
  /** Select just the figure detail. The other room assets keep their own tier. False is the comparison control. */
  readonly figureTier?: TreasuryTier | false;
  /** Shell maps only. Geometry, interactive props and the backup room stay unchanged. */
  readonly shellTier?: TreasuryTier;
  /**
   * Time-slice procedural PBR texture generation across ~8 ms macrotask slices so the
   * main thread is never blocked during live area builds (Ruling 504x).
   * Defaults to true in browser environments (`typeof window !== 'undefined'`) and false in Node/Vitest.
   */
  readonly deferTextures?: boolean;
  /** Target work budget per procedural texture slice in ms (default 8 ms). */
  readonly textureTickBudgetMs?: number;
}

export interface TreasuryBudgetStats {
  readonly triangles: number;
  readonly drawCalls: number;
  readonly textureBytes: number;
  readonly textureMb: number;
  readonly lights: number;
  readonly tier: TreasuryTier;
}

export interface TreasuryUnitResult {
  readonly group: THREE.Group;
  readonly meshes: THREE.Mesh[];
  readonly lights: THREE.PointLight[];
  readonly update: (t: number) => void;
  readonly dispose: () => void;
  readonly getBudgetStats: () => TreasuryBudgetStats;
  readonly setSconceLit: (lit: boolean) => void;
  readonly setChestOpen: (openProgress: number) => void;
  readonly setJewelTaken: (taken: boolean) => void;
  readonly setWallBrushed: (brushed: boolean) => void;
  readonly setCreaturesScattered: (scattered: boolean, atTime?: number) => void;
  /** Resolves true once the Blender-built asset stands in the group, false when the code-built unit stays (fallback). */
  readonly blenderReady: Promise<boolean>;
  /** Resolves once all procedural PBR textures have been filled and committed. */
  readonly texturesReady: Promise<void>;
  /** Longest single procedural texture generation slice in ms. */
  readonly getTextureMaxTickMs: () => number;
  readonly getBlenderAsset: () => LoadedBlenderAsset | null;
  readonly getFallenFigureAsset: () => LoadedTreasuryFallenFigure | null;
  readonly getClayJarsAsset: () => LoadedTreasuryClayJars | null;
  readonly getSpokedWheelAsset: () => LoadedTreasurySpokedWheel | null;
  readonly getBanglesBeadsAsset: () => TreasuryBanglesHandle | null;
  readonly getSmallScorpionsAsset: () => TreasurySmallScorpionsHandle | null;
  readonly getCoinsAsset: () => TreasuryCoinsHandle | null;
  readonly getScarabsAsset: () => TreasuryScarabsHandle | null;
  readonly getHeroChestAsset: () => LoadedTreasuryHeroChest | null;
  readonly getBronzeArtifactsAsset: () => LoadedTreasuryBronzeArtifacts | null;
  readonly getScorpionJewelAsset: () => LoadedTreasuryScorpionJewel | null;
  readonly getRockCeilingAsset: () => LoadedTreasuryRockCeiling | null;
  readonly getCobwebsAsset: () => LoadedTreasuryCobwebs | null;
  readonly getAmphoraDustDriftsAsset: () => TreasuryAmphoraDustDriftsHandle | null;
  readonly getDustMotesAsset: () => TreasuryDustMotesHandle | null;
  readonly getSconceFlamesAsset: () => TreasurySconceFlamesHandle | null;
  readonly setFigureTier: (tier: TreasuryTier, opts?: { readonly keepCurrent?: boolean }) => Promise<boolean>;
  readonly setShellTier: (tier: TreasuryTier) => Promise<boolean>;
  /** Area 4a pot & coin sound event emitter for sound cues P07, P09, P10, P11, P12, P17, P18. */
  readonly potCoinEvents: TreasuryPotCoinEmitter;
}

/**
 * Builds the complete Phase 4 Side Treasury unit (Area 4a).
 * 100% deterministic from `seed` and `tier`; staging in code (stand-in); well within rough-tier budgets.
 */
export function buildTreasuryUnit(options: TreasuryBuildOptions = {}): TreasuryUnitResult {
  const seed = options.seed ?? TREASURY_DEFAULT_SEED;
  const tier: TreasuryTier =
    options.tier ?? (options.shellTier === 'film' || options.figureTier === 'film' ? 'film' : 'rough');
  const rng = new SeededRandom(seed);
  const blenderIo = options.blenderAssets === false ? null : (options.blenderAssets ?? defaultBlenderAssetIo());
  const livePlayNoFallbacks =
    sectionLoadRetry() !== null && blenderIo !== null && options.figureTier !== false;
  const omitStandIns = livePlayNoFallbacks
    ? { allFallbacks: true }
    : blenderIo !== null && options.figureTier !== false
      ? {
          clayJars: true,
          spokedWheel: true,
          banglesBeads: true,
          smallScorpions: true,
          coins: true,
          scarabs: true,
          heroChest: true,
        }
      : {};

  const deferTextures = options.deferTextures ?? typeof window !== 'undefined';
  const atlas = createTreasuryTextureAtlas(seed, tier, {
    deferGeneration: deferTextures,
    tickBudgetMs: options.textureTickBudgetMs,
  });
  let texturesLoaded = !deferTextures;
  const materials = createTreasuryMaterials(atlas, tier);
  const built = buildTreasuryGeometry(materials, rng, tier, omitStandIns);

  const group = new THREE.Group();
  group.name = `area_${TREASURY_AREA_ID}_${TREASURY_UNIT}`;
  group.userData = {
    isStandIn: true,
    standin: true,
    areaId: TREASURY_AREA_ID,
    unit: TREASURY_UNIT,
  };

  group.add(built.heroChestLidPivot);
  for (const m of built.meshes) {
    if (m.parent !== built.heroChestLidPivot) {
      group.add(m);
    }
  }

  // The wall torch has a short local reach. Its flicker is independent of the carried torch.
  const sconceLight = new THREE.PointLight(
    TREASURY_SCONCE.lightColor,
    TREASURY_SCONCE.baseIntensity,
    TREASURY_SCONCE.distance,
    TREASURY_SCONCE.decay,
  );
  sconceLight.name = 'treasury_wall_sconce_light';
  sconceLight.position.set(
    TREASURY_SCONCE.flamePos[0],
    TREASURY_SCONCE.flamePos[1],
    TREASURY_SCONCE.flamePos[2],
  );
  sconceLight.userData = {
    isStandIn: true,
    standin: true,
    areaId: TREASURY_AREA_ID,
    unit: TREASURY_UNIT,
  };
  group.add(sconceLight);
  const lights: THREE.PointLight[] = [sconceLight];

  let isSconceLit = options.sconceLit ?? true;
  let lastTime = 0;

  const scorpSpecs = TREASURY_SMALL_CREATURES.filter((c) => c.kind === 'scorpion');
  const scarabSpecs = TREASURY_SMALL_CREATURES.filter((c) => c.kind === 'scarab');
  const tmpMatrix = new THREE.Matrix4();

  const applySconceState = (t: number): void => {
    setTorchPlumeTime(materials, t);
    sconceLight.visible = isSconceLit;
    built.flameCoreMesh.visible = texturesLoaded && isSconceLit;
    built.flameOuterMesh.visible = texturesLoaded && isSconceLit;
    built.dustMotesMesh.visible = texturesLoaded && isSconceLit;

    if (!isSconceLit) {
      sconceLight.intensity = 0;
      return;
    }

    const n1 = smoothNoise(seed, FLICKER_STREAM, 0, t * TREASURY_SCONCE.primaryFlickerHz);
    const n2 = smoothNoise(seed, FLICKER_STREAM, 1, t * TREASURY_SCONCE.secondaryFlickerHz);
    const flicker = 1.0 + (n1 * 0.68 + n2 * 0.32) * TREASURY_SCONCE.flickerAmplitude;
    sconceLight.intensity = TREASURY_SCONCE.baseIntensity * Math.max(0.65, flicker);

    // Subtle deterministic flame sway and height pulse
    const swayX = n2 * 0.012;
    const swayZ = n1 * 0.012;
    const scaleY = 0.92 + (flicker - 1.0) * 1.1;
    built.flameCoreMesh.scale.set(1.0, scaleY, 1.0);
    built.flameCoreMesh.position.set(
      TREASURY_SCONCE.flamePos[0] + swayX * 0.5,
      TREASURY_SCONCE.flamePos[1],
      TREASURY_SCONCE.flamePos[2] + swayZ * 0.5,
    );
    built.flameOuterMesh.scale.set(1.0 + (flicker - 1.0) * 0.4, scaleY * 1.05, 1.0 + (flicker - 1.0) * 0.4);
    built.flameOuterMesh.position.set(
      TREASURY_SCONCE.flamePos[0] + swayX,
      TREASURY_SCONCE.flamePos[1] + 0.04,
      TREASURY_SCONCE.flamePos[2] + swayZ,
    );
  };

  let smallScorpions: TreasurySmallScorpionsHandle | null = null;
  let scarabs: TreasuryScarabsHandle | null = null;
  let creatureScatterStartTime: number | null = null;

  const updateCreatures = (t: number): void => {
    for (let i = 0; i < scorpSpecs.length; i++) {
      const s = scorpSpecs[i]!;
      const pose = computeSmallCreaturePose(s, i, t, creatureScatterStartTime);
      tmpMatrix.copy(makeTransform(pose.x, pose.y, pose.z, 0, pose.yaw, 0, s.scale, s.scale, s.scale));
      built.smallScorpionsMesh?.setMatrixAt(i, tmpMatrix);
    }
    if (built.smallScorpionsMesh) built.smallScorpionsMesh.instanceMatrix.needsUpdate = true;
    smallScorpions?.update(t, creatureScatterStartTime);

    for (let i = 0; i < scarabSpecs.length; i++) {
      const s = scarabSpecs[i]!;
      const pose = computeSmallCreaturePose(s, i, t, creatureScatterStartTime);
      tmpMatrix.copy(makeTransform(pose.x, pose.y, pose.z, 0, pose.yaw, 0, s.scale, s.scale, s.scale));
      built.scarabsMesh?.setMatrixAt(i, tmpMatrix);
    }
    if (built.scarabsMesh) built.scarabsMesh.instanceMatrix.needsUpdate = true;
    scarabs?.update(t, creatureScatterStartTime);
  };

  const update = (t: number): void => {
    lastTime = t;
    applySconceState(t);

    // Gentle deterministic drift for floating dust motes in warm sconce light
    if (isSconceLit) {
      for (let i = 0; i < built.dustMoteSeeds.length; i++) {
        const m = built.dustMoteSeeds[i];
        const dx = Math.sin(t * m.speed + m.phase) * 0.09;
        const dy = Math.sin(t * m.speed * 0.7 + m.phase * 1.3) * 0.06;
        const dz = Math.cos(t * m.speed * 0.85 + m.phase) * 0.09;
        tmpMatrix.copy(
          makeTransform(m.baseX + dx, m.baseY + dy, m.baseZ + dz, 0, t * 0.3 + m.phase, 0, m.size, m.size, m.size),
        );
        built.dustMotesMesh.setMatrixAt(i, tmpMatrix);
      }
      built.dustMotesMesh.instanceMatrix.needsUpdate = true;
      // Order 495da: three.js keeps an instanced mesh's bounding sphere from the first draw, leaves the mesh out of a view
      // that misses that sphere and sorts see-through meshes by its centre. Dropped here, the sphere is worked out again
      // from the places just written (as in the Hall of Pillars, Order 495cu a).
      built.dustMotesMesh.boundingSphere = null;
    }

    updateCreatures(t);
  };

  // Initialize deterministic t = 0 state
  update(0);

  let triangles = 0;
  for (const m of built.meshes) {
    const baseTris = countGeometryTriangles(m.geometry);
    triangles += m instanceof THREE.InstancedMesh ? baseTris * m.count : baseTris;
  }

  const budgetStats: TreasuryBudgetStats = {
    triangles,
    drawCalls: built.meshes.length,
    textureBytes: atlas.totalBytes,
    textureMb: Number((atlas.totalBytes / (1024 * 1024)).toFixed(3)),
    lights: lights.length,
    tier,
  };

  const setSconceLit = (lit: boolean): void => {
    isSconceLit = lit;
    applySconceState(lastTime);
  };

  const chestClothMesh = built.meshes.find((m) => m.name === 'treasury_chest_lining_cloth') ?? null;
  let scorpionJewel: LoadedTreasuryScorpionJewel | null = null;
  let chestOpenProgress = -1;
  let isJewelTaken = false;
  let isWallBrushed = false;
  const syncChestInteriorVisibility = (): void => {
    const interiorVisible = chestOpenProgress !== 0;
    if (chestClothMesh) chestClothMesh.visible = texturesLoaded && interiorVisible;
    for (const m of built.jewelMeshes) m.visible = texturesLoaded && interiorVisible && !isJewelTaken;
    if (scorpionJewel) scorpionJewel.mesh.visible = interiorVisible && !isJewelTaken;
  };

  const setChestOpen = (openProgress: number): void => {
    const clamped = Math.max(0, Math.min(1, openProgress));
    chestOpenProgress = clamped;
    // Tips lid back up to 100 degrees around rear +x hinge
    built.heroChestLidPivot.rotation.z = -clamped * 100 * DEG2RAD;
    syncChestInteriorVisibility();
  };

  const setJewelTaken = (taken: boolean): void => {
    isJewelTaken = taken;
    syncChestInteriorVisibility();
  };

  let wallDustVeil: TreasuryWallDustVeilHandle | null = null;
  const setWallBrushed = (brushed: boolean): void => {
    isWallBrushed = brushed;
    const vis = texturesLoaded && !brushed;
    if (built.wallDustVeilMesh) {
      built.wallDustVeilMesh.visible = vis;
    }
    wallDustVeil?.setVisible(vis);
  };

  const setCreaturesScattered = (scattered: boolean, atTime?: number): void => {
    if (!scattered) {
      if (creatureScatterStartTime !== null) {
        creatureScatterStartTime = null;
        updateCreatures(lastTime);
      }
      return;
    }
    const nextStart = atTime !== undefined ? atTime : (creatureScatterStartTime ?? lastTime);
    if (creatureScatterStartTime !== nextStart) {
      creatureScatterStartTime = nextStart;
      updateCreatures(lastTime);
    }
  };

  let blenderAsset: LoadedBlenderAsset | null = null;
  let disposed = false;
  // Ruling 487: the depth-lighting pass on treasury.glb stays — code may light what is built;
  // code may not draw what is not built.
  const applyTreasuryDepthLighting = (
    mat: THREE.MeshStandardMaterial,
    isHeroProp = false,
    isHeroChest = false,
  ): void => {
    mat.onBeforeCompile = (shader) => {
      if (isHeroProp) {
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vTHeroPool;\nvarying vec3 vTHeroWp;')
          .replace(
            '#include <beginnormal_vertex>',
            `#include <beginnormal_vertex>
            vec3 _hn = normalize(mat3(modelMatrix) * objectNormal);`,
          )
          .replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
            vec3 _hwp = (modelMatrix * vec4(transformed, 1.0)).xyz;
            float _hKey = clamp(dot(_hn, normalize(vec3(-0.74, 0.58, 0.34))) * 0.5 + 0.5, 0.0, 1.0);
            float _hTop = clamp((_hwp.y + 2.58) * 1.15, 0.0, 1.0);
            float _hBoost = (2.48 + 1.62 * _hKey) * (0.90 + 0.30 * _hTop);
            float _hLidLift = clamp((_hwp.y + 2.48) * 1.35, 0.0, 1.0) * (0.36 + 0.64 * _hKey);
            float _hLidInner = clamp((_hwp.y + 2.54) * 3.0, 0.0, 1.0) * (1.0 - clamp((_hwp.y + 2.36) * 1.35, 0.0, 1.0)) * clamp(dot(_hn, normalize(vec3(-0.96, 0.18, 0.08))), 0.0, 1.0) * (1.0 - clamp(abs(_hwp.z + 39.96) * 1.45, 0.0, 1.0));
            vec2 _hcd = (_hwp.xz - vec2(10.66, -39.96)) / vec2(0.24, 0.34);
            float _hClothGlow = clamp((_hn.y - 0.35) * 2.2, 0.0, 1.0) * clamp((_hwp.y + 2.74) * 8.0, 0.0, 1.0) * (1.0 - clamp((_hwp.y + 2.48) * 8.0, 0.0, 1.0)) * (1.0 - clamp(dot(_hcd, _hcd), 0.0, 1.0));
            vTHeroPool = vec3(_hBoost, _hLidLift, _hLidInner * 1.15 + _hClothGlow * 0.85);
            vTHeroWp = _hwp;`,
          );
        shader.fragmentShader = shader.fragmentShader
          .replace(
            '#include <common>',
            `#include <common>
            varying vec3 vTHeroPool;
            varying vec3 vTHeroWp;
            float thHash21(vec2 p) {
              p = fract(p * vec2(123.34, 456.21));
              p += dot(p, p + 45.32);
              return fract(p.x * p.y);
            }
            float thVNoise(vec2 p) {
              vec2 i = floor(p);
              vec2 f = fract(p);
              f = f * f * (3.0 - 2.0 * f);
              return mix(
                mix(thHash21(i), thHash21(i + vec2(1.0, 0.0)), f.x),
                mix(thHash21(i + vec2(0.0, 1.0)), thHash21(i + vec2(1.0, 1.0)), f.x),
                f.y
              );
            }`,
          )
          .replace(
            '#include <opaque_fragment>',
            `{
              float _hFres = 1.0 - abs(dot(normal, normalize(vViewPosition)));
              float _hGlint = _hFres * _hFres * (0.48 + 0.52 * vTHeroPool.y);
              outgoingLight = outgoingLight * (vTHeroPool.x * vec3(1.06, 1.00, 0.91)) + diffuseColor.rgb * (vTHeroPool.y * vec3(0.175, 0.138, 0.090) + vTHeroPool.z * vec3(0.86, 0.54, 0.17)) + vTHeroPool.z * vec3(0.16, 0.095, 0.028) + vec3(0.135, 0.086, 0.026) * _hGlint;
            }
            ${isHeroChest
              ? `{
              float _hcLuma = dot(outgoingLight, vec3(0.299, 0.587, 0.114));
              float _hcFres = 1.0 - abs(dot(normal, normalize(vViewPosition)));
              float _hcLidY = smoothstep(-2.70, -2.06, vTHeroWp.y);
              float _hcSpec = _hcFres * _hcFres * _hcLidY;
              float _hcKey = pow(clamp(dot(normal, normalize(vec3(-0.68, 0.65, 0.34))), 0.0, 1.0), 3.0) * _hcLidY;
              float _hcWood = step(metalnessFactor, 0.25) * step(0.45, roughnessFactor);
              if (_hcWood > 0.5) {
                float _pCoord = (vTHeroWp.y + 3.0) * 18.0 + (vTHeroWp.x - 10.2) * 5.5;
                float _pIdx = floor(_pCoord);
                float _pf = fract(_pCoord);
                float _pGap = 0.58 + 0.42 * smoothstep(0.0, 0.15, min(_pf, 1.0 - _pf));
                float _pBevel = 1.0 + 0.22 * smoothstep(0.72, 0.88, _pf) * (1.0 - smoothstep(0.88, 0.98, _pf));
                float _pTone = 0.80 + 0.34 * thHash21(vec2(_pIdx, floor(vTHeroWp.z * 1.4)));
                float _wFiber = 0.76 + 0.42 * thVNoise(vec2(vTHeroWp.z * 12.0 + _pIdx * 1.9, _pCoord * 3.8));
                float _wStain = 0.82 + 0.30 * thVNoise(vec2(vTHeroWp.z * 3.2, vTHeroWp.y * 9.0));
                outgoingLight = mix(outgoingLight, vec3(_hcLuma * 1.26, _hcLuma * 1.04, _hcLuma * 0.78), 0.36) * _pGap * _pBevel * _pTone * _wFiber * _wStain * 1.18 + vec3(0.135, 0.086, 0.026) * (_hcSpec + 0.85 * _hcKey) * _pGap;
              } else if (metalnessFactor > 0.20) {
                float _mPit = thVNoise(vec2(vTHeroWp.z, vTHeroWp.y) * 48.0) * 0.6 + thHash21(floor(vec2(vTHeroWp.z * 96.0, vTHeroWp.y * 96.0))) * 0.4;
                float _mRust = smoothstep(0.42, 0.82, thVNoise(vec2(vTHeroWp.z * 12.0, vTHeroWp.y * 22.0)));
                float _hcStrapY = smoothstep(-3.12, -2.18, vTHeroWp.y);
                float _hcLatch = (1.0 - smoothstep(0.06, 0.24, abs(vTHeroWp.z + 39.96))) * smoothstep(-2.96, -2.42, vTHeroWp.y) * (1.0 - smoothstep(-2.36, -2.12, vTHeroWp.y));
                float _hcIronRim = (_hcFres * _hcFres * (0.65 + 0.55 * _hcStrapY) + 0.95 * _hcKey) * (1.0 + 0.85 * _hcLatch);
                vec3 _mIron = mix(vec3(_hcLuma * 0.40, _hcLuma * 0.31, _hcLuma * 0.22), vec3(_hcLuma * 0.68, _hcLuma * 0.44, _hcLuma * 0.22), _mRust * 0.58) * (0.72 + 0.48 * _mPit) + vec3(0.34, 0.215, 0.058) * _hcIronRim;
                outgoingLight = mix(outgoingLight, _mIron, 0.72);
              }
            }`
              : ''}
            #include <opaque_fragment>`,
          );
        return;
      }
      // Precompute all spatial masks & falloffs per-vertex into two vec4 varyings (zero vTWorldPos/vTWorldNorm)
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec4 vTMasks;\nvarying vec4 vTExtra;')
        .replace(
          '#include <beginnormal_vertex>',
          '#include <beginnormal_vertex>\nvec3 _twn = normalize(mat3(modelMatrix) * objectNormal);',
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          vec3 _twp = (modelMatrix * vec4(transformed, 1.0)).xyz;
          float _onN = 1.0 - clamp((_twp.z + 42.30) * 1.724, 0.0, 1.0);
          float _onS = clamp((_twp.z + 37.78) * 2.632, 0.0, 1.0);
          float _onW = 1.0 - clamp((_twp.x - 5.72) * 2.10, 0.0, 1.0);
          float _onE = clamp((_twp.x - 11.36) * 4.545, 0.0, 1.0);
          float _outer = step(abs(_twn.y), 0.45) * max(max(_onN, _onS), max(_onW, _onE));
          float _chestMask = step(9.20, _twp.x) * step(-3.485, _twp.y) * step(_twp.y, -2.45) * step(-41.65, _twp.z) * step(_twp.z, -38.20) * (1.0 - _outer);
          float _chestH = 0.05 + clamp((_twp.y + 3.49) * 0.90, 0.0, 0.95);
          float _wallY = clamp((_twp.y + 3.50) * 0.3846, 0.0, 1.0);
          float _depthFall = mix(1.0 - 0.78 * clamp((_twp.x - 10.15) * 0.92, 0.0, 1.0), 1.0 - 0.86 * clamp((_twp.x - 8.55) * 0.38, 0.0, 1.0), _onN * 0.92);
          // Deep dark-vault chiaroscuro: cool-umber shadow richness in rear arched niches behind terracotta urns & left golden vessels (SR3 05)
          float _northTopVig = _onN * (0.62 * smoothstep(-1.95, -0.92, _twp.y) + 0.36 * clamp((-2.45 - _twp.y) * 1.35, 0.0, 1.0) * (1.0 - smoothstep(8.25, 9.40, _twp.x)));
          float _brCorner = clamp((_twp.x - 9.05) * 0.54, 0.0, 1.0) * clamp((_twp.z + 40.15) * 0.50, 0.0, 1.0);
          float _backEast = _onE * (0.85 + 0.13 * clamp((_twp.z + 40.30) * 0.42, 0.0, 1.0));
          _depthFall *= (1.0 - _northTopVig) * (1.0 - 0.86 * max(_brCorner * max(_onS * 0.42, _onE), _backEast));
          // Subtle warm bounce rim behind hero chest + deeper cool-umber rear niche behind backlit terracotta urns
          vec2 _hb = vec2((_twp.z + 39.72) * 0.48, (_twp.y + 2.18) * 0.65);
          float _heroBack = _onE * (1.0 - clamp(dot(_hb, _hb), 0.0, 1.0));
          float _rightVault = max(_onS, _onE * smoothstep(-39.65, -37.80, _twp.z));
          _depthFall = max(_depthFall + _heroBack * 0.07, _outer * (0.020 + 0.16 * _rightVault + 0.05 * _heroBack));
          float _westArchCeil = (1.0 - clamp((_twp.x - 5.65) * 0.72, 0.0, 1.0)) * smoothstep(-1.22, -0.88, _twp.y);
          float _sootPlume = (clamp((_twp.y + 1.66) * 1.35, 0.0, 1.0) * _onW + step(0.5, -_twn.y) * (1.0 - clamp((_twp.x - 5.75) * 0.62, 0.0, 1.0))) * (1.0 - clamp(abs(_twp.z + 38.60) * 0.85, 0.0, 1.0));
          float _corniceJoint = (1.0 - clamp((_twp.x - 5.75) * 1.35, 0.0, 1.0)) * smoothstep(-1.42, -0.95, _twp.y);
          float _ceilDark = (1.0 - 0.36 * clamp((_twp.y + 1.48) * 1.75, 0.0, 1.0)) * (1.0 - 0.16 * _brCorner) * (1.0 - 0.22 * _westArchCeil) * (1.0 - 0.62 * _sootPlume) * (1.0 - 0.24 * _corniceJoint);
          float _doorFrame = (1.0 - smoothstep(5.72, 6.24, _twp.x)) * (1.0 - smoothstep(0.75, 2.45, abs(_twp.z + 39.75)));
          float _ceilBounce = step(0.5, -_twn.y) * (1.0 - clamp((_twp.x - 6.60) * 0.14, 0.0, 0.65)) * (1.0 - _doorFrame);
          vec3 _hd = (_twp - vec3(10.62, -2.58, -39.96)) * vec3(0.82, 0.76, 0.82);
          float _hero = (1.0 - clamp((dot(_hd, _hd) - 0.14) * 0.38, 0.0, 1.0)) * (1.0 - _onE);
          float _midFloor = step(0.85, _twn.y) * (1.0 - _outer) * (1.0 - clamp(dot((_twp.xz - vec2(8.75, -39.95)) / vec2(1.45, 1.15), (_twp.xz - vec2(8.75, -39.95)) / vec2(1.45, 1.15)), 0.0, 1.0));
          _depthFall *= (1.0 + 0.10 * (1.0 - step(0.85, _twn.y)) + 0.48 * _chestMask * (1.0 - _hero) + 0.32 * _midFloor + 0.32 * _ceilBounce);
          _depthFall = max(_depthFall, 0.18 * _ceilBounce);
          _depthFall = mix(_depthFall, max(_depthFall, 1.08), _hero);
          vec3 _sd = _twp - vec3(6.02, -1.72, -38.60);
          float _sconceSpot = (1.0 - clamp((dot(_sd, _sd) - 0.04) * 0.58, 0.0, 1.0)) * _onW;
          float _westVig = _onW * (0.18 * smoothstep(-1.55, -0.88, _twp.y) + 0.42 * clamp((-2.58 - _twp.y) * 1.30, 0.0, 1.0));
          float _lintelSoot = _doorFrame * max(smoothstep(-1.60, -0.95, _twp.y), step(0.5, -_twn.y) * 0.65);
          float _jambDado = _doorFrame * clamp((-2.55 - _twp.y) * 1.30, 0.0, 1.0);
          float _jambReveal = _doorFrame * clamp((abs(_twn.z) - 0.15) * 2.5, 0.0, 1.0) * (1.0 - clamp((_twp.x - 6.15) * 2.4, 0.0, 1.0));
          _depthFall *= (1.0 - 0.64 * _sconceSpot) * (1.0 - _westVig) * (1.0 - 0.18 * _doorFrame) * (1.0 - 0.16 * _lintelSoot) * (1.0 - 0.34 * _jambDado) * (1.0 - 0.56 * _jambReveal);
          if (_twp.x > 10.40 && _onE > 0.01) {
            float _zFadeV = clamp((_twp.z + 42.35) * 0.85, 0.0, 1.0) * (1.0 - smoothstep(-39.10, -37.90, _twp.z));
            float _cRimV = 0.0;
            if (_twp.x > 11.15) {
              vec2 _bdV = vec2((_twp.z + 39.65) * 0.56, (_twp.y + 2.02) * 0.70);
              float _rfV = 1.0 - clamp(dot(_bdV, _bdV), 0.0, 1.0);
              _cRimV = clamp((_twp.x - 11.15) * 4.0, 0.0, 1.0) * _rfV * _rfV;
            }
            float _urVigV = clamp((_twp.x - 9.85) * 0.65, 0.0, 1.0) * clamp((_wallY - 0.24) * 1.45, 0.0, 1.0) * _zFadeV * (1.0 - 0.85 * _cRimV);
            _depthFall *= (1.0 - 0.78 * _urVigV * _onE);
          }
          float _sconce = max((1.0 - clamp((dot(_sd, _sd) - 0.0784) * 0.494, 0.0, 1.0)) * (1.0 - clamp((_twp.x - 6.18) * 2.60, 0.0, 1.0)), max(_onW * 0.88, (1.0 - clamp((_twp.x - 5.95) * 3.2, 0.0, 1.0)) * 0.94));
          // Lower-left sand/rubble mound mask covering full mound down to floor seam (elliptical footprint + raised y)
          vec2 _sd2 = (_twp.xz - vec2(6.95, -41.15)) / vec2(1.62, 1.38);
          float _sRad = 1.0 - clamp((dot(_sd2, _sd2) - 0.58) * 2.38, 0.0, 1.0);
          float _sy = clamp((_twp.y + 3.505) * 80.0, 0.0, 1.0) * (1.0 - clamp((_twp.y + 2.98) * 5.0, 0.0, 1.0));
          float _sand = _sRad * _sy * clamp((_twn.y - 0.12) * 2.5, 0.0, 1.0);
          // Ground the mound perimeter into the flagstones with deep contact shadow
          float _sandSkirt = _sand * (1.0 - clamp((_twp.y + 3.495) * 4.8, 0.0, 1.0));
          _depthFall *= (1.0 - 0.62 * _sandSkirt);
          float _flatFloor = step(_twp.y, -3.46) * step(0.90, _twn.y) * step(_sand, 0.001);
          vTMasks = vec4(_outer, _depthFall * _ceilDark, _hero, _chestMask * _chestH + _outer * _wallY - step(0.5, -_twn.y));
          vTExtra = vec4(_sconce, _sand - _flatFloor, _twp.x, _twp.z);`,
        );
      const sharedOrm =
        mat.roughnessMap !== null &&
        mat.aoMap === mat.roughnessMap &&
        mat.metalnessMap === mat.roughnessMap;
      if (sharedOrm) {
        shader.fragmentShader = shader.fragmentShader
          .replace(
            '#include <roughnessmap_fragment>',
            `float roughnessFactor = roughness;
            vec3 _tOrm = vec3(1.0);
            #ifdef USE_ROUGHNESSMAP
              _tOrm = texture2D( roughnessMap, vRoughnessMapUv ).rgb;
              roughnessFactor *= _tOrm.g;
            #endif`,
          )
          .replace(
            '#include <metalnessmap_fragment>',
            `float metalnessFactor = metalness;
            #ifdef USE_METALNESSMAP
              metalnessFactor *= _tOrm.b;
            #endif`,
          )
          .replace(
            '#include <aomap_fragment>',
            `#ifdef USE_AOMAP
              float ambientOcclusion = ( _tOrm.r - 1.0 ) * aoMapIntensity + 1.0;
              reflectedLight.indirectDiffuse *= ambientOcclusion;
              #if defined( USE_ENVMAP ) && defined( STANDARD )
                float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
                reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
              #endif
            #endif`,
          );
      }
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec4 vTMasks;
          varying vec4 vTExtra;
          float tHash21(vec2 p) {
            p = fract(p * vec2(123.34, 456.21));
            p += dot(p, p + 45.32);
            return fract(p.x * p.y);
          }
          float tVNoise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(tHash21(i), tHash21(i + vec2(1.0, 0.0)), f.x),
              mix(tHash21(i + vec2(0.0, 1.0)), tHash21(i + vec2(1.0, 1.0)), f.x),
              f.y
            );
          }`,
        )
        .replace(
          '#include <opaque_fragment>',
          isHeroProp
            ? `// Lean hero-prop spotlight & plank aging (skips all room/wall/floor/sand branches)
          float depthMul = vTMasks.y;
          float heroMask = vTMasks.z;
          float isNonMetal = step(metalnessFactor, 0.22) * step(0.55, roughnessFactor);
          if (isNonMetal > 0.5) {
            float luma = dot(outgoingLight, vec3(0.299, 0.587, 0.114));
            outgoingLight = mix(outgoingLight, vec3(luma, luma * 0.95, luma * 0.89), 0.38);
          }
          outgoingLight *= depthMul * (1.0 + 1.85 * heroMask) * mix(vec3(1.0), vec3(1.18, 1.04, 0.85), heroMask);
          if (vTMasks.w > 0.01 && isNonMetal > 0.5) {
            float _pCoordH = vTMasks.w * 19.5;
            float _pIdx = floor(_pCoordH);
            float _pfH = fract(_pCoordH);
            float _pSeamH = 0.52 + 0.48 * smoothstep(0.0, 0.16, min(_pfH, 1.0 - _pfH));
            float _pTone = 0.76 + 0.38 * fract(_pIdx * 0.3717 + floor(vTExtra.z * 0.9) * 0.6183);
            float _wGrainH = 0.72 + 0.46 * tVNoise(vec2(vTExtra.w * 11.0 + _pIdx * 1.7, vTMasks.w * 78.0));
            float _wStainH = 0.76 + 0.34 * tVNoise(vec2(vTExtra.w * 2.8, vTMasks.w * 8.5));
            float _botAO = 0.62 + 0.38 * clamp(vTMasks.w * 10.5, 0.0, 1.0);
            outgoingLight *= _pSeamH * _pTone * _wGrainH * _wStainH * _botAO * vec3(0.88, 0.72, 0.56);
          } else if (vTMasks.w > 0.01 && metalnessFactor > 0.14) {
            float _lH = dot(outgoingLight, vec3(0.299, 0.587, 0.114));
            float _pitH = tVNoise(vec2(vTExtra.z + vTExtra.w, vTMasks.w) * 44.0) * 0.6 + tHash21(floor(vec2(vTExtra.w * 88.0, vTMasks.w * 120.0))) * 0.4;
            float _rustH = smoothstep(0.42, 0.82, tVNoise(vec2(vTExtra.w * 11.5, vTMasks.w * 24.0)));
            vec3 _ironH = mix(vec3(_lH * 0.30, _lH * 0.24, _lH * 0.18), vec3(_lH * 0.48, _lH * 0.28, _lH * 0.15), _rustH * 0.65) * (0.68 + 0.52 * _pitH);
            outgoingLight = mix(outgoingLight, _ironH, 0.78);
          }
          #include <opaque_fragment>`
            : `// Cool grey-taupe stone balance + velvety black rear falloff behind chests (SR2 05 Treasury)
          float depthMul = vTMasks.y;
          if (depthMul < ${tier === 'rough' ? '0.14' : '0.04'} && vTExtra.x <= 0.001) {
            float luma = dot(outgoingLight, vec3(0.299, 0.587, 0.114));
            outgoingLight = mix(outgoingLight, luma * vec3(1.03, 0.98, 0.89), vTMasks.x * 0.58) * depthMul;
          } else {
            float onOuterWall = vTMasks.x;
            float heroMask = vTMasks.z;
            float luma = dot(outgoingLight, vec3(0.299, 0.587, 0.114));
            float isNonMetal = 0.0;
            if (onOuterWall > 0.001) {
              // Preserve lapis blue pigment while balancing carved limestone walls to cool-neutral dusty travertine limestone with warm firelight falloff (SR2 05)
              float isBlue = step(outgoingLight.r * 0.82, outgoingLight.b);
              float _wyN = -3.50 + vTMasks.w * 2.60;
              float _nFrontLift = (1.0 - smoothstep(8.75, 10.65, vTExtra.z)) * step(vTExtra.w, -41.75);
              float _nFireRad = 1.0 - smoothstep(0.35, 3.65, length((vec2(vTExtra.z, _wyN) - vec2(6.45, -2.25)) * vec2(0.85, 1.15)));
              float _nFireFall = _nFrontLift * (0.38 + 0.62 * _nFireRad);
              outgoingLight = mix(outgoingLight, vec3(luma * 1.15, luma * 1.09, luma * 0.98), onOuterWall * 0.72 * (1.0 - 0.90 * isBlue));
              outgoingLight *= mix(vec3(0.93, 0.93, 0.97), vec3(1.10, 1.02, 0.89), _nFireFall * onOuterWall * (1.0 - isBlue));
              outgoingLight += vec3(0.064, 0.048, 0.028) * _nFireFall * onOuterWall * (1.0 - isBlue);
              float _nicheCool = (1.0 - smoothstep(0.05, 0.36, depthMul)) * onOuterWall * (1.0 - isBlue);
              outgoingLight *= mix(vec3(1.0), vec3(0.83, 0.82, 0.90), _nicheCool * 0.62);
              // Chiseled limestone relief along carved hieroglyphs & ashlar seams: break flat printed-ink fills with rough stone grain & warm raking bevels (SR2 05)
              float _chisel = 0.0;
              if (depthMul > 0.06${tier === 'rough' ? ' && luma > 0.008' : ''}) {
                float _dFade = clamp((depthMul - 0.06) * 4.5, 0.0, 1.0);
                float _wyR = -3.50 + vTMasks.w * 2.60;
                vec2 _wCoord = vec2(vTExtra.z + vTExtra.w * 0.75, _wyR);
                float _stoneCoarse = tVNoise(_wCoord * 5.8);
                float _stoneGrain = tVNoise(_wCoord * 30.0);
                float _stonePit = tHash21(floor(_wCoord * 105.0));
                float _inRecess = clamp((0.058 - luma) * 26.0, 0.0, 1.0) * (1.0 - isBlue);
                // Convert dark printed-brown glyph ink into rough chiseled shadowed limestone
                vec3 _carvedFloor = mix(outgoingLight, vec3(luma * 1.14 + 0.007, luma * 1.07 + 0.006, luma * 0.96 + 0.005) * (0.76 + 0.44 * _stoneGrain), _inRecess * 0.50 * onOuterWall);
                outgoingLight = _carvedFloor * mix(0.87, 1.11, _stoneCoarse * 0.50 + _stoneGrain * 0.34 + _stonePit * 0.16);
                float _lumaR = dot(outgoingLight, vec3(0.299, 0.587, 0.114));
                _chisel = clamp((-dFdx(_lumaR) * 3.4 - dFdy(_lumaR) * 2.4) * 11.0, -0.52, 0.86) * _dFade;
                float _hiGuard = vTExtra.z < 6.5 ? clamp(1.0 - _lumaR * 1.45, 0.22, 1.0) : 1.0;
                outgoingLight = outgoingLight * (1.0 + _chisel * onOuterWall * (0.56 + 0.30 * _hiGuard)) + vec3(0.052, 0.047, 0.039) * max(_chisel, 0.0) * _hiGuard * onOuterWall * (1.0 - isBlue);
              }
              // Subtle warm ambient torch bounce into the back-right carved wall so far wall relief stays softly readable while back center stays dark (SR2 05)
              if (vTExtra.w > -39.65) {
                float _wyS = -3.50 + vTMasks.w * 2.60;
                float _rMaskZ = smoothstep(-39.65, -37.85, vTExtra.w);
                float _sFadeY = 0.62 + 0.38 * (1.0 - smoothstep(-2.40, -0.88, _wyS));
                vec2 _rCoord = vec2(vTExtra.z + vTExtra.w * 0.85, _wyS);
                float _sGrain = 0.66 + 0.52 * tVNoise(_rCoord * 8.5) * (0.74 + 0.26 * tVNoise(_rCoord * 28.0));
                float _sSeamH = 0.52 + 0.48 * clamp(abs(fract(_wyS * 1.45) - 0.5) * 14.0, 0.0, 1.0);
                float _sSeamV = 0.58 + 0.42 * clamp(abs(fract((vTExtra.z + vTExtra.w) * 0.82) - 0.5) * 14.0, 0.0, 1.0);
                float _glyphContrast = 0.52 + 0.96 * clamp(luma * 15.0, 0.0, 1.0);
                outgoingLight += vec3(0.095, 0.060, 0.028) * _rMaskZ * _sFadeY * _sGrain * _sSeamH * _sSeamV * _glyphContrast * onOuterWall;
              }
              // Subtle dusty halo rimming the open hero chest — rear east wall stays deep dark vault (SR2 05)
              if (vTExtra.z > 11.15) {
                float _wy = -3.50 + vTMasks.w * 2.60;
                vec2 _bd = vec2((vTExtra.w + 39.65) * 0.62, (_wy + 2.15) * 0.78);
                float _bd2 = dot(_bd, _bd);
                if (_bd2 < 1.0) {
                  float _rf = 1.0 - _bd2;
                  float _chestRim = clamp((vTExtra.z - 11.15) * 4.0, 0.0, 1.0) * _rf * _rf;
                  outgoingLight += vec3(0.022, 0.014, 0.006) * _chestRim * (0.65 + 0.65 * clamp(luma * 22.0, 0.0, 1.0)) * onOuterWall;
                }
              }
              // Authentic weathered Egyptian mineral-lapis pigment tightly bound to carved scorpion grooves (zero circular halo, SR2 05)
              if (vTExtra.w < -41.9 && vTExtra.z > 7.98 && vTExtra.z < 8.58) {
                float _wy = -3.50 + vTMasks.w * 2.60;
                vec2 _lp = (vec2(vTExtra.z, _wy) - vec2(8.28, -2.28)) / vec2(0.23, 0.38);
                float _lMask = 1.0 - clamp((dot(_lp, _lp) - 0.35) * 2.2, 0.0, 1.0);
                if (_lMask > 0.01) {
                  // Use raw albedo luminance so ONLY the recessed carved scorpion glyph receives lapis pigment
                  float _aLuma = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
                  float _inGroove = (1.0 - smoothstep(0.09, 0.24, _aLuma));
                  float _flake = 0.65 + 0.35 * tVNoise(vec2(vTExtra.z, _wy) * 42.0);
                  float _lit = max(luma * 1.85, 0.075);
                  vec3 _grooveLapis = vec3(_lit * 0.16, _lit * 0.86, _lit * 2.55) * _flake;
                  outgoingLight = mix(outgoingLight, _grooveLapis, _lMask * _inGroove * 0.94);
                }
              }
            }
            if (onOuterWall < 0.999) {
              // Tame muddy orange spill on rough non-metallic surfaces (stone floor, sand, pedestal) while keeping chest wood rich & warm
              isNonMetal = step(metalnessFactor, 0.22) * step(0.55, roughnessFactor);
              if (isNonMetal > 0.5) {
                float _desatAmt = vTMasks.w > 0.02 ? 0.14 : 0.38;
                outgoingLight = mix(outgoingLight, vec3(luma, luma * 0.95, luma * 0.89), (1.0 - onOuterWall) * _desatAmt);
                if (vTMasks.w > 0.02) {
                  // Deeply weathered aged-cedar chest planks with dark plank-gap seams, stretched wood grain, age stains & iron-strap crevice AO (SR2 05)
                  ${tier === 'rough'
                    ? `float _strapC = clamp((metalnessFactor - 0.018) * 8.5, 0.0, 1.0);
                  float _pCoord = vTMasks.w * 24.0;
                  float _pf = fract(_pCoord);
                  float _pGap = 0.58 + 0.42 * smoothstep(0.0, 0.16, min(_pf, 1.0 - _pf));
                  float _plankM = 0.80 + 0.28 * abs(fract(_pCoord * 0.55 + vTExtra.w * 0.65) * 2.0 - 1.0);
                  float _botAO = 0.66 + 0.34 * smoothstep(0.02, 0.15, vTMasks.w);
                  outgoingLight *= _pGap * _plankM * _botAO * (1.0 - 0.52 * _strapC) * vec3(0.84, 0.66, 0.48);`
                    : `float _lidC = clamp((vTMasks.w - 0.32) * 4.4, 0.0, 1.0);
                  float _strapCrevice = clamp((metalnessFactor - 0.018) * 8.5, 0.0, 1.0);
                  float _pCoord = vTMasks.w * 25.0 + vTExtra.z * 2.2;
                  float _pIdx = floor(_pCoord);
                  float _pf = fract(_pCoord);
                  float _plankGap = 0.54 + 0.46 * smoothstep(0.0, 0.15, min(_pf, 1.0 - _pf));
                  float _plankBevel = 1.0 + 0.18 * smoothstep(0.74, 0.89, _pf) * (1.0 - smoothstep(0.89, 0.98, _pf));
                  float _plankTone = 0.78 + 0.36 * tHash21(vec2(_pIdx, floor(vTExtra.w * 1.15)));
                  float _wFiber = 0.74 + 0.44 * tVNoise(vec2(vTExtra.w * 10.5 + _pIdx * 1.7, vTMasks.w * 78.0));
                  float _wSplint = 0.84 + 0.32 * tHash21(floor(vec2(vTExtra.w * 34.0, vTMasks.w * 145.0)));
                  float _wStain = 0.78 + 0.32 * tVNoise(vec2(vTExtra.w * 2.6 + vTExtra.z * 1.4, vTMasks.w * 8.0));
                  float _wRelief = clamp((-dFdx(luma) * 1.6 - dFdy(luma) * 1.8) * 5.0, -0.22, 0.26);
                  float _lipSeam = 1.0 - 0.38 * (1.0 - clamp(abs(vTMasks.w - 0.355) * 28.0, 0.0, 1.0));
                  float _botAO = 0.62 + 0.38 * smoothstep(0.02, 0.16, vTMasks.w);
                  float _edgePatina = _lidC * (0.45 + 0.55 * tVNoise(vec2(vTExtra.w * 3.1, vTExtra.z * 4.2)));
                  outgoingLight *= _plankGap * _plankBevel * mix(1.0, _plankTone, 0.62 + 0.24 * _lidC) * _wFiber * _wSplint * _wStain * (1.0 + _wRelief) * _lipSeam * _botAO * (1.0 - 0.56 * _strapCrevice) * vec3(0.96, 0.80, 0.62) * mix(vec3(1.0), vec3(0.94, 0.86, 0.74), _edgePatina * 0.36);`}
                }
                if (vTMasks.w > -0.1 && vTMasks.w < 0.005) {
                  float _fAO = 0.0;
                  float _jarSand = 0.0;
                  // Deepen contact shadow along the lower-left gold-heap sand mound perimeter into the floor tiles (SR2 05)
                  vec2 _smD = (vTExtra.zw - vec2(6.95, -41.15)) / vec2(1.78, 1.52);
                  float _smR = dot(_smD, _smD);
                  if (_smR < 1.25) {
                    float _smAO = (1.0 - clamp((_smR - 0.55) * 2.2, 0.0, 1.0)) * 0.76;
                    _fAO = max(_fAO, _smAO);
                  }
                  if (vTExtra.z > 8.35 && vTExtra.z < 11.25) {
                    vec2 _d1 = max(abs(vTExtra.zw - vec2(9.51, -39.74)) - vec2(0.25, 0.95), 0.0);
                    _fAO = max(_fAO, 1.0 - clamp(dot(_d1, _d1) * 38.0, 0.0, 1.0));
                    if (vTExtra.w < -40.75) {
                      vec2 _d2 = max(abs(vTExtra.zw - vec2(10.65, -41.35)) - vec2(0.25, 0.43), 0.0);
                      vec2 _d3 = max(abs(vTExtra.zw - vec2(8.83, -41.92)) - vec2(0.28, 0.13), 0.0);
                      vec2 _d4 = max(abs(vTExtra.zw - vec2(9.72, -41.80)) - vec2(0.22, 0.15), 0.0);
                      _fAO = max(_fAO, max(1.0 - clamp(dot(_d2, _d2) * 38.0, 0.0, 1.0), max(1.0 - clamp(dot(_d3, _d3) * 22.0, 0.0, 1.0), 1.0 - clamp(dot(_d4, _d4) * 22.0, 0.0, 1.0))));
                    }
                    if (vTExtra.w > -39.25 && vTExtra.z < 10.55 && vTExtra.z > 8.20) {
                      vec2 _j1 = vTExtra.zw - vec2(8.894, -38.575);
                      vec2 _j2 = vTExtra.zw - vec2(9.394, -38.025);
                      vec2 _j3 = vTExtra.zw - vec2(9.994, -37.875);
                      float _jr = min(dot(_j1, _j1), min(dot(_j2, _j2), dot(_j3, _j3)));
                      float _jAO = 1.0 - clamp((_jr - 0.018) * 28.0, 0.0, 1.0);
                      _fAO = max(_fAO, _jAO * 1.24);
                      _jarSand = clamp((_jr - 0.018) * 22.0, 0.0, 1.0) * (1.0 - clamp((_jr - 0.045) * 7.8, 0.0, 1.0));
                    }
                  }
                  // Warm, dusty, torch-kissed worn sandstone flagstones with blown desert sand drifts & chipped mineral relief (SR2 05)
                  vec2 _fp = vTExtra.zw;
                  ${tier === 'rough'
                    ? `float _flPat = abs(fract(_fp.x * 0.43 + _fp.y * 0.31) * 2.0 - 1.0);
                  float _flPat2 = abs(fract(_fp.x * 0.71 - _fp.y * 0.59 + 0.19) * 2.0 - 1.0);
                  float _moundFeather = clamp(1.0 - length((_fp - vec2(7.05, -41.05)) / vec2(2.65, 2.25)), 0.0, 1.0);
                  float _sandDrift = clamp((_flPat * _flPat2 * 1.45 + _moundFeather * 0.65 - 0.24) * 1.35, 0.0, 0.82) * (1.0 - 0.70 * _fAO);
                  vec3 _sandstone = mix(vec3(1.56, 0.90, 0.34), vec3(1.40, 0.78, 0.27), _flPat2) * luma * (0.74 + 0.46 * _flPat);
                  vec3 _ochreFloor = mix(outgoingLight, _sandstone, 0.92) * 0.80;
                  vec3 _dustCol = vec3(luma * 1.46 + 0.008, luma * 0.88 + 0.004, luma * 0.34 + 0.001) * (0.86 + 0.28 * _flPat);
                  vec3 _sandFloor = mix(_ochreFloor, _dustCol, clamp(_sandDrift + _jarSand * 0.24, 0.0, 0.82));
                  outgoingLight = _sandFloor * (1.0 - 0.70 * _fAO);`
                    : `float _mWear = tVNoise(_fp * 1.55) * 0.55 + tVNoise(_fp * 4.4 + vec2(2.4, 7.1)) * 0.45;
                  float _patchWarm = tVNoise(_fp * 1.15 + vec2(6.2, -3.4));
                  float _grit = tVNoise(_fp * 38.0) * 0.55 + tHash21(floor(_fp * 155.0)) * 0.45;
                  float _pit = smoothstep(0.68, 0.88, tVNoise(_fp * 24.0 + vec2(1.3, 4.9)));
                  // Organic hairline fracture cracks & chipped wear pockets breaking up smooth tile faces
                  float _crack = (1.0 - smoothstep(0.0, 0.036, abs(tVNoise(_fp * 3.6 + vec2(tVNoise(_fp * 7.2) * 0.35)) - 0.5))) * smoothstep(0.30, 0.75, _patchWarm);
                  float _stoneRelief = (0.68 + 0.56 * _mWear) * (0.82 + 0.36 * _grit) * (1.0 - 0.34 * _pit) * (1.0 - 0.36 * _crack);
                  // Derivative micro-relief catches raking warm torchlight along worn stone edges and pits
                  float _flBevel = clamp((-dFdx(luma) * 1.8 - dFdy(luma) * 1.4) * 5.2, -0.24, 0.28);
                  // True linear-space warm torch-kissed desert sandstone (sRGB ~ #b89062 in torch pool)
                  vec3 _sandstone = mix(vec3(1.56, 0.90, 0.34), vec3(1.38, 0.76, 0.26), _patchWarm) * luma * _stoneRelief;
                  vec3 _ochreFloor = mix(outgoingLight, _sandstone, 0.94) * 0.80 * (1.0 + _flBevel);
                  // Wind-blown dusty sand tongues & rippled drift feathering out from the gold-heap mound and across tile seams
                  float _moundFeather = clamp(1.0 - length((_fp - vec2(7.05, -41.05)) / vec2(2.65, 2.25)), 0.0, 1.0);
                  float _sandWave = tVNoise(_fp * 1.25 + vec2(3.1, -1.7)) * 0.62 + tVNoise(_fp * 3.9 + vec2(-1.4, 2.8)) * 0.38;
                  float _ripple = 0.86 + 0.26 * abs(fract(_fp.x * 5.2 - _fp.y * 2.8 + _sandWave * 1.6) * 2.0 - 1.0);
                  float _dustPatch = smoothstep(0.36, 0.78, _sandWave) * 0.48 + _moundFeather * 0.62 + _jarSand * 0.22;
                  float _dustMix = clamp(_dustPatch * (1.0 - 0.68 * _fAO), 0.0, 0.82);
                  // Slightly dusty ochre sand-drift color with fine sand grain + warm firelight falloff across flagstones (no bright halo)
                  float _flFire = 1.0 - smoothstep(0.50, 5.10, length(_fp - vec2(6.55, -39.25)));
                  vec3 _dustCol = vec3(luma * 1.46 + 0.007, luma * 0.88 + 0.004, luma * 0.34 + 0.001) * _ripple * (0.82 + 0.36 * _grit);
                  vec3 _sandFloor = mix(_ochreFloor, _dustCol, _dustMix) * mix(vec3(0.91, 0.89, 0.93), vec3(1.10, 1.02, 0.90), _flFire);
                  outgoingLight = _sandFloor * (1.0 - 0.70 * _fAO);`}
                }
                // Ceiling stone slab grain & faint warm bounced torchlight so upper vault reads as dim stone slabs rather than pure black (SR2 05)
                if (vTMasks.w < -0.5${tier === 'rough' ? ' && luma > 0.008' : ''}) {
                  float _bIdx = floor(vTExtra.w * 2.15);
                  float _bf = fract(vTExtra.w * 2.15);
                  float _bSeam = clamp(min(_bf, 1.0 - _bf) * 9.5, 0.0, 1.0);
                  float _bBevel = 1.0 + 0.24 * smoothstep(0.05, 0.13, _bf) * (1.0 - smoothstep(0.13, 0.24, _bf));
                  float _xSeam = clamp(abs(fract(vTExtra.z * 0.78 + fract(_bIdx * 0.37) * 0.5) - 0.5) * 14.0, 0.0, 1.0);
                  float _grain = abs(fract(vTExtra.z * 1.51 + abs(fract(vTExtra.w * 6.05 + _bIdx * 0.27) * 2.0 - 1.0) * 0.16) * 2.0 - 1.0);
                  float _cBand = 1.0 - clamp((vTExtra.z - 5.85) * 0.48, 0.0, 1.0);
                  float _cSoot = _cBand * (0.52 + 0.48 * abs(fract(vTExtra.z * 1.08 + vTExtra.w * 1.30) * 2.0 - 1.0));
                  float _slabMod = (0.76 + 0.40 * fract(_bIdx * 0.3717 + 0.19)) * (0.28 + 0.72 * _bSeam) * _bBevel * (0.50 + 0.50 * _xSeam) * (0.82 + 0.36 * _grain);
                  float _cFront = 1.0 - smoothstep(8.20, 11.45, vTExtra.z);
                  float _cRight = smoothstep(-40.35, -37.85, vTExtra.w);
                  float _cDarkBack = 1.0 - smoothstep(9.50, 11.30, vTExtra.z) * (1.0 - _cRight);
                  vec3 _cBounce = vec3(0.088, 0.056, 0.026) * (0.36 + 0.64 * _cRight) * max(_cFront * 0.72, _cRight * 0.92) * _cDarkBack * _slabMod;
                  outgoingLight = outgoingLight * 0.82 * _slabMod * mix(vec3(1.0), vec3(0.48, 0.44, 0.38), _cSoot * 0.68) + _cBounce;
                }
                // Crisp wind-scalloped desert sand ridges & vessel-base shadow pockets on lower-left mound (guarded: 0 cost away from mound)
                if (vTExtra.y > 0.001) {
                  vec2 sp = vTExtra.zw;
                  ${tier === 'rough'
                    ? `float nMacro = abs(fract(sp.x * 1.13 + sp.y * 0.79) * 2.0 - 1.0) * 0.6 + abs(fract(sp.x * 0.67 - sp.y * 1.31) * 2.0 - 1.0) * 0.4;
                  float _wf = fract(sp.x * 4.4 - sp.y * 2.3 + nMacro * 1.35 + abs(fract(sp.x * 3.7 - sp.y * 2.9) * 2.0 - 1.0) * 0.38);`
                    : `float nMacro = tVNoise(sp * 3.4);
                  float _wf = fract(sp.x * 4.4 - sp.y * 2.3 + nMacro * 1.35 + tVNoise(sp * 9.5) * 0.42);`}
                  // Asymmetric wind-scalloped sand ridge: lit windward slope -> sharp crest -> crisp lee shadow trough
                  float _crest = mix(0.46 + 0.68 * (_wf / 0.72), 1.14 - 0.68 * ((_wf - 0.72) / 0.28), step(0.72, _wf));
                  vec2 _va1 = (sp - vec2(6.60, -40.95)) * 2.7;
                  vec2 _va2 = (sp - vec2(7.18, -41.70)) * 3.5;
                  vec2 _va3 = (sp - vec2(7.22, -41.05)) * 2.4;
                  vec2 _va4 = (sp - vec2(7.88, -41.72)) * 2.8;
                  vec2 _va5 = (sp - vec2(7.82, -41.22)) * 3.0;
                  float _vAO = 1.0 - 0.70 * (1.0 - clamp(min(min(dot(_va1, _va1), dot(_va2, _va2)), min(min(dot(_va3, _va3), dot(_va4, _va4)), dot(_va5, _va5))), 0.0, 1.0));
                  ${tier === 'rough'
                    ? `float nFine = tHash21(floor(sp * 95.0));
                  float ridgeShade = clamp(_crest * (0.82 + 0.34 * nFine), 0.32, 1.18) * _vAO;
                  vec3 dustySand = mix(outgoingLight, vec3(luma * 1.36 + 0.008, luma * 0.96 + 0.005, luma * 0.48 + 0.002), 0.62) * ridgeShade;`
                    : `float nFine = tVNoise(sp * 64.0);
                  float nGrit = tHash21(floor(sp * 240.0));
                  float pebble = clamp((tVNoise(sp * 38.0 + vec2(2.7, 5.1)) - 0.74) * 4.0, 0.0, 1.0);
                  float gritMod = mix(0.82, 1.14, nFine * 0.55 + nGrit * 0.45) * mix(1.0, 0.64, pebble);
                  float ridgeShade = clamp(_crest * (0.88 + 0.24 * nMacro), 0.34, 1.18) * gritMod * _vAO;
                  vec3 dustySand = mix(outgoingLight, vec3(luma * 1.36 + 0.008, luma * 0.96 + 0.005, luma * 0.48 + 0.002), 0.62) * ridgeShade;`}
                  outgoingLight = mix(outgoingLight, dustySand, clamp((vTExtra.y - 0.04) * 1.70 + (nMacro - 0.5) * 0.55, 0.0, 1.0) * 0.96);
                }
              } else if (metalnessFactor > 0.14 && luma > 0.004) {
                // Fast analytic tarnished bronze on vessels + warm golden-amber rim glint on carved iron chest straps & hero latch
                float vesselMask = clamp((metalnessFactor - 0.14) * 6.25, 0.0, 1.0);
                float _cFres = 1.0 - abs(dot(normal, normalize(vViewPosition)));
                vec3 _metalTint;
                if (vTExtra.z > 8.80 && vTExtra.z < 11.35 && vTMasks.w > 0.01 && vTMasks.w < 0.99) {
                  float _isHeroBody = smoothstep(9.80, 10.18, vTExtra.z) * smoothstep(0.32, 0.56, vTMasks.w);
                  float _heroLatch = _isHeroBody * (1.0 - smoothstep(0.05, 0.24, abs(vTExtra.w + 39.96))) * smoothstep(0.50, 0.72, vTMasks.w);
                  float _glint = clamp((luma - 0.020) * 12.0 * (0.55 + 0.88 * clamp((vTMasks.w - 0.25) * 3.8, 0.0, 1.0)), 0.0, 1.0);
                  float _rimGlint = (_cFres * _cFres * (0.45 + 0.85 * _isHeroBody) + 0.55 * _glint * _isHeroBody) * (1.0 + 1.10 * _heroLatch);
                  ${tier === 'rough'
                    ? `float _ironPit = 0.72 + 0.44 * abs(fract(vTExtra.w * 14.0 + vTMasks.w * 28.0) * 2.0 - 1.0);
                  _metalTint = mix(vec3(luma * 0.28, luma * 0.22, luma * 0.17), vec3(luma * 0.74, luma * 0.54, luma * 0.34), _glint * _glint) * _ironPit * (0.68 + 0.32 * clamp(vTMasks.w * 11.0, 0.0, 1.0)) + vec3(0.22, 0.135, 0.036) * _rimGlint;`
                    : `float _ironPit = tVNoise(vec2(vTExtra.z + vTExtra.w, vTMasks.w) * 44.0) * 0.58 + tHash21(floor(vec2(vTExtra.w * 92.0, vTMasks.w * 124.0))) * 0.42;
                  float _ironRust = smoothstep(0.42, 0.82, tVNoise(vec2(vTExtra.w * 11.5, vTMasks.w * 24.0)));
                  float _rivet = smoothstep(0.78, 0.94, abs(fract(vTMasks.w * 18.0 + 0.25) * 2.0 - 1.0));
                  vec3 _oxidizedIron = mix(vec3(luma * 0.26, luma * 0.21, luma * 0.16), vec3(luma * 0.46, luma * 0.28, luma * 0.14), _ironRust * 0.65);
                  vec3 _wornEdge = vec3(luma * 0.78, luma * 0.58, luma * 0.36) + vec3(0.022, 0.015, 0.005) * (_glint + 0.45 * _rivet);
                  _metalTint = mix(_oxidizedIron, _wornEdge, clamp(_glint * _glint * (0.65 + 0.55 * _ironPit) + 0.22 * _rivet, 0.0, 1.0)) * (0.68 + 0.50 * _ironPit) * (0.66 + 0.34 * clamp(vTMasks.w * 11.0, 0.0, 1.0)) + vec3(0.24, 0.148, 0.038) * _rimGlint;`}
                } else {
                  ${tier === 'rough'
                    ? `_metalTint = vec3(luma * 0.80, luma * 0.44, luma * 0.15);`
                    : `float tarnish = 0.5 + 0.32 * sin(vTExtra.z * 19.0 + sin(vTExtra.w * 15.0) * 1.8) * cos(vTExtra.w * 23.0)
                    + 0.18 * sin((vTExtra.z - vTExtra.w) * 41.0);
                  _metalTint = vec3(luma * 1.02, luma * 0.56, luma * 0.19) * mix(0.44, 0.96, tarnish);`}
                }
                outgoingLight = mix(outgoingLight, _metalTint, vesselMask * 0.86);
              }
              // Rich burnished antique copper-gold on left-foreground bowls & ewers (deep copper shadow bowls + crisp specular rim glints + soft-knee shoulder, zero blowout, SR2 05)
              if (onOuterWall < 0.5 && vTExtra.z < 8.35 && vTExtra.w < -40.55 && (metalnessFactor > 0.08 || roughnessFactor < 0.55) && luma > 0.008) {
                float _gPatina = tVNoise(vec2(vTExtra.z, vTExtra.w) * 14.0) * 0.6 + tVNoise(vec2(vTExtra.z, vTExtra.w) * 34.0) * 0.4;
                float _gS = clamp(luma * 3.2, 0.0, 1.0);
                float _gHi = clamp((luma - 0.095) * 6.8, 0.0, 1.0);
                float _gShadow = (1.0 - smoothstep(0.02, 0.14, luma));
                float _gFres = 1.0 - abs(dot(normal, normalize(vViewPosition)));
                float _gRim = pow(_gFres, 2.5) * (0.42 + 0.58 * _gS);
                float _under = clamp(-vTMasks.w, 0.0, 1.0);
                float _grazing = clamp((luma - 0.015) * 6.0, 0.0, 1.0) * (1.0 - smoothstep(0.12, 0.26, luma));
                float _gHammer = 0.62 + 0.60 * _gPatina;
                vec3 _sandBounce = vec3(0.098, 0.056, 0.014) * (0.34 * _grazing + 0.66 * _under * (0.42 + 0.58 * _grazing)) * _gHammer;
                vec3 _burnGold = vec3(luma * 1.76, luma * 0.94, luma * 0.21) * (0.30 + 0.70 * _gS * _gS) * mix(0.60, 1.24, _gPatina) * mix(vec3(1.0), vec3(0.76, 0.54, 0.30), _gShadow * 0.44) + vec3(0.68, 0.44, 0.12) * _gHi * _gHi + vec3(0.28, 0.18, 0.048) * _gRim + _sandBounce;
                _burnGold = _burnGold / (1.0 + _burnGold * 0.26);
                outgoingLight = mix(outgoingLight, _burnGold, 0.96);
              }
            }
            if (vTExtra.x > 0.001 && metalnessFactor <= 0.25) {
              outgoingLight = mix(outgoingLight, (outgoingLight / (1.0 + outgoingLight * 4.8)) * vec3(1.08, 0.74, 0.40), vTExtra.x);
              // Chiseled limestone ashlar block-course relief on flanking doorway jamb pillars & carved architrave lintel above (04-player-back-rough; 0 cost on forward views)
              if (onOuterWall > 0.5 && vTExtra.z < 6.18 && abs(vTExtra.w + 39.75) < 1.38 && vTMasks.w > 0.02 && vTMasks.w < 0.98) {
                // Feather doorway pilaster/architrave shading smoothly into adjacent sandstone wall (Re-Judge 209 Gap 1: removes rectangular edge)
                float _pMask = (1.0 - smoothstep(1.06, 1.38, abs(vTExtra.w + 39.75))) * (1.0 - smoothstep(5.96, 6.18, vTExtra.z)) * smoothstep(0.02, 0.08, vTMasks.w) * (1.0 - smoothstep(0.92, 0.98, vTMasks.w));
                float _dLuma = dot(outgoingLight, vec3(0.299, 0.587, 0.114));
                vec3 _pilBase = mix(outgoingLight, vec3(_dLuma * 1.02, _dLuma * 0.96, _dLuma * 0.87), 0.38);
                float _jC = vTMasks.w * 7.0;
                float _jIdx = floor(_jC);
                float _jf = fract(_jC);
                float _jMul = (1.0 - 0.58 * smoothstep(0.41, 0.495, abs(_jf - 0.5))) * (1.0 + 0.34 * smoothstep(0.82, 0.93, _jf) * (1.0 - smoothstep(0.93, 0.99, _jf))) * (0.84 + 0.30 * fract(_jIdx * 0.3717 + floor((vTExtra.w + 42.0) * 1.1) * 0.6183)) * (0.88 + 0.24 * abs(fract((vTExtra.w * 14.0 + vTMasks.w * 28.0) + _jIdx * 0.31) * 2.0 - 1.0)) * 1.16;
                float _lC = (vTExtra.w + 41.2) * 1.72;
                float _lIdx = floor(_lC);
                float _lf = fract(_lC);
                float _lD1 = (vTMasks.w - 0.755) * 52.0;
                float _lD2 = (vTMasks.w - 0.778) * 48.0;
                float _lMul = (1.0 - 0.50 * smoothstep(0.43, 0.495, abs(_lf - 0.5))) * (1.0 - 0.38 * exp(-(_lD1 * _lD1)) + 0.24 * exp(-(_lD2 * _lD2))) * (0.86 + 0.26 * fract(_lIdx * 0.4173 + 0.23)) * (0.92 + 0.16 * abs(fract((vTExtra.w * 16.0 - vTMasks.w * 22.0) + _lIdx * 0.29) * 2.0 - 1.0)) * 1.18;
                vec3 _pilLit = _pilBase * mix(_jMul, _lMul, smoothstep(0.69, 0.75, vTMasks.w));
                outgoingLight = mix(outgoingLight, _pilLit, _pMask);
              }
            }
            outgoingLight *= depthMul;
            if (onOuterWall < 0.999) {
              if (heroMask > 0.001) {
                outgoingLight *= (1.0 + 1.85 * heroMask) * mix(vec3(1.0), vec3(1.18, 1.04, 0.85), heroMask);
                if (vTExtra.z < 10.68 && abs(vTExtra.w + 39.99) < 0.16 && vTMasks.w > 0.46 && vTMasks.w < 0.78 && onOuterWall < 0.5 && isNonMetal > 0.5) {
                  float _nh = clamp((vTMasks.w - 0.48) * 3.57, 0.0, 1.0);
                  float _pRow = floor(vTMasks.w * 28.0);
                  float _dz = vTExtra.w + 39.99 + (_nh - 0.5) * 0.018;
                  float _baseW = 0.010 + 0.056 * _nh;
                  float _inNotch = max(-_baseW * (0.45 + 0.95 * fract(_pRow * 0.3717 + 0.19)) - _dz, _dz - _baseW * (0.35 + 1.05 * fract(_pRow * 0.6183 + 0.57)));
                  float _cav = clamp(-_inNotch * 55.0, 0.0, 1.0);
                  float _edg = clamp((1.0 - _inNotch * 50.0) * step(0.0, _inNotch), 0.0, 1.0);
                  outgoingLight *= mix(vec3(1.0), vec3(1.52, 1.34, 1.08), _edg * 0.85) * mix(1.0, 0.10, _cav);
                }
              }
              if (isNonMetal > 0.5) {
                if (vTMasks.w > 0.01 && onOuterWall < 0.5${tier === 'rough' ? ' && luma > 0.015' : ''}) {
                  float _pCoord = vTMasks.w * 11.5;
                  float _pIdx = floor(_pCoord);
                  float _pSeam = 1.0 - 0.24 * smoothstep(0.41, 0.50, abs(fract(_pCoord) - 0.5));
                  float _pTone = 0.80 + 0.30 * fract(_pIdx * 0.3717 + floor(vTExtra.z * 0.9) * 0.6183);
                  float _wAge = 0.80 + 0.20 * abs(fract(vTExtra.w * 2.71 + _pIdx * 0.43) * 2.0 - 1.0);
                  float _botAO = 0.56 + 0.44 * clamp(vTMasks.w * 10.0, 0.0, 1.0);
                  outgoingLight = mix(outgoingLight, vec3(luma * 1.00, luma * 0.94, luma * 0.86), 0.30) * (_pTone * _wAge * _pSeam * _botAO) * vec3(0.83, 0.82, 0.80);
                }
                vec3 over = max(outgoingLight - vec3(0.38), vec3(0.0));
                outgoingLight -= over * (0.48 * (1.0 - heroMask));
              }
              // Burnished antique bronze-gilt rim, hub, and spokes on left-foreground chariot wheel (SR2 05; vTExtra.y >= -0.5 excludes flat floor under wheel)
              if (vTExtra.w < -41.55 && vTExtra.w > -42.18 && vTExtra.z > 8.25 && vTExtra.z < 9.38 && vTMasks.w < 0.38 && vTExtra.y >= -0.5) {
                float _rw = clamp((outgoingLight.r - outgoingLight.b * 1.55) * 22.0, 0.0, 1.0);
                float _wSide = clamp(0.82 - (vTExtra.z - 8.832) * 0.65, 0.50, 1.22);
                float _wLuma = dot(outgoingLight, vec3(0.299, 0.587, 0.114));
                vec3 _wheelBronze = vec3(_wLuma * 2.05 + 0.018, _wLuma * 1.66 + 0.013, _wLuma * 0.96 + 0.005) * _wSide;
                outgoingLight = mix(outgoingLight, _wheelBronze, _rw * 0.88);
              }
            }
          }
          #include <opaque_fragment>`,
        );
    };
    mat.customProgramCacheKey = () =>
      isHeroProp
        ? (isHeroChest ? 'treasury-hero-chest-spot-v11' : 'treasury-hero-spot-v11')
        : `treasury-depth-falloff-v85-${tier === 'rough' ? 'r' : 'f'}`;
    mat.needsUpdate = true;
  };
  applyTreasuryDepthLighting(materials.heroChestWood, true, true);
  applyTreasuryDepthLighting(materials.lidBronze, true, true);
  applyTreasuryDepthLighting(materials.tornChestCloth, true, false);

  let requested: 'play' | 'full' | undefined;
  let shellRevision = 0, shellReady = Promise.resolve(false);
  const setShellTier = (t: TreasuryTier): Promise<boolean> => {
    if (disposed || !blenderIo) return Promise.resolve(false);
    const target = t === 'rough' ? 'play' : 'full';
    if (requested === target) return shellReady;
    requested = target;
    const revision = ++shellRevision, current = () => !disposed && revision === shellRevision;
    const def = target === 'play' ? TREASURY_PLAY_ASSET : TREASURY_ASSET;
    if (blenderAsset?.mapSource() === def) return shellReady = Promise.resolve(true);
    shellReady = (async () => {
      try {
        if (blenderAsset) {
          if (!await blenderAsset.replaceMaps(def, current)) return false;
        } else {
          const asset = await loadBlenderAsset(def, blenderIo);
          if (!current()) { asset.dispose(); return false; }
          // Remove the flat untextured pale-grey rectangular backplate and chunky mounting blocks
          // behind the left doorway torch sconce so the continuous carved west limestone wall shows cleanly.
          asset.object.traverse((obj) => {
            if (!(obj instanceof THREE.Mesh)) return;
            const geom = obj.geometry;
            const pos = geom.getAttribute('position');
            const idx = geom.getIndex();
            if (!pos || !idx) return;
            const src = idx.array;
            const kept: number[] = [];
            let removed = 0;
            for (let i = 0; i < src.length; i += 3) {
              const a = src[i]!, b = src[i + 1]!, c = src[i + 2]!;
              const ax = pos.getX(a), bx = pos.getX(b), cx = pos.getX(c);
              const ay = pos.getY(a), by = pos.getY(b), cy = pos.getY(c);
              const az = pos.getZ(a), bz = pos.getZ(b), cz = pos.getZ(c);
              const minX = Math.min(ax, bx, cx), maxX = Math.max(ax, bx, cx);
              const minY = Math.min(ay, by, cy), maxY = Math.max(ay, by, cy);
              const minZ = Math.min(az, bz, cz), maxZ = Math.max(az, bz, cz);
              const isSconcePlateBox =
                ((maxX > 5.605 && maxX <= 5.94 && minX >= 5.595 &&
                  minY >= -2.36 && maxY <= -1.54) ||
                 (minX >= 5.60 && minX <= 5.86 && maxX <= 6.04 &&
                  minY >= -2.18 && maxY <= -1.96)) &&
                minZ >= -38.84 && maxZ <= -38.36;
              // Remove the blocking smooth right-foreground altar pedestal slab (SR2 05 frames terracotta amphorae there)
              const isRightAltarSlab =
                minX >= 7.05 && maxX <= 7.85 &&
                minZ >= -38.55 && maxZ <= -37.75 &&
                maxY > -3.48 && maxY <= -2.50;
              if (isSconcePlateBox || isRightAltarSlab) { removed++; continue; }
              kept.push(a, b, c);
            }
            if (removed > 0) geom.setIndex(kept);

            // Change 36: sculpt the existing left-foreground sand mound connected component at load time
            // into an irregular wind-shaped dune crest (0 added tris, 0 added draw calls, vessels untouched)
            const curIdx = geom.getIndex();
            const normAttr = geom.getAttribute('normal');
            if (curIdx && normAttr) {
              const nV = pos.count;
              const parent = new Int32Array(nV);
              for (let i = 0; i < nV; i++) parent[i] = i;
              const find = (v: number): number => {
                while (parent[v] !== v) {
                  parent[v] = parent[parent[v]!]!;
                  v = parent[v]!;
                }
                return v;
              };
              const idxArr = curIdx.array;
              for (let i = 0; i < idxArr.length; i += 3) {
                const a = find(idxArr[i]!);
                const b = find(idxArr[i + 1]!);
                const c = find(idxArr[i + 2]!);
                if (a !== b) parent[b] = a;
                if (a !== c) parent[c] = a;
              }
              const bounds = new Map<number, { n: number; minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number }>();
              for (let i = 0; i < nV; i++) {
                const r = find(i);
                let b = bounds.get(r);
                if (!b) {
                  b = { n: 0, minX: 99, maxX: -99, minY: 99, maxY: -99, minZ: 99, maxZ: -99 };
                  bounds.set(r, b);
                }
                b.n++;
                const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
                if (x < b.minX) b.minX = x;
                if (x > b.maxX) b.maxX = x;
                if (y < b.minY) b.minY = y;
                if (y > b.maxY) b.maxY = y;
                if (z < b.minZ) b.minZ = z;
                if (z > b.maxZ) b.maxZ = z;
              }
              let sandRoot = -1;
              for (const [r, b] of bounds) {
                if (
                  b.n >= 150 && b.n <= 400 &&
                  b.minX >= 5.70 && b.maxX <= 8.75 &&
                  b.minY <= -3.47 && b.maxY <= -3.00 &&
                  b.minZ >= -42.30 && b.maxZ <= -40.35
                ) {
                  sandRoot = r;
                  break;
                }
              }
              if (sandRoot >= 0) {
                const isSandVert = new Uint8Array(nV);
                const cx = 7.12, cz = -41.28;
                for (let i = 0; i < nV; i++) {
                  if (find(i) !== sandRoot) continue;
                  isSandVert[i] = 1;
                  const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
                  const h = Math.max(0, y + 3.50);
                  const dx = x - cx, dz = z - cz;
                  const ang = Math.atan2(dz, dx);
                  // Break elliptical dome footprint with asymmetric wind-blown lobes
                  const lobe =
                    1.0 +
                    0.15 * Math.sin(ang * 2.0 - 0.55) +
                    0.11 * Math.cos(ang * 3.0 + 1.25) +
                    0.07 * Math.sin(ang * 5.0 - 0.35);
                  const nx = cx + dx * lobe;
                  const nz = cz + dz * lobe;
                  // S-curved diagonal wind-blown dune crest + sharp slip-face shoulder on exposed slopes
                  const crestLine = (nz + 40.78) - 0.30 * (nx - 7.15) - 0.14 * Math.sin((nx - 6.20) * 2.4);
                  const ridge = Math.exp(-crestLine * crestLine * 12.0);
                  const slipTrough = Math.exp(-Math.pow(crestLine - 0.24, 2) * 18.0);
                  const sideWave =
                    0.036 * Math.sin(nx * 4.1 + nz * 2.8) +
                    0.022 * Math.cos(nx * 7.2 - nz * 5.4);
                  // Keep sand strictly below the hollow interiors of the resting gold bowls (zero poke-through)
                  const inBowl1 = Math.hypot((nx - 6.88) / 0.26, (nz + 41.10) / 0.26) < 1.0;
                  const inBowl2 = Math.hypot((nx - 7.36) / 0.30, (nz + 40.91) / 0.30) < 1.0;
                  const inBowl3 = Math.hypot((nx - 7.68) / 0.24, (nz + 41.65) / 0.24) < 1.0;
                  const inBowl4 = Math.hypot((nx - 7.63) / 0.24, (nz + 40.90) / 0.24) < 1.0;
                  const inBowl = inBowl1 || inBowl2 || inBowl3 || inBowl4;
                  // Pin floor perimeter flush at -3.50; sculpt exposed foreground & flanks cleanly
                  const hMask = Math.min(1, h / 0.07);
                  let rawDy = hMask * (0.062 * ridge - 0.048 * slipTrough + sideWave);
                  if (inBowl) rawDy = Math.min(0.0, Math.max(-0.012, rawDy));
                  else if (h > 0.24) rawDy = Math.max(-0.012, rawDy);
                  const ny = Math.max(-3.50, y + rawDy);
                  pos.setXYZ(i, nx, ny, nz);
                }
                pos.needsUpdate = true;
                // Recompute smooth vertex normals only for the sculpted sand mound component
                const accN = new Float32Array(nV * 3);
                const ab = new THREE.Vector3();
                const ac = new THREE.Vector3();
                const fn = new THREE.Vector3();
                for (let i = 0; i < idxArr.length; i += 3) {
                  const a = idxArr[i]!, b = idxArr[i + 1]!, c = idxArr[i + 2]!;
                  if (!isSandVert[a] && !isSandVert[b] && !isSandVert[c]) continue;
                  ab.set(pos.getX(b) - pos.getX(a), pos.getY(b) - pos.getY(a), pos.getZ(b) - pos.getZ(a));
                  ac.set(pos.getX(c) - pos.getX(a), pos.getY(c) - pos.getY(a), pos.getZ(c) - pos.getZ(a));
                  fn.crossVectors(ab, ac);
                  for (const vi of [a, b, c]) {
                    accN[vi * 3]! += fn.x;
                    accN[vi * 3 + 1]! += fn.y;
                    accN[vi * 3 + 2]! += fn.z;
                  }
                }
                for (let i = 0; i < nV; i++) {
                  if (!isSandVert[i]) continue;
                  const nx = accN[i * 3]!, ny = accN[i * 3 + 1]!, nz = accN[i * 3 + 2]!;
                  const len = Math.hypot(nx, ny, nz);
                  if (len > 1e-6) normAttr.setXYZ(i, nx / len, ny / len, nz / len);
                }
                normAttr.needsUpdate = true;

                // Ruling 538cc (f): seat the five floating upright gold heap vessels firmly into
                // the sculpted sand mound (0 added tris, 0 added draw calls, 0 added bytes).
                const vesselShifts = new Map<number, number>();
                for (const [r, b] of bounds) {
                  if (r === sandRoot) continue;
                  for (const box of TREASURY_GOLD_HEAP_VESSEL_SEATING) {
                    if (
                      b.minX >= box.minX && b.maxX <= box.maxX &&
                      b.minY >= box.minY && b.maxY <= box.maxY &&
                      b.minZ >= box.minZ && b.maxZ <= box.maxZ
                    ) {
                      vesselShifts.set(r, box.dy);
                      break;
                    }
                  }
                }
                if (vesselShifts.size > 0) {
                  for (let i = 0; i < nV; i++) {
                    const dy = vesselShifts.get(find(i));
                    if (dy !== undefined) {
                      pos.setY(i, pos.getY(i) + dy);
                    }
                  }
                  pos.needsUpdate = true;
                }
              }
            }
          });
          asset.material.normalScale.set(2.35, 2.35);
          applyTreasuryDepthLighting(asset.material);
          blenderAsset = installBlenderAsset(group, asset);
          // Ruling 488: remove hidden never-drawn code fallbacks replaced by treasury.glb
          // in normal runtime builds (shell-only unit tests pass figureTier: false to assert
          // installBlenderAsset's hidden-stand-in contract on TREASURY_ASSET.replaces).
          if (options.figureTier !== false) {
            for (const dupName of TREASURY_ASSET.replaces) {
              const dup = group.getObjectByName(dupName);
              if (dup) {
                dup.removeFromParent();
                if ((dup as THREE.Mesh).isMesh) {
                  (dup as THREE.Mesh).geometry.dispose();
                }
              }
            }
          }
        }
        return current();
      } catch (e) {
        if (current()) { requested = undefined; console.warn('[treasury] Shell read failed; leaving the visible room intact.', e); }
        return false;
      }
    })();
    return shellReady;
  };
  const initialShellTier = options.shellTier ?? tier;

  let figure: LoadedTreasuryFallenFigure | null = null;
  let figureDetail: 'rough' | 'film' | undefined;
  let detail: 'rough' | 'film' | undefined, revision = 0;
  let figureReady: Promise<boolean> = Promise.resolve(false);
  const setFigureTier = (t: TreasuryTier, opts?: { readonly keepCurrent?: boolean }): Promise<boolean> => {
    if (disposed || options.figureTier === false) return Promise.resolve(false);
    const target = t === 'rough' ? 'rough' : 'film';
    if (detail === target) return figureReady;
    const keepCurrent = opts?.keepCurrent === true && figure !== null;
    detail = target;
    const id = ++revision;
    if (!keepCurrent) {
      figure?.dispose();
      figure = null;
      figureDetail = undefined;
    } else if (figureDetail === target) {
      return (figureReady = Promise.resolve(true));
    }
    const current = () => !disposed && id === revision;
    const onBeforeAttach = keepCurrent
      ? () => {
          figure?.dispose();
          figure = null;
          figureDetail = undefined;
        }
      : undefined;
    figureReady = attachTreasuryFallenFigure(group, atlas, blenderIo, t, current, onBeforeAttach).then((f) => {
      if (!current()) {
        f?.dispose();
        return false;
      }
      if (f !== null) {
        figure = f;
        figureDetail = target;
        return true;
      }
      if (keepCurrent && figure !== null) {
        detail = figureDetail;
      } else {
        detail = undefined;
      }
      return false;
    });
    return figureReady;
  };
  const initialFigureTier = options.figureTier ?? tier;

  const standInsActive = options.figureTier !== false && blenderIo !== null;
  let clayJars: LoadedTreasuryClayJars | null = null;
  let spokedWheel: LoadedTreasurySpokedWheel | null = null;
  let banglesBeads: TreasuryBanglesHandle | null = null;
  let coins: TreasuryCoinsHandle | null = null;
  let heroChest: LoadedTreasuryHeroChest | null = null;
  let bronzeArtifacts: LoadedTreasuryBronzeArtifacts | null = null;
  let rockCeiling: LoadedTreasuryRockCeiling | null = null;
  let cobwebs: LoadedTreasuryCobwebs | null = null;
  let amphoraDustDrifts: TreasuryAmphoraDustDriftsHandle | null = null;
  const amphoraDustDriftsFallback =
    (group.getObjectByName(TREASURY_AMPHORA_DUST_DRIFTS_MESH_NAME) as THREE.Mesh | undefined) ?? null;
  let dustMotes: TreasuryDustMotesHandle | null = null;
  let sconceFlames: TreasurySconceFlamesHandle | null = null;

  const initialShellReady: Promise<boolean> = !blenderIo
    ? Promise.resolve(false)
    : setShellTier(initialShellTier);

  // Ruling 538pa: in live play (`sectionLoadRetry()` active), route all Treasury-owned non-shell
  // made-file reads through `loadSection(TREASURY_SECTION, ...)`. The shell (`treasury.glb`) is
  // loaded via `loadBlenderAsset`, which already wraps its reads in `loadSection('pillars_treasury', ...)`
  // (494pd), so running `setShellTier` alongside `loadNonShellMadeAssets` avoids nesting two
  // `loadSection` loops. While any made file is refused, `blenderReady` stays open and retries with
  // lengthening waits without end, keeping `pillars_treasury` not ready, the Treasury group hidden
  // (0 code-made stand-ins drawn), and Door 2 shut. Elsewhere (capture, film, tests where no rule
  // is set), each loader runs once and keeps its fallback.
  const loadNonShellMadeAssets = async (): Promise<boolean> => {
    if (disposed || !blenderIo) return false;
    const liveRetry = sectionLoadRetry() !== null;
    const tasks: Promise<unknown>[] = [];

    if (initialFigureTier !== false && !figure) {
      tasks.push(setFigureTier(initialFigureTier));
    }

    if (standInsActive) {
      if (!clayJars) {
        tasks.push(
          attachTreasuryClayJars(group, blenderIo, tier, () => !disposed).then((loaded) => {
            if (disposed) { loaded?.dispose(); return false; }
            clayJars = loaded;
            return loaded !== null;
          }),
        );
      }
      if (!spokedWheel) {
        tasks.push(
          attachTreasurySpokedWheel(group, blenderIo, tier, () => !disposed).then((loaded) => {
            if (disposed) { loaded?.dispose(); return false; }
            spokedWheel = loaded;
            return loaded !== null;
          }),
        );
      }
      if (!banglesBeads) {
        tasks.push(
          attachTreasuryBanglesBeads(group, atlas, blenderIo, () => !disposed).then((loaded) => {
            if (disposed) { loaded?.dispose(); return false; }
            banglesBeads = loaded;
            return loaded !== null;
          }),
        );
      }
      if (!smallScorpions) {
        tasks.push(
          attachTreasurySmallScorpions(group, atlas, blenderIo, () => !disposed).then((loaded) => {
            if (disposed) { loaded?.dispose(); return false; }
            smallScorpions = loaded;
            smallScorpions?.update(lastTime, creatureScatterStartTime);
            return loaded !== null;
          }),
        );
      }
      if (!coins) {
        tasks.push(
          attachTreasuryCoins(group, atlas, blenderIo, () => !disposed).then((loaded) => {
            if (disposed) { loaded?.dispose(); return false; }
            coins = loaded;
            return loaded !== null;
          }),
        );
      }
      if (!scarabs) {
        tasks.push(
          attachTreasuryScarabs(group, atlas, blenderIo, () => !disposed).then((loaded) => {
            if (disposed) { loaded?.dispose(); return false; }
            scarabs = loaded;
            scarabs?.update(lastTime, creatureScatterStartTime);
            return loaded !== null;
          }),
        );
      }
      if (!heroChest) {
        tasks.push(
          attachTreasuryHeroChest(group, blenderIo).then((loaded) => {
            if (disposed) { loaded?.dispose(); return false; }
            if (loaded) applyTreasuryDepthLighting(loaded.material, true, true);
            heroChest = loaded;
            return loaded !== null;
          }),
        );
      }
      if (!bronzeArtifacts) {
        tasks.push(
          attachTreasuryBronzeArtifacts(group, blenderIo).then((loaded) => {
            if (disposed) { loaded?.dispose(); return false; }
            bronzeArtifacts = loaded;
            return loaded !== null;
          }),
        );
      }
      if (!scorpionJewel) {
        tasks.push(
          attachTreasuryScorpionJewel(group, blenderIo).then((loaded) => {
            if (disposed) { loaded?.dispose(); return false; }
            if (loaded) applyTreasuryDepthLighting(loaded.material, true);
            scorpionJewel = loaded;
            syncChestInteriorVisibility();
            return loaded !== null;
          }),
        );
      }
      if (!rockCeiling) {
        tasks.push(
          (async () => {
            if (liveRetry) {
              const shellOk = await initialShellReady;
              if (!shellOk || disposed) return false;
            }
            const loaded = await attachTreasuryRockCeiling(
              group,
              blenderIo,
              tier,
              () => !disposed,
              () => initialShellReady,
            );
            if (disposed) { loaded?.dispose(); return false; }
            rockCeiling = loaded;
            return loaded !== null;
          })(),
        );
      }
      if (!cobwebs) {
        tasks.push(
          attachTreasuryCobwebs(group, blenderIo, () => !disposed).then((loaded) => {
            if (disposed) { loaded?.dispose(); return false; }
            cobwebs = loaded;
            return loaded !== null;
          }),
        );
      }
      if (!wallDustVeil) {
        tasks.push(
          attachTreasuryWallDustVeil(group, built.wallDustVeilMesh, tier, blenderIo, () => !disposed).then((loaded) => {
            if (disposed) { loaded?.dispose(); return false; }
            wallDustVeil = loaded;
            wallDustVeil?.setVisible(texturesLoaded && !isWallBrushed);
            return loaded !== null;
          }),
        );
      }
      if (!amphoraDustDrifts) {
        tasks.push(
          attachTreasuryAmphoraDustDrifts(group, amphoraDustDriftsFallback, tier, blenderIo, () => !disposed).then((loaded) => {
            if (disposed) { loaded?.dispose(); return false; }
            amphoraDustDrifts = loaded;
            amphoraDustDrifts?.setVisible(texturesLoaded);
            return loaded !== null;
          }),
        );
      }
      if (!dustMotes) {
        tasks.push(
          attachTreasuryDustMoteCard(built.dustMotesMesh, blenderIo, () => !disposed).then((loaded) => {
            if (disposed) { loaded?.dispose(); return false; }
            dustMotes = loaded;
            return loaded !== null;
          }),
        );
      }
      if (!sconceFlames) {
        tasks.push(
          attachTreasurySconceFlames(built.flameCoreMesh, built.flameOuterMesh, blenderIo, () => !disposed).then((loaded) => {
            if (disposed) { loaded?.dispose(); return false; }
            sconceFlames = loaded;
            return loaded !== null;
          }),
        );
      }
    }

    await Promise.all(tasks);
    if (disposed) return false;

    if (liveRetry) {
      const missing: string[] = [];
      if (initialFigureTier !== false && !figure) missing.push('fallen_figure');
      if (standInsActive) {
        if (!clayJars) missing.push('clay_jars');
        if (!spokedWheel) missing.push('spoked_wheel');
        if (!banglesBeads) missing.push('bangles_beads');
        if (!smallScorpions) missing.push('small_scorpions');
        if (!coins) missing.push('coins');
        if (!scarabs) missing.push('scarabs');
        if (!heroChest) missing.push('hero_chest');
        if (!bronzeArtifacts) missing.push('bronze_artifacts');
        if (!scorpionJewel) missing.push('scorpion_jewel');
        if (!rockCeiling) missing.push('rock_ceiling');
        if (!cobwebs) missing.push('cobwebs');
        if (!wallDustVeil) missing.push('wall_dust_veil');
        if (!amphoraDustDrifts) missing.push('amphora_dust_drifts');
        if (!dustMotes) missing.push('dust_motes');
        if (!sconceFlames) missing.push('sconce_flames');
      }
      if (missing.length > 0) {
        throw new Error(`[treasury] made asset download failed: ${missing.join(', ')}`);
      }
    }

    return true;
  };

  const nonShellAssetsReady: Promise<boolean> = !blenderIo
    ? Promise.resolve(false)
    : loadSection(TREASURY_SECTION, loadNonShellMadeAssets).catch(() => false);

  const allAssetsReady: Promise<boolean> = !blenderIo
    ? Promise.resolve(false)
    : Promise.all([initialShellReady, nonShellAssetsReady]).then(([shellOk, nonShellOk]) => shellOk && nonShellOk);

  // Ruling 504x: while deferred procedural textures are still filling across ~8 ms slices,
  // keep all procedural Treasury meshes hidden so nothing in the Treasury can ever appear
  // without its textures, and keep blenderReady waiting until texturesReady resolves.
  const initiallyVisibleMeshes = deferTextures ? built.meshes.filter((m) => m.visible) : [];
  if (deferTextures) {
    for (const m of built.meshes) {
      m.visible = false;
    }
  }
  const texturesReady: Promise<void> = deferTextures
    ? atlas.ready.then(() => {
        if (disposed) return;
        texturesLoaded = true;
        const replacedNames = blenderAsset ? new Set<string>(TREASURY_ASSET.replaces) : null;
        for (const m of initiallyVisibleMeshes) {
          if (m.parent === null) continue;
          if (replacedNames && replacedNames.has(m.name)) continue;
          if (figure && m.name === TREASURY_FALLEN_FIGURE_REPLACES) continue;
          m.visible = true;
        }
        applySconceState(lastTime);
        syncChestInteriorVisibility();
        if (built.wallDustVeilMesh) {
          built.wallDustVeilMesh.visible = !isWallBrushed;
        }
        wallDustVeil?.setVisible(!isWallBrushed);
        amphoraDustDrifts?.setVisible(true);
      })
    : atlas.ready;

  const potCoinEvents = new TreasuryPotCoinEmitter();

  const dispose = (): void => {
    if (disposed) return;
    disposed = true;
    potCoinEvents.dispose();
    clayJars?.dispose(); clayJars = null;
    spokedWheel?.dispose(); spokedWheel = null;
    banglesBeads?.dispose(); banglesBeads = null;
    smallScorpions?.dispose(); smallScorpions = null;
    coins?.dispose(); coins = null;
    scarabs?.dispose(); scarabs = null;
    heroChest?.dispose(); heroChest = null;
    bronzeArtifacts?.dispose(); bronzeArtifacts = null;
    scorpionJewel?.dispose(); scorpionJewel = null;
    rockCeiling?.dispose(); rockCeiling = null;
    cobwebs?.dispose(); cobwebs = null;
    wallDustVeil?.dispose(); wallDustVeil = null;
    amphoraDustDrifts?.dispose(); amphoraDustDrifts = null;
    dustMotes?.dispose(); dustMotes = null;
    sconceFlames?.dispose(); sconceFlames = null;
    figure?.dispose(); figure = null;
    if (blenderAsset) { group.remove(blenderAsset.object); blenderAsset.dispose(); }
    blenderAsset = null;
    for (const d of built.disposables) d.dispose();
    materials.dispose();
    atlas.dispose();
  };

  return {
    group,
    meshes: built.meshes,
    lights,
    update,
    dispose,
    getBudgetStats: () => ({ ...budgetStats }),
    setSconceLit,
    setChestOpen,
    setJewelTaken,
    setWallBrushed,
    setCreaturesScattered,
    get blenderReady() {
      return Promise.all([texturesReady, allAssetsReady]).then(async ([, allOk]) => {
        const [shell] = await Promise.all([shellReady, figureReady]);
        return allOk && shell;
      });
    },
    texturesReady,
    getTextureMaxTickMs: atlas.getMaxTickMs,
    getBlenderAsset: () => blenderAsset,
    getFallenFigureAsset: () => figure,
    getClayJarsAsset: () => clayJars,
    getSpokedWheelAsset: () => spokedWheel,
    getBanglesBeadsAsset: () => banglesBeads,
    getSmallScorpionsAsset: () => smallScorpions,
    getCoinsAsset: () => coins,
    getScarabsAsset: () => scarabs,
    getHeroChestAsset: () => heroChest,
    getBronzeArtifactsAsset: () => bronzeArtifacts,
    getScorpionJewelAsset: () => scorpionJewel,
    getRockCeilingAsset: () => rockCeiling,
    getCobwebsAsset: () => cobwebs,
    getAmphoraDustDriftsAsset: () => amphoraDustDrifts,
    getDustMotesAsset: () => dustMotes,
    getSconceFlamesAsset: () => sconceFlames,
    setFigureTier,
    setShellTier,
    potCoinEvents,
  };
}

export {
  TREASURY_AREA_ID,
  TREASURY_BOUNDS,
  TREASURY_BUDGET,
  TREASURY_COINS_DEFAULT_POS,
  TREASURY_DEFAULT_SEED,
  TREASURY_DOOR,
  TREASURY_POT_COIN_CUE_MAP,
  TREASURY_POT_DEFAULT_POS,
  TREASURY_UNIT,
  TreasuryPotCoinEmitter,
  toTreasuryWalkEvent,
  type TreasuryBreakCause,
  type TreasuryPotSizeClass,
  type TreasurySoundCueId,
  type TreasurySoundEvent,
  type TreasurySoundEventListener,
  type TreasurySoundEventName,
  type TreasurySoundVec3,
  type TreasuryTier,
  type TreasuryWalkEventLike,
};
