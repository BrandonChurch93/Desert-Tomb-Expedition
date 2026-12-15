import * as THREE from 'three';

/**
 * Ruling 529d Part A — Incremental `compileAsync` shader warmup for rooms behind a closed door.
 *
 * When the walker is in the Hall of Pillars (`areaId === '4'`) with the far door still shut
 * (`pillarsFarDoorOpenProgress <= 0`), Key Room (`6`), Gallery (`7`), and Burial Chamber (`8`)
 * are culled behind the door via `node.layers.mask = 0` (`src/scene/roomCulling.ts`). Without
 * pre-warming, opening the far door at `f0296` unhides those rooms on a single frame and
 * triggers ~50 synchronous WebGL program links in one stall.
 *
 * This helper queues one representative visible mesh per unique material/variant under those
 * behind-the-door areas and calls `renderer.compileAsync(mesh, camera, scene)` in small
 * per-frame slices (default 2 meshes/frame), temporarily matching only that mesh's layer mask
 * to `camera.layers.mask` for the synchronous compile call and restoring it immediately in
 * `finally` — never modifying any object's `.visible` or any light.
 */

export const PILLARS_FAR_DOOR_WARMUP_AREAS: readonly string[] = ['5', '6', '7', '8'];
export const DEFAULT_WARMUP_BATCH_SIZE = 3;

const NON_FAR_DOOR_AREAS = new Set(['1', '2', '3', '4', '4a']);

export interface RoomWarmupStepResult {
  compiledThisFrame: number;
  remaining: number;
  done: boolean;
}

/**
 * Computes a cheap signature of effectively visible lights in `scene` so the warmup queue
 * only warms against the active light count and resets if the light count changes.
 */
export function visibleLightSignature(scene: THREE.Scene): string {
  let point = 0;
  let dir = 0;
  let spot = 0;
  let hemi = 0;
  let amb = 0;
  let shadow = 0;
  scene.traverseVisible((obj) => {
    const l = obj as THREE.Light;
    if (!l.isLight) return;
    if ((l as THREE.PointLight).isPointLight) point += 1;
    else if ((l as THREE.DirectionalLight).isDirectionalLight) dir += 1;
    else if ((l as THREE.SpotLight).isSpotLight) spot += 1;
    else if ((l as THREE.HemisphereLight).isHemisphereLight) hemi += 1;
    else if ((l as THREE.AmbientLight).isAmbientLight) amb += 1;
    if (l.castShadow) shadow += 1;
  });
  return `p${point}d${dir}s${spot}h${hemi}a${amb}sh${shadow}`;
}

/**
 * Collects one representative visible mesh per unique `(material.uuid, isInstanced, isSkinned, receiveShadow)`
 * whose own or inherited `userData.areaId` is in `areaIds`. Skips hidden subtrees and collider helpers.
 */
export function collectWarmupMeshesForAreas(
  worldRoot: THREE.Object3D,
  areaIds: readonly string[],
): THREE.Object3D[] {
  const targetSet = new Set(areaIds);
  const seenKeys = new Set<string>();
  const out: THREE.Object3D[] = [];

  const visit = (obj: THREE.Object3D, inheritedAreaId: string | undefined): void => {
    if (!obj.visible) return;
    if (obj.userData?.colliderHelper === true) return;

    const ownArea = typeof obj.userData?.areaId === 'string' ? obj.userData.areaId : undefined;
    const effectiveArea = ownArea ?? inheritedAreaId;

    const matchesTargetArea =
      (effectiveArea !== undefined && targetSet.has(effectiveArea)) ||
      (obj.layers.mask === 0 && (effectiveArea === undefined || !NON_FAR_DOOR_AREAS.has(effectiveArea)));

    if (matchesTargetArea) {
      const meshLike = obj as THREE.Mesh & { isInstancedMesh?: boolean; isSkinnedMesh?: boolean };
      if (meshLike.isMesh || (obj as THREE.Points).isPoints || (obj as THREE.Sprite).isSprite) {
        const mats = Array.isArray(meshLike.material) ? meshLike.material : [meshLike.material];
        let hasNewKey = false;
        for (const m of mats) {
          if (!m) continue;
          const key = `${m.uuid}:${meshLike.isInstancedMesh ? 1 : 0}:${meshLike.isSkinnedMesh ? 1 : 0}:${obj.receiveShadow ? 1 : 0}`;
          if (!seenKeys.has(key)) {
            seenKeys.add(key);
            hasNewKey = true;
          }
        }
        if (hasNewKey) {
          out.push(obj);
        }
      }
    }

    for (const child of obj.children) {
      visit(child, effectiveArea);
    }
  };

  visit(worldRoot, undefined);
  return out;
}

export class RoomWarmupQueue {
  private readonly areaIds: readonly string[];
  private readonly batchSize: number;
  private queue: THREE.Object3D[] = [];
  private cursor = 0;
  private warmedLightSig: string | null = null;

  constructor(
    areaIds: readonly string[] = PILLARS_FAR_DOOR_WARMUP_AREAS,
    batchSize: number = DEFAULT_WARMUP_BATCH_SIZE,
  ) {
    this.areaIds = areaIds;
    this.batchSize = Math.max(1, batchSize);
  }

  /** Resets queue state (e.g. on scene rebuild or disposal). */
  reset(): void {
    this.queue = [];
    this.cursor = 0;
    this.warmedLightSig = null;
  }

  /**
   * Advances warmup by at most `batchSize` unique-material meshes using `renderer.compileAsync`.
   * Temporarily matches each mesh's `layers.mask` to `camera.layers.mask` for the synchronous
   * `compileAsync` dispatch (so room-culled meshes with `layers.mask === 0` are actually compiled)
   * and restores the exact prior mask in `finally`. Never toggles `.visible` on any object or light.
   */
  step(
    renderer: Pick<THREE.WebGLRenderer, 'compile' | 'compileAsync'>,
    scene: THREE.Scene,
    camera: THREE.Camera,
    worldRoot: THREE.Object3D,
  ): RoomWarmupStepResult {
    const sig = visibleLightSignature(scene);
    if (this.warmedLightSig !== sig) {
      this.queue = collectWarmupMeshesForAreas(worldRoot, this.areaIds);
      this.cursor = 0;
      this.warmedLightSig = sig;
    }

    if (this.cursor >= this.queue.length) {
      return { compiledThisFrame: 0, remaining: 0, done: true };
    }

    let compiledThisFrame = 0;
    const end = Math.min(this.queue.length, this.cursor + this.batchSize);
    for (; this.cursor < end; this.cursor++) {
      const obj = this.queue[this.cursor];
      if (!obj.visible) continue;
      const prevMask = obj.layers.mask;
      try {
        if (prevMask === 0) {
          obj.layers.mask = camera.layers.mask;
        }
        if (typeof renderer.compileAsync === 'function') {
          void renderer.compileAsync(obj, camera, scene).catch(() => {});
        } else if (typeof renderer.compile === 'function') {
          renderer.compile(obj, camera, scene);
        }
        compiledThisFrame += 1;
      } catch {
        // Ignore transient compile errors; Three.js compiles on first draw.
      } finally {
        obj.layers.mask = prevMask;
      }
    }

    const remaining = Math.max(0, this.queue.length - this.cursor);
    return {
      compiledThisFrame,
      remaining,
      done: remaining === 0,
    };
  }
}
