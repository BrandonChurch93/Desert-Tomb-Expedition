// Gallery north-doorway scissor for the Burial Chamber (area 8): what lies wholly north of Gallery's north end wall
// (z <= -105.0) is clipped to the projected screen rectangle of the Burial doorway (z = -104.5..-105.0, 2.2 m x 2.6 m)
// whenever the camera stands strictly inside the Gallery and the Gallery's solid north shell liner stands intact.
//
// Fails open: whenever any safety precondition is uncertain (non-perspective camera, XR, cube/3D/array target,
// camera near/outside Gallery bounds, doorway corner behind near plane, missing/non-solid shell liner, custom
// ShaderMaterial, or non-standard depthTest/depthFunc), the object is drawn whole without clipping.

import * as THREE from 'three';
import { CULL_ROOM_BOUNDS } from './roomCulling';

/** Gallery north end wall: gallery face at z = -104.5, solid shell liner north plate at z = -104.7 (shellLiner.ts). */
export const NORTH_WALL_FRONT_Z = CULL_ROOM_BOUNDS.gallery.min[2]; // -104.5
export const NORTH_WALL_BACK_Z = -104.7;

/** The Burial doorway opening (2.2 m wide, 2.6 m tall from floor -3.5 to -0.9), widened by 2 cm on every side. */
export const NORTH_DOORWAY = {
  minX: -1.1 - 0.02,
  maxX: 1.1 + 0.02,
  minY: CULL_ROOM_BOUNDS.gallery.min[1] - 0.02,
  maxY: CULL_ROOM_BOUNDS.gallery.min[1] + 2.6 + 0.02,
} as const;

/** Extra 2D device-pixel pad around the projected doorway rectangle so sub-pixel film jitter never clips an edge. */
export const NORTH_DOORWAY_CLIP_PAD_PX = 2;

/** Minimum distance inside Gallery bounds (and beyond the camera near-plane corner reach). */
export const NORTH_HALL_INSIDE_MARGIN_M = 0.12;
const NEAR_REACH_SPARE_M = 0.02;

/** Every corner of a clipped mesh's world AABB must lie at least this far north of the solid liner plate (-104.7). */
export const BEYOND_NORTH_WALL_MARGIN_M = 0.005;

/** Re-scan the scene for newly mounted deferred Burial meshes every N pictures. */
const SCAN_EVERY_PICTURES = 5;

