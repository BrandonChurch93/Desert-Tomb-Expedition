import { describe, expect, it, vi } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { Engine } from './engine';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { BRIDGE_FIT_CAMERA } from '../world/bridge/spec';
import { KEYROOM_FIT_CAMERA } from '../world/keyroom/spec';
import { FILM_SHOTS } from '../capture/filmShots';
import { WALK_FIT_CAMERAS, type WalkFitViewName } from './walkFitViews';

function distanceToAreaPath(
  p: readonly [number, number, number],
  areaId: string,
  layout: { eye_height_m: number; areas: Array<{ id: string; path?: Array<{ p: [number, number, number] }> }> },
): { distXZ: number; dy: number } {
  const area = layout.areas.find((a) => a.id === areaId);
  if (!area || !area.path || area.path.length < 2) {
    throw new Error(`Area ${areaId} has no path in world/layout.json`);
  }
  let best = { distXZ: Infinity, dy: Infinity };
  for (let i = 0; i + 1 < area.path.length; i++) {
    const a = area.path[i].p;
    const b = area.path[i + 1].p;
    const dx = b[0] - a[0];
    const dz = b[2] - a[2];
    const len2 = dx * dx + dz * dz;
    const t = len2 > 1e-12 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[2] - a[2]) * dz) / len2)) : 0;
    const x = a[0] + t * dx;
    const y = a[1] + t * (b[1] - a[1]);
    const z = a[2] + t * dz;
    const distXZ = Math.hypot(p[0] - x, p[2] - z);
    const dy = Math.abs(p[1] - (y + layout.eye_height_m));
    if (distXZ < best.distXZ) best = { distXZ, dy };
  }
  return best;
}

describe('Task 64 fit views in engine.still', () => {
  it('imports bridge.fit, keyroom.fit, and scorpion.fit cameras from code without retyping numbers', () => {
    expect(BRIDGE_FIT_CAMERA.p).toEqual([0.0, -1.74, -52.42]);
    expect(BRIDGE_FIT_CAMERA.lookAt).toEqual([0.0, -2.92, -62.5]);
    expect(BRIDGE_FIT_CAMERA.vfovDeg).toBe(47.0);

    expect(KEYROOM_FIT_CAMERA.p).toEqual([0.932, -1.458, -66.05]);
    expect(KEYROOM_FIT_CAMERA.lookAt).toEqual([-1.677, -1.867, -70.296]);
    expect(KEYROOM_FIT_CAMERA.vfovDeg).toBe(70.69);

    const s09 = FILM_SHOTS.find((s) => s.id === 'S09');
    expect(s09).toBeDefined();
    expect(s09!.vfovDeg).toBeGreaterThan(0);

    const engineSrc = readFileSync(resolve(__dirname, 'engine.ts'), 'utf8');
    expect(engineSrc).toContain("if (view === 'bridge.fit')");
    expect(engineSrc).toContain('BRIDGE_FIT_CAMERA.p, BRIDGE_FIT_CAMERA.lookAt, BRIDGE_FIT_CAMERA.vfovDeg');
    expect(engineSrc).toContain("if (view === 'keyroom.fit')");
    expect(engineSrc).toContain('KEYROOM_FIT_CAMERA.p, KEYROOM_FIT_CAMERA.lookAt, KEYROOM_FIT_CAMERA.vfovDeg');
    expect(engineSrc).toContain("if (view === 'scorpion.fit')");
  });

  it('draws scorpion.fit with the exact S09 end camera, independent of how the shot is looked up', () => {
    const shot = FILM_SHOTS.find(s => s.id === 'S09')!;
    const makeCamera = () => new PerspectiveCamera(65, 16 / 9, 0.05, 400);
    const expected = makeCamera();
    expected.fov = shot.vfovDeg;
    expected.position.set(...shot.endPos);
    expected.lookAt(...shot.endLookAt);
    expected.updateProjectionMatrix();
    expected.updateMatrixWorld(true);
    const actual = makeCamera();
    const phase = vi.fn();
    // Keep the real still dispatch, setCamera and placeBlockoutCamera. Only
    // scene setup, the torch and the GPU draw are replaced at the boundary.
    const draw = vi.fn(() => {
      for (const key of ['projectionMatrix','matrixWorldInverse'] as const) {
        actual[key].elements.forEach((v,i) => expect(v).toBeCloseTo(expected[key].elements[i], 12));
      }
      const origin = new Vector3(0, -2.25, -98.8);
      expect(origin.clone().project(actual).distanceTo(origin.clone().project(expected))).toBeLessThan(1e-12);
      return {};
    });
    const engine = Object.create(Engine.prototype) as Engine;
    Object.assign(engine, { sceneKind:'blockout', camera:actual, reset:vi.fn(),
      setPhase3View:phase, syncCarriedTorchAndHands:vi.fn(), drawBlockoutFrame:draw });
    expect(engine.still('scorpion.fit').view).toBe('scorpion.fit');
    expect(phase).toHaveBeenCalledWith('scorpion.test');
    expect(draw).toHaveBeenCalledExactlyOnceWith(true);
  });
});

