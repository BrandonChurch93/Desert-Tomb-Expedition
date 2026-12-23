// Time-sliced shader warm-up for hands/tool meshes while the start-up loading overlay is up.
//
// During live start-up, crate tools become visible together once the camp crate loads, which would
// otherwise link all 5 distinct procedural hands_* shader programs in a single frame. This module
// reveals pending meshes at most `maxProgramsPerFrame` distinct shader-program buckets per
// animation frame while `#loading` is still present, skips stand-in meshes already replaced by
// hero GLBs, and guarantees every mesh is visible and rendered before the loading overlay clears.
//
// Strictly a no-op in Node/Vitest, capture/probe modes, and after `#loading` is removed.

import * as THREE from 'three';
import { cancelScheduledFrame, scheduleNextFrame } from '../core/frameYield';

/** Maximum distinct hands shader-program buckets revealed per animation frame during loading. */
export const DEFAULT_MAX_HANDS_PROGRAMS_PER_FRAME = 2;

export interface WarmupSliceEnvironment {
  isOverlayPresent: () => boolean;
  isLiveMode: () => boolean;
  scheduleFrame: (cb: () => void) => number;
  cancelFrame: (id: number) => void;
}

function createBrowserEnvironment(): WarmupSliceEnvironment {
  return {
    isOverlayPresent: () =>
      typeof document !== 'undefined' && document.getElementById('loading') !== null,
    isLiveMode: () => {
      if (
        typeof window === 'undefined' ||
        typeof location === 'undefined' ||
        typeof requestAnimationFrame !== 'function'
      ) {
        return false;
      }
      const mode = new URLSearchParams(location.search).get('mode');
      return mode !== 'capture' && mode !== 'probe';
    },
    scheduleFrame: (cb) => scheduleNextFrame(() => cb()),
    cancelFrame: (id) => cancelScheduledFrame(id),
  };
}

/**
 * Returns a deterministic key matching Three.js shader-program differentiation for standard/physical
 * hands materials (material type, customProgramCacheKey, and map/attribute feature flags).
 */
export function getMaterialProgramBucketKey(material: THREE.Material): string {
  const mat = material as THREE.MeshStandardMaterial & {
    customProgramCacheKey?: () => string;
  };
  const customKey =
    typeof mat.customProgramCacheKey === 'function' ? mat.customProgramCacheKey() : '';
  const flags = [
    mat.map ? '1' : '0',
    mat.normalMap ? '1' : '0',
    mat.roughnessMap ? '1' : '0',
    mat.metalnessMap ? '1' : '0',
    mat.emissiveMap ? '1' : '0',
    mat.aoMap ? '1' : '0',
    mat.alphaMap ? '1' : '0',
    mat.vertexColors ? '1' : '0',
    mat.transparent ? '1' : '0',
    mat.flatShading ? '1' : '0',
  ].join('');
  return `${material.type}|${customKey}|${flags}`;
}

interface PendingMeshEntry {
  readonly root: THREE.Object3D;
  readonly mesh: THREE.Mesh;
  readonly bucketKey: string;
}

interface Waiter {
  readonly resolve: () => void;
  readonly maxFrames: number;
  framesWaited: number;
}

interface InFlightSlice {
  readonly hooks: Array<{
    readonly mesh: THREE.Mesh;
    readonly prev: THREE.Object3D['onBeforeRender'];
  }>;
  rendered: boolean;
  framesWaited: number;
}

export class HandsShaderWarmupSlicer {
  private readonly env: WarmupSliceEnvironment;
  private readonly maxProgramsPerFrame: number;
  private readonly renderFenceMaxFrames: number;
  private pending: PendingMeshEntry[] = [];
  private rafId: number | null = null;
  private waiters: Waiter[] = [];
  private postRevealFramesRemaining = 0;
  private skipNextReveal = false;
  private delayFramesRemaining: number;
  private inFlightSlice: InFlightSlice | null = null;

  constructor(
    env: WarmupSliceEnvironment = createBrowserEnvironment(),
    maxProgramsPerFrame: number = DEFAULT_MAX_HANDS_PROGRAMS_PER_FRAME,
    initialDelayFrames = 2,
    renderFenceMaxFrames = 12,
  ) {
    this.env = env;
    this.maxProgramsPerFrame = Math.max(1, Math.floor(maxProgramsPerFrame));
    this.delayFramesRemaining = Math.max(0, Math.floor(initialDelayFrames));
    this.renderFenceMaxFrames = Math.max(0, Math.floor(renderFenceMaxFrames));
  }

