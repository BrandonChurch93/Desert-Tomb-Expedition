// Failing-first unit + live Door 2 hold tests for Ruling 538pa:
// In live play (when `sectionLoadRetry()` is set), a refused Pillars/Treasury Blender asset read
// must keep retrying without end via `loadSection('pillars_treasury', ...)`, never draw code-made
// fallbacks in Hall of Pillars or Side Treasury, and keep Door 2 (`door2_pillars_arch`) shut and solid.
// Capture, film, and tests without a retry rule keep single-try fallback behaviour.

import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import config from '../../../config/showcase.json';
import { setSectionLoadRetry } from '../../core/sectionLoadRetry';
import { BlockoutSceneCore } from '../../scenes/blockoutCore';
import { liveNumbers, stepLiveTicks } from '../../walk/live-step';
import { WalkSimulation } from '../../walk/simulation';
import {
  attachBlenderAsset,
  HALL_PILLARS_ASSET,
  loadBlenderAsset,
  TREASURY_ASSET,
  type BlenderAssetIo,
} from './blenderAssets';

afterEach(() => {
  setSectionLoadRetry(null);
});

function makeBoxGroup(): THREE.Group {
  const root = new THREE.Group();
  root.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial()));
  return root;
}

function flushMicrotasks(): Promise<void> {
  return new Promise((r) => setTimeout(r, 0));
}

function countDrawnMeshes(root: THREE.Object3D | undefined | null): number {
  if (!root) return 0;
  let drawn = 0;
  root.traverse((obj) => {
    const o = obj as THREE.Mesh;
    if (!o.isMesh && !(obj as THREE.Points).isPoints && !(obj as THREE.Sprite).isSprite) return;
    let shown = true;
    for (let p: THREE.Object3D | null = obj; p; p = p.parent) {
      if (!p.visible) {
        shown = false;
        break;
      }
    }
    if (shown) drawn += 1;
  });
  return drawn;
}

