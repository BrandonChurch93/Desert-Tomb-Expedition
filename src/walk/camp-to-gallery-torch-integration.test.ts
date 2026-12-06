// Unseeded camp-to-Area-7 dark gallery wall torch integration test + seeded boundary checks.
// Preserves src/walk/camp-to-bridge-integration.test.ts and src/walk/camp-to-keyroom-integration.test.ts untouched.
//
// Evidence classification:
// - Test 1 is an unseeded source-level simulation (NOT a browser walk) continuing from tick 0 at Area 1 Camp
//   through Area 5 and Area 6 into Area 7 (Gallery of Kings), lighting a previously dark wall torch
//   (left pillar 2, index 0) with ordinary controls, and separating MechanismState from rendered Three.js light.
// - Test 2 uses explicitly SEEDED Area 7 poses to isolate reach, facing direction, and lit-carried-torch gates.

import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { BlockoutScene } from '../scenes/blockout';
import { bridgeBladeWorldCentre, floorHeightAt } from '../scenes/colliders';
import { WalkSimulation } from './simulation';
import { interactLive, liveNumbers, stepLiveTicks, type LiveMoveInput } from './live-step';
import { PILLARS_MIRRORS } from '../world/pillars/spec';
import { BRIDGE_BLADES } from '../world/bridge/spec';
import { GALLERY_TORCHES } from '../world/gallery/spec';

const LIVE = liveNumbers(showcaseConfig);
const STILL: LiveMoveInput = { forward: 0, right: 0, turn: 0, run: false };

