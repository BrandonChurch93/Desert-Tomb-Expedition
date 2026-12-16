import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { realNowMs } from './realtime';
import { initializeObjectTextures, runWarmupJitDraw } from '../scene/roomWarmup';

/**
 * Time budget (in ms) per animation frame for live-mode background GLB parses, room builds,
 * texture uploads, and shader pre-compiles.
 *
 * Chosen at 8 ms (~half of a 16.67 ms 60 fps frame) so:
 * - Multiple small GLBs/textures pack into a single frame without artificial per-file stalls.
 * - Any single heavy GLB parse or shader compile (> 8 ms) immediately yields the rest of the
 *   frame, leaving ~8.6 ms for Three.js update, WebGL draw submission, and browser compositing.
 */
export const LIVE_FRAME_BUDGET_MS = 8;

/**
 * Yields one animation frame in browser runtime so deferred asset decoding,
 * scene graph mounting, and WebGL texture uploads do not block a single render
 * frame during live play. In Node/Vitest it resolves on a microtask.
 */
export function yieldAnimationFrame(): Promise<void> {
  if (typeof window === 'undefined' || typeof requestAnimationFrame !== 'function') {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    requestAnimationFrame(() => resolve());
  });
}

const TEXTURE_MATERIAL_KEYS = [
  'map',
  'normalMap',
  'roughnessMap',
  'metalnessMap',
  'aoMap',
  'bumpMap',
  'emissiveMap',
  'alphaMap',
  'envMap',
  'lightMap',
] as const;

const uploadedTextures = new WeakSet<THREE.Texture>();
const compiledMaterials = new WeakSet<THREE.Material>();

export interface LiveSchedulerHooks {
  now?: () => number;
  yieldFrame?: () => Promise<void>;
  budgetMs?: number;
}

type QueueTask = () => void | Promise<void>;

/**
 * Creates a time-budgeted two-priority live-mode coordinator:
 * - `highQueue`: GLB parses and synchronous room builders (keeps door readiness fast).
 * - `lowQueue`: WebGL texture uploads and shader pre-compiles (runs only when `highQueue` is empty).
 *
 * In each animation frame slice, at least one queued task runs (guaranteeing forward progress),
 * and additional tasks continue running in the same frame until `elapsed >= budgetMs`, then the
 * scheduler yields one animation frame.
 */
export function createLiveScheduler(hooks: LiveSchedulerHooks = {}) {
  const highQueue: QueueTask[] = [];
  const lowQueue: QueueTask[] = [];
  let running = false;

  const getNow = (): number => (hooks.now ? hooks.now() : realNowMs());
  const yieldNext = (): Promise<void> =>
    hooks.yieldFrame ? hooks.yieldFrame() : yieldAnimationFrame();
  const getBudgetMs = (): number =>
    hooks.budgetMs !== undefined ? hooks.budgetMs : LIVE_FRAME_BUDGET_MS;

  const pump = (): void => {
    if (running) return;
    if (highQueue.length === 0 && lowQueue.length === 0) return;
    running = true;
    void (async () => {
      try {
        while (highQueue.length > 0 || lowQueue.length > 0) {
          const sliceStart = getNow();
          const budget = getBudgetMs();
          let ran = 0;
          while (highQueue.length > 0 || lowQueue.length > 0) {
            if (ran > 0 && getNow() - sliceStart >= budget) {
              break;
            }
            const task = highQueue.length > 0 ? highQueue.shift()! : lowQueue.shift()!;
            ran += 1;
            try {
              await task();
            } catch {
              // Caller wrappers handle high-priority errors; low-priority warmup falls back to first draw.
            }
          }
          if (highQueue.length > 0 || lowQueue.length > 0) {
            await yieldNext();
          }
        }
      } finally {
        running = false;
        if (highQueue.length > 0 || lowQueue.length > 0) {
          pump();
        }
      }
    })();
  };

  return {
    enqueueHigh(task: QueueTask): void {
      highQueue.push(task);
      pump();
    },
    enqueueLow(task: QueueTask): void {
      lowQueue.push(task);
      pump();
    },
    pendingCounts(): { high: number; low: number } {
      return { high: highQueue.length, low: lowQueue.length };
    },
  };
}

const defaultScheduler = createLiveScheduler();

