import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { holsterTool, pickUpTool } from '../hands/tools';
import { TREASURY_AMPHORAE } from '../world/treasury/spec';
import { WalkSimulation } from './simulation';
import {
  interactLive,
  liveInteractionPrompts,
  liveNumbers,
  TREASURY_COINS_INTERACT_POS,
  TREASURY_POT_INTERACT_POS,
} from './live-step';

const LIVE = liveNumbers(showcaseConfig);

function placeInTreasury(sim: WalkSimulation, x: number, z: number): void {
  sim.state.walker.x = x;
  sim.state.walker.y = -3.5;
  sim.state.walker.z = z;
  sim.state.walker.eyeY = -3.5 + LIVE.eyeHeightM;
  sim.state.areaId = '4a';
}

function givePrybar(sim: WalkSimulation): void {
  pickUpTool(sim.state.tools, 'prybar', 'main');
  holsterTool(sim.state.tools, 'prybar');
}

describe('Area 4a (Treasury) interactive pots, storage jars, and coins (Ruling 538rf 494qu)', () => {
  it('breaks each big storage jar once on controller and tracked-hand press, emitting treasury_jar_break (P12)', () => {
    const sim = new WalkSimulation(42);
    const jar0 = TREASURY_AMPHORAE[0];
    placeInTreasury(sim, jar0.centre[0] - 0.5, jar0.centre[2]);

    // Controller trigger (useOnly: true)
    const r0 = interactLive(sim, LIVE, { hand: 'main', at: [jar0.centre[0], -2.95, jar0.centre[2]], useOnly: true });
    expect(r0.action).toBe('break_treasury_jar');
    expect(sim.state.events.some((e) => e.detail === 'treasury_jar_break' && e.cue === 'P12')).toBe(true);

    // Second press on the already-broken jar does not double-emit
    const beforeLen = sim.state.events.length;
    const r0Again = interactLive(sim, LIVE, { hand: 'main', at: [jar0.centre[0], -2.95, jar0.centre[2]], useOnly: true });
    expect(r0Again.action).toBe('none');
    expect(sim.state.events.length).toBe(beforeLen);

    // Tracked-hand pinch (useOnly: false) breaks the second jar
    const jar1 = TREASURY_AMPHORAE[1];
    placeInTreasury(sim, jar1.centre[0] - 0.5, jar1.centre[2]);
    const r1 = interactLive(sim, LIVE, { hand: 'main', at: [jar1.centre[0], -2.95, jar1.centre[2]] });
    expect(r1.action).toBe('break_treasury_jar');
    expect(sim.state.events.filter((e) => e.detail === 'treasury_jar_break').length).toBe(2);
  });

  it('picks up then smashes the clay pot with tracked hand / controller squeeze, emitting treasury_pot_pickup (P07) then treasury_pot_smash (P09)', () => {
    const sim = new WalkSimulation(42);
    placeInTreasury(sim, TREASURY_POT_INTERACT_POS[0], TREASURY_POT_INTERACT_POS[2] + 0.35);

    const rPick = interactLive(sim, LIVE, { hand: 'main', at: [...TREASURY_POT_INTERACT_POS] });
    expect(rPick.action).toBe('pickup_treasury_pot');
    expect(sim.state.events.some((e) => e.detail === 'treasury_pot_pickup' && e.cue === 'P07')).toBe(true);

    const rSmash = interactLive(sim, LIVE, { hand: 'main', at: [...TREASURY_POT_INTERACT_POS] });
    expect(rSmash.action).toBe('smash_treasury_pot');
    expect(sim.state.events.some((e) => e.detail === 'treasury_pot_smash' && e.cue === 'P09')).toBe(true);

    // Once smashed, pressing again does nothing
    const rAfter = interactLive(sim, LIVE, { hand: 'main', at: [...TREASURY_POT_INTERACT_POS] });
    expect(rAfter.action).toBe('none');
  });

  it('breaks the clay pot with the pry bar on controller trigger (useOnly) when carrying prybar, emitting treasury_pot_prybar_break (P10)', () => {
    const sim = new WalkSimulation(42);
    givePrybar(sim);
    placeInTreasury(sim, TREASURY_POT_INTERACT_POS[0], TREASURY_POT_INTERACT_POS[2] + 0.35);

    const rBreak = interactLive(sim, LIVE, { hand: 'main', at: [...TREASURY_POT_INTERACT_POS], useOnly: true });
    expect(rBreak.action).toBe('break_treasury_pot_prybar');
    expect(sim.state.events.some((e) => e.detail === 'treasury_pot_prybar_break' && e.cue === 'P10')).toBe(true);
  });

  it('pours/drops coins at the gold heap on both controller and tracked-hand press, emitting treasury_coins_drop (P17)', () => {
    const sim = new WalkSimulation(42);
    placeInTreasury(sim, TREASURY_COINS_INTERACT_POS[0], TREASURY_COINS_INTERACT_POS[2] + 0.35);

    const rCtrl = interactLive(sim, LIVE, { hand: 'main', at: [...TREASURY_COINS_INTERACT_POS], useOnly: true });
    expect(rCtrl.action).toBe('drop_treasury_coins');
    const rHand = interactLive(sim, LIVE, { hand: 'main', at: [...TREASURY_COINS_INTERACT_POS] });
    expect(rHand.action).toBe('drop_treasury_coins');
    expect(sim.state.events.filter((e) => e.detail === 'treasury_coins_drop' && e.cue === 'P17').length).toBe(2);
  });

  it('never fires outside Area 4a or beyond hand reach', () => {
    const sim = new WalkSimulation(42);
    placeInTreasury(sim, 7.0, -39.75);
    sim.state.areaId = '4';
    sim.state.walker.x = 4.0;
    const rOut = interactLive(sim, LIVE, { hand: 'main', at: [...TREASURY_COINS_INTERACT_POS] });
    expect(rOut.action).toBe('none');
    expect(sim.state.events.length).toBe(0);
  });

  it('emits prompts for jars, pot, and coins in reach on desktop and XR without leaking to the hero chest', () => {
    const sim = new WalkSimulation(42);
    const jar0 = TREASURY_AMPHORAE[0];
    placeInTreasury(sim, jar0.centre[0] - 0.5, jar0.centre[2]);
    expect(liveInteractionPrompts(sim.state, LIVE.eyeHeightM, false).map((p) => p.text)).toContain('E: Break clay jar');
    expect(liveInteractionPrompts(sim.state, LIVE.eyeHeightM, true).map((p) => p.text)).toContain('Break clay jar');

    interactLive(sim, LIVE, { hand: 'main', at: [jar0.centre[0], -2.95, jar0.centre[2]] });
    expect(liveInteractionPrompts(sim.state, LIVE.eyeHeightM, true).map((p) => p.text)).not.toContain('Break clay jar');

    placeInTreasury(sim, TREASURY_COINS_INTERACT_POS[0], TREASURY_COINS_INTERACT_POS[2] + 0.35);
    expect(liveInteractionPrompts(sim.state, LIVE.eyeHeightM, true).map((p) => p.text)).toContain('Pour coins');

    placeInTreasury(sim, TREASURY_POT_INTERACT_POS[0], TREASURY_POT_INTERACT_POS[2] - 0.35);
    expect(liveInteractionPrompts(sim.state, LIVE.eyeHeightM, true).map((p) => p.text)).toContain('Pick up clay pot');
  });
});
