import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { collectMeshInventory, syncStandInFlags } from '../../parts/register';
import { setSubtreeDrawn } from '../../scene/roomCulling';
import { createGalleryEnvCapture, GALLERY_LIGHTING_CONFIG } from './lighting';

// Ruling 538qz item 2. The room capture's fire points (gallery_env_capture_fire_points) are no part of the room:
// they are small bright balls drawn only into the picture of the room that the gold reflects, never into the
// visitor's picture. On the recorded walk the flag pass met them in the game's tree, found no row for them in
// parts/PARTS.json and flagged them as stand-ins (8 meshes, 13 samples). They now hang in the tree only while a
// capture draws, so the flag pass and the mesh inventory meet none of them, and the capture draws them as before.

vi.mock('three', async (importOriginal) => {
  const real = await importOriginal<typeof import('three')>();
  return {
    ...real,
    PMREMGenerator: class {
      fromCubemap() {
        return new real.WebGLRenderTarget(1, 1);
      }
      dispose() {}
    },
  };
});

vi.mock('./blurSpread', async () => {
  const real = await vi.importActual<typeof import('three')>('three');
  return {
    canSpreadBlur: () => true,
    createBlurSpread: () => {
      let steps = 0;
      const out = new real.WebGLRenderTarget(1, 1);
      return {
        step: () => {
          steps += 1;
          return steps >= 3 ? out : null;
        },
        cancel: () => {},
        steps: () => steps,
      };
    },
  };
});

const NAME = 'gallery_env_capture_fire_points';
const TORCHES: Array<readonly [number, number, number]> = [
  [-3, -2, -90],
  [3, -2, -90],
  [-3, -2, -100],
];
const ROOM_AT: readonly [number, number, number] = [0.5, 0, -2];

/** What one draw of the room into the capture had of the fire points. */
type Draw = { inTree: boolean; group: boolean; sizes: number[]; masks: number[]; worldX: number[] };

