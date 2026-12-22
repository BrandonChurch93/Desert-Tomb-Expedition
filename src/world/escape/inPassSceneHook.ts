/**
 * Escape in-pass scene before-render hook (Ruling 538qd).
 *
 * Runs Escape's two in-pass workers (`escape_shader_warmup_driver` and
 * `escape_staged_map_upload_driver`) from `THREE.Scene.onBeforeRender` instead
 * of adding zero-area driver meshes to the scene graph. Neither mesh ever
 * joins a scene, so 0 code-made driver rows are drawn in any reachable walk
 * state (waiting, working, or done).
 *
 * Chains cleanly onto any pre-existing `scene.onBeforeRender` (running the
 * earlier hook first, e.g. the engine's room-culling hook) and restores the
 * earlier hook automatically once all workers finish or on `dispose()`.
 */
import * as THREE from 'three';

export interface EscapeInPassWorker {
  /** Holder of the `onBeforeRender` callback; NEVER added to a scene graph. */
  readonly driver: THREE.Mesh;
  /** True once this worker has permanently finished all work. */
  readonly isDone: () => boolean;
}

export interface EscapeInPassSceneHookHandle {
  readonly addWorker: (worker: EscapeInPassWorker) => void;
  /** Chains onto the ancestor `THREE.Scene.onBeforeRender`. Returns false if `hostRoot` is not yet under a scene. */
  readonly attach: (hostRoot: THREE.Object3D) => boolean;
  readonly isAttached: () => boolean;
  readonly hasWork: () => boolean;
  readonly dispose: () => void;
}

type RenderHook = THREE.Object3D['onBeforeRender'];

export function createEscapeInPassSceneHook(): EscapeInPassSceneHookHandle {
  const workers: EscapeInPassWorker[] = [];
  let host: THREE.Object3D | null = null;
  let hookedScene: THREE.Object3D | null = null;
  let previousHook: RenderHook | null = null;
  let ownHook: RenderHook | null = null;
  let running = false;
  let disposed = false;

  const hostIsShown = (): boolean => {
    for (let p: THREE.Object3D | null = host; p; p = p.parent) {
      if (!p.visible) return false;
    }
    return true;
  };

  const detach = (): void => {
    if (hookedScene && ownHook && previousHook && hookedScene.onBeforeRender === ownHook) {
      hookedScene.onBeforeRender = previousHook;
    }
    hookedScene = null;
    previousHook = null;
    ownHook = null;
  };

  const hasWork = (): boolean => !disposed && workers.some((w) => !w.isDone());

  const runWorkers = (
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
  ): void => {
    if (disposed || running || workers.length === 0 || !hostIsShown()) return;
    running = true;
    try {
      for (let i = 0; i < workers.length; i++) {
        const worker = workers[i]!;
        if (worker.isDone()) continue;
        const driver = worker.driver;
        if (!driver.layers.test(camera.layers)) continue;
        driver.onBeforeRender(
          renderer,
          scene,
          camera,
          driver.geometry,
          driver.material as THREE.Material,
          null as unknown as THREE.Group,
        );
      }
    } finally {
      running = false;
    }
    if (!hasWork()) {
      detach();
    }
  };

  const attach = (hostRoot: THREE.Object3D): boolean => {
    if (disposed) return false;
    host = hostRoot;
    if (!hasWork()) return false;
    if (hookedScene) return true;
    let top: THREE.Object3D = hostRoot;
    while (top.parent) top = top.parent;
    if (!(top instanceof THREE.Scene)) return false;
    const scene = top;
    const previous = scene.onBeforeRender;
    const own: RenderHook = (renderer, sc, camera, geometry, material, group) => {
      previous.call(scene, renderer, sc, camera, geometry, material, group);
      runWorkers(renderer, sc, camera);
    };
    hookedScene = scene;
    previousHook = previous;
    ownHook = own;
    scene.onBeforeRender = own;
    return true;
  };

  const dispose = (): void => {
    if (disposed) return;
    disposed = true;
    detach();
    workers.length = 0;
    host = null;
  };

  return {
    addWorker: (worker) => {
      if (!disposed && !workers.includes(worker)) workers.push(worker);
    },
    attach,
    isAttached: () => hookedScene !== null,
    hasWork,
    dispose,
  };
}