export interface NorthPixelRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface NorthNdcRect {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

/** Conservative NDC pad around the projected north doorway rectangle so edge pixels never pop. */
export const NORTH_DOORWAY_NDC_PAD = 0.02;

const _corner = new THREE.Vector4();
const _viewProj = new THREE.Matrix4();
const _camPos = new THREE.Vector3();
const _box = new THREE.Box3();
const _tmpBox = new THREE.Box3();

/** Project all 8 corners of the north doorway into padded NDC bounds, or null if any corner is near/behind the camera. */
export function northDoorwayNdcRect(
  camera: THREE.Camera,
  padNdc = NORTH_DOORWAY_NDC_PAD,
): NorthNdcRect | null {
  const near = (camera as THREE.PerspectiveCamera).near ?? 0;
  _viewProj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;
  for (const z of [NORTH_WALL_FRONT_Z, CULL_ROOM_BOUNDS.burial.max[2]]) {
    for (const x of [NORTH_DOORWAY.minX, NORTH_DOORWAY.maxX]) {
      for (const y of [NORTH_DOORWAY.minY, NORTH_DOORWAY.maxY]) {
        _corner.set(x, y, z, 1).applyMatrix4(_viewProj);
        if (!(_corner.w > near + 1e-4) || !Number.isFinite(_corner.w)) return null;
        const nx = _corner.x / _corner.w;
        const ny = _corner.y / _corner.w;
        x0 = Math.min(x0, nx);
        x1 = Math.max(x1, nx);
        y0 = Math.min(y0, ny);
        y1 = Math.max(y1, ny);
      }
    }
  }
  if (![x0, x1, y0, y1].every(Number.isFinite)) return null;
  return { minX: x0 - padNdc, maxX: x1 + padNdc, minY: y0 - padNdc, maxY: y1 + padNdc };
}

/** True when a world AABB's projected 2D NDC bounds overlap `rect` (fails open if any corner is near/behind camera). */
export function boxOverlapsNorthNdcRect(
  box: THREE.Box3,
  viewProj: THREE.Matrix4,
  near: number,
  rect: NorthNdcRect,
): boolean {
  let bx0 = Infinity;
  let bx1 = -Infinity;
  let by0 = Infinity;
  let by1 = -Infinity;
  const xs = [box.min.x, box.max.x];
  const ys = [box.min.y, box.max.y];
  const zs = [box.min.z, box.max.z];
  for (let ix = 0; ix < 2; ix++) {
    for (let iy = 0; iy < 2; iy++) {
      for (let iz = 0; iz < 2; iz++) {
        _corner.set(xs[ix], ys[iy], zs[iz], 1).applyMatrix4(viewProj);
        if (!(_corner.w > near + 1e-4) || !Number.isFinite(_corner.w)) return true;
        const nx = _corner.x / _corner.w;
        const ny = _corner.y / _corner.w;
        bx0 = Math.min(bx0, nx);
        bx1 = Math.max(bx1, nx);
        by0 = Math.min(by0, ny);
        by1 = Math.max(by1, ny);
      }
    }
  }
  if (![bx0, bx1, by0, by1].every(Number.isFinite)) return true;
  return !(bx1 < rect.minX || bx0 > rect.maxX || by1 < rect.minY || by0 > rect.maxY);
}

/** Project all 8 corners of the north doorway into device-pixel rect (origin lower-left), padded by `padPx`. */
export function northDoorwayClipRect(
  camera: THREE.Camera,
  viewport: NorthPixelRect,
  padPx = NORTH_DOORWAY_CLIP_PAD_PX,
): NorthPixelRect | null {
  const near = (camera as THREE.PerspectiveCamera).near ?? 0;
  _viewProj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;
  for (const z of [NORTH_WALL_FRONT_Z, CULL_ROOM_BOUNDS.burial.max[2]]) {
    for (const x of [NORTH_DOORWAY.minX, NORTH_DOORWAY.maxX]) {
      for (const y of [NORTH_DOORWAY.minY, NORTH_DOORWAY.maxY]) {
        _corner.set(x, y, z, 1).applyMatrix4(_viewProj);
        if (!(_corner.w > near + 1e-4) || !Number.isFinite(_corner.w)) return null;
        const nx = _corner.x / _corner.w;
        const ny = _corner.y / _corner.w;
        x0 = Math.min(x0, nx);
        x1 = Math.max(x1, nx);
        y0 = Math.min(y0, ny);
        y1 = Math.max(y1, ny);
      }
    }
  }
  if (![x0, x1, y0, y1].every(Number.isFinite)) return null;
  const left = Math.floor(viewport.x + (x0 * 0.5 + 0.5) * viewport.width) - padPx;
  const right = Math.ceil(viewport.x + (x1 * 0.5 + 0.5) * viewport.width) + padPx;
  const bottom = Math.floor(viewport.y + (y0 * 0.5 + 0.5) * viewport.height) - padPx;
  const top = Math.ceil(viewport.y + (y1 * 0.5 + 0.5) * viewport.height) + padPx;
  return { x: left, y: bottom, width: right - left, height: top - bottom };
}

export function intersectNorthPixelRects(a: NorthPixelRect, b: NorthPixelRect): NorthPixelRect {
  const x = Math.max(a.x, b.x);
  const y = Math.max(a.y, b.y);
  const right = Math.min(a.x + a.width, b.x + b.width);
  const top = Math.min(a.y + a.height, b.y + b.height);
  return { x, y, width: Math.max(0, right - x), height: Math.max(0, top - y) };
}

function pixelRectCovers(outer: NorthPixelRect, inner: NorthPixelRect): boolean {
  return (
    outer.x <= inner.x &&
    outer.y <= inner.y &&
    outer.x + outer.width >= inner.x + inner.width &&
    outer.y + outer.height >= inner.y + inner.height
  );
}

/** True when a mesh's maximum world Z lies strictly north of the Gallery north end wall's back face. */
export function whollyBeyondNorthWall(maxZ: number): boolean {
  return Number.isFinite(maxZ) && maxZ <= NORTH_WALL_BACK_Z - BEYOND_NORTH_WALL_MARGIN_M;
}

function nearPlaneCornerReach(camera: THREE.PerspectiveCamera): number {
  const p = camera.projectionMatrix.elements;
  const p0 = p[0] ?? 0;
  const p5 = p[5] ?? 0;
  if (!(p0 > 0) || !(p5 > 0) || !(camera.near > 0)) return Infinity;
  const halfW = camera.near / p0;
  const halfH = camera.near / p5;
  return Math.hypot(camera.near, halfW, halfH);
}

/** True when the camera stands strictly inside the Gallery with its near-plane corners clear of the walls. */
export function cameraStrictlyInsideGalleryForNorth(camera: THREE.Camera): boolean {
  const persp = camera as THREE.PerspectiveCamera;
  if (!persp.isPerspectiveCamera) return false;
  const reach = nearPlaneCornerReach(persp);
  if (!Number.isFinite(reach)) return false;
  const margin = Math.max(NORTH_HALL_INSIDE_MARGIN_M, reach + NEAR_REACH_SPARE_M);
  _camPos.setFromMatrixPosition(camera.matrixWorld);
  const g = CULL_ROOM_BOUNDS.gallery;
  return (
    _camPos.x >= g.min[0] + margin &&
    _camPos.x <= g.max[0] - margin &&
    _camPos.y >= g.min[1] + margin &&
    _camPos.y <= g.max[1] - margin &&
    _camPos.z >= g.min[2] + margin &&
    _camPos.z <= g.max[2] - margin
  );
}

function maxWorldZOf(mesh: THREE.Mesh): number {
  const geom = mesh.geometry;
  if (!geom) return Infinity;
  if (!geom.boundingBox) geom.computeBoundingBox();
  if (!geom.boundingBox || geom.boundingBox.isEmpty()) return Infinity;
  const inst = mesh as THREE.InstancedMesh;
  if (inst.isInstancedMesh) {
    if (!inst.boundingBox) inst.computeBoundingBox();
    if (!inst.boundingBox || inst.boundingBox.isEmpty()) return Infinity;
    _box.copy(inst.boundingBox).applyMatrix4(mesh.matrixWorld);
    return _box.max.z;
  }
  _tmpBox.copy(geom.boundingBox).applyMatrix4(mesh.matrixWorld);
  return _tmpBox.max.z;
}

function isUnderBurialArea(obj: THREE.Object3D): boolean {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (cur.userData?.areaId === '8') return true;
    cur = cur.parent;
  }
  return false;
}

