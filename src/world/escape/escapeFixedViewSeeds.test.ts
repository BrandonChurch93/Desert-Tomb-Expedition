import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Engine } from '../../core/engine';
import { WalkSimulation, buildFullRouteScript } from '../../walk/simulation';

/**
 * Ruling 538eh / 538ej / 538el: verify that all four fixed escape views (`escape.test`,
 * `escape.s12`, `escape.s13a`, `escape.s13b`) seed the real recorded walk mechanism state.
 */
function runRealWalkToEscapeGallery() {
  const sim = new WalkSimulation(1, 60);
  const script = buildFullRouteScript({ includeTreasury: true, escapeRun: true });
  for (const cmd of script) {
    sim.runScript([cmd]);
    if (cmd.targetStateId === 'escape_gallery_start') {
      return sim.state.mechanisms;
    }
  }
  throw new Error('escape_gallery_start not reached in real walk script');
}

function createMinimalEngineStub() {
  const walkSim = new WalkSimulation(1, 60);
  const stub: any = Object.create(Engine.prototype);
  stub.sceneKind = 'blockout';
  stub.tier = 'rough';
  stub.walkSim = walkSim;
  stub.scene = new THREE.Scene();
  stub.sampler = { exposure: 1 };
  stub.readingTestView = null;
  stub.readingTestMessages = [];
  stub.blockout = {
    galleryUnit: { setTier: vi.fn() },
    keyroomUnit: { setDoorsShut: vi.fn() },
    escapeUnit: {
      setActive: vi.fn(),
      setEscapeProgress: vi.fn(),
      setEyePosition: vi.fn(),
      update: vi.fn(),
    },
  };
  stub.setBlockoutReadingTestLighting = vi.fn();
  stub.unmountToolsFromHands = vi.fn();
  stub.reset = vi.fn();
  stub.clock = { tick: 0, takeOver: vi.fn() };
  stub.syncBlockoutVisuals = vi.fn();
  stub.setCamera = vi.fn((p: readonly number[], lookAt: readonly number[], vfovDeg: number) => ({
    pos: [...p],
    lookAt: [...lookAt],
    vfovDeg,
  }));
  stub.drawBlockoutFrame = vi.fn(() => ({ tick: 0, frameHash: 'stub' }));
  return stub;
}

