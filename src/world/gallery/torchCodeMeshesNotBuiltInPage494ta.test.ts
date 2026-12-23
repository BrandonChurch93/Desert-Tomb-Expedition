import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildGalleryLookSample } from './index';
import { createGalleryMaterials } from './materials';
import { createGalleryTextureAtlas } from './textures';
import * as torchesModule from './torches';

// Job 494ta (b), under Ruling 538rp. The wall torches of the Gallery are made models in play: the made torch and
// its holder in the made hall, and the made fire. Behind them four meshes written in code were still built every
// time the Gallery was built in a page, though none of them hangs in the game's tree there:
//   - gallery_torch_sconces_bronze and gallery_torch_brackets_iron (the torches' bronze and iron in code), kept by
//     for the one case that the made hall cannot be read where no rule is set (capture, the film, tests: one try,
//     then the hall in code stands, Ruling 538pa);
//   - gallery_torch_flames_core and gallery_torch_flames_outer (16 cones each), out of the tree since 494sg, yet
//     the 32 places of their cones were still worked out on every update of the Gallery.
// Read on the 118th join over the whole recorded walk: 186 drawable things in the Gallery, none of these four.
// Now, in a page, none of the four is built with the Gallery and nothing is worked out for the cones. The bronze
// and the iron are built at the moment the hall in code is put in, and only then. The 16 lights are as they were.
// Where there is no browser (the tests of the look sample) all four are built as before.

const FOUR = [
  'gallery_torch_sconces_bronze',
  'gallery_torch_brackets_iron',
  'gallery_torch_flames_core',
  'gallery_torch_flames_outer',
] as const;
const BRONZE_AND_IRON = ['gallery_torch_sconces_bronze', 'gallery_torch_brackets_iron'] as const;

const seen = vi.hoisted(() => ({
  builds: [] as Array<{ meshes: readonly unknown[]; disposables: readonly unknown[]; lights: readonly unknown[] }>,
  standInBuilds: 0,
}));

// The Gallery's own builder of its torches, as it is, with a note taken of what it handed over each time.
vi.mock('./torches', async (importOriginal) => {
  const real = await importOriginal<typeof import('./torches')>();
  const out: Record<string, unknown> = {
    ...real,
    buildGalleryTorches: (...args: Parameters<typeof real.buildGalleryTorches>) => {
      const built = real.buildGalleryTorches(...args);
      seen.builds.push(built);
      return built;
    },
  };
  const realStandIns = (real as Record<string, unknown>).buildGalleryTorchStandIns as
    | ((...args: unknown[]) => unknown)
    | undefined;
  if (realStandIns) {
    out.buildGalleryTorchStandIns = (...args: unknown[]) => {
      seen.standInBuilds += 1;
      return realStandIns(...args);
    };
  }
  return out;
});

// The first bay's loader reads made models and pictures, which a test run cannot read: there is none here.
vi.mock('./bay1/loader', async (importOriginal) => {
  const real = await importOriginal<typeof import('./bay1/loader')>();
  return { ...real, loadGalleryBay1: () => Promise.reject(new Error('no first bay in this test')) };
});

