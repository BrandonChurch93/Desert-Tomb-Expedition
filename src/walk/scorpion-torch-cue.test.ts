import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { WalkSimulation } from './simulation';
import {
  SCORPION_CONTROLLER_STRIKE_TEXT,
  SCORPION_TORCH_CUE_TEXT,
  formatSessionInteractionPrompt,
  liveInteractionPrompts,
  syncScorpionTorchCue,
} from './live-step';

function makeGallerySim() {
  const sim = new WalkSimulation(showcaseConfig.seed);
  const s = sim.state;
  s.areaId = '7';
  s.walker.x = 0;
  s.walker.y = -3.5;
  s.walker.z = -95.0;
  s.walker.yaw = 0;
  // Torch is lit on the belt (not held in hand), so the strike-avoidance condition is NOT met.
  s.tools.inventory.torch.lit = true;
  s.tools.inventory.torch.location = 'rides_at';
  s.tools.inventory.prybar.location = 'main_hand';
  return sim;
}

describe('Gallery Scorpion torch/pry-bar cue', () => {
  it('fires once on approach when scorpion emerges without a lit torch in hand, and has no key names', () => {
    const sim = makeGallerySim();
    const s = sim.state;
    s.mechanisms.scorpionEmerged = true;
    syncScorpionTorchCue(s);

    const desktopPrompts = liveInteractionPrompts(s, 1.6, false);
    const sessionCtrl = liveInteractionPrompts(s, 1.6, true).map((m) => formatSessionInteractionPrompt(m, true, 'controller'));
    const sessionHand = liveInteractionPrompts(s, 1.6, true).map((m) => formatSessionInteractionPrompt(m, true, 'hand'));

    expect(desktopPrompts.some((p) => p.text === SCORPION_TORCH_CUE_TEXT)).toBe(true);
    expect(sessionCtrl.some((p) => p.text === SCORPION_TORCH_CUE_TEXT)).toBe(true);
    expect(sessionHand.some((p) => p.text === SCORPION_TORCH_CUE_TEXT)).toBe(true);
    expect(SCORPION_TORCH_CUE_TEXT).not.toMatch(/\b[EQK]\s*:/);

    // Holding lit torch in hand clears the cue immediately.
    s.tools.inventory.torch.location = 'other_hand';
    syncScorpionTorchCue(s);
    expect(liveInteractionPrompts(s, 1.6, false).some((p) => p.text === SCORPION_TORCH_CUE_TEXT)).toBe(false);

    // Belting the torch again during the SAME approach does not re-fire (at most once per approach).
    s.tools.inventory.torch.location = 'rides_at';
    syncScorpionTorchCue(s);
    expect(liveInteractionPrompts(s, 1.6, false).some((p) => p.text === SCORPION_TORCH_CUE_TEXT)).toBe(false);
  });

  it('shows the same cue at the gallery_entry restart point after sb_gallery_scorpion setback and resets approach cue', () => {
    const sim = makeGallerySim();
    const s = sim.state;
    s.mechanisms.scorpionEmerged = true;
    syncScorpionTorchCue(s);

    // Trigger scorpion strike setback -> returns to gallery_entry [0, -3.5, -70.2]
    sim.performAction({ kind: 'action', action: 'take_scorpion_hit' });
    s.areaId = '7';
    // Ensure torch is belted (not held in hand) at restart
    s.tools.inventory.torch.lit = true;
    s.tools.inventory.torch.location = 'rides_at';
    syncScorpionTorchCue(s);

    expect(s.walker.z).toBeCloseTo(-70.2, 1);
    expect(s.mechanisms.scorpionSetBackCueActive).toBe(true);
    expect(s.mechanisms.scorpionApproachCueShown).toBe(false);
    expect(liveInteractionPrompts(s, 1.6, false).some((p) => p.text === SCORPION_TORCH_CUE_TEXT)).toBe(true);

    // Walking past the restart area clears the restart cue; re-emerging fires approach cue once again.
    s.walker.z = -76.0;
    syncScorpionTorchCue(s);
    expect(liveInteractionPrompts(s, 1.6, false).some((p) => p.text === SCORPION_TORCH_CUE_TEXT)).toBe(false);

    s.walker.z = -95.0;
    s.mechanisms.scorpionEmerged = true;
    syncScorpionTorchCue(s);
    expect(liveInteractionPrompts(s, 1.6, false).some((p) => p.text === SCORPION_TORCH_CUE_TEXT)).toBe(true);
  });

  it('clears when the scorpion is defeated and never shows during Escape', () => {
    const sim = makeGallerySim();
    const s = sim.state;
    s.mechanisms.scorpionEmerged = true;
    syncScorpionTorchCue(s);
    expect(liveInteractionPrompts(s, 1.6, false).some((p) => p.text === SCORPION_TORCH_CUE_TEXT)).toBe(true);

    s.mechanisms.scorpionDefeated = true;
    syncScorpionTorchCue(s);
    expect(liveInteractionPrompts(s, 1.6, false).some((p) => p.text === SCORPION_TORCH_CUE_TEXT)).toBe(false);

    // Never during Escape even if flags are set.
    s.mechanisms.scorpionDefeated = false;
    s.mechanisms.escapeActive = true;
    s.mechanisms.scorpionApproachCueActive = true;
    s.mechanisms.scorpionSetBackCueActive = true;
    syncScorpionTorchCue(s);
    expect(liveInteractionPrompts(s, 1.6, false).some((p) => p.text === SCORPION_TORCH_CUE_TEXT)).toBe(false);
  });

  it('places Strike scorpion at comfortable reading distance (<= 1.25 m) and eye height even at 2.5–3.5 m fighting range', () => {
    const sim = makeGallerySim();
    const s = sim.state;
    s.mechanisms.scorpionEmerged = true;
    s.mechanisms.scorpionPosition = [0, -2.9, -103.0];
    s.walker.x = 0;
    s.walker.z = -100.1; // 2.9 m from scorpion (> 2.5 m TAKE_PROMPT_REACH_M, <= 3.5 m fight range)
    s.tools.inventory.torch.location = 'other_hand';
    syncScorpionTorchCue(s);

    const prompts = liveInteractionPrompts(s, 1.6, true);
    const strike = prompts.find((p) => p.text === SCORPION_CONTROLLER_STRIKE_TEXT);
    expect(strike).toBeDefined();
    expect(strike!.walkerDistanceM).toBeLessThanOrEqual(1.25);
    expect(strike!.worldPosition[1]).toBeCloseTo(s.walker.y + 1.6 - 0.04, 3);
  });
});
