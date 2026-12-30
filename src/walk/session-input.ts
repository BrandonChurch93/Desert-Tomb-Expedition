// What a headset session tracks, made into the inputs of a tick (kit/05-ARCHITECTURE.md, The state).
// The head, both hands, a squeeze or a pinch closes a hand, the other hand's stick walks, the main hand's
// stick turns as walk.turn has it. Nothing here reads a page, a clock or chance: a list of samples in, a state out.
import type { BoxCollider } from '../scenes/colliders';
import { holsterTool, type Vec3 } from '../hands/tools';
import type { HandSlot } from './state-table';
import type { WalkSimulation } from './simulation';
import { dropHeldLive, heldToolTouchUses, interactLive, stepLiveTicks, tryTouchLightGalleryTorch, tryTouchLightKeyRoomTorch, wrongToolTouchUses, type LiveInteractOptions, type LiveMoveInput, type LiveNumbers } from './live-step';
import { campTouchUses } from '../world/camp/campTouchUse';
import { footstepCueForState } from '../audio/soundEvents';
import { tryTouchLightPillarsOil } from '../world/pillars/oilTroughTouchUse';
import { tryTouchLightBurialOil } from '../world/burial/oilTouchLight';
import { tryFirePendingSessionMaskLift } from '../world/burial/pendingMaskLift';

export type Quat = readonly [number, number, number, number];

/** One hand as the session gives it, in the session's own floor space, metres. */
export interface SessionHandSample {
  kind: 'controller' | 'hand';
  position: Vec3;
  quaternion: Quat;
  /** A controller's squeeze, 0 to 1. */
  squeeze: number;
  /** A controller's trigger or a tracked hand's index pinch, 0 to 1. */
  pinch: number;
  /** A tracked hand's thumb-to-middle pinch, 0 to 1 (Ruling 538qd). */
  middlePinch?: number;
  stick: readonly [number, number];
  stickPressed: boolean;
}

/** One frame of a session: the head and both hands. A hand that is not tracked is null. */
export interface SessionSample {
  head: { position: Vec3; quaternion: Quat };
  left: SessionHandSample | null;
  right: SessionHandSample | null;
}

/** The main hand is the right one: the pry bar's hand in the hands' models (`hands.items`, hand "main"). */
export const MAIN_SIDE = 'right' as const;
export const OTHER_SIDE = 'left' as const;

/** Builder's numbers with no key in `config/showcase.json`. */
export const STICK_DEAD_ZONE = 0.15;
export const SNAP_FIRE_AT = 0.5;
export const SNAP_REARM_BELOW = 0.3;
export const HAND_CLOSES_AT = 0.5;
export const HAND_OPENS_BELOW = 0.3;
/** Tracked-hands arm-swing locomotion thresholds (Ruling 538ps / 538ql / 538qw): quiet floor, single-tick jump guard, run threshold, hold time, and opposing-travel dead band. */
export const HAND_SWING_MIN_MPS = 0.3;
export const HAND_SWING_MAX_MPS = 4.0;
export const HAND_SWING_RUN_MPS = 1.5;
export const HAND_SWING_HOLD_S = 0.12;
export const HAND_SWING_DEAD_BAND_M = 0.03;
/** Tracked-hands thumb-to-middle turn thresholds (Ruling 538qd). */
export const HAND_TURN_CLOSES_AT = 0.7;
export const HAND_TURN_OPENS_BELOW = 0.3;
export const HAND_TURN_MAX_SPEED_MPS = 0.35;
export const HAND_TURN_MIN_FWD_M = 0.15;
export const HAND_TURN_MAX_FWD_M = 0.75;
export const HAND_TURN_VIEW_TAN = 1.15;
export const HAND_TURN_MIN_DY_M = -0.65;
export const HAND_TURN_MAX_DY_M = 0.2;
export const HAND_TURN_PALM_FACE_MAX_DOT = 0.5;
export const HAND_TURN_REPEAT_S = 0.4;

export interface SessionNumbers {
  tickHz: number;
  turn: 'snap' | 'smooth';
  snapDegrees: number;
  smoothDegreesPerSecond: number;
}

export function sessionNumbers(config: any): SessionNumbers {
  const snapDeg = Number(config.walk.turn.snapDegrees);
  return {
    tickHz: config.clock.tickHz,
    turn: config.walk.turn.headset === 'smooth' ? 'smooth' : 'snap',
    snapDegrees: Number.isFinite(snapDeg) && snapDeg > 0 ? snapDeg : 30,
    smoothDegreesPerSecond: config.walk.turn.smoothDegreesPerSecond,
  };
}