  /** True only in a browser live session while the `#loading` overlay is still in the DOM. */
  isActive(): boolean {
    return this.env.isLiveMode() && this.env.isOverlayPresent();
  }

  get pendingCount(): number {
    return this.pending.length;
  }

  /**
   * Registers static procedural meshes under `root` for time-sliced reveal while `#loading` is up.
   * No-op outside live loading (Node/Vitest, capture/probe, or post-loading).
   */
  registerMeshes(
    root: THREE.Object3D,
    meshes: readonly THREE.Mesh[],
    options?: { priority?: boolean },
  ): void {
    if (!this.isActive()) return;
    const added: PendingMeshEntry[] = [];
    for (const mesh of meshes) {
      if (!mesh || !mesh.isMesh || !mesh.visible) continue;
      if (mesh.userData?.__heroRetryHidden === true) continue;
      const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
      if (!mat) continue;
      mesh.visible = false;
      added.push({
        root,
        mesh,
        bucketKey: getMaterialProgramBucketKey(mat),
      });
    }
    if (added.length > 0) {
      if (options?.priority) {
        this.pending = [...added, ...this.pending];
      } else {
        this.pending.push(...added);
      }
      this.ensureScheduled();
    }
  }

  /**
   * Marks that a new hands shader program was just mounted (e.g. a hero tool GLB) so
   * `waitUntilComplete()` allows at least one animation frame for it to compile while `#loading` is up.
   */
  noteMountedProgram(): void {
    if (!this.isActive()) return;
    // Skip revealing another procedural bucket on the same frame as a newly mounted hero tool.
    this.skipNextReveal = true;
    if (this.postRevealFramesRemaining < 1) {
      this.postRevealFramesRemaining = 1;
    }
    this.ensureScheduled();
  }

  /**
   * Waits until all visible-root hands shader slices have been revealed and given a frame to
   * render while `#loading` is still up. Flushes any remaining hidden-root meshes before resolving
   * so nothing can ever stay invisible or leak past player control.
   */
  waitUntilComplete(maxWaitFrames = 30): Promise<void> {
    this.pruneDetached();
    if (!this.isActive() || (this.pending.length === 0 && this.postRevealFramesRemaining === 0)) {
      this.flushAll();
      return Promise.resolve();
    }
    return new Promise<void>((resolve) => {
      this.waiters.push({
        resolve,
        maxFrames: Math.max(1, maxWaitFrames),
        framesWaited: 0,
      });
      this.ensureScheduled();
    });
  }

  /** Immediately restores `.visible = true` on all remaining attached meshes and resolves waiters. */
  flushAll(): void {
    this.clearInFlightSlice();
    this.pruneDetached();
    for (const entry of this.pending) {
      if (entry.mesh.userData?.__heroRetryHidden === true) continue;
      entry.mesh.visible = true;
    }
    this.pending = [];
    this.postRevealFramesRemaining = 0;
    if (this.rafId !== null) {
      this.env.cancelFrame(this.rafId);
      this.rafId = null;
    }
    this.resolveAllWaiters();
  }