describe('Ruling 538pa — refused Pillars/Treasury Blender asset holds Door 2 in live play', () => {
  it('retries attachBlenderAsset without end in live play and swaps only after a clean read', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const waits: number[] = [];
    const failedSections: string[] = [];
    let release: (() => void) | null = null;
    const nextTry = (): void => {
      const r = release;
      release = null;
      r?.();
    };

    setSectionLoadRetry({
      sleep: (ms) => {
        waits.push(ms);
        return new Promise<void>((r) => {
          release = r;
        });
      },
      keepGoing: () => true,
      onFailed: (section) => failedSections.push(section),
    });

    let glbCalls = 0;
    const io: BlenderAssetIo = {
      loadGlb: async () => {
        glbCalls += 1;
        if (glbCalls <= 3) throw new Error(`refused #${glbCalls}`);
        return makeBoxGroup();
      },
      loadTexture: async () => new THREE.Texture(),
    };

    const group = new THREE.Group();
    const replaced = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
    replaced.name = HALL_PILLARS_ASSET.replaces[0];
    group.add(replaced);

    let settled = false;
    const pending = attachBlenderAsset(group, HALL_PILLARS_ASSET, io).then((res) => {
      settled = true;
      return res;
    });

    await flushMicrotasks();
    expect(settled).toBe(false);
    expect(glbCalls).toBe(1);
    expect(waits).toEqual([1000]);
    expect(failedSections).toEqual(['pillars_treasury']);
    expect(warn).not.toHaveBeenCalled();

    nextTry();
    await flushMicrotasks();
    expect(settled).toBe(false);
    expect(glbCalls).toBe(2);
    expect(waits).toEqual([1000, 2000]);

    nextTry();
    await flushMicrotasks();
    expect(settled).toBe(false);
    expect(glbCalls).toBe(3);
    expect(waits).toEqual([1000, 2000, 4000]);

    nextTry();
    const loaded = await pending;
    expect(settled).toBe(true);
    expect(loaded).not.toBeNull();
    expect(glbCalls).toBe(4);
    expect(replaced.visible).toBe(false);
    expect(loaded!.object.parent).toBe(group);
    expect(warn).not.toHaveBeenCalled();

    loaded!.dispose();
    warn.mockRestore();
  });

  it('retries loadBlenderAsset (used by Side Treasury shell) without end when a map is refused in live play', async () => {
    const waits: number[] = [];
    let release: (() => void) | null = null;
    const nextTry = (): void => {
      const r = release;
      release = null;
      r?.();
    };

    setSectionLoadRetry({
      sleep: (ms) => {
        waits.push(ms);
        return new Promise<void>((r) => {
          release = r;
        });
      },
      keepGoing: () => true,
    });

    let albedoCalls = 0;
    const io: BlenderAssetIo = {
      loadGlb: async () => makeBoxGroup(),
      loadTexture: async (url) => {
        if (url === TREASURY_ASSET.albedo) {
          albedoCalls += 1;
          if (albedoCalls <= 2) throw new Error(`refused albedo #${albedoCalls}`);
        }
        return new THREE.Texture();
      },
    };

    let settled = false;
    const pending = loadBlenderAsset(TREASURY_ASSET, io).then((res) => {
      settled = true;
      return res;
    });

    await flushMicrotasks();
    expect(settled).toBe(false);
    expect(albedoCalls).toBe(1);
    expect(waits).toEqual([1000]);

    nextTry();
    await flushMicrotasks();
    expect(settled).toBe(false);
    expect(albedoCalls).toBe(2);
    expect(waits).toEqual([1000, 2000]);

    nextTry();
    const loaded = await pending;
    expect(settled).toBe(true);
    expect(albedoCalls).toBe(3);
    expect(loaded.material.map).not.toBeNull();
    loaded.dispose();
  });

  it('rejects attachBlenderAsset instead of falling back when the live scene is disposed mid-retry', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    let alive = true;
    let calls = 0;
    setSectionLoadRetry({
      sleep: async () => {},
      keepGoing: () => alive,
    });

    const io: BlenderAssetIo = {
      loadGlb: async () => {
        calls += 1;
        if (calls === 2) alive = false;
        throw new Error(`refused #${calls}`);
      },
      loadTexture: async () => new THREE.Texture(),
    };

    await expect(attachBlenderAsset(new THREE.Group(), HALL_PILLARS_ASSET, io)).rejects.toThrow('refused #2');
    expect(calls).toBe(2);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it('holds Door 2 shut and draws 0 meshes in Hall of Pillars and Treasury while hall_pillars.glb or treasury.glb is refused in live play', async () => {
    let refused: string | null = HALL_PILLARS_ASSET.glb;
    let hallGlbCalls = 0;
    let treasuryGlbCalls = 0;
    const fakeLiveIo: BlenderAssetIo = {
      loadGlb: async (url) => {
        if (url === HALL_PILLARS_ASSET.glb) {
          hallGlbCalls += 1;
          if (refused === url) throw new Error(`refused: ${url}`);
        }
        if (url === TREASURY_ASSET.glb) {
          treasuryGlbCalls += 1;
          if (refused === url) throw new Error(`refused: ${url}`);
        }
        return makeBoxGroup();
      },
      loadTexture: async () => new THREE.Texture(),
    };

    const waits: number[] = [];
    const releases: Array<() => void> = [];
    const nextTry = (): void => {
      const batch = releases.splice(0, releases.length);
      for (const r of batch) r();
    };

    const scene = new BlockoutSceneCore(
      1,
      'rough',
      true,
      async () => {},
      undefined,
      {
        pillars: async () => {
          const mod = await import('../pillars');
          return {
            buildPillarsUnit: ((opts) =>
              mod.buildPillarsUnit({ ...opts, blenderAssets: fakeLiveIo })) as typeof mod.buildPillarsUnit,
          };
        },
        treasury: async () => {
          const mod = await import('../treasury');
          return {
            buildTreasuryUnit: ((opts) =>
              mod.buildTreasuryUnit({ ...opts, blenderAssets: fakeLiveIo, figureTier: false })) as typeof mod.buildTreasuryUnit,
          };
        },
      },
      { maxRetries: 0, baseDelayMs: 0, sleep: async () => {} },
    );

    scene.sectionRetrySleep = (ms) => {
      waits.push(ms);
      return new Promise<void>((r) => {
        releases.push(r);
      });
    };

    const status = () => scene.getDeferredLoadStatus().find((g) => g.id === 'pillars_treasury')!;
    const waitFor = async (check: () => boolean): Promise<void> => {
      for (let i = 0; i < 4000 && !check(); i++) {
        await new Promise((r) => setTimeout(r, 5));
      }
      expect(check()).toBe(true);
    };

    try {
      // Mark earlier groups ready so Door 2 can trigger pillars_treasury.
      const groups = (scene as unknown as {
        deferredGroups: Map<string, { status: { triggered: boolean; ready: boolean; failed: boolean } }>;
      }).deferredGroups;
      for (const id of ['camp_extras', 'ramp_corridors']) {
        const g = groups.get(id)!;
        g.status.triggered = true;
        g.status.ready = true;
      }

      const triggerP = (scene as unknown as { triggerGroupById: (id: string, z: number | null) => Promise<void> })
        .triggerGroupById('pillars_treasury', -16);

      // First refused attempt of hall_pillars.glb hits sectionRetrySleep.
      await waitFor(() => hallGlbCalls >= 1 && waits.includes(1000) && (status().failedTries ?? 0) >= 1);
      expect(hallGlbCalls).toBe(1);
      expect(status().ready).toBe(false);
      expect(status().failedTries).toBeGreaterThanOrEqual(1);
      expect(countDrawnMeshes(scene.pillarsUnit?.group)).toBe(0);
      expect(countDrawnMeshes(scene.treasuryUnit?.group)).toBe(0);

      // Walker pushing into Door 2 (gateZ = -18.0) must be held solid in front of the door.
      const live = liveNumbers(config);
      const sim = new WalkSimulation(config.seed, config.clock.tickHz);
      sim.state.walker.x = 0;
      sim.state.walker.y = -3.4;
      sim.state.walker.z = -17.0;
      sim.state.walker.yaw = 0;
      sim.state.walker.pitch = 0;
      const tickMs = (2 / 60) * 1000;
      for (let t = 0; t < 600; t += tickMs) {
        const prevZ = sim.state.walker.z;
        stepLiveTicks(sim, scene.colliders, live, { forward: 1, right: 0, turn: 0, run: true }, 2);
        sim.state.walker.z = scene.clampWalkerZForDoorHolds(prevZ, sim.state.walker.z, tickMs);
      }
      expect(sim.state.walker.z).toBeGreaterThanOrEqual(-18.0);
      expect(countDrawnMeshes(scene.pillarsUnit?.group)).toBe(0);
      expect(countDrawnMeshes(scene.treasuryUnit?.group)).toBe(0);

      // Second refused try still holds Door 2 and draws 0 meshes.
      nextTry();
      await waitFor(() => hallGlbCalls >= 2 && waits.includes(2000));
      expect(hallGlbCalls).toBe(2);
      expect(status().ready).toBe(false);
      expect(countDrawnMeshes(scene.pillarsUnit?.group)).toBe(0);
      expect(countDrawnMeshes(scene.treasuryUnit?.group)).toBe(0);

      // Once the server stops refusing, the next retry succeeds and both rooms show with made assets.
      refused = null;
      nextTry();
      await triggerP;
      expect(status().ready).toBe(true);
      expect(treasuryGlbCalls).toBeGreaterThanOrEqual(1);
      expect(scene.pillarsUnit?.group.getObjectByName('blender_asset_hall_pillars')).toBeDefined();
      for (const name of HALL_PILLARS_ASSET.replaces) {
        expect(scene.pillarsUnit?.group.getObjectByName(name)?.visible).toBe(false);
      }
      expect(countDrawnMeshes(scene.pillarsUnit?.group)).toBeGreaterThan(0);
      expect(countDrawnMeshes(scene.treasuryUnit?.group)).toBeGreaterThan(0);
    } finally {
      scene.dispose();
    }
  });

  it('keeps single-try fallback behaviour when no live retry rule is set (capture, film, tests)', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    let calls = 0;
    const io: BlenderAssetIo = {
      loadGlb: async () => {
        calls += 1;
        throw new Error('404');
      },
      loadTexture: async () => new THREE.Texture(),
    };

    const res = await attachBlenderAsset(new THREE.Group(), HALL_PILLARS_ASSET, io);
    expect(res).toBeNull();
    expect(calls).toBe(1);
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });
});
