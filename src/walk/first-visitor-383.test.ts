import { describe, expect, it } from 'vitest';
import config from '../../config/showcase.json';
import { SCORPION_FIGHT_POS } from '../scenes/mechanisms';
import { WalkSimulation } from './simulation';
import {
  SCORPION_DESKTOP_STRIKE_TEXT,
  formatSessionInteractionPrompt,
  interactLive,
  liveInteractionPrompts,
  liveNumbers,
} from './live-step';

const live = liveNumbers(config);
const EYE = config.walk.eyeHeightM;

function makeSimAt(areaId: '7' | '8', x: number, z: number, yaw = 0): WalkSimulation {
  const sim = new WalkSimulation(config.seed, config.clock.tickHz);
  const s = sim.state;
  s.areaId = areaId;
  s.walker.x = x;
  s.walker.z = z;
  s.walker.y = -3.5;
  s.walker.eyeY = -3.5 + EYE;
  s.walker.yaw = yaw;
  s.tools.inventory.torch.location = 'other_hand';
  s.tools.inventory.torch.lit = true;
  s.tools.inventory.torch.everPickedUp = true;
  s.tools.inventory.prybar.location = 'main_hand';
  s.tools.inventory.prybar.everPickedUp = true;
  s.tools.inventory.key.location = 'rides_at';
  s.tools.inventory.key.everPickedUp = true;
  s.mechanisms.keyRoomDoorsLockedOpen = true;
  s.mechanisms.keyRoomGearsJammed = true;
  return sim;
}

function promptTexts(s: WalkSimulation['state'], mode: 'desktop' | 'controller' | 'hand'): string[] {
  const inSession = mode !== 'desktop';
  const kind = mode === 'hand' ? 'hand' : 'controller';
  return liveInteractionPrompts(s, EYE, inSession, live).map(
    (p) => formatSessionInteractionPrompt(p, inSession, kind).text,
  );
}

describe('Order 383: first-visitor pass (Gallery -> Scorpion -> Burial -> Mask)', () => {
  it('1. suppresses duplicate E: Light wall torch during an active scorpion fight when E will strike the scorpion', () => {
    const sim = makeSimAt('7', -1.7, SCORPION_FIGHT_POS[2] + 3.5, 0);
    sim.state.mechanisms.scorpionEmerged = true;
    sim.state.mechanisms.scorpionPosition = [...SCORPION_FIGHT_POS];

    const dt = promptTexts(sim.state, 'desktop');
    expect(dt).toContain(SCORPION_DESKTOP_STRIKE_TEXT);
    expect(dt).not.toContain('E: Light wall torch');

    // Turning to face the left wall torch (yaw = +pi/2) switches E to lighting the wall torch cleanly
    sim.state.walker.yaw = Math.PI / 2;
    expect(promptTexts(sim.state, 'desktop')).toEqual(['E: Light wall torch']);
  });

  it('2. never shows a liar Light oil channel prompt when the lit torch is on the belt (Area 7 doorway and Area 8)', () => {
    for (const [areaId, z] of [
      ['7', -103.0],
      ['8', -105.0],
    ] as const) {
      const sim = makeSimAt(areaId, 0, z, 0);
      sim.state.mechanisms.scorpionEmerged = true;
      sim.state.mechanisms.scorpionDefeated = true;
      sim.state.tools.inventory.torch.location = 'rides_at';
      sim.state.tools.torchHolderId = null;

      expect(promptTexts(sim.state, 'desktop')).toEqual(['Hold your lit torch to light the oil channel']);
      expect(promptTexts(sim.state, 'controller')).toEqual(['Squeeze belt for torch to light oil channel']);
      expect(promptTexts(sim.state, 'hand')).toEqual(['Pinch belt for torch to light oil channel']);
      expect(interactLive(sim, live).action).toBe('none');
      expect(sim.state.mechanisms.burialOilLit).toBe(false);
    }
  });

  it('3. guides first-time visitors who walk straight to the dark Burial sarcophagus or arrive without a lit torch', () => {
    // Holding lit torch in dark Burial Chamber beyond oil-channel lighting reach (Order 379 widened trough reach around sarcophagus)
    const simDeep = makeSimAt('8', 4.0, -109.2, 0);
    expect(promptTexts(simDeep.state, 'desktop')).toEqual(['Light the oil channel by the doorway first']);
    expect(promptTexts(simDeep.state, 'controller')).toEqual(['Light the oil channel by the doorway first']);
    expect(promptTexts(simDeep.state, 'hand')).toEqual(['Light the oil channel by the doorway first']);

    // Lit torch standing in holder_sarcophagus in the dark
    const simHolder = makeSimAt('8', -1.3, -110.5, 0);
    simHolder.state.tools.inventory.torch.location = 'rides_at';
    simHolder.state.tools.torchHolderId = 'holder_sarcophagus';
    expect(promptTexts(simHolder.state, 'desktop')).toContain('Take your lit torch to light the chamber');

    // Unlit torch in dark Burial Chamber
    const simUnlit = makeSimAt('8', 0, -105.5, 0);
    simUnlit.state.tools.inventory.torch.lit = false;
    expect(promptTexts(simUnlit.state, 'desktop')).toEqual(['Bring a lit torch to light the chamber']);
    expect(promptTexts(simUnlit.state, 'controller')).toEqual(['Bring a lit torch to light the chamber']);
  });

  it('4. places VR lid and mask prompts on the player side when standing on the right side of the sarcophagus', () => {
    const sim = makeSimAt('8', 1.4, -110.5, Math.PI / 2);
    sim.state.mechanisms.burialOilLit = true;
    sim.state.mechanisms.sarcophagusUnlocked = true;

    const lidPrompts = liveInteractionPrompts(sim.state, EYE, true, live);
    expect(lidPrompts).toHaveLength(1);
    expect(lidPrompts[0]!.worldPosition[0]).toBeGreaterThan(0);

    sim.state.mechanisms.sarcophagusLidOpenProgress = 1;
    const maskPrompts = liveInteractionPrompts(sim.state, EYE, true, live);
    expect(maskPrompts).toHaveLength(1);
    expect(maskPrompts[0]!.worldPosition[0]).toBeGreaterThan(0);
  });
});
