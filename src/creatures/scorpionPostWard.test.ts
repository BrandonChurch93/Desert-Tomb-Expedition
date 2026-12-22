import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { BlockoutScene } from '../scenes/blockout';
import { buildLayoutColliders } from '../scenes/colliders';
import { createInitialMechanismState, SCORPION_FIGHT_POS } from '../scenes/mechanisms';
import {
  DesktopEncounter,
  isScorpionStrikingWalker,
  isScorpionWardedByTorch,
} from '../walk/desktopEncounter';
import { liveNumbers, stepLiveTicks } from '../walk/live-step';
import { WalkSimulation } from '../walk/simulation';
import { ScorpionRig } from './scorpion';

const idleInput = { forward: 0, right: 0, turn: 0, run: false };
const nums = liveNumbers(showcaseConfig);

function enterGalleryAndEmerge(sim: WalkSimulation) {
  const colliders = buildLayoutColliders();
  const s = sim.state;
  s.areaId = '7';
  s.stateId = 'gallery_scorpion_fight';
  s.walker.x = 0;
  s.walker.y = -3.5;
  s.walker.z = -96.0;
  s.walker.yaw = 0;
  s.mechanisms.scorpionEmerged = true;
  s.mechanisms.scorpionPosition = [...SCORPION_FIGHT_POS];
  return colliders;
}

describe('Code 494rn (Rulings 538rk/538rl): scorpion post-ward recovery', () => {
  it('returns to SCORPION_FIGHT_POS, keeps hit count, and resumes tail-lift + strike in headset sync after ward ends', () => {
    const scene = new BlockoutScene(1);
    try {
      const m = createInitialMechanismState(1);
      m.scorpionEmerged = true;
      m.scorpionPosition = [...SCORPION_FIGHT_POS];
      scene.syncFromMechanisms(m, [], false, false);
      expect(m.scorpionPosition[2]).toBeCloseTo(SCORPION_FIGHT_POS[2], 3);

      // Score 1 hit before warding — must carry over across ward and recovery
      m.scorpionHitsTaken = 1;
      scene.syncFromMechanisms(m, [], false, false);
      expect(scene.scorpionRig!.root.userData.syncAction).toBe('flinch');

      // Ward with lit torch: scorpion backs away past z = -99.3
      for (let i = 0; i < 90; i++) {
        scene.syncFromMechanisms(m, [], false, true);
      }
      expect(scene.scorpionRig!.root.userData.syncAction).toBe('back_away');
      expect(m.scorpionPosition[2]).toBeLessThan(-99.3);

      // End ward (torch dropped): scorpion walks back to SCORPION_FIGHT_POS and resumes hiss -> strike
      let sawWalk = false;
      let reachedFightPos = false;
      let sawHiss = false;
      let sawStrikeAfterHiss = false;
      for (let i = 0; i < 360; i++) {
        const cycle = ((i / 60) % 3);
        m.scorpionTailRaised = cycle >= 1.5 && cycle < 2.4;
        scene.syncFromMechanisms(m, [], false, false);
        const action = scene.scorpionRig!.root.userData.syncAction;
        if (action === 'walk') sawWalk = true;
        const fightDist = Math.hypot(
          m.scorpionPosition[0] - SCORPION_FIGHT_POS[0],
          m.scorpionPosition[2] - SCORPION_FIGHT_POS[2],
        );
        if (fightDist < 0.15) {
          reachedFightPos = true;
          if (action === 'hiss') sawHiss = true;
          if (sawHiss && action === 'strike') sawStrikeAfterHiss = true;
        }
      }

      expect(sawWalk).toBe(true);
      expect(reachedFightPos).toBe(true);
      expect(sawHiss).toBe(true);
      expect(sawStrikeAfterHiss).toBe(true);
      expect(m.scorpionHitsTaken).toBe(1);

      // Holding a lit torch again still wards the scorpion back away
      for (let i = 0; i < 60; i++) {
        scene.syncFromMechanisms(m, [], false, true);
      }
      expect(scene.scorpionRig!.root.userData.syncAction).toBe('back_away');
      expect(m.scorpionPosition[2]).toBeLessThan(-99.3);
    } finally {
      scene.dispose();
    }
  });

  it('returns to SCORPION_FIGHT_POS, keeps hit count, and strikes again in DesktopEncounter after torch is dropped', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const colliders = enterGalleryAndEmerge(sim);
    const s = sim.state;
    const rig = new ScorpionRig(showcaseConfig.seed);
    const encounter = new DesktopEncounter();

    try {
      // Establish 1 prior hit before warding
      s.mechanisms.scorpionHitsTaken = 1;
      s.tools.inventory.torch.location = 'other_hand';
      s.tools.inventory.torch.lit = true;

      // Ward the scorpion with the lit torch
      const setbacksBeforeWard = s.danger.setBackCount;
      let sawWarded = false;
      stepLiveTicks(sim, colliders, nums, idleInput, 300, () => {
        encounter.stepCreature(s, rig);
        if (isScorpionWardedByTorch(s)) sawWarded = true;
      });
      expect(sawWarded).toBe(true);
      expect(s.mechanisms.scorpionPosition[2]).toBeLessThan(SCORPION_FIGHT_POS[2] - 0.5);
      expect(s.danger.setBackCount).toBe(setbacksBeforeWard);

      // Drop the torch and wait: scorpion must return to fight pos, lift tail, and strike again
      s.tools.inventory.torch.location = 'ground';
      let returnedToFightPos = false;
      let sawTailLiftAtFightPos = false;
      let hitsCarriedToFightPos = -1;
      let struckAgain = false;
      stepLiveTicks(sim, colliders, nums, idleInput, 420, () => {
        encounter.stepCreature(s, rig);
        const fightDist = Math.hypot(
          s.mechanisms.scorpionPosition[0] - SCORPION_FIGHT_POS[0],
          s.mechanisms.scorpionPosition[2] - SCORPION_FIGHT_POS[2],
        );
        if (fightDist < 0.15 && s.danger.setBackCount === setbacksBeforeWard) {
          returnedToFightPos = true;
          hitsCarriedToFightPos = s.mechanisms.scorpionHitsTaken;
          if (s.mechanisms.scorpionTailRaised) sawTailLiftAtFightPos = true;
        }
        if (isScorpionStrikingWalker(s) || s.danger.setBackCount > setbacksBeforeWard) {
          struckAgain = true;
        }
      });

      expect(returnedToFightPos).toBe(true);
      expect(sawTailLiftAtFightPos).toBe(true);
      expect(struckAgain).toBe(true);
      expect(hitsCarriedToFightPos).toBe(1);

      // Re-raising a lit torch still wards it back away without striking
      s.areaId = '7';
      s.walker.x = 0;
      s.walker.z = -96.0;
      s.mechanisms.scorpionEmerged = true;
      s.mechanisms.scorpionPosition = [...SCORPION_FIGHT_POS];
      s.tools.inventory.torch.location = 'main_hand';
      s.tools.inventory.torch.lit = true;
      const setbacksBeforeReWard = s.danger.setBackCount;
      stepLiveTicks(sim, colliders, nums, idleInput, 300, () => {
        encounter.stepCreature(s, rig);
      });
      expect(s.mechanisms.scorpionPosition[2]).toBeLessThan(SCORPION_FIGHT_POS[2] - 0.5);
      expect(s.danger.setBackCount).toBe(setbacksBeforeReWard);
    } finally {
      rig.dispose();
    }
  });
});
