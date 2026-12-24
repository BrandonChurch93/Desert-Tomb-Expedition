import { describe, expect, it } from 'vitest';
import { BlockoutScene } from './blockout';
import { createInitialMechanismState, SCORPION_FIGHT_POS } from './mechanisms';

/**
 * Job 494zb: the giant scorpion's walk (backing away from a lit torch, walking back to the fight spot) is game
 * state. It steps once for each game tick (`stepScorpionTick`), never by a draw's sync: `syncFromMechanisms` may
 * read the state to draw it and never writes it. So where the scorpion stands depends on the ticks alone, not on
 * how the drawn frames fall (60, 72 or 90 a second) or on how often the scene is synced.
 */
const TICK_M = 1.35 / 60; // the rig's backing-away speed (src/creatures/scorpion.ts), one tick of 1/60 s
/** A row that builds more than one scene hands the worker back between them (each build takes seconds). */
const breathe = (): Promise<void> => new Promise((r) => setTimeout(r, 0));

function emerged() {
  const scene = new BlockoutScene(1);
  const m = createInitialMechanismState(1);
  m.scorpionEmerged = true;
  m.scorpionPosition = [...SCORPION_FIGHT_POS];
  scene.syncFromMechanisms(m, [], false, false);
  return { scene, m };
}

