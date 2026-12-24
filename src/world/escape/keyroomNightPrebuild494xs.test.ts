import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { EscapeNightAtmosphereController } from './nightSky';
import { buildEscapeUnit } from './index';

const SKY_DOME_NAME = 'escape_night_sky_dome';
const STARFIELD_NAME = 'escape_night_stars';
const FRAMING_GROUP_NAME = 'escape_exterior_night_framing';

describe('Job 494xs: Key Room run-out night-object prebuild & warmup', () => {
  it('ensureHiddenWarmupMeshes pre-builds skyDome, starfield, and framing hidden before nightBlend > 0, and apply() adds 0 new scene children', () => {
    const scene = new THREE.Scene();
    const anchor = new THREE.Group();
    scene.add(anchor);

    const ctrl = new EscapeNightAtmosphereController(1);
    ctrl.prebuild();
    const warmupTargets = ctrl.ensureHiddenWarmupMeshes(scene);
    expect(warmupTargets.length).toBeGreaterThanOrEqual(7);

    const skyDome = scene.getObjectByName(SKY_DOME_NAME);
    const starfield = scene.getObjectByName(STARFIELD_NAME);
    const framing = scene.getObjectByName(FRAMING_GROUP_NAME);

    expect(skyDome).toBeTruthy();
    expect(starfield).toBeTruthy();
    expect(framing).toBeTruthy();

    // Hidden before nightBlend > 0 so daytime frames have zero visual change
    expect(skyDome!.visible).toBe(false);
    expect(starfield!.visible).toBe(false);
    expect(framing!.visible).toBe(false);

    const childrenBeforeApply = scene.children.slice();
    const uniqueMats = new Set<THREE.Material>();
    for (const target of warmupTargets) {
      if (target instanceof THREE.Mesh || target instanceof THREE.Points) {
        const mats = Array.isArray(target.material) ? target.material : [target.material];
        for (const m of mats) uniqueMats.add(m);
      }
    }
    expect(uniqueMats.size).toBeGreaterThanOrEqual(7);

    // First nightBlend > 0 frame at Key Room (z = -66.5) must reuse the exact prebuilt objects
    ctrl.apply(anchor, 0.25, 0.5, 0.3, 1.0, -66.5);

    expect(scene.children.length).toBe(childrenBeforeApply.length);
    expect(scene.getObjectByName(SKY_DOME_NAME)).toBe(skyDome);
    expect(scene.getObjectByName(STARFIELD_NAME)).toBe(starfield);
    expect(scene.getObjectByName(FRAMING_GROUP_NAME)).toBe(framing);
    expect(skyDome!.visible).toBe(true);
    expect(starfield!.visible).toBe(true);
    expect(framing!.visible).toBe(true);

    ctrl.dispose();
  });

  it('buildEscapeUnit pre-builds night objects during deferred load without attaching visible night meshes to the scene before escape', () => {
    const scene = new THREE.Scene();
    const unit = buildEscapeUnit({ seed: 1, tier: 'rough' });
    try {
      scene.add(unit.group);
      expect(scene.getObjectByName(SKY_DOME_NAME)).toBeUndefined();
      expect(scene.getObjectByName(STARFIELD_NAME)).toBeUndefined();
      expect(scene.getObjectByName(FRAMING_GROUP_NAME)).toBeUndefined();
    } finally {
      unit.dispose();
    }
  });
});