interface HookedEntry {
  mesh: THREE.Mesh;
  previousBefore: THREE.Object3D['onBeforeRender'];
  previousAfter: THREE.Object3D['onAfterRender'];
  before: THREE.Object3D['onBeforeRender'];
  after: THREE.Object3D['onAfterRender'];
  clipped: boolean;
  dead: boolean;
}

export interface GalleryNorthDoorwayScissor {
  /** Call right before `renderer.render(scene, camera)` to attach hooks to any newly mounted Burial meshes. */
  scanIfNeeded(scene: THREE.Scene): void;
  /**
   * Call right before `renderer.render(scene, camera)` (after `scanIfNeeded`) to temporarily hide Burial Chamber
   * meshes wholly beyond the north wall whose projected AABB lies strictly outside the padded north doorway rect.
   * Restored unconditionally by `settle()`.
   */
  cullOutsideDoorway(scene: THREE.Scene, camera: THREE.Camera): void;
  /** Call in a `finally` block after `renderer.render(scene, camera)` so no scissor or visibility state can leak. */
  settle(renderer: THREE.WebGLRenderer): void;
  /** Restore all hooked meshes and release references. */
  dispose(): void;
}

/**
 * Create a north-doorway scissor controller that clips Burial Chamber (`areaId === '8'`) meshes lying wholly
 * north of Gallery's north end wall (`z <= -105.005`) to the projected screen rectangle of the Burial doorway
 * whenever the camera stands strictly inside the Gallery and the Gallery shell liner is intact.
 */