afterEach(() => {
  seen.builds.length = 0;
  seen.standInBuilds = 0;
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

function namesUnder(root: THREE.Object3D, names: readonly string[]): string[] {
  const found: string[] = [];
  root.traverse((o) => {
    if (names.includes(o.name)) found.push(o.name);
  });
  return found.sort();
}

type BuildTorches = (
  materials: ReturnType<typeof createGalleryMaterials>,
  seed: number,
  initialLit: readonly boolean[],
  options?: { readonly codeMeshes?: boolean },
) => ReturnType<typeof torchesModule.buildGalleryTorches>;

const LIT_ALL = Array.from({ length: 16 }, () => true);
const LIT_NONE = Array.from({ length: 16 }, () => false);
const LIT_SOME = Array.from({ length: 16 }, (_, i) => i % 3 === 0);

function lightsRead(lights: readonly THREE.PointLight[]) {
  return lights.map((l) => ({
    name: l.name,
    at: l.position.toArray(),
    visible: l.visible,
    intensity: l.intensity,
    distance: l.distance,
    decay: l.decay,
    colour: l.color.getHex(),
  }));
}

describe('Gallery wall torches: the four meshes written in code are not built in a page (494ta b, Ruling 538rp)', () => {
  it('as built in a page: none of the four is built, none hangs under the Gallery, the 16 lights are there', () => {
    asInAPage();
    const unit = buildGalleryLookSample({ seed: 1, deferSubgroups: true, onPrepareGroup: async () => {} });
    try {
      expect(seen.builds.length).toBe(1);
      const built = seen.builds[0];
      // Nothing to draw and nothing to throw away: no mesh, no geometry.
      expect(built.meshes).toEqual([]);
      expect(built.disposables).toEqual([]);
      expect(built.lights.length).toBe(16);
      expect(seen.standInBuilds).toBe(0);
      expect(namesUnder(unit.group, FOUR)).toEqual([]);
      expect(unit.meshes.filter((m) => FOUR.includes(m.name as never))).toEqual([]);
      expect(unit.lights.length).toBe(16);
      // Lighting and putting out the torches builds none of them and brings none of them in.
      for (let tick = 1; tick <= 4; tick++) unit.setLitTorches(tick % 2 ? LIT_ALL : LIT_NONE, tick / 60);
      expect(built.meshes).toEqual([]);
      expect(seen.standInBuilds).toBe(0);
      expect(namesUnder(unit.group, FOUR)).toEqual([]);
    } finally {
      unit.dispose();
    }
  });

  it('the 16 lights are the same with and without the four meshes: lit, unlit, and through time', () => {
    const build = torchesModule.buildGalleryTorches as unknown as BuildTorches;
    const materials = createGalleryMaterials(createGalleryTextureAtlas(7));
    const withMeshes = build(materials, 7, LIT_SOME);
    const without = build(materials, 7, LIT_SOME, { codeMeshes: false });
    try {
      expect(withMeshes.meshes.map((m) => m.name)).toEqual([...FOUR]);
      expect(without.meshes).toEqual([]);
      expect(without.disposables).toEqual([]);
      expect(lightsRead(without.lights)).toEqual(lightsRead(withMeshes.lights));
      for (const [lit, timeS] of [
        [LIT_ALL, 0],
        [LIT_ALL, 0.5],
        [LIT_SOME, 1.25],
        [LIT_NONE, 2],
        [LIT_ALL, 37.75],
      ] as Array<[boolean[], number]>) {
        withMeshes.setLitTorches(lit, timeS);
        without.setLitTorches(lit, timeS);
        expect(lightsRead(without.lights)).toEqual(lightsRead(withMeshes.lights));
      }
      expect(without.meshes).toEqual([]);
    } finally {
      for (const d of [...withMeshes.disposables, ...without.disposables]) d.dispose();
    }
  });

  it('in a page, when the made hall cannot be read (one try): the bronze and the iron are built then, once, as they were', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    asInAPage();
    const unit = buildGalleryLookSample({ seed: 1, deferSubgroups: true, onPrepareGroup: async () => {} });
    // The same two as the look sample has where there is no browser, to lay beside them.
    vi.unstubAllGlobals();
    const asBefore = buildGalleryLookSample({ seed: 1 });
    asInAPage();
    try {
      expect(seen.standInBuilds).toBe(0);
      expect(namesUnder(unit.group, BRONZE_AND_IRON)).toEqual([]);
      await unit.loadHallAndBay1();
      expect(seen.standInBuilds).toBe(1);
      expect(namesUnder(unit.group, BRONZE_AND_IRON)).toEqual([...BRONZE_AND_IRON].sort());
      // The cones are not part of the hall in code: they stay unbuilt.
      expect(namesUnder(unit.group, FOUR)).toEqual([...BRONZE_AND_IRON].sort());
      for (const name of BRONZE_AND_IRON) {
        const mesh = unit.group.getObjectByName(name) as THREE.Mesh;
        const old = asBefore.group.getObjectByName(name) as THREE.Mesh;
        expect(mesh.parent).toBe(unit.group);
        expect(unit.meshes).toContain(mesh);
        expect(mesh.userData.isStandIn).toBe(true);
        expect(mesh.userData.standin).toBe(true);
        expect(mesh.geometry.getAttribute('position').count).toBe(old.geometry.getAttribute('position').count);
        expect(Array.from(mesh.geometry.getAttribute('position').array as Float32Array)).toEqual(
          Array.from(old.geometry.getAttribute('position').array as Float32Array),
        );
        expect(mesh.material).toBeTruthy();
      }
      // A second asking does not build them again.
      await unit.loadHallAndBay1();
      expect(seen.standInBuilds).toBe(1);
    } finally {
      unit.dispose();
      asBefore.dispose();
      warn.mockRestore();
    }
  });

  it('where there is no browser the look sample builds and keeps all four, in the same order, as before', () => {
    const unit = buildGalleryLookSample({ seed: 1 });
    try {
      expect(seen.builds.length).toBe(1);
      expect(seen.builds[0].meshes.map((m) => (m as THREE.Mesh).name)).toEqual([...FOUR]);
      expect(seen.builds[0].disposables.length).toBe(4);
      expect(seen.standInBuilds).toBe(0);
      for (const name of FOUR) {
        const mesh = unit.group.getObjectByName(name) as THREE.Mesh | undefined;
        expect(mesh?.parent).toBe(unit.group);
        expect(unit.meshes).toContain(mesh);
      }
    } finally {
      unit.dispose();
    }
  });
});
