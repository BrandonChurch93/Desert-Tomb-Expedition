import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  DOORWAY_CLIP_PAD_PX,
  SOUTH_DOORWAY,
  SOUTH_WALL_BACK_Z,
  SOUTH_WALL_FRONT_Z,
  cameraStrictlyInsideHall,
  createSouthDoorwayScissor,
  doorwayClipRect,
  intersectPixelRects,
  leastWorldZ,
  nearPlaneReach,
  pixelRectCovers,
  plainPerspective,
  whollyBeyondSouthWall,
  type PixelRect,
} from './doorwayScissor';
import { GALLERY_BOUNDS } from '../spec';
import { SHELL_LINER_DOORWAY, SHELL_LINER_SOUTH_PLATE_Z, SHELL_LINER_STRIP_Z, createShellLiner } from './shellLiner';

const W = 1280;
const H = 720;
const WHOLE: PixelRect = { x: 0, y: 0, width: W, height: H };

function cameraAt(from: readonly [number, number, number], to: readonly [number, number, number]): THREE.PerspectiveCamera {
  const camera = new THREE.PerspectiveCamera(43, W / H, 0.05, 400);
  camera.position.set(from[0], from[1], from[2]);
  camera.lookAt(to[0], to[1], to[2]);
  camera.updateMatrixWorld(true);
  camera.updateProjectionMatrix();
  return camera;
}

/** Where a world point falls in the pixels of a viewport (origin lower left). */
function pixelOf(camera: THREE.Camera, viewport: PixelRect, x: number, y: number, z: number): [number, number] {
  const p = new THREE.Vector3(x, y, z).project(camera);
  return [viewport.x + (p.x * 0.5 + 0.5) * viewport.width, viewport.y + (p.y * 0.5 + 0.5) * viewport.height];
}

function openingCorners(): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (const z of [SOUTH_WALL_FRONT_Z, SOUTH_WALL_BACK_Z]) for (const x of [-0.5, 0.5]) for (const y of [-3.5, -1.495]) out.push([x, y, z]);
  return out;
}

const NEAR_DOOR = (): THREE.PerspectiveCamera => cameraAt([0, -1.85, -78.0], [0, -1.6, -70.3]);

