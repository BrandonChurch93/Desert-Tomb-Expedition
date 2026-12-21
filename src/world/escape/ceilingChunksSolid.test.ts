import { describe, expect, it } from 'vitest';
import config from '../../../config/showcase.json';
import {
  buildLayoutColliders,
  escapeCeilingChunkColliders,
  floorHeightAt,
} from '../../scenes/colliders';
import { ESCAPE_CEILING_CHUNKS } from '../../scenes/mechanisms';
import { WalkSimulation } from '../../walk/simulation';
import { liveNumbers, stepLiveTicks } from '../../walk/live-step';

const EXPECTED_SETBACK_BY_ROOM: Record<string, string> = {
  burial: 'sb_escape_burial',
  gallery: 'sb_escape_gallery',
  pillars: 'sb_escape_pillars',
  ramp: 'sb_escape_ramp',
};

describe('Escape ceiling chunks: solid colliders and set-back on hit (Ruling 538mh Gap 2)', () => {
  const nums = liveNumbers(config);
  const bodyRadius = nums.bodyWidthM * 0.5;

  it('activates each of the 6 ESCAPE_CEILING_CHUNKS colliders only during escape once walkerZ >= triggerWalkerZ', () => {
    expect(escapeCeilingChunkColliders(false, -5)).toHaveLength(0);
    expect(escapeCeilingChunkColliders(true, -112)).toHaveLength(0);
    const allActive = escapeCeilingChunkColliders(true, -5);
    expect(allActive).toHaveLength(ESCAPE_CEILING_CHUNKS.length);
    for (const spec of ESCAPE_CEILING_CHUNKS) {
      expect(allActive.some((c) => c.name === spec.id)).toBe(true);
    }
  });

  it('blocks desktop-key and headset headShift movement into all 6 fallen ceiling chunks with 0 pass-through', () => {
    for (const spec of ESCAPE_CEILING_CHUNKS) {
      // 1. Desktop key veer sideways from centreline x=0 toward chunk.landingPos[0]
      {
        const sim = new WalkSimulation(config.seed);
        const s = sim.state;
        const colliders = buildLayoutColliders();
        s.mechanisms.escapeActive = true;
        s.mechanisms.escapeFurthestRoom = spec.room;
        s.walker.x = 0;
        s.walker.z = spec.landingPos[2];
        s.walker.y = floorHeightAt(0, spec.landingPos[2]);
        s.walker.eyeY = s.walker.y + nums.eyeHeightM;
        s.walker.yaw = Math.PI; // facing +z so right: 1 moves -x and right: -1 moves +x

        const dirRight = spec.landingPos[0] < 0 ? 1 : -1;
        stepLiveTicks(sim, colliders, nums, { forward: 0, right: dirRight, turn: 0, run: true }, 90);

        const activeNow = escapeCeilingChunkColliders(s.mechanisms.escapeActive, s.walker.z);
        expect(activeNow.some((c) => c.name === spec.id), `${spec.id} collider should be active`).toBe(true);

        const nearEdgeX =
          spec.landingPos[0] > 0
            ? spec.landingPos[0] - spec.halfExtentsXZ[0] - bodyRadius
            : spec.landingPos[0] + spec.halfExtentsXZ[0] + bodyRadius;
        if (spec.landingPos[0] > 0) {
          expect(s.walker.x, `${spec.id} desktop veer passed through +x edge`).toBeLessThanOrEqual(nearEdgeX + 0.005);
        } else {
          expect(s.walker.x, `${spec.id} desktop veer passed through -x edge`).toBeGreaterThanOrEqual(nearEdgeX - 0.005);
        }
        expect(s.danger.fallingPieceHits, `${spec.id} desktop brush should not false-trigger hits`).toHaveLength(0);
        expect(s.danger.setBackCount, `${spec.id} desktop brush should not trigger set-back`).toBe(0);
      }

      // 2. Headset physical headShift into the chunk from centreline x=0
      {
        const sim = new WalkSimulation(config.seed);
        const s = sim.state;
        const colliders = buildLayoutColliders();
        s.mechanisms.escapeActive = true;
        s.mechanisms.escapeFurthestRoom = spec.room;
        s.walker.x = 0;
        s.walker.z = spec.landingPos[2];
        s.walker.y = floorHeightAt(0, spec.landingPos[2]);
        s.walker.eyeY = s.walker.y + nums.eyeHeightM;
        s.walker.yaw = Math.PI;

        const stepX = spec.landingPos[0] > 0 ? 0.12 : -0.12;
        for (let i = 0; i < 25; i++) {
          stepLiveTicks(sim, colliders, nums, {
            forward: 0,
            right: 0,
            turn: 0,
            run: false,
            headShift: [stepX, 0],
          }, 1);
        }

        const nearEdgeX =
          spec.landingPos[0] > 0
            ? spec.landingPos[0] - spec.halfExtentsXZ[0] - bodyRadius
            : spec.landingPos[0] + spec.halfExtentsXZ[0] + bodyRadius;
        if (spec.landingPos[0] > 0) {
          expect(s.walker.x, `${spec.id} headset headShift passed through +x edge`).toBeLessThanOrEqual(nearEdgeX + 0.005);
        } else {
          expect(s.walker.x, `${spec.id} headset headShift passed through -x edge`).toBeGreaterThanOrEqual(nearEdgeX - 0.005);
        }
        expect(s.danger.fallingPieceHits, `${spec.id} headset brush should not false-trigger hits`).toHaveLength(0);
        expect(s.danger.setBackCount, `${spec.id} headset brush should not trigger set-back`).toBe(0);
      }
    }
  });

  it('triggers the room escape set-back when a walker is hit by any of the 6 ceiling chunks and resets cleanly', () => {
    for (const spec of ESCAPE_CEILING_CHUNKS) {
      const sim = new WalkSimulation(config.seed);
      const s = sim.state;
      const colliders = buildLayoutColliders();
      s.mechanisms.escapeActive = true;
      s.mechanisms.escapeFurthestRoom = spec.room;
      s.mechanisms.maskLifted = true;
      s.tools.inventory.mask.location = 'main_hand';

      // Place walker at chunk landing footprint with chunk collider inactive (simulating chunk impact on the walker)
      s.walker.x = spec.landingPos[0];
      s.walker.z = spec.landingPos[2];
      s.walker.y = floorHeightAt(spec.landingPos[0], spec.landingPos[2]);
      s.walker.eyeY = s.walker.y + nums.eyeHeightM;
      s.walker.yaw = Math.PI;

      // Single live tick while standing inside the chunk's hit-box triggers the room set-back
      stepLiveTicks(sim, colliders, nums, { forward: 0, right: 0, turn: 0, run: false }, 1);

      const expectedSb = EXPECTED_SETBACK_BY_ROOM[spec.room];
      expect(s.danger.fallingPieceHits.some((h) => h.pieceId === spec.id), `${spec.id} hit should be logged`).toBe(true);
      expect(s.danger.setBackCount, `${spec.id} hit should trigger a set-back`).toBe(1);
      expect(s.danger.lastSetBack?.id, `${spec.id} wrong set-back id`).toBe(expectedSb);
      expect(s.tools.inventory.mask.location, `${spec.id} set-back should keep mask in main_hand`).toBe('main_hand');

      // After set-back, walker is back behind triggerWalkerZ so the chunk collider deactivates
      const afterReset = escapeCeilingChunkColliders(s.mechanisms.escapeActive, s.walker.z);
      expect(afterReset.some((c) => c.name === spec.id), `${spec.id} collider should deactivate after ${expectedSb}`).toBe(false);
    }
  });
});
