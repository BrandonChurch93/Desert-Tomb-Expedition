import * as THREE from 'three';
import type { CullBounds, CullRoomId, RoomVisibility } from './roomCulling';

/**
 * Per-room counted PointLight target for the deep interior (Bridge, Key Room, Gallery, Burial)
 * so Three.js never invalidates and recompiles shader programs when Gallery lights ignite while
 * leaving earlier rooms (Camp, Front Door, Ramp, Hall of Pillars, Treasury) completely untouched
 * at their baseline light counts:
 * - Camp, Front Door, Ramp, Hall of Pillars, Treasury: untouched (`null` -> passthrough)
 * - Bridge, Key Room, Gallery (unlit and lit), Burial, Escape: `14`
 *   (covers max simultaneous frustum+room-culled lit PointLights across every deep-interior room,
 *   including all 8 lit Gallery wall torches + 4 foreground bounce fills + carried torch, while
 *   staying below baseline 19 in Bridge/Key Room/unlit Gallery and 31 in lit Gallery/Burial).
 */
export const CONSTANT_POINT_LIGHT_TARGET = 14;

/**
 * Ruling 538ug (Job 494ws B). In live play the engine asks for the cap on every draw (Ruling 538uo,
 * src/core/engine.ts), so the count of point lights handed to the shading programs is held at the target:
 * padded up to it when fewer real lights are in view, cut down to it when more are (the lights of least
 * effect at the camera are left out).
 *
 * The margin: a light kept in a camera's last capped draw counts this many times its score when the list
 * is next cut for that camera, so that lights of near-equal effect never trade places from one frame to
 * the next. It is used only when the caller asks for it (`keepMargin`, the fifth argument of `apply`;
 * the engine hands in `this.mode === 'live'`, Ruling 538uv) and only in a capped draw: with the argument
 * false, or with the cap off, the pool does exactly what it did before (no memory of the frame before),
 * so the fixed film and gate views cannot move. The wall torches flicker between 0.79 and 1.21 of their
 * strength, so two equal torches at equal distance (left and right of the aisle) differ by up to
 * 1.21 / 0.79 = 1.53; the margin must stand above that.
 */
export const KEPT_LIGHT_SCORE_MARGIN = 1.6;

/**
 * Distant interior area IDs (Gallery '7', Burial '8', Escape '9' — all behind Key Room
 * Door 4, > 20 m beyond Hall of Pillars) whose PointLights contribute zero illumination
 * to pre-Bridge rooms (Camp, Front Door, Ramp, Pillars, Treasury). Masking them via
 * `layers.mask = 0` during pre-Bridge draws prevents asynchronous room mounts from
 * changing `NUM_POINT_LIGHTS` and invalidating Hall of Pillars / Bridge / Key Room shaders.
 */
export const PRE_BRIDGE_MASKED_LIGHT_AREAS: ReadonlySet<string> = new Set(['7', '8', '9']);

const DEEP_INTERIOR_ROOMS = new Set<CullRoomId>([
  'bridge',
  'keyroom',
  'gallery',
  'burial',
]);

const DEEP_INTERIOR_AREA_IDS = new Set<string>(['5', '6', '7', '8', '9']);
const DEEP_INTERIOR_NAME_PREFIXES = [
  'area_5_',
  'area_6_',
  'area_7_',
  'area_8_',
  'area_9_',
  'bridge_',
  'keyroom_',
  'gallery_',
  'burial_',
  'escape_',
  'bay1_',
];

/**
 * Choose the counted PointLight target for the current room visibility.
 *
 * In live play (`liveMode === true`, Ruling 538xb / Job 494za, reusing Gallery Hall's
 * 494xw trial f658e503), every draw from the first Dig Camp frame through the Treasury
 * and the escape uses the single fixed count `CONSTANT_POINT_LIGHT_TARGET` (14),
 * eliminating shader program invalidations across room transitions.
 *
 * In non-live modes (`liveMode === false`: stills and diagnostic views), earlier rooms
 * (Camp, Front Door, Ramp, Hall of Pillars, Treasury) pass through untouched (`null`)
 * and deep interior / escape rooms use `CONSTANT_POINT_LIGHT_TARGET` (14).
 */
