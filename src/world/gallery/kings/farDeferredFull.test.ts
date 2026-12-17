import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  FAR_KING_CLOSE_SWAP_HOLD_M,
  IN_WORK_KINGS,
  orderFarKingSpecsNearestBayFirst,
  shouldDeferFullSwapForCloseView,
} from './loader';

describe('far kings smaller first pass + deferred full models (Lead Ruling 538kx)', () => {
  it('orders the five far-king sources nearest bay first from the Gallery South Door', () => {
    const farSpecs = IN_WORK_KINGS.filter((s) =>
      (['king6', 'king3', 'king8', 'king4', 'king5'] as const).includes(s.id as never),
    );
    const ordered = orderFarKingSpecsNearestBayFirst(farSpecs);
    expect(ordered.map((s) => s.id)).toEqual(['king6', 'king3', 'king8', 'king4', 'king5']);
    for (let i = 1; i < ordered.length; i++) {
      expect(ordered[i - 1]!.captureCenter[2]).toBeGreaterThanOrEqual(ordered[i]!.captureCenter[2]);
    }
  });

  it('keeps full desktop GLBs out of the first pass and loads them serially at low priority with proximity preemption', () => {
    const src = readFileSync(new URL('./loader.ts', import.meta.url), 'utf8');
    const upgradeIdx = src.indexOf('const upgradeWithFullAssets = (): Promise<void> => {');
    const firstPassEndIdx = src.indexOf('firstPassReady = true;', upgradeIdx);
    expect(upgradeIdx).toBeGreaterThan(0);
    expect(firstPassEndIdx).toBeGreaterThan(upgradeIdx);
    const firstPassBody = src.slice(upgradeIdx, firstPassEndIdx);
    // First pass must NOT fetch full spec.glb models (only maps, fire sheets, rubble, AO)
    expect(firstPassBody).not.toContain('${spec.glb}');
    expect(firstPassBody).toContain('king3_rubble.glb');
    expect(src).toContain('startDeferredFullModels();');
    expect(src).toContain("await fetchAndAttachFullModel(nextId, 'low')");
    expect(src).toContain("void fetchAndAttachFullModel(h.sourceId, 'high')");
    // Quest / light tier skips deferred full GLBs unchanged
    expect(src).toContain('if (activeLightTier || pendingFullIds.size === 0)');
  });

  it('gates lightGeom -> fullGeom swap in close on-frustum view and allows it off-frustum or beyond close range (Judge Check 4)', () => {
    const king6 = IN_WORK_KINGS.find((s) => s.id === 'king6')!;
    const cam = new THREE.PerspectiveCamera(58, 16 / 9, 0.1, 100);
    const frustum = new THREE.Frustum();
    const projScreen = new THREE.Matrix4();
    const updateFrustum = (
      pos: readonly [number, number, number],
      target: readonly [number, number, number],
    ) => {
      cam.position.set(pos[0], pos[1], pos[2]);
      cam.lookAt(target[0], target[1], target[2]);
      cam.updateMatrixWorld(true);
      projScreen.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
      frustum.setFromProjectionMatrix(projScreen);
    };

    // 1) Close walking-pace view looking straight at King 6 (~6 m, on-frustum) -> MUST HOLD swap (0 pop)
    updateFrustum([0.5, -1.85, -75.0], king6.captureCenter);
    expect(shouldDeferFullSwapForCloseView(king6.captureCenter, cam.position, frustum)).toBe(true);

    // 2) Close distance (~6 m) but camera turned away (off-frustum) -> ALLOWS swap seamlessly
    updateFrustum([0.5, -1.85, -75.0], [3.85, -1.05, -72.0]);
    expect(shouldDeferFullSwapForCloseView(king6.captureCenter, cam.position, frustum)).toBe(false);

    // 3) Beyond close walking-pace hold distance (> 14 m, e.g. approaching from Key Room) -> ALLOWS swap
    updateFrustum([0.0, -1.85, king6.captureCenter[2] + FAR_KING_CLOSE_SWAP_HOLD_M + 2.0], king6.captureCenter);
    expect(shouldDeferFullSwapForCloseView(king6.captureCenter, cam.position, frustum)).toBe(false);
  });
});
