import { describe, expect, it } from 'vitest';
import config from '../../../config/showcase.json';
import { buildLayoutColliders, floorHeightAt } from '../../scenes/colliders';
import { ESCAPE_FALLEN_KINGS } from '../../scenes/mechanisms';
import { WalkSimulation } from '../../walk/simulation';
import { liveNumbers, stepLiveTicks } from '../../walk/live-step';

describe('Escape fallen kings: hit-box margin and sb_escape_gallery set-back (Ruling 538mh Gap 3)', () => {
  const nums = liveNumbers(config);

  it('brushing against the rotated aisle king solid by desktop keys or headset headShift records 0 false hits and 0 set-backs', () => {
    const activateEscapeColliders = (colliders: ReturnType<typeof buildLayoutColliders>) => {
      for (const c of colliders) {
        if (c.escapeOnly && !/^Heap of boulders where the door was/i.test(c.name)) {
          c.active = true;
        }
      }
    };

    // 1. Desktop keys walking straight into the fallen aisle king from the gallery entry [0, -104.5] toward [-0.5, -100.0]
    {
      const sim = new WalkSimulation(config.seed);
      const s = sim.state;
      const colliders = buildLayoutColliders();
      s.stateId = 'escape_gallery_start';
      s.areaId = '7';
      s.mechanisms.escapeActive = true;
      s.mechanisms.escapeFurthestRoom = 'gallery';
      s.mechanisms.escapeKingsToppled = 2;
      s.walker.x = -0.5;
      s.walker.z = -103.5;
      s.walker.y = floorHeightAt(-0.5, -103.5);
      s.walker.eyeY = s.walker.y + nums.eyeHeightM;
      s.walker.yaw = Math.PI; // forward = +z toward king_fallen_aisle at [0.677, -101.137]
      activateEscapeColliders(colliders);

      stepLiveTicks(sim, colliders, nums, { forward: 1, right: 0, turn: 0, run: true }, 120);

      expect(s.walker.z).toBeGreaterThan(-101.0);
      expect(s.danger.fallingPieceHits).toEqual([]);
      expect(s.danger.setBackCount).toBe(0);
    }

    // 2. Headset headShift pressing directly against the aisle king from [-1.4, -101.137] toward +x
    {
      const sim = new WalkSimulation(config.seed);
      const s = sim.state;
      const colliders = buildLayoutColliders();
      s.stateId = 'escape_gallery_run';
      s.areaId = '7';
      s.mechanisms.escapeActive = true;
      s.mechanisms.escapeFurthestRoom = 'gallery';
      s.mechanisms.escapeKingsToppled = 2;
      s.walker.x = -1.4;
      s.walker.z = -101.137;
      s.walker.y = floorHeightAt(-1.4, -101.137);
      s.walker.eyeY = s.walker.y + nums.eyeHeightM;
      s.walker.yaw = Math.PI;
      activateEscapeColliders(colliders);

      for (let i = 0; i < 20; i++) {
        stepLiveTicks(sim, colliders, nums, {
          forward: 0,
          right: 0,
          turn: 0,
          run: false,
          headShift: [0.08, 0],
        }, 1);
      }

      expect(s.danger.fallingPieceHits).toEqual([]);
      expect(s.danger.setBackCount).toBe(0);
    }
  });

  it('triggers sb_escape_gallery when a walker is hit by either fallen king and resets gallery state cleanly', () => {
    for (const king of ESCAPE_FALLEN_KINGS) {
      const sim = new WalkSimulation(config.seed);
      const s = sim.state;
      const colliders = buildLayoutColliders();
      s.stateId = 'escape_gallery_run';
      s.areaId = '7';
      s.mechanisms.escapeActive = true;
      s.mechanisms.escapeFurthestRoom = 'gallery';
      s.mechanisms.escapeKingsToppled = 2;
      s.mechanisms.maskLifted = true;
      s.tools.inventory.mask.location = 'main_hand';

      s.walker.x = king.landingPos[0];
      s.walker.z = king.landingPos[2];
      s.walker.y = floorHeightAt(king.landingPos[0], king.landingPos[2]);
      s.walker.eyeY = s.walker.y + nums.eyeHeightM;
      s.walker.yaw = Math.PI;

      stepLiveTicks(sim, colliders, nums, { forward: 0, right: 0, turn: 0, run: false }, 1);

      expect(s.danger.fallingPieceHits.some((h) => h.pieceId === king.id), `${king.id} hit should be recorded`).toBe(true);
      expect(s.danger.setBackCount, `${king.id} hit should trigger a set-back`).toBe(1);
      expect(s.danger.lastSetBack?.id).toBe('sb_escape_gallery');
      expect(s.stateId).toBe('escape_gallery_start');
      expect(s.mechanisms.escapeKingsToppled).toBe(0);
      expect(s.walker.x).toBeCloseTo(0, 2);
      expect(s.walker.z).toBeCloseTo(-104.5, 2);
      expect(s.tools.inventory.mask.location).toBe('main_hand');
    }
  });
});