/** Tracked-hands arm-swing state carried across frames (Ruling 538ps / 538pz / 538qw / 538rh / 538ri). */
export interface HandWalkState {
  prevOffset: { left: Vec3 | null; right: Vec3 | null };
  prevHeadLocal?: { left: Vec3 | null; right: Vec3 | null };
  swingHoldTicks: number;
  swingSpeed: number;
  swingTravelM: number;
  /** Direction of the active arm-swing stride: forward (+1/-1/0) and right (+1/-1/0). */
  dirForward: number;
  dirRight: number;
  /** Sign of the previous opposing forward swing (+1 / -1 / 0) for detecting step reversals. */
  lastSwingSign: number;
  /** True on the frame a new arm-swing step starts or reverses, consumed by stepSessionFrame for cue feedback. */
  stepFired: boolean;
}

/** Tracked-hands thumb-to-middle turn state carried across frames (Ruling 538qd). */
export interface HandTurnState {
  held: { left: boolean; right: boolean };
  blockedByIndex: { left: boolean; right: boolean };
  repeatTicks: { left: number; right: number };
  recentSpeed: { left: number; right: number };
  didTurn: boolean;
}

/** What the session carries from one stepped frame to the next. It is no part of the walker's state. */
export interface SessionRigState {
  started: boolean;
  /** The turn of the session's floor space in the world, radians about the upright. */
  rigYaw: number;
  /** The head's place in the session's floor space at the last stepped frame. */
  headX: number;
  headZ: number;
  turnArmed: boolean;
  closed: { main: boolean; other: boolean };
  using: { main: boolean; other: boolean };
  /** Ruling 538ri 2c / 538rj 4a (494rl): tracks a tracked-hand gear-jam pinch so opening the hand returns the pry bar to the belt. */
  jamPinchHolster?: { main: boolean; other: boolean };
  /** Order 391: tracks a tracked-hand tap-pinch Burial action (oil, unlock, lid, mask) so opening the fingers does not drop the held tool or lifted golden mask. */
  keepHeldOnRelease?: { main: boolean; other: boolean };
  /** Ruling 538se (494th): rig-local held-prybar swing tracker (never triggered by walking, running, turning, or set-backs). */
  prybarSwing?: { slot: HandSlot | null; prevLocal: Vec3 | null; cooldownTicks: number };
  handWalk: HandWalkState;
  handTurn: HandTurnState;
}

export function newSessionRigState(): SessionRigState {
  return {
    started: false, rigYaw: 0, headX: 0, headZ: 0, turnArmed: true,
    closed: { main: false, other: false }, using: { main: false, other: false },
    jamPinchHolster: { main: false, other: false },
    keepHeldOnRelease: { main: false, other: false },
    handWalk: {
      prevOffset: { left: null, right: null },
      swingHoldTicks: 0,
      swingSpeed: 0,
      swingTravelM: 0,
      dirForward: 1,
      dirRight: 0,
      lastSwingSign: 0,
      stepFired: false,
    },
    handTurn: {
      held: { left: false, right: false },
      blockedByIndex: { left: false, right: false },
      repeatTicks: { left: 0, right: 0 },
      recentSpeed: { left: 0, right: 0 },
      didTurn: false,
    },
  };
}

export interface SessionHandEvent {
  hand: HandSlot;
  kind: 'grab' | 'release' | 'use';
  /** The hand's place in the session's floor space. */
  local: Vec3;
}

/** The head's turn and tilt from its quaternion: yaw 0 looks along -z, as the walker's does. */
export function headYawPitch(q: Quat): { yaw: number; pitch: number } {
  const [x, y, z, w] = q;
  // The quaternion applied to (0, 0, -1)
  const fx = -(2 * (x * z + w * y));
  const fy = -(2 * (y * z - w * x));
  const fz = -(1 - 2 * (x * x + y * y));
  const flat = Math.hypot(fx, fz);
  const yaw = flat > 1e-6 ? Math.atan2(-fx, -fz) : 0;
  const pitch = Math.atan2(fy, flat);
  return { yaw, pitch };
}

/** A point of the session's floor space, turned by `yaw` about the upright: [x, z] in the world's directions. */
function turnFlat(x: number, z: number, yaw: number): [number, number] {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return [x * c + z * s, -x * s + z * c];
}

function stickAxis(v: number): number {
  return Math.abs(v) < STICK_DEAD_ZONE ? 0 : v;
}

/**
 * One sample of a session becomes the move and turn of its ticks and the hands' grabs, uses and let-gos.
 * `walker` is the walker before the frame's ticks. Changes `st`.
 */
