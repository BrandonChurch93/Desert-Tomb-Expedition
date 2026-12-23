import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { collectMeshInventory, syncStandInFlags } from '../../parts/register';
import { createBay1TorchFlame } from './bay1/flame';
import type { LoadedGalleryBay1 } from './bay1/loader';
import { buildGalleryLookSample } from './index';

// Ruling 538rp, candidate 494sg. The wall torches' fire in play is the made one (fire/torchFire.ts: the made shapes
// of torch_fire_shapes.glb with the made flame maps on them). Behind it the page still carried two fires written in
// code, never drawn where a browser runs:
//   - gallery_torch_flames_core and gallery_torch_flames_outer (torches.ts: 16 cones each), switched off as the
//     Gallery is built, before any picture;
//   - bay1_flame_outer, bay1_flame_mid and bay1_flame_inner (bay1/flame.ts, under bay1_torch_left2_flame),
//     switched off as the first bay comes in and again on every update.
// The mesh list of the game counted those 5 under the row gallery.wall-torches-in-holders as hidden stand-ins
// (read on the 96th merge: 49 meshes, 5 flagged, 0 of the 5 shown). In play they now hang nowhere in the game's
// tree. Where there is no browser (the tests of the look sample) the 16 cones stand as before.

const ROW = 'gallery.wall-torches-in-holders';
const CONES = ['gallery_torch_flames_core', 'gallery_torch_flames_outer'] as const;
const BAY1_FLAME = 'bay1_torch_left2_flame';
const BAY1_LAYERS = ['bay1_flame_outer', 'bay1_flame_mid', 'bay1_flame_inner'] as const;
/** The made fire and the made air hang under this one group of the Gallery (fire/index.ts) and nowhere else. */
const MADE_FIRE_GROUPS = ['gallery_fire_and_air'] as const;

const bay = vi.hoisted(() => ({ load: null as null | ((seed: number) => Promise<unknown>) }));

// The first bay's loader reads made models and pictures, which a test run cannot read. What it hands over is stood
// in for here by the same parts in the same places: its own group, and on it the flame written in code and that
// flame's light, as src/world/gallery/bay1/loader.ts hangs them (`group.add(flame.group, flame.light)`).
vi.mock('./bay1/loader', async (importOriginal) => {
  const real = await importOriginal<typeof import('./bay1/loader')>();
  return {
    ...real,
    loadGalleryBay1: (options: { seed?: number } = {}) => {
      if (!bay.load) return Promise.reject(new Error('no first bay in this test'));
      return bay.load(options.seed ?? 1);
    },
  };
});

afterEach(() => {
  bay.load = null;
  THREE.DefaultLoadingManager.setURLModifier(undefined);
  vi.unstubAllGlobals();
});

/** As in a page: a `window`, and every download of a made file refused (one try, as tests and the film have). */
function asInAPage(): void {
  vi.stubGlobal('window', { location: { search: '' } });
  THREE.DefaultLoadingManager.setURLModifier((url) => (url.startsWith('/') ? `http://tomb.test${url}` : url));
  vi.stubGlobal('fetch', async (input: unknown) => {
    throw new TypeError(`refused: ${String(input)}`);
  });
}

interface Bay1Stand {
  readonly loaded: LoadedGalleryBay1;
  readonly flickers: number[];
  disposed: number;
}

function firstBayWithItsCodeFlame(seed: number): Bay1Stand {
  const group = new THREE.Group();
  group.name = 'gallery_bay_left_1_built';
  group.userData = { standin: false, builtBy: 'blender', bay: 'bay_left_1', areaId: '7', unit: 'gallery' };
  const flame = createBay1TorchFlame([-3.1, -1.0, -92.5], seed);
  group.add(flame.group, flame.light);
  const stand: Bay1Stand = {
    flickers: [],
    disposed: 0,
    loaded: {
      group,
      meshes: [],
      flame,
      lightmapMeta: {} as LoadedGalleryBay1['lightmapMeta'],
      setTorchLit: (lit, tick = 0) => {
        stand.flickers.push(flame.update(lit, tick));
      },
      setLitTorches: (litFlags, timeS = 0) => {
        stand.flickers.push(flame.update(Boolean(litFlags[0]), Math.round(timeS * 60)));
      },
      dispose: () => {
        stand.disposed += 1;
        flame.dispose();
      },
    },
  };
  return stand;
}

/** The game's tree as the scene holds it: a root, and the Gallery's group in it. */
function inTheGameTree(unitGroup: THREE.Object3D): THREE.Group {
  const root = new THREE.Group();
  root.name = 'desert-tomb-blockout';
  root.add(unitGroup);
  return root;
}

function under(o: THREE.Object3D, root: THREE.Object3D): boolean {
  for (let p: THREE.Object3D | null = o; p; p = p.parent) if (p === root) return true;
  return false;
}