describe('fixed escape view seeds match real recorded walk (Ruling 538eh / 538ej / 538el)', () => {
  const realWalk = runRealWalkToEscapeGallery();

  it('seeds escape.test with real-walk defeated scorpion state', () => {
    const engine = createMinimalEngineStub();
    engine.setUnitTestView('escape.test');
    const m = engine.walkSim.state.mechanisms;

    expect(m.escapeActive).toBe(true);
    expect(m.scorpionEmerged).toBe(realWalk.scorpionEmerged);
    expect(m.scorpionDefeated).toBe(realWalk.scorpionDefeated);
    expect(m.scorpionHitsTaken).toBe(realWalk.scorpionHitsTaken);
    expect(m.scorpionPosition).toEqual(realWalk.scorpionPosition);
    expect(m.pillarsFarDoorOpenProgress).toBe(realWalk.pillarsFarDoorOpenProgress);
    expect(m.tombDoorOpenProgress).toBe(realWalk.tombDoorOpenProgress);
    expect(m.doorSealBrushed).toBe(realWalk.doorSealBrushed);
    expect(m.doorSunDiscFitted).toBe(realWalk.doorSunDiscFitted);
    expect(m.doorSunDiscTurned).toBe(realWalk.doorSunDiscTurned);
    expect(m.bridgeSwingProgress).toBe(realWalk.bridgeSwingProgress);
    expect(m.keyTaken).toBe(realWalk.keyTaken);
    expect(m.keyRoomDoorsLockedOpen).toBe(realWalk.keyRoomDoorsLockedOpen);
    expect(m.keyRoomGearsJammed).toBe(realWalk.keyRoomGearsJammed);
    expect(m.sarcophagusUnlocked).toBe(realWalk.sarcophagusUnlocked);
    expect(m.sarcophagusLidOpenProgress).toBe(realWalk.sarcophagusLidOpenProgress);
    expect(m.maskLifted).toBe(realWalk.maskLifted);
    expect(m.galleryTorchesLit).toEqual(realWalk.galleryTorchesLit);
    expect(m.burialOilLit).toBe(realWalk.burialOilLit);
    expect(m.keyRoomWallTorchesLit).toEqual(realWalk.keyRoomWallTorchesLit);
    expect(m.bridgeOilBasinLit).toBe(realWalk.bridgeOilBasinLit);
    expect(m.bridgeFarBowlsLit).toBe(realWalk.bridgeFarBowlsLit);
    expect(m.pillarsOilLit).toBe(realWalk.pillarsOilLit);
    expect(m.pillarsOilFireProgress).toBe(realWalk.pillarsOilFireProgress);
    expect(m.mirrorsAligned).toEqual(realWalk.mirrorsAligned);
    expect(m.sunBeamHitsSeal).toBe(realWalk.sunBeamHitsSeal);
    expect(m.rampBrazierLit).toBe(realWalk.rampBrazierLit);
    expect(m.rampWallTorchesLit).toEqual(realWalk.rampWallTorchesLit);
  });

  for (const view of ['escape.s12', 'escape.s13a', 'escape.s13b'] as const) {
    it(`seeds ${view} with real-walk defeated scorpion, doors, and fires state`, () => {
      const engine = createMinimalEngineStub();
      engine.still(view);
      const m = engine.walkSim.state.mechanisms;

      expect(m.escapeActive).toBe(true);
      expect(m.scorpionEmerged).toBe(realWalk.scorpionEmerged);
      expect(m.scorpionDefeated).toBe(realWalk.scorpionDefeated);
      expect(m.scorpionHitsTaken).toBe(realWalk.scorpionHitsTaken);
      expect(m.scorpionPosition).toEqual(realWalk.scorpionPosition);
      expect(m.pillarsFarDoorOpenProgress).toBe(realWalk.pillarsFarDoorOpenProgress);
      expect(m.tombDoorOpenProgress).toBe(realWalk.tombDoorOpenProgress);
      expect(m.doorSealBrushed).toBe(realWalk.doorSealBrushed);
      expect(m.doorSunDiscFitted).toBe(realWalk.doorSunDiscFitted);
      expect(m.doorSunDiscTurned).toBe(realWalk.doorSunDiscTurned);
      expect(m.bridgeSwingProgress).toBe(realWalk.bridgeSwingProgress);
      expect(m.keyTaken).toBe(realWalk.keyTaken);
      expect(m.keyRoomDoorsLockedOpen).toBe(realWalk.keyRoomDoorsLockedOpen);
      expect(m.keyRoomGearsJammed).toBe(realWalk.keyRoomGearsJammed);
      expect(m.sarcophagusUnlocked).toBe(realWalk.sarcophagusUnlocked);
      expect(m.sarcophagusLidOpenProgress).toBe(realWalk.sarcophagusLidOpenProgress);
      expect(m.maskLifted).toBe(realWalk.maskLifted);
      expect(m.galleryTorchesLit).toEqual(realWalk.galleryTorchesLit);
      expect(m.burialOilLit).toBe(realWalk.burialOilLit);
      expect(m.keyRoomWallTorchesLit).toEqual(realWalk.keyRoomWallTorchesLit);
      expect(m.bridgeOilBasinLit).toBe(realWalk.bridgeOilBasinLit);
      expect(m.bridgeFarBowlsLit).toBe(realWalk.bridgeFarBowlsLit);
      expect(m.pillarsOilLit).toBe(realWalk.pillarsOilLit);
      expect(m.pillarsOilFireProgress).toBe(realWalk.pillarsOilFireProgress);
      expect(m.mirrorsAligned).toEqual(realWalk.mirrorsAligned);
      expect(m.sunBeamHitsSeal).toBe(realWalk.sunBeamHitsSeal);
      expect(m.rampBrazierLit).toBe(realWalk.rampBrazierLit);
      expect(m.rampWallTorchesLit).toEqual(realWalk.rampWallTorchesLit);
      expect(engine.syncBlockoutVisuals).toHaveBeenCalled();
    });
  }
});
