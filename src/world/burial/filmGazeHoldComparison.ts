// Burial R18: comparative geometry & timing study of the existing film-only mask reveal
// (0.00 s post-lift hold) vs narrow post-lift gaze hold candidates (0.45 s, 0.50 s) inside
// the existing 1.00 s post-lift wait. Preserves R17 untouched; zero playable-branch changes.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import { WalkSimulation, buildFullRouteScript, type WalkScriptCommand } from '../../walk/simulation';
import { evaluateMummyHeadWeight } from './mummyLinenRelief';
import { buildBurialObstacleAndMummyScene, type Vec3 } from './playerEyeCheck';

export interface GazeHoldCandidateMetrics {
  readonly postLiftHoldS: number;
  readonly liftTick: number;
  readonly walkResumeTick: number;
  readonly waitDurationS: number;
  readonly torsoDisplacementDuringWaitM: number;
  readonly firstVisibleTick: number | null;
  readonly firstVisibleFilmFrame: number | null;
  readonly lastVisibleTick: number | null;
  readonly lastVisibleFilmFrame: number | null;
  readonly visibleDurationTicks: number;
  readonly visibleDurationS: number;
  readonly visibleFilmFrames30: number;
  readonly fullViewDurationTicks: number;
  readonly fullViewDurationS: number;
  readonly peakUnobstructedCount: number;
  readonly totalWrapSamples: number;
  readonly peakWidthPx1280: number;
  readonly peakHeightPx720: number;
  readonly peakAreaFrac: number;
  readonly yawAtLiftDeg: number;
  readonly recoveryTargetYawDeg: number;
  readonly yawResidualAtWalkStartDeg: number;
  readonly pitchResidualAtWalkStartDeg: number;
  readonly recoveredBeforeWalkStart: boolean;
  readonly recoveryCompleteDeltaS: number | null;
  readonly maxYawStepDegPerTick: number;
  readonly maxPitchStepDegPerTick: number;
}

export interface DesktopXrIsolationCheck {
  readonly liveCallsBurialGaze: boolean;
  readonly xrSessionCallsBurialGaze: boolean;
  readonly autopilotCallsBurialGaze: boolean;
  readonly ok: boolean;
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

function stepAutopilotBurialGazeWithHold(
  sim: WalkSimulation,
  gazeState: { yaw: number; pitch: number; postLiftElapsedS: number } | null,
  nextMoveTo: Vec3 | null,
  dt: number,
  postLiftHoldS: number,
): { yaw: number; pitch: number; postLiftElapsedS: number } | null {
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
    const targetYaw = Math.atan2(-dx, -dz);
    const targetPitch = Math.atan2(dy, Math.hypot(dx, dz));
    cur.yaw = easeAngle(cur.yaw, targetYaw, 3.2, 55, dt);
    cur.pitch = easeAngle(cur.pitch, targetPitch, 3.2, 55, dt);
    cur.postLiftElapsedS = 0;
    w.yaw = cur.yaw;
    w.pitch = cur.pitch;
    return cur;
  }

  if (gazeState) {
    // Proposed film-only hold: keep the revealed forehead framed for postLiftHoldS before recovering
    if (gazeState.postLiftElapsedS < postLiftHoldS) {
      gazeState.postLiftElapsedS += dt;
      w.yaw = gazeState.yaw;
      w.pitch = gazeState.pitch;
      return gazeState;
    }

    const recoveryYaw = nextMoveTo ? Math.atan2(-(nextMoveTo[0] - w.x), -(nextMoveTo[2] - w.z)) : w.yaw;
    const nextYaw = easeAngle(gazeState.yaw, recoveryYaw, 4.5, 95, dt);
    const nextPitch = easeAngle(gazeState.pitch, -0.1, 4.5, 60, dt);
    gazeState.yaw = nextYaw;
    gazeState.pitch = nextPitch;
    w.yaw = nextYaw;
    w.pitch = nextPitch;
    if (Math.abs(wrapRad(recoveryYaw - nextYaw)) < 0.015 && Math.abs(nextPitch - -0.1) < 0.01) {
      w.yaw = recoveryYaw;
      w.pitch = -0.1;
      return null;
    }
    return gazeState;
  }

