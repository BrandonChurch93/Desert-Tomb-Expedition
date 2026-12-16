import * as THREE from 'three';
import { yieldAnimationFrame } from '../core/deferUpload';

export interface StageRampCorridorsSteps {
  readonly isDisposed: () => boolean;
  readonly loadRampModule: () => Promise<void>;
  readonly loadCorridorsModule: () => Promise<void>;
  readonly buildRampArea: () => Promise<void>;
  readonly getRampGroup: () => THREE.Object3D | null | undefined;
  readonly waitRampBakedReady: () => Promise<unknown>;
  readonly loadCorridorsHidden: () => Promise<THREE.Object3D | null | undefined>;
  readonly loadIronHolders: () => Promise<unknown>;
  readonly getHoldersGroup?: () => THREE.Object3D | null | undefined;
  readonly prepareObject?: (obj: THREE.Object3D) => Promise<void>;
  readonly yieldFrame?: () => Promise<void>;
  /** When false (e.g. Node/Vitest), skips per-mesh slicing and prepares the root directly. */
  readonly isBrowser?: boolean;
  /** Number of unique-material meshes warmed per animation frame (default 1). */
  readonly meshesPerFrame?: number;
}

/**
 * Collects one representative `THREE.Mesh` per distinct `THREE.Material` under `root`
 * so time-sliced `prepareObject(mesh)` compiles at most one shader program per mesh
 * and uploads its textures incrementally without calling `compileAsync(entireGroup)`
 * on dozens of programs in a single frame.
 */
export function collectUniqueMaterialMeshes(root: THREE.Object3D): THREE.Mesh[] {
  const seen = new Set<THREE.Material>();
  const out: THREE.Mesh[] = [];
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    let hasNew = false;
    for (const mat of mats) {
      if (mat && !seen.has(mat)) {
        seen.add(mat);
        hasNew = true;
      }
    }
    if (hasNew) out.push(mesh);
  });
  return out;
}

/**
 * Stages the `ramp_corridors` deferred preload across multiple animation frames so no single
 * playable frame in Dig Camp carries module import, room build, GLB parse, and 27-program
 * WebGL shader compilation at once (Ruling 538av Task 1).
 *
 * Keeps both `rampUnit.group` and `corridors.group` hidden (`visible = false`) until all
 * unique-material meshes have been warmed in frame-sliced steps, then reveals them.
 */
export async function runStagedRampCorridors(steps: StageRampCorridorsSteps): Promise<void> {
  const inBrowser =
    steps.isBrowser !== undefined
      ? steps.isBrowser
      : typeof window !== 'undefined' && typeof requestAnimationFrame === 'function';
  const yieldOne = steps.yieldFrame ?? yieldAnimationFrame;
  const perFrame = Math.max(1, steps.meshesPerFrame ?? 1);

  const nextFrame = async (): Promise<boolean> => {
    if (steps.isDisposed()) return false;
    await yieldOne();
    return !steps.isDisposed();
  };

  // Let the first playable frame after the loading overlay clears settle before pulling chunks.
  if (inBrowser) {
    if (!(await nextFrame())) return;
    if (!(await nextFrame())) return;
  }

  // Stage 1: Fetch ramp and corridors ES modules on separate frames.
  await steps.loadRampModule();
  if (steps.isDisposed()) return;
  if (inBrowser && !(await nextFrame())) return;
  await steps.loadCorridorsModule();
  if (steps.isDisposed()) return;
  if (inBrowser && !(await nextFrame())) return;

  // Stage 2: Build Entry Ramp unit (stays visible = false while deferInterior + prepareObject).
  await steps.buildRampArea();
  if (steps.isDisposed()) return;
  if (inBrowser && !(await nextFrame())) return;

  // Stage 3: Kick off corridors (kept hidden) + iron holders + ramp baked GLB/textures,
  // yielding a frame between starting each download/parse pipeline.
  const corridorsP = steps.loadCorridorsHidden();
  if (inBrowser && !(await nextFrame())) return;
  const holdersP = steps.loadIronHolders();
  if (inBrowser && !(await nextFrame())) return;

  const [, corridorsGroup] = await Promise.all([
    steps.waitRampBakedReady(),
    corridorsP,
    holdersP,
  ]);
  if (steps.isDisposed()) return;
  if (inBrowser && !(await nextFrame())) return;

  const rampGroup = steps.getRampGroup();

  // Ensure both groups remain out of the drawn scene until warmup completes.
  if (rampGroup && steps.prepareObject) rampGroup.visible = false;
  if (corridorsGroup && steps.prepareObject) corridorsGroup.visible = false;

  // Stage 4: Time-slice shader compilation and texture upload (1 unique-material mesh per frame)
  // so no single frame stalls even when KHR_parallel_shader_compile is absent.
  if (steps.prepareObject) {
    if (inBrowser) {
      const roots: THREE.Object3D[] = [];
      if (rampGroup) roots.push(rampGroup);
      if (corridorsGroup) roots.push(corridorsGroup);
      const holdersGroup = steps.getHoldersGroup?.();
      if (holdersGroup) roots.push(holdersGroup);

      const seenMats = new Set<THREE.Material>();
      const meshes: THREE.Mesh[] = [];
      for (const root of roots) {
        for (const mesh of collectUniqueMaterialMeshes(root)) {
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          let novel = false;
          for (const m of mats) {
            if (m && !seenMats.has(m)) {
              seenMats.add(m);
              novel = true;
            }
          }
          if (novel) meshes.push(mesh);
        }
      }

      for (let i = 0; i < meshes.length; i += perFrame) {
        if (steps.isDisposed()) return;
        const batch = meshes.slice(i, i + perFrame);
        for (const mesh of batch) {
          if (steps.isDisposed()) return;
          await steps.prepareObject(mesh);
        }
        if (!(await nextFrame())) return;
      }
    }

    // Final root-level prepare call (0 ms no-op in browser since every material & texture is
    // already cached in compiledMaterials/uploadedTextures; preserves compile-before-show contract)
    // and reveal each group immediately once its prepareObject resolves.
    if (rampGroup) {
      if (steps.isDisposed()) return;
      await steps.prepareObject(rampGroup);
      if (steps.isDisposed()) return;
      rampGroup.visible = true;
    }
    if (corridorsGroup) {
      if (steps.isDisposed()) return;
      await steps.prepareObject(corridorsGroup);
      if (steps.isDisposed()) return;
      corridorsGroup.visible = true;
    }
    return;
  }

  if (steps.isDisposed()) return;

  // Stage 5: Reveal groups when no prepareObject hook was supplied.
  if (rampGroup) rampGroup.visible = true;
  if (corridorsGroup) corridorsGroup.visible = true;
}