export function createGalleryNorthDoorwayScissor(): GalleryNorthDoorwayScissor {
  const hooked = new Map<THREE.Mesh, HookedEntry>();
  let linerMesh: THREE.Mesh | null = null;
  let linerStandingMatrix: THREE.Matrix4 | null = null;
  let picturesSinceScan = SCAN_EVERY_PICTURES;
  let disposed = false;

  // Per-picture cached state
  let keyCamera: THREE.Camera | null = null;
  let keyFrame = -1;
  let keyTarget: THREE.WebGLRenderTarget | null = null;
  const keyProjection = new THREE.Matrix4();
  const keyWorld = new THREE.Matrix4();
  let clipReady = false;
  const viewport = new THREE.Vector4();
  const prior = new THREE.Vector4();
  let priorOn = false;
  const clip = new THREE.Vector4();
  let active: HookedEntry | null = null;

  const isPicturesOwnView = (renderer: THREE.WebGLRenderer, camera: THREE.Camera): boolean => {
    if (renderer.xr?.enabled) return false;
    const persp = camera as THREE.PerspectiveCamera;
    if (!persp.isPerspectiveCamera) return false;
    const target = renderer.getRenderTarget() as (THREE.WebGLRenderTarget & {
      isWebGLCubeRenderTarget?: boolean;
      isWebGL3DRenderTarget?: boolean;
      isWebGLArrayRenderTarget?: boolean;
    }) | null;
    if (target && (target.isWebGLCubeRenderTarget || target.isWebGL3DRenderTarget || target.isWebGLArrayRenderTarget)) {
      return false;
    }
    return true;
  };

  const isSolidMaterial = (material: THREE.Material): boolean =>
    material.visible &&
    !material.transparent &&
    material.opacity >= 1 &&
    material.colorWrite &&
    material.depthWrite &&
    material.depthTest &&
    material.alphaTest === 0;

  /** Verify Gallery's north shell liner (`gallery_shell_liner_dark`) stands solid, visible, and unmoved. */
  const northLinerStands = (scene: THREE.Scene, camera: THREE.Camera): boolean => {
    const piece = linerMesh;
    if (!piece) return false;
    if (!piece.layers.test(camera.layers)) return false;
    const range = piece.geometry?.drawRange;
    if (!range || range.start !== 0 || range.count !== Infinity) return false;
    const materials = Array.isArray(piece.material) ? piece.material : [piece.material];
    if (materials.length === 0) return false;
    for (const m of materials) {
      if (!m || !isSolidMaterial(m)) return false;
    }
    let node: THREE.Object3D | null = piece;
    while (node && node !== scene) {
      if (!node.visible) return false;
      node = node.parent;
    }
    if (node !== scene) return false;
    if (!linerStandingMatrix) {
      linerStandingMatrix = piece.matrixWorld.clone();
    } else if (!linerStandingMatrix.equals(piece.matrixWorld)) {
      return false;
    }
    return true;
  };

  const hiddenForFrame: THREE.Mesh[] = [];
  const restoreHidden = (): void => {
    for (let i = 0; i < hiddenForFrame.length; i++) {
      hiddenForFrame[i].visible = true;
    }
    hiddenForFrame.length = 0;
  };

  const settle = (renderer: THREE.WebGLRenderer): void => {
    restoreHidden();
    if (!active) return;
    renderer.state.scissor(prior);
    renderer.state.setScissorTest(priorOn);
    active.clipped = false;
    active = null;
  };

  const worldBoxOf = (mesh: THREE.Mesh, out: THREE.Box3): boolean => {
    const geom = mesh.geometry;
    if (!geom) return false;
    if (!geom.boundingBox) geom.computeBoundingBox();
    if (!geom.boundingBox || geom.boundingBox.isEmpty()) return false;
    const inst = mesh as THREE.InstancedMesh;
    if (inst.isInstancedMesh) {
      if (!inst.boundingBox) inst.computeBoundingBox();
      if (!inst.boundingBox || inst.boundingBox.isEmpty()) return false;
      out.copy(inst.boundingBox).applyMatrix4(mesh.matrixWorld);
      return true;
    }
    out.copy(geom.boundingBox).applyMatrix4(mesh.matrixWorld);
    return true;
  };

  const _cullViewProjs: THREE.Matrix4[] = [new THREE.Matrix4(), new THREE.Matrix4()];
  const cullOutsideDoorway = (scene: THREE.Scene, camera: THREE.Camera): void => {
    restoreHidden();
    if (disposed || hooked.size === 0) return;
    const arrCam = camera as THREE.ArrayCamera;
    const eyes: THREE.Camera[] =
      arrCam.isArrayCamera && Array.isArray(arrCam.cameras) && arrCam.cameras.length > 0
        ? arrCam.cameras
        : [camera];
    const rects: NorthNdcRect[] = [];
    const nears: number[] = [];
    for (let i = 0; i < eyes.length; i++) {
      const eye = eyes[i];
      if (eye.matrixWorldAutoUpdate !== false) eye.updateMatrixWorld();
      eye.matrixWorldInverse.copy(eye.matrixWorld).invert();
      if (!cameraStrictlyInsideGalleryForNorth(eye) || !northLinerStands(scene, eye)) return;
      const rect = northDoorwayNdcRect(eye);
      if (!rect) return;
      rects.push(rect);
      nears.push((eye as THREE.PerspectiveCamera).near ?? 0);
      if (!_cullViewProjs[i]) _cullViewProjs[i] = new THREE.Matrix4();
      _cullViewProjs[i].multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse);
    }

    for (const entry of hooked.values()) {
      const mesh = entry.mesh;
      if (!mesh.visible) continue;
      if (!worldBoxOf(mesh, _box)) continue;
      if (!whollyBeyondNorthWall(_box.max.z)) continue;
      let overlapsAnyEye = false;
      for (let i = 0; i < eyes.length; i++) {
        if (boxOverlapsNorthNdcRect(_box, _cullViewProjs[i], nears[i], rects[i])) {
          overlapsAnyEye = true;
          break;
        }
      }
      if (!overlapsAnyEye) {
        mesh.visible = false;
        hiddenForFrame.push(mesh);
      }
    }
  };

  const prepare = (renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera): boolean => {
    const frame = renderer.info.render.frame;
    const target = renderer.getRenderTarget();
    if (
      camera === keyCamera &&
      frame === keyFrame &&
      target === keyTarget &&
      keyProjection.equals(camera.projectionMatrix) &&
      keyWorld.equals(camera.matrixWorld)
    ) {
      return clipReady;
    }
    settle(renderer);
    keyCamera = camera;
    keyFrame = frame;
    keyTarget = target;
    keyProjection.copy(camera.projectionMatrix);
    keyWorld.copy(camera.matrixWorld);
    clipReady = false;

    if (
      disposed ||
      !isPicturesOwnView(renderer, camera) ||
      !cameraStrictlyInsideGalleryForNorth(camera) ||
      !northLinerStands(scene, camera)
    ) {
      return false;
    }
    renderer.getCurrentViewport(viewport);
    const rect = northDoorwayClipRect(camera, {
      x: viewport.x,
      y: viewport.y,
      width: viewport.z,
      height: viewport.w,
    });
    if (!rect) return false;

    if (target) {
      prior.copy(target.scissor);
      priorOn = target.scissorTest;
    } else {
      renderer.getScissor(prior).multiplyScalar(renderer.getPixelRatio());
      if (
        Math.round(prior.x) !== Math.floor(prior.x) ||
        Math.round(prior.y) !== Math.floor(prior.y) ||
        Math.round(prior.z) !== Math.floor(prior.z) ||
        Math.round(prior.w) !== Math.floor(prior.w)
      ) {
        return false;
      }
      prior.floor();
      priorOn = renderer.getScissorTest();
    }

    const whole: NorthPixelRect = { x: viewport.x, y: viewport.y, width: viewport.z, height: viewport.w };
    const standing = priorOn
      ? intersectNorthPixelRects(whole, { x: prior.x, y: prior.y, width: prior.z, height: prior.w })
      : whole;
    if (pixelRectCovers(rect, standing)) return false;
    const cut = intersectNorthPixelRects(rect, standing);
    clip.set(cut.x, cut.y, cut.width, cut.height);
    clipReady = true;
    return true;
  };

  const hookMesh = (mesh: THREE.Mesh): void => {
    if (hooked.has(mesh)) return;
    const previousBefore = mesh.onBeforeRender;
    const previousAfter = mesh.onAfterRender;
    const entry: HookedEntry = {
      mesh,
      previousBefore,
      previousAfter,
      clipped: false,
      dead: false,
      before: function galleryNorthDoorwayClipBefore(this: THREE.Object3D, renderer, scene, camera, geometry, material, group) {
        previousBefore.call(this, renderer, scene, camera, geometry, material, group);
        entry.clipped = false;
        if (entry.dead || disposed) return;
        if (mesh.onBeforeRender !== entry.before || mesh.onAfterRender !== entry.after) return;
        if (!prepare(renderer as THREE.WebGLRenderer, scene as THREE.Scene, camera)) return;
        if (active) settle(renderer as THREE.WebGLRenderer);
        if (!material || (material as THREE.ShaderMaterial).isShaderMaterial) return;
        if (material.depthTest !== true) return;
        if (material.depthFunc !== THREE.LessEqualDepth && material.depthFunc !== THREE.LessDepth) return;
        if (!whollyBeyondNorthWall(maxWorldZOf(mesh))) return;
        (renderer as THREE.WebGLRenderer).state.scissor(clip);
        (renderer as THREE.WebGLRenderer).state.setScissorTest(true);
        entry.clipped = true;
        active = entry;
      },
      after: function galleryNorthDoorwayClipAfter(this: THREE.Object3D, renderer, scene, camera, geometry, material, group) {
        if (entry.clipped) {
          (renderer as THREE.WebGLRenderer).state.scissor(prior);
          (renderer as THREE.WebGLRenderer).state.setScissorTest(priorOn);
          entry.clipped = false;
          if (active === entry) active = null;
        }
        previousAfter.call(this, renderer, scene, camera, geometry, material, group);
      },
    };
    mesh.onBeforeRender = entry.before;
    mesh.onAfterRender = entry.after;
    hooked.set(mesh, entry);
  };

  const scanIfNeeded = (scene: THREE.Scene): void => {
    if (disposed) return;
    picturesSinceScan += 1;
    if (picturesSinceScan < SCAN_EVERY_PICTURES && linerMesh !== null && hooked.size > 0) return;
    picturesSinceScan = 0;

    scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      if (!linerMesh && (mesh.name === 'gallery_shell_liner' || (mesh.material as THREE.Material | undefined)?.name === 'gallery_shell_liner_dark')) {
        linerMesh = mesh;
        return;
      }
      if (!hooked.has(mesh) && isUnderBurialArea(mesh)) {
        hookMesh(mesh);
      }
    });
  };

  const dispose = (): void => {
    restoreHidden();
    disposed = true;
    for (const entry of hooked.values()) {
      entry.dead = true;
      if (entry.mesh.onBeforeRender === entry.before) entry.mesh.onBeforeRender = entry.previousBefore;
      if (entry.mesh.onAfterRender === entry.after) entry.mesh.onAfterRender = entry.previousAfter;
    }
    hooked.clear();
    linerMesh = null;
    linerStandingMatrix = null;
    active = null;
  };

  return { scanIfNeeded, cullOutsideDoorway, settle, dispose };
}
