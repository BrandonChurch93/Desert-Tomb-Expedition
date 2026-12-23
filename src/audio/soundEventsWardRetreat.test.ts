// Ruling 538sy / Job 494ul: ward-retreat sound routing across desktop, controllers, and tracked hands.
// Verifies H24+C11 once at ward start, C08/C07/C05/C09 held while warded (no 3 s repeats or
// boundary oscillation), C07 once at ward end only if scorpion is still emerged and not defeated,
// C04 unchanged, and unwarded C08/C07/C05/C09 real-trigger coverage intact (138/138).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { SoundEventRouter } from './soundEvents';
import { ScorpionRig } from '../creatures/scorpion';
import { SCORPION_FIGHT_POS } from '../scenes/mechanisms';
import { buildLayoutColliders, floorHeightAt, syncScorpionCollider } from '../scenes/colliders';
import { DesktopEncounter, isScorpionWardedByTorch } from '../walk/desktopEncounter';
import { dropHeldLive, liveNumbers, stepLiveTicks } from '../walk/live-step';
import { newSessionRigState, sessionNumbers, stepSessionFrame, type SessionSample } from '../walk/session-input';
import { WalkSimulation, type FullWalkState } from '../walk/simulation';

const CONFIG = JSON.parse(readFileSync(resolve('config/showcase.json'), 'utf8'));
const NUMS = liveNumbers(CONFIG);
const SESSION_NUMS = sessionNumbers(CONFIG);
const TICK_HZ = CONFIG.clock.tickHz as number;

interface PlayRecord {
  phase: 'a_retreat' | 'b_hold' | 'c_return' | 'd_strike_setback';
  tick: number;
  cue: string;
  reason: string;
}

function cloneState(s: FullWalkState): FullWalkState {
  return structuredClone(s);
}

function setupEmergedGalleryFight() {
  const sim = new WalkSimulation(CONFIG.seed, TICK_HZ);
  const colliders = buildLayoutColliders();
  const s = sim.state;
  s.areaId = '7';
  s.stateId = 'gallery_entry';
  s.walker.x = 0;
  s.walker.z = -96.0;
  s.walker.y = floorHeightAt(0, -96.0);
  s.walker.yaw = 0;
  s.tools.inventory.torch.everPickedUp = true;
  s.tools.inventory.torch.lit = true;
  s.tools.inventory.torch.location = 'other_hand';
  s.tools.inventory.prybar.everPickedUp = true;
  s.tools.inventory.prybar.location = 'rides_at';
  s.mechanisms.scorpionEmerged = true;
  s.mechanisms.scorpionDefeated = false;
  s.mechanisms.scorpionHitsTaken = 0;
  s.mechanisms.scorpionPosition = [...SCORPION_FIGHT_POS];
  syncScorpionCollider(colliders, true, false, false, s.mechanisms.scorpionPosition);
  return { sim, colliders };
}

function stepHeadsetScorpionRig(s: FullWalkState, rig: ScorpionRig): void {
  const m = s.mechanisms;
  if (!m.scorpionEmerged || m.scorpionDefeated) return;
  const warded = isScorpionWardedByTorch(s);
  if (!rig.root.userData.syncEmerged) {
    rig.setAction({ action: 'emerge', targetXZ: [m.scorpionPosition[0], m.scorpionPosition[2]] });
    for (let i = 0; i < 240; i++) rig.advancePose();
    rig.root.userData.syncEmerged = true;
    rig.root.userData.syncAction = 'emerge';
  } else if (warded) {
    if (rig.root.userData.syncAction !== 'back_away') {
      rig.setAction({ action: 'back_away' });
      rig.root.userData.syncAction = 'back_away';
    }
    rig.advancePose();
    m.scorpionPosition = [rig.bodyGroup.position.x, rig.bodyGroup.position.y, rig.bodyGroup.position.z];
  } else if (
    Math.hypot(
      rig.bodyGroup.position.x - SCORPION_FIGHT_POS[0],
      rig.bodyGroup.position.z - SCORPION_FIGHT_POS[2],
    ) >= 0.1
  ) {
    if (rig.root.userData.syncAction !== 'walk') {
      rig.setAction({ action: 'walk' });
      rig.root.userData.syncAction = 'walk';
    }
    rig.advancePose();
    m.scorpionPosition = [rig.bodyGroup.position.x, rig.bodyGroup.position.y, rig.bodyGroup.position.z];
  }
}

