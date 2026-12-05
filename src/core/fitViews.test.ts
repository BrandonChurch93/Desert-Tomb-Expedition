import { describe, expect, it } from 'vitest';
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
    expect(engineSrc).toContain('s09.endPos, s09.endLookAt, s09.vfovDeg');
  });
});
