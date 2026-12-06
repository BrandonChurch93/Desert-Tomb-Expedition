// Burial R19: sweep of shorter film-only post-lift gaze holds (and recovery rate sensitivity)
// tracing angular steps before the turn, at turn onset, at the first return step (+1.00 s),
// and across the first moving second (+1.00 s .. +2.00 s). Preserves R17 & R18 untouched;
// holds route ticks, desktop live, XR, and take duration fixed; zero playable-branch changes.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import { WalkSimulation, buildFullRouteScript, type WalkScriptCommand } from '../../walk/simulation';
import { evaluateMummyHeadWeight } from './mummyLinenRelief';
import { buildBurialObstacleAndMummyScene, type Vec3 } from './playerEyeCheck';

export interface ShortHoldCandidateConfig {
  readonly label: string;
  readonly postLiftHoldS: number;
  readonly recoveryYawMaxDegPerSec: number;
  readonly recoveryRateHz: number;
}

export interface ShortHoldTraceResult {
  readonly label: string;
  readonly postLiftHoldS: number;
  readonly recoveryYawMaxDegPerSec: number;
  readonly recoveryRateHz: number;
  readonly liftTick: number;
  readonly walkResumeTick: number;
  readonly visibleDurationTicks: number;
  readonly visibleDurationS: number;
  readonly visibleFilmFrames30: number;
  readonly fullViewDurationS: number;
  readonly peakUnobstructedCount: number;
  readonly totalWrapSamples: number;
  // Angular step trace: before turn (hold), at turn onset, and during first moving second
  readonly maxYawStepBeforeTurnDeg: number;
  readonly yawStepAtTurnOnsetDeg: number;
  readonly maxYawStepDuringTurnDeg: number;
  readonly maxYawStepFirstMovingSecDeg: number;
  readonly maxPitchStepDeg: number;
  // Residual angle vs escape heading at first return step (+1.00 s) and across first moving second
  readonly yawResidualAtWalkStartDeg: number;
  readonly pitchResidualAtWalkStartDeg: number;
  readonly yawResidualAtMove025sDeg: number;
  readonly yawResidualAtMove050sDeg: number;
  readonly yawResidualAtMove100sDeg: number;
  readonly recoveryCompleteDeltaS: number | null;
}

function wrapRad(d: number): number {
  let x = d;
  while (x > Math.PI) x -= Math.PI * 2;
  while (x < -Math.PI) x += Math.PI * 2;
  return x;
}

function easeAngle(cur: number, target: number, rateHz: number, maxDegPerSec: number, dt: number): number {
  const diff = wrapRad(target - cur);
  const maxStep = ((maxDegPerSec * Math.PI) / 180) * dt;
  const desired = diff * (1 - Math.exp(-rateHz * dt));
  if (Math.abs(diff) <= 0.0005) return target;
  const clamped = Math.max(-maxStep, Math.min(maxStep, desired));
  return wrapRad(cur + clamped);
}

function collectVisibleMeshes(root: THREE.Object3D): THREE.Mesh[] {
  const out: THREE.Mesh[] = [];
  root.traverse((obj) => {
    if (!obj.visible) return;
    let p: THREE.Object3D | null = obj.parent;
    while (p) {
      if (!p.visible) return;
      p = p.parent;
    }
    if ((obj as THREE.Mesh).isMesh) out.push(obj as THREE.Mesh);
  });
  return out;
}

