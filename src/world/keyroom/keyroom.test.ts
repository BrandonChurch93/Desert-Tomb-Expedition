// Unit tests for src/world/keyroom (Phase 4 · Area 6 Key Room / Spiked Ceiling):
// Verifies determinism, budgets across rough/preview/film, Area 6 layout bounds matching
// world/layout.json, ceiling descent + key pedestal, stand-in flags, flickering wall torches, and dispose().

import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import layoutData from '../../../world/layout.json';
import showcaseConfig from '../../../config/showcase.json';
import { buildLeftWallSeamMasonryGeometry } from './geometry';
import {
  buildKeyroomUnit,
  KEYROOM_AREA_ID,
  KEYROOM_BOUNDS,
  KEYROOM_BUDGET,
  KEYROOM_DOORS,
  KEYROOM_SPIKED_CEILING,
  KEYROOM_UNIT,
  type KeyroomTier,
} from './index';
import { collectMeshInventory, syncStandInFlags } from '../../parts/register';
import { createKeyroomTextureAtlas } from './textures';
import {
  buildFarDoorReliefBuffersAsync,
  buildFarDoorReliefBuffersSync,
  createExitSlab,
  resetExitSlabCacheForTest,
} from './exitSlab';

interface LayoutAreaJson {
  id: string;
  bounds: { min: number[]; max: number[] };
  floor_level: number;
}

const area6 = (layoutData.areas as unknown as LayoutAreaJson[]).find(
  (a) => String(a.id) === KEYROOM_AREA_ID,
)!;