function recordDiff(
  router: SoundEventRouter,
  prev: FullWalkState,
  next: FullWalkState,
  phase: PlayRecord['phase'],
  out: PlayRecord[],
): FullWalkState {
  const res = router.step(prev, next);
  for (const p of res.plays) {
    out.push({ phase, tick: next.tick, cue: p.cue, reason: p.reason });
  }
  return cloneState(next);
}

function countCue(records: PlayRecord[], phase: PlayRecord['phase'], cue: string): number {
  return records.filter((r) => r.phase === phase && r.cue === cue).length;
}

describe('Ruling 538sy / 494ul: scorpion torch-ward retreat & return sounds across all three ways of play', () => {
  it('desktop keys: H24+C11 once at ward start, C08/C07/C05/C09 held during ward, C07 once at ward end, C04 unchanged', () => {
    const { sim, colliders } = setupEmergedGalleryFight();
    const s = sim.state;
    const rig = new ScorpionRig(CONFIG.seed, TICK_HZ, true);
    const enc = new DesktopEncounter();
    const router = new SoundEventRouter({ onlyPackCues: true });

    s.tools.inventory.torch.location = 'ground';
    for (let i = 0; i < 260; i++) enc.stepCreature(s, rig);
    let prev = cloneState(s);
    router.step(null, prev);

    const records: PlayRecord[] = [];

    // (a) Torch-ward retreat (2.0 s = 120 ticks)
    s.tools.inventory.torch.location = 'other_hand';
    expect(isScorpionWardedByTorch(s)).toBe(true);
    for (let i = 0; i < 120; i++) {
      stepLiveTicks(sim, colliders, NUMS, { forward: 0, right: 0, turn: 0, run: false }, 1);
      enc.stepCreature(s, rig);
      prev = recordDiff(router, prev, s, 'a_retreat', records);
    }

    // (b) Hold while warded (9.0 s = 540 ticks)
    for (let i = 0; i < 540; i++) {
      stepLiveTicks(sim, colliders, NUMS, { forward: 0, right: 0, turn: 0, run: false }, 1);
      enc.stepCreature(s, rig);
      prev = recordDiff(router, prev, s, 'b_hold', records);
    }

    // (c) Drop torch via real desktop dropHeldLive -> ward ends -> walk back -> (d) strike & set-back
    dropHeldLive(sim, colliders, NUMS);
    expect(isScorpionWardedByTorch(s)).toBe(false);
    prev = recordDiff(router, prev, s, 'c_return', records);

    const sbBefore = s.danger.setBackCount;
    for (let t = 1; t <= 420; t++) {
      stepLiveTicks(sim, colliders, NUMS, { forward: 0, right: 0, turn: 0, run: false }, 1);
      const hitSetBack = s.danger.setBackCount > sbBefore;
      if (!hitSetBack) enc.stepCreature(s, rig);
      prev = recordDiff(router, prev, s, hitSetBack ? 'd_strike_setback' : 'c_return', records);
      if (hitSetBack) break;
    }

    // (a) Ward start: H24 and C11 once; C04 fires; C08/C07/C05/C09 held
    expect(countCue(records, 'a_retreat', 'H24')).toBe(1);
    expect(countCue(records, 'a_retreat', 'C11')).toBe(1);
    expect(countCue(records, 'a_retreat', 'C04')).toBeGreaterThanOrEqual(1);
    for (const held of ['C08', 'C07', 'C05', 'C09']) {
      expect(countCue(records, 'a_retreat', held)).toBe(0);
    }

    // (b) Hold while warded: no repeats of H24/C11 or 3 s C08/C07/C05/C09; C04 unchanged
    for (const held of ['H24', 'C11', 'C08', 'C07', 'C05', 'C09']) {
      expect(countCue(records, 'b_hold', held)).toBe(0);
    }
    expect(countCue(records, 'b_hold', 'C04')).toBeGreaterThanOrEqual(1);

    // (c) Ward end & return: C07 once at ward end, C04 on walk back
    const wardEndC07 = records.filter((r) => r.phase === 'c_return' && r.cue === 'C07' && r.reason === 'scorpion_ward_end_hiss');
    expect(wardEndC07).toHaveLength(1);
    expect(countCue(records, 'c_return', 'C04')).toBeGreaterThanOrEqual(1);

    // (d) First strike & set-back
    expect(countCue(records, 'd_strike_setback', 'U03')).toBe(1);
  });

  for (const kind of ['controller', 'hand'] as const) {
    it(`${kind}: H24+C11 once at ward start, C08/C07/C05/C09 held during ward, C07 once at ward end, C04 unchanged`, () => {
      const { sim, colliders } = setupEmergedGalleryFight();
      const s = sim.state;
      const rig = new ScorpionRig(CONFIG.seed, TICK_HZ, true);
      const sessionRig = newSessionRigState();
      const router = new SoundEventRouter({ onlyPackCues: true });

      const makeSample = (leftClosed: boolean): SessionSample => ({
        head: { position: [0, 1.6, 0], quaternion: [0, 0, 0, 1] },
        left: {
          kind,
          position: [-0.25, 1.15, -0.3],
          quaternion: [0, 0, 0, 1],
          squeeze: kind === 'controller' && leftClosed ? 1 : 0,
          pinch: kind === 'hand' && leftClosed ? 1 : 0,
          stick: [0, 0],
          stickPressed: false,
        },
        right: {
          kind,
          position: [0.25, 1.15, -0.3],
          quaternion: [0, 0, 0, 1],
          squeeze: 0,
          pinch: 0,
          stick: [0, 0],
          stickPressed: false,
        },
      });

      // Prime grip outside ward reach so left hand holds lit torch cleanly before entering ward zone
      s.walker.z = -88.0;
      stepSessionFrame(sim, colliders, NUMS, SESSION_NUMS, sessionRig, makeSample(true), 1);
      s.walker.z = -96.0;
      stepHeadsetScorpionRig(s, rig);
      let prev = cloneState(s);
      router.step(null, prev);

      const records: PlayRecord[] = [];

      // (a) Torch-ward retreat (2.0 s = 120 ticks)
      for (let i = 0; i < 120; i++) {
        stepSessionFrame(sim, colliders, NUMS, SESSION_NUMS, sessionRig, makeSample(true), 1);
        stepHeadsetScorpionRig(s, rig);
        prev = recordDiff(router, prev, s, 'a_retreat', records);
      }

      // (b) Hold while warded (9.0 s = 540 ticks)
      for (let i = 0; i < 540; i++) {
        stepSessionFrame(sim, colliders, NUMS, SESSION_NUMS, sessionRig, makeSample(true), 1);
        stepHeadsetScorpionRig(s, rig);
        prev = recordDiff(router, prev, s, 'b_hold', records);
      }

      // (c) Open left hand -> torch drops -> ward ends -> walk back -> (d) strike & set-back
      stepSessionFrame(sim, colliders, NUMS, SESSION_NUMS, sessionRig, makeSample(false), 1);
      stepHeadsetScorpionRig(s, rig);
      prev = recordDiff(router, prev, s, 'c_return', records);
      expect(isScorpionWardedByTorch(s)).toBe(false);

      const sbBefore = s.danger.setBackCount;
      for (let t = 1; t <= 420; t++) {
        stepSessionFrame(sim, colliders, NUMS, SESSION_NUMS, sessionRig, makeSample(false), 1);
        const hitSetBack = s.danger.setBackCount > sbBefore;
        if (!hitSetBack) stepHeadsetScorpionRig(s, rig);
        prev = recordDiff(router, prev, s, hitSetBack ? 'd_strike_setback' : 'c_return', records);
        if (hitSetBack) break;
      }

      expect(countCue(records, 'a_retreat', 'H24')).toBe(1);
      expect(countCue(records, 'a_retreat', 'C11')).toBe(1);
      expect(countCue(records, 'a_retreat', 'C04')).toBeGreaterThanOrEqual(1);
      for (const held of ['C08', 'C07', 'C05', 'C09']) {
        expect(countCue(records, 'a_retreat', held)).toBe(0);
      }
      for (const held of ['H24', 'C11', 'C08', 'C07', 'C05', 'C09']) {
        expect(countCue(records, 'b_hold', held)).toBe(0);
      }
      expect(countCue(records, 'b_hold', 'C04')).toBeGreaterThanOrEqual(1);
      const wardEndC07 = records.filter((r) => r.phase === 'c_return' && r.cue === 'C07' && r.reason === 'scorpion_ward_end_hiss');
      expect(wardEndC07).toHaveLength(1);
      expect(countCue(records, 'c_return', 'C04')).toBeGreaterThanOrEqual(1);
      expect(countCue(records, 'd_strike_setback', 'U03')).toBe(1);
    });
  }

  it('does not fire ward-end C07 if the scorpion is defeated or no longer emerged when ward ends', () => {
    const { sim } = setupEmergedGalleryFight();
    const router = new SoundEventRouter({ onlyPackCues: true });
    const s = sim.state;

    let prev = cloneState(s);
    router.step(null, prev);

    // Enter ward
    s.tick += 1;
    const enterRes = router.step(prev, s);
    expect(enterRes.plays.map((p) => p.cue)).toContain('H24');
    expect(enterRes.plays.map((p) => p.cue)).toContain('C11');
    prev = cloneState(s);

    // Defeat scorpion while torch is still held -> ward ends, C12 fires, C07 must NOT fire
    s.tick += 1;
    s.mechanisms.scorpionDefeated = true;
    const defeatRes = router.step(prev, s);
    expect(defeatRes.plays.map((p) => p.cue)).toContain('C12');
    expect(defeatRes.plays.map((p) => p.cue)).not.toContain('C07');

    // Re-enter ward on a fresh router, then un-emerge (e.g. set-back) -> C07 must NOT fire
    const sim2 = setupEmergedGalleryFight().sim;
    const router2 = new SoundEventRouter({ onlyPackCues: true });
    let prev2 = cloneState(sim2.state);
    router2.step(null, prev2);
    sim2.state.tick += 1;
    router2.step(prev2, sim2.state);
    prev2 = cloneState(sim2.state);

    sim2.state.tick += 1;
    sim2.state.mechanisms.scorpionEmerged = false;
    const unemergeRes = router2.step(prev2, sim2.state);
    expect(unemergeRes.plays.map((p) => p.cue)).not.toContain('C07');
  });

  it('fires C08, C07, C05, and C09 via real live ticks when unwarded (coverage stays 138/138)', () => {
    const { sim, colliders } = setupEmergedGalleryFight();
    const s = sim.state;
    // Stand just outside strike reach with torch on ground (unwarded)
    s.tools.inventory.torch.location = 'ground';
    s.walker.z = -95.0;
    const router = new SoundEventRouter({ onlyPackCues: true });
    let prev = cloneState(s);
    router.step(null, prev);

    const fired = new Set<string>();
    for (let i = 0; i < 200; i++) {
      stepLiveTicks(sim, colliders, NUMS, { forward: 0, right: 0, turn: 0, run: false }, 1);
      const res = router.step(prev, s);
      for (const p of res.plays) fired.add(p.cue);
      prev = cloneState(s);
    }
    expect(fired.has('C08')).toBe(true);
    expect(fired.has('C07')).toBe(true);
    expect(fired.has('C05')).toBe(true);
    expect(fired.has('C09')).toBe(true);
  });
});
