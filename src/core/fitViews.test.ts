import { describe, expect, it, vi } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { Engine } from './engine';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { BRIDGE_FIT_CAMERA } from '../world/bridge/spec';
import { KEYROOM_FIT_CAMERA } from '../world/keyroom/spec';
import { FILM_SHOTS } from '../capture/filmShots';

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
