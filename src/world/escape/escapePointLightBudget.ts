/**
 * Escape-active PointLight count governor (Ruling 538ax).
 *
 * When `escapeActive` flips true at `escape_burial_start`, room-bounds PointLight
 * culling is bypassed so all rooms down the 115 m tomb axis are drawn together.
 * Facing `+Z` from Burial places 25+ lit PointLights simultaneously inside the
 * camera frustum, pushing `ConstantPointLightPool` (`targetCount = 14`) above its
 * target (`25 -> 24 -> 23 -> ... -> 14`) and forcing Three.js to recompile ~80-105
 * shader programs every few frames.
 *
 * This controller runs only while `escapeActive` is true, never mutates `.visible`
 * on any light (Ruling 529f(3)), and caps active non-pad PointLights in the scene
 * to `CONSTANT_POINT_LIGHT_TARGET` (14) by temporarily setting `intensity = 0` on
 * the farthest excess lights (40-160 m away in distant rooms) while preserving
 * their saved intensities for clean restoration on the next tick or when escape
 * becomes inactive.
 */

import * as THREE from 'three';
import { CONSTANT_POINT_LIGHT_TARGET } from '../../scene/lightCulling';

export const ESCAPE_MAX_ACTIVE_POINT_LIGHTS = CONSTANT_POINT_LIGHT_TARGET;

function findAncestorScene(obj: THREE.Object3D): THREE.Scene | null {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if ((cur as THREE.Scene).isScene) return cur as THREE.Scene;
    cur = cur.parent;
  }
  return null;
}

function isPointLightPad(light: THREE.PointLight): boolean {
  return (
    light.name.startsWith('engine_point_light_pad_') ||
    light.userData?.part === 'engine_point_light_pad'
  );
}

export interface EscapePointLightBudgetStats {
  readonly activeBefore: number;
  readonly suppressed: number;
  readonly activeAfter: number;
}

export class EscapePointLightBudgetController {
  private readonly maxActive: number;
  private readonly suppressed = new Map<THREE.PointLight, number>();
  private readonly tmpPos = new THREE.Vector3();

  constructor(maxActive: number = ESCAPE_MAX_ACTIVE_POINT_LIGHTS) {
    this.maxActive = Math.max(1, Math.floor(maxActive));
  }

  /** Restores any PointLight intensities suppressed on the prior frame. */
  restore(): void {
    for (const [light, saved] of this.suppressed.entries()) {
      if (light.intensity === 0) {
        light.intensity = saved;
      }
    }
    this.suppressed.clear();
  }

  /**
   * Enforces at most `maxActive` non-pad active PointLights in the ancestor scene
   * while `active === true`. Always restores prior suppressions first so unit
   * updates see true intensities and deactivating escape leaves the scene untouched.
   */
  apply(
    rootObj: THREE.Object3D,
    active: boolean,
    eyePos: readonly [number, number, number] | null,
  ): EscapePointLightBudgetStats {
    this.restore();
    if (!active) {
      return { activeBefore: 0, suppressed: 0, activeAfter: 0 };
    }

    const scene = findAncestorScene(rootObj);
    if (!scene) {
      return { activeBefore: 0, suppressed: 0, activeAfter: 0 };
    }

    const candidates: Array<{ light: THREE.PointLight; score: number }> = [];
    const hasEye =
      eyePos !== null &&
      Number.isFinite(eyePos[0]) &&
      Number.isFinite(eyePos[1]) &&
      Number.isFinite(eyePos[2]);
    const ex = hasEye ? eyePos[0] : 0;
    const ey = hasEye ? eyePos[1] : 0;
    const ez = hasEye ? eyePos[2] : 0;

    scene.traverseVisible((obj) => {
      if ((obj as THREE.PointLight).isPointLight !== true) return;
      const light = obj as THREE.PointLight;
      if (isPointLightPad(light)) return;
      const c = light.color;
      if (light.intensity <= 0 || (c.r === 0 && c.g === 0 && c.b === 0)) return;

      let score: number;
      if (light.castShadow) {
        score = -1e9;
      } else if (hasEye) {
        light.getWorldPosition(this.tmpPos);
        const dist = Math.hypot(this.tmpPos.x - ex, this.tmpPos.y - ey, this.tmpPos.z - ez);
        const reach = light.distance > 0 ? light.distance : 30;
        // Negative margin means the eye is inside the light's sphere of influence.
        score = dist - reach;
      } else {
        score = -light.intensity;
      }
      candidates.push({ light, score });
    });

    const activeBefore = candidates.length;
    if (activeBefore <= this.maxActive) {
      return { activeBefore, suppressed: 0, activeAfter: activeBefore };
    }

    candidates.sort((a, b) => a.score - b.score);
    let suppressedCount = 0;
    for (let i = this.maxActive; i < candidates.length; i++) {
      const light = candidates[i]!.light;
      this.suppressed.set(light, light.intensity);
      light.intensity = 0;
      suppressedCount += 1;
    }

    return {
      activeBefore,
      suppressed: suppressedCount,
      activeAfter: activeBefore - suppressedCount,
    };
  }

