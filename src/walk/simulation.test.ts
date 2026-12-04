// Phase 2, steps 1-4 deterministic walk simulation tests.
// Zero drawing, zero wall clock, stepped purely on the fixed clock.

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  WalkSimulation,
  buildFullRouteScript,
  buildObstacleSetBackScript,
  runEscapeStep2Suite,
  allSetBacks,
  WALK_STATE_TABLE,
} from './simulation';
import { stateIndexMap } from './state-table';

const showcaseConfig = JSON.parse(
  readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8'),
);

describe('full-route headless deterministic walk simulation', () => {
  it('completes the full route from Area 1 (dig camp) to Area 9 (stars outside) including Area 4a treasury', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const summary = sim.runScript(buildFullRouteScript({ includeTreasury: true, escapeRun: true }));

    expect(summary.startStateId).toBe('camp_arrival');
    expect(summary.endStateId).toBe('escape_canyon_mouth');
    expect(summary.finished).toBe(true);
    expect(summary.totalTicks).toBeGreaterThan(0);
    expect(summary.durationSeconds).toBeCloseTo(summary.totalTicks / showcaseConfig.clock.tickHz, 6);
    expect(summary.visitedAreas).toEqual(['1', '2', '3', '4', '4a', '5', '6', '7', '8', '9']);
    expect(sim.state.danger.healthBar).toBe(false);
    expect(sim.state.danger.gameOver).toBe(false);
    expect(sim.state.mechanisms.escapeTombFrontCollapseProgress).toBeGreaterThan(0);
    expect(sim.state.tools.inventory.mask.location).toBe('main_hand');
  });

  it('is strictly deterministic: identical seed and script yield identical ending state and tick count', () => {
    const script = buildFullRouteScript({ includeTreasury: true, escapeRun: true });
    const a = new WalkSimulation(showcaseConfig.seed);
    const b = new WalkSimulation(showcaseConfig.seed);
    const sa = a.runScript(script);
    const sb = b.runScript(script);

    expect(sa).toEqual(sb);
    expect(a.state.walker).toEqual(b.state.walker);
    expect(a.state.mechanisms).toEqual(b.state.mechanisms);
  });

  it('also finishes the escape when moving continuously at a quarter of walkSpeedMps without being caught or shut in', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const summary = sim.runScript(
      buildFullRouteScript({ includeTreasury: false, escapeRun: false, escapeSpeedScale: 0.25 }),
    );
    expect(summary.finished).toBe(true);
    expect(summary.endStateId).toBe('escape_canyon_mouth');
    expect(summary.setBacks).toEqual([]);
  });
});

describe('all 12 set-back obstacles in config/showcase.json danger.causes', () => {
  const setBacks = allSetBacks(WALK_STATE_TABLE);
  const idxMap = stateIndexMap(WALK_STATE_TABLE);

  it('matches the exact count of danger.causes (12)', () => {
    expect(setBacks.length).toBe(showcaseConfig.danger.causes.length);
    expect(setBacks.length).toBe(12);
  });

  for (const sb of setBacks) {
    it(`triggers ${sb.id} ("${sb.cause}") and returns walker to ${sb.returnStateId} @ [${sb.setBackPosition.join(', ')}]`, () => {
      const sim = new WalkSimulation(showcaseConfig.seed);
      const script = buildObstacleSetBackScript(sb.id);
      sim.runScript(script);

      const last = sim.state.danger.lastSetBack;
      expect(last).not.toBeNull();
      expect(last!.id).toBe(sb.id);
      expect(last!.cause).toBe(sb.cause);
      expect(last!.cue).toBe(sb.cue);
      expect(last!.returnCue).toBe(showcaseConfig.danger.returnCue);
      expect(sim.state.stateId).toBe(sb.returnStateId);
      expect(idxMap.get(sb.returnStateId)!).toBeLessThan(idxMap.get(sb.fromStateId)!);

      expect(sim.state.walker.x).toBeCloseTo(sb.setBackPosition[0], 4);
      expect(sim.state.walker.y).toBeCloseTo(sb.setBackPosition[1], 4);
      expect(sim.state.walker.z).toBeCloseTo(sb.setBackPosition[2], 4);
      expect(sim.state.danger.flashRemainingSeconds).toBeGreaterThan(0);
      expect(sim.state.danger.healthBar).toBe(false);
      expect(sim.state.danger.gameOver).toBe(false);

      if (sb.id === 'sb_keyroom_ceiling') {
        expect(sim.state.mechanisms.keyTaken).toBe(false);
        expect(sim.state.mechanisms.keyRoomCeilingDropM).toBe(0);
        expect(sim.state.tools.inventory.key.location).toBe('pedestal');
        expect(sim.state.tools.inventory.prybar.location).toBe('rides_at');
        expect(sim.state.mechanisms.keyRoomWallTorchesLit).toEqual([true, true]);
      }
      if (sb.id === 'sb_gallery_scorpion') {
        expect(sim.state.mechanisms.scorpionEmerged).toBe(false);
        expect(sim.state.mechanisms.scorpionHitsTaken).toBe(0);
      }
      if (sb.unit === 'escape') {
        expect(sim.state.tools.inventory.mask.location).toBe('main_hand');
      }
    });
  }

  it('sets back to the furthest escape room reached when turning back through a doorway', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    // Run to escape_keyroom_start, then walk backward into the gallery until sand catches walker
    const script = buildFullRouteScript({ includeTreasury: false, escapeRun: true });
    const idx = script.findIndex((c) => c.targetStateId === 'escape_keyroom_start');
    sim.runScript([
      ...script.slice(0, idx + 1),
      { kind: 'turn_back_in_escape', seconds: 25 },
    ]);

    expect(sim.state.danger.lastSetBack?.id).toBe('sb_escape_keyroom');
    expect(sim.state.stateId).toBe('escape_keyroom_start');
    expect([sim.state.walker.x, sim.state.walker.y, sim.state.walker.z]).toEqual([0, -3.5, -70]);
    expect(sim.state.tools.inventory.mask.location).toBe('main_hand');
  });
});

