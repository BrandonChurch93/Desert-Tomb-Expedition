import { Mesh, Quaternion, Vector3, type Object3D, type PerspectiveCamera } from 'three';
import type { ExplorerHandsPair, HandGripPose } from './models';
import { desktopSleevePanel } from './sleeve';

export const SWING_WIND = .12, SWING_DRIVE = .30, SWING_END = .60;
const rest = [.22, -.11, -.52, .14, -.24, .12];
const wind = [.32, -.08, -.37, -.70, -.34, -.41];
const follow = [-.15, -.69, -.94, .95, .30, .34];
const eyeX = new Vector3(1, 0, 0);
const smooth = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t*t*(3-2*t); };

function poseWrist(hand: Object3D, age: number) {
  if (age < 0 || age >= SWING_END) {
    hand.position.set(rest[0], rest[1], rest[2]); hand.rotation.set(rest[3], rest[4], rest[5]); return;
  }
  const [a,b,u,lift] = age <= SWING_WIND
    ? [rest,wind,smooth(age/SWING_WIND),smooth(age/SWING_WIND)] as const
    : age <= SWING_DRIVE ? (() => {
      const t = (age-SWING_WIND)/(SWING_DRIVE-SWING_WIND);
      return [wind,follow,smooth(t/.30),t <= .60 ? 1 : 1-smooth((t-.60)/.40)] as const;
    })()
    : (() => {
      const rec = (age-SWING_DRIVE)/(SWING_END-SWING_DRIVE);
      return [follow,rest,rec <= .25 ? 0 : smooth((rec-.25)/.75),0] as const;
    })();
  const p = a.map((v,i) => v+(b[i]-v)*u);
  hand.position.set(p[0],p[1],p[2]); hand.rotation.set(p[3],p[4],p[5],'XYZ');
  const q = new Quaternion().setFromAxisAngle(eyeX, .50*lift);
  hand.position.applyQuaternion(q); hand.quaternion.premultiply(q);
}

const restLeft = [-.22, -.11, -.52, .14, .24, -.12];
// Order 417 (F10): lower-right/left desktop carry pose for the burial mask so it sits cleanly
// in the lower corner instead of covering the right half of the desktop view.
const maskDesktopRest = [rest[0] + 0.11, rest[1] - 0.16, rest[2] - 0.14, rest[3] + 0.12, rest[4] - 0.10, rest[5] + 0.06];
const maskDesktopRestLeft = [restLeft[0] - 0.11, restLeft[1] - 0.16, restLeft[2] - 0.14, restLeft[3] + 0.12, restLeft[4] + 0.10, restLeft[5] - 0.06];

/** Only the ordinary desktop frame borrows the actual rig. Keep the inventory, world prop,
 * film mounts and XR state untouched, including when a renderer throws. No second mesh. */
export function withDesktopPrybar<T>(
  camera: PerspectiveCamera,
  pair: ExplorerHandsPair,
  bar: Object3D,
  draw: () => T,
  age = Infinity,
  jewel: Object3D | null = null,
): T {
  const { root, left, right } = pair;
  const parent = bar.parent;
  const jewelParent = jewel?.parent ?? null;
  const rootPosition = root.position.clone(), rootRotation = root.rotation.clone();
  const handPosition = right.root.position.clone(), handRotation = right.root.rotation.clone();
  const leftPosition = left.root.position.clone(), leftRotation = left.root.rotation.clone();
  const barPosition = bar.position.clone(), barRotation = bar.rotation.clone();
  const jewelPosition = jewel?.position.clone(), jewelRotation = jewel?.rotation.clone();
  const pairOn = root.visible, leftOn = left.root.visible, rightOn = right.root.visible, barOn = bar.visible;
  const jewelOn = jewel?.visible ?? false;
  const grip = right.grip;
  const leftGrip = left.grip;
  const cloth = right.root.getObjectByName('explorer_cuff_canvas_right');
  const canvas = cloth instanceof Mesh && cloth.geometry.userData.explorerSleeveFitted ? cloth : null;
  const originalPanel = canvas?.geometry;
  try {
    if (canvas) canvas.geometry = desktopSleevePanel(canvas);
    root.position.copy(camera.position);
    root.quaternion.copy(camera.quaternion);
    root.visible = right.root.visible = bar.visible = true;
    left.root.visible = jewel !== null;
    poseWrist(right.root, age);
    if (grip !== 'prybar') right.setGrip('prybar');
    right.toolMount.add(bar);
    bar.position.set(0, -.06, 0);
    bar.rotation.set(-.24, -.35, -.10);
    if (jewel) {
      left.root.position.set(restLeft[0], restLeft[1], restLeft[2]);
      left.root.rotation.set(restLeft[3], restLeft[4], restLeft[5]);
      if (leftGrip !== 'key') left.setGrip('key');
      left.toolMount.add(jewel);
      jewel.position.set(0, 0, 0);
      jewel.rotation.set(0, 0, 0);
      jewel.visible = true;
    }
    root.updateWorldMatrix(true, true);
    return draw();
  } finally {
    if (canvas && originalPanel) canvas.geometry = originalPanel;
    if (parent) parent.add(bar); else bar.removeFromParent();
    bar.position.copy(barPosition); bar.rotation.copy(barRotation); bar.visible = barOn;
    if (jewel) {
      if (jewelParent) jewelParent.add(jewel); else jewel.removeFromParent();
      if (jewelPosition) jewel.position.copy(jewelPosition);
      if (jewelRotation) jewel.rotation.copy(jewelRotation);
      jewel.visible = jewelOn;
      if (leftGrip !== 'key') left.setGrip(leftGrip);
      left.root.position.copy(leftPosition); left.root.rotation.copy(leftRotation);
    }
    if (grip !== 'prybar') right.setGrip(grip);
    right.root.position.copy(handPosition); right.root.rotation.copy(handRotation);
    root.position.copy(rootPosition); root.rotation.copy(rootRotation);
    root.visible = pairOn; left.root.visible = leftOn; right.root.visible = rightOn;
    root.updateWorldMatrix(true, true); bar.updateWorldMatrix(true, false);
    if (jewel) jewel.updateWorldMatrix(true, false);
  }
}

