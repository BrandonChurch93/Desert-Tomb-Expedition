import { describe, expect, it } from 'vitest';
import { BlockoutScene } from './blockout';
import { createToolSystemState, holsterTool, pickUpTool } from '../hands/tools';

describe('Trial 170: explorer brush sweep pose (m2-s2)', () => {
  it('raises right forearm with bristle-forward sweep pose and resets cleanly on holster', () => {
    const scene = new BlockoutScene(1922);
    const tools = createToolSystemState();
    try {
      scene.handsPair.root.visible = true;

      pickUpTool(tools, 'brush', 'main');
      scene.syncTools(tools);

      const brush = scene.toolMeshes.get('brush')!;
      expect(brush.parent).toBe(scene.handsPair.right.toolMount);
      expect(brush.visible).toBe(true);
      expect(scene.handsPair.right.grip).toBe('brush');
      expect(scene.handsPair.right.forearm.position.y).toBeGreaterThan(0.05);
      expect(brush.rotation.x).toBeLessThan(-0.6);

      // Deterministic sweep motion when simTimeS advances
      const yaw0 = brush.rotation.y;
      scene.step(15, 1 / 60);
      scene.syncTools(tools);
      expect(brush.rotation.y).not.toBeCloseTo(yaw0, 2);

      // Holster -> forearm returns to origin
      holsterTool(tools, 'brush');
      scene.syncTools(tools);
      expect(scene.handsPair.right.forearm.position.toArray()).toEqual([0, 0, 0]);
      expect(brush.visible).toBe(false);
    } finally {
      scene.dispose();
    }
  });
});
