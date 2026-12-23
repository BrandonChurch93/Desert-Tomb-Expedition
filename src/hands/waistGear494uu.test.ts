// Job 494uu Item 2 / Ruling 538ti: wire explorer belt loop (`hands.belt-with-a-loop-for-the-pry-bar`)
// and canvas satchel (`hands.canvas-satchel`) onto the walker's waist with 0 stand-ins,
// 0 B first-download growth, clear of crouch/down-look view, and 0-lag yaw/setback/restart sync.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  BELT_LOOP_OFFSET,
  CANVAS_SATCHEL_OFFSET,
  WAIST_HEIGHT_M,
  syncWaistGearTransform,
} from './waistGear';

describe('Job 494uu Item 2 / Ruling 538ti: belt loop and canvas satchel waist-gear wiring', () => {
  it('wires mountWaistGearInBrowser in camp_extras (after firstCampReady) and syncWaistGearTransform in blockoutCore.ts', () => {
    const src = readFileSync(new URL('../scenes/blockoutCore.ts', import.meta.url), 'utf8');
    expect(src).toContain('mountWaistGearInBrowser');
    expect(src).toContain('syncWaistGearTransform');
    expect(src).toContain('waistGearGroup');

    // Must be scheduled on firstCampReady so first-download bytes grow by 0 B.
    const campIdx = src.indexOf('private startCampExtrasLoad(');
    const campEnd = src.indexOf('private triggerGroupById(', campIdx);
    expect(campIdx).toBeGreaterThan(-1);
    const campBlock = src.slice(campIdx, campEnd);
    expect(campBlock).toContain('firstCampReady');
    expect(campBlock).toContain('mountWaistGearInBrowser');
  });

  it('keeps belt loop and canvas satchel clear of standing (1.65 m) and crouch (1.15 m) eye heights and down-look axis', () => {
    // Real GLB local Y bounds measured from public/assets/hands/{belt_loop,canvas_satchel}.glb
    const beltTopY = WAIST_HEIGHT_M + BELT_LOOP_OFFSET.position[1] + 0.0285;
    const satchelTopY = WAIST_HEIGHT_M + CANVAS_SATCHEL_OFFSET.position[1] + 0.25;

    const crouchEyeY = 1.15;
    const standingEyeY = 1.65;
    expect(beltTopY).toBeLessThan(crouchEyeY - 0.15);
    expect(satchelTopY).toBeLessThan(crouchEyeY - 0.15);
    expect(beltTopY).toBeLessThan(standingEyeY - 0.5);
    expect(satchelTopY).toBeLessThan(standingEyeY - 0.5);

    // Satchel sits on left hip clear of the vertical down-look eye axis (x = 0, z = 0)
    expect(CANVAS_SATCHEL_OFFSET.position[0]).toBeLessThanOrEqual(-0.18);
  });

  it('follows walker position and yaw with 0 lag across turns, setbacks, and restarts', () => {
    const group = new THREE.Group();
    const handsRoot = new THREE.Group();
    handsRoot.visible = false;

    // 1. Walk forward & turn
    syncWaistGearTransform(group, handsRoot, { x: 4.5, y: -2.0, z: -38.2, yaw: 1.25 });
    expect(group.position.x).toBeCloseTo(4.5, 6);
    expect(group.position.y).toBeCloseTo(-2.0 + WAIST_HEIGHT_M, 6);
    expect(group.position.z).toBeCloseTo(-38.2, 6);
    expect(group.rotation.y).toBeCloseTo(1.25, 6);

    // 2. Instant setback teleport (no lerp lag, no jump)
    syncWaistGearTransform(group, handsRoot, { x: 0, y: -2.5, z: -55.0, yaw: 0 });
    expect(group.position.x).toBeCloseTo(0, 6);
    expect(group.position.y).toBeCloseTo(-2.5 + WAIST_HEIGHT_M, 6);
    expect(group.position.z).toBeCloseTo(-55.0, 6);
    expect(group.rotation.y).toBeCloseTo(0, 6);

    // 3. XR handsRoot visible takes exact headset/walker pose directly
    handsRoot.visible = true;
    handsRoot.position.set(18.0, -1.12, 50.0);
    handsRoot.rotation.set(0, -0.75, 0);
    syncWaistGearTransform(group, handsRoot, null);
    expect(group.position.x).toBeCloseTo(18.0, 6);
    expect(group.position.y).toBeCloseTo(-1.12 + WAIST_HEIGHT_M, 6);
    expect(group.position.z).toBeCloseTo(50.0, 6);
    expect(group.rotation.y).toBeCloseTo(-0.75, 6);
  });
});