export function mapSessionSample(
  st: SessionRigState,
  sample: SessionSample,
  walker: { yaw: number; pitch: number },
  n: SessionNumbers,
  ticks: number,
): { input: LiveMoveInput; events: SessionHandEvent[] } {
  const head = headYawPitch(sample.head.quaternion);
  const hx = sample.head.position[0];
  const hz = sample.head.position[2];
  if (!st.started) {
    // The session opens looking where the walker looked.
    st.started = true;
    st.rigYaw = walker.yaw - head.yaw;
    st.headX = hx;
    st.headZ = hz;
  }

  const main = sample[MAIN_SIDE];
  const other = sample[OTHER_SIDE];

  // The main hand's stick turns, as walk.turn has it. A push to the right turns right, as the right arrow does.
  const turnX = main ? main.stick[0] : 0;
  if (n.turn === 'snap') {
    if (st.turnArmed && Math.abs(turnX) >= SNAP_FIRE_AT) {
      st.rigYaw -= Math.sign(turnX) * (n.snapDegrees * Math.PI) / 180;
      st.turnArmed = false;
    } else if (Math.abs(turnX) < SNAP_REARM_BELOW) {
      st.turnArmed = true;
    }
  } else {
    st.rigYaw -= stickAxis(turnX) * ((n.smoothDegreesPerSecond * Math.PI) / 180) * (ticks / n.tickHz);
  }

  // The head's own step across the floor moves the walker; the head's turn and tilt are the walker's.
  const [sx, sz] = turnFlat(hx - st.headX, hz - st.headZ, st.rigYaw);
  st.headX = hx;
  st.headZ = hz;

  // Tracked hands have no thumbstick (Ruling 538ps / 538pz / 538qw / 538rh):
  // - Swinging both arms forward/back in opposition walks (or briskly runs) in the gaze direction.
  // - Sweeping both arms backward together steps backward; sweeping both laterally together steps left/right.
  // - Single-hand motions and two-hand forward reaches (lid push, seal turn) never trigger walking.
  let handForward = 0;
  let handRight = 0;
  let handRun = false;
  const hw = st.handWalk;
  hw.stepFired = false;
  const dt = ticks / n.tickHz;
  const fx = -Math.sin(head.yaw);
  const fz = -Math.cos(head.yaw);
  const latX = Math.cos(head.yaw);
  const latZ = -Math.sin(head.yaw);
  const hy = sample.head.position[1];
  const vel: { left: number; right: number } = { left: 0, right: 0 };
  const latVel: { left: number; right: number } = { left: 0, right: 0 };
  const hadPrev: { left: boolean; right: boolean } = { left: false, right: false };
  const ht = st.handTurn;
  if (!hw.prevHeadLocal) hw.prevHeadLocal = { left: null, right: null };
  for (const side of ['left', 'right'] as const) {
    const h = sample[side];
    if (!h || h.kind !== 'hand') {
      hw.prevOffset[side] = null;
      hw.prevHeadLocal[side] = null;
      ht.recentSpeed[side] = 0;
      continue;
    }
    const rx = h.position[0] - hx;
    const ry = h.position[1] - hy;
    const rz = h.position[2] - hz;
    const localRight = rx * latX + rz * latZ;
    const localFwd = rx * fx + rz * fz;
    const prev = hw.prevOffset[side];
    const prevLocal = hw.prevHeadLocal[side];
    hw.prevOffset[side] = [rx, ry, rz];
    hw.prevHeadLocal[side] = [localRight, ry, localFwd];
    if (prev && prevLocal && dt > 0) {
      hadPrev[side] = true;
      const dx = rx - prev[0];
      const dy = ry - prev[1];
      const dz = rz - prev[2];
      const stepSpeed = Math.hypot(dx, dy, dz) / dt;
      ht.recentSpeed[side] = Math.max(stepSpeed, ht.recentSpeed[side] * Math.pow(0.88, ticks));
      if (stepSpeed <= HAND_SWING_MAX_MPS) {
        const floorFwdVel = (dx * fx + dz * fz) / dt;
        const headFwdVel = (localFwd - prevLocal[2]) / dt;
        const floorRightVel = (dx * latX + dz * latZ) / dt;
        const headRightVel = (localRight - prevLocal[0]) / dt;
        // Ruling 538ri 2a (494ri) + 538rh (494ra): require motion in BOTH floor space (blocks head-alone turns)
        // and the head's turned frame (blocks body turns where hands ride round with the torso).
        const fwdVel =
          Math.abs(floorFwdVel) >= HAND_SWING_MIN_MPS &&
          Math.abs(headFwdVel) >= HAND_SWING_MIN_MPS &&
          floorFwdVel * headFwdVel > 0
            ? Math.sign(headFwdVel) * Math.min(Math.abs(floorFwdVel), Math.abs(headFwdVel))
            : 0;
        const rightVel =
          Math.abs(floorRightVel) >= HAND_SWING_MIN_MPS &&
          Math.abs(headRightVel) >= HAND_SWING_MIN_MPS &&
          floorRightVel * headRightVel > 0
            ? Math.sign(headRightVel) * Math.min(Math.abs(floorRightVel), Math.abs(headRightVel))
            : 0;
        if (fwdVel !== 0 && Math.abs(fwdVel) >= Math.abs(rightVel)) vel[side] = fwdVel;
        if (rightVel !== 0 && Math.abs(rightVel) > Math.abs(fwdVel)) latVel[side] = rightVel;
      }
    } else {
      ht.recentSpeed[side] = 0;
    }
  }
  const hasTrackedHand = sample.left?.kind === 'hand' || sample.right?.kind === 'hand';
  if (hasTrackedHand && other?.kind !== 'controller') {
    const wasHeld = hw.swingHoldTicks > 0;
    const oppositeSwing = vel.left !== 0 && vel.right !== 0 && vel.left * vel.right < 0;
    const backSweep = !oppositeSwing && vel.left < 0 && vel.right < 0;
    const sideSweep = !oppositeSwing && !backSweep && latVel.left !== 0 && latVel.right !== 0 && latVel.left * latVel.right > 0;
    const activeSwing = oppositeSwing || backSweep || sideSweep;
    const instantSpeed = oppositeSwing || backSweep
      ? (Math.abs(vel.left) + Math.abs(vel.right)) * 0.5
      : sideSweep
        ? (Math.abs(latVel.left) + Math.abs(latVel.right)) * 0.5
        : 0;
    if (activeSwing) {
      const nextDirF = oppositeSwing ? 1 : backSweep ? -1 : 0;
      const nextDirR = sideSweep ? (latVel.left > 0 ? 1 : -1) : 0;
      if (nextDirF !== hw.dirForward || nextDirR !== hw.dirRight) {
        hw.swingTravelM = 0;
        hw.dirForward = nextDirF;
        hw.dirRight = nextDirR;
        hw.lastSwingSign = 0;
      }
      hw.swingTravelM += instantSpeed * dt;
      if (hw.swingTravelM >= HAND_SWING_DEAD_BAND_M) {
        hw.swingHoldTicks = Math.max(1, Math.round(HAND_SWING_HOLD_S * n.tickHz));
        const sign = oppositeSwing ? (vel.left > 0 ? 1 : -1) : backSweep ? -2 : nextDirR * 3;
        if (!wasHeld || (oppositeSwing && hw.lastSwingSign !== 0 && sign !== hw.lastSwingSign)) {
          hw.stepFired = true;
        }
        hw.lastSwingSign = sign;
      }
      hw.swingSpeed = hw.swingSpeed === 0 ? instantSpeed : hw.swingSpeed * 0.65 + instantSpeed * 0.35;
    } else if (hw.swingHoldTicks > 0) {
      hw.swingSpeed *= Math.pow(0.72, ticks);
      if (hw.swingSpeed < 0.05) hw.swingSpeed = 0;
    } else {
      hw.swingSpeed = 0;
      hw.swingTravelM = 0;
      hw.lastSwingSign = 0;
    }
    if (hw.swingHoldTicks > 0) {
      const forwardWalk = hw.dirForward > 0 && hw.dirRight === 0;
      handRun = forwardWalk && hw.swingSpeed >= HAND_SWING_RUN_MPS;
      const mag = handRun
        ? 0.5 + 0.5 * Math.min(1, Math.max(0, (hw.swingSpeed - HAND_SWING_RUN_MPS) / 0.8))
        : Math.min(1, Math.max(0, (hw.swingSpeed - 0.2) / 1.0));
      handForward = hw.dirForward * mag;
      handRight = hw.dirRight * mag;
      hw.swingHoldTicks = Math.max(0, hw.swingHoldTicks - ticks);
      if (hw.swingHoldTicks === 0) {
        hw.swingTravelM = 0;
        hw.lastSwingSign = 0;
      }
    }
  } else {
    hw.swingHoldTicks = 0;
    hw.swingSpeed = 0;
    hw.swingTravelM = 0;
    hw.lastSwingSign = 0;
  }

  // Tracked-hands seated turning by thumb-to-middle pinch (Ruling 538qd):
  // Left hand turns left, right hand turns right; armed only when raised in view, moving slowly,
  // palm not facing the wearer's face (system-gesture exclusion), and index pinch wins whenever both could read.
  if (hasTrackedHand && main?.kind !== 'controller') {
    const rightX = Math.cos(head.yaw);
    const rightZ = -Math.sin(head.yaw);
    const repeatInterval = Math.max(1, Math.round(HAND_TURN_REPEAT_S * n.tickHz));
    const active: { left: boolean; right: boolean } = { left: false, right: false };
    for (const side of ['left', 'right'] as const) {
      const h = sample[side];
      const slot: HandSlot = side === MAIN_SIDE ? 'main' : 'other';
      const mp = h && h.kind === 'hand' ? h.middlePinch ?? 0 : 0;
      if (!h || h.kind !== 'hand' || mp < HAND_TURN_OPENS_BELOW) {
        ht.held[side] = false;
        ht.blockedByIndex[side] = false;
        ht.repeatTicks[side] = 0;
        continue;
      }
      // Index pinch (take/use) wins whenever it newly closes alongside a middle pinch (e.g. tripod).
      // A hand already holding an item (st.closed[slot] already true from a prior tick) can still turn.
      const indexClosingNow = !st.closed[slot] && h.pinch >= HAND_CLOSES_AT;
      if (indexClosingNow) {
        ht.blockedByIndex[side] = true;
        ht.held[side] = false;
        ht.repeatTicks[side] = 0;
        continue;
      }
      if (ht.blockedByIndex[side]) continue;
      if (mp < HAND_TURN_CLOSES_AT && !ht.held[side]) continue;

      // View cone + height + low speed + arm-swing-idle + palm-away-from-face checks.
      const dx = h.position[0] - hx;
      const dy = h.position[1] - hy;
      const dz = h.position[2] - hz;
      const fwd = dx * fx + dz * fz;
      const lat = dx * rightX + dz * rightZ;
      const inView =
        fwd >= HAND_TURN_MIN_FWD_M &&
        fwd <= HAND_TURN_MAX_FWD_M &&
        Math.abs(lat) <= fwd * HAND_TURN_VIEW_TAN &&
        dy >= HAND_TURN_MIN_DY_M &&
        dy <= HAND_TURN_MAX_DY_M;
      const movingSlowly = hadPrev[side] && ht.recentSpeed[side] <= HAND_TURN_MAX_SPEED_MPS && hw.swingHoldTicks === 0;
      // Palm normal is local (0, -1, 0) rotated by wrist quaternion; reject palm facing head (system gesture).
      const [qx, qy, qz, qw] = h.quaternion;
      const pnx = -(2 * (qx * qy - qw * qz));
      const pny = -(1 - 2 * (qx * qx + qz * qz));
      const pnz = -(2 * (qy * qz + qw * qx));
      const headDist = Math.hypot(dx, dy, dz);
      const palmToFaceDot = headDist > 1e-4 ? (pnx * -dx + pny * -dy + pnz * -dz) / headDist : 1;
      const clearOfSystemGesture = palmToFaceDot < HAND_TURN_PALM_FACE_MAX_DOT;

      if (inView && movingSlowly && clearOfSystemGesture) {
        active[side] = true;
      } else {
        ht.held[side] = false;
        ht.repeatTicks[side] = 0;
      }
    }

    // Both hands pinching at once is ambiguous -> no turn.
    if (active.left && active.right) {
      ht.held.left = false;
      ht.held.right = false;
      ht.repeatTicks.left = 0;
      ht.repeatTicks.right = 0;
    } else {
      for (const side of ['left', 'right'] as const) {
        if (!active[side]) continue;
        const dir = side === 'left' ? 1 : -1;
        const snapDeg = n.snapDegrees > 0 ? n.snapDegrees : 30;
        if (n.turn === 'snap') {
          if (!ht.held[side]) {
            st.rigYaw += dir * ((snapDeg * Math.PI) / 180);
            ht.held[side] = true;
            ht.repeatTicks[side] = repeatInterval;
            ht.didTurn = true;
          } else {
            ht.repeatTicks[side] -= ticks;
            while (ht.repeatTicks[side] <= 0) {
              st.rigYaw += dir * ((snapDeg * Math.PI) / 180);
              ht.repeatTicks[side] += repeatInterval;
              ht.didTurn = true;
            }
          }
        } else {
          st.rigYaw += dir * ((n.smoothDegreesPerSecond * Math.PI) / 180) * (ticks / n.tickHz);
          ht.held[side] = true;
          ht.didTurn = true;
        }
      }
    }
  } else {
    ht.held.left = false;
    ht.held.right = false;
    ht.blockedByIndex.left = false;
    ht.blockedByIndex.right = false;
    ht.repeatTicks.left = 0;
    ht.repeatTicks.right = 0;
  }

  // The other hand's stick walks: forward is the stick pushed away, which WebXR gives as -y.
  const stickForward = other ? -stickAxis(other.stick[1]) : 0;
  const input: LiveMoveInput = {
    forward: other?.kind === 'controller' ? stickForward : handForward,
    right: other?.kind === 'controller' ? stickAxis(other.stick[0]) : handRight,
    turn: 0,
    run: other?.kind === 'controller' ? other.stickPressed : handRun,
    yawDelta: st.rigYaw + head.yaw - walker.yaw,
    pitchDelta: head.pitch - walker.pitch,
    headShift: [sx, sz],
  };

  // A squeeze or a pinch closes a hand. A hand that is not tracked keeps what it holds.
  const events: SessionHandEvent[] = [];
  const hands: Array<[HandSlot, SessionHandSample | null]> = [['main', main], ['other', other]];
  for (const [slot, h] of hands) {
    if (!h) continue;
    const grip = h.kind === 'hand' ? h.pinch : h.squeeze;
    const local: Vec3 = [h.position[0], h.position[1], h.position[2]];
    if (!st.closed[slot] && grip >= HAND_CLOSES_AT) {
      st.closed[slot] = true;
      events.push({ hand: slot, kind: 'grab', local });
    } else if (st.closed[slot] && grip < HAND_OPENS_BELOW) {
      st.closed[slot] = false;
      events.push({ hand: slot, kind: 'release', local });
    }
    // A controller's trigger uses, and picks nothing up (the builder's choice: a full hand cannot close again).
    const trigger = h.kind === 'controller' ? h.pinch : 0;
    if (!st.using[slot] && trigger >= HAND_CLOSES_AT) {
      st.using[slot] = true;
      events.push({ hand: slot, kind: 'use', local });
    } else if (st.using[slot] && trigger < HAND_OPENS_BELOW) {
      st.using[slot] = false;
    }
  }
  return { input, events };
}

