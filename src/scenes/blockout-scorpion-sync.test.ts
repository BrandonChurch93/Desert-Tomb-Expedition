import { describe, expect, it } from 'vitest';
import { BlockoutScene } from './blockout';
import { createInitialMechanismState } from './mechanisms';

describe('Ruling 538dl: non-desktop/headset scorpion encounter sync', () => {
  it('unfolds emerged combat states facing forward, drives hiss/strike/flinch, and keeps contact shadow under the body', () => {
    const scene = new BlockoutScene(1);
    try {
      const m = createInitialMechanismState(1);
      const body = scene.refs.scorpionMesh!;
      const shadow = scene.scorpionRig!.root.getObjectByName('scorpion_contact_shadow')!;
      expect(body).toBeTruthy();
      expect(shadow).toBeTruthy();

      // 1. Emergence: unfolds out of sideways rest-tuck, faces player (+z -> yaw ~ 0), shadow tracks position
      m.scorpionEmerged = true;
      m.scorpionPosition = [0, -3.5, -98.8];
      scene.syncFromMechanisms(m, [], false);
      expect(Math.abs(body.rotation.y)).toBeLessThan(0.35);
      expect(body.position.x).toBeCloseTo(0, 3);
      expect(body.position.z).toBeCloseTo(-98.8, 3);
      expect(shadow.position.x).toBeCloseTo(0, 3);
      expect(shadow.position.z).toBeCloseTo(-98.8, 3);

      // 2. Hiss -> Strike -> Retreat -> Pry-bar flinch
      m.scorpionTailRaised = true;
      scene.syncFromMechanisms(m, [], false);
      expect(scene.scorpionRig!.root.userData.syncAction).toBe('hiss');

      m.scorpionTailRaised = false;
      scene.syncFromMechanisms(m, [], false);
      expect(scene.scorpionRig!.root.userData.syncAction).toBe('strike');

      m.scorpionPosition = [0, -3.5, -101.2];
      scene.syncFromMechanisms(m, [], false);
      expect(shadow.position.z).toBeCloseTo(-101.2, 3);

      m.scorpionPosition = [0, -3.5, -98.8];
      m.scorpionHitsTaken = 1;
      scene.syncFromMechanisms(m, [], false);
      expect(scene.scorpionRig!.root.userData.syncAction).toBe('flinch');

      // 3. Defeated fall: faces forward, articulated fall roll, shadow sits under carcass (not orphaned at rest bay)
      m.scorpionDefeated = true;
      scene.syncFromMechanisms(m, [], false);
      expect(Math.abs(body.rotation.y)).toBeLessThan(0.35);
      expect(Math.abs(body.rotation.z)).toBeGreaterThan(0.05);
      expect(Math.abs(body.rotation.z)).toBeLessThan(0.5);
      expect(shadow.position.x).toBeCloseTo(0, 3);
      expect(shadow.position.z).toBeCloseTo(-98.8, 3);

      // 4. Reset back to resting restores rest pose
      m.scorpionDefeated = false;
      m.scorpionEmerged = false;
      m.scorpionHitsTaken = 0;
      m.scorpionPosition = [-1.1, -3.5, -103.5];
      scene.syncFromMechanisms(m, [], false);
      expect(body.rotation.z).toBe(0);
    } finally {
      scene.dispose();
    }
  });

  it('faces forward and aligns contact shadow even when jumping directly from rest to defeated', () => {
    const scene = new BlockoutScene(1);
    try {
      const m = createInitialMechanismState(1);
      const body = scene.refs.scorpionMesh!;
      const shadow = scene.scorpionRig!.root.getObjectByName('scorpion_contact_shadow')!;

      m.scorpionEmerged = true;
      m.scorpionDefeated = true;
      m.scorpionPosition = [0, -3.5, -98.8];
      scene.syncFromMechanisms(m, [], false);

      expect(Math.abs(body.rotation.y)).toBeLessThan(0.35);
      expect(Math.abs(body.rotation.z)).toBeGreaterThan(0.05);
      expect(Math.abs(body.rotation.z)).toBeLessThan(0.5);
      expect(shadow.position.x).toBeCloseTo(0, 3);
      expect(shadow.position.z).toBeCloseTo(-98.8, 3);
    } finally {
      scene.dispose();
    }
  });

  it('drives back_away and retreats the scorpion in headset sync when warded by a lit torch (Ruling 538na)', () => {
    const scene = new BlockoutScene(1);
    try {
      const m = createInitialMechanismState(1);
      const body = scene.refs.scorpionMesh!;
      const shadow = scene.scorpionRig!.root.getObjectByName('scorpion_contact_shadow')!;

      m.scorpionEmerged = true;
      m.scorpionPosition = [0, -3.5, -98.8];
      scene.syncFromMechanisms(m, [], false, false);
      expect(body.position.z).toBeCloseTo(-98.8, 3);

      // Step headset ticks while warded by a lit torch in either hand. Job 494zb: the walk steps once for each
      // game tick (`stepScorpionTick`); the sync only draws the state and writes nothing into it.
      for (let i = 0; i < 90; i++) {
        scene.stepScorpionTick(m, true);
        scene.syncFromMechanisms(m, [], false, true);
      }
      expect(scene.scorpionRig!.root.userData.syncAction).toBe('back_away');
      expect(scene.scorpionRig!.getMotionState()).toBe('retreating');
      expect(m.scorpionPosition[2]).toBeLessThan(-99.3);
      expect(body.position.z).toBeCloseTo(m.scorpionPosition[2], 3);
      expect(shadow.position.z).toBeCloseTo(m.scorpionPosition[2], 3);
    } finally {
      scene.dispose();
    }
  });
});
