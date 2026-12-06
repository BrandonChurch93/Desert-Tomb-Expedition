// Unseeded camp-to-Area-6 (Key Room) -> Area 7 boundary integration test.
// Preserves src/walk/camp-to-bridge-integration.test.ts untouched.
//
// State exposure is strictly separated:
// - Test 1 is a single unbroken simulated walk from tick 0 at Area 1 Camp using ordinary live controls
//   (stepLiveTicks + interactLive + BlockoutScene.syncFromMechanisms; zero teleport, seed, inventory
//   import, or clock change). NOTE: instrumented source-level simulation, NOT a browser walk.
// - Test 2 uses explicitly SEEDED Area 6 / Area 5 boundary poses to verify out-of-room key snatching,
//   out-of-reach gear jamming, and missing-prybar gating.

import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { BlockoutScene } from '../scenes/blockout';
import { bridgeBladeWorldCentre, floorHeightAt, resolveHorizontalCollision } from '../scenes/colliders';
import { WalkSimulation } from './simulation';
import { interactLive, liveNumbers, stepLiveTicks, type LiveMoveInput } from './live-step';
import { PILLARS_MIRRORS } from '../world/pillars/spec';
import { BRIDGE_BLADES } from '../world/bridge/spec';
import { KEYROOM_DOORS } from '../world/keyroom/spec';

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

