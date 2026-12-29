// Phase 3 look-sample builder for Area 7 (The gallery of kings).
// Deterministic seeded PRNG, procedural Three.js geometry + PBR textures, zero external URLs, zero bpy.

import * as THREE from 'three';
import { SeededRandom } from '../../core/random';
import { buildGalleryArchitecture } from './architecture';
import { countGeometryTriangles, makeTransform, mergeGeometryParts, type GeometryPart } from './geometry';
import { buildGalleryKings } from './kings';
import { createGalleryMaterials } from './materials';
import {
  GALLERY_AREA_ID,
  GALLERY_BOUNDS,
  GALLERY_BUDGET,
  GALLERY_DEFAULT_SEED,
  GALLERY_SCORPION_REST,
  GALLERY_UNIT,
  LOOK_SAMPLE_TORCHES_LIT,
} from './spec';
import { createGalleryTextureAtlas } from './textures';
import { buildGalleryTorches, buildGalleryTorchStandIns } from './torches';
import { createGalleryEnvCapture, type GalleryEnvCaptureStats } from './lighting';
import { createGalleryFireAndAir } from './fire';
import { createGalleryLightCountPads } from './lightCountPads';
import { prepareShownLater } from './shownLater';
import { loadSection } from '../../core/sectionLoadRetry';
import { GALLERY_HALL_SECTION, GALLERY_KINGS_FAR_SECTION, GALLERY_KINGS_NEAR_SECTION } from './sections';
export { GALLERY_HALL_SECTION, GALLERY_KINGS_FAR_SECTION, GALLERY_KINGS_NEAR_SECTION } from './sections';
import { galleryFallingSandMapsWired, gallerySandMoundDustMapWired } from './polish';
import { hideBay1CodeStaging } from './bay1/hideStaging';
import { loadGalleryBay1, type LoadedGalleryBay1 } from './bay1/loader';
import { hideBay1Architecture } from './architecture/hideStaging';
export { GALLERY_BUILT_ASSETS } from './assetManifest';
import { archPageTier, loadGalleryArchitecture, type LoadedGalleryArchitecture } from './architecture/loader';
import { setKingLodTier, updateKingLods } from './kings/lod';
import { putOnLateStepUps, putOnLateStepUpsFromLastDraw } from './kings/lateStepUp';
import {
  allowOneFireUploadThisFrame,
  pendingFireUploadCount,
  pumpFireTextureUpload,
} from './kings/fireUpload';
import {
  hideLoadedKingsStaging,
  loadFarKingsLightOnly,
  loadGalleryKings,
  type LoadedFarKingsLight,
  type LoadedGalleryKings,
} from './kings/loader';
import type { BlenderAssetIo } from '../pillarsTreasury/blenderAssets';
import {
  attachGallerySmallScorpions,
  type GallerySmallScorpionsHandle,
} from './smallScorpions';

const DEG2RAD = Math.PI / 180;

export interface GalleryBuildOptions {
  readonly seed?: number;
  /** Initial lit state for the 16 wall torches (defaults to the 6-torch LOOK/S08 look-sample state). */
  readonly initialTorchesLit?: readonly boolean[];
  /** When true (live deferred mode), hold hall/bay1/near-kings/far-kings until explicitly triggered. */
  readonly deferSubgroups?: boolean;
  /** Optional callback to spread GPU texture uploads across frames before mounting a subgroup. */
  readonly onPrepareGroup?: (obj: THREE.Object3D) => Promise<void>;
  /** Optional asset loader override for unit tests. */
  readonly io?: BlenderAssetIo | null;
}

export interface GalleryStats {
  readonly triangles: number;
  readonly drawCalls: number;
  readonly textureBytes: number;
  readonly textureMb: number;
  readonly lights: number;
}