export function pointLightTargetForVisibility(
  vis: RoomVisibility | null,
  escapeActive = false,
  liveMode = false,
): number | null {
  if (liveMode || escapeActive) {
    return CONSTANT_POINT_LIGHT_TARGET;
  }
  if (!vis || vis.zone === 'outdoor' || vis.zone === 'fallback' || vis.standingIn.length === 0) {
    return null;
  }
  for (let i = 0; i < vis.standingIn.length; i++) {
    if (DEEP_INTERIOR_ROOMS.has(vis.standingIn[i]!)) {
      return CONSTANT_POINT_LIGHT_TARGET;
    }
  }
  return null;
}

/** True when a deferred warmup object belongs to the deep-interior rooms that render at K = 14. */
export function isDeepInteriorWarmupObject(obj: THREE.Object3D): boolean {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    const areaId = cur.userData?.areaId;
    if (typeof areaId === 'string' && DEEP_INTERIOR_AREA_IDS.has(areaId)) {
      return true;
    }
    const name = cur.name;
    if (name) {
      for (let i = 0; i < DEEP_INTERIOR_NAME_PREFIXES.length; i++) {
        if (name.startsWith(DEEP_INTERIOR_NAME_PREFIXES[i]!)) return true;
      }
    }
    cur = cur.parent;
  }
  return false;
}

/** Conservative radius pad (metres) on each PointLight's cutoff sphere so edge pixels never pop. */
const LIGHT_RADIUS_PAD_M = 0.5;

/** Conservative AABB pad (metres) around drawn room bounds for meshes that overhang doorway/wall trims. */
const ROOM_BOUNDS_PAD_M = 1.5;

export interface PointLightCullStats {
  readonly activeReal: number;
  readonly activePads: number;
  readonly totalCounted: number;
}

function isFiniteMatrix(e: ArrayLike<number>): boolean {
  for (let i = 0; i < 16; i++) {
    if (!Number.isFinite(e[i])) return false;
  }
  return true;
}

function sphereIntersectsBox(sphere: THREE.Sphere, box: CullBounds, pad: number): boolean {
  const cx = sphere.center.x;
  const cy = sphere.center.y;
  const cz = sphere.center.z;
  const minX = box.min[0] - pad;
  const maxX = box.max[0] + pad;
  const minY = box.min[1] - pad;
  const maxY = box.max[1] + pad;
  const minZ = box.min[2] - pad;
  const maxZ = box.max[2] + pad;

  const dx = cx < minX ? minX - cx : cx > maxX ? cx - maxX : 0;
  const dy = cy < minY ? minY - cy : cy > maxY ? cy - maxY : 0;
  const dz = cz < minZ ? minZ - cz : cz > maxZ ? cz - maxZ : 0;
  return dx * dx + dy * dy + dz * dz <= sphere.radius * sphere.radius;
}

function sphereIntersectsAnyBox(
  sphere: THREE.Sphere,
  boxes: readonly CullBounds[],
  pad: number,
): boolean {
  for (let i = 0; i < boxes.length; i++) {
    if (sphereIntersectsBox(sphere, boxes[i]!, pad)) return true;
  }
  return false;
}

/**
 * Holds Three.js's counted PointLight number constant at `targetCount` per render pass without
 * ever mutating any light's `.visible` flag (uses `layers.mask` only, restoring all original
 * masks when the outer render finishes).
 *
 * A real PointLight is excluded from the current camera's layers only when its contribution to
 * every pixel of the camera is mathematically zero:
 * 1. `intensity <= 0` or black color (`r === 0 && g === 0 && b === 0`), OR
 * 2. non-shadow light with finite `distance > 0` whose cutoff sphere (`distance + 0.5 m`) lies
 *    completely outside the camera's 6-plane frustum, OR
 * 3. when drawn-room bounds are supplied, whose cutoff sphere does not intersect any drawn room's
 *    padded AABB (`+1.5 m`).
 *
 * Zero-intensity pad PointLights (`visible = true` always; gated solely by `layers.mask`) fill
 * `max(0, targetCount - activeReal)` slots so `NUM_POINT_LIGHTS` stays constant at `targetCount`
 * (never dropping a real active light if `activeReal > targetCount`, unless the caller asks for the cap;
 * for the margin used in a capped draw of live play see `KEPT_LIGHT_SCORE_MARGIN`).
 */