  return null;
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

/** Evaluate a single postLiftHoldS value against the actual recorded expedition and burial geometry. */
export function evaluateFilmGazeHoldCandidate(
  postLiftHoldS: number,
  repoRoot = process.cwd(),
): GazeHoldCandidateMetrics {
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

  const sim = new WalkSimulation(cfg.seed);
  const script = buildFullRouteScript({ includeTreasury: true, escapeRun: true });
  let cmdIdx = 0;
  while (cmdIdx < script.length) {
    const cmd = script[cmdIdx]!;
    if (cmd.kind === 'action' && cmd.action === 'push_sarcophagus_lid') break;
    sim.runScript([cmd]);
    cmdIdx++;
  }

  const scene = buildBurialObstacleAndMummyScene(
    {
      sarcophagusUnlocked: true,
      sarcophagusLidOpenProgress: 0,
      maskLifted: false,
      burialOilLit: true,
      escapeActive: false,
    },
    repoRoot,
    cfg.seed,
  );

  try {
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

    const cam = new THREE.PerspectiveCamera(vfovDeg, aspect, 0.05, 100);
    cam.rotation.order = 'YXZ';

    let gazeState: { yaw: number; pitch: number; postLiftElapsedS: number } | null = null;
    let liftTick = -1;
    let walkResumeTick = -1;
    let liftPos: Vec3 = [0, 0, 0];
    let yawAtLift = 0;
    let torsoDisplacementDuringWaitM = 0;
    let recoveryTargetYaw = 0;
    let yawResidualAtWalkStartDeg = 0;
    let pitchResidualAtWalkStartDeg = 0;
    let recoveredBeforeWalkStart = false;
    let recoveryCompleteTick: number | null = null;
    let maxYawStepDegPerTick = 0;
    let maxPitchStepDegPerTick = 0;
    let prevPostYaw: number | null = null;
    let prevPostPitch: number | null = null;

    let firstVisibleTick: number | null = null;
    let lastVisibleTick: number | null = null;
    let fullViewDurationTicks = 0;
    let peakUnobstructed = 0;
    let peakWidthFrac = 0;
    let peakHeightFrac = 0;
    let peakAreaFrac = 0;

    const measurePostLiftTick = () => {
      const s = sim.state;
      const w = s.walker;
      const m = s.mechanisms;
      w.eyeY = w.y + cfg.walk.eyeHeightM;

      if (prevPostYaw !== null && prevPostPitch !== null) {
        const dyDeg = Math.abs((wrapRad(w.yaw - prevPostYaw) * 180) / Math.PI);
        const dpDeg = Math.abs(((w.pitch - prevPostPitch) * 180) / Math.PI);
        if (dyDeg > maxYawStepDegPerTick) maxYawStepDegPerTick = dyDeg;
        if (dpDeg > maxPitchStepDegPerTick) maxPitchStepDegPerTick = dpDeg;
      }
      prevPostYaw = w.yaw;
      prevPostPitch = w.pitch;

      scene.unit.setLidSlide(m.sarcophagusLidOpenProgress);
      scene.unit.setMaskTaken(m.maskLifted);
      scene.unit.setFiresLit(m.burialOilLit);
      scene.unit.group.updateMatrixWorld(true);

      cam.position.set(w.x, w.eyeY, w.z);
      cam.rotation.set(w.pitch, w.yaw, 0);
      cam.updateMatrixWorld(true);
      cam.updateProjectionMatrix();

      const visibleMeshes = collectVisibleMeshes(scene.unit.group);
      const eyeV = new THREE.Vector3(w.x, w.eyeY, w.z);
      let unobstructed = 0;
      let minX = 1;
      let maxX = -1;
      let minY = 1;
      let maxY = -1;

      for (const pt of wrapSamples) {
        const pNdc = new THREE.Vector3(pt[0], pt[1], pt[2]).project(cam);
        if (pNdc.z < -1 || pNdc.z > 1 || pNdc.x < -1 || pNdc.x > 1 || pNdc.y < -1 || pNdc.y > 1) continue;
        const dir = new THREE.Vector3(pt[0] - w.x, pt[1] - w.eyeY, pt[2] - w.z).normalize();
        const hits = new THREE.Raycaster(eyeV, dir, 0.05, 25).intersectObjects(visibleMeshes, false);
        if (hits.length > 0 && hits[0]!.object === scene.mummyMesh) {
          unobstructed++;
          if (pNdc.x < minX) minX = pNdc.x;
          if (pNdc.x > maxX) maxX = pNdc.x;
          if (pNdc.y < minY) minY = pNdc.y;
          if (pNdc.y > maxY) maxY = pNdc.y;
        }
      }

      if (unobstructed > 0) {
        if (firstVisibleTick === null) firstVisibleTick = s.tick;
        lastVisibleTick = s.tick;
        if (unobstructed >= Math.floor(wrapSamples.length * 0.9)) fullViewDurationTicks++;
        const wf = Math.max(0, (maxX - minX) * 0.5);
        const hf = Math.max(0, (maxY - minY) * 0.5);
        if (unobstructed > peakUnobstructed || (unobstructed === peakUnobstructed && wf * hf > peakAreaFrac)) {
          peakUnobstructed = unobstructed;
          peakWidthFrac = wf;
          peakHeightFrac = hf;
          peakAreaFrac = wf * hf;
        }
      }
    };

    const remaining: WalkScriptCommand[] = script.slice(cmdIdx);
    const findNextMove = (fromIdx: number): Vec3 | null => {
      for (let j = fromIdx; j < remaining.length; j++) {
        const c = remaining[j]!;
        if (c.kind === 'move_to' && c.to) return c.to as Vec3;
      }
      return null;
    };

    for (let i = 0; i < remaining.length; i++) {
      const cmd = remaining[i]!;
      const nextMove = findNextMove(i + 1);

      if (cmd.kind === 'action') {
        const wasLifted = sim.state.mechanisms.maskLifted;
        sim.runScript([cmd]);
        sim.state.walker.eyeY = sim.state.walker.y + cfg.walk.eyeHeightM;
        gazeState = stepAutopilotBurialGazeWithHold(sim, gazeState, nextMove, dt, postLiftHoldS);
        if (!wasLifted && sim.state.mechanisms.maskLifted) {
          liftTick = sim.state.tick;
          const w = sim.state.walker;
          liftPos = [w.x, w.y, w.z];
          yawAtLift = w.yaw;
          recoveryTargetYaw = nextMove ? Math.atan2(-(nextMove[0] - w.x), -(nextMove[2] - w.z)) : w.yaw;
          measurePostLiftTick();
        }
      } else if (cmd.kind === 'wait') {
        const ticks = Math.round((cmd.seconds ?? 0) * tickHz);
        for (let t = 0; t < ticks; t++) {
          sim.runScript([{ kind: 'wait', seconds: dt }]);
          const w = sim.state.walker;
          w.eyeY = w.y + cfg.walk.eyeHeightM;
          const hadGaze = gazeState !== null;
          gazeState = stepAutopilotBurialGazeWithHold(sim, gazeState, nextMove, dt, postLiftHoldS);
          if (sim.state.mechanisms.maskLifted) {
            const disp = Math.hypot(w.x - liftPos[0], w.y - liftPos[1], w.z - liftPos[2]);
            if (disp > torsoDisplacementDuringWaitM) torsoDisplacementDuringWaitM = disp;
            if (hadGaze && gazeState === null && recoveryCompleteTick === null) {
              recoveryCompleteTick = sim.state.tick;
            }
            measurePostLiftTick();
          }
        }
      } else if (cmd.kind === 'move_to' && cmd.to) {
        const isPostLift = sim.state.mechanisms.maskLifted;
        if (isPostLift) {
          walkResumeTick = sim.state.tick;
          const w = sim.state.walker;
          yawResidualAtWalkStartDeg = Math.abs((wrapRad(recoveryTargetYaw - w.yaw) * 180) / Math.PI);
          pitchResidualAtWalkStartDeg = Math.abs(((w.pitch - -0.1) * 180) / Math.PI);
          recoveredBeforeWalkStart = gazeState === null;
        }
        const maxTicks = isPostLift ? Math.round(1.5 * tickHz) : 600;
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
          w.yaw = Math.atan2(-dx, -dz);
          sim.runScript([{ kind: 'wait', seconds: dt }]);
          const hadGaze = gazeState !== null;
          gazeState = stepAutopilotBurialGazeWithHold(sim, gazeState, cmd.to as Vec3, dt, postLiftHoldS);
          if (isPostLift) {
            if (hadGaze && gazeState === null && recoveryCompleteTick === null) {
              recoveryCompleteTick = sim.state.tick;
            }
            measurePostLiftTick();
          }
        }
        if (isPostLift) break;
      }
    }

    const visibleDurationTicks =
      firstVisibleTick !== null && lastVisibleTick !== null ? lastVisibleTick - firstVisibleTick + 1 : 0;

    return {
      postLiftHoldS,
      liftTick,
      walkResumeTick,
      waitDurationS: walkResumeTick > liftTick ? (walkResumeTick - liftTick) / tickHz : 0,
      torsoDisplacementDuringWaitM,
      firstVisibleTick,
      firstVisibleFilmFrame: firstVisibleTick !== null ? Math.round((firstVisibleTick / tickHz) * filmFps) : null,
      lastVisibleTick,
      lastVisibleFilmFrame: lastVisibleTick !== null ? Math.round((lastVisibleTick / tickHz) * filmFps) : null,
      visibleDurationTicks,
      visibleDurationS: +(visibleDurationTicks / tickHz).toFixed(4),
      visibleFilmFrames30: Math.round((visibleDurationTicks / tickHz) * filmFps),
      fullViewDurationTicks,
      fullViewDurationS: +(fullViewDurationTicks / tickHz).toFixed(4),
      peakUnobstructedCount: peakUnobstructed,
      totalWrapSamples: wrapSamples.length,
      peakWidthPx1280: Math.round(peakWidthFrac * 1280),
      peakHeightPx720: Math.round(peakHeightFrac * 720),
      peakAreaFrac: +peakAreaFrac.toFixed(5),
      yawAtLiftDeg: +((yawAtLift * 180) / Math.PI).toFixed(2),
      recoveryTargetYawDeg: +((recoveryTargetYaw * 180) / Math.PI).toFixed(2),
      yawResidualAtWalkStartDeg: +yawResidualAtWalkStartDeg.toFixed(2),
      pitchResidualAtWalkStartDeg: +pitchResidualAtWalkStartDeg.toFixed(2),
      recoveredBeforeWalkStart,
      recoveryCompleteDeltaS: recoveryCompleteTick !== null ? +((recoveryCompleteTick - liftTick) / tickHz).toFixed(3) : null,
      maxYawStepDegPerTick: +maxYawStepDegPerTick.toFixed(3),
      maxPitchStepDegPerTick: +maxPitchStepDegPerTick.toFixed(3),
    };
  } finally {
    scene.dispose();
  }
}