describe('Gallery south doorway: the rectangle on screen', () => {
  it('holds all 8 corners of the opening with at least 2 pixels to spare on every side', () => {
    const camera = NEAR_DOOR();
    const rect = doorwayClipRect(camera, WHOLE)!;
    expect(rect).not.toBeNull();
    expect(DOORWAY_CLIP_PAD_PX).toBeGreaterThanOrEqual(2);
    for (const [x, y, z] of openingCorners()) {
      const [px, py] = pixelOf(camera, WHOLE, x, y, z);
      expect(px - rect.x).toBeGreaterThanOrEqual(2);
      expect(rect.x + rect.width - px).toBeGreaterThanOrEqual(2);
      expect(py - rect.y).toBeGreaterThanOrEqual(2);
      expect(rect.y + rect.height - py).toBeGreaterThanOrEqual(2);
    }
    // and it is a doorway, not the picture: about 1.0 m by 2.0 m seen from 7.7 m
    expect(rect.width).toBeLessThan(150);
    expect(rect.height).toBeLessThan(270);
    for (const v of [rect.x, rect.y, rect.width, rect.height]) expect(Number.isInteger(v)).toBe(true);
  });

  it('takes the opening a little large: wider than 1.0 m, taller than 2.005 m', () => {
    expect(SOUTH_DOORWAY.minX).toBeLessThan(-0.5);
    expect(SOUTH_DOORWAY.maxX).toBeGreaterThan(0.5);
    expect(SOUTH_DOORWAY.minY).toBeLessThan(-3.5);
    expect(SOUTH_DOORWAY.maxY).toBeGreaterThan(-1.495);
  });

  it('is none when any corner is not in front of the near plane', () => {
    // looking north, the doorway behind the camera
    expect(doorwayClipRect(cameraAt([0, -1.85, -73.0], [0, -1.6, -92.0]), WHOLE)).toBeNull();
    // looking along the wall from close by: the near corners are beside or behind the eye
    expect(doorwayClipRect(cameraAt([-0.2, -1.85, -70.45], [4.0, -1.85, -70.45]), WHOLE)).toBeNull();
    // in the opening itself, between its front and its back
    expect(doorwayClipRect(cameraAt([0, -1.85, -70.2], [0, -1.6, -62.0]), WHOLE)).toBeNull();
  });

  it('follows a view offset (the film recorder moves the picture by parts of a pixel and by tiles)', () => {
    const plain = NEAR_DOOR();
    const moved = NEAR_DOOR();
    moved.setViewOffset(W, H, 100.25, -40.5, W, H);
    moved.updateProjectionMatrix();
    const a = doorwayClipRect(plain, WHOLE)!;
    const b = doorwayClipRect(moved, WHOLE)!;
    // the picture's window moved right by 100.25 and up by 40.5 pixels: what is seen moves left and down
    expect(Math.abs(b.x - (a.x - 100.25))).toBeLessThanOrEqual(1);
    expect(Math.abs(b.y - (a.y - 40.5))).toBeLessThanOrEqual(1);
    for (const [x, y, z] of openingCorners()) {
      const [px, py] = pixelOf(moved, WHOLE, x, y, z);
      expect(px - b.x).toBeGreaterThanOrEqual(2);
      expect(b.x + b.width - px).toBeGreaterThanOrEqual(2);
      expect(py - b.y).toBeGreaterThanOrEqual(2);
      expect(b.y + b.height - py).toBeGreaterThanOrEqual(2);
    }
    // a tile: the right half of the picture drawn into a target half as wide
    const tile = NEAR_DOOR();
    tile.setViewOffset(W, H, W / 2, 0, W / 2, H);
    tile.updateProjectionMatrix();
    const half: PixelRect = { x: 0, y: 0, width: W / 2, height: H };
    const c = doorwayClipRect(tile, half)!;
    for (const [x, y, z] of openingCorners()) {
      const [px, py] = pixelOf(tile, half, x, y, z);
      expect(px - c.x).toBeGreaterThanOrEqual(2);
      expect(c.x + c.width - px).toBeGreaterThanOrEqual(2);
      expect(py - c.y).toBeGreaterThanOrEqual(2);
      expect(c.y + c.height - py).toBeGreaterThanOrEqual(2);
    }
  });

  it('is in the pixels of the viewport it is given (pixel ratio, a viewport set off from the corner)', () => {
    const camera = NEAR_DOOR();
    const a = doorwayClipRect(camera, WHOLE, 0)!;
    const b = doorwayClipRect(camera, { x: 30, y: 50, width: W * 2, height: H * 2 }, 0)!;
    expect(Math.abs(b.x - (30 + a.x * 2))).toBeLessThanOrEqual(2);
    expect(Math.abs(b.y - (50 + a.y * 2))).toBeLessThanOrEqual(2);
    expect(Math.abs(b.width - a.width * 2)).toBeLessThanOrEqual(3);
    expect(Math.abs(b.height - a.height * 2)).toBeLessThanOrEqual(3);
  });

  it('rectangles: what two share, and whether one holds another', () => {
    expect(intersectPixelRects({ x: 0, y: 0, width: 10, height: 10 }, { x: 5, y: 6, width: 10, height: 10 })).toEqual({ x: 5, y: 6, width: 5, height: 4 });
    expect(intersectPixelRects({ x: 0, y: 0, width: 10, height: 10 }, { x: 20, y: 0, width: 5, height: 5 })).toEqual({ x: 20, y: 0, width: 0, height: 5 });
    expect(pixelRectCovers({ x: -2, y: -2, width: 1284, height: 724 }, WHOLE)).toBe(true);
    expect(pixelRectCovers({ x: 1, y: 0, width: 1279, height: 720 }, WHOLE)).toBe(false);
  });
});

