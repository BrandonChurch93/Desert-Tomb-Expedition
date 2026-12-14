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
import { buildGalleryTorches } from './torches';
import { createGalleryEnvCapture, type GalleryEnvCaptureStats } from './lighting';
import { createGalleryFireAndAir } from './fire';
import { galleryFallingSandMapsWired, gallerySandMoundDustMapWired } from './polish';
import { hideBay1CodeStaging } from './bay1/hideStaging';
import { loadGalleryBay1, type LoadedGalleryBay1 } from './bay1/loader';
import { ARCH_STAGING_MESH_NAMES, hideBay1Architecture } from './architecture/hideStaging';
export { GALLERY_BUILT_ASSETS } from './assetManifest';
import { loadGalleryArchitecture, type LoadedGalleryArchitecture } from './architecture/loader';
import { setKingLodTier, updateKingLods } from './kings/lod';
import {
  hideLoadedKingsStaging,
  loadGalleryKings,
  type LoadedGalleryKings,
} from './kings/loader';

const DEG2RAD = Math.PI / 180;

export interface GalleryBuildOptions {
  readonly seed?: number;
  /** Initial lit state for the 16 wall torches (defaults to the 6-torch LOOK/S08 look-sample state). */
  readonly initialTorchesLit?: readonly boolean[];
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
  readonly setLitTorches: (litFlags: readonly boolean[], timeS?: number) => void;
  readonly setLookSampleLighting: () => void;
  readonly setTier: (tier: string) => void;
  readonly getEnvCaptureStats: () => GalleryEnvCaptureStats | null;
  readonly bay1Ready: Promise<LoadedGalleryBay1 | null>;
  readonly preloadAllLightLayers: () => Promise<void>;
  readonly markEnvDirty: () => void;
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
  // the made hall is loaded and its stand-ins are not in the scene at all: not built (the 9), not added (the 2),
  // unless that load fails; then they are put in as they would have stood (addArchStandIn, below).
  const inBrowser = typeof window !== 'undefined';
  const arch = inBrowser ? null : buildGalleryArchitecture(materials, rng);
  const kings = buildGalleryKings(materials);
  const torches = buildGalleryTorches(
    materials,
    seed,
    options.initialTorchesLit ?? LOOK_SAMPLE_TORCHES_LIT,
  );
  const scorpion = buildScorpionMesh(materials.scorpionChitin);

  const group = new THREE.Group();
  group.name = `area_${GALLERY_AREA_ID}_${GALLERY_UNIT}`;

  const torchStandIns = inBrowser ? torches.meshes.filter((m) => ARCH_STAGING_MESH_NAMES.includes(m.name)) : [];
  const meshes: THREE.Mesh[] = [
    ...(arch ? arch.meshes : []),
    ...kings.meshes,
    ...torches.meshes.filter((m) => !torchStandIns.includes(m)),
    scorpion.mesh,
  ];
  for (const m of meshes) {
    group.add(m);
  }
  for (const l of torches.lights) {
    group.add(l);
  }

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

  const envCapture = typeof window !== 'undefined' ? createGalleryEnvCapture() : null;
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
  let builtKings: LoadedGalleryKings | null = null;
  let disposed = false;
  let lastLit: readonly boolean[] = options.initialTorchesLit ?? LOOK_SAMPLE_TORCHES_LIT;
  let lastTimeS = 0;
  let lastBay1Lit = lastLit[0] ?? true;

  // In browser runtime, hide staging flat-cone flames and mount unified procedural fire & lit-air system.
  // (Kept browser-gated alongside archReady/bay1Loaded/envCapture so Node stand-in tests stay green.)
  const fireAndAir =
    typeof window !== 'undefined' ? createGalleryFireAndAir(seed, torches.lights, lastLit) : null;
  // The wall torches' shared flame-and-glow maps (src/hands/flameMaps.ts): stills wait for them, below.
  const flameMapsReady: Promise<void> = fireAndAir ? fireAndAir.fires.flameMapsReady : Promise.resolve();
  // The lit dust's, motes' and embers' made map (GALLERY_LIT_AIR_MAP in fire/litAir.ts): stills wait for it too.
  const litAirMapReady: Promise<void> = fireAndAir ? fireAndAir.air.mapsReady : Promise.resolve();
  if (fireAndAir) {
    for (const m of torches.meshes) {
      if (m.name === 'gallery_torch_flames_core' || m.name === 'gallery_torch_flames_outer') {
        m.visible = false;
      }
    }
    group.add(fireAndAir.group);
    fireAndAir.update(lastLit, 0);
    disposables.push(fireAndAir);
  }

