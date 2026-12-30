/**
 * Order 334: Desktop held burial mask stays at normal hand size and distance when
 * brushing walls and pillars (e.g. Gallery during escape), while non-mask desktop
 * tools and headset paths (controllers, tracked hands) behave identically to before.
 */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { buildExplorerHandsPair } from './models';
import { withDesktopMask, withDesktopHeldTools } from './desktopPrybar';
import { computeHandWallTuck, enforceHandPairSeparation } from './wallClearance';

/** Camera brushing Gallery Painted gilded pillar left 5 (centre [-3.95, -0.75, -87.85], inner face x = -3.50), facing +Z (escape). */
function makeGalleryPillarBrushCamera(): THREE.PerspectiveCamera {
  const cam = new THREE.PerspectiveCamera(65, 16 / 9, 0.05, 200);
  cam.position.set(-3.30, 1.56, -88.25);
  cam.rotation.set(0, Math.PI, 0);
  cam.updateMatrixWorld(true);
  return cam;
}

describe('Order 334: desktop held mask wall clearance', () => {
  it('raw computeHandWallTuck pulls the right hand sharply inward/toward the lens when brushing a Gallery pillar', () => {
    const cam = makeGalleryPillarBrushCamera();
    const raw = computeHandWallTuck(cam.matrixWorld, 'right', 0.22, -0.11, -0.52);
    expect(Math.hypot(raw.offsetX, raw.offsetZ)).toBeGreaterThan(0.15);
  });

  it('withDesktopMask keeps rightTuck at zero and mask at normal desktop hand distance next to a Gallery pillar, and cleans up after', () => {
    const scene = new THREE.Scene();
    const pair = buildExplorerHandsPair();
    scene.add(pair.root);
    const cam = makeGalleryPillarBrushCamera();
    const mask = new THREE.Group();
    mask.name = 'test_burial_mask';
    scene.add(mask);

    const rightTuck = pair.root.getObjectByName('explorer_hand_tuck_right')!;
    expect(rightTuck).toBeTruthy();

    let camLocalMaskPos = new THREE.Vector3();
    let tuckPosLen = -1;
    let tuckRotLen = -1;

    withDesktopMask(cam, pair, mask, () => {
      scene.updateMatrixWorld(true);
      tuckPosLen = rightTuck.position.length();
      tuckRotLen = Math.hypot(rightTuck.rotation.x, rightTuck.rotation.y, rightTuck.rotation.z);
      const worldPos = new THREE.Vector3();
      mask.getWorldPosition(worldPos);
      camLocalMaskPos = cam.worldToLocal(worldPos.clone());
    });

    expect(tuckPosLen).toBe(0);
    expect(tuckRotLen).toBe(0);
    // Normal desktop hand distance (~0.52 m forward of the lens, not pulled to ~0.14 m)
    expect(camLocalMaskPos.z).toBeLessThan(-0.40);
    expect(camLocalMaskPos.x).toBeGreaterThan(0.10);
    // Suppression flag is cleaned up after draw
    expect(pair.root.userData.suppressRightWallTuck).toBeUndefined();
  });

  it('withDesktopHeldTools suppresses wall tuck for the mask hand (torch + mask) while non-mask desktop tools still tuck', () => {
    const scene = new THREE.Scene();
    const pair = buildExplorerHandsPair();
    scene.add(pair.root);
    const cam = makeGalleryPillarBrushCamera();
    const torch = new THREE.Group();
    const mask = new THREE.Group();
    const prybar = new THREE.Group();
    scene.add(torch, mask, prybar);

    const rightTuck = pair.root.getObjectByName('explorer_hand_tuck_right')!;

    // 1. Torch (left) + Mask (right): rightTuck stays 0
    let maskTuckLen = -1;
    withDesktopHeldTools(
      cam,
      pair,
      {
        left: { obj: torch, grip: 'torch' },
        right: { obj: mask, grip: 'mask' },
      },
      () => {
        scene.updateMatrixWorld(true);
        maskTuckLen = rightTuck.position.length();
      },
    );
    expect(maskTuckLen).toBe(0);
    expect(pair.root.userData.suppressRightWallTuck).toBeUndefined();
    expect(pair.root.userData.suppressLeftWallTuck).toBeUndefined();

    // 2. Torch (left) + Pry bar (right): non-mask tool still gets normal wall tuck
    let prybarTuckLen = 0;
    withDesktopHeldTools(
      cam,
      pair,
      {
        left: { obj: torch, grip: 'torch' },
        right: { obj: prybar, grip: 'prybar' },
      },
      () => {
        scene.updateMatrixWorld(true);
        prybarTuckLen = rightTuck.position.length();
      },
    );
    expect(prybarTuckLen).toBeGreaterThan(0.15);
  });

  it('headset paths (controllers and tracked hands) without desktop wrappers apply the exact same wall tuck as before', () => {
    const scene = new THREE.Scene();
    const pair = buildExplorerHandsPair();
    scene.add(pair.root);
    const cam = makeGalleryPillarBrushCamera();

    pair.root.visible = true;
    pair.root.position.copy(cam.position);
    pair.root.quaternion.copy(cam.quaternion);
    pair.left.root.position.set(-0.22, -0.11, -0.52);
    pair.right.root.position.set(0.22, -0.11, -0.52);
    scene.updateMatrixWorld(true);

    const rawLeft = computeHandWallTuck(pair.root.matrixWorld, 'left', -0.22, -0.11, -0.52);
    const rawRight = computeHandWallTuck(pair.root.matrixWorld, 'right', 0.22, -0.11, -0.52);
    const [expectedL, expectedR] = enforceHandPairSeparation(rawLeft, rawRight, -0.22, 0.22);

    const leftTuck = pair.root.getObjectByName('explorer_hand_tuck_left')!;
    const rightTuck = pair.root.getObjectByName('explorer_hand_tuck_right')!;

    expect(leftTuck.position.x).toBeCloseTo(expectedL.offsetX, 6);
    expect(leftTuck.position.y).toBeCloseTo(expectedL.offsetY, 6);
    expect(leftTuck.position.z).toBeCloseTo(expectedL.offsetZ, 6);
    expect(rightTuck.position.x).toBeCloseTo(expectedR.offsetX, 6);
    expect(rightTuck.position.y).toBeCloseTo(expectedR.offsetY, 6);
    expect(rightTuck.position.z).toBeCloseTo(expectedR.offsetZ, 6);
  });
});
