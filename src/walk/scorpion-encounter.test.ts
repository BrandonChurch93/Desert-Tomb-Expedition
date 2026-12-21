import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { ScorpionRig } from '../creatures/scorpion';
import { buildLayoutColliders } from '../scenes/colliders';
import { SCORPION_FIGHT_POS, SCORPION_REST_POS } from '../scenes/mechanisms';
import { DesktopEncounter, isScorpionStrikingWalker, isScorpionWardedByTorch } from './desktopEncounter';
import { interactLive, liveNumbers, stepLiveTicks } from './live-step';
import { WalkSimulation } from './simulation';

const nums = liveNumbers(showcaseConfig);
const idleInput = { forward: 0, right: 0, turn: 0, run: false };

function enterGalleryAndEmerge(sim: WalkSimulation, colliders = buildLayoutColliders()) {
  const s = sim.state;
  s.areaId = '7';
  s.walker.x = 0;
  s.walker.y = -3.5;
  s.walker.z = -94.0;
  s.walker.yaw = 0; // facing -Z toward burial doorway
  // Walk forward past right pillar 7 (z = -94.85) to trigger emergence naturally
  stepLiveTicks(sim, colliders, nums, { forward: 1, right: 0, turn: 0, run: false }, 90);
  expect(s.mechanisms.scorpionEmerged).toBe(true);
  return colliders;
}

