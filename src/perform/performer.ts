// Deterministic human-motion performer (Phase 2, step 6: kit/03-METHOD.md "The performer",
// kit/08-BUILD-ORDER.md).
//
// Generates human-like head/eye gaze, body yaw lag, stride cadence, subtle breathing/bob,
// and curved non-lockstep hand reaches on the fixed clock (60 Hz) from a seed.
// Produces:
//   1. camp_motion_clip (~12-18 s at dig camp: walk to open crate, look around, take torch/prybar/disc)
//   2. whole_take (first pass + named fallback of kit/03-METHOD.md when first pass < walk.minPlayMinutes)
//
// Zero wall clock, zero Math.random.

import showcaseConfig from '../../config/showcase.json';
import { hashInts, hashString, smoothNoise } from '../core/random';
import { floorHeightAt } from '../scenes/colliders';
import {
  WalkSimulation,
  type WalkRunSummary,
  type WalkScriptCommand,
} from '../walk/simulation';
import type { Vec3 } from '../walk/state-table';

export const MIN_PLAY_MINUTES = showcaseConfig.walk.minPlayMinutes;
export const MIN_PLAY_SECONDS = MIN_PLAY_MINUTES * 60;

export interface PerformerFrame {
  tick: number;
  elapsedSeconds: number;
  position: [number, number, number];
  eyePosition: [number, number, number];
  bodyYawRad: number;
  headYawRad: number;
  headPitchRad: number;
  speedMps: number;
  stridePhaseRad: number;
  leftHandWorld: [number, number, number];
  rightHandWorld: [number, number, number];
  /** Optional action-specific left-hand Euler rotation [rx, ry, rz] (undefined = default rest pose). */
  leftHandRotation?: [number, number, number];
  /** Optional action-specific left-hand held-torch Euler rotation [rx, ry, rz] (undefined = default grip tilt). */
  leftTorchRotation?: [number, number, number];
  headToLeftHandM: number;
  headToRightHandM: number;
  handToHandM: number;
  activeCue: string;
}

export interface HandReachSpec {
  hand: 'left' | 'right' | 'both';
  targetWorld: Vec3;
  /** Weight factor 0..1 (adds subtle downward inertia dip during lift). */
  weight: number;
  /** Distinct curve seed index so no two reaches share the same arc. */
  curveId: number;
  /** Optional target left-hand Euler rotation [rx, ry, rz] blended smoothly over reach/contact/withdrawal. */
  handRotationEuler?: [number, number, number];
  /** Optional target left-hand held-tool Euler rotation [rx, ry, rz] blended smoothly over reach/contact/withdrawal. */
  toolRotationEuler?: [number, number, number];
}

export interface PerformerSegment {
  cue: string;
  kind: 'walk' | 'pause_look' | 'reach';
  durationSeconds?: number;
  to?: Vec3;
  run?: boolean;
  lookAt: Vec3;
  reach?: HandReachSpec;
}

export interface PerformerMotionCheckResult {
  passed: boolean;
  headLeadsBodyPassed: boolean;
  headLeadSamples: number;
  headLeadRatio: number;
  smoothRatesPassed: boolean;
  maxLinearAccelMps2: number;
  maxHeadTurnAccelRadS2: number;
  clearancePassed: boolean;
  minHeadHandDistM: number;
  minHandAboveFloorM: number;
  noFrozenPausesPassed: boolean;
  pauseWindowCount: number;
  handsAsymmetricPassed: boolean;
  maxHandMirrorDiffM: number;
}

export interface CampMotionClipBundle {
  seed: number;
  tickHz: number;
  durationSeconds: number;
  totalTicks: number;
  startPos: Vec3;
  timeline: PerformerSegment[];
  walkCommands: WalkScriptCommand[];
  frames: PerformerFrame[];
  walkSummary: WalkRunSummary;
  checks: PerformerMotionCheckResult;
}

