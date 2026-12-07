import type { Object3D, PerspectiveCamera } from 'three';
import type { ExplorerHandsPair } from './models';

/** Only the ordinary desktop frame borrows the actual rig. Keep the inventory, world prop,
 * film mounts and XR state untouched, including when a renderer throws. No second mesh. */
export function withDesktopPrybar<T>(
  camera: PerspectiveCamera, pair: ExplorerHandsPair, bar: Object3D, draw: () => T,
): T {
  const { root, left, right } = pair;
  const parent = bar.parent;
  const rootPosition = root.position.clone(), rootRotation = root.rotation.clone();
  const handPosition = right.root.position.clone(), handRotation = right.root.rotation.clone();
  const barPosition = bar.position.clone(), barRotation = bar.rotation.clone();
  const pairOn = root.visible, leftOn = left.root.visible, rightOn = right.root.visible, barOn = bar.visible;
  const grip = right.grip;
  try {
    root.position.copy(camera.position);
    root.quaternion.copy(camera.quaternion);
    root.visible = right.root.visible = bar.visible = true;
    left.root.visible = false;
    right.root.position.set(.22, -.11, -.52);
    right.root.rotation.set(.14, -.24, .12);
    if (grip !== 'prybar') right.setGrip('prybar');
    right.toolMount.add(bar);
    bar.position.set(0, -.06, 0);
    bar.rotation.set(-.24, -.35, -.10);
    root.updateWorldMatrix(true, true);
    return draw();
  } finally {
    if (parent) parent.add(bar); else bar.removeFromParent();
    bar.position.copy(barPosition); bar.rotation.copy(barRotation); bar.visible = barOn;
    if (grip !== 'prybar') right.setGrip(grip);
    right.root.position.copy(handPosition); right.root.rotation.copy(handRotation);
    root.position.copy(rootPosition); root.rotation.copy(rootRotation);
    root.visible = pairOn; left.root.visible = leftOn; right.root.visible = rightOn;
    root.updateWorldMatrix(true, true); bar.updateWorldMatrix(true, false);
  }
}
