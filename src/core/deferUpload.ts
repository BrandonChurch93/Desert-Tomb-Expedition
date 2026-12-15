import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { realNowMs } from './realtime';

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
  let paused = false;

  const getNow = (): number => (hooks.now ? hooks.now() : realNowMs());
  const yieldNext = (): Promise<void> =>
    hooks.yieldFrame ? hooks.yieldFrame() : yieldAnimationFrame();
  const getBudgetMs = (): number =>
    hooks.budgetMs !== undefined ? hooks.budgetMs : LIVE_FRAME_BUDGET_MS;

  const pump = (): void => {
    if (running || paused) return;
    if (highQueue.length === 0 && lowQueue.length === 0) return;
    running = true;
    void (async () => {
      try {
        while (!paused && (highQueue.length > 0 || lowQueue.length > 0)) {
          const sliceStart = getNow();
          const budget = getBudgetMs();
          let ran = 0;
          while (!paused && (highQueue.length > 0 || lowQueue.length > 0)) {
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
          if (!paused && (highQueue.length > 0 || lowQueue.length > 0)) {
            await yieldNext();
          }
        }
      } finally {
        running = false;
        if (!paused && (highQueue.length > 0 || lowQueue.length > 0)) {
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
    setPaused(next: boolean): void {
      if (paused === next) return;
      paused = next;
      if (!paused) pump();
    },
    isPaused(): boolean {
      return paused;
    },
    pendingCounts(): { high: number; low: number } {
      return { high: highQueue.length, low: lowQueue.length };
    },
  };
}

const defaultScheduler = createLiveScheduler();

/**
 * Pauses or resumes background live-mode parses, texture uploads, and shader pre-compiles
 * (used during short reveal windows such as the Burial sarcophagus lid slide so background
 * deferred groups never burst inside the reveal frame budget).
 */
export function setLiveSchedulerPaused(paused: boolean): void {
  defaultScheduler.setPaused(paused);
}

export function isLiveSchedulerPaused(): boolean {
  return defaultScheduler.isPaused();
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

export interface GroupWarmupOptions {
  /** Recompile materials even if previously compiled under an earlier scene light count. */
  readonly forceRecompile?: boolean;
  /** Await spread texture uploads before resolving. */
  readonly awaitTextures?: boolean;
  /** Only upload textures (skip shader compilation); useful before showing a room's lights. */
  readonly texturesOnly?: boolean;
  /** Spread per-mesh shader compilation across frames via the low-priority scheduler. */
  readonly spreadCompile?: boolean;
  /** Optional render target to bind during compile so outputColorSpace/toneMapping matches live draw. */
  readonly renderTarget?: THREE.WebGLRenderTarget | null;
  /**
   * Perform a small centered-scissor pre-draw into `renderTarget` while temporarily showing `root`
   * so vertex/index buffers upload and software-renderer pipeline JIT completes before reveal.
   */
  readonly preDraw?: boolean;
  readonly preDrawCameraPos?: readonly [number, number, number];
  readonly preDrawLookAt?: readonly [number, number, number];
  readonly preDrawHideObjects?: readonly THREE.Object3D[];
  readonly preDrawShowObjects?: readonly THREE.Object3D[];
}

function collectUncompiledMeshes(root: THREE.Object3D, forceRecompile = false): THREE.Mesh[] {
  const seen = new Set<THREE.Material>();
  const meshes: THREE.Mesh[] = [];
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    let hasNew = false;
    for (const mat of mats) {
      if (mat && !seen.has(mat) && (forceRecompile || !compiledMaterials.has(mat))) {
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
  options?: GroupWarmupOptions,
): Promise<void> {
  if (typeof window === 'undefined' || isDisposed?.()) return;
  const forceRecompile = options?.forceRecompile === true;
  const awaitTextures = options?.awaitTextures === true;
  const texturesOnly = options?.texturesOnly === true;
  const spreadCompile = options?.spreadCompile === true;

  const texPromise = spreadTextureUploads(renderer, root, awaitTextures ? 2 : 1, isDisposed);
  if (texturesOnly) {
    if (awaitTextures) await texPromise;
    return;
  }

  const meshes = collectUncompiledMeshes(root, forceRecompile);
  for (const mesh of meshes) {
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of mats) {
      if (m) compiledMaterials.add(m);
    }
  }
  const hasRt =
    options?.renderTarget !== undefined &&
    typeof renderer.getRenderTarget === 'function' &&
    typeof renderer.setRenderTarget === 'function';
  try {
    if (meshes.length > 0) {
      if (spreadCompile) {
        const compilePromises: Promise<void>[] = [];
        for (const mesh of meshes) {
          compilePromises.push(
            new Promise<void>((resolve) => {
              defaultScheduler.enqueueLow(() => {
                if (isDisposed?.()) {
                  resolve();
                  return;
                }
                const prevRt = hasRt ? renderer.getRenderTarget() : null;
                try {
                  if (hasRt) renderer.setRenderTarget(options!.renderTarget!);
                  if (typeof renderer.compileAsync === 'function') {
                    const p = renderer.compileAsync(mesh, camera, scene);
                    if (hasRt) renderer.setRenderTarget(prevRt);
                    void p.then(
                      () => resolve(),
                      () => resolve(),
                    );
                  } else {
                    renderer.compile(mesh, camera, scene);
                    if (hasRt) renderer.setRenderTarget(prevRt);
                    resolve();
                  }
                } catch {
                  if (hasRt) renderer.setRenderTarget(prevRt);
                  resolve();
                }
              });
            }),
          );
        }
        await Promise.all(compilePromises);
      } else if (root.visible && hasVisibleLight(root)) {
        // `root` is already visible inside `scene`, so passing `root` directly to
        // `renderer.compileAsync(root, camera, scene)` makes Three.js traverse lights in
        // both `scene` and `root` (double-counting lights inside `root`). Compile each
        // uncompiled mesh individually so `scene`'s light counts are exact.
        for (const mesh of meshes) {
          if (isDisposed?.()) return;
          const prevRt = hasRt ? renderer.getRenderTarget() : null;
          if (hasRt) renderer.setRenderTarget(options!.renderTarget!);
          try {
            if (typeof renderer.compileAsync === 'function') {
              const p = renderer.compileAsync(mesh, camera, scene);
              if (hasRt) renderer.setRenderTarget(prevRt);
              await p;
            } else {
              renderer.compile(mesh, camera, scene);
              if (hasRt) renderer.setRenderTarget(prevRt);
            }
          } catch {
            if (hasRt) renderer.setRenderTarget(prevRt);
          }
        }
      } else {
        const prevRt = hasRt ? renderer.getRenderTarget() : null;
        if (hasRt) renderer.setRenderTarget(options!.renderTarget!);
        try {
          if (typeof renderer.compileAsync === 'function') {
            const p = renderer.compileAsync(root, camera, scene);
            if (hasRt) renderer.setRenderTarget(prevRt);
            await p;
          } else {
            renderer.compile(root, camera, scene);
            if (hasRt) renderer.setRenderTarget(prevRt);
          }
        } catch {
          if (hasRt) renderer.setRenderTarget(prevRt);
        }
      }
    }
  } catch {
    // Ignore compile errors for transient meshes; Three.js compiles on first draw.
  }
  if (awaitTextures) {
    await texPromise;
  }
  if (options?.preDraw && typeof renderer.render === 'function' && !isDisposed?.()) {
    await new Promise<void>((resolve) => {
      defaultScheduler.enqueueLow(() => {
        if (isDisposed?.()) {
          resolve();
          return;
        }
        const showObjs = [root, ...(options.preDrawShowObjects ?? [])];
        const hideObjs = [...(options.preDrawHideObjects ?? [])];
        const savedVis = new Map<THREE.Object3D, boolean>();
        const savedCull = new Map<THREE.Object3D, boolean>();
        for (const o of showObjs) {
          if (!savedVis.has(o)) savedVis.set(o, o.visible);
          o.traverse((child) => {
            if ((child as THREE.Mesh).isMesh && !savedCull.has(child)) {
              savedCull.set(child, child.frustumCulled);
            }
          });
        }
        for (const o of hideObjs) {
          if (!savedVis.has(o)) savedVis.set(o, o.visible);
        }
        const prevRt = hasRt ? renderer.getRenderTarget() : null;
        const prevAutoClear = renderer.autoClear;
        const prevShadowAuto = renderer.shadowMap?.autoUpdate ?? false;
        const prevScissorTest = typeof renderer.getScissorTest === 'function' ? renderer.getScissorTest() : false;
        const prevScissor = new THREE.Vector4();
        if (typeof renderer.getScissor === 'function') renderer.getScissor(prevScissor);
        try {
          for (const o of showObjs) o.visible = true;
          for (const child of savedCull.keys()) child.frustumCulled = false;
          for (const o of hideObjs) o.visible = false;
          if (hasRt) renderer.setRenderTarget(options.renderTarget!);
          const rtW = options.renderTarget?.width || 1280;
          const rtH = options.renderTarget?.height || 720;
          renderer.autoClear = false;
          if (renderer.shadowMap) renderer.shadowMap.autoUpdate = false;
          if (typeof renderer.setScissorTest === 'function') renderer.setScissorTest(true);
          if (typeof renderer.setScissor === 'function') {
            renderer.setScissor(Math.max(0, Math.floor(rtW / 2) - 4), Math.max(0, Math.floor(rtH / 2) - 4), 8, 8);
          }
          if (typeof renderer.clearDepth === 'function') renderer.clearDepth();
          let drawCam: THREE.Camera = camera;
          if (options.preDrawCameraPos && options.preDrawLookAt) {
            const c = new THREE.PerspectiveCamera(55, rtW / rtH, 0.05, 30);
            c.position.set(options.preDrawCameraPos[0], options.preDrawCameraPos[1], options.preDrawCameraPos[2]);
            c.lookAt(options.preDrawLookAt[0], options.preDrawLookAt[1], options.preDrawLookAt[2]);
            c.updateMatrixWorld();
            drawCam = c;
          }
          renderer.render(scene, drawCam);
        } catch {
          // Ignore pre-draw errors; normal draw remains the fallback.
        } finally {
          for (const [o, vis] of savedVis) o.visible = vis;
          for (const [child, cull] of savedCull) child.frustumCulled = cull;
          renderer.autoClear = prevAutoClear;
          if (renderer.shadowMap) renderer.shadowMap.autoUpdate = prevShadowAuto;
          if (typeof renderer.setScissorTest === 'function') renderer.setScissorTest(prevScissorTest);
          if (typeof renderer.setScissor === 'function') renderer.setScissor(prevScissor);
          if (hasRt) renderer.setRenderTarget(prevRt);
          resolve();
        }
      });
    });
  }
}