export interface GalleryBuildResult {
  readonly group: THREE.Group;
  readonly meshes: THREE.Mesh[];
  readonly lights: THREE.PointLight[];
  readonly scorpionMesh: THREE.Mesh;
  readonly stats: GalleryStats;
  /**
   * The hall's torches, lit or not, at scene time `timeS`. `madeLightTimeS` is the time for the made light (the
   * light worked out onto the walls, the kings and the room's capture); left out, it is `timeS`, as in the film.
   * Live play hands a held time (Ruling 538nr): there the flames, sparks, lit air, the torches' live lights and
   * the small scorpions follow `timeS`, and the made light is not worked out again on every tick.
   */
  readonly setLitTorches: (litFlags: readonly boolean[], timeS?: number, madeLightTimeS?: number) => void;
  readonly setSmallScorpionsScattered: (scattered: boolean, atTime?: number) => void;
  readonly setLookSampleLighting: () => void;
  readonly setTier: (tier: string) => void;
  readonly getEnvCaptureStats: () => GalleryEnvCaptureStats | null;
  readonly bay1Ready: Promise<LoadedGalleryBay1 | null>;
  readonly loadHallAndBay1: () => Promise<void>;
  readonly loadNearKings: () => Promise<void>;
  readonly loadFarKingsLight: () => Promise<void>;
  readonly loadFarKings: () => Promise<void>;
  readonly preloadAllLightLayers: () => Promise<void>;
  readonly markEnvDirty: () => void;
  readonly warmupLightSum: (renderer: THREE.WebGLRenderer) => void;
  /** Order 302: perform at most one small Gallery warm-up slice per frame after render (XR). */
  readonly stepWarmup: (
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
  ) => boolean;
  readonly prepareEnvCapture: (renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) => void;
  readonly dispose: () => void;
}

/** Builds a low-draw-call sculpted chitin scorpion mesh for Area 7's dark end bay (moves with mechanisms). */
function buildScorpionMesh(material: THREE.MeshStandardMaterial): {
  mesh: THREE.Mesh;
  geometry: THREE.BufferGeometry;
} {
  const parts: GeometryPart[] = [];
  // Carapace & segmented abdomen centred in local space fitting [1.6, 1.2, 3.0]
  parts.push({
    geometry: new THREE.BoxGeometry(0.86, 0.42, 1.35),
    matrix: makeTransform(0, 0.0, 0.1),
  });
  parts.push({
    geometry: new THREE.SphereGeometry(0.42, 8, 6),
    matrix: makeTransform(0, 0.02, -0.58, 0, 0, 0, 1.0, 0.6, 1.0),
  });
  // Arched segmented tail + stinger
  parts.push({
    geometry: new THREE.CylinderGeometry(0.14, 0.18, 0.56, 8),
    matrix: makeTransform(0, 0.24, 0.88, -0.65, 0, 0),
  });
  parts.push({
    geometry: new THREE.CylinderGeometry(0.11, 0.14, 0.54, 8),
    matrix: makeTransform(0, 0.56, 1.04, 0.15, 0, 0),
  });
  parts.push({
    geometry: new THREE.ConeGeometry(0.08, 0.34, 6),
    matrix: makeTransform(0, 0.72, 0.82, -1.2, 0, 0),
  });
  // Two front pincers
  for (const s of [-1, 1]) {
    parts.push({
      geometry: new THREE.CylinderGeometry(0.09, 0.11, 0.62, 6),
      matrix: makeTransform(s * 0.48, -0.02, -0.82, Math.PI / 2, s * 0.3, 0),
    });
    parts.push({
      geometry: new THREE.ConeGeometry(0.14, 0.44, 6),
      matrix: makeTransform(s * 0.56, -0.02, -1.24, -Math.PI / 2, -s * 0.2, 0),
    });
    // Four jointed legs per side
    for (let leg = 0; leg < 4; leg++) {
      const lz = -0.35 + leg * 0.3;
      parts.push({
        geometry: new THREE.CylinderGeometry(0.045, 0.04, 0.62, 6),
        matrix: makeTransform(s * 0.58, -0.22, lz, 0, 0, -s * 0.85),
      });
    }
  }

  const geometry = mergeGeometryParts(parts);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'gallery_giant_scorpion';
  mesh.position.set(
    GALLERY_SCORPION_REST.centre[0],
    GALLERY_SCORPION_REST.centre[1],
    GALLERY_SCORPION_REST.centre[2],
  );
  mesh.rotation.order = 'YXZ';
  mesh.rotation.y = GALLERY_SCORPION_REST.turnYDeg * DEG2RAD;
  mesh.userData = {
    isStandIn: true,
    standin: true,
    areaId: GALLERY_AREA_ID,
    unit: GALLERY_UNIT,
    solidName: 'Giant scorpion at rest in the dark end bay',
    kind: 'prop',
    moves: true,
  };
  return { mesh, geometry };
}