describe('Task 87 walk-path fit views in engine.still', () => {
  it('fixes p, lookAt, and vfovDeg on the walker path at eye height for every remaining walk-place key', () => {
    const ruled: ReadonlyArray<
      readonly [WalkFitViewName, readonly [number, number, number], readonly [number, number, number], number]
    > = [
      ['camp.fit', [25.556, 0.45, 55.011], [18.864, -1.329, 47.99], 50.56],
      ['front.fit', [0.0, 0.45, 16.882], [-0.136, 0.585, 6.885], 32.71],
      ['ramp.fit', [0.332, 1.444, -1.645], [0.681, -0.39, -11.395], 45.83],
      ['pillars.fit', [0.0, -1.85, -28.0], [0.016, -1.109, -37.017], 56.65],
      ['treasury.fit', [5.85, -1.85, -39.798], [9.8, -2.55, -40.5], 54.0],
      ['gallery.s08.fit', [0.0, -1.85, -71.0], [0.0, -1.542, -80.307], 61.12],
      ['gallery.look.fit', [0.0, -1.85, -71.277], [0.0, -0.918, -81.217], 61.84],
      ['burial.fit', [0.0, -1.85, -104.5], [0.0, -2.2, -112.5], 51.95],
      ['mask.fit', [-1.312, -1.35, -111.125], [0.0, -2.475, -111.188], 32.0],
      ['escape.s12.fit', [0.0, -1.85, -104.5], [0.0, -1.542, -95.393], 62.22],
      ['escape.s13a.fit', [0.043, 0.45, 16.882], [-0.108, 0.571, 6.986], 32.45],
      ['escape.s13b.fit', [1.147, 0.45, 23.638], [7.055, 0.545, 31.706], 23.21],
    ];

    const layout = JSON.parse(readFileSync(resolve(__dirname, '../../world/layout.json'), 'utf8'));
    for (const [view, p, lookAt, vfovDeg] of ruled) {
      const spec = WALK_FIT_CAMERAS[view];
      expect(spec.p).toEqual(p);
      expect(spec.lookAt).toEqual(lookAt);
      expect(spec.vfovDeg).toBe(vfovDeg);
      const { distXZ, dy } = distanceToAreaPath(spec.p, spec.areaId, layout);
      expect(distXZ).toBeLessThanOrEqual(0.002);
      expect(dy).toBeLessThanOrEqual(0.002);
    }

    const engineSrc = readFileSync(resolve(__dirname, 'engine.ts'), 'utf8');
    expect(engineSrc).toContain('if (isWalkFitView(view))');
    expect(engineSrc).toContain('this.setCamera([...spec.p], [...spec.lookAt], spec.vfovDeg)');
  });
});
