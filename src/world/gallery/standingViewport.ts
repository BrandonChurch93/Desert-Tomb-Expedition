// The viewport that stands while a picture is being drawn, kept across a picture drawn from inside it.
//
// The hall draws small pictures of its own from inside the visitor's picture (the room's mirror capture in
// lighting.ts, the sum of the light sheets in architecture/loader.ts): each takes the renderer's target, draws,
// and hands the target back. On that hand-back three (0.185, WebGLRenderer.setRenderTarget) sets the viewport, the
// scissor and the scissor test again from the target's own numbers. For the screen, and for a target that holds one
// picture, those are the numbers that stood. For a headset they are not: the session's target is both eyes wide,
// and the eye being drawn stood in its own half (three sets an eye's viewport once, at the start of that eye, and
// not again). What was left of that eye was then drawn across both eyes, and the other eye was drawn over what it
// left behind (Ruling 538ev: seven frames in a row, one for each step of a room capture).
//
// readStandingViewport() reads the viewport before such a picture; restoreStandingViewport() puts it back after
// the target has been handed back, in three's own record (getCurrentViewport, which the hall's motes, embers and
// sparks read to place their points) and on the graphics card. Where the viewport already stands as it did (the
// screen, a target of one picture) nothing is touched and nothing is set.
//
// The scissor and the scissor test need nothing more than the hand-back itself: three does not change them between
// the eyes of one target, so the target's own numbers, which the hand-back has just set, are the ones that stood.

import * as THREE from 'three';

/** What these two functions use of a renderer; a stand-in without the viewport's record is left alone. */
export interface StandingViewportRenderer {
  getRenderTarget(): THREE.WebGLRenderTarget | null;
  setRenderTarget(target: THREE.WebGLRenderTarget | null, activeCubeFace?: number, activeMipmapLevel?: number): void;
  getCurrentViewport?: (target: THREE.Vector4) => THREE.Vector4;
  getActiveCubeFace?: () => number;
  getActiveMipmapLevel?: () => number;
  state?: { viewport(viewport: THREE.Vector4): void };
}

const now = new THREE.Vector4();
const lent = new THREE.Vector4();

/** Reads the viewport as it stands (device pixels) into `out`. False where the renderer keeps no such record. */
export function readStandingViewport(renderer: StandingViewportRenderer, out: THREE.Vector4): boolean {
  if (typeof renderer.getCurrentViewport !== 'function') return false;
  renderer.getCurrentViewport(out);
  return true;
}

/**
 * Puts the viewport back as `standing` after the target has been handed back. True when it had to be put back
 * (an eye of a headset), false when it already stood so (the screen, a target of one picture).
 */
export function restoreStandingViewport(renderer: StandingViewportRenderer, standing: THREE.Vector4): boolean {
  if (typeof renderer.getCurrentViewport !== 'function') return false;
  if (renderer.getCurrentViewport(now).equals(standing)) return false;
  const target = renderer.getRenderTarget();
  if (target) {
    // three takes the viewport from the target and from nowhere else: the target is lent the standing viewport for
    // the length of the one call, and has its own back straight after. The target, the face and the level do not
    // change, so nothing else does.
    lent.copy(target.viewport);
    target.viewport.copy(standing);
    try {
      const face = typeof renderer.getActiveCubeFace === 'function' ? renderer.getActiveCubeFace() : 0;
      const level = typeof renderer.getActiveMipmapLevel === 'function' ? renderer.getActiveMipmapLevel() : 0;
      renderer.setRenderTarget(target, face, level);
    } finally {
      target.viewport.copy(lent);
    }
  } else if (renderer.state) {
    // the screen: three's record follows the renderer's own viewport, which no picture inside has changed
    renderer.state.viewport(standing);
  }
  return true;
}
