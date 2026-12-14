import { describe, expect, it } from 'vitest';
import { BlockoutScene } from './blockout';
import { createToolSystemState } from '../hands/tools';

describe('Trial 171: ending two-handed gold mask lift pose', () => {
  it('elevates both hands and centers the gold royal face squarely toward camera (never backward)', () => {
    const scene = new BlockoutScene(1922);
    const tools = createToolSystemState();
    try {
      scene.handsPair.root.visible = true;
      tools.inventory.mask.location = 'main_hand';
      tools.inventory.torch.location = 'ground';

      scene.setMaskLiftPose(true);
      scene.syncTools(tools);

      const mask = scene.toolMeshes.get('mask')!;
      expect(mask.parent).toBe(scene.handsPair.right.toolMount);
      expect(scene.handsPair.left.grip).toBe('mask');
      expect(scene.handsPair.right.grip).toBe('mask');
      expect(scene.handsPair.left.forearm.position.y).toBeGreaterThanOrEqual(0.08);
      expect(scene.handsPair.right.forearm.position.y).toBeGreaterThanOrEqual(0.08);
      expect(mask.rotation.x).toBeLessThanOrEqual(-0.8);
      expect(mask.rotation.y).toBe(0);

      // Clean reset on release
      scene.setMaskLiftPose(false);
      tools.inventory.mask.location = 'ground';
      scene.syncTools(tools);
      expect(scene.handsPair.left.forearm.position.toArray()).toEqual([0, 0, 0]);
      expect(scene.handsPair.right.forearm.position.toArray()).toEqual([0, 0, 0]);
    } finally {
      scene.dispose();
    }
  });
});
