import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { Engine } from '../../core/engine';

function makeMinimalEngine(escapeUnit: unknown) {
  const root = new THREE.Group();
  const carriedLight = new THREE.PointLight();
  const syncFromMechanisms = vi.fn();
  const syncTools = vi.fn();
  const engineLike = {
    blockout: {
      root,
      carriedLight,
      escapeUnit,
      ensureUnitsForZ: vi.fn(),
      syncFromMechanisms,
      syncTools,
    },
    walkSim: {
      state: {
        walker: { x: -0.25, y: -2.9, eyeY: -1.3, z: -68.6 },
        elapsedSeconds: 42.5,
        mechanisms: { escapeActive: true },
        tools: {
          activeMessages: [],
          doorSealMessages: [],
          inventory: {
            torch: { lit: false, location: 'camp' },
            prybar: { location: 'camp' },
            disc: { location: 'camp' },
            brush: { location: 'rides_at' },
            key: { location: 'pedestal' },
            mask: { location: 'sarcophagus' },
          },
        },
      },
    },
    mode: 'live',
    readingTestView: null,
    readingTestMessages: [],
    activePhase3View: null,
    config: { walk: { eyeHeightM: 1.6 } },
    scene: new THREE.Scene(),
    ordinaryDesktop: () => false,
    desktopEncounter: { driving: false },
    torchLightLocalPos: new THREE.Vector3(),
    syncCarriedTorchLightWorldPosition: vi.fn(),
  };
  return { engineLike, syncFromMechanisms, syncTools };
}

describe('Ruling 538ew: Engine.syncBlockoutVisuals null-guard on deferred escapeUnit', () => {
  it('does not throw when escapeActive is true before deferred escapeUnit is built', () => {
    const { engineLike, syncFromMechanisms, syncTools } = makeMinimalEngine(undefined);
    const fn = (Engine.prototype as unknown as { syncBlockoutVisuals: () => void }).syncBlockoutVisuals;
    expect(() => fn.call(engineLike)).not.toThrow();
    expect(syncFromMechanisms).toHaveBeenCalledTimes(1);
    expect(syncTools).toHaveBeenCalledTimes(1);
  });

  it('forwards eye position and elapsed seconds when escapeUnit is present', () => {
    const escapeUnit = {
      setEyePosition: vi.fn(),
      update: vi.fn(),
    };
    const { engineLike } = makeMinimalEngine(escapeUnit);
    const fn = (Engine.prototype as unknown as { syncBlockoutVisuals: () => void }).syncBlockoutVisuals;
    expect(() => fn.call(engineLike)).not.toThrow();
    expect(escapeUnit.setEyePosition).toHaveBeenCalledWith([-0.25, -1.3, -68.6]);
    expect(escapeUnit.update).toHaveBeenCalledWith(42.5);
  });
});
