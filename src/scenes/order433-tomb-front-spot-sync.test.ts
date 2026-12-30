import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BlockoutSceneCore } from './blockoutCore';
import * as rampMod from '../world/ramp/index';

function countVisibleSpotLights(root: THREE.Object3D): number {
  let spot = 0;
  root.traverseVisible((obj) => {
    if ((obj as THREE.SpotLight).isSpotLight) spot += 1;
  });
  return spot;
}

describe('Order 433 — Tomb Front NUM_SPOT_LIGHTS handoff with baked/dark Area 3 rampUnit', () => {
  it('keeps NUM_SPOT_LIGHTS strictly 1 when rampUnit is shown with daylightLight hidden (baked or daylightStrength=0) and across daylight toggles', async () => {
    const scene = new BlockoutSceneCore(1, 'rough', true);
    try {
      // 1. Frame 0 (Camp): placeholder provides 1 SpotLight
      expect(countVisibleSpotLights(scene.root)).toBe(1);

      // 2. Mount deferred rampUnit (hidden until prepareAndShowGroupTree)
      (scene as any).loadedModules.ramp = rampMod;
      (scene as any).prepareDeferredObject = async () => {};
      (scene as any).buildRampArea();
      const ramp = scene.rampUnit!;
      expect(ramp).toBeDefined();
      expect(ramp.group.visible).toBe(false);
      expect(countVisibleSpotLights(scene.root)).toBe(1);

      // 3. Simulate Tomb Front approach after bakedReady/syncBaked() hides ramp.daylightLight:
      //    showing ramp.group MUST keep NUM_SPOT_LIGHTS === 1 (never drop to 0)
      ramp.setDaylightStrength(0);
      expect(ramp.daylightLight.visible).toBe(false);
      await (scene as any).prepareAndShowGroupTree(ramp.group);
      expect(ramp.group.visible).toBe(true);
      expect(countVisibleSpotLights(scene.root)).toBe(1);

      // 4. Unbaked daylight turns on -> placeholder yields so NUM_SPOT_LIGHTS never jumps to 2
      ramp.setDaylightStrength(1.0);
      scene.step(10);
      expect(ramp.daylightLight.visible).toBe(true);
      expect(countVisibleSpotLights(scene.root)).toBe(1);

      // 5. Daylight turns back off (e.g. baked syncBaked or Escape dark) -> placeholder resumes
      ramp.setDaylightStrength(0);
      scene.step(20);
      expect(ramp.daylightLight.visible).toBe(false);
      expect(countVisibleSpotLights(scene.root)).toBe(1);

      // 6. Releasing Area 3 during deep walk keeps NUM_SPOT_LIGHTS === 1
      scene.releaseUnusedAreasForZ(-90, false);
      expect(scene.rampUnit).toBeUndefined();
      expect(countVisibleSpotLights(scene.root)).toBe(1);
    } finally {
      scene.dispose();
    }
  });
});
