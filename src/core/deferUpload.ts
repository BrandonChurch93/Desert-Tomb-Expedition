import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';

/**
 * Yields one animation frame in browser runtime so deferred asset decoding,
 * WebGL texture uploads, and shader compilations are spread across frames
 * instead of stalling a single frame. Immediate no-op in Node/Vitest.
 */
export function yieldAnimationFrame(): Promise<void> {
  if (typeof window === 'undefined' || typeof requestAnimationFrame !== 'function') {
    return Promise.resolve();
  }
  return new Promise<void>((resolve) => {
    requestAnimationFrame(() => resolve());
  });
}

const TEXTURE_MATERIAL_KEYS = [
  'map',
  'normalMap',
  'roughnessMap',
  'metalnessMap',
  'aoMap',
  'emissiveMap',
  'lightMap',
  'alphaMap',
  'bumpMap',
  'displacementMap',
  'envMap',
] as const;

const uploadedTextures = new WeakSet<THREE.Texture>();
const compiledMaterials = new WeakSet<THREE.Material>();

/**
 * Global frame-budgeted coordinator for live mode:
 * - High-priority queue: GLB parses and room builders (max 1 item per animation frame so door
 *   readiness stays fast while two heavy parses never stack on the same frame).
 * - Low-priority queue: WebGL texture uploads (max 1 texture per frame) and shader pre-compiles
 *   (max 1 unique material mesh per frame), running only on frames where no high-priority task ran.
 */
type QueueTask = () => void | Promise<void>;
const highQueue: QueueTask[] = [];
const lowQueue: QueueTask[] = [];
let schedulerRunning = false;

function pumpLiveScheduler(): void {
  if (schedulerRunning) return;
  if (highQueue.length === 0 && lowQueue.length === 0) return;
  schedulerRunning = true;
  void (async () => {
    try {
      while (highQueue.length > 0 || lowQueue.length > 0) {
        if (highQueue.length > 0) {
          const task = highQueue.shift()!;
          try {
            await task();
          } catch {
            // Task errors are handled by each caller's promise wrapper.
          }
        } else if (lowQueue.length > 0) {
          const task = lowQueue.shift()!;
          try {
            await task();
          } catch {
            // Ignore upload/compile failures; Three.js handles them on first draw.
          }
        }
        if (highQueue.length > 0 || lowQueue.length > 0) {
          await yieldAnimationFrame();
        }
      }
    } finally {
      schedulerRunning = false;
      if (highQueue.length > 0 || lowQueue.length > 0) {
        pumpLiveScheduler();
      }
    }
  })();
}

/**
 * Runs a synchronous room-build step inside the serialized high-priority queue (live browser mode).
 * Immediate execution in Node/Vitest.
 */
export function runSerializedLiveBuild(_label: string, fn: () => void): Promise<void> {
  if (typeof window === 'undefined' || typeof requestAnimationFrame !== 'function') {
    fn();
    return Promise.resolve();
  }
  return new Promise<void>((resolve, reject) => {
    highQueue.push(() => {
      try {
        fn();
        resolve();
      } catch (err) {
        reject(err);
      }
    });
    pumpLiveScheduler();
  });
}

let parseSerializerInstalled = false;

/**
 * Installs a live-mode serializer on `GLTFLoader.prototype.parse` so parallel network downloads
 * never trigger multiple simultaneous main-thread GLB parses on the same animation frame.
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
    highQueue.push(
      () =>
        new Promise<void>((done) => {
          let settled = false;
          const finish = (): void => {
            if (settled) return;
            settled = true;
            done();
          };
          try {
            origParse.call(
              this,
              data,
              path,
              (gltf: GLTF) => {
                try {
                  onLoad(gltf);
                } finally {
                  finish();
                }
              },
              (err: ErrorEvent) => {
                try {
                  onError?.(err);
                } finally {
                  finish();
                }
              },
            );
            // Release the parse slot after one animation frame if GLTFLoader is still awaiting
            // async image fetches, while keeping heavy synchronous GLB parses strictly 1 per frame.
            if (!settled) {
              void yieldAnimationFrame().then(finish);
            }
          } catch (err) {
            try {
              onError?.(err as ErrorEvent);
            } finally {
              finish();
            }
          }
        }),
    );
    pumpLiveScheduler();
  };
}

function collectTextures(root: THREE.Object3D): THREE.Texture[] {
  const seen = new Set<THREE.Texture>();
  const list: THREE.Texture[] = [];
  const push = (val: unknown): void => {
    if (val instanceof THREE.Texture && !seen.has(val) && !uploadedTextures.has(val)) {
      seen.add(val);
      list.push(val);
    }
  };
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    const matField = mesh.material;
    if (!matField) return;
    const mats = Array.isArray(matField) ? matField : [matField];
    for (const mat of mats) {
      if (!mat || typeof mat !== 'object') continue;
      const rec = mat as unknown as Record<string, unknown>;
      for (const key of TEXTURE_MATERIAL_KEYS) {
        push(rec[key]);
      }
      const uniforms = rec.uniforms as Record<string, { value?: unknown }> | undefined;
      if (uniforms && typeof uniforms === 'object') {
        for (const u of Object.values(uniforms)) {
          if (u && typeof u === 'object') push(u.value);
        }
      }
    }
  });
  return list;
}

/**
 * Enqueues all unique textures under `root` into the global serialized low-priority upload queue
 * (max 1 texture per animation frame, never sharing a frame with a GLB parse or room build).
 */
export async function spreadTextureUploads(
  renderer: THREE.WebGLRenderer,
  root: THREE.Object3D,
  texturesPerFrame = 1,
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
        lowQueue.push(() => {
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
        pumpLiveScheduler();
      }),
    );
  }
  await Promise.all(promises);
}

function collectUncompiledMeshes(root: THREE.Object3D): THREE.Mesh[] {
  const seen = new Set<THREE.Material>();
  const meshes: THREE.Mesh[] = [];
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    let hasNew = false;
    for (const mat of mats) {
      if (mat && !seen.has(mat) && !compiledMaterials.has(mat)) {
        seen.add(mat);
        hasNew = true;
      }
    }
    if (hasNew) meshes.push(mesh);
  });
  return meshes;
}

/**
 * Enqueues texture uploads (1 texture per frame) and shader pre-compilations (1 unique material
 * mesh per frame via `renderer.compile(mesh, camera, scene)`) into the global serialized
 * low-priority queue so neither uploads nor shader compiles ever stack onto a single frame.
 */
export async function spreadGroupWarmup(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  root: THREE.Object3D,
  isDisposed?: () => boolean,
): Promise<void> {
  if (typeof window === 'undefined') return;
  const uploadP = spreadTextureUploads(renderer, root, 1, isDisposed);
  const meshes = collectUncompiledMeshes(root);
  const compilePromises: Promise<void>[] = [];
  for (const mesh of meshes) {
    compilePromises.push(
      new Promise<void>((resolve) => {
        lowQueue.push(() => {
          if (isDisposed?.()) {
            resolve();
            return;
          }
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          let needs = false;
          for (const m of mats) {
            if (m && !compiledMaterials.has(m)) {
              compiledMaterials.add(m);
              needs = true;
            }
          }
          if (!needs) {
            resolve();
            return;
          }
          try {
            renderer.compile(mesh, camera, scene);
          } catch {
            // Ignore compile errors for transient meshes; Three.js compiles on first draw.
          }
          resolve();
        });
        pumpLiveScheduler();
      }),
    );
  }
  await Promise.all([uploadP, ...compilePromises]);
}
