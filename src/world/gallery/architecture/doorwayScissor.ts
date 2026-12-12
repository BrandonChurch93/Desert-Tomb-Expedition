// The Gallery hall's south doorway as a window: what stands beyond the south end wall is drawn only inside it.
//
// Seen from inside the hall, nothing that lies wholly beyond the south end wall (the Key Room and the rooms behind
// it) can show anywhere but through the wall's one opening, the Key Room doorway. A renderer that works out every
// pixel of every object, hidden or not, still pays for those rooms across the whole picture. So, while the picture's
// own camera stands strictly inside the hall and the hall is closed (its stone standing, and the dark liner behind
// the stone's seams, shellLiner.ts), each such object is drawn with the scissor set to the doorway's rectangle on
// screen, and the scissor is put back as it was straight after. The picture is the same; only the cost falls
// (measured in reports/gallery, quality 3, win-back 6).
//
// The liner is what makes "the same" exact: without it a pixel that fell between two sheets of stone showed a
// piece of a room beyond the wall, and clipping that room changed the pixel.
//
// It fails open: whenever anything below is not certain, the object is drawn whole, exactly as before.
import * as THREE from 'three';
import { GALLERY_BOUNDS } from '../spec';

/** The south end wall: its face on the hall's side (the door piers' front) and its back, toward the Key Room. */
export const SOUTH_WALL_FRONT_Z = -70.32;
export const SOUTH_WALL_BACK_Z = -70.02;
/** The opening through that wall (1.0 m wide, 2.005 m tall from the floor), taken a little large on every side. */
export const SOUTH_DOORWAY = {
  minX: -0.5 - 0.02,
  maxX: 0.5 + 0.02,
  minY: GALLERY_BOUNDS.floorLevel - 0.02,
  maxY: GALLERY_BOUNDS.floorLevel + 2.005 + 0.02,
} as const;
/** The rectangle is widened by this many pixels on every side. */
export const DOORWAY_CLIP_PAD_PX = 2;
/**
 * "Strictly inside the hall": at least this far from the wall's face and from the hall's other bounds, and never
 * less than the reach of the camera's near plane (its farthest corner) and a little more, so that the near plane
 * cannot cut the hall's stone open.
 */
export const HALL_INSIDE_MARGIN_M = 0.12;
const NEAR_REACH_SPARE_M = 0.02;
/** "Wholly beyond the wall": every corner of the object's box at least this far past the wall's back. */
export const BEYOND_WALL_MARGIN_M = 0.005;
/** The scene is looked through for new objects beyond the wall once in this many pictures. */
const SCAN_EVERY_PICTURES = 30;

export interface PixelRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

const corner = new THREE.Vector4();
const viewProjection = new THREE.Matrix4();

/**
 * The doorway's rectangle in the pixels of `viewport` (as given to the graphics card: origin at the lower left):
 * the box round all 8 corners of the opening as `camera` sees them, widened by `padPx`. `null` when any corner is
 * not in front of the camera's near plane; then nothing may be clipped.
 */
