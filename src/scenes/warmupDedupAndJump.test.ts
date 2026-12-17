import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { runStagedRampCorridors } from './stageRampCorridors';
import { Engine } from '../core/engine';

describe('Ruling 538ld Warm-up fix part 1 — single warmup per mesh & jump ensureUnitsForZ', () => {
  it('warms rampGroup, corridorsGroup, and holdersGroup once each in browser mode without duplicate per-mesh jobs', async () => {
    const rampGroup = new THREE.Group();
    rampGroup.name = 'area_3_ramp';
    rampGroup.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xaa8866 })));
    rampGroup.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0x886644 })));

    const corridorsGroup = new THREE.Group();
    corridorsGroup.name = 'corridors_kit';
    corridorsGroup.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0x775533 })));

    const holdersGroup = new THREE.Group();
    holdersGroup.name = 'iron-torch-holders';
    holdersGroup.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0x333333 })));

    const calls: Array<{ obj: THREE.Object3D; visibleBefore: boolean }> = [];
    const prepareObject = vi.fn(async (obj: THREE.Object3D) => {
      calls.push({ obj, visibleBefore: obj.visible });
    });

    await runStagedRampCorridors({
      isDisposed: () => false,
      isBrowser: true,
      yieldFrame: async () => {},
      loadRampModule: async () => {},
      loadCorridorsModule: async () => {},
      buildRampArea: async () => {},
      getRampGroup: () => rampGroup,
      waitRampBakedReady: async () => {},
      loadCorridorsHidden: async () => corridorsGroup,
      loadIronHolders: async () => {},
      getHoldersGroup: () => holdersGroup,
      prepareObject,
    });

    expect(calls.map((c) => c.obj)).toEqual([rampGroup, corridorsGroup, holdersGroup]);
    expect(calls[0]!.visibleBefore).toBe(false);
    expect(calls[1]!.visibleBefore).toBe(false);
    expect(rampGroup.visible).toBe(true);
    expect(corridorsGroup.visible).toBe(true);
  });

  it('calls blockout.ensureUnitsForZ(z) when placeWalkerInSession jumps in live mode', () => {
    const ensureUnitsForZ = vi.fn();
    const syncBlockoutVisuals = vi.fn();
    const fakeEngine = {
      mode: 'live',
      clock: { stepped: true },
      config: { walk: { eyeHeightM: 1.6 } },
      walkSim: { state: { walker: { x: 0, y: 0, z: 54, eyeY: 1.6, yaw: 0 }, areaId: '1' } },
      sessionState: { rigYaw: 0 },
      sessionPrev: {},
      sessionCur: {},
      sessionTrace: [] as string[],
      blockout: { ensureUnitsForZ },
      syncBlockoutVisuals,
    };

    const ok = Engine.prototype.placeWalkerInSession.call(fakeEngine, 0, -20, 0);
    expect(ok).toBe(true);
    expect(ensureUnitsForZ).toHaveBeenCalledTimes(1);
    expect(ensureUnitsForZ).toHaveBeenCalledWith(-20);
    expect(syncBlockoutVisuals).toHaveBeenCalledTimes(1);
  });
});