/** Run one candidate config across the exact recorded camera and 53-point head sample. */
export function runShortHoldSweep(
  candidates: readonly ShortHoldCandidateConfig[],
  repoRoot = process.cwd(),
): ShortHoldTraceResult[] {
  const cfg = JSON.parse(readFileSync(join(repoRoot, 'config/showcase.json'), 'utf8')) as {
    seed: number;
    clock: { tickHz: number };
    film: { fps: number };
    walk: { eyeHeightM: number };
    formats: { captureFovDegrees: number };
  };
  const tickHz = cfg.clock.tickHz;
  const dt = 1 / tickHz;
  const filmFps = cfg.film.fps;
  const aspect = 16 / 9;
  const vfovDeg = (2 * Math.atan(Math.tan(((cfg.formats.captureFovDegrees * Math.PI) / 180) / 2) / aspect) * 180) / Math.PI;

  const scene = buildBurialObstacleAndMummyScene(
    {
      sarcophagusUnlocked: true,
      sarcophagusLidOpenProgress: 1.0,
      maskLifted: true,
      burialOilLit: true,
      escapeActive: true,
    },
    repoRoot,
    cfg.seed,
  );

  try {
    // Same 53-point strided forehead sample as R17/R18
    const posAttr = scene.mummyMesh.geometry.getAttribute('position') as THREE.BufferAttribute;
    const nrmAttr = scene.mummyMesh.geometry.getAttribute('normal') as THREE.BufferAttribute;
    const [ox, oy, oz] = scene.origin;
    const allPts: Vec3[] = [];
    for (let i = 0; i < posAttr.count; i++) {
      const lx = posAttr.getX(i);
      const ly = posAttr.getY(i);
      const lz = posAttr.getZ(i);
      if (evaluateMummyHeadWeight([lx, ly, lz], [nrmAttr.getX(i), nrmAttr.getY(i), nrmAttr.getZ(i)], 0.0) > 0.5) {
        allPts.push([ox + lx, oy + ly, oz + lz]);
      }
    }
    const stride = Math.max(1, Math.floor(allPts.length / 48));
    const wrapSamples: Vec3[] = [];
    for (let i = 0; i < allPts.length; i += stride) wrapSamples.push(allPts[i]!);

    const visibleMeshes = collectVisibleMeshes(scene.unit.group);
    const cam = new THREE.PerspectiveCamera(vfovDeg, aspect, 0.05, 100);
    cam.rotation.order = 'YXZ';

    // Pre-compute the exact pre-lift state once (identical for all candidates!)
    const baseSim = new WalkSimulation(cfg.seed);
    const script = buildFullRouteScript({ includeTreasury: true, escapeRun: true });
    let cmdIdx = 0;
    while (cmdIdx < script.length) {
      const cmd = script[cmdIdx]!;
      if (cmd.kind === 'action' && cmd.action === 'push_sarcophagus_lid') break;
      baseSim.runScript([cmd]);
      cmdIdx++;
    }

    const runOne = (cand: ShortHoldCandidateConfig): ShortHoldTraceResult => {
      const sim = new WalkSimulation(cfg.seed);
      for (let i = 0; i < cmdIdx; i++) sim.runScript([script[i]!]);

      const remaining: WalkScriptCommand[] = script.slice(cmdIdx);
      const findNextMove = (fromIdx: number): Vec3 | null => {
        for (let j = fromIdx; j < remaining.length; j++) {
          const c = remaining[j]!;
          if (c.kind === 'move_to' && c.to) return c.to as Vec3;
        }
        return null;
      };

      let gazeState: { yaw: number; pitch: number; postLiftElapsedS: number } | null = null;
      let liftTick = -1;
      let walkResumeTick = -1;
      let recoveryTargetYaw = 0;
      let firstVisibleTick: number | null = null;
      let lastVisibleTick: number | null = null;
      let fullViewTicks = 0;
      let peakUnobstructed = 0;

      let prevYaw: number | null = null;
      let prevPitch: number | null = null;
      let maxYawStepBeforeTurnDeg = 0;
      let yawStepAtTurnOnsetDeg = 0;
      let turnOnsetRecorded = false;
      let maxYawStepDuringTurnDeg = 0;
      let maxYawStepFirstMovingSecDeg = 0;
      let maxPitchStepDeg = 0;

      let yawResidualAtWalkStartDeg = 0;
      let pitchResidualAtWalkStartDeg = 0;
      let yawResidualAtMove025sDeg = 0;
      let yawResidualAtMove050sDeg = 0;
      let yawResidualAtMove100sDeg = 0;
      let recoveryCompleteTick: number | null = null;

      const stepGaze = (nextMoveTo: Vec3 | null): boolean => {
        const s = sim.state;
        const w = s.walker;
        const m = s.mechanisms;
        if (s.areaId === '8' && m.sarcophagusLidOpenProgress > 0 && !m.maskLifted) {
          const cur = gazeState ?? { yaw: w.yaw, pitch: w.pitch, postLiftElapsedS: 0 };
          const tRaw = Math.max(0, Math.min(1, (m.sarcophagusLidOpenProgress - 0.15) / 0.65));
          const u = tRaw * tRaw * (3 - 2 * tRaw);
          const dx = 0.0 - w.x;
          const dy = -2.42 + (-2.44 - -2.42) * u - w.eyeY;
          const dz = -110.55 + (-111.02 - -110.55) * u - w.z;
          cur.yaw = easeAngle(cur.yaw, Math.atan2(-dx, -dz), 3.2, 55, dt);
          cur.pitch = easeAngle(cur.pitch, Math.atan2(dy, Math.hypot(dx, dz)), 3.2, 55, dt);
          cur.postLiftElapsedS = 0;
          gazeState = cur;
          w.yaw = cur.yaw;
          w.pitch = cur.pitch;
          return false;
        }
        if (gazeState) {
          if (gazeState.postLiftElapsedS < cand.postLiftHoldS) {
            gazeState.postLiftElapsedS += dt;
            w.yaw = gazeState.yaw;
            w.pitch = gazeState.pitch;
            return false; // still in hold before turn
          }
          const recYaw = nextMoveTo ? Math.atan2(-(nextMoveTo[0] - w.x), -(nextMoveTo[2] - w.z)) : w.yaw;
          const nextYaw = easeAngle(gazeState.yaw, recYaw, cand.recoveryRateHz, cand.recoveryYawMaxDegPerSec, dt);
          const nextPitch = easeAngle(gazeState.pitch, -0.1, cand.recoveryRateHz, 60, dt);
          gazeState.yaw = nextYaw;
          gazeState.pitch = nextPitch;
          w.yaw = nextYaw;
          w.pitch = nextPitch;
          if (Math.abs(wrapRad(recYaw - nextYaw)) < 0.015 && Math.abs(nextPitch - -0.1) < 0.01) {
            w.yaw = recYaw;
            w.pitch = -0.1;
            gazeState = null;
          }
          return true; // actively turning
        }
        return false;
      };

      const recordPostLiftTick = (isTurning: boolean, isMoving: boolean, moveTickIdx: number) => {
        const w = sim.state.walker;
        w.eyeY = w.y + cfg.walk.eyeHeightM;

        if (prevYaw !== null && prevPitch !== null) {
          const dyDeg = Math.abs((wrapRad(w.yaw - prevYaw) * 180) / Math.PI);
          const dpDeg = Math.abs(((w.pitch - prevPitch) * 180) / Math.PI);
          if (dpDeg > maxPitchStepDeg) maxPitchStepDeg = dpDeg;
          if (!isTurning && !isMoving) {
            if (dyDeg > maxYawStepBeforeTurnDeg) maxYawStepBeforeTurnDeg = dyDeg;
          } else if (isTurning && !turnOnsetRecorded) {
            yawStepAtTurnOnsetDeg = dyDeg;
            turnOnsetRecorded = true;
          }
          if (isTurning && dyDeg > maxYawStepDuringTurnDeg) maxYawStepDuringTurnDeg = dyDeg;
          if (isMoving && moveTickIdx < tickHz && dyDeg > maxYawStepFirstMovingSecDeg) {
            maxYawStepFirstMovingSecDeg = dyDeg;
          }
        }
        prevYaw = w.yaw;
        prevPitch = w.pitch;

        cam.position.set(w.x, w.eyeY, w.z);
        cam.rotation.set(w.pitch, w.yaw, 0);
        cam.updateMatrixWorld(true);
        cam.updateProjectionMatrix();

        const eyeV = new THREE.Vector3(w.x, w.eyeY, w.z);
        let unobstructed = 0;
        for (const pt of wrapSamples) {
          const pNdc = new THREE.Vector3(pt[0], pt[1], pt[2]).project(cam);
          if (pNdc.z < -1 || pNdc.z > 1 || pNdc.x < -1 || pNdc.x > 1 || pNdc.y < -1 || pNdc.y > 1) continue;
          const dir = new THREE.Vector3(pt[0] - w.x, pt[1] - w.eyeY, pt[2] - w.z).normalize();
          const hits = new THREE.Raycaster(eyeV, dir, 0.05, 25).intersectObjects(visibleMeshes, false);
          if (hits.length > 0 && hits[0]!.object === scene.mummyMesh) unobstructed++;
        }
        if (unobstructed > 0) {
          if (firstVisibleTick === null) firstVisibleTick = sim.state.tick;
          lastVisibleTick = sim.state.tick;
          if (unobstructed >= Math.floor(wrapSamples.length * 0.9)) fullViewTicks++;
          if (unobstructed > peakUnobstructed) peakUnobstructed = unobstructed;
        }
      };

      for (let i = 0; i < remaining.length; i++) {
        const cmd = remaining[i]!;
        const nextMove = findNextMove(i + 1);
        if (cmd.kind === 'action') {
          const wasLifted = sim.state.mechanisms.maskLifted;
          sim.runScript([cmd]);
          sim.state.walker.eyeY = sim.state.walker.y + cfg.walk.eyeHeightM;
          const isTurning = stepGaze(nextMove);
          if (!wasLifted && sim.state.mechanisms.maskLifted) {
            liftTick = sim.state.tick;
            const w = sim.state.walker;
            recoveryTargetYaw = nextMove ? Math.atan2(-(nextMove[0] - w.x), -(nextMove[2] - w.z)) : w.yaw;
            recordPostLiftTick(isTurning, false, -1);
          }
        } else if (cmd.kind === 'wait') {
          const ticks = Math.round((cmd.seconds ?? 0) * tickHz);
          for (let t = 0; t < ticks; t++) {
            sim.runScript([{ kind: 'wait', seconds: dt }]);
            sim.state.walker.eyeY = sim.state.walker.y + cfg.walk.eyeHeightM;
            const hadGaze = gazeState !== null;
            const isTurning = stepGaze(nextMove);
            if (sim.state.mechanisms.maskLifted) {
              if (hadGaze && gazeState === null && recoveryCompleteTick === null) recoveryCompleteTick = sim.state.tick;
              recordPostLiftTick(isTurning, false, -1);
            }
          }
        } else if (cmd.kind === 'move_to' && cmd.to) {
          const isPostLift = sim.state.mechanisms.maskLifted;
          if (isPostLift) {
            walkResumeTick = sim.state.tick;
            const w = sim.state.walker;
            yawResidualAtWalkStartDeg = Math.abs((wrapRad(recoveryTargetYaw - w.yaw) * 180) / Math.PI);
            pitchResidualAtWalkStartDeg = Math.abs(((w.pitch - -0.1) * 180) / Math.PI);
          }
          const maxTicks = isPostLift ? Math.round(1.25 * tickHz) : 600;
          const speedMps = cmd.run ? 2.6 : 1.4;
          for (let t = 0; t < maxTicks; t++) {
            const w = sim.state.walker;
            const dx = cmd.to[0] - w.x;
            const dz = cmd.to[2] - w.z;
            const dist = Math.hypot(dx, dz);
            if (dist <= 0.04) break;
            const stepM = Math.min(dist, speedMps * dt);
            w.x += (dx / dist) * stepM;
            w.z += (dz / dist) * stepM;
            w.y = cmd.to[1];
            w.eyeY = w.y + cfg.walk.eyeHeightM;
            const moveHeadingYaw = Math.atan2(-dx, -dz);
            w.yaw = moveHeadingYaw;
            sim.runScript([{ kind: 'wait', seconds: dt }]);
            const hadGaze = gazeState !== null;
            const isTurning = stepGaze(cmd.to as Vec3);
            if (isPostLift) {
              if (hadGaze && gazeState === null && recoveryCompleteTick === null) recoveryCompleteTick = sim.state.tick;
              const resid = Math.abs((wrapRad(moveHeadingYaw - w.yaw) * 180) / Math.PI);
              if (t === Math.round(0.25 * tickHz) - 1) yawResidualAtMove025sDeg = resid;
              if (t === Math.round(0.5 * tickHz) - 1) yawResidualAtMove050sDeg = resid;
              if (t === tickHz - 1) yawResidualAtMove100sDeg = resid;
              recordPostLiftTick(isTurning, true, t);
            }
          }
          if (isPostLift) break;
        }
      }

      const visibleDurationTicks =
        firstVisibleTick !== null && lastVisibleTick !== null ? lastVisibleTick - firstVisibleTick + 1 : 0;

      return {
        label: cand.label,
        postLiftHoldS: cand.postLiftHoldS,
        recoveryYawMaxDegPerSec: cand.recoveryYawMaxDegPerSec,
        recoveryRateHz: cand.recoveryRateHz,
        liftTick,
        walkResumeTick,
        visibleDurationTicks,
        visibleDurationS: +(visibleDurationTicks / tickHz).toFixed(4),
        visibleFilmFrames30: Math.round((visibleDurationTicks / tickHz) * filmFps),
        fullViewDurationS: +(fullViewTicks / tickHz).toFixed(4),
        peakUnobstructedCount: peakUnobstructed,
        totalWrapSamples: wrapSamples.length,
        maxYawStepBeforeTurnDeg: +maxYawStepBeforeTurnDeg.toFixed(3),
        yawStepAtTurnOnsetDeg: +yawStepAtTurnOnsetDeg.toFixed(3),
        maxYawStepDuringTurnDeg: +maxYawStepDuringTurnDeg.toFixed(3),
        maxYawStepFirstMovingSecDeg: +maxYawStepFirstMovingSecDeg.toFixed(3),
        maxPitchStepDeg: +maxPitchStepDeg.toFixed(3),
        yawResidualAtWalkStartDeg: +yawResidualAtWalkStartDeg.toFixed(2),
        pitchResidualAtWalkStartDeg: +pitchResidualAtWalkStartDeg.toFixed(2),
        yawResidualAtMove025sDeg: +yawResidualAtMove025sDeg.toFixed(2),
        yawResidualAtMove050sDeg: +yawResidualAtMove050sDeg.toFixed(2),
        yawResidualAtMove100sDeg: +yawResidualAtMove100sDeg.toFixed(2),
        recoveryCompleteDeltaS: recoveryCompleteTick !== null ? +((recoveryCompleteTick - liftTick) / tickHz).toFixed(3) : null,
      };
    };

    return candidates.map(runOne);
  } finally {
    scene.dispose();
  }
}
