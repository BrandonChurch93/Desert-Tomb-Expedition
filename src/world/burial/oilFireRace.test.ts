import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createInitialMechanismState, stepMechanisms } from '../../scenes/mechanisms';
import { WalkSimulation } from '../../walk/simulation';
import { buildBurialUnit } from './index';
import { createBurialTrenchFire } from './chamber/fire';
import {
  BURIAL_FIRE_LIGHTS,
  BURIAL_OIL_FIRE_SECONDS,
  burialFireIgnitionThreshold,
  burialFlameRaceScale,
  burialLightRaceGain,
} from './spec';

describe('Area 8 Burial oil fire race (Point 14, 5 s)', () => {
  it('orders flame ignition from south short troughs -> north trough tips -> back wall center -> back wall corners', () => {
    const tSouth = burialFireIgnitionThreshold(-0.812, -105.5);
    const tNorth = burialFireIgnitionThreshold(-0.812, -107.5);
    const tBackCenter = burialFireIgnitionThreshold(0, -112.25);
    const tBackCorner = burialFireIgnitionThreshold(3.125, -112.25);

    expect(tSouth).toBe(0);
    expect(tNorth).toBeGreaterThan(tSouth);
    expect(tBackCenter).toBeGreaterThan(tNorth);
    expect(tBackCorner).toBeGreaterThan(tBackCenter);
    expect(tBackCorner).toBeLessThanOrEqual(0.86);

    for (const [x, z] of [
      [-0.812, -105.5],
      [0.812, -107.5],
      [0, -112.25],
      [-3.125, -112.25],
      [3.125, -112.25],
    ] as const) {
      expect(burialFlameRaceScale(x, z, 0)).toBe(0);
      expect(burialFlameRaceScale(x, z, 1)).toBe(1);
    }
  });

  it('ramps front trough lights ahead of back wall lights and reaches 1.0 for all lights at progress = 1', () => {
    expect(burialLightRaceGain('burial_fire_trough_left', 0)).toBe(0);
    expect(burialLightRaceGain('burial_fire_back_left', 0)).toBe(0);

    // Early in the race (progress = 0.25): front troughs glowing, back wall still dark
    expect(burialLightRaceGain('burial_fire_trough_left', 0.25)).toBeGreaterThan(0.4);
    expect(burialLightRaceGain('burial_fire_trough_right', 0.25)).toBeGreaterThan(0.4);
    expect(burialLightRaceGain('burial_fire_back_left', 0.25)).toBe(0);
    expect(burialLightRaceGain('burial_fire_back_right', 0.25)).toBe(0);

    // Mid-late (progress = 0.7): front troughs full, back wall rising
    expect(burialLightRaceGain('burial_fire_trough_left', 0.7)).toBe(1);
    expect(burialLightRaceGain('burial_fire_back_left', 0.7)).toBeGreaterThan(0.4);
    expect(burialLightRaceGain('burial_fire_back_left', 0.7)).toBeLessThan(1);

    // Full race complete: all 4 lights at 1.0
    for (const spec of BURIAL_FIRE_LIGHTS) {
      expect(burialLightRaceGain(spec.id, 1)).toBe(1);
    }
  });

  it('advances burialOilFireProgress from 0 to 1 over BURIAL_OIL_FIRE_SECONDS (5 s) in stepMechanisms and WalkSimulation', () => {
    const m = createInitialMechanismState(2026);
    expect(m.burialOilLit).toBe(false);
    expect(m.burialOilFireProgress).toBe(0);

    stepMechanisms(m, 1.0, 1.0, [0, -3.5, -106], false, false);
    expect(m.burialOilFireProgress).toBe(0);

    m.burialOilLit = true;
    stepMechanisms(m, BURIAL_OIL_FIRE_SECONDS / 2, 3.5, [0, -3.5, -106], false, false);
    expect(m.burialOilFireProgress).toBeCloseTo(0.5, 6);

    stepMechanisms(m, BURIAL_OIL_FIRE_SECONDS / 2, 6.0, [0, -3.5, -106], false, false);
    expect(m.burialOilFireProgress).toBe(1);

    // WalkSimulation: light_burial_oil starts progress > 0 on its immediate tick and finishes in 5 s
    const sim = new WalkSimulation(2026);
    sim.state.areaId = '8';
    sim.state.walker.z = -105.5;
    sim.performAction({ kind: 'action', action: 'light_burial_oil', targetStateId: 'burial_lit' });
    expect(sim.state.mechanisms.burialOilLit).toBe(true);
    expect(sim.state.mechanisms.burialOilFireProgress).toBeGreaterThan(0);
    expect(sim.state.mechanisms.burialOilFireProgress).toBeLessThan(0.05);

    sim.waitSeconds(BURIAL_OIL_FIRE_SECONDS);
    expect(sim.state.mechanisms.burialOilFireProgress).toBe(1);
  });

  it('drives Burial unit fire lights progressively and keeps setFiresLit(true) identical to progress = 1', () => {
    const unit = buildBurialUnit({ tier: 'rough', firesLit: false });
    const lightByName = new Map(unit.lights.map((l) => [l.name, l]));

    // Unlit: all 4 lights at 0
    for (const l of unit.lights) expect(l.intensity).toBe(0);

    // Early race (progress = 0.2): front troughs lit, back wall still 0
    unit.setFiresLit(true, 0.2);
    expect(lightByName.get('burial_fire_trough_left')!.intensity).toBeGreaterThan(0);
    expect(lightByName.get('burial_fire_trough_right')!.intensity).toBeGreaterThan(0);
    expect(lightByName.get('burial_fire_back_left')!.intensity).toBe(0);
    expect(lightByName.get('burial_fire_back_right')!.intensity).toBe(0);

    // Explicit progress = 1 matches default setFiresLit(true) identically
    unit.setFiresLit(true, 1);
    const fullAt1 = unit.lights.map((l) => l.intensity);
    for (const v of fullAt1) expect(v).toBeGreaterThan(0);

    unit.setFiresLit(true);
    const fullDefault = unit.lights.map((l) => l.intensity);
    expect(fullDefault).toEqual(fullAt1);

    unit.dispose();
  });

  it('populates aIgnite attribute and updates uProgress uniform on createBurialTrenchFire', () => {
    const rig = createBurialTrenchFire(8080);
    const body = rig.group.getObjectByName('burial_chamber_flame_body') as THREE.InstancedMesh;
    const heart = rig.group.getObjectByName('burial_chamber_flame_heart') as THREE.InstancedMesh;
    expect(body).toBeInstanceOf(THREE.InstancedMesh);
    expect(heart).toBeInstanceOf(THREE.InstancedMesh);

    const aIgnite = body.geometry.getAttribute('aIgnite');
    expect(aIgnite).toBeDefined();
    expect(aIgnite.count).toBe(rig.tongueCount);
    for (let i = 0; i < aIgnite.count; i++) {
      const v = aIgnite.getX(i);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(0.86);
    }

    const bodyMat = body.material as THREE.ShaderMaterial;
    const heartMat = heart.material as THREE.ShaderMaterial;
    expect(bodyMat.uniforms.uProgress.value).toBe(1);

    rig.setLit(true, 1, 0.35);
    expect(bodyMat.uniforms.uProgress.value).toBeCloseTo(0.35, 6);
    expect(heartMat.uniforms.uProgress.value).toBeCloseTo(0.35, 6);

    rig.setLit(true);
    expect(bodyMat.uniforms.uProgress.value).toBe(1);

    rig.setLit(false);
    expect(bodyMat.uniforms.uProgress.value).toBe(0);

    rig.dispose();
  });
});
