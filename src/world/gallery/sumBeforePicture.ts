// A king's sum of light sheets, drawn before the visitor's picture and not from inside it (Ruling 538fn).
//
// Each king keeps one small picture, the sum of its light sheets, and draws it again when a torch's strength has
// changed. Until now that was asked for by a hook on one of the king's meshes, so the sum was drawn in the middle
// of the visitor's picture: three left the visitor's target, drew the small picture and came back.
//
// A king now also names that hooked mesh and its sum here. run() is called before the picture and draws the sum of
// every king whose hooked mesh three is about to draw for this camera: in the scene, visible up the tree, on the
// camera's layers, its material visible, and inside the camera's frustum (the same questions, in the same order,
// as WebGLRenderer.projectObject in three 0.185). A king out of view is left alone, as before, so it costs no pass.
//
// The king's own hook stays where it is. Its sum does nothing when it is already up to date, so the hook now only
// works where run() is not called (a headset, the mirror's six faces) or where this check and three disagree.

import * as THREE from 'three';

type Sum = (renderer: THREE.WebGLRenderer) => void;

export interface SumBeforePicture {
  /** `mesh` is the mesh whose drawing asks for `sum`. */
  readonly register: (mesh: THREE.Mesh, sum: Sum) => void;
  /** Draws the sums of the kings about to be drawn; returns how many were asked. */
  readonly run: (renderer: THREE.WebGLRenderer, scene: THREE.Object3D, camera: THREE.Camera) => number;
  readonly clear: () => void;
}

/** True where three is about to draw `mesh` in a picture of `scene` whose frustum is `frustum`. */
export function isAboutToBeDrawn(
  mesh: THREE.Mesh,
  scene: THREE.Object3D,
  cameraLayers: THREE.Layers,
  frustum: THREE.Frustum,
): boolean {
  let top: THREE.Object3D = mesh;
  for (let o: THREE.Object3D | null = mesh; o; o = o.parent) {
    if (!o.visible) return false;
    top = o;
  }
  if (top !== scene) return false;
  if (!mesh.layers.test(cameraLayers)) return false;
  const material = mesh.material;
  const shown = Array.isArray(material) ? material.some((m) => m.visible) : material.visible;
  if (!shown) return false;
  return !mesh.frustumCulled || frustum.intersectsObject(mesh);
}

export function createSumBeforePicture(): SumBeforePicture {
  const entries: Array<{ mesh: THREE.Mesh; sum: Sum }> = [];
  const frustum = new THREE.Frustum();
  const projScreen = new THREE.Matrix4();
  return {
    register: (mesh, sum) => {
      entries.push({ mesh, sum });
    },
    run: (renderer, scene, camera) => {
      if (entries.length === 0) return 0;
      // The camera's own place, as three is about to work it out for the picture.
      camera.updateWorldMatrix(true, false);
      projScreen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      frustum.setFromProjectionMatrix(projScreen, THREE.WebGLCoordinateSystem, camera.reversedDepth);
      let asked = 0;
      for (const entry of entries) {
        if (!isAboutToBeDrawn(entry.mesh, scene, camera.layers, frustum)) continue;
        entry.sum(renderer);
        asked++;
      }
      return asked;
    },
    clear: () => {
      entries.length = 0;
    },
  };
}