describe('Area 7 ordinary-play giant scorpion encounter mechanics', () => {
  it('blocks passage past the live emerged scorpion into Area 8 and clears once defeated', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const colliders = enterGalleryAndEmerge(sim);
    const s = sim.state;

    // Hold lit torch in main_hand so we can test pushing against the live scorpion without getting struck
    s.tools.inventory.torch.location = 'main_hand';
    s.tools.inventory.torch.lit = true;

    // Walk straight down the aisle (-Z) for 4 seconds — live scorpion must block entry to Area 8
    stepLiveTicks(sim, colliders, nums, { forward: 1, right: 0, turn: 0, run: true }, 240);
    expect(s.areaId).toBe('7');
    expect(s.walker.z).toBeGreaterThan(-98.0);

    // Switch to prybar and defeat the scorpion via ordinary live interaction
    s.tools.inventory.torch.location = 'other_hand';
    s.tools.inventory.prybar.location = 'main_hand';
    for (let i = 0; i < 6 && !s.mechanisms.scorpionDefeated; i++) {
      expect(interactLive(sim, nums).action).toBe('strike_scorpion');
    }
    expect(s.mechanisms.scorpionDefeated).toBe(true);

    // Now walking forward (-Z) passes cleanly through the gallery into Area 8 (Burial Chamber)
    stepLiveTicks(sim, colliders, nums, { forward: 1, right: 0, turn: 0, run: true }, 300);
    expect(s.areaId).toBe('8');
    expect(s.walker.z).toBeLessThan(-104.75);
  });

  it('triggers sb_gallery_scorpion set-back when the walker stays within strike reach during the strike window', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const colliders = enterGalleryAndEmerge(sim);
    const s = sim.state;
    // Light a gallery torch beforehand to verify lit torches stay lit after set-back
    s.mechanisms.galleryTorchesLit[0] = true;
    s.mechanisms.galleryTorchesLit[13] = true;

    // Stand at the fight point [0, -3.5, -96.0] (2.8 m from fight pos -98.8, within 2.95 m reach)
    s.walker.x = 0;
    s.walker.z = -96.0;
    const beforeSetBacks = s.danger.setBackCount;

    // Step up to 4 seconds (covers at least one full 3 s hiss -> strike cycle)
    let peakFlash = 0;
    stepLiveTicks(sim, colliders, nums, idleInput, 240, () => {
      if (s.danger.flashRemainingSeconds > peakFlash) peakFlash = s.danger.flashRemainingSeconds;
    });

    expect(s.danger.setBackCount).toBe(beforeSetBacks + 1);
    expect(s.danger.lastSetBack?.id).toBe('sb_gallery_scorpion');
    expect(peakFlash).toBeGreaterThan(0);
    // Returned to gallery door from key room [0, -3.5, -70.2]
    expect(s.walker.x).toBeCloseTo(0, 3);
    expect(s.walker.z).toBeCloseTo(-70.2, 3);
    // Scorpion reset whole in dark end bay, lit torches preserved
    expect(s.mechanisms.scorpionEmerged).toBe(false);
    expect(s.mechanisms.scorpionHitsTaken).toBe(0);
    expect(s.mechanisms.scorpionPosition).toEqual(SCORPION_REST_POS);
    expect(s.mechanisms.galleryTorchesLit[0]).toBe(true);
    expect(s.mechanisms.galleryTorchesLit[13]).toBe(true);
  });

  it('does not strike a walker who steps back outside reach before the strike window', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const colliders = enterGalleryAndEmerge(sim);
    const s = sim.state;

    // Step back to z = -95.2 (3.6 m from fight pos -98.8, safely outside 2.95 m strike reach)
    s.walker.x = 0;
    s.walker.z = -95.2;
    const beforeSetBacks = s.danger.setBackCount;

    stepLiveTicks(sim, colliders, nums, idleInput, 240);
    expect(s.danger.setBackCount).toBe(beforeSetBacks);
    expect(s.mechanisms.scorpionEmerged).toBe(true);
  });

  it('wards the scorpion into back_away when holding a lit torch in main_hand and suppresses strikes', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const colliders = enterGalleryAndEmerge(sim);
    const s = sim.state;
    const rig = new ScorpionRig(showcaseConfig.seed);
    const encounter = new DesktopEncounter();

    // Place rig at fight position and advance encounter until emerged at fight pos
    s.walker.x = 0;
    s.walker.z = -96.0;
    s.tools.inventory.torch.location = 'main_hand';
    s.tools.inventory.torch.lit = true;

    // Step through emergence + a full 3 s strike cycle while holding the lit torch
    const beforeSetBacks = s.danger.setBackCount;
    let sawBackAway = false;
    let sawWarded = false;
    stepLiveTicks(sim, colliders, nums, idleInput, 420, () => {
      encounter.stepCreature(s, rig);
      if (isScorpionWardedByTorch(s)) sawWarded = true;
      if (rig.getMotionState() === 'retreating') sawBackAway = true;
    });

    expect(sawWarded).toBe(true);
    expect(isScorpionStrikingWalker(s)).toBe(false);
    expect(sawBackAway).toBe(true);
    expect(s.danger.setBackCount).toBe(beforeSetBacks);
    // Scorpion physically backed deeper into the gallery away from the torch
    expect(s.mechanisms.scorpionPosition[2]).toBeLessThan(SCORPION_FIGHT_POS[2] - 0.5);
    rig.dispose();
  });

  it('interrupts an imminent strike via scorpionStrikeCooldownS when a pry-bar hit lands', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const colliders = enterGalleryAndEmerge(sim);
    const s = sim.state;

    s.walker.x = 0;
    s.walker.z = -96.0;
    s.tools.inventory.prybar.location = 'main_hand';

    // Advance until right before the 2.4 s strike window
    while ((s.elapsedSeconds % 3) < 2.3 || (s.elapsedSeconds % 3) >= 2.4) {
      stepLiveTicks(sim, colliders, nums, idleInput, 1);
    }

    expect(interactLive(sim, nums).action).toBe('strike_scorpion');
    expect(s.mechanisms.scorpionStrikeCooldownS).toBeGreaterThanOrEqual(1.0);

    // Step through the 2.4..2.77 s strike window — cooldown suppresses the strike
    const beforeSetBacks = s.danger.setBackCount;
    stepLiveTicks(sim, colliders, nums, idleInput, 30);
    expect(s.danger.setBackCount).toBe(beforeSetBacks);
  });
});