/** Ordinary desktop frame mounting the taken Treasury gold scorpion jewel in the right hand (494sq). */
export function withDesktopJewel<T>(
  camera: PerspectiveCamera,
  pair: ExplorerHandsPair,
  jewel: Object3D,
  draw: () => T,
): T {
  const { root, left, right } = pair;
  const parent = jewel.parent;
  const rootPosition = root.position.clone(), rootRotation = root.rotation.clone();
  const handPosition = right.root.position.clone(), handRotation = right.root.rotation.clone();
  const jewelPosition = jewel.position.clone(), jewelRotation = jewel.rotation.clone();
  const pairOn = root.visible, leftOn = left.root.visible, rightOn = right.root.visible, jewelOn = jewel.visible;
  const grip = right.grip;
  const cloth = right.root.getObjectByName('explorer_cuff_canvas_right');
  const canvas = cloth instanceof Mesh && cloth.geometry.userData.explorerSleeveFitted ? cloth : null;
  const originalPanel = canvas?.geometry;
  try {
    if (canvas) canvas.geometry = desktopSleevePanel(canvas);
    root.position.copy(camera.position);
    root.quaternion.copy(camera.quaternion);
    root.visible = right.root.visible = jewel.visible = true;
    left.root.visible = false;
    right.root.position.set(rest[0], rest[1], rest[2]);
    right.root.rotation.set(rest[3], rest[4], rest[5]);
    if (grip !== 'key') right.setGrip('key');
    right.toolMount.add(jewel);
    jewel.position.set(0, 0, 0);
    jewel.rotation.set(0, 0, 0);
    root.updateWorldMatrix(true, true);
    return draw();
  } finally {
    if (canvas && originalPanel) canvas.geometry = originalPanel;
    if (parent) parent.add(jewel); else jewel.removeFromParent();
    jewel.position.copy(jewelPosition); jewel.rotation.copy(jewelRotation); jewel.visible = jewelOn;
    if (grip !== 'key') right.setGrip(grip);
    right.root.position.copy(handPosition); right.root.rotation.copy(handRotation);
    root.position.copy(rootPosition); root.rotation.copy(rootRotation);
    root.visible = pairOn; left.root.visible = leftOn; right.root.visible = rightOn;
    root.updateWorldMatrix(true, true); jewel.updateWorldMatrix(true, false);
  }
}

