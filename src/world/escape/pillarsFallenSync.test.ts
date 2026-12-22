import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { buildEscapeUnit } from './index';
import { BlockoutScene } from '../../scenes/blockout';
import { resolveHorizontalCollision } from '../../scenes/colliders';
import {
  createInitialMechanismState,
  resetEscapeRoomAfterSetBack,
  stepMechanisms,
} from '../../scenes/mechanisms';
import { WalkSimulation } from '../../walk/simulation';
import { liveNumbers, stepLiveTicks } from '../../walk/live-step';

const showcaseConfig = JSON.parse(
  readFileSync(new URL('../../../config/showcase.json', import.meta.url), 'utf8'),
);
const nums = liveNumbers(showcaseConfig);

describe('Hall of Pillars escape fallen columns sync (Ruling 538mb)', () => {
  it('syncs fallen pillar meshes to setPillarsFallen(0..3) and keeps them hidden for standalone stills', () => {
    const unit = buildEscapeUnit({ seed: 7, tier: 'rough', initialProgress: 0.5, initialActive: true });
    const cols = [0, 1, 2].map((i) => unit.group.getObjectByName(`escape_fallen_pillar_${i}`));
    for (const c of cols) {
      expect(c).toBeTruthy();
      expect(c?.visible).toBe(false);
    }

    unit.setPillarsFallen?.(0);
    expect(cols.map((c) => c?.visible)).toEqual([false, false, false]);

    unit.setPillarsFallen?.(1);
    expect(cols.map((c) => c?.visible)).toEqual([true, false, false]);

    unit.setPillarsFallen?.(2);
    expect(cols.map((c) => c?.visible)).toEqual([true, true, false]);

    unit.setPillarsFallen?.(3);
    expect(cols.map((c) => c?.visible)).toEqual([true, true, true]);

    // Set-back reset hides all 3 again
    unit.setPillarsFallen?.(0);
    expect(cols.map((c) => c?.visible)).toEqual([false, false, false]);

    // Standalone still mode (null) keeps them hidden
    unit.setPillarsFallen?.(null);
    expect(cols.map((c) => c?.visible)).toEqual([false, false, false]);

    unit.dispose();
  });

  it('syncs BlockoutScene fallen pillar meshes and Area 4 column colliders to m.escapePillarsFallen while keeping centre line clear', () => {
    const scene = new BlockoutScene(7);
    const m = createInitialMechanismState(7);
    const colNames = ['Column, left 3', 'Column, right 2', 'Column, left 1'];
    const colColliders = colNames.map((name) => {
      const c = scene.colliders.find((x) => x.areaId === '4' && x.name === name);
      expect(c).toBeDefined();
      return c!;
    });
    const colMeshes = [0, 1, 2].map((i) =>
      scene.escapeUnit.group.getObjectByName(`escape_fallen_pillar_${i}`),
    );

    // Way in: all 3 colliders stand upright at their layout cylinders and fallen meshes stay hidden
    scene.syncFromMechanisms(m, []);
    expect(colColliders.map((c) => c.shape)).toEqual(['cylinder', 'cylinder', 'cylinder']);
    expect(colMeshes.map((o) => o?.visible)).toEqual([false, false, false]);

    // Escape begins in Hall of Pillars before first trigger (z = -52)
    m.escapeActive = true;
    m.escapeFurthestRoom = 'pillars';
    stepMechanisms(m, 0.1, 0, [0, -3.5, -52.0], true, false);
    expect(m.escapePillarsFallen).toBe(0);
    scene.syncFromMechanisms(m, []);
    expect(colColliders.map((c) => c.shape)).toEqual(['cylinder', 'cylinder', 'cylinder']);
    expect(colMeshes.map((o) => o?.visible)).toEqual([false, false, false]);

    // Pass trigger 1 (z = -49.5) -> Column, left 3 falls
    stepMechanisms(m, 0.1, 0.2, [0, -3.5, -49.4], true, false);
    expect(m.escapePillarsFallen).toBe(1);
    scene.syncFromMechanisms(m, []);
    expect(colColliders.map((c) => c.shape)).toEqual(['box', 'cylinder', 'cylinder']);
    expect(colMeshes.map((o) => o?.visible)).toEqual([true, false, false]);

    // Pass trigger 2 (z = -43.5) -> Column, right 2 falls
    stepMechanisms(m, 0.1, 0.3, [0, -3.5, -43.4], true, false);
    expect(m.escapePillarsFallen).toBe(2);
    scene.syncFromMechanisms(m, []);
    expect(colColliders.map((c) => c.shape)).toEqual(['box', 'box', 'cylinder']);
    expect(colMeshes.map((o) => o?.visible)).toEqual([true, true, false]);

    // Pass trigger 3 (z = -36.5) -> Column, left 1 falls
    stepMechanisms(m, 0.1, 0.4, [0, -3.5, -36.4], true, false);
    expect(m.escapePillarsFallen).toBe(3);
    scene.syncFromMechanisms(m, []);
    expect(colColliders.map((c) => c.shape)).toEqual(['box', 'box', 'box']);
    expect(colMeshes.map((o) => o?.visible)).toEqual([true, true, true]);

    // Centre line stays completely passable across all 3 fallen column z bands
    for (const z of [-40.2, -34.7, -29.8]) {
      const centerStep = resolveHorizontalCollision(
        0,
        -3.5,
        z,
        0.2,
        1.65,
        scene.colliders,
      );
      expect(centerStep.x).toBeCloseTo(0, 4);
      expect(centerStep.z).toBeCloseTo(z, 4);
      expect(centerStep.collidedWith).toEqual([]);
    }

    // Walking off centre line into fallen Column, left 3 at [-2.0, -40.2] is physically blocked
    const blocked = resolveHorizontalCollision(
      -2.0,
      -3.5,
      -40.2,
      0.2,
      1.65,
      scene.colliders,
    );
    expect(blocked.x).toBeGreaterThanOrEqual(-1.26);
    expect(blocked.collidedWith).toContain('Column, left 3');

    // sb_escape_pillars reset restores all 3 colliders to standing cylinders and hides all 3 fallen meshes
    resetEscapeRoomAfterSetBack(m, 'pillars');
    expect(m.escapePillarsFallen).toBe(0);
    scene.syncFromMechanisms(m, []);
    expect(colColliders.map((c) => c.shape)).toEqual(['cylinder', 'cylinder', 'cylinder']);
    expect(colColliders[0].centre).toEqual([-3.9, 1.25, -42.5]);
    expect(colMeshes.map((o) => o?.visible)).toEqual([false, false, false]);

    scene.dispose();
  });

  it('hand-driven live-step proof: draws all 3 fallen columns, blocks desktop + headset veer into [-2.0, -40.2], and resets cleanly on sb_escape_pillars', () => {
    const scene = new BlockoutScene(showcaseConfig.seed);
    const colNames = ['Column, left 3', 'Column, right 2', 'Column, left 1'];
    const colColliders = colNames.map((name) => {
      const c = scene.colliders.find((x) => x.areaId === '4' && x.name === name);
      expect(c).toBeDefined();
      return c!;
    });
    const colMeshes = [0, 1, 2].map((i) =>
      scene.escapeUnit.group.getObjectByName(`escape_fallen_pillar_${i}`),
    );

    const startPillarsEscape = (): WalkSimulation => {
      const sim = new WalkSimulation(showcaseConfig.seed);
      const s = sim.state;
      s.stateId = 'escape_pillars_start';
      s.areaId = '4';
      s.walker.x = 0;
      s.walker.y = -3.5;
      s.walker.z = -53.0;
      s.walker.eyeY = -3.5 + nums.eyeHeightM;
      s.walker.yaw = Math.PI; // facing +z toward Area 3 ramp
      s.tools.inventory.mask.location = 'main_hand';
      s.mechanisms.pillarsFarDoorOpenProgress = 1;
      s.mechanisms.escapeActive = true;
      s.mechanisms.escapeFurthestRoom = 'pillars';
      s.mechanisms.escapeBridgeSegmentsBroken = 5;
      s.mechanisms.escapePillarsFallen = 0;
      scene.syncFromMechanisms(s.mechanisms, []);
      return sim;
    };

    // 1. Clean hand-driven run down the centre line (desktop forward + run): 0 hits, 3 fallen columns drawn & solid
    {
      const sim = startPillarsEscape();
      const seenCounts = new Set<number>([sim.state.mechanisms.escapePillarsFallen]);
      let guard = 0;
      while (sim.state.walker.z < -28.0 && guard < 1200) {
        stepLiveTicks(
          sim,
          scene.colliders,
          nums,
          { forward: 1, right: 0, turn: 0, run: true },
          1,
          () => scene.syncFromMechanisms(sim.state.mechanisms, []),
        );
        seenCounts.add(sim.state.mechanisms.escapePillarsFallen);
        guard++;
      }
      expect(sim.state.walker.z).toBeGreaterThanOrEqual(-28.0);
      expect([...seenCounts].sort()).toEqual([0, 1, 2, 3]);
      expect(sim.state.danger.fallingPieceHits).toHaveLength(0);
      expect(sim.state.danger.setBackCount).toBe(0);
      expect(colMeshes.map((o) => o?.visible)).toEqual([true, true, true]);
      expect(colColliders.map((c) => c.shape)).toEqual(['box', 'box', 'box']);
    }

    // 2. Hand-driven veer into fallen Column, left 3 at [-2.0, -40.2]: physically stopped on desktop keys AND headset headShift
    {
      const sim = startPillarsEscape();
      // Run straight forward along centre line until z reaches -40.2 (past trigger 1 at -49.5)
      while (sim.state.walker.z < -40.2) {
        stepLiveTicks(
          sim,
          scene.colliders,
          nums,
          { forward: 1, right: 0, turn: 0, run: true },
          1,
          () => scene.syncFromMechanisms(sim.state.mechanisms, []),
        );
      }
      expect(sim.state.mechanisms.escapePillarsFallen).toBeGreaterThanOrEqual(1);
      expect(colMeshes[0]?.visible).toBe(true);
      expect(colColliders[0].shape).toBe('box');

      // Desktop strafe toward -x (right: 1 when yaw = Math.PI moves in -x) for 180 ticks (3 s)
      stepLiveTicks(
        sim,
        scene.colliders,
        nums,
        { forward: 0, right: 1, turn: 0, run: true },
        180,
        () => scene.syncFromMechanisms(sim.state.mechanisms, []),
      );
      expect(sim.state.walker.x).toBeGreaterThanOrEqual(-1.26);
      expect(sim.state.danger.fallingPieceHits).toHaveLength(0);

      // Headset tracked headShift pushing further into -x is also stopped by the solid column
      stepLiveTicks(
        sim,
        scene.colliders,
        nums,
        { forward: 0, right: 0, turn: 0, run: false, headShift: [-0.4, 0] },
        1,
        () => scene.syncFromMechanisms(sim.state.mechanisms, []),
      );
      expect(sim.state.walker.x).toBeGreaterThanOrEqual(-1.26);
      expect(sim.state.danger.fallingPieceHits).toHaveLength(0);
    }

    // 3a. Hand-driven set-back on falling-column strike (walker overlapping fallen column landing zone)
    {
      const sim = startPillarsEscape();
      while (sim.state.walker.z < -49.0) {
        stepLiveTicks(
          sim,
          scene.colliders,
          nums,
          { forward: 1, right: 0, turn: 0, run: true },
          1,
          () => scene.syncFromMechanisms(sim.state.mechanisms, []),
        );
      }
      expect(sim.state.mechanisms.escapePillarsFallen).toBe(1);
      // Place walker directly inside column_left_3 landing footprint and step one live tick
      sim.state.walker.x = -2.0;
      sim.state.walker.z = -40.2;
      stepLiveTicks(
        sim,
        scene.colliders,
        nums,
        { forward: 0, right: 0, turn: 0, run: false },
        1,
        () => scene.syncFromMechanisms(sim.state.mechanisms, []),
      );
      expect(sim.state.danger.lastSetBack?.id).toBe('sb_escape_pillars');
      expect(sim.state.walker.x).toBeCloseTo(0, 4);
      expect(sim.state.walker.z).toBeCloseTo(-53.0, 4);
      expect(sim.state.mechanisms.escapePillarsFallen).toBe(0);
      expect(colMeshes.map((o) => o?.visible)).toEqual([false, false, false]);
      expect(colColliders.map((c) => c.shape)).toEqual(['cylinder', 'cylinder', 'cylinder']);
    }

    // 3b. Hand-driven stall in Hall of Pillars triggers sb_escape_pillars via rising sand and resets columns
    {
      const sim = startPillarsEscape();
      while (sim.state.walker.z < -43.0) {
        stepLiveTicks(
          sim,
          scene.colliders,
          nums,
          { forward: 1, right: 0, turn: 0, run: true },
          1,
          () => scene.syncFromMechanisms(sim.state.mechanisms, []),
        );
      }
      expect(sim.state.mechanisms.escapePillarsFallen).toBe(2);
      expect(colMeshes.map((o) => o?.visible)).toEqual([true, true, false]);

      // Stop moving (all keys released) until rising sand catches the walker (~19.4 s)
      let stallTicks = 0;
      while (sim.state.danger.setBackCount === 0 && stallTicks < 1800) {
        stepLiveTicks(
          sim,
          scene.colliders,
          nums,
          { forward: 0, right: 0, turn: 0, run: false },
          1,
          () => scene.syncFromMechanisms(sim.state.mechanisms, []),
        );
        stallTicks++;
      }
      expect(sim.state.danger.lastSetBack?.id).toBe('sb_escape_pillars');
      expect(sim.state.walker.z).toBeCloseTo(-53.0, 4);
      expect(sim.state.mechanisms.escapePillarsFallen).toBe(0);
      expect(colMeshes.map((o) => o?.visible)).toEqual([false, false, false]);
      expect(colColliders.map((c) => c.shape)).toEqual(['cylinder', 'cylinder', 'cylinder']);
    }

    scene.dispose();
  });
});