describe('Gallery south doorway: where the camera and the objects stand', () => {
  it('the camera is strictly inside the hall only clear of the wall and of every bound', () => {
    expect(cameraStrictlyInsideHall(NEAR_DOOR())).toBe(true);
    expect(cameraStrictlyInsideHall(cameraAt([0, -1.85, -96.0], [0, -1.6, -72.0]))).toBe(true);
    expect(cameraStrictlyInsideHall(cameraAt([0, -1.85, -70.5], [0, -1.6, -62.0]))).toBe(true);
    // at the wall's face, in the doorway, in the Key Room
    expect(cameraStrictlyInsideHall(cameraAt([0, -1.85, -70.4], [0, -1.6, -62.0]))).toBe(false);
    expect(cameraStrictlyInsideHall(cameraAt([0, -1.85, -70.2], [0, -1.6, -62.0]))).toBe(false);
    expect(cameraStrictlyInsideHall(cameraAt([0, -1.85, -68.0], [0, -1.6, -78.0]))).toBe(false);
    // outside the side wall, under the floor, over the ceiling, beyond the north end
    expect(cameraStrictlyInsideHall(cameraAt([4.4, -1.85, -80], [0, -1.6, -70]))).toBe(false);
    expect(cameraStrictlyInsideHall(cameraAt([0, -3.6, -80], [0, -1.6, -70]))).toBe(false);
    expect(cameraStrictlyInsideHall(cameraAt([0, 3.1, -80], [0, -1.6, -70]))).toBe(false);
    expect(cameraStrictlyInsideHall(cameraAt([0, -1.85, -104.5], [0, -1.6, -70]))).toBe(false);
  });

  it('knows a plain perspective from a flat camera and from a slanted near plane, and how far the near plane reaches', () => {
    const camera = NEAR_DOOR();
    expect(plainPerspective(camera)).toBe(true);
    const tanY = Math.tan((43 * Math.PI) / 360);
    expect(nearPlaneReach(camera)).toBeCloseTo(0.05 * Math.sqrt(1 + tanY * tanY * (1 + (W / H) ** 2)), 6);
    const offset = NEAR_DOOR();
    offset.setViewOffset(W, H, W / 2, 0, W / 2, H);
    offset.updateProjectionMatrix();
    expect(plainPerspective(offset)).toBe(true);
    // the right half alone reaches as far as the whole picture's right edge
    expect(nearPlaneReach(offset)).toBeCloseTo(nearPlaneReach(camera), 6);
    const slanted = NEAR_DOOR();
    slanted.projectionMatrix.elements[2] = 0.1;
    expect(plainPerspective(slanted)).toBe(false);
    expect(nearPlaneReach(slanted)).toBe(Infinity);
    expect(cameraStrictlyInsideHall(slanted)).toBe(false);
    const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.05, 400);
    expect(plainPerspective(flat)).toBe(false);
    // a near plane far out: the camera must stand that much farther from the wall
    const far = cameraAt([0, -1.85, -70.8], [0, -1.6, -62.0]);
    expect(cameraStrictlyInsideHall(far)).toBe(true);
    far.near = 0.5;
    far.updateProjectionMatrix();
    expect(cameraStrictlyInsideHall(far)).toBe(false);
  });

  it('an object is wholly beyond the wall only when every corner of its box is past the wall\'s back', () => {
    const box = new THREE.Box3(new THREE.Vector3(-1, -1, -1), new THREE.Vector3(1, 1, 1));
    const at = (z: number, turnY = 0): number => leastWorldZ(box, new THREE.Matrix4().makeRotationY(turnY).setPosition(0, 0, z));
    expect(at(-60)).toBeCloseTo(-61, 6);
    expect(at(-60, Math.PI / 4)).toBeCloseTo(-60 - Math.SQRT2, 6);
    expect(whollyBeyondSouthWall(at(-60))).toBe(true);
    expect(whollyBeyondSouthWall(at(-69.0))).toBe(true);
    // touching the wall's back, straddling it, in the hall
    expect(whollyBeyondSouthWall(at(-69.02))).toBe(false);
    expect(whollyBeyondSouthWall(at(-70.0))).toBe(false);
    expect(whollyBeyondSouthWall(at(-80))).toBe(false);
    expect(whollyBeyondSouthWall(NaN)).toBe(false);
  });
});