/** Ordinary desktop frame mounting the carried gold burial mask in the right hand (494vf / Ruling 538tk). */
export function withDesktopMask<T>(
  camera: PerspectiveCamera,
  pair: ExplorerHandsPair,
  mask: Object3D,
  draw: () => T,
): T {
  const { root, left, right } = pair;
  const parent = mask.parent;
  const rootPosition = root.position.clone(), rootRotation = root.rotation.clone();
  const handPosition = right.root.position.clone(), handRotation = right.root.rotation.clone();
  const maskPosition = mask.position.clone(), maskRotation = mask.rotation.clone();
  const pairOn = root.visible, leftOn = left.root.visible, rightOn = right.root.visible, maskOn = mask.visible;
  const grip = right.grip;
  const cloth = right.root.getObjectByName('explorer_cuff_canvas_right');
  const canvas = cloth instanceof Mesh && cloth.geometry.userData.explorerSleeveFitted ? cloth : null;
  const originalPanel = canvas?.geometry;
  const prevSuppressRight = root.userData.suppressRightWallTuck;
  try {
    if (canvas) canvas.geometry = desktopSleevePanel(canvas);
    root.userData.suppressRightWallTuck = true;
    root.position.copy(camera.position);
    root.quaternion.copy(camera.quaternion);
    root.visible = right.root.visible = mask.visible = true;
    left.root.visible = false;
    right.root.position.set(maskDesktopRest[0], maskDesktopRest[1], maskDesktopRest[2]);
    right.root.rotation.set(maskDesktopRest[3], maskDesktopRest[4], maskDesktopRest[5]);
    if (grip !== 'mask') right.setGrip('mask');
    right.toolMount.add(mask);
    mask.position.set(0, 0, 0);
    mask.rotation.set(0, 0, 0);
    root.updateWorldMatrix(true, true);
    return draw();
  } finally {
    if (prevSuppressRight === undefined) delete root.userData.suppressRightWallTuck;
    else root.userData.suppressRightWallTuck = prevSuppressRight;
    if (canvas && originalPanel) canvas.geometry = originalPanel;
    if (parent) parent.add(mask); else mask.removeFromParent();
    mask.position.copy(maskPosition); mask.rotation.copy(maskRotation); mask.visible = maskOn;
    if (grip !== 'mask') right.setGrip(grip);
    right.root.position.copy(handPosition); right.root.rotation.copy(handRotation);
    root.position.copy(rootPosition); root.rotation.copy(rootRotation);
    root.visible = pairOn; left.root.visible = leftOn; right.root.visible = rightOn;
    root.updateWorldMatrix(true, true); mask.updateWorldMatrix(true, false);
  }
}

export interface DesktopHeldMount {
  obj: Object3D;
  grip: HandGripPose;
  offset?: readonly [number, number, number];
  rotation?: readonly [number, number, number];
  swingAge?: number;
}

/** Ordinary desktop frame mounting any held tool(s) in left and/or right hand (494vx / Ruling 538tu).
 * Borrows the actual rig for the frame and restores every field in finally, including on throw. */
