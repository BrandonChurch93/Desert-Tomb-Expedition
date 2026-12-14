import { describe, expect, it } from 'vitest';
import {
  ACTIVE_FILM_SHOT_ID,
  ALL_WIRED_SHOT_IDS,
  KNOWN_CAMERA_SHOT_WIRING,
  PROPOSED_CAMERA_SHOT_IDS,
  PROPOSED_CAMERA_SHOT_WIRING,
  WIRED_KNOWN_CAMERA_SHOT_IDS,
  computeFilmInfo,
  computeFilmState,
} from './filmRunner';
import {
  FILM_SHOT_TABLE,
  FILM_SHOT_TABLE_TOTAL_FRAMES,
  getFilmShotRow,
  validateFilmLimits,
} from './filmShotTable';

describe('Phase 6 film shot table, 23 known + 9 proposed cameras, holds, and kit limits (Turn 476)', () => {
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
    expect(limits.readyCount).toBe(3);
    expect(limits.proposedRenderableCount).toBe(2);
    expect(limits.heldHandsCount).toBe(27);
    expect(FILM_SHOT_TABLE.length).toBe(32);
    expect(FILM_SHOT_TABLE_TOTAL_FRAMES).toBe(4920);
  });

  it('wires 23 known-camera shots + 9 proposals only, keeping all 27 hands shots HELD for T164', () => {
    expect(WIRED_KNOWN_CAMERA_SHOT_IDS.length).toBe(23);
    expect(PROPOSED_CAMERA_SHOT_IDS.length).toBe(9);
    expect(ALL_WIRED_SHOT_IDS.length).toBe(32);

    const ready = FILM_SHOT_TABLE.filter((r) => r.status === 'ready');
    const proposedNoHands = FILM_SHOT_TABLE.filter((r) => r.status === 'proposed_camera');
    const heldKnownHands = FILM_SHOT_TABLE.filter((r) => !r.cameraProposal && r.status === 'held_hands_t164');
    const heldProposedHands = FILM_SHOT_TABLE.filter((r) => r.cameraProposal && r.status === 'held_hands_t164');

    expect(ready.map((r) => r.id)).toEqual(['m1-s1', 'm8-s2', 'm9-s3']);
    expect(proposedNoHands.map((r) => r.id)).toEqual(['m7-s3', 'm7-s4']);
    expect(heldKnownHands.length).toBe(20);
    expect(heldProposedHands.length).toBe(7);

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
    }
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