/** As much of a renderer as the hooks use, keeping a record of every scissor change. */
function fakeRenderer(options: { target?: { scissor: THREE.Vector4; scissorTest: boolean; viewport: THREE.Vector4 } | null; scissorTest?: boolean; scissor?: THREE.Vector4; pixelRatio?: number } = {}) {
  const log: string[] = [];
  const target = options.target ?? null;
  const pixelRatio = options.pixelRatio ?? 1;
  const state = {
    box: target ? target.scissor.clone() : (options.scissor ?? new THREE.Vector4(0, 0, W, H)).clone().multiplyScalar(pixelRatio),
    on: target ? target.scissorTest : (options.scissorTest ?? false),
  };
  const renderer = {
    info: { render: { frame: 1 } },
    xr: { isPresenting: false },
    state: {
      scissor(v: THREE.Vector4) {
        state.box.copy(v);
        log.push(`box ${v.x},${v.y},${v.z},${v.w}`);
      },
      setScissorTest(on: boolean) {
        state.on = on;
        log.push(`test ${on}`);
      },
    },
    getRenderTarget: () => target,
    getCurrentViewport: (v: THREE.Vector4) => (target ? v.copy(target.viewport) : v.set(0, 0, W * pixelRatio, H * pixelRatio)),
    getScissor: (v: THREE.Vector4) => v.copy(options.scissor ?? new THREE.Vector4(0, 0, W, H)),
    getScissorTest: () => options.scissorTest ?? false,
    getPixelRatio: () => pixelRatio,
  };
  return { renderer: renderer as unknown as THREE.WebGLRenderer, log, state };
}

function hallAndBeyond() {
  const scene = new THREE.Scene();
  const wall = new THREE.Mesh(new THREE.BoxGeometry(8.8, 6.5, 0.3), new THREE.MeshStandardMaterial());
  wall.position.set(0, -0.25, -70.17);
  scene.add(wall);
  const beyond = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshStandardMaterial());
  beyond.position.set(0, -2.5, -65);
  scene.add(beyond);
  const inHall = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial());
  inHall.position.set(0, -2.5, -80);
  scene.add(inHall);
  scene.updateMatrixWorld(true);
  return { scene, wall, beyond, inHall };
}

const draw = (mesh: THREE.Mesh, renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, during: () => void = () => {}): void => {
  const group = null as unknown as THREE.Group;
  mesh.onBeforeRender(renderer, scene, camera, mesh.geometry, mesh.material as THREE.Material, group);
  during();
  mesh.onAfterRender(renderer, scene, camera, mesh.geometry, mesh.material as THREE.Material, group);
};