/** Verifies directly in src/core/engine.ts that applyAutopilotBurialGaze never affects desktop live or XR sessions. */
export function verifyDesktopAndXrIsolation(repoRoot = process.cwd()): DesktopXrIsolationCheck {
  const src = readFileSync(join(repoRoot, 'src/core/engine.ts'), 'utf8');
  const liveStart = src.indexOf('stepBlockoutLive(');
  const autoStart = src.indexOf('stepBlockoutAutopilot(');
  const gazeDef = src.indexOf('private applyAutopilotBurialGaze(');
  const sessionStart = src.indexOf('beginSession():');

  const liveBlock = src.slice(liveStart, autoStart);
  const autoBlock = src.slice(autoStart, gazeDef);
  const xrBlock = src.slice(sessionStart, sessionStart + 8000);

  const liveCallsBurialGaze = liveBlock.includes('applyAutopilotBurialGaze');
  const xrSessionCallsBurialGaze = xrBlock.includes('applyAutopilotBurialGaze');
  const autopilotCallsBurialGaze = autoBlock.includes('applyAutopilotBurialGaze');

  return {
    liveCallsBurialGaze,
    xrSessionCallsBurialGaze,
    autopilotCallsBurialGaze,
    ok: !liveCallsBurialGaze && !xrSessionCallsBurialGaze && autopilotCallsBurialGaze,
  };
}