export class ConstantPointLightPool {
  readonly targetCount: number;
  readonly group: THREE.Group;
  private readonly scene: THREE.Scene;
  private readonly pads: THREE.PointLight[] = [];
  private readonly padSet = new Set<THREE.Object3D>();
  private readonly savedMasks = new Map<THREE.PointLight, number>();
  private readonly invMat = new THREE.Matrix4();
  private readonly projScreenMat = new THREE.Matrix4();
  private readonly frustum = new THREE.Frustum();
  private readonly sphere = new THREE.Sphere();
  private readonly camPos = new THREE.Vector3();
  private readonly lightPos = new THREE.Vector3();
  private readonly candidates: Array<{ light: THREE.PointLight; origMask: number; shadow: boolean; score: number; order: number }> = [];
  /** Per camera: the real lights kept in its last capped draw with `keepMargin`. Never written or read without it. */
  private readonly keptByCamera = new WeakMap<THREE.Camera, Set<THREE.PointLight>>();
  lastStats: PointLightCullStats = { activeReal: 0, activePads: 0, totalCounted: 0 };

  constructor(scene: THREE.Scene, targetCount = CONSTANT_POINT_LIGHT_TARGET) {
    this.scene = scene;
    this.targetCount = Math.max(0, Math.floor(targetCount));
    this.group = new THREE.Group();
    this.group.name = 'engine_point_light_pads';
    for (let i = 0; i < this.targetCount; i++) {
      const pad = new THREE.PointLight(0x000000, 0, 1, 2);
      pad.name = `engine_point_light_pad_${i + 1}`;
      pad.castShadow = false;
      pad.visible = true;
      pad.layers.mask = 0;
      pad.userData = { standin: false, part: 'engine_point_light_pad' };
      this.pads.push(pad);
      this.padSet.add(pad);
      this.group.add(pad);
    }
    this.scene.add(this.group);
  }