describe('door-seal way-forward gate in WalkSimulation', () => {
  it('blocks turning the sun disc when any tool in messages.items is left at camp or dropped', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    sim.runScript([
      { kind: 'move_to', to: [4.589, -1.2, 28.553], targetStateId: 'front_canyon_entry' },
      { kind: 'move_to', to: [0, -0.1, 1.1], targetStateId: 'front_door_seal' },
      { kind: 'action', action: 'brush_door_seal', targetStateId: 'front_seal_cleared' },
      { kind: 'action', action: 'fit_and_turn_sun_disc' },
    ]);

    expect(sim.state.mechanisms.doorSunDiscTurned).toBe(false);
    expect(sim.state.lastDoorSealCheck?.allowed).toBe(false);
    expect(sim.state.lastDoorSealCheck?.missingTools).toEqual(['torch', 'prybar', 'disc']);
    expect(sim.state.lastDoorSealCheck?.messages.map((m) => m.text)).toEqual([
      'Your torch is still at the camp.',
      'Your pry bar is still at the camp.',
      'Your sun disc is still at the camp.',
    ]);
  });

  it('opens the door seal when all three tools are with the walker, including torch in the door-seal holder', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    sim.runScript([
      { kind: 'move_to', to: [22.987, -1.2, 54.946] },
      { kind: 'action', action: 'take_tool', toolId: 'torch' },
      { kind: 'action', action: 'take_tool', toolId: 'prybar' },
      { kind: 'action', action: 'take_tool', toolId: 'disc' },
      { kind: 'action', action: 'holster_tool', toolId: 'disc' },
      { kind: 'action', action: 'light_torch' },
      { kind: 'move_to', to: [0, -0.1, 1.1], targetStateId: 'front_door_seal' },
      { kind: 'action', action: 'place_torch_holder', holderId: 'holder_door_seal' },
      { kind: 'action', action: 'holster_tool', toolId: 'prybar' },
      { kind: 'action', action: 'brush_door_seal', targetStateId: 'front_seal_cleared' },
      { kind: 'action', action: 'fit_and_turn_sun_disc', targetStateId: 'front_door_open' },
      { kind: 'wait', seconds: 8 },
    ]);

    expect(sim.state.tools.inventory.torch.location).toBe('door_seal_holder');
    expect(sim.state.lastDoorSealCheck?.allowed).toBe(true);
    expect(sim.state.mechanisms.doorSunDiscTurned).toBe(true);
    expect(sim.state.mechanisms.tombDoorOpenProgress).toBe(1);
    expect(sim.state.tools.inventory.disc.location).toBe('door_slab_embedded');
  });

  it('enforces state-table requiresTools during live WalkSimulation actions', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    // Without prybar, jamming key room gears or prying treasury chest is blocked
    expect(sim.performAction({ kind: 'action', action: 'jam_gears' })).toBe(false);
    expect(sim.state.mechanisms.keyRoomGearsJammed).toBe(false);
    expect(sim.performAction({ kind: 'action', action: 'pry_treasury_chest' })).toBe(false);
    expect(sim.state.mechanisms.treasuryChestOpened).toBe(false);
    // Without key, unlocking sarcophagus is blocked
    expect(sim.performAction({ kind: 'action', action: 'unlock_sarcophagus' })).toBe(false);
    expect(sim.state.mechanisms.sarcophagusUnlocked).toBe(false);
  });

  it('passes all 28 Phase 4 step 2 escape input lists (6 rooms x 3 walkers, bridge span x 2, 5 doorways, near-ledge shaft fall, outside stop, 0.10x slow walker)', () => {
    const suite = runEscapeStep2Suite(showcaseConfig.seed);
    expect(suite.totalCases).toBe(28);
    expect(suite.passedCases).toBe(28);
    expect(suite.allPassed).toBe(true);
    for (const c of suite.cases) {
      expect(c.passed, `${c.id}: ${c.detail}`).toBe(true);
      if (c.expectedSetBackId === null) {
        expect(c.fallingPieceHits, `${c.id} falling-piece hits`).toBe(0);
      }
    }
  });
});
