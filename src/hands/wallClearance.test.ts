import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  clearDynamicStoneObstacles,
  computeHandWallTuck,
  computeTorchOutdoorDaylightFactor,
  computeTorchWallLightFactor,
  distanceToNearestStoneWall,
  HAND_TUCK_START_M,
  LIGHT_MIN_FACTOR,
  LIGHT_SOFTEN_START_M,
  syncDynamicStoneObstacles,
} from './wallClearance';
import { buildExplorerHandsPair, buildPitchTorch } from './models';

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

  it('returns exact 1.0 torch light factor in open rooms and doorway centres, and softens near jambs', () => {
    // Open rooms & doorway centres (>= LIGHT_SOFTEN_START_M = 0.85 m)
    expect(computeTorchWallLightFactor(0, -1.85, -80.0)).toBe(1);
    expect(computeTorchWallLightFactor(22.5, 0.2, 53.5)).toBe(1);
    expect(computeTorchWallLightFactor(-0.22, -1.85, -53.4)).toBe(1);
    expect(computeTorchWallLightFactor(-0.22, -1.85, -105.15)).toBe(1);
    expect(distanceToNearestStoneWall(-0.22, -1.85, -105.15)).toBeGreaterThanOrEqual(LIGHT_SOFTEN_START_M);

    // Pillars left jamb & Burial right jamb grazes soften smoothly without going dark
    const fPillarsLeft = computeTorchWallLightFactor(-1.15, -1.85, -53.4);
    const fBurialRight = computeTorchWallLightFactor(0.68, -1.85, -104.9);
    expect(fPillarsLeft).toBeLessThan(0.12);
    expect(fPillarsLeft).toBeGreaterThanOrEqual(LIGHT_MIN_FACTOR);
    expect(fBurialRight).toBeLessThan(0.30);
    expect(fBurialRight).toBeGreaterThan(fPillarsLeft);
  });

  it('softens torch_carried_light idempotently via updateMatrixWorld and restores full intensity in open space', () => {
    const torch = buildPitchTorch({ textureSize: 32 });
    torch.light.intensity = 28;
    // Near Pillars left jamb
    torch.root.position.set(-1.15, -2.155, -53.4);
    torch.root.updateMatrixWorld(true);
    const first = torch.light.intensity;
    expect(first).toBeLessThan(3.5);
    expect(first).toBeGreaterThan(1.2);

    // Repeated updateMatrixWorld must NOT double-attenuate
    torch.root.updateMatrixWorld(true);
    torch.root.updateMatrixWorld(true);
    expect(torch.light.intensity).toBeCloseTo(first, 6);

    // Moving back to open gallery restores exact base intensity (28)
    torch.root.position.set(0, -2.155, -80.0);
    torch.root.updateMatrixWorld(true);
    expect(torch.light.intensity).toBeCloseTo(28, 6);

    // Extinguishing stays at 0
    torch.light.intensity = 0;
    torch.root.position.set(-1.15, -2.155, -53.4);
    torch.root.updateMatrixWorld(true);
    expect(torch.light.intensity).toBe(0);
    torch.dispose();
  });

  it('fades carried torch light smoothly outdoors in direct daylight while staying exact 1.0 indoors and at night', () => {
    // Indoors (z <= -5.5): exact 1.0 even under bright sun
    expect(computeTorchOutdoorDaylightFactor(-80, 1.55)).toBe(1);
    expect(computeTorchOutdoorDaylightFactor(-5.5, 1.55)).toBe(1);
    // Night (sunIntensity <= 0.12): exact 1.0 even outdoors in camp / canyon / tomb front
    expect(computeTorchOutdoorDaylightFactor(53.5, 0.04)).toBe(1);
    expect(computeTorchOutdoorDaylightFactor(1.4, 0.04)).toBe(1);
    expect(computeTorchOutdoorDaylightFactor(1.4, 0)).toBe(1);
    // Direct outdoor daylight (camp, canyon, tomb front door stake): fades to 0
    expect(computeTorchOutdoorDaylightFactor(53.5, 1.55)).toBe(0);
    expect(computeTorchOutdoorDaylightFactor(12.0, 1.15)).toBe(0);
    expect(computeTorchOutdoorDaylightFactor(1.4, 1.55)).toBe(0);
    // Smooth monotonic transition across Entry Ramp top (-5.5 -> +1.2) with no pop
    const zs = [-5.5, -4.5, -3.5, -2.5, -1.5, -0.5, 0.0, 0.5, 1.2];
    const factors = zs.map((z) => computeTorchOutdoorDaylightFactor(z, 1.15));
    for (let i = 1; i < factors.length; i++) {
      expect(factors[i]).toBeLessThanOrEqual(factors[i - 1]);
      expect(factors[i - 1] - factors[i]).toBeLessThan(0.3);
    }
  });

  it('retracts both hands back out of stone when turning 90 degrees toward a jamb at 0.30 m', () => {
    // 0 deg (parallel to Pillars far door left jamb at x = -1.40, camera at x = -1.10)
    const m0 = cameraMatrix([-1.1, -1.85, -53.0], [-1.1, -1.85, -63.0]);
    const l0 = computeHandWallTuck(m0, 'left', -0.22, -0.11, -0.54);
    const r0 = computeHandWallTuck(m0, 'right', 0.22, -0.11, -0.52);
    expect(l0.forwardTuck).toBe(0);
    expect(r0.forwardTuck).toBe(0);

    // 90 deg (facing straight into the jamb 0.30 m ahead)
    const m90 = cameraMatrix([-1.1, -1.85, -53.0], [-11.1, -1.85, -53.0]);
    const l90 = computeHandWallTuck(m90, 'left', -0.22, -0.11, -0.54);
    const r90 = computeHandWallTuck(m90, 'right', 0.22, -0.11, -0.52);
    expect(l90.forwardTuck).toBeGreaterThan(0.9);
    expect(r90.forwardTuck).toBeGreaterThan(0.9);
    // Final hand Z (-0.54 + offsetZ) stays strictly in front of the 0.30 m jamb (> -0.25 m)
    expect(-0.54 + l90.offsetZ).toBeGreaterThan(-0.22);
    expect(-0.52 + r90.offsetZ).toBeGreaterThan(-0.20);
    expect(l90.rotX).toBeGreaterThan(0.3);
    expect(r90.rotX).toBeGreaterThan(0.3);
  });

  it('clears the Bridge north doorway visible gilded surround (|x| = 0.555, z = -64.840) when hugging the left jamb', () => {
    const m = cameraMatrix([-0.4, -1.85, -64.9], [-0.4, -1.85, -74.9]);
    const l = computeHandWallTuck(m, 'left', -0.22, -0.11, -0.54);
    expect(l.tuck).toBe(1);
    expect(l.offsetX).toBeGreaterThan(0.3);
    // Transform torch cage outer-left point (-0.22 - 0.08, -0.11 + 0.14, -0.54 - 0.08) through leftTuck + camera
    const tuckMat = new THREE.Matrix4().compose(
      new THREE.Vector3(l.offsetX, l.offsetY, l.offsetZ),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(l.rotX, l.rotY, l.rotZ)),
      new THREE.Vector3(1, 1, 1),
    );
    const cageOuter = new THREE.Vector3(-0.3, 0.03, -0.62).applyMatrix4(tuckMat).applyMatrix4(m);
    expect(cageOuter.x).toBeGreaterThan(-0.555);
  });

  it('retracts hands before shut door slabs, sarcophagus lid, and Escape boulder heap, and clears when open/hidden', () => {
    const scene = new THREE.Scene();
    const handsRoot = new THREE.Group();
    scene.add(handsRoot);

    const mk = (name: string, x: number, y: number, z: number, visible = true) => {
      const g = new THREE.Group();
      g.name = name;
      g.position.set(x, y, z);
      g.visible = visible;
      scene.add(g);
      return g;
    };

    const frontSlab = mk('front_entry_slab', 0, 1.6, 0.15, true);
    const pillarsLeft = mk('pillars_far_door_left_pivot', -0.7, -1.05, -53.13, true);
    const pillarsRight = mk('pillars_far_door_right_pivot', 0.7, -1.05, -53.13, true);
    const krEntry = mk('keyroom_door_entry', 0, -2.4, -65.85, true);
    const krExit = mk('keyroom_door_exit', 0, -2.5, -70.15, true);
    mk('burial_sarcophagus_lid_group', 0, -2.13, -110.25, true);
    const escapeHeap = mk('escape_doorway_boulder_heap', 0, 0.05, 1.65, true);

    try {
      syncDynamicStoneObstacles(handsRoot);

      // 1. Tomb Front shut slab
      const mFront = cameraMatrix([0, 1.6, 0.65], [0, 1.6, 0.15]);
      expect(computeHandWallTuck(mFront, 'left', -0.22, -0.11, -0.54).forwardTuck).toBeGreaterThan(0.8);
      frontSlab.position.y = -1.6;
      syncDynamicStoneObstacles(handsRoot);
      expect(computeHandWallTuck(mFront, 'left', -0.22, -0.11, -0.54).forwardTuck).toBe(0);

      // 2. Hall of Pillars far door shut vs open
      const mPillars = cameraMatrix([0, -1.9, -52.5], [0, -1.9, -53.13]);
      expect(computeHandWallTuck(mPillars, 'left', -0.22, -0.11, -0.54).forwardTuck).toBeGreaterThan(0.3);
      pillarsLeft.position.x = -2.1;
      pillarsRight.position.x = 2.1;
      syncDynamicStoneObstacles(handsRoot);
      expect(computeHandWallTuck(mPillars, 'left', -0.22, -0.11, -0.54).forwardTuck).toBe(0);

      // 3. Key Room entry & exit shut vs open
      const mKrEntry = cameraMatrix([0, -1.9, -66.35], [0, -1.9, -65.85]);
      const mKrExit = cameraMatrix([0, -1.9, -69.65], [0, -1.9, -70.15]);
      expect(computeHandWallTuck(mKrEntry, 'left', -0.22, -0.11, -0.54).forwardTuck).toBeGreaterThan(0.8);
      expect(computeHandWallTuck(mKrExit, 'left', -0.22, -0.11, -0.54).forwardTuck).toBeGreaterThan(0.8);
      krEntry.position.y = -0.2;
      krExit.position.y = -0.5;
      syncDynamicStoneObstacles(handsRoot);
      expect(computeHandWallTuck(mKrEntry, 'left', -0.22, -0.11, -0.54).forwardTuck).toBe(0);
      expect(computeHandWallTuck(mKrExit, 'left', -0.22, -0.11, -0.54).forwardTuck).toBe(0);

      // 4. Burial Chamber sarcophagus lid facing at contact (hands retract and never cross center)
      const mSarc = cameraMatrix([0, -1.9, -108.52], [0, -2.13, -109.25]);
      const lSarc = computeHandWallTuck(mSarc, 'left', -0.22, -0.11, -0.54);
      const rSarc = computeHandWallTuck(mSarc, 'right', 0.22, -0.11, -0.52);
      expect(lSarc.forwardTuck).toBeGreaterThan(0.7);
      expect(rSarc.forwardTuck).toBeGreaterThan(0.7);
      expect(-0.22 + lSarc.offsetX).toBeLessThan(-0.08);
      expect(0.22 + rSarc.offsetX).toBeGreaterThan(0.08);

      // 5. Escape boulder heap looking down (visible vs hidden)
      const mEscape = cameraMatrix([0, 0.45, 3.35], [0, -0.15, 2.0]);
      expect(computeHandWallTuck(mEscape, 'left', -0.22, -0.11, -0.54).forwardTuck).toBeGreaterThan(0.6);
      escapeHeap.visible = false;
      syncDynamicStoneObstacles(handsRoot);
      expect(computeHandWallTuck(mEscape, 'left', -0.22, -0.11, -0.54).forwardTuck).toBe(0);
    } finally {
      clearDynamicStoneObstacles();
    }
  });
});