/**
 * Where the session's floor space stands in the world: so that the head, where it was at the last stepped
 * frame, is over the walker. Between ticks the floor space stands still and the head moves in it freely.
 * Before the first stepped frame the space is laid so that the head looks where the walker looks.
 */
export function sessionRigPose(
  st: SessionRigState,
  sample: SessionSample,
  walker: { x: number; y: number; z: number; yaw: number },
): { x: number; y: number; z: number; yaw: number } {
  const yaw = st.started ? st.rigYaw : walker.yaw - headYawPitch(sample.head.quaternion).yaw;
  const hx = st.started ? st.headX : sample.head.position[0];
  const hz = st.started ? st.headZ : sample.head.position[2];
  const [ox, oz] = turnFlat(hx, hz, yaw);
  return { x: walker.x - ox, y: walker.y, z: walker.z - oz, yaw };
}

/** A point of the session's floor space, in the world. */
export function sessionToWorld(
  st: SessionRigState,
  sample: SessionSample,
  walker: { x: number; y: number; z: number; yaw: number },
  local: Vec3,
): Vec3 {
  const rig = sessionRigPose(st, sample, walker);
  const [px, pz] = turnFlat(local[0], local[2], rig.yaw);
  return [rig.x + px, rig.y + local[1], rig.z + pz];
}