describe('Gallery south doorway: the hooks', () => {
  it('clips an object beyond the wall to the doorway and puts the scissor back exactly as it was', () => {
    const { scene, wall, beyond, inHall } = hallAndBeyond();
    const { renderer, log, state } = fakeRenderer();
    const camera = NEAR_DOOR();
    const scissor = createSouthDoorwayScissor([wall]);
    scissor.update(renderer, scene, camera);
    expect(scissor.hooked()).toEqual([beyond]);
    expect(inHall.onBeforeRender).toBe(THREE.Object3D.prototype.onBeforeRender);
    const rect = doorwayClipRect(camera, WHOLE)!;
    let seen = '';
    draw(beyond, renderer, scene, camera, () => {
      seen = `${state.on} ${state.box.x},${state.box.y},${state.box.z},${state.box.w}`;
    });
    expect(seen).toBe(`true ${rect.x},${rect.y},${rect.width},${rect.height}`);
    expect(state.on).toBe(false);
    expect([state.box.x, state.box.y, state.box.z, state.box.w]).toEqual([0, 0, W, H]);
    expect(log).toEqual([`box ${rect.x},${rect.y},${rect.width},${rect.height}`, 'test true', `box 0,0,${W},${H}`, 'test false']);
    scissor.dispose();
  });

  it('keeps the hooks an object already had, before and after, in their order', () => {
    const { scene, wall, beyond } = hallAndBeyond();
    const { renderer, log } = fakeRenderer();
    beyond.onBeforeRender = () => log.push('its own before');
    beyond.onAfterRender = () => log.push('its own after');
    const ownBefore = beyond.onBeforeRender;
    const ownAfter = beyond.onAfterRender;
    const camera = NEAR_DOOR();
    const scissor = createSouthDoorwayScissor([wall]);
    scissor.update(renderer, scene, camera);
    draw(beyond, renderer, scene, camera, () => log.push('drawn'));
    expect(log[0]).toBe('its own before');
    expect(log[1]).toMatch(/^box /);
    expect(log[2]).toBe('test true');
    expect(log[3]).toBe('drawn');
    expect(log[4]).toMatch(/^box 0,0,/);
    expect(log[5]).toBe('test false');
    expect(log[6]).toBe('its own after');
    scissor.dispose();
    expect(beyond.onBeforeRender).toBe(ownBefore);
    expect(beyond.onAfterRender).toBe(ownAfter);
  });

  it('draws whole when either hook has been replaced, and lets the object go at the next picture', () => {
    const { scene, wall, beyond } = hallAndBeyond();
    const { renderer, log } = fakeRenderer();
    const camera = NEAR_DOOR();
    const scissor = createSouthDoorwayScissor([wall]);
    scissor.update(renderer, scene, camera);
    const mine = beyond.onBeforeRender;
    beyond.onAfterRender = () => {};
    draw(beyond, renderer, scene, camera);
    expect(log).toEqual([]);
    (renderer.info.render as { frame: number }).frame++;
    scissor.update(renderer, scene, camera);
    expect(scissor.hooked()).toEqual([]);
    expect(beyond.onBeforeRender).not.toBe(mine);
    scissor.dispose();
  });

  it('does nothing for a room capture, a headset, a camera outside the hall, or a hall whose stone is not standing', () => {
    const camera = NEAR_DOOR();
    const cases: [string, (c: ReturnType<typeof hallAndBeyond>, r: ReturnType<typeof fakeRenderer>) => THREE.Camera][] = [
      ['cube camera', (c) => {
        const cube = new THREE.CubeCamera(0.1, 60, new THREE.WebGLCubeRenderTarget(16));
        cube.position.set(0, -1.85, -78);
        c.scene.add(cube);
        cube.updateMatrixWorld(true);
        return cube.children[0] as THREE.Camera;
      }],
      ['headset', (_c, r) => {
        (r.renderer.xr as { isPresenting: boolean }).isPresenting = true;
        return camera;
      }],
      ['in the Key Room', () => cameraAt([0, -1.85, -68.0], [0, -1.6, -78.0])],
      ['wall hidden', (c) => {
        c.wall.visible = false;
        return camera;
      }],
      ['wall see-through', (c) => {
        (c.wall.material as THREE.Material).transparent = true;
        return camera;
      }],
      ['wall out of the scene', (c) => {
        c.scene.remove(c.wall);
        return camera;
      }],
      ['flat camera', () => {
        const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.05, 400);
        flat.position.set(0, -1.85, -78);
        flat.lookAt(0, -1.6, -70.3);
        flat.updateMatrixWorld(true);
        return flat;
      }],
    ];
    for (const [name, arrange] of cases) {
      const c = hallAndBeyond();
      const r = fakeRenderer();
      const scissor = createSouthDoorwayScissor([c.wall]);
      // hooked while all is well ...
      scissor.update(r.renderer, c.scene, camera);
      expect(scissor.hooked(), name).toEqual([c.beyond]);
      // ... and then drawn under the case
      (r.renderer.info.render as { frame: number }).frame++;
      const cam = arrange(c, r);
      scissor.update(r.renderer, c.scene, cam);
      draw(c.beyond, r.renderer, c.scene, cam);
      expect(r.log, name).toEqual([]);
      scissor.dispose();
    }
  });

  it('draws whole an object that has come to the wall, a material that does not ask the depth, and when the doorway is behind', () => {
    const { scene, wall, beyond } = hallAndBeyond();
    const { renderer, log } = fakeRenderer();
    const camera = NEAR_DOOR();
    const scissor = createSouthDoorwayScissor([wall]);
    scissor.update(renderer, scene, camera);
    (beyond.material as THREE.Material).depthTest = false;
    draw(beyond, renderer, scene, camera);
    expect(log).toEqual([]);
    (beyond.material as THREE.Material).depthTest = true;
    beyond.position.z = -70.5;
    beyond.updateMatrixWorld(true);
    draw(beyond, renderer, scene, camera);
    expect(log).toEqual([]);
    beyond.position.z = -65;
    beyond.updateMatrixWorld(true);
    (renderer.info.render as { frame: number }).frame++;
    const north = cameraAt([0, -1.85, -73.0], [0, -1.6, -92.0]);
    scissor.update(renderer, scene, north);
    draw(beyond, renderer, scene, north);
    expect(log).toEqual([]);
    (renderer.info.render as { frame: number }).frame++;
    draw(beyond, renderer, scene, camera);
    expect(log.length).toBe(4);
    scissor.dispose();
  });

  it('works the rectangle out again when the same camera is moved by a view offset within one picture count', () => {
    const { scene, wall, beyond } = hallAndBeyond();
    const { renderer, state } = fakeRenderer();
    const camera = NEAR_DOOR();
    const scissor = createSouthDoorwayScissor([wall]);
    scissor.update(renderer, scene, camera);
    const seen: string[] = [];
    const look = (): void => {
      seen.push(`${state.box.x},${state.box.y},${state.box.z},${state.box.w}`);
    };
    draw(beyond, renderer, scene, camera, look);
    camera.setViewOffset(W, H, 300, 0, W, H);
    camera.updateProjectionMatrix();
    draw(beyond, renderer, scene, camera, look);
    const moved = doorwayClipRect(camera, WHOLE)!;
    expect(seen[1]).toBe(`${moved.x},${moved.y},${moved.width},${moved.height}`);
    expect(seen[1]).not.toBe(seen[0]);
    scissor.dispose();
  });

  it('puts back a clip left standing by a draw that never reached its after hook', () => {
    const { scene, wall, beyond } = hallAndBeyond();
    const { renderer, state } = fakeRenderer();
    const camera = NEAR_DOOR();
    const scissor = createSouthDoorwayScissor([wall]);
    scissor.update(renderer, scene, camera);
    const group = null as unknown as THREE.Group;
    beyond.onBeforeRender(renderer, scene, camera, beyond.geometry, beyond.material as THREE.Material, group);
    expect(state.on).toBe(true);
    (renderer.info.render as { frame: number }).frame++;
    scissor.update(renderer, scene, camera);
    expect(state.on).toBe(false);
    expect([state.box.x, state.box.y, state.box.z, state.box.w]).toEqual([0, 0, W, H]);
    scissor.dispose();
  });

  it('leaves a hand-written shader whole', () => {
    const { scene, wall, beyond } = hallAndBeyond();
    const { renderer, log } = fakeRenderer();
    const camera = NEAR_DOOR();
    (beyond as THREE.Mesh).material = new THREE.ShaderMaterial();
    const scissor = createSouthDoorwayScissor([wall]);
    scissor.update(renderer, scene, camera);
    draw(beyond, renderer, scene, camera);
    expect(log).toEqual([]);
    scissor.dispose();
  });

  it('with a scissor already on (a target\'s own), clips to what both share and puts that scissor back', () => {
    const { scene, wall, beyond } = hallAndBeyond();
    const camera = NEAR_DOOR();
    const rect = doorwayClipRect(camera, WHOLE)!;
    const own = new THREE.Vector4(rect.x + 10, rect.y + 20, 2000, 2000);
    const { renderer, log, state } = fakeRenderer({ target: { scissor: own, scissorTest: true, viewport: new THREE.Vector4(0, 0, W, H) } });
    const scissor = createSouthDoorwayScissor([wall]);
    scissor.update(renderer, scene, camera);
    let seen = '';
    draw(beyond, renderer, scene, camera, () => {
      seen = `${state.on} ${state.box.x},${state.box.y},${state.box.z},${state.box.w}`;
    });
    expect(seen).toBe(`true ${rect.x + 10},${rect.y + 20},${rect.width - 10},${rect.height - 20}`);
    expect(state.on).toBe(true);
    expect(state.box.equals(own)).toBe(true);
    expect(log[log.length - 1]).toBe('test true');
    scissor.dispose();
  });

  it('on the screen at a pixel ratio of 2 the rectangle and the scissor put back are in device pixels', () => {
    const { scene, wall, beyond } = hallAndBeyond();
    const camera = NEAR_DOOR();
    const { renderer, state } = fakeRenderer({ pixelRatio: 2 });
    const scissor = createSouthDoorwayScissor([wall]);
    scissor.update(renderer, scene, camera);
    const rect = doorwayClipRect(camera, { x: 0, y: 0, width: W * 2, height: H * 2 })!;
    let seen = '';
    draw(beyond, renderer, scene, camera, () => {
      seen = `${state.box.x},${state.box.y},${state.box.z},${state.box.w}`;
    });
    expect(seen).toBe(`${rect.x},${rect.y},${rect.width},${rect.height}`);
    expect([state.box.x, state.box.y, state.box.z, state.box.w]).toEqual([0, 0, W * 2, H * 2]);
    scissor.dispose();
  });
});