  /** Advances one animation frame (also callable directly in unit tests). */
  stepFrame(): void {
    this.rafId = null;
    this.pruneDetached();

    if (!this.env.isOverlayPresent()) {
      this.flushAll();
      return;
    }

    if (this.delayFramesRemaining > 0) {
      this.delayFramesRemaining -= 1;
      this.ensureScheduled();
      return;
    }

    // Do not reveal the next procedural bucket until the previous revealed slice has actually
    // been rendered by WebGL (or detached/timed out), preventing slices from coalescing on the
    // frame an upstream visibility gate opens.
    if (this.inFlightSlice !== null) {
      const slice = this.inFlightSlice;
      const anyAttached = slice.hooks.some((h) => h.mesh.parent !== null);
      if (slice.rendered || !anyAttached || slice.framesWaited >= this.renderFenceMaxFrames) {
        this.clearInFlightSlice();
      } else {
        slice.framesWaited += 1;
        this.tickWaiters();
        if (this.inFlightSlice !== null || this.pending.length > 0 || this.postRevealFramesRemaining > 0 || this.waiters.length > 0) {
          this.ensureScheduled();
        }
        return;
      }
    }

    if (this.skipNextReveal) {
      this.skipNextReveal = false;
      if (this.postRevealFramesRemaining > 0) {
        this.postRevealFramesRemaining -= 1;
      }
      if (this.pending.length > 0 || this.postRevealFramesRemaining > 0 || this.waiters.length > 0) {
        this.ensureScheduled();
      }
      return;
    }

    // Reveal up to `maxProgramsPerFrame` distinct shader-program buckets whose tool root is visible.
    const chosenBuckets = new Set<string>();
    for (const entry of this.pending) {
      if (!entry.root.visible) continue;
      if (chosenBuckets.has(entry.bucketKey)) continue;
      if (chosenBuckets.size >= this.maxProgramsPerFrame) break;
      chosenBuckets.add(entry.bucketKey);
    }

    if (chosenBuckets.size > 0) {
      const revealed: THREE.Mesh[] = [];
      const remaining: PendingMeshEntry[] = [];
      for (const entry of this.pending) {
        if (entry.mesh.userData?.__heroRetryHidden === true) continue;
        if (entry.root.visible && chosenBuckets.has(entry.bucketKey)) {
          entry.mesh.visible = true;
          revealed.push(entry.mesh);
        } else {
          remaining.push(entry);
        }
      }
      this.pending = remaining;
      if (this.renderFenceMaxFrames > 0 && revealed.length > 0) {
        this.armRenderFence(revealed);
      }
      // Give the live render loop one frame to actually compile/draw the newly revealed bucket.
      this.postRevealFramesRemaining = Math.max(this.postRevealFramesRemaining, 1);
    } else if (this.postRevealFramesRemaining > 0) {
      this.postRevealFramesRemaining -= 1;
    }

    const hasVisiblePending = this.pending.some((e) => e.root.visible);
    if (!hasVisiblePending && this.inFlightSlice === null && this.postRevealFramesRemaining === 0 && this.waiters.length > 0) {
      // All visible-root buckets are revealed and rendered; flush any never-shown roots safely.
      this.flushAll();
      return;
    }

    if (this.tickWaiters()) {
      return;
    }

    if (this.pending.length > 0 || this.inFlightSlice !== null || this.postRevealFramesRemaining > 0 || this.waiters.length > 0) {
      this.ensureScheduled();
    }
  }

  private armRenderFence(meshes: readonly THREE.Mesh[]): void {
    this.clearInFlightSlice();
    const slice: InFlightSlice = { hooks: [], rendered: false, framesWaited: 0 };
    for (const mesh of meshes) {
      const prev = mesh.onBeforeRender;
      slice.hooks.push({ mesh, prev });
      mesh.onBeforeRender = function (
        this: THREE.Object3D,
        renderer,
        scene,
        camera,
        geometry,
        material,
        group,
      ) {
        slice.rendered = true;
        prev.call(this, renderer, scene, camera, geometry, material, group);
      };
    }
    this.inFlightSlice = slice;
  }

  private clearInFlightSlice(): void {
    if (this.inFlightSlice === null) return;
    for (const { mesh, prev } of this.inFlightSlice.hooks) {
      mesh.onBeforeRender = prev;
    }
    this.inFlightSlice = null;
  }

  private tickWaiters(): boolean {
    if (this.waiters.length === 0) return false;
    let expired = false;
    for (const w of this.waiters) {
      w.framesWaited += 1;
      if (w.framesWaited >= w.maxFrames) expired = true;
    }
    if (expired) {
      this.flushAll();
      return true;
    }
    return false;
  }

  private pruneDetached(): void {
    if (this.pending.length === 0) return;
    this.pending = this.pending.filter(
      (entry) => entry.mesh.parent !== null && entry.mesh.userData?.__heroRetryHidden !== true,
    );
  }

  private ensureScheduled(): void {
    if (this.rafId !== null) return;
    this.rafId = this.env.scheduleFrame(() => this.stepFrame());
  }

  private resolveAllWaiters(): void {
    if (this.waiters.length === 0) return;
    const toResolve = this.waiters;
    this.waiters = [];
    for (const w of toResolve) w.resolve();
  }
}

export const handsShaderWarmupSlicer = new HandsShaderWarmupSlicer();
