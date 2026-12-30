// Phase 4 unit builder for Area 2 (The canyon and the tomb front).
// Deterministic seeded PRNG + standalone Rule 56 built GLB/PBR assets under public/assets/front/.

import * as THREE from 'three';
import { SeededRandom } from '../../core/random';
import { loadSection, sectionLoadRetry } from '../../core/sectionLoadRetry';
import {
  buildFrontGeometry,
  countGeometryTriangles,
  mergeIndexedGeometryParts,
} from './geometry';
import { loadLooseRocksAsset, type LoadedLooseRocksAsset } from './looseRocksLoader';
import {
  applyFrontCanyonShadow,
  createFrontMaterials,
  readFrontEscapeNightBlend,
  setFrontMaterialNightBlend,
  setFrontSandWispNightBlend,
} from './materials';
import { loadSandDriftsAsset, type LoadedSandDriftsAsset } from './sandDriftsLoader';
import { loadSandWispsAsset, type LoadedSandWispsAsset } from './sandWispsLoader';
import { loadSeatedColossi, type LoadedSeatedColossi } from './seatedColossiLoader';
import { loadSlotCanyonAsset, type LoadedSlotCanyonAsset } from './slotCanyonLoader';
import { loadTombDoor, type LoadedTombDoor } from './tombDoorLoader';
import { loadTombFacadeAsset, type LoadedTombFacadeAsset } from './tombFacadeLoader';
import {
  FRONT_AREA_ID,
  FRONT_BOUNDS,
  FRONT_BUDGET,
  FRONT_DEFAULT_SEED,
  FRONT_LOOSE_ROCKS,
  FRONT_SEATED_FIGURES,
  FRONT_SOLIDS,
  FRONT_TEST_CAMERA,
  FRONT_TIER_CONFIG,
  FRONT_UNIT,
  type FrontTier,
} from './spec';
import { createFrontTextureAtlas } from './textures';
import { loadCampAreaHero, type LoadedCampHeroUnit } from '../camp/loader';
import {
  acquireSharedFallingSandMaps,
  type OwnedSharedFallingSandMaps,
} from '../shared/fallingSandMaps';
import { isPartStandIn } from '../../parts/register';

export const FRONT_SECTION = 'front';

export const FRONT_DEFERRED_FALLBACK_NAMES = [
  'front_canyon_court_ground',
  'front_sand_drifts',
  'front_slot_canyon_walls',
  'front_entry_steps',
  'front_pylon_facade',
  'front_star_frieze_and_solar_lintel',
  'front_seated_guardians',
  'front_entry_slab',
  'front_seal_socket',
  'front_seal_socket_ray_ring',
  'front_loose_rocks',
] as const;

export interface FrontBuildOptions {
  readonly seed?: number;
  readonly tier?: FrontTier;
}

export interface FrontBudgetStats {
  readonly triangles: number;
  readonly drawCalls: number;
  readonly textureBytes: number;
  readonly textureMb: number;
  readonly lights: number;
}

export interface FrontUnitResult {
  readonly group: THREE.Group;
  readonly entrySlab: THREE.Mesh;
  readonly sealSocket: THREE.Mesh;
  readonly doorSealSand: THREE.Mesh;
  readonly setDoorSealBrushed: (brushed: boolean) => void;
  readonly update: (t: number) => void;
  readonly dispose: () => void;
  readonly getBudgetStats: () => FrontBudgetStats;
  readonly assetsReady: Promise<void>;
}

/**
 * Builds the complete Area 2 (The canyon and the tomb front) unit.
 * Deterministic for a given (seed, tier); loads standalone Rule 56 assets from public/assets/front/.
 */