function normAngle(a: number): number {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

function walkLiveTo(
  sim: WalkSimulation,
  scene: BlockoutScene,
  tx: number,
  tz: number,
  tol = 0.45,
  run = true,
  maxTicks = 3000,
): boolean {
  for (let t = 0; t < maxTicks; t++) {
    const w = sim.state.walker;
    const dx = tx - w.x;
    const dz = tz - w.z;
    if (Math.hypot(dx, dz) <= tol) return true;
    const desiredYaw = Math.atan2(-dx, -dz);
    const diff = normAngle(desiredYaw - w.yaw);
    const turn = Math.abs(diff) > 0.04 ? (diff < 0 ? 1 : -1) : 0;
    const forward = Math.abs(diff) < 0.35 ? 1 : 0;
    stepLiveTicks(sim, scene.colliders, LIVE, { forward, right: 0, turn, run }, 1);
    scene.syncFromMechanisms(sim.state.mechanisms);
  }
  return false;
}

function turnLiveToFace(
  sim: WalkSimulation,
  scene: BlockoutScene,
  tx: number,
  tz: number,
  tolRad = 0.05,
  maxTicks = 400,
): boolean {
  for (let t = 0; t < maxTicks; t++) {
    const w = sim.state.walker;
    const desiredYaw = Math.atan2(-(tx - w.x), -(tz - w.z));
    const diff = normAngle(desiredYaw - w.yaw);
    if (Math.abs(diff) <= tolRad) return true;
    const turn = diff < 0 ? 1 : -1;
    stepLiveTicks(sim, scene.colliders, LIVE, { forward: 0, right: 0, turn, run: false }, 1);
    scene.syncFromMechanisms(sim.state.mechanisms);
  }
  return false;
}

function waitForBladeClear(
  sim: WalkSimulation,
  scene: BlockoutScene,
  bladeIdx: number,
  maxTicks = 600,
): boolean {
  let prevX = bridgeBladeWorldCentre(bladeIdx, sim.state.mechanisms.bladeAnglesRad[bladeIdx])[0];
  for (let t = 0; t < maxTicks; t++) {
    const [bx] = bridgeBladeWorldCentre(bladeIdx, sim.state.mechanisms.bladeAnglesRad[bladeIdx]);
    const movingAway = t > 0 && bx * (bx - prevX) >= 0;
    if (Math.abs(bx) > 1.25 && movingAway) return true;
    prevX = bx;
    stepLiveTicks(sim, scene.colliders, LIVE, STILL, 1);
    scene.syncFromMechanisms(sim.state.mechanisms);
  }
  return false;
}

function flameInstanceScaleY(scene: BlockoutScene, meshName: string, index: number): number {
  const inst = scene.galleryUnit.group.getObjectByName(meshName) as THREE.InstancedMesh;
  const mat = new THREE.Matrix4();
  inst.getMatrixAt(index, mat);
  const e = mat.elements;
  return Math.hypot(e[4], e[5], e[6]);
}

describe('Area 7 (Gallery of Kings) dark wall torch lighting', () => {
  it('continues unseeded from camp through Area 6 into Area 7, lights dark left pillar 2 torch, persists state, and separates state from rendered light', () => {
    const sim = new WalkSimulation(1, LIVE.tickHz);
    const scene = new BlockoutScene(1);
    try {
      scene.syncFromMechanisms(sim.state.mechanisms);

      // Areas 1..6 unseeded progression (identical ordinary controls)
      expect(walkLiveTo(sim, scene, 22.99, 54.95, 0.7)).toBe(true);
      expect(interactLive(sim, LIVE).action).toBe('pickup');
      expect(interactLive(sim, LIVE).action).toBe('pickup');
      expect(interactLive(sim, LIVE).action).toBe('pickup');
      expect(walkLiveTo(sim, scene, 24.36, 53.0, 0.9)).toBe(true);
      expect(interactLive(sim, LIVE).action).toBe('light_torch');

      for (const [wx, wz] of [[18, 46], [10, 36], [4.5, 28.5], [0, 22], [0, 10], [0, 1.8]] as const) {
        expect(walkLiveTo(sim, scene, wx, wz, 1.0)).toBe(true);
      }
      expect(interactLive(sim, LIVE).action).toBe('door_open');
      stepLiveTicks(sim, scene.colliders, LIVE, STILL, 481);
      scene.syncFromMechanisms(sim.state.mechanisms);

      for (const [wx, wz] of [[0, -2], [-1.1, -8], [-0.5, -18], [0, -28.5]] as const) {
        expect(walkLiveTo(sim, scene, wx, wz, 0.8)).toBe(true);
      }
      for (const m of PILLARS_MIRRORS) {
        const standX = m.centre[0] > 0 ? m.centre[0] - 0.8 : m.centre[0] + 0.8;
        expect(walkLiveTo(sim, scene, standX, m.centre[2], 0.5)).toBe(true);
        expect(interactLive(sim, LIVE).action).toBe('align_mirror');
        scene.syncFromMechanisms(sim.state.mechanisms);
      }
      stepLiveTicks(sim, scene.colliders, LIVE, STILL, 181);
      scene.syncFromMechanisms(sim.state.mechanisms);

      expect(walkLiveTo(sim, scene, 0, -55.0, 0.45)).toBe(true);
      expect(walkLiveTo(sim, scene, -1.75, -55.2, 0.45)).toBe(true);
      expect(interactLive(sim, LIVE).action).toBe('light_bridge_oil');
      expect(walkLiveTo(sim, scene, 1.8, -55.4, 0.45)).toBe(true);
      expect(interactLive(sim, LIVE).action).toBe('pull_bridge_chain');
      stepLiveTicks(sim, scene.colliders, LIVE, STILL, 361);
      scene.syncFromMechanisms(sim.state.mechanisms);

      expect(walkLiveTo(sim, scene, 0, -55.4, 0.2, true)).toBe(true);
      for (const [bladeIdx, waitZ] of [[0, -56.85], [1, -58.35], [2, -59.85], [3, -61.35]] as const) {
        expect(walkLiveTo(sim, scene, 0, waitZ, 0.12, true)).toBe(true);
        expect(waitForBladeClear(sim, scene, bladeIdx)).toBe(true);
        expect(walkLiveTo(sim, scene, 0, BRIDGE_BLADES[bladeIdx].z - 0.55, 0.12, true)).toBe(true);
      }
      expect(walkLiveTo(sim, scene, 0, -64.0, 0.25, true)).toBe(true);

      // Area 6 Key Room: enter, take key, wait slabs drop, jam gears, wait slabs open, enter Area 7
      expect(walkLiveTo(sim, scene, 0, -66.8, 0.25, true)).toBe(true);
      expect(walkLiveTo(sim, scene, -0.5, -67.2, 0.25, true)).toBe(true);
      expect(interactLive(sim, LIVE).action).toBe('pickup');
      stepLiveTicks(sim, scene.colliders, LIVE, STILL, 65);
      scene.syncFromMechanisms(sim.state.mechanisms);
      expect(walkLiveTo(sim, scene, -1.9, -68.8, 0.25, true)).toBe(true);
      expect(interactLive(sim, LIVE).action).toBe('jam_gears');
      stepLiveTicks(sim, scene.colliders, LIVE, STILL, 181);
      scene.syncFromMechanisms(sim.state.mechanisms);
      expect(walkLiveTo(sim, scene, 0, -69.5, 0.25, true)).toBe(true);
      expect(walkLiveTo(sim, scene, 0, -71.0, 0.25, true)).toBe(true);
      expect(sim.state.areaId).toBe('7');
      expect(sim.state.danger.setBackCount).toBe(0);

      // Confirm all 16 gallery wall torches start dark in BOTH world state and rendered lights
      expect(sim.state.mechanisms.galleryTorchesLit.every((v) => !v)).toBe(true);
      const torch0 = GALLERY_TORCHES[0]; // left pillar 2: [-3.4, -1.5, -77.35]
      const light0 = scene.galleryUnit.lights[0];
      expect(light0.name).toBe('gallery_torch_light_left_2');
      expect(light0.visible).toBe(false);
      expect(light0.intensity).toBe(0);
      expect(flameInstanceScaleY(scene, 'gallery_torch_flames_core', 0)).toBe(0);

      // Walk down center aisle to z = -77.35: out of reach (3.4 m > 1.6 m) -> returns none
      expect(walkLiveTo(sim, scene, 0, torch0.z, 0.25, true)).toBe(true);
      expect(turnLiveToFace(sim, scene, torch0.x, torch0.z)).toBe(true);
      expect(interactLive(sim, LIVE).action).toBe('none');

      // Step into reach of left pillar 2 sconce ([-2.3, -77.35], dist ~1.1 m), turn AWAY (+x) -> direction gate blocks
      expect(walkLiveTo(sim, scene, -2.3, torch0.z, 0.2, true)).toBe(true);
      expect(turnLiveToFace(sim, scene, 3.4, torch0.z)).toBe(true);
      expect(interactLive(sim, LIVE).action).toBe('none');
      expect(sim.state.mechanisms.galleryTorchesLit[0]).toBe(false);

      // Turn to face left pillar 2 sconce ([-3.4, -77.35]) with carried lit torch -> lights torch 0
      expect(turnLiveToFace(sim, scene, torch0.x, torch0.z)).toBe(true);
      const litRes = interactLive(sim, LIVE);
      expect(litRes.action).toBe('light_gallery_torch');
      expect(sim.state.mechanisms.galleryTorchesLit[0]).toBe(true);
      expect(sim.state.mechanisms.galleryTorchesLit.slice(1).every((v) => !v)).toBe(true);
      expect(sim.state.stateId).toBe('gallery_approaching');

      // State vs rendered light BEFORE syncFromMechanisms: state is true, rendered light is STILL off
      expect(light0.visible).toBe(false);
      expect(light0.intensity).toBe(0);
      expect(flameInstanceScaleY(scene, 'gallery_torch_flames_core', 0)).toBe(0);

      // Sync rendered scene from mechanisms: rendered PointLight & instanced flame turn ON for index 0 ONLY
      scene.syncFromMechanisms(sim.state.mechanisms);
      expect(light0.visible).toBe(true);
      expect(light0.intensity).toBeGreaterThan(2.0);
      expect(flameInstanceScaleY(scene, 'gallery_torch_flames_core', 0)).toBeGreaterThan(0);
      for (let i = 1; i < scene.galleryUnit.lights.length; i++) {
        expect(scene.galleryUnit.lights[i].visible).toBe(false);
        expect(scene.galleryUnit.lights[i].intensity).toBe(0);
      }

      // Persistence: advance 120 ticks and re-interact -> stays lit, does not re-trigger, no other torch catches
      const litTick = sim.state.tick;
      stepLiveTicks(sim, scene.colliders, LIVE, STILL, 120);
      scene.syncFromMechanisms(sim.state.mechanisms);
      expect(sim.state.mechanisms.galleryTorchesLit[0]).toBe(true);
      expect(sim.state.mechanisms.galleryTorchesLit.filter(Boolean).length).toBe(1);
      expect(light0.visible).toBe(true);
      expect(light0.intensity).toBeGreaterThan(2.0);
      expect(interactLive(sim, LIVE).action).toBe('none');

      console.log(
        `AREA7_GALLERY_TORCH_TELEMETRY litTick=${litTick} torchIndex=0 ` +
          `pos=[${sim.state.walker.x.toFixed(3)},${sim.state.walker.y.toFixed(3)},${sim.state.walker.z.toFixed(3)}] ` +
          `lightVisible=${light0.visible} lightIntensity=${light0.intensity.toFixed(3)} setBacks=${sim.state.danger.setBackCount}`,
      );
    } finally {
      scene.dispose();
    }
  });

  it('requires a lit carried torch when in reach and facing a dark gallery wall torch (explicitly seeded poses)', () => {
    const sim = new WalkSimulation(1, LIVE.tickHz);
    const scene = new BlockoutScene(1);
    try {
      const torch0 = GALLERY_TORCHES[0];
      sim.state.walker.x = -2.3;
      sim.state.walker.z = torch0.z;
      sim.state.walker.y = floorHeightAt(-2.3, torch0.z);
      sim.state.walker.yaw = Math.PI / 2; // facing -x directly at left pillar 2 sconce
      sim.state.areaId = '7';

      // 1. No torch carried (still at camp) -> gallery_torch_blocked
      expect(interactLive(sim, LIVE).action).toBe('gallery_torch_blocked');
      expect(sim.state.mechanisms.galleryTorchesLit[0]).toBe(false);

      // 2. Carried torch in main hand, but UNLIT -> gallery_torch_blocked
      sim.state.tools.inventory.torch.location = 'main_hand';
      sim.state.tools.inventory.torch.lit = false;
      expect(interactLive(sim, LIVE).action).toBe('gallery_torch_blocked');
      expect(sim.state.mechanisms.galleryTorchesLit[0]).toBe(false);

      // 3. Lit torch, but NOT held in hand (holstered / rides_at) -> gallery_torch_blocked
      sim.state.tools.inventory.torch.lit = true;
      sim.state.tools.inventory.torch.location = 'rides_at';
      expect(interactLive(sim, LIVE).action).toBe('gallery_torch_blocked');
      expect(sim.state.mechanisms.galleryTorchesLit[0]).toBe(false);

      // 4. Lit torch held in main hand -> lights torch 0
      sim.state.tools.inventory.torch.location = 'main_hand';
      expect(interactLive(sim, LIVE).action).toBe('light_gallery_torch');
      expect(sim.state.mechanisms.galleryTorchesLit[0]).toBe(true);
    } finally {
      scene.dispose();
    }
  });
});
