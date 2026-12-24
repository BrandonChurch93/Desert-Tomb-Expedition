import { readFileSync } from 'fs';
import { resolve } from 'path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { WalkSimulation } from '../walk/simulation';
import { interactLive, liveNumbers, ridingToolWorldPosition, type LiveHand } from '../walk/live-step';
import {
  createToolSystemState,
  holsterTool,
  pickUpTool,
  stepToolSystem,
  syncCarriedPositions,
} from './tools';
import { WAIST_HEIGHT_M, syncWaistGearTransform } from './waistGear';

const showcaseConfig = JSON.parse(readFileSync(resolve(process.cwd(), 'config/showcase.json'), 'utf8'));
const live = liveNumbers(showcaseConfig);

const EXPECTED_RIDE_AT_1_2 = 0.6;
const EXPECTED_RIDE_AT_1_1 = 0.525;
const EXPECTED_RIDE_AT_1_0 = 0.45;
const EXPECTED_RIDE_AT_1_6 = 0.9;
const EXPECTED_RIDE_MIN = 0.3;

describe('Job 494xt / 494yb (Rulings 538uw, 538vw) — belt, satchel & riding tools follow rideHeightM(headHeightM)', () => {
  it('head at 1.2 m: drawn belt and riding tools match answering height (0.60 m) within 0.02 m', () => {
    const sys = createToolSystemState();
    pickUpTool(sys, 'prybar');
    holsterTool(sys, 'prybar');
    pickUpTool(sys, 'key');
    holsterTool(sys, 'key');

    const floorY = -2.0;
    syncCarriedPositions(sys, [1.5, floorY, -12.0], 1.2);
    expect(Math.abs(sys.positions.prybar[1] - (floorY + EXPECTED_RIDE_AT_1_2))).toBeLessThanOrEqual(0.02);
    expect(Math.abs(sys.positions.key[1] - (floorY + EXPECTED_RIDE_AT_1_2))).toBeLessThanOrEqual(0.02);

    const waistGroup = new THREE.Group();
    const handsRoot = new THREE.Group();
    handsRoot.visible = true;
    handsRoot.position.set(1.5, floorY, -12.0);

    syncWaistGearTransform(
      waistGroup,
      handsRoot,
      { x: 1.5, y: floorY, z: -12.0, yaw: 0 },
      1.2,
      1 / 60,
    );

    expect(Math.abs(waistGroup.position.y - (floorY + EXPECTED_RIDE_AT_1_2))).toBeLessThanOrEqual(0.02);
    expect(Math.abs(waistGroup.position.y - sys.positions.prybar[1])).toBeLessThanOrEqual(0.02);
  });

  it('steadies the drawn belt against head bob and smoothly settles from 1.6 m to 1.0 m (and clamps at 0.3 m)', () => {
    const waistGroup = new THREE.Group();
    const handsRoot = new THREE.Group();
    handsRoot.visible = true;
    handsRoot.position.set(0, -1.0, -5.0);

    // Start at 1.20 m
    syncWaistGearTransform(waistGroup, handsRoot, null, 1.2, 1 / 60);
    const steadyY = waistGroup.position.y;
    expect(Math.abs(steadyY - (-1.0 + EXPECTED_RIDE_AT_1_2))).toBeLessThanOrEqual(0.02);

    // Bob +/- 0.025 m around 1.20 m: belt must not jump
    let maxBobDelta = 0;
    for (let i = 0; i < 20; i++) {
      const bobHead = 1.2 + (i % 2 === 0 ? 0.025 : -0.025);
      syncWaistGearTransform(waistGroup, handsRoot, null, bobHead, 1 / 60);
      maxBobDelta = Math.max(maxBobDelta, Math.abs(waistGroup.position.y - steadyY));
    }
    expect(maxBobDelta).toBeLessThanOrEqual(0.005);

    // Stand up to 1.60 m and settle over ~1.2 s (72 frames @ 60 Hz)
    let prevY = waistGroup.position.y;
    let maxStep = 0;
    for (let i = 0; i < 72; i++) {
      syncWaistGearTransform(waistGroup, handsRoot, null, 1.6, 1 / 60);
      maxStep = Math.max(maxStep, Math.abs(waistGroup.position.y - prevY));
      prevY = waistGroup.position.y;
    }
    expect(maxStep).toBeLessThan(0.1);
    expect(Math.abs(waistGroup.position.y - (-1.0 + EXPECTED_RIDE_AT_1_6))).toBeLessThanOrEqual(0.02);

    // Crouch to 1.00 m and settle over ~1.2 s
    for (let i = 0; i < 72; i++) {
      syncWaistGearTransform(waistGroup, handsRoot, null, 1.0, 1 / 60);
    }
    expect(Math.abs(waistGroup.position.y - (-1.0 + EXPECTED_RIDE_AT_1_0))).toBeLessThanOrEqual(0.02);

    // Deep crouch to 0.50 m clamps at 0.30 m
    for (let i = 0; i < 72; i++) {
      syncWaistGearTransform(waistGroup, handsRoot, null, 0.5, 1 / 60);
    }
    expect(Math.abs(waistGroup.position.y - (-1.0 + EXPECTED_RIDE_MIN))).toBeLessThanOrEqual(0.02);
  });

  it('keeps desktop and omitted-headHeightM callers fixed at 0.90 m', () => {
    const sys = createToolSystemState();
    pickUpTool(sys, 'prybar');
    holsterTool(sys, 'prybar');
    syncCarriedPositions(sys, [2, -3.5, -20]);
    expect(sys.positions.prybar[1]).toBeCloseTo(-3.5 + WAIST_HEIGHT_M, 6);

    const waistGroup = new THREE.Group();
    const handsRoot = new THREE.Group();
    handsRoot.visible = false;
    syncWaistGearTransform(waistGroup, handsRoot, { x: 2, y: -3.5, z: -20, yaw: 0.5 });
    expect(waistGroup.position.y).toBeCloseTo(-3.5 + WAIST_HEIGHT_M, 6);
  });

  it('Ruling 538vw: grab at standing head 1.6 m reaches riding tool where belt is drawn', () => {
    const sim = new WalkSimulation();
    const w = sim.state.walker;
    w.x = 0;
    w.y = -2.0;
    w.z = -15.0;
    w.yaw = 0;
    pickUpTool(sim.state.tools, 'prybar');
    holsterTool(sim.state.tools, 'prybar');

    stepToolSystem(sim.state.tools, 0, [w.x, w.y, w.z], 1.6, false, 1.6);

    const waistGroup = new THREE.Group();
    const handsRoot = new THREE.Group();
    handsRoot.visible = true;
    handsRoot.position.set(w.x, w.y, w.z);
    syncWaistGearTransform(waistGroup, handsRoot, { x: w.x, y: w.y, z: w.z, yaw: w.yaw }, 1.6, 1 / 60);

    expect(waistGroup.position.y).toBeCloseTo(w.y + EXPECTED_RIDE_AT_1_6, 5);
    expect(sim.state.tools.positions.prybar[1]).toBeCloseTo(waistGroup.position.y, 5);

    const drawnAt = ridingToolWorldPosition(w, 'prybar', [
      waistGroup.position.x,
      waistGroup.position.y,
      waistGroup.position.z,
    ]);
    const hand = { at: drawnAt, hand: 'main', headHeightM: 1.6 } as LiveHand;
    const res = interactLive(sim, live, hand);
    expect(res.action).toBe('pickup');
    expect(sim.state.tools.inventory.prybar.location).toBe('main_hand');
  });

  it('Ruling 538vw: grab at seated head 1.1 m reaches riding tool where belt is drawn and holds across 5-arg ticks', () => {
    const sim = new WalkSimulation();
    const w = sim.state.walker;
    w.x = 0;
    w.y = -2.0;
    w.z = -15.0;
    w.yaw = 0;
    pickUpTool(sim.state.tools, 'prybar');
    holsterTool(sim.state.tools, 'prybar');
    pickUpTool(sim.state.tools, 'key');
    holsterTool(sim.state.tools, 'key');

    // 6-arg call with seated headHeightM = 1.1 m -> rideHeightM(1.1) = 0.525 m
    stepToolSystem(sim.state.tools, 0, [w.x, w.y, w.z], 1.1, false, 1.1);
    // Subsequent per-tick 5-arg call (as simulation.ts does) must not snap back to 0.90 m
    stepToolSystem(sim.state.tools, 1 / 60, [w.x, w.y, w.z], 1.1, false);

    const waistGroup = new THREE.Group();
    const handsRoot = new THREE.Group();
    handsRoot.visible = true;
    handsRoot.position.set(w.x, w.y, w.z);
    syncWaistGearTransform(waistGroup, handsRoot, { x: w.x, y: w.y, z: w.z, yaw: w.yaw }, 1.1, 1 / 60);

    expect(waistGroup.position.y).toBeCloseTo(w.y + EXPECTED_RIDE_AT_1_1, 5);
    expect(sim.state.tools.positions.prybar[1]).toBeCloseTo(waistGroup.position.y, 5);
    expect(sim.state.tools.positions.key[1]).toBeCloseTo(waistGroup.position.y, 5);

    // Grab prybar at drawn seated belt height
    const drawnPrybar = ridingToolWorldPosition(w, 'prybar', [
      waistGroup.position.x,
      waistGroup.position.y,
      waistGroup.position.z,
    ]);
    const resPrybar = interactLive(sim, live, { at: drawnPrybar, hand: 'main', headHeightM: 1.1 } as LiveHand);
    expect(resPrybar.action).toBe('pickup');
    expect(sim.state.tools.inventory.prybar.location).toBe('main_hand');

    // Grab key at drawn seated satchel height (pass 4th rideM arg for 494xq compatibility; ignored on 3-arg base)
    const ridingPos = ridingToolWorldPosition as (
      walker: { x: number; y: number; z: number; yaw: number },
      id: 'prybar' | 'key',
      fallback: [number, number, number],
      rideHeight?: number,
    ) => [number, number, number];
    const drawnKey = ridingPos(
      w,
      'key',
      [waistGroup.position.x, waistGroup.position.y, waistGroup.position.z],
      waistGroup.position.y - w.y,
    );
    const resKey = interactLive(sim, live, { at: drawnKey, hand: 'other', headHeightM: 1.1 } as LiveHand);
    expect(resKey.action).toBe('pickup');
    expect(sim.state.tools.inventory.key.location).toBe('other_hand');
  });
});