/** What the game's flag pass and mesh list meet of the wall torches' row. */
function wallTorchRow(root: THREE.Object3D) {
  syncStandInFlags(root);
  const rows = collectMeshInventory(root).filter((r) => r.resolvedPartId === ROW || r.rawLabel === ROW);
  const named: string[] = [];
  const outsideTheMadeFire: string[] = [];
  root.traverse((o) => {
    const isDrawable = (o as THREE.Mesh).isMesh || (o as THREE.Points).isPoints || (o as THREE.Sprite).isSprite;
    if ([...CONES, ...BAY1_LAYERS, BAY1_FLAME].includes(o.name as never)) named.push(o.name);
    if (!isDrawable || o.userData.partId !== ROW) return;
    let inMadeFire = false;
    for (let p: THREE.Object3D | null = o; p; p = p.parent) {
      if (MADE_FIRE_GROUPS.includes(p.name as never)) inMadeFire = true;
    }
    if (!inMadeFire) outsideTheMadeFire.push(o.name);
  });
  return {
    meshes: rows.reduce((n, r) => n + r.meshCount, 0),
    named: named.sort(),
    outsideTheMadeFire: outsideTheMadeFire.sort(),
  };
}

/**
 * The torches' bronze and iron written in code. They stand in for the made hall only where the made hall could not
 * be read, which is so in the second test below (every download is refused, one try): they are not this ruling's.
 */
const HALL_REFUSED_STAND_INS = ['gallery_torch_brackets_iron', 'gallery_torch_sconces_bronze'];

const LIT_ALL = Array.from({ length: 16 }, () => true);
const LIT_NONE = Array.from({ length: 16 }, () => false);

describe('Gallery wall torches: the fires written in code are not in the game tree in play (Ruling 538rp)', () => {
  it('as built in a page: neither set of 16 cones hangs under the Gallery, and it is not in its mesh list', () => {
    asInAPage();
    const unit = buildGalleryLookSample({ seed: 1, deferSubgroups: true, onPrepareGroup: async () => {} });
    try {
      const root = inTheGameTree(unit.group);
      const row = wallTorchRow(root);
      expect(row.named).toEqual([]);
      // Every mesh of the row is the made fire's: nothing of the row hangs straight under the Gallery.
      expect(row.outsideTheMadeFire).toEqual([]);
      expect(row.meshes).toBeGreaterThan(0);
      expect(unit.meshes.filter((m) => CONES.includes(m.name as never))).toEqual([]);
      // Lighting and putting out the torches does not bring them back.
      for (let tick = 1; tick <= 4; tick++) unit.setLitTorches(tick % 2 ? LIT_ALL : LIT_NONE, tick / 60);
      expect(wallTorchRow(root).named).toEqual([]);
      expect(wallTorchRow(root).outsideTheMadeFire).toEqual([]);
    } finally {
      unit.dispose();
    }
  });

  it('with the first bay in: its code flame hangs nowhere in the tree, at load and after every update', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    asInAPage();
    let stand: Bay1Stand | null = null;
    bay.load = async (seed) => {
      stand = firstBayWithItsCodeFlame(seed);
      return stand.loaded;
    };
    const unit = buildGalleryLookSample({ seed: 1, deferSubgroups: true, onPrepareGroup: async () => {} });
    try {
      const root = inTheGameTree(unit.group);
      await unit.loadHallAndBay1();
      const s = stand as Bay1Stand | null;
      if (!s) throw new Error('the first bay was not asked for');
      const flame = s.loaded.flame;
      // The first bay itself is in the tree, and so is its flame's light (kept dark, as before).
      expect(under(s.loaded.group, root)).toBe(true);
      expect(under(flame.light, root)).toBe(true);
      // Its code flame is not: it has no parent at all, so no pass of the game meets its three meshes.
      expect(flame.group.parent === null).toBe(true);
      expect(under(flame.group, root)).toBe(false);
      let row = wallTorchRow(root);
      expect(row.named).toEqual([]);
      expect(row.outsideTheMadeFire).toEqual(HALL_REFUSED_STAND_INS);
      // Play does not lean on it: the first bay is still told of every change and still answers with its flicker.
      const told = s.flickers.length;
      for (let tick = 1; tick <= 6; tick++) {
        unit.setLitTorches(tick % 3 ? LIT_ALL : LIT_NONE, tick / 60, tick / 60);
        expect(flame.group.parent === null).toBe(true);
        expect(flame.light.visible).toBe(false);
        expect(flame.light.intensity).toBe(0);
      }
      expect(s.flickers.length).toBeGreaterThan(told);
      expect(s.flickers.some((f) => f > 0)).toBe(true);
      row = wallTorchRow(root);
      expect(row.named).toEqual([]);
      expect(row.outsideTheMadeFire).toEqual(HALL_REFUSED_STAND_INS);
    } finally {
      unit.dispose();
      warn.mockRestore();
    }
    // Taking the Gallery down still takes the first bay down, its code flame with it.
    expect((stand as Bay1Stand | null)?.disposed).toBe(1);
  });

  it('where there is no browser the look sample keeps its 16 cones of each kind, as before', () => {
    const unit = buildGalleryLookSample({ seed: 1 });
    try {
      for (const name of CONES) {
        const cones = unit.group.getObjectByName(name) as THREE.InstancedMesh | undefined;
        expect(cones?.isInstancedMesh).toBe(true);
        expect(cones?.count).toBe(16);
        expect(cones?.parent).toBe(unit.group);
        expect(cones?.visible).toBe(true);
        expect(unit.meshes).toContain(cones);
      }
    } finally {
      unit.dispose();
    }
  });
});
