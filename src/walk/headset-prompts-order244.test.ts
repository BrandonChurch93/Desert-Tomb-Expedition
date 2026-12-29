import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { WalkSimulation } from './simulation';
import {
  BRIDGE_CROSSING_CUE_TEXT,
  HAND_BELT_PROMPT_TEXT,
  HAND_TURN_PROMPT_TEXT,
  KEYROOM_TAKE_PRYBAR_CONTROLLER_TEXT,
  KEYROOM_TAKE_PRYBAR_HAND_TEXT,
  RAMP_STONE_HAND_HINT_TEXT,
  SCORPION_TORCH_CUE_TEXT,
  TREASURY_CHEST_INTERACT_POS,
  formatSessionInteractionPrompt,
  formatSessionPickupMessage,
  handBeltPrompt,
  handTurnPrompt,
  liveInteractionPrompts,
  sessionPickupPrompts,
} from './live-step';
import { liveRestartPrompts } from './live-restart';
import { WALK_STATE_TABLE } from './state-table';
import { PILLARS_MIRRORS } from '../world/pillars/spec';
import { RAMP_TRAP_STONE } from '../world/ramp/spec';

function sessionLinesFor(
  sim: WalkSimulation,
  kind: 'controller' | 'hand',
  eyeHeightM = 1.65,
): string[] {
  const s = sim.state;
  return [
    ...liveInteractionPrompts(s, eyeHeightM, true).map((m) => formatSessionInteractionPrompt(m, true, kind).text),
    ...sessionPickupPrompts(s, eyeHeightM, true).map((m) => formatSessionPickupMessage(m, true, kind).text),
  ];
}