export function doorwayClipRect(camera: THREE.Camera, viewport: PixelRect, padPx = DOORWAY_CLIP_PAD_PX): PixelRect | null {
  const near = (camera as THREE.PerspectiveCamera).near ?? 0;
  viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;
  for (const z of [SOUTH_WALL_FRONT_Z, SOUTH_WALL_BACK_Z]) {
    for (const x of [SOUTH_DOORWAY.minX, SOUTH_DOORWAY.maxX]) {
      for (const y of [SOUTH_DOORWAY.minY, SOUTH_DOORWAY.maxY]) {
        corner.set(x, y, z, 1).applyMatrix4(viewProjection);
        // in front of the near plane, with room to spare: w is the distance along the view for a perspective camera
        if (!(corner.w > near + 1e-4) || !Number.isFinite(corner.w)) return null;
        const nx = corner.x / corner.w;
        const ny = corner.y / corner.w;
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

/** What two rectangles share; width and height 0 when they share nothing. */
export function intersectPixelRects(a: PixelRect, b: PixelRect): PixelRect {
  const x = Math.max(a.x, b.x);
  const y = Math.max(a.y, b.y);
  const right = Math.min(a.x + a.width, b.x + b.width);
  const top = Math.min(a.y + a.height, b.y + b.height);
  return { x, y, width: Math.max(0, right - x), height: Math.max(0, top - y) };
}

/** True when `inner` lies wholly within `outer`. */
export function pixelRectCovers(outer: PixelRect, inner: PixelRect): boolean {
  return (
    outer.x <= inner.x &&
    outer.y <= inner.y &&
    outer.x + outer.width >= inner.x + inner.width &&
    outer.y + outer.height >= inner.y + inner.height
  );
}

/**
 * True for a plain perspective projection (as three makes it, with or without a view offset): not a flat camera's,
 * not one with a slanted near plane as a mirror uses.
 */
export function plainPerspective(camera: THREE.Camera): boolean {
  const p = camera.projectionMatrix.elements;
  return (
    p[0] > 0 && p[5] > 0 && p[11] === -1 && p[14] !== 0 &&
    p[1] === 0 && p[2] === 0 && p[3] === 0 && p[4] === 0 && p[6] === 0 && p[7] === 0 && p[12] === 0 && p[13] === 0 && p[15] === 0 &&
    p.every(Number.isFinite)
  );
}

/** How far from the eye the farthest corner of the camera's near plane lies; Infinity when that cannot be told. */
export function nearPlaneReach(camera: THREE.Camera): number {
  const near = (camera as THREE.PerspectiveCamera).near;
  if (!plainPerspective(camera) || !(near > 0)) return Infinity;
  const p = camera.projectionMatrix.elements;
  const sideways = (1 + Math.abs(p[8])) / p[0];
  const upward = (1 + Math.abs(p[9])) / p[5];
  return near * Math.sqrt(1 + sideways * sideways + upward * upward);
}

/** The camera's eye stands inside the hall, clear of the south wall's face and of every other bound. */
export function cameraStrictlyInsideHall(camera: THREE.Camera): boolean {
  const e = camera.matrixWorld.elements;
  const x = e[12];
  const y = e[13];
  const z = e[14];
  const m = Math.max(HALL_INSIDE_MARGIN_M, nearPlaneReach(camera) + NEAR_REACH_SPARE_M);
  if (!Number.isFinite(m)) return false;
  return (
    x > GALLERY_BOUNDS.min[0] + m &&
    x < GALLERY_BOUNDS.max[0] - m &&
    y > GALLERY_BOUNDS.min[1] + m &&
    y < GALLERY_BOUNDS.max[1] - m &&
    z > GALLERY_BOUNDS.min[2] + m &&
    z < SOUTH_WALL_FRONT_Z - m
  );
}

/** The least world z of a box given in an object's own space, under the object's world matrix. */
export function leastWorldZ(box: THREE.Box3, matrixWorld: THREE.Matrix4): number {
  const e = matrixWorld.elements;
  return (
    e[14] +
    Math.min(e[2] * box.min.x, e[2] * box.max.x) +
    Math.min(e[6] * box.min.y, e[6] * box.max.y) +
    Math.min(e[10] * box.min.z, e[10] * box.max.z)
  );
}

/** True when a box whose least world z is `leastZ` lies wholly beyond the south wall's back. */
export function whollyBeyondSouthWall(leastZ: number): boolean {
  return Number.isFinite(leastZ) && leastZ > SOUTH_WALL_BACK_Z + BEYOND_WALL_MARGIN_M;
}

type RenderHook = THREE.Object3D['onBeforeRender'];

interface Hooked {
  readonly mesh: THREE.Mesh;
  readonly before: RenderHook;
  readonly after: RenderHook;
  readonly previousBefore: RenderHook;
  readonly previousAfter: RenderHook;
  clipped: boolean;
  dead: boolean;
}

export interface SouthDoorwayScissor {
  /**
   * To be called from the hall's own stone before it is drawn: looks for objects beyond the wall now and then and
   * checks the hooks. Costs nothing when the camera is not the picture's own camera inside the hall.
   */
  update(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera): void;
  /** The objects that carry the hooks now, for reports. */
  hooked(): readonly THREE.Mesh[];
  /** Takes every hook off again, leaving whatever each object had before. */
  dispose(): void;
}

/**
 * @param shell what closes the hall: its own stone (south end wall, side walls, floor, ceiling and beams) and the
 *   liner behind the stone's seams. Unless every piece of it is in the scene, drawn whole, where it first stood,
 *   and of a solid material, nothing is clipped.
 */
export function createSouthDoorwayScissor(shell: readonly THREE.Object3D[]): SouthDoorwayScissor {
  const hooks = new Map<THREE.Mesh, Hooked>();
  const ownBoxes = new WeakMap<THREE.BufferGeometry, { box: THREE.Box3; version: number; count: number }>();
  const instanceBoxes = new WeakMap<THREE.InstancedMesh, { box: THREE.Box3; version: number; count: number }>();
  const scratchBox = new THREE.Box3();
  const scratchMatrix = new THREE.Matrix4();
  const viewport = new THREE.Vector4();
  const clip = new THREE.Vector4();
  const prior = new THREE.Vector4();
  let priorOn = false;
  let clipReady = false;
  let keyCamera: THREE.Camera | null = null;
  let keyFrame = -1;
  let keyTarget: unknown = undefined;
  const keyProjection = new THREE.Matrix4();
  const keyWorld = new THREE.Matrix4();
  const shellAt = new Map<THREE.Object3D, THREE.Matrix4>();
  let active: Hooked | null = null;
  let pictures = 0;
  let disposed = false;

  /** The box of a geometry's own points, kept by this module alone (nothing is written on the geometry). */
  const geometryBox = (geometry: THREE.BufferGeometry): THREE.Box3 | null => {
    const position = geometry.getAttribute('position') as THREE.BufferAttribute | undefined;
    if (!position || (position as unknown as { isInterleavedBufferAttribute?: boolean }).isInterleavedBufferAttribute) return null;
    if (geometry.morphAttributes.position) return null;
    const known = ownBoxes.get(geometry);
    if (known && known.version === position.version && known.count === position.count) return known.box;
    const box = new THREE.Box3().setFromBufferAttribute(position);
    ownBoxes.set(geometry, { box, version: position.version, count: position.count });
    return box;
  };

  /** The least world z of all a mesh draws, or NaN when that cannot be told for certain. */
  const leastZOf = (mesh: THREE.Mesh): number => {
    if ((mesh as THREE.SkinnedMesh).isSkinnedMesh || (mesh as THREE.BatchedMesh).isBatchedMesh || mesh.frustumCulled === false) return NaN;
    const box = geometryBox(mesh.geometry);
    if (!box || box.isEmpty()) return NaN;
    const instanced = mesh as THREE.InstancedMesh;
    if (!instanced.isInstancedMesh) return leastWorldZ(box, mesh.matrixWorld);
    const known = instanceBoxes.get(instanced);
    let all = known?.box;
    if (!known || known.version !== instanced.instanceMatrix.version || known.count !== instanced.count) {
      all = new THREE.Box3();
      for (let i = 0; i < instanced.count; i++) {
        instanced.getMatrixAt(i, scratchMatrix);
        all.union(scratchBox.copy(box).applyMatrix4(scratchMatrix));
      }
      instanceBoxes.set(instanced, { box: all, version: instanced.instanceMatrix.version, count: instanced.count });
    }
    return all && !all.isEmpty() ? leastWorldZ(all, mesh.matrixWorld) : NaN;
  };

  /** The picture's own camera: not a room capture's, not a headset's eye, not a camera drawing into a cube. */
  const isPicturesOwnView = (renderer: THREE.WebGLRenderer, camera: THREE.Camera): boolean => {
    if (!(camera as THREE.PerspectiveCamera).isPerspectiveCamera || !plainPerspective(camera)) return false;
    if (camera.parent && (camera.parent instanceof THREE.CubeCamera || camera.parent.type === 'CubeCamera')) return false;
    if (renderer.xr.isPresenting) return false;
    const target = renderer.getRenderTarget() as (THREE.WebGLRenderTarget & { isWebGLCubeRenderTarget?: boolean; isWebGL3DRenderTarget?: boolean; isWebGLArrayRenderTarget?: boolean }) | null;
    if (target && (target.isWebGLCubeRenderTarget || target.isWebGL3DRenderTarget || target.isWebGLArrayRenderTarget)) return false;
    return true;
  };

  const solid = (material: THREE.Material): boolean =>
    material.visible && !material.transparent && material.opacity >= 1 && material.colorWrite && material.depthWrite && material.depthTest && material.alphaTest === 0;

  /** Every piece of the hall's shell is in this scene, drawn for this camera, and solid. */
  const shellStands = (scene: THREE.Scene, camera: THREE.Camera): boolean => {
    if (shell.length === 0) return false;
    for (const piece of shell) {
      if (!piece.layers.test(camera.layers)) return false;
      const mesh = piece as THREE.Mesh;
      if (mesh.isMesh) {
        const range = mesh.geometry.drawRange;
        if (range.start !== 0 || range.count !== Infinity) return false;
        if ((mesh as THREE.InstancedMesh).isInstancedMesh && (mesh as THREE.InstancedMesh).count < 1) return false;
        const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const material of materials) if (!material || !solid(material)) return false;
      }
      let node: THREE.Object3D | null = piece;
      while (node && node !== scene) {
        if (!node.visible) return false;
        node = node.parent;
      }
      if (node !== scene) return false;
      // and where it stood when first seen whole
      const stood = shellAt.get(piece);
      if (!stood) shellAt.set(piece, piece.matrixWorld.clone());
      else if (!stood.equals(piece.matrixWorld)) return false;
    }
    return true;
  };

  /** Puts the scissor back if a clip was left standing (a draw that threw between the two hooks). */
  const settle = (renderer: THREE.WebGLRenderer): void => {
    if (!active) return;
    renderer.state.scissor(prior);
    renderer.state.setScissorTest(priorOn);
    active.clipped = false;
    active = null;
  };

  /** Works out, once for each picture of each camera, whether objects may be clipped and to what. */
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
    if (disposed || !isPicturesOwnView(renderer, camera) || !cameraStrictlyInsideHall(camera) || !shellStands(scene, camera)) return false;
    renderer.getCurrentViewport(viewport);
    const rect = doorwayClipRect(camera, { x: viewport.x, y: viewport.y, width: viewport.z, height: viewport.w });
    if (!rect) return false;
    // The scissor as it stands for this picture: what three itself has just set for this target, from the same
    // numbers it used (the target's own, or the renderer's for the screen, in whole device pixels).
    if (target) {
      prior.copy(target.scissor);
      priorOn = target.scissorTest;
    } else {
      // three rounds the screen's scissor in one place and rounds it down in another: where the two would not
      // agree the standing scissor is not certain, and nothing is clipped
      renderer.getScissor(prior).multiplyScalar(renderer.getPixelRatio());
      if (Math.round(prior.x) !== Math.floor(prior.x) || Math.round(prior.y) !== Math.floor(prior.y) || Math.round(prior.z) !== Math.floor(prior.z) || Math.round(prior.w) !== Math.floor(prior.w)) return false;
      prior.floor();
      priorOn = renderer.getScissorTest();
    }
    const whole: PixelRect = { x: viewport.x, y: viewport.y, width: viewport.z, height: viewport.w };
    const standing = priorOn ? intersectPixelRects(whole, { x: prior.x, y: prior.y, width: prior.z, height: prior.w }) : whole;
    // nothing to gain where the doorway's rectangle already holds all that is drawn
    if (pixelRectCovers(rect, standing)) return false;
    const cut = intersectPixelRects(rect, standing);
    clip.set(cut.x, cut.y, cut.width, cut.height);
    clipReady = true;
    return true;
  };

  const hook = (mesh: THREE.Mesh): void => {
    const previousBefore = mesh.onBeforeRender;
    const previousAfter = mesh.onAfterRender;
    const entry: Hooked = {
      mesh,
      previousBefore,
      previousAfter,
      clipped: false,
      dead: false,
      before: function galleryDoorwayClipBefore(this: THREE.Object3D, renderer, scene, camera, geometry, material, group) {
        // whatever the object had first, and to the end (it may itself draw a room capture)
        previousBefore.call(this, renderer, scene, camera, geometry, material, group);
        entry.clipped = false;
        if (entry.dead || disposed) return;
        // both hooks must still be the pair put on here, or the scissor could not be put back: draw whole
        if (mesh.onBeforeRender !== entry.before || mesh.onAfterRender !== entry.after) return;
        if (!prepare(renderer as THREE.WebGLRenderer, scene as THREE.Scene, camera)) return;
        // a clip left standing by a draw that never reached its after hook is put back first
        if (active) settle(renderer as THREE.WebGLRenderer);
        // a shader written by hand may place its points anywhere: only three's own materials are clipped
        if (!material || (material as THREE.ShaderMaterial).isShaderMaterial) return;
        // a material that does not ask the depth already drawn (or asks it another way) could show through the wall
        if (!material || material.depthTest !== true) return;
        if (material.depthFunc !== THREE.LessEqualDepth && material.depthFunc !== THREE.LessDepth) return;
        if (!whollyBeyondSouthWall(leastZOf(mesh))) return;
        (renderer as THREE.WebGLRenderer).state.scissor(clip);
        (renderer as THREE.WebGLRenderer).state.setScissorTest(true);
        entry.clipped = true;
        active = entry;
      },
      after: function galleryDoorwayClipAfter(this: THREE.Object3D, renderer, scene, camera, geometry, material, group) {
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
    hooks.set(mesh, entry);
  };

  /** Takes an entry's hooks off where they are still the ones put on here. */
  const unhook = (entry: Hooked): void => {
    entry.dead = true;
    if (entry.mesh.onBeforeRender === entry.before) entry.mesh.onBeforeRender = entry.previousBefore;
    if (entry.mesh.onAfterRender === entry.after) entry.mesh.onAfterRender = entry.previousAfter;
    hooks.delete(entry.mesh);
  };

  /** Each picture: an object whose pair of hooks is no longer whole is let go (and found again by the next look). */
  const selfCheck = (): void => {
    for (const entry of hooks.values()) {
      if (entry.mesh.onBeforeRender !== entry.before || entry.mesh.onAfterRender !== entry.after) unhook(entry);
    }
  };

  const scan = (scene: THREE.Scene): void => {
    const own = new Set<THREE.Object3D>(shell);
    scene.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh || hooks.has(mesh) || own.has(mesh)) return;
      if (!whollyBeyondSouthWall(leastZOf(mesh))) return;
      hook(mesh);
    });
  };

  let lastFrame = -1;
  let lastCamera: THREE.Camera | null = null;
  return {
    update(renderer, scene, camera) {
      if (disposed) return;
      if (active) settle(renderer);
      const frame = renderer.info.render.frame;
      if (frame === lastFrame && camera === lastCamera) return;
      lastFrame = frame;
      lastCamera = camera;
      if (!isPicturesOwnView(renderer, camera) || !cameraStrictlyInsideHall(camera)) return;
      selfCheck();
      if (pictures % SCAN_EVERY_PICTURES === 0) scan(scene);
      pictures++;
    },
    hooked: () => [...hooks.keys()],
    dispose() {
      disposed = true;
      for (const entry of [...hooks.values()]) unhook(entry);
      active = null;
    },
  };
}
