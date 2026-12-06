// Deterministic regression & instrumented source-level simulated walk for Area 4
// (Hall of Pillars) live mirror/sun-seal puzzle and live door visual-collider sync.
//
// State exposure is explicitly separated:
// - Tests 1–3 use explicitly seeded Area 4 poses to isolate reach, order, beam/door progression,
//   drawn-vs-collider agreement, and unchanged neighbours.
// - Test 4 is an unbroken, zero-seeded instrumented simulated walk from tick 0 at Area 1 Dig Camp
//   through Area 2 Tomb Front, Area 3 Entry Ramp, Area 4 Hall of Pillars (all 4 mirrors + sun beam
//   + far door), crossing cleanly into Area 5.

import { describe, expect, it } from 'vitest';
import { Box3, Vector3 } from 'three';
import showcaseConfig from '../../../config/showcase.json';
import { BlockoutScene } from '../../scenes/blockout';
import { floorHeightAt, resolveHorizontalCollision } from '../../scenes/colliders';
import { WalkSimulation } from '../../walk/simulation';
import {
  interactLive,
  liveNumbers,
  PILLARS_MIRROR_DESKTOP_REACH_M,
  PILLARS_MIRROR_HAND_REACH_M,
  stepLiveTicks,
  type LiveMoveInput,
} from '../../walk/live-step';
import { PILLARS_FAR_DOOR, PILLARS_MIRRORS, PILLARS_OPENINGS } from './spec';

const LIVE = liveNumbers(showcaseConfig);
const STILL: LiveMoveInput = { forward: 0, right: 0, turn: 0, run: false };