describe('Order 244: headset session prompt fixes', () => {
  it('Item 1: Treasury jewel shows only Squeeze/Pinch pickup line in a session and E: line on desktop', () => {
    const sim = new WalkSimulation();
    sim.state.areaId = '4a';
    sim.state.walker.x = TREASURY_CHEST_INTERACT_POS[0];
    sim.state.walker.y = -3.6;
    sim.state.walker.z = TREASURY_CHEST_INTERACT_POS[2] + 0.7;
    sim.state.mechanisms.treasuryChestOpened = true;
    sim.state.mechanisms.treasuryJewelTaken = false;
    sim.state.mechanisms.treasuryWallBrushed = true;

    const desktopLines = liveInteractionPrompts(sim.state, 1.65, false).map((m) => m.text);
    expect(desktopLines).toContain('E: Take gold scorpion jewel');

    const ctrlLines = sessionLinesFor(sim, 'controller');
    const jewelCtrl = ctrlLines.filter((t) => /jewel/i.test(t));
    expect(jewelCtrl).toEqual(['Squeeze to take the gold scorpion jewel.']);

    const handLines = sessionLinesFor(sim, 'hand');
    const jewelHand = handLines.filter((t) => /jewel/i.test(t));
    expect(jewelHand).toEqual(['Pinch to take the gold scorpion jewel.']);
  });

  it('Item 2: ahead-of-player session prompts follow real head height (standing 1.65 m vs seated 1.20 m)', () => {
    const sim = new WalkSimulation();
    sim.state.areaId = '7';
    sim.state.walker.x = 0;
    sim.state.walker.y = -3.5;
    sim.state.walker.z = -90;
    sim.state.walker.yaw = 0;
    sim.state.mechanisms.scorpionEmerged = true;
    sim.state.mechanisms.scorpionDefeated = false;
    sim.state.mechanisms.scorpionApproachCueActive = true;
    sim.state.mechanisms.scorpionPosition = [0, -3.5, -92.5];
    sim.state.tools.inventory.torch.lit = false;
    sim.state.tools.inventory.prybar.location = 'main_hand';

    const stand = liveInteractionPrompts(sim.state, 1.65, true);
    const seat = liveInteractionPrompts(sim.state, 1.2, true);
    const standCue = stand.find((m) => m.text === SCORPION_TORCH_CUE_TEXT)!;
    const seatCue = seat.find((m) => m.text === SCORPION_TORCH_CUE_TEXT)!;
    expect(standCue.worldPosition[1] - seatCue.worldPosition[1]).toBeCloseTo(0.45, 5);
    expect(seatCue.worldPosition[1]).toBeCloseTo(-3.5 + 1.2 - 0.04, 5);

    const standStrike = stand.find((m) => /strike scorpion/i.test(m.text))!;
    const seatStrike = seat.find((m) => /strike scorpion/i.test(m.text))!;
    expect(standStrike.worldPosition[1] - seatStrike.worldPosition[1]).toBeCloseTo(0.45, 5);
    expect(seatStrike.worldPosition[1]).toBeCloseTo(-3.5 + 1.2 - 0.04, 5);

    // Bridge crossing cue
    const bridgeSim = new WalkSimulation();
    bridgeSim.state.areaId = '5';
    bridgeSim.state.walker.x = 0;
    bridgeSim.state.walker.y = -3.5;
    bridgeSim.state.walker.z = -55.0;
    bridgeSim.state.mechanisms.bridgeSwingProgress = 1;
    bridgeSim.state.mechanisms.bridgeOilBasinLit = true;
    const bStand = liveInteractionPrompts(bridgeSim.state, 1.65, true).find((m) => m.text === BRIDGE_CROSSING_CUE_TEXT)!;
    const bSeat = liveInteractionPrompts(bridgeSim.state, 1.2, true).find((m) => m.text === BRIDGE_CROSSING_CUE_TEXT)!;
    expect(bStand.worldPosition[1] - bSeat.worldPosition[1]).toBeCloseTo(0.45, 5);

    // Hand turn and belt prompts
    const campSim = new WalkSimulation();
    const htStand = handTurnPrompt(campSim.state, 1.65);
    const htSeat = handTurnPrompt(campSim.state, 1.2);
    expect(htStand.text).toBe(HAND_TURN_PROMPT_TEXT);
    expect(htStand.worldPosition[1] - htSeat.worldPosition[1]).toBeCloseTo(0.45, 5);

    const hbStand = handBeltPrompt(campSim.state, 1.65);
    const hbSeat = handBeltPrompt(campSim.state, 1.2);
    expect(hbStand.text).toBe(HAND_BELT_PROMPT_TEXT);
    expect(hbStand.worldPosition[1] - hbSeat.worldPosition[1]).toBeCloseTo(0.45, 5);

    // Engine wires sample.head.position[1] into sessionHeadHeightM and keeps desktop on config.walk.eyeHeightM
    const engineSrc = readFileSync(new URL('../core/engine.ts', import.meta.url), 'utf8');
    expect(engineSrc).toContain('this.sessionHeadHeightM = headY;');
    expect(engineSrc).toContain('this.inSession && typeof this.sessionHeadHeightM === \'number\'');
    expect(engineSrc).toContain('liveInteractionPrompts(s, promptEyeHeightM, this.inSession, this.liveReach)');
    expect(engineSrc).toContain('handTurnPrompt(s, promptEyeHeightM)');
    expect(engineSrc).toContain('handBeltPrompt(s, promptEyeHeightM)');
    expect(engineSrc).toContain('liveRestartPrompts(s, promptEyeHeightM, this.inSession, this.sessionInputKind)');
  });

  it('Item 3: every session action line names Squeeze (controllers) or Pinch/Touch (tracked hands), letters only, desktop unchanged', () => {
    // Area 4 mirror
    const s4 = new WalkSimulation();
    s4.state.areaId = '4';
    s4.state.mechanisms.pillarsOilLit = true;
    s4.state.mechanisms.sunBeamHitsSeal = false;
    s4.state.walker.x = PILLARS_MIRRORS[0].centre[0];
    s4.state.walker.z = PILLARS_MIRRORS[0].centre[2] + 0.8;
    expect(liveInteractionPrompts(s4.state, 1.65, false).map((m) => m.text)).toContain('E: Turn mirror');
    expect(sessionLinesFor(s4, 'controller')).toContain('Squeeze to turn mirror');
    expect(sessionLinesFor(s4, 'hand')).toContain('Pinch to turn mirror');

    // Area 5 bridge chain + oil basin
    const s5 = new WalkSimulation();
    s5.state.areaId = '5';
    s5.state.walker.x = 0.5;
    s5.state.walker.z = -55.3;
    s5.state.tools.inventory.torch.lit = true;
    expect(sessionLinesFor(s5, 'controller')).toContain('Squeeze to pull bridge chain');
    expect(sessionLinesFor(s5, 'hand')).toContain('Pinch to pull bridge chain');
    expect(sessionLinesFor(s5, 'controller')).toContain('Squeeze to light oil basin');
    expect(sessionLinesFor(s5, 'hand')).toContain('Pinch to light oil basin');

    // Area 6 jam gears + post-jam pry bar retake
    const s6 = new WalkSimulation();
    s6.state.areaId = '6';
    s6.state.walker.x = -1.9;
    s6.state.walker.z = -68.0;
    s6.state.mechanisms.keyRoomTrapActive = true;
    s6.state.mechanisms.keyRoomGearsJammed = false;
    expect(sessionLinesFor(s6, 'controller')).toContain('Squeeze to jam gears with pry bar');
    expect(sessionLinesFor(s6, 'hand')).toContain('Pinch to jam gears with pry bar');

    s6.state.mechanisms.keyRoomGearsJammed = true;
    s6.state.mechanisms.keyRoomDoorsLockedOpen = true;
    s6.state.mechanisms.keyRoomDoorDropProgress = 0;
    s6.state.tools.inventory.prybar.location = 'gear_recess';
    expect(sessionLinesFor(s6, 'controller')).toContain(KEYROOM_TAKE_PRYBAR_CONTROLLER_TEXT);
    expect(sessionLinesFor(s6, 'hand')).toContain(KEYROOM_TAKE_PRYBAR_HAND_TEXT);

    // Area 7 strike scorpion
    const s7 = new WalkSimulation();
    s7.state.areaId = '7';
    s7.state.walker.x = 0;
    s7.state.walker.z = -90;
    s7.state.mechanisms.scorpionEmerged = true;
    s7.state.mechanisms.scorpionPosition = [0, -3.5, -92.0];
    s7.state.tools.inventory.prybar.location = 'main_hand';
    expect(sessionLinesFor(s7, 'controller')).toContain('Strike scorpion with pry bar (trigger or swing)');
    expect(sessionLinesFor(s7, 'hand')).toContain('Strike scorpion with pry bar (pinch or swing)');

    // Area 8 sarcophagus unlock, push lid, lift mask
    const s8 = new WalkSimulation();
    s8.state.areaId = '8';
    s8.state.walker.x = -0.5;
    s8.state.walker.z = -109.5;
    s8.state.mechanisms.burialOilLit = true;
    s8.state.mechanisms.sarcophagusUnlocked = false;
    s8.state.tools.inventory.key.location = 'rides_at';
    expect(sessionLinesFor(s8, 'controller')).toContain('Squeeze to unlock sarcophagus');
    expect(sessionLinesFor(s8, 'hand')).toContain('Pinch to unlock sarcophagus');

    s8.state.mechanisms.sarcophagusUnlocked = true;
    s8.state.mechanisms.sarcophagusLidOpenProgress = 0;
    expect(liveInteractionPrompts(s8.state, 1.65, false).map((m) => m.text)).toContain('E: Push sarcophagus lid');
    expect(sessionLinesFor(s8, 'controller')).toContain('Squeeze to push sarcophagus lid');
    expect(sessionLinesFor(s8, 'hand')).toContain('Pinch to push sarcophagus lid');

    s8.state.mechanisms.sarcophagusLidOpenProgress = 1;
    expect(sessionLinesFor(s8, 'controller')).toContain('Squeeze to lift golden mask');
    expect(sessionLinesFor(s8, 'hand')).toContain('Pinch to lift golden mask');

    // Area 3 ramp stone: Squeeze on controllers, belt-and-pinch hint on tracked hands
    const s3 = new WalkSimulation();
    s3.state.areaId = '3';
    s3.state.walker.x = RAMP_TRAP_STONE.centre[0];
    s3.state.walker.z = RAMP_TRAP_STONE.centre[2] + 1.5;
    s3.state.tools.inventory.prybar.location = 'main_hand';
    s3.state.tools.inventory.torch.lit = true;
    expect(sessionLinesFor(s3, 'controller')).toContain('Squeeze to press stone with pry bar');
    expect(sessionLinesFor(s3, 'hand')).toContain(RAMP_STONE_HAND_HINT_TEXT);

    // Non-action reminders (leftBehind) stay untouched by formatSessionInteractionPrompt
    const reminder = liveInteractionPrompts(s7.state, 1.65, true).find((m) => m.text === SCORPION_TORCH_CUE_TEXT);
    if (reminder) {
      expect(formatSessionInteractionPrompt(reminder, true, 'controller').text).toBe(SCORPION_TORCH_CUE_TEXT);
      expect(formatSessionInteractionPrompt(reminder, true, 'hand').text).toBe(SCORPION_TORCH_CUE_TEXT);
    }

    // Restart prompts also drop to seated head height
    const sEnd = new WalkSimulation();
    sEnd.state.stateId = WALK_STATE_TABLE.endStateId;
    expect(liveRestartPrompts(sEnd.state, 1.2, true, 'controller')[0].worldPosition[1]).toBeLessThan(
      liveRestartPrompts(sEnd.state, 1.65, true, 'controller')[0].worldPosition[1],
    );
  });
});