/**
 * Builds the complete Phase 3 look-sample Gallery of Kings group.
 * Deterministic for a given seed; stays well within budgets.rough (200k tris, 100 draw calls, 256 MB textures).
 */
export function buildGalleryLookSample(options: GalleryBuildOptions = {}): GalleryBuildResult {
  const seed = options.seed ?? GALLERY_DEFAULT_SEED;
  const rng = new SeededRandom(seed);

  const atlas = createGalleryTextureAtlas(seed);
  const materials = createGalleryMaterials(atlas);
  // The hall's shell in code (floor, ceiling, walls, beams, columns, plinths, sand: 9 meshes) and the torches' bronze
  // and iron in code (2 meshes) are stand-ins for the made hall (public/assets/gallery/architecture, read by
  // loadGalleryArchitecture). Where there is no browser (the tests) they are built and kept, as ever. In the browser
  // the made hall is loaded and its stand-ins are not in the scene at all: none of the 11 is built (494ta b),
  // unless that load fails; then they are put in as they would have stood (addArchStandIn, below).
  const inBrowser = typeof window !== 'undefined';
  const arch = inBrowser ? null : buildGalleryArchitecture(materials, rng);
  const kings = buildGalleryKings(materials);
  // Job 494ta (b), Ruling 538rp: where a browser runs, none of the four torch meshes written in code is built with
  // the Gallery (the torches are the made hall's, the fire is the made fire); the 16 lights are built as ever.
  const torches = buildGalleryTorches(
    materials,
    seed,
    options.initialTorchesLit ?? LOOK_SAMPLE_TORCHES_LIT,
    { codeMeshes: !inBrowser },
  );
  const scorpion = buildScorpionMesh(materials.scorpionChitin);

  const group = new THREE.Group();
  group.name = `area_${GALLERY_AREA_ID}_${GALLERY_UNIT}`;

  // Ruling 538rp: where a browser runs, the torches' flame is the made fire (fire/, hung below), and the two sets of
  // 16 cones written in code (torches.ts) are never drawn. There they are not built at all (torches.meshes is
  // empty). Where there is no browser (the tests) all four torch meshes are built and kept, as ever.
  const meshes: THREE.Mesh[] = [
    ...(arch ? arch.meshes : []),
    ...kings.meshes,
    ...torches.meshes,
    scorpion.mesh,
  ];
  for (const m of meshes) {
    group.add(m);
  }
  for (const l of torches.lights) {
    group.add(l);
  }
  // Pads that hold the Gallery's point-light count in steps while torches are lit (lightCountPads.ts).
  const lightCountPads = createGalleryLightCountPads(group, torches.lights);
  for (const pad of lightCountPads.pads) group.add(pad);

  let triangles = 0;
  for (const m of meshes) {
    const baseTris = countGeometryTriangles(m.geometry);
    if (m instanceof THREE.InstancedMesh) {
      triangles += baseTris * m.count;
    } else {
      triangles += baseTris;
    }
  }

  const stats: GalleryStats = {
    triangles,
    drawCalls: meshes.length,
    textureBytes: atlas.totalBytes,
    textureMb: Number((atlas.totalBytes / (1024 * 1024)).toFixed(3)),
    lights: torches.lights.length,
  };

  const disposables: Array<{ dispose(): void }> = [
    ...(arch ? arch.disposables : []),
    ...kings.disposables,
    ...torches.disposables,
    scorpion.geometry,
  ];

  const envCapture =
    typeof window !== 'undefined' ? createGalleryEnvCapture(undefined, { roomLightFromMount: true }) : null;
  const torchPositions: Array<readonly [number, number, number]> = torches.lights.map((l) => [
    l.position.x,
    l.position.y,
    l.position.z,
  ]);
  if (envCapture) {
    group.add(envCapture.firePointsGroup);
    envCapture.setLitFires(torchPositions, options.initialTorchesLit ?? LOOK_SAMPLE_TORCHES_LIT, 0, seed);
  }
  let builtBay1: LoadedGalleryBay1 | null = null;
  let builtArch: LoadedGalleryArchitecture | null = null;
  // The detail tier the hall's stone is culled by: the one the page was opened at, until the engine names one.
  let lastTier = archPageTier();
  const builtKingsList: LoadedGalleryKings[] = [];
  let disposed = false;
  let lastLit: readonly boolean[] = options.initialTorchesLit ?? LOOK_SAMPLE_TORCHES_LIT;
  let lastTimeS = 0;
  /** The time the made light was last given (see setLitTorches): the scene time, or live play's held time. */
  let lastMadeLightS = 0;
  let lastBay1Lit = lastLit[0] ?? true;
  const prepareGroup = options.onPrepareGroup;

  // In browser runtime, mount the unified fire & lit-air system (the staging flat-cone flames are not in the scene
  // there: they are not built in a page, torches.ts).
  // (Kept browser-gated alongside archReady/bay1Loaded/envCapture so Node stand-in tests stay green.)
  const fireAndAir =
    typeof window !== 'undefined' ? createGalleryFireAndAir(seed, torches.lights, lastLit) : null;
  // The wall torches' shared flame-and-glow maps (src/hands/flameMaps.ts): stills wait for them, below.
  const flameMapsReady: Promise<void> = fireAndAir ? fireAndAir.fires.flameMapsReady : Promise.resolve();
  // The lit dust's, motes' and embers' made map (GALLERY_LIT_AIR_MAP in fire/litAir.ts): stills wait for it too.
  const litAirMapReady: Promise<void> = fireAndAir ? fireAndAir.air.mapsReady : Promise.resolve();
  if (fireAndAir) {
    group.add(fireAndAir.group);
    fireAndAir.update(lastLit, 0);
    disposables.push(fireAndAir);
  }

  // Browser only, and only when the made hall could not be loaded: its stand-ins in code, as they stand in the tests.
  // (The first bay's cut is put on those of their materials that do not carry it yet, if the first bay is in already.)
  const addArchStandIn = (): void => {
    const standIn = buildGalleryArchitecture(materials, new SeededRandom(seed));
    // The torches' bronze and iron in code are built here, at the moment they are needed, and not before (494ta b).
    const torchStandIns = buildGalleryTorchStandIns(materials);
    const added = [...standIn.meshes, ...torchStandIns.meshes];
    for (const m of added) {
      group.add(m);
      meshes.push(m);
    }
    disposables.push(...standIn.disposables, ...torchStandIns.disposables);
    if (builtBay1) {
      const cut = (m: THREE.Mesh): boolean =>
        (Array.isArray(m.material) ? m.material : [m.material]).some((mat) =>
          (mat.customProgramCacheKey ? mat.customProgramCacheKey() : '').startsWith('staging_hide_bay1'),
        );
      hideBay1CodeStaging(
        added.filter((m) => !cut(m)),
        [],
      );
    }
  };

  let archPromise: Promise<LoadedGalleryArchitecture | null> | null = null;
  let bay1Promise: Promise<LoadedGalleryBay1 | null> | null = null;
  let nearKingsPromise: Promise<LoadedGalleryKings | null> | null = null;
  let farKingsLightPromise: Promise<LoadedFarKingsLight | null> | null = null;
  let farKingsPromise: Promise<LoadedGalleryKings | null> | null = null;
  let sumAllKingsOnce = false;
  let allKingsPromise: Promise<LoadedGalleryKings | null> | null = null;

  const startArchLoad = (): Promise<LoadedGalleryArchitecture | null> => {
    if (archPromise) return archPromise;
    archPromise =
      typeof window !== 'undefined'
        ? // Ruling 538pa: in live play a refused file of the made hall is asked for again without end, so the catch
          // below (the hall in code) is reached only where no rule is set: capture, the film, tests.
          loadSection(GALLERY_HALL_SECTION, () =>
            loadGalleryArchitecture({ lit: lastLit, envCapture: envCapture ?? undefined, tier: lastTier }),
          )
            .then(async (loaded) => {
              if (disposed) {
                loaded.dispose();
                return null;
              }
              builtArch = loaded;
              // The hall's four fill lights are counted with the torch lights.
              const fills: THREE.PointLight[] = [];
              loaded.group.traverse((o) => {
                if ((o as THREE.PointLight).isPointLight === true) fills.push(o as THREE.PointLight);
              });
              lightCountPads.track(fills);
              loaded.setTier(lastTier);
              loaded.setLitTorches(lastLit, lastMadeLightS, lastTimeS);
              // Ruling 538hy: the soot arc over each wall torch (fire/torchFire.ts) is the Hall's picture too; its
              // map comes when it comes, so it is asked for each frame until it has.
              if (fireAndAir) {
                const fireGroup = fireAndAir.group;
                loaded.addPictureAhead(() => {
                  const soot = fireGroup.getObjectByName('gallery_torch_soot_arc') as THREE.Mesh | undefined;
                  return (soot?.material as THREE.MeshBasicMaterial | undefined)?.map ?? null;
                }, 1);
              }
              const prepareHallSubgroup = !options.deferSubgroups && prepareGroup;
              if (prepareHallSubgroup) loaded.group.visible = false;
              group.add(loaded.group);
              if (builtBay1) hideBay1Architecture(builtBay1.group);
              envCapture?.markDirty();
              if (prepareHallSubgroup) {
                await prepareHallSubgroup(loaded.group);
                if (!disposed) loaded.group.visible = true;
              }
              return loaded;
            })
            .catch((err) => {
              console.warn('[gallery.architecture] load failed:', err);
              if (!disposed) addArchStandIn();
              return null;
            })
        : Promise.resolve(null);
    return archPromise;
  };

  const startBay1Load = (): Promise<LoadedGalleryBay1 | null> => {
    if (bay1Promise) return bay1Promise;
    bay1Promise =
      typeof window !== 'undefined'
        ? loadSection(GALLERY_HALL_SECTION, () => loadGalleryBay1({ seed, envCapture: envCapture ?? undefined }))
            .then(async (loaded) => {
              if (disposed) {
                loaded.dispose();
                return null;
              }
              builtBay1 = loaded;
              hideBay1CodeStaging(meshes, torches.lights);
              loaded.setTorchLit(lastBay1Lit, Math.round(lastMadeLightS * 60));
              loaded.setLitTorches(lastLit, lastMadeLightS);
              // Unified gallery fire system owns Torch Left 2's visual flame + live light. The first bay's own
              // flame written in code (bay1/flame.ts) is never drawn, so it is taken out of the bay's group and
              // hangs nowhere in the scene (Ruling 538rp); the bay still updates and disposes it as its own.
              loaded.flame.group.removeFromParent();
              loaded.flame.group.visible = false;
              loaded.flame.light.visible = false;
              loaded.flame.light.intensity = 0;
              fireAndAir?.update(lastLit, lastTimeS);
              if (builtArch) hideBay1Architecture(loaded.group);
              const prepareBay1Subgroup = !options.deferSubgroups && prepareGroup;
              if (prepareBay1Subgroup) loaded.group.visible = false;
              group.add(loaded.group);
              envCapture?.markDirty();
              if (prepareBay1Subgroup) {
                await prepareBay1Subgroup(loaded.group);
                if (!disposed) loaded.group.visible = true;
              }
              return loaded;
            })
            .catch((err) => {
              console.warn('[gallery.bay1] load failed:', err);
              return null;
            })
        : Promise.resolve(null);
    return bay1Promise;
  };

  const startKingsSubset = (
    kingIds?: readonly ('king7' | 'king6' | 'king2' | 'king3' | 'king4' | 'king8' | 'king5')[],
    yieldBetweenKings = false,
    onLoadedBeforePrepare?: () => void,
    section: string = GALLERY_KINGS_NEAR_SECTION,
  ): Promise<LoadedGalleryKings | null> =>
    typeof window !== 'undefined'
      ? loadSection(section, () =>
          loadGalleryKings({
            lit: lastLit,
            envCapture: envCapture ?? undefined,
            kingIds,
            yieldBetweenKings,
            section,
          }),
        )
          .then(async (loaded) => {
            if (disposed) {
              loaded.dispose();
              return null;
            }
            builtKingsList.push(loaded);
            hideLoadedKingsStaging(
              meshes,
              loaded.kings.map((k) => k.spec),
            );
            loaded.setLitTorches(lastLit, lastMadeLightS);
            if (prepareGroup) loaded.group.visible = false;
            group.add(loaded.group);
            envCapture?.markDirty();
            onLoadedBeforePrepare?.();
            if (prepareGroup) {
              await prepareGroup(loaded.group);
              if (!disposed) loaded.group.visible = true;
            }
            return loaded;
          })
          .catch((err) => {
            console.warn('[gallery.kings] load failed:', err);
            return null;
          })
      : Promise.resolve(null);

  let smallScorpionsHandle: GallerySmallScorpionsHandle | null = null;
  let smallScorpionsPromise: Promise<GallerySmallScorpionsHandle | null> | null = null;
  let smallScorpionsScattered = false;
  let smallScorpionsScatterStartTime: number | null = null;

  const startSmallScorpionsLoad = (): Promise<GallerySmallScorpionsHandle | null> => {
    if (smallScorpionsPromise) return smallScorpionsPromise;
    smallScorpionsPromise = attachGallerySmallScorpions(group, options.io, () => !disposed).then((handle) => {
      if (handle) {
        smallScorpionsHandle = handle;
        handle.update(lastTimeS, smallScorpionsScatterStartTime);
      }
      return handle;
    });
    return smallScorpionsPromise;
  };

  const loadHallAndBay1 = async (): Promise<void> => {
    await Promise.all([startArchLoad(), startBay1Load(), startSmallScorpionsLoad()]);
    await Promise.all([flameMapsReady, litAirMapReady, galleryFallingSandMapsWired(), gallerySandMoundDustMapWired()]);
    // Ruling 538lu item 3: the torches' fire and the light fans are hidden until a torch is lit; they are made ready
    // here, with the hall, so that the first lit torch asks for nothing new (shownLater.ts).
    if (prepareGroup && fireAndAir && !disposed) await prepareShownLater(fireAndAir.group, prepareGroup);
    // The same for what the made hall keeps hidden until a torch is lit (the cobweb drapes, the void curtain).
    if (prepareGroup && builtArch && !disposed) await prepareShownLater(builtArch.group, prepareGroup);
  };

  const loadNearKings = async (): Promise<void> => {
    if (!nearKingsPromise) {
      nearKingsPromise = startKingsSubset(['king7', 'king2'], false, () => {
        if (!disposed) void loadFarKingsLight();
      });
    }
    await nearKingsPromise;
    if (!disposed) {
      envCapture?.resetFlushCursor();
      await loadFarKingsLight();
    }
  };

  const loadFarKingsLight = async (): Promise<void> => {
    if (!farKingsLightPromise) {
      farKingsLightPromise =
        typeof window !== 'undefined'
          ? loadSection(GALLERY_KINGS_FAR_SECTION, () =>
              loadFarKingsLightOnly({
                lit: lastLit,
                envCapture: envCapture ?? undefined,
                kingIds: ['king6', 'king3', 'king8', 'king4', 'king5'],
                section: GALLERY_KINGS_FAR_SECTION,
                // Ruling 538pg item 1: a far king was given full files that came late; his sum is drawn again.
                onLateStepUp: () => {
                  sumAllKingsOnce = true;
                  envCapture?.markDirty();
                  envCapture?.resetFlushCursor();
                },
              }),
            )
              .then(async (loaded) => {
                if (disposed) {
                  loaded.dispose();
                  return null;
                }
                builtKingsList.push(loaded);
                hideLoadedKingsStaging(
                  meshes,
                  loaded.kings.map((k) => k.spec),
                );
                loaded.setLitTorches(lastLit, lastMadeLightS);
                if (prepareGroup) loaded.group.visible = false;
                group.add(loaded.group);
                envCapture?.markDirty();
                envCapture?.resetFlushCursor();
                if (prepareGroup) {
                  await prepareGroup(loaded.group);
                  if (!disposed) loaded.group.visible = true;
                }
                return loaded;
              })
              .catch((err) => {
                console.warn('[gallery.kings] far light load failed:', err);
                return null;
              })
          : Promise.resolve(null);
    }
    await farKingsLightPromise;
  };

  const loadFarKings = async (): Promise<void> => {
    if (!farKingsPromise) {
      farKingsPromise = (async () => {
        await loadFarKingsLight();
        const lightLoaded = farKingsLightPromise ? await farKingsLightPromise : null;
        if (lightLoaded && !disposed) {
          await lightLoaded.upgradeWithFullAssets();
          if (!disposed) {
            lightLoaded.setLitTorches(lastLit, lastMadeLightS);
            envCapture?.markDirty();
            if (prepareGroup) {
              await prepareGroup(lightLoaded.group);
            }
            sumAllKingsOnce = true;
            envCapture?.resetFlushCursor();
          }
          return lightLoaded;
        }
        const fallback = await startKingsSubset(
          ['king6', 'king3', 'king8', 'king4', 'king5'],
          false,
          undefined,
          GALLERY_KINGS_FAR_SECTION,
        );
        sumAllKingsOnce = true;
        envCapture?.resetFlushCursor();
        return fallback;
      })();
    }
    await farKingsPromise;
  };

  let bay1Ready: Promise<LoadedGalleryBay1 | null>;
  if (options.deferSubgroups) {
    bay1Ready = Promise.resolve(null);
  } else {
    const aP = startArchLoad();
    const bP = startBay1Load();
    const sP = startSmallScorpionsLoad();
    allKingsPromise = startKingsSubset(undefined, false);
    // Stills wait on bay1Ready (src/main.ts), so architecture, bay1, and the kings join here;
    // once both load, bay1's five architecture parts are hidden and King 1 stays.
    bay1Ready = Promise.all([bP, aP, allKingsPromise, sP, fireAndAir?.ready ?? Promise.resolve()]).then(([b, a]) => {
      if (a && b) {
        hideBay1Architecture(b.group);
      }
      envCapture?.markDirty();
      return Promise.all([flameMapsReady, litAirMapReady, galleryFallingSandMapsWired(), gallerySandMoundDustMapWired()]).then(() => {
        envCapture?.markDirty();
        return b;
      });
    });
  }

  const setLitTorches = (litFlags: readonly boolean[], timeS = 0, madeLightTimeS = timeS): void => {
    lastLit = litFlags;
    lastTimeS = timeS;
    lastMadeLightS = madeLightTimeS;
    // Ruling 538nr: the fire itself (flames, sparks, lit air, the torches' live lights) and the small scorpions
    // are drawn for the scene time; the made light on the walls and the kings and the room's capture are given
    // their own time, which live play holds still, so they are made once for a set of lit torches.
    // Ruling 538pg item 1: full files of a far king that came late go on here, at a step of the scene, judged
    // from where the viewer was last drawn. This is the headset's path: its draw does not come through
    // prepareEnvCapture below.
    putOnLateStepUpsFromLastDraw();
    const tick = Math.round(madeLightTimeS * 60);
    // The hall is given the scene's own time as well: a sheet of light that came late comes in over it (538pg).
    builtArch?.setLitTorches(litFlags, madeLightTimeS, timeS);
    for (const bk of builtKingsList) bk.setLitTorches(litFlags, madeLightTimeS);
    torches.setLitTorches(litFlags, timeS);
    envCapture?.setLitFires(torchPositions, litFlags, tick, seed);
    lastBay1Lit = litFlags[0] ?? false;
    if (builtBay1) {
      builtBay1.setLitTorches(litFlags, madeLightTimeS);
      builtBay1.flame.group.visible = false;
      builtBay1.flame.light.visible = false;
      builtBay1.flame.light.intensity = 0;
    }
    fireAndAir?.update(litFlags, timeS);
    smallScorpionsHandle?.update(timeS, smallScorpionsScatterStartTime);
  };

  const setSmallScorpionsScattered = (scattered: boolean, atTime?: number): void => {
    if (scattered && !smallScorpionsScattered) {
      smallScorpionsScattered = true;
      smallScorpionsScatterStartTime = atTime ?? lastTimeS;
    } else if (!scattered) {
      smallScorpionsScattered = false;
      smallScorpionsScatterStartTime = null;
    }
    smallScorpionsHandle?.update(atTime ?? lastTimeS, smallScorpionsScatterStartTime);
  };

  if (typeof window !== 'undefined') {
    (window as unknown as Record<string, unknown>).__DTE_GALLERY_TORCHES__ = setLitTorches;
  }

  return {
    group,
    meshes,
    lights: torches.lights,
    scorpionMesh: scorpion.mesh,
    stats,
    setLitTorches,
    setSmallScorpionsScattered,
    setLookSampleLighting: () => setLitTorches(LOOK_SAMPLE_TORCHES_LIT, 0),
    setTier: (tier: string) => {
      lastTier = tier;
      setKingLodTier(tier);
      envCapture?.setTier(tier);
      builtArch?.setTier(tier);
    },
    getEnvCaptureStats: () => envCapture?.getStats() ?? null,
    bay1Ready,
    loadHallAndBay1,
    loadNearKings,
    loadFarKingsLight,
    loadFarKings,
    preloadAllLightLayers: async () => {
      await startArchLoad();
      await builtArch?.preloadAllLayers();
    },
    markEnvDirty: () => envCapture?.markDirty(),
    warmupLightSum: (renderer: THREE.WebGLRenderer) => {
      if (builtArch) {
        for (let i = 0; i < 64; i++) {
          if (!builtArch.uploadPictureAhead(renderer)) break;
        }
      }
      envCapture?.flushSums(renderer);
    },
    stepWarmup: (renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera): boolean => {
      if (disposed) return false;
      // 1. At most one Gallery architecture lightmap upload per frame.
      if (builtArch?.uploadPictureAhead(renderer)) return true;
      // 2. At most one king fire-sheet upload per frame, ahead of light sums so kings never read dark.
      if (pendingFireUploadCount() > 0) {
        allowOneFireUploadThisFrame();
        if (pumpFireTextureUpload(renderer)) return true;
      }
      // 3. At most one light-sum flush per frame (arch / bay1 / one king).
      if (envCapture?.stepFlushSum(renderer)) return true;
      if (sumAllKingsOnce) {
        sumAllKingsOnce = false;
      }
      // 4. At most one time-sliced zone env-capture compile / cube face / PMREM blur step per frame
      // (gated inside envCapture.update to camPos.z <= -63.5, i.e. far Bridge ledge / Key Room).
      if (envCapture?.hasPendingUpdate()) {
        envCapture.update(renderer, scene, camera);
        return true;
      }
      return false;
    },
    prepareEnvCapture: (renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) => {
      updateKingLods(camera);
      // Ruling 538pg item 1: full files that came late go onto a far king while the viewer is far from him.
      putOnLateStepUps(camera);
      // Rulings 538ht and 538hy: one picture of the Gallery is uploaded ahead of its first use, before the picture.
      builtArch?.uploadPictureAhead(renderer);
      envCapture?.update(renderer, scene, camera);
      // Ruling 538fn: the kings' fire sums are drawn here, before the picture, and no longer from inside it;
      // once, when the far kings have loaded, every sum that is out of date is drawn, in view or not.
      if (sumAllKingsOnce) {
        sumAllKingsOnce = false;
        envCapture?.flushSums(renderer);
      }
      envCapture?.runPrePass(renderer, scene, camera);
    },
    dispose: () => {
      disposed = true;
      smallScorpionsHandle?.dispose();
      smallScorpionsHandle = null;
      builtBay1?.dispose();
      builtArch?.dispose();
      for (const bk of builtKingsList) bk.dispose();
      envCapture?.dispose();
      for (const d of disposables) d.dispose();
      materials.dispose();
      atlas.dispose();
    },
  };
}

export { loadGalleryBay1 };

export {
  GALLERY_AREA_ID,
  GALLERY_BOUNDS,
  GALLERY_BUDGET,
  GALLERY_DEFAULT_SEED,
  GALLERY_UNIT,
  LOOK_SAMPLE_TORCHES_LIT,
};