describe('Gallery south doorway: the liner behind the wall', () => {
  it('the hole in the liner lies inside the box the rectangle is taken from, on every side and in depth', () => {
    expect(SHELL_LINER_DOORWAY.minX).toBeGreaterThan(SOUTH_DOORWAY.minX);
    expect(SHELL_LINER_DOORWAY.maxX).toBeLessThan(SOUTH_DOORWAY.maxX);
    expect(SHELL_LINER_DOORWAY.minY).toBeGreaterThan(SOUTH_DOORWAY.minY);
    expect(SHELL_LINER_DOORWAY.maxY).toBeLessThan(SOUTH_DOORWAY.maxY);
    for (const z of [SHELL_LINER_SOUTH_PLATE_Z, SHELL_LINER_STRIP_Z]) {
      expect(z).toBeGreaterThan(SOUTH_WALL_FRONT_Z);
      expect(z).toBeLessThan(SOUTH_WALL_BACK_Z);
    }
  });

  it('every line of sight from inside the hall that the liner lets past the wall falls inside the rectangle', () => {
    const liner = createShellLiner();
    liner.mesh.updateMatrixWorld(true);
    const { min, max, floorLevel } = GALLERY_BOUNDS;
    let s = 20261211;
    const next = (): number => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
    const raycaster = new THREE.Raycaster();
    const direction = new THREE.Vector3();
    const to = new THREE.Vector3();
    let past = 0;
    let stopped = 0;
    let withRect = 0;
    for (let i = 0; i < 6000; i++) {
      // an eye strictly inside the hall, looking somewhere toward the south wall
      const eye: [number, number, number] = [
        min[0] + 0.15 + next() * (max[0] - min[0] - 0.3),
        floorLevel + 0.15 + next() * (max[1] - floorLevel - 0.3),
        min[2] + 0.15 + next() * (SOUTH_WALL_FRONT_Z - 0.15 - min[2] - 0.15),
      ];
      const camera = cameraAt(eye, [-3 + next() * 6, floorLevel + next() * 4, -70.3 + next() * 2]);
      expect(cameraStrictlyInsideHall(camera)).toBe(true);
      // a point beyond the wall's back, most of them near the doorway where the hole is
      to.set(-1.2 + next() * 2.4, floorLevel - 0.4 + next() * 2.9, SOUTH_WALL_BACK_Z + 0.006 + next() * (i % 3 === 0 ? 30 : 1.5));
      direction.set(to.x - eye[0], to.y - eye[1], to.z - eye[2]);
      const length = direction.length();
      direction.divideScalar(length);
      raycaster.set(new THREE.Vector3(eye[0], eye[1], eye[2]), direction);
      raycaster.near = 0;
      raycaster.far = length;
      if (raycaster.intersectObject(liner.mesh, false).length > 0) {
        stopped++;
        continue;
      }
      past++;
      const rect = doorwayClipRect(camera, WHOLE);
      // no rectangle (a corner behind the camera): nothing is clipped at all, so nothing can be lost
      if (!rect) continue;
      const seen = new THREE.Vector3(to.x, to.y, to.z).project(camera);
      // behind the camera or beyond its far plane: not drawn at all
      if (!(seen.z > -1 && seen.z < 1)) continue;
      withRect++;
      const px = (seen.x * 0.5 + 0.5) * W;
      const py = (seen.y * 0.5 + 0.5) * H;
      expect(px).toBeGreaterThanOrEqual(rect.x + 1);
      expect(px).toBeLessThanOrEqual(rect.x + rect.width - 1);
      expect(py).toBeGreaterThanOrEqual(rect.y + 1);
      expect(py).toBeLessThanOrEqual(rect.y + rect.height - 1);
    }
    expect(past).toBeGreaterThan(300);
    expect(withRect).toBeGreaterThan(200);
    expect(stopped).toBeGreaterThan(1000);
    liner.dispose();
  });
});