/**
 * Runs a synchronous room-build step inside the time-budgeted high-priority queue (live browser mode).
 * Immediate execution in Node/Vitest.
 */
export function runSerializedLiveBuild(_label: string, fn: () => void): Promise<void> {
  if (typeof window === 'undefined' || typeof requestAnimationFrame !== 'function') {
    fn();
    return Promise.resolve();
  }
  return new Promise<void>((resolve, reject) => {
    defaultScheduler.enqueueHigh(() => {
      try {
        fn();
        resolve();
      } catch (err) {
        reject(err);
      }
    });
  });
}

let parseSerializerInstalled = false;

/**
 * Installs a time-budgeted live-mode coordinator on `GLTFLoader.prototype.parse` so parallel
 * network downloads never stack multiple heavy main-thread GLB parses onto the same animation
 * frame, while fast small GLBs pack into the 8 ms frame budget without per-file frame stalls.
 * Idempotent; browser-only (no-op in Node/Vitest).
 */
export function installLiveParseSerializer(): void {
  if (parseSerializerInstalled) return;
  if (typeof window === 'undefined' || typeof requestAnimationFrame !== 'function') return;
  parseSerializerInstalled = true;

  const proto = GLTFLoader.prototype;
  const origParse = proto.parse;
  proto.parse = function serializedParse(
    data: ArrayBuffer | string,
    path: string,
    onLoad: (gltf: GLTF) => void,
    onError?: (event: ErrorEvent) => void,
  ): void {
    defaultScheduler.enqueueHigh(() => {
      try {
        origParse.call(this, data, path, onLoad, onError);
      } catch (err) {
        onError?.(err as ErrorEvent);
      }
    });
  };
}

function collectTextures(root: THREE.Object3D): THREE.Texture[] {
  const seen = new Set<THREE.Texture>();
  const out: THREE.Texture[] = [];
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.material) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of mats) {
      if (!mat) continue;
      const rec = mat as unknown as Record<string, unknown>;
      for (const key of TEXTURE_MATERIAL_KEYS) {
        const tex = rec[key];
        if (tex instanceof THREE.Texture && !seen.has(tex) && !uploadedTextures.has(tex)) {
          seen.add(tex);
          out.push(tex);
        }
      }
    }
  });
  return out;
}

/**
 * Enqueues all unique textures under `root` into the time-budgeted low-priority upload queue
 * so background WebGL uploads share the 8 ms budget without competing with active parses.
 */
export async function spreadTextureUploads(
  renderer: THREE.WebGLRenderer,
  root: THREE.Object3D,
  texturesPerFrame = 2,
  isDisposed?: () => boolean,
): Promise<void> {
  if (typeof window === 'undefined') return;
  const textures = collectTextures(root);
  if (textures.length === 0) return;
  const batchSize = Math.max(1, texturesPerFrame);

  const promises: Promise<void>[] = [];
  for (let i = 0; i < textures.length; i += batchSize) {
    const slice = textures.slice(i, Math.min(textures.length, i + batchSize));
    promises.push(
      new Promise<void>((resolve) => {
        defaultScheduler.enqueueLow(() => {
          if (isDisposed?.()) {
            resolve();
            return;
          }
          for (const tex of slice) {
            if (uploadedTextures.has(tex)) continue;
            try {
              renderer.initTexture(tex);
              uploadedTextures.add(tex);
            } catch {
              // Ignore textures not yet ready for upload; Three.js uploads on first draw.
            }
          }
          resolve();
        });
      }),
    );
  }
  await Promise.all(promises);
}

function collectUncompiledMeshes(root: THREE.Object3D, skipCompiledCache = false): THREE.Mesh[] {
  const seen = new Set<THREE.Material>();
  const meshes: THREE.Mesh[] = [];
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    let hasNew = false;
    for (const mat of mats) {
      if (mat && !seen.has(mat) && (skipCompiledCache || !compiledMaterials.has(mat))) {
        seen.add(mat);
        hasNew = true;
      }
    }
    if (hasNew) meshes.push(mesh);
  });
  return meshes;
}

function hasVisibleLight(root: THREE.Object3D): boolean {
  let found = false;
  root.traverseVisible((obj) => {
    if (!found && (obj as THREE.Light).isLight === true) {
      found = true;
    }
  });
  return found;
}

