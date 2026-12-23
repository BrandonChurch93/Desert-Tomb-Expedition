// Rulings 538rl items 4-5, 538rm item 6, 538ro part B item 2:
// 1. Bridge oil basin lighting by carried lit-torch touch within 0.65 m of lip [-2.3, -3.1, -55.2]
//    (and gutter fire = 1.0, bridgeFarBowlsLit = true by 4.5 s; torch stays lit; unlit/stowed torch blocked).
// 2. Desktop "E: Take the tomb key" prompt inside Key Room (keyRoomSide === 1), without replacing/doubling
//    headset controller ("Squeeze to take the tomb key.") or tracked-hand ("Pinch to take the tomb key.") words,
//    plus keyRoomSide(z) === 1 gate on sessionPickupPrompts at the Key Room doorway.
// 3. Pry-bar stone-strike WalkEvent (`prybar_stone_strike`, cue `H05`) emitted on press_dart_stone_prybar.
import { describe, it, expect } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { WalkSimulation } from './simulation';
import {
  formatSessionPickupMessage,
  liveInteractionPrompts,
  liveNumbers,
  sessionPickupPrompts,
} from './live-step';
import {
  newSessionRigState,
  sessionNumbers,
  stepSessionFrame,
  type SessionHandSample,
  type SessionSample,
} from './session-input';
import { buildLayoutColliders } from '../scenes/colliders';
import { pickUpTool } from '../hands/tools';
import { RAMP_TRAP_STONE } from '../world/ramp/spec';

function makeHand(pos: [number, number, number], pinch = 0, kind: 'hand' | 'controller' = 'hand'): SessionHandSample {
  return {
    kind,
    position: pos,
    quaternion: [0, 0, 0, 1],
    squeeze: 0,
    pinch,
    stick: [0, 0],
    stickPressed: false,
  };
}

function makeSample(
  headPos: [number, number, number],
  left: SessionHandSample,
  right: SessionHandSample,
): SessionSample {
  return { head: { position: headPos, quaternion: [0, 0, 0, 1] }, left, right };
}

