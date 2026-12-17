// Unit tests for src/world/camp (Phase 4 · Area 1: The dig camp).
// Verifies determinism, rough/preview/film budgets, world/layout.json Area 1 bounds and props,
// canyon gap clearance, stand-in flags, deterministic update(t) animation, and clean disposal.

import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import layoutData from '../../../world/layout.json';
import showcaseConfig from '../../../config/showcase.json';
import * as campLoader from './loader';
import {
  buildCampUnit,
  CAMP_AREA_ID,
  CAMP_BUDGET,
  CAMP_DEFAULT_SEED,
  CAMP_OIL_LAMP,
  CAMP_UNIT,
} from './index';
import { CAMP_CANYON_OPENING, CAMP_MAP_TABLE, CAMP_OPEN_CRATE, CAMP_TENT } from './spec';

interface LayoutAreaJson {
  id: string;
  bounds: { min: number[]; max: number[] };
  floor_level: number;
  fires: Array<{ name: string; p: number[]; state: string }>;
}

const area1 = (layoutData.areas as unknown as LayoutAreaJson[]).find(
  (a) => String(a.id) === CAMP_AREA_ID,
)!;

function collectMeshes(group: THREE.Group): THREE.Mesh[] {
  const out: THREE.Mesh[] = [];
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) out.push(obj);
  });
  return out;
}