function stage(play: boolean) {
  (globalThis as { window?: unknown }).window = {
    location: { search: play ? '?tier=rough&scene=blockout&play=1' : '?tier=rough&scene=blockout&mode=capture' },
  };
  const gallery = createGalleryEnvCapture({ ...GALLERY_LIGHTING_CONFIG, mirror: 1, filmPerGoldCapture: false });
  gallery.setTier('rough');
  const mat = new THREE.MeshStandardMaterial();
  gallery.registerMaterial(mat);
  const group = gallery.firePointsGroup;
  // The game's tree: the scene, the root the flag pass walks, and the Gallery's own group in it.
  const scene = new THREE.Scene();
  const root = new THREE.Group();
  root.name = 'desert-tomb-blockout';
  const room = new THREE.Group();
  room.name = 'area_7_gallery';
  room.position.set(ROOM_AT[0], ROOM_AT[1], ROOM_AT[2]);
  scene.add(root);
  root.add(room);
  const under = (o: THREE.Object3D): boolean => {
    for (let p: THREE.Object3D | null = o; p; p = p.parent) if (p === root) return true;
    return false;
  };
  const draws: Draw[] = [];
  const at = new THREE.Vector3();
  // The engine sets the rooms for each draw's own camera as that draw begins (src/core/engine.ts, the scene's
  // onBeforeRender): a test may say what a draw of the capture does to the rooms.
  let roomsForDraw: (() => void) | null = null;
  const renderer = {
    coordinateSystem: THREE.WebGLCoordinateSystem,
    xr: { enabled: true },
    shadowMap: { autoUpdate: true },
    getRenderTarget: () => null,
    getActiveCubeFace: () => 0,
    getActiveMipmapLevel: () => 0,
    setRenderTarget: () => {},
    render: (drawn: THREE.Object3D) => {
      roomsForDraw?.();
      drawn.updateMatrixWorld(); // as three's own render does before it draws
      const shown = group.children.filter((c) => c.visible);
      draws.push({
        inTree: under(group),
        group: group.visible,
        sizes: shown.map((c) => c.scale.x),
        masks: shown.map((c) => c.layers.mask),
        worldX: shown.map((c) => +c.getWorldPosition(at).x.toFixed(3)),
      });
    },
  } as unknown as THREE.WebGLRenderer;
  const cam = new THREE.PerspectiveCamera();
  cam.position.set(0, -3.5, -95);
  cam.updateMatrixWorld(true);
  let tick = 0;
  const light = (flags: readonly boolean[]): void => {
    tick += 1;
    gallery.setLitFires(TORCHES, flags, tick, 7);
  };
  // As src/world/gallery/index.ts builds it: the group is handed to the Gallery's group, then the fires are told.
  const build = (flags: readonly boolean[]): void => {
    room.add(group);
    light(flags);
  };
  /** One drawn frame: ten Hall shapes each call the capture from inside the one picture. */
  const frame = async (): Promise<void> => {
    for (let mesh = 0; mesh < 10; mesh++) gallery.update(renderer, scene, cam);
    await Promise.resolve();
  };
  /** What the game's own passes meet: meshes in the tree, rows of the inventory, flags stamped. */
  const met = () => {
    syncStandInFlags(root);
    const rows = collectMeshInventory(root);
    let meshes = 0;
    root.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) meshes += 1;
    });
    return {
      meshes,
      rows: rows.length,
      firePointRows: rows.filter((r) => r.parentName === NAME || r.rawLabel === NAME).length,
      flaggedRows: rows.filter((r) => r.standInCount > 0).length,
      stamped: group.children.filter((c) => 'isStandIn' in c.userData || 'standin' in c.userData).length,
    };
  };
  const end = (): void => {
    gallery.dispose();
    mat.dispose();
  };
  const eachDraw = (fn: (() => void) | null): void => {
    roomsForDraw = fn;
  };
  return { gallery, group, room, root, draws, frame, light, build, met, end, eachDraw };
}

const NONE = { meshes: 0, rows: 0, firePointRows: 0, flaggedRows: 0, stamped: 0 };

