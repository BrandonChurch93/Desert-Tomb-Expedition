import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { buildEscapeUnit } from './index';

interface SceneLightCounts {
  dirVisible: number;
  dirShadow: number;
  spotVisible: number;
}

function countSceneNonPointLights(scene: THREE.Scene): SceneLightCounts {
  let dirVisible = 0;
  let dirShadow = 0;
  let spotVisible = 0;

  const visit = (obj: THREE.Object3D): void => {
    if (!obj.visible) return;
    if (obj instanceof THREE.DirectionalLight) {
      dirVisible += 1;
      if (obj.castShadow) dirShadow += 1;
    } else if (obj instanceof THREE.SpotLight) {
      spotVisible += 1;
    }
    for (const child of obj.children) {
      visit(child);
    }
  };

  visit(scene);
  return { dirVisible, dirShadow, spotVisible };
}

describe('Job 494xg: escape holds DirectionalLight, shadow-caster, and SpotLight counts constant', () => {
  it('causes zero DirectionalLight, shadow-caster, or SpotLight count transitions across the full escape walk', () => {
    const scene = new THREE.Scene();

    const sun = new THREE.DirectionalLight(0xffdfb0, 2.5);
    sun.name = 'camp_sunset_sun';
    sun.castShadow = true;
    const hemi = new THREE.HemisphereLight(0x88aadd, 0x554433, 0.9);
    hemi.name = 'camp_open_sky';
    const lamp = new THREE.PointLight(0xffbb66, 2.0, 10, 2.0);
    lamp.name = 'camp_oil_lamp_light';
    scene.add(sun, sun.target, hemi, lamp);

    const escape = buildEscapeUnit({
      seed: 1,
      tier: 'rough',
      initialActive: false,
      initialProgress: 0,
    });
    scene.add(escape.group);

    const baseline = countSceneNonPointLights(scene);
    expect(baseline).toEqual({ dirVisible: 1, dirShadow: 1, spotVisible: 0 });

    const steps: Array<{
      label: string;
      active: boolean;
      progress: number;
      eye: readonly [number, number, number];
    }> = [
      { label: 'pre_escape_burial', active: false, progress: 0.0, eye: [0, -1.85, -110] },
      { label: 'escape_burial_start', active: true, progress: 0.05, eye: [0, -1.85, -110] },
      { label: 'escape_gallery_run', active: true, progress: 0.2, eye: [0, -1.85, -90] },
      { label: 'escape_pillars_run', active: true, progress: 0.45, eye: [0, -1.85, -40] },
      { label: 'escape_ramp_exit', active: true, progress: 0.62, eye: [0, -0.3, -4] },
      { label: 'escape_tomb_front_twilight', active: true, progress: 0.75, eye: [0, 0.45, 10] },
      { label: 'escape_tomb_front_night', active: true, progress: 0.92, eye: [0, 0.45, 14] },
      { label: 'escape_canyon_mouth', active: true, progress: 1.0, eye: [0, 0.45, 23.64] },
      { label: 'post_restore_day', active: false, progress: 0.0, eye: [21, 1.6, 52] },
    ];

    let dirTransitions = 0;
    let dirShadowTransitions = 0;
    let spotTransitions = 0;
    let prev = baseline;

    for (let i = 0; i < steps.length; i++) {
      const s = steps[i];
      escape.setActive(s.active);
      escape.setEyePosition(s.eye);
      escape.setEscapeProgress(s.progress);
      escape.update(i * 0.5);

      const cur = countSceneNonPointLights(scene);
      if (cur.dirVisible !== prev.dirVisible) dirTransitions += 1;
      if (cur.dirShadow !== prev.dirShadow) dirShadowTransitions += 1;
      if (cur.spotVisible !== prev.spotVisible) spotTransitions += 1;

      expect(cur.dirVisible, `${s.label} dirVisible`).toBe(baseline.dirVisible);
      expect(cur.dirShadow, `${s.label} dirShadow`).toBe(baseline.dirShadow);
      expect(cur.spotVisible, `${s.label} spotVisible`).toBe(baseline.spotVisible);
      prev = cur;
    }

    expect(dirTransitions).toBe(0);
    expect(dirShadowTransitions).toBe(0);
    expect(spotTransitions).toBe(0);

    escape.dispose();
  });
});