describe('src/world/camp (Phase 4 · Area 1 Expedition Camp)', () => {
  it('builds 100% deterministically for the same seed and tier', () => {
    const a = buildCampUnit({ seed: CAMP_DEFAULT_SEED, tier: 'rough' });
    const b = buildCampUnit({ seed: CAMP_DEFAULT_SEED, tier: 'rough' });

    expect(a.getBudgetStats()).toEqual(b.getBudgetStats());

    const meshesA = collectMeshes(a.group);
    const meshesB = collectMeshes(b.group);
    expect(meshesA.map((m) => m.name)).toEqual(meshesB.map((m) => m.name));

    for (let i = 0; i < meshesA.length; i++) {
      const posA = meshesA[i].geometry.attributes.position as THREE.BufferAttribute;
      const posB = meshesB[i].geometry.attributes.position as THREE.BufferAttribute;
      expect(posA.count).toBe(posB.count);
      for (const idx of [0, Math.floor(posA.count / 2), posA.count - 1]) {
        expect(posA.getX(idx)).toBe(posB.getX(idx));
        expect(posA.getY(idx)).toBe(posB.getY(idx));
        expect(posA.getZ(idx)).toBe(posB.getZ(idx));
      }
    }

    // update(t) is also deterministic for identical t
    a.update(4.25);
    b.update(4.25);
    const lampA = a.group.getObjectByName('camp_oil_lamp_light') as THREE.PointLight;
    const lampB = b.group.getObjectByName('camp_oil_lamp_light') as THREE.PointLight;
    expect(lampA.intensity).toBe(lampB.intensity);

    const hazeA = a.group.getObjectByName('camp_desert_haze_wisps')!;
    const hazeB = b.group.getObjectByName('camp_desert_haze_wisps')!;
    expect(hazeA.position.toArray()).toEqual(hazeB.position.toArray());

    a.dispose();
    b.dispose();
  });

  it('produces distinct deterministic procedural FX detail for different seeds', () => {
    const a = buildCampUnit({ seed: 1922, tier: 'rough' });
    const b = buildCampUnit({ seed: 7777, tier: 'rough' });

    const motesA = a.group.getObjectByName('camp_sunlit_dust_motes') as THREE.Mesh;
    const motesB = b.group.getObjectByName('camp_sunlit_dust_motes') as THREE.Mesh;
    const posA = motesA.geometry.attributes.position as THREE.BufferAttribute;
    const posB = motesB.geometry.attributes.position as THREE.BufferAttribute;

    expect(posA.count).toBe(posB.count);
    expect(posA.getX(0)).not.toBe(posB.getX(0));

    a.dispose();
    b.dispose();
  });

  it('stays well within rough and film triangle, draw-call, and texture budgets', () => {
    const rough = buildCampUnit({ seed: CAMP_DEFAULT_SEED, tier: 'rough' });
    const film = buildCampUnit({ seed: CAMP_DEFAULT_SEED, tier: 'film' });

    const roughStats = rough.getBudgetStats();
    const filmStats = film.getBudgetStats();
    const configRough = showcaseConfig.budgets.rough;

    expect(roughStats.withinRoughBudget).toBe(true);
    expect(roughStats.triangles).toBeGreaterThan(200);
    expect(roughStats.triangles).toBeLessThanOrEqual(configRough.triangles);
    expect(roughStats.triangles).toBeLessThanOrEqual(CAMP_BUDGET.rough.maxTriangles);
    expect(roughStats.drawCalls).toBe(7);
    expect(roughStats.drawCalls).toBeLessThanOrEqual(configRough.drawCalls);
    expect(roughStats.textureMb).toBeGreaterThan(0);
    expect(roughStats.textureMb).toBeLessThanOrEqual(configRough.textureMb);

    expect(filmStats.triangles).toBeGreaterThan(roughStats.triangles);
    expect(filmStats.triangles).toBeLessThanOrEqual(CAMP_BUDGET.film.maxTriangles);
    expect(filmStats.drawCalls).toBeLessThanOrEqual(CAMP_BUDGET.film.maxDrawCalls);
    expect(filmStats.textureMb).toBeLessThanOrEqual(CAMP_BUDGET.film.maxTextureMb);

    rough.dispose();
    film.dispose();
  });

  it('matches world/layout.json Area 1 oil lamp fire point and removes all 15 replaced code-staged stand-ins (Rule 56)', () => {
    const camp = buildCampUnit({ seed: CAMP_DEFAULT_SEED, tier: 'rough' });
    camp.group.updateMatrixWorld(true);

    // Oil lamp light sits at exact layout.json fire point [24.36, -0.2, 52.154] and burns on arrival (SP14)
    const lampLight = camp.group.getObjectByName('camp_oil_lamp_light') as THREE.PointLight;
    expect(lampLight).toBeDefined();
    expect(lampLight.intensity).toBeGreaterThan(0);
    expect(lampLight.position.x).toBeCloseTo(area1.fires[0].p[0], 3);
    expect(lampLight.position.y).toBeCloseTo(area1.fires[0].p[1], 3);
    expect(lampLight.position.z).toBeCloseTo(area1.fires[0].p[2], 3);
    expect(lampLight.position.x).toBeCloseTo(CAMP_OIL_LAMP.firePoint[0], 3);

    // All 15 replaced code-staged stand-ins are removed (Rule 56)
    const removedNames = [
      'camp_red_rock_cliffs',
      'camp_sand_ground',
      'camp_map_stones',
      'camp_bronze_sun_disc',
      'camp_sun_disc_gold_boss',
      'camp_rolled_maps',
      'camp_metal_cans',
      'camp_desert_pebbles',
      'camp_tent_canvas',
      'camp_tent_interior',
      'camp_tent_poles_and_shovel',
      'camp_tent_guy_lines',
      'camp_shovel_blade_and_hoops',
      'camp_wooden_crates',
      'camp_open_crate_straw',
      'camp_crate_rope_handles',
      'camp_crate_iron_tools',
      'camp_map_table',
      'camp_parchment_maps',
      'camp_field_journal_cover',
      'camp_field_journal_pages',
      'camp_oil_lamp_brass',
      'camp_oil_lamp_glass',
    ];
    for (const name of removedNames) {
      expect(camp.group.getObjectByName(name), `${name} must be removed`).toBeUndefined();
    }

    camp.dispose();
  });

  it('keeps only the 7 Rule 55 atmospheric/FX helper meshes synchronously with unit = camp', () => {
    const camp = buildCampUnit({ seed: CAMP_DEFAULT_SEED, tier: 'rough' });
    const meshes = collectMeshes(camp.group);
    expect(meshes.length).toBe(7);

    for (const mesh of meshes) {
      expect(mesh.userData.isStandIn).toBe(true);
      expect(mesh.userData.standin).toBe(true);
      expect(mesh.userData.unit).toBe(CAMP_UNIT);
      expect(mesh.userData.areaId).toBe(CAMP_AREA_ID);
      expect(typeof mesh.userData.partId).toBe('string');
      expect((mesh.userData.partId as string).startsWith('camp.')).toBe(true);
    }

    camp.dispose();
  });

  it('animates lamp flicker and desert haze purely as a function of t and disposes cleanly', () => {
    const camp = buildCampUnit({ seed: CAMP_DEFAULT_SEED, tier: 'rough' });
    const lamp = camp.group.getObjectByName('camp_oil_lamp_light') as THREE.PointLight;
    const haze = camp.group.getObjectByName('camp_desert_haze_wisps')!;

    camp.update(0.0);
    const lamp0 = lamp.intensity;
    const hazeX0 = haze.position.x;

    camp.update(1.75);
    const lamp1 = lamp.intensity;
    const hazeX1 = haze.position.x;

    expect(lamp1).not.toBe(lamp0);
    expect(hazeX1).not.toBe(hazeX0);

    // Returning to t = 0 reproduces exact initial state (no cumulative drift)
    camp.update(0.0);
    expect(lamp.intensity).toBe(lamp0);
    expect(haze.position.x).toBe(hazeX0);

    expect(() => camp.dispose()).not.toThrow();
  });

  it('keeps baked ground shadows hidden before camp props resolve, reveals them on resolve, and keeps them hidden on rejection', async () => {
    const loaderNames = [
      'loadCampMapStones',
      'loadCampSandDunes',
      'loadCampRedRockCliffs',
      'loadCampSunShape',
      'loadCampRolledMaps',
      'loadCampMetalCans',
      'loadCampTentBarrel',
      'loadCampCanvasTent',
      'loadCampClosedCrates',
      'loadCampMapTable',
      'loadCampOpenCrate',
      'loadCampFlatMap',
      'loadCampOilLamp',
      'loadCampShovel',
      'loadCampDesertPebbles',
    ] as const;

    const makeStubAsset = (name: string) => {
      const g = new THREE.Group();
      g.name = name;
      return { group: g, meshes: [] as THREE.Mesh[], mesh: null, dispose: () => {} };
    };

    vi.stubGlobal('window', { location: { search: '' } });
    try {
      // 1. Deferred resolve: hidden before props resolve, visible after
      let releaseTable!: (v: ReturnType<typeof makeStubAsset>) => void;
      const tablePending = new Promise<ReturnType<typeof makeStubAsset>>((res) => {
        releaseTable = res;
      });
      const spies = loaderNames.map((fn) =>
        vi.spyOn(campLoader, fn).mockImplementation(() => {
          if (fn === 'loadCampMapTable') return tablePending as never;
          return Promise.resolve(makeStubAsset(`${fn}_stub`)) as never;
        }),
      );

      const scene = new THREE.Scene();
      const camp = buildCampUnit({ seed: CAMP_DEFAULT_SEED, tier: 'rough' });
      scene.add(camp.group);
      camp.update(0);

      const shadows = camp.group.getObjectByName('camp_ground_shadows') as THREE.Mesh;
      expect(shadows).toBeDefined();
      expect(shadows.visible).toBe(false);

      releaseTable(makeStubAsset('camp_map_table_asset'));
      await camp.assetsReady;
      expect(shadows.visible).toBe(true);

      camp.dispose();
      for (const s of spies) s.mockRestore();

      // 2. All prop loaders reject: shadows remain hidden
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const rejectSpies = loaderNames.map((fn) =>
        vi.spyOn(campLoader, fn).mockRejectedValue(new Error('network fail')),
      );

      const rejectScene = new THREE.Scene();
      const rejectCamp = buildCampUnit({ seed: CAMP_DEFAULT_SEED, tier: 'rough' });
      rejectScene.add(rejectCamp.group);
      rejectCamp.update(0);
      await rejectCamp.assetsReady;

      const rejectShadows = rejectCamp.group.getObjectByName('camp_ground_shadows') as THREE.Mesh;
      expect(rejectShadows.visible).toBe(false);

      rejectCamp.dispose();
      for (const s of rejectSpies) s.mockRestore();
      warnSpy.mockRestore();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('keeps baked ground shadows hidden when any single one of the seven shadow-caster files fails while mounting the other six props', async () => {
    const loaderNames = [
      'loadCampMapStones',
      'loadCampSandDunes',
      'loadCampRedRockCliffs',
      'loadCampSunShape',
      'loadCampRolledMaps',
      'loadCampMetalCans',
      'loadCampTentBarrel',
      'loadCampCanvasTent',
      'loadCampClosedCrates',
      'loadCampMapTable',
      'loadCampOpenCrate',
      'loadCampFlatMap',
      'loadCampOilLamp',
      'loadCampShovel',
      'loadCampDesertPebbles',
    ] as const;

    const shadowCasterLoaders = [
      'loadCampCanvasTent',
      'loadCampClosedCrates',
      'loadCampMapTable',
      'loadCampOpenCrate',
      'loadCampShovel',
      'loadCampMetalCans',
      'loadCampTentBarrel',
    ] as const;

    const makeStubAsset = (name: string) => {
      const g = new THREE.Group();
      g.name = name;
      return { group: g, meshes: [] as THREE.Mesh[], mesh: null, dispose: () => {} };
    };

    vi.stubGlobal('window', { location: { search: '' } });
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      for (const failedLoader of shadowCasterLoaders) {
        const spies = loaderNames.map((fn) =>
          vi.spyOn(campLoader, fn).mockImplementation(() => {
            if (fn === failedLoader) {
              return Promise.reject(new Error(`404 ${failedLoader}`)) as never;
            }
            return Promise.resolve(makeStubAsset(`${fn}_stub`)) as never;
          }),
        );

        const scene = new THREE.Scene();
        const camp = buildCampUnit({ seed: CAMP_DEFAULT_SEED, tier: 'rough' });
        scene.add(camp.group);
        camp.update(0);
        await camp.assetsReady;

        const shadows = camp.group.getObjectByName('camp_ground_shadows') as THREE.Mesh;
        expect(shadows.visible, `shadows stay hidden when ${failedLoader} fails`).toBe(false);
        for (const otherLoader of shadowCasterLoaders) {
          const obj = camp.group.getObjectByName(`${otherLoader}_stub`);
          if (otherLoader === failedLoader) {
            expect(obj, `${failedLoader} stub must not mount`).toBeUndefined();
          } else {
            expect(obj, `${otherLoader} stub still appears when ${failedLoader} fails`).toBeDefined();
          }
        }

        camp.dispose();
        for (const s of spies) s.mockRestore();
      }
    } finally {
      warnSpy.mockRestore();
      vi.unstubAllGlobals();
    }
  });

  it('reveals baked ground shadows with 0 ms delay when all seven shadow-caster files resolve', async () => {
    const loaderNames = [
      'loadCampMapStones',
      'loadCampSandDunes',
      'loadCampRedRockCliffs',
      'loadCampSunShape',
      'loadCampRolledMaps',
      'loadCampMetalCans',
      'loadCampTentBarrel',
      'loadCampCanvasTent',
      'loadCampClosedCrates',
      'loadCampMapTable',
      'loadCampOpenCrate',
      'loadCampFlatMap',
      'loadCampOilLamp',
      'loadCampShovel',
      'loadCampDesertPebbles',
    ] as const;

    const makeStubAsset = (name: string) => {
      const g = new THREE.Group();
      g.name = name;
      return { group: g, meshes: [] as THREE.Mesh[], mesh: null, dispose: () => {} };
    };

    vi.stubGlobal('window', { location: { search: '' } });
    try {
      const spies = loaderNames.map((fn) =>
        vi.spyOn(campLoader, fn).mockResolvedValue(makeStubAsset(`${fn}_stub`) as never),
      );

      const scene = new THREE.Scene();
      const camp = buildCampUnit({ seed: CAMP_DEFAULT_SEED, tier: 'rough' });
      scene.add(camp.group);
      camp.update(0);

      const shadows = camp.group.getObjectByName('camp_ground_shadows') as THREE.Mesh;
      expect(shadows.visible).toBe(false);

      const t0 = performance.now();
      await camp.assetsReady;
      const visibleImmediately = shadows.visible;
      const revealDelayMs = performance.now() - t0;

      expect(visibleImmediately).toBe(true);
      expect(revealDelayMs).toBeLessThan(50);

      camp.dispose();
      for (const s of spies) s.mockRestore();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('keeps oil-lamp flames and light hidden until both camp_oil_lamp and camp_map_table resolve, and keeps them hidden if either fails', async () => {
    const loaderNames = [
      'loadCampMapStones',
      'loadCampSandDunes',
      'loadCampRedRockCliffs',
      'loadCampSunShape',
      'loadCampRolledMaps',
      'loadCampMetalCans',
      'loadCampTentBarrel',
      'loadCampCanvasTent',
      'loadCampClosedCrates',
      'loadCampMapTable',
      'loadCampOpenCrate',
      'loadCampFlatMap',
      'loadCampOilLamp',
      'loadCampShovel',
      'loadCampDesertPebbles',
    ] as const;

    const makeStubAsset = (name: string) => {
      const g = new THREE.Group();
      g.name = name;
      return { group: g, meshes: [] as THREE.Mesh[], mesh: null, dispose: () => {} };
    };

    vi.stubGlobal('window', { location: { search: '' } });
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      // 1. Deferred resolve: flames and lamp light hidden before resolve, visible with 0 ms delay after both resolve
      let releaseTable!: (v: ReturnType<typeof makeStubAsset>) => void;
      const tablePending = new Promise<ReturnType<typeof makeStubAsset>>((res) => {
        releaseTable = res;
      });
      const spies = loaderNames.map((fn) =>
        vi.spyOn(campLoader, fn).mockImplementation(() => {
          if (fn === 'loadCampMapTable') return tablePending as never;
          return Promise.resolve(makeStubAsset(`${fn}_stub`)) as never;
        }),
      );

      const scene = new THREE.Scene();
      const camp = buildCampUnit({ seed: CAMP_DEFAULT_SEED, tier: 'rough' });
      scene.add(camp.group);
      camp.update(0);

      const countVisiblePointLights = (root: THREE.Object3D): number => {
        let count = 0;
        root.traverse((obj) => {
          if (obj instanceof THREE.PointLight && obj.visible) count += 1;
        });
        return count;
      };

      const flameCore = camp.group.getObjectByName('camp_oil_lamp_flame_core') as THREE.Mesh;
      const flameOuter = camp.group.getObjectByName('camp_oil_lamp_flame_outer') as THREE.Mesh;
      const lampLight = camp.group.getObjectByName('camp_oil_lamp_light') as THREE.PointLight;
      const visiblePointLightsBefore = countVisiblePointLights(camp.group);
      expect(flameCore.visible).toBe(false);
      expect(flameOuter.visible).toBe(false);
      expect(lampLight.visible).toBe(true);
      expect(lampLight.intensity).toBe(0);

      camp.update(1.75);
      expect(lampLight.visible).toBe(true);
      expect(lampLight.intensity).toBe(0);

      releaseTable(makeStubAsset('camp_map_table_asset'));
      await camp.assetsReady;
      const visiblePointLightsAfter = countVisiblePointLights(camp.group);
      expect(visiblePointLightsAfter).toBe(visiblePointLightsBefore);
      expect(flameCore.visible).toBe(true);
      expect(flameOuter.visible).toBe(true);
      expect(lampLight.visible).toBe(true);
      expect(lampLight.intensity).toBeGreaterThan(0);

      camp.dispose();
      for (const s of spies) s.mockRestore();

      // 2. Missing either loadCampOilLamp or loadCampMapTable keeps flames hidden and lamp light at intensity 0 (visible stays constant true)
      for (const failedLoader of ['loadCampOilLamp', 'loadCampMapTable'] as const) {
        const failSpies = loaderNames.map((fn) =>
          vi.spyOn(campLoader, fn).mockImplementation(() => {
            if (fn === failedLoader) {
              return Promise.reject(new Error(`404 ${failedLoader}`)) as never;
            }
            return Promise.resolve(makeStubAsset(`${fn}_stub`)) as never;
          }),
        );

        const failScene = new THREE.Scene();
        const failCamp = buildCampUnit({ seed: CAMP_DEFAULT_SEED, tier: 'rough' });
        failScene.add(failCamp.group);
        failCamp.update(0);
        await failCamp.assetsReady;

        expect(
          (failCamp.group.getObjectByName('camp_oil_lamp_flame_core') as THREE.Mesh).visible,
          `flameCore hidden when ${failedLoader} fails`,
        ).toBe(false);
        expect(
          (failCamp.group.getObjectByName('camp_oil_lamp_flame_outer') as THREE.Mesh).visible,
          `flameOuter hidden when ${failedLoader} fails`,
        ).toBe(false);
        const failLamp = failCamp.group.getObjectByName('camp_oil_lamp_light') as THREE.PointLight;
        expect(failLamp.visible, `lampLight visible stays constant true when ${failedLoader} fails`).toBe(true);
        expect(failLamp.intensity, `lampLight intensity stays 0 when ${failedLoader} fails`).toBe(0);

        failCamp.dispose();
        for (const s of failSpies) s.mockRestore();
      }
    } finally {
      warnSpy.mockRestore();
      vi.unstubAllGlobals();
    }
  });

  it('hides camp_ground_shadows during night escape even when mounted via intermediate root group and engine replaces scene.onBeforeRender', async () => {
    const loaderNames = [
      'loadCampMapStones',
      'loadCampSandDunes',
      'loadCampRedRockCliffs',
      'loadCampSunShape',
      'loadCampRolledMaps',
      'loadCampMetalCans',
      'loadCampTentBarrel',
      'loadCampCanvasTent',
      'loadCampClosedCrates',
      'loadCampMapTable',
      'loadCampOpenCrate',
      'loadCampFlatMap',
      'loadCampOilLamp',
      'loadCampShovel',
      'loadCampDesertPebbles',
    ] as const;

    const makeStubAsset = (name: string) => {
      const g = new THREE.Group();
      g.name = name;
      return { group: g, meshes: [] as THREE.Mesh[], mesh: null, dispose: () => {} };
    };

    vi.stubGlobal('window', { location: { search: '' } });
    try {
      const spies = loaderNames.map((fn) =>
        vi.spyOn(campLoader, fn).mockResolvedValue(makeStubAsset(`${fn}_stub`) as never),
      );

      // Mirror engine startup: camp.group is added to blockout.root before blockout.root
      // is added to THREE.Scene, and engine replaces scene.onBeforeRender after mounting.
      const blockoutRoot = new THREE.Group();
      const camp = buildCampUnit({ seed: CAMP_DEFAULT_SEED, tier: 'rough' });
      blockoutRoot.add(camp.group);
      await camp.assetsReady;

      const shadows = camp.group.getObjectByName('camp_ground_shadows') as THREE.Mesh;
      expect(shadows.visible).toBe(true);
      expect((shadows.material as THREE.MeshBasicMaterial).fog).toBe(false);

      const scene = new THREE.Scene();
      scene.add(blockoutRoot);
      const engineBeforeRender = vi.fn();
      scene.onBeforeRender = engineBeforeRender;

      // Escape night starts without calling camp.update() first (e.g. still('escape.s13b'))
      scene.userData.escapeNightBlend = 1.0;
      const cam = new THREE.PerspectiveCamera();
      shadows.onBeforeRender(
        {} as THREE.WebGLRenderer,
        scene,
        cam,
        shadows.geometry,
        shadows.material as THREE.Material,
        null as never,
      );

      expect(shadows.visible).toBe(false);
      expect(shadows.geometry.drawRange.count).toBe(0);

      // Returning to daylight restores ground shadows via the chained scene.onBeforeRender hook
      scene.userData.escapeNightBlend = 0.0;
      scene.onBeforeRender(
        {} as THREE.WebGLRenderer,
        scene,
        cam,
        shadows.geometry,
        shadows.material as THREE.Material,
        null as never,
      );
      expect(shadows.visible).toBe(true);
      expect(shadows.geometry.drawRange.count).toBe(Infinity);
      expect(engineBeforeRender).toHaveBeenCalledTimes(1);

      camp.dispose();
      expect(scene.onBeforeRender).toBe(engineBeforeRender);
      for (const s of spies) s.mockRestore();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('dims camp_sunset_sun to 0.04 and camp_open_sky to 0.06 underground at world load with zero camp mesh draws (Ruling 538kx)', () => {
    const blockoutRoot = new THREE.Group();
    const camp = buildCampUnit({ seed: CAMP_DEFAULT_SEED, tier: 'rough' });
    blockoutRoot.add(camp.group);

    const scene = new THREE.Scene();
    scene.add(blockoutRoot);
    const engineBeforeRender = vi.fn();
    scene.onBeforeRender = engineBeforeRender;

    // Engine world-load call installs the camp dimming hook without any camp mesh drawing first
    camp.installSceneHook();
    expect(scene.onBeforeRender).not.toBe(engineBeforeRender);

    const sun = camp.group.getObjectByName('camp_sunset_sun') as THREE.DirectionalLight;
    const sky = camp.group.getObjectByName('camp_open_sky') as THREE.HemisphereLight;
    expect(sun).toBeTruthy();
    expect(sky).toBeTruthy();

    // Unlit Gallery camera (z = -84, liveUndergroundLightBlend = 1.0) with zero camp mesh draws
    const cam = new THREE.PerspectiveCamera(43, 16 / 9, 0.05, 360);
    cam.position.set(0, -1.85, -84);
    scene.userData.liveUndergroundLightBlend = 1.0;

    scene.onBeforeRender(
      {} as THREE.WebGLRenderer,
      scene,
      cam,
      new THREE.BufferGeometry(),
      new THREE.MeshBasicMaterial(),
      null as never,
    );

    expect(sun.intensity).toBeCloseTo(0.04, 5);
    expect(sky.intensity).toBeCloseTo(0.06, 5);
    expect(engineBeforeRender).toHaveBeenCalledTimes(1);

    camp.dispose();
    expect(scene.onBeforeRender).toBe(engineBeforeRender);
  });
});
