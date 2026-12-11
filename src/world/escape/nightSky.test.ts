import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { buildEscapeUnit } from './index';
import { ESCAPE_NIGHT_SPEC } from './nightSky';

describe('src/world/escape/nightSky (exterior night transition)', () => {
  it('applies night fog, dims daylight sun, boosts warm camp lamp at progress >= 0.85, and restores daylight cleanly', () => {
    const scene = new THREE.Scene();
    const dayBg = new THREE.Color(0xdca56c);
    const dayFog = new THREE.Fog(0xdca56c, 58, 215);
    scene.background = dayBg;
    scene.fog = dayFog;

    const sun = new THREE.DirectionalLight(0xffdfb0, 2.5);
    sun.name = 'camp_sunset_sun';
    sun.castShadow = true;
    const hemi = new THREE.HemisphereLight(0x88aadd, 0x554433, 0.9);
    hemi.name = 'camp_open_sky';
    const lamp = new THREE.PointLight(0xffbb66, 2.0, 10, 2.0);
    lamp.name = 'camp_oil_lamp_light';
    const courtGroundMat = new THREE.MeshStandardMaterial({ color: 0xd98038 });
    const courtGround = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), courtGroundMat);
    courtGround.name = 'front_canyon_court_ground';
    scene.add(sun, hemi, lamp, courtGround);

    const escape = buildEscapeUnit({ seed: 1, tier: 'rough', initialActive: false, initialProgress: 0 });
    scene.add(escape.group);

    // Inactive escape leaves daylight untouched
    expect(scene.background).toBe(dayBg);
    expect(scene.fog).toBe(dayFog);
    expect(sun.intensity).toBe(2.5);
    expect(lamp.intensity).toBe(2.0);

    // Mid-escape interior (0.55) still leaves exterior daylight untouched
    escape.setActive(true);
    escape.setEscapeProgress(0.55);
    expect(scene.background).toBe(dayBg);
    expect(sun.intensity).toBe(2.5);

    // Smooth crossfade across 0.58..0.90: monotonically dims sun and boosts camp lamp with no 1-frame snap
    escape.setEscapeProgress(0.66);
    const sun66 = sun.intensity;
    const lamp66 = lamp.intensity;
    expect(sun66).toBeLessThan(2.5);
    expect(sun66).toBeGreaterThan(0);
    expect(lamp66).toBeGreaterThan(2.0);
    expect(lamp66).toBeLessThan(ESCAPE_NIGHT_SPEC.campLampIntensity);

    escape.setEscapeProgress(0.76);
    expect(sun.intensity).toBeLessThan(sun66);
    expect(sun.intensity).toBeGreaterThan(0);
    expect(lamp.intensity).toBeGreaterThan(lamp66);
    expect(lamp.intensity).toBeLessThan(ESCAPE_NIGHT_SPEC.campLampIntensity);

    // Late exterior escape (0.92, 1.0) reaches full night exterior
    escape.setEscapeProgress(0.92);
    expect(scene.fog).toBeInstanceOf(THREE.Fog);
    expect((scene.fog as THREE.Fog).color.getHex()).toBe(ESCAPE_NIGHT_SPEC.fogColorHex);
    expect(sun.intensity).toBe(0);
    expect(sun.visible).toBe(false);
    expect(sun.castShadow).toBe(false);
    expect(hemi.intensity).toBeCloseTo(ESCAPE_NIGHT_SPEC.hemiIntensity, 4);
    expect(lamp.intensity).toBeCloseTo(ESCAPE_NIGHT_SPEC.campLampIntensity, 4);
    expect(escape.moonLight.intensity).toBeCloseTo(ESCAPE_NIGHT_SPEC.moonIntensity, 4);
    expect(scene.getObjectByName('escape_exterior_night_framing')).toBeTruthy();
    expect(scene.getObjectByName('escape_canyon_exit_sand_bridge')).toBeTruthy();
    expect(courtGroundMat.color.getHex()).toBe(0x6d788b);

    // Turning escape off restores original daylight identically
    escape.setActive(false);
    expect(scene.background).toBe(dayBg);
    expect(scene.fog).toBe(dayFog);
    expect(sun.intensity).toBe(2.5);
    expect(sun.visible).toBe(true);
    expect(sun.castShadow).toBe(true);
    expect(hemi.intensity).toBeCloseTo(0.9, 4);
    expect(hemi.color.getHex()).toBe(0x88aadd);
    expect(lamp.intensity).toBeCloseTo(2.0, 4);
    expect(scene.getObjectByName('escape_exterior_night_framing')).toBeUndefined();
    expect(scene.getObjectByName('escape_canyon_exit_sand_bridge')).toBeUndefined();
    expect(courtGroundMat.color.getHex()).toBe(0xd98038);

    escape.dispose();
  });
});
