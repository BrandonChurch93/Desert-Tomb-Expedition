import { describe, expect, it } from 'vitest';
import { BlockoutScene } from './blockout';
import { embedSunDiscInDoorSlab } from '../hands/tools';
import { WalkSimulation } from '../walk/simulation';

describe('Trial 166: embedded sun disc descends with tomb door slab', () => {
  it('rides down with entrySlab and hides once below the doorway threshold', () => {
    const blockout = new BlockoutScene(1922, 'rough');
    const sim = new WalkSimulation(1922);
    try {
      const discObj = blockout.toolMeshes.get('disc')!;
      expect(discObj).toBeTruthy();

      // At camp crate: untouched
      blockout.syncFromWalkState(sim.state);
      expect(discObj.visible).toBe(true);
      expect(discObj.position.y).toBeCloseTo(-0.93, 4);

      // Embedded in closed tomb door slab (tombDoorOpenProgress = 0)
      embedSunDiscInDoorSlab(sim.state.tools);
      sim.state.mechanisms.tombDoorOpenProgress = 0;
      blockout.syncFromWalkState(sim.state);
      expect(discObj.visible).toBe(true);
      expect(discObj.position.x).toBeCloseTo(0, 4);
      expect(discObj.position.y).toBeCloseTo(0.9, 4);
      expect(discObj.position.z).toBeCloseTo(0.32, 4);

      // Partially lowered slab (progress = 0.25 -> drop 0.8 m -> y = 0.1)
      sim.state.mechanisms.tombDoorOpenProgress = 0.25;
      blockout.syncFromWalkState(sim.state);
      expect(discObj.visible).toBe(true);
      expect(discObj.position.y).toBeCloseTo(0.1, 4);

      // Fully open tomb doorway on escape walk (progress = 1.0 -> drop 3.2 m -> y = -2.3, hidden below threshold)
      sim.state.mechanisms.tombDoorOpenProgress = 1.0;
      blockout.syncFromWalkState(sim.state);
      expect(discObj.position.y).toBeCloseTo(-2.3, 4);
      expect(discObj.visible).toBe(false);
    } finally {
      blockout.dispose();
    }
  });
});
