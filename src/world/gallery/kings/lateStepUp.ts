import * as THREE from 'three';

/**
 * Ruling 538pg item 1: a king's full files that came late (refused before, the player perhaps inside by now) are
 * put on him only while the viewer is at least `minDistM` from him: beyond the distance at which the lighter model
 * is already the one drawn, so nothing changes under the viewer's eyes at close range. From there the usual switch
 * (registerKingLod, ./lod.ts) brings the full model in as the viewer walks up, as in every other visit.
 *
 * Kept apart from ./lod.ts, which is part of the first download: this is read with the Gallery.
 */
const lateStepUps: Array<{ center: THREE.Vector3; minDistM: number; putOn: () => void }> = [];
const _viewer = new THREE.Vector3();
// Where the viewer stood at the last draw of the view since files last came late (the headset's path, below).
const _lastDrawn = new THREE.Vector3();
let drawnSinceLastCame = false;

/** Waits to call `putOn` until the viewer is at least `minDistM` from `worldCenter`. Returns a call that drops the wait. */
export function putOnWhenFartherThan(
  worldCenter: readonly [number, number, number],
  minDistM: number,
  putOn: () => void,
): () => void {
  const wait = { center: new THREE.Vector3(worldCenter[0], worldCenter[1], worldCenter[2]), minDistM, putOn };
  lateStepUps.push(wait);
  // A place seen before these files came does not count for them.
  drawnSinceLastCame = false;
  return () => {
    const idx = lateStepUps.indexOf(wait);
    if (idx >= 0) lateStepUps.splice(idx, 1);
  };
}

/** How many kings wait, for the viewer to be far enough, to be given their late full files. */
export function lateStepUpsWaiting(): number {
  return lateStepUps.length;
}

/** Each drawn frame, before the picture: gives every waiting king his late full files if the viewer is far enough. */
export function putOnLateStepUps(camera: THREE.Camera): void {
  if (lateStepUps.length === 0) return;
  camera.getWorldPosition(_viewer);
  putOnFrom(_viewer);
}

function putOnFrom(viewer: THREE.Vector3): void {
  for (let i = lateStepUps.length - 1; i >= 0; i--) {
    const wait = lateStepUps[i]!;
    if (viewer.distanceTo(wait.center) < wait.minDistM) continue;
    lateStepUps.splice(i, 1);
    wait.putOn();
  }
}

/**
 * The headset's path. The session draws the scene itself (core/engine.ts drawSession) and does not ask the Gallery
 * for the room's picture of itself, so nothing there hands the Gallery a camera. A part of the Gallery that is
 * drawn notes here where the viewer is, at each draw of the view (not at a draw for the room's picture of itself).
 * Nothing is put on in the middle of a draw: that is done at the next step of the scene, below.
 *
 * The camera's place is read as the draw has it. The session's eyes are placed in the world by the session alone,
 * so they are not asked to place themselves (no getWorldPosition).
 */
export function noteLateStepUpViewer(camera: THREE.Camera): void {
  if (lateStepUps.length === 0) return;
  _lastDrawn.setFromMatrixPosition(camera.matrixWorld);
  drawnSinceLastCame = true;
}

/** At a step of the scene: full files that came late go on, judged from where the viewer was last drawn. */
export function putOnLateStepUpsFromLastDraw(): void {
  if (lateStepUps.length === 0 || !drawnSinceLastCame) return;
  putOnFrom(_lastDrawn);
}