/**
 * Pre-compiles uncompiled shaders under `root` via `renderer.compileAsync(root, camera, scene)`
 * while the newly loaded deferred unit is still hidden, while continuing to enqueue background
 * texture uploads on the low-priority scheduler.
 */
export async function spreadGroupWarmup(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  root: THREE.Object3D,
  isDisposed?: () => boolean,
): Promise<void> {
  if (typeof window === 'undefined' || isDisposed?.()) return;
  void spreadTextureUploads(renderer, root, 1, isDisposed);
  const meshes = collectUncompiledMeshes(root);
  if (meshes.length === 0) return;
  for (const mesh of meshes) {
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of mats) {
      if (m) compiledMaterials.add(m);
    }
  }
  try {
    if (root.visible && hasVisibleLight(root)) {
      // `root` is already visible inside `scene`, so passing `root` directly to
      // `renderer.compileAsync(root, camera, scene)` makes Three.js traverse lights in
      // both `scene` and `root` (double-counting lights inside `root`). Compile each
      // uncompiled mesh individually so `scene`'s light counts are exact.
      for (const mesh of meshes) {
        if (isDisposed?.()) return;
        if (typeof renderer.compileAsync === 'function') {
          await renderer.compileAsync(mesh, camera, scene);
        } else {
          renderer.compile(mesh, camera, scene);
        }
      }
    } else if (typeof renderer.compileAsync === 'function') {
      await renderer.compileAsync(root, camera, scene);
    } else {
      renderer.compile(root, camera, scene);
    }
  } catch {
    // Ignore compile errors for transient meshes; Three.js compiles on first draw.
  }
}

/**
 * Time-sliced shader + texture + 4x4 offscreen PSO JIT warm-up for a hidden deferred group
 * at the active scene light count (including any lights inside `root` itself once shown).
 * Temporarily makes `root` (and its ancestors) visible only during each offscreen compile/JIT
 * slice and restores every `.visible` and `layers.mask` in `finally` before yielding to the
 * next animation frame.
 */
export async function spreadGroupWarmupSliced(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  root: THREE.Object3D,
  batchSize = 4,
  isDisposed?: () => boolean,
  onBeforeSlice?: () => void,
  onAfterSlice?: () => void,
): Promise<void> {
  if (typeof window === 'undefined' || isDisposed?.()) return;
  const meshes = collectUncompiledMeshes(root, true);
  if (meshes.length === 0) return;
  const step = Math.max(1, batchSize);
  for (let i = 0; i < meshes.length; i += step) {
    if (isDisposed?.()) return;
    const slice = meshes.slice(i, i + step);
    const savedVis: Array<{ obj: THREE.Object3D; visible: boolean }> = [];
    const seenVis = new Set<THREE.Object3D>();
    const revealAncestors = (obj: THREE.Object3D): void => {
      let cur: THREE.Object3D | null = obj;
      while (cur) {
        if (!cur.visible && !seenVis.has(cur)) {
          seenVis.add(cur);
          savedVis.push({ obj: cur, visible: cur.visible });
          cur.visible = true;
        }
        cur = cur.parent;
      }
    };
    const savedMasks: Array<{ obj: THREE.Object3D; mask: number }> = [];
    try {
      revealAncestors(root);
      onBeforeSlice?.();
      for (const mesh of slice) {
        revealAncestors(mesh);
        if (mesh.layers.mask === 0) {
          savedMasks.push({ obj: mesh, mask: mesh.layers.mask });
          mesh.layers.mask = camera.layers.mask;
        }
        if (typeof renderer.compileAsync === 'function') {
          void renderer.compileAsync(mesh, camera, scene).catch(() => {});
        } else if (typeof renderer.compile === 'function') {
          renderer.compile(mesh, camera, scene);
        }
        initializeObjectTextures(renderer, mesh);
      }
      runWarmupJitDraw(renderer, scene, camera, slice, false);
    } catch {
      // Ignore transient warmup errors; Three.js compiles on first draw.
    } finally {
      onAfterSlice?.();
      for (const entry of savedMasks) {
        entry.obj.layers.mask = entry.mask;
      }
      for (const entry of savedVis) {
        entry.obj.visible = entry.visible;
      }
    }
    if (i + step < meshes.length) {
      await yieldAnimationFrame();
    }
  }
}
