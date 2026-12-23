// Ruling 538sh / Job 494tp: after a lit torch drives the giant scorpion back,
// ending the fire ward makes it walk back on all eight legs (no teleport) to
// SCORPION_FIGHT_POS and resume striking across desktop keys, controllers, and tracked hands.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ScorpionRig } from '../creatures/scorpion';
import { SCORPION_FIGHT_POS } from '../scenes/mechanisms';
import { buildLayoutColliders, floorHeightAt, syncScorpionCollider } from '../scenes/colliders';
import { DesktopEncounter, isScorpionStrikingWalker, isScorpionWardedByTorch } from './desktopEncounter';
import { dropHeldLive, interactLive, liveNumbers, stepLiveTicks } from './live-step';
import { newSessionRigState, sessionNumbers, stepSessionFrame, type SessionSample } from './session-input';
import { WalkSimulation } from './simulation';

const CONFIG = JSON.parse(readFileSync(resolve('config/showcase.json'), 'utf8'));
const NUMS = liveNumbers(CONFIG);
const SESSION_NUMS = sessionNumbers(CONFIG);
const TICK_HZ = CONFIG.clock.tickHz as number;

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
  s.tools.inventory.prybar.location = 'main_hand';
  s.mechanisms.scorpionEmerged = true;
  s.mechanisms.scorpionDefeated = false;
  s.mechanisms.scorpionHitsTaken = 0;
  s.mechanisms.scorpionPosition = [...SCORPION_FIGHT_POS];
  syncScorpionCollider(colliders, true, false, false, s.mechanisms.scorpionPosition);
  return { sim, colliders };
}

