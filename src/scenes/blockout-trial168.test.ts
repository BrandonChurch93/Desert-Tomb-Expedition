import { describe, expect, it } from 'vitest';
import { BlockoutScene } from './blockout';
import {
  createToolSystemState,
  holsterTool,
  pickUpTool,
  placeTorchInHolder,
  takeTorchFromHolder,
} from '../hands/tools';

describe('Trial 168: two-handed and rim/collar grips for sun disc and gold burial mask', () => {
  it('applies two-handed rim-hold for sun disc when left hand is free and one-handed rim-hold when torch is held', () => {
    const scene = new BlockoutScene(1922);
    try {
      const tools = createToolSystemState();
      const disc = scene.toolMeshes.get('disc')!;
      scene.handsPair.root.visible = true;

      // Two-handed sun disc hold (m1-s4): disc in main_hand, left hand free
      pickUpTool(tools, 'disc', 'main');
      scene.syncTools(tools);
      expect(disc.parent).toBe(scene.handsPair.right.toolMount);
      expect(scene.handsPair.left.grip).toBe('disc');
      expect(scene.handsPair.right.grip).toBe('disc');
      expect(scene.handsPair.left.forearm.position.x).toBeGreaterThan(0.05);
      expect(scene.handsPair.right.forearm.position.x).toBeLessThan(-0.05);
      expect(disc.position.x).toBeLessThan(-0.12);

      // Left hand picks up torch -> switches to one-handed right rim-hold without moving left forearm
      pickUpTool(tools, 'torch', 'other');
      scene.syncTools(tools);
      expect(scene.handsPair.left.forearm.position.toArray()).toEqual([0, 0, 0]);
      expect(scene.handsPair.right.forearm.position.toArray()).toEqual([0, 0, 0]);
      expect(disc.position.x).toBeLessThan(-0.1);

      // Holster disc -> restores nominal hand state
      holsterTool(tools, 'disc');
      scene.syncTools(tools);
      expect(disc.parent).toBe(scene.toolsGroup);
      expect(scene.handsPair.left.forearm.position.toArray()).toEqual([0, 0, 0]);
      expect(scene.handsPair.right.forearm.position.toArray()).toEqual([0, 0, 0]);
    } finally {
      scene.dispose();
    }
  });

  it('applies two-handed collar carry for mask (m8-s4) and transitions cleanly to one-handed carry with torch (m9-s1)', () => {
    const scene = new BlockoutScene(1922);
    try {
      const tools = createToolSystemState();
      const mask = scene.toolMeshes.get('mask')!;
      scene.handsPair.root.visible = true;

      // Put torch in wall holder, lift mask two-handed (m8-s4)
      pickUpTool(tools, 'torch', 'other');
      placeTorchInHolder(tools, 'holder_sarcophagus');
      pickUpTool(tools, 'mask', 'main');
      scene.syncTools(tools);

      expect(mask.parent).toBe(scene.handsPair.right.toolMount);
      expect(scene.handsPair.left.grip).toBe('mask');
      expect(scene.handsPair.right.grip).toBe('mask');
      expect(scene.handsPair.left.forearm.position.x).toBeGreaterThan(0.05);
      expect(scene.handsPair.right.forearm.position.x).toBeLessThan(-0.05);
      expect(mask.position.x).toBeLessThan(-0.12);
      expect(mask.rotation.y).toBeGreaterThan(0.15);

      // Take torch back into left hand while keeping mask in right hand (m9-s1)
      takeTorchFromHolder(tools);
      scene.syncTools(tools);

      expect(mask.parent).toBe(scene.handsPair.right.toolMount);
      expect(scene.handsPair.left.grip).toBe('torch');
      expect(scene.handsPair.right.grip).toBe('mask');
      expect(scene.handsPair.left.forearm.position.toArray()).toEqual([0, 0, 0]);
      expect(scene.handsPair.right.forearm.position.y).toBeGreaterThan(0.03);
      expect(mask.position.x).toBeLessThan(-0.08);
      expect(mask.rotation.x).toBeLessThanOrEqual(-0.7);
      expect(mask.rotation.y).toBeGreaterThan(0.2);

      // Release mask -> both forearms return to origin
      tools.inventory.mask.location = 'ground';
      scene.syncTools(tools);
      expect(scene.handsPair.left.forearm.position.toArray()).toEqual([0, 0, 0]);
      expect(scene.handsPair.right.forearm.position.toArray()).toEqual([0, 0, 0]);
    } finally {
      scene.dispose();
    }
  });
});
