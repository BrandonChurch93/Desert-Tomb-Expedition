// Burial R16: actual player-eye check derived directly from the recorded expedition at mask lift,
// separate from the S11 film camera. Verifies unobstructed on-wrap hit, off-wrap negative control,
// explicit failures when aimed at lid/wall/wrong surface, real capture hooks, and no-render path.

import { describe, expect, it } from 'vitest';
import { getFilmShotById } from '../src/capture/filmShots';
import {
  buildBurialObstacleAndMummyScene,
  buildPlayerEyeDryRunPlan,
  deriveFirstUnobstructedPlayerEyeCamera,
  deriveRecordedMaskLiftState,
  evaluatePlayerEyeCheck,
  verifyCaptureHooksExist,
} from '../src/world/burial/playerEyeCheck';

describe('Burial R16: simulation-derived player-eye check (separate from S11)', () => {
  it('derives tick, eye position, direction, inventory, and real light state from the recorded expedition at mask lift', () => {
    const recorded = deriveRecordedMaskLiftState();
    const s11 = getFilmShotById('S11');

    expect(recorded.areaId).toBe('9'); // Escape phase begins inside the burial chamber on lift_mask
    expect(recorded.stateId).toBe('escape_burial_start');
    expect(recorded.tick).toBeGreaterThan(0);
    expect(recorded.mechanisms.maskLifted).toBe(true);
    expect(recorded.mechanisms.sarcophagusLidOpenProgress).toBeGreaterThanOrEqual(0.99);
    expect(recorded.mechanisms.burialOilLit).toBe(true);

    // Real recorded inventory & light state at lift_mask: torch is in holder_sarcophagus, NOT carried in hand!
    expect(recorded.inventory.mask.location).toBe('main_hand');
    expect(recorded.inventory.prybar.location).toBe('rides_at');
    expect(recorded.inventory.torch.location).toBe('rides_at');
    expect(recorded.inventory.torch.lit).toBe(true);
    expect(recorded.lightState.burialOilLit).toBe(true);
    expect(recorded.lightState.carriedTorchActive).toBe(false);

    // Explicitly separate from S11 film camera
    const distToS11 = Math.hypot(
      recorded.eyePos[0] - s11.endPos[0],
      recorded.eyePos[1] - s11.endPos[1],
      recorded.eyePos[2] - s11.endPos[2],
    );
    expect(distToS11).toBeGreaterThan(0.75);
  });

  it('passes positive on-wrap and negative off-wrap checks at the derived player eye and fails if aimed at lid, wall, or wrong surface', () => {
    const recorded = deriveRecordedMaskLiftState();
    const scene = buildBurialObstacleAndMummyScene(recorded.mechanisms);

    try {
      const cam = deriveFirstUnobstructedPlayerEyeCamera(recorded, scene);

      // 1. Positive + negative check at the first unobstructed player-eye direction
      const pass = evaluatePlayerEyeCheck({
        eyePos: cam.eyePos,
        lookAt: cam.lookAt,
        onWrapTarget: cam.onWrapTarget,
        offWrapTarget: cam.offWrapTarget,
        scene,
      });
      expect(pass.ok, pass.failureReasons.join('; ')).toBe(true);
      expect(pass.primaryHit.isMummy).toBe(true);
      expect(pass.primaryHit.headWeight).toBeGreaterThan(0.85);
      expect(pass.onWrapHit.isMummy).toBe(true);
      expect(pass.onWrapHit.headWeight).toBeGreaterThan(0.85);
      expect(pass.offWrapHit.isMummy).toBe(true);
      expect(pass.offWrapHit.headWeight).toBe(0);

      // 2. Must FAIL when pointing along raw walking heading (yaw=0, pitch=0 -> burial back wall)
      const wallTarget: [number, number, number] = [
        cam.eyePos[0] + recorded.rawWalkForward[0] * 5,
        cam.eyePos[1] + recorded.rawWalkForward[1] * 5,
        cam.eyePos[2] + recorded.rawWalkForward[2] * 5,
      ];
      const wallFail = evaluatePlayerEyeCheck({
        eyePos: cam.eyePos,
        lookAt: wallTarget,
        onWrapTarget: cam.onWrapTarget,
        offWrapTarget: cam.offWrapTarget,
        scene,
      });
      expect(wallFail.ok).toBe(false);
      expect(wallFail.primaryHit.isMummy).toBe(false);
      expect(wallFail.failureReasons[0]).toContain('obstructed or off-target');

      // 3. Must FAIL when pointing at the slid-open granite sarcophagus lid
      const lidCenter = scene.unit.sarcophagusLid.position;
      const lidFail = evaluatePlayerEyeCheck({
        eyePos: cam.eyePos,
        lookAt: [lidCenter.x, lidCenter.y, lidCenter.z],
        onWrapTarget: cam.onWrapTarget,
        offWrapTarget: cam.offWrapTarget,
        scene,
      });
      expect(lidFail.ok).toBe(false);
      expect(lidFail.primaryHit.isMummy).toBe(false);

      // 4. Must FAIL when primary camera points at an off-wrap torso surface (different surface, headWeight === 0)
      const wrongSurfaceFail = evaluatePlayerEyeCheck({
        eyePos: cam.eyePos,
        lookAt: cam.offWrapTarget,
        onWrapTarget: cam.onWrapTarget,
        offWrapTarget: cam.offWrapTarget,
        scene,
      });
      expect(wrongSurfaceFail.ok).toBe(false);
      expect(wrongSurfaceFail.primaryHit.isMummy).toBe(true);
      expect(wrongSurfaceFail.primaryHit.headWeight).toBe(0);
      expect(wrongSurfaceFail.failureReasons[0]).toContain('outside the forehead wrapping');
    } finally {
      scene.dispose();
    }
  });

  it('verifies all real window.__DTE__ capture hooks exist in src/capture/interface.ts and src/main.ts', () => {
    const hooks = verifyCaptureHooksExist();
    expect(hooks.ok, `Missing hooks: ${hooks.missing.join(', ')}`).toBe(true);
    expect(hooks.verifiedHooks).toEqual(
      expect.arrayContaining([
        'window.__DTE__.ready',
        'window.__DTE__.setFormat',
        'window.__DTE__.sessionTestStart',
        'window.__DTE__.sessionMechanisms',
        'window.__DTE__.setHandsMounted',
        'window.__DTE__.setCamera',
        'window.__DTE__.draw',
        'window.__DTE__.pixels',
      ]),
    );
  });

  it('runs the full no-render player-eye dry-run path with unique outputs and appearance UNKNOWN', () => {
    const planA = buildPlayerEyeDryRunPlan();
    const planB = buildPlayerEyeDryRunPlan();

    expect(planA.appearance).toBe('UNKNOWN');
    expect(planA.rayCheck.ok).toBe(true);
    expect(planA.captureHooks.ok).toBe(true);
    expect(planA.reserve.requiredMiB).toBeGreaterThanOrEqual(602);
    expect(planA.recorded.lightState.carriedTorchActive).toBe(false);
    expect(planA.recorded.lightState.burialOilLit).toBe(true);
    expect(planA.outputs.runId).not.toBe(planB.outputs.runId);
    expect(planA.outputs.shaderOffPng).toContain('/out/work/burial_r16/');
    expect(planA.outputs.shaderOnPng).toContain('/out/work/burial_r16/');
    // Emit exact simulation-derived summary for evidence verification
    console.log(
      'R16_DRY_RUN_SUMMARY',
      JSON.stringify({
        tick: planA.recorded.tick,
        timeS: +planA.recorded.timeS.toFixed(3),
        stateId: planA.recorded.stateId,
        eyePos: planA.camera.eyePos,
        lookAt: planA.camera.lookAt.map((n) => +n.toFixed(4)),
        direction: planA.camera.direction.map((n) => +n.toFixed(4)),
        inventory: planA.recorded.inventory,
        lightState: planA.recorded.lightState,
        onWrapWeight: +planA.rayCheck.onWrapHit.headWeight.toFixed(4),
        offWrapWeight: +planA.rayCheck.offWrapHit.headWeight.toFixed(4),
        freeMiB: planA.reserve.freeMiB,
      }),
    );
  });
});