export function withDesktopHeldTools<T>(
  camera: PerspectiveCamera,
  pair: ExplorerHandsPair,
  mounts: { left?: DesktopHeldMount | null; right?: DesktopHeldMount | null },
  draw: () => T,
): T {
  const { root, left, right } = pair;
  const leftMount = mounts.left ?? null;
  const rightMount = mounts.right ?? null;
  const rootPosition = root.position.clone(), rootRotation = root.rotation.clone();
  const leftPosition = left.root.position.clone(), leftRotation = left.root.rotation.clone();
  const rightPosition = right.root.position.clone(), rightRotation = right.root.rotation.clone();
  const pairOn = root.visible, leftOn = left.root.visible, rightOn = right.root.visible;
  const leftGrip = left.grip, rightGrip = right.grip;
  const leftSaved = leftMount ? {
    parent: leftMount.obj.parent,
    position: leftMount.obj.position.clone(),
    rotation: leftMount.obj.rotation.clone(),
    visible: leftMount.obj.visible,
  } : null;
  const rightSaved = rightMount ? {
    parent: rightMount.obj.parent,
    position: rightMount.obj.position.clone(),
    rotation: rightMount.obj.rotation.clone(),
    visible: rightMount.obj.visible,
  } : null;
  const rightCloth = rightMount ? right.root.getObjectByName('explorer_cuff_canvas_right') : null;
  const rightCanvas = rightCloth instanceof Mesh && rightCloth.geometry.userData.explorerSleeveFitted ? rightCloth : null;
  const rightOriginalPanel = rightCanvas?.geometry;
  const leftCloth = leftMount ? left.root.getObjectByName('explorer_cuff_canvas_left') : null;
  const leftCanvas = leftCloth instanceof Mesh && leftCloth.geometry.userData.explorerSleeveFitted ? leftCloth : null;
  const leftOriginalPanel = leftCanvas?.geometry;
  const prevSuppressLeft = root.userData.suppressLeftWallTuck;
  const prevSuppressRight = root.userData.suppressRightWallTuck;
  try {
    if (rightCanvas) rightCanvas.geometry = desktopSleevePanel(rightCanvas);
    if (leftCanvas) leftCanvas.geometry = desktopSleevePanel(leftCanvas);
    if (leftMount?.grip === 'mask') root.userData.suppressLeftWallTuck = true;
    if (rightMount?.grip === 'mask') root.userData.suppressRightWallTuck = true;
    root.position.copy(camera.position);
    root.quaternion.copy(camera.quaternion);
    root.visible = true;
    left.root.visible = leftMount !== null;
    right.root.visible = rightMount !== null;
    if (rightMount) {
      if (rightMount.swingAge !== undefined) {
        poseWrist(right.root, rightMount.swingAge);
      } else if (rightMount.grip === 'disc') {
        right.root.position.set(rest[0] + 0.04, rest[1] - 0.12, rest[2] - 0.06);
        right.root.rotation.set(rest[3] + 0.32, rest[4], rest[5]);
      } else if (rightMount.grip === 'mask') {
        right.root.position.set(maskDesktopRest[0], maskDesktopRest[1], maskDesktopRest[2]);
        right.root.rotation.set(maskDesktopRest[3], maskDesktopRest[4], maskDesktopRest[5]);
      } else {
        right.root.position.set(rest[0], rest[1], rest[2]);
        right.root.rotation.set(rest[3], rest[4], rest[5]);
      }
      if (rightGrip !== rightMount.grip) right.setGrip(rightMount.grip);
      right.toolMount.add(rightMount.obj);
      const off = rightMount.offset ?? [0, 0, 0];
      const rot = rightMount.rotation ?? [0, 0, 0];
      rightMount.obj.position.set(off[0], off[1], off[2]);
      rightMount.obj.rotation.set(rot[0], rot[1], rot[2], 'XYZ');
      rightMount.obj.visible = true;
    }
    if (leftMount) {
      if (leftMount.grip === 'disc') {
        left.root.position.set(restLeft[0] - 0.04, restLeft[1] - 0.12, restLeft[2] - 0.06);
        left.root.rotation.set(restLeft[3] + 0.32, restLeft[4], restLeft[5]);
      } else if (leftMount.grip === 'mask') {
        left.root.position.set(maskDesktopRestLeft[0], maskDesktopRestLeft[1], maskDesktopRestLeft[2]);
        left.root.rotation.set(maskDesktopRestLeft[3], maskDesktopRestLeft[4], maskDesktopRestLeft[5]);
      } else {
        left.root.position.set(restLeft[0], restLeft[1], restLeft[2]);
        left.root.rotation.set(restLeft[3], restLeft[4], restLeft[5]);
      }
      if (leftGrip !== leftMount.grip) left.setGrip(leftMount.grip);
      left.toolMount.add(leftMount.obj);
      const off = leftMount.offset ?? [0, 0, 0];
      const rot = leftMount.rotation ?? [0, 0, 0];
      leftMount.obj.position.set(off[0], off[1], off[2]);
      leftMount.obj.rotation.set(rot[0], rot[1], rot[2], 'XYZ');
      leftMount.obj.visible = true;
    }
    root.updateWorldMatrix(true, true);
    return draw();
  } finally {
    if (prevSuppressLeft === undefined) delete root.userData.suppressLeftWallTuck;
    else root.userData.suppressLeftWallTuck = prevSuppressLeft;
    if (prevSuppressRight === undefined) delete root.userData.suppressRightWallTuck;
    else root.userData.suppressRightWallTuck = prevSuppressRight;
    if (rightCanvas && rightOriginalPanel) rightCanvas.geometry = rightOriginalPanel;
    if (leftCanvas && leftOriginalPanel) leftCanvas.geometry = leftOriginalPanel;
    if (rightMount && rightSaved) {
      if (rightSaved.parent) rightSaved.parent.add(rightMount.obj); else rightMount.obj.removeFromParent();
      rightMount.obj.position.copy(rightSaved.position);
      rightMount.obj.rotation.copy(rightSaved.rotation);
      rightMount.obj.visible = rightSaved.visible;
      if (rightGrip !== rightMount.grip) right.setGrip(rightGrip);
      right.root.position.copy(rightPosition); right.root.rotation.copy(rightRotation);
    }
    if (leftMount && leftSaved) {
      if (leftSaved.parent) leftSaved.parent.add(leftMount.obj); else leftMount.obj.removeFromParent();
      leftMount.obj.position.copy(leftSaved.position);
      leftMount.obj.rotation.copy(leftSaved.rotation);
      leftMount.obj.visible = leftSaved.visible;
      if (leftGrip !== leftMount.grip) left.setGrip(leftGrip);
      left.root.position.copy(leftPosition); left.root.rotation.copy(leftRotation);
    }
    root.position.copy(rootPosition); root.rotation.copy(rootRotation);
    root.visible = pairOn; left.root.visible = leftOn; right.root.visible = rightOn;
    root.updateWorldMatrix(true, true);
    if (rightMount) rightMount.obj.updateWorldMatrix(true, false);
    if (leftMount) leftMount.obj.updateWorldMatrix(true, false);
  }
}
