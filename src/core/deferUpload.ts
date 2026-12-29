import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { realNowMs } from './realtime';
import { yieldNextFrame } from './frameYield';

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
 * Tighter per-frame budget (in ms) while a WebXR headset session is presenting so
 * any leftover background area work never causes a frozen frame in-headset.
 */
export const PRESENTING_FRAME_BUDGET_MS = 4;

let schedulerPresenting = false;
let forceResumableForTests = false;

/** Marks whether an immersive headset session is actively presenting. */
export function setSchedulerPresenting(presenting: boolean): void {
  schedulerPresenting = presenting;
}

/** True while an immersive headset session is actively presenting. */
export function isSchedulerPresenting(): boolean {
  return schedulerPresenting;
}

/** Test-only toggle to exercise resumable row-sliced paths in headless Node/Vitest. */
export function setForceResumableForTests(enabled: boolean): void {
  forceResumableForTests = enabled;
}

/**
 * Yields one animation frame in browser runtime so deferred asset decoding,
 * scene graph mounting, and WebGL texture uploads do not block a single render
 * frame during live play. In Node/Vitest it resolves on a microtask.
 */
export function yieldAnimationFrame(): Promise<void> {
  return yieldNextFrame();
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

interface ResumableQueueItem {
  readonly kind: 'resumable';
  gen: Generator<void, void, void> | null;
  readonly factory: () => Generator<void, void, void>;
  readonly resolve: () => void;
  readonly reject: (err: unknown) => void;
  done: boolean;
}

type HighQueueEntry = QueueTask | ResumableQueueItem;

function isResumableEntry(entry: HighQueueEntry): entry is ResumableQueueItem {
  return typeof entry === 'object' && entry !== null && entry.kind === 'resumable';
}

/**
 * Creates a time-budgeted two-priority live-mode coordinator:
 * - `highQueue`: GLB parses, room builders, and resumable generator tasks (keeps door readiness fast).
 * - `lowQueue`: WebGL texture uploads and shader pre-compiles (runs only when `highQueue` is empty).
 *
 * In each animation frame slice, at least one step runs (guaranteeing forward progress),
 * and additional steps continue running in the same frame until `elapsed >= budgetMs`, then the
 * scheduler yields one animation frame. While a headset session is presenting, the default
 * budget drops to `PRESENTING_FRAME_BUDGET_MS` (4 ms) and resumable tasks pause at yield points.
 */
export function createLiveScheduler(hooks: LiveSchedulerHooks = {}) {
  const highQueue: HighQueueEntry[] = [];
  const lowQueue: QueueTask[] = [];
  const activeResumables = new Set<ResumableQueueItem>();
  const idleWaiters: Array<() => void> = [];
  let running = false;

  const getNow = (): number => (hooks.now ? hooks.now() : realNowMs());
  const yieldNext = (): Promise<void> =>
    hooks.yieldFrame ? hooks.yieldFrame() : yieldAnimationFrame();
  const getBudgetMs = (): number =>
    hooks.budgetMs !== undefined
      ? hooks.budgetMs
      : schedulerPresenting
        ? PRESENTING_FRAME_BUDGET_MS
        : LIVE_FRAME_BUDGET_MS;

  const notifyIdleIfEmpty = (): void => {
    if (activeResumables.size === 0 && idleWaiters.length > 0) {
      const waiters = idleWaiters.splice(0, idleWaiters.length);
      for (const w of waiters) w();
    }
  };

  const finishResumable = (item: ResumableQueueItem, err?: unknown): void => {
    if (item.done) return;
    item.done = true;
    activeResumables.delete(item);
    if (err !== undefined) {
      item.reject(err);
    } else {
      item.resolve();
    }
    notifyIdleIfEmpty();
  };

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
          const wasPresenting = schedulerPresenting;
          while (highQueue.length > 0 || lowQueue.length > 0) {
            if (ran > 0 && getNow() - sliceStart >= budget) {
              break;
            }
            if (highQueue.length > 0) {
              const entry = highQueue.shift()!;
              if (isResumableEntry(entry)) {
                if (entry.done) continue;
                try {
                  if (!entry.gen) entry.gen = entry.factory();
                  let yielded = false;
                  while (!entry.done) {
                    const step = entry.gen.next();
                    ran += 1;
                    if (step.done) {
                      finishResumable(entry);
                      break;
                    }
                    if (getNow() - sliceStart >= budget) {
                      highQueue.unshift(entry);
                      yielded = true;
                      break;
                    }
                  }
                  if (yielded) break;
                } catch (err) {
                  finishResumable(entry, err);
                }
              } else {
                ran += 1;
                try {
                  await entry();
                } catch {
                  // Caller wrappers handle high-priority errors; low-priority warmup falls back to first draw.
                }
              }
            } else {
              const task = lowQueue.shift()!;
              ran += 1;
              try {
                await task();
              } catch {
                // Low-priority warmup falls back to first draw.
              }
            }
          }
          if (wasPresenting && ran > 0) {
            const sliceMs = Math.max(0, getNow() - sliceStart);
            const g = globalThis as {
              __liveSchedulerStats?: {
                presentingSlices: number;
                maxPresentingSliceMs: number;
                over50Ms: number;
                samples: number[];
              };
            };
            const st =
              g.__liveSchedulerStats ??
              (g.__liveSchedulerStats = {
                presentingSlices: 0,
                maxPresentingSliceMs: 0,
                over50Ms: 0,
                samples: [],
              });
            st.presentingSlices += 1;
            if (sliceMs > st.maxPresentingSliceMs) st.maxPresentingSliceMs = sliceMs;
            if (sliceMs > 50) st.over50Ms += 1;
            if (st.samples.length < 200) st.samples.push(Math.round(sliceMs * 10) / 10);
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
    enqueueResumableHigh(factory: () => Generator<void, void, void>): Promise<void> {
      return new Promise<void>((resolve, reject) => {
        const item: ResumableQueueItem = {
          kind: 'resumable',
          gen: null,
          factory,
          resolve,
          reject,
          done: false,
        };
        activeResumables.add(item);
        highQueue.push(item);
        pump();
      });
    },
    enqueueLow(task: QueueTask): void {
      lowQueue.push(task);
      pump();
    },
    /** Synchronously finishes all queued resumable tasks (used when a player hits a door hold). */
    flushResumable(): void {
      let guard = 0;
      while (activeResumables.size > 0 && guard < 10_000) {
        guard += 1;
        const batch = [...activeResumables];
        for (const item of batch) {
          if (item.done) continue;
          try {
            if (!item.gen) item.gen = item.factory();
            while (!item.done) {
              const step = item.gen.next();
              if (step.done) {
                finishResumable(item);
                break;
              }
            }
          } catch (err) {
            finishResumable(item, err);
          }
        }
      }
    },
    waitResumableIdle(): Promise<void> {
      if (activeResumables.size === 0) return Promise.resolve();
      return new Promise<void>((resolve) => {
        idleWaiters.push(resolve);
      });
    },
    pendingCounts(): { high: number; low: number } {
      return { high: highQueue.length, low: lowQueue.length };
    },
  };
}

const defaultScheduler = createLiveScheduler();

/** Synchronously completes any queued resumable texture/build tasks (door-hold urgent path). */
export function flushPendingResumableTasks(): void {
  defaultScheduler.flushResumable();
}

/** Resolves once all currently queued resumable tasks have finished. */
export function waitResumableTasksIdle(): Promise<void> {
  return defaultScheduler.waitResumableIdle();
}

/**
 * Copies a finished RGBA `Uint8Array` into a `CanvasTexture` or `DataTexture` and marks
 * `needsUpdate = true`. Used by resumable row-sliced texture builders on completion.
 */
export function commitRgbaToTexture(
  tex: THREE.Texture,
  rgba: Uint8Array,
  width: number,
  height: number,
): void {
  const img = tex.image as { getContext?: (id: '2d') => CanvasRenderingContext2D | null } | undefined;
  if (img && typeof img.getContext === 'function') {
    const ctx = img.getContext('2d');
    if (ctx) {
      const imgData = ctx.createImageData(width, height);
      imgData.data.set(rgba);
      ctx.putImageData(imgData, 0, 0);
    }
  }
  tex.needsUpdate = true;
}

/**
 * Runs a row-by-row pixel generation loop (`y = 0..height-1`) and then invokes `onComplete`.
 * - Outside headset presentation (desktop, capture, pre-Enter-VR prep, tests): runs synchronously
 *   to completion before returning.
 * - While presenting in a headset session (or when forced in unit tests): runs as a resumable
 *   generator task on the 4 ms presenting frame budget, yielding every `rowsPerSlice` rows so no
 *   single frame blocks. Produces byte-identical pixels because `fillRow(y)` runs in identical order.
 */
export function fillRowsBudgeted(
  height: number,
  fillRow: (y: number) => void,
  onComplete: () => void,
  rowsPerSlice = 8,
): void {
  const shouldSlice =
    forceResumableForTests ||
    (schedulerPresenting &&
      typeof window !== 'undefined' &&
      typeof requestAnimationFrame === 'function');
  if (!shouldSlice) {
    for (let y = 0; y < height; y++) {
      fillRow(y);
    }
    onComplete();
    return;
  }
  const step = Math.max(1, rowsPerSlice | 0);
  void defaultScheduler.enqueueResumableHigh(function* () {
    for (let y = 0; y < height; y++) {
      fillRow(y);
      if ((y + 1) % step === 0 && y + 1 < height) {
        yield;
      }
    }
    onComplete();
  });
}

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
 * while the newly loaded deferred unit is still hidden.
 */
export async function spreadGroupWarmup(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  root: THREE.Object3D,
  isDisposed?: () => boolean,
): Promise<void> {
  if (typeof window === 'undefined' || isDisposed?.()) return;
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
