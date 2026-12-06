// Burial R17: focused geometry check sampling the existing recorded film/autopilot gaze
// (src/core/engine.ts applyAutopilotBurialGaze) tick-by-tick through lid slide, mask lift,
// and escape recovery against the real sarcophagus lid, resting mask, and mummy.glb wrapping.
// Preserves R16 untouched; zero renders, zero changes to player controls, route, or settings.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import { WalkSimulation, buildFullRouteScript, type WalkScriptCommand } from '../../walk/simulation';
import { evaluateMummyHeadWeight } from './mummyLinenRelief';
import { buildBurialObstacleAndMummyScene, type Vec3 } from './playerEyeCheck';

export interface FilmGazeTickSample {
  readonly tick: number;
  readonly timeS: number;
  readonly filmFrame: number;
  readonly stateId: string;
  readonly maskLifted: boolean;
  readonly lidProgress: number;
  readonly eyePos: Vec3;
  readonly yaw: number;
  readonly pitch: number;
  readonly inFrustumCount: number;
  readonly unobstructedCount: number;
  readonly totalSamples: number;
  readonly screenWidthFrac: number;
  readonly screenHeightFrac: number;
  readonly screenAreaFrac: number;
  readonly centerNdcX: number | null;
  readonly centerNdcY: number | null;
  readonly obscurers: readonly string[];
}

