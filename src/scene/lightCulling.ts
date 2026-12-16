import * as THREE from 'three';
import type { CullBounds } from './roomCulling';

/**
 * Fixed counted PointLight target held across every blockout render (main view and nested
 * CubeCamera room captures) so Three.js never invalidates and recompiles shader programs
 * when room lights turn on or deferred areas mount along the walk.
 *
 * Chosen to sit at/above the maximum simultaneous frustum-intersecting lit PointLights along
 * the full expedition route while staying well below the 31+ unculled tomb-wide count.
 */
export const CONSTANT_POINT_LIGHT_TARGET = 28;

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
 * (never dropping a real active light if `activeReal > targetCount`).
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

  apply(camera: THREE.Camera, drawnRoomBounds?: readonly CullBounds[] | null): PointLightCullStats {
    camera.updateMatrixWorld();
    this.invMat.copy(camera.matrixWorld).invert();
    this.projScreenMat.multiplyMatrices(camera.projectionMatrix, this.invMat);
    const frustumValid = isFiniteMatrix(this.projScreenMat.elements);
    if (frustumValid) {
      this.frustum.setFromProjectionMatrix(this.projScreenMat);
    }

    const camMask = camera.layers.mask;
    const useRoomBounds = Boolean(drawnRoomBounds && drawnRoomBounds.length > 0);
    let activeReal = 0;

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

      light.layers.mask = origMask;
      activeReal += 1;
    });

    const activePads = Math.max(0, this.targetCount - activeReal);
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