/** Forward unit vector (-z in local space) of a session pose quaternion, rotated into world space (Ruling 538rw). */
export function sessionForwardToWorld(
  st: SessionRigState,
  sample: SessionSample,
  walker: { x: number; y: number; z: number; yaw: number },
  q: Quat,
): Vec3 {
  const [x, y, z, w] = q;
  // Same quaternion-to-forward (-z) convention as headYawPitch.
  const lx = -(2 * (x * z + w * y));
  const ly = -(2 * (y * z - w * x));
  const lz = -(1 - 2 * (x * x + y * y));
  const rig = sessionRigPose(st, sample, walker);
  const [wx, wz] = turnFlat(lx, lz, rig.yaw);
  return [wx, ly, wz];
}

export interface SessionFrameResult {
  ticks: number;
  actions: Array<{ hand: HandSlot; kind: 'grab' | 'release' | 'use'; at: Vec3; action: string; detail: string }>;
  /** Existing sound/cues.json footstep cue fired on an arm-swing step this frame, or null (Ruling 538rh / 494ra). */
  stepCue?: string | null;
}

/**
 * One frame of a session: its sample, stepped `ticks` whole ticks through the live tick, then its hands'
 * grabs, uses and let-gos through the same pick-up and drop code as the desktop's presses.
 * A frame of no ticks changes nothing and its sample is not read.
 */
