import { describe, expect, it } from 'vitest';
import {
  ACTIVE_FILM_SHOT_ID,
  ALL_WIRED_SHOT_IDS,
  KNOWN_CAMERA_SHOT_WIRING,
  PROPOSED_CAMERA_SHOT_IDS,
  PROPOSED_CAMERA_SHOT_WIRING,
  SHOT_TOOL_SEEDS,
  WIRED_KNOWN_CAMERA_SHOT_IDS,
  computeFilmInfo,
  computeFilmState,
  requireFilmToolSeed,
} from './filmRunner';
import {
  FILM_SHOT_TABLE,
  FILM_SHOT_TABLE_TOTAL_FRAMES,
  getFilmShotRow,
  validateFilmLimits,
} from './filmShotTable';

describe('Phase 6 film shot table, Hands T164 tool seeds, and kit limits (Turn 477 follow-up)', () => {
  it('enforces kit limits: 180 s max, 30 fps, 9 moments, 0 gaps/overlaps', () => {
    const limits = validateFilmLimits();
    expect(limits.passed).toBe(true);
    expect(limits.errors).toEqual([]);
    expect(limits.maxSeconds).toBe(180);
    expect(limits.bodySecondsLimit).toBe(165);
    expect(limits.bodySecondsActual).toBe(164);
    expect(limits.maxWithPromptSeconds).toBe(179);
    expect(limits.fps).toBe(30);
    expect(limits.ticksPerFrame).toBe(2);
    expect(limits.momentCount).toBe(9);
    expect(limits.wiredKnownCameraCount).toBe(23);
    expect(limits.proposedCameraCount).toBe(9);
    expect(limits.readyCount).toBe(23);
    expect(limits.proposedRenderableCount).toBe(9);
    expect(limits.heldHandsCount).toBe(0);
    expect(FILM_SHOT_TABLE.length).toBe(32);
    expect(FILM_SHOT_TABLE_TOTAL_FRAMES).toBe(4920);
  });

  it('wires 23 known-camera shots + 9 proposals and fails if any hands shot lacks a tool seed', () => {
    expect(WIRED_KNOWN_CAMERA_SHOT_IDS.length).toBe(23);
    expect(PROPOSED_CAMERA_SHOT_IDS.length).toBe(9);
    expect(ALL_WIRED_SHOT_IDS.length).toBe(32);

    // Must fail if a shot attempts to mount hands without a per-shot tool seed:
    expect(() =>
      requireFilmToolSeed({ shotId: 'unseeded-hands-shot', handsInFrame: true, toolSeed: null }),
    ).toThrow(/mounts hands without a per-shot tool seed/);

    for (const id of ALL_WIRED_SHOT_IDS) {
      const row = getFilmShotRow(id);
      const isProp = Boolean(PROPOSED_CAMERA_SHOT_WIRING[id]);
      expect(isProp ? PROPOSED_CAMERA_SHOT_WIRING[id] : KNOWN_CAMERA_SHOT_WIRING[id]).toBeDefined();
      const s0 = computeFilmState(0, id);
      const sLast = computeFilmState(row.frames - 1, id);
      expect(s0.tick).toBe(0);
      expect(sLast.tick).toBe((row.frames - 1) * 2);
      expect(s0.status).toBe(row.status);
      expect(s0.cameraProposal).toBe(isProp);
      if (s0.handsInFrame) {
        expect(s0.toolSeed).not.toBeNull();
        expect(requireFilmToolSeed(s0)).toEqual(SHOT_TOOL_SEEDS[id]);
      } else {
        expect(s0.toolSeed).toBeNull();
      }
    }

    // Exact Turn 477 per-shot seeds for the 7 hands proposal shots:
    expect(SHOT_TOOL_SEEDS['m1-s2']).toEqual({
      torch: { location: 'other_hand', lit: false },
      prybar: { location: 'camp_crate' },
      disc: { location: 'camp_crate' },
      torchHolderId: null,
    });
    expect(SHOT_TOOL_SEEDS['m1-s3']).toEqual({
      torch: { location: 'other_hand', lit: false },
      prybar: { location: 'main_hand' },
      disc: { location: 'camp_crate' },
      torchHolderId: null,
    });
    expect(SHOT_TOOL_SEEDS['m1-s4']).toEqual({
      torch: { location: 'rides_at', lit: false },
      prybar: { location: 'rides_at' },
      disc: { location: 'main_hand' },
      torchHolderId: null,
    });
    for (const id of ['m7-s2', 'm7-s6', 'm7-s7'] as const) {
      expect(SHOT_TOOL_SEEDS[id]).toEqual({
        torch: { location: 'other_hand', lit: true },
        prybar: { location: 'main_hand' },
        disc: { location: 'rides_at' },
        torchHolderId: null,
      });
    }
    expect(SHOT_TOOL_SEEDS['m8-s4']).toEqual({
      torch: { location: 'rides_at', lit: true },
      prybar: { location: 'rides_at' },
      disc: { location: 'rides_at' },
      mask: { location: 'main_hand' },
      torchHolderId: 'holder_sarcophagus',
    });
  });

  it('returns closed-form stateless filmState(n) independent of call order across known and proposed shots', () => {
    const info = computeFilmInfo(30);
    expect(info.built).toBe(true);
    expect(info.activeShotId).toBe(ACTIVE_FILM_SHOT_ID);
    expect(info.wiredShotIds.length).toBe(32);

    for (const shotId of ['m1-s1', 'm6-s2', 'm8-s2', 'm9-s3', ...PROPOSED_CAMERA_SHOT_IDS]) {
      const row = getFilmShotRow(shotId);
      const last = row.frames - 1;
      const asc = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, last];
      const shuf = [last, 25, 0, 45, 10, 35, 50, 5, 30, 40, 15, 20];
      const ascStates = asc.map((n) => computeFilmState(n, shotId));
      const shufMap = new Map(shuf.map((n) => [n, computeFilmState(n, shotId)]));
      for (let i = 0; i < asc.length; i++) {
        expect(shufMap.get(asc[i])).toEqual(ascStates[i]);
      }
    }
  });
});