/** Mirrors BlockoutCore's headset scorpion sync loop (src/scenes/blockoutCore.ts). */
function stepHeadsetScorpionRig(
  s: WalkSimulation['state'],
  rig: ScorpionRig,
): void {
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

describe('Ruling 538sh / 494tp — scorpion walks back and strikes after fire ward ends', () => {
  it('desktop keys: warded scorpion backs away, walks back smoothly when torch is dropped, and strikes again', () => {
    const { sim, colliders } = setupEmergedGalleryFight();
    const s = sim.state;
    const rig = new ScorpionRig(CONFIG.seed, TICK_HZ, true);
    const enc = new DesktopEncounter();

    // Let scorpion emerge to fight spot first (hold torch stowed briefly so it finishes emerge cleanly)
    s.tools.inventory.torch.location = 'ground';
    for (let i = 0; i < 260; i++) enc.stepCreature(s, rig);
    expect(Math.hypot(s.mechanisms.scorpionPosition[0] - SCORPION_FIGHT_POS[0], s.mechanisms.scorpionPosition[2] - SCORPION_FIGHT_POS[2])).toBeLessThan(0.15);

    // Hold lit torch -> drive scorpion back for 2.0 s (120 ticks)
    s.tools.inventory.torch.location = 'other_hand';
    expect(isScorpionWardedByTorch(s)).toBe(true);
    for (let i = 0; i < 120; i++) {
      stepLiveTicks(sim, colliders, NUMS, { forward: 0, right: 0, turn: 0, run: false }, 1);
      enc.stepCreature(s, rig);
    }
    const backedZ = s.mechanisms.scorpionPosition[2];
    expect(backedZ).toBeLessThan(SCORPION_FIGHT_POS[2] - 1.0); // driven well past 0.35 m tolerance

    // Drop torch via real desktop dropHeldLive (Q key, prybar stowed) -> fire ward ends
    s.tools.inventory.prybar.location = 'rides_at';
    dropHeldLive(sim, colliders, NUMS);
    expect(isScorpionWardedByTorch(s)).toBe(false);

    const sbBefore = s.danger.setBackCount;
    let returnTick = -1;
    let strikeTick = -1;
    let maxStepM = 0;
    let prevPos = [...s.mechanisms.scorpionPosition];

    for (let t = 1; t <= 420; t++) {
      stepLiveTicks(sim, colliders, NUMS, { forward: 0, right: 0, turn: 0, run: false }, 1);
      if (s.danger.setBackCount > sbBefore) {
        strikeTick = t;
        break;
      }
      enc.stepCreature(s, rig);
      const cur = s.mechanisms.scorpionPosition;
      const stepM = Math.hypot(cur[0] - prevPos[0], cur[2] - prevPos[2]);
      if (stepM > maxStepM) maxStepM = stepM;
      prevPos = [...cur];
      const fightDist = Math.hypot(cur[0] - SCORPION_FIGHT_POS[0], cur[2] - SCORPION_FIGHT_POS[2]);
      if (returnTick < 0 && fightDist < 0.1) returnTick = t;
    }

    expect(maxStepM).toBeLessThan(0.05); // smooth 8-legged walk, zero teleport
    expect(returnTick).toBeGreaterThan(0);
    expect(strikeTick).toBeGreaterThan(returnTick);
    expect(s.walker.z).toBeCloseTo(-70.2, 1);
    expect(s.mechanisms.scorpionEmerged).toBe(false);
    expect(s.mechanisms.scorpionHitsTaken).toBe(0);
  });

  it('desktop keys: keeping lit torch within ward reach holds scorpion back with 0 strikes for 10.0 s (>= 9 s)', () => {
    const { sim, colliders } = setupEmergedGalleryFight();
    const s = sim.state;
    const rig = new ScorpionRig(CONFIG.seed, TICK_HZ, true);
    const enc = new DesktopEncounter();
    const sbBefore = s.danger.setBackCount;

    for (let i = 0; i < 600; i++) {
      stepLiveTicks(sim, colliders, NUMS, { forward: 0, right: 0, turn: 0, run: false }, 1);
      enc.stepCreature(s, rig);
      expect(isScorpionStrikingWalker(s)).toBe(false);
    }

    expect(s.danger.setBackCount).toBe(sbBefore);
    expect(s.mechanisms.scorpionPosition[2]).toBeLessThan(SCORPION_FIGHT_POS[2] - 1.0);
  });

  for (const kind of ['controller', 'hand'] as const) {
    it(`${kind}: warded scorpion backs away, walks back smoothly when hand opens to drop torch, and strikes again`, () => {
      const { sim, colliders } = setupEmergedGalleryFight();
      const s = sim.state;
      const rig = new ScorpionRig(CONFIG.seed, TICK_HZ, true);
      const sessionRig = newSessionRigState();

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
          squeeze: kind === 'controller' ? 1 : 0,
          pinch: kind === 'hand' ? 1 : 0,
          stick: [0, 0],
          stickPressed: false,
        },
      });

      // Emerge & drive back with lit torch held for 2.0 s (120 ticks)
      for (let i = 0; i < 120; i++) {
        stepSessionFrame(sim, colliders, NUMS, SESSION_NUMS, sessionRig, makeSample(true), 1);
        stepHeadsetScorpionRig(s, rig);
      }
      expect(s.mechanisms.scorpionPosition[2]).toBeLessThan(SCORPION_FIGHT_POS[2] - 1.0);

      // Keep torch held another 9.0 s (540 ticks): 0 strikes / 0 setbacks
      const sbWarded = s.danger.setBackCount;
      for (let i = 0; i < 540; i++) {
        stepSessionFrame(sim, colliders, NUMS, SESSION_NUMS, sessionRig, makeSample(true), 1);
        stepHeadsetScorpionRig(s, rig);
      }
      expect(s.danger.setBackCount).toBe(sbWarded);

      // Release left hand -> torch drops to Gallery floor -> ward ends
      stepSessionFrame(sim, colliders, NUMS, SESSION_NUMS, sessionRig, makeSample(false), 1);
      expect(isScorpionWardedByTorch(s)).toBe(false);

      const sbBefore = s.danger.setBackCount;
      let returnTick = -1;
      let strikeTick = -1;
      let maxStepM = 0;
      let prevPos = [...s.mechanisms.scorpionPosition];

      for (let t = 1; t <= 420; t++) {
        stepSessionFrame(sim, colliders, NUMS, SESSION_NUMS, sessionRig, makeSample(false), 1);
        if (s.danger.setBackCount > sbBefore) {
          if (returnTick < 0) returnTick = t;
          strikeTick = t;
          break;
        }
        stepHeadsetScorpionRig(s, rig);
        const cur = s.mechanisms.scorpionPosition;
        const stepM = Math.hypot(cur[0] - prevPos[0], cur[2] - prevPos[2]);
        if (stepM > maxStepM) maxStepM = stepM;
        prevPos = [...cur];
        const fightDist = Math.hypot(cur[0] - SCORPION_FIGHT_POS[0], cur[2] - SCORPION_FIGHT_POS[2]);
        if (returnTick < 0 && fightDist <= 0.35) returnTick = t;
      }

      expect(maxStepM).toBeLessThan(0.05);
      expect(returnTick).toBeGreaterThan(0);
      expect(strikeTick).toBeGreaterThanOrEqual(returnTick);
      expect(s.walker.z).toBeCloseTo(-70.2, 1);
      expect(s.mechanisms.scorpionEmerged).toBe(false);
    });
  }

  it('existing fight row: 4 pry-bar hits still defeat the scorpion cleanly', () => {
    const { sim, colliders } = setupEmergedGalleryFight();
    const s = sim.state;
    s.tools.inventory.torch.location = 'ground';
    for (let i = 0; i < 4; i++) {
      const ph = s.elapsedSeconds % 3;
      if (ph >= 2.2 && ph < 2.8) {
        s.walker.z = -94.8;
        stepLiveTicks(sim, colliders, NUMS, { forward: 0, right: 0, turn: 0, run: false }, 45);
        s.walker.z = -96.0;
      }
      interactLive(sim, NUMS);
      stepLiveTicks(sim, colliders, NUMS, { forward: 0, right: 0, turn: 0, run: false }, 50);
    }
    expect(s.mechanisms.scorpionDefeated).toBe(true);
    expect(s.mechanisms.scorpionHitsTaken).toBe(s.mechanisms.scorpionHitsRequired);
  });
});