export function stepSessionFrame(
  sim: WalkSimulation,
  colliders: readonly BoxCollider[],
  live: LiveNumbers,
  n: SessionNumbers,
  st: SessionRigState,
  sample: SessionSample,
  ticks: number,
  /** Called before the frame's last tick when the frame steps more than one: the draw blends the last two ticks. */
  beforeLastTick?: () => void,
  /** Optional interaction gate hooks (e.g. escape-group readiness before `lift_mask`). */
  interactOpts?: LiveInteractOptions,
): SessionFrameResult {
  const whole = Math.max(0, Math.floor(ticks));
  const out: SessionFrameResult = { ticks: whole, actions: [], stepCue: null };
  if (whole === 0) return out;
  const w = sim.state.walker;
  const beforeX = w.x;
  const beforeZ = w.z;
  const beforeSetBacks = sim.state.danger.setBackCount;
  const { input, events } = mapSessionSample(st, sample, w, n, whole);
  if (beforeLastTick && whole > 1) {
    // The same ticks in two calls: the head's turn and step are given once, in the first.
    stepLiveTicks(sim, colliders, live, input, whole - 1);
    beforeLastTick();
    stepLiveTicks(sim, colliders, live, { forward: input.forward, right: input.right, turn: input.turn, run: input.run }, 1);
  } else {
    stepLiveTicks(sim, colliders, live, input, whole);
  }
  if (sim.state.danger.setBackCount > beforeSetBacks && sim.state.danger.lastSetBack?.id.startsWith('sb_escape_')) {
    // Order 206: align the headset rig so an escape set-back leaves the player facing the way out (+z).
    st.rigYaw = w.yaw - headYawPitch(sample.head.quaternion).yaw;
  }
  if (st.handWalk.stepFired && Math.hypot(w.x - beforeX, w.z - beforeZ) > 1e-4) {
    w.handSwingSteps = (w.handSwingSteps ?? 0) + 1;
    out.stepCue = footstepCueForState(sim.state);
  }
  // Ruling 538se (494th): H04 pry bar swing through air (controllers & tracked hands), rig-local hand speed only.
  {
    const ps = (st.prybarSwing ??= { slot: null, prevLocal: null, cooldownTicks: 0 });
    ps.cooldownTicks = Math.max(0, ps.cooldownTicks - whole);
    const loc = sim.state.tools.inventory.prybar.location;
    const slot: HandSlot | null = loc === 'main_hand' ? 'main' : loc === 'other_hand' ? 'other' : null;
    const hs = slot ? sample[slot === 'main' ? MAIN_SIDE : OTHER_SIDE] : null;
    if (!slot || !hs) {
      ps.slot = null; ps.prevLocal = null;
    } else {
      const p = hs.position;
      if (ps.slot === slot && ps.prevLocal && ps.cooldownTicks === 0 && st.handWalk.swingHoldTicks === 0) {
        const dt = whole / n.tickHz;
        const spd = dt > 0 ? Math.hypot(p[0] - ps.prevLocal[0], p[1] - ps.prevLocal[1], p[2] - ps.prevLocal[2]) / dt : 0;
        if (spd >= 1.8 && spd <= 12.0) {
          sim.state.events.push({ tick: sim.state.tick, type: 'mechanism', detail: 'Session pry bar: swing' });
          ps.cooldownTicks = Math.round(0.45 * n.tickHz);
        }
      }
      ps.slot = slot; ps.prevLocal = [p[0], p[1], p[2]];
    }
  }
  // Area 6 (Key Room): the hand that holds the lit torch touches a wall torch and it catches, with no press.
  {
    const loc = sim.state.tools.inventory.torch.location;
    const heldSlot: HandSlot | null = loc === 'main_hand' ? 'main' : loc === 'other_hand' ? 'other' : null;
    const handSample = heldSlot === 'main' ? sample[MAIN_SIDE] : heldSlot === 'other' ? sample[OTHER_SIDE] : null;
    if (heldSlot && handSample && sim.state.tools.inventory.torch.lit) {
      const at = sessionToWorld(st, sample, w, handSample.position);
      const lit = tryTouchLightKeyRoomTorch(sim, at);
      if (lit) out.actions.push({ hand: heldSlot, kind: 'use', at, action: lit.action, detail: lit.detail });
    }
  }
  // SP18: in Area 7, touching a wall torch with a hand holding the lit torch lights it directly.
  if (sim.state.areaId === '7' && sim.state.tools.inventory.torch.lit) {
    const loc = sim.state.tools.inventory.torch.location;
    const heldSlot: HandSlot | null = loc === 'main_hand' ? 'main' : loc === 'other_hand' ? 'other' : null;
    if (heldSlot) {
      const handSample = heldSlot === 'main' ? sample[MAIN_SIDE] : sample[OTHER_SIDE];
      if (handSample) {
        const at = sessionToWorld(st, sample, w, handSample.position);
        const lit = tryTouchLightGalleryTorch(sim, at);
        if (lit) {
          out.actions.push({ hand: heldSlot, kind: 'use', at, action: lit.action, detail: lit.detail });
        }
      }
    }
  }
  // Area 4 (Hall of Pillars, Ruling 538rh / 494qx & 494qy) and Area 8 (Burial Chamber, 494rd & 494qy):
  // the hand holding the lit torch touches an oil trough and lights it with no press, before any pinch/belt pickup.
  const touchLitHands = new Set<HandSlot>();
  {
    const loc = sim.state.tools.inventory.torch.location;
    const heldSlot: HandSlot | null = loc === 'main_hand' ? 'main' : loc === 'other_hand' ? 'other' : null;
    const handSample = heldSlot === 'main' ? sample[MAIN_SIDE] : heldSlot === 'other' ? sample[OTHER_SIDE] : null;
    if (heldSlot && handSample && sim.state.tools.inventory.torch.lit) {
      const at = sessionToWorld(st, sample, w, handSample.position);
      const litPillars = tryTouchLightPillarsOil(sim, at);
      if (litPillars) {
        touchLitHands.add(heldSlot);
        out.actions.push({ hand: heldSlot, kind: 'use', at, action: litPillars.action, detail: litPillars.detail });
      }
      const litBurial = tryTouchLightBurialOil(sim, at);
      if (litBurial) {
        touchLitHands.add(heldSlot);
        out.actions.push({ hand: heldSlot, kind: 'use', at, action: litBurial.action, detail: litBurial.detail });
      }
    }
  }
  // Area 1 (camp): the hand that holds the unlit torch at the lamp's flame lights it, the hand that holds the pry bar at a shut crate levers its lid, with no press.
  const handWorldAt = (slot: HandSlot) => {
    const h = sample[slot === 'main' ? MAIN_SIDE : OTHER_SIDE];
    return h ? sessionToWorld(st, sample, w, h.position) : null;
  };
  for (const u of campTouchUses(sim.state, handWorldAt, (slot) => sample[slot === 'main' ? MAIN_SIDE : OTHER_SIDE]?.kind ?? null)) {
    out.actions.push({ hand: u.hand, kind: 'use', at: u.at, action: u.action, detail: u.detail });
  }
  // Areas 2–8 (Ruling 538rb): a held tool touching its valid target counts as a use without a new pinch-close.
  for (const u of heldToolTouchUses(sim, live, handWorldAt)) {
    if (u.action === 'jam_gears') {
      if (st.jamPinchHolster) st.jamPinchHolster[u.hand] = false;
      sim.state.tools.doorSealMessages = sim.state.tools.doorSealMessages.filter(
        (msg) => msg.thing !== 'prybar',
      );
    }
    out.actions.push({ hand: u.hand, kind: 'use', at: u.at, action: u.action, detail: u.detail });
  }
  // Game-wide wrong-tool words (Ruling 538rh / 494rb): touching a target with the wrong held tool shows "Pick up the ...".
  wrongToolTouchUses(sim, live, handWorldAt);
  // Ruling 538ui (Job 494ww): fire a remembered mask lift on the first tick the escape gate opens.
  const handForwardAt = (slot: HandSlot) => {
    const h = sample[slot === 'main' ? MAIN_SIDE : OTHER_SIDE];
    return h ? sessionForwardToWorld(st, sample, w, h.quaternion) : undefined;
  };
  const pendingLift = tryFirePendingSessionMaskLift(sim, live.eyeHeightM, st.closed, handWorldAt, handForwardAt, interactOpts);
  if (pendingLift) {
    out.actions.push(pendingLift);
  }
  for (const e of events) {
    const at = sessionToWorld(st, sample, w, e.local);
    const handSample = sample[e.hand === 'main' ? MAIN_SIDE : OTHER_SIDE];
    const handKind = handSample?.kind;
    let r: { action: string; detail: string };
    if (e.kind === 'release') {
      const prybarLoc = sim.state.tools.inventory.prybar.location;
      const holdingPrybar = prybarLoc === (e.hand === 'main' ? 'main_hand' : 'other_hand');
      const returnJamPrybar = Boolean(st.jamPinchHolster?.[e.hand]);
      if (st.jamPinchHolster) st.jamPinchHolster[e.hand] = false;
      const keepAfterTap = Boolean(st.keepHeldOnRelease?.[e.hand]);
      if (st.keepHeldOnRelease) st.keepHeldOnRelease[e.hand] = false;
      if ((handKind === 'hand' || handKind === 'controller') && returnJamPrybar && holdingPrybar) {
        // Ruling 538ri 2c / 538rj 4a (494rl) / 538ru (494sr): opening the hand or controller squeeze after a gear-jam returns the pry bar to the belt.
        holsterTool(sim.state.tools, 'prybar');
        r = { action: 'holster', detail: 'Returned prybar to belt after jamming gears' };
      } else if ((handKind === 'hand' || handKind === 'controller') && keepAfterTap) {
        // Order 391 / Order 396: releasing a tracked-hand pinch or controller grip after a Burial tap action keeps the held tool or lifted golden mask in hand.
        r = { action: 'none', detail: 'Kept held tool after pinch action' };
      } else {
        r = dropHeldLive(sim, colliders, live, { hand: e.hand, at, handKind, headHeightM: sample.head.position[1] });
      }
    } else {
      if (e.kind === 'use' && touchLitHands.has(e.hand)) continue;
      const forward = handSample ? sessionForwardToWorld(st, sample, w, handSample.quaternion) : undefined;
      r = interactLive(sim, live, { hand: e.hand, at, useOnly: e.kind === 'use', handKind, forward, headHeightM: sample.head.position[1] }, interactOpts);
      if (
        (handKind === 'hand' || handKind === 'controller') &&
        e.kind === 'grab' &&
        (r.action === 'lift_mask' ||
          r.action === 'lift_mask_waiting' ||
          r.action === 'unlock_sarcophagus' ||
          r.action === 'unlock_sarcophagus_blocked' ||
          r.action === 'push_sarcophagus_lid' ||
          r.action === 'sarcophagus_lid_sliding' ||
          r.action === 'light_burial_oil' ||
          r.action === 'pull_bridge_chain' ||
          r.action === 'light_bridge_oil' ||
          r.action === 'light_keyroom_torch' ||
          r.action === 'light_gallery_torch' ||
          r.action === 'strike_scorpion')
      ) {
        if (!st.keepHeldOnRelease) st.keepHeldOnRelease = { main: false, other: false };
        st.keepHeldOnRelease[e.hand] = true;
      }
      if (r.action === 'jam_gears') {
        if (st.jamPinchHolster) st.jamPinchHolster[e.hand] = false;
        // Clear any pre-jam wrong-tool prybar prompt on the jam frame so it never lingers with the bar in hand.
        sim.state.tools.doorSealMessages = sim.state.tools.doorSealMessages.filter(
          (msg) => msg.thing !== 'prybar',
        );
      }
    }
    out.actions.push({ hand: e.hand, kind: e.kind, at, action: r.action, detail: r.detail });
  }
  return out;
}