export interface WholeTakeReport {
  seed: number;
  minPlayMinutes: number;
  minPlaySeconds: number;
  firstPass: {
    summary: WalkRunSummary;
    meetsMinPlay: boolean;
    shortfallSeconds: number;
  };
  fallbackApplied: boolean;
  fallbackReason: string | null;
  fallback: {
    summary: WalkRunSummary;
    meetsMinPlay: boolean;
    shortfallSeconds: number;
  } | null;
  activePass: 'first_pass' | 'fallback';
  finalDurationSeconds: number;
  finalDurationMinutes: number;
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function wrapAngle(rad: number): number {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function smoothstep(t: number): number {
  const u = clamp(t, 0, 1);
  return u * u * (3 - 2 * u);
}

function quinticEase(t: number): number {
  const u = clamp(t, 0, 1);
  return u * u * u * (u * (u * 6 - 15) + 10);
}

function dist3(a: readonly [number, number, number], b: readonly [number, number, number]): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

function cubicBezier3(
  p0: readonly [number, number, number],
  p1: readonly [number, number, number],
  p2: readonly [number, number, number],
  p3: readonly [number, number, number],
  t: number,
): [number, number, number] {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;
  return [
    uuu * p0[0] + 3 * uu * t * p1[0] + 3 * u * tt * p2[0] + ttt * p3[0],
    uuu * p0[1] + 3 * uu * t * p1[1] + 3 * u * tt * p2[1] + ttt * p3[1],
    uuu * p0[2] + 3 * uu * t * p1[2] + 3 * u * tt * p2[2] + ttt * p3[2],
  ];
}

/**
 * Evaluate a PerformerSegment[] timeline at fixed 60 Hz into smooth human-motion PerformerFrames.
 * Eyes/head lead turns before body follows; turns ease in/out; stride cadence follows walk.stepLengthM;
 * subtle breathing and micro-gaze keep every pause alive; hands move on distinct curved arcs.
 */
export function evaluatePerformerTimeline(
  startPos: Vec3,
  initialYawRad: number,
  timeline: readonly PerformerSegment[],
  seed: number = showcaseConfig.seed,
  tickHz: number = showcaseConfig.clock.tickHz,
): PerformerFrame[] {
  const dt = 1 / tickHz;
  const eyeHeightM = showcaseConfig.walk.eyeHeightM;
  const walkSpeedMps = showcaseConfig.walk.walkSpeedMps;
  const runSpeedMps = showcaseConfig.walk.runSpeedMps;
  const stepLengthM = showcaseConfig.walk.stepLengthM;
  const streamId = hashString('performer_motion');

  const frames: PerformerFrame[] = [];

  let tick = 0;
  let posX = startPos[0];
  let posY = startPos[1];
  let posZ = startPos[2];
  let bodyYaw = initialYawRad;
  let headYaw = initialYawRad;
  let headPitch = -0.05;
  let headYawVel = 0;
  let headPitchVel = 0;
  let bodyYawVel = 0;
  let currentSpeed = 0;
  let stridePhase = 0;

  const computeHandRestWorld = (
    side: 'left' | 'right',
    bx: number,
    by: number,
    bz: number,
    bYaw: number,
    sPhase: number,
    spd: number,
    tSec: number,
  ): [number, number, number] => {
    const sideSign = side === 'left' ? -1 : 1;
    // Forward vector for yaw where yaw=0 faces -Z: fwd = (-sin(yaw), 0, -cos(yaw)), right = (cos(yaw), 0, -sin(yaw))
    const fwdX = -Math.sin(bYaw);
    const fwdZ = -Math.cos(bYaw);
    const rightX = Math.cos(bYaw);
    const rightZ = -Math.sin(bYaw);

    // Opposite phase arm swing + subtle asymmetric idle sway (hands never in lockstep)
    const swingFactor = clamp(spd / walkSpeedMps, 0, 1.4);
    const phaseOffset = side === 'left' ? 0 : Math.PI + 0.28;
    const armSwingFwd = Math.sin(sPhase + phaseOffset) * 0.14 * swingFactor;
    const idleSwayX = smoothNoise(seed, streamId, side === 'left' ? 11 : 23, tSec * 0.75) * 0.018;
    const idleSwayY = smoothNoise(seed, streamId, side === 'left' ? 12 : 24, tSec * 0.65) * 0.015;

    // Left hand (torch hand) rides slightly higher and further forward than right hand
    const localRight = sideSign * (side === 'left' ? 0.27 : 0.25) + idleSwayX;
    const localFwd = (side === 'left' ? 0.34 : 0.26) + armSwingFwd;
    const localUp = (side === 'left' ? 1.18 : 1.04) + Math.abs(Math.sin(sPhase + phaseOffset)) * 0.025 * swingFactor + idleSwayY;

    return [
      bx + rightX * localRight + fwdX * localFwd,
      by + localUp,
      bz + rightZ * localRight + fwdZ * localFwd,
    ];
  };

  for (let segIdx = 0; segIdx < timeline.length; segIdx++) {
    const seg = timeline[segIdx];
    const startX = posX;
    const startZ = posZ;

    let segDurationS = seg.durationSeconds ?? 2.0;
    let targetX = posX;
    let targetZ = posZ;
    let distXZ = 0;

    if (seg.kind === 'walk' && seg.to) {
      targetX = seg.to[0];
      targetZ = seg.to[2];
      distXZ = Math.hypot(targetX - startX, targetZ - startZ);
      const nominalSpeed = seg.run ? runSpeedMps : walkSpeedMps;
      // Add smooth ease-in/ease-out ramp overhead (~0.25 s) while maintaining nominal cruise speed
      segDurationS = Math.max(0.25, distXZ / nominalSpeed + 0.25);
    }

    const segTicks = Math.max(1, Math.round(segDurationS * tickHz));
    let prevX = posX;
    let prevZ = posZ;

    // Seeded arc offset so no two reaches are identical
    const reachCurveSeed = seg.reach ? seg.reach.curveId : segIdx;
    const arcSideBias = ((hashInts(seed, streamId, reachCurveSeed, 1) % 200) / 100 - 1) * 0.06;
    const arcLiftBias = 0.08 + ((hashInts(seed, streamId, reachCurveSeed, 2) % 100) / 100) * 0.07;

    for (let i = 0; i < segTicks; i++) {
      tick += 1;
      const elapsedSeconds = tick * dt;
      const u = (i + 1) / segTicks;

      // 1. Position with smooth ease-in / ease-out velocity profile (never constant-speed snaps)
      if (seg.kind === 'walk' && seg.to && distXZ > 1e-4) {
        const easedU = quinticEase(u);
        posX = startX + (targetX - startX) * easedU;
        posZ = startZ + (targetZ - startZ) * easedU;
        posY = floorHeightAt(posX, posZ);
        const stepDist = Math.hypot(posX - prevX, posZ - prevZ);
        currentSpeed = stepDist / dt;
        stridePhase += (stepDist / stepLengthM) * Math.PI * 2;
      } else {
        // Gentle velocity decay to 0
        currentSpeed = Math.max(0, currentSpeed - 4.0 * dt);
      }
      prevX = posX;
      prevZ = posZ;

      // 2. Compute desired look yaw & pitch toward seg.lookAt + subtle organic micro-gaze drift
      const eyeBaseY = posY + eyeHeightM;
      const ldx = seg.lookAt[0] - posX;
      const ldy = seg.lookAt[1] - eyeBaseY;
      const ldz = seg.lookAt[2] - posZ;
      const horiz = Math.max(0.05, Math.hypot(ldx, ldz));

      const gazeDriftYaw = smoothNoise(seed, streamId, 31, elapsedSeconds * 0.55) * 0.045;
      const gazeDriftPitch = smoothNoise(seed, streamId, 32, elapsedSeconds * 0.48) * 0.028;

      const desiredHeadYaw = Math.atan2(-ldx, -ldz) + gazeDriftYaw;
      const desiredHeadPitch = clamp(Math.atan2(ldy, horiz) + gazeDriftPitch, -1.05, 0.95);

      // 3. Head turns FIRST with smooth critically-damped spring (leads body by ~0.2 s)
      const headErrYaw = wrapAngle(desiredHeadYaw - headYaw);
      const headAccYaw = clamp(headErrYaw * 24 - headYawVel * 9.5, -18, 18);
      headYawVel += headAccYaw * dt;
      headYaw = wrapAngle(headYaw + headYawVel * dt);

      const headErrPitch = desiredHeadPitch - headPitch;
      const headAccPitch = clamp(headErrPitch * 22 - headPitchVel * 9.2, -14, 14);
      headPitchVel += headAccPitch * dt;
      headPitch = clamp(headPitch + headPitchVel * dt, -1.1, 1.0);

      // 4. Body yaw follows head (or travel direction while walking) with slower, heavier damping
      // so eyes and head consistently lead before the body turns!
      let desiredBodyYaw = headYaw;
      if (seg.kind === 'walk' && seg.to && distXZ > 0.1) {
        const travelYaw = Math.atan2(-(targetX - startX), -(targetZ - startZ));
        // Blend head yaw slightly so body starts anticipating the look target
        const diffHeadTravel = wrapAngle(headYaw - travelYaw);
        desiredBodyYaw = wrapAngle(travelYaw + clamp(diffHeadTravel, -0.35, 0.35));
      }
      const bodyErrYaw = wrapAngle(desiredBodyYaw - bodyYaw);
      const bodyAccYaw = clamp(bodyErrYaw * 7.5 - bodyYawVel * 5.6, -9, 9);
      bodyYawVel += bodyAccYaw * dt;
      bodyYaw = wrapAngle(bodyYaw + bodyYawVel * dt);

      // 5. Eye position: subtle breathing (0.22 Hz) + stride vertical bob & lateral sway
      const breatheY = Math.sin(elapsedSeconds * Math.PI * 2 * 0.22) * 0.0045;
      const walkBobAmp = seg.run ? 0.042 : 0.024;
      const speedBlend = clamp(currentSpeed / walkSpeedMps, 0, 1.5);
      const strideBobY = -Math.abs(Math.cos(stridePhase)) * walkBobAmp * Math.min(1, speedBlend);
      const strideSway = Math.sin(stridePhase) * 0.014 * Math.min(1, speedBlend);

      const rightX = Math.cos(bodyYaw);
      const rightZ = -Math.sin(bodyYaw);
      const eyePosition: [number, number, number] = [
        posX + rightX * strideSway,
        eyeBaseY + breatheY + strideBobY,
        posZ + rightZ * strideSway,
      ];

      // 6. Hands: rest pose + smooth curved cubic-Bezier reach with weight dip on lift
      let leftHand = computeHandRestWorld('left', posX, posY, posZ, bodyYaw, stridePhase, currentSpeed, elapsedSeconds);
      let rightHand = computeHandRestWorld('right', posX, posY, posZ, bodyYaw, stridePhase, currentSpeed, elapsedSeconds);

      let leftHandRotation: [number, number, number] | undefined;
      let leftTorchRotation: [number, number, number] | undefined;

      if (seg.kind === 'reach' && seg.reach) {
        const r = seg.reach;
        const applyReachCurve = (
          restPos: [number, number, number],
          side: 'left' | 'right',
          staggerS: number,
        ): [number, number, number] => {
          const localU = clamp((u * segDurationS - staggerS) / Math.max(0.2, segDurationS - staggerS), 0, 1);
          // Reach out (0..0.42), grasp/settle (0.42..0.58), lift back with weight dip (0.58..1.0)
          const sideSign = side === 'left' ? -1 : 1;
          const target: [number, number, number] = [
            r.targetWorld[0] + (r.hand === 'both' ? rightX * sideSign * 0.14 : 0),
            Math.max(posY + 0.18, r.targetWorld[1]),
            r.targetWorld[2] + (r.hand === 'both' ? rightZ * sideSign * 0.14 : 0),
          ];

          if (localU < 0.45) {
            const p = smoothstep(localU / 0.45);
            const ctrl1: [number, number, number] = [
              restPos[0] + (target[0] - restPos[0]) * 0.35 + rightX * (sideSign * 0.09 + arcSideBias),
              restPos[1] + arcLiftBias,
              restPos[2] + (target[2] - restPos[2]) * 0.35 + rightZ * (sideSign * 0.09 + arcSideBias),
            ];
            const ctrl2: [number, number, number] = [
              restPos[0] + (target[0] - restPos[0]) * 0.78 + rightX * (sideSign * 0.05 + arcSideBias * 0.5),
              target[1] + 0.14,
              restPos[2] + (target[2] - restPos[2]) * 0.78 + rightZ * (sideSign * 0.05 + arcSideBias * 0.5),
            ];
            return cubicBezier3(restPos, ctrl1, ctrl2, target, p);
          } else if (localU < 0.58) {
            // Brief confident grasp settle (not frozen — tiny micro-settle)
            const p = (localU - 0.45) / 0.13;
            return [
              target[0],
              target[1] - Math.sin(p * Math.PI) * 0.015 * r.weight,
              target[2],
            ];
          } else {
            // Return with weight dip (heavier items dip lower and rise smoothly)
            const p = smoothstep((localU - 0.58) / 0.42);
            const weightDip = 0.09 * r.weight;
            const ctrl1: [number, number, number] = [
              target[0] + (restPos[0] - target[0]) * 0.25 + rightX * (sideSign * 0.04),
              Math.max(posY + 0.18, target[1] + 0.05 - weightDip),
              target[2] + (restPos[2] - target[2]) * 0.25 + rightZ * (sideSign * 0.04),
            ];
            const ctrl2: [number, number, number] = [
              target[0] + (restPos[0] - target[0]) * 0.75 + rightX * (sideSign * 0.07),
              restPos[1] - weightDip * 0.4,
              target[2] + (restPos[2] - target[2]) * 0.75 + rightZ * (sideSign * 0.07),
            ];
            return cubicBezier3(target, ctrl1, ctrl2, restPos, p);
          }
        };

        if (r.hand === 'left') {
          leftHand = applyReachCurve(leftHand, 'left', 0);
          if (r.handRotationEuler || r.toolRotationEuler) {
            const localU = clamp(u, 0, 1);
            const blend =
              localU < 0.45
                ? smoothstep(localU / 0.45)
                : localU < 0.58
                  ? 1.0
                  : 1.0 - smoothstep((localU - 0.58) / 0.42);
            const restHandRot: [number, number, number] = [0.14, bodyYaw + 0.24, -0.12];
            const restToolRot: [number, number, number] = [-0.2, 0.0, 0.08];
            if (r.handRotationEuler) {
              leftHandRotation = [
                restHandRot[0] + (r.handRotationEuler[0] - restHandRot[0]) * blend,
                restHandRot[1] + (r.handRotationEuler[1] - restHandRot[1]) * blend,
                restHandRot[2] + (r.handRotationEuler[2] - restHandRot[2]) * blend,
              ];
            }
            if (r.toolRotationEuler) {
              leftTorchRotation = [
                restToolRot[0] + (r.toolRotationEuler[0] - restToolRot[0]) * blend,
                restToolRot[1] + (r.toolRotationEuler[1] - restToolRot[1]) * blend,
                restToolRot[2] + (r.toolRotationEuler[2] - restToolRot[2]) * blend,
              ];
            }
          }
        } else if (r.hand === 'right') {
          rightHand = applyReachCurve(rightHand, 'right', 0);
        } else {
          // Both hands: staggered by 0.12 s so they are never in mechanical lockstep
          leftHand = applyReachCurve(leftHand, 'left', 0.0);
          rightHand = applyReachCurve(rightHand, 'right', 0.12);
        }
      }

      // Enforce safe clearance from head (never clip head) and floor
      const enforceClearance = (hand: [number, number, number]): [number, number, number] => {
        const out: [number, number, number] = [hand[0], Math.max(posY + 0.16, hand[1]), hand[2]];
        const d = dist3(out, eyePosition);
        if (d < 0.24 && d > 1e-6) {
          const scale = 0.24 / d;
          out[0] = eyePosition[0] + (out[0] - eyePosition[0]) * scale;
          out[1] = Math.max(posY + 0.16, eyePosition[1] + (out[1] - eyePosition[1]) * scale);
          out[2] = eyePosition[2] + (out[2] - eyePosition[2]) * scale;
        }
        return out;
      };
      leftHand = enforceClearance(leftHand);
      rightHand = enforceClearance(rightHand);

      const frame: PerformerFrame = {
        tick,
        elapsedSeconds,
        position: [posX, posY, posZ],
        eyePosition,
        bodyYawRad: bodyYaw,
        headYawRad: headYaw,
        headPitchRad: headPitch,
        speedMps: currentSpeed,
        stridePhaseRad: stridePhase,
        leftHandWorld: leftHand,
        rightHandWorld: rightHand,
        headToLeftHandM: dist3(eyePosition, leftHand),
        headToRightHandM: dist3(eyePosition, rightHand),
        handToHandM: dist3(leftHand, rightHand),
        activeCue: seg.cue,
      };
      if (leftHandRotation) frame.leftHandRotation = leftHandRotation;
      if (leftTorchRotation) frame.leftTorchRotation = leftTorchRotation;
      frames.push(frame);
    }
  }

  return frames;
}

/**
 * Run machine checks on a PerformerFrame[] clip (kit/03-METHOD.md, "The performer"):
 * - head turns before body
 * - speeds and turn rates change smoothly
 * - hands and head keep clear of each other and of the floor
 * - pauses are never frozen
 * - left and right hands are not in identical lockstep
 */
export function runPerformerMotionChecks(frames: readonly PerformerFrame[]): PerformerMotionCheckResult {
  const dt = 1 / showcaseConfig.clock.tickHz;

  let headLeadSamples = 0;
  let headLeadPassCount = 0;
  let maxLinearAccelMps2 = 0;
  let maxHeadTurnAccelRadS2 = 0;
  let minHeadHandDistM = Infinity;
  let minHandAboveFloorM = Infinity;
  let maxHandMirrorDiffM = 0;

  // Detect stationary pause windows (>= 30 consecutive ticks with speed < 0.01 m/s)
  let pauseStart = -1;
  let pauseWindowCount = 0;
  let allPausesAlive = true;

  for (let i = 0; i < frames.length; i++) {
    const f = frames[i];
    const minHH = Math.min(f.headToLeftHandM, f.headToRightHandM);
    if (minHH < minHeadHandDistM) minHeadHandDistM = minHH;

    const leftAbove = f.leftHandWorld[1] - f.position[1];
    const rightAbove = f.rightHandWorld[1] - f.position[1];
    const minAbove = Math.min(leftAbove, rightAbove);
    if (minAbove < minHandAboveFloorM) minHandAboveFloorM = minAbove;

    // Compare hand heights/forward offsets to prove hands are not identical mirrored copies
    const handHeightDiff = Math.abs(f.leftHandWorld[1] - f.rightHandWorld[1]);
    if (handHeightDiff > maxHandMirrorDiffM) maxHandMirrorDiffM = handHeightDiff;

    if (i > 0) {
      const prev = frames[i - 1];
      const linAcc = Math.abs(f.speedMps - prev.speedMps) / dt;
      if (linAcc > maxLinearAccelMps2) maxLinearAccelMps2 = linAcc;

      // Head leads body during active turns: when body is actively turning, headYaw is ahead
      // of bodyYaw in the direction of body rotation (sign(headYaw - bodyYaw) === sign(dBodyYaw)).
      const dBodyYaw = wrapAngle(f.bodyYawRad - prev.bodyYawRad);
      const headAhead = wrapAngle(f.headYawRad - f.bodyYawRad);
      if (Math.abs(dBodyYaw) > 0.002 && Math.abs(headAhead) > 0.01) {
        headLeadSamples += 1;
        if (Math.sign(headAhead) === Math.sign(dBodyYaw)) {
          headLeadPassCount += 1;
        }
      }
    }

    if (i > 1) {
      const w1 = wrapAngle(frames[i - 1].headYawRad - frames[i - 2].headYawRad) / dt;
      const w2 = wrapAngle(f.headYawRad - frames[i - 1].headYawRad) / dt;
      const angAcc = Math.abs(w2 - w1) / dt;
      if (angAcc > maxHeadTurnAccelRadS2) maxHeadTurnAccelRadS2 = angAcc;
    }

    // Pause window tracking
    if (f.speedMps < 0.01) {
      if (pauseStart < 0) pauseStart = i;
    } else if (pauseStart >= 0) {
      if (i - pauseStart >= 30) {
        pauseWindowCount += 1;
        let maxEyeMove = 0;
        let maxGazeMove = 0;
        for (let k = pauseStart + 1; k < i; k++) {
          maxEyeMove = Math.max(maxEyeMove, dist3(frames[k].eyePosition, frames[pauseStart].eyePosition));
          maxGazeMove = Math.max(
            maxGazeMove,
            Math.abs(wrapAngle(frames[k].headYawRad - frames[pauseStart].headYawRad)),
          );
        }
        if (maxEyeMove < 0.0004 && maxGazeMove < 0.001) {
          allPausesAlive = false;
        }
      }
      pauseStart = -1;
    }
  }

  // Close trailing pause window if clip ends in a pause
  if (pauseStart >= 0 && frames.length - pauseStart >= 30) {
    pauseWindowCount += 1;
    let maxEyeMove = 0;
    let maxGazeMove = 0;
    for (let k = pauseStart + 1; k < frames.length; k++) {
      maxEyeMove = Math.max(maxEyeMove, dist3(frames[k].eyePosition, frames[pauseStart].eyePosition));
      maxGazeMove = Math.max(
        maxGazeMove,
        Math.abs(wrapAngle(frames[k].headYawRad - frames[pauseStart].headYawRad)),
      );
    }
    if (maxEyeMove < 0.0004 && maxGazeMove < 0.001) {
      allPausesAlive = false;
    }
  }

  const headLeadRatio = headLeadSamples > 0 ? headLeadPassCount / headLeadSamples : 1;
  const headLeadsBodyPassed = headLeadSamples > 0 && headLeadRatio >= 0.85;
  const smoothRatesPassed = maxLinearAccelMps2 <= 8.0 && maxHeadTurnAccelRadS2 <= 25.0;
  const clearancePassed = minHeadHandDistM >= 0.18 && minHandAboveFloorM >= 0.15;
  const noFrozenPausesPassed = pauseWindowCount > 0 && allPausesAlive;
  const handsAsymmetricPassed = maxHandMirrorDiffM >= 0.04;

  return {
    passed:
      headLeadsBodyPassed &&
      smoothRatesPassed &&
      clearancePassed &&
      noFrozenPausesPassed &&
      handsAsymmetricPassed,
    headLeadsBodyPassed,
    headLeadSamples,
    headLeadRatio,
    smoothRatesPassed,
    maxLinearAccelMps2,
    maxHeadTurnAccelRadS2,
    clearancePassed,
    minHeadHandDistM,
    minHandAboveFloorM,
    noFrozenPausesPassed,
    pauseWindowCount,
    handsAsymmetricPassed,
    maxHandMirrorDiffM,
  };
}

/**
 * Build the Phase 2 step 6 `camp_motion_clip`:
 * At the dig camp, the performer walks to the open crate, looks around,
 * and takes the torch, pry bar, and sun disc out of it (~12-18 s).
 */
export function buildCampMotionClip(seed: number = showcaseConfig.seed): CampMotionClipBundle {
  const startPos: Vec3 = [25.556, -1.2, 55.011];
  const crateStandPos: Vec3 = [22.987, -1.2, 54.946];
  const crateCenter: Vec3 = [22.225, -1.05, 54.381];

  const timeline: PerformerSegment[] = [
    {
      cue: 'camp_arrive_glance',
      kind: 'pause_look',
      durationSeconds: 1.6,
      lookAt: [22.225, -0.6, 54.381], // Look toward open crate
    },
    {
      cue: 'walk_to_open_crate',
      kind: 'walk',
      to: crateStandPos,
      lookAt: [22.225, -0.85, 54.381],
    },
    {
      cue: 'look_around_table_and_tent',
      kind: 'pause_look',
      durationSeconds: 1.6,
      lookAt: [24.008, -0.5, 52.523], // Glance right toward folding map table & oil lamp
    },
    {
      cue: 'look_around_canyon_gap',
      kind: 'pause_look',
      durationSeconds: 1.8,
      lookAt: [17.497, 0.2, 52.397], // Sweep gaze left toward tent & canyon mouth
    },
    {
      cue: 'look_down_into_crate',
      kind: 'pause_look',
      durationSeconds: 1.1,
      lookAt: [crateCenter[0], -1.02, crateCenter[2]],
    },
    {
      cue: 'take_torch_from_crate',
      kind: 'reach',
      durationSeconds: 2.5,
      lookAt: [crateCenter[0] - 0.15, -1.02, crateCenter[2] + 0.08],
      reach: {
        hand: 'left',
        targetWorld: [crateCenter[0] - 0.15, -0.98, crateCenter[2] + 0.08],
        weight: 0.35,
        curveId: 101,
      },
    },
    {
      cue: 'take_prybar_from_crate',
      kind: 'reach',
      durationSeconds: 2.6,
      lookAt: [crateCenter[0] + 0.18, -1.02, crateCenter[2] - 0.04],
      reach: {
        hand: 'right',
        targetWorld: [crateCenter[0] + 0.18, -0.98, crateCenter[2] - 0.04],
        weight: 0.65,
        curveId: 102,
      },
    },
    {
      cue: 'take_sun_disc_from_crate',
      kind: 'reach',
      durationSeconds: 3.1,
      lookAt: [crateCenter[0], -1.00, crateCenter[2]],
      reach: {
        hand: 'both',
        targetWorld: [crateCenter[0], -0.96, crateCenter[2]],
        weight: 0.85,
        curveId: 103,
      },
    },
  ];

  // Matching WalkScriptCommand[] runnable through WalkSimulation
  const walkCommands: WalkScriptCommand[] = [
    { kind: 'wait', seconds: 1.6 },
    { kind: 'move_to', to: crateStandPos },
    { kind: 'wait', seconds: 4.5 }, // Look around camp & into crate
    { kind: 'action', action: 'take_tool', toolId: 'torch' },
    { kind: 'wait', seconds: 2.5 },
    { kind: 'action', action: 'take_tool', toolId: 'prybar' },
    { kind: 'wait', seconds: 2.6 },
    { kind: 'action', action: 'take_tool', toolId: 'disc' },
    { kind: 'action', action: 'holster_tool', toolId: 'disc', targetStateId: 'camp_tools_taken' },
    { kind: 'wait', seconds: 3.1 },
  ];

  const initialYawRad = Math.atan2(-(22.225 - startPos[0]), -(54.381 - startPos[2])) - 0.35;
  const frames = evaluatePerformerTimeline(startPos, initialYawRad, timeline, seed, showcaseConfig.clock.tickHz);
  const checks = runPerformerMotionChecks(frames);

  const sim = new WalkSimulation(seed);
  const walkSummary = sim.runScript(walkCommands);

  return {
    seed,
    tickHz: showcaseConfig.clock.tickHz,
    durationSeconds: frames.length / showcaseConfig.clock.tickHz,
    totalTicks: frames.length,
    startPos,
    timeline,
    walkCommands,
    frames,
    walkSummary,
    checks,
  };
}

/**
 * Build the Review Stop 1 Human Motion Test clip (`quality.clipSeconds` = 8 s by default):
 * Driven by the performer's input list (`timeline` + `walkCommands`) through `WalkSimulation`
 * (real walking, looking around, and picking up the torch and pry bar from the camp crate).
 */
export function buildHumanMotionClip(
  seed: number = showcaseConfig.seed,
  clipSeconds: number = showcaseConfig.quality.clipSeconds,
): CampMotionClipBundle {
  const tickHz = showcaseConfig.clock.tickHz;
  const targetSeconds = Number.isFinite(clipSeconds) && clipSeconds > 0 ? clipSeconds : showcaseConfig.quality.clipSeconds;
  const targetTicks = Math.max(1, Math.round(targetSeconds * tickHz));
  const startPos: Vec3 = [25.556, -1.2, 55.011];
  const crateStandPos: Vec3 = [22.987, -1.2, 54.946];
  const crateCenter: Vec3 = [22.225, -1.05, 54.381];

  const distToCrate = Math.hypot(crateStandPos[0] - startPos[0], crateStandPos[2] - startPos[2]);
  const walkDurationS = Math.max(0.25, distToCrate / showcaseConfig.walk.walkSpeedMps + 0.25);
  const glance1S = 0.9;
  const glance2S = 1.0;
  const reachTorchS = 1.9;
  const fixedTicks =
    Math.max(1, Math.round(glance1S * tickHz)) +
    Math.max(1, Math.round(walkDurationS * tickHz)) +
    Math.max(1, Math.round(glance2S * tickHz)) +
    Math.max(1, Math.round(reachTorchS * tickHz));
  const remainingTicks = Math.max(Math.round(1.0 * tickHz), targetTicks - fixedTicks);
  const reachPrybarS = remainingTicks / tickHz;

  const timeline: PerformerSegment[] = [
    {
      cue: 'human_motion_arrive_glance',
      kind: 'pause_look',
      durationSeconds: glance1S,
      lookAt: [22.225, -0.6, 54.381],
    },
    {
      cue: 'human_motion_walk_to_crate',
      kind: 'walk',
      to: crateStandPos,
      lookAt: [22.225, -0.85, 54.381],
    },
    {
      cue: 'human_motion_look_around_camp',
      kind: 'pause_look',
      durationSeconds: glance2S,
      lookAt: [24.008, -0.5, 52.523],
    },
    {
      cue: 'human_motion_take_torch',
      kind: 'reach',
      durationSeconds: reachTorchS,
      lookAt: [crateCenter[0] - 0.15, -1.02, crateCenter[2] + 0.08],
      reach: {
        hand: 'left',
        targetWorld: [crateCenter[0] - 0.15, -0.98, crateCenter[2] + 0.08],
        weight: 0.35,
        curveId: 201,
      },
    },
    {
      cue: 'human_motion_take_prybar',
      kind: 'reach',
      durationSeconds: reachPrybarS,
      lookAt: [crateCenter[0] + 0.18, -1.02, crateCenter[2] - 0.04],
      reach: {
        hand: 'right',
        targetWorld: [crateCenter[0] + 0.18, -0.98, crateCenter[2] - 0.04],
        weight: 0.65,
        curveId: 202,
      },
    },
  ];

  const walkCommands: WalkScriptCommand[] = [
    { kind: 'wait', seconds: glance1S },
    { kind: 'move_to', to: crateStandPos },
    { kind: 'wait', seconds: glance2S },
    { kind: 'action', action: 'take_tool', toolId: 'torch' },
    { kind: 'wait', seconds: reachTorchS },
    { kind: 'action', action: 'take_tool', toolId: 'prybar' },
    { kind: 'wait', seconds: reachPrybarS },
  ];

  const initialYawRad = Math.atan2(-(22.225 - startPos[0]), -(54.381 - startPos[2])) - 0.35;
  const frames = evaluatePerformerTimeline(startPos, initialYawRad, timeline, seed, tickHz).slice(0, targetTicks);
  const checks = runPerformerMotionChecks(frames);

  const sim = new WalkSimulation(seed);
  const walkSummary = sim.runScript(walkCommands);

  return {
    seed,
    tickHz,
    durationSeconds: frames.length / tickHz,
    totalTicks: frames.length,
    startPos,
    timeline,
    walkCommands,
    frames,
    walkSummary,
    checks,
  };
}

/**
 * Build the performer's first-pass `whole_take` script (Areas 1..9 including Area 4a treasury).
 * Unhurried play with planned stops from world/layout.json at full walkSpeedMps (1.3 m/s)
 * and escape at runSpeedMps (2.6 m/s).
 */
export function buildWholeTakeFirstPass(): WalkScriptCommand[] {
  return [
    // Area 1: Dig camp (study map, take tools from open crate, light torch at oil lamp)
    { kind: 'move_to', to: [24.303, -1.2, 53.293], targetStateId: 'camp_map_read' },
    { kind: 'action', action: 'read_map' },
    { kind: 'wait', seconds: 10 },
    { kind: 'move_to', to: [22.987, -1.2, 54.946] },
    { kind: 'wait', seconds: 3 },
    { kind: 'action', action: 'take_tool', toolId: 'torch' },
    { kind: 'wait', seconds: 3 },
    { kind: 'action', action: 'take_tool', toolId: 'prybar' },
    { kind: 'wait', seconds: 3 },
    { kind: 'action', action: 'take_tool', toolId: 'disc' },
    { kind: 'action', action: 'holster_tool', toolId: 'disc', targetStateId: 'camp_tools_taken' },
    { kind: 'wait', seconds: 3 },
    { kind: 'move_to', to: [24.795, -1.2, 52.949] },
    { kind: 'action', action: 'light_torch', targetStateId: 'camp_torch_lit' },
    { kind: 'wait', seconds: 5 },

    // Area 2: Canyon and tomb front
    { kind: 'move_to', to: [4.589, -1.2, 28.553], targetStateId: 'front_canyon_entry' },
    { kind: 'wait', seconds: 3 },
    { kind: 'move_to', to: [0, -1.2, 22] },
    { kind: 'move_to', to: [0, -1.2, 10] },
    { kind: 'wait', seconds: 4 }, // Study carved facade
    { kind: 'move_to', to: [0, -1.2, 7] },
    { kind: 'move_to', to: [0, -0.1, 1.1], targetStateId: 'front_door_seal' },
    { kind: 'action', action: 'place_torch_holder', holderId: 'holder_door_seal' },
    { kind: 'action', action: 'holster_tool', toolId: 'prybar' },
    { kind: 'action', action: 'brush_door_seal', targetStateId: 'front_seal_cleared' },
    { kind: 'wait', seconds: 7 },
    { kind: 'action', action: 'fit_and_turn_sun_disc', targetStateId: 'front_door_open' },
    { kind: 'wait', seconds: 13 }, // 5 s turn + 8 s slab grinds down
    { kind: 'action', action: 'take_torch_holder' },
    { kind: 'action', action: 'take_tool', toolId: 'prybar' },

    // Area 3: Entry ramp
    { kind: 'move_to', to: [0, 0, 0], targetStateId: 'ramp_top' },
    { kind: 'move_to', to: [1, -0.62, -4.961] },
    { kind: 'action', action: 'light_ramp_brazier', targetStateId: 'ramp_brazier_lit' },
    { kind: 'wait', seconds: 5 },
    { kind: 'move_to', to: [0.45, -0.819, -6.549], targetStateId: 'ramp_dart_trap' },
    { kind: 'wait', seconds: 3 }, // Spot raised stone with torch held low
    { kind: 'action', action: 'press_dart_stone_prybar' },
    { kind: 'wait', seconds: 6 },
    { kind: 'move_to', to: [-0.9, -0.974, -7.789], targetStateId: 'ramp_past_trap' },
    { kind: 'move_to', to: [-1.5, -1.861, -14.884] },
    { kind: 'wait', seconds: 3 },
    { kind: 'move_to', to: [1.5, -2.481, -19.846] },
    { kind: 'wait', seconds: 3 },
    { kind: 'action', action: 'light_ramp_torches' },

    // Area 4: Hall of pillars
    { kind: 'move_to', to: [0, -3.5, -28], targetStateId: 'pillars_entry' },
    { kind: 'move_to', to: [-1.9, -3.5, -29.6] },
    { kind: 'action', action: 'light_pillars_oil', targetStateId: 'pillars_lit' },
    { kind: 'wait', seconds: 10 }, // Watch fire race round oil troughs

    // Area 4a: Treasury (included in unhurried full play)
    { kind: 'move_to', to: [0, -3.5, -39.75] },
    { kind: 'move_to', to: [2.55, -3.5, -39.75] },
    { kind: 'move_to', to: [5.3, -3.5, -39.75], targetStateId: 'treasury_entry' },
    { kind: 'wait', seconds: 4 },
    { kind: 'move_to', to: [10, -3.5, -40.162] },
    { kind: 'action', action: 'pry_treasury_chest', targetStateId: 'treasury_chest_opened' },
    { kind: 'wait', seconds: 11 },
    { kind: 'move_to', to: [7.6, -3.5, -41.45] },
    { kind: 'action', action: 'brush_treasury_wall', targetStateId: 'treasury_wall_cleared' },
    { kind: 'wait', seconds: 7 },
    { kind: 'move_to', to: [5.3, -3.5, -39.75] },
    { kind: 'move_to', to: [0, -3.5, -39.75], targetStateId: 'pillars_lit' },

    // Align 4 bronze mirrors in Hall of Pillars
    { kind: 'move_to', to: [1.4, -3.5, -32.037] },
    { kind: 'wait', seconds: 6 },
    { kind: 'move_to', to: [-1.267, -3.5, -37.696] },
    { kind: 'wait', seconds: 6 },
    { kind: 'move_to', to: [1.4, -3.5, -38.082] },
    { kind: 'wait', seconds: 6 },
    { kind: 'move_to', to: [0, -3.5, -51.5] },
    { kind: 'action', action: 'align_four_mirrors', targetStateId: 'pillars_mirrors_aligned' },
    { kind: 'wait', seconds: 4 },

    // Area 5: Blade bridge
    { kind: 'move_to', to: [0, -3.5, -53] },
    { kind: 'move_to', to: [0, -3.5, -55], targetStateId: 'bridge_near_ledge' },
    { kind: 'move_to', to: [-1.75, -3.5, -55.2] },
    { kind: 'action', action: 'light_bridge_oil', targetStateId: 'bridge_lit' },
    { kind: 'wait', seconds: 7 },
    { kind: 'move_to', to: [1.8, -3.5, -55.4] },
    { kind: 'action', action: 'pull_bridge_chain' },
    { kind: 'wait', seconds: 11 },
    { kind: 'move_to', to: [0, -3.5, -56], targetStateId: 'bridge_extended' },
    { kind: 'wait', seconds: 3 }, // Time the blades
    { kind: 'move_to', to: [0, -3.5, -59], targetStateId: 'bridge_crossing' },
    { kind: 'wait', seconds: 2 },
    { kind: 'move_to', to: [0, -3.5, -63.5], targetStateId: 'bridge_far_ledge' },

    // Area 6: Key room
    { kind: 'move_to', to: [0, -3.5, -65], targetStateId: 'keyroom_entry' },
    { kind: 'move_to', to: [0, -3.5, -66] },
    { kind: 'action', action: 'light_keyroom_torches' },
    { kind: 'wait', seconds: 4 },
    { kind: 'move_to', to: [-0.5, -3.5, -67.2] },
    { kind: 'action', action: 'take_key', targetStateId: 'keyroom_trap_active' },
    { kind: 'wait', seconds: 4 }, // Look up at ceiling, try far door, spot gears
    { kind: 'move_to', to: [-1.9, -3.5, -68.8] },
    { kind: 'action', action: 'jam_gears' },
    { kind: 'wait', seconds: 5 },
    { kind: 'move_to', to: [0, -3.5, -69.5], targetStateId: 'keyroom_unlocked' },
    { kind: 'wait', seconds: 3 },

    // Area 7: Gallery of kings (8 planned-path torches + scorpion fight)
    { kind: 'move_to', to: [0, -3.5, -70.2], targetStateId: 'gallery_entry' },
    { kind: 'wait', seconds: 4 }, // Take in the gallery of kings
    { kind: 'move_to', to: [-2.6, -3.5, -77.35] },
    { kind: 'wait', seconds: 2.5 },
    { kind: 'move_to', to: [2.6, -3.5, -80.85] },
    { kind: 'wait', seconds: 2.5 },
    { kind: 'move_to', to: [-2.6, -3.5, -84.35] },
    { kind: 'wait', seconds: 2.5 },
    { kind: 'move_to', to: [2.6, -3.5, -87.85] },
    { kind: 'wait', seconds: 2.5 },
    { kind: 'move_to', to: [-2.6, -3.5, -91.35], targetStateId: 'gallery_approaching' },
    { kind: 'action', action: 'light_gallery_torches', torchIndices: [0, 9, 2, 11, 4, 13] },
    { kind: 'move_to', to: [2.6, -3.5, -94.85] },
    { kind: 'wait', seconds: 2.5 },
    { kind: 'move_to', to: [0, -3.5, -96], targetStateId: 'gallery_scorpion_fight' },
    // Scorpion fight (~30 s unhurried: dodging strikes, driving back with torch, 4 pry-bar hits)
    { kind: 'wait', seconds: 6 },
    { kind: 'action', action: 'strike_scorpion' },
    { kind: 'wait', seconds: 7 },
    { kind: 'action', action: 'strike_scorpion' },
    { kind: 'wait', seconds: 7 },
    { kind: 'action', action: 'strike_scorpion' },
    { kind: 'wait', seconds: 6 },
    { kind: 'action', action: 'strike_scorpion', targetStateId: 'gallery_scorpion_defeated' },
    { kind: 'wait', seconds: 4 },
    { kind: 'move_to', to: [-2.6, -3.5, -98.35] },
    { kind: 'wait', seconds: 2 },
    { kind: 'move_to', to: [2.6, -3.5, -101.85] },
    { kind: 'wait', seconds: 2 },
    { kind: 'move_to', to: [0, -3.5, -103.5] },
    { kind: 'action', action: 'light_gallery_torches', torchIndices: [6, 15] },

    // Area 8: Burial chamber
    { kind: 'move_to', to: [0, -3.5, -104.5], targetStateId: 'burial_entry' },
    { kind: 'move_to', to: [-0.25, -3.5, -105.375] },
    { kind: 'action', action: 'light_burial_oil', targetStateId: 'burial_lit' },
    { kind: 'wait', seconds: 8 },
    { kind: 'move_to', to: [0, -3.5, -107.375] },
    { kind: 'move_to', to: [0, -3, -108.438] },
    { kind: 'action', action: 'unlock_sarcophagus', targetStateId: 'burial_unlocked' },
    { kind: 'wait', seconds: 4 },
    { kind: 'move_to', to: [-1.312, -3, -110.25] },
    { kind: 'action', action: 'place_torch_holder', holderId: 'holder_sarcophagus' },
    { kind: 'action', action: 'holster_tool', toolId: 'prybar' },
    { kind: 'action', action: 'push_sarcophagus_lid', targetStateId: 'burial_lid_open' },
    { kind: 'wait', seconds: 6 },
    { kind: 'move_to', to: [-1.312, -3, -111.125] },
    { kind: 'action', action: 'lift_mask', targetStateId: 'escape_burial_start' },
    { kind: 'wait', seconds: 1 },

    // Area 9: Full escape run (at runSpeedMps = 2.6 m/s)
    { kind: 'move_to', to: [0, -3.5, -107.375], run: true, targetStateId: 'escape_burial_run' },
    { kind: 'move_to', to: [0, -3.5, -104.5], run: true, targetStateId: 'escape_gallery_start' },
    { kind: 'move_to', to: [-1.2, -3.5, -96], run: true, targetStateId: 'escape_gallery_run' },
    { kind: 'move_to', to: [0, -3.5, -70], run: true, targetStateId: 'escape_keyroom_start' },
    { kind: 'move_to', to: [0, -3.5, -68], run: true, targetStateId: 'escape_keyroom_run' },
    { kind: 'move_to', to: [0, -3.5, -65], run: true, targetStateId: 'escape_bridge_start' },
    { kind: 'move_to', to: [0, -3.5, -64], run: true, targetStateId: 'escape_bridge_ledge_run' },
    { kind: 'move_to', to: [0, -3.5, -59.5], run: true, targetStateId: 'escape_bridge_span_run' },
    { kind: 'move_to', to: [0, -3.5, -53], run: true, targetStateId: 'escape_pillars_start' },
    { kind: 'move_to', to: [0, -3.5, -40], run: true, targetStateId: 'escape_pillars_run' },
    { kind: 'move_to', to: [0, -3.5, -28], run: true, targetStateId: 'escape_ramp_start' },
    { kind: 'move_to', to: [0, -1.75, -14], run: true, targetStateId: 'escape_ramp_run' },
    { kind: 'move_to', to: [0, 0, 0], run: true },
    { kind: 'move_to', to: [0.043, -1.2, 16.882], run: true, targetStateId: 'escape_tomb_front' },
    { kind: 'move_to', to: [0, -1.2, 22], run: true },
    { kind: 'move_to', to: [4.589, -1.2, 28.553], run: false, targetStateId: 'escape_canyon_mouth' },
  ];
}

/**
 * Build the named fallback `whole_take` script (kit/03-METHOD.md, "The performer"):
 * More time at what already stands — studying the camp map & crates, studying carved walls
 * and statues, exploring the Area 4a treasury, lighting ALL 16 gallery wall torches (including
 * the 8 off-path wall torches in world/layout.json), studying the sixteen gold kings and the
 * star ceiling, and studying the gold of the burial chamber — without padding, without slowing
 * walkSpeedMps (always 1.3 m/s walk / 2.6 m/s run), and without adding anything new.
 */
export function buildWholeTakeFallback(): WalkScriptCommand[] {
  return [
    // Area 1: Dig camp — study map on folding table, check camp crates, take tools, light torch
    { kind: 'move_to', to: [24.303, -1.2, 53.293], targetStateId: 'camp_map_read' },
    { kind: 'action', action: 'read_map' },
    { kind: 'wait', seconds: 14 }, // Read expedition map & survey notes
    { kind: 'move_to', to: [20.5, -1.2, 52.4] }, // Walk past tent & closed crates
    { kind: 'wait', seconds: 6 }, // Inspect stacked crates & metal cans
    { kind: 'move_to', to: [22.987, -1.2, 54.946] },
    { kind: 'wait', seconds: 4 },
    { kind: 'action', action: 'take_tool', toolId: 'torch' },
    { kind: 'wait', seconds: 3.5 },
    { kind: 'action', action: 'take_tool', toolId: 'prybar' },
    { kind: 'wait', seconds: 3.5 },
    { kind: 'action', action: 'take_tool', toolId: 'disc' },
    { kind: 'action', action: 'holster_tool', toolId: 'disc', targetStateId: 'camp_tools_taken' },
    { kind: 'wait', seconds: 3.5 },
    { kind: 'move_to', to: [24.795, -1.2, 52.949] },
    { kind: 'action', action: 'light_torch', targetStateId: 'camp_torch_lit' },
    { kind: 'wait', seconds: 6 },

    // Area 2: Canyon and tomb front — study canyon cliffs, carved front, door seal
    { kind: 'move_to', to: [4.589, -1.2, 28.553], targetStateId: 'front_canyon_entry' },
    { kind: 'wait', seconds: 5 }, // Pause at canyon mouth looking up cliff walls
    { kind: 'move_to', to: [0, -1.2, 22] },
    { kind: 'move_to', to: [0, -1.2, 10] },
    { kind: 'wait', seconds: 8 }, // Study carved facade & lintel reliefs
    { kind: 'move_to', to: [0, -1.2, 7] },
    { kind: 'move_to', to: [0, -0.1, 1.1], targetStateId: 'front_door_seal' },
    { kind: 'action', action: 'place_torch_holder', holderId: 'holder_door_seal' },
    { kind: 'action', action: 'holster_tool', toolId: 'prybar' },
    { kind: 'action', action: 'brush_door_seal', targetStateId: 'front_seal_cleared' },
    { kind: 'wait', seconds: 10 }, // Sweep sand and read revealed seal carvings
    { kind: 'action', action: 'fit_and_turn_sun_disc', targetStateId: 'front_door_open' },
    { kind: 'wait', seconds: 14 }, // Fit, turn, watch heavy slab grind down into floor
    { kind: 'action', action: 'take_torch_holder' },
    { kind: 'action', action: 'take_tool', toolId: 'prybar' },

    // Area 3: Entry ramp — light brazier, study carved walls, test dart trap, light all 3 wall torches
    { kind: 'move_to', to: [0, 0, 0], targetStateId: 'ramp_top' },
    { kind: 'wait', seconds: 4 }, // Pause at threshold looking down dark ramp
    { kind: 'move_to', to: [1, -0.62, -4.961] },
    { kind: 'action', action: 'light_ramp_brazier', targetStateId: 'ramp_brazier_lit' },
    { kind: 'wait', seconds: 6 },
    { kind: 'move_to', to: [0.45, -0.819, -6.549], targetStateId: 'ramp_dart_trap' },
    { kind: 'wait', seconds: 6 }, // Hold torch low, study raised flagstone & wall dart ports
    { kind: 'action', action: 'press_dart_stone_prybar' },
    { kind: 'wait', seconds: 7 }, // Watch darts fire safely across aisle
    { kind: 'move_to', to: [-0.9, -0.974, -7.789], targetStateId: 'ramp_past_trap' },
    { kind: 'move_to', to: [-1.5, -1.861, -14.884] },
    { kind: 'wait', seconds: 6 }, // Light wall torch & read carved relief panel
    { kind: 'move_to', to: [1.5, -2.481, -19.846] },
    { kind: 'wait', seconds: 6 }, // Light wall torch & study descending carvings
    { kind: 'action', action: 'light_ramp_torches' },

    // Area 4: Hall of pillars — light oil channels, read painted columns, explore treasury, align mirrors
    { kind: 'move_to', to: [0, -3.5, -28], targetStateId: 'pillars_entry' },
    { kind: 'wait', seconds: 5 }, // Pause under roof-hole sun shaft
    { kind: 'move_to', to: [-1.9, -3.5, -29.6] },
    { kind: 'action', action: 'light_pillars_oil', targetStateId: 'pillars_lit' },
    { kind: 'wait', seconds: 12 }, // Watch oil fire race round both troughs

    // Area 4a: Treasury — thorough exploration of chest, gold vessels, and brushed wall mural
    { kind: 'move_to', to: [0, -3.5, -39.75] },
    { kind: 'move_to', to: [2.55, -3.5, -39.75] },
    { kind: 'move_to', to: [5.3, -3.5, -39.75], targetStateId: 'treasury_entry' },
    { kind: 'wait', seconds: 7 }, // Sweep torchlight across treasury gold & watch scarabs scatter
    { kind: 'move_to', to: [10, -3.5, -40.162] },
    { kind: 'action', action: 'pry_treasury_chest', targetStateId: 'treasury_chest_opened' },
    { kind: 'wait', seconds: 14 }, // Pry lid open, study gold pieces & scarabs
    { kind: 'move_to', to: [9.2, -3.5, -38.4] },
    { kind: 'wait', seconds: 6 }, // Inspect stacked gold offerings & clay jars
    { kind: 'move_to', to: [7.6, -3.5, -41.45] },
    { kind: 'action', action: 'brush_treasury_wall', targetStateId: 'treasury_wall_cleared' },
    { kind: 'wait', seconds: 11 }, // Brush dust off painted relief and read the scene
    { kind: 'move_to', to: [5.3, -3.5, -39.75] },
    { kind: 'move_to', to: [0, -3.5, -39.75], targetStateId: 'pillars_lit' },

    // Test & align all 4 bronze mirrors, watching sunbeam bounce
    { kind: 'move_to', to: [1.4, -3.5, -32.037] },
    { kind: 'wait', seconds: 8 },
    { kind: 'move_to', to: [-1.267, -3.5, -37.696] },
    { kind: 'wait', seconds: 8 },
    { kind: 'move_to', to: [1.4, -3.5, -38.082] },
    { kind: 'wait', seconds: 8 },
    { kind: 'move_to', to: [0, -3.5, -51.5] },
    { kind: 'action', action: 'align_four_mirrors', targetStateId: 'pillars_mirrors_aligned' },
    { kind: 'wait', seconds: 7 }, // Watch sunbeam strike seal and stone leaves slide apart

    // Area 5: Blade bridge — light oil, pull chain, study blade cadence before crossing
    { kind: 'move_to', to: [0, -3.5, -53] },
    { kind: 'move_to', to: [0, -3.5, -55], targetStateId: 'bridge_near_ledge' },
    { kind: 'move_to', to: [-1.75, -3.5, -55.2] },
    { kind: 'action', action: 'light_bridge_oil', targetStateId: 'bridge_lit' },
    { kind: 'wait', seconds: 9 },
    { kind: 'move_to', to: [1.8, -3.5, -55.4] },
    { kind: 'action', action: 'pull_bridge_chain' },
    { kind: 'wait', seconds: 12 },
    { kind: 'move_to', to: [0, -3.5, -56], targetStateId: 'bridge_extended' },
    { kind: 'wait', seconds: 7 }, // Study the four out-of-step bronze blades before stepping on
    { kind: 'move_to', to: [0, -3.5, -59], targetStateId: 'bridge_crossing' },
    { kind: 'wait', seconds: 3 },
    { kind: 'move_to', to: [0, -3.5, -63.5], targetStateId: 'bridge_far_ledge' },

    // Area 6: Key room — light torches, study walls & ceiling, take key, jam gears
    { kind: 'move_to', to: [0, -3.5, -65], targetStateId: 'keyroom_entry' },
    { kind: 'move_to', to: [0, -3.5, -66] },
    { kind: 'action', action: 'light_keyroom_torches' },
    { kind: 'wait', seconds: 7 }, // Read room, check ceiling spikes & pedestal
    { kind: 'move_to', to: [-0.5, -3.5, -67.2] },
    { kind: 'action', action: 'take_key', targetStateId: 'keyroom_trap_active' },
    { kind: 'wait', seconds: 5 }, // Look up at descending spikes, spot wall gears
    { kind: 'move_to', to: [-1.9, -3.5, -68.8] },
    { kind: 'action', action: 'jam_gears' },
    { kind: 'wait', seconds: 6 },
    { kind: 'move_to', to: [0, -3.5, -69.5], targetStateId: 'keyroom_unlocked' },
    { kind: 'wait', seconds: 4 },

    // Area 7: Gallery of kings — light ALL 16 wall torches (both sides, pillars 2..9),
    // study the sixteen gold kings & star ceiling overhead, then fight the giant scorpion
    { kind: 'move_to', to: [0, -3.5, -70.2], targetStateId: 'gallery_entry' },
    { kind: 'wait', seconds: 7 }, // Pause at gallery threshold, look up at star ceiling & kings
    // Pillar 2 left & right (torches 0 and 8)
    { kind: 'move_to', to: [-2.6, -3.5, -77.35] },
    { kind: 'action', action: 'light_gallery_torches', torchIndices: [0] },
    { kind: 'wait', seconds: 4 }, // Study King 1 & King 6
    { kind: 'move_to', to: [2.6, -3.5, -77.35] },
    { kind: 'action', action: 'light_gallery_torches', torchIndices: [8] },
    { kind: 'wait', seconds: 3.5 },
    // Pillar 3 right & left (torches 9 and 1)
    { kind: 'move_to', to: [2.6, -3.5, -80.85] },
    { kind: 'action', action: 'light_gallery_torches', torchIndices: [9] },
    { kind: 'wait', seconds: 3.5 },
    { kind: 'move_to', to: [-2.6, -3.5, -80.85] },
    { kind: 'action', action: 'light_gallery_torches', torchIndices: [1] },
    { kind: 'wait', seconds: 5 }, // Study leaning King 3 on broken plinth
    // Pillar 4 left & right (torches 2 and 10)
    { kind: 'move_to', to: [-2.6, -3.5, -84.35] },
    { kind: 'action', action: 'light_gallery_torches', torchIndices: [2] },
    { kind: 'wait', seconds: 3.5 },
    { kind: 'move_to', to: [2.6, -3.5, -84.35] },
    { kind: 'action', action: 'light_gallery_torches', torchIndices: [10] },
    { kind: 'wait', seconds: 3.5 },
    // Pillar 5 right & left (torches 11 and 3)
    { kind: 'move_to', to: [2.6, -3.5, -87.85] },
    { kind: 'action', action: 'light_gallery_torches', torchIndices: [11] },
    { kind: 'wait', seconds: 3.5 },
    { kind: 'move_to', to: [-2.6, -3.5, -87.85] },
    { kind: 'action', action: 'light_gallery_torches', torchIndices: [3] },
    { kind: 'wait', seconds: 4 }, // Study star ceiling & sand cone under crack
    // Pillar 6 left & right (torches 4 and 12)
    { kind: 'move_to', to: [-2.6, -3.5, -91.35], targetStateId: 'gallery_approaching' },
    { kind: 'action', action: 'light_gallery_torches', torchIndices: [4] },
    { kind: 'wait', seconds: 3.5 },
    { kind: 'move_to', to: [2.6, -3.5, -91.35] },
    { kind: 'action', action: 'light_gallery_torches', torchIndices: [12] },
    { kind: 'wait', seconds: 3.5 },
    // Pillar 7 right (torch 13 -> scorpion emerges!)
    { kind: 'move_to', to: [2.6, -3.5, -94.85] },
    { kind: 'action', action: 'light_gallery_torches', torchIndices: [13] },
    { kind: 'wait', seconds: 3 },
    { kind: 'move_to', to: [0, -3.5, -96], targetStateId: 'gallery_scorpion_fight' },
    // Scorpion fight
    { kind: 'wait', seconds: 7 },
    { kind: 'action', action: 'strike_scorpion' },
    { kind: 'wait', seconds: 8 },
    { kind: 'action', action: 'strike_scorpion' },
    { kind: 'wait', seconds: 8 },
    { kind: 'action', action: 'strike_scorpion' },
    { kind: 'wait', seconds: 7 },
    { kind: 'action', action: 'strike_scorpion', targetStateId: 'gallery_scorpion_defeated' },
    { kind: 'wait', seconds: 5 },
    // Light remaining 5 torches at far end (left 7, left 8, right 8, left 9, right 9 -> indices 5, 6, 14, 7, 15)
    { kind: 'move_to', to: [-2.6, -3.5, -94.85] },
    { kind: 'action', action: 'light_gallery_torches', torchIndices: [5] },
    { kind: 'wait', seconds: 2.5 },
    { kind: 'move_to', to: [-2.6, -3.5, -98.35] },
    { kind: 'action', action: 'light_gallery_torches', torchIndices: [6] },
    { kind: 'wait', seconds: 2.5 },
    { kind: 'move_to', to: [2.6, -3.5, -98.35] },
    { kind: 'action', action: 'light_gallery_torches', torchIndices: [14] },
    { kind: 'wait', seconds: 2.5 },
    { kind: 'move_to', to: [-2.6, -3.5, -101.85] },
    { kind: 'action', action: 'light_gallery_torches', torchIndices: [7] },
    { kind: 'wait', seconds: 2.5 },
    { kind: 'move_to', to: [2.6, -3.5, -101.85] },
    { kind: 'action', action: 'light_gallery_torches', torchIndices: [15] },
    { kind: 'wait', seconds: 3 },
    { kind: 'move_to', to: [0, -3.5, -103.5] },

    // Area 8: Burial chamber — light oil troughs, study gold back wall & star band, unlock & lift mask
    { kind: 'move_to', to: [0, -3.5, -104.5], targetStateId: 'burial_entry' },
    { kind: 'wait', seconds: 5 }, // Pause at burial doorway
    { kind: 'move_to', to: [-0.25, -3.5, -105.375] },
    { kind: 'action', action: 'light_burial_oil', targetStateId: 'burial_lit' },
    { kind: 'wait', seconds: 12 }, // Watch oil troughs illuminate the gold back wall & sun disc
    { kind: 'move_to', to: [0, -3.5, -107.375] },
    { kind: 'wait', seconds: 6 }, // Study gold back wall, star band & sarcophagus carvings
    { kind: 'move_to', to: [0, -3, -108.438] },
    { kind: 'action', action: 'unlock_sarcophagus', targetStateId: 'burial_unlocked' },
    { kind: 'wait', seconds: 5 },
    { kind: 'move_to', to: [-1.312, -3, -110.25] },
    { kind: 'action', action: 'place_torch_holder', holderId: 'holder_sarcophagus' },
    { kind: 'action', action: 'holster_tool', toolId: 'prybar' },
    { kind: 'action', action: 'push_sarcophagus_lid', targetStateId: 'burial_lid_open' },
    { kind: 'wait', seconds: 8 }, // Push heavy lid aside, gaze at gold burial mask
    { kind: 'move_to', to: [-1.312, -3, -111.125] },
    { kind: 'action', action: 'lift_mask', targetStateId: 'escape_burial_start' },
    { kind: 'wait', seconds: 1 },

    // Area 9: Full escape run (at runSpeedMps = 2.6 m/s — never slowed)
    { kind: 'move_to', to: [0, -3.5, -107.375], run: true, targetStateId: 'escape_burial_run' },
    { kind: 'move_to', to: [0, -3.5, -104.5], run: true, targetStateId: 'escape_gallery_start' },
    { kind: 'move_to', to: [-1.2, -3.5, -96], run: true, targetStateId: 'escape_gallery_run' },
    { kind: 'move_to', to: [0, -3.5, -70], run: true, targetStateId: 'escape_keyroom_start' },
    { kind: 'move_to', to: [0, -3.5, -68], run: true, targetStateId: 'escape_keyroom_run' },
    { kind: 'move_to', to: [0, -3.5, -65], run: true, targetStateId: 'escape_bridge_start' },
    { kind: 'move_to', to: [0, -3.5, -64], run: true, targetStateId: 'escape_bridge_ledge_run' },
    { kind: 'move_to', to: [0, -3.5, -59.5], run: true, targetStateId: 'escape_bridge_span_run' },
    { kind: 'move_to', to: [0, -3.5, -53], run: true, targetStateId: 'escape_pillars_start' },
    { kind: 'move_to', to: [0, -3.5, -40], run: true, targetStateId: 'escape_pillars_run' },
    { kind: 'move_to', to: [0, -3.5, -28], run: true, targetStateId: 'escape_ramp_start' },
    { kind: 'move_to', to: [0, -1.75, -14], run: true, targetStateId: 'escape_ramp_run' },
    { kind: 'move_to', to: [0, 0, 0], run: true },
    { kind: 'move_to', to: [0.043, -1.2, 16.882], run: true, targetStateId: 'escape_tomb_front' },
    { kind: 'move_to', to: [0, -1.2, 22], run: true },
    { kind: 'move_to', to: [4.589, -1.2, 28.553], run: false, targetStateId: 'escape_canyon_mouth' },
  ];
}

/**
 * Run `whole_take` through WalkSimulation: measure first pass against walk.minPlayMinutes (600 s);
 * if short, automatically apply the named fallback of kit/03-METHOD.md ("The performer") and
 * measure again, recording both durations.
 */
export function runWholeTakeWithFallback(seed: number = showcaseConfig.seed): WholeTakeReport {
  const firstSim = new WalkSimulation(seed);
  const firstSummary = firstSim.runScript(buildWholeTakeFirstPass());
  const firstMeets = firstSummary.durationSeconds >= MIN_PLAY_SECONDS;
  const firstShortfall = Math.max(0, MIN_PLAY_SECONDS - firstSummary.durationSeconds);

  if (firstMeets) {
    return {
      seed,
      minPlayMinutes: MIN_PLAY_MINUTES,
      minPlaySeconds: MIN_PLAY_SECONDS,
      firstPass: {
        summary: firstSummary,
        meetsMinPlay: true,
        shortfallSeconds: 0,
      },
      fallbackApplied: false,
      fallbackReason: null,
      fallback: null,
      activePass: 'first_pass',
      finalDurationSeconds: firstSummary.durationSeconds,
      finalDurationMinutes: firstSummary.durationMinutes,
    };
  }

  const fallbackSim = new WalkSimulation(seed);
  const fallbackSummary = fallbackSim.runScript(buildWholeTakeFallback());
  const fallbackMeets = fallbackSummary.durationSeconds >= MIN_PLAY_SECONDS;
  const fallbackShortfall = Math.max(0, MIN_PLAY_SECONDS - fallbackSummary.durationSeconds);

  return {
    seed,
    minPlayMinutes: MIN_PLAY_MINUTES,
    minPlaySeconds: MIN_PLAY_SECONDS,
    firstPass: {
      summary: firstSummary,
      meetsMinPlay: false,
      shortfallSeconds: firstShortfall,
    },
    fallbackApplied: true,
    fallbackReason:
      'First pass ran short of walk.minPlayMinutes (600 s); applied named fallback of kit/03-METHOD.md (more time at what already stands: camp map & crates, carved walls, treasury, all 16 gallery wall torches, sixteen gold kings, star ceiling, burial chamber gold; walkSpeedMps unchanged, nothing added, no frozen pauses).',
    fallback: {
      summary: fallbackSummary,
      meetsMinPlay: fallbackMeets,
      shortfallSeconds: fallbackShortfall,
    },
    activePass: 'fallback',
    finalDurationSeconds: fallbackSummary.durationSeconds,
    finalDurationMinutes: fallbackSummary.durationMinutes,
  };
}

/**
 * Isolated action-specific left-hand torch-dip pose for lighting the burial chamber's
 * left short oil trough from the ruled interaction anchor [-0.25, -3.5, -105.375].
 * Keeps forearm aligned with the standing left shoulder ([-0.47, -2.08, -105.375], ~0.76 m reach,
 * hand 0.70 m above floor) while pitching the left wrist and carried torch smoothly downward so
 * the flame tongue makes direct 3D contact with the triangulated oil surface (y = -3.207)
 * without clipping the iron cage into oil or stone.
 */
export const BURIAL_IGNITION_LEFT_POSE = {
  anchorWorld: [-0.25, -3.5, -105.375] as Vec3,
  targetHandWorld: [-0.66, -2.80, -105.57] as Vec3,
  handRotationEuler: [-1.40, 0.22, 0.18] as [number, number, number],
  toolRotationEuler: [-0.94, 0.0, 0.08] as [number, number, number],
  reachDurationSeconds: 2.6,
  /** Normalized progress within the reach segment where the flame tongue touches oil and ignites it. */
  ignitionContactU: 0.48,
} as const;

export interface BurialIgnitionClipBundle extends CampMotionClipBundle {
  readonly reachStartTick: number;
  readonly ignitionContactTick: number;
  readonly reachEndTick: number;
}

/**
 * Build an isolated deterministic performer clip for the Area 8 burial oil ignition action.
 * Uses the exact ruled doorway threshold [0, -3.5, -104.5] and interaction anchor
 * [-0.25, -3.5, -105.375], keeps the camera, walker path, anchor, gate, right hand,
 * and fire onset at the true ignition tick untouched, and drives only the left-hand
 * torch-dip reach, contact, and withdrawal.
 */
export function buildBurialIgnitionClip(seed: number = showcaseConfig.seed): BurialIgnitionClipBundle {
  const tickHz = showcaseConfig.clock.tickHz;
  const startPos: Vec3 = [0, -3.5, -104.5];
  const anchorPos: Vec3 = [...BURIAL_IGNITION_LEFT_POSE.anchorWorld];
  const oilTargetLook: Vec3 = [-0.812, -3.207, -105.68];

  const distToAnchor = Math.hypot(anchorPos[0] - startPos[0], anchorPos[2] - startPos[2]);
  const walkDurationS = Math.max(0.25, distToAnchor / showcaseConfig.walk.walkSpeedMps + 0.25);
  const pauseBeforeS = 0.6;
  const reachDurationS = BURIAL_IGNITION_LEFT_POSE.reachDurationSeconds;
  const postHoldS = 1.6;

  const timeline: PerformerSegment[] = [
    {
      cue: 'burial_walk_to_trough',
      kind: 'walk',
      to: anchorPos,
      lookAt: [-0.812, -3.15, -106.2],
    },
    {
      cue: 'burial_pause_before_ignite',
      kind: 'pause_look',
      durationSeconds: pauseBeforeS,
      lookAt: oilTargetLook,
    },
    {
      cue: 'burial_light_oil_left_dip',
      kind: 'reach',
      durationSeconds: reachDurationS,
      lookAt: oilTargetLook,
      reach: {
        hand: 'left',
        targetWorld: [...BURIAL_IGNITION_LEFT_POSE.targetHandWorld],
        weight: 0.25,
        curveId: 801,
        handRotationEuler: [...BURIAL_IGNITION_LEFT_POSE.handRotationEuler],
        toolRotationEuler: [...BURIAL_IGNITION_LEFT_POSE.toolRotationEuler],
      },
    },
    {
      cue: 'burial_post_ignition_watch',
      kind: 'pause_look',
      durationSeconds: postHoldS,
      lookAt: [0, -2.5, -110.25],
    },
  ];

  const walkTicks = Math.max(1, Math.round(walkDurationS * tickHz));
  const pauseTicks = Math.max(1, Math.round(pauseBeforeS * tickHz));
  const reachTicks = Math.max(1, Math.round(reachDurationS * tickHz));
  const reachStartTick = walkTicks + pauseTicks;
  const contactOffsetTicks = Math.round(reachTicks * BURIAL_IGNITION_LEFT_POSE.ignitionContactU);
  const ignitionContactTick = reachStartTick + contactOffsetTicks;
  const reachEndTick = reachStartTick + reachTicks - 1;

  // Align WalkSimulation's light_burial_oil command to the exact performer ignitionContactTick
  // (WalkSimulation's move_to cruises at walkSpeedMps without the performer's 0.25 s ease ramp).
  const simWalkTicks = Math.max(1, Math.ceil((distToAnchor / showcaseConfig.walk.walkSpeedMps) * tickHz));
  const waitToContactS = Math.max(0.1, (ignitionContactTick - simWalkTicks) / tickHz);
  const waitAfterContactS = Math.max(0.1, (reachTicks - contactOffsetTicks) / tickHz + postHoldS);

  const walkCommands: WalkScriptCommand[] = [
    { kind: 'move_to', to: anchorPos },
    { kind: 'wait', seconds: waitToContactS },
    { kind: 'action', action: 'light_burial_oil', targetStateId: 'burial_lit' },
    { kind: 'wait', seconds: waitAfterContactS },
  ];

  const frames = evaluatePerformerTimeline(startPos, 0, timeline, seed, tickHz);
  const checks = runPerformerMotionChecks(frames);

  const sim = new WalkSimulation(seed);
  sim.state.walker.x = startPos[0];
  sim.state.walker.y = startPos[1];
  sim.state.walker.z = startPos[2];
  sim.state.walker.eyeY = startPos[1] + showcaseConfig.walk.eyeHeightM;
  sim.state.areaId = '8';
  sim.state.tools.inventory.torch.location = 'other_hand';
  sim.state.tools.inventory.torch.lit = true;
  const walkSummary = sim.runScript(walkCommands);

  return {
    seed,
    tickHz,
    durationSeconds: frames.length / tickHz,
    totalTicks: frames.length,
    startPos,
    timeline,
    walkCommands,
    frames,
    walkSummary,
    checks,
    reachStartTick,
    ignitionContactTick,
    reachEndTick,
  };
}