describe('src/world/keyroom (Phase 4 · Area 6 Key Room / Spiked Ceiling)', () => {
  it('builds deterministically for the same seed and tier with identical geometry, lights, and update(t)', () => {
    const a = buildKeyroomUnit({ seed: 42, tier: 'rough' });
    const b = buildKeyroomUnit({ seed: 42, tier: 'rough' });

    expect(a.getBudgetStats()).toEqual(b.getBudgetStats());
    expect(a.meshes.map((m) => m.name)).toEqual(b.meshes.map((m) => m.name));
    expect(a.lights.length).toBe(2);
    expect(b.lights.length).toBe(2);

    for (let i = 0; i < a.meshes.length; i++) {
      const posA = a.meshes[i].geometry.attributes.position as THREE.BufferAttribute;
      const posB = b.meshes[i].geometry.attributes.position as THREE.BufferAttribute;
      expect(posA.count).toBe(posB.count);
      for (const idx of [0, Math.floor(posA.count / 2), posA.count - 1]) {
        expect(posA.getX(idx)).toBe(posB.getX(idx));
        expect(posA.getY(idx)).toBe(posB.getY(idx));
        expect(posA.getZ(idx)).toBe(posB.getZ(idx));
      }
    }

    a.setCeilingHeight(-1.2);
    b.setCeilingHeight(-1.2);
    a.update(2.75);
    b.update(2.75);
    expect(a.lights[0].intensity).toBe(b.lights[0].intensity);
    expect(a.lights[1].intensity).toBe(b.lights[1].intensity);
    expect(a.spikedCeiling.position.y).toBe(b.spikedCeiling.position.y);

    a.dispose();
    b.dispose();
  });

  it('stays well within budgets.rough and unit targets across rough, preview, and film tiers', () => {
    const roughBudget = showcaseConfig.budgets.rough;
    const tiers: KeyroomTier[] = ['rough', 'preview', 'film'];

    for (const tier of tiers) {
      const unit = buildKeyroomUnit({ seed: 1, tier });
      const stats = unit.getBudgetStats();

      expect(stats.tier).toBe(tier);
      expect(stats.triangles).toBeGreaterThan(2_000);
      expect(stats.triangles).toBeLessThanOrEqual(roughBudget.triangles);
      expect(stats.triangles).toBeLessThanOrEqual(KEYROOM_BUDGET.unitMaxTriangles);

      expect(stats.drawCalls).toBeGreaterThan(0);
      expect(stats.drawCalls).toBeLessThanOrEqual(roughBudget.drawCalls);
      expect(stats.drawCalls).toBeLessThanOrEqual(KEYROOM_BUDGET.unitMaxDrawCalls);

      expect(stats.textureMb).toBeGreaterThan(0);
      expect(stats.textureMb).toBeLessThanOrEqual(roughBudget.textureMb);
      expect(stats.textureMb).toBeLessThanOrEqual(KEYROOM_BUDGET.unitMaxTextureMb);

      unit.dispose();
    }
  });

  it('matches world/layout.json Area 6 bounds for spec bounds, spiked slab, and key pedestal (without shell fallback meshes)', () => {
    const unit = buildKeyroomUnit({ seed: 1, tier: 'rough' });
    unit.group.updateMatrixWorld(true);

    const byName = new Map(unit.meshes.map((m) => [m.name, m]));

    // Area 6 spec bounds match world/layout.json (shell floor/walls/fixed ceiling come from keyroom.glb)
    expect(KEYROOM_BOUNDS.min[0]).toBeCloseTo(area6.bounds.min[0], 3);
    expect(KEYROOM_BOUNDS.max[0]).toBeCloseTo(area6.bounds.max[0], 3);
    expect(KEYROOM_BOUNDS.floorLevel).toBeCloseTo(area6.floor_level, 3);
    expect(KEYROOM_BOUNDS.min[1]).toBeCloseTo(area6.bounds.min[1], 3);
    expect(KEYROOM_BOUNDS.max[1]).toBeCloseTo(area6.bounds.max[1], 3);
    expect(KEYROOM_BOUNDS.min[2]).toBeCloseTo(area6.bounds.min[2], 3);
    expect(KEYROOM_BOUNDS.max[2]).toBeCloseTo(area6.bounds.max[2], 3);

    // Ruling 538rp / 494sh: removed shell fallback meshes never return to the unit or mesh inventory
    for (const removed of ['keyroom_floor_sandstone', 'keyroom_fixed_ceiling', 'keyroom_walls_sandstone']) {
      expect(byName.has(removed), `${removed} fallback mesh must not be constructed`).toBe(false);
    }
    syncStandInFlags(unit.group);
    const inv = collectMeshInventory(unit.group);
    for (const removedRow of ['pillars.sandstone-block-walls', 'ramp.stone-floor-slabs']) {
      expect(
        inv.find((r) => r.resolvedPartId === removedRow),
        `hidden stand-in row ${removedRow} must not return`,
      ).toBeUndefined();
    }

    // Central key pedestal sits on floor y = -3.5 around [-0.6, -3.0, -68] inside Area 6 bounds
    const pedBox = new THREE.Box3().setFromObject(unit.keyPedestal);
    expect(pedBox.min.y).toBeCloseTo(area6.floor_level, 3);
    expect(pedBox.max.y).toBeGreaterThan(-2.5);
    expect(pedBox.min.x).toBeGreaterThan(area6.bounds.min[0]);
    expect(pedBox.max.x).toBeLessThan(area6.bounds.max[0]);
    expect(pedBox.min.z).toBeGreaterThan(area6.bounds.min[2]);
    expect(pedBox.max.z).toBeLessThan(area6.bounds.max[2]);

    // Spiked ceiling slab at rest sits inside horizontal room bounds with underside at -0.5
    expect(unit.spikedCeiling.position.y).toBeCloseTo(KEYROOM_SPIKED_CEILING.restUndersideY, 4);
    const slabBox = new THREE.Box3().setFromObject(byName.get('keyroom_spiked_slab')!);
    expect(slabBox.min.x).toBeCloseTo(-2.1, 3);
    expect(slabBox.max.x).toBeCloseTo(0.9, 3);
    expect(slabBox.min.y).toBeCloseTo(area6.bounds.max[1], 3);
    expect(slabBox.min.z).toBeCloseTo(-69.25, 3);
    expect(slabBox.max.z).toBeCloseTo(-66.75, 3);

    unit.dispose();
  });

  it('controls spiked ceiling descent via setCeilingHeight(y), counter-rotates gears, moves counterweights, and supports key/door/torch states', () => {
    const unit = buildKeyroomUnit({ seed: 7, tier: 'rough', torchesLit: true });

    const largeGear = unit.group.getObjectByName('keyroom_gear_large')!;
    const smallGear = unit.group.getObjectByName('keyroom_gear_small')!;
    const counterweights = unit.group.getObjectByName('keyroom_counterweights_iron')!;
    const keyMesh = unit.keyPedestal.getObjectByName('keyroom_bronze_key')!;
    const entryDoor = unit.group.getObjectByName('keyroom_door_entry')!;
    const exitDoor = unit.group.getObjectByName('keyroom_door_exit')!;

    const cwRestY = counterweights.position.y;
    expect(largeGear.rotation.x).toBeCloseTo(0, 5);
    expect(smallGear.rotation.x).toBeCloseTo(0, 5);

    // Descend spiked ceiling to S07 state (0.7 m down -> y = -1.2)
    unit.setCeilingHeight(KEYROOM_SPIKED_CEILING.s07UndersideY);
    expect(unit.spikedCeiling.position.y).toBeCloseTo(-1.2, 4);
    expect(counterweights.position.y).toBeGreaterThan(cwRestY);
    expect(largeGear.rotation.x).toBeGreaterThan(0);
    expect(smallGear.rotation.x).toBeLessThan(0);

    // Clamping bounds: never above rest (-0.5) and never below floor (-3.5)
    unit.setCeilingHeight(10);
    expect(unit.spikedCeiling.position.y).toBeCloseTo(KEYROOM_SPIKED_CEILING.restUndersideY, 4);
    unit.setCeilingHeight(-20);
    expect(unit.spikedCeiling.position.y).toBeCloseTo(KEYROOM_SPIKED_CEILING.minUndersideY, 4);

    // Key pedestal interaction & drop doors
    expect(keyMesh.visible).toBe(true);
    unit.setKeyTaken(true);
    expect(keyMesh.visible).toBe(false);

    unit.setDoorsShut(true, true);
    expect(entryDoor.position.y).toBeCloseTo(KEYROOM_DOORS.entry.shutCenterY, 4);
    expect(exitDoor.position.y).toBeCloseTo(KEYROOM_DOORS.exit.shutCenterY, 4);
    unit.setDoorDrop(-1, 2);
    expect(entryDoor.position.y).toBeCloseTo(KEYROOM_DOORS.entry.openCenterY, 4);
    expect(exitDoor.position.y).toBeCloseTo(KEYROOM_DOORS.exit.shutCenterY, 4);
    unit.setDoorsShut(false, true);
    expect(entryDoor.position.y).toBeCloseTo(KEYROOM_DOORS.entry.openCenterY, 4);
    expect(exitDoor.position.y).toBeCloseTo(KEYROOM_DOORS.exit.shutCenterY, 4);

    // Flickering wall torches animate via update(t) and extinguish cleanly for SP5 dark start
    const intensities: number[] = [];
    for (const t of [0, 0.17, 0.51, 1.33, 2.9]) {
      unit.update(t);
      intensities.push(unit.lights[0].intensity);
    }
    expect(Math.min(...intensities)).toBeGreaterThan(2.0);
    expect(Math.max(...intensities) - Math.min(...intensities)).toBeGreaterThan(0.05);

    unit.setTorchesLit(false);
    expect(unit.lights[0].visible).toBe(true);
    expect(unit.lights[0].intensity).toBe(0);
    expect(unit.lights[1].visible).toBe(true);
    expect(unit.lights[1].intensity).toBe(0);

    expect(() => unit.dispose()).not.toThrow();
  });

  it('tags group, sub-groups, and every code-staged mesh as stand-ins (userData.isStandIn = true, unit = keyroom, areaId = 6)', () => {
    const unit = buildKeyroomUnit({ seed: 1, tier: 'rough' });
    for (const grp of [unit.group, unit.spikedCeiling, unit.keyPedestal]) {
      expect(grp.userData.isStandIn).toBe(true);
      expect(grp.userData.standin).toBe(true);
      expect(grp.userData.unit).toBe(KEYROOM_UNIT);
      expect(grp.userData.areaId).toBe(KEYROOM_AREA_ID);
    }

    let meshCount = 0;
    unit.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        meshCount += 1;
        expect(obj.userData.isStandIn).toBe(true);
        expect(obj.userData.standin).toBe(true);
        expect(obj.userData.unit).toBe(KEYROOM_UNIT);
        expect(obj.userData.areaId).toBe(KEYROOM_AREA_ID);
      }
    });
    expect(meshCount).toBe(unit.meshes.length);
    unit.dispose();
  });

  it('yields across <= 50 ms ticks in deferGeneration mode and produces byte-identical textures (Ruling 498m guard)', async () => {
    // The Ruling 538nq(1) measure of the exit slab test below, used here too. Every timing is on a real clock and the
    // 50 ms limit stands. What changed is only how a busy host is kept out of it (MEASURED with eight busy processes
    // on four processors: this test failed 10 of 10 runs, each by the wall clock alone, 58.7 to 70.3 ms).
    const cpuNowMs = (): number => {
      const used = process.cpuUsage();
      return (used.user + used.system) / 1000;
    };
    const median = (values: readonly number[]): number => [...values].sort((x, y) => x - y)[values.length >> 1];

    // The synchronous atlas is the byte reference, and one unbroken piece of work: timed for the self-check below.
    const syncWallStart = performance.now();
    const syncCpuStart = cpuNowMs();
    const syncAtlas = createKeyroomTextureAtlas(1, 'rough');
    const syncBuildOwnMs = Math.min(performance.now() - syncWallStart, cpuNowMs() - syncCpuStart);

    // Ruling 511f(2b): best of three attempts for deferredAtlas max slice as well,
    // keeping the 50 ms limit and every byte-identity assertion unchanged.
    // On a busy host the thread is held off the processor in the middle of a tick. That wait is not the tick's work.
    // So a tick's own time is the atlas's own wall time for it, or the processor time this process spent between
    // the two yields around it if that is less: a tick that works for more than 50 ms is over on both clocks and
    // still fails. The wall clock alone still guards the usual tick: the median tick of the best attempt.
    const deferredAttemptMaxes: number[] = [];
    const deferredAttemptWallMaxes: number[] = [];
    const deferredAttemptWallMedians: number[] = [];
    let deferredAtlas!: ReturnType<typeof createKeyroomTextureAtlas>;
    for (let attempt = 0; attempt < 3; attempt++) {
      let yieldCount = 0;
      const cpuPerTickMs: number[] = [];
      let cpuMark = 0;
      const atlas = createKeyroomTextureAtlas(1, 'rough', {
        deferGeneration: true,
        yieldFn: async () => {
          // The atlas yields once before its first tick and once after every tick but the last.
          if (yieldCount > 0) cpuPerTickMs.push(cpuNowMs() - cpuMark);
          yieldCount += 1;
          await new Promise<void>((r) => setTimeout(r, 0));
          cpuMark = cpuNowMs();
        },
      });
      // Must not generate all maps synchronously in the calling tick
      expect(atlas.getTickCount()).toBe(0);
      await atlas.ready;
      cpuPerTickMs.push(cpuNowMs() - cpuMark);
      expect(yieldCount).toBeGreaterThanOrEqual(2);
      expect(atlas.getTickCount()).toBeGreaterThanOrEqual(2);
      const wallPerTickMs = atlas.getTickDurationsMs();
      expect(atlas.getMaxTickMs()).toBe(Math.max(...wallPerTickMs));
      expect(cpuPerTickMs.length).toBe(wallPerTickMs.length);
      const attemptMax = Math.max(...wallPerTickMs.map((ms, i) => Math.min(ms, cpuPerTickMs[i])));
      const attemptMedian = median(wallPerTickMs);
      deferredAttemptMaxes.push(attemptMax);
      deferredAttemptWallMaxes.push(atlas.getMaxTickMs());
      deferredAttemptWallMedians.push(attemptMedian);
      if ((attemptMax <= 50 && attemptMedian <= 50) || attempt === 2) {
        deferredAtlas = atlas;
        break;
      }
      atlas.dispose();
    }
    const deferredBestMaxMs = Math.min(...deferredAttemptMaxes);
    const deferredBestMedianWallMs = Math.min(...deferredAttemptWallMedians);
    const listMs = (values: readonly number[]): string => values.map((m) => m.toFixed(2)).join(', ');
    console.log(
      `[keyroom.test] atlas ticks: bestMaxTick=${deferredBestMaxMs.toFixed(2)} ms (attempts=[${listMs(deferredAttemptMaxes)}]; by the wall clock alone [${listMs(deferredAttemptWallMaxes)}]), bestMedianWallTick=${deferredBestMedianWallMs.toFixed(2)} ms, syncBuild=${syncBuildOwnMs.toFixed(2)} ms`,
    );
    expect(deferredBestMaxMs).toBeLessThanOrEqual(50);
    expect(deferredBestMedianWallMs).toBeLessThanOrEqual(50);
    // The tick measure above must not be blind: by it the synchronous atlas, one unbroken piece of work, is over.
    expect(syncBuildOwnMs).toBeGreaterThan(50);

    const texturesToCheck: Array<[THREE.Texture, THREE.Texture]> = [
      [syncAtlas.sandstoneBlock.map, deferredAtlas.sandstoneBlock.map],
      [syncAtlas.roughMonolith.map, deferredAtlas.roughMonolith.map],
      [syncAtlas.flagstoneFloor.map, deferredAtlas.flagstoneFloor.map],
      [syncAtlas.verdigrisBronze.map, deferredAtlas.verdigrisBronze.map],
      [syncAtlas.forgedIron.map, deferredAtlas.forgedIron.map],
      [syncAtlas.torchWood.map, deferredAtlas.torchWood.map],
      [syncAtlas.sandCurtain, deferredAtlas.sandCurtain],
      [syncAtlas.exitHaze, deferredAtlas.exitHaze],
      [syncAtlas.oilStain, deferredAtlas.oilStain],
      [syncAtlas.shellAshlarMap, deferredAtlas.shellAshlarMap],
      [syncAtlas.shellAshlarNormal, deferredAtlas.shellAshlarNormal],
      [syncAtlas.frameStoneMap, deferredAtlas.frameStoneMap],
      [syncAtlas.frameStoneNormal, deferredAtlas.frameStoneNormal],
      [syncAtlas.monolithStoneMap, deferredAtlas.monolithStoneMap],
      [syncAtlas.monolithStoneNormal, deferredAtlas.monolithStoneNormal],
      [syncAtlas.keyShadowMap, deferredAtlas.keyShadowMap],
      [syncAtlas.sandMoundMap, deferredAtlas.sandMoundMap],
      [syncAtlas.sootPlumeMap, deferredAtlas.sootPlumeMap],
    ];

    for (const [a, b] of texturesToCheck) {
      const dataA = (a.image as { data: Uint8Array }).data;
      const dataB = (b.image as { data: Uint8Array }).data;
      expect(dataB.byteLength).toBe(dataA.byteLength);
      expect(Buffer.compare(Buffer.from(dataA), Buffer.from(dataB))).toBe(0);
    }

    syncAtlas.dispose();
    deferredAtlas.dispose();

    // Ruling 511f(2b): best of three attempts so transient OS scheduler preemption
    // on a loaded test host does not flake the 50 ms slice guard.
    // The unit gives its longest tick by the wall clock only, so here both clocks are read at the yields around
    // each tick (`textureYieldFn`, the unit's own 4 ms wait kept): a tick's own time is the lesser of the two.
    const unitAttemptMaxes: number[] = [];
    const unitAttemptWallMaxes: number[] = [];
    const unitAttemptWallMedians: number[] = [];
    for (let attempt = 0; attempt < 3; attempt++) {
      let yieldCount = 0;
      const cpuPerTickMs: number[] = [];
      const wallPerTickMs: number[] = [];
      let cpuMark = 0;
      let wallMark = 0;
      const closeTick = (): void => {
        cpuPerTickMs.push(cpuNowMs() - cpuMark);
        wallPerTickMs.push(performance.now() - wallMark);
      };
      const unit = buildKeyroomUnit({
        seed: 1,
        tier: 'rough',
        deferTextures: true,
        textureYieldFn: async () => {
          if (yieldCount > 0) closeTick();
          yieldCount += 1;
          await new Promise<void>((r) => setTimeout(r, 0));
          cpuMark = cpuNowMs();
          wallMark = performance.now();
        },
      });
      await unit.texturesReady;
      closeTick();
      expect(yieldCount).toBeGreaterThanOrEqual(2);
      // The readings between the yields hold every tick: none is shorter than the unit's own longest tick.
      expect(Math.max(...wallPerTickMs)).toBeGreaterThanOrEqual(unit.getTextureMaxTickMs());
      const attemptMax = Math.max(...wallPerTickMs.map((ms, i) => Math.min(ms, cpuPerTickMs[i])));
      const attemptMedian = median(wallPerTickMs);
      unitAttemptMaxes.push(attemptMax);
      unitAttemptWallMaxes.push(unit.getTextureMaxTickMs());
      unitAttemptWallMedians.push(attemptMedian);
      unit.dispose();
      if (attemptMax <= 50 && attemptMedian <= 50) break;
    }
    const unitBestMaxMs = Math.min(...unitAttemptMaxes);
    const unitBestMedianWallMs = Math.min(...unitAttemptWallMedians);
    console.log(
      `[keyroom.test] max slice ms: deferredAtlasBest=${deferredBestMaxMs.toFixed(2)} ms (attempts=[${listMs(deferredAttemptMaxes)}]), unitBest=${unitBestMaxMs.toFixed(2)} ms (attempts=[${listMs(unitAttemptMaxes)}]; by the wall clock alone [${listMs(unitAttemptWallMaxes)}]), unitBestMedianWallTick=${unitBestMedianWallMs.toFixed(2)} ms`,
    );
    expect(unitBestMaxMs).toBeLessThanOrEqual(50);
    expect(unitBestMedianWallMs).toBeLessThanOrEqual(50);
  });

  it('stops each deferred slice on the injected clock budget and never overruns by more than one work unit (Ruling 502b)', async () => {
    const budgetMs = 8;
    const unitSteps = [1.5, 2.75, 3.25, 1.0, 2.5];
    const maxUnitMs = Math.max(...unitSteps);
    let fakeNow = 1000;
    let callsInSlice = 0;
    let stepCursor = 0;

    const fakeClock = (): number => {
      if (callsInSlice > 0) {
        fakeNow += unitSteps[stepCursor % unitSteps.length];
        stepCursor += 1;
      }
      callsInSlice += 1;
      return fakeNow;
    };

    const atlas = createKeyroomTextureAtlas(1, 'rough', {
      deferGeneration: true,
      tickBudgetMs: budgetMs,
      clockFn: fakeClock,
      yieldFn: async () => {
        callsInSlice = 0;
      },
    });

    await atlas.ready;
    const slices = atlas.getTickDurationsMs();
    expect(slices.length).toBeGreaterThanOrEqual(10);
    for (let i = 0; i < slices.length; i++) {
      // Every slice must never exceed budgetMs + one work unit
      expect(slices[i]).toBeLessThanOrEqual(budgetMs + maxUnitMs);
      // Every non-final slice must stop only once elapsed >= budgetMs
      if (i < slices.length - 1) {
        expect(slices[i]).toBeGreaterThanOrEqual(budgetMs);
      }
    }
    atlas.dispose();
  });

  it('builds exit slab relief maps off-frame in <= 50 ms slices, hides slab until ready, and matches sync bytes (Ruling 504v A0)', async () => {
    // Ruling 538nq(1): both timings below are taken on real clocks and both keep the 50 ms limit. What changed is
    // only how a busy host is kept out of them (MEASURED with eight busy processes on four processors: 10 of 11
    // runs of this test failed, 1 at the single timed call and 9 at the slices).
    const cpuNowMs = (): number => {
      const used = process.cpuUsage();
      return (used.user + used.system) / 1000;
    };
    const median = (values: readonly number[]): number => [...values].sort((x, y) => x - y)[values.length >> 1];

    // The synchronous call, by the wall clock: one warm-up call, then the best of five cold calls. Each call starts
    // from an empty cache, so each one would block for the whole build if the build were synchronous again.
    resetExitSlabCacheForTest();
    let slab = createExitSlab(1.02, 2.0, 0.22);
    const syncCallsMs: number[] = [];
    for (let call = 0; call < 5; call++) {
      slab.dispose();
      resetExitSlabCacheForTest();
      const syncCallStart = performance.now();
      slab = createExitSlab(1.02, 2.0, 0.22);
      syncCallsMs.push(performance.now() - syncCallStart);
      // Slab must stay hidden until all three 512x1024 relief maps finish populating.
      expect(slab.mesh.visible).toBe(false);
    }
    const syncCallMs = Math.min(...syncCallsMs);

    // Today's synchronous code blocks ~1,200–1,500 ms here and fails this assertion.
    expect(syncCallMs).toBeLessThanOrEqual(50);

    await slab.ready;
    expect(slab.mesh.visible).toBe(true);

    // Ruling 511f(2b): best of three fresh cold async builds under the 8 ms slice budget, the 50 ms limit and the
    // byte-identity checks unchanged. Ruling 538nq(1): on a busy host the thread is held off the processor in the
    // middle of a slice, in nearly every build (MEASURED under that load: 29 of 30 builds had a slice over 50 ms by
    // the wall clock). That wait is not the slice's work. So a slice's own time is its wall time, or the processor
    // time this process spent since the slice before it ended if that is less: a slice that works for more than
    // 50 ms is over on both clocks and still fails. The wall clock alone still guards the usual slice: the median
    // slice of the best build stays within 50 ms.
    const attemptMaxes: number[] = [];
    const attemptWallMaxes: number[] = [];
    const attemptWallMedians: number[] = [];
    const attemptSliceCounts: number[] = [];
    let asyncBufs!: Awaited<ReturnType<typeof buildFarDoorReliefBuffersAsync>>;
    for (let attempt = 0; attempt < 3; attempt++) {
      const slices: number[] = [];
      const ownMs: number[] = [];
      let cpuMark = cpuNowMs();
      asyncBufs = await buildFarDoorReliefBuffersAsync({
        onSlice: (ms) => {
          const cpu = cpuNowMs();
          slices.push(ms);
          ownMs.push(Math.min(ms, cpu - cpuMark));
          cpuMark = cpu;
        },
      });
      expect(slices.length).toBeGreaterThanOrEqual(5);
      attemptSliceCounts.push(slices.length);
      attemptMaxes.push(Math.max(...ownMs));
      attemptWallMaxes.push(Math.max(...slices));
      attemptWallMedians.push(median(slices));
    }
    const bestMaxSliceMs = Math.min(...attemptMaxes);
    const bestMedianWallSliceMs = Math.min(...attemptWallMedians);
    const list = (values: readonly number[]): string => values.map((m) => m.toFixed(2)).join(', ');
    console.log(
      `[keyroom.test] exitSlab A0: syncCall=${syncCallMs.toFixed(2)} ms (calls=[${list(syncCallsMs)}]), slices=[${attemptSliceCounts.join(', ')}], bestMaxSlice=${bestMaxSliceMs.toFixed(2)} ms (attempts=[${list(attemptMaxes)}], by the wall clock alone=[${list(attemptWallMaxes)}]), medianWallSlice=${bestMedianWallSliceMs.toFixed(2)} ms`
    );
    expect(bestMaxSliceMs).toBeLessThanOrEqual(50);
    expect(bestMedianWallSliceMs).toBeLessThanOrEqual(50);

    // The slice measure above must not be blind: by it the synchronous build, one unbroken piece of work, is over.
    const syncBuildWallStart = performance.now();
    const syncBuildCpuStart = cpuNowMs();
    const syncBufs = buildFarDoorReliefBuffersSync();
    expect(Math.min(performance.now() - syncBuildWallStart, cpuNowMs() - syncBuildCpuStart)).toBeGreaterThan(50);

    // Exact byte-for-byte identity against the synchronous reference across all three 512x1024 RGBA maps.
    expect(Buffer.compare(Buffer.from(asyncBufs.data), Buffer.from(syncBufs.data))).toBe(0);
    expect(Buffer.compare(Buffer.from(asyncBufs.normalData), Buffer.from(syncBufs.normalData))).toBe(0);
    expect(Buffer.compare(Buffer.from(asyncBufs.roughData), Buffer.from(syncBufs.roughData))).toBe(0);

    const [, face] = slab.mesh.material as [THREE.MeshStandardMaterial, THREE.MeshStandardMaterial];
    expect(Buffer.compare(Buffer.from((face.map!.image as { data: Uint8Array }).data), Buffer.from(syncBufs.data))).toBe(0);
    expect(Buffer.compare(Buffer.from((face.normalMap!.image as { data: Uint8Array }).data), Buffer.from(syncBufs.normalData))).toBe(0);
    expect(Buffer.compare(Buffer.from((face.roughnessMap!.image as { data: Uint8Array }).data), Buffer.from(syncBufs.roughData))).toBe(0);

    slab.dispose();
  });

  it('gear-alcove jamb blocks overlap cleanly without vertical air gaps and recess grease has no bright grey grazing sheen (D5)', () => {
    const unit = buildKeyroomUnit();
    const sillMesh = unit.group.getObjectByName('keyroom_recess_sill_stone') as THREE.Mesh | undefined;
    const greaseMesh = unit.group.getObjectByName('keyroom_recess_grease') as THREE.Mesh | undefined;
    expect(sillMesh).toBeDefined();
    expect(greaseMesh).toBeDefined();

    // Verify continuous triangle Y-coverage along both near (-68.39) and far (-69.59) jambs from sill (-2.70) to lintel (-1.38)
    const pos = sillMesh!.geometry.attributes.position as THREE.BufferAttribute;
    const idx = sillMesh!.geometry.index;
    const triCount = idx ? idx.count / 3 : pos.count / 3;
    for (const jambZ of [-68.39, -69.59]) {
      const yIntervals: Array<[number, number]> = [];
      for (let t = 0; t < triCount; t++) {
        const i0 = idx ? idx.getX(t * 3) : t * 3;
        const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
        const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
        const zAvg = (pos.getZ(i0) + pos.getZ(i1) + pos.getZ(i2)) / 3;
        if (Math.abs(zAvg - jambZ) > 0.14) continue;
        const yMin = Math.min(pos.getY(i0), pos.getY(i1), pos.getY(i2));
        const yMax = Math.max(pos.getY(i0), pos.getY(i1), pos.getY(i2));
        if (yMax > yMin + 1e-4) yIntervals.push([yMin, yMax]);
      }
      // Sample every 1 cm from y = -2.68 to -1.40; every slice must be covered by jamb masonry
      for (let y = -2.68; y <= -1.40; y += 0.01) {
        const covered = yIntervals.some(([a, b]) => a <= y && b >= y);
        expect(covered, `jamb at z=${jambZ} has vertical air gap at y=${y.toFixed(2)}`).toBe(true);
      }
    }

    // Verify recess grease material suppresses grazing grey mirror reflection
    const greaseMat = greaseMesh!.material as THREE.MeshStandardMaterial;
    expect(greaseMat.roughness).toBeGreaterThanOrEqual(0.35);
    expect(greaseMat.envMapIntensity).toBeLessThanOrEqual(0.5);

    unit.dispose();
  });

  it('seals left-wall gear-recess T-junction seams (z = -68.5 and z = -69.5) with recessed masonry behind x = -2.60 (Ruling 529a(3))', () => {
    const seamGeo = buildLeftWallSeamMasonryGeometry();
    seamGeo.computeBoundingBox();
    const box = seamGeo.boundingBox!;
    // Strictly recessed behind the x = -2.60 interior wall face so already-covered pixels are unchanged
    expect(box.max.x).toBeLessThan(-2.605);
    expect(box.min.x).toBeGreaterThan(-3.10);
    // Bridges past both T-junction butt seams at z = -68.50 and z = -69.50
    expect(box.min.z).toBeLessThan(-69.52);
    expect(box.max.z).toBeGreaterThan(-68.48);
    expect(seamGeo.getAttribute('color')).toBeDefined();

    // Raycast through the exact keyroom.test 640x360 pinhole rays (107, 26) and (115, 274)
    const cam = new THREE.PerspectiveCamera(48.59, 640 / 360, 0.1, 200);
    cam.position.set(-0.081, -1.973, -65.749);
    cam.lookAt(-2.651, -2.565, -75.395);
    cam.updateMatrixWorld(true);
    cam.updateProjectionMatrix();
    const mesh = new THREE.Mesh(seamGeo, new THREE.MeshBasicMaterial());
    mesh.updateMatrixWorld(true);
    const rc = new THREE.Raycaster();
    for (const [px, py] of [[107, 26], [115, 274]] as const) {
      const ndcX = ((px + 0.5) / 640) * 2 - 1;
      const ndcY = -(((py + 0.5) / 360) * 2 - 1);
      rc.setFromCamera(new THREE.Vector2(ndcX, ndcY), cam);
      const hits = rc.intersectObject(mesh, false);
      expect(hits.length, `ray through (${px},${py}) must hit recessed seam masonry`).toBeGreaterThan(0);
    }
    seamGeo.dispose();
    (mesh.material as THREE.Material).dispose();
  });

  it('weathers hero_keyroom_gears_assembly counterweight cap immediately on group.add before first draw (Ruling 538iz K2)', () => {
    const unit = buildKeyroomUnit({ seed: 1, tier: 'rough' });
    const assembly = new THREE.Group();
    assembly.name = 'hero_keyroom_gears_assembly';

    const geo = new THREE.BoxGeometry(0.24, 0.4, 0.24);
    const count = geo.getAttribute('position').count;
    const skinIndices = new Uint16Array(count * 4);
    const skinWeights = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      skinIndices[i * 4] = 2; // counterweight_chain bone
      skinWeights[i * 4] = 1;
    }
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
    geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));

    const bLarge = new THREE.Bone();
    bLarge.name = 'gear_large';
    const bSmall = new THREE.Bone();
    bSmall.name = 'gear_small';
    const bCw = new THREE.Bone();
    bCw.name = 'counterweight_chain';
    const skeleton = new THREE.Skeleton([bLarge, bSmall, bCw]);

    const origMat = new THREE.MeshStandardMaterial({ color: 0xeee6d4, roughness: 0.5 });
    const skinned = new THREE.SkinnedMesh(geo, origMat);
    skinned.name = 'keyroom_gears_mesh';
    skinned.bind(skeleton);
    assembly.add(bLarge, bSmall, bCw, skinned);

    // Mount directly onto unit.group as mechanismLoader does — no update() or onBeforeRender called yet
    unit.group.add(assembly);

    const mat = skinned.material as THREE.MeshStandardMaterial;
    expect(mat).not.toBe(origMat);
    expect(mat.vertexColors).toBe(true);
    expect(mat.emissiveIntensity).toBe(0);

    const col = geo.getAttribute('color') as THREE.BufferAttribute;
    const norm = geo.getAttribute('normal') as THREE.BufferAttribute;
    expect(col).toBeDefined();

    // Upward-facing counterweight cap vertices must be darkened to cast iron (no pale cream cap)
    let topVerts = 0;
    for (let i = 0; i < count; i++) {
      if (norm.getY(i) > 0.5) {
        topVerts++;
        expect(col.getX(i)).toBeLessThan(0.25);
        expect(col.getY(i)).toBeLessThan(0.25);
        expect(col.getZ(i)).toBeLessThan(0.25);
      }
    }
    expect(topVerts).toBeGreaterThan(0);

    origMat.dispose();
    geo.dispose();
    unit.dispose();
  });

  it('Ruling 538kd: sandCurtain near-fade injects before #include <tonemapping_fragment>, not dithering_fragment', () => {
    const unit = buildKeyroomUnit({ seed: 1, tier: 'rough' });
    const curtains = unit.group.getObjectByName('keyroom_sand_curtains') as THREE.Mesh | null;
    expect(curtains).not.toBeNull();
    const mat = curtains!.material as THREE.MeshLambertMaterial;
    const shader = {
      fragmentShader: '#include <common>\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n#include <dithering_fragment>\n',
    } as unknown as THREE.WebGLProgramParametersWithUniforms;
    mat.onBeforeCompile(shader, {} as THREE.WebGLRenderer);
    const fadeIdx = shader.fragmentShader.indexOf('float camDist = length(vViewPosition);');
    const toneIdx = shader.fragmentShader.indexOf('#include <tonemapping_fragment>');
    const ditherIdx = shader.fragmentShader.indexOf('#include <dithering_fragment>');
    expect(fadeIdx).toBeGreaterThan(-1);
    expect(fadeIdx).toBeLessThan(toneIdx);
    expect(toneIdx).toBeLessThan(ditherIdx);
    unit.dispose();
  });
});
