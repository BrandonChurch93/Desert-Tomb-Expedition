import { Mesh, Quaternion, Vector3, type Object3D, type PerspectiveCamera } from 'three';
import type { ExplorerHandsPair } from './models';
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

/** Only the ordinary desktop frame borrows the actual rig. Keep the inventory, world prop,
 * film mounts and XR state untouched, including when a renderer throws. No second mesh. */
export function withDesktopPrybar<T>(
  camera: PerspectiveCamera, pair: ExplorerHandsPair, bar: Object3D, draw: () => T, age = Infinity,
): T {
  const { root, left, right } = pair;
  const parent = bar.parent;
  const rootPosition = root.position.clone(), rootRotation = root.rotation.clone();
  const handPosition = right.root.position.clone(), handRotation = right.root.rotation.clone();
  const barPosition = bar.position.clone(), barRotation = bar.rotation.clone();
  const pairOn = root.visible, leftOn = left.root.visible, rightOn = right.root.visible, barOn = bar.visible;
  const grip = right.grip;
  const cloth = right.root.getObjectByName('explorer_cuff_canvas_right');
  const canvas = cloth instanceof Mesh && cloth.geometry.userData.explorerSleeveFitted ? cloth : null;
  const originalPanel = canvas?.geometry;
  try {
    if (canvas) canvas.geometry = desktopSleevePanel(canvas);
    root.position.copy(camera.position);
    root.quaternion.copy(camera.quaternion);
    root.visible = right.root.visible = bar.visible = true;
    left.root.visible = false;
    poseWrist(right.root, age);
    if (grip !== 'prybar') right.setGrip('prybar');
    right.toolMount.add(bar);
    bar.position.set(0, -.06, 0);
    bar.rotation.set(-.24, -.35, -.10);
    root.updateWorldMatrix(true, true);
    return draw();
  } finally {
    if (canvas && originalPanel) canvas.geometry = originalPanel;
    if (parent) parent.add(bar); else bar.removeFromParent();
    bar.position.copy(barPosition); bar.rotation.copy(barRotation); bar.visible = barOn;
    if (grip !== 'prybar') right.setGrip(grip);
    right.root.position.copy(handPosition); right.root.rotation.copy(handRotation);
    root.position.copy(rootPosition); root.rotation.copy(rootRotation);
    root.visible = pairOn; left.root.visible = leftOn; right.root.visible = rightOn;
    root.updateWorldMatrix(true, true); bar.updateWorldMatrix(true, false);
  }
}
