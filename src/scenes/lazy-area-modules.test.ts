import { describe, expect, it, vi } from 'vitest';
import { importAreaModuleWithRetry } from './areaModuleLoader';
import { BlockoutSceneCore } from './blockoutCore';
import { createInitialMechanismState } from './mechanisms';
import { buildRampUnit } from '../world/ramp';
import { hideCorridorsStaging, loadCorridors } from '../world/corridors/corridorsLoader';

describe('Ruling 511b Option 1 — lazy area module loading with 3 retries and door-shut gating', () => {
  it('retries up to 3 times on failed fetch and succeeds when retry #3 resolves', async () => {
    let calls = 0;
    const sleeps: number[] = [];
    const loader = vi.fn(async () => {
      calls += 1;
      if (calls < 4) throw new Error(`network flake #${calls}`);
      return { ok: true };
    });

    const result = await importAreaModuleWithRetry('ramp', loader, {
      maxRetries: 3,
      baseDelayMs: 100,
      sleep: async (ms) => {
        sleeps.push(ms);
      },
    });

    expect(result).toEqual({ ok: true });
    expect(loader).toHaveBeenCalledTimes(4); // initial + 3 retries
    expect(sleeps).toEqual([100, 200, 400]);
  });

  it('rethrows after exhausting all 3 retries (4 total attempts)', async () => {
    const loader = vi.fn(async () => {
      throw new Error('offline');
    });

    await expect(
      importAreaModuleWithRetry('pillars', loader, {
        maxRetries: 3,
        baseDelayMs: 0,
        sleep: async () => {},
      }),
    ).rejects.toThrow('offline');
    expect(loader).toHaveBeenCalledTimes(4);
  });

  it('keeps Door 1 (walker clamp AND physical slab) shut when ramp module fails all 3 retries', async () => {
    const failingRamp = vi.fn(async () => {
      throw new Error('chunk 503');
    });
    const scene = new BlockoutSceneCore(
      1,
      'rough',
      true,
      undefined,
      undefined,
      { ramp: failingRamp },
      { maxRetries: 3, baseDelayMs: 0, sleep: async () => {} },
    );
    try {
      scene.ensureUnitsForZ(40);
      // Wait for all 4 attempts to settle
      for (let i = 0; i < 20; i++) await Promise.resolve();

      expect(failingRamp).toHaveBeenCalledTimes(4);
      const status = scene.getDeferredLoadStatus().find((s) => s.id === 'ramp_corridors')!;
      expect(status.ready).toBe(false);
      expect(status.failed).toBe(true);

      // Walker cannot cross Door 1 (gateZ = 12.0)
      const clampedZ = scene.clampWalkerZForDoorHolds(12.2, 11.5, 16.67);
      expect(clampedZ).toBe(12.0);

      // Physical tomb door slab stays shut even if mechanism says open = 1
      const mech = createInitialMechanismState(1);
      mech.tombDoorOpenProgress = 1;
      scene.syncFromMechanisms(mech);
      expect(scene.refs.tombDoorSlab).not.toBeNull();
      expect(scene.refs.tombDoorSlab!.position.y).toBe(scene.refs.tombDoorBaseY);
    } finally {
      scene.dispose();
    }
  });

  it('opens Door 1 once a transiently failing ramp module succeeds on retry #2', async () => {
    let attempts = 0;
    const flakyRamp = vi.fn(async () => {
      attempts += 1;
      if (attempts <= 2) throw new Error(`transient failure #${attempts}`);
      return { buildRampUnit };
    });
    const okCorridors = vi.fn(async () => ({ loadCorridors, hideCorridorsStaging }));

    const scene = new BlockoutSceneCore(
      1,
      'rough',
      true,
      undefined,
      undefined,
      { ramp: flakyRamp, corridors: okCorridors },
      { maxRetries: 3, baseDelayMs: 0, sleep: async () => {} },
    );
    try {
      scene.ensureUnitsForZ(40);
      // Wait for retries + ramp build to finish
      for (let i = 0; i < 30; i++) {
        await Promise.resolve();
        if (scene.getDeferredLoadStatus().find((s) => s.id === 'ramp_corridors')?.ready) break;
      }

      expect(flakyRamp).toHaveBeenCalledTimes(3); // initial + 2 retries
      const status = scene.getDeferredLoadStatus().find((s) => s.id === 'ramp_corridors')!;
      expect(status.ready).toBe(true);
      expect(status.failed).toBe(false);

      // Walker can now pass Door 1 and physical slab opens
      expect(scene.clampWalkerZForDoorHolds(12.2, 11.5, 16.67)).toBe(11.5);
      const mech = createInitialMechanismState(1);
      mech.tombDoorOpenProgress = 1;
      scene.syncFromMechanisms(mech);
      expect(scene.refs.tombDoorSlab!.position.y).toBeCloseTo(scene.refs.tombDoorBaseY - 3.2, 5);
    } finally {
      scene.dispose();
    }
  });
});
