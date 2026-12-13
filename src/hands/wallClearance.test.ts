import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  computeHandWallTuck,
  distanceToNearestStoneWall,
  HAND_TUCK_START_M,
} from './wallClearance';
import { buildExplorerHandsPair } from './models';

function cameraMatrix(pos: [number, number, number], look: [number, number, number]): THREE.Matrix4 {
  const cam = new THREE.PerspectiveCamera(50, 16 / 9, 0.05, 200);
  cam.position.set(pos[0], pos[1], pos[2]);
  cam.lookAt(look[0], look[1], look[2]);
  cam.updateMatrixWorld(true);
  return cam.matrixWorld;
}

describe('wallClearance (hand/tool doorway tuck)', () => {
  it('returns zero tuck in open rooms and centre-crossing doorway controls', () => {
    const cases: Array<[string, [number, number, number], [number, number, number]]> = [
      ['hands.test gallery', [0, -1.85, -80.0], [0, -1.9, -90.0]],
      ['hands-camp-rough', [22.5, 0.2, 53.5], [19.5, -0.5, 49.0]],
      ['Pillars far door center', [0, -1.85, -53.5], [0, -1.9, -63.5]],
      ['Burial south door center', [0, -1.85, -104.75], [0, -1.9, -112.5]],
    ];
    for (const [label, pos, look] of cases) {
      const m = cameraMatrix(pos, look);
      const l = computeHandWallTuck(m, 'left', -0.22, -0.11, -0.54);
      const r = computeHandWallTuck(m, 'right', 0.22, -0.11, -0.52);
      expect(l.tuck, `${label} left`).toBe(0);
      expect(r.tuck, `${label} right`).toBe(0);
      expect(l.minClearanceM, `${label} left dist`).toBeGreaterThanOrEqual(HAND_TUCK_START_M);
      expect(r.minClearanceM, `${label} right dist`).toBeGreaterThanOrEqual(HAND_TUCK_START_M);
    }
  });

  it('tucks the left hand inward and back when grazing the Pillars far door left jamb', () => {
    const m = cameraMatrix([-1.2, -1.85, -53.0], [-1.2, -1.9, -63.0]);
    const l = computeHandWallTuck(m, 'left', -0.22, -0.11, -0.54);
    const r = computeHandWallTuck(m, 'right', 0.22, -0.11, -0.52);
    expect(l.tuck).toBeGreaterThan(0.8);
    expect(l.offsetX).toBeGreaterThan(0.1);
    expect(l.offsetZ).toBeGreaterThan(0.1);
    expect(r.tuck).toBe(0);
  });

  it('tucks the right hand inward and back when grazing the Burial south door right jamb', () => {
    const m = cameraMatrix([0.9, -1.85, -104.5], [0.9, -1.9, -112.5]);
    const l = computeHandWallTuck(m, 'left', -0.22, -0.11, -0.54);
    const r = computeHandWallTuck(m, 'right', 0.22, -0.11, -0.52);
    expect(r.tuck).toBeGreaterThan(0.8);
    expect(r.offsetX).toBeLessThan(-0.1);
    expect(r.offsetZ).toBeGreaterThan(0.1);
    expect(l.tuck).toBe(0);
  });

  it('updates tuck groups automatically via handsPair.root.updateMatrixWorld and resets in open space', () => {
    const pair = buildExplorerHandsPair({ textureSize: 32 });
    pair.root.visible = true;
    pair.left.root.position.set(-0.22, -0.11, -0.54);
    pair.right.root.position.set(0.22, -0.11, -0.52);

    // Graze Pillars far door left jamb
    pair.root.position.set(-1.2, -1.85, -53.0);
    pair.root.quaternion.identity();
    pair.root.updateMatrixWorld(true);
    const leftTuck = pair.root.getObjectByName('explorer_hand_tuck_left')!;
    const rightTuck = pair.root.getObjectByName('explorer_hand_tuck_right')!;
    expect(leftTuck.position.x).toBeGreaterThan(0.1);
    expect(rightTuck.position.x).toBe(0);

    // Move to open gallery center -> resets cleanly to zero
    pair.root.position.set(0, -1.85, -80.0);
    pair.root.updateMatrixWorld(true);
    expect(leftTuck.position.lengthSq()).toBe(0);
    expect(rightTuck.position.lengthSq()).toBe(0);

    expect(distanceToNearestStoneWall(0, -1.85, -80.0)).toBeGreaterThan(2.0);
    pair.dispose();
  });
});
