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
  GALLERY_TORCHES,
  GALLERY_UNIT,
  LOOK_SAMPLE_TORCHES_LIT,
} from './spec';
import { createGalleryTextureAtlas } from './textures';
import { buildGalleryTorches } from './torches';
import { createGalleryEnvCapture, setGalleryStoneEnvForMeasure, type GalleryEnvCaptureStats } from './lighting';
import type { GallerySeatResult } from './polish';
import { createGalleryFireAndAir } from './fire';
import { galleryFireFade } from './fire/fade';
import { hideBay1CodeStaging } from './bay1/hideStaging';
import { loadGalleryBay1, type LoadedGalleryBay1 } from './bay1/loader';
import { hideArchitectureStaging, hideBay1Architecture } from './architecture/hideStaging';
export { GALLERY_BUILT_ASSETS } from './assetManifest';
import { loadGalleryArchitecture, type LoadedGalleryArchitecture } from './architecture/loader';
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
  const arch = buildGalleryArchitecture(materials, rng);
  const kings = buildGalleryKings(materials);
  const torches = buildGalleryTorches(
    materials,
    seed,
    options.initialTorchesLit ?? LOOK_SAMPLE_TORCHES_LIT,
  );
  const scorpion = buildScorpionMesh(materials.scorpionChitin);

  const group = new THREE.Group();
  group.name = `area_${GALLERY_AREA_ID}_${GALLERY_UNIT}`;

  const meshes: THREE.Mesh[] = [
    ...arch.meshes,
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
    ...arch.disposables,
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
    group.add(envCapture.firstDrawn);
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

  const archReady: Promise<LoadedGalleryArchitecture | null> =
    typeof window !== 'undefined'
      ? loadGalleryArchitecture({ lit: lastLit, envCapture: envCapture ?? undefined })
          .then((loaded) => {
            if (disposed) {
              loaded.dispose();
              return null;
            }
            builtArch = loaded;
            hideArchitectureStaging(meshes);
            loaded.setLitTorches(lastLit, lastTimeS);
            group.add(loaded.group);
            return loaded;
          })
          .catch((err) => {
            console.warn('[gallery.architecture] load failed:', err);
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
  ]).then(([b, a]) => {
    if (a && b) {
      hideBay1Architecture(b.group);
    }
    // the shade on each plinth's top follows the base of the king that stands on it, as measured from his mesh
    if (a) {
      const arch = a;
      group.traverse((o) => {
        const seat = o.userData.seat as GallerySeatResult | null | undefined;
        if (!seat?.footprint) return;
        const [x0, x1, z0, z1] = seat.footprint;
        const [dx, dz] = seat.movedM;
        arch.setKingFootprint([x0 + dx, x1 + dx, z0 + dz, z1 + dz]);
      });
    }
    envCapture?.markDirty();
    return b;
  });

  // everything of the hall that follows the lit torches and the time, but for the capture's own fire points
  // round 26A (the lead's ruling): a fire's light, flame and sheets fade with its distance from the eye. `fade` is
  // each fire's share for the frame in hand; what takes a yes or no only (the kings' sheets, the first bay) takes
  // the fire as burning from half its share up.
  const WHOLE: readonly number[] = GALLERY_TORCHES.map(() => 1);
  let fade: readonly number[] = WHOLE;
  const applyLit = (litFlags: readonly boolean[], timeS: number, shares: readonly number[] = fade): void => {
    const tick = Math.round(timeS * 60);
    const near = litFlags.map((lit, i) => Boolean(lit) && (shares[i] ?? 1) >= 0.5);
    builtArch?.setLitTorches(litFlags, timeS, shares);
    builtKings?.setLitTorches(near, timeS);
    torches.setLitTorches(near, timeS);
    lastBay1Lit = near[0] ?? false;
    if (builtBay1) {
      builtBay1.setTorchLit(lastBay1Lit, tick);
      builtBay1.setLitTorches(near, timeS);
      builtBay1.flame.group.visible = false;
      builtBay1.flame.light.visible = false;
      builtBay1.flame.light.intensity = 0;
    }
    fireAndAir?.fires.setFade(shares);
    fireAndAir?.update(litFlags, timeS);
  };
  // The eye is read as a frame begins to be drawn, before the frame's lights are gathered: the scene's own hook,
  // kept (the engine's room culling) and followed. A draw inside a draw (a capture, a mirror) has its own eye; when
  // it ends the frame in hand takes its own shares back. A capture of the hall's surroundings keeps every fire whole.
  const eyes: THREE.Camera[] = [];
  const eyeAt = new THREE.Vector3();
  const sharesFor = (camera: THREE.Camera): void => {
    eyeAt.setFromMatrixPosition(camera.matrixWorld);
    let changed = false;
    const next = GALLERY_TORCHES.map((t, i) => {
      const share = galleryFireFade(Math.hypot(t.firePoint[0] - eyeAt.x, t.firePoint[2] - eyeAt.z));
      if (Math.abs(share - (fade[i] ?? 1)) > 1e-9) changed = true;
      return share;
    });
    if (!changed) return;
    fade = next;
    applyLit(lastLit, lastTimeS);
    // The renderer has set the world matrices for this frame before it calls the scene's hook. A fire that the
    // last drawn eye had lost and this eye has again is sized here, after that: without this its flame was drawn
    // at the size of the last frame that showed it, so one frame came out two ways by what was drawn before it.
    group.updateMatrixWorld(true);
  };
  let hookedScene: THREE.Scene | null = null;
  let hookBefore: THREE.Scene['onBeforeRender'] | null = null;
  const hookEye = (): void => {
    let root: THREE.Object3D = group;
    while (root.parent) root = root.parent;
    const scene = root as THREE.Scene;
    if (!scene.isScene || (hookedScene === scene && scene.onBeforeRender === hookBefore)) return;
    const before = scene.onBeforeRender;
    const after = scene.onAfterRender;
    hookBefore = function (this: unknown, ...args) {
      (before as (...a: unknown[]) => void).apply(scene, args);
      const camera = args[2];
      if (disposed) return;
      eyes.push(camera);
      if (!envCapture?.isCapturing()) sharesFor(camera);
    };
    scene.onBeforeRender = hookBefore;
    scene.onAfterRender = function (this: unknown, ...args) {
      (after as (...a: unknown[]) => void).apply(scene, args);
      if (disposed) return;
      eyes.pop();
      const outer = eyes[eyes.length - 1];
      if (outer && !envCapture?.isCapturing()) sharesFor(outer);
    };
    hookedScene = scene;
  };
  const setLitTorches = (litFlags: readonly boolean[], timeS = 0): void => {
    hookEye();
    lastLit = litFlags;
    lastTimeS = timeS;
    applyLit(litFlags, timeS);
    envCapture?.setLitFires(torchPositions, litFlags, Math.round(timeS * 60), seed);
  };
  // the capture of the hall's surroundings is taken of the hall as its lit torches make it, at tick 0, with the
  // scorpion out of it: it then depends on which torches burn and on nothing of the frame that is being drawn
  let scorpionShown = true;
  // Round 21 (the join of round 20): King 3's rubble carries its torchlight in its points, set anew with the time
  // and sent to the card when the rubble is next laid out for a draw. A capture is taken inside a frame, after
  // that frame has laid out what it draws: were the rubble in the capture, it would be sent at tick 0 and the
  // frame in hand would then draw it so, while a frame with no capture draws it at its own tick (measured: frames
  // 177 and 360 of escape.walk differed between a first draw and a later one). So the rubble is left out of the
  // capture, like the scorpion; the frame in hand keeps what it sent.
  let rubble: THREE.Object3D | null = null;
  let rubbleShown = true;
  envCapture?.setCanonicalHook((on) => {
    rubble = rubble ?? group.getObjectByName('gallery_king3_rubble') ?? null;
    if (on) {
      scorpionShown = scorpion.mesh.visible;
      scorpion.mesh.visible = false;
      if (rubble) {
        rubbleShown = rubble.visible;
        rubble.visible = false;
      }
      applyLit(lastLit, 0, WHOLE);
    } else {
      scorpion.mesh.visible = scorpionShown;
      if (rubble) rubble.visible = rubbleShown;
      applyLit(lastLit, lastTimeS);
    }
  });

  // each gold's own capture: the frame in hand with every fire whole, whatever eye was drawn last (round 29A)
  envCapture?.setWholeFiresHook((on) => {
    if (on) applyLit(lastLit, lastTimeS, WHOLE);
    else applyLit(lastLit, lastTimeS);
    group.updateMatrixWorld(true);
  });

  if (typeof window !== 'undefined') {
    (window as unknown as Record<string, unknown>).__DTE_GALLERY_TORCHES__ = setLitTorches;
    // what the capture last did (counts of captures), for the determinism measure
    (window as unknown as Record<string, unknown>).__DTE_GALLERY_ENV_STATS__ = () => envCapture?.getStats() ?? null;
    // for a measure only: the scale of the room's mirror on the kings' non-metal, and which kings it reaches
    (window as unknown as Record<string, unknown>).__DTE_GALLERY_STONE_ENV__ = (v: number | null) => {
      const n = setGalleryStoneEnvForMeasure(v);
      envCapture?.markDirty();
      return n;
    };
    (window as unknown as Record<string, unknown>).__DTE_GALLERY_STONE_ENV_INFO__ = () =>
      envCapture?.getGoldTargetStates() ?? null;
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
      envCapture?.setTier(tier);
      fireAndAir?.setTier(tier);
    },
    getEnvCaptureStats: () => envCapture?.getStats() ?? null,
    bay1Ready,
    preloadAllLightLayers: async () => {
      await archReady;
      await builtArch?.preloadAllLayers();
    },
    markEnvDirty: () => envCapture?.markDirty(),
    prepareEnvCapture: (renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) => {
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