  // Browser only, and only when the made hall could not be loaded: its stand-ins in code, as they stand in the tests.
  // (The first bay's cut is put on those of their materials that do not carry it yet, if the first bay is in already.)
  const addArchStandIn = (): void => {
    const standIn = buildGalleryArchitecture(materials, new SeededRandom(seed));
    const added = [...standIn.meshes, ...torchStandIns];
    for (const m of added) {
      group.add(m);
      meshes.push(m);
    }
    disposables.push(...standIn.disposables);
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

  const archReady: Promise<LoadedGalleryArchitecture | null> =
    typeof window !== 'undefined'
      ? loadGalleryArchitecture({ lit: lastLit, envCapture: envCapture ?? undefined })
          .then((loaded) => {
            if (disposed) {
              loaded.dispose();
              return null;
            }
            builtArch = loaded;
            loaded.setLitTorches(lastLit, lastTimeS);
            group.add(loaded.group);
            return loaded;
          })
          .catch((err) => {
            console.warn('[gallery.architecture] load failed:', err);
            if (!disposed) addArchStandIn();
            return null;
          })
      : Promise.resolve(null);

  const bay1Loaded: Promise<LoadedGalleryBay1 | null> =
    typeof window !== 'undefined'
      ? loadGalleryBay1({ seed, envCapture: envCapture ?? undefined })
          .then((loaded) => {
            if (disposed) {
              loaded.dispose();
              return null;
            }
            builtBay1 = loaded;
            hideBay1CodeStaging(meshes, torches.lights);
            loaded.setTorchLit(lastBay1Lit, Math.round(lastTimeS * 60));
            loaded.setLitTorches(lastLit, lastTimeS);
            // Unified gallery fire system owns Torch Left 2's visual flame + live light
            loaded.flame.group.visible = false;
            loaded.flame.light.visible = false;
            loaded.flame.light.intensity = 0;
            fireAndAir?.update(lastLit, lastTimeS);
            group.add(loaded.group);
            return loaded;
          })
          .catch((err) => {
            console.warn('[gallery.bay1] load failed:', err);
            return null;
          })
      : Promise.resolve(null);

  const kingsLoaded: Promise<LoadedGalleryKings | null> =
    typeof window !== 'undefined'
      ? loadGalleryKings({ lit: lastLit, envCapture: envCapture ?? undefined })
          .then((loaded) => {
            if (disposed) {
              loaded.dispose();
              return null;
            }
            builtKings = loaded;
            hideLoadedKingsStaging(
              meshes,
              loaded.kings.map((k) => k.spec),
            );
            loaded.setLitTorches(lastLit, lastTimeS);
            group.add(loaded.group);
            return loaded;
          })
          .catch((err) => {
            console.warn('[gallery.kings] load failed:', err);
            return null;
          })
      : Promise.resolve(null);

  // Stills wait on bay1Ready (src/main.ts), so architecture, bay1, and the four in-work kings join here;
  // once both load, bay1's five architecture parts are hidden and King 1 stays.
  const bay1Ready: Promise<LoadedGalleryBay1 | null> = Promise.all([
    bay1Loaded,
    archReady,
    kingsLoaded,
    fireAndAir?.ready ?? Promise.resolve(),
  ]).then(([b, a]) => {
    if (a && b) {
      hideBay1Architecture(b.group);
    }
    envCapture?.markDirty();
    // ...and for the shared maps the wall torches and the ceiling crack's falling sand are drawn from (the crack is
    // made by the architecture's loader, which has ended by now, so its maps' wiring is among those waited for)
    return Promise.all([
      flameMapsReady,
      litAirMapReady,
      galleryFallingSandMapsWired(),
      gallerySandMoundDustMapWired(),
    ]).then(() => {
      envCapture?.markDirty();
      return b;
    });
  });

  const setLitTorches = (litFlags: readonly boolean[], timeS = 0): void => {
    lastLit = litFlags;
    lastTimeS = timeS;
    const tick = Math.round(timeS * 60);
    builtArch?.setLitTorches(litFlags, timeS);
    builtKings?.setLitTorches(litFlags, timeS);
    torches.setLitTorches(litFlags, timeS);
    envCapture?.setLitFires(torchPositions, litFlags, tick, seed);
    lastBay1Lit = litFlags[0] ?? false;
    if (builtBay1) {
      builtBay1.setTorchLit(lastBay1Lit, tick);
      builtBay1.setLitTorches(litFlags, timeS);
      builtBay1.flame.group.visible = false;
      builtBay1.flame.light.visible = false;
      builtBay1.flame.light.intensity = 0;
    }
    fireAndAir?.update(litFlags, timeS);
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
    setLookSampleLighting: () => setLitTorches(LOOK_SAMPLE_TORCHES_LIT, 0),
    setTier: (tier: string) => {
      setKingLodTier(tier);
      envCapture?.setTier(tier);
    },
    getEnvCaptureStats: () => envCapture?.getStats() ?? null,
    bay1Ready,
    preloadAllLightLayers: async () => {
      await archReady;
      await builtArch?.preloadAllLayers();
    },
    markEnvDirty: () => envCapture?.markDirty(),
    prepareEnvCapture: (renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) => {
      updateKingLods(camera);
      envCapture?.update(renderer, scene, camera);
    },
    dispose: () => {
      disposed = true;
      builtBay1?.dispose();
      builtArch?.dispose();
      builtKings?.dispose();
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