  dispose(): void {
    this.restore();
  }
}

/**
 * Collects one representative mesh per unique material under `root` (regardless of
 * current `.visible` flags) so hidden escape-only meshes can be shader-compiled
 * ahead of `escape_burial_start` without flashing `root.visible = true`.
 */
export function collectUniqueMaterialMeshes(root: THREE.Object3D): THREE.Mesh[] {
  const seen = new Set<THREE.Material>();
  const meshes: THREE.Mesh[] = [];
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
    if (hasNew) meshes.push(mesh);
  });
  return meshes;
}

export interface EscapeInPassWarmupOptions {
  /** Warmup only runs when camera world Z is in [minZ, maxZ]. Default: [-109.5, -96.0] (quiet Gallery/Burial walk). */
  readonly minZ?: number;
  readonly maxZ?: number;
  /** Unique-material meshes compiled per render frame. Default: 1. */
  readonly batchSize?: number;
}

export interface EscapeInPassWarmupHandle {
  readonly driver: THREE.Mesh;
  readonly getRemaining: () => number;
  readonly dispose: () => void;
}

/**
 * Creates a zero-area, non-writing warmup driver mesh whose `onBeforeRender` pre-compiles
 * `batchSize` (default 1) unique-material Escape meshes per main-pass render frame while
 * the linear offscreen render target and `ConstantPointLightPool` (14 point lights) are
 * already bound, strictly inside the quiet Gallery-to-Burial window `z in [-109.5, -96.0]`
 * (after Gallery far-bay f0413..f0417 and before Burial lid-slide f0458..f0465).
 * Automatically hides and detaches itself once all Escape materials are compiled.
 */
export function createEscapeInPassWarmupDriver(
  escapeRoot: THREE.Object3D,
  options: EscapeInPassWarmupOptions = {},
): EscapeInPassWarmupHandle {
  const minZ = options.minZ ?? -109.5;
  const maxZ = options.maxZ ?? -96.0;
  const batchSize = Math.max(1, Math.floor(options.batchSize ?? 1));
  const queue = collectUniqueMaterialMeshes(escapeRoot);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
  const material = new THREE.MeshBasicMaterial({
    colorWrite: false,
    depthWrite: false,
    depthTest: false,
    transparent: true,
    opacity: 0,
  });
  material.name = 'escape_shader_warmup_driver_mat';

  const driver = new THREE.Mesh(geometry, material);
  driver.name = 'escape_shader_warmup_driver';
  driver.frustumCulled = false;
  driver.castShadow = false;
  driver.receiveShadow = false;
  driver.renderOrder = 1_000_000;
  driver.visible = queue.length > 0;

  const tmpCamPos = new THREE.Vector3();
  let lastRenderFrame = -1;
  let disposed = false;

  driver.onBeforeRender = (renderer, scene, camera) => {
    if (disposed || queue.length === 0) {
      driver.visible = false;
      return;
    }
    // Only warm up during the main linear offscreen render-target pass, never CubeCamera passes.
    if (!renderer.getRenderTarget()) return;
    if (
      (camera as unknown as { isCubeCamera?: boolean }).isCubeCamera ||
      (camera.parent as unknown as { isCubeCamera?: boolean } | null)?.isCubeCamera
    ) {
      return;
    }
    const frame = renderer.info?.render?.frame ?? -1;
    if (frame >= 0 && frame === lastRenderFrame) return;

    camera.getWorldPosition(tmpCamPos);
    if (tmpCamPos.z > maxZ || tmpCamPos.z < minZ) return;

    lastRenderFrame = frame;
    const count = Math.min(batchSize, queue.length);
    for (let i = 0; i < count; i++) {
      const targetMesh = queue.shift()!;
      try {
        renderer.compile(targetMesh, camera, scene);
      } catch {
        // Fallback to first-draw compile if a transient mesh cannot compile yet.
      }
    }

    if (queue.length === 0) {
      driver.visible = false;
      driver.removeFromParent();
    }
  };

  const dispose = (): void => {
    if (disposed) return;
    disposed = true;
    queue.length = 0;
    driver.visible = false;
    driver.removeFromParent();
    geometry.dispose();
    material.dispose();
  };

  return {
    driver,
    getRemaining: () => queue.length,
    dispose,
  };
}

