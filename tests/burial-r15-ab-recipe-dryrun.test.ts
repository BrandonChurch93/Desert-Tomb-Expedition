// Burial R15 no-render dry-run validation for the matched A/B capture recipe.
// Proves the recipe resolves the real S11 pickup camera, post-mask mechanism state,
// shader on/off URL toggle, projected crop rects, writable-reserve guard, and unique output names
// without launching a browser or writing any image files.

import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { getFilmShotById } from '../src/capture/filmShots';
import { isMummyLinenReliefEnabled } from '../src/world/burial/mummyLinenRelief';
import {
  MIN_RESERVE_MIB,
  REPO_ROOT,
  buildCapturePlan,
  buildUniqueOutputPaths,
  checkWritableReserve,
} from '../tools/burial-r15-ab-capture.mjs';

describe('Burial R15: no-render A/B capture recipe dry-run', () => {
  it('resolves the real S11 deterministic pickup camera and post-mask state from source', () => {
    const plan = buildCapturePlan(REPO_ROOT);
    const s11 = getFilmShotById('S11');

    expect(plan.camera.shotId).toBe('S11');
    expect(plan.camera.pos).toEqual([...s11.endPos]);
    expect(plan.camera.lookAt).toEqual([...s11.endLookAt]);
    expect(plan.camera.vfovDeg).toBe(s11.vfovDeg);

    expect(plan.mechanisms.patch).toEqual({
      sarcophagusLidOpenProgress: 1.0,
      maskLifted: true,
      burialOilLit: true,
    });
    expect(plan.appearance).toBe('UNKNOWN');
  });

  it('produces matched A/B queries differing only in mummyLinenRelief and toggles the shader cleanly', () => {
    const plan = buildCapturePlan(REPO_ROOT);

    expect(plan.variants.off.query).toContain('mummyLinenRelief=0');
    expect(plan.variants.on.query).toContain('mummyLinenRelief=1');
    expect(plan.variants.off.query.replace('mummyLinenRelief=0', '')).toBe(
      plan.variants.on.query.replace('mummyLinenRelief=1', ''),
    );

    expect(isMummyLinenReliefEnabled(plan.variants.off.query)).toBe(false);
    expect(isMummyLinenReliefEnabled(plan.variants.on.query)).toBe(true);
    expect(isMummyLinenReliefEnabled('')).toBe(true);
  });

  it('generates unique non-colliding output names under git-ignored out/work/burial_r15/', () => {
    const a = buildUniqueOutputPaths(REPO_ROOT);
    const b = buildUniqueOutputPaths(REPO_ROOT);

    expect(a.runId).not.toBe(b.runId);
    expect(a.shaderOffPng).not.toBe(b.shaderOffPng);
    expect(a.shaderOnPng).not.toBe(b.shaderOnPng);
    expect(a.metricsJson).not.toBe(b.metricsJson);
    expect(a.shaderOffPng).toContain('/out/work/burial_r15/');
    expect(a.shaderOnPng).toContain('/out/work/burial_r15/');
  });

  it('executes CLI --dry-run cleanly with zero renders and enforces the 600 MiB reserve check', () => {
    const script = resolve(REPO_ROOT, 'tools/burial-r15-ab-capture.mjs');
    const stdout = execFileSync(process.execPath, [script, '--dry-run'], { encoding: 'utf8' });
    const parsed = JSON.parse(stdout);

    expect(parsed.dryRun).toBe(true);
    expect(parsed.appearance).toBe('UNKNOWN');
    expect(parsed.camera.shotId).toBe('S11');
    expect(parsed.mechanisms.patch.maskLifted).toBe(true);
    expect(parsed.crops.pairCrop.width).toBeGreaterThan(16);
    expect(parsed.crops.pairCrop.height).toBeGreaterThan(16);
    expect(parsed.reserve.requiredMiB).toBeGreaterThanOrEqual(MIN_RESERVE_MIB);

    const liveReserve = checkWritableReserve(REPO_ROOT);
    expect(parsed.reserve.freeMiB).toBe(liveReserve.freeMiB);
  });
});