export function buildFrontUnit(options: FrontBuildOptions = {}): FrontUnitResult {
  const seed = options.seed ?? FRONT_DEFAULT_SEED;
  const tier: FrontTier = options.tier ?? 'rough';
  const rng = new SeededRandom(seed);

  const atlas = createFrontTextureAtlas(seed, tier);
  const materials = createFrontMaterials(atlas);
  const built = buildFrontGeometry(materials, tier, rng);

  const group = new THREE.Group();
  group.name = `area_${FRONT_AREA_ID}_${FRONT_UNIT}`;
  group.userData = {
    isStandIn: true,
    standin: true,
    unit: FRONT_UNIT,
    areaId: FRONT_AREA_ID,
    seed,
    tier,
  };

  // Add top-level meshes only so child hierarchies (entrySlab -> sealSocket -> rayRing) stay intact
  for (const mesh of built.meshes) {
    if (mesh.parent === null) {
      group.add(mesh);
    }
  }

  let triangles = 0;
  let drawCalls = 0;
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      drawCalls += 1;
      const baseTris = countGeometryTriangles(obj.geometry);
      if (obj instanceof THREE.InstancedMesh) {
        triangles += baseTris * obj.count;
      } else {
        triangles += baseTris;
      }
    }
  });

  const stats: FrontBudgetStats = {
    triangles,
    drawCalls,
    textureBytes: atlas.totalBytes,
    textureMb: Number((atlas.totalBytes / (1024 * 1024)).toFixed(3)),
    lights: 0, // Area 2 has zero fixed fires; lit by exterior sun + sky groups (config/look.json)
  };

  let disposed = false;
  let heroDoorSlab: THREE.Mesh | null = null;
  // Keep front_door_slab_hero and front_door_seal_sand synced synchronously whenever
  // built.entrySlab.position.y changes (e.g. via BlockoutScene.syncFromMechanisms()).
  let entrySlabY = built.entrySlab.position.y;
  const sealSocketOffsetY = FRONT_SOLIDS.sealSocket.localOffset[1];
  Object.defineProperty(built.entrySlab.position, 'y', {
    configurable: true,
    enumerable: true,
    get: () => entrySlabY,
    set: (v: number) => {
      entrySlabY = v;
      if (heroDoorSlab) {
        heroDoorSlab.position.y = v;
      }
      built.doorSealSand.position.y = v + sealSocketOffsetY;
    },
  });

  const ownedMaterials: THREE.Material[] = [];
  const ownedGeometries: THREE.BufferGeometry[] = [];
  // Order 417: Pre-create front_rim_dust_veil (`front_rim_dust_veil_mat`) synchronously so the
  // warm-up gate can discover and link it before escape_bridge_span_run (visible once sharedSandMaps loads).
  const prebuiltVeilGeo = new THREE.PlaneGeometry(4.8, 4.4, 2, 2);
  const prebuiltVeilNightUniform = { value: readFrontEscapeNightBlend(group) };
  const prebuiltVeilMat = new THREE.MeshBasicMaterial({
    name: 'front_rim_dust_veil_mat',
    color: 0xffebd0,
    transparent: true,
    opacity: 1.0,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  prebuiltVeilMat.userData.frontNightBlendUniform = prebuiltVeilNightUniform;
  prebuiltVeilMat.customProgramCacheKey = () => 'MeshBasicMaterial_front_rim_dust_veil_v1';
  prebuiltVeilMat.onBeforeCompile = (shader) => {
    shader.uniforms.uFrontNightBlend = prebuiltVeilNightUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vVeilUv;\nvarying vec3 vVeilPos;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvVeilUv = uv;\nvVeilPos = (modelMatrix * vec4(transformed, 1.0)).xyz;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform float uFrontNightBlend;\nvarying vec2 vVeilUv;\nvarying vec3 vVeilPos;',
      )
      .replace(
        '#include <dithering_fragment>',
        `{
  float u = vVeilUv.x;
  float v = vVeilUv.y;
  float edgeX = smoothstep(0.0, 0.22, u) * (1.0 - smoothstep(0.78, 1.0, u));
  float edgeY = smoothstep(0.0, 0.26, v) * (1.0 - smoothstep(0.84, 1.0, v));
  float dR = (u - 0.64) + (v - 0.55) * 0.16;
  float dC = (u - 0.44) - (v - 0.62) * 0.34;
  float dL = (u - 0.30) - (v - 0.46) * 0.28;
  float dRn = dR / 0.14;
  float dCn = dC / 0.17;
  float dLn = dL / 0.15;
  float plumeR = exp(-(dRn * dRn)) * smoothstep(0.08, 0.72, v);
  float plumeC = exp(-(dCn * dCn)) * smoothstep(0.14, 0.80, v);
  float plumeL = exp(-(dLn * dLn)) * smoothstep(0.12, 0.66, v) * 0.72;
  float wispTex = 0.78 + 0.14 * sin(vVeilPos.x * 4.3 + vVeilPos.y * 2.1) + 0.08 * sin(vVeilPos.x * 9.7 - vVeilPos.y * 3.8);
  float veil = clamp(0.14 + 0.48 * plumeR + 0.44 * plumeC + 0.34 * plumeL, 0.0, 1.0);
  float camFade = smoothstep(2.6, 4.8, cameraPosition.z) * (1.0 - smoothstep(22.0, 30.0, cameraPosition.z));
  float alpha = veil * wispTex * edgeX * edgeY * camFade * mix(0.24, 0.02, uFrontNightBlend);
  gl_FragColor = vec4(gl_FragColor.rgb, alpha);
}
#include <dithering_fragment>`,
      );
  };
  const prebuiltVeilMesh = new THREE.Mesh(prebuiltVeilGeo, prebuiltVeilMat);
  prebuiltVeilMesh.name = 'front_rim_dust_veil';
  prebuiltVeilMesh.position.set(0.0, 3.05, 1.85);
  prebuiltVeilMesh.rotation.x = 0.07;
  prebuiltVeilMesh.renderOrder = 5;
  prebuiltVeilMesh.castShadow = false;
  prebuiltVeilMesh.receiveShadow = false;
  prebuiltVeilMesh.visible = false;
  prebuiltVeilMesh.userData.unit = FRONT_UNIT;
  prebuiltVeilMesh.userData.areaId = FRONT_AREA_ID;
  prebuiltVeilMesh.userData.standin = true;
  prebuiltVeilMesh.userData.isStandIn = true;
  prebuiltVeilMesh.userData.partId = built.sandWisps[0]?.mesh.userData.partId ?? 'front.falling-sand-wisps';
  prebuiltVeilMesh.onBeforeRender = (_renderer, scene) => {
    setFrontMaterialNightBlend(prebuiltVeilMat, readFrontEscapeNightBlend(scene));
  };
  ownedGeometries.push(prebuiltVeilGeo);
  ownedMaterials.push(prebuiltVeilMat);
  group.add(prebuiltVeilMesh);
  let loadedFallbackHero: LoadedCampHeroUnit | null = null;
  let loadedSlotCanyon: LoadedSlotCanyonAsset | null = null;
  let loadedTombFacade: LoadedTombFacadeAsset | null = null;
  let loadedTombDoor: LoadedTombDoor | null = null;
  let loadedSeatedColossi: LoadedSeatedColossi | null = null;
  let loadedSandDrifts: LoadedSandDriftsAsset | null = null;
  let loadedSandWisps: LoadedSandWispsAsset | null = null;
  let loadedLooseRocks: LoadedLooseRocksAsset | null = null;
  let loadedSharedSandMaps: OwnedSharedFallingSandMaps | null = null;

  const setMeshesVisible = (names: readonly string[], visible: boolean): void => {
    const nameSet = new Set(names);
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh && nameSet.has(obj.name)) {
        obj.visible = visible;
      }
    });
  };
  const hideMeshes = (names: readonly string[]): void => setMeshesVisible(names, false);
  // Ruling 538sc: detach replaced fallback meshes from the scene graph (kept in `built.meshes` for `dispose()`).
  const removeMeshes = (names: readonly string[]): void => {
    const nameSet = new Set(names);
    const toRemove: THREE.Object3D[] = [];
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh && nameSet.has(obj.name)) {
        obj.visible = false;
        toRemove.push(obj);
      }
    });
    for (const obj of toRemove) obj.removeFromParent();
  };

  // Defer Frame-0 placeholder/fallback meshes until GLBs resolve (still before the loading overlay clears)
  // so `front_canyon_rock` does not stall on the crowded Frame-1 startup shader queue before its maps arrive.
  const deferredFallbackNames = FRONT_DEFERRED_FALLBACK_NAMES;
  const liveRetry = sectionLoadRetry() !== null;
  if (typeof window !== 'undefined') {
    hideMeshes(deferredFallbackNames);
    if (liveRetry) {
      group.visible = false;
      for (const w of built.sandWisps) w.mesh.visible = false;
    }
  }

  type FrontAssetBundle = [
    LoadedSlotCanyonAsset | null,
    LoadedTombFacadeAsset | null,
    LoadedTombDoor | null,
    LoadedSeatedColossi | null,
    LoadedSandDriftsAsset | null,
    LoadedSandWispsAsset | null,
    LoadedLooseRocksAsset | null,
    OwnedSharedFallingSandMaps | null,
  ];

  // In live play (Ruling 538pa), route all made-file reads through loadSection(FRONT_SECTION, ...)
  // so any refused file holds assetsReady open, draws 0 of the 11 fallback meshes, and retries without end.
  // Partial successes are cached across retries so only refused files are re-asked (and disposed on scene teardown).
  let partialSlotCanyon: LoadedSlotCanyonAsset | null = null;
  let partialTombFacade: LoadedTombFacadeAsset | null = null;
  let partialTombDoor: LoadedTombDoor | null = null;
  let partialSeatedColossi: LoadedSeatedColossi | null = null;
  let partialSandDrifts: LoadedSandDriftsAsset | null = null;
  let partialSandWisps: LoadedSandWispsAsset | null = null;
  let partialLooseRocks: LoadedLooseRocksAsset | null = null;
  let partialSharedSandMaps: OwnedSharedFallingSandMaps | null = null;

  const disposePartial = (): void => {
    partialSlotCanyon?.dispose();
    partialSlotCanyon = null;
    partialTombFacade?.dispose();
    partialTombFacade = null;
    partialTombDoor?.dispose();
    partialTombDoor = null;
    partialSeatedColossi?.dispose();
    partialSeatedColossi = null;
    partialSandDrifts?.dispose();
    partialSandDrifts = null;
    partialSandWisps?.dispose();
    partialSandWisps = null;
    partialLooseRocks?.dispose();
    partialLooseRocks = null;
    partialSharedSandMaps?.dispose();
    partialSharedSandMaps = null;
  };

  const loadAllLive = async (): Promise<FrontAssetBundle> => {
    const [
      slotCanyonAsset,
      tombFacadeAsset,
      tombDoor,
      seatedColossi,
      sandDriftsAsset,
      sandWispsAsset,
      looseRocksAsset,
      sharedSandMaps,
    ] = await Promise.all([
      partialSlotCanyon ? Promise.resolve(partialSlotCanyon) : loadSlotCanyonAsset().then((v) => { partialSlotCanyon = v; return v; }),
      partialTombFacade ? Promise.resolve(partialTombFacade) : loadTombFacadeAsset().then((v) => { partialTombFacade = v; return v; }),
      partialTombDoor ? Promise.resolve(partialTombDoor) : loadTombDoor().then((v) => { partialTombDoor = v; return v; }),
      partialSeatedColossi ? Promise.resolve(partialSeatedColossi) : loadSeatedColossi().then((v) => { partialSeatedColossi = v; return v; }),
      partialSandDrifts ? Promise.resolve(partialSandDrifts) : loadSandDriftsAsset().then((v) => { partialSandDrifts = v; return v; }),
      partialSandWisps ? Promise.resolve(partialSandWisps) : loadSandWispsAsset().then((v) => { partialSandWisps = v; return v; }),
      partialLooseRocks ? Promise.resolve(partialLooseRocks) : loadLooseRocksAsset().then((v) => { partialLooseRocks = v; return v; }),
      partialSharedSandMaps
        ? Promise.resolve(partialSharedSandMaps)
        : acquireSharedFallingSandMaps().then((v) => {
            if (typeof document !== 'undefined' && !v) {
              throw new Error('[front.assets] shared falling-sand maps load failed');
            }
            partialSharedSandMaps = v;
            return v;
          }),
    ]);
    // Ownership transfers to the mount step below; clear partial references so disposePartial() won't double-dispose.
    partialSlotCanyon = null;
    partialTombFacade = null;
    partialTombDoor = null;
    partialSeatedColossi = null;
    partialSandDrifts = null;
    partialSandWisps = null;
    partialLooseRocks = null;
    partialSharedSandMaps = null;
    return [
      slotCanyonAsset,
      tombFacadeAsset,
      tombDoor,
      seatedColossi,
      sandDriftsAsset,
      sandWispsAsset,
      looseRocksAsset,
      sharedSandMaps,
    ];
  };

  const loadAllSingleTry = (): Promise<FrontAssetBundle> =>
    Promise.all([
      loadSlotCanyonAsset().catch((err) => {
        console.warn('[front.assets] slot canyon asset load failed, keeping fallback:', err);
        return null;
      }),
      loadTombFacadeAsset().catch((err) => {
        console.warn('[front.assets] tomb facade load failed, keeping fallback:', err);
        return null;
      }),
      loadTombDoor().catch((err) => {
        console.warn('[front.assets] tomb door load failed, keeping fallback:', err);
        return null;
      }),
      loadSeatedColossi().catch((err) => {
        console.warn('[front.assets] seated colossi load failed, keeping fallback:', err);
        return null;
      }),
      loadSandDriftsAsset().catch((err) => {
        console.warn('[front.assets] sand drifts load failed, keeping fallback:', err);
        return null;
      }),
      loadSandWispsAsset().catch((err) => {
        console.warn('[front.assets] sand wisps load failed, keeping fallback:', err);
        return null;
      }),
      loadLooseRocksAsset().catch((err) => {
        console.warn('[front.assets] loose rocks load failed, keeping fallback:', err);
        return null;
      }),
      acquireSharedFallingSandMaps().catch((err) => {
        console.warn('[front.assets] shared falling-sand maps load failed, keeping fallback:', err);
        return null;
      }),
    ]);

  const assetsReady: Promise<void> =
    typeof window !== 'undefined'
      ? (liveRetry ? loadSection(FRONT_SECTION, loadAllLive) : loadAllSingleTry()).then(
          async ([
            slotCanyonAsset,
            tombFacadeAsset,
            tombDoor,
            seatedColossi,
            sandDriftsAsset,
            sandWispsAsset,
            looseRocksAsset,
            sharedSandMaps,
          ]) => {
            if (disposed) {
              slotCanyonAsset?.dispose();
              tombFacadeAsset?.dispose();
              tombDoor?.dispose();
              seatedColossi?.dispose();
              sandDriftsAsset?.dispose();
              sandWispsAsset?.dispose();
              looseRocksAsset?.dispose();
              sharedSandMaps?.dispose();
              return;
            }
            setMeshesVisible(deferredFallbackNames, true);
            if (liveRetry) {
              group.visible = true;
              for (const w of built.sandWisps) w.mesh.visible = true;
            }
            loadedSlotCanyon = slotCanyonAsset;
            loadedTombFacade = tombFacadeAsset;
            loadedTombDoor = tombDoor;
            loadedSeatedColossi = seatedColossi;
            loadedSandDrifts = sandDriftsAsset;
            loadedSandWisps = sandWispsAsset;
            loadedLooseRocks = looseRocksAsset;
            loadedSharedSandMaps = sharedSandMaps;

            // 1. Carved tomb facade (front.tomb-front-carved-face-in-the-cliff-with-a-star-)
            // Pure canyon shadow mask only (zero procedural surface pass; 100% Rule 56(iv) map-backed).
            if (tombFacadeAsset) {
              const facadeDayTint = new THREE.Color(0xe8d8c5);
              const facadeNightTint = new THREE.Color(0xffffff);
              const tombFacadeMat = new THREE.MeshLambertMaterial({
                name: 'front_tomb_facade_lambert',
                color: 0xe8d8c5,
                map: tombFacadeAsset.albedoMap,
                normalMap: tombFacadeAsset.normalMap,
                normalScale: new THREE.Vector2(1.65, 1.65),
                aoMap: tombFacadeAsset.ormMap,
                aoMapIntensity: 1.08,
                vertexColors: true,
              });
              applyFrontCanyonShadow(tombFacadeMat, 'canyonShadowOnly', 'facade');
              ownedMaterials.push(tombFacadeMat);
              const facadeMesh = new THREE.Mesh(tombFacadeAsset.geometry, tombFacadeMat);
              facadeMesh.name = 'front_facade_hero';
              facadeMesh.castShadow = false;
              facadeMesh.receiveShadow = false;
              facadeMesh.renderOrder = -1;
              facadeMesh.onBeforeRender = (_renderer, scene) => {
                const nb = readFrontEscapeNightBlend(scene);
                tombFacadeMat.color.copy(facadeDayTint).lerp(facadeNightTint, nb);
                setFrontMaterialNightBlend(tombFacadeMat, nb);
              };
              const facadeStandIn = isPartStandIn('front.tomb-front-carved-face-in-the-cliff-with-a-star-');
              facadeMesh.userData.standin = facadeStandIn;
              facadeMesh.userData.isStandIn = facadeStandIn;
              facadeMesh.userData.unit = FRONT_UNIT;
              facadeMesh.userData.areaId = FRONT_AREA_ID;
              group.add(facadeMesh);
              removeMeshes(['front_pylon_facade', 'front_star_frieze_and_solar_lintel', 'front_entry_steps']);
            }

            // 2. Court & corridor sand drifts + weathered flagstones (front.sand-drifts-heaps-and-cones)
            // Pure canyon shadow mask only (zero procedural surface pass; 100% Rule 56(iv) map-backed).
            if (sandDriftsAsset) {
              const sandDriftsMat = materials.sandDriftsLambert;
              sandDriftsMat.map = sandDriftsAsset.albedoMap;
              sandDriftsMat.normalMap = sandDriftsAsset.normalMap;
              sandDriftsMat.normalScale.set(1.05, 1.05);
              sandDriftsMat.aoMap = sandDriftsAsset.ormMap;
              sandDriftsMat.aoMapIntensity = 0.78;
              const sandDayTint = new THREE.Color(0xedd9bf);
              const sandNightTint = new THREE.Color(0xffffff);
              sandDriftsMat.color.copy(sandDayTint);
              const sandMesh = new THREE.Mesh(sandDriftsAsset.geometry, sandDriftsMat);
              sandMesh.name = 'front_sand_drifts_hero';
              sandMesh.castShadow = false;
              sandMesh.receiveShadow = false;
              sandMesh.renderOrder = -1;
              sandMesh.onBeforeRender = (_renderer, scene) => {
                const nb = readFrontEscapeNightBlend(scene);
                sandDriftsMat.color.copy(sandDayTint).lerp(sandNightTint, nb);
                setFrontMaterialNightBlend(sandDriftsMat, nb);
              };
              const sandStandIn = isPartStandIn('front.sand-drifts-heaps-and-cones');
              sandMesh.userData.standin = sandStandIn;
              sandMesh.userData.isStandIn = sandStandIn;
              sandMesh.userData.unit = FRONT_UNIT;
              sandMesh.userData.areaId = FRONT_AREA_ID;
              group.add(sandMesh);
              built.doorSealSand.material = sandDriftsMat;
              built.doorSealSand.userData.standin = false;
              built.doorSealSand.userData.isStandIn = false;
              removeMeshes(['front_sand_drifts']);
              // Swap the Blender-built sculpted canyon & court ground GLB onto front_canyon_court_ground in-place
              // (preserving exact mesh name, layout bounds, and Escape night-apron clearances; sharing sandDriftsMat -> +0 shader programs).
              const courtGround = group.getObjectByName('front_canyon_court_ground');
              if (courtGround instanceof THREE.Mesh) {
                courtGround.geometry = sandDriftsAsset.groundGeometry;
                courtGround.material = sandDriftsMat;
                courtGround.userData.standin = sandStandIn;
                courtGround.userData.isStandIn = sandStandIn;
              }
            }

            // 3. Tomb door slab & solar seal socket (front.tomb-door-slab-with-its-round-socket-ring)
            if (tombDoor) {
              heroDoorSlab = tombDoor.mesh;
              heroDoorSlab.position.y = built.entrySlab.position.y;
              group.add(tombDoor.group);
              // Keep front_entry_slab (wallClearance.ts:117 & Y-sync proxy) and front_seal_socket (blockout.test.ts:191)
              // hidden in-graph; detach front_seal_socket_ray_ring (no runtime/test consumer once GLB loads).
              hideMeshes(['front_entry_slab', 'front_seal_socket']);
              removeMeshes(['front_seal_socket_ray_ring']);
            } else {
              // Fallback only if standalone tomb_door_slab.glb failed (e.g. Node unit tests mocking loadCampAreaHero)
              const fallbackHero = await loadCampAreaHero('front').catch(() => null);
              if (disposed) {
                fallbackHero?.dispose();
                return;
              }
              loadedFallbackHero = fallbackHero;
              const fallbackDoor = fallbackHero?.meshesByName.get('front_door_slab_hero') ?? null;
              if (fallbackDoor) {
                heroDoorSlab = fallbackDoor;
                heroDoorSlab.position.y = built.entrySlab.position.y;
              }
              if (fallbackHero) {
                group.add(fallbackHero.group);
              }
            }

            // 4. Two seated carved stone guardians (front.seated-stone-figures-at-the-tomb-front)
            if (seatedColossi) {
              group.add(seatedColossi.group);
              removeMeshes(['front_seated_guardians']);
            }

            // 5 & 6. Slot canyon walls (front.slot-canyon) + loose rocks (front.loose-rocks-and-boulders)
            // Merged onto front_slot_canyon_walls reusing slot_canyon PBR maps (+0 draw calls, +0 shader programs).
            const slotCanyonWalls = built.meshes.find((m) => m.name === 'front_slot_canyon_walls') ?? null;
            if (slotCanyonWalls && slotCanyonAsset) {
              if (looseRocksAsset) {
                const mergedCanyonGeo = mergeIndexedGeometryParts([
                  { geometry: slotCanyonAsset.geometry.clone() },
                  { geometry: looseRocksAsset.geometry.clone() },
                ]);
                ownedGeometries.push(mergedCanyonGeo);
                slotCanyonWalls.geometry = mergedCanyonGeo;
                removeMeshes(['front_loose_rocks']);
              } else {
                slotCanyonWalls.geometry = slotCanyonAsset.geometry;
              }
              slotCanyonWalls.renderOrder = -2;
              const slotStandIn = isPartStandIn('front.slot-canyon');
              slotCanyonWalls.userData.standin = slotStandIn;
              slotCanyonWalls.userData.isStandIn = slotStandIn;
              materials.canyonRock.map = slotCanyonAsset.albedoMap;
              materials.canyonRock.aoMap = slotCanyonAsset.ormMap;
              materials.canyonRock.aoMapIntensity = 0.95;
              materials.canyonRock.userData.normalMap = slotCanyonAsset.normalMap;
              const canyonDayTint = new THREE.Color(0x846858);
              const canyonNightTint = new THREE.Color(0xffffff);
              materials.canyonRock.color.copy(canyonDayTint);
              slotCanyonWalls.onBeforeRender = (_renderer, scene) => {
                const nb = readFrontEscapeNightBlend(scene);
                materials.canyonRock.color.copy(canyonDayTint).lerp(canyonNightTint, nb);
                setFrontMaterialNightBlend(materials.canyonRock, nb);
              };
            } else if (slotCanyonWalls && looseRocksAsset) {
              const mergedCanyonGeo = mergeIndexedGeometryParts([
                { geometry: slotCanyonWalls.geometry.clone() },
                { geometry: looseRocksAsset.geometry.clone() },
              ]);
              ownedGeometries.push(mergedCanyonGeo);
              slotCanyonWalls.geometry = mergedCanyonGeo;
              slotCanyonWalls.renderOrder = -2;
              removeMeshes(['front_loose_rocks']);
            }

            // 7. Falling sand wisps off the brow cornice lip (3D crossed-vane trickles + Ruling 486 shared curtain map)
            if (sandWispsAsset) {
              const hasVertexColors = Boolean(sandWispsAsset.geometry.getAttribute('color'));
              if (materials.sandWisp.vertexColors !== hasVertexColors) {
                materials.sandWisp.vertexColors = hasVertexColors;
                materials.sandWisp.needsUpdate = true;
              }
              for (const w of built.sandWisps) {
                w.mesh.geometry = sandWispsAsset.geometry;
              }
            }
            if (sharedSandMaps) {
              sharedSandMaps.curtain.repeat.set(1, 2.0);
              materials.sandWisp.map = sharedSandMaps.curtain;
              materials.sandWisp.alphaMap = null;
              setFrontSandWispNightBlend(materials.sandWisp, readFrontEscapeNightBlend(group));
              materials.sandWisp.needsUpdate = true;
              for (const w of built.sandWisps) {
                w.mesh.userData.standin = false;
                w.mesh.userData.isStandIn = false;
              }
              // Order 417: Reveal the pre-created front_rim_dust_veil now that shared sand maps resolved.
              prebuiltVeilNightUniform.value = readFrontEscapeNightBlend(group);
              prebuiltVeilMesh.userData.standin = false;
              prebuiltVeilMesh.userData.isStandIn = false;
              prebuiltVeilMesh.visible = true;
            }
          },
        ).catch(() => {
          // Only reached in live play when the scene is disposed (keepGoing() === false):
          // dispose any partial assets and leave all 11 fallback meshes hidden.
          disposePartial();
        })
      : Promise.resolve();

  const update = (t: number): void => {
    const time = Number.isFinite(t) ? t : 0;
    const nightBlend = readFrontEscapeNightBlend(group);
    setFrontMaterialNightBlend(materials.carvedSandstone, nightBlend);
    setFrontMaterialNightBlend(materials.carvedReliefLight, nightBlend);
    setFrontSandWispNightBlend(materials.sandWisp, nightBlend);
    for (const m of ownedMaterials) {
      setFrontMaterialNightBlend(m, nightBlend);
    }
    if (loadedSeatedColossi && loadedSeatedColossi.mesh.material instanceof THREE.Material) {
      setFrontMaterialNightBlend(loadedSeatedColossi.mesh.material, nightBlend);
    }
    if (loadedTombDoor && loadedTombDoor.mesh.material instanceof THREE.Material) {
      setFrontMaterialNightBlend(loadedTombDoor.mesh.material, nightBlend);
    }
    if (heroDoorSlab) {
      heroDoorSlab.position.y = built.entrySlab.position.y;
    }
    if (loadedSharedSandMaps) {
      const scrollY = ((time * 0.65) % 1 + 1) % 1;
      loadedSharedSandMaps.curtain.offset.y = scrollY;
    }
    for (const w of built.sandWisps) {
      // Keep trickles anchored to the rock brow lip with subtle deterministic wind tremor while curtain UV scrolls
      const raw = (w.phase + time * w.speed) % 1;
      const cycle = raw < 0 ? raw + 1 : raw;
      const y = w.baseY - Math.sin(cycle * Math.PI * 2) * 0.015;
      const swayX = Math.sin(time * 1.4 + w.phase * Math.PI * 2) * 0.015;
      const swayZ = Math.cos(time * 0.9 + w.phase * Math.PI * 2) * 0.008;
      w.mesh.position.set(w.baseX + swayX, y, w.baseZ + swayZ);
      w.mesh.scale.set(1, 1, 1);
    }
  };

  // Keep brow-cornice sand wisps synced with Escape's live night blend at render time
  // (covers both step()-ordered frames and static escape stills like escape.s13a).
  for (const w of built.sandWisps) {
    w.mesh.onBeforeRender = (_renderer, scene) => {
      setFrontSandWispNightBlend(materials.sandWisp, readFrontEscapeNightBlend(scene));
    };
  }

  // Initialize deterministic rest pose at t = 0
  update(0);

  const setDoorSealBrushed = (brushed: boolean): void => {
    built.doorSealSand.visible = !brushed;
  };

  return {
    group,
    entrySlab: built.entrySlab,
    sealSocket: built.sealSocket,
    doorSealSand: built.doorSealSand,
    setDoorSealBrushed,
    update,
    dispose: () => {
      disposed = true;
      disposePartial();
      for (const m of ownedMaterials) m.dispose();
      ownedMaterials.length = 0;
      for (const g of ownedGeometries) g.dispose();
      ownedGeometries.length = 0;
      loadedSlotCanyon?.dispose();
      loadedSlotCanyon = null;
      loadedTombFacade?.dispose();
      loadedTombFacade = null;
      loadedTombDoor?.dispose();
      loadedTombDoor = null;
      loadedSeatedColossi?.dispose();
      loadedSeatedColossi = null;
      loadedSandDrifts?.dispose();
      loadedSandDrifts = null;
      loadedSandWisps?.dispose();
      loadedSandWisps = null;
      loadedLooseRocks?.dispose();
      loadedLooseRocks = null;
      loadedSharedSandMaps?.dispose();
      loadedSharedSandMaps = null;
      loadedFallbackHero?.dispose();
      loadedFallbackHero = null;
      for (const d of built.disposables) d.dispose();
      materials.dispose();
      atlas.dispose();
    },
    getBudgetStats: () => ({ ...stats }),
    assetsReady,
  };
}

export {
  FRONT_AREA_ID,
  FRONT_BOUNDS,
  FRONT_BUDGET,
  FRONT_DEFAULT_SEED,
  FRONT_LOOSE_ROCKS,
  FRONT_SEATED_FIGURES,
  FRONT_SOLIDS,
  FRONT_TEST_CAMERA,
  FRONT_TIER_CONFIG,
  FRONT_UNIT,
  type FrontTier,
};