  apply(
    camera: THREE.Camera,
    drawnRoomBounds?: readonly CullBounds[] | null,
    targetOverride?: number,
    capToTarget = false,
    keepMargin = false,
  ): PointLightCullStats {
    camera.updateMatrixWorld();
    this.invMat.copy(camera.matrixWorld).invert();
    this.projScreenMat.multiplyMatrices(camera.projectionMatrix, this.invMat);
    const frustumValid = isFiniteMatrix(this.projScreenMat.elements);
    if (frustumValid) {
      this.frustum.setFromProjectionMatrix(this.projScreenMat);
    }

    const camMask = camera.layers.mask;
    const keptBefore = keepMargin && capToTarget ? this.keptByCamera.get(camera) : undefined;
    const useRoomBounds = Boolean(drawnRoomBounds && drawnRoomBounds.length > 0);
    const desiredTarget = targetOverride === undefined
      ? this.targetCount
      : Math.max(0, Math.min(this.pads.length, Math.floor(targetOverride)));
    this.camPos.setFromMatrixPosition(camera.matrixWorld);
    this.candidates.length = 0;

    this.scene.traverseVisible((obj) => {
      if ((obj as THREE.PointLight).isPointLight !== true) return;
      if (this.padSet.has(obj)) return;
      const light = obj as THREE.PointLight;

      let origMask = this.savedMasks.get(light);
      if (origMask === undefined) {
        origMask = light.layers.mask;
        this.savedMasks.set(light, origMask);
      }
      if ((origMask & camMask) === 0) {
        light.layers.mask = origMask;
        return;
      }

      const c = light.color;
      if (light.intensity <= 0 || (c.r === 0 && c.g === 0 && c.b === 0)) {
        light.layers.mask = 0;
        return;
      }

      if (!light.castShadow && light.distance > 0) {
        this.sphere.center.setFromMatrixPosition(light.matrixWorld);
        this.sphere.radius = light.distance + LIGHT_RADIUS_PAD_M;
        if (frustumValid && !this.frustum.intersectsSphere(this.sphere)) {
          light.layers.mask = 0;
          return;
        }
        if (useRoomBounds && !sphereIntersectsAnyBox(this.sphere, drawnRoomBounds!, ROOM_BOUNDS_PAD_M)) {
          light.layers.mask = 0;
          return;
        }
      }

      if (capToTarget) {
        this.lightPos.setFromMatrixPosition(light.matrixWorld);
        const distSq = this.lightPos.distanceToSquared(this.camPos);
        this.candidates.push({
          light,
          origMask,
          shadow: light.castShadow,
          score:
            (light.intensity / (1 + distSq)) *
            (keptBefore !== undefined && keptBefore.has(light) ? KEPT_LIGHT_SCORE_MARGIN : 1),
          order: this.candidates.length,
        });
      } else {
        light.layers.mask = origMask;
        this.candidates.push({ light, origMask, shadow: light.castShadow, score: 0, order: this.candidates.length });
      }
    });

    let activeReal = this.candidates.length;
    if (capToTarget) {
      if (this.candidates.length > desiredTarget) {
        this.candidates.sort(
          (a, b) =>
            (b.shadow ? 1 : 0) - (a.shadow ? 1 : 0) ||
            b.score - a.score ||
            a.order - b.order,
        );
      }
      for (let i = 0; i < this.candidates.length; i++) {
        const entry = this.candidates[i]!;
        entry.light.layers.mask = i < desiredTarget ? entry.origMask : 0;
      }
      activeReal = Math.min(this.candidates.length, desiredTarget);
      if (keepMargin) {
        let kept = this.keptByCamera.get(camera);
        if (!kept) {
          kept = new Set<THREE.PointLight>();
          this.keptByCamera.set(camera, kept);
        }
        kept.clear();
        for (let i = 0; i < activeReal; i++) kept.add(this.candidates[i]!.light);
      }
    }

    const activePads = Math.max(0, desiredTarget - activeReal);
    for (let i = 0; i < this.pads.length; i++) {
      this.pads[i]!.layers.mask = i < activePads ? camMask : 0;
    }

    this.lastStats = {
      activeReal,
      activePads,
      totalCounted: activeReal + activePads,
    };
    return this.lastStats;
  }

  /**
   * Hides PointLights belonging to distant interior areas (e.g. Gallery '7', Burial '8',
   * Escape '9') while the camera is in pre-Bridge rooms (`pointLightTarget === null`) so
   * asynchronously mounting those rooms never changes `NUM_POINT_LIGHTS` or invalidates
   * Hall of Pillars / Bridge / Key Room shaders. All masks are restored by `restore()`.
   */
  maskAreaLights(areaIds: ReadonlySet<string>): void {
    for (const pad of this.pads) {
      pad.layers.mask = 0;
    }
    this.scene.traverseVisible((obj) => {
      if ((obj as THREE.PointLight).isPointLight !== true) return;
      if (this.padSet.has(obj)) return;
      const light = obj as THREE.PointLight;
      let cur: THREE.Object3D | null = light;
      let inMaskedArea = false;
      while (cur) {
        const aid = cur.userData?.areaId;
        if (typeof aid === 'string' && areaIds.has(aid)) {
          inMaskedArea = true;
          break;
        }
        cur = cur.parent;
      }
      if (!inMaskedArea) return;
      if (!this.savedMasks.has(light)) {
        this.savedMasks.set(light, light.layers.mask);
      }
      light.layers.mask = 0;
    });
  }

  restore(): void {
    for (const [light, origMask] of this.savedMasks.entries()) {
      light.layers.mask = origMask;
    }
    this.savedMasks.clear();
    for (let i = 0; i < this.pads.length; i++) {
      this.pads[i]!.layers.mask = 0;
    }
  }

  dispose(): void {
    this.restore();
    this.group.removeFromParent();
  }
}