describe('gallery room capture: the fire points are in no walk of the game tree (Ruling 538qz item 2)', () => {
  let prevWindow: unknown;
  beforeEach(() => {
    prevWindow = (globalThis as { window?: unknown }).window;
  });
  afterEach(() => {
    if (prevWindow === undefined) delete (globalThis as { window?: unknown }).window;
    else (globalThis as { window?: unknown }).window = prevWindow;
  });

  it('in play: the flag pass and the inventory meet no fire point, before, between and after the captures', async () => {
    const s = stage(true);
    try {
      s.build([true, true, false]);
      expect(s.met()).toEqual(NONE);
      for (let i = 0; i < 6; i++) {
        await s.frame();
        expect(s.met()).toEqual(NONE);
      }
      expect(s.draws.length).toBe(6);
      s.light([true, true, true]);
      expect(s.met()).toEqual(NONE);
      expect(s.group.children.length).toBe(3);
    } finally {
      s.end();
    }
  });

  it('in play: every face of the capture still has the lit points, in the tree, shown, at their place in the room', async () => {
    const s = stage(true);
    try {
      s.build([true, true, false]);
      for (let i = 0; i < 6; i++) await s.frame();
      expect(s.draws.length).toBe(6);
      for (const d of s.draws) {
        expect(d.inTree).toBe(true);
        expect(d.group).toBe(true);
        expect(d.sizes).toEqual([1, 1]);
        expect(d.masks).toEqual([1, 1]);
        // The points follow the Gallery's group: its place is added to theirs (they flicker by a few centimetres).
        expect(d.worldX[0]).toBeGreaterThan(-3 + ROOM_AT[0] - 0.2);
        expect(d.worldX[0]).toBeLessThan(-3 + ROOM_AT[0] + 0.2);
        expect(d.worldX[1]).toBeGreaterThan(3 + ROOM_AT[0] - 0.2);
        expect(d.worldX[1]).toBeLessThan(3 + ROOM_AT[0] + 0.2);
      }
      // Hidden again as in every drawn picture, and out of the tree.
      expect(s.group.visible).toBe(false);
      expect(s.group.parent).toBe(null);
    } finally {
      s.end();
    }
  });

  it('in one go (film and stills): the same, and the capture draws the lit points on each face', async () => {
    const s = stage(false);
    try {
      s.build([false, true, true]);
      expect(s.met()).toEqual(NONE);
      await s.frame();
      expect(s.draws.length).toBeGreaterThanOrEqual(6);
      expect(s.draws.every((d) => d.inTree && d.group && d.sizes.length === 2)).toBe(true);
      expect(s.met()).toEqual(NONE);
      expect(s.group.parent).toBe(null);
    } finally {
      s.end();
    }
  });

  it('a room that is not drawn has no fire point in its capture, as before; drawn again, it has them', async () => {
    const s = stage(false);
    try {
      s.build([true, true, false]);
      setSubtreeDrawn(s.room, false);
      await s.frame();
      expect(s.draws.length).toBeGreaterThanOrEqual(6);
      expect(s.draws.every((d) => d.masks.length === 2 && d.masks.every((m) => m === 0))).toBe(true);
      const before = s.draws.length;
      setSubtreeDrawn(s.room, true);
      s.gallery.markDirty();
      await s.frame();
      const later = s.draws.slice(before);
      expect(later.length).toBeGreaterThanOrEqual(6);
      expect(later.every((d) => d.masks.length === 2 && d.masks.every((m) => m === 1))).toBe(true);
    } finally {
      s.end();
    }
  });

  it('a room not drawn when the capture starts, and put back by the capture\'s own draw, has its fire points', async () => {
    // A still is drawn so: the capture runs before the picture, with the rooms as the picture before left them
    // (the Gallery may be out), and each draw of the capture sets the rooms for its own camera, inside the Gallery.
    const s = stage(false);
    try {
      s.build([true, true, false]);
      setSubtreeDrawn(s.room, false);
      s.eachDraw(() => setSubtreeDrawn(s.room, true));
      await s.frame();
      expect(s.draws.length).toBeGreaterThanOrEqual(6);
      expect(s.draws.every((d) => d.masks.length === 2 && d.masks.every((m) => m === 1))).toBe(true);
      expect(s.group.parent).toBe(null);

      // The other way round: the room is in when the capture starts and its own draw takes it out.
      let before = s.draws.length;
      s.eachDraw(() => setSubtreeDrawn(s.room, false));
      s.gallery.markDirty();
      await s.frame();
      let later = s.draws.slice(before);
      expect(later.length).toBeGreaterThanOrEqual(6);
      expect(later.every((d) => d.masks.length === 2 && d.masks.every((m) => m === 0))).toBe(true);

      // Nothing of that stays with the points once they are down: the room, still out, is put back by the draw.
      before = s.draws.length;
      s.eachDraw(() => setSubtreeDrawn(s.room, true));
      s.gallery.markDirty();
      await s.frame();
      later = s.draws.slice(before);
      expect(later.length).toBeGreaterThanOrEqual(6);
      expect(later.every((d) => d.masks.length === 2 && d.masks.every((m) => m === 1))).toBe(true);

      // And with the room in and no draw touching the rooms, they are drawn as ever.
      before = s.draws.length;
      s.eachDraw(null);
      s.gallery.markDirty();
      await s.frame();
      later = s.draws.slice(before);
      expect(later.length).toBeGreaterThanOrEqual(6);
      expect(later.every((d) => d.masks.length === 2 && d.masks.every((m) => m === 1))).toBe(true);
    } finally {
      s.end();
    }
  });
});