describe('Job 494zb: the scorpion walks by game tick, never by a draw sync', () => {
  it('a sync never writes the scorpion position: 30 warded syncs with no tick move it 0 m', () => {
    const { scene, m } = emerged();
    try {
      const before = [...m.scorpionPosition];
      for (let i = 0; i < 30; i++) scene.syncFromMechanisms(m, [], false, true);
      expect(m.scorpionPosition).toEqual(before);
      for (let i = 0; i < 30; i++) scene.syncFromMechanisms(m, [], false, false);
      expect(m.scorpionPosition).toEqual(before);
      expect(scene.refs.scorpionMesh!.position.z).toBeCloseTo(before[2], 6);
    } finally {
      scene.dispose();
    }
  });

  it('the same ticks give the same position however the syncs fall (5 ticks in 1 frame = 5 ticks in 5 frames)', async () => {
    const run = async (syncsPerTick: number, ticksPerSync: number): Promise<number[]> => {
      await breathe();
      const { scene, m } = emerged();
      try {
        for (let i = 0; i < 20; i++) { scene.stepScorpionTick(m, true); scene.syncFromMechanisms(m, [], false, true); }
        for (let t = 0; t < 5; t++) {
          scene.stepScorpionTick(m, true);
          if ((t + 1) % ticksPerSync === 0) for (let k = 0; k < syncsPerTick; k++) scene.syncFromMechanisms(m, [], false, true);
        }
        return [...m.scorpionPosition];
      } finally {
        scene.dispose();
      }
    };
    const fiveFrames = await run(1, 1);
    const oneFrame = await run(1, 5);
    const manySyncs = await run(4, 1); // a re-placed walker, a draw between ticks: more syncs, the same ticks
    expect(oneFrame).toEqual(fiveFrames);
    expect(manySyncs).toEqual(fiveFrames);
  });

  it('a draw between ticks (a blended copy of the state, not warded) changes nothing of the walk', async () => {
    const run = async (blendDraws: boolean): Promise<number[]> => {
      await breathe();
      const { scene, m } = emerged();
      try {
        for (let t = 0; t < 40; t++) {
          scene.stepScorpionTick(m, true);
          scene.syncFromMechanisms(m, [], false, true);
          if (blendDraws) {
            const copy = { ...m, scorpionPosition: [...m.scorpionPosition] as typeof m.scorpionPosition };
            scene.syncFromMechanisms(copy, [], false, false);
            scene.syncFromMechanisms(m, [], false, true);
          }
        }
        return [...m.scorpionPosition];
      } finally {
        scene.dispose();
      }
    };
    expect(await run(true)).toEqual(await run(false));
  });

  it('a sync before the first tick or none gives the same walk (the unfold and the flinch do not use up a tick)', async () => {
    const run = async (syncFirst: boolean, hitAt: number): Promise<number[]> => {
      await breathe();
      const scene = new BlockoutScene(1);
      try {
        const m = createInitialMechanismState(1);
        m.scorpionEmerged = true;
        m.scorpionPosition = [...SCORPION_FIGHT_POS];
        if (syncFirst) scene.syncFromMechanisms(m, [], false, true);
        for (let t = 0; t < 30; t++) {
          if (t === hitAt) { m.scorpionHitsTaken += 1; if (syncFirst) scene.syncFromMechanisms(m, [], false, true); }
          scene.stepScorpionTick(m, true);
          if (syncFirst) scene.syncFromMechanisms(m, [], false, true);
        }
        return [...m.scorpionPosition];
      } finally {
        scene.dispose();
      }
    };
    const plain = await run(false, -1);
    expect(await run(true, -1)).toEqual(plain);
    expect(await run(true, 12)).toEqual(await run(false, 12));
    expect(plain[2]).toBeLessThan(SCORPION_FIGHT_POS[2] - 0.2);
  });

  it('keeps the ground speed: backing away settles at 0.0225 m a tick (1.35 m a game second at 60 ticks)', () => {
    const { scene, m } = emerged();
    try {
      for (let i = 0; i < 20; i++) scene.stepScorpionTick(m, true);
      const z0 = m.scorpionPosition[2];
      for (let i = 0; i < 5; i++) scene.stepScorpionTick(m, true);
      const moved = z0 - m.scorpionPosition[2];
      expect(moved).toBeCloseTo(5 * TICK_M, 4);
      expect(scene.scorpionRig!.root.userData.syncAction).toBe('back_away');
    } finally {
      scene.dispose();
    }
  });

  it('walks back to the fight spot by ticks once the ward ends, and then stands (Ruling 538sh / 494tp kept)', () => {
    const { scene, m } = emerged();
    try {
      for (let i = 0; i < 60; i++) scene.stepScorpionTick(m, true);
      expect(m.scorpionPosition[2]).toBeLessThan(SCORPION_FIGHT_POS[2] - 0.8);
      let maxStep = 0;
      let prev = [...m.scorpionPosition];
      let ticks = 0;
      for (; ticks < 600; ticks++) {
        scene.stepScorpionTick(m, false);
        scene.syncFromMechanisms(m, [], false, false);
        const cur = m.scorpionPosition;
        maxStep = Math.max(maxStep, Math.hypot(cur[0] - prev[0], cur[2] - prev[2]));
        prev = [...cur];
        if (Math.hypot(cur[0] - SCORPION_FIGHT_POS[0], cur[2] - SCORPION_FIGHT_POS[2]) < 0.1) break;
      }
      expect(ticks).toBeLessThan(600);
      expect(maxStep).toBeLessThan(0.05);
      const stood = [...m.scorpionPosition];
      for (let i = 0; i < 30; i++) { scene.stepScorpionTick(m, false); scene.syncFromMechanisms(m, [], false, false); }
      expect(m.scorpionPosition).toEqual(stood);
    } finally {
      scene.dispose();
    }
  });

  it('a scorpion not out, or fallen, is not walked by a tick', () => {
    const scene = new BlockoutScene(1);
    try {
      const m = createInitialMechanismState(1);
      const rest = [...m.scorpionPosition];
      for (let i = 0; i < 10; i++) scene.stepScorpionTick(m, true);
      expect(m.scorpionPosition).toEqual(rest);
      m.scorpionEmerged = true;
      m.scorpionDefeated = true;
      m.scorpionPosition = [...SCORPION_FIGHT_POS];
      scene.syncFromMechanisms(m, [], false, false);
      for (let i = 0; i < 10; i++) scene.stepScorpionTick(m, true);
      expect(m.scorpionPosition).toEqual([...SCORPION_FIGHT_POS]);
    } finally {
      scene.dispose();
    }
  });
});