export interface FilmGazeRevealReport {
  readonly seed: number;
  readonly tickHz: number;
  readonly filmFps: number;
  readonly captureHfovDeg: number;
  readonly captureVfovDeg: number;
  readonly liftTick: number;
  readonly liftTimeS: number;
  readonly liftFilmFrame: number;
  readonly torchStateAtLift: {
    readonly burialOilLit: boolean;
    readonly torchLit: boolean;
    readonly torchLocation: string;
    readonly carriedTorchActive: boolean;
  };
  readonly visiblePostLift: boolean;
  readonly firstVisibleTick: number | null;
  readonly firstVisibleFilmFrame: number | null;
  readonly lastVisibleTick: number | null;
  readonly lastVisibleFilmFrame: number | null;
  readonly visibleDurationTicks: number;
  readonly visibleDurationS: number;
  readonly peakUnobstructedCount: number;
  readonly totalWrapSamples: number;
  readonly peakScreenExtent: {
    readonly tick: number | null;
    readonly widthFrac: number;
    readonly heightFrac: number;
    readonly areaFrac: number;
    readonly widthPx1280: number;
    readonly heightPx720: number;
    readonly centerNdcX: number | null;
    readonly centerNdcY: number | null;
  };
  readonly preLiftObscurers: readonly string[];
  readonly postLiftExitReason: string;
  readonly postLiftObscurers: readonly string[];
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

/** Exact replica of Engine.applyAutopilotBurialGaze (src/core/engine.ts:592-650). */
function stepAutopilotBurialGaze(
  sim: WalkSimulation,
  gazeState: { yaw: number; pitch: number } | null,
  nextMoveTo: Vec3 | null,
  dt: number,
): { yaw: number; pitch: number } | null {
  const s = sim.state;
  const w = s.walker;
  const m = s.mechanisms;

  if (s.areaId === '8' && m.sarcophagusLidOpenProgress > 0 && !m.maskLifted) {
    const cur = gazeState ?? { yaw: w.yaw, pitch: w.pitch };
    const tRaw = Math.max(0, Math.min(1, (m.sarcophagusLidOpenProgress - 0.15) / 0.65));
    const u = tRaw * tRaw * (3 - 2 * tRaw);
    const aimX = 0.0;
    const aimY = -2.42 + (-2.44 - -2.42) * u;
    const aimZ = -110.55 + (-111.02 - -110.55) * u;
    const dx = aimX - w.x;
    const dy = aimY - w.eyeY;
    const dz = aimZ - w.z;
    const targetYaw = Math.atan2(-dx, -dz);
    const targetPitch = Math.atan2(dy, Math.hypot(dx, dz));
    cur.yaw = easeAngle(cur.yaw, targetYaw, 3.2, 55, dt);
    cur.pitch = easeAngle(cur.pitch, targetPitch, 3.2, 55, dt);
    w.yaw = cur.yaw;
    w.pitch = cur.pitch;
    return cur;
  }

  if (gazeState) {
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

/**
 * Samples the existing recorded film/autopilot gaze tick-by-tick through burial lid slide,
 * mask lift, and escape recovery against the real sarcophagus lid, resting mask, and mummy.glb.
 */
export function sampleRecordedFilmGazeReveal(repoRoot = process.cwd()): FilmGazeRevealReport {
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
  const captureHfovDeg = cfg.formats.captureFovDegrees;
  const captureVfovDeg = (2 * Math.atan(Math.tan(((captureHfovDeg * Math.PI) / 180) / 2) / aspect) * 180) / Math.PI;

  const sim = new WalkSimulation(cfg.seed);
  const script = buildFullRouteScript({ includeTreasury: true, escapeRun: true });

  // Fast-forward cleanly to push_sarcophagus_lid
  let cmdIdx = 0;
  while (cmdIdx < script.length) {
    const cmd = script[cmdIdx]!;
    if (cmd.kind === 'action' && cmd.action === 'push_sarcophagus_lid') break;
    sim.runScript([cmd]);
    cmdIdx++;
  }

  // Build real burial scene + mummy.glb (initially lid closed, mask resting, oil lit)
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
    // Select evenly strided wrapped-forehead vertices (headWeight > 0.5) on mummy.glb
    const posAttr = scene.mummyMesh.geometry.getAttribute('position') as THREE.BufferAttribute;
    const nrmAttr = scene.mummyMesh.geometry.getAttribute('normal') as THREE.BufferAttribute;
    const [ox, oy, oz] = scene.origin;
    const allForeheadPts: Vec3[] = [];
    for (let i = 0; i < posAttr.count; i++) {
      const lx = posAttr.getX(i);
      const ly = posAttr.getY(i);
      const lz = posAttr.getZ(i);
      const nx = nrmAttr.getX(i);
      const ny = nrmAttr.getY(i);
      const nz = nrmAttr.getZ(i);
      if (evaluateMummyHeadWeight([lx, ly, lz], [nx, ny, nz], 0.0) > 0.5) {
        allForeheadPts.push([ox + lx, oy + ly, oz + lz]);
      }
    }
    const stride = Math.max(1, Math.floor(allForeheadPts.length / 48));
    const wrapSamples: Vec3[] = [];
    for (let i = 0; i < allForeheadPts.length; i += stride) wrapSamples.push(allForeheadPts[i]!);

    const cam = new THREE.PerspectiveCamera(captureVfovDeg, aspect, 0.05, 100);
    cam.rotation.order = 'YXZ';

    let gazeState: { yaw: number; pitch: number } | null = null;
    const samples: FilmGazeTickSample[] = [];
    let liftTick = -1;
    let liftTimeS = 0;
    let torchStateAtLift = {
      burialOilLit: false,
      torchLit: false,
      torchLocation: 'unknown',
      carriedTorchActive: false,
    };

    const sampleCurrentTick = () => {
      const s = sim.state;
      const w = s.walker;
      const m = s.mechanisms;
      w.eyeY = w.y + cfg.walk.eyeHeightM;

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
      let inFrustum = 0;
      let unobstructed = 0;
      let minNdcX = 1;
      let maxNdcX = -1;
      let minNdcY = 1;
      let maxNdcY = -1;
      const obscSet = new Set<string>();

      for (const pt of wrapSamples) {
        const pNdc = new THREE.Vector3(pt[0], pt[1], pt[2]).project(cam);
        if (pNdc.z < -1 || pNdc.z > 1 || pNdc.x < -1 || pNdc.x > 1 || pNdc.y < -1 || pNdc.y > 1) continue;
        inFrustum++;
        const dir = new THREE.Vector3(pt[0] - w.x, pt[1] - w.eyeY, pt[2] - w.z).normalize();
        const rc = new THREE.Raycaster(eyeV, dir, 0.05, 25);
        const hits = rc.intersectObjects(visibleMeshes, false);
        if (hits.length > 0 && hits[0]!.object === scene.mummyMesh) {
          unobstructed++;
          if (pNdc.x < minNdcX) minNdcX = pNdc.x;
          if (pNdc.x > maxNdcX) maxNdcX = pNdc.x;
          if (pNdc.y < minNdcY) minNdcY = pNdc.y;
          if (pNdc.y > maxNdcY) maxNdcY = pNdc.y;
        } else if (hits.length > 0) {
          const hitObj = hits[0]!.object;
          obscSet.add(hitObj.name || hitObj.parent?.name || 'unnamed_mesh');
        }
      }

      const widthFrac = unobstructed > 0 ? Math.max(0, (maxNdcX - minNdcX) * 0.5) : 0;
      const heightFrac = unobstructed > 0 ? Math.max(0, (maxNdcY - minNdcY) * 0.5) : 0;
      samples.push({
        tick: s.tick,
        timeS: s.tick / tickHz,
        filmFrame: Math.round((s.tick / tickHz) * filmFps),
        stateId: s.stateId,
        maskLifted: m.maskLifted,
        lidProgress: m.sarcophagusLidOpenProgress,
        eyePos: [w.x, w.eyeY, w.z],
        yaw: w.yaw,
        pitch: w.pitch,
        inFrustumCount: inFrustum,
        unobstructedCount: unobstructed,
        totalSamples: wrapSamples.length,
        screenWidthFrac: widthFrac,
        screenHeightFrac: heightFrac,
        screenAreaFrac: widthFrac * heightFrac,
        centerNdcX: unobstructed > 0 ? (minNdcX + maxNdcX) * 0.5 : null,
        centerNdcY: unobstructed > 0 ? (minNdcY + maxNdcY) * 0.5 : null,
        obscurers: [...obscSet],
      });
    };

    // Execute burial commands through lift_mask + wait 1s + 1.5s of escape_burial_run tick-by-tick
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
        gazeState = stepAutopilotBurialGaze(sim, gazeState, nextMove, dt);
        if (!wasLifted && sim.state.mechanisms.maskLifted) {
          liftTick = sim.state.tick;
          liftTimeS = sim.state.tick / tickHz;
          const inv = sim.state.tools.inventory;
          torchStateAtLift = {
            burialOilLit: sim.state.mechanisms.burialOilLit,
            torchLit: Boolean(inv.torch.lit),
            torchLocation: inv.torch.location,
            carriedTorchActive: inv.torch.location === 'main_hand' || inv.torch.location === 'other_hand',
          };
        }
        sampleCurrentTick();
      } else if (cmd.kind === 'wait') {
        const ticks = Math.round((cmd.seconds ?? 0) * tickHz);
        for (let t = 0; t < ticks; t++) {
          sim.runScript([{ kind: 'wait', seconds: dt }]);
          sim.state.walker.eyeY = sim.state.walker.y + cfg.walk.eyeHeightM;
          gazeState = stepAutopilotBurialGaze(sim, gazeState, nextMove, dt);
          // Sample every 3 ticks pre-lift, every single tick post-lift
          if (sim.state.mechanisms.maskLifted || t % 3 === 0 || t === ticks - 1) {
            sampleCurrentTick();
          }
        }
      } else if (cmd.kind === 'move_to' && cmd.to) {
        const isPostLift = sim.state.mechanisms.maskLifted;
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
          gazeState = stepAutopilotBurialGaze(sim, gazeState, cmd.to as Vec3, dt);
          if (isPostLift || t % 3 === 0) sampleCurrentTick();
        }
        if (isPostLift) break; // Done: sampled 1.5s into escape_burial_run
      }
    }

