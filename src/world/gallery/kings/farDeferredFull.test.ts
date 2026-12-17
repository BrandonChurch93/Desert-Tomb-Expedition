import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  FAR_KING_FRUSTUM_EDGE_MARGIN_NDC,
  IN_WORK_KINGS,
  isFarKingInPlayerViews,
  orderFarKingSpecsNearestBayFirst,
} from './loader';

describe('far kings smaller first pass + deferred full models (Lead Rulings 538kx & 538ln)', () => {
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

  it('takes the swap decision once per frame from the player view only, never inside onBeforeRender (Ruling 538ln)', () => {
    const loaderSrc = readFileSync(new URL('./loader.ts', import.meta.url), 'utf8');
    const lightOnlyIdx = loaderSrc.indexOf('export async function loadFarKingsLightOnly(');
    expect(lightOnlyIdx).toBeGreaterThan(0);
    const lightOnlyBody = loaderSrc.slice(lightOnlyIdx);
    expect(lightOnlyBody).not.toContain('onCameraObserved');
    const hookIdx = lightOnlyBody.indexOf('obj.onBeforeRender = function');
    expect(hookIdx).toBeGreaterThan(0);
    const hookEnd = lightOnlyBody.indexOf('};', hookIdx);
    const hookBody = lightOnlyBody.slice(hookIdx, hookEnd);
    expect(hookBody).not.toContain('flushPendingFullGeometry');
    expect(hookBody).not.toContain('updatePlayerView');

    const engineSrc = readFileSync(new URL('../../../core/engine.ts', import.meta.url), 'utf8');
    expect(engineSrc).toContain('this.blockout?.galleryUnit?.updateFarKingsPlayerView([cam])');
    expect(engineSrc).toContain('this.blockout?.galleryUnit?.updateFarKingsPlayerView(xrViews)');
  });

  it('holds swap in desktop view at close or far range and in the screen-edge margin, and allows when off-screen', () => {
    const king6 = IN_WORK_KINGS.find((s) => s.id === 'king6')!;
    const king8 = IN_WORK_KINGS.find((s) => s.id === 'king8')!;
    const makeCam = (
      pos: readonly [number, number, number],
      target: readonly [number, number, number],
    ) => {
      const c = new THREE.PerspectiveCamera(58, 16 / 9, 0.1, 100);
      c.position.set(pos[0], pos[1], pos[2]);
      c.lookAt(target[0], target[1], target[2]);
      c.updateMatrixWorld(true);
      return c;
    };

    // 1) Close on-screen view looking at King 6 -> MUST HOLD
    expect(isFarKingInPlayerViews(king6.captureCenter, [makeCam([0.5, -1.85, -75.0], king6.captureCenter)])).toBe(true);

    // 2) Far on-screen view looking down the Gallery at King 8 (~29 m away) -> MUST HOLD (no full-frame pop)
    expect(isFarKingInPlayerViews(king8.captureCenter, [makeCam([0.5, -1.85, -75.0], king8.captureCenter)])).toBe(true);

    // 3) Just outside the exact frustum edge (within the 8% NDC screen-edge margin) -> MUST HOLD
    const edgeCam = makeCam([0, 0, 0], [0, 0, -10]);
    const halfH = 10 * Math.tan(THREE.MathUtils.degToRad(58 / 2));
    const halfW = halfH * (16 / 9);
    // Point at x = 1.04 * halfW (outside 1.0 frustum edge, inside 1.08 padded edge), radius = 0.05 m
    expect(isFarKingInPlayerViews([halfW * 1.04, 0, -10], [edgeCam], 0.05, FAR_KING_FRUSTUM_EDGE_MARGIN_NDC)).toBe(true);
    // Point well outside the padded edge (x = 1.20 * halfW), radius = 0.05 m -> ALLOWS swap
    expect(isFarKingInPlayerViews([halfW * 1.2, 0, -10], [edgeCam], 0.05, FAR_KING_FRUSTUM_EDGE_MARGIN_NDC)).toBe(false);

    // 4) Turned away behind player -> ALLOWS swap
    expect(isFarKingInPlayerViews(king6.captureCenter, [makeCam([0.5, -1.85, -75.0], [0.5, -1.85, -60.0])])).toBe(false);
  });

  it('in stereo headset views holds if a king is inside EITHER left or right eye and does not mutate eye matrixWorld', () => {
    const leftEye = new THREE.PerspectiveCamera(90, 1, 0.1, 100);
    leftEye.position.set(-0.032, 0, 0);
    leftEye.lookAt(-10, 0, -5); // angled left
    leftEye.updateMatrixWorld(true);
    leftEye.matrixWorldAutoUpdate = false;

    const rightEye = new THREE.PerspectiveCamera(90, 1, 0.1, 100);
    rightEye.position.set(0.032, 0, 0);
    rightEye.lookAt(10, 0, -5); // angled right
    rightEye.updateMatrixWorld(true);
    rightEye.matrixWorldAutoUpdate = false;

    const leftBefore = [...leftEye.matrixWorld.elements];
    const rightBefore = [...rightEye.matrixWorld.elements];

    // Inside left eye only -> HELD
    expect(isFarKingInPlayerViews([-10, 0, -5], [leftEye, rightEye], 0.5)).toBe(true);
    // Inside right eye only -> HELD
    expect(isFarKingInPlayerViews([10, 0, -5], [leftEye, rightEye], 0.5)).toBe(true);
    // Behind both eyes -> ALLOWED
    expect(isFarKingInPlayerViews([0, 0, 10], [leftEye, rightEye], 0.5)).toBe(false);
    // Neither eye's matrixWorld was mutated
    expect([...leftEye.matrixWorld.elements]).toEqual(leftBefore);
    expect([...rightEye.matrixWorld.elements]).toEqual(rightBefore);
  });
});