describe('Rulings 538rl 4-5 / 538rm 6 / 538ro part B: Bridge basin touch, Take tomb key prompt, and H05 event', () => {
  it('1. Bridge oil basin lights by carried lit-torch touch within 0.65 m of lip [-2.3, -3.1, -55.2], reaches gutter 1.0 & far bowls by 4.5 s, and blocks unlit/unheld torch', () => {
    const colliders = buildLayoutColliders();
    const live = liveNumbers(showcaseConfig);
    const sn = sessionNumbers(showcaseConfig);

    // Negative: unlit torch in hand at 0.63 m from lip does not light
    const unlitSim = new WalkSimulation(showcaseConfig.seed);
    const unlitSt = newSessionRigState();
    unlitSim.state.areaId = '5';
    unlitSim.state.walker.x = -1.67;
    unlitSim.state.walker.y = -3.5;
    unlitSim.state.walker.z = -55.2;
    pickUpTool(unlitSim.state.tools, 'torch', 'other');
    unlitSim.state.tools.inventory.torch.lit = false;
    stepSessionFrame(
      unlitSim, colliders, live, sn, unlitSt,
      makeSample([0, 1.6, 0], makeHand([0, 0.4, 0], 0), makeHand([0.25, 1.0, -0.2], 0)),
      1,
    );
    expect(unlitSim.state.mechanisms.bridgeOilBasinLit).toBe(false);

    // Positive: lit torch held in other_hand moves from 0.70 m (no light) to 0.63 m from lip [-2.3, -3.1, -55.2] (lights)
    const sim = new WalkSimulation(showcaseConfig.seed);
    const st = newSessionRigState();
    sim.state.areaId = '5';
    sim.state.walker.x = -1.67; // 0.63 m east of lip [-2.3, -3.1, -55.2]
    sim.state.walker.y = -3.5;
    sim.state.walker.z = -55.2;
    pickUpTool(sim.state.tools, 'torch', 'other');
    sim.state.tools.inventory.torch.lit = true;

    // Frame 1: held lit torch high above lip (dist ~1.27 m > 0.65 m) does not light
    stepSessionFrame(
      sim, colliders, live, sn, st,
      makeSample([0, 1.6, 0], makeHand([0, 1.5, 0], 0), makeHand([0.25, 1.0, -0.2], 0)),
      1,
    );
    expect(sim.state.mechanisms.bridgeOilBasinLit).toBe(false);
    // Frame 2: lower held lit torch to 0.63 m from lip [-2.3, -3.1, -55.2] (pure touch, no pinch/squeeze edge)
    const out = stepSessionFrame(
      sim, colliders, live, sn, st,
      makeSample([0, 1.6, 0], makeHand([0, 0.4, 0], 0), makeHand([0.25, 1.0, -0.2], 0)),
      1,
    );
    expect(out.actions.some((a) => a.action === 'light_bridge_oil')).toBe(true);
    expect(sim.state.mechanisms.bridgeOilBasinLit).toBe(true);
    expect(sim.state.stateId).toBe('bridge_lit');
    expect(sim.state.tools.inventory.torch.lit).toBe(true);

    // Advance 4.5 s (270 ticks @ 60 Hz): gutter fire reaches 1.0 and far bowls light
    for (let i = 0; i < 270; i++) sim.stepOneTick();
    expect(sim.state.mechanisms.bridgeGutterFireProgress).toBeGreaterThanOrEqual(1.0);
    expect(sim.state.mechanisms.bridgeFarBowlsLit).toBe(true);
    expect(sim.state.tools.inventory.torch.lit).toBe(true);
  });

  it('2. "E: Take the tomb key" shows on desktop inside Key Room, never doubles/replaces headset words, and keyRoomSide gates doorway threshold', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const eye = showcaseConfig.walk.eyeHeightM;
    sim.state.areaId = '6';
    sim.state.tools.inventory.key.location = 'pedestal';

    // Inside Key Room (keyRoomSide === 1, z = -67.8)
    sim.state.walker.x = -0.5;
    sim.state.walker.y = -3.5;
    sim.state.walker.z = -67.8;

    // Desktop (!inSession): shows "E: Take the tomb key"
    const desktopLive = liveInteractionPrompts(sim.state, eye, false);
    const desktopSession = sessionPickupPrompts(sim.state, eye, false);
    expect(desktopLive.some((m) => m.thing === 'key' && m.text === 'E: Take the tomb key')).toBe(true);
    expect(desktopSession).toHaveLength(0);

    // Controllers (inSession, 'controller'): liveInteractionPrompts adds no key prompt; sessionPickupPrompts shows Squeeze
    const ctrlLive = liveInteractionPrompts(sim.state, eye, true);
    const ctrlSession = sessionPickupPrompts(sim.state, eye, true).map((m) => formatSessionPickupMessage(m, true, 'controller'));
    expect(ctrlLive.some((m) => m.thing === 'key')).toBe(false);
    expect(ctrlSession.map((m) => m.text)).toEqual(['Squeeze to take the tomb key.']);

    // Tracked hands (inSession, 'hand'): liveInteractionPrompts adds no key prompt; sessionPickupPrompts shows Pinch
    const handSession = sessionPickupPrompts(sim.state, eye, true).map((m) => formatSessionPickupMessage(m, true, 'hand'));
    expect(handSession.map((m) => m.text)).toEqual(['Pinch to take the tomb key.']);

    // Doorway threshold (areaId === '6' but keyRoomSide(z) !== 1, z = -65.0): neither desktop nor session emits pedestal key prompt
    sim.state.walker.z = -65.0;
    expect(liveInteractionPrompts(sim.state, eye, false).some((m) => m.thing === 'key')).toBe(false);
    expect(sessionPickupPrompts(sim.state, eye, true).some((m) => m.thing === 'key')).toBe(false);
  });

  it('3. emits prybar_stone_strike WalkEvent (cue H05) when pressing the dart-trap stone with the pry bar', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const colliders = buildLayoutColliders();
    const live = liveNumbers(showcaseConfig);
    const sn = sessionNumbers(showcaseConfig);
    const st = newSessionRigState();

    sim.state.areaId = '3';
    sim.state.walker.x = -0.8;
    sim.state.walker.y = -0.975;
    sim.state.walker.z = -7.8;
    pickUpTool(sim.state.tools, 'prybar', 'main');

    const localStone: [number, number, number] = [
      RAMP_TRAP_STONE.centre[0] - sim.state.walker.x,
      RAMP_TRAP_STONE.centre[1] - sim.state.walker.y,
      RAMP_TRAP_STONE.centre[2] - sim.state.walker.z,
    ];
    stepSessionFrame(
      sim, colliders, live, sn, st,
      makeSample([0, 1.6, 0], makeHand([-0.25, 1.0, -0.2], 0), makeHand(localStone, 1)),
      1,
    );

    const hit = sim.state.events.find((e) => e.type === 'prybar_stone_strike');
    expect(hit).toBeDefined();
    expect(hit?.cue).toBe('H05');
    expect(hit?.position).toHaveLength(3);
  });
});