describe('Unseeded camp walk into Area 6 (Key Room) and far entrance reopening', () => {
  it('walks unseeded from Area 1 Camp across Area 5 into Area 6, takes key, jams gears with prybar, reopens far slab, and enters Area 7', () => {
    const sim = new WalkSimulation(1, LIVE.tickHz);
    const scene = new BlockoutScene(1);
    try {
      scene.syncFromMechanisms(sim.state.mechanisms);
      expect(sim.state.tick).toBe(0);
      expect(sim.state.areaId).toBe('1');

      // 1. Area 1 Camp: pickup torch, disc, prybar; light torch
      expect(walkLiveTo(sim, scene, 22.99, 54.95, 0.7)).toBe(true);
      expect(interactLive(sim, LIVE).action).toBe('pickup');
      expect(interactLive(sim, LIVE).action).toBe('pickup');
      expect(interactLive(sim, LIVE).action).toBe('pickup');
      expect(walkLiveTo(sim, scene, 24.36, 53.0, 0.9)).toBe(true);
      expect(interactLive(sim, LIVE).action).toBe('light_torch');

      // 2. Area 2 Tomb Front: open door & wait 481 ticks (8.0 s)
      for (const [wx, wz] of [[18, 46], [10, 36], [4.5, 28.5], [0, 22], [0, 10], [0, 1.8]] as const) {
        expect(walkLiveTo(sim, scene, wx, wz, 1.0)).toBe(true);
      }
      expect(interactLive(sim, LIVE).action).toBe('door_open');
      stepLiveTicks(sim, scene.colliders, LIVE, STILL, 481);
      scene.syncFromMechanisms(sim.state.mechanisms);
      expect(sim.state.mechanisms.tombDoorOpenProgress).toBe(1);

      // 3. Area 3 Ramp -> Area 4 Hall of Pillars: align all 4 mirrors in order, wait 181 ticks (3.0 s)
      for (const [wx, wz] of [[0, -2], [-1.1, -8], [-0.5, -18], [0, -28.5]] as const) {
        expect(walkLiveTo(sim, scene, wx, wz, 0.8)).toBe(true);
      }
      for (let i = 0; i < PILLARS_MIRRORS.length; i++) {
        const m = PILLARS_MIRRORS[i];
        const standX = m.centre[0] > 0 ? m.centre[0] - 0.8 : m.centre[0] + 0.8;
        expect(walkLiveTo(sim, scene, standX, m.centre[2], 0.5)).toBe(true);
        expect(interactLive(sim, LIVE).action).toBe('align_mirror');
        scene.syncFromMechanisms(sim.state.mechanisms);
      }
      stepLiveTicks(sim, scene.colliders, LIVE, STILL, 181);
      scene.syncFromMechanisms(sim.state.mechanisms);
      expect(sim.state.mechanisms.pillarsFarDoorOpenProgress).toBe(1);

      // 4. Area 5 Bridge: light oil basin, pull chain, wait 361 ticks (6.0 s), time all 4 blades to far ledge
      expect(walkLiveTo(sim, scene, 0, -55.0, 0.45)).toBe(true);
      expect(walkLiveTo(sim, scene, -1.75, -55.2, 0.45)).toBe(true);
      expect(interactLive(sim, LIVE).action).toBe('light_bridge_oil');
      expect(walkLiveTo(sim, scene, 1.8, -55.4, 0.45)).toBe(true);
      expect(interactLive(sim, LIVE).action).toBe('pull_bridge_chain');
      stepLiveTicks(sim, scene.colliders, LIVE, STILL, 361);
      scene.syncFromMechanisms(sim.state.mechanisms);
      expect(sim.state.mechanisms.bridgeSwingProgress).toBe(1);

      // Center on the near ledge before stepping onto the 1.6 m bridge deck
      expect(walkLiveTo(sim, scene, 0, -55.4, 0.2, true)).toBe(true);

      const forwardStops: readonly [number, number][] = [
        [0, -56.85],
        [1, -58.35],
        [2, -59.85],
        [3, -61.35],
      ];
      for (const [bladeIdx, waitZ] of forwardStops) {
        expect(walkLiveTo(sim, scene, 0, waitZ, 0.12, true)).toBe(true);
        expect(waitForBladeClear(sim, scene, bladeIdx)).toBe(true);
        expect(walkLiveTo(sim, scene, 0, BRIDGE_BLADES[bladeIdx].z - 0.55, 0.12, true)).toBe(true);
      }
      expect(walkLiveTo(sim, scene, 0, -64.0, 0.25, true)).toBe(true);
      expect(sim.state.danger.setBackCount).toBe(0);

      // 5. Enter Area 6 (Key Room) through open entry slab (z = -65.85)
      expect(walkLiveTo(sim, scene, 0, -66.8, 0.25, true)).toBe(true);
      expect(sim.state.areaId).toBe('6');
      expect(sim.state.mechanisms.keyRoomDoorDropProgress).toBe(0);

      // 6. First reachable Key Room interaction: lift key from pedestal [-0.6, -68.0]
      expect(walkLiveTo(sim, scene, -0.5, -67.2, 0.25, true)).toBe(true);
      const keyPickup = interactLive(sim, LIVE);
      expect(keyPickup.action).toBe('pickup');
      expect(keyPickup.detail).toContain('key');
      expect(sim.state.mechanisms.keyTaken).toBe(true);
      expect(sim.state.mechanisms.keyRoomTrapActive).toBe(true);
      expect(sim.state.mechanisms.keyRoomDoorsDropped).toBe(true);
      expect(sim.state.stateId).toBe('keyroom_trap_active');
      expect(sim.state.tools.inventory.key.location).toBe('rides_at');
      const keyTakenTick = sim.state.tick;

      // 7. Step 65 ticks (~1.08 s): both door slabs slam shut & far entrance (z = -70.15) blocks walker
      stepLiveTicks(sim, scene.colliders, LIVE, STILL, 65);
      scene.syncFromMechanisms(sim.state.mechanisms);
      expect(sim.state.mechanisms.keyRoomDoorDropProgress).toBe(1);
      expect(sim.state.mechanisms.keyRoomCeilingDropM).toBeGreaterThan(0);
      const exitDoorMesh = scene.keyroomUnit.group.getObjectByName('keyroom_door_exit')!;
      expect(exitDoorMesh.position.y).toBeCloseTo(KEYROOM_DOORS.exit.shutCenterY, 4);
      const shutProbe = resolveHorizontalCollision(
        0,
        sim.state.walker.y,
        KEYROOM_DOORS.exit.z,
        LIVE.bodyWidthM * 0.5,
        LIVE.eyeHeightM,
        scene.colliders,
      );
      expect(shutProbe.collidedWith.some((n) => /Far door slab/i.test(n))).toBe(true);

      // 8. Walk to left-wall gear recess [-1.9, -68.8] and jam gears with carried prybar
      expect(walkLiveTo(sim, scene, -1.9, -68.8, 0.25, true)).toBe(true);
      const jamRes = interactLive(sim, LIVE);
      expect(jamRes.action).toBe('jam_gears');
      expect(sim.state.mechanisms.keyRoomGearsJammed).toBe(true);
      expect(sim.state.mechanisms.keyRoomTrapActive).toBe(false);
      expect(sim.state.stateId).toBe('keyroom_unlocked');
      const ceilingDropAtJam = sim.state.mechanisms.keyRoomCeilingDropM;
      const jamTick = sim.state.tick;

      // 9. Advance 181 ticks (3.0 s): ceiling stays frozen, both door slabs reopen to 0 (visual + collider agree)
      stepLiveTicks(sim, scene.colliders, LIVE, STILL, 181);
      scene.syncFromMechanisms(sim.state.mechanisms);
      expect(sim.state.mechanisms.keyRoomCeilingDropM).toBeCloseTo(ceilingDropAtJam, 6);
      expect(sim.state.mechanisms.keyRoomDoorDropProgress).toBe(0);
      expect(exitDoorMesh.position.y).toBeCloseTo(KEYROOM_DOORS.exit.openCenterY, 4);
      const openProbe = resolveHorizontalCollision(
        0,
        sim.state.walker.y,
        KEYROOM_DOORS.exit.z,
        LIVE.bodyWidthM * 0.5,
        LIVE.eyeHeightM,
        scene.colliders,
      );
      expect(openProbe.collidedWith).toEqual([]);

      // 10. Walk straight through the reopened far entrance (z = -70.15) into Area 7 (Gallery of Kings)
      expect(walkLiveTo(sim, scene, 0, -69.5, 0.25, true)).toBe(true);
      expect(walkLiveTo(sim, scene, 0, -71.0, 0.25, true)).toBe(true);
      expect(sim.state.walker.z).toBeLessThanOrEqual(-70.75);
      expect(sim.state.areaId).toBe('7');
      expect(sim.state.danger.setBackCount).toBe(0);

      console.log(
        `AREA6_KEYROOM_TELEMETRY keyTakenTick=${keyTakenTick} jamTick=${jamTick} ` +
          `ceilingDropM=${ceilingDropAtJam.toFixed(3)} galleryEntryTick=${sim.state.tick} ` +
          `pos=[${sim.state.walker.x.toFixed(3)},${sim.state.walker.y.toFixed(3)},${sim.state.walker.z.toFixed(3)}] ` +
          `area=${sim.state.areaId} setBacks=${sim.state.danger.setBackCount}`,
      );
    } finally {
      scene.dispose();
    }
  });

  it('enforces Area 6 room bounds, gear reach, and prybar requirement (explicitly seeded boundary poses)', () => {
    const sim = new WalkSimulation(1, LIVE.tickHz);
    const scene = new BlockoutScene(1);
    try {
      // 1. Seeded on Area 5 far ledge [0, -65.0] (outside KEYROOM_BOUNDS): cannot snatch pedestal key
      sim.state.walker.x = 0;
      sim.state.walker.z = -65.0;
      sim.state.walker.y = floorHeightAt(0, -65.0);
      sim.state.areaId = '5';
      expect(interactLive(sim, LIVE).action).toBe('none');
      expect(sim.state.mechanisms.keyTaken).toBe(false);

      // 2. Seeded inside Area 6 at [-0.5, -67.2] WITHOUT prybar: takes key -> trap triggers,
      //    out-of-reach at [0.8, -67.5] returns none, in-reach at [-1.9, -68.8] returns jam_gears_blocked
      sim.state.walker.x = -0.5;
      sim.state.walker.z = -67.2;
      sim.state.walker.y = floorHeightAt(-0.5, -67.2);
      sim.state.areaId = '6';
      expect(interactLive(sim, LIVE).action).toBe('pickup');
      expect(sim.state.mechanisms.keyRoomTrapActive).toBe(true);

      sim.state.walker.x = 0.8;
      sim.state.walker.z = -67.5;
      expect(interactLive(sim, LIVE).action).toBe('none');

      sim.state.walker.x = -1.9;
      sim.state.walker.z = -68.8;
      expect(interactLive(sim, LIVE).action).toBe('jam_gears_blocked');
      expect(sim.state.mechanisms.keyRoomGearsJammed).toBe(false);
    } finally {
      scene.dispose();
    }
  });
});