function normAngle(a: number): number {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

function makeSeededArea4(x: number, z: number): { sim: WalkSimulation; scene: BlockoutScene } {
  const sim = new WalkSimulation(1, LIVE.tickHz);
  const scene = new BlockoutScene(1);
  sim.state.walker.x = x;
  sim.state.walker.z = z;
  sim.state.walker.y = floorHeightAt(x, z);
  sim.state.walker.eyeY = sim.state.walker.y + LIVE.eyeHeightM;
  sim.state.areaId = '4';
  scene.syncFromMechanisms(sim.state.mechanisms);
  return { sim, scene };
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

describe('Area 4 live mirror/sun-seal puzzle and door visual-collider sync', () => {
  it('blocks out-of-reach, out-of-room, and out-of-order mirror interactions (seeded Area 4 poses)', () => {
    const { sim, scene } = makeSeededArea4(0, PILLARS_MIRRORS[0].centre[2]);
    try {
      // 1. Standing on aisle centreline x=0 opposite Mirror 0: dist = 2.0 m > 1.8 m desktop reach
      expect(Math.abs(PILLARS_MIRRORS[0].centre[0] - 0)).toBeGreaterThan(PILLARS_MIRROR_DESKTOP_REACH_M);
      expect(interactLive(sim, LIVE).action).toBe('none');

      // 2. Standing at Area 4 far door [0, -52.0]
      sim.state.walker.x = 0;
      sim.state.walker.z = -52.0;
      expect(interactLive(sim, LIVE).action).toBe('none');

      // 3. Standing right next to Mirror 1, 2, or 3 out of order before Mirror 0 is aligned
      for (const idx of [1, 2, 3]) {
        const m = PILLARS_MIRRORS[idx];
        sim.state.walker.x = m.centre[0] > 0 ? m.centre[0] - 0.7 : m.centre[0] + 0.7;
        sim.state.walker.z = m.centre[2];
        expect(interactLive(sim, LIVE).action).toBe('none');
      }

      // 4. Standing outside Area 4 bounds (Area 3 ramp foot & Area 4a treasury side room)
      sim.state.walker.x = 0;
      sim.state.walker.z = -27.5;
      sim.state.areaId = '3';
      expect(interactLive(sim, LIVE).action).toBe('none');

      sim.state.walker.x = 5.4;
      sim.state.walker.z = -39.75;
      sim.state.areaId = '4a';
      expect(interactLive(sim, LIVE).action).toBe('none');

      // 5. Tracked hand outside PILLARS_MIRROR_HAND_REACH_M (0.65 m) from Mirror 0 fails
      sim.state.walker.x = 1.2;
      sim.state.walker.z = PILLARS_MIRRORS[0].centre[2];
      sim.state.areaId = '4';
      const farHand = {
        hand: 'main' as const,
        at: [
          PILLARS_MIRRORS[0].centre[0] - (PILLARS_MIRROR_HAND_REACH_M + 0.25),
          PILLARS_MIRRORS[0].centre[1],
          PILLARS_MIRRORS[0].centre[2],
        ] as [number, number, number],
      };
      expect(interactLive(sim, LIVE, farHand).action).toBe('none');

      expect(sim.state.mechanisms.mirrorsAligned).toEqual([false, false, false, false]);
      expect(sim.state.mechanisms.sunBeamHitsSeal).toBe(false);
      expect(sim.state.mechanisms.pillarsFarDoorOpenProgress).toBe(0);
    } finally {
      scene.dispose();
    }
  });

  it('aligns all 4 mirrors in order, progresses sun beam and far door over 3.0 s, and keeps collider + drawn door in agreement', () => {
    const { sim, scene } = makeSeededArea4(1.3, PILLARS_MIRRORS[0].centre[2]);
    try {
      const zDoor = PILLARS_OPENINGS.farDoor.centre[2];
      const radius = LIVE.bodyWidthM * 0.5;
      const height = LIVE.eyeHeightM;
      const floor = floorHeightAt(0, zDoor);
      const bodyAtDoor = new Box3(
        new Vector3(-radius, floor, zDoor - radius),
        new Vector3(radius, floor + height, zDoor + radius),
      );
      const leftPivot = scene.pillarsUnit.group.getObjectByName('pillars_far_door_left_pivot')!;
      const rightPivot = scene.pillarsUnit.group.getObjectByName('pillars_far_door_right_pivot')!;
      const beamMesh = scene.pillarsUnit.group.getObjectByName('pillars_mirror_beams')!;
      const farDoorColliders = scene.colliders.filter((c) => c.areaId === '4' && /^Far door leaf/i.test(c.name));
      expect(farDoorColliders.length).toBe(2);

      // Initially closed: beam hidden, drawn leaves block body, colliders active
      expect(beamMesh.visible).toBe(false);
      expect(leftPivot.position.x).toBeCloseTo(PILLARS_FAR_DOOR.leafLeftCentre[0], 5);
      expect(rightPivot.position.x).toBeCloseTo(PILLARS_FAR_DOOR.leafRightCentre[0], 5);
      expect(farDoorColliders.every((c) => c.active)).toBe(true);
      expect(new Box3().setFromObject(leftPivot).intersectsBox(bodyAtDoor)).toBe(true);

      // Align mirrors 0, 1, 2 in order: beam stays off and door stays closed until mirror 3
      for (let i = 0; i < 3; i++) {
        const m = PILLARS_MIRRORS[i];
        sim.state.walker.x = m.centre[0] > 0 ? m.centre[0] - 0.8 : m.centre[0] + 0.8;
        sim.state.walker.z = m.centre[2];
        const r = interactLive(sim, LIVE);
        expect(r.action).toBe('align_mirror');
        expect(sim.state.mechanisms.mirrorsAligned[i]).toBe(true);
        expect(sim.state.mechanisms.sunBeamHitsSeal).toBe(false);
        expect(sim.state.mechanisms.pillarsFarDoorOpenProgress).toBe(0);
        scene.syncFromMechanisms(sim.state.mechanisms);
        expect(beamMesh.visible).toBe(false);
        expect(farDoorColliders.every((c) => c.active)).toBe(true);
      }

      // Align mirror 3 (4/4): beam turns on immediately via syncFromMechanisms() (no blockout.step needed)
      const m3 = PILLARS_MIRRORS[3];
      sim.state.walker.x = m3.centre[0] - 0.8;
      sim.state.walker.z = m3.centre[2];
      const r3 = interactLive(sim, LIVE);
      expect(r3.action).toBe('align_mirror');
      expect(sim.state.mechanisms.mirrorsAligned).toEqual([true, true, true, true]);
      expect(sim.state.mechanisms.sunBeamHitsSeal).toBe(true);
      expect(sim.state.stateId).toBe('pillars_mirrors_aligned');
      scene.syncFromMechanisms(sim.state.mechanisms);
      expect(beamMesh.visible).toBe(true);

      // Mid-progression at 1.5 s (90 ticks): progress ~0.50, leaves slid 0.70 m each, collider still active (<0.85)
      stepLiveTicks(sim, scene.colliders, LIVE, STILL, 90);
      scene.syncFromMechanisms(sim.state.mechanisms);
      expect(sim.state.mechanisms.pillarsFarDoorOpenProgress).toBeCloseTo(0.5, 2);
      expect(leftPivot.position.x).toBeCloseTo(PILLARS_FAR_DOOR.leafLeftCentre[0] - 0.7, 2);
      expect(rightPivot.position.x).toBeCloseTo(PILLARS_FAR_DOOR.leafRightCentre[0] + 0.7, 2);
      expect(farDoorColliders.every((c) => c.active)).toBe(true);

      // Full opening at 3.0 s (91 more ticks = 181 total to clear fp epsilon): progress === 1.0, leaves slid 1.4 m, colliders inactive, body clears both
      stepLiveTicks(sim, scene.colliders, LIVE, STILL, 91);
      scene.syncFromMechanisms(sim.state.mechanisms);
      expect(sim.state.mechanisms.pillarsFarDoorOpenProgress).toBe(1);
      expect(leftPivot.position.x).toBeCloseTo(PILLARS_FAR_DOOR.leafLeftCentre[0] - PILLARS_FAR_DOOR.slideDistanceM, 5);
      expect(rightPivot.position.x).toBeCloseTo(PILLARS_FAR_DOOR.leafRightCentre[0] + PILLARS_FAR_DOOR.slideDistanceM, 5);
      expect(farDoorColliders.every((c) => !c.active)).toBe(true);
      expect(new Box3().setFromObject(leftPivot).intersectsBox(bodyAtDoor)).toBe(false);
      expect(new Box3().setFromObject(rightPivot).intersectsBox(bodyAtDoor)).toBe(false);
      expect(resolveHorizontalCollision(0, floor, zDoor, radius, height, scene.colliders).collidedWith).toEqual([]);
    } finally {
      scene.dispose();
    }
  });

  it('leaves neighbouring areas (Area 3 ramp, Area 4a treasury, Area 5 bridge) completely unchanged', () => {
    const { sim, scene } = makeSeededArea4(1.3, PILLARS_MIRRORS[0].centre[2]);
    try {
      const bladeCentresBefore = scene.colliders
        .filter((c) => c.areaId === '5' && /Bronze blade/i.test(c.name))
        .map((c) => [...c.centre]);

      for (const m of PILLARS_MIRRORS) {
        sim.state.walker.x = m.centre[0] > 0 ? m.centre[0] - 0.8 : m.centre[0] + 0.8;
        sim.state.walker.z = m.centre[2];
        expect(interactLive(sim, LIVE).action).toBe('align_mirror');
      }
      stepLiveTicks(sim, scene.colliders, LIVE, STILL, 180);
      scene.syncFromMechanisms(sim.state.mechanisms);

      // Area 3 ramp untouched
      expect(sim.state.mechanisms.rampBrazierLit).toBe(false);
      expect(sim.state.mechanisms.dartStonePressed).toBe(false);
      // Area 4a treasury untouched
      expect(sim.state.mechanisms.treasuryChestOpened).toBe(false);
      expect(sim.state.mechanisms.treasuryJewelTaken).toBe(false);
      expect(sim.state.mechanisms.treasuryWallBrushed).toBe(false);
      // Area 5 bridge untouched (no bridge collision or Area 5 live logic in this patch)
      expect(sim.state.mechanisms.bridgeChainPulled).toBe(false);
      expect(sim.state.mechanisms.bridgeSwingProgress).toBe(0);
      expect(sim.state.mechanisms.bridgeOilBasinLit).toBe(false);
      const bladeCentresAfter = scene.colliders
        .filter((c) => c.areaId === '5' && /Bronze blade/i.test(c.name))
        .map((c) => [...c.centre]);
      expect(bladeCentresAfter).toEqual(bladeCentresBefore);
    } finally {
      scene.dispose();
    }
  });

  it('instrumented source-level simulated walk (zero seeded state): reaches Area 5 from tick 0 at Area 1 Camp via ordinary live steps', () => {
    const sim = new WalkSimulation(1, LIVE.tickHz);
    const scene = new BlockoutScene(1);
    try {
      scene.syncFromMechanisms(sim.state.mechanisms);
      expect(sim.state.tick).toBe(0);
      expect(sim.state.areaId).toBe('1');

      // 1. Area 1 Camp: walk to open crate, pick up torch/disc/prybar, light torch at oil lamp
      expect(walkLiveTo(sim, scene, 22.99, 54.95, 0.7)).toBe(true);
      expect(interactLive(sim, LIVE).action).toBe('pickup');
      expect(interactLive(sim, LIVE).action).toBe('pickup');
      expect(interactLive(sim, LIVE).action).toBe('pickup');
      expect(walkLiveTo(sim, scene, 24.36, 53.0, 0.9)).toBe(true);
      expect(interactLive(sim, LIVE).action).toBe('light_torch');
      expect(sim.state.tools.inventory.torch.lit).toBe(true);

      // 2. Area 2 Canyon & Tomb Front: walk to door seal, open with KeyE, wait 8 s (480 ticks) for slab
      for (const [wx, wz] of [[18, 46], [10, 36], [4.5, 28.5], [0, 22], [0, 10], [0, 1.8]] as const) {
        expect(walkLiveTo(sim, scene, wx, wz, 1.0)).toBe(true);
      }
      expect(interactLive(sim, LIVE).action).toBe('door_open');
      stepLiveTicks(sim, scene.colliders, LIVE, STILL, 481);
      scene.syncFromMechanisms(sim.state.mechanisms);
      expect(sim.state.mechanisms.tombDoorOpenProgress).toBe(1);
      expect(scene.frontUnit.entrySlab.position.y).toBeCloseTo(scene.refs.tombDoorBaseY - 3.2, 5);

      // 3. Area 3 Entry Ramp -> Area 4 Hall of Pillars
      for (const [wx, wz] of [[0, -2], [-1.1, -8], [-0.5, -18], [0, -28.5]] as const) {
        expect(walkLiveTo(sim, scene, wx, wz, 0.8)).toBe(true);
      }
      expect(sim.state.danger.setBackCount).toBe(0);

      // 4. Area 4 Hall of Pillars: out-of-reach centreline press does nothing
      expect(walkLiveTo(sim, scene, 0, PILLARS_MIRRORS[0].centre[2], 0.5)).toBe(true);
      expect(interactLive(sim, LIVE).action).toBe('none');

      // Walk to each of the 4 bronze mirrors in canonical order and align with interactLive()
      for (let i = 0; i < PILLARS_MIRRORS.length; i++) {
        const m = PILLARS_MIRRORS[i];
        const standX = m.centre[0] > 0 ? m.centre[0] - 0.8 : m.centre[0] + 0.8;
        expect(walkLiveTo(sim, scene, standX, m.centre[2], 0.5)).toBe(true);
        const r = interactLive(sim, LIVE);
        expect(r.action).toBe('align_mirror');
        scene.syncFromMechanisms(sim.state.mechanisms);
      }
      expect(sim.state.mechanisms.sunBeamHitsSeal).toBe(true);

      // Advance 3.0 s (181 ticks) in live ticks so the far door slides fully open
      stepLiveTicks(sim, scene.colliders, LIVE, STILL, 181);
      scene.syncFromMechanisms(sim.state.mechanisms);
      expect(sim.state.mechanisms.pillarsFarDoorOpenProgress).toBe(1);

      // Walk straight through the open Area 4 far door across z = -53.0 into Area 5 near ledge
      expect(walkLiveTo(sim, scene, 0, -54.5, 0.45)).toBe(true);
      expect(sim.state.walker.z).toBeLessThanOrEqual(-54.0);
      expect(sim.state.areaId).toBe('5');
      expect(sim.state.danger.setBackCount).toBe(0);
    } finally {
      scene.dispose();
    }
  });
});
