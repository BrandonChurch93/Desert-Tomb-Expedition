// Reads one frame of a WebXR session into a SessionSample (src/walk/session-input.ts): the head and both hands
// in the session's own floor space. This file reads the session and decides nothing; it reads no clock.
import type { SessionHandSample, SessionSample } from './session-input';

// Thumb-to-fingertip distance (m) mapped to [0, 1] for tracked-hands index/middle pinch (Ruling 538qd).
const PINCH_CLOSED_M = 0.022;
const PINCH_OPEN_M = 0.04;

function pinchFromThumbPose(
  frame: any,
  space: any,
  hand: any,
  thumbPos: { x: number; y: number; z: number } | null,
  tipJointName: string,
): number {
  if (!thumbPos || !hand || typeof frame.getJointPose !== 'function') return 0;
  const tipJoint = hand.get(tipJointName);
  if (!tipJoint) return 0;
  const tipPose = frame.getJointPose(tipJoint, space);
  if (!tipPose) return 0;
  const b = tipPose.transform.position;
  const dist = Math.hypot(thumbPos.x - b.x, thumbPos.y - b.y, thumbPos.z - b.z);
  if (dist <= PINCH_CLOSED_M) return 1;
  if (dist >= PINCH_OPEN_M) return 0;
  return (PINCH_OPEN_M - dist) / (PINCH_OPEN_M - PINCH_CLOSED_M);
}

function handOf(frame: any, space: any, source: any): SessionHandSample | null {
  if (!source) return null;
  const isHand = Boolean(source.hand);
  let pose: any = null;
  let thumbPos: { x: number; y: number; z: number } | null = null;
  if (isHand && typeof frame.getJointPose === 'function') {
    const wrist = source.hand.get('wrist');
    if (wrist) pose = frame.getJointPose(wrist, space);
    // Order 395: query thumb-tip once per hand and reuse for both index & middle pinch.
    const thumbJoint = source.hand.get('thumb-tip');
    if (thumbJoint) {
      const tp = frame.getJointPose(thumbJoint, space);
      if (tp) thumbPos = tp.transform.position;
    }
  }
  if (!pose && source.gripSpace) pose = frame.getPose(source.gripSpace, space);
  if (!pose) return null;
  const p = pose.transform.position;
  const o = pose.transform.orientation;
  const pad = source.gamepad;
  const button = (i: number): number => (pad && pad.buttons && pad.buttons[i] ? Number(pad.buttons[i].value) || 0 : 0);
  const axis = (i: number): number => (pad && pad.axes && pad.axes.length > i ? Number(pad.axes[i]) || 0 : 0);
  // The xr-standard mapping: button 0 trigger (a tracked hand's pinch), 1 squeeze, 3 the stick's click; axes 2, 3 the stick.
  return {
    kind: isHand ? 'hand' : 'controller',
    position: [p.x, p.y, p.z],
    quaternion: [o.x, o.y, o.z, o.w],
    squeeze: isHand ? 0 : button(1),
    pinch: isHand ? Math.max(button(0), pinchFromThumbPose(frame, space, source.hand, thumbPos, 'index-finger-tip')) : button(0),
    middlePinch: isHand ? pinchFromThumbPose(frame, space, source.hand, thumbPos, 'middle-finger-tip') : 0,
    stick: isHand ? [0, 0] : [axis(2), axis(3)],
    stickPressed: isHand ? false : Boolean(pad && pad.buttons && pad.buttons[3] && pad.buttons[3].pressed),
  };
}

/** The sample of this frame, or null while the session gives no place for the head. */
export function readSessionSample(frame: any, space: any, session: any): SessionSample | null {
  if (!frame || !space || !session) return null;
  const viewer = frame.getViewerPose(space);
  if (!viewer) return null;
  const hp = viewer.transform.position;
  const ho = viewer.transform.orientation;
  let left: any = null;
  let right: any = null;
  for (const source of session.inputSources as Iterable<any>) {
    if (source.handedness === 'left' && !left) left = source;
    else if (source.handedness === 'right' && !right) right = source;
  }
  return {
    head: { position: [hp.x, hp.y, hp.z], quaternion: [ho.x, ho.y, ho.z, ho.w] },
    left: handOf(frame, space, left),
    right: handOf(frame, space, right),
  };
}
