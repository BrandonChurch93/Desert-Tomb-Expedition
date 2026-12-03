// Procedural torch flame for Bay Left 1 (Torch Left 2 at [-3.4, -1.0, -77.35]).
// Drawn in code as a deterministic function of (tick, seed), never a looping film
// (kit/03-METHOD.md, Fire gold and dust).

import * as THREE from 'three';

export interface ProceduralFlameState {
  readonly flicker: number;
  readonly swayX: number;
  readonly swayZ: number;
  readonly stretchY: number;
  readonly heatHue: number;
}

/** Pure deterministic flame state from (tick, seed) using irrational frequency ratios (non-looping). */
export function evaluateFlameState(tick: number, seed: number): ProceduralFlameState {
  const s = (seed % 1000) * 0.7319 + 1.17;
  const t = tick * 0.045;
  // Irrational frequency ratios ensure the motion never repeats on a short loop
  const w1 = Math.sin(t * 2.131 + s * 1.3);
  const w2 = Math.sin(t * 5.717 + s * 2.9);
  const w3 = Math.cos(t * 9.419 + s * 4.7);
  const w4 = Math.sin(t * 14.293 + s * 6.1);

  const flicker = 0.88 + 0.09 * w1 + 0.06 * w2 + 0.035 * w3 + 0.02 * w4;
  const swayX = 0.018 * Math.sin(t * 3.173 + s * 1.9) + 0.009 * w3;
  const swayZ = 0.016 * Math.cos(t * 2.617 + s * 3.3) + 0.008 * w4;
  const stretchY = 0.94 + 0.14 * (0.5 + 0.5 * w2) + 0.06 * w3;
  const heatHue = 0.5 + 0.5 * w1;

  return { flicker, swayX, swayZ, stretchY, heatHue };
}

export interface Bay1FlameRig {
  readonly group: THREE.Group;
  readonly light: THREE.PointLight;
  readonly update: (lit: boolean, tick: number) => number;
  readonly dispose: () => void;
}

/** Creates the layered procedural flame + warm specular accent light for Torch Left 2. */
export function createBay1TorchFlame(
  firePosition: readonly [number, number, number],
  seed: number,
): Bay1FlameRig {
  const group = new THREE.Group();
  group.name = 'bay1_torch_left2_flame';
  group.position.set(firePosition[0], firePosition[1] - 0.02, firePosition[2]);

  // Outer warm-orange flame tongue
  const outerGeo = new THREE.ConeGeometry(0.095, 0.42, 12, 6, false);
  outerGeo.translate(0, 0.21, 0);
  const outerMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0xff6b14),
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const outerMesh = new THREE.Mesh(outerGeo, outerMat);
  outerMesh.name = 'bay1_flame_outer';
  outerMesh.userData = { standin: false, partId: 'ramp.wall-torches-in-holders' };

  // Bright yellow-white inner core
  const innerGeo = new THREE.ConeGeometry(0.052, 0.26, 10, 4, false);
  innerGeo.translate(0, 0.13, 0);
  const innerMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0xfff1a8),
    transparent: true,
    opacity: 0.96,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const innerMesh = new THREE.Mesh(innerGeo, innerMat);
  innerMesh.name = 'bay1_flame_inner';
  innerMesh.userData = { standin: false, partId: 'ramp.wall-torches-in-holders' };

  group.add(outerMesh, innerMesh);

  // Local point light provides dynamic specular glint on hammered gold alongside the baked diffuse lightmap
  const light = new THREE.PointLight(0xff8e36, 14.0, 12.0, 1.8);
  light.name = 'bay1_torch_left2_spec_light';
  light.position.set(firePosition[0], firePosition[1] + 0.1, firePosition[2]);

  const update = (lit: boolean, tick: number): number => {
    group.visible = lit;
    if (!lit) {
      light.intensity = 0;
      return 0;
    }
    const st = evaluateFlameState(tick, seed);
    outerMesh.scale.set(0.95 + 0.08 * st.heatHue, st.stretchY, 0.95 + 0.08 * (1 - st.heatHue));
    outerMesh.position.set(st.swayX, 0, st.swayZ);
    innerMesh.scale.set(0.95, st.stretchY * 0.92, 0.95);
    innerMesh.position.set(st.swayX * 0.6, 0, st.swayZ * 0.6);
    light.intensity = 14.0 * st.flicker;
    return st.flicker;
  };

  update(true, 0);

  return {
    group,
    light,
    update,
    dispose: () => {
      outerGeo.dispose();
      outerMat.dispose();
      innerGeo.dispose();
      innerMat.dispose();
    },
  };
}