    const preLift = samples.filter((s) => !s.maskLifted);
    const postLift = samples.filter((s) => s.maskLifted);
    const postVisible = postLift.filter((s) => s.unobstructedCount > 0);

    const preObsc = new Set<string>();
    for (const s of preLift) for (const o of s.obscurers) preObsc.add(o);
    const postObsc = new Set<string>();
    for (const s of postLift) for (const o of s.obscurers) postObsc.add(o);

    let peak: FilmGazeTickSample | null = null;
    for (const s of postVisible) {
      if (!peak || s.unobstructedCount > peak.unobstructedCount || (s.unobstructedCount === peak.unobstructedCount && s.screenAreaFrac > peak.screenAreaFrac)) {
        peak = s;
      }
    }

    const firstVis = postVisible[0] ?? null;
    const lastVis = postVisible[postVisible.length - 1] ?? null;
    const visibleDurationTicks = firstVis && lastVis ? lastVis.tick - firstVis.tick + 1 : 0;

    let postLiftExitReason = 'never_visible';
    if (firstVis && lastVis) {
      const afterLast = postLift.find((s) => s.tick > lastVis.tick);
      if (!afterLast) postLiftExitReason = 'still_visible_at_window_end';
      else if (afterLast.inFrustumCount === 0) postLiftExitReason = 'gaze_recovery_turned_out_of_frustum';
      else postLiftExitReason = `occluded_by_${afterLast.obscurers.join(',') || 'geometry'}`;
    }

    return {
      seed: cfg.seed,
      tickHz,
      filmFps,
      captureHfovDeg,
      captureVfovDeg,
      liftTick,
      liftTimeS,
      liftFilmFrame: Math.round(liftTimeS * filmFps),
      torchStateAtLift,
      visiblePostLift: postVisible.length > 0,
      firstVisibleTick: firstVis?.tick ?? null,
      firstVisibleFilmFrame: firstVis?.filmFrame ?? null,
      lastVisibleTick: lastVis?.tick ?? null,
      lastVisibleFilmFrame: lastVis?.filmFrame ?? null,
      visibleDurationTicks,
      visibleDurationS: visibleDurationTicks / tickHz,
      peakUnobstructedCount: peak?.unobstructedCount ?? 0,
      totalWrapSamples: wrapSamples.length,
      peakScreenExtent: {
        tick: peak?.tick ?? null,
        widthFrac: peak?.screenWidthFrac ?? 0,
        heightFrac: peak?.screenHeightFrac ?? 0,
        areaFrac: peak?.screenAreaFrac ?? 0,
        widthPx1280: Math.round((peak?.screenWidthFrac ?? 0) * 1280),
        heightPx720: Math.round((peak?.screenHeightFrac ?? 0) * 720),
        centerNdcX: peak?.centerNdcX ?? null,
        centerNdcY: peak?.centerNdcY ?? null,
      },
      preLiftObscurers: [...preObsc],
      postLiftExitReason,
      postLiftObscurers: [...postObsc],
    };
  } finally {
    scene.dispose();
  }
}
